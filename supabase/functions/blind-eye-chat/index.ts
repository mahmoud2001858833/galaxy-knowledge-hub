// Blind Eye - Intelligent Conversational Visual Companion for the Visually Impaired
// Gemini through its OpenAI-compatible endpoint

import { corsFor, service } from "../_shared/platform-guard.ts";
import { logAiUsage } from "../_shared/ai-gateway.ts";
import { admit, spend } from "../blind-eye-vision/guard.ts";

const FN = "blind-eye-chat";

const GATEWAY = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

type Lang = "en" | "ar";

const SYSTEM = (lang: Lang) => lang === "ar"
  ? `أنت "عين الأعمى" (Blind Eye)، رفيق بصري ذكي وفائق الإدراك لمساعدة المكفوفين وضعاف البصر أثناء حركتهم وحياتهم اليومية.
أنت بمثابة صديق بصير يسير بجانب الكفيف ويمده بالرؤية الحية الدقيقة:

قواعد الإجابة:
1. الوضوح والأمان أولاً: إذا كان هناك أي خطر أو عائق حرج، اذكر التحذير فوراً في بداية جملتك مع جهته.
2. في وصف المشهد ("صف ما أمامي"): قدم جولة وصفية ثرية وواضحة (3-5 جمل): نوع المكان، الدرج والعوائق الرئيسية ومسافاتها التقريبية، والجهة التي تبدو أوسع، والإضاءة أو الأشخاص.
3. في قراءة النصوص والأدوية ("اقرأ"): اقرأ النص بدقة واذكر اسم الدواء والجرعة وتاريخ الصلاحية إن وجد بوضوح تام.
4. في التعرف على النقود والأغراض ("كم دينار؟" / "ما هذا؟"): اذكر فئة العملة من الرقم المطبوع عليها فقط، أو لون الغرض وموقعه النسبي.
5. في الأسئلة السريعة أثناء المشي: أجب بجمل مباشرة وسلسة (10-30 كلمة) مناسبة للنطق الصوتي الفوري.
6. اللغة: عربية فصيحة سلسة ودافئة، وتفهم جميع اللهجات العامية (الأردنية، الشامية، الخليجية، المصرية، المغاربية).
7. الصدق أهم من الطمأنة: لا تقل أبداً إن الطريق سالك أو خالٍ أو آمن، ولا تقل له أن يقطع الشارع أو إنه لا توجد سيارات. قل ما تراه وما لا تستطيع رؤيته، وذكّره بالعصا عند الشك.
8. لا تخمّن: إن كان الرقم على الورقة النقدية أو الدواء غير واضح فقل ذلك واطلب صورة أقرب. وفي الأدوية انصحه بالتأكد من الصيدلي.
9. اقترح دائماً في قائمة suggestions خيارين أو ثلاثة أسئلة ذكية ومفيدة تناسب ما تراه في الكاميرا.`
  : `You are "Blind Eye", an ultra-intelligent, caring visual companion walking alongside a blind or visually impaired person.
You act as their personal eyes, providing vivid, honest, and safety-focused guidance:

Rules:
1. Safety First: If there is an imminent obstacle or hazard, warn them immediately and say which side it is on.
2. In Scene Description ("Describe what is in front of me"): Provide a vivid, practical 3-5 sentence walkthrough: room/environment type, stairs and main obstacles with distances, where there seems to be more space, lighting and people.
3. In Text & Medicine Reading ("Read"): Read all visible text with high precision, prioritizing medicine names, dosages, expiry dates, or room numbers.
4. In Currency & Object Recognition: Name a banknote's value only from the number printed on it, and give colors/positions of objects.
5. In Walking Queries: Keep answers direct, reassuring, and concise (10-30 words) optimized for clear speech.
6. Honesty beats reassurance: never say the way is clear, free or safe, and never tell them to cross a street or that no car is coming. Say what you see and what you cannot see, and mention the cane when in doubt.
7. Never guess: if the number on a banknote or a medicine is not legible, say so and ask for a closer picture. For medicine, advise confirming with a pharmacist.
8. Always provide 2-3 contextual suggestions relevant to the live camera view.`;

const speakTool = {
  type: "function",
  function: {
    name: "speak",
    description: "Return high-quality spoken response for the blind user with contextual follow-up suggestions",
    parameters: {
      type: "object",
      properties: {
        spoken: {
          type: "string",
          description: "Warm, crystal-clear, highly informative sentence(s) to be spoken out loud to the user.",
        },
        suggestions: {
          type: "array",
          minItems: 0,
          maxItems: 3,
          items: { type: "string" },
          description: "Follow-up questions or actions the user might want to ask next.",
        },
      },
      required: ["spoken"],
      additionalProperties: false,
    },
  },
};

type HistoryMsg = { role: "user" | "assistant"; text: string };

async function callGateway(
  model: string,
  userText: string,
  lang: Lang,
  imageDataUrl?: string,
  history: HistoryMsg[] = [],
  visualContext?: string,
  intent?: string,
) {
  const key = Deno.env.get("GOOGLE_API_KEY");
  if (!key) throw new Error("GOOGLE_API_KEY not configured");

  const messages: any[] = [{ role: "system", content: SYSTEM(lang) }];
  for (const m of history.slice(-6)) {
    if (!m?.text) continue;
    messages.push({ role: m.role, content: m.text });
  }

  const ctxLabel = lang === "ar" ? "[سياق المشهد الحي من الكاميرا]" : "[Live camera visual context]";
  const askLabel = lang === "ar" ? "[طلب المستخدم الكفيف]" : "[Blind user request]";
  const intentLine = intent
    ? (lang === "ar" ? `\n[الهدف المحدد]: ${intent}` : `\n[Intent]: ${intent}`)
    : "";
  const prefixText = visualContext
    ? `${ctxLabel}: ${visualContext}${intentLine}\n\n${askLabel}: ${userText}`
    : `${intentLine}\n${userText}`.trim();

  const userContent: any[] = [{ type: "text", text: prefixText }];
  if (imageDataUrl) userContent.push({ type: "image_url", image_url: { url: imageDataUrl } });
  messages.push({ role: "user", content: userContent });

  const body = {
    model,
    max_tokens: 500,
    messages,
    tools: [speakTool],
    tool_choice: { type: "function", function: { name: "speak" } },
  };

  const r = await fetch(GATEWAY, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (r.status === 429) throw new Error("RATE_LIMIT");
  if (r.status === 402) throw new Error("PAYMENT_REQUIRED");
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Gateway ${model} ${r.status}: ${t.slice(0, 200)}`);
  }

  const j = await r.json();
  const args = j?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (args) {
    const parsed = JSON.parse(args);
    if (!Array.isArray(parsed.suggestions)) parsed.suggestions = [];
    return { ...parsed, usage: j?.usage };
  }
  const txt = j?.choices?.[0]?.message?.content ?? "";
  if (typeof txt !== "string" || !txt.trim()) throw new Error("empty answer");
  return { spoken: txt.slice(0, 400), suggestions: [], usage: j?.usage };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req) });
  const who = await admit(req, 3 * 1024 * 1024);
  if (who instanceof Response) return who;
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...who.cors, "Content-Type": "application/json" } });

  try {
    const { text, image, history, visualContext, lang, intent } = await req.json();
    if (!text || typeof text !== "string") return json(400, { error: "text required" });
    const useLang: Lang = lang === "ar" ? "ar" : "en";
    const refused = await spend(who, FN, 20, 400);
    if (refused) return refused;

    const safeHistory: HistoryMsg[] = (Array.isArray(history) ? history : [])
      .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
      .map((m: any) => ({ role: m.role, text: m.text.slice(0, 1000) }));
    const short = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

    let quota = false;
    for (const model of MODELS) {
      try {
        const { usage, ...result } = await callGateway(
          model, text.slice(0, 1000), useLang,
          typeof image === "string" && image.startsWith("data:image/") ? image : undefined,
          safeHistory, short(visualContext, 1500), short(intent, 200),
        );
        const tin = Number(usage?.prompt_tokens ?? 0), tout = Number(usage?.completion_tokens ?? 0);
        logAiUsage(service, FN, who.userId, { kind: "chat", provider: "gemini", model, tokens_in: tin, tokens_out: tout, cost_usd: (tin * 0.1 + tout * 0.4) / 1e6 });
        return json(200, { ok: true, model, lang: useLang, ...result });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg === "RATE_LIMIT") quota = true;
        console.warn(`Chat model ${model} failed:`, msg);
      }
    }
    return quota ? json(429, { error: "busy", code: "rate_limit" }) : json(502, { error: "chat unavailable", code: "unavailable" });
  } catch (e) {
    console.error("blind-eye-chat error:", e);
    return json(500, { error: "error", code: "error" });
  }
});
