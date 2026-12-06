// curriculum: admin-only actions of reference-books (the project is at its edge-function limit, so they live here).
// Reads the science student books (reference_book_chunks) page by page and stores every experiment they contain in
// curriculum_experiments; then suggests which simulation in lab_experiments covers each one (an admin confirms in the panel).
//
// Actions (POST JSON to reference-books, admin JWT):
//   curriculum-books                         science books (grades from reference_books) + progress
//   curriculum-extract { book_id, from_page?, max_pages?=3, pages?, dry_run? }
//       reads the next candidate pages of one book (at most max_pages; default 3 = one AI call, well inside the edge
//       time limit) and returns { next_page, done }; the panel calls again until done. dry_run returns the experiments
//       and writes nothing. pages = explicit page list (sampling).
//   curriculum-suggest-links { limit?=10 }   AI link suggestions for experiments not yet checked
//   curriculum-units-books / curriculum-units { book_id, dry_run? }   units index of every book (curriculum-units.ts)
//
// AI goes through _shared/ai-gateway.ts (provider fallback + ai_usage_log). The model reads whole pages;
// see curriculum-extract.ts for why a keyword search alone cannot read these PDFs.
import { jsonResponse as json } from "../_shared/exam-common.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callGateway, geminiProvider, type Provider } from "../_shared/ai-gateway.ts";
import {
  assemblePages, buildUserPrompt, headingsBefore, isCandidatePage, MATCH_PROMPT, parseGrade, parseMatchJson,
  parseModelJson, parseSemester, SCIENCE_SUBJECTS, SYSTEM_PROMPT, tableOfContents, type Extracted, type Page,
} from "./curriculum-extract.ts";
import { extractUnits, unitsBooks } from "./curriculum-units.ts";

const FN = "reference-books/curriculum";

const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** Reading a page needs a capable model: Flash first, Flash-Lite as fallback, then the backup pool. */
function providers(): Provider[] {
  const list: Provider[] = [];
  const g = geminiProvider({ modelEnvVar: "CURRICULUM_EXTRACT_MODEL", defaultModel: "gemini-flash-latest" });
  if (g) list.push(g, { ...g, name: "gemini-lite", model: "gemini-3.1-flash-lite" });
  const u = Deno.env.get("ADMIN_BRAIN_LLM_URL"), k = Deno.env.get("ADMIN_BRAIN_LLM_KEY");
  const m = (Deno.env.get("ADMIN_BRAIN_LLM_MODEL") ?? "").split(",")[0]?.trim();
  if (u && k && m) list.push({ name: `backup-${m.split("/").pop()}`, url: u, key: k, model: m });
  return list;
}

type Book = { id: string; title: string; grade: string | null; subject: string | null; semester: string | null; status: string };

async function scienceBooks() {
  const { data, error } = await service.from("reference_books")
    .select("id,title,grade,subject,semester,status,total_pages")
    .eq("status", "ready").in("subject", Object.keys(SCIENCE_SUBJECTS));
  if (error) throw new Error(error.message);
  const prog = await service.from("curriculum_extract_books").select("*");
  const counts = await service.from("curriculum_experiments").select("book_id");
  const byBook = new Map<string, number>();
  for (const r of counts.data ?? []) byBook.set(r.book_id, (byBook.get(r.book_id) ?? 0) + 1);
  const progress = new Map((prog.data ?? []).map((p: { book_id: string }) => [p.book_id, p]));
  return (data ?? []).map((b: Book & { total_pages: number | null }) => ({
    id: b.id, title: b.title, grade: parseGrade(b.grade), semester: parseSemester(b.semester),
    subject: SCIENCE_SUBJECTS[b.subject ?? ""], total_pages: b.total_pages,
    progress: progress.get(b.id) ?? null, experiments: byBook.get(b.id) ?? 0,
  })).sort((a, b) => (a.grade ?? 0) - (b.grade ?? 0) || String(a.subject).localeCompare(String(b.subject)) || (a.semester ?? 0) - (b.semester ?? 0));
}

async function loadBook(bookId: string) {
  const { data: book, error } = await service.from("reference_books").select("id,title,grade,subject,semester,status").eq("id", bookId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!book) throw new Error("الكتاب غير موجود");
  const subject = SCIENCE_SUBJECTS[book.subject ?? ""];
  const grade = parseGrade(book.grade);
  if (!subject || !grade) throw new Error("الكتاب ليس كتاب علوم مصنّفاً بصف ومادة (صحّح تصنيفه أولاً)");
  // all chunks of one book: a few hundred rows; page by 1000 to stay under the API row cap
  const chunks: { page_number: number | null; chunk_index: number; content: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const r = await service.from("reference_book_chunks").select("page_number,chunk_index,content")
      .eq("book_id", bookId).order("chunk_index").range(from, from + 999);
    if (r.error) throw new Error(r.error.message);
    chunks.push(...(r.data ?? []));
    if ((r.data ?? []).length < 1000) break;
  }
  return { book: book as Book, subject, grade, semester: parseSemester(book.semester), pages: assemblePages(chunks) };
}

async function readBatch(uid: string, ctx: Awaited<ReturnType<typeof loadBook>>, toc: string, batch: Page[]): Promise<Extracted[]> {
  const byPage = new Map(ctx.pages.map((p, i) => [p.page, i]));
  const prompt = buildUserPrompt({
    bookTitle: ctx.book.title, grade: ctx.grade, semester: ctx.semester, subject: ctx.book.subject ?? "", toc,
    batch: batch.map((p) => ({ page: p, next: ctx.pages[(byPage.get(p.page) ?? -2) + 1], headings: headingsBefore(ctx.pages, p.page) })),
  });
  const messages = [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: prompt }];
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const msg = await callGateway({ service, providers: providers(), messages, fnName: FN, userId: uid, maxTokens: 4000, temperature: 0.1 });
    try {
      return parseModelJson(msg.content ?? "", batch.map((p) => p.page));
    } catch (e) {
      lastErr = e; // half-written JSON: ask once more
    }
  }
  throw lastErr;
}

async function extract(uid: string, body: Record<string, unknown>) {
  const bookId = String(body.book_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) throw new Error("book_id مطلوب");
  const dry = body.dry_run === true;
  const maxPages = Math.min(Math.max(Number(body.max_pages) || 3, 1), 6);
  const ctx = await loadBook(bookId);
  const candidates = ctx.pages.filter((p) => isCandidatePage(p.text));
  const toc = tableOfContents(ctx.pages);

  let fromPage = Number(body.from_page);
  if (!Number.isFinite(fromPage) && !dry) {
    const { data } = await service.from("curriculum_extract_books").select("next_page").eq("book_id", bookId).maybeSingle();
    fromPage = data?.next_page ?? 0;
  }
  if (!Number.isFinite(fromPage)) fromPage = 0;
  const explicit = Array.isArray(body.pages) ? new Set((body.pages as unknown[]).map(Number)) : null;
  const todo = (explicit ? ctx.pages.filter((p) => explicit.has(p.page)) : candidates.filter((p) => p.page >= fromPage)).slice(0, maxPages);

  if (!dry) {
    await service.from("curriculum_extract_books").upsert({
      book_id: bookId, status: "running", pages_total: ctx.pages.length, candidate_pages: candidates.length,
      error: null, ...(fromPage === 0 ? { started_at: new Date().toISOString(), found: 0 } : {}),
    });
  }

  const found: Extracted[] = [];
  try {
    for (let i = 0; i < todo.length; i += 3) found.push(...await readBatch(uid, ctx, toc, todo.slice(i, i + 3)));
  } catch (e) {
    if (!dry) await service.from("curriculum_extract_books").update({ status: "failed", error: String((e as Error).message ?? e).slice(0, 300) }).eq("book_id", bookId);
    throw e;
  }

  const lastPage = todo.at(-1)?.page ?? Number.MAX_SAFE_INTEGER;
  const nextPage = explicit ? null : lastPage + 1;
  const done = explicit ? true : !candidates.some((p) => p.page > lastPage);
  const rows = found.map((e) => ({
    book_id: bookId, subject: ctx.subject, grade: ctx.grade, semester: ctx.semester, ...e,
  }));

  if (!dry && todo.length) {
    // re-reading pages replaces what the AI wrote there before; rows an admin reviewed stay
    const pages = todo.map((p) => p.page);
    const del = await service.from("curriculum_experiments").delete().eq("book_id", bookId).eq("status", "extracted").in("page", pages);
    if (del.error) throw new Error(del.error.message);
    if (rows.length) {
      const ins = await service.from("curriculum_experiments").upsert(rows, { onConflict: "book_id,page,title", ignoreDuplicates: true });
      if (ins.error) throw new Error(ins.error.message);
    }
    const { count } = await service.from("curriculum_experiments").select("id", { count: "exact", head: true }).eq("book_id", bookId);
    await service.from("curriculum_extract_books").update({
      status: done ? "done" : "running", next_page: done ? 0 : nextPage, found: count ?? 0,
      ...(done ? { finished_at: new Date().toISOString() } : {}),
    }).eq("book_id", bookId);
  }

  return {
    book: { id: bookId, title: ctx.book.title, grade: ctx.grade, semester: ctx.semester, subject: ctx.subject },
    pages_total: ctx.pages.length, candidate_pages: candidates.map((p) => p.page),
    read_pages: todo.map((p) => p.page), next_page: nextPage, done, dry_run: dry, experiments: rows,
  };
}

async function suggestLinks(uid: string, body: Record<string, unknown>) {
  const limit = Math.min(Math.max(Number(body.limit) || 10, 1), 15);
  const { data: cxs, error } = await service.from("curriculum_experiments")
    .select("id,subject,grade,unit_title,lesson_title,title,aim,tools")
    .is("match_checked_at", null).neq("status", "rejected").order("grade", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  if (!cxs?.length) return { checked: 0, suggested: 0, remaining: 0 };
  const subjects = [...new Set(cxs.map((c: { subject: string }) => c.subject))];
  // physics experiments may be covered by an engineering page (circuits, wind tunnel), and the reverse
  const labSubjects = subjects.includes("physics") ? [...subjects, "engineering"] : subjects;
  const { data: labs, error: lErr } = await service.from("lab_experiments")
    .select("id,slug,title,concept,subject,grades").in("subject", labSubjects);
  if (lErr) throw new Error(lErr.message);
  const slugs = new Set((labs ?? []).map((l: { slug: string }) => l.slug));
  const prompt = [
    "المحاكيات المتاحة (slug — العنوان — المفهوم — الصفوف):",
    ...(labs ?? []).map((l: { slug: string; title: string; concept: string | null; subject: string; grades: number[] }) =>
      `${l.slug} — ${l.title}${l.concept ? ` — ${l.concept}` : ""} — ${l.subject}${l.grades?.length ? ` — ${l.grades.join(",")}` : ""}`),
    "\nتجارب الكتاب:",
    ...cxs.map((c: { subject: string; grade: number; unit_title: string | null; title: string; aim: string | null; tools: string[] }, i: number) =>
      `${i}) [${c.subject}، الصف ${c.grade}${c.unit_title ? `، ${c.unit_title}` : ""}] ${c.title}${c.aim ? ` — الهدف: ${c.aim}` : ""}${c.tools?.length ? ` — الأدوات: ${c.tools.slice(0, 8).join("، ")}` : ""}`),
  ].join("\n");
  const msg = await callGateway({
    service, providers: providers(), fnName: FN, userId: uid, maxTokens: 2500, temperature: 0.1,
    messages: [{ role: "system", content: MATCH_PROMPT }, { role: "user", content: prompt }],
  });
  const matches = parseMatchJson(msg.content ?? "", cxs.length, slugs);
  const idBySlug = new Map((labs ?? []).map((l: { slug: string; id: string }) => [l.slug, l.id]));
  const links = matches.filter((m) => m.slug && m.score >= 0.45).map((m) => ({
    curriculum_experiment_id: cxs[m.i].id, lab_experiment_id: idBySlug.get(m.slug!)!, status: "suggested",
    score: m.score, reason: m.reason, source: "ai",
  }));
  if (links.length) {
    const ins = await service.from("curriculum_experiment_links").upsert(links, { onConflict: "curriculum_experiment_id,lab_experiment_id", ignoreDuplicates: true });
    if (ins.error) throw new Error(ins.error.message);
  }
  // only the experiments the model actually answered for are marked checked; the rest are retried
  const answered = matches.map((m) => cxs[m.i].id);
  if (answered.length) await service.from("curriculum_experiments").update({ match_checked_at: new Date().toISOString() }).in("id", answered);
  const { count } = await service.from("curriculum_experiments").select("id", { count: "exact", head: true }).is("match_checked_at", null).neq("status", "rejected");
  return { checked: answered.length, suggested: links.length, remaining: count ?? 0 };
}

export async function handleCurriculum(req: Request, body: { action?: string } & Record<string, unknown>): Promise<Response> {
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u, error: uErr } = await service.auth.getUser(token);
    if (uErr || !u?.user) return json({ error: "not signed in" }, 401);
    const uid = u.user.id;
    const { data: isAdmin, error: aErr } = await service.rpc("is_platform_admin", { _user_id: uid });
    if (aErr || isAdmin !== true) return json({ error: "admins only" }, 403);

    switch (body.action) {
      case "curriculum-books": return json({ books: await scienceBooks() });
      case "curriculum-extract": return json(await extract(uid, body));
      case "curriculum-suggest-links": return json(await suggestLinks(uid, body));
      case "curriculum-units-books": return json({ books: await unitsBooks({ service, providers: providers(), uid }) });
      case "curriculum-units": return json(await extractUnits({ service, providers: providers(), uid }, body));
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    console.error(FN, e);
    const msg = String((e as Error)?.message ?? e);
    const friendly = /حد الدقيقة|429|busy|providers|timed? ?out|503|502|500|fetch/i.test(msg)
      ? "الذكاء الاصطناعي مضغوط هالدقيقة؛ جرّب كمان شوي."
      : msg.slice(0, 300);
    return json({ error: friendly, detail: msg.slice(0, 300) }, 500);
  }
}
