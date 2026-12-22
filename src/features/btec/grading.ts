// حساب درجات BTEC (منطق نقي بلا استيرادات، ومختبَر في scripts/exam/btecGrading.test.ts).
// المصدر: Pearson BTEC International Level 2 IT, Specification Issue 1 (Dec 2023), pp. 145–149,
// and Level 3 IT, Specification Issue 4 (Mar 2024), pp. 367–370. The tables are "subject to review" by Pearson.

export type Level = 2 | 3;
export type UnitGrade = 'U' | 'P' | 'M' | 'D';

export interface Qualification {
  id: string;
  level: Level;
  ar: string;
  en: string;
  glh: number;
  mandatory: number[];
  /** Units that this size does not offer. */
  excluded?: number[];
  /** Optional GLH that may stay Unclassified without losing the qualification. */
  uAllowance: number;
  thresholds: [grade: string, points: number][];
}

const L2 = (pp: number, mp: number, mm: number, dm: number, dd: number, ds: number, dsds: number): [string, number][] =>
  [['PP', pp], ['MP', mp], ['MM', mm], ['DM', dm], ['DD', dd], ['D*D', ds], ['D*D*', dsds]];

export const QUALIFICATIONS: Qualification[] = [
  { id: 'l2-award', level: 2, ar: 'شهادة قصيرة', en: 'Award', glh: 120, mandatory: [1], uAllowance: 0, thresholds: [['P', 48], ['M', 66], ['D', 84], ['D*', 90]] },
  { id: 'l2-certificate', level: 2, ar: 'شهادة', en: 'Certificate', glh: 240, mandatory: [1], uAllowance: 0, thresholds: L2(96, 114, 132, 150, 168, 174, 180) },
  { id: 'l2-extended-certificate', level: 2, ar: 'شهادة موسّعة', en: 'Extended Certificate', glh: 360, mandatory: [1, 2], uAllowance: 60, thresholds: L2(144, 174, 204, 234, 264, 270, 276) },
  { id: 'l2-diploma', level: 2, ar: 'دبلوم', en: 'Diploma', glh: 480, mandatory: [1, 2], uAllowance: 120, thresholds: L2(192, 234, 276, 318, 360, 366, 372) },
  { id: 'l3-certificate', level: 3, ar: 'شهادة', en: 'Certificate', glh: 180, mandatory: [1], excluded: [2, 3, 4, 6, 9, 11], uAllowance: 0, thresholds: [['P', 18], ['M', 26], ['D', 42], ['D*', 48]] },
  { id: 'l3-subsidiary-diploma', level: 3, ar: 'دبلوم فرعي', en: 'Subsidiary Diploma', glh: 360, mandatory: [1, 6], excluded: [11], uAllowance: 60, thresholds: [['P', 36], ['M', 52], ['D', 74], ['D*', 90]] },
  { id: 'l3-foundation-diploma', level: 3, ar: 'دبلوم تأسيسي', en: 'Foundation Diploma', glh: 540, mandatory: [1, 6], uAllowance: 120, thresholds: [['P', 54], ['M', 78], ['D', 108], ['D*', 138]] },
  { id: 'l3-diploma', level: 3, ar: 'دبلوم', en: 'Diploma', glh: 720, mandatory: [1, 6], uAllowance: 180, thresholds: [['PP', 72], ['MP', 88], ['MM', 104], ['DM', 124], ['DD', 144], ['D*D', 162], ['D*D*', 180]] },
  { id: 'l3-extended-diploma', level: 3, ar: 'دبلوم موسّع', en: 'Extended Diploma', glh: 1080, mandatory: [1, 6, 11], uAllowance: 180,
    thresholds: [['PPP', 108], ['MPP', 124], ['MMP', 140], ['MMM', 156], ['DMM', 176], ['DDM', 196], ['DDD', 216], ['D*DD', 234], ['D*D*D', 252], ['D*D*D*', 270]] },
];

export const qualification = (id: string) => QUALIFICATIONS.find((q) => q.id === id);

/** P, M or D from a criterion code such as «A.P1» or «BC.D2». */
export const criterionBand = (code: string): 'P' | 'M' | 'D' => code.split('.')[1][0] as 'P' | 'M' | 'D';

/** A unit's grade needs every criterion of its band and of the bands below it; anything less than every Pass is U. */
export function gradeFromCriteria(codes: readonly string[], done: ReadonlySet<string>): UnitGrade {
  const all = (b: string) => codes.filter((c) => criterionBand(c) === b).every((c) => done.has(c));
  if (!all('P')) return 'U';
  if (!all('M')) return 'P';
  return all('D') ? 'D' : 'M';
}

/** The next grade up and the criteria still missing for it; null once everything is met. */
export function nextGrade(codes: readonly string[], done: ReadonlySet<string>): { grade: 'P' | 'M' | 'D'; missing: string[] } | null {
  for (const [grade, bands] of [['P', 'P'], ['M', 'PM'], ['D', 'PMD']] as const) {
    const missing = codes.filter((c) => bands.includes(criterionBand(c)) && !done.has(c));
    if (missing.length) return { grade, missing };
  }
  return null;
}

const PER_10_GLH = { U: 0, P: 4, M: 6, D: 8 } as const;
const PER_60_GLH = { U: 0, P: 6, M: 10, D: 16 } as const;
export const unitPoints = (level: Level, glh: number, grade: UnitGrade) =>
  level === 2 ? (glh / 10) * PER_10_GLH[grade] : (glh / 60) * PER_60_GLH[grade];

export interface ChosenUnit { n: number; glh: number; grade: UnitGrade | null }

export interface Outcome {
  glh: number;
  /** Points from the units graded so far. */
  points: number;
  missingMandatory: number[];
  notOffered: number[];
  /** Positive: hours still to choose. Negative: hours over the size of the qualification. */
  glhLeft: number;
  /** Why the grades so far already rule the qualification out, if they do. */
  failed: 'mandatory-u' | 'too-many-u' | null;
  ungraded: number;
  /** The final grade once every unit has one («U» when it is not awarded); null while the plan is incomplete. */
  grade: string | null;
  /** With units still ungraded: the result if they are all Pass, and if they are all Distinction. */
  low: string | null;
  high: string | null;
  /** The next grade above the current (or lowest possible) one, and the points to reach it. */
  next: { grade: string; points: number } | null;
}

const gradeFor = (q: Qualification, points: number) => q.thresholds.reduce((g, [name, min]) => (points >= min ? name : g), 'U');

export function outcome(q: Qualification, units: readonly ChosenUnit[]): Outcome {
  const glh = units.reduce((s, u) => s + u.glh, 0);
  const total = (fill: UnitGrade) => units.reduce((s, u) => s + unitPoints(q.level, u.glh, u.grade ?? fill), 0);
  const missingMandatory = q.mandatory.filter((n) => !units.some((u) => u.n === n));
  const notOffered = units.filter((u) => q.excluded?.includes(u.n)).map((u) => u.n);
  const uUnits = units.filter((u) => u.grade === 'U');
  const failed = uUnits.some((u) => q.mandatory.includes(u.n)) ? 'mandatory-u' as const
    : uUnits.reduce((s, u) => s + u.glh, 0) > q.uAllowance ? 'too-many-u' as const : null;
  const ungraded = units.filter((u) => u.grade === null).length;
  const complete = glh === q.glh && !missingMandatory.length && !notOffered.length;
  const award = (points: number) => (failed ? 'U' : gradeFor(q, points));
  const low = complete ? award(total('P')) : null;
  const base = total('P');
  const up = complete && !failed ? q.thresholds.find(([, min]) => min > base) : undefined;
  return {
    glh, points: total('U'), missingMandatory, notOffered, glhLeft: q.glh - glh, failed, ungraded,
    grade: complete && !ungraded ? low : null,
    low, high: complete ? award(total('D')) : null,
    next: up ? { grade: up[0], points: up[1] - base } : null,
  };
}
