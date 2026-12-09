// POST /platform-ai/mudam — مُدام (mudam.afaqalilm.com): its AI backend, moved from مُدام's own Supabase project onto the main
// one so it runs on آفاق العلم's keys and accounts. The logic in ./lib is مُدام's own gateway
// (ideate / develop / image / chat / impact / admin stats, with its capacity and daily caps),
// copied unchanged except its tables are now mudam_usage_events and mudam_generated_projects.
//
// What this wrapper adds:
//  - only our own sites may call it from a browser (platform-guard: mudam.afaqalilm.com, afaqalilm.com,
//    localhost, PLATFORM_ORIGINS, plus مُدام's current address below), instead of "*";
//  - مُدام's own sign-in tokens are accepted (checked with its own project's auth server);
//  - keys come from the main project: GOOGLE_API_KEY is used as مُدام's Gemini key, and any
//    مُدام-specific secret can be set with a MUDAM_ prefix (MUDAM_OPENROUTER_API_KEY,
//    MUDAM_DAILY_CHATS, MUDAM_GEMINI_IMAGE_MODEL, …) without clashing with the main platform's secrets;
//  - every AI action is also logged to ai_usage_log as fn = "mudam-ai" so the admin sees it per platform.
// deno-lint-ignore-file no-explicit-any
import { handleRequest } from "./lib/gateway.js";
import { corsFor, originRefused, service, userFromRequest } from "../../_shared/platform-guard.ts";
import { logAiUsage } from "../../_shared/ai-gateway.ts";

const MAX_BODY_BYTES = 4_000_000; // a style-reference picture is the largest legitimate payload
const AI_ACTIONS = new Set(["ideate", "develop", "image", "chat", "impact"]);

function mudamEnv(): Record<string, string> {
  const raw = Deno.env.toObject();
  const env: Record<string, string> = {
    SUPABASE_URL: raw.SUPABASE_URL ?? "",
    SUPABASE_ANON_KEY: raw.SUPABASE_ANON_KEY ?? "",
    SUPABASE_SERVICE_ROLE_KEY: raw.SUPABASE_SERVICE_ROLE_KEY ?? "",
    // the main platform's Gemini key; Flash-Lite is what new Google keys can use
    GEMINI_API_KEY: raw.GOOGLE_API_KEY ?? raw.GEMINI_API_KEY ?? "",
    GEMINI_MODEL: "gemini-3.1-flash-lite",
    GEMINI_DEVELOP_MODEL: "gemini-3.1-flash-lite",
    TEXT_PROVIDER: "gemini",
    IP_SALT: raw.MUDAM_IP_SALT ?? "mudam",
    // مُدام's own project, where its users still sign in (public URL + anon key, not secrets):
    // their tokens are verified there until the accounts move to the main project.
    LEGACY_AUTH_URL: "https://hbllosyoutuautignyop.supabase.co",
    LEGACY_AUTH_ANON_KEY:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhibGxvc3lvdXR1YXV0aWdueW9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1MTE3MjQsImV4cCI6MjEwNjA4NzcyNH0.AHVw42xTd38SR_JA0Rtm8zPaa1w4GFzjzLq036vGI1o",
  };
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("MUDAM_")) env[k.slice(6)] = v;
  }
  return env;
}

// Best-effort per-IP burst limiter (resets when the instance recycles); the real guards are the
// capacity / daily limits inside the gateway.
const hits = new Map<string, number[]>();
function limited(ip: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}

/** Where مُدام runs today, before mudam.afaqalilm.com is connected. Allowed here only (not in the
 * shared guard), so only this route accepts it. */
const MUDAM_CURRENT_ORIGINS = new Set(["https://smart-upcycling-platform.vercel.app"]);

function mudamCors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return MUDAM_CURRENT_ORIGINS.has(origin)
    ? { ...corsFor(req), "Access-Control-Allow-Origin": origin, Vary: "Origin" }
    : corsFor(req);
}

export async function handleMudam(req: Request): Promise<Response> {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...mudamCors(req), "Content-Type": "application/json; charset=utf-8" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: mudamCors(req) });
  if (req.method !== "POST") return json({ success: false, error: "POST only" }, 405);
  const currentSite = MUDAM_CURRENT_ORIGINS.has(req.headers.get("Origin") ?? "");
  if (!currentSite && originRefused(req)) return json({ success: false, code: "FORBIDDEN", error: "هذا الموقع غير مسموح له" }, 403);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  if (ip && limited(ip)) return json({ success: false, code: "RATE_LIMIT", error: "طلبات كثيرة، حاول بعد دقيقة" }, 429);

  const length = Number(req.headers.get("content-length") || 0);
  if (length > MAX_BODY_BYTES) return json({ success: false, code: "TOO_LARGE", error: "الطلب كبير جداً" }, 413);

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return json({ success: false, code: "BAD_REQUEST", error: "طلب غير صالح" }, 400);
  }

  const { status, body: out } = await handleRequest({
    body,
    headers: req.headers,
    ip,
    env: mudamEnv(),
  });

  if (status === 200 && AI_ACTIONS.has(body?.action)) {
    const token = req.headers.get("x-user-token");
    const user = token
      ? await userFromRequest(new Request(req.url, { headers: { Authorization: `Bearer ${token}` } }))
      : null;
    logAiUsage(service, "mudam-ai", user?.id ?? null, { kind: String(body.action) });
  }
  return json(out, status);
}
