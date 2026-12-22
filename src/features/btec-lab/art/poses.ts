/**
 * Gesture drawing mannequin poses (44 anatomically validated poses),
 * line-of-action generator, still-life objects (5 primitives), and warm-up control scorers.
 * Pure TypeScript: no React, no DOM, no `@/` imports.
 */
import type { Stroke } from './brush';

export type PoseCategory =
  | 'standing'
  | 'sitting'
  | 'running'
  | 'sports'
  | 'carrying'
  | 'daily'
  | 'folk';

export interface PoseAngles {
  /** Pelvis vertical offset from default standing height (-38 seated/crouch .. +16 jump). */
  rootY: number;
  /** Torso lean from vertical up (deg: -45 back .. +65 forward). */
  torsoLean: number;
  /** Neck bend relative to torso (deg: -35 .. +45). */
  neck: number;
  /** Shoulder angles relative to downward vertical (deg: -175 .. +175). */
  lShoulder: number;
  rShoulder: number;
  /** Elbow flexion relative to upper arm (deg: -145 .. +145). */
  lElbow: number;
  rElbow: number;
  /** Hip angles relative to downward vertical (deg: -125 .. +125). */
  lHip: number;
  rHip: number;
  /** Knee bend relative to thigh (deg: -135 .. +135). */
  lKnee: number;
  rKnee: number;
}

export interface PoseDef {
  id: string;
  name: string;
  category: PoseCategory;
  angles: PoseAngles;
}

export const JOINT_LIMITS: Record<keyof PoseAngles, [number, number]> = {
  rootY: [-42, 24],
  torsoLean: [-45, 70],
  neck: [-40, 45],
  lShoulder: [-175, 175],
  rShoulder: [-175, 175],
  lElbow: [-145, 145],
  rElbow: [-145, 145],
  lHip: [-125, 125],
  rHip: [-125, 125],
  lKnee: [-135, 135],
  rKnee: [-135, 135],
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Checks that every joint angle is finite and inside plausible human limits. */
export function validatePose(pose: PoseDef): boolean {
  const keys = Object.keys(JOINT_LIMITS) as (keyof PoseAngles)[];
  return keys.every((k) => {
    const v = pose.angles[k];
    const [lo, hi] = JOINT_LIMITS[k];
    return Number.isFinite(v) && v >= lo && v <= hi;
  });
}

export function clampPose(pose: PoseDef): PoseDef {
  const next = { ...pose.angles };
  for (const k of Object.keys(JOINT_LIMITS) as (keyof PoseAngles)[]) {
    const [lo, hi] = JOINT_LIMITS[k];
    next[k] = clamp(next[k], lo, hi);
  }
  return { ...pose, angles: next };
}

const makePose = (
  id: string,
  name: string,
  category: PoseCategory,
  rootY: number,
  torsoLean: number,
  neck: number,
  lShoulder: number,
  lElbow: number,
  rShoulder: number,
  rElbow: number,
  lHip: number,
  lKnee: number,
  rHip: number,
  rKnee: number,
): PoseDef =>
  clampPose({
    id,
    name,
    category,
    angles: {
      rootY,
      torsoLean,
      neck,
      lShoulder,
      lElbow,
      rShoulder,
      rElbow,
      lHip,
      lKnee,
      rHip,
      rKnee,
    },
  });

/** 44 modest, anatomically plausible mannequin poses across 7 everyday/athletic categories. */
export const POSES: readonly PoseDef[] = [
  // Standing (7)
  makePose('stand-neutral', 'وقوف متزن', 'standing', 0, 2, 0, -14, 14, 16, -16, -8, 4, 8, -4),
  makePose('stand-contrapposto', 'وقوف متكئ على قدم', 'standing', 0, -6, 6, -24, 34, 14, -18, -4, 2, 20, -24),
  makePose('stand-hips', 'يدان على الخصر', 'standing', 0, -3, 2, -48, 86, 48, -86, -12, 6, 12, -6),
  makePose('stand-reach-up', 'تمدّد نحو الأعلى', 'standing', 4, -8, -10, -152, 16, 158, -14, -10, 4, 12, -8),
  makePose('stand-look-back', 'التفات إلى الخلف', 'standing', 0, 10, -24, -22, 28, 34, -42, -16, 12, 18, -14),
  makePose('stand-lean-wall', 'استناد جانبي هادئ', 'standing', -2, -14, 12, -18, 44, 42, -72, -6, 4, 24, -36),
  makePose('stand-wide', 'وقفة ثابتة واسعة', 'standing', -6, 4, 0, -34, 24, 34, -24, -28, 16, 28, -16),

  // Sitting (6)
  makePose('sit-chair', 'جلوس معتدل على كرسي', 'sitting', -26, 6, 4, -18, 66, 24, -56, 84, -84, 72, -76),
  makePose('sit-read', 'جلوس للقراءة', 'sitting', -26, 20, 18, 34, 62, 46, 52, 86, -86, 76, -80),
  makePose('sit-sketch', 'جلوس للرسم', 'sitting', -26, 24, 16, 42, 54, 62, 44, 82, -84, 66, -72),
  makePose('sit-relaxed', 'جلوس مسترخ للخلف', 'sitting', -28, -16, 14, -32, 38, 36, -52, 74, -58, 52, -44),
  makePose('sit-floor', 'جلوس على الأرض بضم الركبتين', 'sitting', -38, 12, 8, 28, 58, 42, 48, 108, -112, 92, -102),
  makePose('sit-stool', 'جلوس على مقعد عال', 'sitting', -18, 8, 4, -14, 48, 22, -38, 62, -66, 42, -48),

  // Running & Walking (7)
  makePose('walk-brisk', 'مشي سريع', 'running', 0, 10, -4, -38, 44, 42, 34, -28, -24, 36, -12),
  makePose('walk-casual', 'خطوة مشي هادئة', 'running', 0, 5, 0, -22, 24, 24, 18, -18, -14, 22, -8),
  makePose('run-sprint', 'انطلاقة جري سريعة', 'running', 4, 28, -16, -68, 92, 78, 84, -46, -64, 62, -26),
  makePose('run-stride', 'جري بخطوة واسعة', 'running', 6, 20, -10, -56, 78, 66, 72, -52, -42, 58, -32),
  makePose('run-turn', 'انعطاف أثناء الجري', 'running', 2, 18, -8, -74, 52, 54, 62, -36, -48, 48, -28),
  makePose('step-climb', 'صعود درجة عالية', 'running', 2, 16, -6, -34, 46, 48, 54, 72, -78, -22, -14),
  makePose('hurdle-leap', 'قفزة فوق حاجز', 'running', 18, 24, -12, 68, 48, -58, 62, 88, -18, -48, -88),

  // Sports & Throwing (7)
  makePose('throw-windup', 'استعداد للرمي', 'sports', -2, -14, 10, -118, 84, 78, 36, -32, 18, 28, -24),
  makePose('throw-release', 'لحظة إطلاق الرمية', 'sports', 0, 26, -12, 118, 18, -68, 54, 38, -22, -38, -28),
  makePose('football-kick', 'ركل كرة قدم', 'sports', 2, -14, 12, -62, 34, 68, -42, -10, 6, 76, -18),
  makePose('football-dribble', 'مراوغة بالكرة', 'sports', -4, 18, -8, -48, 54, 56, 44, -26, -38, 42, -36),
  makePose('jump-reach', 'وثبة عالية لالتقاط كرة', 'sports', 20, -6, -12, -164, 12, 148, -22, -14, -28, 22, -42),
  makePose('stretch-side', 'تمدّد جانبي رياضي', 'sports', -2, 22, -8, -144, 24, 32, -58, -18, 8, 20, -10),
  makePose('lunge-low', 'اندفاع رياضي منخفض', 'sports', -18, 16, -6, -42, 54, 52, 48, 66, -74, -52, -38),

  // Carrying & Working (6)
  makePose('carry-box', 'حمل صندوق ثقيل', 'carrying', -4, -12, 8, 54, 62, 64, 54, -18, 16, 22, -20),
  makePose('carry-shoulder', 'حمل غرض على الكتف', 'carrying', 0, -8, 10, -124, 112, 24, -22, -12, 8, 16, -12),
  makePose('lift-low', 'رفع غرض من الأرض', 'carrying', -24, 48, -20, 44, 16, 56, 12, 74, -78, 54, -68),
  makePose('push-heavy', 'دفع جسم ثقيل', 'carrying', -8, 34, -14, 82, 24, 92, 18, -44, -16, 46, -42),
  makePose('reach-shelf', 'تناول كتاب من رف عال', 'carrying', 4, -8, -14, -148, 18, 26, -42, -8, 4, 16, -16),
  makePose('sweep-motion', 'حركة كنس وتنظيف', 'carrying', -4, 22, 10, 46, 36, 18, 56, -20, 12, 24, -22),

  // Everyday Life (6)
  makePose('daily-wave', 'تحية باليد', 'daily', 0, -4, 4, -142, 34, 18, -22, -10, 4, 12, -6),
  makePose('daily-point', 'إشارة نحو الأفق', 'daily', 0, 8, -4, 96, 8, -24, 36, -16, 8, 22, -14),
  makePose('daily-backpack', 'مشي مع حقيبة ظهر', 'daily', 0, 12, -4, 24, 68, -28, 34, -22, -18, 28, -10),
  makePose('daily-tie-shoe', 'انحناء لربط الحذاء', 'daily', -28, 52, 18, 58, 22, 68, 18, 86, -98, 24, -86),
  makePose('daily-camera', 'التقاط صورة بكاميرا', 'daily', -2, 8, 6, 78, 92, 88, 82, -18, 12, 22, -18),
  makePose('daily-think', 'وقفة تأمل وتفكير', 'daily', 0, 4, 10, 42, 104, -16, 68, -10, 6, 14, -12),

  // Rhythmic Folk Step (5 — dabkeh-like linked steps, no troupe name)
  makePose('folk-step-lift', 'خطوة إيقاعية برفع القدم', 'folk', 2, -6, 4, -82, 18, 82, -18, -12, 6, 56, -72),
  makePose('folk-stomp', 'ضربة قدم إيقاعية', 'folk', -4, 8, -4, -76, 26, 76, -26, -24, 14, 42, -48),
  makePose('folk-hop', 'قفزة خطوة تراثية', 'folk', 14, -4, 0, -86, 14, 86, -14, -22, -46, 34, -56),
  makePose('folk-sway', 'تمايل كتفين في الصف', 'folk', -2, 14, -10, -72, 22, 74, -22, -18, 12, 26, -22),
  makePose('folk-lead-hand', 'خطوة قيادية برفع اليد', 'folk', 4, -8, 6, -148, 32, 72, -24, -16, 8, 48, -62),
];

export interface Skeleton2D {
  head: [number, number];
  neck: [number, number];
  chest: [number, number];
  pelvis: [number, number];
  lShoulder: [number, number];
  lElbow: [number, number];
  lWrist: [number, number];
  rShoulder: [number, number];
  rElbow: [number, number];
  rWrist: [number, number];
  lHip: [number, number];
  lKnee: [number, number];
  lAnkle: [number, number];
  rHip: [number, number];
  rKnee: [number, number];
  rAnkle: [number, number];
}

export interface VariantOpts {
  mirror?: boolean;
  rotate?: number; // degrees (-20..20)
}

const rad = (deg: number) => (deg * Math.PI) / 180;

function rotatePoint(pt: [number, number], cx: number, cy: number, deg: number): [number, number] {
  if (!deg) return pt;
  const r = rad(deg);
  const c = Math.cos(r);
  const s = Math.sin(r);
  const dx = pt[0] - cx;
  const dy = pt[1] - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}

/** Forward kinematics computing 2D mannequin joints inside a 200 × 260 canvas. */
export function poseSkeleton(pose: PoseDef, opts: VariantOpts = {}): Skeleton2D {
  const a = pose.angles;
  const sign = opts.mirror ? -1 : 1;
  const cx = 100;
  const pelvisY = 142 - a.rootY;
  const pelvis: [number, number] = [cx, pelvisY];

  const torsoAngle = rad(a.torsoLean * sign);
  const torsoLen = 48;
  const chest: [number, number] = [
    pelvis[0] + Math.sin(torsoAngle) * torsoLen * 0.62,
    pelvis[1] - Math.cos(torsoAngle) * torsoLen * 0.62,
  ];
  const neck: [number, number] = [
    pelvis[0] + Math.sin(torsoAngle) * torsoLen,
    pelvis[1] - Math.cos(torsoAngle) * torsoLen,
  ];

  const headAngle = rad((a.torsoLean + a.neck) * sign);
  const head: [number, number] = [
    neck[0] + Math.sin(headAngle) * 20,
    neck[1] - Math.cos(headAngle) * 20,
  ];

  // Shoulder & hip breadth perpendicular to torso
  const px = Math.cos(torsoAngle);
  const py = Math.sin(torsoAngle);
  const shHalf = 15;
  const hipHalf = 10;

  const lShoulder: [number, number] = [neck[0] - px * shHalf * sign, neck[1] - py * shHalf * sign];
  const rShoulder: [number, number] = [neck[0] + px * shHalf * sign, neck[1] + py * shHalf * sign];
  const lHip: [number, number] = [pelvis[0] - px * hipHalf * sign, pelvis[1] - py * hipHalf * sign];
  const rHip: [number, number] = [pelvis[0] + px * hipHalf * sign, pelvis[1] + py * hipHalf * sign];

  const limb = (
    origin: [number, number],
    a1Deg: number,
    a2Deg: number,
    len1: number,
    len2: number,
  ): [[number, number], [number, number]] => {
    const r1 = rad(a1Deg * sign);
    const mid: [number, number] = [origin[0] + Math.sin(r1) * len1, origin[1] + Math.cos(r1) * len1];
    const r2 = rad((a1Deg + a2Deg) * sign);
    const end: [number, number] = [mid[0] + Math.sin(r2) * len2, mid[1] + Math.cos(r2) * len2];
    return [mid, end];
  };

  const [lElbow, lWrist] = limb(lShoulder, a.lShoulder, a.lElbow, 28, 26);
  const [rElbow, rWrist] = limb(rShoulder, a.rShoulder, a.rElbow, 28, 26);
  const [lKnee, lAnkle] = limb(lHip, a.lHip, a.lKnee, 39, 38);
  const [rKnee, rAnkle] = limb(rHip, a.rHip, a.rKnee, 39, 38);

  const raw: Skeleton2D = {
    head,
    neck,
    chest,
    pelvis,
    lShoulder,
    lElbow,
    lWrist,
    rShoulder,
    rElbow,
    rWrist,
    lHip,
    lKnee,
    lAnkle,
    rHip,
    rKnee,
    rAnkle,
  };

  const rot = opts.rotate ?? 0;
  if (!rot) return raw;
  const rotated = {} as Skeleton2D;
  for (const k of Object.keys(raw) as (keyof Skeleton2D)[]) {
    rotated[k] = rotatePoint(raw[k], cx, 130, rot);
  }
  return rotated;
}

/**
 * Computes a smooth Line of Action curve (`[x, y][]`) running from the head through the torso
 * down to the primary weight-bearing or leading foot.
 */
export function lineOfAction(pose: PoseDef, opts: VariantOpts = {}): [number, number][] {
  const sk = poseSkeleton(pose, opts);
  // Pick the lower / more extended ankle to anchor the sweep
  const foot = sk.lAnkle[1] >= sk.rAnkle[1] ? sk.lAnkle : sk.rAnkle;
  const knee = sk.lAnkle[1] >= sk.rAnkle[1] ? sk.lKnee : sk.rKnee;
  const ctrl: [number, number][] = [sk.head, sk.chest, sk.pelvis, knee, foot];

  // Sample smooth Catmull-Rom / quadratic-averaged curve
  const pts: [number, number][] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (ctrl.length - 1);
    const idx = Math.min(ctrl.length - 2, Math.floor(t));
    const u = t - idx;
    const p0 = ctrl[Math.max(0, idx - 1)];
    const p1 = ctrl[idx];
    const p2 = ctrl[idx + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, idx + 2)];
    const u2 = u * u;
    const u3 = u2 * u;
    const x =
      0.5 *
      (2 * p1[0] +
        (-p0[0] + p2[0]) * u +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
    const y =
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * u +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
    pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
  }
  return pts;
}

/** 5 still-life objects as an alternative to figure poses (chair, pitcher, book, plant, shoe). */
export type StillObjectId = 'chair' | 'jug' | 'book' | 'plant' | 'shoe';

export interface StillObjectDef {
  id: StillObjectId;
  name: string;
  en: string;
  tip: string;
}

export const STILL_OBJECTS: readonly StillObjectDef[] = [
  { id: 'chair', name: 'كرسي خشبي', en: 'Chair', tip: 'ابدأ بصندوق المقعد ثم اسحب الخطوط العمودية للأرجل والظهر.' },
  { id: 'jug', name: 'إبريق فخاري', en: 'Pitcher', tip: 'ارسم محور التناظر العمودي أولا ثم ضع الأشكال البيضوية للفوهة والبطن.' },
  { id: 'book', name: 'كتاب مفتوح', en: 'Open Book', tip: 'راقب منحنى الصفحات المتقابل وتوازي حواف الغلاف.' },
  { id: 'plant', name: 'نبات في أصيص', en: 'Potted Plant', tip: 'التقط اتجاه السيقان بخطوط حركة سريعة قبل تفاصيل الأوراق.' },
  { id: 'shoe', name: 'حذاء رياضي', en: 'Sneaker', tip: 'قسّم الشكل إلى وتد النعل وقوس الكعب ومقدمة القدم.' },
] as const;

/** Drawing ink swatches stored as subject-matter data in pure TS. */
export const SKETCH_INKS = [
  { id: 'charcoal', label: 'فحمي', hex: '#1f2937' },
  { id: 'sepia', label: 'بني حبري', hex: '#5c3a21' },
  { id: 'cobalt', label: 'أزرق رسم', hex: '#1d4ed8' },
  { id: 'sanguine', label: 'طباشير أحمر', hex: '#9f2b2b' },
] as const;

export type WarmupKind = 'lines' | 'ellipses' | 'parallel' | 'circles' | 'waves';

export interface WarmupDef {
  id: WarmupKind;
  name: string;
  en: string;
  instruction: string;
}

export const WARMUPS: readonly WarmupDef[] = [
  {
    id: 'lines',
    name: 'خطوط بين النقاط',
    en: 'Ghosting Lines',
    instruction: 'ارسم خطوطا مستقيمة بحركة واحدة واثقة من الكتف بين أزواج النقاط.',
  },
  {
    id: 'ellipses',
    name: 'أشكال بيضوية داخل إطار',
    en: 'Ellipses in Planes',
    instruction: 'املأ المستطيلات بأشكال بيضوية سلسة تلامس الأضلاع الأربعة.',
  },
  {
    id: 'parallel',
    name: 'خطوط متوازية',
    en: 'Parallel Hatching',
    instruction: 'ارسم 5 خطوط متوازية بزاوية متقاربة ومسافات متناسقة.',
  },
  {
    id: 'circles',
    name: 'دوائر حرة',
    en: 'Freehand Circles',
    instruction: 'ارسم دوائر متناسقة بحركة مستمرة وأغلق نهايتها قرب البداية.',
  },
  {
    id: 'waves',
    name: 'موجات الضغط',
    en: 'Pressure Waves',
    instruction: 'ارسم خطوطا متموجة وغيّر ضغط القلم أو سرعة السحب بين خفيف وقوي.',
  },
] as const;

/** Evaluates warm-up strokes for motor control and returns a gentle, encouraging Arabic message. */
export function scoreWarmup(
  kind: WarmupKind,
  strokes: readonly Stroke[],
  w: number,
  h: number,
): { score: number; message: string } {
  const valid = strokes.filter((s) => s.tool !== 'eraser' && s.points.length >= 3);
  if (valid.length === 0) {
    return { score: 0, message: 'ارسم بضعة خطوط أولا ثم اضغط «قيّم التمرين».' };
  }

  let raw = 70;
  if (kind === 'lines') {
    let sum = 0;
    for (const st of valid) {
      const a = st.points[0];
      const b = st.points[st.points.length - 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 20) continue;
      let devSum = 0;
      for (const p of st.points) {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
        devSum += d;
      }
      const meanDev = devSum / st.points.length;
      sum += clamp(100 - (meanDev / (len * 0.08)) * 60, 35, 100);
    }
    raw = sum / valid.length;
  } else if (kind === 'parallel') {
    const angles = valid.map((st) => {
      const a = st.points[0];
      const b = st.points[st.points.length - 1];
      let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      if (ang < 0) ang += 180;
      return ang;
    });
    const mean = angles.reduce((a, b) => a + b, 0) / angles.length;
    const spread = angles.reduce((s, a) => s + Math.abs(a - mean), 0) / angles.length;
    const countBonus = Math.min(1, valid.length / 4);
    raw = clamp((100 - spread * 4.5) * (0.65 + 0.35 * countBonus), 35, 100);
  } else if (kind === 'circles' || kind === 'ellipses') {
    let sum = 0;
    for (const st of valid) {
      const xs = st.points.map((p) => p[0]);
      const ys = st.points.map((p) => p[1]);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const rx = Math.max(8, (maxX - minX) / 2);
      const ry = Math.max(8, (maxY - minY) / 2);
      let err = 0;
      for (const p of st.points) {
        const normR = Math.hypot((p[0] - cx) / rx, (p[1] - cy) / ry);
        err += Math.abs(normR - 1);
      }
      const meanErr = err / st.points.length;
      const aspectPen = kind === 'circles' ? Math.abs(rx - ry) / Math.max(rx, ry) * 35 : 0;
      const closeGap =
        Math.hypot(
          st.points[0][0] - st.points[st.points.length - 1][0],
          st.points[0][1] - st.points[st.points.length - 1][1],
        ) / Math.max(rx, ry);
      sum += clamp(100 - meanErr * 120 - aspectPen - closeGap * 16, 35, 100);
    }
    raw = sum / valid.length;
  } else {
    // waves: reward smooth horizontal flow + vertical undulation
    let sum = 0;
    for (const st of valid) {
      const xs = st.points.map((p) => p[0]);
      const ys = st.points.map((p) => p[1]);
      const spanX = Math.max(...xs) - Math.min(...xs);
      const spanY = Math.max(...ys) - Math.min(...ys);
      const ps = st.points.map((p) => p[2]);
      const pSpan = Math.max(...ps) - Math.min(...ps);
      const flow = clamp((spanX / Math.max(120, w * 0.4)) * 45, 10, 45);
      const wave = clamp((spanY / Math.max(24, h * 0.12)) * 35, 10, 35);
      const press = pSpan > 0.08 ? 20 : 12;
      sum += clamp(flow + wave + press, 40, 100);
    }
    raw = sum / valid.length;
  }

  const score = Math.round(clamp(raw, 0, 100));
  if (score >= 86) {
    return { score, message: 'تحكم سلس وواثق! يدك دافئة وجاهزة للرسم السريع.' };
  }
  if (score >= 70) {
    return { score, message: 'إيقاع جيد وثبات واضح. جرّب إرخاء معصمك قليلا لتحسين السلاسة.' };
  }
  return {
    score,
    message: 'بداية طيبة! حرّك الذراع من الكتف بدل الأصابع وستلاحظ تحسنا سريعا في التمرين القادم.',
  };
}
