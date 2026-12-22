import type { Stroke } from './brush';

/**
 * Pure Artist Sketchbook model: 7 design stages, 8 entry types, strict parser,
 * progress tracker, missing-evidence checker, bibliography builder, and sentence stats.
 * No React, no `@/` imports.
 */

export type SketchbookStage =
  | 'brief'
  | 'research'
  | 'ideas'
  | 'experiments'
  | 'development'
  | 'final'
  | 'evaluation';

export type SketchbookEntryType =
  | 'note'
  | 'picture'
  | 'sketch'
  | 'palette'
  | 'material'
  | 'artist'
  | 'feedback'
  | 'reflection';

export interface SketchbookEntry {
  id: string;
  stage: SketchbookStage;
  type: SketchbookEntryType;
  title: string;
  body: string;
  /** YYYY-MM-DD */
  date: string;
  tags: string[];
  /** Moodboard free position in pixels (within 0..920 × 0..560). */
  boardPos: { x: number; y: number };
  // Picture fields
  imageId?: string;
  isOwnWork?: boolean;
  source?: string;
  author?: string;
  // Quick sketch fields
  strokes?: Stroke[];
  // Palette fields
  paletteName?: string;
  colors?: string[];
  // Material experiment fields
  material?: string;
  method?: string;
  result?: string;
  nextStep?: string;
  // Artist study fields
  artistName?: string;
  artworkTitle?: string;
  year?: string;
  analysis?: string;
  influence?: string;
  // Peer feedback & reflection fields
  reviewer?: string;
  strengths?: string;
  weaknesses?: string;
  improvements?: string;
  actionTaken?: string;
}

export interface SketchbookProject {
  id: string;
  title: string;
  theme: string;
  createdAt: string;
  checklistDone: string[];
  entries: SketchbookEntry[];
}

export interface SketchbookStore {
  activeProjectId: string;
  projects: SketchbookProject[];
}

export interface SketchbookBackup {
  version: 1;
  project: SketchbookProject;
  images: Record<string, string>;
}

export interface StageMeta {
  id: SketchbookStage;
  name: string;
  en: string;
  /** Guiding prompts structured around Describe -> Explain -> Analyse -> Evaluate. */
  prompts: {
    describe: string;
    explain: string;
    analyse: string;
    evaluate: string;
  };
}

export const STAGES: StageMeta[] = [
  {
    id: 'brief',
    name: 'الملخص',
    en: 'Project Brief',
    prompts: {
      describe: 'صف المطلوب في المشروع والجمهور المستهدف والقيود الزمنية أو القياسات.',
      explain: 'اشرح لماذا اخترت هذه الزاوية أو الفكرة الأولية للموضوع.',
      analyse: 'حلّل التحديات المتوقعة وما تحتاج إلى تعلّمه قبل البدء.',
      evaluate: 'قيّم مدى وضوح أهدافك: هل يمكنك قياس نجاح العمل النهائي لاحقا؟',
    },
  },
  {
    id: 'research',
    name: 'البحث',
    en: 'Research',
    prompts: {
      describe: 'صف المصادر البصرية أو الفنانين أو الأماكن التي جمعتها (مع توثيق المصدر).',
      explain: 'اشرح كيف يرتبط كل مرجع بموضوع مشروعك.',
      analyse: 'حلّل الألوان والتكوين والخامات المستخدمة في أعمال الفنانين المدروسين.',
      evaluate: 'قيّم أي المراجع كان الأكثر إلهاما ولماذا استبعدت مراجع أخرى.',
    },
  },
  {
    id: 'ideas',
    name: 'الأفكار',
    en: 'Initial Ideas',
    prompts: {
      describe: 'صف ثلاثة مقترحات مختلفة على الأقل رسمتها أو دوّنتها.',
      explain: 'اشرح كيف انطلقت كل فكرة من مرحلة البحث.',
      analyse: 'حلّل الفروق بين المقترحات من حيث القراءة البصرية وإمكانية التنفيذ.',
      evaluate: 'قيّم أي فكرة تستحق التطوير ولماذا اخترتها دون غيرها.',
    },
  },
  {
    id: 'experiments',
    name: 'التجارب',
    en: 'Experiments',
    prompts: {
      describe: 'صف الخامة أو الأداة أو التقنية التي اختبرتها وكيف طبقتها.',
      explain: 'اشرح الهدف من التجربة وما كنت تتوقع حدوثه.',
      analyse: 'حلّل النتيجة الفعلية: ما الذي نجح وما الذي لم ينجح ولماذا؟',
      evaluate: 'قيّم ما ستغيّره أو تعتمده في الخطوة التالية بناء على هذه التجربة.',
    },
  },
  {
    id: 'development',
    name: 'التطوير',
    en: 'Development',
    prompts: {
      describe: 'صف التعديلات التي أجريتها على التصميم بعد التجارب أو التغذية الراجعة.',
      explain: 'اشرح سبب كل تعديل في التكوين أو اللون أو النِسب.',
      analyse: 'حلّل أثر هذه التحسينات على وضوح الرسالة وقوة العمل.',
      evaluate: 'قيّم جاهزية التصميم للانتقال إلى التنفيذ النهائي.',
    },
  },
  {
    id: 'final',
    name: 'العمل النهائي',
    en: 'Final Outcome',
    prompts: {
      describe: 'صف العمل النهائي: المقاس، الخامات أو الوسيط، وخطوات الإخراج.',
      explain: 'اشرح كيف يجمع العمل النهائي خلاصة بحثك وتجاربك السابقة.',
      analyse: 'حلّل كيف تخدم عناصر التصميم (اللون، التباين، التكوين) فكرة المشروع.',
      evaluate: 'قيّم مدى مطابقة النتيجة النهائية لملخص المشروع الأصلي.',
    },
  },
  {
    id: 'evaluation',
    name: 'التقييم',
    en: 'Evaluation',
    prompts: {
      describe: 'صف رحلة العمل من الملخص إلى العمل النهائي بإيجاز.',
      explain: 'اشرح كيف استفدت من ملاحظات المعلم أو الزملاء أثناء التطوير.',
      analyse: 'حلّل أبرز نقاط القوة ونقاط الضعف في عملك بأمثلة محددة.',
      evaluate: 'قيّم ما ستفعله بشكل مختلف لو أعدت المشروع مستقبلا.',
    },
  },
];

export const ENTRY_TYPES: { id: SketchbookEntryType; name: string; en: string }[] = [
  { id: 'note', name: 'ملاحظة', en: 'Note' },
  { id: 'picture', name: 'صورة مرجعية / عمل', en: 'Picture' },
  { id: 'sketch', name: 'رسم سريع', en: 'Quick Sketch' },
  { id: 'palette', name: 'لوحة ألوان', en: 'Colours' },
  { id: 'material', name: 'تجربة خامة', en: 'Material Experiment' },
  { id: 'artist', name: 'دراسة فنان', en: 'Artist Study' },
  { id: 'feedback', name: 'تغذية راجعة', en: 'Peer Feedback' },
  { id: 'reflection', name: 'تأمل وتقييم', en: 'Reflection' },
];

/** Discussion checklist for teacher review — explicitly NOT official BTEC grading criteria. */
export const TEACHER_CHECKLIST: { id: string; text: string }[] = [
  { id: 'chk-brief', text: 'شرحتُ ملخص المشروع وهدفي منه بوضوح.' },
  { id: 'chk-sources', text: 'وثّقتُ المصدر والمؤلف لكل صورة أو عمل فني لم أصنعه بنفسي.' },
  { id: 'chk-ideas', text: 'عرضتُ أكثر من فكرة أولية قبل اختيار الفكرة المطوّرة.' },
  { id: 'chk-exp', text: 'سجّلتُ تجارب الخامات أو الألوان بما نجح منها وما لم ينجح.' },
  { id: 'chk-feedback', text: 'دوّنتُ ملاحظات زميل أو معلم وبيّنتُ كيف تصرّفتُ بناء عليها.' },
  { id: 'chk-eval', text: 'كتبتُ تقييما يذكر نقاط القوة ونقاط الضعف وخطوة التحسين القادمة.' },
];

const STAGE_SET = new Set<string>(STAGES.map((s) => s.id));
const TYPE_SET = new Set<string>(ENTRY_TYPES.map((t) => t.id));

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createStarterProject(title = 'مشروعي الفني الأول', theme = 'الهوية والمكان'): SketchbookProject {
  const today = todayIso();
  return {
    id: `proj-${Math.random().toString(36).slice(2, 8)}`,
    title,
    theme,
    createdAt: today,
    checklistDone: [],
    entries: [
      {
        id: `e-${Math.random().toString(36).slice(2, 8)}`,
        stage: 'brief',
        type: 'note',
        title: 'فهم متطلبات المشروع',
        body: 'اكتب هنا ملخص المشروع والقيود المطلوبة، ثم انتقل لتوثيق بحثك وتجاربك.',
        date: today,
        tags: ['بداية'],
        boardPos: { x: 24, y: 24 },
      },
    ],
  };
}

function parseEntry(raw: unknown, idx: number): SketchbookEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const stage: SketchbookStage = typeof o.stage === 'string' && STAGE_SET.has(o.stage) ? (o.stage as SketchbookStage) : 'note' as never;
  if (!STAGE_SET.has(stage)) return null;
  const type: SketchbookEntryType = typeof o.type === 'string' && TYPE_SET.has(o.type) ? (o.type as SketchbookEntryType) : 'note';
  const str = (v: unknown, max = 1200) => (typeof v === 'string' ? v.slice(0, max) : '');

  const bp = o.boardPos && typeof o.boardPos === 'object' ? (o.boardPos as Record<string, unknown>) : null;
  const bx = bp && typeof bp.x === 'number' && Number.isFinite(bp.x) ? Math.max(0, Math.min(920, bp.x)) : (idx % 3) * 240 + 20;
  const by = bp && typeof bp.y === 'number' && Number.isFinite(bp.y) ? Math.max(0, Math.min(560, bp.y)) : Math.floor(idx / 3) * 180 + 20;

  const tags = Array.isArray(o.tags)
    ? o.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim().slice(0, 24)).slice(0, 12)
    : [];

  const colors = Array.isArray(o.colors)
    ? o.colors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)).slice(0, 12)
    : undefined;

  let strokes: Stroke[] | undefined;
  if (Array.isArray(o.strokes)) {
    const valid: Stroke[] = [];
    for (const s of o.strokes) {
      if (!s || typeof s !== 'object') continue;
      const st = s as Record<string, unknown>;
      if (!Array.isArray(st.points) || st.points.length === 0) continue;
      const pts: [number, number, number][] = [];
      for (const pt of st.points) {
        if (Array.isArray(pt) && pt.length >= 2 && typeof pt[0] === 'number' && typeof pt[1] === 'number' && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
          pts.push([pt[0], pt[1], typeof pt[2] === 'number' && Number.isFinite(pt[2]) ? pt[2] : 0.5]);
        }
      }
      if (pts.length > 0) {
        valid.push({
          points: pts,
          color: typeof st.color === 'string' ? st.color : '#1e293b',
          size: typeof st.size === 'number' && Number.isFinite(st.size) ? Math.max(1, Math.min(32, st.size)) : 3,
          tool: st.tool === 'brush' || st.tool === 'eraser' ? st.tool : 'pen',
        });
      }
    }
    strokes = valid;
  }

  return {
    id: typeof o.id === 'string' && o.id ? o.id.slice(0, 48) : `e-${idx + 1}`,
    stage,
    type,
    title: str(o.title, 100) || 'إدخال بدون عنوان',
    body: str(o.body, 2500),
    date: typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : todayIso(),
    tags,
    boardPos: { x: bx, y: by },
    imageId: typeof o.imageId === 'string' && o.imageId ? o.imageId.slice(0, 64) : undefined,
    isOwnWork: typeof o.isOwnWork === 'boolean' ? o.isOwnWork : undefined,
    source: str(o.source, 300) || undefined,
    author: str(o.author, 150) || undefined,
    strokes,
    paletteName: str(o.paletteName, 60) || undefined,
    colors,
    material: str(o.material, 120) || undefined,
    method: str(o.method, 500) || undefined,
    result: str(o.result, 500) || undefined,
    nextStep: str(o.nextStep, 500) || undefined,
    artistName: str(o.artistName, 120) || undefined,
    artworkTitle: str(o.artworkTitle, 160) || undefined,
    year: str(o.year, 24) || undefined,
    analysis: str(o.analysis, 1200) || undefined,
    influence: str(o.influence, 800) || undefined,
    reviewer: str(o.reviewer, 100) || undefined,
    strengths: str(o.strengths, 1000) || undefined,
    weaknesses: str(o.weaknesses, 1000) || undefined,
    improvements: str(o.improvements, 1000) || undefined,
    actionTaken: str(o.actionTaken, 800) || undefined,
  };
}

/** Validates and parses a single SketchbookProject; returns null on invalid input. */
export function parseProject(raw: unknown): SketchbookProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.title !== 'string' || !o.title.trim()) return null;
  if (!Array.isArray(o.entries)) return null;

  const entries: SketchbookEntry[] = [];
  for (let i = 0; i < o.entries.length; i++) {
    const parsed = parseEntry(o.entries[i], i);
    if (parsed) entries.push(parsed);
  }

  return {
    id: typeof o.id === 'string' && o.id ? o.id.slice(0, 48) : `proj-${Date.now()}`,
    title: o.title.trim().slice(0, 100),
    theme: typeof o.theme === 'string' ? o.theme.slice(0, 120) : '',
    createdAt: typeof o.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.createdAt) ? o.createdAt : todayIso(),
    checklistDone: Array.isArray(o.checklistDone)
      ? o.checklistDone.filter((x): x is string => typeof x === 'string').slice(0, 20)
      : [],
    entries,
  };
}

export function parseStore(raw: unknown): SketchbookStore | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.projects) || o.projects.length === 0) return null;
  const projects: SketchbookProject[] = [];
  for (const item of o.projects) {
    const p = parseProject(item);
    if (p) projects.push(p);
  }
  if (projects.length === 0) return null;
  const active =
    typeof o.activeProjectId === 'string' && projects.some((p) => p.id === o.activeProjectId)
      ? o.activeProjectId
      : projects[0].id;
  return { activeProjectId: active, projects };
}

/** Validates a backup JSON file containing a project and its base64 image map. */
export function parseBackup(raw: unknown): SketchbookBackup | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const project = parseProject(o.project);
  if (!project) return null;
  const images: Record<string, string> = {};
  if (o.images && typeof o.images === 'object') {
    for (const [k, v] of Object.entries(o.images as Record<string, unknown>)) {
      if (typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(v) && v.length < 4_000_000) {
        images[k.slice(0, 64)] = v;
      }
    }
  }
  return { version: 1, project, images };
}

/** Computes stage coverage progress for a project. */
export function progress(project: SketchbookProject): {
  completedStages: number;
  totalStages: number;
  percent: number;
  byStage: Record<SketchbookStage, number>;
} {
  const byStage: Record<SketchbookStage, number> = {
    brief: 0,
    research: 0,
    ideas: 0,
    experiments: 0,
    development: 0,
    final: 0,
    evaluation: 0,
  };
  for (const e of project.entries) {
    byStage[e.stage] = (byStage[e.stage] ?? 0) + 1;
  }
  const completedStages = STAGES.filter((s) => byStage[s.id] > 0).length;
  const totalStages = STAGES.length;
  return {
    completedStages,
    totalStages,
    percent: Math.round((completedStages / totalStages) * 100),
    byStage,
  };
}

/**
 * Lists missing documentation items as constructive reminders:
 * - pictures not made by the student without source/author
 * - stages without any entry
 * - evaluation stage without strengths and weaknesses
 */
export function missing(project: SketchbookProject): string[] {
  const items: string[] = [];
  const prog = progress(project);

  for (const st of STAGES) {
    if (prog.byStage[st.id] === 0) {
      items.push(`مرحلة «${st.name}» لا تحتوي على أي توثيق بعد.`);
    }
  }

  for (const e of project.entries) {
    if (e.type === 'picture' && !e.isOwnWork) {
      if (!e.source?.trim() || !e.author?.trim()) {
        items.push(`الصورة «${e.title}» تحتاج إلى ذكر المصدر واسم المصوّر أو الفنان لأنها ليست من عملك الشخصي.`);
      }
    }
    if (e.type === 'artist' && (!e.artistName?.trim() || !e.source?.trim())) {
      items.push(`دراسة الفنان «${e.title}» ينقصها اسم الفنان أو المصدر المرجعي.`);
    }
  }

  const evalEntries = project.entries.filter((e) => e.stage === 'evaluation');
  if (evalEntries.length > 0) {
    const hasStrengths = evalEntries.some((e) => Boolean(e.strengths?.trim()));
    const hasWeaknesses = evalEntries.some((e) => Boolean(e.weaknesses?.trim() || e.improvements?.trim()));
    if (!hasStrengths || !hasWeaknesses) {
      items.push('مرحلة التقييم تحتاج إلى إدخال واضح يذكر نقاط القوة ونقاط الضعف معا.');
    }
  }

  return items;
}

/** Generates a deduplicated bibliography list from external pictures and artist studies. */
export function bibliography(project: SketchbookProject): string[] {
  const lines = new Set<string>();
  for (const e of project.entries) {
    if (e.type === 'picture' && !e.isOwnWork && (e.source?.trim() || e.author?.trim())) {
      const author = e.author?.trim() || 'مؤلف غير مذكور';
      const source = e.source?.trim() || 'مصدر غير مذكور';
      lines.add(`${author} — «${e.title}». المصدر: ${source} (أُضيف في ${e.date}).`);
    } else if (e.type === 'artist' && (e.artistName?.trim() || e.source?.trim())) {
      const artist = e.artistName?.trim() || 'فنان غير مذكور';
      const work = e.artworkTitle?.trim() ? `«${e.artworkTitle.trim()}»` : `«${e.title}»`;
      const yr = e.year?.trim() ? ` (${e.year.trim()})` : '';
      const src = e.source?.trim() ? ` — المصدر: ${e.source.trim()}` : '';
      lines.add(`${artist}${yr}: ${work}${src}.`);
    }
  }
  return Array.from(lines);
}

/** Word and sentence length counter to help students write clear, concise reflective notes. */
export function sentenceStats(text: string): {
  words: number;
  sentences: number;
  avgWordsPerSentence: number;
} {
  const trimmed = text.trim();
  if (!trimmed) return { words: 0, sentences: 0, avgWordsPerSentence: 0 };
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const sentences = trimmed.split(/[.!؟?\n]+/).map((s) => s.trim()).filter(Boolean).length || 1;
  return {
    words,
    sentences,
    avgWordsPerSentence: Number((words / sentences).toFixed(1)),
  };
}

/* ---------- Reflective Writing Mini-Quiz (Describe -> Explain -> Analyse -> Evaluate) ---------- */

export interface ReflectionQuizItem {
  id: string;
  statement: string;
  correct: number;
  options: string[];
  explanation: string;
}

export const REFLECTION_QUIZ: ReflectionQuizItem[] = [
  {
    id: 'sbk-q-describe',
    statement: '«جرّبتُ الألوان المائية على ورق خشن بوزن 300 غرام باستخدام فرشاة مسطحة.»',
    options: ['وصف (Describe)', 'تحليل (Analyse)', 'تقييم (Evaluate)'],
    correct: 0,
    explanation: 'هذه الجملة تذكر ما حدث حرفيا دون تفسير السبب أو الحكم على النتيجة؛ فهي وصف.',
  },
  {
    id: 'sbk-q-analyse',
    statement: '«تشبّعت الألوان الزرقاء بسرعة بسبب امتصاص الورق، مما قلل حدة الحواف مقارنة بالتجربة الأولى.»',
    options: ['تحليل (Analyse)', 'وصف (Describe)', 'توثيق مصدر'],
    correct: 0,
    explanation: 'ربط السبب بالنتيجة والمقارنة بين تجربتين ينتمي إلى التحليل.',
  },
  {
    id: 'sbk-q-evaluate',
    statement: '«التجربة الثانية أنجح للعمل النهائي لأن التباين أوضح، لكنني سأقلل كمية الماء حول التفاصيل الدقيقة.»',
    options: ['تقييم (Evaluate)', 'وصف (Describe)', 'ملخص مشروع'],
    correct: 0,
    explanation: 'إصدار حكم مبرّر وتحديد خطوة التحسين القادمة يمثل مرحلة التقييم.',
  },
];
