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
import { callGateway, geminiProvider } from "../_shared/ai-gateway.ts";
import { speak as speakShared } from "../_shared/tts.ts";
import { formatReferenceContext, searchReferenceBooks } from "../_shared/reference-knowledge.ts";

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

let CURRENT_USER: string | null = null;
// experiment/lab pages the browser sent for this request (admin-brain/simulationPages.ts entries)
let PAGES: { title: string; path: string }[] = [];

const normAr = (x: string) => x.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[ًٌٍَُِّْـ]/g, "");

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
  fn("generate_mindmap", "Build a hierarchical mind map (parent/child tree) of a lesson and open it in the professional mind-map editor. Aim for 4-7 main branches, 2-3 levels deep, short node labels (2-6 words; put the explanation in description). Colours come from the editor's theme, don't pick them. Ground it in the reference context you were given; do not invent facts the reference does not support.", {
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
  fn("generate_concept_map", "Build a relationship graph (NOT hierarchical) between concepts, e.g. \"يؤثر على\" / \"يعتمد على\" / \"يسبّب\", and show it inline. Use this when the admin asks for a relationships/connections map between several concepts, as opposed to a single lesson's outline (use generate_mindmap for that).", {
    title: { type: "string" },
    nodes: { type: "array", description: "Each: {id, label, color (hex)}.", items: { type: "object" } },
    edges: { type: "array", description: "Each: {from: node id, to: node id, label: relationship in Arabic, e.g. يؤثر على}.", items: { type: "object" } },
  }, ["title", "nodes", "edges"]),
  fn("generate_quiz", "Quiz the admin on a lesson (when they say اختبرني / امتحني / بدي أسئلة / quiz me): ministry-style questions built ONLY from the book pages cited in this conversation for that topic. The app builds and grades the quiz; you just pick the topic.", {
    topic: { type: "string", description: "The lesson/topic in Arabic, e.g. نظريات الحموض والقواعد" },
    count: { type: "number", description: "3-12, default 6" },
    difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
  }, ["topic"]),
  fn("generate_exam_paper", "Teacher tool: a printable ministry-style exam or worksheet (with answer key, PDF/Word, optional online link), built by the platform's Exam Creator engine ONLY from the uploaded reference books' pages on the topic. Use for «اعمل امتحان/اختبار للطباعة/ورقة عمل/امتحان شهري». (For the admin practising himself, use generate_quiz instead.)", {
    kind: { type: "string", enum: ["exam", "worksheet"] },
    topic: { type: "string", description: "Lesson/unit in Arabic" },
    total: { type: "number", description: "Number of questions, 5-40 (default 15 exam / 10 worksheet)" },
    difficulty: { type: "string", enum: ["easy", "medium", "hard", "mixed"] },
    grade: { type: "string", description: "e.g. الثاني عشر" },
    subject: { type: "string", description: "e.g. الكيمياء" },
    exam_name: { type: "string", description: "e.g. الامتحان الشهري الأول" },
    request: { type: "string", description: "Any extra instruction from the admin, verbatim" },
  }, ["kind", "topic"]),
  fn("show_experiment", "Show a real interactive experiment for the topic. kind=\"inline\": a quick computed simulation (pick experiment from the fixed list). kind=\"link\": a full lab page — path MUST be one returned by find_experiment in this same conversation, never guessed.", {
    kind: { type: "string", enum: ["inline", "link"] },
    experiment: { type: "string", enum: INLINE_EXPERIMENTS, description: "Required when kind=inline" },
    params: { type: "object", description: "Optional numeric params for the inline experiment" },
    title: { type: "string", description: "Required when kind=link: the exact title from find_experiment" },
    path: { type: "string", description: "Required when kind=link: the exact path from find_experiment" },
  }, ["kind"]),
];
const CLIENT_TOOLS = new Set(["generate_image", "generate_mindmap", "generate_concept_map", "generate_table", "generate_quiz", "generate_exam_paper", "show_experiment"]);

const SERVER_TOOLS: Record<string, (a: Record<string, unknown>) => Promise<unknown>> = {
  // deno-lint-ignore require-await
  async find_experiment({ query }) {
    const words = normAr(String(query ?? "")).split(/[\s/,-]+/).filter((w) => w.length > 1);
    const scored = PAGES.map((p) => {
      const hay = normAr(`${p.title} ${p.path.replace(/[-/]/g, " ")}`);
      return { ...p, score: words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) };
    }).filter((p) => p.score > 0).sort((a, b) => b.score - a.score);
    return { matches: scored.slice(0, 8).map(({ title, path }) => ({ title, path })) };
  },
};

function systemPrompt(referenceContext: string, memoryNote: string, voiceMode: boolean) {
  return `أنتِ "العقل الموسوعي" لمنصة ذروة العلم: مساعد تعليمي شامل، للمدير (الأدمن) فقط حالياً كمرحلة تجربة قبل أي طرح للطلاب.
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
- خريطة ذهنية هرمية لدرس واحد (تُفتح في محرر الخرائط الاحترافي): generate_mindmap.
- خريطة علاقات/مفاهيم (غير هرمية) بين عدة مفاهيم متصلة: generate_concept_map.
- جدول مقارنة/تصنيف/جدول زمني صحيح وقابل للتصدير: generate_table.
- اختبار على الدرس من صفحات الكتاب نفسها (عند «اختبرني» أو «امتحني» أو «بدي أسئلة»): generate_quiz.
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

/** Keep the history short, never starting in the middle of a tool exchange. */
function trim(history: { role: string; content?: unknown }[]) {
  let h = history.slice(-20);
  while (h.length && h[0].role !== "user") h = h.slice(1);
  return h;
}

async function loadHistory(sessionId: string) {
  const { data } = await service.from("omni_mind_messages").select("role, content, tool_calls, tool_call_id")
    .eq("session_id", sessionId).order("created_at", { ascending: true }).limit(40);
  return (data ?? []).map((m: { role: string; content: string; tool_calls: unknown; tool_call_id: string | null }) => ({
    role: m.role,
    content: m.content,
    ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
    ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
  }));
}

async function saveMessage(sessionId: string, row: { role: string; content?: string; tool_calls?: unknown; tool_call_id?: string; attachments?: unknown }) {
  await service.from("omni_mind_messages").insert({
    session_id: sessionId, role: row.role, content: row.content ?? "",
    tool_calls: row.tool_calls ?? null, tool_call_id: row.tool_call_id ?? null, attachments: row.attachments ?? null,
  });
  await service.from("omni_mind_sessions").update({ updated_at: new Date().toISOString() }).eq("id", sessionId);
}

async function ensureSession(sessionId: string | undefined, firstMessage: string) {
  if (sessionId) {
    const { data } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", CURRENT_USER).maybeSingle();
    if (data) return sessionId;
  }
  const title = firstMessage.trim().slice(0, 60) || "محادثة جديدة";
  const { data, error } = await service.from("omni_mind_sessions").insert({ user_id: CURRENT_USER, title }).select("id").single();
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

async function chat(body: Record<string, unknown>) {
  PAGES = Array.isArray(body?.pages)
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

  const sessionId = await ensureSession(typeof body.session_id === "string" ? body.session_id : undefined, userMessage || "صورة مرفقة");
  const history = trim(await loadHistory(sessionId));
  const added: { role: string; content?: string; tool_calls?: unknown; tool_call_id?: string }[] = [];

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

  const t0 = Date.now();
  for (let round = 0; round < 8 && Date.now() - t0 < 110_000; round++) {
    const providers = [geminiProvider()].filter((p): p is NonNullable<typeof p> => p !== null);
    let messages: unknown[] = [{ role: "system", content: systemPrompt(referenceContext, memoryNote, voiceMode) }, ...history, ...added];
    if (round === 0 && imageDataUrl) messages = withImage(messages as { role: string; content?: unknown }[], imageDataUrl);
    const msg = await callGateway({
      service, providers, fnName: "omni-mind", userId: CURRENT_USER, tools: TOOLS, messages,
      maxTokens: voiceMode ? 260 : 900,
    });
    if (!msg) throw new Error("empty answer");
    const calls: { id: string; function: { name: string; arguments: string } }[] = (msg as { tool_calls?: typeof calls }).tool_calls ?? [];
    const assistantMsg = { role: "assistant", content: String((msg as { content?: string }).content ?? ""), ...(calls.length ? { tool_calls: calls } : {}) };
    added.push(assistantMsg);
    await saveMessage(sessionId, { ...assistantMsg, attachments: sources.length ? { sources } : undefined });
    if (!calls.length) return { reply: assistantMsg.content.trim(), session_id: sessionId, sources };

    const clientCalls: { id: string; name: string; args: Record<string, unknown> }[] = [];
    for (const c of calls) {
      const name = c.function?.name;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(c.function?.arguments || "{}"); } catch { /* empty */ }
      if (CLIENT_TOOLS.has(name)) { clientCalls.push({ id: c.id, name, args }); continue; }
      let out: unknown;
      try {
        out = SERVER_TOOLS[name] ? await SERVER_TOOLS[name](args) : { error: `unknown tool ${name}` };
      } catch (e) { out = { error: String(e).slice(0, 200) }; }
      const toolMsg = { role: "tool", tool_call_id: c.id, content: JSON.stringify(out).slice(0, 2500) };
      added.push(toolMsg);
      await saveMessage(sessionId, toolMsg);
    }
    if (clientCalls.length) return { client_calls: clientCalls, say: assistantMsg.content.trim(), session_id: sessionId, sources };
  }
  return { reply: "خلّيني أوقف هون، الطلب طوّل علي. شو بدك بالضبط؟", session_id: sessionId };
}

async function sessions() {
  const { data, error } = await service.from("omni_mind_sessions").select("id, title, updated_at")
    .eq("user_id", CURRENT_USER).order("updated_at", { ascending: false }).limit(50);
  if (error) return { error: error.message };
  return { sessions: data };
}

async function sessionMessages(sessionId: string) {
  const { data: s } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", CURRENT_USER).maybeSingle();
  if (!s) return { error: "not found" };
  const { data } = await service.from("omni_mind_messages").select("role, content, tool_calls, tool_call_id, attachments, created_at")
    .eq("session_id", sessionId).order("created_at", { ascending: true }).limit(200);
  return { messages: data ?? [] };
}

// ---------- mind maps (the editor at /omni-mind/maps) ----------
async function mapsList() {
  const { data, error } = await service.from("omni_mind_maps").select("id, title, theme_id, updated_at")
    .eq("user_id", CURRENT_USER).order("updated_at", { ascending: false }).limit(100);
  return error ? { error: error.message } : { maps: data ?? [] };
}

async function mapGet(id: string) {
  const { data, error } = await service.from("omni_mind_maps").select("id, title, theme_id, data, updated_at")
    .eq("id", id).eq("user_id", CURRENT_USER).maybeSingle();
  if (error) return { error: error.message };
  return data ? { map: data } : { error: "not found" };
}

async function mapSave(b: Record<string, unknown>) {
  const title = String(b.title ?? "").trim().slice(0, 160) || "خريطة ذهنية";
  const themeId = String(b.theme_id ?? "zarwa").slice(0, 20);
  const data = b.data && typeof b.data === "object" ? b.data : null;
  if (!data) return { error: "no data" };
  if (JSON.stringify(data).length > 1_500_000) return { error: "الخريطة كبيرة جداً" };
  const row = { title, theme_id: themeId, data, updated_at: new Date().toISOString() };
  if (typeof b.id === "string" && b.id) {
    const { data: up, error } = await service.from("omni_mind_maps").update(row)
      .eq("id", b.id).eq("user_id", CURRENT_USER).select("id").maybeSingle();
    if (error) return { error: error.message };
    if (up) return { id: up.id };
  }
  const sessionId = typeof b.session_id === "string" && b.session_id ? b.session_id : null;
  const { data: ins, error } = await service.from("omni_mind_maps")
    .insert({ ...row, user_id: CURRENT_USER, session_id: sessionId }).select("id").single();
  return error ? { error: error.message } : { id: ins.id };
}

async function mapDelete(id: string) {
  const { error } = await service.from("omni_mind_maps").delete().eq("id", id).eq("user_id", CURRENT_USER);
  return error ? { error: error.message } : { ok: true };
}

/** "Expand with AI": sub-branches for one node, grounded in the books, as a plain JSON array. */
async function expandNode(path: string[]) {
  const trail = path.map((p) => String(p).slice(0, 120)).filter(Boolean).slice(0, 8);
  if (!trail.length) return { error: "no node" };
  const hits = await searchReferenceBooks(trail.slice(-2).join(" ")).catch(() => []);
  const providers = [geminiProvider()].filter((p): p is NonNullable<typeof p> => p !== null);
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: CURRENT_USER, maxTokens: 900, temperature: 0.4,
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

/** The text the quiz must come from: the pages the answer cited (±1 page for context), or a book
 * search on the topic when nothing was cited. Capped so the prompt stays affordable. */
async function quizSourceText(topic: string, sources: { bookId?: string; pageNumber?: number | null }[]): Promise<QuizSource[]> {
  const parts: QuizSource[] = [];
  const picked = sources.filter((s) => typeof s?.bookId === "string" && s.bookId).slice(0, 4);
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
    const hits = await searchReferenceBooks(topic, 8).catch(() => []);
    for (const h of hits) parts.push({ bookId: h.bookId, bookTitle: h.bookTitle, page: h.pageNumber, text: h.content });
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

async function quizCreate(b: Record<string, unknown>) {
  const topic = String(b.topic ?? "").trim().slice(0, 300);
  if (!topic) return { error: "no topic" };
  const count = Math.min(12, Math.max(3, Number(b.count) || 6));
  const difficulty = ["easy", "medium", "hard"].includes(String(b.difficulty)) ? String(b.difficulty) : "medium";
  const sources = await quizSourceText(topic, Array.isArray(b.sources) ? b.sources as { bookId?: string; pageNumber?: number | null }[] : []);
  if (!sources.length) return { error: "ما لقيت صفحات بالكتب المرفوعة عن هذا الموضوع لأبني منها اختباراً." };
  const material = sources.map((s) => `[«${s.bookTitle}» — صفحة ${s.page ?? "?"}]\n${s.text}`).join("\n\n");
  const providers = [geminiProvider()].filter((p): p is NonNullable<typeof p> => p !== null);
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: CURRENT_USER, maxTokens: 3000, temperature: 0.5,
    messages: [
      {
        role: "system",
        content: `أنتِ معلّمة أردنية تكتب اختباراً بنمط امتحانات وزارة التربية والتعليم الأردنية. الأسئلة تُبنى حصراً من «المادة»
أدناه (صفحات الكتاب المدرسي)، ولا معلومة من خارجها. أعيدي فقط كائن JSON واحداً بلا أي نص قبله أو بعده ولا علامات \`\`\`:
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
  if (questions.length < 2) return { error: "تعذّر بناء أسئلة صالحة من هذه الصفحات، جرّب موضوعاً أوضح." };
  const title = String(parsed?.title ?? `اختبار: ${topic}`).trim().slice(0, 160);
  const subject = QUIZ_SUBJECTS.includes(String(parsed?.subject)) ? String(parsed.subject) : "other";
  // the pages it was built from, so "a harder quiz" later draws from the same pages
  const pageRefs = [...new Map(sources.map((s) => [`${s.bookId}:${s.page}`, { bookId: s.bookId, pageNumber: s.page }])).values()].slice(0, 4);
  const data = { questions, difficulty, sources: pageRefs };

  const sessionId = typeof b.session_id === "string" && b.session_id ? b.session_id : null;
  let ownSession: string | null = null;
  if (sessionId) {
    const { data: s } = await service.from("omni_mind_sessions").select("id").eq("id", sessionId).eq("user_id", CURRENT_USER).maybeSingle();
    ownSession = s ? sessionId : null;
  }
  const { data: row, error } = await service.from("omni_mind_quizzes")
    .insert({ user_id: CURRENT_USER, session_id: ownSession, title, subject, topic, data }).select("id").single();
  if (error) return { error: error.message };
  // the button path isn't a tool call, so record it in the conversation to come back with the history;
  // the tool path must not (an extra message between tool_calls and their results breaks the API)
  if (ownSession && b.record === true) {
    await saveMessage(ownSession, { role: "assistant", content: `📝 اختبار: ${title} (${questions.length} أسئلة)`, attachments: { quiz_id: row.id } });
  }
  return { quiz: { id: row.id, title, subject, topic, ...data } };
}

async function quizGet(id: string) {
  const { data, error } = await service.from("omni_mind_quizzes").select("id, title, subject, topic, data, score, answers")
    .eq("id", id).eq("user_id", CURRENT_USER).maybeSingle();
  if (error) return { error: error.message };
  return data ? { quiz: { id: data.id, title: data.title, subject: data.subject, topic: data.topic, ...data.data, score: data.score, answers: data.answers } } : { error: "not found" };
}

/** Grades a «علّل/فسّر» answer against the book's model answer: meaning, not wording. */
async function quizGrade(b: Record<string, unknown>) {
  const question = String(b.question ?? "").slice(0, 600), model = String(b.model_answer ?? "").slice(0, 800);
  const answer = String(b.student_answer ?? "").trim().slice(0, 1500);
  if (!answer) return { score: 0, feedback: "ما كتبت إجابة." };
  const providers = [geminiProvider()].filter((p): p is NonNullable<typeof p> => p !== null);
  const msg = await callGateway({
    service, providers, fnName: "omni-mind", userId: CURRENT_USER, maxTokens: 300, temperature: 0.2,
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

async function quizResult(b: Record<string, unknown>) {
  const score = Math.max(0, Math.min(100, Number(b.score) || 0));
  const { error } = await service.from("omni_mind_quizzes")
    .update({ score, answers: b.answers ?? null, completed_at: new Date().toISOString() })
    .eq("id", String(b.id ?? "")).eq("user_id", CURRENT_USER);
  return error ? { error: error.message } : { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u, error: uErr } = await service.auth.getUser(token);
    if (uErr || !u?.user) return json({ error: "not signed in" }, 401);
    CURRENT_USER = u.user.id;
    const { data: isAdmin, error: aErr } = await service.rpc("is_platform_admin", { _user_id: u.user.id });
    if (aErr || isAdmin !== true) return json({ error: "admins only" }, 403);

    const body = await req.json().catch(() => ({}));
    if (body?.action === "speak") {
      const text = typeof body.text === "string" ? body.text.trim().slice(0, 400) : "";
      if (!text) return json({ error: "no text" }, 400);
      const audio = await speakShared(text, { service, fnName: "omni-mind", userId: CURRENT_USER });
      return new Response(audio as unknown as BodyInit, { headers: { ...cors, "Content-Type": "audio/wav" } });
    }
    if (body?.action === "sessions") return json(await sessions());
    if (body?.action === "session_messages") return json(await sessionMessages(String(body.session_id ?? "")));
    if (body?.action === "maps_list") return json(await mapsList());
    if (body?.action === "map_get") return json(await mapGet(String(body.id ?? "")));
    if (body?.action === "map_save") return json(await mapSave(body));
    if (body?.action === "map_delete") return json(await mapDelete(String(body.id ?? "")));
    if (body?.action === "expand_node") return json(await expandNode(Array.isArray(body.path) ? body.path : []));
    if (body?.action === "quiz") return json(await quizCreate(body));
    // book pages for a topic when the chat hasn't cited any yet (exam papers built from the books only)
    if (body?.action === "topic_sources") {
      const hits = await searchReferenceBooks(String(body.topic ?? "").slice(0, 300), 10).catch(() => []);
      return json({ sources: hits.map((h) => ({ bookId: h.bookId, bookTitle: h.bookTitle, pageNumber: h.pageNumber })) });
    }
    if (body?.action === "quiz_get") return json(await quizGet(String(body.id ?? "")));
    if (body?.action === "quiz_grade") return json(await quizGrade(body));
    if (body?.action === "quiz_result") return json(await quizResult(body));
    return json(await chat(body));
  } catch (e) {
    console.error("omni-mind", e);
    return json({ error: String(e).slice(0, 300) }, 500);
  }
});
