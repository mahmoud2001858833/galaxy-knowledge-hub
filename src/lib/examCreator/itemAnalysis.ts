/**
 * Classical item analysis for an online exam (deterministic, no AI):
 * - difficulty index p: share of students who got the question right (higher = easier)
 * - discrimination index D: p in the top 27% of students minus p in the bottom 27%
 * - distractor analysis for multiple choice
 * - exam summary: mean, median, spread, KR-20/alpha reliability, grade bands, per-class means
 * Self-contained (no imports) so `npm run test:exam` can run it under node.
 */

export type Grade = 'correct' | 'wrong' | 'manual' | 'blank';

export interface AQuestion {
  id: number;
  type: string;
  answer: string;
  options?: string[];
  unit?: string;
}

export interface ASubmission {
  id: string;
  answers: Record<string, string>;
  results: Record<string, Grade>;
  manual_scores?: Record<string, number>;
  cls?: string;
}

export type ItemFlag = 'too_easy' | 'too_hard' | 'weak_discrimination' | 'negative_discrimination' | 'unused_distractor' | 'ungraded';

export interface OptionStat { option: string; count: number; isKey: boolean; upper: number; lower: number }

export interface ItemStat {
  id: number;
  /** Students whose answer to this question has a grade (manual ones only after the teacher grades). */
  n: number;
  p: number | null;
  d: number | null;
  blank: number;
  options?: OptionStat[];
  flags: ItemFlag[];
}

export interface ExamSummary {
  n: number;
  max: number;
  mean: number;
  median: number;
  sd: number;
  min: number;
  max_score: number;
  /** Cronbach's alpha (= KR-20 for right/wrong items); null below 5 students or with no spread. */
  reliability: number | null;
  /** Students per 10% band of the full mark, from 0–9% up to 90–100%. */
  bands: number[];
  byClass: { cls: string; n: number; meanPct: number }[];
  byUnit: { unit: string; questions: number; p: number | null }[];
}

export const THRESHOLDS = { easy: 0.9, hard: 0.2, weakD: 0.2, groupShare: 0.27, minForD: 6, minForDistractors: 10 };

const norm = (s: string | undefined) => String(s ?? '').trim().replace(/\s+/g, ' ');

/** Credit 0..1 for one question, or null while a short-answer/essay answer is still ungraded. */
export function credit(sub: ASubmission, qid: number): number | null {
  const g = sub.results[String(qid)];
  if (g === 'correct') return 1;
  if (g === 'manual') {
    const m = sub.manual_scores?.[String(qid)];
    return typeof m === 'number' ? m : null;
  }
  return 0;
}

export function totalScore(sub: ASubmission, questions: AQuestion[]): number {
  return questions.reduce((acc, q) => acc + (credit(sub, q.id) ?? 0), 0);
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const variance = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length;
};
const round = (x: number, k = 2) => Math.round(x * 10 ** k) / 10 ** k;

/** Top and bottom groups (27% each) by total score; ties keep submission order. */
function groups(subs: ASubmission[], questions: AQuestion[]) {
  const ranked = subs.map((s) => ({ s, t: totalScore(s, questions) })).sort((a, b) => b.t - a.t);
  const k = Math.max(1, Math.round(ranked.length * THRESHOLDS.groupShare));
  return { upper: ranked.slice(0, k).map((x) => x.s), lower: ranked.slice(-k).map((x) => x.s) };
}

export function analyzeItems(questions: AQuestion[], subs: ASubmission[]): ItemStat[] {
  const enough = subs.length >= THRESHOLDS.minForD;
  const { upper, lower } = enough ? groups(subs, questions) : { upper: [], lower: [] };
  const pOf = (group: ASubmission[], qid: number) => {
    const cs = group.map((s) => credit(s, qid)).filter((c): c is number => c !== null);
    return cs.length ? mean(cs) : null;
  };

  return questions.map((q) => {
    const credits = subs.map((s) => credit(s, q.id)).filter((c): c is number => c !== null);
    const p = credits.length ? round(mean(credits)) : null;
    const pu = enough ? pOf(upper, q.id) : null, pl = enough ? pOf(lower, q.id) : null;
    const d = pu !== null && pl !== null ? round(pu - pl) : null;
    const blank = subs.filter((s) => s.results[String(q.id)] === 'blank').length;

    const flags: ItemFlag[] = [];
    if (q.type === 'short_answer' || q.type === 'essay') {
      if (credits.length < subs.length) flags.push('ungraded');
    }
    if (p !== null && credits.length >= 3) {
      if (p > THRESHOLDS.easy) flags.push('too_easy');
      if (p < THRESHOLDS.hard) flags.push('too_hard');
    }
    if (d !== null) {
      if (d < 0) flags.push('negative_discrimination');
      else if (d < THRESHOLDS.weakD) flags.push('weak_discrimination');
    }

    let options: OptionStat[] | undefined;
    if (q.type === 'multiple_choice' && q.options?.length) {
      const pick = (s: ASubmission) => norm(s.answers[String(q.id)]);
      options = q.options.map((o) => {
        const key = norm(o);
        return {
          option: o, isKey: key === norm(q.answer),
          count: subs.filter((s) => pick(s) === key).length,
          upper: upper.filter((s) => pick(s) === key).length,
          lower: lower.filter((s) => pick(s) === key).length,
        };
      });
      if (subs.length >= THRESHOLDS.minForDistractors && options.some((o) => !o.isKey && o.count === 0)) {
        flags.push('unused_distractor');
      }
    }
    return { id: q.id, n: credits.length, p, d, blank, options, flags };
  });
}

export function summarize(questions: AQuestion[], subs: ASubmission[], items = analyzeItems(questions, subs)): ExamSummary {
  const max = questions.length;
  const totals = subs.map((s) => totalScore(s, questions));
  const sorted = [...totals].sort((a, b) => a - b);
  const median = sorted.length
    ? sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : 0;

  // Cronbach's alpha over the questions every student has a grade for.
  let reliability: number | null = null;
  const complete = questions.filter((q) => subs.every((s) => credit(s, q.id) !== null));
  const varTotal = variance(subs.map((s) => complete.reduce((a, q) => a + (credit(s, q.id) ?? 0), 0)));
  if (subs.length >= 5 && complete.length >= 2 && varTotal > 0) {
    const sumItemVar = complete.reduce((a, q) => a + variance(subs.map((s) => credit(s, q.id) ?? 0)), 0);
    reliability = round((complete.length / (complete.length - 1)) * (1 - sumItemVar / varTotal));
  }

  const bands = Array.from({ length: 10 }, () => 0);
  totals.forEach((t) => { bands[Math.min(9, Math.floor((max ? t / max : 0) * 10))]++; });

  const classes = new Map<string, number[]>();
  subs.forEach((s, i) => {
    const c = norm(s.cls) || '—';
    classes.set(c, [...(classes.get(c) ?? []), totals[i]]);
  });

  const units = new Map<string, ItemStat[]>();
  questions.forEach((q, i) => {
    const u = norm(q.unit) || '—';
    units.set(u, [...(units.get(u) ?? []), items[i]]);
  });

  return {
    n: subs.length, max,
    mean: round(mean(totals)), median: round(median), sd: round(Math.sqrt(variance(totals))),
    min: sorted.length ? round(sorted[0]) : 0, max_score: sorted.length ? round(sorted[sorted.length - 1]) : 0,
    reliability, bands,
    byClass: [...classes.entries()].map(([cls, ts]) => ({ cls, n: ts.length, meanPct: max ? round((mean(ts) / max) * 100, 1) : 0 }))
      .sort((a, b) => b.meanPct - a.meanPct),
    byUnit: [...units.entries()].map(([unit, st]) => {
      const ps = st.map((x) => x.p).filter((x): x is number => x !== null);
      return { unit, questions: st.length, p: ps.length ? round(mean(ps)) : null };
    }),
  };
}

export const FLAG_TEXT: Record<ItemFlag, string> = {
  too_easy: 'سهل جداً: أجاب عنه أكثر من 90% من الطلبة',
  too_hard: 'صعب جداً: أجاب عنه أقل من 20% من الطلبة',
  weak_discrimination: 'تمييز ضعيف: لا يفرّق بين المتفوقين والأضعف',
  negative_discrimination: 'تمييز سالب: أجاب عنه الأضعف أكثر من المتفوقين؛ راجع مفتاح الإجابة وصياغة السؤال',
  unused_distractor: 'بديل لم يختره أي طالب: استبدله ببديل أقوى',
  ungraded: 'إجابات لم تُصحَّح يدوياً بعد',
};
