// Who may use the Blind Eye functions, and how much. The pages are behind Damij's sign-in, so every
// real call carries a user's token: anyone else is refused (the Origin header alone is easily faked),
// and each user has a per-minute and a daily limit.
//
// blind-eye-chat and blind-eye-voice import this file too: after changing it, redeploy all three.
// deno-lint-ignore-file no-explicit-any
import { corsFor, originRefused, usedToday, userFromRequest } from "../_shared/platform-guard.ts";
import { Limits } from "./limits.ts";

export type Caller = { userId: string; cors: Record<string, string> };

const limits = new Limits();
// the user's count is read from ai_usage_log once, then kept here: walking makes a call every second or so
const counted = new Map<string, number>();

/** The caller, or the response that turns them away. Call `spend` before doing paid work. */
export async function admit(req: Request, maxBytes: number): Promise<Caller | Response> {
  const cors = corsFor(req);
  const refuse = (status: number, code: string, message: string) =>
    new Response(JSON.stringify({ error: message, code }), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return refuse(405, "method", "POST only");
  if (originRefused(req)) return refuse(403, "origin", "This site may not use this service");
  if (Number(req.headers.get("content-length") || 0) > maxBytes) return refuse(413, "too_large", "Request too large");
  const user = await cachedUser(req);
  if (!user) return refuse(401, "sign_in", "Sign in required");
  return { userId: user, cors };
}

/** Count one paid call. Returns the refusal when a limit is reached, otherwise null. */
export async function spend(c: Caller, fn: string, perMinute: number, perDay: number): Promise<Response | null> {
  const key = `${fn}|${c.userId}`;
  if (!counted.has(key)) {
    if (counted.size > 5000) counted.clear();
    counted.set(key, 1);
    limits.seed(key, await usedToday(fn, c.userId), Date.now());
  }
  const hit = limits.take(key, perMinute, perDay, Date.now());
  if (!hit) return null;
  return new Response(JSON.stringify({ error: hit, code: hit }), {
    status: 429,
    headers: { ...c.cors, "Content-Type": "application/json", ...(hit === "rate_limit" ? { "Retry-After": "10" } : {}) },
  });
}

// the same token arrives with every frame: look it up once every few minutes
const tokens = new Map<string, { id: string; until: number }>();
async function cachedUser(req: Request): Promise<string | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const known = tokens.get(token);
  if (known && known.until > Date.now()) return known.id;
  const id = (await userFromRequest(req))?.id ?? null;
  // only a success is remembered: a hiccup must not lock a user out for minutes
  if (!id) return null;
  if (tokens.size > 2000) tokens.clear();
  tokens.set(token, { id, until: Date.now() + 5 * 60_000 });
  return id;
}
