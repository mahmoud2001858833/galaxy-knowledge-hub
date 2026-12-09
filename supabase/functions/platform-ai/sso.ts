// One login for the connected platforms. The main site (afaqalilm.com/sso) calls this with the signed-in
// user's token and the platform URL to return to; this answers with that URL plus a one-time login
// token (#sso_token=…) that the platform exchanges with supabase.auth.verifyOtp for its OWN session.
// The platform never receives the main site's refresh token, and a token is only ever issued for a
// return URL on our own domains (a phishing page cannot ask for one).
//
// On *.afaqalilm.com the platforms also share the session cookie (.afaqalilm.com), so a user who is
// already signed in never needs this round trip there; it is what makes previews and localhost work.
//
// POST /platform-ai/sso { to: "https://bayan.afaqalilm.com/…" }  →  { url }
import { corsFor, jsonResponse, originRefused, service, userFromRequest } from "../_shared/platform-guard.ts";

/** Strict: a login token may only go to one of our platforms (or a dev machine / an origin the owner
 * listed in the PLATFORM_ORIGINS secret as "app=https://…"). */
function returnAllowed(to: URL): boolean {
  if (/^https:\/\/(future|mudam|khuta|bayan)\.(afaqalilm|althrow)\.com$/.test(to.origin)) return true;
  if (/^https:\/\/(www\.)?(afaqalilm|althrow)\.com$/.test(to.origin) && to.pathname.startsWith("/khuta")) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(to.origin)) return true;
  // only platform entries ("future=https://…"), never "main=…"
  const extra = (Deno.env.get("PLATFORM_ORIGINS") ?? "").split(",")
    .map((p) => p.trim().split("="))
    .filter(([app, o]) => o && ["future", "mudam", "khuta", "bayan"].includes(app))
    .map(([, o]) => o.replace(/\/$/, ""));
  return extra.includes(to.origin);
}

export async function handleSso(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsFor(req) });
  if (req.method !== "POST") return jsonResponse(req, 405, { error: "Method not allowed" });
  if (originRefused(req)) return jsonResponse(req, 403, { error: "forbidden" });

  const user = await userFromRequest(req);
  if (!user) return jsonResponse(req, 401, { error: "سجّل الدخول أولاً", code: "auth_required" });
  if (!user.email) return jsonResponse(req, 400, { error: "حسابك بدون بريد إلكتروني، تواصل مع الإدارة" });

  let to: URL;
  try {
    const body = await req.json();
    to = new URL(String(body?.to ?? ""));
  } catch {
    return jsonResponse(req, 400, { error: "رابط الرجوع غير صالح" });
  }
  if (!returnAllowed(to)) return jsonResponse(req, 403, { error: "رابط الرجوع ليس من منصاتنا" });

  // generateLink only creates the token: no email is sent
  const { data, error } = await service.auth.admin.generateLink({ type: "magiclink", email: user.email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) {
    console.warn("platform-sso generateLink", error?.message);
    return jsonResponse(req, 500, { error: "تعذّر تجهيز الدخول، جرّب مرة ثانية" });
  }
  to.hash = `sso_token=${encodeURIComponent(hashed)}`;
  return jsonResponse(req, 200, { url: to.toString() });
}
