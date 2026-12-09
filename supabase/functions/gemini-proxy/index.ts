// Server-side relay to the Gemini API so the Google key never reaches the browser.
// The request body is a normal Gemini `generateContent` payload; the response
// (JSON or SSE stream) is passed back unchanged so existing client parsing keeps working.
//
// Locked down (it used to answer any site): only our own origins (afaqalilm.com, the connected
// platforms, localhost, PLATFORM_ORIGINS) may call it from a browser; a call with no Origin header
// must carry a signed-in user's token; and a signed-in user has a daily limit. Anonymous visitors on
// afaqalilm.com still work, because several assistants are open to visitors before they sign in.
import { corsFor, dailyLimit, originRefused, service, usedToday, userFromRequest } from "../_shared/platform-guard.ts";
import { logAiUsage } from "../_shared/ai-gateway.ts";

const FN = "gemini-proxy";
const DEFAULT_DAILY = 200;

// Flash-Lite only: the cheapest models available to new Google keys
// (gemini-2.5-* is closed to new accounts). 3.1 first; 3.5 if 3.1 answers 404 for this key.
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
const MAX_BODY_BYTES = 8 * 1024 * 1024; // room for one inline image
const MAX_OUTPUT_TOKENS = 8192;

Deno.serve(async (req) => {
  const corsHeaders = corsFor(req);
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: { message: "Method not allowed" } });
  if (originRefused(req)) return json(403, { error: { message: "This site may not use this service" } });

  const user = await userFromRequest(req);
  if (!user && !req.headers.get("Origin")) {
    return json(401, { error: { message: "Sign in required" } });
  }
  if (user) {
    const limit = dailyLimit("GEMINI_PROXY", DEFAULT_DAILY);
    if ((await usedToday(FN, user.id)) >= limit) {
      return json(429, { error: { message: `وصلت للحد اليومي (${limit} طلب). بيرجع العدّاد بكرا.`, code: "daily_limit" } });
    }
  }

  const apiKey = Deno.env.get("GOOGLE_API_KEY") || Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return json(500, { error: { message: "AI key is not configured on the server" } });

  const url = new URL(req.url);
  // The requested model is ignored on purpose: every call uses the cheap Flash-Lite list above.
  const stream = url.searchParams.get("stream") === "1";

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: { message: "Request too large" } });

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json(400, { error: { message: "Invalid JSON" } });
  }
  if (!Array.isArray(payload?.contents) || payload.contents.length === 0) {
    return json(400, { error: { message: "contents is required" } });
  }

  payload.generationConfig = { ...(payload.generationConfig ?? {}) };
  const asked = Number(payload.generationConfig.maxOutputTokens) || MAX_OUTPUT_TOKENS;
  payload.generationConfig.maxOutputTokens = Math.min(asked, MAX_OUTPUT_TOKENS);

  const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";
  let upstream: Response | null = null;
  let model = MODELS[0];
  for (const m of MODELS) {
    model = m;
    upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(payload),
      signal: req.signal,
    });
    if (upstream.status !== 404) break; // 404 = model not available for this key
  }
  upstream = upstream!;

  if (upstream.ok) {
    // tokens are known only for non-streamed answers; a streamed one is still counted as a call
    let tin = 0, tout = 0;
    if (!stream) {
      const text = await upstream.text();
      try {
        const u = JSON.parse(text)?.usageMetadata;
        tin = Number(u?.promptTokenCount ?? 0);
        tout = Number(u?.candidatesTokenCount ?? 0);
      } catch { /* pass the body through as-is */ }
      logAiUsage(service, FN, user?.id ?? null, { kind: "chat", provider: "gemini", model, tokens_in: tin, tokens_out: tout, cost_usd: (tin * 0.1 + tout * 0.4) / 1e6 });
      return new Response(text, {
        status: upstream.status,
        headers: { ...corsHeaders, "Content-Type": upstream.headers.get("Content-Type") ?? "application/json", "x-gemini-model": model },
      });
    }
    logAiUsage(service, FN, user?.id ?? null, { kind: "chat", provider: "gemini", model });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      ...corsHeaders,
      "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      "x-gemini-model": model,
    },
  });
});
