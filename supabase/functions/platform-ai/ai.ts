// AI for the four connected platforms (future / mudam / khuta / bayan .afaqalilm.com), paid with the
// main platform's keys and never exposing them: the browser (or the platform's own server route,
// forwarding the user's token) sends messages here; this function checks who the user is, which
// platform is calling, and the user's daily limit on that platform, then answers through the shared
// gateway (_shared/ai-gateway.ts: Gemini → backups) and logs the cost as fn = "platform-ai:<app>".
//
// POST { app, messages: [{role, content}], system?, maxTokens?, temperature? }
//   content: a string, or parts [{type:"text",text}, {type:"image_url",image_url:{url:"data:image/…"}}]
// →  200 { text, provider, used, limit }
//    401 not signed in · 403 foreign site / app mismatch · 429 daily limit reached · 400 bad input
import { callGatewayMeta, geminiProvider, type Provider } from "../_shared/ai-gateway.ts";
import {
  appForOrigin, corsFor, dailyLimit, jsonResponse, originRefused, PLATFORM_APPS, PLATFORM_LABELS,
  type PlatformApp, service, usedToday, userFromRequest,
} from "../_shared/platform-guard.ts";

const MAX_MESSAGES = 30;
const MAX_TEXT_CHARS = 60_000; // a whole essay plus the model's instructions
const MAX_IMAGES = 6;
const MAX_IMAGE_CHARS = 6 * 1024 * 1024; // ~4.5 MB image as a base64 data URL
const MAX_OUTPUT = 4000;
// calls per user per platform per day (Amman); override with PLATFORM_AI_LIMIT_<APP> secrets
const DEFAULT_LIMITS: Record<PlatformApp, number> = { future: 60, mudam: 60, khuta: 40, bayan: 80 };

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type Msg = { role: "system" | "user" | "assistant"; content: string | Part[] };

function providers(withImages: boolean): Provider[] {
  const list: Provider[] = [];
  const g = geminiProvider({ modelEnvVar: "PLATFORM_AI_MODEL" });
  if (g) list.push(g, { ...g, name: "gemini-backup", model: "gemini-flash-latest" });
  // the text-only backup pool cannot read images
  const u = Deno.env.get("ADMIN_BRAIN_LLM_URL"), k = Deno.env.get("ADMIN_BRAIN_LLM_KEY");
  const m = (Deno.env.get("ADMIN_BRAIN_LLM_MODEL") ?? "").split(",")[0]?.trim();
  if (!withImages && u && k && m) list.push({ name: `backup-${m.split("/").pop()}`, url: u, key: k, model: m });
  return list;
}

/** Validates and normalises the caller's messages; returns an Arabic error string when invalid. */
function cleanMessages(input: unknown, system: unknown): { messages: Msg[]; images: number } | string {
  if (!Array.isArray(input) || input.length === 0) return "الرسائل مطلوبة";
  if (input.length > MAX_MESSAGES) return `الحد الأقصى ${MAX_MESSAGES} رسالة`;
  let chars = 0, images = 0;
  const out: Msg[] = [];
  if (typeof system === "string" && system.trim()) {
    chars += system.length;
    out.push({ role: "system", content: system });
  }
  for (const raw of input) {
    const role = (raw as any)?.role;
    if (!["system", "user", "assistant"].includes(role)) return "دور رسالة غير معروف";
    const c = (raw as any)?.content;
    if (typeof c === "string") {
      chars += c.length;
      out.push({ role, content: c });
      continue;
    }
    if (!Array.isArray(c) || role !== "user") return "محتوى رسالة غير صالح";
    const parts: Part[] = [];
    for (const p of c) {
      if (p?.type === "text" && typeof p.text === "string") {
        chars += p.text.length;
        parts.push({ type: "text", text: p.text });
      } else if (p?.type === "image_url" || p?.type === "image") {
        const url = String(p?.image_url?.url ?? p?.image ?? p?.url ?? "");
        if (!/^data:image\/(png|jpe?g|webp|gif|heic|heif);base64,/i.test(url)) return "الصور لازم تكون data URL (png/jpeg/webp)";
        if (url.length > MAX_IMAGE_CHARS) return "صورة كبيرة كثير";
        images++;
        parts.push({ type: "image_url", image_url: { url } });
      } else return "نوع جزء غير مدعوم";
    }
    out.push({ role, content: parts });
  }
  if (chars > MAX_TEXT_CHARS) return "النص طويل كثير";
  if (images > MAX_IMAGES) return `الحد الأقصى ${MAX_IMAGES} صور بالطلب`;
  if (!out.some((m) => m.role === "user")) return "لازم رسالة من المستخدم";
  return { messages: out, images };
}

export async function handleAi(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsFor(req) });
  if (req.method !== "POST") return jsonResponse(req, 405, { error: "Method not allowed" });
  if (originRefused(req)) return jsonResponse(req, 403, { error: "هذا الموقع غير مسموح له باستخدام الخدمة" });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(req, 400, { error: "طلب غير صالح" });
  }

  const app = String(body?.app ?? "") as PlatformApp;
  if (!(PLATFORM_APPS as readonly string[]).includes(app)) return jsonResponse(req, 400, { error: "منصة غير معروفة" });
  // a platform's own subdomain may only spend its own quota
  const origin = req.headers.get("Origin");
  const owner = origin ? appForOrigin(origin) : null;
  if (owner && owner !== "main" && owner !== "local" && owner !== app) {
    return jsonResponse(req, 403, { error: "المنصة لا تطابق الموقع" });
  }

  const user = await userFromRequest(req);
  if (!user) return jsonResponse(req, 401, { error: "سجّل الدخول بحساب آفاق العلم لتستخدم المساعد", code: "auth_required" });

  const cleaned = cleanMessages(body?.messages, body?.system);
  if (typeof cleaned === "string") return jsonResponse(req, 400, { error: cleaned });

  const fn = `platform-ai:${app}`;
  const limit = dailyLimit(app, DEFAULT_LIMITS[app]);
  const used = await usedToday(fn, user.id);
  if (used >= limit) {
    return jsonResponse(req, 429, {
      error: `وصلت للحد اليومي (${limit} طلب) على ${PLATFORM_LABELS[app]}. بيرجع العدّاد بكرا.`,
      code: "daily_limit", used, limit,
    });
  }

  const list = providers(cleaned.images > 0);
  if (!list.length) return jsonResponse(req, 503, { error: "الذكاء الاصطناعي غير مضبوط على الخادم" });

  try {
    const maxTokens = Math.min(Math.max(Number(body?.maxTokens) || 1500, 64), MAX_OUTPUT);
    const temperature = Math.min(Math.max(Number(body?.temperature ?? 0.6), 0), 1.2);
    const { msg, provider, finishReason } = await callGatewayMeta({
      service, providers: list, messages: cleaned.messages, fnName: fn, userId: user.id, maxTokens, temperature,
    });
    return jsonResponse(req, 200, {
      text: msg.content ?? "", provider, finishReason, used: used + 1, limit,
    });
  } catch (e) {
    console.warn("platform-ai", app, String(e).slice(0, 300));
    return jsonResponse(req, 502, { error: "المساعد مشغول هلأ، جرّب كمان شوي" });
  }
}
