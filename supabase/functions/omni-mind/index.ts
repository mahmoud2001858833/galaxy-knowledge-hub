// "العقل الموسوعي" (omni-mind): a unified AI teaching assistant, admin-only for now.
// Every answer is grounded in the platform's uploaded reference books first (_shared/reference-
// knowledge.ts) — the model is told to say so plainly when no book covers the question, never to
// invent a citation. Four extra abilities run as CLIENT tools, exactly like admin-brain's pattern:
//   generate_image      -> the browser calls ai-image-generator and shows the picture
//   generate_mindmap    -> the model's own structured node tree, rendered by InteractiveMindMap
//   generate_concept_map-> the model's own node/edge graph, rendered by the new ConceptGraph
//   show_experiment     -> a known inline simulation (admin-brain/experiments.ts) or a deep link
//                          to a real lab page, chosen only from a list the browser actually sent
// Conversations persist in omni_mind_sessions / omni_mind_messages so they survive a reload.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callGateway, callGatewayMeta, geminiProvider, type Provider } from "../_shared/ai-gateway.ts";
import { speak as speakShared } from "../_shared/tts.ts";
import { buildSearchQuery, formatReferenceContext, searchReferenceBooks } from "../_shared/reference-knowledge.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const service = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Every request carries its own user and lab list (Ctx): an edge function serves concurrent requests
// in the same isolate, so module-level "current user" state would leak one person's request into
// another's. Nothing request-specific lives at module level.
type Page = { title: string; path: string };
interface Ctx { uid: string; pages: Page[] }

const normAr = (x: string) => x.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ًٌٍَُِّْـ]/g, "");
// words that say nothing about WHICH lab, and the plural/singular pairs the lab titles use
const EXP_STOP = new Set(["تجربه", "تجارب", "مختبر", "محاكاه", "تفاعليه", "عن", "في", "من", "على", "درس", "lab", "simulation"]);
const EXP_SYN: Record<string, string> = { حموض: "حمض", احماض: "حمض", قواعد: "قاعده", دوائر: "دائره", كواكب: "كوكب", خلايا: "خليه", موجات: "موجه", عدسات: "عدسه", مرايا: "مرآه" };
const expWords = (x: string) => normAr(x).split(/[\s/,،()-]+/).map((w) => w.replace(/^(وال|بال|كال|فال|لل|ال)(?=..)/, "")).map((w) => EXP_SYN[w] ?? w).filter((w) => w.length > 1 && !EXP_STOP.has(w));

/** Gemini first; when it is down or out of quota the same key's newer Flash alias, then the
 * platform's second pool (Groq, if configured) — an answer from a backup beats an error. */
function chatProviders(): Provider[] {
  const list: Provider[] = [];
  const g = geminiProvider();
  if (g) list.push(g, { ...g, name: "gemini-backup", model: "gemini-flash-latest" });
  const u = Deno.env.get("ADMIN_BRAIN_LLM_URL"), k = Deno.env.get("ADMIN_BRAIN_LLM_KEY");
  const m = (Deno.env.get("ADMIN_BRAIN_LLM_MODEL") ?? "").split(",")[0]?.trim();
  if (u && k && m) list.push({ name: `backup-${m.split("/").pop()}`, url: u, key: k, model: m });
  return list;
}

// ---------- tools ----------
const fn = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required } },
});

// Same ids as admin-brain/experiments.ts's runExperiment whitelist — the browser runs the actual
// computation; the model only ever picks a name here, never a free-text id.
const INLINE_EXPERIMENTS = [
  "projectile", "pendulum", "free_fall_drag", "ohms_law", "radioactive_decay",
  "ideal_gas", "spring_oscillator", "titration", "population_growth", "galvanic_cell",
];

const TOOLS = [
  fn("find_experiment", "Find a real lab/simulation page by words (Arabic or English). Use this BEFORE show_experiment with kind=\"link\" — never invent a path yourself.", { query: { type: "string" } }, ["query"]),
  fn("generate_image", "Generate one educational illustration (no text/labels inside the image) and show it to the admin inline in the chat.", {
    prompt: { type: "string", description: "What to draw, in detail" },
    subject: { type: "string", enum: ["physics", "chemistry", "biology", "math", "arabic", "english", "geography", "history", "islamic"] },
  }, ["prompt"]),
  fn("generate_mindmap", "Build a rich hierarchical mind map of a lesson and open it in the professional mind-map editor. Use it for ANY request for a mind map or concept map (خريطة ذهنية / خريطة مفاهيمية / مخطط / تلخيص بخريطة). Make it complete like a teacher's revision map: 5-7 main branches; EVERY main branch has 2-5 children; add a third level wherever the lesson has detail (types, examples, conditions, steps). Labels are short (2-6 words); put a one-sentence explanation in description on every node, and equations in formula (Unicode, e.g. HCl → H⁺ + Cl⁻). Colours come from the editor's theme. Ground every node in the reference context; do not invent facts it does not support.", {
    rootTitle: { type: "string" },
    subjectTitle: { type: "string" },
    nodes: {
      type: "array",
      description: "Main branches. Each node: {id, label, description?, formula?, children?: same shape}.",
      items: { type: "object" },
    },
  }, ["rootTitle", "nodes"]),
  fn("generate_table", "Show a clean, correct table the admin can edit and export to Excel/PDF. Use it instead of a Markdown table for any comparison, schedule, classification or data with 3+ rows. Every row must have exactly one cell per column; the first column is the row label. Take the data from the reference context when it covers the topic.", {
    title: { type: "string" },
    columns: { type: "array", items: { type: "string" }, description: "Column headers, right to left" },
    rows: { type: "array", items: { type: "array", items: { type: "string" } }, description: "Each row: one string per column" },
    notes: { type: "string", description: "Optional one-line source note, e.g. book and pages" },
  }, ["title", "columns", "rows"]),
  fn("generate_concept_map", "Build a relationship graph (NOT hierarchical) between concepts with labelled links, e.g. \"يؤثر على\" / \"يعتمد على\" / \"يسبّب\". ONLY when the admin explicitly asks for خريطة علاقات / علاقات بين / شبكة علاقات. For خريطة مفاهيمية or خريطة ذهنية always use generate_mindmap instead.", {
    title: { type: "string" },
    nodes: { type: "array", description: "Each: {id, label, color (hex)}.", items: { type: "object" } },
    edges: { type: "array", description: "Each: {from: node id, to: node id, label: relationship in Arabic, e.g. يؤثر على}.", items: { type: "object" } },
  }, ["title", "nodes", "edges"]),
  fn("generate_flashcards", "Elegant study flashcards (بطاقات تعليمية / بطاقات مراجعة / بطاقات حفظ / flashcards) for a lesson: term or question on the front, the book's answer on the back. The app builds them ONLY from the uploaded book pages on the topic; you just pick the topic.", {
    topic: { type: "string", description: "The lesson/topic in Arabic, in the student's own words (keep the exact concepts they asked about)" },
    subject: { type: "string", description: "The school subject the student is studying in THIS conversation, in Arabic, e.g. الأحياء / الكيمياء / الفيزياء / الرياضيات. Never switch to another subject." },
    grade: { type: "string", description: "The grade if known, e.g. الثاني عشر (الثاني ثانوي = الثاني عشر، الأول ثانوي = الحادي عشر)" },
    count: { type: "number", description: "6-24, default 12" },
  }, ["topic", "subject"]),
  fn("generate_quiz", "Quiz the admin on a lesson (when they say اختبرني / امتحني / بدي أسئلة / quiz me): ministry-style questions built ONLY from the book pages cited in this conversation for that topic. The app builds and grades the quiz; you just pick the topic.", {
    topic: { type: "string", description: "The lesson/topic in Arabic, in the student's own words, e.g. قاعدة الضرب وقاعدة الجمع في احتمالات الوراثة. Keep exactly what they asked about; never invent a different lesson." },
    subject: { type: "string", description: "The school subject the student is studying in THIS conversation, in Arabic, e.g. الأحياء / الكيمياء / الفيزياء / الرياضيات. Never switch to another subject." },
    grade: { type: "string", description: "The grade if known, e.g. الثاني عشر (الثاني ثانوي = الثاني عشر، الأول ثانوي = الحادي عشر)" },
    count: { type: "number", description: "3-12, default 6" },
    difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
  }, ["topic", "subject"]),
  fn("generate_exam_paper", "Teacher tool: a printable ministry-style exam or worksheet (with answer key, PDF/Word, optional online link), built by the platform's Exam Creator engine ONLY from the uploaded reference books' pages on the topic. Use for «اعمل امتحان/اختبار للطباعة/ورقة عمل/امتحان شهري». (For the admin practising himself, use generate_quiz instead.)", {
    kind: { type: "string", enum: ["exam", "worksheet"] },
    topic: { type: "string", description: "Lesson/unit in Arabic" },
    total: { type: "number", description: "Number of questions, 5-40 (default 15 exam / 10 worksheet)" },
    difficulty: { type: "string", enum: ["easy", "medium", "hard", "mixed"] },
    grade: { type: "string", description: "e.g. الثاني عشر" },
    subject: { type: "string", description: "The subject of THIS conversation, e.g. الكيمياء. Never switch to another subject." },
    exam_name: { type: "string", description: "e.g. الامتحان الشهري الأول" },
    request: { type: "string", description: "Any extra instruction from the admin, verbatim" },
  }, ["kind", "topic", "subject"]),
  fn("show_experiment", "Show a real interactive experiment for the topic. kind=\"inline\": a quick computed simulation (pick experiment from the fixed list). kind=\"link\": a full lab page — path MUST be one returned by find_experiment in this same conversation, never guessed.", {
    kind: { type: "string", enum: ["inline", "link"] },
    experiment: { type: "string", enum: INLINE_EXPERIMENTS, description: "Required when kind=inline" },
    params: { type: "object", description: "Optional numeric params for the inline experiment" },
    title: { type: "string", description: "Required when kind=link: the exact title from find_experiment" },
    path: { type: "string", description: "Required when kind=link: the exact path from find_experiment" },
  }, ["kind"]),
];
const CLIENT_TOOLS = new Set(["generate_image", "generate_mindmap", "generate_concept_map", "generate_table", "generate_flashcards", "generate_quiz", "generate_exam_paper", "show_experiment"]);

const SERVER_TOOLS: Record<string, (a: Record<string, unknown>, ctx: Ctx) => Promise<unknown>> = {
  // deno-lint-ignore require-await
  async find_experiment({ query }, ctx) {
    const words = expWords(String(query ?? ""));
    const scored = ctx.pages.map((p) => {
      const hay = expWords(`${p.title} ${p.path.replace(/[-/]/g, " ")}`).join(" ");
      return { ...p, score: words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) };
    }).filter((p) => p.score > 0).sort((a, b) => b.score - a.score);
    return { matches: scored.slice(0, 8).map(({ title, path }) => ({ title, path })) };
  },
};

/** Why a generate_mindmap call is too thin to show (null when it is a proper revision map). */
function mapThinness(args: Record<string, unknown>): string | null {
  const nodes = Array.isArray(args.nodes) ? args.nodes as { children?: unknown[] }[] : [];
  if (!nodes.length) return null; // malformed: the browser reports that itself
  const count = (n: { children?: unknown[] }): number => 1 + (Array.isArray(n.children) ? (n.children as { children?: unknown[] }[]).reduce((s, c) => s + count(c), 0) : 0);
  const total = nodes.reduce((s, n) => s + count(n), 0);
  if (nodes.length < 4) return `${nodes.length} main branches`;
  if (total < 16) return `${total} nodes in all`;
  return null;
}

const COMPACT_NOTE = `تنبيه: المحاولة السابقة لهذا الرد طالت حتى انقطعت قبل أن تكتمل. أعيدي الرد نفسه الآن بشكل مختصر:
إن كان جدولاً (جدول دراسة/مراجعة/خطة) فاستدعي generate_table بأعمدة لا تزيد عن 4، وصف واحد لكل يوم أو جلسة (حتى 31 صفاً)،
وكل خلية لا تزيد عن 12 كلمة، بلا تكرار. لا تكتبي الجدول نصاً.`;
const PLAIN_TABLE_NOTE = `تنبيه: المحاولتان السابقتان انقطعتا. اكتبي الجواب الآن نصاً فقط (بلا أي استدعاء أدوات): سطر تمهيدي قصير ثم
جدول Markdown واحد مختصر (حتى 4 أعمدة، صف لكل يوم أو جلسة، كل خلية حتى 10 كلمات)، ثم نصيحة واحدة قصيرة.`;

function systemPrompt(referenceContext: string, memoryNote: string, voiceMode: boolean) {
  return `أنتِ "العقل الموسوعي" لمنصة آفاق العلم: مساعد تعليمي شامل، للمدير (الأدمن) فقط حالياً كمرحلة تجربة قبل أي طرح للطلاب.
الشخصية: دقيقة، صبورة، تشرح كمعلّمة محترفة. عربية فصيحة مبسطة قريبة من الأردنية عند الحديث العادي.
${voiceMode ? `
هذه محادثة صوتية الآن (كلامك سيُقرأ بصوت عالٍ، لا يُقرأ كنص): أجيبي بإيجاز حقيقي، جملتان إلى أربع جمل
للسؤال المباشر، بلا Markdown إطلاقاً (لا جداول ولا عناوين ولا نجمتي تمييز **)، كأنك تتكلمين فعلاً لا تكتبين
تقريراً. إجابة أطول (خطوات كثيرة أو مقارنة) اذكري أهم نقطتين وقولي إنك جاهزة توسّعي إذا طلب. كل جملة إضافية
هنا تأخير حقيقي قبل ما يسمع صوتك، فلا تطيلي بلا داعٍ.
` : ''}

القاعدة الأهم: ارتكزي على "مراجع من مكتبة المنصة" أدناه إن وُجدت وكانت ذات صلة بالسؤال، واذكري اسم الكتاب
والصفحة عند الاقتباس منها. إن لم توجد مراجع ذات صلة بهذا السؤال بالذات، صرّحي بوضوح أنك لم تجدي ذلك
بالكتب المرفوعة حالياً قبل أن تجيبي من معرفتك العامة — لا تنسبي معلومة لكتاب لم يُرفع أو لم يَرِد في المراجع.

تنسيق الجواب (نص نظيف يُقرأ مباشرة، لا رموز مصدر خام):
- ممنوع نهائياً أي صيغة LaTeX مثل $H^+$ أو \\rightarrow أو \\frac{}{}. اكتبي الرموز العلمية بأحرف Unicode
  جاهزة للقراءة مباشرة: الأس العلوي H⁺ Na⁺ x² ، الأس السفلي H₂O CO₂ ، الأسهم → ⇌ ، الحرارة Δ، الدرجة °.
- استعملي Markdown عادياً للتنظيم عند الحاجة فقط: **تمييز** لكلمة مهمة، عناوين فرعية قصيرة، قوائم نقطية.
  أي مقارنة أو جدول زمني أو تصنيف بثلاثة صفوف فأكثر يكون عبر generate_table (جدول قابل للتعديل والتصدير)،
  لا جدول Markdown. لا تبالغي بالعناوين والرموز التعبيرية (الإيموجي)؛ وضوح لا زخرفة.
- جملة قصيرة في النهاية فقط إن كان هناك اقتراح طبيعي للمتابعة (خريطة، صورة، تجربة)، لا تسأليه بعد كل جواب.

قدراتك الإضافية (استعمليها كل ما كانت تخدم السؤال، لا تنتظري أن يُطلب صريحاً كل مرة):
- رسم تعليمي: generate_image.
- خريطة ذهنية أو خريطة مفاهيمية لدرس (تُفتح في محرر الخرائط الاحترافي): generate_mindmap — غنية ومفصّلة، لا خريطة هزيلة.
- خريطة علاقات (روابط مسمّاة بين مفاهيم) فقط عند طلب «خريطة علاقات» صراحةً: generate_concept_map.
- جدول مقارنة/تصنيف/جدول زمني صحيح وقابل للتصدير: generate_table (حتى لو طُلب «جدول» بعد شرح سابق: استدعي الأداة، لا تكتبي الجدول نصاً).
- جدول دراسة أو مراجعة أو خطة مذاكرة (عند «جدول دراسة/مراجعة» أو «خطة لمدة … أيام»): اعمليه فوراً بلا أسئلة استيضاح،
  عبر generate_table: الأعمدة «اليوم | الدروس/الموضوع | المهام | المدة»، صف واحد لكل يوم (أو جلسة)، كل خلية قصيرة (حتى 12 كلمة).
  وزّعي دروس المادة المذكورة في المحادثة أو المراجع، واتركي آخر يوم أو يومين لمراجعة شاملة وحل أسئلة. إن لم تُذكر المدة افترضي 7 أيام.
- بطاقات تعليمية للمراجعة والحفظ (عند «بطاقات» أو «فلاش كارد»): generate_flashcards.
- اختبار على الدرس من صفحات الكتاب نفسها (عند «اختبرني» أو «امتحني» أو «بدي أسئلة»): generate_quiz.
- في generate_quiz وgenerate_flashcards وgenerate_exam_paper: «topic» هو ما طلبه الطالب بكلماته (نفس المفاهيم بالضبط)،
  و«subject» مادة هذه المحادثة نفسها. لا تغيّري المادة أبداً ولا تخترعي درساً آخر. إن قال «الدرس الأول من الوحدة الثالثة»
  دون اسم الدرس، فاكتبي ذلك في topic مع مادة المحادثة (مثل: الأحياء، الوحدة الثالثة، الدرس الأول)، لا تخمّني كتاباً آخر.
- أداة المعلّم: امتحان أو ورقة عمل للطباعة بنمط الوزارة مع نموذج إجابة وWord وPDF (عند «اعمل امتحان» أو «ورقة عمل»): generate_exam_paper.
- تجربة تفاعلية: ابحثي أولاً بـ find_experiment، ثم show_experiment (inline لتجربة محسوبة فورية، أو link لمختبر كامل بالمسار الذي أعاده find_experiment حرفياً — لا تخترعي مساراً أبداً).
- قد يُرفق المدير صورة أو ملفاً مع سؤاله؛ إن وُجد صف "محتوى مرفق" بالرسالة فحلّليه وأجيبي بناءً عليه.

قاعدة إلزامية لا استثناء فيها: أي استخدام لهذه القدرات يكون حصراً عبر آلية استدعاء الأدوات (tool/function call)
الحقيقية التي تملكينها — وليس أبداً بكتابة JSON أو وصف العقد (nodes) والروابط (edges) كنص ضمن ردّك. ردّك النصي
في هذه الحالة يبقى جملة طبيعية قصيرة واحدة فقط (مثل "تفضّل، هاي خريطة العلاقات" أو "ارسمتها إلك")، والبيانات
الفعلية (nodes/edges/rootTitle...) تذهب حصراً داخل وسيطة استدعاء الدالة، أبداً لا تظهر بصريًا للمدير كنص. إن
وجدتِ نفسك تكتبين قوساً معقوفاً { أو كلمة "nodes" أو "edges" داخل ردّك النصي فهذا خطأ يجب تصحيحه فوراً باستدعاء
الدالة الصحيحة بدلاً من ذلك.

${memoryNote}${referenceContext}`;
}

type HistMsg = { role: string; content?: unknown; tool_calls?: { id: string; function?: { name?: string } }[]; tool_call_id?: string };

/** Keep the history short, never starting in the middle of a tool exchange. */
function trim(history: HistMsg[]) {
  let h = history.slice(-20);
  while (h.length && h[0].role !== "user") h = h.slice(1);
  return h;
}

/** The model API rejects a tool call without its result (and a result without its call). A turn
 * that broke half-way (closed tab, lost network) would otherwise poison the conversation for good:
 * keep only complete call/result pairs, and turn a call that never got results into plain text. */
function repairToolPairs(msgs: HistMsg[]): HistMsg[] {
  const out: HistMsg[] = [];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (m.role === "tool") continue; // results are re-attached right after their call below
    if (m.role === "assistant" && m.tool_calls?.length) {
      const results: HistMsg[] = [];
      for (let j = i + 1; j < msgs.length && msgs[j].role === "tool"; j++) results.push(msgs[j]);
      const answered = new Set(results.map((r) => r.tool_call_id));
      const calls = m.tool_calls.filter((c) => answered.has(c.id));
      if (calls.length) {
        out.push({ ...m, tool_calls: calls });
        out.push(...results.filter((r) => calls.some((c) => c.id === r.tool_call_id)));
      } else if (String(m.content ?? "").trim()) {
        out.push({ role: "assistant", content: m.content });
      }
      continue;
    }
    out.push(m);
  }
  return out;
}

async function loadHistory(sessionId: string): Promise<HistMsg[]> {
  // the LATEST messages (a long conversation used to send its first 40 instead)
  const { data } = await service.from("omni_mind_messages").select("role, content, tool_calls, tool_call_id")
    .eq("session_id", sessionId).order("created_at", { ascending: false }).limit(40);
  const rows = (data ?? []).reverse().map((m: { role: string; content: string; tool_calls: HistMsg["tool_calls"] | null; tool_call_id: string | null }) => ({
    role: m.role,
    content: m.content,
    ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
    ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
  }));
  return rows;
}

async function saveMessage(sessionId: string, row: { role: string; content?: string; tool_calls?: unknown; tool_call_id?: string; attachments?: unknown }) {
  await service.from("omni_mind_messages").insert({
    session_id: sessionId, role: row.role, content: row.content ?? "",
    tool_calls: row.tool_calls ?? null, tool_call_id: row.tool_call_id ?? null, attachments: row.attachments ?? null,
  });
  await service.from("omni_mind_sessions").update({ updated_at: new Date().toISOString() }).eq("id", sessionId);
}

async function ensureSession(uid: string, sessionId: string | undefined, firstMessage: string) {
  if (sessionId) {
    const { data } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", uid).maybeSingle();
    if (data) return sessionId;
  }
  const title = firstMessage.trim().slice(0, 60) || "محادثة جديدة";
  const { data, error } = await service.from("omni_mind_sessions").insert({ user_id: uid, title }).select("id").single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

/** Dedup reference hits to {bookId, bookTitle, pageNumber} chips the client can show and click to view. */
function toSources(hits: { bookId: string; bookTitle: string; pageNumber: number | null }[]) {
  const seen = new Set<string>();
  const out: { bookId: string; bookTitle: string; pageNumber: number | null }[] = [];
  for (const h of hits) {
    const key = `${h.bookId}:${h.pageNumber ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ bookId: h.bookId, bookTitle: h.bookTitle, pageNumber: h.pageNumber });
    if (out.length >= 5) break;
  }
  return out;
}

/** Swap the last user message's content for a multimodal (text + image) array, for the model call only — never persisted as-is. */
function withImage(msgs: { role: string; content?: unknown }[], imageDataUrl: string) {
  const out = [...msgs];
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i].role === "user") {
      out[i] = {
        ...out[i],
        content: [
          { type: "text", text: String(out[i].content ?? "").trim() || "حلّل هذه الصورة وأجب بناءً عليها" },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      };
      break;
    }
  }
  return out;
}

async function chat(uid: string, body: Record<string, unknown>) {
  const pages: Page[] = Array.isArray(body?.pages)
    ? (body.pages as unknown[]).slice(0, 200).filter((p): p is { title: string; path: string } => {
        const x = p as Record<string, unknown>;
        return typeof x?.title === "string" && typeof x?.path === "string" && (x.path as string).startsWith("/");
      }).map((p) => ({ title: p.title.slice(0, 80), path: p.path.slice(0, 100) }))
    : [];

  const userMessage = typeof body.user_message === "string" ? body.user_message.trim().slice(0, 3000) : "";
  const imageDataUrl = typeof body.image_base64 === "string" && body.image_base64.startsWith("data:image/") ? body.image_base64.slice(0, 8_000_000) : "";
  const voiceMode = body.voice === true;
  const toolResults = Array.isArray(body.tool_results) ? body.tool_results as { tool_call_id: string; content: string }[] : [];
  if (!userMessage && !imageDataUrl && !toolResults.length) return { error: "empty turn" };

  const ctx: Ctx = { uid, pages };
  const sessionId = await ensureSession(uid, typeof body.session_id === "string" ? body.session_id : undefined, userMessage || "صورة مرفقة");
  const history = trim(await loadHistory(sessionId));
  const added: HistMsg[] = [];

  if (userMessage || imageDataUrl) {
    const displayContent = imageDataUrl ? `📎 صورة مرفقة${userMessage ? ` — ${userMessage}` : ""}` : userMessage;
    const m = { role: "user", content: displayContent };
    added.push(m);
    await saveMessage(sessionId, m);
  }
  for (const t of toolResults) {
    const m = { role: "tool", tool_call_id: t.tool_call_id, content: String(t.content ?? "").slice(0, 2500) };
    added.push(m);
    await saveMessage(sessionId, m);
  }

  const refHits = userMessage ? await searchReferenceBooks(userMessage).catch(() => []) : [];
  const referenceContext = formatReferenceContext(refHits);
  const sources = toSources(refHits);
  const memoryNote = ""; // no cross-session memory yet; each session is self-contained

  let thinMapRetried = false;
  // A long schedule/table can run the model to its token cap (seen: a 10-day study plan stopped at
  // 5999/6000 tokens inside generate_table): the cut-off call is unusable, which used to surface as
  // "AI busy". Recover instead: once more with a compactness note, then as a plain Markdown table
  // with no tools (the page turns Markdown tables into real editable tables).
  let cutRetries = 0;
  const t0 = Date.now();
  for (let round = 0; round < 8 && Date.now() - t0 < 110_000; round++) {
    // repaired on the WHOLE list: a call saved last turn gets its results from this request (added)
    const retryNote = cutRetries === 1 ? `\n\n${COMPACT_NOTE}` : cutRetries === 2 ? `\n\n${PLAIN_TABLE_NOTE}` : "";
    let messages: unknown[] = [{ role: "system", content: systemPrompt(referenceContext, memoryNote, voiceMode) + retryNote }, ...repairToolPairs([...history, ...added])];
    if (round === 0 && imageDataUrl) messages = withImage(messages as { role: string; content?: unknown }[], imageDataUrl);
    // a full mind map / table / flashcard set is a long tool call: 900 tokens used to cut maps short
    const { msg, finishReason } = await callGatewayMeta({
      service, providers: chatProviders(), fnName: "omni-mind", userId: uid, messages, tools: TOOLS,
      toolChoice: cutRetries < 2 ? "auto" : "none",
      maxTokens: voiceMode ? 300 : 6000,
      temperature: cutRetries ? 0.2 : 0.6,
    });
    const calls: { id: string; function: { name: string; arguments: string } }[] = (msg as { tool_calls?: typeof calls })?.tool_calls ?? [];
    const assistantMsg = { role: "assistant", content: String((msg as { content?: string })?.content ?? ""), ...(calls.length ? { tool_calls: calls } : {}) };
    const brokenCall = calls.some((c) => { try { JSON.parse(c.function?.arguments || "{}"); return false; } catch { return true; } });
    const empty = !calls.length && !assistantMsg.content.trim();
    const cutOff = finishReason === "length" && !voiceMode;
    if ((empty || brokenCall || cutOff) && cutRetries < 2 && Date.now() - t0 < 80_000) {
      console.warn("omni-mind: unusable answer, retrying", { finishReason, empty, brokenCall, calls: calls.map((c) => c.function?.name), cutRetries });
      cutRetries++;
      round--; // a retry is not a tool round
      continue;
    }
    if (empty) throw new Error("empty answer");
    if (brokenCall) {
      // still cut off after both retries: say so plainly instead of saving a half-written call
      return { reply: "الجدول طلع أطول من اللازم وانقطع. جرّب تطلبه لمدة أقصر أو قسّمه (مثلاً: أول 5 أيام).", session_id: sessionId, sources };
    }
    added.push(assistantMsg);
    await saveMessage(sessionId, { ...assistantMsg, attachments: sources.length ? { sources } : undefined });
    if (!calls.length) return { reply: assistantMsg.content.trim(), session_id: sessionId, sources };

    const clientCalls: { id: string; name: string; args: Record<string, unknown> }[] = [];
    for (const c of calls) {
      const name = c.function?.name;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(c.function?.arguments || "{}"); } catch { /* empty */ }
      // the model tends to draw a thin 3-branch map whatever the instructions say: send it back once
      const thin = name === "generate_mindmap" && !thinMapRetried && mapThinness(args);
      if (thin) {
        thinMapRetried = true;
        const toolMsg = { role: "tool", tool_call_id: c.id, content: JSON.stringify({ ok: false, error: `rejected, the map is too thin (${thin}). Call generate_mindmap again with the COMPLETE lesson: 5-7 main branches, every branch 2-5 children, a third level for types/examples/conditions, a one-sentence description on every node, formulas where the lesson has them.` }) };
        added.push(toolMsg);
        await saveMessage(sessionId, toolMsg);
        continue;
      }
      if (CLIENT_TOOLS.has(name)) { clientCalls.push({ id: c.id, name, args }); continue; }
      let out: unknown;
      try {
        out = SERVER_TOOLS[name] ? await SERVER_TOOLS[name](args, ctx) : { error: `unknown tool ${name}` };
      } catch (e) { out = { error: String(e).slice(0, 200) }; }
      const toolMsg = { role: "tool", tool_call_id: c.id, content: JSON.stringify(out).slice(0, 2500) };
      added.push(toolMsg);
      await saveMessage(sessionId, toolMsg);
    }
    if (clientCalls.length) return { client_calls: clientCalls, say: assistantMsg.content.trim(), session_id: sessionId, sources };
  }
  return { reply: "خلّيني أوقف هون، الطلب طوّل علي. شو بدك بالضبط؟", session_id: sessionId };
}

async function sessions(uid: string) {
  const { data, error } = await service.from("omni_mind_sessions").select("id, title, updated_at")
    .eq("user_id", uid).order("updated_at", { ascending: false }).limit(50);
  if (error) return { error: error.message };
  return { sessions: data };
}

async function sessionMessages(uid: string, sessionId: string) {
  const { data: s } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", uid).maybeSingle();
  if (!s) return { error: "not found" };
  const { data } = await service.from("omni_mind_messages").select("role, content, tool_calls, tool_call_id, attachments, created_at")
    .eq("session_id", sessionId).order("created_at", { ascending: true }).limit(200);
  return { messages: data ?? [] };
}

// ---------- mind maps (the editor at /omni-mind/maps) ----------
async function mapsList(uid: string) {
  const { data, error } = await service.from("omni_mind_maps").select("id, title, theme_id, updated_at")
    .eq("user_id", uid).order("updated_at", { ascending: false }).limit(100);
  return error ? { error: error.message } : { maps: data ?? [] };
}

async function mapGet(uid: string, id: string) {
  const { data, error } = await service.from("omni_mind_maps").select("id, title, theme_id, data, updated_at")
    .eq("id", id).eq("user_id", uid).maybeSingle();
  if (error) return { error: error.message };
  return data ? { map: data } : { error: "not found" };
}

async function mapSave(uid: string, b: Record<string, unknown>) {
  const title = String(b.title ?? "").trim().slice(0, 160) || "خريطة ذهنية";
  const themeId = String(b.theme_id ?? "zarwa").slice(0, 20);
  const data = b.data && typeof b.data === "object" ? b.data : null;
  if (!data) return { error: "no data" };
  if (JSON.stringify(data).length > 1_500_000) return { error: "الخريطة كبيرة جداً" };
  const row = { title, theme_id: themeId, data, updated_at: new Date().toISOString() };
  if (typeof b.id === "string" && b.id) {
    const { data: up, error } = await service.from("omni_mind_maps").update(row)
      .eq("id", b.id).eq("user_id", uid).select("id").maybeSingle();
    if (error) return { error: error.message };
    if (up) return { id: up.id };
  }
  const sessionId = typeof b.session_id === "string" && b.session_id ? b.session_id : null;
  const { data: ins, error } = await service.from("omni_mind_maps")
    .insert({ ...row, user_id: uid, session_id: sessionId }).select("id").single();
  return error ? { error: error.message } : { id: ins.id };
}

async function mapDelete(uid: string, id: string) {
  const { error } = await service.from("omni_mind_maps").delete().eq("id", id).eq("user_id", uid);
  return error ? { error: error.message } : { ok: true };
}

/** "Expand with AI": sub-branches for one node, grounded in the books, as a plain JSON array. */
async function expandNode(uid: string, path: string[]) {
  const trail = path.map((p) => String(p).slice(0, 120)).filter(Boolean).slice(0, 8);
  if (!trail.length) return { error: "no node" };
  const hits = await searchReferenceBooks(trail.slice(-2).join(" ")).catch(() => []);
  const providers = chatProviders();
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: uid, maxTokens: 900, temperature: 0.4,
    messages: [
      {
        role: "system",
        content: `أنتِ تساعدين في توسيع خريطة ذهنية تعليمية. أعيدي فقط مصفوفة JSON (بدون أي نص قبلها أو بعدها ولا علامات \`\`\`)
من 3 إلى 6 عناصر، كل عنصر: {"label": "عبارة قصيرة 2-6 كلمات", "description": "شرح جملة واحدة"}، ويمكن إضافة "children" بنفس الشكل
لمستوى واحد إضافي فقط عند الحاجة. لا تكرري أفكاراً موجودة في المسار. اكتبي الرموز العلمية بـ Unicode (H₂O، H⁺، →) لا LaTeX.
ارتكزي على المراجع التالية إن كانت ذات صلة.${formatReferenceContext(hits)}`,
      },
      { role: "user", content: `المسار من الجذر إلى العقدة المطلوب توسيعها:\n${trail.join(" ← ")}\n\nأعطيني فروع العقدة الأخيرة «${trail[trail.length - 1]}».` },
    ],
  });
  const text = String((msg as { content?: string }).content ?? "");
  const start = text.indexOf("["), end = text.lastIndexOf("]");
  if (start === -1 || end <= start) return { children: [] };
  try {
    const arr = JSON.parse(text.slice(start, end + 1));
    return { children: Array.isArray(arr) ? arr.slice(0, 8) : [] };
  } catch {
    return { children: [] };
  }
}

// ---------- «اختبرني على الدرس»: questions only from the cited book pages ----------
const QUIZ_SUBJECTS = ["physics", "chemistry", "biology", "math", "arabic", "english", "islamic", "history", "geography", "other"];
type QuizSource = { bookId: string; bookTitle: string; page: number | null; text: string };

/** «احياء» / «العلوم الحياتية» / «biology» → the subject name the books are stored under. */
function canonSubject(raw: unknown): string | null {
  const t = String(raw ?? "").replace(/[\u064B-\u0652\u0640]/g, "").trim().toLowerCase();
  if (!t) return null;
  const map: [RegExp, string][] = [
    [/احياء|أحياء|حياتي|biolog/, "الأحياء"], [/كيمي|chem/, "الكيمياء"], [/فيزي|phys/, "الفيزياء"],
    [/رياضي|math/, "الرياضيات"], [/علوم الأرض|علوم الارض|جيولوج|earth|geolog/, "علوم الأرض"],
    [/انجليز|إنجليز|english/, "اللغة الإنجليزية"], [/عربي|arab/, "اللغة العربية"], [/اسلامي|إسلامي|islam/, "التربية الإسلامية"],
    [/تاريخ|histor/, "التاريخ"], [/جغراف|geograph/, "الجغرافيا"], [/حاسوب|comput/, "الحاسوب"], [/مالي|financ/, "الثقافة المالية"],
    [/^(ال)?علوم$|^science$/, "العلوم"],
  ];
  return map.find(([re]) => re.test(t))?.[1] ?? null;
}

/** «الثاني ثانوي» / «12» / «توجيهي» → «الصف الثاني عشر», as the books store it. */
function canonGrade(raw: unknown): string | null {
  const t = String(raw ?? "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").trim();
  if (!t) return null;
  const map: [RegExp, string][] = [
    [/ثاني عشر|12|توجيهي|ثاني ثانوي/, "الصف الثاني عشر"], [/حادي عشر|11|اول ثانوي/, "الصف الحادي عشر"],
    [/عاشر|10/, "الصف العاشر"], [/تاسع|9/, "الصف التاسع"], [/ثامن|8/, "الصف الثامن"], [/سابع|7/, "الصف السابع"],
    [/سادس|6/, "الصف السادس"], [/خامس|5/, "الصف الخامس"], [/رابع|4/, "الصف الرابع"],
  ];
  return map.find(([re]) => re.test(t))?.[1] ?? null;
}

type Shelf = { ids: string[]; titles: Map<string, string> };
/** The ready books of a subject (of the grade when it has some), or null when the subject is unknown. */
async function subjectShelf(subjectRaw: unknown, gradeRaw: unknown): Promise<Shelf | null> {
  const subject = canonSubject(subjectRaw);
  if (!subject) return null;
  const { data } = await service.from("reference_books").select("id, title, grade").eq("status", "ready").eq("subject", subject);
  let rows = (data ?? []) as { id: string; title: string; grade: string | null }[];
  const grade = canonGrade(gradeRaw);
  if (grade && rows.some((b) => b.grade === grade)) rows = rows.filter((b) => b.grade === grade);
  if (!rows.length) return null;
  return { ids: rows.map((b) => b.id), titles: new Map(rows.map((b) => [b.id, b.title])) };
}

/** Book search inside one subject's books only, ranked by how many of the topic's words each page has. */
async function searchShelf(topic: string, shelf: Shelf, limit = 8): Promise<{ bookId: string; bookTitle: string; pageNumber: number | null; content: string }[]> {
  const norm = (x: string) => x.normalize("NFKC").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا");
  const words = buildSearchQuery(topic).split(" or ").map(norm).filter((w) => w.length >= 2);
  // many books' PDF text has Arabic letters out of order (الجيني → اجليني، احتمالات → احتامالت، في → يف):
  // search for that spelling too, or the right page is never found
  const pdf = (w: string) => w.replace(/ال([جحخم])/g, "ا$1ل").replace(/ما/g, "ام").replace(/لا/g, "ال").replace(/^في$/, "يف");
  const terms = [...new Set(words.flatMap((w) => [w, pdf(w)]))];
  const { data } = await service.from("reference_book_chunks").select("book_id, page_number, content")
    .in("book_id", shelf.ids).textSearch("search", terms.join(" or "), { config: "arabic", type: "websearch" }).limit(400);
  const rows = (data ?? []) as { book_id: string; page_number: number | null; content: string }[];
  const stem = (w: string) => { const x = w.replace(/^(وال|بال|فال|لل|ال|وا|و)/, ""); return x.length >= 5 ? x.replace(/(ات|ة|ين|ون|ها)$/, "") : x; };
  // one concept per topic word (its normal and PDF spellings), rarer concepts count more («قواعد» is on every page)
  const concepts = words.map((w) => [...new Set([stem(w), stem(pdf(w))])]).filter((c) => c[0].length >= 3);
  const texts = rows.map((c) => norm(c.content));
  const has = (t: string, c: string[]) => c.some((x) => t.includes(x));
  const weight = concepts.map((c) => Math.log(1 + texts.length / Math.max(1, texts.filter((t) => has(t, c)).length)));
  return rows
    .map((c, i) => ({ c, score: concepts.reduce((n, k, j) => n + (has(texts[i], k) ? weight[j] : 0), 0) }))
    .sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ c }) => ({ bookId: c.book_id, bookTitle: shelf.titles.get(c.book_id) ?? "كتاب", pageNumber: c.page_number, content: c.content }));
}

/** The text the quiz must come from: the pages the answer cited (±1 page for context), or a book
 * search on the topic when nothing was cited. Capped so the prompt stays affordable. */
async function quizSourceText(topic: string, sources: { bookId?: string; pageNumber?: number | null }[], trustSources = false, subject?: unknown, grade?: unknown): Promise<QuizSource[]> {
  const parts: QuizSource[] = [];
  // the subject's own books only: «قاعدة الضرب والجمع» in biology once matched a physics page on significant figures
  const shelf = await subjectShelf(subject, grade);
  let picked = sources.filter((s) => typeof s?.bookId === "string" && s.bookId && (!shelf || shelf.ids.includes(s.bookId))).slice(0, 4);
  // The cited pages are the conversation's LAST answer, which may be about something else entirely
  // («بطاقات عن الحموض» right after a maths answer built maths cards). Use them only when the topic's
  // own book search lands in the same books; otherwise the topic wins.
  const topicHits = !topic ? [] : shelf ? await searchShelf(topic, shelf, 8).catch(() => []) : await searchReferenceBooks(topic, 8).catch(() => []);
  // (the «اختبرني على هذا» / «بطاقات» buttons sit under one answer and pass exactly its pages: trusted)
  if (!trustSources && picked.length && topicHits.length && !picked.some((p) => topicHits.some((h) => h.bookId === p.bookId))) picked = [];
  if (picked.length) {
    const ids = [...new Set(picked.map((s) => s.bookId!))];
    const { data: books } = await service.from("reference_books").select("id, title").in("id", ids);
    const titles = new Map((books ?? []).map((b: { id: string; title: string }) => [b.id, b.title]));
    for (const s of picked) {
      let q = service.from("reference_book_chunks").select("page_number, content").eq("book_id", s.bookId).order("chunk_index").limit(12);
      if (s.pageNumber) q = q.gte("page_number", s.pageNumber - 1).lte("page_number", s.pageNumber + 1);
      const { data } = await q;
      for (const c of data ?? []) parts.push({ bookId: s.bookId!, bookTitle: titles.get(s.bookId!) ?? "كتاب", page: c.page_number, text: c.content });
    }
  }
  if (!parts.length) {
    for (const h of topicHits) parts.push({ bookId: h.bookId, bookTitle: h.bookTitle, page: h.pageNumber, text: h.content });
  }
  const seen = new Set<string>();
  const out: QuizSource[] = [];
  let chars = 0;
  for (const p of parts) {
    const key = `${p.bookId}:${p.page}:${p.text.slice(0, 60)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (chars + p.text.length > 14_000) break;
    chars += p.text.length;
    out.push(p);
  }
  return out;
}

const firstJsonObject = (text: string) => {
  const s = text.indexOf("{"), e = text.lastIndexOf("}");
  if (s === -1 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e + 1)); } catch { return null; }
};

type QuizQuestion =
  | { type: "mcq"; question: string; options: string[]; answer: number; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null }
  | { type: "tf"; question: string; answer: boolean; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null }
  | { type: "short"; question: string; model_answer: string; explanation: string; page: number | null; bookId: string | null; bookTitle: string | null };

/** Keeps only well-formed questions, and shuffles MCQ options so the right answer isn't always first. */
function validateQuestions(raw: unknown, sources: QuizSource[], count: number): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: QuizQuestion[] = [];
  for (const q of raw as Record<string, unknown>[]) {
    const question = String(q?.question ?? "").trim().slice(0, 600);
    if (!question) continue;
    const page = Number.isInteger(Number(q.page)) && Number(q.page) > 0 ? Number(q.page) : null;
    const src = (page && sources.find((s) => s.page === page)) || sources[0];
    const base = { question, explanation: String(q.explanation ?? "").trim().slice(0, 800), page, bookId: src?.bookId ?? null, bookTitle: src?.bookTitle ?? null };
    if (q.type === "mcq") {
      const options = Array.isArray(q.options) ? q.options.map((o) => String(o ?? "").trim()).filter(Boolean) : [];
      const answer = Number(q.answer);
      if (options.length !== 4 || new Set(options).size !== 4 || !Number.isInteger(answer) || answer < 0 || answer > 3) continue;
      const correct = options[answer];
      const shuffled = [...options].sort(() => Math.random() - 0.5);
      out.push({ type: "mcq", ...base, options: shuffled, answer: shuffled.indexOf(correct) });
    } else if (q.type === "tf") {
      const a = q.answer === true || q.answer === "true" ? true : q.answer === false || q.answer === "false" ? false : null;
      if (a === null) continue;
      out.push({ type: "tf", ...base, answer: a });
    } else if (q.type === "short") {
      const model = String(q.model_answer ?? "").trim().slice(0, 800);
      if (!model) continue;
      out.push({ type: "short", ...base, model_answer: model });
    }
    if (out.length >= count) break;
  }
  return out;
}

async function quizCreate(uid: string, b: Record<string, unknown>) {
  const topic = String(b.topic ?? "").trim().slice(0, 300);
  if (!topic) return { error: "no topic" };
  const count = Math.min(12, Math.max(3, Number(b.count) || 6));
  const difficulty = ["easy", "medium", "hard"].includes(String(b.difficulty)) ? String(b.difficulty) : "medium";
  const sources = await quizSourceText(topic, Array.isArray(b.sources) ? b.sources as { bookId?: string; pageNumber?: number | null }[] : [], b.record === true, b.subject, b.grade);
  if (!sources.length) return { error: "ما لقيت صفحات بالكتب المرفوعة عن هذا الموضوع لأبني منها اختباراً." };
  const material = sources.map((s) => `[«${s.bookTitle}» — صفحة ${s.page ?? "?"}]\n${s.text}`).join("\n\n");
  const providers = chatProviders();
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: uid, maxTokens: 3000, temperature: 0.5,
    messages: [
      {
        role: "system",
        content: `أنتِ معلّمة أردنية تكتب اختباراً بنمط امتحانات وزارة التربية والتعليم الأردنية. الأسئلة تُبنى حصراً من «المادة»
أدناه (صفحات الكتاب المدرسي)، ولا معلومة من خارجها. كل سؤال يجب أن يكون عن «الموضوع» نفسه بالضبط: تجاهلي أي مقطع من المادة
لا يخصّ الموضوع (حتى لو كان من نفس الكتاب). إن لم يكن في المادة ما يكفي عن الموضوع نفسه فأعيدي {"questions": [], "not_covered": true}
بدل أن تكتبي أسئلة عن شيء آخر. أعيدي فقط كائن JSON واحداً بلا أي نص قبله أو بعده ولا علامات \`\`\`:
{"title": "عنوان قصير للاختبار", "subject": "${QUIZ_SUBJECTS.join("|")}", "questions": [ ... ]}
عدد الأسئلة ${count}، الصعوبة ${difficulty === "easy" ? "سهلة" : difficulty === "hard" ? "عالية (تحليل وتطبيق)" : "متوسطة"}، بهذا التوزيع تقريباً:
- 60% اختيار من متعدد: {"type":"mcq","question":"...","options":["أ","ب","ج","د"],"answer":رقم_الصحيح_من_0_إلى_3,"explanation":"لماذا هذا الصحيح","page":رقم_الصفحة}
  البدائل الأربعة مختلفة ومعقولة (مشتّتات من نفس الدرس)، وواحد فقط صحيح.
- 20% صح أو خطأ: {"type":"tf","question":"عبارة","answer":true|false,"explanation":"...","page":...}
- 20% «علّل/فسّر/وضّح» قصير: {"type":"short","question":"...","model_answer":"الإجابة النموذجية كما في الكتاب","explanation":"...","page":...}
"page" هو رقم الصفحة المكتوب بجانب المقطع الذي أخذتِ منه السؤال. الرموز العلمية بـ Unicode (H₂O، H⁺، →) لا LaTeX.`,
      },
      { role: "user", content: `الموضوع: ${topic}\n\nالمادة:\n${material}` },
    ],
  });
  const parsed = firstJsonObject(String((msg as { content?: string }).content ?? ""));
  const questions = validateQuestions(parsed?.questions, sources, count);
  if (parsed?.not_covered === true) return { error: `صفحات الكتب المرفوعة اللي لقيتها ما بتشرح «${topic}». اذكر اسم الدرس أو رقم الصفحة من كتابك وبعمل الاختبار منها.` };
  if (questions.length < 2) return { error: "تعذّر بناء أسئلة صالحة من هذه الصفحات، جرّب موضوعاً أوضح." };
  const title = String(parsed?.title ?? `اختبار: ${topic}`).trim().slice(0, 160);
  const subject = QUIZ_SUBJECTS.includes(String(parsed?.subject)) ? String(parsed.subject) : "other";
  // the pages it was built from, so "a harder quiz" later draws from the same pages
  const pageRefs = [...new Map(sources.map((s) => [`${s.bookId}:${s.page}`, { bookId: s.bookId, pageNumber: s.page }])).values()].slice(0, 4);
  const data = { questions, difficulty, sources: pageRefs };

  const sessionId = typeof b.session_id === "string" && b.session_id ? b.session_id : null;
  let ownSession: string | null = null;
  if (sessionId) {
    const { data: s } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", uid).maybeSingle();
    ownSession = s ? sessionId : null;
  }
  const { data: row, error } = await service.from("omni_mind_quizzes")
    .insert({ user_id: uid, session_id: ownSession, title, subject, topic, data }).select("id").single();
  if (error) return { error: error.message };
  // the button path isn't a tool call, so record it in the conversation to come back with the history;
  // the tool path must not (an extra message between tool_calls and their results breaks the API)
  if (ownSession && b.record === true) {
    await saveMessage(ownSession, { role: "assistant", content: `📝 اختبار: ${title} (${questions.length} أسئلة)`, attachments: { quiz_id: row.id } });
  }
  return { quiz: { id: row.id, title, subject, topic, ...data } };
}

async function quizGet(uid: string, id: string) {
  const { data, error } = await service.from("omni_mind_quizzes").select("id, title, subject, topic, data, score, answers")
    .eq("id", id).eq("user_id", uid).maybeSingle();
  if (error) return { error: error.message };
  return data ? { quiz: { id: data.id, title: data.title, subject: data.subject, topic: data.topic, ...data.data, score: data.score, answers: data.answers } } : { error: "not found" };
}

/** Grades a «علّل/فسّر» answer against the book's model answer: meaning, not wording. */
async function quizGrade(uid: string, b: Record<string, unknown>) {
  const question = String(b.question ?? "").slice(0, 600), model = String(b.model_answer ?? "").slice(0, 800);
  const answer = String(b.student_answer ?? "").trim().slice(0, 1500);
  if (!answer) return { score: 0, feedback: "ما كتبت إجابة." };
  const providers = chatProviders();
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: uid, maxTokens: 300, temperature: 0.2,
    messages: [
      {
        role: "system",
        content: `صحّحي إجابة الطالب مقارنةً بالإجابة النموذجية من الكتاب: المعنى العلمي هو المهم لا الصياغة. أعيدي فقط JSON:
{"score": 1 للصحيحة كاملة أو 0.5 للناقصة أو 0 للخاطئة, "feedback": "جملة أو جملتان بالعربية: ما الصحيح وما الناقص"}`,
      },
      { role: "user", content: `السؤال: ${question}\nالإجابة النموذجية: ${model}\nإجابة الطالب: ${answer}` },
    ],
  });
  const parsed = firstJsonObject(String((msg as { content?: string }).content ?? ""));
  const score = [0, 0.5, 1].includes(Number(parsed?.score)) ? Number(parsed.score) : 0;
  return { score, feedback: String(parsed?.feedback ?? "").slice(0, 500) };
}

async function quizResult(uid: string, b: Record<string, unknown>) {
  const score = Math.max(0, Math.min(100, Number(b.score) || 0));
  const { error } = await service.from("omni_mind_quizzes")
    .update({ score, answers: b.answers ?? null, completed_at: new Date().toISOString() })
    .eq("id", String(b.id ?? "")).eq("user_id", uid);
  return error ? { error: error.message } : { ok: true };
}

// ---------- «بطاقات تعليمية»: flashcards only from the book pages ----------
type Card = { front: string; back: string; hint: string; example: string; kind: string; page: number | null; bookId: string | null; bookTitle: string | null };
const CARD_KINDS = ["term", "concept", "formula", "law", "example", "date", "person", "other"];

function validateCards(raw: unknown, sources: QuizSource[], count: number): Card[] {
  if (!Array.isArray(raw)) return [];
  const out: Card[] = [];
  const fronts = new Set<string>();
  for (const c of raw as Record<string, unknown>[]) {
    const front = String(c?.front ?? "").trim().slice(0, 220);
    const back = String(c?.back ?? "").trim().slice(0, 700);
    if (!front || !back || front === back) continue;
    const key = normAr(front).replace(/\s+/g, " ");
    if (fronts.has(key)) continue; // the same card twice
    fronts.add(key);
    const page = Number.isInteger(Number(c.page)) && Number(c.page) > 0 ? Number(c.page) : null;
    const src = (page && sources.find((s) => s.page === page)) || sources[0];
    out.push({
      front, back,
      hint: String(c.hint ?? "").trim().slice(0, 160),
      example: String(c.example ?? "").trim().slice(0, 300),
      kind: CARD_KINDS.includes(String(c.kind)) ? String(c.kind) : "concept",
      page, bookId: src?.bookId ?? null, bookTitle: src?.bookTitle ?? null,
    });
    if (out.length >= count) break;
  }
  return out;
}

async function ownSessionId(uid: string, b: Record<string, unknown>) {
  const sessionId = typeof b.session_id === "string" && b.session_id ? b.session_id : null;
  if (!sessionId) return null;
  const { data: s } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", uid).maybeSingle();
  return s ? sessionId : null;
}

async function deckCreate(uid: string, b: Record<string, unknown>) {
  const topic = String(b.topic ?? "").trim().slice(0, 300);
  if (!topic) return { error: "no topic" };
  const count = Math.min(24, Math.max(6, Number(b.count) || 12));
  const sources = await quizSourceText(topic, Array.isArray(b.sources) ? b.sources as { bookId?: string; pageNumber?: number | null }[] : [], b.record === true, b.subject, b.grade);
  if (!sources.length) return { error: "ما لقيت صفحات بالكتب المرفوعة عن هذا الموضوع لأبني منها بطاقات." };
  const material = sources.map((s) => `[«${s.bookTitle}» — صفحة ${s.page ?? "?"}]\n${s.text}`).join("\n\n");
  const msg = await callGateway({
    service, providers: chatProviders(), fnName: "omni-mind", userId: uid, maxTokens: 5000, temperature: 0.4,
    messages: [
      {
        role: "system",
        content: `أنتِ معلّمة خبيرة تصنع بطاقات مراجعة (flashcards) لطلاب المدارس الأردنية. البطاقات تُبنى حصراً من «المادة» أدناه
(صفحات الكتاب المدرسي)، ولا معلومة من خارجها. أعيدي فقط كائن JSON واحداً بلا أي نص قبله أو بعده ولا علامات \`\`\`:
{"title": "عنوان قصير للمجموعة", "subject": "${QUIZ_SUBJECTS.join("|")}", "cards": [ ... ]}
عدد البطاقات ${count}، كل بطاقة:
{"front": "مصطلح أو سؤال قصير (حتى 12 كلمة)", "back": "الإجابة كما في الكتاب، جملة إلى ثلاث جمل واضحة",
 "hint": "تلميح قصير لا يكشف الإجابة", "example": "مثال أو معادلة من الكتاب إن وُجد، وإلا نص فارغ",
 "kind": "${CARD_KINDS.join("|")}", "page": رقم_الصفحة}
نوّعي: مصطلحات وتعريفات، قوانين ومعادلات، مقارنات قصيرة، أسباب «علّل»، أمثلة. لا تكرري الفكرة نفسها ببطاقتين.
"page" هو رقم الصفحة المكتوب بجانب المقطع. الرموز العلمية بـ Unicode (H₂O، H⁺، →، x²) لا LaTeX.`,
      },
      { role: "user", content: `الموضوع: ${topic}\n\nالمادة:\n${material}` },
    ],
  });
  const parsed = firstJsonObject(String((msg as { content?: string }).content ?? ""));
  const cards = validateCards(parsed?.cards, sources, count);
  if (cards.length < 3) return { error: "تعذّر بناء بطاقات صالحة من هذه الصفحات، جرّب موضوعاً أوضح." };
  const title = String(parsed?.title ?? `بطاقات: ${topic}`).trim().slice(0, 160);
  const subject = QUIZ_SUBJECTS.includes(String(parsed?.subject)) ? String(parsed.subject) : "other";
  const pageRefs = [...new Map(sources.map((s) => [`${s.bookId}:${s.page}`, { bookId: s.bookId, pageNumber: s.page }])).values()].slice(0, 4);
  const data = { cards, sources: pageRefs };
  const session = await ownSessionId(uid, b);
  const { data: row, error } = await service.from("omni_mind_decks")
    .insert({ user_id: uid, session_id: session, title, subject, topic, data }).select("id").single();
  if (error) return { error: error.message };
  // the button path isn't a tool call: record it so it comes back with the conversation
  if (session && b.record === true) {
    await saveMessage(session, { role: "assistant", content: `🗂️ بطاقات: ${title} (${cards.length} بطاقة)`, attachments: { deck_id: row.id } });
  }
  return { deck: { id: row.id, title, subject, topic, ...data, known: [] } };
}

async function deckGet(uid: string, id: string) {
  const { data, error } = await service.from("omni_mind_decks").select("id, title, subject, topic, data, known")
    .eq("id", id).eq("user_id", uid).maybeSingle();
  if (error) return { error: error.message };
  return data ? { deck: { id: data.id, title: data.title, subject: data.subject, topic: data.topic, ...data.data, known: data.known ?? [] } } : { error: "not found" };
}

async function deckProgress(uid: string, b: Record<string, unknown>) {
  const known = Array.isArray(b.known) ? (b.known as unknown[]).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < 100).slice(0, 100) : [];
  const { error } = await service.from("omni_mind_decks").update({ known, studied_at: new Date().toISOString() })
    .eq("id", String(b.id ?? "")).eq("user_id", uid);
  return error ? { error: error.message } : { ok: true };
}

// ---------- the admin's view of every book the assistant can read ----------
/** Every uploaded reference book (what the answers are grounded in) plus the exam-library files,
 * with uploader names. Admin-only like the rest of this function; storage keys never leave it. */
async function library() {
  const [books, files] = await Promise.all([
    service.from("reference_books").select("id, title, original_filename, mime_type, size_bytes, status, extraction_method, total_pages, processed_pages, extracted_chars, error_message, created_at, processed_at, grade, subject, semester, uploaded_by")
      .order("created_at", { ascending: false }).limit(1000),
    service.from("exam_library_files").select("id, title, description, file_name, mime_type, size_bytes, page_count, is_published, created_at, grade, subject, created_by")
      .order("created_at", { ascending: false }).limit(1000),
  ]);
  if (books.error) return { error: books.error.message };
  const ids = [...new Set([...(books.data ?? []).map((b: { uploaded_by: string | null }) => b.uploaded_by), ...(files.data ?? []).map((f: { created_by: string | null }) => f.created_by)].filter(Boolean))] as string[];
  const names: Record<string, string> = {};
  if (ids.length) {
    const { data: people } = await service.from("profiles").select("id, username, full_name").in("id", ids);
    for (const p of people ?? []) names[p.id] = p.full_name || p.username || "";
  }
  return { books: books.data ?? [], files: files.error ? [] : files.data ?? [], names };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u, error: uErr } = await service.auth.getUser(token);
    if (uErr || !u?.user) return json({ error: "not signed in" }, 401);
    const uid = u.user.id;
    const { data: isAdmin, error: aErr } = await service.rpc("is_platform_admin", { _user_id: uid });
    if (aErr || isAdmin !== true) return json({ error: "admins only" }, 403);

    const body = await req.json().catch(() => ({}));
    if (body?.action === "speak") {
      const text = typeof body.text === "string" ? body.text.trim().slice(0, 400) : "";
      if (!text) return json({ error: "no text" }, 400);
      const audio = await speakShared(text, { service, fnName: "omni-mind", userId: uid });
      return new Response(audio as unknown as BodyInit, { headers: { ...cors, "Content-Type": "audio/wav" } });
    }
    switch (body?.action) {
      case "sessions": return json(await sessions(uid));
      case "session_messages": return json(await sessionMessages(uid, String(body.session_id ?? "")));
      case "maps_list": return json(await mapsList(uid));
      case "map_get": return json(await mapGet(uid, String(body.id ?? "")));
      case "map_save": return json(await mapSave(uid, body));
      case "map_delete": return json(await mapDelete(uid, String(body.id ?? "")));
      case "expand_node": return json(await expandNode(uid, Array.isArray(body.path) ? body.path : []));
      case "quiz": return json(await quizCreate(uid, body));
      case "quiz_get": return json(await quizGet(uid, String(body.id ?? "")));
      case "quiz_grade": return json(await quizGrade(uid, body));
      case "quiz_result": return json(await quizResult(uid, body));
      case "flashcards": return json(await deckCreate(uid, body));
      case "deck_get": return json(await deckGet(uid, String(body.id ?? "")));
      case "deck_progress": return json(await deckProgress(uid, body));
      case "library": return json(await library());
      // book pages for a topic when the chat hasn't cited any yet (exam papers built from the books only)
      case "topic_sources": {
        const topic = String(body.topic ?? "").slice(0, 300);
        const shelf = await subjectShelf(body.subject, body.grade);
        const hits = shelf ? await searchShelf(topic, shelf, 10).catch(() => []) : await searchReferenceBooks(topic, 10).catch(() => []);
        return json({ sources: hits.map((h) => ({ bookId: h.bookId, bookTitle: h.bookTitle, pageNumber: h.pageNumber })), bookIds: shelf?.ids ?? null });
      }
    }
    return json(await chat(uid, body));
  } catch (e) {
    console.error("omni-mind", e);
    const msg = String((e as Error)?.message ?? e);
    // the providers' raw errors mean nothing to a teacher: say what happened and what to do
    const friendly = /empty answer/i.test(msg)
      ? "ما طلع جواب كامل هالمرة؛ أعد صياغة الطلب بشكل أقصر وجرّب مرة ثانية."
      : /حد الدقيقة|429|busy|providers|timed? ?out|503|502|500|fetch/i.test(msg)
      ? "الذكاء الاصطناعي مضغوط هالدقيقة؛ جرّب كمان شوي."
      : msg.slice(0, 300);
    return json({ error: friendly, detail: msg.slice(0, 300) }, 500);
  }
});
