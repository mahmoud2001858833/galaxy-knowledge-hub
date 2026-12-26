// «حكاية وطن» — shared parts of the site + AI endpoints (Voice Grandma + RAG + Restoration + Guide).
// Served at volunteer-initiatives/hikaya: the project has reached its plan's maximum number of functions.
//
//   POST {action:"list", mine?:[{kind,id}]}     everything approved + the status of this device's own entries
//   POST {action:"add", kind, id, doc, photo?}  → pending until a platform admin approves it
//   POST {action:"stamps", first, father, stamps}   passport progress, kept on the student's olive
//   POST {action:"guide_plan"|"guide_image"|"guide_identify"|"guide_chat"|"guide_scene", ...}   «دليل الحكاية», see hikaya-guide.ts
//   POST {action:"admin_decide", decision:"approve"|"reject", items:[{kind,id}]}   platform admin only (JWT)
//   POST {action:"rag_search"|"live_token"|"voice_turn"|"heritage_vision_edit"|"admin_reindex"|"judge_check"}   AI features
import {
  callerId,
  CORS,
  fail,
  isJudgePasscode,
  json,
  requirePlatformAdmin,
  type Row,
  service,
  str,
  TABLE,
} from "./hikaya-shared.ts";
import { deactivateIndexedEntry, handleAdminReindex, handleRagSearch, handleRagStats, indexApprovedEntry } from "./hikaya-rag.ts";
import { handleGrandmaQuiz, handleLiveToken, handleVoiceTurn } from "./hikaya-live.ts";
import { handleHeritageVisionEdit } from "./hikaya-restore.ts";
import { guideChat, guideIdentify, guideImage, guidePlan, guideScene } from "./hikaya-guide.ts";

const KINDS = ["stitches", "fazaa", "memories", "museum"];
const GRADES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"];
const GOVS = ["amman", "irbid", "zarqa", "balqa", "mafraq", "jerash", "ajloun", "madaba", "karak", "tafilah", "maan", "aqaba"];
const TREE_MAX = 1000;
const WORD = /^[\p{L}\p{M}]{2,20}$/u;
const ID = /^[a-z0-9]{4,40}$/;
const RESTORED_PATH = /^ai-restored\/[0-9a-f-]{36}\.(jpg|webp|png)$/;

// same as nameKey/hashId on the site: one olive per name, however it is spelled
const normName = (t: string) =>
  t.normalize("NFKC").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, "").toLowerCase();

function oliveId(first: string, father: string) {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (const ch of (normName(first) + "|" + normName(father)).split("")) {
    const c = ch.charCodeAt(0);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 + c, 2654435761);
  }
  return "s" + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

/** Optional AI restoration attachment metadata for memories / museum entries. */
function attachRestoredFields(doc: Row, d: Row): Row {
  if (typeof d.restoredPhoto === "string" && RESTORED_PATH.test(d.restoredPhoto)) {
    doc.restoredPhoto = d.restoredPhoto;
    doc.restoreMode = d.restoreMode === "reconstruct" ? "reconstruct" : "restore";
    const summary = str(d.restoreSummary, 240);
    if (summary) doc.restoreSummary = summary;
  }
  return doc;
}

/** The cleaned document for a kind, or the reason it is refused. Unknown fields are dropped. */
function cleanDoc(kind: string, d: Row): Row | string {
  if (kind === "stitches") {
    const doc = { v: Number(d.v), first: str(d.first, 20), father: str(d.father, 20), grade: str(d.grade, 14), story: str(d.story, 120) };
    if (!WORD.test(doc.first) || !WORD.test(doc.father)) return "اكتب اسمك الأول واسم الأب، كل واحد كلمة واحدة.";
    if (!GRADES.includes(doc.grade)) return "اختر صفك.";
    return Number.isInteger(doc.v) && doc.v >= 0 && doc.v < 4 ? doc : "اختر لون حبتك.";
  }
  if (kind === "fazaa") {
    const doc = { kind: str(d.kind, 14), text: str(d.text, 240), cls: str(d.cls, 20) };
    if (!["فزعة", "كرم", "نخوة", "مواطنة", "حفظ البيئة"].includes(doc.kind)) return "اختر نوع الموقف.";
    if (doc.cls && !GRADES.includes(doc.cls)) return "اختر صفك.";
    return doc.text.length >= 5 ? doc : "اكتب ماذا حدث.";
  }
  if (kind === "memories") {
    const doc = attachRestoredFields({
      q: str(d.q, 120),
      text: str(d.text, 400),
      who: str(d.who, 20),
      grade: str(d.grade, 14),
      gov: str(d.gov, 12),
      x: Math.round(Number(d.x)),
      y: Math.round(Number(d.y)),
    }, d);
    if (!GOVS.includes(doc.gov) || !(doc.x >= 0 && doc.x < 5000) || !(doc.y >= 0 && doc.y < 5000)) return "حدد المكان على الخريطة.";
    if (doc.grade && !GRADES.includes(doc.grade)) return "اختر صفك.";
    return doc.text.length >= 2 ? doc : "اكتب الجواب.";
  }
  const doc = attachRestoredFields({
    title: str(d.title, 60),
    by: str(d.by, 40),
    story: str(d.story, 500),
  }, d);
  return doc.title.length >= 2 && doc.by.length >= 2 && doc.story.length >= 5 ? doc : "اكتب اسم القطعة وصاحبها وحكايتها.";
}

/** A small JPEG or WebP sent as base64 → its path in the bucket. */
async function savePhoto(b64: unknown): Promise<string | null> {
  if (typeof b64 !== "string" || !b64 || b64.length > 1_400_000) return null;
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const ascii = (a: number, b: number) => String.fromCharCode(...bytes.slice(a, b));
  const type = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    ? "jpeg"
    : ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
      ? "webp"
      : null;
  if (!type) return null;
  const path = `${crypto.randomUUID()}.${type === "jpeg" ? "jpg" : "webp"}`;
  const { error } = await service.storage.from("hikaya").upload(path, bytes, { contentType: `image/${type}`, cacheControl: "31536000" });
  if (error) console.error("photo", error.message);
  return error ? null : path;
}

async function list(b: Row) {
  const one = (kind: string, limit: number) =>
    service.from(TABLE).select("id,doc,stamps,created_at").eq("kind", kind).eq("status", "approved").order("created_at", { ascending: kind === "stitches" }).limit(limit);
  const mine = (Array.isArray(b.mine) ? b.mine : []).filter((m: Row) => KINDS.includes(m?.kind) && ID.test(String(m?.id))).slice(0, 120);
  const [s, f, m, p, own] = await Promise.all([
    one("stitches", TREE_MAX),
    one("fazaa", 300),
    one("memories", 300),
    one("museum", 200),
    mine.length ? service.from(TABLE).select("kind,id,status").in("id", mine.map((x: Row) => x.id)) : Promise.resolve({ data: [], error: null }),
  ]);
  const error = s.error ?? f.error ?? m.error ?? p.error ?? own.error;
  if (error) {
    console.error("list", error);
    return fail("تعذّر تحميل السجل المشترك.", 500);
  }
  const view = (rows: Row[] | null, withStamps = false) =>
    (rows ?? []).map((r) => ({ ...r.doc, id: r.id, createdAt: Date.parse(r.created_at), ...(withStamps ? { stamps: r.stamps } : {}) }));
  const asked = new Set(mine.map((x: Row) => `${x.kind}:${x.id}`));
  return json({
    ok: true,
    stitches: view(s.data, true),
    fazaa: view(f.data).reverse(),
    memories: view(m.data).reverse(),
    museum: view(p.data).reverse(),
    mine: ((own.data ?? []) as Row[]).filter((r) => asked.has(`${r.kind}:${r.id}`)),
  });
}

async function add(req: Request, b: Row) {
  const kind = String(b.kind);
  if (!KINDS.includes(kind)) return fail("طلب غير صحيح.");
  const doc = cleanDoc(kind, (b.doc && typeof b.doc === "object" ? b.doc : {}) as Row);
  if (typeof doc === "string") return fail(doc, 400, "invalid");
  const id = kind === "stitches" ? oliveId(doc.first, doc.father) : String(b.id);
  if (!ID.test(id)) return fail("طلب غير صحيح.", 400, "invalid");

  const { data: old, error: readError } = await service.from(TABLE).select("status").eq("kind", kind).eq("id", id).maybeSingle();
  if (readError) return fail("تعذّر الحفظ. حاول بعد قليل.", 500);
  if (old && (old as Row).status !== "rejected") {
    return kind === "stitches"
      ? fail(`الاسم ${doc.first} ${doc.father} له حبة على الزيتونة، ولكل اسم حبة واحدة.`, 409, "duplicate")
      : json({ ok: true, id, status: (old as Row).status });
  }
  if (old && kind !== "stitches") return fail("هذه المشاركة لم تُقبل.", 409, "duplicate");

  const caller = await callerId(req);
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const count = () => service.from(TABLE).select("id", { count: "exact", head: true });
  const [mine, waiting, hung] = await Promise.all([
    count().eq("caller", caller).gte("created_at", hourAgo),
    count().eq("status", "pending"),
    kind === "stitches" ? count().eq("kind", "stitches").eq("status", "approved") : Promise.resolve({ count: 0 }),
  ]);
  if ((mine.count ?? 0) >= 150 || (waiting.count ?? 0) >= 1500) return fail("وصلت مشاركات كثيرة الآن. حاول بعد قليل.", 429);
  if ((hung.count ?? 0) >= TREE_MAX) return fail("اكتملت الزيتونة بألف حبة.", 409, "full");

  if (kind === "museum" || kind === "memories") {
    const photo = await savePhoto(b.photo);
    if (photo) doc.photo = photo;
  }
  const row = { kind, id, doc, caller, status: "pending", stamps: 0, decided_at: null, decided_by: null, created_at: new Date().toISOString() };
  const { error } = old ? await service.from(TABLE).update(row).eq("kind", kind).eq("id", id) : await service.from(TABLE).insert(row);
  if (error) {
    console.error("add", error);
    if (doc.photo) await service.storage.from("hikaya").remove([doc.photo]);
    return fail("تعذّر الحفظ. حاول بعد قليل.", 500);
  }
  return json({ ok: true, id, status: "pending", photo: !!doc.photo, restoredPhoto: !!doc.restoredPhoto });
}

async function stamps(b: Row) {
  const n = Math.min(12, Math.max(0, Math.floor(Number(b.stamps) || 0)));
  const first = str(b.first, 20), father = str(b.father, 20);
  if (n && first && father) await service.from(TABLE).update({ stamps: n }).eq("kind", "stitches").eq("id", oliveId(first, father)).lt("stamps", n);
  return json({ ok: true });
}

async function adminDecide(req: Request, b: Row) {
  const auth = await requirePlatformAdmin(req);
  if (!auth.ok) return auth.res;

  const next = ({ approve: "approved", reject: "rejected" } as Record<string, string>)[String(b.decision)];
  const items = (Array.isArray(b.items) ? b.items : []).filter((x: Row) => KINDS.includes(x?.kind) && ID.test(String(x?.id))).slice(0, 200);
  if (!next || !items.length) return fail("طلب غير صحيح.");

  if (next === "approved") {
    const olives = items.filter((x: Row) => x.kind === "stitches").length;
    if (olives) {
      const { count } = await service.from(TABLE).select("id", { count: "exact", head: true }).eq("kind", "stitches").eq("status", "approved");
      if ((count ?? 0) + olives > TREE_MAX) return fail(`باقي على الزيتونة ${Math.max(0, TREE_MAX - (count ?? 0))} حبة فقط.`, 409);
    }
  }
  let changed = 0;
  for (const kind of KINDS) {
    const ids = items.filter((x: Row) => x.kind === kind).map((x: Row) => x.id);
    if (!ids.length) continue;
    const { data, error } = await service.from(TABLE)
      .update({ status: next, decided_at: new Date().toISOString(), decided_by: auth.userId })
      .eq("kind", kind).in("id", ids).neq("status", next).select("id,doc");
    if (error) {
      console.error("decide", error);
      return fail("تعذّر حفظ القرار.", 500);
    }
    changed += data?.length ?? 0;

    // Keep RAG index synced with approved/rejected status
    for (const r of (data ?? []) as Row[]) {
      if (next === "approved" && kind !== "stitches") {
        await indexApprovedEntry(kind, String(r.id), (r.doc ?? {}) as Row);
      } else if (next === "rejected") {
        await deactivateIndexedEntry(kind, String(r.id));
      }
    }

    if (next === "rejected" && (kind === "museum" || kind === "memories")) {
      for (const r of (data ?? []) as Row[]) {
        const toRemove = [r.doc?.photo, r.doc?.restoredPhoto].filter((p): p is string => typeof p === "string" && p.length > 0);
        if (!toRemove.length) continue;
        await service.storage.from("hikaya").remove(toRemove);
        const { photo: _p, restoredPhoto: _rp, ...doc } = r.doc;
        await service.from(TABLE).update({ doc }).eq("kind", kind).eq("id", r.id);
      }
    }
  }
  return json({ ok: true, changed });
}

export async function handleHikaya(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return fail("method", 405);
  try {
    const b = (await req.json().catch(() => ({}))) as Row;
    switch (b?.action) {
      case "list": return await list(b);
      case "add": return await add(req, b);
      case "stamps": return await stamps(b);
      case "admin_decide": return await adminDecide(req, b);
      case "guide_plan": return json(await guidePlan(await callerId(req), b));
      case "guide_image": return json(await guideImage(await callerId(req), b));
      case "guide_identify": return json(await guideIdentify(await callerId(req), b));
      case "guide_scene": return json(await guideScene(await callerId(req), b));
      case "guide_chat": return json(await guideChat(await callerId(req), b));
      case "admin_reindex": return await handleAdminReindex(req);
      case "rag_search": return await handleRagSearch(b);
      case "rag_stats": return await handleRagStats();
      case "live_token": return await handleLiveToken(req, b);
      case "voice_turn": return await handleVoiceTurn(req, b);
      case "grandma_quiz": return await handleGrandmaQuiz(req, b);
      case "heritage_vision_edit": return await handleHeritageVisionEdit(req, b);
      case "judge_check": return json({ ok: true, valid: isJudgePasscode(b.judgePasscode) });
      default: return fail("unknown action");
    }
  } catch (e) {
    console.error(e);
    return fail("خطأ غير متوقع.", 500);
  }
}
