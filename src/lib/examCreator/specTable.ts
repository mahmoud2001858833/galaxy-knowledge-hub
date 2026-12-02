// جدول المواصفات (منطق نقي بلا استيرادات): توزيع الأسئلة على مستويات المعرفة،
// وبناء مصفوفة «الوحدات × المستويات» من الأسئلة الفعلية لتُعرض وتُصدَّر مع الامتحان.

export type Level = "remember" | "understand" | "apply" | "higher";
export const LEVELS: Level[] = ["remember", "understand", "apply", "higher"];
export const LEVEL_AR: Record<Level, string> = { remember: "تذكّر", understand: "فهم", apply: "تطبيق", higher: "مستويات عليا" };

/** Percentages per level; they need not sum to exactly 100 (they are normalised). */
export type LevelMix = Record<Level, number>;

export const LEVEL_PRESETS: { label: string; mix: LevelMix }[] = [
  { label: "متوازن", mix: { remember: 30, understand: 35, apply: 25, higher: 10 } },
  { label: "تركيز على المعرفة", mix: { remember: 50, understand: 30, apply: 15, higher: 5 } },
  { label: "تطبيقي", mix: { remember: 15, understand: 30, apply: 40, higher: 15 } },
];
export const DEFAULT_MIX: LevelMix = LEVEL_PRESETS[0].mix;

export const isLevel = (v: unknown): v is Level => typeof v === "string" && (LEVELS as string[]).includes(v);

/** Largest-remainder rounding: integer shares of `total` proportional to `weights`, summing exactly to `total`. */
export function apportion(total: number, weights: number[]): number[] {
  const n = Math.max(0, Math.floor(total));
  const w = weights.map((x) => (Number.isFinite(x) && x > 0 ? x : 0));
  const sum = w.reduce((a, b) => a + b, 0);
  if (!n || !sum) return w.map(() => 0);
  const exact = w.map((x) => (x / sum) * n);
  const out = exact.map(Math.floor);
  let left = n - out.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) { if (left <= 0) break; out[i]++; left--; }
  return out;
}

/** How many questions of each level a batch of `total` questions should contain. */
export function levelCounts(total: number, mix: LevelMix): Record<Level, number> {
  const c = apportion(total, LEVELS.map((l) => mix[l]));
  return Object.fromEntries(LEVELS.map((l, i) => [l, c[i]])) as Record<Level, number>;
}

export interface SpecQuestion { unit?: string; level?: string; marks?: number }
export interface SpecRow { unit: string; cells: Record<Level | "none", number>; total: number; marks: number; share: number }
export interface SpecTable {
  rows: SpecRow[];
  totals: Record<Level | "none", number>;
  total: number;
  marks: number;
  /** Planned share per level (0..1) next to the achieved share, so the teacher sees any drift. */
  levelShare: Record<Level, { planned: number | null; actual: number }>;
  hasUnclassified: boolean;
}

const UNIT_FALLBACK = "غير محدّدة";
const emptyCells = (): Record<Level | "none", number> => ({ remember: 0, understand: 0, apply: 0, higher: 0, none: 0 });

/** The achieved specification table: units (in order of first appearance) × knowledge levels. */
export function buildSpecTable(questions: SpecQuestion[], mix?: LevelMix | null): SpecTable {
  const byUnit = new Map<string, SpecRow>();
  const totals = emptyCells();
  let marks = 0;
  for (const q of questions) {
    const unit = (q.unit ?? "").trim() || UNIT_FALLBACK;
    const lv: Level | "none" = isLevel(q.level) ? q.level : "none";
    const m = Number.isFinite(q.marks) && (q.marks as number) > 0 ? (q.marks as number) : 1;
    let row = byUnit.get(unit);
    if (!row) { row = { unit, cells: emptyCells(), total: 0, marks: 0, share: 0 }; byUnit.set(unit, row); }
    row.cells[lv]++; row.total++; row.marks += m;
    totals[lv]++; marks += m;
  }
  const total = questions.length;
  const rows = [...byUnit.values()].map((r) => ({ ...r, share: total ? r.total / total : 0 }));
  const mixSum = mix ? LEVELS.reduce((s, l) => s + Math.max(0, mix[l] || 0), 0) : 0;
  const levelShare = Object.fromEntries(LEVELS.map((l) => [l, {
    planned: mix && mixSum ? Math.max(0, mix[l] || 0) / mixSum : null,
    actual: total ? totals[l] / total : 0,
  }])) as SpecTable["levelShare"];
  return { rows, totals, total, marks, levelShare, hasUnclassified: totals.none > 0 };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
