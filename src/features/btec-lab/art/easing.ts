/**
 * Pure animation mathematics: cubic-bezier solver, damped spring physics, bouncing ball physics,
 * frame spacing, articulated walk cycle, area-preserving squash & stretch, 12 principles data,
 * and mini-timeline interpolation. No React, no `@/` imports.
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface SpringParams {
  stiffness: number;
  damping: number;
  mass: number;
}

export type WalkMood = 'normal' | 'happy' | 'tired' | 'sneaky';

export interface WalkParams {
  stepLength?: number;
  bounce?: number;
  lean?: number;
  mood?: WalkMood;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface WalkJoints {
  pelvis: Vec2;
  chest: Vec2;
  head: Vec2;
  shoulderL: Vec2;
  elbowL: Vec2;
  handL: Vec2;
  shoulderR: Vec2;
  elbowR: Vec2;
  handR: Vec2;
  hipL: Vec2;
  kneeL: Vec2;
  ankleL: Vec2;
  footL: Vec2;
  hipR: Vec2;
  kneeR: Vec2;
  ankleR: Vec2;
  footR: Vec2;
}

/**
 * Accurately solves CSS cubic-bezier(x1, y1, x2, y2) for y at progress t in [0, 1].
 * Uses Newton-Raphson with bisection fallback to guarantee < 1e-6 error.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const px1 = clamp(x1, 0, 1);
  const px2 = clamp(x2, 0, 1);

  const cx = 3 * px1;
  const bx = 3 * (px2 - px1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  const solveU = (x: number): number => {
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(u) - x;
      if (Math.abs(err) < 1e-7) return u;
      const d = sampleDX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0;
    let hi = 1;
    u = clamp(x, 0, 1);
    for (let i = 0; i < 24; i++) {
      const xEst = sampleX(u);
      if (Math.abs(xEst - x) < 1e-7) return u;
      if (xEst < x) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
    return u;
  };

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (px1 === y1 && px2 === y2) return t;
    return sampleY(solveU(t));
  };
}

/**
 * Analytical damped harmonic oscillator moving from 0 to 1 for time t >= 0 (seconds).
 */
export function spring({ stiffness, damping, mass }: SpringParams): (t: number) => number {
  const k = Math.max(1, stiffness);
  const m = Math.max(0.05, mass);
  const c = Math.max(0.01, damping);
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  return (t: number): number => {
    if (t <= 0) return 0;
    if (zeta < 1 - 1e-6) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * w0 * t);
      return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    }
    if (Math.abs(zeta - 1) <= 1e-6) {
      const decay = Math.exp(-w0 * t);
      return 1 - decay * (1 + w0 * t);
    }
    const root = Math.sqrt(zeta * zeta - 1);
    const r1 = -w0 * (zeta - root);
    const r2 = -w0 * (zeta + root);
    return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
  };
}

const GRAVITY = 9.81;

export interface BounceSample {
  y: number;
  vy: number;
  impact: boolean;
  bounceIndex: number;
}

/** Total settling time in seconds for a bouncing ball dropped from `height` (m). */
export function bounceDuration(height = 1, restitution = 0.72): number {
  const h = Math.max(0.05, height);
  const e = clamp(restitution, 0.05, 0.94);
  const t0 = Math.sqrt((2 * h) / GRAVITY);
  return t0 * ((1 + e) / (1 - e));
}

/** Physically based bounce kinematics at time t (seconds). */
export function bounceState(t: number, height = 1, restitution = 0.72): BounceSample {
  const h = Math.max(0.05, height);
  const e = clamp(restitution, 0.02, 0.95);
  if (t <= 0) return { y: h, vy: 0, impact: false, bounceIndex: 0 };

  const t0 = Math.sqrt((2 * h) / GRAVITY);
  const v0 = GRAVITY * t0;

  if (t < t0) {
    const y = Math.max(0, h - 0.5 * GRAVITY * t * t);
    const vy = -GRAVITY * t;
    return { y, vy, impact: t0 - t < 0.025, bounceIndex: 0 };
  }

  let elapsed = t - t0;
  let vn = v0 * e;
  let idx = 1;

  for (let i = 0; i < 40; i++) {
    const dur = (2 * vn) / GRAVITY;
    if (dur < 0.015) return { y: 0, vy: 0, impact: false, bounceIndex: idx };
    if (elapsed <= dur) {
      const y = Math.max(0, vn * elapsed - 0.5 * GRAVITY * elapsed * elapsed);
      const vy = vn - GRAVITY * elapsed;
      const impact = elapsed < 0.025 || dur - elapsed < 0.025;
      return { y, vy, impact, bounceIndex: idx };
    }
    elapsed -= dur;
    vn *= e;
    idx++;
  }
  return { y: 0, vy: 0, impact: false, bounceIndex: idx };
}

/** Physically based height y >= 0 at time t (seconds) when dropped from `height` with `restitution`. */
export function bounce(t: number, height = 1, restitution = 0.72): number {
  return bounceState(t, height, restitution).y;
}

/** Samples an easing function across `frames` evenly spaced time steps in [0, 1]. */
export function spacing(ease: (t: number) => number, frames: number): number[] {
  const n = Math.max(2, Math.round(frames));
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    out.push(ease(i / (n - 1)));
  }
  return out;
}

/**
 * Area-preserving squash and stretch scale factors (sx * sy === 1).
 * Positive velocity stretches along Y (in-flight motion); negative velocity squashes along Y (ground impact).
 */
export function squash(velocity: number, amount = 0.35): { sx: number; sy: number } {
  const a = Math.max(0, amount);
  if (!Number.isFinite(velocity) || a === 0 || velocity === 0) {
    return { sx: 1, sy: 1 };
  }
  const factor = 1 + Math.tanh(Math.abs(velocity) * 0.2) * Math.min(1.5, a);
  if (velocity > 0) {
    const sy = factor;
    return { sx: 1 / sy, sy };
  }
  const sy = 1 / factor;
  return { sx: 1 / sy, sy };
}

/** Two-bone 2D IK helper (bendDir = 1 for knee forward, -1 for elbow back). */
function solve2Bone(root: Vec2, target: Vec2, l1: number, l2: number, bendDir: 1 | -1): Vec2 {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const dist = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const baseA = Math.atan2(dy, dx);
  const offset = Math.acos(cosA) * bendDir;
  return {
    x: root.x + Math.cos(baseA + offset) * l1,
    y: root.y + Math.sin(baseA + offset) * l1,
  };
}

/**
 * Articulated side-view walk cycle in a 220×220 coordinate space (ground at y = 192, facing right).
 * `phase` wraps in [0, 1).
 */
export function walkCycle(phase: number, params: WalkParams = {}): WalkJoints {
  const p = ((phase % 1) + 1) % 1;
  const mood: WalkMood = params.mood ?? 'normal';

  const moodMult =
    mood === 'happy'
      ? { stride: 1.08, bounce: 1.45, lean: -0.04, crouch: 0, arm: 1.3 }
      : mood === 'tired'
        ? { stride: 0.72, bounce: 0.45, lean: 0.16, crouch: 8, arm: 0.5 }
        : mood === 'sneaky'
          ? { stride: 0.9, bounce: 0.55, lean: 0.24, crouch: 22, arm: 0.6 }
          : { stride: 1, bounce: 1, lean: 0.06, crouch: 0, arm: 1 };

  const stepLength = clamp(params.stepLength ?? 42, 16, 68) * moodMult.stride;
  const bounceAmp = clamp(params.bounce ?? 9, 0, 22) * moodMult.bounce;
  const leanRad = clamp((params.lean ?? 6) * (Math.PI / 180) + moodMult.lean, -0.35, 0.55);

  const groundY = 192;
  const cx = 110;
  // Pelvis bobs twice per full cycle: lowest on Down (0.125, 0.625), highest on Up (0.375, 0.875)
  const bob = -Math.sin(p * Math.PI * 4) * bounceAmp;
  const pelvisY = 116 + moodMult.crouch + bob;
  const pelvis: Vec2 = { x: cx, y: pelvisY };

  const torsoLen = 46;
  const chest: Vec2 = {
    x: pelvis.x + Math.sin(leanRad) * torsoLen,
    y: pelvis.y - Math.cos(leanRad) * torsoLen,
  };

  const headNod = Math.sin(p * Math.PI * 4 - 0.6) * 2.5;
  const head: Vec2 = {
    x: chest.x + Math.sin(leanRad * 0.7) * 20,
    y: chest.y - 20 + headNod,
  };

  const legLen1 = 39;
  const legLen2 = 38;
  const armLen1 = 27;
  const armLen2 = 25;

  const legAt = (legPhase: number) => {
    const lp = ((legPhase % 1) + 1) % 1;
    // Contact (0) -> Stance back (0.5) -> Swing forward (0.5..1)
    let fx: number;
    let fy: number;
    let toeLift = 0;
    if (lp < 0.5) {
      const s = lp / 0.5;
      fx = cx + stepLength * (1 - 2 * s);
      fy = groundY;
      toeLift = lp < 0.08 ? -4 : lp > 0.42 ? 3 : 0;
    } else {
      const s = (lp - 0.5) / 0.5;
      fx = cx + stepLength * (-1 + 2 * s);
      const lift = Math.sin(s * Math.PI) * (mood === 'sneaky' ? 24 : 16);
      fy = groundY - lift;
      toeLift = Math.sin(s * Math.PI) * 5;
    }
    const hip: Vec2 = { x: pelvis.x, y: pelvis.y };
    const ankle: Vec2 = { x: fx, y: fy };
    // Knee bends forward (+x), which is bendDir = -1 in screen Y-down coords when going down
    const knee = solve2Bone(hip, ankle, legLen1, legLen2, -1);
    const foot: Vec2 = { x: ankle.x + 14, y: Math.min(groundY, ankle.y + toeLift) };
    return { hip, knee, ankle, foot };
  };

  const armAt = (armPhase: number) => {
    const swing = Math.cos(armPhase * Math.PI * 2) * (0.55 * moodMult.arm);
    const shoulder: Vec2 = { x: chest.x, y: chest.y + 4 };
    const elbow: Vec2 = {
      x: shoulder.x + Math.sin(swing) * armLen1,
      y: shoulder.y + Math.cos(swing) * armLen1,
    };
    const forearmAngle = swing + (mood === 'sneaky' ? 0.95 : 0.42 + Math.max(0, swing) * 0.45);
    const hand: Vec2 = {
      x: elbow.x + Math.sin(forearmAngle) * armLen2,
      y: elbow.y + Math.cos(forearmAngle) * armLen2,
    };
    return { shoulder, elbow, hand };
  };

  const legR = legAt(p);
  const legL = legAt(p + 0.5);
  // Arms swing opposite to legs
  const armR = armAt(p + 0.5);
  const armL = armAt(p);

  return {
    pelvis,
    chest,
    head,
    shoulderL: armL.shoulder,
    elbowL: armL.elbow,
    handL: armL.hand,
    shoulderR: armR.shoulder,
    elbowR: armR.elbow,
    handR: armR.hand,
    hipL: legL.hip,
    kneeL: legL.knee,
    ankleL: legL.ankle,
    footL: legL.foot,
    hipR: legR.hip,
    kneeR: legR.knee,
    ankleR: legR.ankle,
    footR: legR.foot,
  };
}

export const WALK_KEY_POSES: { phase: number; name: string; en: string }[] = [
  { phase: 0.0, name: '1. تماس (يمين)', en: 'Contact R' },
  { phase: 0.125, name: '2. هبوط (يمين)', en: 'Down R' },
  { phase: 0.25, name: '3. مرور (يمين)', en: 'Passing R' },
  { phase: 0.375, name: '4. ارتفاع (يمين)', en: 'Up R' },
  { phase: 0.5, name: '5. تماس (يسار)', en: 'Contact L' },
  { phase: 0.625, name: '6. هبوط (يسار)', en: 'Down L' },
  { phase: 0.75, name: '7. مرور (يسار)', en: 'Passing L' },
  { phase: 0.875, name: '8. ارتفاع (يسار)', en: 'Up L' },
];

/* ---------- 12 Principles of Animation ---------- */

export type PrincipleId =
  | 'squash-stretch'
  | 'anticipation'
  | 'staging'
  | 'straight-pose'
  | 'follow-through'
  | 'slow-in-out'
  | 'arcs'
  | 'secondary-action'
  | 'timing'
  | 'exaggeration'
  | 'solid-drawing'
  | 'appeal';

export interface PrincipleInfo {
  id: PrincipleId;
  name: string;
  en: string;
  summary: string;
  controlLabel: string;
  controlMin: number;
  controlMax: number;
  controlDefault: number;
  control2Label?: string;
  control2Min?: number;
  control2Max?: number;
  control2Default?: number;
  withoutNote: string;
  withNote: string;
}

export const TWELVE_PRINCIPLES: PrincipleInfo[] = [
  {
    id: 'squash-stretch',
    name: 'السحق والتمدد',
    en: 'Squash and Stretch',
    summary: 'إظهار الوزن والمرونة بتمدد الشكل عند التسارع وانضغاطه عند الاصطدام مع بقاء المساحة ثابتة.',
    controlLabel: 'مقدار المرونة',
    controlMin: 0.1,
    controlMax: 0.9,
    controlDefault: 0.5,
    withoutNote: 'كرة صلبة لا يتغير شكلها فتبدو بلا وزن أو حياة.',
    withNote: 'المساحة ثابتة (sx × sy = 1) لكن التغير الشكلي ينقل الإحساس بالسرعة والارتطام.',
  },
  {
    id: 'anticipation',
    name: 'الاستباق',
    en: 'Anticipation',
    summary: 'حركة تحضيرية صغيرة في الاتجاه المعاكس تهيّئ المشاهد للحركة الرئيسة.',
    controlLabel: 'قوة الانحناء التحضيري',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.7,
    withoutNote: 'يقفز الشكل فجأة دون تمهيد فيشعر المشاهد بالارتباك.',
    withNote: 'الانضغاط للأسفل قبل القفزة يجعل الانطلاق مفهوما وأقوى أثرا.',
  },
  {
    id: 'staging',
    name: 'التقديم المسرحي',
    en: 'Staging',
    summary: 'توجيه عين المشاهد إلى الحدث الأهم عبر التكوين والضوء والفراغ والتباين.',
    controlLabel: 'قوة التركيز البصري',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.8,
    withoutNote: 'العناصر متشابهة الحجم والسطوع فتتشتت العين بينها.',
    withNote: 'عزل العنصر الرئيس بالتباين والموقع يجعله يُقرأ في لمحة.',
  },
  {
    id: 'straight-pose',
    name: 'الإطار تلو الإطار أو من وضعية إلى وضعية',
    en: 'Straight Ahead & Pose to Pose',
    summary: 'الفرق بين الرسم المتتابع العفوي والتخطيط بوضعيات مفتاحية رئيسة ثم ملء ما بينها.',
    controlLabel: 'عدد الوضعيات المفتاحية',
    controlMin: 3,
    controlMax: 7,
    controlDefault: 4,
    withoutNote: 'الإطار تلو الإطار (Straight Ahead): حيوي ومناسب للنار والدخان لكن يصعب ضبط التوقيت النهائي.',
    withNote: 'من وضعية إلى وضعية (Pose to Pose): وضعيات رئيسة محكمة تضمن الدقة والسيطرة على التوقيت.',
  },
  {
    id: 'follow-through',
    name: 'المتابعة والتداخل',
    en: 'Follow Through & Overlapping Action',
    summary: 'الأجزاء المرنة (كالذيل أو الوشاح أو الشعر) تستمر بالحركة قليلا بعد توقف الجسم الرئيس.',
    controlLabel: 'تأخر الأجزاء المرنة',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.65,
    withoutNote: 'يتوقف الجسم وذيله في اللحظة نفسها فيبدو كقطعة بلاستيك جامدة.',
    withNote: 'الذيل يتأخر في الانطلاق ويتجاوز نقطة التوقف قبل أن يستقر.',
  },
  {
    id: 'slow-in-out',
    name: 'البدء والانتهاء المتدرج',
    en: 'Slow In and Slow Out',
    summary: 'الأجسام تبدأ ببطء وتتسارع في الوسط ثم تبطئ قبل التوقف، بتقارب الإطارات عند الطرفين.',
    controlLabel: 'شدة التدرج',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.8,
    withoutNote: 'سرعة ثابتة خطية تبدو آلية وغير طبيعية.',
    withNote: 'تركيز الإطارات عند البداية والنهاية يمنح الحركة سلاسة طبيعية.',
  },
  {
    id: 'arcs',
    name: 'الأقواس',
    en: 'Arcs',
    summary: 'معظم الحركات الطبيعية في الكائنات والأجسام تتبع مسارات منحنية لا خطوطا مستقيمة.',
    controlLabel: 'ارتفاع القوس',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.75,
    withoutNote: 'حركة في خط مستقيم ميكانيكي جامد.',
    withNote: 'المسار المقوّس يطابق حركة المفاصل والجاذبية الطبيعية.',
  },
  {
    id: 'secondary-action',
    name: 'الحركة الثانوية',
    en: 'Secondary Action',
    summary: 'حركة مساندة صغيرة تدعم الفكرة الرئيسة وتغني الشخصية دون أن تسرق الانتباه.',
    controlLabel: 'حيوية الحركة الثانوية',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.75,
    withoutNote: 'حركة أساسية وحدها تؤدي المعنى بشكل جاف.',
    withNote: 'اهتزاز القبعة أو حركة اليد المساندة تضيف شخصية وعمقا.',
  },
  {
    id: 'timing',
    name: 'التوقيت',
    en: 'Timing',
    summary: 'عدد الإطارات المخصصة للحركة يحدد الإحساس بالوزن والسرعة والشعور.',
    controlLabel: 'عدد الإطارات للحركة',
    controlMin: 6,
    controlMax: 36,
    controlDefault: 18,
    withoutNote: 'إطارات قليلة جدا تجعل الحركة سريعة وخفيفة كالرمش أو الضربة.',
    withNote: 'إطارات أكثر تجعل الجسم يبدو ثقيلا أو متأنيا.',
  },
  {
    id: 'exaggeration',
    name: 'المبالغة',
    en: 'Exaggeration',
    summary: 'تضخيم الوضعية أو التعبير بقدر مدروس لجعل الفكرة أوضح وأكثر إقناعا.',
    controlLabel: 'درجة المبالغة',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.7,
    withoutNote: 'حركة واقعية حرفية قد تبدو باهتة ومملة على الشاشة.',
    withNote: 'المبالغة المدروسة توصل الانفعال والقوة بوضوح أكبر.',
  },
  {
    id: 'solid-drawing',
    name: 'متانة الرسم',
    en: 'Solid Drawing',
    summary: 'تمثيل الحجم والوزن والعمق ثلاثي الأبعاد للشكل من زوايا متعددة دون تسطيح.',
    controlLabel: 'زاوية الدوران',
    controlMin: 0,
    controlMax: 360,
    controlDefault: 35,
    withoutNote: 'مربع مسطح ثنائي الأبعاد بلا حجم أو منظور.',
    withNote: 'مكعب متين بوجوه وظلال تحافظ على أبعاده أثناء الدوران.',
  },
  {
    id: 'appeal',
    name: 'الجاذبية',
    en: 'Appeal',
    summary: 'تصميم واضح ومميز بأشكال ونسب متباينة يجذب انتباه المشاهد ويسهل تذكره.',
    controlLabel: 'تباين النسب والشكل',
    controlMin: 0.2,
    controlMax: 1,
    controlDefault: 0.75,
    withoutNote: 'أشكال متماثلة ورتيبة يصعب تذكرها أو التعاطف معها.',
    withNote: 'تباين واضح بين الكبير والصغير مع خطوط انسيابية يصنع شخصية محبوبة.',
  },
];

export interface PrincipleQuizItem {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export const ANIMATION_QUIZ: PrincipleQuizItem[] = [
  {
    id: 'anim-q-squash',
    question: 'عند تطبيق مبدأ «السحق والتمدد» (Squash & Stretch) على كرة، ما القاعدة الأساسية التي يجب الحفاظ عليها؟',
    options: [
      'بقاء حجم الكرة أو مساحتها ثابتا تقريبا أثناء التمدد والانضغاط',
      'تكبير الكرة باستمرار في كل ارتداد',
      'تغيير لون الكرة عند الاصطدام فقط',
    ],
    correct: 0,
    explanation: 'إذا تغير الحجم أو المساحة يبدو الجسم كأنه ينتفخ أو يتقلص بدل أن يكون مرنا.',
  },
  {
    id: 'anim-q-anticipation',
    question: 'قبل أن يقفز لاعب للأعلى ينحني قليلا للأسفل. أي مبدأ يفسر هذه الحركة؟',
    options: ['الاستباق (Anticipation)', 'التقديم المسرحي (Staging)', 'متانة الرسم (Solid Drawing)'],
    correct: 0,
    explanation: 'الاستباق حركة تحضيرية قصيرة تخبر المشاهد بما سيحدث تاليا.',
  },
  {
    id: 'anim-q-slow',
    question: 'في رسم تباعد الإطارات (Spacing Chart)، أين تتقارب النقاط عند استخدام «البدء والانتهاء المتدرج»؟',
    options: [
      'عند البداية والنهاية، وتتباعد في المنتصف',
      'في المنتصف فقط، وتتباعد عند الطرفين',
      'تكون المسافات متساوية تماما في كل المسار',
    ],
    correct: 0,
    explanation: 'تقارب النقاط يعني حركة أبطأ، وتباعدها يعني سرعة أكبر في منتصف المسار.',
  },
  {
    id: 'anim-q-follow',
    question: 'عندما تتوقف شخصية راكضة فجأة ويستمر وشاحها بالحركة للأمام لحظة ثم يرتد، فهذا مثال على:',
    options: [
      'المتابعة والتداخل (Follow Through & Overlapping Action)',
      'الأقواس (Arcs)',
      'الجاذبية (Appeal)',
    ],
    correct: 0,
    explanation: 'الأجزاء المرنة ذات الكتلة الأقل تستجيب متأخرة وتستمر قليلا بسبب القصور الذاتي.',
  },
];

/* ---------- Mini Timeline Model ---------- */

export type ShapeKind = 'circle' | 'square' | 'triangle';

export interface TimelineKeyframe {
  /** Frame index 0..24 */
  frame: number;
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  rotation: number; // deg
  scale: number; // 0.3..2
  opacity: number; // 0.1..1
}

export interface TimelineTrack {
  id: string;
  name: string;
  shape: ShapeKind;
  color: string;
  keyframes: TimelineKeyframe[];
}

export interface AnimationProject {
  totalFrames: number;
  fps: 12 | 24 | 25 | 30;
  tracks: TimelineTrack[];
}

export const DEFAULT_TIMELINE: AnimationProject = {
  totalFrames: 24,
  fps: 24,
  tracks: [
    {
      id: 't1',
      name: 'الدائرة',
      shape: 'circle',
      color: '#3b5dc9',
      keyframes: [
        { frame: 0, x: 14, y: 72, rotation: 0, scale: 1, opacity: 1 },
        { frame: 12, x: 50, y: 24, rotation: 180, scale: 1.2, opacity: 1 },
        { frame: 24, x: 86, y: 72, rotation: 360, scale: 1, opacity: 1 },
      ],
    },
    {
      id: 't2',
      name: 'المربع',
      shape: 'square',
      color: '#ef7d57',
      keyframes: [
        { frame: 0, x: 84, y: 30, rotation: 0, scale: 0.9, opacity: 0.9 },
        { frame: 12, x: 50, y: 74, rotation: 90, scale: 1.1, opacity: 1 },
        { frame: 24, x: 16, y: 30, rotation: 180, scale: 0.9, opacity: 0.9 },
      ],
    },
    {
      id: 't3',
      name: 'المثلث',
      shape: 'triangle',
      color: '#38b764',
      keyframes: [
        { frame: 0, x: 50, y: 82, rotation: 0, scale: 0.8, opacity: 0.5 },
        { frame: 12, x: 50, y: 46, rotation: 0, scale: 1.25, opacity: 1 },
        { frame: 24, x: 50, y: 82, rotation: 0, scale: 0.8, opacity: 0.5 },
      ],
    },
  ],
};

/** Evaluates a track's transform at any fractional frame using smoothstep easing between sorted keyframes. */
export function evalTrack(track: TimelineTrack, frame: number): Omit<TimelineKeyframe, 'frame'> {
  const kfs = [...track.keyframes].sort((a, b) => a.frame - b.frame);
  if (kfs.length === 0) return { x: 50, y: 50, rotation: 0, scale: 1, opacity: 1 };
  if (frame <= kfs[0].frame) return { x: kfs[0].x, y: kfs[0].y, rotation: kfs[0].rotation, scale: kfs[0].scale, opacity: kfs[0].opacity };
  const last = kfs[kfs.length - 1];
  if (frame >= last.frame) return { x: last.x, y: last.y, rotation: last.rotation, scale: last.scale, opacity: last.opacity };

  const ease = cubicBezier(0.42, 0, 0.58, 1);
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1e-6, b.frame - a.frame);
      const t = ease((frame - a.frame) / span);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        rotation: a.rotation + (b.rotation - a.rotation) * t,
        scale: a.scale + (b.scale - a.scale) * t,
        opacity: a.opacity + (b.opacity - a.opacity) * t,
      };
    }
  }
  return { x: last.x, y: last.y, rotation: last.rotation, scale: last.scale, opacity: last.opacity };
}

export function parseAnimationProject(raw: unknown): AnimationProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const fps = o.fps === 12 || o.fps === 24 || o.fps === 25 || o.fps === 30 ? o.fps : 24;
  const totalFrames = typeof o.totalFrames === 'number' && Number.isFinite(o.totalFrames) ? clamp(Math.round(o.totalFrames), 8, 60) : 24;
  if (!Array.isArray(o.tracks) || o.tracks.length < 1 || o.tracks.length > 6) return null;
  const tracks: TimelineTrack[] = [];
  for (const item of o.tracks) {
    if (!item || typeof item !== 'object') return null;
    const tr = item as Record<string, unknown>;
    const shape = tr.shape === 'circle' || tr.shape === 'square' || tr.shape === 'triangle' ? tr.shape : 'circle';
    const color = typeof tr.color === 'string' && /^#[0-9a-f]{6}$/i.test(tr.color) ? tr.color : '#3b5dc9';
    if (!Array.isArray(tr.keyframes) || tr.keyframes.length < 1) return null;
    const kfs: TimelineKeyframe[] = [];
    for (const k of tr.keyframes) {
      if (!k || typeof k !== 'object') continue;
      const kf = k as Record<string, unknown>;
      const num = (v: unknown, def: number, lo: number, hi: number) =>
        typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def;
      kfs.push({
        frame: Math.round(num(kf.frame, 0, 0, totalFrames)),
        x: num(kf.x, 50, 0, 100),
        y: num(kf.y, 50, 0, 100),
        rotation: num(kf.rotation, 0, -720, 720),
        scale: num(kf.scale, 1, 0.2, 2.5),
        opacity: num(kf.opacity, 1, 0.05, 1),
      });
    }
    if (kfs.length === 0) return null;
    tracks.push({
      id: typeof tr.id === 'string' && tr.id ? tr.id : `t-${tracks.length + 1}`,
      name: typeof tr.name === 'string' && tr.name ? tr.name.slice(0, 24) : `شكل ${tracks.length + 1}`,
      shape,
      color,
      keyframes: kfs,
    });
  }
  return { totalFrames, fps, tracks };
}
