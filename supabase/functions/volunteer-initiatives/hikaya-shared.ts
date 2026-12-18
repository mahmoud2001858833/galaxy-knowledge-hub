import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
export const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
export const service = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

export const TABLE = "hikaya_entries";

export const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });

export const fail = (error: string, status = 400, code?: string) =>
  json({ ok: false, error, code }, status);

export type Row = Record<string, any>;

export const str = (v: unknown, max: number) =>
  (typeof v === "string" ? v : "").trim().slice(0, max);

export function getGeminiKey(): string {
  const k =
    Deno.env.get("GOOGLE_API_KEY") ||
    Deno.env.get("GEMINI_API_KEY_NEW") ||
    Deno.env.get("GEMINI_API_KEY") ||
    Deno.env.get("GOOGLE_AI_API_KEY") ||
    "";
  if (!k) throw new Error("GOOGLE_API_KEY is not configured");
  return k;
}

export function getImageGeminiKey(): string {
  return Deno.env.get("GOOGLE_API_KEY") || Deno.env.get("IMAGE_GENERATOR_API_KEY") || getGeminiKey();
}

export async function callerId(req: Request): Promise<string> {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const d = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`hikaya:${ip}:${SERVICE_KEY.slice(-12)}`),
  );
  return btoa(String.fromCharCode(...new Uint8Array(d))).slice(0, 22);
}

/** Constant-time check against optional HIKAYA_JUDGE_PASSCODE env secret. */
export function isJudgePasscode(code: unknown): boolean {
  const expected = (Deno.env.get("HIKAYA_JUDGE_PASSCODE") || "").trim();
  const given = typeof code === "string" ? code.trim() : "";
  if (!expected || !given || expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  }
  return diff === 0;
}

export async function consumeQuota(
  caller: string,
  kind: "restore" | "live_voice" | "guide_image" | "guide_plan" | "guide_identify",
  callerHourlyLimit: number,
  dailyLimit: number,
  judgePasscode?: unknown,
): Promise<{ allowed: boolean; judge: boolean; reason?: string }> {
  const judge = isJudgePasscode(judgePasscode);
  const { data, error } = await service.rpc("hikaya_ai_quota_consume", {
    p_caller: caller,
    p_kind: kind,
    p_caller_hourly_limit: callerHourlyLimit,
    p_daily_limit: dailyLimit,
    p_is_judge: judge,
  });
  if (error) {
    console.warn("hikaya_ai_quota_consume:", error.message);
    // Allow gracefully if migration hasn't been pushed yet in dev
    return { allowed: true, judge };
  }
  const row = (data ?? {}) as { allowed?: boolean; reason?: string; judge?: boolean };
  return {
    allowed: row.allowed !== false,
    judge: !!row.judge,
    reason: row.reason,
  };
}

export async function requirePlatformAdmin(req: Request): Promise<{ ok: true; userId: string } | { ok: false; res: Response }> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = token ? await service.auth.getUser(token) : { data: { user: null } };
  if (!u?.user) return { ok: false, res: fail("سجّل الدخول أولاً.", 401) };
  const { data: isAdmin } = await service.rpc("is_platform_admin", { _user_id: u.user.id });
  if (isAdmin !== true) return { ok: false, res: fail("هذه العملية للإدارة فقط.", 403) };
  return { ok: true, userId: u.user.id };
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Normalize truncated Matryoshka vectors to unit L2 norm for cosine similarity. */
export function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (const v of vec) sumSq += v * v;
  const norm = Math.sqrt(sumSq);
  if (!norm || !Number.isFinite(norm)) return vec;
  return vec.map((v) => v / norm);
}

export function vectorLiteral(vec: number[]): string {
  return `[${vec.map((n) => (Number.isFinite(n) ? Number(n.toFixed(6)) : 0)).join(",")}]`;
}
