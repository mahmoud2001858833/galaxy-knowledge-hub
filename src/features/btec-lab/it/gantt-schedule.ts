/**
 * Pure Critical Path Method (CPM) scheduler, UTC calendar math, templates, what-if analysis, and quiz.
 * No React and no `@/` imports so scripts can test this module directly.
 */

export interface GanttTaskInput {
  id: string;
  name: string;
  days: number;
  after: string[];
  owner?: string;
  /** Completion percentage 0..100 */
  done?: number;
}

export interface ScheduledTask {
  id: string;
  start: string;
  end: string;
  es: number;
  ef: number;
  ls: number;
  lf: number;
  slack: number;
  critical: boolean;
}

export interface ScheduleResult {
  ok: boolean;
  error?: string;
  tasks: ScheduledTask[];
  end: string;
  totalDays: number;
}

export interface GanttTemplate {
  id: 'website' | 'mobile' | 'game' | 'research';
  label: string;
  tasks: GanttTaskInput[];
}

export interface WhatIfResult {
  ok: boolean;
  error?: string;
  baseEnd: string;
  newEnd: string;
  baseTotalDays: number;
  newTotalDays: number;
  projectDelayDays: number;
  movedTaskIds: string[];
  explanation: string;
  delayedSchedule?: ScheduleResult;
}

export interface GanttQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  hint: string;
  explanation: string;
}

/** Default Jordanian workweek: Sunday (0) through Thursday (4). Friday (5) and Saturday (6) are weekend. */
export const DEFAULT_WORKDAYS: number[] = [0, 1, 2, 3, 4];

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Strictly parses YYYY-MM-DD into UTC midnight milliseconds, or null if invalid. */
export function parseIsoUtc(iso: string): number | null {
  if (typeof iso !== 'string') return null;
  const m = ISO_DATE_RE.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return ms;
}

/** Formats UTC midnight milliseconds as YYYY-MM-DD (timezone-independent). */
export function formatIsoUtc(utcMs: number): string {
  const dt = new Date(utcMs);
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addUtcDays(iso: string, delta: number): string {
  const ms = parseIsoUtc(iso);
  if (ms === null) return iso;
  return formatIsoUtc(ms + delta * MS_PER_DAY);
}

export function diffUtcDays(startIso: string, endIso: string): number {
  const a = parseIsoUtc(startIso);
  const b = parseIsoUtc(endIso);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / MS_PER_DAY);
}

export function getUtcDayOfWeek(iso: string): number {
  const ms = parseIsoUtc(iso);
  if (ms === null) return 0;
  return new Date(ms).getUTCDay();
}

export function formatDaysAr(n: number): string {
  const abs = Math.abs(n);
  if (abs === 0) return '0 أيام';
  if (abs === 1) return 'يوم واحد';
  if (abs === 2) return 'يومان';
  if (abs >= 3 && abs <= 10) return `${abs} أيام`;
  return `${abs} يوما`;
}

/**
 * Critical Path Method (CPM) scheduler with UTC date arithmetic, cycle & missing-task detection,
 * customizable workdays (default Sun..Thu), and optional holidays list.
 */
export function schedule(
  tasks: GanttTaskInput[],
  start: string,
  workdays: number[] = DEFAULT_WORKDAYS,
  holidays: string[] = [],
): ScheduleResult {
  const startMs = parseIsoUtc(start);
  if (startMs === null) {
    return { ok: false, error: 'تاريخ البداية غير صالح. استخدم الصيغة YYYY-MM-DD.', tasks: [], end: start, totalDays: 0 };
  }

  const workdaySet = new Set(workdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6));
  if (workdaySet.size === 0) {
    return { ok: false, error: 'يجب تحديد يوم عمل واحد على الأقل في الأسبوع.', tasks: [], end: start, totalDays: 0 };
  }

  const holidaySet = new Set(holidays.filter((h) => parseIsoUtc(h) !== null));

  const byId = new Map<string, GanttTaskInput>();
  for (const t of tasks) {
    if (!t.id || typeof t.id !== 'string') {
      return { ok: false, error: 'توجد مهمة دون معرف صالح.', tasks: [], end: start, totalDays: 0 };
    }
    if (byId.has(t.id)) {
      return { ok: false, error: `يوجد تكرار في معرف المهمة (${t.id}).`, tasks: [], end: start, totalDays: 0 };
    }
    if (!Number.isFinite(t.days) || t.days < 0 || !Number.isInteger(t.days)) {
      return { ok: false, error: `مدة المهمة «${t.name || t.id}» يجب أن تكون عددا صحيحا (0 فأكثر).`, tasks: [], end: start, totalDays: 0 };
    }
    byId.set(t.id, t);
  }

  // Validate dependencies
  const inDegree = new Map<string, number>();
  const successors = new Map<string, string[]>();
  for (const t of tasks) {
    inDegree.set(t.id, 0);
    successors.set(t.id, []);
  }

  for (const t of tasks) {
    const uniqueAfter = Array.from(new Set(t.after));
    for (const depId of uniqueAfter) {
      if (!byId.has(depId)) {
        return {
          ok: false,
          error: `المهمة «${t.name || t.id}» تعتمد على مهمة غير موجودة (${depId}).`,
          tasks: [],
          end: start,
          totalDays: 0,
        };
      }
      if (depId === t.id) {
        return {
          ok: false,
          error: `المهمة «${t.name || t.id}» لا يمكن أن تعتمد على نفسها.`,
          tasks: [],
          end: start,
          totalDays: 0,
        };
      }
      successors.get(depId)!.push(t.id);
      inDegree.set(t.id, (inDegree.get(t.id) ?? 0) + 1);
    }
  }

  // Kahn's topological sort
  const queue: string[] = [];
  for (const t of tasks) {
    if ((inDegree.get(t.id) ?? 0) === 0) queue.push(t.id);
  }

  const topo: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    topo.push(cur);
    for (const next of successors.get(cur) ?? []) {
      const deg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, deg);
      if (deg === 0) queue.push(next);
    }
  }

  if (topo.length !== tasks.length) {
    const stuck = tasks
      .filter((t) => (inDegree.get(t.id) ?? 0) > 0)
      .map((t) => t.name || t.id)
      .slice(0, 3)
      .join('، ');
    return {
      ok: false,
      error: `توجد دورة اعتماديات دائرية بين المهام (${stuck}). أزل أحد الاعتماديات ليكتمل الجدول.`,
      tasks: [],
      end: start,
      totalDays: 0,
    };
  }

  if (tasks.length === 0) {
    return { ok: true, tasks: [], end: start, totalDays: 0 };
  }

  // Forward pass
  const esMap = new Map<string, number>();
  const efMap = new Map<string, number>();
  for (const id of topo) {
    const t = byId.get(id)!;
    let es = 0;
    for (const depId of t.after) {
      es = Math.max(es, efMap.get(depId) ?? 0);
    }
    esMap.set(id, es);
    efMap.set(id, es + t.days);
  }

  let totalDays = 0;
  for (const id of topo) {
    totalDays = Math.max(totalDays, efMap.get(id) ?? 0);
  }

  // Backward pass
  const lsMap = new Map<string, number>();
  const lfMap = new Map<string, number>();
  for (let i = topo.length - 1; i >= 0; i--) {
    const id = topo[i];
    const t = byId.get(id)!;
    const succs = successors.get(id) ?? [];
    const lf = succs.length === 0
      ? totalDays
      : Math.min(...succs.map((sId) => lsMap.get(sId) ?? totalDays));
    lfMap.set(id, lf);
    lsMap.set(id, lf - t.days);
  }

  // Build UTC workday calendar table
  const neededWorkdays = Math.max(1, totalDays + 2);
  const workdayDates: string[] = [];
  let cursorMs = startMs;
  let safetyCounter = 0;
  const maxScanDays = neededWorkdays * 14 + 3650;

  while (workdayDates.length < neededWorkdays && safetyCounter < maxScanDays) {
    const iso = formatIsoUtc(cursorMs);
    const dow = new Date(cursorMs).getUTCDay();
    if (workdaySet.has(dow) && !holidaySet.has(iso)) {
      workdayDates.push(iso);
    }
    cursorMs += MS_PER_DAY;
    safetyCounter += 1;
  }

  if (workdayDates.length < neededWorkdays) {
    return {
      ok: false,
      error: 'تعذر إيجاد أيام عمل كافية بسبب كثرة العطلات المحددة.',
      tasks: [],
      end: start,
      totalDays: 0,
    };
  }

  const scheduled: ScheduledTask[] = tasks.map((t) => {
    const es = esMap.get(t.id) ?? 0;
    const ef = efMap.get(t.id) ?? 0;
    const ls = lsMap.get(t.id) ?? 0;
    const lf = lfMap.get(t.id) ?? 0;
    const slack = ls - es;
    const critical = slack === 0;

    let taskStart: string;
    let taskEnd: string;
    if (t.days === 0) {
      const idx = es > 0 ? es - 1 : 0;
      taskStart = workdayDates[idx];
      taskEnd = workdayDates[idx];
    } else {
      taskStart = workdayDates[es];
      taskEnd = workdayDates[ef - 1];
    }

    return {
      id: t.id,
      start: taskStart,
      end: taskEnd,
      es,
      ef,
      ls,
      lf,
      slack,
      critical,
    };
  });

  const projectEnd = totalDays === 0 ? workdayDates[0] : workdayDates[totalDays - 1];

  return {
    ok: true,
    tasks: scheduled,
    end: projectEnd,
    totalDays,
  };
}

/** Converts tasks and their computed schedule into CSV rows ready for downloadCsv. */
export function toCsvRows(tasks: GanttTaskInput[], scheduled: ScheduledTask[]): (string | number)[][] {
  const byId = new Map(scheduled.map((s) => [s.id, s]));
  const nameById = new Map(tasks.map((t) => [t.id, t.name]));
  const rows: (string | number)[][] = [
    ['المعرف', 'المهمة', 'المسؤول', 'المدة (أيام عمل)', 'تاريخ البداية', 'تاريخ النهاية', 'ES', 'EF', 'LS', 'LF', 'الفائض (Slack)', 'المسار الحرج', 'الإنجاز (%)', 'تعتمد على'],
  ];
  for (const t of tasks) {
    const s = byId.get(t.id);
    if (!s) continue;
    rows.push([
      t.id,
      t.name,
      t.owner ?? '',
      t.days,
      s.start,
      s.end,
      s.es,
      s.ef,
      s.ls,
      s.lf,
      s.slack,
      s.critical ? 'نعم' : 'لا',
      t.done ?? 0,
      t.after.map((d) => nameById.get(d) ?? d).join('؛ '),
    ]);
  }
  return rows;
}

/** Simulates delaying one task by `extraDays` and explains whether the project end date moves and why. */
export function whatIfDelay(
  tasks: GanttTaskInput[],
  start: string,
  workdays: number[],
  holidays: string[],
  taskId: string,
  extraDays: number,
): WhatIfResult {
  const base = schedule(tasks, start, workdays, holidays);
  if (!base.ok) {
    return {
      ok: false,
      error: base.error,
      baseEnd: start,
      newEnd: start,
      baseTotalDays: 0,
      newTotalDays: 0,
      projectDelayDays: 0,
      movedTaskIds: [],
      explanation: base.error ?? 'الجدول غير مكتمل.',
    };
  }

  const targetInput = tasks.find((t) => t.id === taskId);
  const targetBase = base.tasks.find((s) => s.id === taskId);
  if (!targetInput || !targetBase) {
    return {
      ok: false,
      error: 'اختر مهمة صالحة لمحاكاة التأخير.',
      baseEnd: base.end,
      newEnd: base.end,
      baseTotalDays: base.totalDays,
      newTotalDays: base.totalDays,
      projectDelayDays: 0,
      movedTaskIds: [],
      explanation: 'اختر مهمة من القائمة.',
    };
  }

  const safeDelay = Math.max(0, Math.round(extraDays));
  const modified = tasks.map((t) => (t.id === taskId ? { ...t, days: t.days + safeDelay } : t));
  const delayed = schedule(modified, start, workdays, holidays);
  if (!delayed.ok) {
    return {
      ok: false,
      error: delayed.error,
      baseEnd: base.end,
      newEnd: base.end,
      baseTotalDays: base.totalDays,
      newTotalDays: base.totalDays,
      projectDelayDays: 0,
      movedTaskIds: [],
      explanation: delayed.error ?? 'تعذر الحساب.',
    };
  }

  const baseById = new Map(base.tasks.map((s) => [s.id, s]));
  const movedTaskIds = delayed.tasks
    .filter((s) => {
      const b = baseById.get(s.id);
      return b && (b.start !== s.start || b.end !== s.end);
    })
    .map((s) => s.id);

  const projectDelayDays = delayed.totalDays - base.totalDays;
  let explanation: string;
  if (safeDelay === 0) {
    explanation = `لا يوجد تأخير على مهمة «${targetInput.name}»، لذلك يبقى موعد انتهاء المشروع ${base.end}.`;
  } else if (targetBase.critical) {
    explanation = `المهمة «${targetInput.name}» تقع على المسار الحرج (فائضها 0)، لذلك يؤدي تأخيرها ${formatDaysAr(safeDelay)} إلى تأخير نهاية المشروع ${formatDaysAr(projectDelayDays)} ليصبح ${delayed.end}.`;
  } else if (projectDelayDays === 0) {
    explanation = `لا يتغير موعد انتهاء المشروع (${base.end}) لأن للمهمة «${targetInput.name}» فائضا قدره ${formatDaysAr(targetBase.slack)}، والتأخير المقترح (${formatDaysAr(safeDelay)}) يقع ضمن هذا الفائض.`;
  } else {
    explanation = `كان للمهمة «${targetInput.name}» فائض قدره ${formatDaysAr(targetBase.slack)} فقط، وبما أن التأخير (${formatDaysAr(safeDelay)}) تجاوز الفائض فقد تأخر المشروع ${formatDaysAr(projectDelayDays)} ليصبح ${delayed.end}.`;
  }

  return {
    ok: true,
    baseEnd: base.end,
    newEnd: delayed.end,
    baseTotalDays: base.totalDays,
    newTotalDays: delayed.totalDays,
    projectDelayDays,
    movedTaskIds,
    explanation,
    delayedSchedule: delayed,
  };
}

export const GANTT_TEMPLATES: readonly GanttTemplate[] = [
  {
    id: 'website',
    label: 'مشروع موقع إلكتروني',
    tasks: [
      { id: 't1', name: 'تحليل المتطلبات وتحديد الجمهور', days: 3, after: [], owner: 'سارة', done: 100 },
      { id: 't2', name: 'رسم مخططات الشاشات (Wireframes)', days: 3, after: ['t1'], owner: 'أحمد', done: 100 },
      { id: 't3', name: 'تجهيز المحتوى والصور', days: 4, after: ['t1'], owner: 'لينا', done: 60 },
      { id: 't4', name: 'بناء صفحات HTML وCSS', days: 5, after: ['t2'], owner: 'عمر', done: 40 },
      { id: 't5', name: 'برمجة التفاعل والنماذج', days: 4, after: ['t4'], owner: 'عمر', done: 0 },
      { id: 't6', name: 'دمج المحتوى واختبار التوافق', days: 3, after: ['t3', 't5'], owner: 'سارة', done: 0 },
      { id: 't7', name: 'معالجة الأخطاء النهائية', days: 2, after: ['t6'], owner: 'أحمد', done: 0 },
      { id: 't8', name: 'تسليم الموقع (معلم)', days: 0, after: ['t7'], owner: 'الفريق', done: 0 },
    ],
  },
  {
    id: 'mobile',
    label: 'تطبيق هاتف',
    tasks: [
      { id: 'm1', name: 'دراسة الفكرة وقصص المستخدم', days: 2, after: [], owner: 'راشد', done: 100 },
      { id: 'm2', name: 'تصميم واجهة المستخدم (UI/UX)', days: 4, after: ['m1'], owner: 'دانا', done: 80 },
      { id: 'm3', name: 'تصميم قاعدة البيانات المحلية', days: 3, after: ['m1'], owner: 'كريم', done: 100 },
      { id: 'm4', name: 'تطوير الشاشات الأساسية', days: 6, after: ['m2'], owner: 'كريم', done: 30 },
      { id: 'm5', name: 'ربط البيانات والتخزين', days: 4, after: ['m3', 'm4'], owner: 'راشد', done: 0 },
      { id: 'm6', name: 'اختبار على أجهزة مختلفة', days: 3, after: ['m5'], owner: 'دانا', done: 0 },
      { id: 'm7', name: 'إطلاق النسخة التجريبية (معلم)', days: 0, after: ['m6'], owner: 'الفريق', done: 0 },
    ],
  },
  {
    id: 'game',
    label: 'تصميم لعبة',
    tasks: [
      { id: 'g1', name: 'وثيقة تصميم اللعبة والقصة', days: 3, after: [], owner: 'زيد', done: 100 },
      { id: 'g2', name: 'رسم الشخصيات والخلفيات', days: 5, after: ['g1'], owner: 'نور', done: 50 },
      { id: 'g3', name: 'إعداد المؤثرات الصوتية', days: 3, after: ['g1'], owner: 'طارق', done: 20 },
      { id: 'g4', name: 'برمجة حركة اللاعب والفيزياء', days: 5, after: ['g1'], owner: 'زيد', done: 40 },
      { id: 'g5', name: 'بناء المراحل ودمج الرسوميات', days: 4, after: ['g2', 'g4'], owner: 'نور', done: 0 },
      { id: 'g6', name: 'إضافة الأصوات واختبار التوازن', days: 3, after: ['g3', 'g5'], owner: 'طارق', done: 0 },
      { id: 'g7', name: 'عرض النسخة القابلة للعب (معلم)', days: 0, after: ['g6'], owner: 'الفريق', done: 0 },
    ],
  },
  {
    id: 'research',
    label: 'بحث',
    tasks: [
      { id: 'r1', name: 'تحديد سؤال البحث والمصادر', days: 2, after: [], owner: 'هدى', done: 100 },
      { id: 'r2', name: 'مراجعة الأدبيات السابقة', days: 4, after: ['r1'], owner: 'هدى', done: 70 },
      { id: 'r3', name: 'إعداد الاستبانة وجمع البيانات', days: 5, after: ['r1'], owner: 'مازن', done: 50 },
      { id: 'r4', name: 'تحليل النتائج وإعداد الرسوم', days: 3, after: ['r3'], owner: 'مازن', done: 0 },
      { id: 'r5', name: 'كتابة التقرير والمناقشة', days: 4, after: ['r2', 'r4'], owner: 'هدى', done: 0 },
      { id: 'r6', name: 'التدقيق اللغوي وتنسيق المراجع', days: 2, after: ['r5'], owner: 'مازن', done: 0 },
      { id: 'r7', name: 'تسليم البحث (معلم)', days: 0, after: ['r6'], owner: 'الفريق', done: 0 },
    ],
  },
];

export const CRITICAL_PATH_QUIZ: readonly GanttQuizQuestion[] = [
  {
    id: 'gantt-quiz-1',
    prompt: 'ما المقصود بالمسار الحرج (Critical Path) في مخطط المشروع؟',
    options: [
      'أقصر سلسلة مهام يمكن تنفيذها في المشروع',
      'أطول سلسلة مهام متتابعة تحدد أقل مدة ممكنة لإنهاء المشروع',
      'قائمة المهام التي لم تبدأ بعد فقط',
      'المهام التي يملك كل منها أكبر عدد من أيام الفائض',
    ],
    answerIndex: 1,
    hint: 'فكّر في المسار الذي يحدد تاريخ انتهاء المشروع بالكامل.',
    explanation: 'المسار الحرج هو أطول مسار زمني من البداية حتى النهاية، ويمثل أقصر وقت ممكن لإنجاز المشروع دون تقليص مدة مهامه.',
  },
  {
    id: 'gantt-quiz-2',
    prompt: 'كم تساوي قيمة الفائض الزمني (Slack / Float) لأي مهمة تقع على المسار الحرج؟',
    options: ['صفر يوم', 'يوم واحد على الأقل', 'نصف مدة المهمة', 'مجموع مدد المهام السابقة'],
    answerIndex: 0,
    hint: 'قارن بين البداية المبكرة (ES) والبداية المتأخرة (LS) على المسار الحرج.',
    explanation: 'في المهام الحرجة تتساوى البداية المبكرة مع البداية المتأخرة (LS − ES = 0)، أي لا يوجد أي فائض زمني.',
  },
  {
    id: 'gantt-quiz-3',
    prompt: 'مهمة غير حرجة لها فائض (Slack) يساوي 3 أيام عمل. إذا تأخرت يومين، فماذا يحدث لموعد انتهاء المشروع؟',
    options: [
      'يتأخر المشروع يومين',
      'يتأخر المشروع 5 أيام',
      'لا يتغير موعد انتهاء المشروع',
      'يتوقف المسار الحرج عن العمل',
    ],
    answerIndex: 2,
    hint: 'قارن مقدار التأخير (يومان) مع الفائض المتاح (3 أيام).',
    explanation: 'ما دام التأخير لا يتجاوز الفائض المتاح للمهمة (2 ≤ 3)، فإن موعد انتهاء المشروع لا يتأثر.',
  },
  {
    id: 'gantt-quiz-4',
    prompt: 'في السؤال نفسه (فائض 3 أيام)، إذا تأخرت المهمة 5 أيام، فبكم يوم عمل يتأخر المشروع؟',
    options: ['لا يتأخر', 'يومان (5 − 3)', '3 أيام', '5 أيام'],
    answerIndex: 1,
    hint: 'أول 3 أيام يمتصها الفائض، أما ما زاد عنه فيرحّل نهاية المشروع.',
    explanation: 'يستهلك التأخير الفائض البالغ 3 أيام أولا، ثم يرحّل اليومان المتبقيان (5 − 3 = 2) تاريخ انتهاء المشروع.',
  },
  {
    id: 'gantt-quiz-5',
    prompt: 'كيف يمثل المعلم الزمني (Milestone) مثل «تسليم النسخة النهائية» في مخطط جانت؟',
    options: [
      'مهمة مدتها 0 يوم وتظهر بشكل معين (Diamond)',
      'مهمة مدتها أسبوع كامل دون اعتماديات',
      'يوم عطلة رسمية في الجدول',
      'مهمة اختيارية لا ترتبط ببقية المهام',
    ],
    answerIndex: 0,
    hint: 'المعلم يحدد نقطة إنجاز أو تسليم وليس عملا يستغرق أياما.',
    explanation: 'المعلم (Milestone) مدته 0 يوم ويوضع في المخطط على شكل معين لتحديد محطة تسليم أو مراجعة مهمة.',
  },
  {
    id: 'gantt-quiz-6',
    prompt: 'لماذا يرفض الجدول الزمني وجود اعتمادية دائرية (مثل: أ تعتمد على ب، وب تعتمد على أ)؟',
    options: [
      'لأنها تزيد عدد العطلات الأسبوعية',
      'لأنه لا يمكن تحديد أي المهمتين تبدأ أولا، فيستحيل حساب البداية والنهاية',
      'لأن مخطط جانت يعرض مهمة واحدة فقط في كل يوم',
      'لأن الاعتماديات مسموحة للمهام الحرجة فقط',
    ],
    answerIndex: 1,
    hint: 'جرّب أن تحسب البداية المبكرة (ES) للمهمة «أ» إذا كانت تنتظر «ب» التي تنتظر «أ».',
    explanation: 'مخطط الاعتماديات يجب أن يكون رسما موجها بلا دورات (DAG)؛ وجود دورة يجعل ترتيب البدء مستحيلا منطقيا.',
  },
];
