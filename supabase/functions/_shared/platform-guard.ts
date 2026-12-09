// Guard shared by the functions that serve the four connected platforms (future / mudam / khuta /
// bayan .afaqalilm.com): which browser origins may call, which platform an origin belongs to, who the
// signed-in user is, and how many AI calls that user has left today on that platform.
//
// The origin check is a browser-level guard only (a script can fake an Origin header); the real
// gate is the user's JWT plus the per-user daily limit, which every caller here enforces.
// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export const PLATFORM_APPS = ["future", "mudam", "khuta", "bayan"] as const;
export type PlatformApp = (typeof PLATFORM_APPS)[number];

export const PLATFORM_LABELS: Record<PlatformApp, string> = {
  future: "مستقبل الطلاب",
  mudam: "مُدام",
  khuta: "خطى التطوع",
  bayan: "بيان",
};

const MAIN_ORIGINS = [
  "https://afaqalilm.com",
  "https://www.afaqalilm.com",
  "https://galaxy-knowledge-hub.vercel.app",
  "https://althrow.com",
  "https://www.althrow.com",
];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Extra exact origins from a comma-separated secret, e.g. a Vercel preview URL under test. */
function envOrigins(name: string): string[] {
  return (Deno.env.get(name) ?? "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
}

/** The platform an origin belongs to, or null when the origin is not one of ours.
 * "main" = afaqalilm.com itself (خطى التطوع is still served from afaqalilm.com/khuta/ until it moves). */
export function appForOrigin(origin: string): PlatformApp | "main" | "local" | null {
  const m = /^https:\/\/(future|mudam|khuta|bayan)\.(afaqalilm|althrow)\.com$/.exec(origin);
  if (m) return m[1] as PlatformApp;
  if (MAIN_ORIGINS.includes(origin)) return "main";
  if (LOCAL.test(origin)) return "local";
  // PLATFORM_ORIGINS="bayan=https://bayan-platform-git-x.vercel.app,main=https://galaxy-…vercel.app"
  for (const pair of envOrigins("PLATFORM_ORIGINS")) {
    const [app, o] = pair.split("=");
    if (!o || o.replace(/\/$/, "") !== origin) continue;
    if (app === "main") return "main";
    if ((PLATFORM_APPS as readonly string[]).includes(app)) return app as PlatformApp;
  }
  return null;
}

export function corsFor(req: Request, methods = "POST, OPTIONS"): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const ok = origin && appForOrigin(origin) !== null;
  return {
    ...(ok ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-user-token, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Max-Age": "86400",
  };
}

/** A browser call from a foreign site is refused outright. A server-to-server call (no Origin
 * header, e.g. a platform's own API route forwarding the user's token) is allowed; the JWT decides. */
export function originRefused(req: Request): boolean {
  const origin = req.headers.get("Origin");
  return !!origin && appForOrigin(origin) === null;
}

export const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

/** The signed-in user behind the request's Bearer token, or null (anon key, expired, missing). */
export async function userFromRequest(req: Request): Promise<{ id: string; email: string | null } | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || token.split(".").length !== 3) return null;
  const { data, error } = await service.auth.getUser(token);
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

/** Start of today in Amman, as an ISO timestamp (the daily limit resets at local midnight). */
export function ammanDayStart(now = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(now); // YYYY-MM-DD
  // Amman is UTC+3 all year since 2022
  return new Date(`${day}T00:00:00+03:00`).toISOString();
}

/** How many calls this user made today under `fn` (successful calls only: ai_usage_log rows). */
export async function usedToday(fn: string, userId: string): Promise<number> {
  const { count, error } = await service.from("ai_usage_log")
    .select("id", { count: "exact", head: true })
    .eq("fn", fn).eq("user_id", userId).gte("created_at", ammanDayStart());
  if (error) {
    console.warn("usedToday", error.message);
    return 0; // never lock users out because the counter failed
  }
  return count ?? 0;
}

export function dailyLimit(app: string, fallback: number): number {
  const v = Number(Deno.env.get(`PLATFORM_AI_LIMIT_${app.toUpperCase()}`) ?? Deno.env.get("PLATFORM_AI_DAILY_LIMIT"));
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : fallback;
}

export const jsonResponse = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsFor(req), "Content-Type": "application/json; charset=utf-8" } });
