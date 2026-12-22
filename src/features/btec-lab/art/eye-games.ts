/**
 * Pure seeded generators and monotone scorers for 10 visual eye-training games.
 * No React, no DOM, no `@/` imports (imports pure `./color` only).
 */
import { distance, hslToHex, hslToRgb, oklchToRgb, rgbToHex, wrapHue } from './color';

export type EyeLevel = 1 | 2 | 3;

export type EyeGameId =
  | 'colorMatch'
  | 'anglePair'
  | 'midpoint'
  | 'valueOrder'
  | 'lengthRatio'
  | 'verticalLine'
  | 'circleCentre'
  | 'copyShape'
  | 'negativeSpace'
  | 'hueOrder';

export interface EyeScore {
  /** Integer 0–100, strictly monotone non-increasing in `error`. */
  points: number;
  /** Non-negative error magnitude (0 is exact). */
  error: number;
  /** Concise formal Arabic feedback describing accuracy. */
  text: string;
}

export interface EyeGameSpec<TTarget, TAnswer> {
  id: EyeGameId;
  name: string;
  en: string;
  instruction: string;
  make: (seed: number, level: EyeLevel) => TTarget;
  score: (answer: TAnswer, target: TTarget) => EyeScore;
}

/** Deterministic PRNG (Mulberry32). */
function rng(seed: number): () => number {
  let a = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Monotone score mapping: error 0 -> 100, error >= maxErr -> 0, smooth exponential/linear blend. */
function monotonePoints(error: number, maxErr: number): number {
  const e = Math.max(0, Number.isFinite(error) ? error : maxErr);
  if (e === 0) return 100;
  const ratio = clamp(e / Math.max(1e-9, maxErr), 0, 1);
  return Math.round(100 * Math.pow(1 - ratio, 1.35));
}

function feedbackText(points: number, detail: string): string {
  if (points >= 94) return `دقة ممتازة! ${detail}`;
  if (points >= 80) return `قريب جدا من الصواب. ${detail}`;
  if (points >= 60) return `محاولة جيدة، ويمكن تضييق الفارق أكثر. ${detail}`;
  return `تحتاج هذه المهارة إلى نظرة أهدأ. ${detail}`;
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/* ─────────────────────────── 1. colorMatch ─────────────────────────── */

export interface ColorMatchTarget {
  targetH: number;
  targetS: number;
  targetL: number;
  targetHex: string;
  startH: number;
  startS: number;
  startL: number;
  level: EyeLevel;
}

export interface ColorMatchAnswer {
  h: number;
  s: number;
  l: number;
}

export const colorMatch: EyeGameSpec<ColorMatchTarget, ColorMatchAnswer> = {
  id: 'colorMatch',
  name: 'مطابقة اللون',
  en: 'Color Match',
  instruction: 'اضبط الصبغة والتشبع والإضاءة لتطابق اللون الهدف.',
  make(seed, level = 1) {
    const r = rng(seed * 31 + level * 7 + 1);
    const targetH = Math.round(r() * 360);
    const targetS = level === 1 ? 0.55 + r() * 0.3 : 0.22 + r() * 0.68;
    const targetL = level === 1 ? 0.4 + r() * 0.25 : 0.24 + r() * 0.54;
    const targetHex = hslToHex(targetH, targetS, targetL);
    const startH = Math.round(wrapHue(targetH + 70 + r() * 220));
    const startS = Number(clamp(0.2 + r() * 0.6, 0.15, 0.85).toFixed(2));
    const startL = Number(clamp(0.25 + r() * 0.5, 0.2, 0.8).toFixed(2));
    return {
      targetH,
      targetS: Number(targetS.toFixed(2)),
      targetL: Number(targetL.toFixed(2)),
      targetHex,
      startH,
      startS,
      startL,
      level,
    };
  },
  score(answer, target) {
    const aRgb = hslToRgb(answer.h, answer.s, answer.l);
    const tRgb = hslToRgb(target.targetH, target.targetS, target.targetL);
    const err = distance(aRgb, tRgb); // OKLab perceptual distance (~0..0.6)
    const maxErr = target.level === 3 ? 0.22 : target.level === 2 ? 0.28 : 0.35;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(4)),
      text: feedbackText(points, `الفارق اللوني الإدراكي ${err.toFixed(3)}.`),
    };
  },
};

/* ─────────────────────────── 2. anglePair ─────────────────────────── */

export interface AnglePairTarget {
  angleDeg: number;
  baseRotation: number;
  startDeg: number;
  level: EyeLevel;
}

export const anglePair: EyeGameSpec<AnglePairTarget, number> = {
  id: 'anglePair',
  name: 'تطابق الزاوية',
  en: 'Angle Match',
  instruction: 'أدِر الضلع المتحرك ليصنع الزاوية نفسها المعروضة في المرجع.',
  make(seed, level = 1) {
    const r = rng(seed * 37 + level * 11 + 2);
    const step = level === 1 ? 5 : 1;
    const raw = 18 + r() * 144;
    const angleDeg = Math.round(raw / step) * step;
    const baseRotation = level === 1 ? 0 : Math.round((r() - 0.5) * (level === 2 ? 70 : 160));
    const startDeg = Math.round(25 + r() * 125);
    return { angleDeg, baseRotation, startDeg, level };
  },
  score(answer, target) {
    const err = Math.abs(answer - target.angleDeg);
    const maxErr = target.level === 3 ? 22 : target.level === 2 ? 30 : 40;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(2)),
      text: feedbackText(points, `الفرق ${err.toFixed(1)} درجة (الصحيح ${target.angleDeg}°).`),
    };
  },
};

/* ─────────────────────────── 3. midpoint ─────────────────────────── */

export interface MidpointTarget {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  midX: number;
  midY: number;
  level: EyeLevel;
}

export interface Point2D {
  x: number;
  y: number;
}

export const midpoint: EyeGameSpec<MidpointTarget, Point2D> = {
  id: 'midpoint',
  name: 'منتصف القطعة',
  en: 'Midpoint',
  instruction: 'حدّد نقطة المنتصف الدقيقة بين طرفي الخط المرسوم.',
  make(seed, level = 1) {
    const r = rng(seed * 41 + level * 13 + 3);
    const cx = 140 + r() * 120;
    const cy = 95 + r() * 90;
    const halfLen = 70 + r() * 65;
    const tiltMax = level === 1 ? 0.35 : level === 2 ? 0.9 : 1.35;
    const ang = (r() * 2 - 1) * tiltMax;
    const dx = Math.cos(ang) * halfLen;
    const dy = Math.sin(ang) * halfLen;
    return {
      ax: Number((cx - dx).toFixed(1)),
      ay: Number((cy - dy).toFixed(1)),
      bx: Number((cx + dx).toFixed(1)),
      by: Number((cy + dy).toFixed(1)),
      midX: Number(cx.toFixed(1)),
      midY: Number(cy.toFixed(1)),
      level,
    };
  },
  score(answer, target) {
    const segLen = Math.hypot(target.bx - target.ax, target.by - target.ay) || 1;
    const dist = Math.hypot(answer.x - target.midX, answer.y - target.midY);
    const err = dist / segLen;
    const maxErr = target.level === 3 ? 0.14 : target.level === 2 ? 0.19 : 0.25;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(4)),
      text: feedbackText(points, `الانحراف ${(err * 100).toFixed(1)}% من طول القطعة.`),
    };
  },
};

/* ─────────────────────────── 4. valueOrder ─────────────────────────── */

export interface ValueTile {
  id: string;
  lum: number; // 0..1
  hex: string;
}

export interface ValueOrderTarget {
  tiles: ValueTile[]; // scrambled starting order
  correctIds: string[]; // darkest -> lightest
  level: EyeLevel;
}

export const valueOrder: EyeGameSpec<ValueOrderTarget, string[]> = {
  id: 'valueOrder',
  name: 'ترتيب القيم الضوئية',
  en: 'Value Order',
  instruction: 'رتّب الدرجات الرمادية من الأغمق إلى الأفتح.',
  make(seed, level = 1) {
    const r = rng(seed * 43 + level * 17 + 4);
    const count = level === 1 ? 4 : level === 2 ? 5 : 6;
    const lo = level === 3 ? 0.16 + r() * 0.12 : 0.1;
    const hi = level === 3 ? lo + 0.56 : 0.9;
    const sorted: ValueTile[] = Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const lum = Number((lo + (hi - lo) * t).toFixed(3));
      const v = Math.round(lum * 255);
      return { id: `v${i}`, lum, hex: rgbToHex([v, v, v]) };
    });
    let tiles = shuffled(sorted, r);
    if (tiles.every((t, i) => t.id === sorted[i].id)) {
      tiles = [...tiles.slice(1), tiles[0]];
    }
    return { tiles, correctIds: sorted.map((s) => s.id), level };
  },
  score(answer, target) {
    const rank = new Map(target.correctIds.map((id, i) => [id, i]));
    const n = target.correctIds.length;
    // Count pair inversions + rank displacement (both 0 iff exact, strictly monotone!)
    const mapped = answer.map((id) => rank.get(id) ?? 0);
    let inversions = 0;
    for (let i = 0; i < mapped.length; i++) {
      for (let j = i + 1; j < mapped.length; j++) {
        if (mapped[i] > mapped[j]) inversions++;
      }
    }
    const maxInv = (n * (n - 1)) / 2 || 1;
    const err = inversions / maxInv;
    const points = monotonePoints(err, 0.75);
    return {
      points,
      error: Number(err.toFixed(4)),
      text:
        inversions === 0
          ? 'ترتيب صحيح تماما من الأغمق إلى الأفتح!'
          : feedbackText(points, `عدد التبديلات المتعاكسة ${inversions}.`),
    };
  },
};

/* ─────────────────────────── 5. lengthRatio ─────────────────────────── */

export interface LengthRatioTarget {
  refPx: number;
  ratio: number;
  ratioLabel: string;
  targetPx: number;
  startPx: number;
  level: EyeLevel;
}

const RATIO_PRESETS: readonly { ratio: number; label: string; minLevel: EyeLevel }[] = [
  { ratio: 0.5, label: '1 : 2 (نصف الطول)', minLevel: 1 },
  { ratio: 1.5, label: '3 : 2 (مرة ونصف)', minLevel: 1 },
  { ratio: 0.75, label: '3 : 4 (ثلاثة أرباع)', minLevel: 1 },
  { ratio: 2 / 3, label: '2 : 3 (ثلثان)', minLevel: 2 },
  { ratio: 1.25, label: '5 : 4', minLevel: 2 },
  { ratio: 0.618, label: 'النسبة الذهبية (0.62)', minLevel: 3 },
  { ratio: 1.618, label: 'النسبة الذهبية (1.62)', minLevel: 3 },
];

export const lengthRatio: EyeGameSpec<LengthRatioTarget, number> = {
  id: 'lengthRatio',
  name: 'نسبة الأطوال',
  en: 'Length Ratio',
  instruction: 'اضبط طول الشريط السفلي ليحقق النسبة المطلوبة من الشريط المرجعي.',
  make(seed, level = 1) {
    const r = rng(seed * 47 + level * 19 + 5);
    const pool = RATIO_PRESETS.filter((p) => p.minLevel <= level);
    const pick = pool[Math.floor(r() * pool.length)] ?? pool[0];
    const refPx = Math.round(130 + r() * 70);
    const targetPx = Math.round(refPx * pick.ratio);
    const startPx = Math.round(60 + r() * 180);
    return {
      refPx,
      ratio: pick.ratio,
      ratioLabel: pick.label,
      targetPx,
      startPx,
      level,
    };
  },
  score(answer, target) {
    const err = Math.abs(answer - target.targetPx) / Math.max(1, target.targetPx);
    const maxErr = target.level === 3 ? 0.25 : target.level === 2 ? 0.35 : 0.45;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(4)),
      text: feedbackText(
        points,
        `نسبتك ${(answer / target.refPx).toFixed(2)} والمطلوب ${target.ratio.toFixed(2)}.`,
      ),
    };
  },
};

/* ─────────────────────────── 6. verticalLine ─────────────────────────── */

export interface VerticalLineTarget {
  startTiltDeg: number;
  targetDeg: number; // always 0 (true vertical)
  distractorTiltDeg: number;
  level: EyeLevel;
}

export const verticalLine: EyeGameSpec<VerticalLineTarget, number> = {
  id: 'verticalLine',
  name: 'الخط العمودي',
  en: 'True Vertical',
  instruction: 'عدّل ميلان الخط حتى يصبح عموديا تماما (0°)، وتجاهل خطوط الخلفية المائلة.',
  make(seed, level = 1) {
    const r = rng(seed * 53 + level * 23 + 6);
    const dir = r() < 0.5 ? -1 : 1;
    const mag = 6 + r() * 14;
    const startTiltDeg = Number((dir * mag).toFixed(1));
    const distractorTiltDeg =
      level === 1 ? 0 : Number(((r() < 0.5 ? -1 : 1) * (level === 2 ? 6 + r() * 6 : 10 + r() * 10)).toFixed(1));
    return { startTiltDeg, targetDeg: 0, distractorTiltDeg, level };
  },
  score(answer, target) {
    const err = Math.abs(answer - target.targetDeg);
    const maxErr = target.level === 3 ? 6 : target.level === 2 ? 9 : 12;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(2)),
      text: feedbackText(points, `الانحراف عن العمودي ${err.toFixed(1)} درجة.`),
    };
  },
};

/* ─────────────────────────── 7. circleCentre ─────────────────────────── */

export interface CircleCentreTarget {
  cx: number;
  cy: number;
  r: number;
  level: EyeLevel;
}

export const circleCentre: EyeGameSpec<CircleCentreTarget, Point2D> = {
  id: 'circleCentre',
  name: 'مركز الدائرة',
  en: 'Circle Centre',
  instruction: 'ضع النقطة في المركز الهندسي الدقيق للدائرة.',
  make(seed, level = 1) {
    const rand = rng(seed * 59 + level * 29 + 7);
    const radius = level === 1 ? 82 : level === 2 ? 92 + rand() * 16 : 64 + rand() * 44;
    const cx = 135 + rand() * 130;
    const cy = 115 + rand() * 55;
    return {
      cx: Number(cx.toFixed(1)),
      cy: Number(cy.toFixed(1)),
      r: Number(radius.toFixed(1)),
      level,
    };
  },
  score(answer, target) {
    const dist = Math.hypot(answer.x - target.cx, answer.y - target.cy);
    const err = dist / Math.max(1, target.r);
    const maxErr = target.level === 3 ? 0.24 : target.level === 2 ? 0.32 : 0.42;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(4)),
      text: feedbackText(points, `البعد عن المركز ${(err * 100).toFixed(1)}% من نصف القطر.`),
    };
  },
};

/* ─────────────────────────── 8. copyShape ─────────────────────────── */

export interface GridDot {
  col: number;
  row: number;
}

export interface CopyShapeTarget {
  gridSize: number;
  dots: GridDot[];
  level: EyeLevel;
}

export const copyShape: EyeGameSpec<CopyShapeTarget, GridDot[]> = {
  id: 'copyShape',
  name: 'نسخ الشكل على الشبكة',
  en: 'Copy Shape',
  instruction: 'أعد رسم النقاط نفسها في المواقع المطابقة على الشبكة المجاورة.',
  make(seed, level = 1) {
    const r = rng(seed * 61 + level * 31 + 8);
    const gridSize = level === 1 ? 5 : level === 2 ? 6 : 7;
    const count = level === 1 ? 4 : level === 2 ? 5 : 6;
    const all: GridDot[] = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        all.push({ col, row });
      }
    }
    const chosen = shuffled(all, r).slice(0, count);
    // Order around centroid so connecting lines form a clean polygon
    const cx = chosen.reduce((s, d) => s + d.col, 0) / count;
    const cy = chosen.reduce((s, d) => s + d.row, 0) / count;
    chosen.sort(
      (a, b) => Math.atan2(a.row - cy, a.col - cx) - Math.atan2(b.row - cy, b.col - cx),
    );
    return { gridSize, dots: chosen, level };
  },
  score(answer, target) {
    const tDots = target.dots;
    const aDots = answer;
    if (aDots.length === 0) {
      return { points: 0, error: 1, text: 'لم تضع أي نقطة على الشبكة بعد.' };
    }
    // Symmetric average nearest-neighbour distance normalized by gridSize
    const nearest = (p: GridDot, list: readonly GridDot[]) =>
      Math.min(...list.map((q) => Math.hypot(p.col - q.col, p.row - q.row)));

    const d1 = tDots.reduce((s, p) => s + nearest(p, aDots), 0) / tDots.length;
    const d2 = aDots.reduce((s, p) => s + nearest(p, tDots), 0) / aDots.length;
    const countPen = Math.abs(aDots.length - tDots.length) * 0.35;
    const err = (d1 + d2) / (2 * target.gridSize) + countPen / target.gridSize;
    const points = monotonePoints(err, 0.55);
    return {
      points,
      error: Number(err.toFixed(4)),
      text:
        err === 0
          ? 'تطابق تام لجميع النقاط!'
          : feedbackText(points, `متوسط الانحراف ${(err * target.gridSize).toFixed(2)} وحدة شبكة.`),
    };
  },
};

/* ─────────────────────────── 9. negativeSpace ─────────────────────────── */

export interface NegativeSpaceTarget {
  /** Target gap width (px) between the two positive forms. */
  gapW: number;
  /** Target vertical offset (px) of the right block relative to left block. */
  offsetY: number;
  startGapW: number;
  startOffsetY: number;
  blockH: number;
  level: EyeLevel;
}

export interface NegativeSpaceAnswer {
  gapW: number;
  offsetY: number;
}

export const negativeSpace: EyeGameSpec<NegativeSpaceTarget, NegativeSpaceAnswer> = {
  id: 'negativeSpace',
  name: 'الفضاء السلبي',
  en: 'Negative Space',
  instruction: 'حرّك الكتلة اليمنى حتى يتطابق شكل الفراغ الأوسط (الفضاء السلبي) مع المرجع.',
  make(seed, level = 1) {
    const r = rng(seed * 67 + level * 37 + 9);
    const gapW = Math.round(32 + r() * 72);
    const offsetY = level === 1 ? 0 : Math.round((r() * 2 - 1) * (level === 2 ? 32 : 48));
    const startGapW = Math.round(24 + r() * 90);
    const startOffsetY = level === 1 ? 0 : Math.round((r() * 2 - 1) * 44);
    const blockH = Math.round(105 + r() * 35);
    return { gapW, offsetY, startGapW, startOffsetY, blockH, level };
  },
  score(answer, target) {
    const err = Math.hypot(answer.gapW - target.gapW, answer.offsetY - target.offsetY);
    const maxErr = target.level === 3 ? 42 : target.level === 2 ? 52 : 64;
    const points = monotonePoints(err, maxErr);
    return {
      points,
      error: Number(err.toFixed(2)),
      text: feedbackText(points, `فرق شكل الفراغ ${err.toFixed(1)} بكسل.`),
    };
  },
};

/* ─────────────────────────── 10. hueOrder ─────────────────────────── */

export interface HueTile {
  id: string;
  hue: number;
  hex: string;
}

export interface HueOrderTarget {
  startAnchor: HueTile;
  endAnchor: HueTile;
  tiles: HueTile[]; // scrambled middle tiles
  correctIds: string[]; // smooth transition order from startAnchor -> endAnchor
  level: EyeLevel;
}

export const hueOrder: EyeGameSpec<HueOrderTarget, string[]> = {
  id: 'hueOrder',
  name: 'تدرّج الصبغات اللونية',
  en: 'Hue Order',
  instruction: 'رتّب البلاطات الوسطى لتصنع انتقالا لونيا سلسا بين اللونين الثابتين.',
  make(seed, level = 1) {
    const r = rng(seed * 71 + level * 41 + 10);
    const count = level === 1 ? 4 : level === 2 ? 5 : 6;
    const startHue = Math.round(r() * 360);
    const span = level === 1 ? 120 : level === 2 ? 95 : 72;
    const dir = r() < 0.5 ? 1 : -1;
    const L = 0.68;
    const C = 0.14;

    const makeTile = (id: string, idx: number, totalSteps: number): HueTile => {
      const h = wrapHue(startHue + dir * span * (idx / totalSteps));
      const hex = rgbToHex(oklchToRgb(L, C, h));
      return { id, hue: Number(h.toFixed(1)), hex };
    };

    const total = count + 1;
    const startAnchor = makeTile('start', 0, total);
    const endAnchor = makeTile('end', total, total);
    const sorted = Array.from({ length: count }, (_, i) => makeTile(`h${i}`, i + 1, total));
    let tiles = shuffled(sorted, r);
    if (tiles.every((t, i) => t.id === sorted[i].id)) {
      tiles = [...tiles.slice(1), tiles[0]];
    }
    return {
      startAnchor,
      endAnchor,
      tiles,
      correctIds: sorted.map((s) => s.id),
      level,
    };
  },
  score(answer, target) {
    const rank = new Map(target.correctIds.map((id, i) => [id, i]));
    const n = target.correctIds.length;
    const mapped = answer.map((id) => rank.get(id) ?? 0);
    let inversions = 0;
    for (let i = 0; i < mapped.length; i++) {
      for (let j = i + 1; j < mapped.length; j++) {
        if (mapped[i] > mapped[j]) inversions++;
      }
    }
    const maxInv = (n * (n - 1)) / 2 || 1;
    const err = inversions / maxInv;
    const points = monotonePoints(err, 0.75);
    return {
      points,
      error: Number(err.toFixed(4)),
      text:
        inversions === 0
          ? 'تدرّج لوني سلس وصحيح تماما!'
          : feedbackText(points, `عدد المواضع المتعاكسة ${inversions}.`),
    };
  },
};

export const EYE_GAMES = {
  colorMatch,
  anglePair,
  midpoint,
  valueOrder,
  lengthRatio,
  verticalLine,
  circleCentre,
  copyShape,
  negativeSpace,
  hueOrder,
} as const;

export const EYE_GAME_LIST: readonly {
  id: EyeGameId;
  name: string;
  en: string;
  instruction: string;
}[] = [
  colorMatch,
  anglePair,
  midpoint,
  valueOrder,
  lengthRatio,
  verticalLine,
  circleCentre,
  copyShape,
  negativeSpace,
  hueOrder,
];

/** Adaptive difficulty across 3 levels based on session average (0–100). */
export function adaptLevel(current: EyeLevel, avgPoints: number): EyeLevel {
  if (avgPoints >= 85 && current < 3) return (current + 1) as EyeLevel;
  if (avgPoints < 55 && current > 1) return (current - 1) as EyeLevel;
  return current;
}

/** Chooses a daily set of 3 games prioritizing the student's weakest or unplayed skills. */
export function dailySet(
  skillAvgs: Partial<Record<EyeGameId, number>>,
  dateKey: string,
): EyeGameId[] {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const r = rng(hash + 101);
  const scored = EYE_GAME_LIST.map((g) => {
    const avg = skillAvgs[g.id];
    // Unplayed games get priority ~50 so they mix with genuinely weak skills (<65)
    const priority = typeof avg === 'number' ? avg : 52 + r() * 12;
    return { id: g.id, key: priority + r() * 6 };
  });
  scored.sort((a, b) => a.key - b.key);
  return scored.slice(0, 3).map((s) => s.id);
}

export const ROUNDS_PER_SESSION = 5;
export const REST_REMINDER_ROUNDS = 15;
