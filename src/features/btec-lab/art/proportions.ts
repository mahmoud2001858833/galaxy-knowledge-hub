/**
 * Pure artistic proportion guides (face, expressions, body canons, pose forward kinematics,
 * 5-step hand construction, and 10-question quiz) for ProportionsLab.
 * No React, no DOM, no @/ imports.
 * All proportions are teaching guides; real human bodies and faces vary naturally.
 */

export type Vec2 = [number, number];
export type AgeGroup = 'child' | 'teen' | 'adult';
export type BodyAgePreset = 'toddler' | 'child7' | 'teen' | 'adult' | 'ideal';
export type FaceView = 'front' | 'threeQuarter' | 'side';
export type BodyBuild = 'slim' | 'average' | 'broad';
export type ExpressionId =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'surprised'
  | 'angry'
  | 'fear'
  | 'focused'
  | 'calm';

export interface FaceSliders {
  faceWidth?: number;   // 0.8 to 1.2 (default 1)
  jawWidth?: number;    // 0.75 to 1.2 (default 1)
  eyeSize?: number;     // 0.75 to 1.3 (default 1)
  eyeSpacing?: number;  // 0.85 to 1.2 (default 1)
  noseLength?: number;  // 0.8 to 1.2 (default 1)
  mouthWidth?: number;  // 0.75 to 1.25 (default 1)
  browHeight?: number;  // -1 (low) to +1 (high)
  browTilt?: number;    // -1 (angry inner down) to +1 (sad/worried inner up)
  eyeOpen?: number;     // 0.35 (squint/calm) to 1.35 (wide)
  mouthCurve?: number;  // -1 (frown) to +1 (smile)
  mouthOpen?: number;   // 0 (closed) to 1 (open)
}

export interface ExpressionPreset {
  id: ExpressionId;
  ar: string;
  en: string;
  browHeight: number;
  browTilt: number;
  eyeOpen: number;
  mouthCurve: number;
  mouthOpen: number;
  note: string;
}

export const EXPRESSIONS: ExpressionPreset[] = [
  { id: 'neutral', ar: 'محايد', en: 'Neutral', browHeight: 0, browTilt: 0, eyeOpen: 1, mouthCurve: 0, mouthOpen: 0, note: 'الحاجبان والفم في وضعهما الطبيعي المتوازن.' },
  { id: 'happy', ar: 'سعيد', en: 'Happy', browHeight: 0.25, browTilt: 0.15, eyeOpen: 0.82, mouthCurve: 0.9, mouthOpen: 0.35, note: 'ترتفع زوايا الفم وتضيق العينان قليلا بسبب ارتفاع الخدين.' },
  { id: 'sad', ar: 'حزين', en: 'Sad', browHeight: 0.1, browTilt: 0.85, eyeOpen: 0.78, mouthCurve: -0.75, mouthOpen: 0.05, note: 'يرتفع الطرف الداخلي للحاجبين وتنخفض زوايا الفم.' },
  { id: 'surprised', ar: 'متفاجئ', en: 'Surprised', browHeight: 0.95, browTilt: 0.2, eyeOpen: 1.35, mouthCurve: 0, mouthOpen: 0.88, note: 'يرتفع الحاجبان عاليا وتتسع العينان وينفتح الفم بشكل بيضاوي.' },
  { id: 'angry', ar: 'غاضب', en: 'Angry', browHeight: -0.75, browTilt: -0.9, eyeOpen: 0.75, mouthCurve: -0.55, mouthOpen: 0.22, note: 'يهبط الطرف الداخلي للحاجبين نحو الأنف ويشتد خط الفم.' },
  { id: 'fear', ar: 'خائف', en: 'Fear', browHeight: 0.7, browTilt: 0.75, eyeOpen: 1.3, mouthCurve: -0.45, mouthOpen: 0.6, note: 'حاجبان مرتفعان مائلان للداخل مع عينين واسعتين وفم مشدود.' },
  { id: 'focused', ar: 'مركّز', en: 'Focused', browHeight: -0.35, browTilt: -0.35, eyeOpen: 0.72, mouthCurve: -0.05, mouthOpen: 0, note: 'ينخفض الحاجبان قليلا مع تضييق خفيف في العينين وفم ثابت.' },
  { id: 'calm', ar: 'هادئ', en: 'Calm', browHeight: 0.08, browTilt: 0.05, eyeOpen: 0.62, mouthCurve: 0.32, mouthOpen: 0, note: 'جفون مسترخية وابتسامة خفيفة جدا تعطي هدوءا.' },
];

export interface GuideLine {
  id: string;
  label: string;
  en: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  step: number;
  dashed: boolean;
}

export interface EyeFeature {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  pupilX: number;
  pupilY: number;
  pupilR: number;
  brow: [Vec2, Vec2, Vec2]; // start, control, end
}

export interface EarFeature {
  x: number;
  topY: number;
  botY: number;
  width: number;
  side: 'left' | 'right';
}

export interface FaceFeatures {
  age: AgeGroup;
  view: FaceView;
  headTopY: number;
  chinY: number;
  headLeftX: number;
  headRightX: number;
  centerX: number;
  /** SVG path strings in normalized 0..1 coordinates (multiply by stage size). */
  craniumCx: number;
  craniumCy: number;
  craniumRx: number;
  craniumRy: number;
  headOutlinePoints: Vec2[];
  hairlineY: number;
  browLineY: number;
  eyeLineY: number;
  noseBaseY: number;
  mouthLineY: number;
  eyes: EyeFeature[];
  nosePoints: Vec2[];
  mouthUpper: [Vec2, Vec2, Vec2];
  mouthLower: [Vec2, Vec2, Vec2];
  mouthOpenAmt: number;
  ears: EarFeature[];
  neckPoints: Vec2[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Computes normalized `[0, 1] × [0, 1]` face construction guide lines and simple respectful line features.
 * Guarantees no `null` or `NaN` values for every `(age, view)` combination.
 */
export function faceGuide(
  opts: { age: AgeGroup; view: FaceView } & FaceSliders,
): { lines: GuideLine[]; features: FaceFeatures } {
  const age = opts.age ?? 'adult';
  const view = opts.view ?? 'front';

  const faceWidth = clamp(opts.faceWidth ?? 1, 0.8, 1.2);
  const jawWidth = clamp(opts.jawWidth ?? 1, 0.75, 1.2);
  const eyeSize = clamp(opts.eyeSize ?? 1, 0.75, 1.3);
  const eyeSpacing = clamp(opts.eyeSpacing ?? 1, 0.85, 1.2);
  const noseLength = clamp(opts.noseLength ?? 1, 0.8, 1.2);
  const mouthWidth = clamp(opts.mouthWidth ?? 1, 0.75, 1.25);
  const browHeight = clamp(opts.browHeight ?? 0, -1, 1);
  const browTilt = clamp(opts.browTilt ?? 0, -1, 1);
  const eyeOpen = clamp(opts.eyeOpen ?? 1, 0.35, 1.35);
  const mouthCurve = clamp(opts.mouthCurve ?? 0, -1, 1);
  const mouthOpen = clamp(opts.mouthOpen ?? 0, 0, 1);

  // Vertical teaching ratios inside head height [headTopY..chinY]
  const headTopY = 0.1;
  const chinY = age === 'child' ? 0.84 : age === 'teen' ? 0.87 : 0.9;
  const H = chinY - headTopY;

  // Eye line sits at ~50% for adult, slightly lower for teen (~52%), lower for child (~57%) due to larger cranium
  const eyeFrac = age === 'child' ? 0.57 : age === 'teen' ? 0.525 : 0.5;
  const hairlineFrac = age === 'child' ? 0.2 : 0.16;
  const browFrac = eyeFrac - (age === 'child' ? 0.08 : 0.09);
  const noseBaseFrac = clamp(eyeFrac + (1 - eyeFrac) * 0.5 * noseLength, eyeFrac + 0.16, 0.82);
  const mouthFrac = clamp(noseBaseFrac + (1 - noseBaseFrac) * 0.34, noseBaseFrac + 0.055, 0.91);

  const hairlineY = headTopY + H * hairlineFrac;
  const browLineY = headTopY + H * browFrac;
  const eyeLineY = headTopY + H * eyeFrac;
  const noseBaseY = headTopY + H * noseBaseFrac;
  const mouthLineY = headTopY + H * mouthFrac;

  const halfW = (age === 'child' ? 0.255 : age === 'teen' ? 0.24 : 0.235) * faceWidth;
  const jawW = halfW * (age === 'child' ? 0.76 : age === 'teen' ? 0.74 : 0.78) * jawWidth;

  const centerX = view === 'front' ? 0.5 : view === 'threeQuarter' ? 0.42 : 0.5;
  const craniumCx = view === 'side' ? 0.54 : 0.5;
  const craniumRx = view === 'side' ? halfW * 1.12 : halfW;
  const craniumRy = H * (age === 'child' ? 0.41 : 0.37);
  const craniumCy = headTopY + craniumRy;

  const headLeftX = view === 'side' ? craniumCx - craniumRx : 0.5 - halfW;
  const headRightX = view === 'side' ? craniumCx + craniumRx : 0.5 + halfW;

  const lines: GuideLine[] = [
    { id: 'top', label: 'أعلى الرأس', en: 'Crown', x1: 0.14, y1: headTopY, x2: 0.86, y2: headTopY, step: 1, dashed: true },
    { id: 'chin', label: 'الذقن', en: 'Chin', x1: 0.14, y1: chinY, x2: 0.86, y2: chinY, step: 1, dashed: true },
    { id: 'center', label: 'خط المنتصف', en: 'Center Line', x1: centerX, y1: headTopY - 0.03, x2: centerX, y2: chinY + 0.04, step: 2, dashed: false },
    { id: 'hairline', label: 'خط الشعر', en: 'Hairline', x1: 0.16, y1: hairlineY, x2: 0.84, y2: hairlineY, step: 2, dashed: true },
    { id: 'eyes', label: 'خط العينين', en: 'Eye Line', x1: 0.14, y1: eyeLineY, x2: 0.86, y2: eyeLineY, step: 3, dashed: false },
    { id: 'brow', label: 'خط الحاجبين', en: 'Brow Line', x1: 0.16, y1: browLineY, x2: 0.84, y2: browLineY, step: 3, dashed: true },
    { id: 'nose', label: 'قاعدة الأنف', en: 'Nose Base', x1: 0.16, y1: noseBaseY, x2: 0.84, y2: noseBaseY, step: 4, dashed: false },
    { id: 'mouth', label: 'خط الفم', en: 'Mouth Line', x1: 0.16, y1: mouthLineY, x2: 0.84, y2: mouthLineY, step: 5, dashed: false },
  ];

  // Five-eye width rule: eye width ≈ 1/5 of total head width (front)
  const baseEyeW = (halfW * 2) / 5;
  const eyeRx = baseEyeW * 0.48 * eyeSize * (age === 'child' ? 1.12 : 1);
  const eyeRy = eyeRx * 0.44 * eyeOpen;

  const browLift = -browHeight * 0.022;
  const tiltDelta = browTilt * 0.016;

  let headOutlinePoints: Vec2[];
  let eyes: EyeFeature[];
  let nosePoints: Vec2[];
  let mouthUpper: [Vec2, Vec2, Vec2];
  let mouthLower: [Vec2, Vec2, Vec2];
  let ears: EarFeature[];
  let neckPoints: Vec2[];

  if (view === 'front') {
    headOutlinePoints = [
      [0.5, headTopY],
      [0.5 + halfW, headTopY + H * 0.28],
      [0.5 + halfW * 0.96, eyeLineY + H * 0.06],
      [0.5 + jawW, mouthLineY],
      [0.5 + jawW * 0.42, chinY - H * 0.015],
      [0.5, chinY],
      [0.5 - jawW * 0.42, chinY - H * 0.015],
      [0.5 - jawW, mouthLineY],
      [0.5 - halfW * 0.96, eyeLineY + H * 0.06],
      [0.5 - halfW, headTopY + H * 0.28],
    ];

    const sep = baseEyeW * eyeSpacing;
    const makeEye = (side: -1 | 1): EyeFeature => {
      const cx = 0.5 + side * sep;
      const bY = browLineY + browLift;
      // Inner end (near centerX) tilts down for angry (-tiltDelta), up for sad (+tiltDelta)
      const innerX = cx - side * eyeRx * 1.1;
      const outerX = cx + side * eyeRx * 1.2;
      const innerY = bY - tiltDelta;
      const outerY = bY + tiltDelta * 0.65;
      const midY = (innerY + outerY) / 2 - 0.014;
      return {
        cx,
        cy: eyeLineY,
        rx: eyeRx,
        ry: eyeRy,
        pupilX: cx,
        pupilY: eyeLineY,
        pupilR: Math.min(eyeRy * 0.85, eyeRx * 0.38),
        brow: [
          [innerX, innerY],
          [cx, midY],
          [outerX, outerY],
        ],
      };
    };
    eyes = [makeEye(-1), makeEye(1)];

    const noseW = baseEyeW * 0.46;
    nosePoints = [
      [0.5 - noseW * 0.25, browLineY + 0.03],
      [0.5 - noseW * 0.32, noseBaseY - 0.02],
      [0.5 - noseW, noseBaseY - 0.005],
      [0.5, noseBaseY + 0.014],
      [0.5 + noseW, noseBaseY - 0.005],
      [0.5 + noseW * 0.32, noseBaseY - 0.02],
    ];

    const mw = sep * 0.78 * mouthWidth;
    const cornerDy = -mouthCurve * 0.022;
    const openDy = mouthOpen * 0.034;
    mouthUpper = [
      [0.5 - mw, mouthLineY + cornerDy],
      [0.5, mouthLineY - 0.008 - openDy * 0.2],
      [0.5 + mw, mouthLineY + cornerDy],
    ];
    mouthLower = [
      [0.5 - mw, mouthLineY + cornerDy],
      [0.5, mouthLineY + 0.012 + openDy],
      [0.5 + mw, mouthLineY + cornerDy],
    ];

    ears = [
      { x: 0.5 - halfW * 0.99, topY: browLineY + 0.01, botY: noseBaseY, width: 0.036, side: 'left' },
      { x: 0.5 + halfW * 0.99, topY: browLineY + 0.01, botY: noseBaseY, width: 0.036, side: 'right' },
    ];
    neckPoints = [
      [0.5 - jawW * 0.52, chinY - 0.03],
      [0.5 - jawW * 0.56, 0.98],
      [0.5 + jawW * 0.56, 0.98],
      [0.5 + jawW * 0.52, chinY - 0.03],
    ];
  } else if (view === 'threeQuarter') {
    const shift = -0.075;
    headOutlinePoints = [
      [0.52, headTopY],
      [0.52 + halfW * 1.02, headTopY + H * 0.3],
      [0.52 + halfW * 0.92, noseBaseY],
      [0.52 + jawW * 0.78, mouthLineY + 0.02],
      [centerX + 0.03, chinY],
      [centerX - jawW * 0.62, mouthLineY + 0.015],
      [centerX - halfW * 0.68, eyeLineY + 0.04],
      [centerX - halfW * 0.74, headTopY + H * 0.28],
    ];

    const sep = baseEyeW * eyeSpacing;
    const farCx = centerX - sep * 0.76;
    const nearCx = centerX + sep * 0.92;
    const bY = browLineY + browLift;

    eyes = [
      {
        cx: farCx,
        cy: eyeLineY,
        rx: eyeRx * 0.76,
        ry: eyeRy,
        pupilX: farCx - eyeRx * 0.08,
        pupilY: eyeLineY,
        pupilR: Math.min(eyeRy * 0.85, eyeRx * 0.33),
        brow: [
          [farCx + eyeRx * 0.78, bY - tiltDelta],
          [farCx, bY - 0.014],
          [farCx - eyeRx * 0.82, bY + tiltDelta * 0.6],
        ],
      },
      {
        cx: nearCx,
        cy: eyeLineY,
        rx: eyeRx * 0.98,
        ry: eyeRy,
        pupilX: nearCx - eyeRx * 0.06,
        pupilY: eyeLineY,
        pupilR: Math.min(eyeRy * 0.85, eyeRx * 0.38),
        brow: [
          [nearCx - eyeRx * 1.0, bY - tiltDelta],
          [nearCx, bY - 0.015],
          [nearCx + eyeRx * 1.15, bY + tiltDelta * 0.65],
        ],
      },
    ];

    nosePoints = [
      [centerX + 0.015, browLineY + 0.02],
      [centerX - 0.045, noseBaseY - 0.012],
      [centerX - 0.01, noseBaseY + 0.014],
      [centerX + 0.048, noseBaseY - 0.002],
    ];

    const mwL = sep * 0.56 * mouthWidth;
    const mwR = sep * 0.82 * mouthWidth;
    const cornerDy = -mouthCurve * 0.022;
    const openDy = mouthOpen * 0.034;
    mouthUpper = [
      [centerX - mwL, mouthLineY + cornerDy],
      [centerX + 0.005, mouthLineY - 0.008 - openDy * 0.2],
      [centerX + mwR, mouthLineY + cornerDy],
    ];
    mouthLower = [
      [centerX - mwL, mouthLineY + cornerDy],
      [centerX + 0.005, mouthLineY + 0.012 + openDy],
      [centerX + mwR, mouthLineY + cornerDy],
    ];

    ears = [
      { x: 0.52 + halfW * 0.96, topY: browLineY + 0.01, botY: noseBaseY, width: 0.042, side: 'right' },
    ];
    neckPoints = [
      [0.5 + shift * 0.2 - jawW * 0.38, chinY - 0.03],
      [0.5 + shift * 0.2 - jawW * 0.4, 0.98],
      [0.5 + jawW * 0.62, 0.98],
      [0.5 + jawW * 0.56, chinY - 0.09],
    ];
  } else {
    // Side profile facing left
    const frontX = craniumCx - craniumRx * 0.96;
    const noseTipX = frontX - 0.068 * noseLength;
    headOutlinePoints = [
      [craniumCx, headTopY],
      [craniumCx + craniumRx, headTopY + H * 0.34],
      [craniumCx + craniumRx * 0.78, noseBaseY + 0.02],
      [craniumCx + 0.02, chinY - 0.06],
      [frontX + 0.03, chinY], // chin tip
      [frontX + 0.005, mouthLineY + 0.022], // lower lip
      [frontX - 0.004, mouthLineY - 0.006], // upper lip
      [frontX + 0.008, noseBaseY + 0.006], // under nose
      [noseTipX, noseBaseY - 0.012], // nose tip
      [frontX + 0.012, eyeLineY - 0.01], // nose bridge
      [frontX - 0.004, browLineY], // brow ridge
      [frontX + 0.02, hairlineY], // forehead
    ];

    const eyeCx = frontX + 0.062;
    const bY = browLineY + browLift;
    eyes = [
      {
        cx: eyeCx,
        cy: eyeLineY,
        rx: eyeRx * 0.62,
        ry: eyeRy,
        pupilX: eyeCx - eyeRx * 0.25,
        pupilY: eyeLineY,
        pupilR: Math.min(eyeRy * 0.85, eyeRx * 0.32),
        brow: [
          [eyeCx - eyeRx * 0.75, bY - tiltDelta * 0.8],
          [eyeCx, bY - 0.012],
          [eyeCx + eyeRx * 0.85, bY + tiltDelta * 0.5],
        ],
      },
    ];

    nosePoints = [
      [frontX + 0.012, eyeLineY - 0.01],
      [noseTipX, noseBaseY - 0.012],
      [frontX + 0.012, noseBaseY + 0.006],
      [frontX + 0.045, noseBaseY - 0.006],
    ];

    const cornerDy = -mouthCurve * 0.018;
    const openDy = mouthOpen * 0.028;
    mouthUpper = [
      [frontX + 0.002, mouthLineY - openDy * 0.25],
      [frontX + 0.034, mouthLineY + cornerDy * 0.5],
      [frontX + 0.064 * mouthWidth, mouthLineY + cornerDy],
    ];
    mouthLower = [
      [frontX + 0.004, mouthLineY + 0.01 + openDy],
      [frontX + 0.034, mouthLineY + 0.01 + openDy * 0.5],
      [frontX + 0.064 * mouthWidth, mouthLineY + cornerDy],
    ];

    ears = [
      { x: craniumCx + 0.035, topY: browLineY + 0.01, botY: noseBaseY + 0.005, width: 0.048, side: 'right' },
    ];
    neckPoints = [
      [craniumCx - 0.08, chinY - 0.03],
      [craniumCx - 0.09, 0.98],
      [craniumCx + 0.14, 0.98],
      [craniumCx + 0.13, noseBaseY + 0.04],
    ];
  }

  return {
    lines,
    features: {
      age,
      view,
      headTopY,
      chinY,
      headLeftX,
      headRightX,
      centerX,
      craniumCx,
      craniumCy,
      craniumRx,
      craniumRy,
      headOutlinePoints,
      hairlineY,
      browLineY,
      eyeLineY,
      noseBaseY,
      mouthLineY,
      eyes,
      nosePoints,
      mouthUpper,
      mouthLower,
      mouthOpenAmt: mouthOpen,
      ears,
      neckPoints,
    },
  };
}

export const FACE_CONSTRUCTION_STEPS: { step: number; title: string; desc: string }[] = [
  { step: 1, title: 'الشكل البيضاوي والجمجمة', desc: 'ابدأ بدائرة للجمجمة ثم أضف الفك السفلي لتحديد حدود الرأس من الأعلى حتى الذقن.' },
  { step: 2, title: 'خط المنتصف وخط الشعر', desc: 'اقسم الوجه عموديا بخط المنتصف (مستقيم في الأمامي ومنحن في ثلاثة أرباع) وحدّد خط الشعر.' },
  { step: 3, title: 'خط العينين والحاجبين', desc: 'عند البالغين يقع خط العينين قرب منتصف ارتفاع الرأس، وتفصل بين العينين مسافة تقارب عرض عين واحدة.' },
  { step: 4, title: 'الأنف', desc: 'تقع قاعدة الأنف غالبا في منتصف المسافة بين خط العينين وأسفل الذقن.' },
  { step: 5, title: 'الفم والشفاه', desc: 'يقع خط الفم تقريبا في الثلث العلوي من المسافة بين قاعدة الأنف وأسفل الذقن.' },
  { step: 6, title: 'الأذنان والرقبة والتفاصيل', desc: 'تمتد الأذنان في النظرة الأمامية تقريبا بين خط الحاجبين وقاعدة الأنف، مع تذكر أن وجوه الناس الحقيقيين تتنوّع.' },
];

/* -------------------------------------------------------------------------- */
/* Body proportions canons & poseable mannequin                               */
/* -------------------------------------------------------------------------- */

export type JointId =
  | 'headTop'
  | 'headCenter'
  | 'chin'
  | 'neck'
  | 'shoulderL'
  | 'shoulderR'
  | 'elbowL'
  | 'elbowR'
  | 'wristL'
  | 'wristR'
  | 'waist'
  | 'pelvis'
  | 'hipL'
  | 'hipR'
  | 'kneeL'
  | 'kneeR'
  | 'ankleL'
  | 'ankleR';

export interface BodyLandmark {
  id: string;
  name: string;
  en: string;
  /** Normalized Y coordinate (0 = top of stage, 1 = bottom), strictly ascending top-to-bottom. */
  y: number;
  headUnit: number;
}

export interface BodyCanonPreset {
  id: BodyAgePreset;
  ar: string;
  en: string;
  heads: number;
  note: string;
}

export const BODY_CANONS: BodyCanonPreset[] = [
  { id: 'toddler', ar: 'طفل (سنة واحدة)', en: '1 year (~4 heads)', heads: 4, note: 'رأس الطفل الرضيع كبير نسبيا مقارنة بجسمه، ويقارب طوله نحو 4 رؤوس.' },
  { id: 'child7', ar: 'طفل (7 سنوات)', en: '7 years (~6 heads)', heads: 6, note: 'في نحو السابعة تطول الساقان تدريجيا ليقارب الطول 6 رؤوس.' },
  { id: 'teen', ar: 'مراهق', en: 'Teen (~7 heads)', heads: 7, note: 'يقترب الجسم في المراهقة من نسب البالغين بنحو 7 رؤوس.' },
  { id: 'adult', ar: 'بالغ (واقعي)', en: 'Adult (~7.5 heads)', heads: 7.5, note: 'دليل تعليمي شائع للبالغين بنحو 7.5 رأس، ونِسب الناس الحقيقيين تتنوّع.' },
  { id: 'ideal', ar: 'مثالي للرسم', en: 'Idealised (8 heads)', heads: 8, note: 'قاعدة كلاسيكية للتوضيح والتصميم تقسم الجسم إلى 8 وحدات متساوية.' },
];

export interface BodyGuideResult {
  heads: number;
  headHeight: number;
  topY: number;
  bottomY: number;
  shoulderHalfW: number;
  hipHalfW: number;
  joints: Record<JointId, Vec2>;
  landmarks: BodyLandmark[];
  note: string;
}

/**
 * Computes teaching body proportions using head-unit canons (`heads` from 4 to 8.5).
 * Landmarks are guaranteed sorted ascending by `y`.
 */
export function bodyGuide(opts: {
  heads: number;
  age?: AgeGroup | BodyAgePreset;
  build?: BodyBuild;
}): BodyGuideResult {
  const heads = clamp(Number.isFinite(opts.heads) ? opts.heads : 7.5, 3.5, 9);
  const build = opts.build ?? 'average';

  const topY = 0.06;
  const bottomY = 0.94;
  const totalH = bottomY - topY;
  const headH = totalH / heads;
  const yAt = (u: number) => topY + u * headH;

  // Youth proportion shift: young children have shorter legs relative to torso
  const youthT = clamp((7.5 - heads) / 3.5, 0, 1);

  const chinU = 1.0;
  const neckU = 1.18 + youthT * 0.02;
  const shoulderU = 1.32 - youthT * 0.08;
  const waistU = heads * (0.37 + youthT * 0.07);
  const pelvisU = heads * (0.5 + youthT * 0.07);
  const kneeU = heads * (0.74 + youthT * 0.03);
  const ankleU = heads * 0.96;

  const buildScale = build === 'slim' ? 0.86 : build === 'broad' ? 1.16 : 1.0;
  const shoulderHalfW = headH * (0.94 - youthT * 0.22) * buildScale;
  const hipHalfW = headH * (0.64 - youthT * 0.08) * buildScale;
  const upperArmLen = headH * (1.32 - youthT * 0.45);
  const foreArmLen = headH * (1.16 - youthT * 0.42);

  const cx = 0.5;
  const joints: Record<JointId, Vec2> = {
    headTop: [cx, yAt(0)],
    headCenter: [cx, yAt(0.5)],
    chin: [cx, yAt(chinU)],
    neck: [cx, yAt(neckU)],
    shoulderL: [cx - shoulderHalfW, yAt(shoulderU)],
    shoulderR: [cx + shoulderHalfW, yAt(shoulderU)],
    elbowL: [cx - shoulderHalfW - headH * 0.14, yAt(shoulderU) + upperArmLen],
    elbowR: [cx + shoulderHalfW + headH * 0.14, yAt(shoulderU) + upperArmLen],
    wristL: [cx - shoulderHalfW - headH * 0.22, yAt(shoulderU) + upperArmLen + foreArmLen],
    wristR: [cx + shoulderHalfW + headH * 0.22, yAt(shoulderU) + upperArmLen + foreArmLen],
    waist: [cx, yAt(waistU)],
    pelvis: [cx, yAt(pelvisU)],
    hipL: [cx - hipHalfW, yAt(pelvisU)],
    hipR: [cx + hipHalfW, yAt(pelvisU)],
    kneeL: [cx - hipHalfW * 0.9, yAt(kneeU)],
    kneeR: [cx + hipHalfW * 0.9, yAt(kneeU)],
    ankleL: [cx - hipHalfW * 0.95, yAt(ankleU)],
    ankleR: [cx + hipHalfW * 0.95, yAt(ankleU)],
  };

  const landmarks: BodyLandmark[] = [
    { id: 'crown', name: 'أعلى الرأس', en: 'Crown', y: yAt(0), headUnit: 0 },
    { id: 'chin', name: 'الذقن', en: 'Chin', y: yAt(chinU), headUnit: 1 },
    { id: 'shoulders', name: 'الكتفان', en: 'Shoulders', y: yAt(shoulderU), headUnit: Number(shoulderU.toFixed(1)) },
    { id: 'waist', name: 'الخصر والمرفقان', en: 'Waist / Elbows', y: yAt(waistU), headUnit: Number(waistU.toFixed(1)) },
    { id: 'hips', name: 'الوركان (منتصف الجسم)', en: 'Hips / Midpoint', y: yAt(pelvisU), headUnit: Number(pelvisU.toFixed(1)) },
    { id: 'knees', name: 'الركبتان', en: 'Knees', y: yAt(kneeU), headUnit: Number(kneeU.toFixed(1)) },
    { id: 'feet', name: 'القدمان', en: 'Feet', y: yAt(heads), headUnit: Number(heads.toFixed(1)) },
  ].sort((a, b) => a.y - b.y);

  return {
    heads,
    headHeight: headH,
    topY,
    bottomY,
    shoulderHalfW,
    hipHalfW,
    joints,
    landmarks,
    note: 'هذه النسب أدلة تعليمية تقريبية لتنظيم الرسم، بينما تختلف نسب الأشخاص الحقيقيين بطبيعة الحال.',
  };
}

export interface PoseAngles {
  torsoTilt?: number;   // degrees -28..28
  headTilt?: number;    // degrees -25..25
  shoulderL?: number;   // degrees from straight down (-150..160)
  elbowL?: number;      // bend degrees (-140..140)
  shoulderR?: number;
  elbowR?: number;
  hipL?: number;        // degrees from straight down (-95..95)
  kneeL?: number;       // bend degrees (-125..125)
  hipR?: number;
  kneeR?: number;
}

export const POSE_PRESETS: { id: string; label: string; angles: Required<PoseAngles> }[] = [
  {
    id: 'stand',
    label: 'وقوف متزن',
    angles: { torsoTilt: 0, headTilt: 0, shoulderL: 12, elbowL: 8, shoulderR: -12, elbowR: -8, hipL: 4, kneeL: 0, hipR: -4, kneeR: 0 },
  },
  {
    id: 'walk',
    label: 'مشي',
    angles: { torsoTilt: 5, headTilt: -4, shoulderL: 34, elbowL: 26, shoulderR: -28, elbowR: 18, hipL: -24, kneeL: 24, hipR: 22, kneeR: 10 },
  },
  {
    id: 'wave',
    label: 'تحية باليد',
    angles: { torsoTilt: -4, headTilt: 6, shoulderL: 14, elbowL: 10, shoulderR: -135, elbowR: 48, hipL: 6, kneeL: 0, hipR: -6, kneeR: 0 },
  },
  {
    id: 'sit',
    label: 'جلوس جانبي',
    angles: { torsoTilt: -6, headTilt: 4, shoulderL: 24, elbowL: 58, shoulderR: -18, elbowR: 45, hipL: -72, kneeL: 80, hipR: -62, kneeR: 72 },
  },
  {
    id: 'balance',
    label: 'حركة وتوازن',
    angles: { torsoTilt: 10, headTilt: -8, shoulderL: 78, elbowL: 22, shoulderR: -82, elbowR: -24, hipL: -32, kneeL: 42, hipR: 28, kneeR: -14 },
  },
];

export const SKELETON_BONES: [JointId, JointId][] = [
  ['headCenter', 'neck'],
  ['neck', 'waist'],
  ['waist', 'pelvis'],
  ['neck', 'shoulderL'],
  ['neck', 'shoulderR'],
  ['shoulderL', 'elbowL'],
  ['elbowL', 'wristL'],
  ['shoulderR', 'elbowR'],
  ['elbowR', 'wristR'],
  ['pelvis', 'hipL'],
  ['pelvis', 'hipR'],
  ['hipL', 'kneeL'],
  ['kneeL', 'ankleL'],
  ['hipR', 'kneeR'],
  ['kneeR', 'ankleR'],
];

function stepVec(origin: Vec2, angleDownDeg: number, length: number): Vec2 {
  const rad = (angleDownDeg * Math.PI) / 180;
  // 0 deg = straight down (+y), positive = left (-x), negative = right (+x)
  return [origin[0] - Math.sin(rad) * length, origin[1] + Math.cos(rad) * length];
}

function dist2(a: Vec2, b: Vec2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * Forward kinematics for the poseable mannequin, preserving exact segment lengths from `bodyGuide`.
 */
export function poseSkeleton(
  angles: PoseAngles,
  baseOpts?: { heads?: number; build?: BodyBuild },
): { joints: Record<JointId, Vec2>; bones: [JointId, JointId][]; headHeight: number; shoulderHalfW: number; hipHalfW: number } {
  const base = bodyGuide({ heads: baseOpts?.heads ?? 7.5, build: baseOpts?.build ?? 'average' });
  const j0 = base.joints;

  const torsoTilt = clamp(angles.torsoTilt ?? 0, -35, 35);
  const headTilt = clamp(angles.headTilt ?? 0, -30, 30);

  const pelvis = j0.pelvis;
  const torsoLen = dist2(j0.pelvis, j0.neck);
  const waistLen = dist2(j0.pelvis, j0.waist);
  const neckToHead = dist2(j0.neck, j0.headCenter);
  const upperArm = dist2(j0.shoulderL, j0.elbowL);
  const foreArm = dist2(j0.elbowL, j0.wristL);
  const thigh = dist2(j0.hipL, j0.kneeL);
  const shin = dist2(j0.kneeL, j0.ankleL);

  const upAngle = 180 + torsoTilt;
  const waist = stepVec(pelvis, upAngle, waistLen);
  const neck = stepVec(pelvis, upAngle, torsoLen);
  const headCenter = stepVec(neck, upAngle + headTilt, neckToHead);
  const headTop = stepVec(headCenter, upAngle + headTilt, base.headHeight * 0.5);
  const chin = stepVec(headCenter, torsoTilt + headTilt, base.headHeight * 0.5);

  const tRad = (torsoTilt * Math.PI) / 180;
  const perpX = Math.cos(tRad);
  const perpY = Math.sin(tRad);

  const shoulderCenter = stepVec(neck, torsoTilt, base.headHeight * 0.14);
  const shoulderL: Vec2 = [shoulderCenter[0] - perpX * base.shoulderHalfW, shoulderCenter[1] - perpY * base.shoulderHalfW];
  const shoulderR: Vec2 = [shoulderCenter[0] + perpX * base.shoulderHalfW, shoulderCenter[1] + perpY * base.shoulderHalfW];

  const shL = (angles.shoulderL ?? 12) + torsoTilt;
  const shR = (angles.shoulderR ?? -12) + torsoTilt;
  const elbowL = stepVec(shoulderL, shL, upperArm);
  const wristL = stepVec(elbowL, shL + (angles.elbowL ?? 8), foreArm);
  const elbowR = stepVec(shoulderR, shR, upperArm);
  const wristR = stepVec(elbowR, shR + (angles.elbowR ?? -8), foreArm);

  const hipL: Vec2 = [pelvis[0] - base.hipHalfW, pelvis[1]];
  const hipR: Vec2 = [pelvis[0] + base.hipHalfW, pelvis[1]];

  const hL = angles.hipL ?? 4;
  const hR = angles.hipR ?? -4;
  const kneeL = stepVec(hipL, hL, thigh);
  const ankleL = stepVec(kneeL, hL + (angles.kneeL ?? 0), shin);
  const kneeR = stepVec(hipR, hR, thigh);
  const ankleR = stepVec(kneeR, hR + (angles.kneeR ?? 0), shin);

  return {
    joints: {
      headTop,
      headCenter,
      chin,
      neck,
      shoulderL,
      shoulderR,
      elbowL,
      elbowR,
      wristL,
      wristR,
      waist,
      pelvis,
      hipL,
      hipR,
      kneeL,
      kneeR,
      ankleL,
      ankleR,
    },
    bones: SKELETON_BONES,
    headHeight: base.headHeight,
    shoulderHalfW: base.shoulderHalfW,
    hipHalfW: base.hipHalfW,
  };
}

/* -------------------------------------------------------------------------- */
/* 5-step hand construction data                                              */
/* -------------------------------------------------------------------------- */

export interface HandStepInfo {
  step: number;
  title: string;
  en: string;
  desc: string;
}

export const HAND_STEPS: HandStepInfo[] = [
  { step: 1, title: 'مضلع الكف والمعصم', en: 'Palm Block', desc: 'ابدأ بشكل خماسي بسيط للكف فوق مستطيل المعصم؛ عرضه يقارب طوله تقريبا.' },
  { step: 2, title: 'مثلث الإبهام وقوس المفاصل', en: 'Thumb Wedge & Knuckle Arc', desc: 'أضف مثلثا جانبيا لقاعدة الإبهام، وارسم قوسا علويا للمفاصل (أعلى نقطة عند الوسطى).' },
  { step: 3, title: 'اتجاه الأصابع وأطوالها', en: 'Finger Rays', desc: 'طول الإصبع الوسطى يقارب طول الكف نفسه، وتتدرّج أطراف الأصابع على قوس ناعم.' },
  { step: 4, title: 'تقسيم السلاميات', en: 'Joint Arcs', desc: 'قسّم كل إصبع إلى 3 مفاصل تتبع أقواسا متوازية مع قوس البراجم، وللإبهام مفصلان ظاهران.' },
  { step: 5, title: 'الخطوط النهائية والأحجام', en: 'Final Contour', desc: 'حوّل الخطوط البنائية إلى أسطوانات بسيطة وخط خارجي نظيف مع وصلات ناعمة بين الأصابع.' },
];

/* -------------------------------------------------------------------------- */
/* 10-question quiz on proportions                                            */
/* -------------------------------------------------------------------------- */

export interface ProportionsQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  diagram: 'face-eyes' | 'face-five' | 'face-ear' | 'face-child' | 'body-adult' | 'body-child' | 'body-mid' | 'body-elbow' | 'hand-len' | 'hand-arc';
}

export const PROPORTIONS_QUIZ: ProportionsQuestion[] = [
  {
    id: 'prop-q1',
    prompt: 'في دليل رسم وجه البالغ من الأمام، أين يقع خط العينين تقريبا؟',
    options: ['عند الثلث العلوي من الرأس', 'في منتصف ارتفاع الرأس تقريبا', 'عند الثلث السفلي قرب الفم', 'فوق خط الحاجبين مباشرة'],
    correctIndex: 1,
    hint: 'تذكّر أن الجمجمة والشعر يشغلان النصف العلوي من الرأس.',
    explanation: 'يقع خط العينين في الدليل التعليمي للبالغين عند منتصف ارتفاع الرأس تقريبا، وكثيرا ما يخطئ المبتدئ برفعه للأعلى.',
    diagram: 'face-eyes',
  },
  {
    id: 'prop-q2',
    prompt: 'ما المسافة القياسية التقريبية بين العينين في النظرة الأمامية للوجه؟',
    options: ['نصف عرض عين واحدة', 'عرض عين واحدة تقريبا', 'عرض عينين كاملتين', 'لا علاقة لها بعرض العين'],
    correctIndex: 1,
    hint: 'تُعرف القاعدة بقاعدة «العين الخمسية» لعرض الوجه.',
    explanation: 'يقسم عرض الوجه الأمامي تقريبا إلى 5 وحدات بعرض العين، فتفصل بين العينين مسافة تقارب عرض عين واحدة.',
    diagram: 'face-five',
  },
  {
    id: 'prop-q3',
    prompt: 'بين أي خطين تمتد الأذنان تقريبا في النظرة الأمامية المستقيمة؟',
    options: ['بين أعلى الرأس وخط العينين', 'بين خط الحاجبين وقاعدة الأنف', 'بين خط الأنف وأسفل الذقن', 'بين خط الشعر وخط الفم'],
    correctIndex: 1,
    hint: 'انظر إلى محاذاة أعلى الأذن مع الحاجب وأسفلها مع الأنف.',
    explanation: 'في الوضع المستقيم للرأس تقع الأذنان غالبا بين خط الحاجبين في الأعلى وقاعدة الأنف في الأسفل.',
    diagram: 'face-ear',
  },
  {
    id: 'prop-q4',
    prompt: 'ما أبرز فرق في نسب وجه الطفل الصغير مقارنة بوجه البالغ؟',
    options: ['خط العينين أعلى عند الطفل', 'الجمجمة أكبر نسبيا وخط العينين أخفض', 'الذقن أطول وأعرض عند الطفل', 'الأنف يأخذ نصف طول الوجه'],
    correctIndex: 1,
    hint: 'قارن موضع العينين في وضع «طفل» ووضع «بالغ».',
    explanation: 'رأس الطفل يتميّز بجمجمة أكبر نسبيا ووجه سفلي أصغر، لذلك يهبط خط العينين أسفل منتصف الرأس.',
    diagram: 'face-child',
  },
  {
    id: 'prop-q5',
    prompt: 'كم وحدة رأس يقارب طول جسم البالغ في الدليل التعليمي الواقعي الشائع؟',
    options: ['4 رؤوس', '5.5 رأس', 'نحو 7.5 رأس', '10 رؤوس'],
    correctIndex: 2,
    hint: 'الدليل المثالي 8 رؤوس، والواقعي الشائع أقل منه بنصف رأس.',
    explanation: 'يبلغ متوسط الطول في الأدلة التعليمية الواقعية نحو 7.5 رأس، و8 رؤوس في القاعدة المثالية، مع تنوّع طبيعي بين الأفراد.',
    diagram: 'body-adult',
  },
  {
    id: 'prop-q6',
    prompt: 'كم وحدة رأس يقارب طول طفل في عمر سنة واحدة تقريبا؟',
    options: ['نحو 4 رؤوس', 'نحو 6 رؤوس', 'نحو 7.5 رأس', 'نحو 8.5 رأس'],
    correctIndex: 0,
    hint: 'في عمر 7 سنوات يكون نحو 6 رؤوس، وفي عمر سنة واحدة أقل بكثير.',
    explanation: 'يقارب طول الطفل في سنته الأولى نحو 4 رؤوس لأن الرأس ينمو أسرع من الأطراف في البداية.',
    diagram: 'body-child',
  },
  {
    id: 'prop-q7',
    prompt: 'في جسم البالغ الواقف، أين يقع منتصف الطول الكلي للجسم تقريبا؟',
    options: ['عند الكتفين', 'عند الخصر', 'عند الوركين (مفصل الحوض)', 'عند الركبتين'],
    correctIndex: 2,
    hint: 'في دليل 8 رؤوس، الوحدة الرابعة تنتهي عند منتصف الجسم.',
    explanation: 'يقع منتصف طول البالغ تقريبا عند منطقة الوركين ومفصل الحوض، بحيث تشكّل الساقان قرابة نصف الطول.',
    diagram: 'body-mid',
  },
  {
    id: 'prop-q8',
    prompt: 'عند وقوف الشخص وذراعاه مسترخيتان بجانبه، بمحاذات أي منطقة يقع المرفقان غالبا؟',
    options: ['الكتفين', 'الخصر', 'الركبتين', 'أعلى الصدر'],
    correctIndex: 1,
    hint: 'جرّب النظر إلى وقوف المانيكان في وضع «الجسم والوضعية».',
    explanation: 'في الوقوف المسترخي يقع المرفقان غالبا بمحاذات الخصر، بينما يصل الرسغ قرب منطقة الورك.',
    diagram: 'body-elbow',
  },
  {
    id: 'prop-q9',
    prompt: 'في بناء اليد، كيف يقارن طول الإصبع الوسطى بطول الكف (من المعصم إلى البراجم)؟',
    options: ['نصف طول الكف', 'يقارب طول الكف نفسه', 'ضعف طول الكف', 'ربع طول الكف'],
    correctIndex: 1,
    hint: 'تذكّر الخطوة الثالثة من دليل بناء اليد.',
    explanation: 'في أغلب الأيدي يقارب طول الإصبع الوسطى طول الكف نفسه، ما يجعل الكف وحدة قياس سريعة للأصابع.',
    diagram: 'hand-len',
  },
  {
    id: 'prop-q10',
    prompt: 'كيف تصطف مفاصل قاعدة الأصابع (البراجم) عند رسم اليد؟',
    options: ['على خط أفقي مستقيم تماما', 'على قوس ناعم أعلى نقطه عند الوسطى', 'على شكل زاوية قائمة حادة', 'أخفض نقطة عند الوسطى'],
    correctIndex: 1,
    hint: 'انظر إلى خط المفاصل في الخطوة الثانية من بناء اليد.',
    explanation: 'تصطف البراجم ومفاصل الأصابع على أقواس ناعمة متتالية تكون أعلاها عند الإصبع الوسطى وتنحدر نحو الخنصر.',
    diagram: 'hand-arc',
  },
];
