// Pure helpers for reference-books/curriculum.ts (no I/O, so they can be tested on their own).
//
// The books' text comes from the PDFs' text layer: Arabic diacritics everywhere, lam-alef ligatures
// written backwards ("األدوات" = الأدوات), words of one line sometimes in reverse order, and page
// furniture (graph tick labels, page numbers) mixed in. Searching for a phrase is therefore not enough to
// read an experiment: we only use a loose regex to find the CANDIDATE pages, then the model reads the
// whole page (plus the start of the next one, where steps often continue) and the book's table of
// contents, and returns structured experiments.

export const SCIENCE_SUBJECTS: Record<string, "physics" | "chemistry" | "biology" | "earth"> = {
  "الفيزياء": "physics",
  "الكيمياء": "chemistry",
  "الأحياء": "biology",
  "علوم الأرض": "earth",
};

const GRADE_WORDS: [RegExp, number][] = [
  [/الثاني عشر/, 12], [/الحادي عشر/, 11], [/العاشر/, 10], [/التاسع/, 9], [/الثامن/, 8], [/السابع/, 7],
  [/السادس/, 6], [/الخامس/, 5], [/الرابع/, 4], [/الثالث/, 3], [/الثاني/, 2], [/الأول/, 1],
];
/** "الصف الحادي عشر" → 11 (order matters: «الثاني عشر» before «الثاني»). */
export function parseGrade(s: string | null | undefined): number | null {
  if (!s) return null;
  const n = /\d{1,2}/.exec(s)?.[0];
  if (n) return Number(n);
  return GRADE_WORDS.find(([re]) => re.test(s))?.[1] ?? null;
}
export function parseSemester(s: string | null | undefined): 1 | 2 | null {
  if (!s) return null;
  if (/الثاني|2/.test(s)) return 2;
  if (/الأول|1/.test(s)) return 1;
  return null;
}

/** strip diacritics/tatweel and collapse spaces, so the regexes below see plain letters */
export const normalize = (t: string) =>
  t.replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[ \t\u00A0]+/g, " ");

// Experiment markers as they come out of the text layer: «تجربة استهلالية» (also «استهاللية»),
// «التجربة 2» (the digit may come before or after), «أستقصي», «المواد والأدوات» (ligature backwards:
// «واألدوات», sometimes «واألوات»), «خطوات العمل».
const CANDIDATE = /تجرب[ةه]\s*استه|التجرب[ةه]\s*\d|\d\s*التجرب[ةه]|[أا]ستقصي|خطوات\s*العمل|المواد\s*وا\S{0,3}?[دو]ات/;
export const isCandidatePage = (normalizedText: string) => CANDIDATE.test(normalizedText);

export interface Page { page: number; text: string }

/** chunks (page_number, chunk_index, content) → one normalized text per page, ascending */
export function assemblePages(chunks: { page_number: number | null; chunk_index: number; content: string }[]): Page[] {
  const by = new Map<number, { i: number; c: string }[]>();
  for (const c of chunks) {
    if (c.page_number == null) continue;
    const list = by.get(c.page_number) ?? [];
    list.push({ i: c.chunk_index, c: c.content });
    by.set(c.page_number, list);
  }
  const pages = [...by.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([page, list]) => ({ page, text: normalize(list.sort((a, b) => a.i - b.i).map((x) => x.c).join("\n")) }));
  return stripRepeatedOpenings(pages);
}

const OPENING_KEY = 150;
const MIN_REPEAT = 300;

/** Some PDFs repeat an earlier page's text block at the top of later pages (علوم الأرض 9 ف1 carries the
 * «قارة بانغيا» experiment at the top of pages 13, 23 and 51), so the model reads the copy and misses the
 * page's own experiment. When a page opens with a long run of text identical to an earlier page's opening,
 * that run is cut, keeping the experiment heading words («التجربة 2») that start the page's own part. */
export function stripRepeatedOpenings(pages: Page[]): Page[] {
  const firstSeen = new Map<string, string>();
  return pages.map((p) => {
    const key = p.text.slice(0, OPENING_KEY);
    const earlier = key.length === OPENING_KEY ? firstSeen.get(key) : undefined;
    if (earlier === undefined) {
      if (key.length === OPENING_KEY) firstSeen.set(key, p.text);
      return p;
    }
    let n = 0;
    while (n < earlier.length && n < p.text.length && earlier[n] === p.text[n]) n++;
    if (n < MIN_REPEAT || n >= p.text.length - 20) return p;
    let cut = p.text.slice(0, n);
    cut = cut.slice(0, Math.max(0, cut.search(/\s\S*$/))); // back to a word boundary
    cut = cut.replace(/(?:\s*(?:\d+\s*)?(?:التجربة|تجربة|نشاط|استهلالية|استهاللية)(?:\s*\d+)?)+\s*$/u, "");
    return { page: p.page, text: p.text.slice(cut.length).trimStart() };
  });
}

/** Table of contents: the early pages full of dot leaders. Dots shortened; capped. */
export function tableOfContents(pages: Page[], maxChars = 3500): string {
  const toc = pages.filter((p) => p.page <= 14 && (p.text.match(/\.{6,}/g)?.length ?? 0) >= 3);
  return toc.map((p) => p.text.replace(/\.{4,}/g, " … ").replace(/\n{2,}/g, "\n")).join("\n").slice(0, maxChars);
}

/** Headings (unit / lesson lines) seen on this page and the ones before it: the model uses the last few
 * to name the unit and lesson when the table of contents is missing or garbled. */
export function headingsBefore(pages: Page[], page: number, max = 6): string[] {
  const out: string[] = [];
  for (const p of pages) {
    if (p.page > page) break;
    for (const line of p.text.split("\n")) {
      const l = line.trim();
      if (l.length > 4 && l.length < 90 && /الوحد[ةه]|الدرس/.test(l)) out.push(`ص${p.page}: ${l}`);
    }
  }
  return [...new Set(out)].slice(-max);
}

export type ExpKind = "opening" | "experiment" | "investigate" | "activity";
export interface Extracted {
  page: number;
  exp_kind: ExpKind;
  exp_no: number | null;
  title: string;
  aim: string | null;
  tools: string[];
  unit_no: number | null;
  unit_title: string | null;
  lesson_no: number | null;
  lesson_title: string | null;
  confidence: number | null;
}

export const SYSTEM_PROMPT = `أنت تستخرج التجارب العملية من صفحات كتاب الطالب الأردني (علوم: فيزياء، كيمياء، أحياء، علوم الأرض).
النص مستخرج آلياً من PDF وفيه عيوب معروفة: الحركات محذوفة، و«لا/لأ» مكتوبة مقلوبة (مثل «األدوات» = «الأدوات»، «استهاللية» = «استهلالية»، «السالمة» = «السلامة»)، وأحياناً كلمات السطر الواحد بترتيب معكوس، وأرقام محاور الرسوم مختلطة بالنص.
اقرأ كل صفحة كاملة وافهمها، ثم أعد فقط التجارب العملية الفعلية التي ينفّذها الطالب: «تجربة استهلالية»، «التجربة 1، 2…»، «أستقصي»، أو نشاط عملي له مواد وأدوات وخطوات عمل.
لا تُعد: الإشارات إلى تجارب تاريخية في الشرح (مثل «تجربة رذرفورد»)، أو الأسئلة، أو «أتحقق»، أو «أفكر».
لكل تجربة:
- page: رقم الصفحة التي يبدأ فيها عنوان التجربة (من الأرقام المعطاة فقط).
- exp_kind: opening (تجربة استهلالية) | experiment (التجربة n) | investigate (أستقصي) | activity (نشاط عملي آخر).
- exp_no: رقم التجربة إن وُجد، وإلا null.
- title: عنوان التجربة كما في الكتاب، بإملاء عربي صحيح (صحّح القلب والعيوب، ولا تخترع).
- aim: الهدف في جملة قصيرة إن ذُكر، وإلا null.
- tools: المواد والأدوات كقائمة عناصر قصيرة بإملاء صحيح.
- unit_no/unit_title و lesson_no/lesson_title: من فهرس الكتاب وعناوين الوحدات والدروس المعطاة؛ null إن لم تكن متأكداً.
- confidence: من 0 إلى 1.
أعد JSON فقط بهذا الشكل بلا أي نص آخر: {"experiments":[...]} — وإن لم توجد تجارب: {"experiments":[]}.`;

export function buildUserPrompt(opts: {
  bookTitle: string; grade: number; semester: number | null; subject: string;
  toc: string; batch: { page: Page; next?: Page; headings: string[] }[];
}): string {
  const parts = [
    `الكتاب: ${opts.bookTitle} — الصف ${opts.grade}${opts.semester ? ` — الفصل ${opts.semester}` : ""} — ${opts.subject}`,
    opts.toc ? `فهرس الكتاب (مستخرج آلياً):\n${opts.toc}` : "فهرس الكتاب: غير متوفر",
  ];
  for (const b of opts.batch) {
    parts.push(
      `\n===== صفحة ${b.page.page} =====`,
      b.headings.length ? `عناوين الوحدات والدروس حتى هذه الصفحة:\n${b.headings.join("\n")}` : "",
      b.page.text.slice(0, 2600),
      b.next ? `--- بداية الصفحة التالية (${b.next.page}) للسياق فقط ---\n${b.next.text.slice(0, 600)}` : "",
    );
  }
  return parts.filter(Boolean).join("\n");
}

export const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
};
export const int = (v: unknown, lo: number, hi: number): number | null => {
  const n = typeof v === "string" ? Number(v.replace(/[^\d]/g, "")) : typeof v === "number" ? v : NaN;
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
};

/** Model text → validated experiments on the given pages only. Tolerates ```json fences and prose. */
export function parseModelJson(text: string, allowedPages: number[]): Extracted[] {
  const body = (/```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text).trim();
  const start = body.indexOf("{"), end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("model returned no JSON");
  const j = JSON.parse(body.slice(start, end + 1));
  const list: unknown[] = Array.isArray(j?.experiments) ? j.experiments : [];
  const allowed = new Set(allowedPages);
  const out: Extracted[] = [];
  for (const raw of list) {
    const e = raw as Record<string, unknown>;
    const page = int(e.page, 1, 2000);
    const title = clean(e.title, 200);
    if (!page || !allowed.has(page) || !title) continue;
    const kind = ["opening", "experiment", "investigate", "activity"].includes(String(e.exp_kind)) ? (e.exp_kind as ExpKind) : "experiment";
    const tools = (Array.isArray(e.tools) ? e.tools : typeof e.tools === "string" ? e.tools.split(/[،,]/) : [])
      .map((t) => clean(t, 160)).filter((t): t is string => !!t).slice(0, 25);
    const conf = typeof e.confidence === "number" && e.confidence >= 0 && e.confidence <= 1 ? e.confidence : null;
    out.push({
      page, exp_kind: kind, exp_no: int(e.exp_no, 1, 50), title, aim: clean(e.aim, 300), tools,
      unit_no: int(e.unit_no, 1, 20), unit_title: clean(e.unit_title, 160),
      lesson_no: int(e.lesson_no, 1, 20), lesson_title: clean(e.lesson_title, 160), confidence: conf,
    });
  }
  // the same experiment reported twice (page + continuation) → keep the first
  const seen = new Set<string>();
  return out.filter((e) => {
    const k = `${e.page}|${e.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ── matching (curriculum experiment → registry entry) ───────────────────────
export const MATCH_PROMPT = `أنت تربط تجارب كتاب الطالب الأردني بمحاكيات موجودة في منصة تعليمية.
لكل تجربة من الكتاب اختر المحاكاة الأنسب من القائمة المعطاة فقط (بالـ slug)، أو null إن لم تكن أي محاكاة تغطي نفس المفهوم الذي تقيسه التجربة.
لا تربط لمجرد تشابه عام في المادة: المحاكاة يجب أن تسمح للطالب بتنفيذ نفس التجربة أو قياس نفس العلاقة.
score من 0 إلى 1 (0.8+ تطابق واضح، 0.5–0.8 جزئي). reason جملة عربية قصيرة.
أعد JSON فقط: {"matches":[{"i":0,"slug":"...","score":0.8,"reason":"..."}]} — عنصر واحد لكل تجربة.`;

export function parseMatchJson(text: string, n: number, slugs: Set<string>): { i: number; slug: string | null; score: number; reason: string | null }[] {
  const body = (/```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text).trim();
  const start = body.indexOf("{"), end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("model returned no JSON");
  const j = JSON.parse(body.slice(start, end + 1));
  const list: unknown[] = Array.isArray(j?.matches) ? j.matches : [];
  const out = new Map<number, { i: number; slug: string | null; score: number; reason: string | null }>();
  for (const raw of list) {
    const m = raw as Record<string, unknown>;
    const i = int(m.i, 0, n - 1);
    if (i === null || out.has(i)) continue;
    const slug = typeof m.slug === "string" && slugs.has(m.slug) ? m.slug : null;
    const score = typeof m.score === "number" ? Math.max(0, Math.min(1, m.score)) : 0;
    out.set(i, { i, slug, score, reason: clean(m.reason, 200) });
  }
  return [...out.values()];
}
