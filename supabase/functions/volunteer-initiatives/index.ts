// «أخوة التطوع» — public API for the خطى التطوع site (no login).
//
//   POST {action:"submit", ...}        propose an initiative → pending; the principal gets an email with
//                                      approve / reject links (signed). Nobody else is told.
//   POST {action:"status", id, phone}  the organizer checks their request
//   POST {action:"list"}               approved, upcoming initiatives (no phones / emails)
//   POST {action:"join", id, name, phone}
//   POST {action:"log_hours", name, phone, activity, worked_on, hours, note?, initiative_id?}   → pending
//   POST {action:"hours_status", ids, phone}   the volunteer checks their hours
//   POST {action:"guide", messages:[{role,content}]}   the AI guide (rate limited, knows the open list)
//   GET  ?decide=approve|reject&id=…&t=…   the principal's decision link → small Arabic page
//   POST {action:"admin_decide", id, decision:"approve"|"reject"|"cancel", note?}   platform admin only (JWT)
//   POST {action:"admin_decide_hours", id, decision:"approve"|"reject", note?}        platform admin only (JWT)
//
// Phones and emails stay here: responses never include them.
import { handleHikaya } from "./hikaya.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const ADMIN_EMAIL = "jowmahmoud6@gmail.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const service = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

export const CATEGORIES: Record<string, string> = {
  education: "تعليم وتدريب", environment: "بيئة وتشجير", health: "صحة ورعاية", community: "مجتمع وأسرة",
  tech: "تقنية ورقمنة", relief: "إغاثة وطرود خير", other: "أخرى",
};
export const ORGANIZER_TYPES: Record<string, string> = {
  individual: "فرد / مبادرة شبابية", company: "شركة", ngo: "جمعية أو منظمة", school: "مدرسة أو جامعة", government: "جهة حكومية",
};
export const GOVERNORATES: Record<string, string> = {
  all: "كل المحافظات",
  amman: "عمّان", irbid: "إربد", zarqa: "الزرقاء", balqa: "البلقاء", mafraq: "المفرق", jerash: "جرش",
  ajloun: "عجلون", madaba: "مادبا", karak: "الكرك", tafilah: "الطفيلة", maan: "معان", aqaba: "العقبة",
};

const PHONE = /^07[789]\d{7}$/;
const normPhone = (p: unknown) => String(p ?? "").replace(/[\s-]/g, "").replace(/^\+?962/, "0").replace(/^00962/, "0");
const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const ammanTime = (iso: string) =>
  new Date(iso).toLocaleString("ar-JO", { timeZone: "Asia/Amman", dateStyle: "full", timeStyle: "short" });

// ---------------------------------------------------------------- signed decision links
async function sign(id: string, decision: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`volunteer:${id}:${decision}`));
  return btoa(String.fromCharCode(...new Uint8Array(mac))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const decideLink = async (id: string, d: "approve" | "reject") =>
  `${SUPABASE_URL}/functions/v1/volunteer-initiatives?decide=${d}&id=${id}&t=${await sign(id, d)}`;

async function sendEmail(to: string, subject: string, html: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return false;
  const from = Deno.env.get("TEAM_EMAIL_FROM") ?? "آفاق العلم <onboarding@resend.dev>";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!r.ok) console.error("resend", r.status, (await r.text()).slice(0, 200));
  return r.ok;
}

const page = (title: string, body: string) =>
  new Response(
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;background:#f5f5f4;color:#0f172a;margin:0;display:grid;place-items:center;min-height:100vh}
main{background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:32px;max-width:440px;margin:16px;line-height:1.8}h1{font-size:22px;margin:0 0 8px}p{margin:0;color:#475569}</style></head>
<body><main><h1>${esc(title)}</h1><p>${body}</p></main></body></html>`,
    { headers: { ...CORS, "Content-Type": "text/html; charset=utf-8" } },
  );

// ---------------------------------------------------------------- actions
type Row = Record<string, any>;
const publicView = (r: Row, joined: number) => ({
  id: r.id, title: r.title, summary: r.summary,
  category: r.category, category_label: CATEGORIES[r.category] ?? r.category,
  governorate: r.governorate, governorate_label: GOVERNORATES[r.governorate] ?? r.governorate,
  location: r.location, starts_at: r.starts_at, ends_at: r.ends_at,
  capacity: r.capacity, joined, seats_left: Math.max(0, r.capacity - joined),
  organizer_name: r.organizer_name,
  organizer_type: r.organizer_type, organizer_type_label: ORGANIZER_TYPES[r.organizer_type] ?? r.organizer_type,
  organization_name: r.organization_name, remote: r.remote, skills: r.skills ?? [],
});

async function submit(b: Row) {
  if (str(b.website, 200)) return json({ ok: true, id: crypto.randomUUID(), status: "pending" }); // honeypot
  const phone = normPhone(b.organizer_phone);
  const email = str(b.organizer_email, 200) || null;
  const row = {
    title: str(b.title, 120), summary: str(b.summary, 1500), category: str(b.category, 20),
    governorate: str(b.governorate, 20), location: str(b.location, 200),
    starts_at: b.starts_at, ends_at: b.ends_at || null, capacity: Number(b.capacity),
    organizer_name: str(b.organizer_name, 80), organizer_phone: phone, organizer_email: email,
    organizer_type: str(b.organizer_type, 20) || "individual",
    organization_name: str(b.organization_name, 120) || null,
    remote: b.remote === true,
    skills: (Array.isArray(b.skills) ? b.skills : []).map((x: unknown) => str(x, 40)).filter(Boolean).slice(0, 8),
  };
  const errors: Record<string, string> = {};
  if (row.title.length < 3) errors.title = "اكتب عنواناً من 3 أحرف على الأقل.";
  if (row.summary.length < 20) errors.summary = "صف المبادرة في 20 حرفاً على الأقل.";
  if (!CATEGORIES[row.category]) errors.category = "اختر مجال المبادرة.";
  if (!GOVERNORATES[row.governorate]) errors.governorate = "اختر المحافظة.";
  if (row.location.length < 3) errors.location = "اكتب مكان المبادرة.";
  const start = Date.parse(String(row.starts_at ?? ""));
  if (!Number.isFinite(start) || start < Date.now() + 60 * 60_000) errors.starts_at = "الموعد يجب أن يكون بعد ساعة على الأقل من الآن.";
  if (row.ends_at && !(Date.parse(String(row.ends_at)) > start)) errors.ends_at = "وقت الانتهاء يجب أن يكون بعد البداية.";
  if (!Number.isInteger(row.capacity) || row.capacity < 1 || row.capacity > 500) errors.capacity = "عدد المشاركين من 1 إلى 500.";
  if (row.organizer_name.length < 2) errors.organizer_name = "اكتب اسمك.";
  if (!ORGANIZER_TYPES[row.organizer_type]) errors.organizer_type = "اختر نوع الجهة.";
  if (row.organizer_type !== "individual" && (row.organization_name ?? "").length < 2) errors.organization_name = "اكتب اسم الجهة.";
  if (!PHONE.test(phone)) errors.organizer_phone = "رقم أردني صحيح يبدأ بـ 077 أو 078 أو 079 (10 أرقام).";
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.organizer_email = "البريد الإلكتروني غير صحيح.";
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  // abuse limits: 3 open requests per phone, 30 new requests per hour overall
  const { count: mine } = await service.from("volunteer_initiatives").select("id", { count: "exact", head: true })
    .eq("organizer_phone", phone).eq("status", "pending");
  if ((mine ?? 0) >= 3) return json({ ok: false, error: "عندك 3 طلبات قيد المراجعة. انتظر الرد عليها أولاً." }, 429);
  const { count: hour } = await service.from("volunteer_initiatives").select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((hour ?? 0) >= 30) return json({ ok: false, error: "ضغط كبير على الطلبات الآن. حاول بعد قليل." }, 429);

  const { data, error } = await service.from("volunteer_initiatives").insert(row).select("*").single();
  if (error) {
    console.error("insert", error);
    return json({ ok: false, error: "تعذّر حفظ الطلب. تأكد من البيانات وحاول مجدداً." }, 400);
  }
  const r = data as Row;
  const [yes, no] = await Promise.all([decideLink(r.id, "approve"), decideLink(r.id, "reject")]);
  await sendEmail(ADMIN_EMAIL, `طلب مبادرة تطوعية: ${r.title}`, `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8;color:#0f172a">
<h2 style="margin:0 0 8px">طلب مبادرة جديدة — أخوة التطوع</h2>
<p><b>${esc(r.title)}</b> · ${esc(CATEGORIES[r.category])} · ${esc(GOVERNORATES[r.governorate])}</p>
<p>${esc(r.summary).replace(/\n/g, "<br>")}</p>
<p><b>المكان:</b> ${esc(r.location)}<br><b>الموعد:</b> ${esc(ammanTime(r.starts_at))}${r.ends_at ? ` حتى ${esc(ammanTime(r.ends_at))}` : ""}<br><b>العدد المطلوب:</b> ${r.capacity}</p>
<p><b>الجهة:</b> ${esc(ORGANIZER_TYPES[r.organizer_type] ?? "")}${r.organization_name ? ` — ${esc(r.organization_name)}` : ""}${r.remote ? " · عن بُعد" : ""}</p>
<p><b>صاحب المبادرة:</b> ${esc(r.organizer_name)} · <span dir="ltr">${esc(r.organizer_phone)}</span>${r.organizer_email ? ` · ${esc(r.organizer_email)}` : ""}</p>
<p style="margin-top:20px"><a href="${yes}" style="background:#047857;color:#fff;padding:10px 22px;border-radius:10px;text-decoration:none;font-weight:bold">موافقة ونشر</a>
&nbsp; <a href="${no}" style="background:#b91c1c;color:#fff;padding:10px 22px;border-radius:10px;text-decoration:none;font-weight:bold">رفض</a></p>
</div>`);
  return json({ ok: true, id: r.id, status: "pending" });
}

async function status(b: Row) {
  const { data } = await service.from("volunteer_initiatives").select("id,title,status,decision_note,organizer_phone,starts_at,capacity")
    .eq("id", str(b.id, 40)).maybeSingle();
  if (!data || (data as Row).organizer_phone !== normPhone(b.phone)) return json({ ok: false, error: "لم نجد طلباً بهذا الرقم." }, 404);
  const d = data as Row;
  const { count: joined } = await service.from("volunteer_initiative_participants").select("id", { count: "exact", head: true })
    .eq("initiative_id", d.id);
  return json({ ok: true, id: d.id, title: d.title, status: d.status, note: d.decision_note, starts_at: d.starts_at, joined: joined ?? 0, capacity: d.capacity });
}

async function list() {
  const { data, error } = await service.from("volunteer_initiatives").select("*").eq("status", "approved")
    .gte("starts_at", new Date(Date.now() - 12 * 3600_000).toISOString()).order("starts_at").limit(100);
  if (error) return json({ ok: false, error: "تعذّر تحميل المبادرات." }, 500);
  const rows = (data ?? []) as Row[];
  const counts = new Map<string, number>();
  if (rows.length) {
    const { data: parts } = await service.from("volunteer_initiative_participants").select("initiative_id").in("initiative_id", rows.map((r) => r.id));
    for (const p of (parts ?? []) as Row[]) counts.set(p.initiative_id, (counts.get(p.initiative_id) ?? 0) + 1);
  }
  return json({ ok: true, initiatives: rows.map((r) => publicView(r, counts.get(r.id) ?? 0)) });
}

async function join(b: Row) {
  const phone = normPhone(b.phone);
  const name = str(b.name, 80);
  if (name.length < 2) return json({ ok: false, error: "اكتب اسمك." }, 400);
  if (!PHONE.test(phone)) return json({ ok: false, error: "رقم أردني صحيح يبدأ بـ 077 أو 078 أو 079." }, 400);
  const { data, error } = await service.rpc("volunteer_initiative_join", { p_id: str(b.id, 40), p_name: name, p_phone: phone });
  if (error) return json({ ok: false, error: "تعذّر التسجيل. حاول مجدداً." }, 500);
  const msg: Record<string, [number, string]> = {
    joined: [200, "تم تسجيلك! سيتواصل معك صاحب المبادرة قبل الموعد."],
    already: [200, "أنت مسجّل في هذه المبادرة مسبقاً."],
    full: [409, "اكتمل العدد في هذه المبادرة."],
    ended: [409, "انتهى موعد هذه المبادرة."],
    not_found: [404, "المبادرة غير متاحة."],
  };
  const [code, text] = msg[String(data)] ?? [500, "حدث خطأ."];
  return json({ ok: code === 200, result: data, message: text }, code);
}

// ---------------------------------------------------------------- volunteer hours
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const ammanDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman" }).format(d);

async function logHours(b: Row) {
  const phone = normPhone(b.phone);
  const initiative = UUID.test(String(b.initiative_id ?? "")) ? String(b.initiative_id) : null;
  const row: Row = {
    activity: str(b.activity, 160), worked_on: str(b.worked_on, 10), hours: Math.round(Number(b.hours) * 10) / 10,
    name: str(b.name, 80), phone, note: str(b.note, 500) || null, initiative_id: null,
  };
  const errors: Record<string, string> = {};
  if (row.activity.length < 3) errors.activity = "اكتب اسم النشاط.";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(row.worked_on) ? Date.parse(`${row.worked_on}T00:00:00Z`) : NaN;
  if (!Number.isFinite(day) || row.worked_on > ammanDay(new Date())) errors.worked_on = "اختر تاريخاً صحيحاً لا يتجاوز اليوم.";
  else if (day < Date.now() - 366 * 86400_000) errors.worked_on = "نقبل ساعات آخر سنة فقط.";
  if (!(row.hours >= 0.5 && row.hours <= 12)) errors.hours = "من نصف ساعة إلى 12 ساعة.";
  if (row.name.length < 2) errors.name = "اكتب اسمك.";
  if (!PHONE.test(phone)) errors.phone = "رقم أردني صحيح يبدأ بـ 077 أو 078 أو 079.";
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  const [{ count: mine }, { count: hour }] = await Promise.all([
    service.from("volunteer_hours").select("id", { count: "exact", head: true }).eq("phone", phone).eq("status", "pending"),
    service.from("volunteer_hours").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3600_000).toISOString()),
  ]);
  if ((mine ?? 0) >= 10) return json({ ok: false, error: "عندك 10 تسجيلات بانتظار الاعتماد. انتظر الرد عليها أولاً." }, 429);
  if ((hour ?? 0) >= 100) return json({ ok: false, error: "ضغط كبير على الطلبات الآن. حاول بعد قليل." }, 429);

  if (initiative) { // keep the link only when this phone really joined
    const { data: p } = await service.from("volunteer_initiative_participants").select("id").eq("initiative_id", initiative).eq("phone", phone).maybeSingle();
    if (p) row.initiative_id = initiative;
  }
  const { data, error } = await service.from("volunteer_hours").insert(row).select("id,code").single();
  if (error) {
    console.error("log_hours", error);
    return json({ ok: false, error: "تعذّر حفظ الساعات. حاول مجدداً." }, 500);
  }
  return json({ ok: true, id: (data as Row).id, code: (data as Row).code, status: "pending" });
}

async function hoursStatus(b: Row) {
  const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).filter((id: string) => UUID.test(id)).slice(0, 50);
  const phone = normPhone(b.phone);
  if (!ids.length || !PHONE.test(phone)) return json({ ok: true, entries: [] });
  const { data, error } = await service.from("volunteer_hours").select("id,status,decision_note").in("id", ids).eq("phone", phone);
  if (error) return json({ ok: false, error: "تعذّر تحميل الساعات." }, 500);
  return json({ ok: true, entries: ((data ?? []) as Row[]).map((r) => ({ id: r.id, status: r.status, note: r.decision_note })) });
}

const STATUS_LABEL: Record<string, string> = { approved: "موافَق عليها", rejected: "مرفوضة", cancelled: "ملغاة", pending: "قيد المراجعة" };

/** Move an initiative from one status to the next and tell the organizer by email. null = it was not in `from`. */
async function applyDecision(id: string, from: string, next: "approved" | "rejected" | "cancelled", note: string | null) {
  const { data } = await service.from("volunteer_initiatives")
    .update({ status: next, decided_at: new Date().toISOString(), ...(note ? { decision_note: note } : {}) })
    .eq("id", id).eq("status", from).select("*").maybeSingle();
  if (!data) return null;
  const r = data as Row;
  if (r.organizer_email) {
    const noteHtml = note ? `<p><b>ملاحظة الإدارة:</b> ${esc(note)}</p>` : "";
    const body = {
      approved: `<p>أهلاً ${esc(r.organizer_name)}، تمت الموافقة على مبادرتك «${esc(r.title)}» وصارت ظاهرة للناس للمشاركة.</p>`,
      rejected: `<p>أهلاً ${esc(r.organizer_name)}، نعتذر، لم تتم الموافقة على مبادرتك «${esc(r.title)}» هذه المرة.</p>`,
      cancelled: `<p>أهلاً ${esc(r.organizer_name)}، تم إلغاء نشر مبادرتك «${esc(r.title)}» على المنصة.</p>`,
    }[next];
    await sendEmail(r.organizer_email, next === "approved" ? `تمت الموافقة على مبادرتك: ${r.title}` : `بخصوص مبادرتك: ${r.title}`,
      `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8">${body}${noteHtml}</div>`);
  }
  return r;
}

async function decide(url: URL) {
  const id = url.searchParams.get("id") ?? "";
  const d = url.searchParams.get("decide");
  const t = url.searchParams.get("t") ?? "";
  if ((d !== "approve" && d !== "reject") || !/^[0-9a-f-]{36}$/.test(id) || t !== (await sign(id, d))) {
    return page("رابط غير صالح", "هذا الرابط غير صحيح أو تم تعديله.");
  }
  const next = d === "approve" ? "approved" : "rejected";
  const r = await applyDecision(id, "pending", next, null);
  if (!r) {
    const { data: cur } = await service.from("volunteer_initiatives").select("title,status").eq("id", id).maybeSingle();
    if (!cur) return page("غير موجود", "لم نجد هذه المبادرة.");
    return page("تم القرار مسبقاً", `«${esc((cur as Row).title)}» ${STATUS_LABEL[(cur as Row).status as string]} من قبل.`);
  }
  return next === "approved"
    ? page("تمت الموافقة ✓", `«${esc(r.title)}» صارت منشورة، والناس تقدر تشارك فيها الآن.`)
    : page("تم الرفض", `«${esc(r.title)}» لن تظهر للناس.`);
}

/** The signed-in platform admin's id, or the response that refuses them. */
async function requireAdmin(req: Request): Promise<string | Response> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = token ? await service.auth.getUser(token) : { data: { user: null } };
  if (!u?.user) return json({ ok: false, error: "سجّل الدخول أولاً." }, 401);
  const { data: isAdmin } = await service.rpc("is_platform_admin", { _user_id: u.user.id });
  if (isAdmin !== true) return json({ ok: false, error: "هذه العملية للإدارة فقط." }, 403);
  return u.user.id;
}

/** From the admin panel (/admin → خطى التطوع): approve or reject hours; a decision can be corrected later. */
async function adminDecideHours(req: Request, b: Row) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const next = ({ approve: "approved", reject: "rejected" } as Record<string, string>)[String(b.decision)];
  const id = str(b.id, 36);
  if (!next || !UUID.test(id)) return json({ ok: false, error: "طلب غير صحيح." }, 400);
  const { data, error } = await service.from("volunteer_hours")
    .update({ status: next, decision_note: str(b.note, 500) || null, decided_at: new Date().toISOString(), decided_by: admin })
    .eq("id", id).select("id,status").maybeSingle();
  if (error) return json({ ok: false, error: "تعذّر حفظ القرار." }, 500);
  if (!data) return json({ ok: false, error: "لم نجد هذا التسجيل." }, 404);
  return json({ ok: true, id, status: next });
}

/** From the admin panel: approve, reject or cancel an initiative. */
async function adminDecide(req: Request, b: Row) {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;

  const id = str(b.id, 36);
  const moves: Record<string, [string, "approved" | "rejected" | "cancelled"]> = {
    approve: ["pending", "approved"], reject: ["pending", "rejected"], cancel: ["approved", "cancelled"],
  };
  const move = moves[String(b.decision)];
  if (!move || !/^[0-9a-f-]{36}$/.test(id)) return json({ ok: false, error: "طلب غير صحيح." }, 400);
  const note = str(b.note, 500) || null;
  const r = await applyDecision(id, move[0], move[1], note);
  if (!r) {
    const { data: cur } = await service.from("volunteer_initiatives").select("status").eq("id", id).maybeSingle();
    return json({ ok: false, error: cur ? `المبادرة ${STATUS_LABEL[(cur as Row).status as string]} حالياً.` : "لم نجد هذه المبادرة." }, 409);
  }
  return json({ ok: true, id: r.id, status: r.status, emailed: !!r.organizer_email });
}


// ---------------------------------------------------------------- the AI guide
type Msg = { role: "user" | "assistant"; content: string };
type Provider = { name: string; url: string; key: string; model: string };

function providers(): Provider[] {
  const list: Provider[] = [];
  const u = Deno.env.get("ADMIN_BRAIN_LLM_URL"), k = Deno.env.get("ADMIN_BRAIN_LLM_KEY");
  let models = (Deno.env.get("ADMIN_BRAIN_LLM_MODEL") ?? "").split(",").map((m) => m.trim()).filter(Boolean);
  if (u?.includes("groq.com") && !models.includes("openai/gpt-oss-20b")) models = [...models, "openai/gpt-oss-20b"];
  if (u && k) for (const m of models) list.push({ name: m.split("/").pop()!, url: u, key: k, model: m });
  const cfAcc = Deno.env.get("ADMIN_BRAIN_CF_ACCOUNT_ID"), cfTok = Deno.env.get("ADMIN_BRAIN_CF_TOKEN");
  if (cfAcc && cfTok) list.push({ name: "cloudflare", url: `https://api.cloudflare.com/client/v4/accounts/${cfAcc}/ai/v1/chat/completions`, key: cfTok, model: Deno.env.get("ADMIN_BRAIN_CF_MODEL") || "@cf/meta/llama-4-scout-17b-16e-instruct" });
  const g = Deno.env.get("GOOGLE_API_KEY") || Deno.env.get("ADMIN_BRAIN_GEMINI_KEY");
  if (g) list.push({ name: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: g, model: Deno.env.get("ADMIN_BRAIN_GEMINI_MODEL") || "gemini-3.1-flash-lite" });
  return list;
}

async function callerId(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`khuta:${ip}:${SERVICE_KEY.slice(-12)}`));
  return btoa(String.fromCharCode(...new Uint8Array(d))).slice(0, 22);
}

const GUIDE_PROMPT = (list: string) => `أنت «المرشد» في منصة «خطى التطوع»، منصة أردنية مستقلة للتطوع.
تحكي بلهجة أردنية بيضاء، ودود ومختصر (٣–٦ أسطر)، وتسأل سؤال واحد واضح لما تحتاج معلومة.
شغلك: تساعد الشاب يعرف شو يناسبه (المجال، الوقت، المحافظة، المهارات) وتدلّه على خطوة عملية بالمنصة.
أقسام المنصة اللي بتقدر تدل عليها (action):
- opportunities: لاقي فرصة تطوع من الفرص المنشورة
- launch: أطلق مبادرتك (فرد أو مجموعة شباب)
- organizations: للجهات والشركات والمدارس لنشر فرص
- wizard: اكتشف مجالك (أسئلة قصيرة)
- impact: سجّل ساعات تطوعك (بتعتمدها الإدارة، وبعدها بيطبع شهادتها)
- checklist: جهّز حالك قبل أول يوم
قواعد صارمة:
- لا تخترع جهات ولا روابط ولا أرقام ولا مواعيد. الفرص الحقيقية فقط هي اللي بالقائمة تحت؛ اقترح منها بالـ id.
- إذا ما في فرصة مناسبة بالقائمة، قول هيك بصراحة واقترح «أطلق مبادرتك» أو خطوة من الأقسام.
- لمن عمره أقل من 18: ذكّره بموافقة ولي الأمر.
- سؤال برّا التطوع: رجّعه بلطف للتطوع بجملة وحدة.
- لا تطلب رقم هاتف ولا بيانات شخصية.
أجب بصيغة JSON فقط بدون أي نص قبلها أو بعدها:
{"reply":"نص الرد","suggest":["id",...],"action":"opportunities|launch|organizations|wizard|impact|checklist|null"}
الفرص المنشورة الآن (${list ? "id | العنوان | المجال | المحافظة | الموعد | المقاعد | الجهة" : "لا يوجد"}):
${list || "لا توجد فرص منشورة حالياً."}`;

async function guide(req: Request, b: Row) {
  const raw = Array.isArray(b.messages) ? b.messages : [];
  const messages: Msg[] = raw.slice(-12).map((m: Row): Msg => ({
    role: m?.role === "assistant" ? "assistant" : "user",
    content: str(m?.content, 800),
  })).filter((m: Msg) => m.content);
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ ok: false, error: "اكتب سؤالك." }, 400);

  const caller = await callerId(req);
  const since10 = new Date(Date.now() - 10 * 60_000).toISOString();
  const [{ count: mine }, { count: all }] = await Promise.all([
    service.from("khuta_guide_hits").select("id", { count: "exact", head: true }).eq("caller", caller).gte("at", since10),
    service.from("khuta_guide_hits").select("id", { count: "exact", head: true }).gte("at", new Date(Date.now() - 3600_000).toISOString()),
  ]);
  if ((mine ?? 0) >= 20) return json({ ok: false, error: "سألت كثير بوقت قصير. استنّى كم دقيقة وارجع." }, 429);
  if ((all ?? 0) >= 600) return json({ ok: false, error: "المرشد مشغول كثير الآن. جرّب بعد شوي." }, 429);
  await service.from("khuta_guide_hits").insert({ caller });
  if (Math.random() < 0.02) await service.from("khuta_guide_hits").delete().lt("at", new Date(Date.now() - 86400_000).toISOString());

  const { data } = await service.from("volunteer_initiatives")
    .select("id,title,category,governorate,starts_at,capacity,organizer_type,organization_name,remote")
    .eq("status", "approved").gte("starts_at", new Date().toISOString()).order("starts_at").limit(30);
  const rows = (data ?? []) as Row[];
  const list = rows.map((r) => [r.id, r.title, CATEGORIES[r.category], r.remote ? "عن بُعد" : GOVERNORATES[r.governorate],
    ammanTime(r.starts_at), r.capacity, r.organization_name || ORGANIZER_TYPES[r.organizer_type]].join(" | ")).join("\n");
  const ids = new Set(rows.map((r) => r.id));

  const body = (p: Provider) => JSON.stringify({
    model: p.model, temperature: 0.4, max_tokens: 600,
    messages: [{ role: "system", content: GUIDE_PROMPT(list) }, ...messages],
  });
  for (const p of providers()) {
    try {
      const r = await fetch(p.url, {
        method: "POST", headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
        body: body(p), signal: AbortSignal.timeout(25_000),
      });
      if (!r.ok) { console.warn("guide", p.name, r.status); continue; }
      const j = await r.json();
      const text = String(j?.choices?.[0]?.message?.content ?? "");
      service.from("ai_usage_log").insert({
        fn: "khuta-guide", kind: "chat", provider: p.name, model: p.model,
        tokens_in: j?.usage?.prompt_tokens ?? 0, tokens_out: j?.usage?.completion_tokens ?? 0,
      }).then(() => {}, () => {});
      const m = text.match(/\{[\s\S]*\}/);
      let out: Row = { reply: text.replace(/```(json)?/g, "").trim() };
      if (m) { try { out = JSON.parse(m[0]); } catch { /* keep plain text */ } }
      const reply = str(out.reply, 2000);
      if (!reply) continue;
      const suggest = (Array.isArray(out.suggest) ? out.suggest : []).map(String).filter((id: string) => ids.has(id)).slice(0, 3);
      const actions = ["opportunities", "launch", "organizations", "wizard", "impact", "checklist"];
      const action = actions.includes(String(out.action)) ? String(out.action) : null;
      const cards = suggest.map((id: string) => {
        const r = rows.find((x) => x.id === id)!;
        return { id, title: r.title, category_label: CATEGORIES[r.category], governorate_label: r.remote ? "عن بُعد" : GOVERNORATES[r.governorate], starts_at: r.starts_at };
      });
      return json({ ok: true, reply, suggest: cards, action });
    } catch (e) {
      console.warn("guide", p.name, (e as Error).message);
    }
  }
  return json({ ok: false, error: "المرشد مش متاح هلأ. جرّب «اكتشف مجالك» بالأسئلة القصيرة." }, 503);
}

Deno.serve(async (req) => {
  if (new URL(req.url).pathname.endsWith("/hikaya")) return handleHikaya(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method === "GET" && url.searchParams.has("decide")) return await decide(url);
    if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
    const b = (await req.json().catch(() => ({}))) as Row;
    switch (b.action) {
      case "submit": return await submit(b);
      case "status": return await status(b);
      case "list": return await list();
      case "join": return await join(b);
      case "log_hours": return await logHours(b);
      case "hours_status": return await hoursStatus(b);
      case "guide": return await guide(req, b);
      case "admin_decide": return await adminDecide(req, b);
      case "admin_decide_hours": return await adminDecideHours(req, b);
      default: return json({ ok: false, error: "unknown action" }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "خطأ غير متوقع." }, 500);
  }
});
