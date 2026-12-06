// curriculum-units: the units and lessons of every student book (all subjects), read by AI from the book's
// table of contents into public.curriculum_units (migration 20261209110000). Admin-only; routed from
// curriculum.ts, which checks the caller and passes the service client and AI providers.
//
//   curriculum-units-books                 every ready book with its subject key and how many units it has
//   curriculum-units { book_id, dry_run? } reads the book's front pages (table of contents) and replaces its
//                                          'extracted' units; dry_run returns them and writes nothing
//
// The contents pages are found by dot leaders when there are any; the English and computer books (and a few
// others) have tables without them, so the model always gets the first FRONT_PAGES pages, contents pages first.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callGatewayMeta, type Provider } from "../_shared/ai-gateway.ts";
import { assemblePages, clean, int, parseGrade, parseSemester, type Page } from "./curriculum-extract.ts";

export const SUBJECT_KEYS: Record<string, string> = {
  "الفيزياء": "physics", "الكيمياء": "chemistry", "الأحياء": "biology", "علوم الأرض": "earth",
  "الرياضيات": "math", "اللغة العربية": "arabic", "اللغة الإنجليزية": "english", "التربية الإسلامية": "islamic",
  "التاريخ": "history", "الجغرافيا": "geography", "الحاسوب": "computer", "الثقافة المالية": "finance",
};

const FN = "reference-books/curriculum-units";
const FRONT_PAGES = 16;
const PAGE_CAP = 3000;
const TOTAL_CAP = 26000;

export interface UnitLesson { no: number | null; title: string; page: number | null }
export interface Unit {
  unit_no: number | null; unit_title: string; lessons: UnitLesson[]; page_start: number | null; page_end: number | null;
}

const isTocPage = (p: Page) => (p.text.match(/\.{6,}|…|� �/g)?.length ?? 0) >= 3
  || /المحتويات|الفهرس|فهرس المحتويات|\bCONTENTS\b|\bContents\b/.test(p.text.slice(0, 400))
  || /\bUNIT\b[\s\S]{0,40}\bGRAMMAR\b/.test(p.text) // the English books' unit grid
  || (p.page <= 8 && (p.text.match(/الدرس|الوحدة|\bLesson\b/g)?.length ?? 0) >= 4);

/** Contents pages first (whole, up to PAGE_CAP), then the other front pages, within TOTAL_CAP. */
export function frontText(pages: Page[]): string {
  const front = pages.filter((p) => p.page <= FRONT_PAGES && p.text.trim().length > 40);
  const ordered = [...front.filter(isTocPage), ...front.filter((p) => !isTocPage(p))];
  let out = "", used = 0;
  for (const p of ordered) {
    const body = p.text.replace(/\.{4,}/g, " … ").replace(/(?:� ?){3,}/g, " … ").replace(/[ \t]+/g, " ").slice(0, PAGE_CAP);
    const block = `=== صفحة PDF ${p.page}${isTocPage(p) ? " (فهرس محتمل)" : ""} ===\n${body}\n`;
    if (used + block.length > TOTAL_CAP) continue;
    out += block; used += block.length;
  }
  return out;
}

export const UNITS_PROMPT = `أنت تقرأ فهرس كتاب مدرسي أردني (كتاب الطالب) وتستخرج وحداته ودروسه.
النص مستخرج آلياً من PDF وفيه عيوب معروفة: الحركات محذوفة، «لا/لأ» مكتوبة مقلوبة (مثل «األدوات» = «الأدوات»، «السالمة» = «السلامة»)، وأحياناً حروف الكلمة أو كلمات السطر بترتيب معكوس أو مقطّعة، ونقاط الفهرس صارت «…».
أعد بناء العناوين العربية كما هي مطبوعة في الكتاب بإملاء صحيح، من غير ما تضيف أو تختصر. عناوين الكتاب الإنجليزي (والعناوين الإنجليزية) تبقى بالإنجليزية كما هي مطبوعة.

القواعد:
- الوحدة = ما يسميه الكتاب «الوحدة» أو Unit أو الفصل/الباب الكبير الذي تندرج تحته دروس. إذا الكتاب ما فيه وحدات بل دروس فقط، اعتبر كل محور/باب وحدة، وإذا ما في إلا قائمة دروس فاجعلها وحدة واحدة عنوانها عنوان الكتاب.
- رقم الوحدة هو رقم الكتاب نفسه (إذا الكتاب يرقّم وحدات الفصل الثاني 5، 6… خلّيها كما هي). إذا ما في رقم ضع null.
- الدروس: عنوان كل درس ورقمه وصفحته كما في الفهرس. في كتب اللغات قد تكون الدروس أقساماً مثل الاستماع/القراءة/القواعد أو Grammar/Reading: اكتبها كدروس، بعنوان قصير (القسم وموضوعه)، وبحد أقصى 10 أقسام رئيسية لكل وحدة.
- الصفحة = رقم الصفحة المطبوع في الفهرس (رقم صحيح). إذا الفهرس يعطي مدى مثل pp4–5 خذ أول رقم. إذا ما في رقم ضع null.
- لا تعتبر المقدمة، الفهرس، المسرد، قائمة المراجع، الملاحق، أو «أيقونات الكتاب» وحدات.
- لا تخترع وحدات أو دروساً غير موجودة في النص. إذا النص ما فيه فهرس واضح، أعد units: [].

أعد JSON فقط بهذا الشكل بالضبط:
{"units":[{"unit_no":1,"unit_title":"…","page_start":9,"lessons":[{"no":1,"title":"…","page":10}]}]}`;

export function buildUnitsPrompt(o: { title: string; subject: string; grade: number; semester: number | null; front: string }) {
  return `الكتاب: ${o.title}\nالمادة: ${o.subject} · الصف ${o.grade}${o.semester ? ` · الفصل ${o.semester}` : ""}\n\n${o.front}`;
}

/** Validates the model's JSON; fills page_end from the next unit's start (the last unit ends at lastPage). */
export function parseUnitsJson(text: string, lastPage: number | null): Unit[] {
  const body = (/```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text).trim();
  const start = body.indexOf("{"), end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("model returned no JSON");
  const src = body.slice(start, end + 1);
  let j: { units?: unknown };
  try {
    j = JSON.parse(src);
  } catch (e) {
    const at = Number(/position (\d+)/.exec(String((e as Error).message))?.[1] ?? -1);
    throw new Error(`${(e as Error).message}${at >= 0 ? ` near «${src.slice(Math.max(0, at - 60), at + 30)}»` : ""}`);
  }
  const raw: unknown[] = Array.isArray(j?.units) ? j.units : [];
  const seen = new Set<string>();
  const units: Unit[] = [];
  for (const r of raw.slice(0, 30)) {
    const u = r as Record<string, unknown>;
    // «الوحدة الثالثة: الوقود الأحفوري» → «الوقود الأحفوري» (the number is in unit_no); a bare «الوحدة الأولى» stays
    const title = clean(u.unit_title, 200)?.replace(/^(?:الوحدة|Unit)\s+\S+\s*[:：\-–]\s*(?=\S)/u, "") ?? null;
    if (!title) continue;
    const unit_no = int(u.unit_no, 0, 99);
    const key = `${unit_no ?? "-"}|${title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lessons: UnitLesson[] = [];
    for (const l of (Array.isArray(u.lessons) ? u.lessons : []).slice(0, 60)) {
      const o = (l ?? {}) as Record<string, unknown>;
      const t = clean(o.title, 200);
      if (t) lessons.push({ no: int(o.no, 0, 99), title: t, page: int(o.page, 1, 2000) });
    }
    const firstLesson = lessons.find((l) => l.page != null)?.page ?? null;
    units.push({ unit_no, unit_title: title, lessons, page_start: int(u.page_start, 1, 2000) ?? firstLesson, page_end: null });
  }
  for (let i = 0; i < units.length; i++) {
    const s = units[i].page_start;
    const next = units.slice(i + 1).find((u) => u.page_start != null)?.page_start ?? null;
    if (s == null) continue;
    if (next != null && next > s) units[i].page_end = next - 1;
    else if (next == null && lastPage != null && lastPage >= s) units[i].page_end = lastPage;
  }
  return units;
}

type Ctx = { service: SupabaseClient; providers: Provider[]; uid: string };
type BookRow = { id: string; title: string; grade: string | null; subject: string | null; semester: string | null };

export async function unitsBooks({ service }: Ctx) {
  const { data, error } = await service.from("reference_books")
    .select("id,title,grade,subject,semester").eq("status", "ready").order("subject").order("grade");
  if (error) throw new Error(error.message);
  const counts = new Map<string, number>();
  for (let from = 0; ; from += 1000) {
    const r = await service.from("curriculum_units").select("book_id").range(from, from + 999);
    if (r.error) break; // table not created yet: every book shows 0
    for (const x of (r.data ?? []) as { book_id: string }[]) counts.set(x.book_id, (counts.get(x.book_id) ?? 0) + 1);
    if ((r.data ?? []).length < 1000) break;
  }
  return ((data ?? []) as BookRow[]).map((b) => ({
    id: b.id, title: b.title, subject: SUBJECT_KEYS[b.subject ?? ""] ?? null, subject_ar: b.subject,
    grade: parseGrade(b.grade), semester: parseSemester(b.semester), units: counts.get(b.id) ?? 0,
  }));
}

export async function extractUnits({ service, providers, uid }: Ctx, body: Record<string, unknown>) {
  const bookId = String(body.book_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) throw new Error("book_id مطلوب");
  const dry = body.dry_run === true;
  const { data, error } = await service.from("reference_books").select("id,title,grade,subject,semester").eq("id", bookId).maybeSingle();
  if (error) throw new Error(error.message);
  const book = data as BookRow | null;
  if (!book) throw new Error("الكتاب غير موجود");
  const subject = SUBJECT_KEYS[book.subject ?? ""];
  const grade = parseGrade(book.grade);
  const semester = parseSemester(book.semester);
  if (!subject || !grade) throw new Error("الكتاب غير مصنّف بمادة وصف معروفين (صحّح تصنيفه أولاً)");

  const chunks = await service.from("reference_book_chunks").select("page_number,chunk_index,content")
    .eq("book_id", bookId).lte("page_number", FRONT_PAGES).order("chunk_index").limit(1000);
  if (chunks.error) throw new Error(chunks.error.message);
  const last = await service.from("reference_book_chunks").select("page_number").eq("book_id", bookId)
    .not("page_number", "is", null).order("page_number", { ascending: false }).limit(1).maybeSingle();
  const lastPage: number | null = last.data?.page_number ?? null;
  const front = frontText(assemblePages(chunks.data ?? []));
  if (!front.trim()) throw new Error("ما في نص لصفحات الكتاب الأولى");

  const messages = [
    { role: "system", content: UNITS_PROMPT },
    { role: "user", content: buildUnitsPrompt({ title: book.title, subject: book.subject ?? "", grade, semester, front }) },
  ];
  let units: Unit[] | null = null, lastErr: unknown;
  // a long contents grid (the English books) can run past the budget; a cut-off answer is retried with more room
  for (let attempt = 0, budget = 8000; attempt < 3 && !units; attempt++) {
    const { msg, finishReason } = await callGatewayMeta({ service, providers, messages, fnName: FN, userId: uid, maxTokens: budget, temperature: 0.1 });
    if (finishReason === "length") { lastErr = new Error("الإجابة انقطعت (طويلة)"); budget = 16000; continue; }
    try { units = parseUnitsJson(msg.content ?? "", lastPage); } catch (e) { lastErr = e; }
  }
  if (!units) throw lastErr;

  const rows = units.map((u) => ({ book_id: bookId, subject, grade, semester, ...u }));
  if (!dry) {
    // re-reading a book replaces what the AI wrote before; rows an admin reviewed or rejected stay
    const del = await service.from("curriculum_units").delete().eq("book_id", bookId).eq("status", "extracted");
    if (del.error) throw new Error(del.error.message);
    if (rows.length) {
      const ins = await service.from("curriculum_units").upsert(rows, { onConflict: "book_id,semester,unit_no,unit_title", ignoreDuplicates: true });
      if (ins.error) throw new Error(ins.error.message);
    }
  }
  return {
    book: { id: bookId, title: book.title, subject, grade, semester }, last_page: lastPage, dry_run: dry,
    units: rows,
  };
}
