// ملف النمو (منطق نقي بلا استيرادات): يحوّل تجميعات growth_profile() إلى ما تعرضه الصفحة.
// كل الأرقام هنا حتمية من سجل النشاط؛ لا ذكاء اصطناعي ولا أرقام مصطنعة.

export type EventKind = 'exam_answer' | 'puzzle' | 'sim_quiz' | 'video' | 'review' | 'challenge' | 'assignment' | 'lab';

export interface DailyRow { d: string; kind: EventKind; subject: string; n: number; g: number; c: number; secs: number }
export interface UnitRow { subject: string; unit: string; rg: number; rc: number; pg: number; pc: number; last: string }
export interface AlertRow { kind: 'inactive' | 'accuracy_drop' | 'low_exam' | 'missed_assignments'; severity: 'warning' | 'high'; details: Record<string, unknown>; since: string }
export interface ExamRow { title: string; subject: string | null; at: string; score: number; total: number; pending: number }
export interface RecentRow { kind: EventKind; subject: string | null; unit: string | null; correct: boolean | null; at: string; ref: string | null }

export interface GrowthData {
  profile: { score: number; solved_puzzles: number; name: string | null } | null;
  student: { grade: string; section: string; school: string } | null;
  first_activity: string | null;
  daily: DailyRow[];
  units: UnitRow[];
  counts: { labs: number; reviews: number; videos: number; exams: number; puzzles_correct: number; sim_quiz: number } | null;
  recent: RecentRow[];
  exams: ExamRow[];
  alerts: AlertRow[];
}

// ───── التواريخ (سلاسل YYYY-MM-DD بتوقيت الأردن) ─────
const DAY = 86_400_000;
const toUtc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const addDays = (d: string, k: number) => new Date(toUtc(d) + k * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY);

/** Today's date in Jordan, as YYYY-MM-DD. */
export function ammanToday(now = new Date()): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Consecutive active days ending today, or yesterday (today isn't over yet). */
export function streak(daily: DailyRow[], today: string): number {
  const days = new Set(daily.filter((r) => r.n > 0).map((r) => r.d));
  let start = days.has(today) ? today : days.has(addDays(today, -1)) ? addDays(today, -1) : null;
  let n = 0;
  while (start && days.has(start)) { n++; start = addDays(start, -1); }
  return n;
}

export const pct = (c: number, g: number) => (g > 0 ? Math.round((100 * c) / g) : null);

export interface SubjectStat {
  subject: string;
  /** Graded answers and accuracy in the last 30 days, and in the 30 before. */
  g: number; c: number; acc: number | null; prevG: number; prevAcc: number | null;
  /** Points of change, only when both windows have at least MIN_GRADED answers. */
  trend: number | null;
  activities: number; minutes: number; lastDay: string;
}
export const MIN_GRADED = 5;

export function subjectStats(daily: DailyRow[], today: string): SubjectStat[] {
  const m = new Map<string, SubjectStat & { prevC: number; secs: number }>();
  for (const r of daily) {
    const subject = r.subject || 'عام';
    const age = daysBetween(r.d, today);
    if (age > 60) continue;
    let s = m.get(subject);
    if (!s) { s = { subject, g: 0, c: 0, acc: null, prevG: 0, prevC: 0, prevAcc: null, trend: null, activities: 0, minutes: 0, secs: 0, lastDay: r.d }; m.set(subject, s); }
    if (age < 30) { s.g += r.g; s.c += r.c; s.activities += r.n; s.secs += r.secs; }
    else { s.prevG += r.g; s.prevC += r.c; }
    if (r.d > s.lastDay) s.lastDay = r.d;
  }
  return [...m.values()]
    .map(({ prevC, secs, ...s }) => {
      const acc = pct(s.c, s.g), prevAcc = pct(prevC, s.prevG);
      return { ...s, acc, prevAcc, minutes: Math.round(secs / 60),
        trend: s.g >= MIN_GRADED && s.prevG >= MIN_GRADED && acc !== null && prevAcc !== null ? acc - prevAcc : null };
    })
    .filter((s) => s.activities > 0 || s.prevG > 0)
    .sort((a, b) => b.activities - a.activities || a.subject.localeCompare(b.subject, 'ar'));
}

export interface UnitStat { subject: string; unit: string; g: number; acc: number; prevAcc: number | null; last: string }
export const WEAK_BELOW = 60, STRONG_FROM = 85, MIN_UNIT = 4;

/** Units with enough recent graded answers, split into ones to work on and ones mastered. */
export function unitStats(units: UnitRow[]): { weak: UnitStat[]; strong: UnitStat[] } {
  const all = units.filter((u) => u.rg >= MIN_UNIT).map((u) => ({
    subject: u.subject || 'عام', unit: u.unit, g: u.rg, acc: pct(u.rc, u.rg)!, prevAcc: u.pg >= MIN_UNIT ? pct(u.pc, u.pg) : null, last: u.last,
  }));
  return {
    weak: all.filter((u) => u.acc < WEAK_BELOW).sort((a, b) => a.acc - b.acc || b.g - a.g),
    strong: all.filter((u) => u.acc >= STRONG_FROM).sort((a, b) => b.acc - a.acc || b.g - a.g),
  };
}

export interface WeekPoint { start: string; activities: number; g: number; acc: number | null; minutes: number }

/** The last `weeks` weeks (oldest first), each ending on `today`'s weekday. */
export function weeklySeries(daily: DailyRow[], today: string, weeks = 8): WeekPoint[] {
  const out: WeekPoint[] = Array.from({ length: weeks }, (_, i) => ({ start: addDays(today, -7 * (weeks - i) + 1), activities: 0, g: 0, acc: null, minutes: 0 }));
  const cs = new Array(weeks).fill(0), secs = new Array(weeks).fill(0);
  for (const r of daily) {
    const age = daysBetween(r.d, today);
    if (age < 0 || age >= weeks * 7) continue;
    const i = weeks - 1 - Math.floor(age / 7);
    out[i].activities += r.n; out[i].g += r.g; cs[i] += r.c; secs[i] += r.secs;
  }
  return out.map((w, i) => ({ ...w, acc: pct(cs[i], w.g), minutes: Math.round(secs[i] / 60) }));
}

/** Activity per day for the last `days` days (oldest first), for the calendar strip. */
export function heatmap(daily: DailyRow[], today: string, days = 84): { d: string; n: number }[] {
  const m = new Map<string, number>();
  for (const r of daily) m.set(r.d, (m.get(r.d) ?? 0) + r.n);
  return Array.from({ length: days }, (_, i) => { const d = addDays(today, i - days + 1); return { d, n: m.get(d) ?? 0 }; });
}

export interface WeekSummary { activities: number; activeDays: number; minutes: number; g: number; acc: number | null; prevActivities: number; prevAcc: number | null }

/** The last 7 days (today included) against the 7 before, for the parent's "this week" card. */
export function weekSummary(daily: DailyRow[], today: string): WeekSummary {
  const out: WeekSummary = { activities: 0, activeDays: 0, minutes: 0, g: 0, acc: null, prevActivities: 0, prevAcc: null };
  const days = new Set<string>();
  let c = 0, secs = 0, pg = 0, pc = 0;
  for (const r of daily) {
    const age = daysBetween(r.d, today);
    if (age < 0 || age >= 14) continue;
    if (age < 7) { out.activities += r.n; out.g += r.g; c += r.c; secs += r.secs; if (r.n > 0) days.add(r.d); }
    else { out.prevActivities += r.n; pg += r.g; pc += r.c; }
  }
  return { ...out, activeDays: days.size, minutes: Math.round(secs / 60), acc: pct(c, out.g), prevAcc: pct(pc, pg) };
}

// ───── التوصيات (حتمية: أضعف الوحدات ← أدوات المنصة) ─────
const SUBJECT_PAGE: Record<string, string> = {
  'الفيزياء': '/physics', 'الكيمياء': '/chemistry', 'الأحياء': '/biology', 'الرياضيات': '/mathematics',
  'اللغة الإنجليزية': '/english-language', 'التربية الإسلامية': '/islamic-education',
};
export interface Action { label: string; to: string }
export interface Recommendation { title: string; why: string; actions: Action[] }

/** `toolPath` finds the interactive tool behind a unit, when the unit is a tool. */
export function recommendations(
  data: Pick<GrowthData, 'units' | 'daily' | 'alerts'>, today: string,
  toolPath?: (subject: string, unit: string) => string | undefined,
): Recommendation[] {
  const out: Recommendation[] = [];
  const { weak } = unitStats(data.units);
  for (const u of weak.slice(0, 3)) {
    const page = SUBJECT_PAGE[u.subject];
    const tool = toolPath?.(u.subject, u.unit);
    out.push({
      title: `راجع «${u.unit}»`,
      why: `${u.acc}% صحيح في آخر ${u.g} إجابات${u.prevAcc !== null ? ` (كانت ${u.prevAcc}%)` : ''}.`,
      actions: [
        ...(tool ? [{ label: 'تدرّب عليها بالأداة', to: tool }] : []),
        { label: 'اسأل المساعد الأردني عنها', to: '/jordanian-assistant' },
        ...(page ? [{ label: `دروس ${u.subject}`, to: page }] : []),
        { label: 'بطاقات المراجعة المتباعدة', to: '/spaced-repetition' },
      ],
    });
  }
  const s = subjectStats(data.daily, today);
  const falling = s.filter((x) => x.trend !== null && x.trend <= -15 && !weak.some((w) => w.subject === x.subject)).slice(0, 2);
  for (const x of falling) {
    out.push({
      title: `دقتك في ${x.subject} تراجعت`,
      why: `${x.acc}% في آخر 30 يوماً مقابل ${x.prevAcc}% قبلها.`,
      actions: [{ label: 'ألغاز للتدريب', to: '/subject-puzzles' }, ...(SUBJECT_PAGE[x.subject] ? [{ label: `دروس ${x.subject}`, to: SUBJECT_PAGE[x.subject] }] : [])],
    });
  }
  if (!streak(data.daily, today) && data.daily.length) {
    out.push({ title: 'ابدأ من جديد بعشر دقائق', why: 'لم تسجّل نشاطاً اليوم أو أمس. جلسة قصيرة يومياً أنفع من جلسة طويلة كل أسبوع.',
      actions: [{ label: 'لغز سريع', to: '/subject-puzzles' }, { label: 'مراجعة اليوم', to: '/spaced-repetition' }] });
  }
  return out;
}

// ───── نصوص التنبيهات ─────
/** Wording for the student themself (encouraging) or for a teacher/parent (factual). */
export function alertText(a: AlertRow, audience: 'student' | 'adult'): string {
  const d = a.details as Record<string, string | number>;
  if (a.kind === 'inactive') return audience === 'student'
    ? `مضى ${d.days} يوماً على آخر نشاط لك. عُد بخطوة صغيرة اليوم.`
    : `لا نشاط منذ ${d.days} يوماً.`;
  if (a.kind === 'accuracy_drop') return audience === 'student'
    ? `دقة إجاباتك نزلت من ${d.before}% إلى ${d.recent}% في الأسبوعين الأخيرين. راجع نقاط الضعف أدناه.`
    : `تراجعت الدقة من ${d.before}% إلى ${d.recent}% في الأسبوعين الأخيرين.`;
  if (a.kind === 'missed_assignments') return audience === 'student'
    ? `فاتك تسليم ${d.missed} واجبات في الأسبوعين الأخيرين. اضغط «أنجزته» على كل واجب تسلّمه.`
    : `${d.missed} واجبات لم تُسلَّم في الأسبوعين الأخيرين.`;
  return audience === 'student'
    ? `علامتك في «${d.exam}» كانت ${d.pct}%. راجع أخطاءك فيه مع المساعد.`
    : `علامة ${d.pct}% في امتحان «${d.exam}».`;
}

export const KIND_AR: Record<EventKind, string> = {
  exam_answer: 'سؤال امتحان', puzzle: 'لغز', sim_quiz: 'سؤال تدريبي', video: 'فيديو', review: 'مراجعة بطاقة',
  challenge: 'تحدٍّ', assignment: 'واجب', lab: 'تجربة تفاعلية',
};

// ───── الرتبة (من النقاط الحقيقية في profiles.score) ─────
export const RANKS = [
  { level: 1, title: 'مستكشف', min: 0 },
  { level: 2, title: 'باحث متدرب', min: 500 },
  { level: 3, title: 'باحث ممارس', min: 1200 },
  { level: 4, title: 'خبير', min: 2200 },
  { level: 5, title: 'عالم', min: 4000 },
  { level: 6, title: 'أسطورة آفاق العلم', min: 8000 },
];
export function rankOf(score: number) {
  const s = Math.max(0, score || 0);
  const i = RANKS.reduce((k, r, j) => (s >= r.min ? j : k), 0);
  const next = RANKS[i + 1]?.min ?? null;
  return { ...RANKS[i], next, progress: next === null ? 100 : Math.round((100 * (s - RANKS[i].min)) / (next - RANKS[i].min)) };
}
