import type { Stroke } from './brush';

/**
 * Pure storyboard model: panel/board types, strict parser, duration & camera motion math,
 * advisory continuity checks, shot/angle library metadata, and 3 practice briefs.
 * No React, no `@/` imports.
 */

export const MAX_PANELS = 24;
export const STORAGE_WARN_BYTES = 140_000;

export type AspectRatio = '16:9' | '4:3' | '1:1' | '9:16';
export type ShotSize = 'ews' | 'ls' | 'ms' | 'cu' | 'ecu';
export type CameraAngle = 'eye' | 'high' | 'low' | 'dutch' | 'overhead';
export type CameraMove = 'static' | 'pan' | 'tilt' | 'dolly' | 'zoom' | 'track';

export interface StoryboardPanel {
  id: string;
  title: string;
  strokes: Stroke[];
  shotSize: ShotSize;
  angle: CameraAngle;
  cameraMove: CameraMove;
  /** Duration in seconds (0.5..30). */
  duration: number;
  dialogue: string;
  sound: string;
  notes: string;
}

export interface StoryboardDoc {
  title: string;
  aspect: AspectRatio;
  panels: StoryboardPanel[];
}

export interface ContinuityNote {
  id: string;
  panelIndex: number;
  text: string;
}

export interface CameraTransform {
  /** Normalized horizontal shift (-0.2..0.2 of frame width). */
  tx: number;
  /** Normalized vertical shift (-0.2..0.2 of frame height). */
  ty: number;
  /** Scale multiplier (1..1.28). */
  scale: number;
  /** Rotation in degrees. */
  rotate: number;
}

export const ASPECT_RATIOS: { id: AspectRatio; label: string; w: number; h: number }[] = [
  { id: '16:9', label: '16:9 (شاشة عريضة)', w: 480, h: 270 },
  { id: '4:3', label: '4:3 (كلاسيكي)', w: 440, h: 330 },
  { id: '1:1', label: '1:1 (مربع)', w: 360, h: 360 },
  { id: '9:16', label: '9:16 (عمودي للهاتف)', w: 270, h: 480 },
];

export const SHOT_SIZES: { id: ShotSize; name: string; en: string; effect: string }[] = [
  {
    id: 'ews',
    name: 'لقطة بعيدة جدا',
    en: 'Extreme Wide Shot (EWS)',
    effect: 'تؤسس المكان وتُظهر حجم البيئة وعلاقة الشخصية بالعالم المحيط.',
  },
  {
    id: 'ls',
    name: 'لقطة بعيدة',
    en: 'Long Shot (LS)',
    effect: 'تُظهر جسم الشخصية كاملا داخل المكان لتوضيح الحركة والوضعية.',
  },
  {
    id: 'ms',
    name: 'لقطة متوسطة',
    en: 'Medium Shot (MS)',
    effect: 'من الخصر للأعلى؛ متوازنة للحوار ولغة الجسد وتفاعل الشخصيات.',
  },
  {
    id: 'cu',
    name: 'لقطة قريبة',
    en: 'Close-Up (CU)',
    effect: 'تملأ الإطار بالوجه أو بغرض مهم لإبراز المشاعر والتوتر.',
  },
  {
    id: 'ecu',
    name: 'لقطة قريبة جدا',
    en: 'Extreme Close-Up (ECU)',
    effect: 'تركز على تفصيل دقيق (عين، مفتاح، يد) لخلق ذروة درامية أو تشويق.',
  },
];

export const CAMERA_ANGLES: { id: CameraAngle; name: string; en: string; effect: string }[] = [
  {
    id: 'eye',
    name: 'مستوى العين',
    en: 'Eye Level',
    effect: 'زاوية محايدة وطبيعية تضع المشاهد على قدم المساواة مع الشخصية.',
  },
  {
    id: 'high',
    name: 'زاوية علوية',
    en: 'High Angle',
    effect: 'تنظر من أعلى لأسفل فتُشعر بضعف الشخصية أو عزلتها أو تراقب الموقف.',
  },
  {
    id: 'low',
    name: 'زاوية سفلية',
    en: 'Low Angle',
    effect: 'تنظر من أسفل لأعلى فتمنح الشخصية أو المبنى هيبة وقوة وسيطرة.',
  },
  {
    id: 'dutch',
    name: 'زاوية مائلة',
    en: 'Dutch Angle',
    effect: 'إمالة الأفق توحي بالتوتر أو الارتباك أو اختلال التوازن النفسي.',
  },
  {
    id: 'overhead',
    name: 'علوية رأسية',
    en: 'Bird’s Eye / Overhead',
    effect: 'نظرة عمودية كاملة من السماء تكشف التخطيط الهندسي والحركة الجماعية.',
  },
];

export const CAMERA_MOVES: { id: CameraMove; name: string; en: string; hint: string }[] = [
  { id: 'static', name: 'ثابت', en: 'Static', hint: 'الكاميرا مستقرة؛ الانتباه كامل لأداء الشخصية.' },
  { id: 'pan', name: 'بان (أفقي)', en: 'Pan', hint: 'تلتفت الكاميرا أفقيا لمتابعة حركة أو كشف مساحة جديدة.' },
  { id: 'tilt', name: 'تيلت (عمودي)', en: 'Tilt', hint: 'تميل الكاميرا لأعلى أو لأسفل لكشف الارتفاع أو تفصيل.' },
  { id: 'dolly', name: 'دوللي (اقتراب)', en: 'Dolly', hint: 'تتحرك الكاميرا فعليا نحو الهدف لإشراك المشاهد عاطفيا.' },
  { id: 'zoom', name: 'زوم (تكبير)', en: 'Zoom', hint: 'تغيير البعد البؤري للتركيز المفاجئ على عنصر محدد.' },
  { id: 'track', name: 'تتبع', en: 'Track', hint: 'ترافق الكاميرا الشخصية أثناء سيرها أو ركضها بالتوازي.' },
];

/** Artwork ink swatches for drawing inside storyboard frames. */
export const BOARD_INK_COLORS = [
  { id: 'ink', name: 'حبر داكن', hex: '#1e293b' },
  { id: 'pencil', name: 'رصاصي', hex: '#64748b' },
  { id: 'blue', name: 'أزرق تخطيط', hex: '#2563eb' },
  { id: 'red', name: 'أحمر حركة', hex: '#dc2626' },
  { id: 'amber', name: 'ذهبي ضوء', hex: '#d97706' },
] as const;

const SHOT_SET = new Set<string>(SHOT_SIZES.map((s) => s.id));
const ANGLE_SET = new Set<string>(CAMERA_ANGLES.map((a) => a.id));
const MOVE_SET = new Set<string>(CAMERA_MOVES.map((m) => m.id));
const ASPECT_SET = new Set<string>(ASPECT_RATIOS.map((r) => r.id));

export function createPanel(index: number, patch: Partial<StoryboardPanel> = {}): StoryboardPanel {
  return {
    id: `p-${index + 1}-${Math.random().toString(36).slice(2, 6)}`,
    title: `لقطة ${index + 1}`,
    strokes: [],
    shotSize: index === 0 ? 'ls' : 'ms',
    angle: 'eye',
    cameraMove: 'static',
    duration: 3,
    dialogue: '',
    sound: '',
    notes: '',
    ...patch,
  };
}

export function createEmptyBoard(title = 'مشروع القصة المصوّرة', aspect: AspectRatio = '16:9'): StoryboardDoc {
  return {
    title,
    aspect,
    panels: [
      createPanel(0, { title: 'لقطة تأسيسية', shotSize: 'ews', duration: 4, sound: 'صوت محيط هادئ', notes: 'تعريف المكان والزمن' }),
      createPanel(1, { title: 'دخول الشخصية', shotSize: 'ms', duration: 3, notes: 'تقديم الشخصية الرئيسة' }),
      createPanel(2, { title: 'ردّة الفعل', shotSize: 'cu', duration: 2.5, notes: 'تركيز على التعبير' }),
    ],
  };
}

/** Validates and parses a storyboard object from storage or import; returns null if invalid. */
export function parseBoard(raw: unknown): StoryboardDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.panels) || o.panels.length < 1 || o.panels.length > MAX_PANELS) return null;
  const aspect: AspectRatio = typeof o.aspect === 'string' && ASPECT_SET.has(o.aspect) ? (o.aspect as AspectRatio) : '16:9';
  const title = typeof o.title === 'string' && o.title.trim() ? o.title.slice(0, 80) : 'مشروع القصة المصوّرة';

  const panels: StoryboardPanel[] = [];
  for (let i = 0; i < o.panels.length; i++) {
    const item = o.panels[i];
    if (!item || typeof item !== 'object') return null;
    const p = item as Record<string, unknown>;
    const strokes: Stroke[] = [];
    if (Array.isArray(p.strokes)) {
      for (const s of p.strokes) {
        if (!s || typeof s !== 'object') continue;
        const st = s as Record<string, unknown>;
        if (!Array.isArray(st.points) || st.points.length === 0) continue;
        const pts: [number, number, number][] = [];
        for (const pt of st.points) {
          if (
            Array.isArray(pt) &&
            pt.length >= 2 &&
            typeof pt[0] === 'number' &&
            typeof pt[1] === 'number' &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1])
          ) {
            const pr = typeof pt[2] === 'number' && Number.isFinite(pt[2]) ? Math.max(0.05, Math.min(1, pt[2])) : 0.5;
            pts.push([pt[0], pt[1], pr]);
          }
        }
        if (pts.length > 0) {
          strokes.push({
            points: pts,
            color: typeof st.color === 'string' ? st.color : '#1e293b',
            size: typeof st.size === 'number' && Number.isFinite(st.size) ? Math.max(1, Math.min(40, st.size)) : 3,
            tool: st.tool === 'brush' || st.tool === 'eraser' ? st.tool : 'pen',
          });
        }
      }
    }

    const dur =
      typeof p.duration === 'number' && Number.isFinite(p.duration)
        ? Math.max(0.5, Math.min(30, Number(p.duration.toFixed(1))))
        : 3;

    panels.push({
      id: typeof p.id === 'string' && p.id ? p.id : `p-${i + 1}`,
      title: typeof p.title === 'string' ? p.title.slice(0, 60) : `لقطة ${i + 1}`,
      strokes,
      shotSize: typeof p.shotSize === 'string' && SHOT_SET.has(p.shotSize) ? (p.shotSize as ShotSize) : 'ms',
      angle: typeof p.angle === 'string' && ANGLE_SET.has(p.angle) ? (p.angle as CameraAngle) : 'eye',
      cameraMove: typeof p.cameraMove === 'string' && MOVE_SET.has(p.cameraMove) ? (p.cameraMove as CameraMove) : 'static',
      duration: dur,
      dialogue: typeof p.dialogue === 'string' ? p.dialogue.slice(0, 300) : '',
      sound: typeof p.sound === 'string' ? p.sound.slice(0, 200) : '',
      notes: typeof p.notes === 'string' ? p.notes.slice(0, 300) : '',
    });
  }

  return { title, aspect, panels };
}

/** Total storyboard runtime in seconds. */
export function totalDuration(board: StoryboardDoc): number {
  return Number(board.panels.reduce((acc, p) => acc + Math.max(0.5, p.duration), 0).toFixed(1));
}

/** Simulated camera transform at normalized progress t in [0, 1] for animatic playback. */
export function cameraTransform(move: CameraMove, t: number): CameraTransform {
  const u = Math.max(0, Math.min(1, t));
  // Smooth ease-in-out
  const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  switch (move) {
    case 'pan':
      return { tx: -0.07 + 0.14 * e, ty: 0, scale: 1.16, rotate: 0 };
    case 'tilt':
      return { tx: 0, ty: 0.07 - 0.14 * e, scale: 1.16, rotate: 0 };
    case 'dolly':
      return { tx: 0, ty: -0.015 * e, scale: 1 + 0.22 * e, rotate: 0 };
    case 'zoom':
      return { tx: 0, ty: 0, scale: 1 + 0.28 * e, rotate: 0 };
    case 'track':
      return { tx: 0.08 - 0.16 * e, ty: Math.sin(u * Math.PI * 2) * 0.012, scale: 1.18, rotate: 0 };
    case 'static':
    default:
      return { tx: 0, ty: 0, scale: 1, rotate: 0 };
  }
}

/**
 * Advisory continuity review for the student's storyboard.
 * Worded as constructive suggestions, never as a rigid rule or grade.
 */
export function continuityNotes(board: StoryboardDoc): ContinuityNote[] {
  const notes: ContinuityNote[] = [];
  const { panels } = board;
  if (panels.length === 0) return notes;

  // 1. Missing establishing shot when board has 3+ panels
  if (panels.length >= 3 && panels[0].shotSize !== 'ews' && panels[0].shotSize !== 'ls') {
    notes.push({
      id: 'missing-establishing',
      panelIndex: 0,
      text: 'نصيحة: ابدأ بلقطة تأسيسية (بعيدة أو بعيدة جدا) في اللوحة الأولى لتعريف المشاهد بالمكان قبل الاقتراب.',
    });
  }

  // 2. Too many equal shot sizes in a row (3+)
  let run = 1;
  for (let i = 1; i < panels.length; i++) {
    if (panels[i].shotSize === panels[i - 1].shotSize) {
      run++;
      if (run === 3) {
        const sizeLabel = SHOT_SIZES.find((s) => s.id === panels[i].shotSize)?.name ?? panels[i].shotSize;
        notes.push({
          id: `repeat-${i}`,
          panelIndex: i,
          text: `نصيحة في اللوحات ${i - 1} إلى ${i + 1}: تكرر حجم «${sizeLabel}» ثلاث مرات متتالية؛ التنويع بين قريب ومتوسط وبعيد يزيد حيوية الإيقاع.`,
        });
      }
    } else {
      run = 1;
    }
  }

  // 3. Very long static shot (>= 8s)
  panels.forEach((p, idx) => {
    if (p.cameraMove === 'static' && p.duration >= 8) {
      notes.push({
        id: `long-static-${idx}`,
        panelIndex: idx,
        text: `نصيحة في اللوحة ${idx + 1}: مدة اللقطة الثابتة ${p.duration} ثوان؛ جرّب تقسيمها إلى لقطتين أو إضافة حركة كاميرا خفيفة حتى لا يبرد الإيقاع.`,
      });
    }
  });

  // 4. Abrupt jump between far (ews/ls) and very close (ecu)
  for (let i = 1; i < panels.length; i++) {
    const prev = panels[i - 1].shotSize;
    const curr = panels[i].shotSize;
    const isFarA = prev === 'ews' || prev === 'ls';
    const isFarB = curr === 'ews' || curr === 'ls';
    if ((isFarA && curr === 'ecu') || (prev === 'ecu' && isFarB)) {
      notes.push({
        id: `jump-${i}`,
        panelIndex: i,
        text: `نصيحة بين اللوحتين ${i} و${i + 1}: الانتقال مباشر بين لقطة بعيدة ولقطة قريبة جدا؛ إلا إذا قصدت صدمة درامية، فإدراج لقطة متوسطة بينهما يجعل الانتقال أسلس.`,
      });
    }
  }

  return notes;
}

export function estimateStorageBytes(board: StoryboardDoc): number {
  return JSON.stringify(board).length * 2;
}

/* ---------- 3 Practice Briefs ---------- */

export interface PracticeBrief {
  id: string;
  title: string;
  en: string;
  goal: string;
  aspect: AspectRatio;
  build: () => StoryboardDoc;
}

export const PRACTICE_BRIEFS: PracticeBrief[] = [
  {
    id: 'awareness-ad',
    title: 'إعلان توعية 30 ثانية',
    en: '30-Second Awareness Ad',
    goal: 'إعلان قصير حول ترشيد المياه أو السلامة الرقمية: خطّاف بصري، مشكلة، حل، ورسالة ختامية.',
    aspect: '16:9',
    build: () => ({
      title: 'إعلان توعية (30 ثانية)',
      aspect: '16:9',
      panels: [
        createPanel(0, { title: 'تأسيس المكان', shotSize: 'ews', angle: 'eye', cameraMove: 'pan', duration: 5, sound: 'أصوات شارع وصباح هادئ', notes: 'عرض البيئة العامة قبل المشكلة' }),
        createPanel(1, { title: 'تفصيل المشكلة', shotSize: 'cu', angle: 'high', cameraMove: 'static', duration: 4, sound: 'صوت قطرات ماء متواصلة', notes: 'صنبور مفتوح يُهدر الماء' }),
        createPanel(2, { title: 'ملاحظة الشخصية', shotSize: 'ms', angle: 'eye', cameraMove: 'dolly', duration: 5, dialogue: 'كل قطرة تصنع فرقا في مدينتنا.', notes: 'اقتراب لطيف لإظهار الاهتمام' }),
        createPanel(3, { title: 'الفعل الإيجابي', shotSize: 'ecu', angle: 'eye', cameraMove: 'static', duration: 4, sound: 'صوت إغلاق الصنبور بإحكام', notes: 'يد تُغلق الصنبور' }),
        createPanel(4, { title: 'أثر الحل', shotSize: 'ls', angle: 'low', cameraMove: 'tilt', duration: 6, sound: 'موسيقى متفائلة خفيفة', notes: 'حديقة مدرسية خضراء مزدهرة' }),
        createPanel(5, { title: 'شاشة الرسالة', shotSize: 'ms', angle: 'eye', cameraMove: 'zoom', duration: 6, dialogue: 'وفّر اليوم، لتحمي الغد.', notes: 'شعار الحملة والرسالة الختامية' }),
      ],
    }),
  },
  {
    id: 'waiting-scene',
    title: 'مشهد انتظار',
    en: 'Waiting Scene',
    goal: 'نقل شعور الترقّب ومرور الوقت بصريا دون حوار طويل، عبر أحجام اللقطات والصوت.',
    aspect: '16:9',
    build: () => ({
      title: 'مشهد انتظار في المحطة',
      aspect: '16:9',
      panels: [
        createPanel(0, { title: 'المحطة شبه فارغة', shotSize: 'ews', angle: 'high', cameraMove: 'static', duration: 4, sound: 'صوت ريح خفيفة وصدى', notes: 'إظهار الوحدة والهدوء' }),
        createPanel(1, { title: 'جلوس الشخصية', shotSize: 'ms', angle: 'eye', cameraMove: 'static', duration: 3.5, notes: 'الشخصية تنظر نحو الأفق بقلق' }),
        createPanel(2, { title: 'الساعة تتحرك', shotSize: 'ecu', angle: 'eye', cameraMove: 'static', duration: 2, sound: 'تكتكة ساعة واضحة', notes: 'عقرب الثواني يتقدم ببطء' }),
        createPanel(3, { title: 'نقر بالأصابع', shotSize: 'cu', angle: 'dutch', cameraMove: 'static', duration: 2.5, sound: 'نقر متسارع على المقعد', notes: 'زاوية مائلة لإظهار التوتر' }),
        createPanel(4, { title: 'وصول الحافلة', shotSize: 'ls', angle: 'low', cameraMove: 'track', duration: 4, sound: 'صوت محرك وفرامل', notes: 'تتبع الحافلة وهي تدخل الإطار' }),
      ],
    }),
  },
  {
    id: 'game-concept',
    title: 'فكرة لعبة (مقدمة سينمائية)',
    en: 'Game Concept Intro',
    goal: 'عرض عالم اللعبة، البطل، التحدي الأول، ولقطة بداية اللعب في تسلسل حماسي.',
    aspect: '16:9',
    build: () => ({
      title: 'مقدمة لعبة مغامرات',
      aspect: '16:9',
      panels: [
        createPanel(0, { title: 'خريطة العالم', shotSize: 'ews', angle: 'overhead', cameraMove: 'dolly', duration: 4, sound: 'موسيقى ملحمية متصاعدة', notes: 'مدينة حجرية قديمة بين الجبال' }),
        createPanel(1, { title: 'ظهور البطل', shotSize: 'ls', angle: 'low', cameraMove: 'tilt', duration: 3.5, notes: 'البطل يقف على حافة صخرية' }),
        createPanel(2, { title: 'البوابة الغامضة', shotSize: 'ms', angle: 'eye', cameraMove: 'zoom', duration: 3, sound: 'توهج طاقة خافت', notes: 'رموز مضيئة تفتح المسار' }),
        createPanel(3, { title: 'انطلاق اللعب', shotSize: 'ms', angle: 'eye', cameraMove: 'track', duration: 3.5, dialogue: 'الرحلة تبدأ الآن!', notes: 'انتقال إلى منظور اللاعب' }),
      ],
    }),
  },
];

export interface ShotQuizItem {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export const STORYBOARD_QUIZ: ShotQuizItem[] = [
  {
    id: 'sb-q-establishing',
    question: 'أي حجم لقطة يُستخدم عادة في بداية المشهد لتعريف المشاهد بالمكان والبيئة المحيطة؟',
    options: ['لقطة بعيدة جدا (EWS)', 'لقطة قريبة جدا (ECU)', 'لقطة قريبة (CU)'],
    correct: 0,
    explanation: 'اللقطة البعيدة جدا أو البعيدة تؤسس المكان وتوضح أين تدور الأحداث.',
  },
  {
    id: 'sb-q-low',
    question: 'عندما نصوّر شخصية من زاوية سفلية (Low Angle)، ما الانطباع الدرامي المعتاد؟',
    options: [
      'إظهار الشخصية قوية ومهيبة أو مسيطرة',
      'إظهار الشخصية ضعيفة ومرتبكة',
      'إخفاء موقع الشخصية في الغرفة',
    ],
    correct: 0,
    explanation: 'النظر للأعلى نحو الشخصية يضخّم حضورها ويمنحها إحساسا بالقوة والهيبة.',
  },
  {
    id: 'sb-q-pan-track',
    question: 'ما الفرق الأساسي بين حركة «بان» (Pan) وحركة «تتبع» (Track)؟',
    options: [
      'في البان تدور الكاميرا في مكانها أفقيا، بينما في التتبع تنتقل الكاميرا كلها مع الشخصية',
      'البان للحركة العمودية والتتبع للتكبير فقط',
      'لا يوجد فرق بينهما في التصوير',
    ],
    correct: 0,
    explanation: 'البان دوران حول محور الحامل، أما التتبع فيحرك جسم الكاميرا كاملا عبر المشهد.',
  },
];

/** Draws camera movement arrows onto a Canvas 2D context (shared by editor and PNG export). */
export function drawCameraArrowOverlay(
  ctx: CanvasRenderingContext2D,
  move: CameraMove,
  w: number,
  h: number,
  color = '#d97706',
): void {
  if (move === 'static') return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, w * 0.006);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const arrow = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.max(7, w * 0.022);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - 0.5), y2 - head * Math.sin(angle - 0.5));
    ctx.lineTo(x2 - head * Math.cos(angle + 0.5), y2 - head * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
  };

  const m = Math.min(w, h) * 0.08;
  if (move === 'pan') {
    arrow(m, h * 0.14, w - m, h * 0.14);
  } else if (move === 'tilt') {
    arrow(w * 0.88, h - m, w * 0.88, m);
  } else if (move === 'dolly') {
    arrow(m, h - m, w * 0.36, h * 0.58);
    arrow(w - m, h - m, w * 0.64, h * 0.58);
  } else if (move === 'zoom') {
    arrow(m, m, w * 0.32, h * 0.32);
    arrow(w - m, m, w * 0.68, h * 0.32);
    arrow(m, h - m, w * 0.32, h * 0.68);
    arrow(w - m, h - m, w * 0.68, h * 0.68);
  } else if (move === 'track') {
    arrow(m, h * 0.86, w - m, h * 0.86);
    arrow(m, h * 0.78, w * 0.65, h * 0.78);
  }
  ctx.restore();
}
