/**
 * Pure composition mathematics, overlays, cropping, built-in scenes, and arrangement exercises.
 * No React, no DOM, no `@/` imports.
 */

export interface Point {
  x: number;
  y: number;
}

export type OverlayKind =
  | 'thirds'
  | 'golden'
  | 'spiral'
  | 'diagonals'
  | 'center'
  | 'triangles'
  | 'rabatment'
  | 'phi-grid';

export type OverlayShape =
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; weight?: number; dashed?: boolean }
  | { kind: 'path'; d: string; weight?: number; dashed?: boolean }
  | { kind: 'circle'; cx: number; cy: number; r: number; weight?: number };

export interface OverlayOptions {
  /** 0..7 for 8 spiral / triangle orientations (corner 0..3 × flip 0..1). */
  orientation?: number;
  /** Alternative corner index 0..3. */
  corner?: number;
  /** Mirror secondary axis for spiral/triangles. */
  flip?: boolean;
}

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CropRatioId = 'free' | '1:1' | '4:5' | '3:2' | '16:9' | 'A4';

export interface CropRatioPreset {
  id: CropRatioId;
  label: string;
  en: string;
  ratio: number | null;
}

export const CROP_RATIOS: readonly CropRatioPreset[] = [
  { id: 'free', label: 'حر', en: 'Free', ratio: null },
  { id: '1:1', label: '1:1 مربع', en: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5 طولي', en: '4:5', ratio: 4 / 5 },
  { id: '3:2', label: '3:2 فوتوغرافي', en: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9 سينمائي', en: '16:9', ratio: 16 / 9 },
  { id: 'A4', label: 'A4 طباعة', en: 'A4', ratio: 210 / 297 },
] as const;

export const OVERLAY_META: Record<OverlayKind, { label: string; en: string; note: string }> = {
  thirds: {
    label: 'قاعدة الأثلاث',
    en: 'Rule of Thirds',
    note: 'تقسّم الإطار إلى تسعة أجزاء متساوية؛ وضع العنصر قرب التقاطعات يمنح توازنا حيويا، لكنه خيار وليس قانونا.',
  },
  golden: {
    label: 'النسبة الذهبية',
    en: 'Golden Ratio',
    note: 'نسبة 1:1.618 تضع التقاطعات أقرب قليلا إلى المركز من الأثلاث، فتُشعر العين بانسجام هادئ.',
  },
  'phi-grid': {
    label: 'شبكة فاي',
    en: 'Phi Grid',
    note: 'توزيع 1 : 0.618 : 1 يضيّق الشريط الأوسط مقارنة بالأثلاث، ويبرز الموضوع في مساحة أهدأ.',
  },
  spiral: {
    label: 'الحلزون الذهبي',
    en: 'Golden Spiral',
    note: 'مسار منحن يقود النظر تدريجيا نحو نقطة التركيز؛ يمكنك تدويره في 8 اتجاهات ليوافق حركة المشهد.',
  },
  diagonals: {
    label: 'الأقطار',
    en: 'Diagonals',
    note: 'الخطوط المائلة توحي بالحركة والحيوية أكثر من الخطوط الأفقية والعمودية الساكنة.',
  },
  triangles: {
    label: 'المثلثات الذهبية',
    en: 'Golden Triangles',
    note: 'تعتمد على قطر رئيس وخطين عموديين من الزاويتين، وتناسب المشاهد ذات العناصر المائلة أو الطرق.',
  },
  center: {
    label: 'المركز والتناظر',
    en: 'Center & Symmetry',
    note: 'التوسيط المتماثل خيار قوي للمباني والوجوه المباشرة، ويعطي إحساسا بالوقار أو الثبات.',
  },
  rabatment: {
    label: 'مربعا الإطار',
    en: 'Rabatment',
    note: 'طَيّ الضلع القصير داخل المستطيل يكشف مربعين متداخلين يحددان مناطق توازن طبيعية للعين.',
  },
};

/** Artwork overlay stroke colours (kept in pure data module as subject matter). */
export const OVERLAY_COLORS = [
  { id: 'white', label: 'أبيض', hex: '#ffffff', shadow: '#000000' },
  { id: 'gold', label: 'ذهبي', hex: '#f5c542', shadow: '#1a1a1a' },
  { id: 'cyan', label: 'سماوي', hex: '#38bdf8', shadow: '#082032' },
  { id: 'coral', label: 'مرجاني', hex: '#fb7185', shadow: '#1f0a10' },
  { id: 'ink', label: 'داكن', hex: '#111827', shadow: '#ffffff' },
] as const;

export type OverlayColorId = (typeof OVERLAY_COLORS)[number]['id'];

export const PHI = (1 + Math.sqrt(5)) / 2;
const INV_PHI = 1 / PHI; // ≈ 0.6180339887
const PHI_OFFSET = 1 / (2 + INV_PHI); // ≈ 0.3819660113

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Generates points along a Golden Spiral inscribed in `[0, w] x [0, h]`.
 * `corner` accepts 0..7 (8 orientations: 4 corners × 2 mirror/chirality directions).
 */
export function spiralPoints(w: number, h: number, corner = 0): Point[] {
  const orient = ((Math.round(corner) % 8) + 8) % 8;
  const flipX = (orient & 1) !== 0;
  const flipY = (orient & 2) !== 0;
  const swapRot = (orient & 4) !== 0;

  // Build canonical golden rectangle subdivision inside [0, 1] x [0, 1]
  // Using 9 nested quarter-arcs converging to the golden eye.
  let x0 = 0;
  let y0 = 0;
  let rw = 1;
  let rh = 1;

  const raw: Point[] = [];
  const stepsPerArc = 14;
  // Direction cycle: 0 = left square, 1 = top square, 2 = right square, 3 = bottom square
  for (let i = 0; i < 9; i++) {
    const dir = i % 4;
    let cx = 0;
    let cy = 0;
    let rx = 0;
    let ry = 0;
    let startA = 0;
    let endA = 0;

    if (dir === 0) {
      const sqW = rw * INV_PHI;
      cx = x0 + sqW;
      cy = y0 + rh;
      rx = sqW;
      ry = rh;
      startA = Math.PI;
      endA = Math.PI * 1.5;
      x0 += sqW;
      rw -= sqW;
    } else if (dir === 1) {
      const sqH = rh * INV_PHI;
      cx = x0;
      cy = y0 + sqH;
      rx = rw;
      ry = sqH;
      startA = Math.PI * 1.5;
      endA = Math.PI * 2;
      y0 += sqH;
      rh -= sqH;
    } else if (dir === 2) {
      const sqW = rw * INV_PHI;
      cx = x0 + rw - sqW;
      cy = y0;
      rx = sqW;
      ry = rh;
      startA = 0;
      endA = Math.PI * 0.5;
      rw -= sqW;
    } else {
      const sqH = rh * INV_PHI;
      cx = x0 + rw;
      cy = y0 + rh - sqH;
      rx = rw;
      ry = sqH;
      startA = Math.PI * 0.5;
      endA = Math.PI;
      rh -= sqH;
    }

    const startStep = i === 0 ? 0 : 1;
    for (let s = startStep; s <= stepsPerArc; s++) {
      const t = s / stepsPerArc;
      const a = startA + (endA - startA) * t;
      let u = cx + Math.cos(a) * rx;
      let v = cy + Math.sin(a) * ry;
      if (swapRot) {
        // Transpose inside unit square to get the 4 alternate chirality orientations
        const tmp = u;
        u = v;
        v = tmp;
      }
      if (flipX) u = 1 - u;
      if (flipY) v = 1 - v;
      raw.push({ x: u * w, y: v * h });
    }
  }
  return raw;
}

/**
 * Returns the list of segments/paths/circles for a composition overlay inside `w × h`.
 */
export function overlay(
  kind: OverlayKind,
  w: number,
  h: number,
  options: OverlayOptions = {},
): OverlayShape[] {
  const shapes: OverlayShape[] = [];
  if (w <= 0 || h <= 0) return shapes;

  const orient =
    options.orientation !== undefined
      ? options.orientation
      : (options.corner ?? 0) + (options.flip ? 4 : 0);

  if (kind === 'thirds') {
    const x1 = w / 3;
    const x2 = (2 * w) / 3;
    const y1 = h / 3;
    const y2 = (2 * h) / 3;
    shapes.push(
      { kind: 'line', x1, y1: 0, x2: x1, y2: h },
      { kind: 'line', x1: x2, y1: 0, x2: x2, y2: h },
      { kind: 'line', x1: 0, y1, x2: w, y2: y1 },
      { kind: 'line', x1: 0, y1: y2, x2: w, y2: y2 },
      { kind: 'circle', cx: x1, cy: y1, r: Math.min(w, h) * 0.014 },
      { kind: 'circle', cx: x2, cy: y1, r: Math.min(w, h) * 0.014 },
      { kind: 'circle', cx: x1, cy: y2, r: Math.min(w, h) * 0.014 },
      { kind: 'circle', cx: x2, cy: y2, r: Math.min(w, h) * 0.014 },
    );
  } else if (kind === 'golden' || kind === 'phi-grid') {
    const f = kind === 'golden' ? PHI_OFFSET : 1 / (2 + INV_PHI);
    const x1 = w * f;
    const x2 = w * (1 - f);
    const y1 = h * f;
    const y2 = h * (1 - f);
    shapes.push(
      { kind: 'line', x1, y1: 0, x2: x1, y2: h },
      { kind: 'line', x1: x2, y1: 0, x2: x2, y2: h },
      { kind: 'line', x1: 0, y1, x2: w, y2: y1 },
      { kind: 'line', x1: 0, y1: y2, x2: w, y2: y2 },
    );
    if (kind === 'golden') {
      // Also mark outer harmonic divisions for classic golden section feel
      shapes.push(
        { kind: 'circle', cx: x1, cy: y1, r: Math.min(w, h) * 0.014 },
        { kind: 'circle', cx: x2, cy: y1, r: Math.min(w, h) * 0.014 },
        { kind: 'circle', cx: x1, cy: y2, r: Math.min(w, h) * 0.014 },
        { kind: 'circle', cx: x2, cy: y2, r: Math.min(w, h) * 0.014 },
      );
    } else {
      // Phi-grid subtle center band hint
      shapes.push(
        { kind: 'line', x1: w * 0.5, y1: 0, x2: w * 0.5, y2: h, dashed: true, weight: 0.7 },
        { kind: 'line', x1: 0, y1: h * 0.5, x2: w, y2: h * 0.5, dashed: true, weight: 0.7 },
      );
    }
  } else if (kind === 'spiral') {
    const pts = spiralPoints(w, h, orient);
    if (pts.length > 1) {
      const d = pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ');
      shapes.push({ kind: 'path', d, weight: 1.5 });
      const eye = pts[pts.length - 1];
      shapes.push({ kind: 'circle', cx: eye.x, cy: eye.y, r: Math.min(w, h) * 0.016 });
    }
    // Add subtle main subdivision line matching orientation
    const o = ((Math.round(orient) % 8) + 8) % 8;
    const flipX = (o & 1) !== 0;
    const flipY = (o & 2) !== 0;
    const swap = (o & 4) !== 0;
    if (!swap) {
      const lx = flipX ? w * (1 - INV_PHI) : w * INV_PHI;
      shapes.push({ kind: 'line', x1: lx, y1: 0, x2: lx, y2: h, dashed: true, weight: 0.75 });
    } else {
      const ly = flipY ? h * (1 - INV_PHI) : h * INV_PHI;
      shapes.push({ kind: 'line', x1: 0, y1: ly, x2: w, y2: ly, dashed: true, weight: 0.75 });
    }
  } else if (kind === 'diagonals') {
    shapes.push(
      { kind: 'line', x1: 0, y1: 0, x2: w, y2: h },
      { kind: 'line', x1: w, y1: 0, x2: 0, y2: h },
    );
    // Baroque / reciprocal diagonals from short-side squares
    const s = Math.min(w, h);
    if (w >= h) {
      shapes.push(
        { kind: 'line', x1: 0, y1: h, x2: s, y2: 0, dashed: true, weight: 0.8 },
        { kind: 'line', x1: w, y1: h, x2: w - s, y2: 0, dashed: true, weight: 0.8 },
      );
    } else {
      shapes.push(
        { kind: 'line', x1: 0, y1: 0, x2: w, y2: s, dashed: true, weight: 0.8 },
        { kind: 'line', x1: 0, y1: h, x2: w, y2: h - s, dashed: true, weight: 0.8 },
      );
    }
  } else if (kind === 'center') {
    shapes.push(
      { kind: 'line', x1: w / 2, y1: 0, x2: w / 2, y2: h },
      { kind: 'line', x1: 0, y1: h / 2, x2: w, y2: h / 2 },
      { kind: 'circle', cx: w / 2, cy: h / 2, r: Math.min(w, h) * 0.25, weight: 0.85 },
      { kind: 'circle', cx: w / 2, cy: h / 2, r: Math.min(w, h) * 0.015 },
    );
  } else if (kind === 'triangles') {
    const flip = (Math.round(orient) & 1) !== 0;
    // Main diagonal (A -> B) and perpendiculars from the other two corners
    const ax = flip ? w : 0;
    const ay = 0;
    const bx = flip ? 0 : w;
    const by = h;
    shapes.push({ kind: 'line', x1: ax, y1: ay, x2: bx, y2: by });

    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const project = (px: number, py: number): Point => {
      const t = ((px - ax) * dx + (py - ay) * dy) / len2;
      return { x: ax + t * dx, y: ay + t * dy };
    };

    const c1 = { x: flip ? 0 : w, y: 0 };
    const c2 = { x: flip ? w : 0, y: h };
    const p1 = project(c1.x, c1.y);
    const p2 = project(c2.x, c2.y);

    shapes.push(
      { kind: 'line', x1: c1.x, y1: c1.y, x2: p1.x, y2: p1.y },
      { kind: 'line', x1: c2.x, y1: c2.y, x2: p2.x, y2: p2.y },
      { kind: 'circle', cx: p1.x, cy: p1.y, r: Math.min(w, h) * 0.014 },
      { kind: 'circle', cx: p2.x, cy: p2.y, r: Math.min(w, h) * 0.014 },
    );
  } else if (kind === 'rabatment') {
    if (w >= h) {
      shapes.push(
        { kind: 'line', x1: h, y1: 0, x2: h, y2: h },
        { kind: 'line', x1: w - h, y1: 0, x2: w - h, y2: h },
        { kind: 'line', x1: 0, y1: 0, x2: h, y2: h, dashed: true, weight: 0.7 },
        { kind: 'line', x1: w, y1: 0, x2: w - h, y2: h, dashed: true, weight: 0.7 },
      );
    } else {
      shapes.push(
        { kind: 'line', x1: 0, y1: w, x2: w, y2: w },
        { kind: 'line', x1: 0, y1: h - w, x2: w, y2: h - w },
        { kind: 'line', x1: 0, y1: 0, x2: w, y2: w, dashed: true, weight: 0.7 },
        { kind: 'line', x1: 0, y1: h, x2: w, y2: h - w, dashed: true, weight: 0.7 },
      );
    }
  }

  return shapes;
}

/**
 * Computes a crop rectangle inside `w × h` with a given aspect ratio and focus point.
 * `ratio` may be a positive number (width/height) or a preset id like `'4:5'`, `'A4'`, `'free'`.
 * `focus` may be normalized `[0..1]` or pixel coordinates; defaults to center `{ x: 0.5, y: 0.5 }`.
 */
export function cropRect(
  w: number,
  h: number,
  ratio: number | CropRatioId,
  focus: Point = { x: 0.5, y: 0.5 },
  scale = 1,
): CropRect {
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  const k = clamp(scale, 0.2, 1);

  let targetRatio: number | null = null;
  if (typeof ratio === 'number') {
    targetRatio = ratio > 0 && Number.isFinite(ratio) ? ratio : null;
  } else {
    const preset = CROP_RATIOS.find((r) => r.id === ratio);
    targetRatio = preset?.ratio ?? null;
  }

  let cw: number;
  let ch: number;
  if (targetRatio === null) {
    cw = safeW * k;
    ch = safeH * k;
  } else {
    if (safeW / safeH >= targetRatio) {
      ch = safeH * k;
      cw = ch * targetRatio;
    } else {
      cw = safeW * k;
      ch = cw / targetRatio;
    }
  }

  const fx = focus.x <= 1 && focus.x >= 0 ? focus.x * safeW : focus.x;
  const fy = focus.y <= 1 && focus.y >= 0 ? focus.y * safeH : focus.y;

  const x = clamp(fx - cw / 2, 0, Math.max(0, safeW - cw));
  const y = clamp(fy - ch / 2, 0, Math.max(0, safeH - ch));

  return { x, y, w: cw, h: ch };
}

/**
 * Finds the nearest Rule-of-Thirds power point to `point` inside `w × h`.
 */
export function nearestPower(
  point: Point,
  w: number,
  h: number,
): { point: Point; dist: number; normDist: number; label: string } {
  const powers: { pt: Point; label: string }[] = [
    { pt: { x: w / 3, y: h / 3 }, label: 'أعلى اليسار' },
    { pt: { x: (2 * w) / 3, y: h / 3 }, label: 'أعلى اليمين' },
    { pt: { x: w / 3, y: (2 * h) / 3 }, label: 'أسفل اليسار' },
    { pt: { x: (2 * w) / 3, y: (2 * h) / 3 }, label: 'أسفل اليمين' },
  ];

  let best = powers[0];
  let bestDist = Infinity;
  for (const p of powers) {
    const d = Math.hypot(point.x - p.pt.x, point.y - p.pt.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  const diag = Math.hypot(w, h) || 1;
  return {
    point: best.pt,
    dist: bestDist,
    normDist: bestDist / diag,
    label: best.label,
  };
}

/** Built-in procedural art scenes whose main subject can be repositioned. */
export type BuiltinSceneId = 'wadi-rum' | 'olive-hill' | 'stone-alley' | 'sea-boat' | 'window-still';

export interface BuiltinScene {
  id: BuiltinSceneId;
  label: string;
  subjectLabel: string;
  defaultSubject: Point; // normalized 0..1
  skyTop: string;
  skyBottom: string;
  horizonY: number; // 0..1
  groundTop: string;
  groundBottom: string;
  accent: string;
  dark: string;
  light: string;
}

export const BUILTIN_SCENES: readonly BuiltinScene[] = [
  {
    id: 'wadi-rum',
    label: 'صحراء وادي رم',
    subjectLabel: 'الجمل والرحّال',
    defaultSubject: { x: 0.66, y: 0.67 },
    skyTop: '#2b4c7e',
    skyBottom: '#f2b880',
    horizonY: 0.56,
    groundTop: '#d47c4a',
    groundBottom: '#8c3f23',
    accent: '#f7d794',
    dark: '#3b1c12',
    light: '#fff4e0',
  },
  {
    id: 'olive-hill',
    label: 'شجرة زيتون على تلة',
    subjectLabel: 'شجرة الزيتون',
    defaultSubject: { x: 0.34, y: 0.58 },
    skyTop: '#4a7c9b',
    skyBottom: '#dce8e2',
    horizonY: 0.62,
    groundTop: '#7b9454',
    groundBottom: '#4b5f33',
    accent: '#e9c46a',
    dark: '#2a361e',
    light: '#f5f2e6',
  },
  {
    id: 'stone-alley',
    label: 'ممر حجري قديم',
    subjectLabel: 'الفانوس المعلّق',
    defaultSubject: { x: 0.62, y: 0.36 },
    skyTop: '#314e6b',
    skyBottom: '#9db7c9',
    horizonY: 0.52,
    groundTop: '#c9b79c',
    groundBottom: '#7d6b57',
    accent: '#e79e4f',
    dark: '#352b22',
    light: '#f7efe3',
  },
  {
    id: 'sea-boat',
    label: 'قارب عند الغروب',
    subjectLabel: 'القارب الشراعي',
    defaultSubject: { x: 0.36, y: 0.61 },
    skyTop: '#263859',
    skyBottom: '#e59866',
    horizonY: 0.54,
    groundTop: '#2e6f86',
    groundBottom: '#163547',
    accent: '#f4d06f',
    dark: '#10212b',
    light: '#fbf3e4',
  },
  {
    id: 'window-still',
    label: 'إبريق قرب النافذة',
    subjectLabel: 'الإبريق الفخاري',
    defaultSubject: { x: 0.64, y: 0.65 },
    skyTop: '#354f52',
    skyBottom: '#52796f',
    horizonY: 0.72,
    groundTop: '#b08968',
    groundBottom: '#6f4e37',
    accent: '#e09f3e',
    dark: '#261c15',
    light: '#f2e8cf',
  },
] as const;

/** "رتّب المشهد" (Arrange the Scene) exercises: 8 expressive prompts with movable elements. */
export type SceneElementId = 'sun' | 'hill' | 'tree' | 'person';

export interface SceneElementState {
  id: SceneElementId;
  label: string;
  x: number; // 0..1
  y: number; // 0..1
  scale: number; // 0.6..1.5
}

export interface ArrangeExercise {
  id: string;
  idea: string;
  en: string;
  prompt: string;
  hint: string;
  initial: SceneElementState[];
}

export const ARRANGE_COLORS = {
  skyTop: '#335c81',
  skyBottom: '#f2d0a4',
  sun: '#f7b267',
  sunGlow: '#fde68a',
  hillFar: '#6b8e78',
  hillNear: '#4a6b53',
  ground: '#3d5a45',
  trunk: '#5c3d2e',
  foliage: '#2d4f38',
  person: '#1f2937',
  personAccent: '#c85a32',
  guide: '#ffffff',
} as const;

export const ARRANGE_EXERCISES: readonly ArrangeExercise[] = [
  {
    id: 'unity',
    idea: 'وحدة',
    en: 'Unity',
    prompt: 'رتّب العناصر لتبدو وكأنها تنتمي لمجموعة واحدة مترابطة داخل الإطار.',
    hint: 'جرّب تقريب الشجرة والشخص والتلة ضمن منطقة بصرية واحدة، أو اجعل الشمس تربط بينهما.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.16, y: 0.2, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.82, y: 0.78, scale: 1 },
      { id: 'tree', label: 'الشجرة', x: 0.22, y: 0.72, scale: 1 },
      { id: 'person', label: 'الشخص', x: 0.84, y: 0.74, scale: 1 },
    ],
  },
  {
    id: 'motion',
    idea: 'حركة',
    en: 'Movement',
    prompt: 'أعطِ المشهد إحساسا بالحركة والانتقال من طرف إلى آخر.',
    hint: 'ترك مساحة فارغة أمام الشخص وتوزيع العناصر على خط مائل يخلق مسارا لحركة العين.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.5, y: 0.22, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.5, y: 0.76, scale: 1 },
      { id: 'tree', label: 'الشجرة', x: 0.45, y: 0.68, scale: 1 },
      { id: 'person', label: 'الشخص', x: 0.55, y: 0.72, scale: 1 },
    ],
  },
  {
    id: 'calm',
    idea: 'هدوء',
    en: 'Calmness',
    prompt: 'صمّم تكوينا هادئا يبعث على السكينة والاستقرار.',
    hint: 'الخطوط الأفقية المستقرة والمساحة السماوية الواسعة وتوازن الكتل تمنح هدوءا بصريا.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.85, y: 0.18, scale: 1.3 },
      { id: 'hill', label: 'التلة', x: 0.24, y: 0.65, scale: 1.3 },
      { id: 'tree', label: 'الشجرة', x: 0.76, y: 0.66, scale: 1.2 },
      { id: 'person', label: 'الشخص', x: 0.3, y: 0.76, scale: 1.1 },
    ],
  },
  {
    id: 'power',
    idea: 'قوة',
    en: 'Power',
    prompt: 'اجعل أحد العناصر يبدو مهيمنا وقوي الحضور في المشهد.',
    hint: 'تكبير العنصر الرئيس ووضعه قرب نقطة قوة أو في المركز مع تقليص العناصر المحيطة يرفع من ثقله البصري.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.22, y: 0.28, scale: 0.9 },
      { id: 'hill', label: 'التلة', x: 0.5, y: 0.8, scale: 0.9 },
      { id: 'tree', label: 'الشجرة', x: 0.35, y: 0.74, scale: 0.85 },
      { id: 'person', label: 'الشخص', x: 0.68, y: 0.76, scale: 0.85 },
    ],
  },
  {
    id: 'solitude',
    idea: 'عزلة',
    en: 'Solitude',
    prompt: 'أبرِز شعور العزلة والاتساع حول الشخص في المشهد.',
    hint: 'تصغير الشخص وإحاطته بمساحة فارغة كبيرة (فضاء سلبي) بعيدا عن بقية العناصر يبرز إحساس العزلة.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.48, y: 0.26, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.46, y: 0.75, scale: 1 },
      { id: 'tree', label: 'الشجرة', x: 0.42, y: 0.7, scale: 1 },
      { id: 'person', label: 'الشخص', x: 0.52, y: 0.73, scale: 1.1 },
    ],
  },
  {
    id: 'tension',
    idea: 'توتر وتشويق',
    en: 'Tension',
    prompt: 'أحدث توترا بصريا يجعل المشاهد يتساءل عما سيحدث بعد لحظة.',
    hint: 'وضع عنصر قريب جدا من حافة الإطار أو خلق عدم توازن مقصود بين طرفَي الصورة يولّد توترا.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.5, y: 0.25, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.5, y: 0.78, scale: 1 },
      { id: 'tree', label: 'الشجرة', x: 0.34, y: 0.72, scale: 1 },
      { id: 'person', label: 'الشخص', x: 0.66, y: 0.74, scale: 1 },
    ],
  },
  {
    id: 'depth',
    idea: 'عمق ومسافة',
    en: 'Depth',
    prompt: 'أظهر طبقات واضحة بين المقدمة والوسط والخلفية لتبدو الصورة عميقة.',
    hint: 'اختلاف الأحجام (عنصر كبير في المقدمة وعنصر أصغر أبعد قليلا قرب الأفق) يصنع إحساسا بالعمق.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.72, y: 0.24, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.5, y: 0.76, scale: 1 },
      { id: 'tree', label: 'الشجرة', x: 0.32, y: 0.74, scale: 1 },
      { id: 'person', label: 'الشخص', x: 0.64, y: 0.74, scale: 1 },
    ],
  },
  {
    id: 'dialogue',
    idea: 'حوار وتقابل',
    en: 'Dialogue',
    prompt: 'ابنِ علاقة بصرية واضحة بين عنصرين متقابلين في المشهد.',
    hint: 'وضع الشخص والشجرة على طرفين متقابلين بارتفاع متقارب يسمح للعين بالتنقل بينهما ذهابا وإيابا.',
    initial: [
      { id: 'sun', label: 'الشمس', x: 0.2, y: 0.2, scale: 1 },
      { id: 'hill', label: 'التلة', x: 0.7, y: 0.78, scale: 1.1 },
      { id: 'tree', label: 'الشجرة', x: 0.52, y: 0.7, scale: 1.1 },
      { id: 'person', label: 'الشخص', x: 0.58, y: 0.74, scale: 0.9 },
    ],
  },
] as const;

export interface ArrangementEffect {
  summary: string;
  observations: string[];
  balance: number; // -1 (left heavy) .. +1 (right heavy)
}

/**
 * Describes the visual effect of the student's arrangement neutrally and constructively,
 * never claiming one single arrangement is the only right answer.
 */
export function describeArrangement(
  elements: readonly SceneElementState[],
  ideaId: string,
): ArrangementEffect {
  const byId = new Map(elements.map((e) => [e.id, e]));
  const person = byId.get('person')!;
  const tree = byId.get('tree')!;
  const sun = byId.get('sun')!;
  const hill = byId.get('hill')!;

  const observations: string[] = [];

  // Visual weight balance (-1 left .. +1 right)
  let totalW = 0;
  let weightedX = 0;
  for (const el of elements) {
    const base = el.id === 'hill' ? 2.0 : el.id === 'tree' ? 1.5 : el.id === 'sun' ? 1.1 : 1.0;
    const w = base * el.scale * el.scale;
    totalW += w;
    weightedX += (el.x - 0.5) * 2 * w;
  }
  const balance = clamp(weightedX / (totalW || 1), -1, 1);

  if (Math.abs(balance) < 0.16) {
    observations.push('الثقل البصري متوازن بين اليمين واليسار، مما يمنح التكوين ثباتا وهدوءا.');
  } else if (balance > 0) {
    observations.push('تتركّز الكتلة البصرية في الجهة اليمنى، فتُفتح مساحة فارغة (فضاء سلبي) نحو اليسار.');
  } else {
    observations.push('تتركّز الكتلة البصرية في الجهة اليسرى، وتجذب المساحة المفتوحة يمينا نظر المشاهد.');
  }

  // Distance between person and tree
  const ptDist = Math.hypot(person.x - tree.x, person.y - tree.y);
  if (ptDist < 0.18) {
    observations.push('قرب الشخص من الشجرة يجمعهما في كتلة واحدة متآلفة ويقوّي الإحساس بالوحدة أو الحماية.');
  } else if (ptDist > 0.46) {
    observations.push('التباعد الواضح بين الشخص والشجرة يخلق مساحة مفتوحة بينهما ويدعو العين للتنقل من طرف لآخر.');
  }

  // Edge proximity (tension)
  const nearEdge = elements.some((e) => e.x < 0.12 || e.x > 0.88);
  if (nearEdge) {
    observations.push('اقتراب أحد العناصر من حافة الإطار يضيف توترا بصريا وإحساسا بأن المشهد يمتد خارج الصورة.');
  }

  // Scale contrast (depth / dominance)
  const scales = elements.map((e) => e.scale);
  const scaleSpan = Math.max(...scales) - Math.min(...scales);
  if (scaleSpan >= 0.45) {
    const largest = elements.reduce((a, b) => (b.scale > a.scale ? b : a));
    observations.push(`التباين الكبير في الأحجام يبرز «${largest.label}» كعنصر مهيمن ويُظهر عمقا بين القريب والبعيد.`);
  }

  // Diagonal line check across sun -> tree -> person
  const slope1 = (tree.y - sun.y) / (Math.abs(tree.x - sun.x) + 0.05);
  const slope2 = (person.y - tree.y) / (Math.abs(person.x - tree.x) + 0.05);
  if (Math.abs(sun.x - person.x) > 0.35 && Math.sign(slope1) === Math.sign(slope2) && Math.abs(slope1) > 0.35) {
    observations.push('تدرّج العناصر على مسار مائل يوجّه حركة العين بسلاسة داخل اللوحة.');
  }

  // Nearest power point for person
  const pPower = nearestPower({ x: person.x * 100, y: person.y * 100 }, 100, 100);
  if (pPower.normDist < 0.09) {
    observations.push(`الشخص قريب من نقطة تقاطع الأثلاث (${pPower.label})، ما يجعله محطة جذب طبيعية للعين.`);
  } else if (Math.hypot(person.x - 0.5, person.y - 0.5) < 0.1) {
    observations.push('توسيط الشخص في قلب الإطار يمنحه حضورا مباشرا ومستقرا.');
  }

  // Idea-specific gentle reflection (never right/wrong!)
  let summary = 'هذا الترتيب يعطي قراءة واضحة للمشهد. جرّب تعديل حجم عنصر واحد أو إبعاده وقارن كيف يتغير الإحساس.';
  if (ideaId === 'unity') {
    summary = ptDist < 0.25
      ? 'التقارب بين العناصر يجمعها في مجموعة متماسكة. يمكنك اختبار تأثير تقريب الشمس أو إبعادها لتعديل الترابط.'
      : 'العناصر موزعة الآن على مسافات أوسع؛ جرّب تقريبها أو ربطها عبر التلة لتلاحظ كيف تتشكّل الوحدة البصرية.';
  } else if (ideaId === 'motion') {
    summary = Math.abs(balance) > 0.2
      ? 'عدم التماثل وترك مساحة فارغة في أحد الجانبين يمنح المشهد اندفاعا وحركة واضحة.'
      : 'التوازن الحالي هادئ ومستقر؛ لإبراز الحركة أكثر، جرّب إزاحة العناصر نحو أحد الطرفين وتشكيل خط مائل.';
  } else if (ideaId === 'calm') {
    summary = Math.abs(balance) < 0.2 && !nearEdge
      ? 'التوازن المستقر والابتعاد عن الحواف يمنحان المشهد هدوءا ملموسا. لاحظ كيف يؤثر ارتفاع الشمس في مزاج اللوحة.'
      : 'المشهد يحمل طاقة حركية ملحوظة الآن؛ جرّب تهدئة الأحجام وتوزيع الكتلة بتوازن أهدأ وقارن النتيجة.';
  } else if (ideaId === 'power') {
    summary = scaleSpan >= 0.4
      ? 'الفرق الواضح في الحجم يمنح العنصر الأكبر سطوة وحضورا قويا أمام باقي المشهد.'
      : 'العناصر متقاربة في الحجم؛ جرّب تكبير العنصر الذي تريد إبراز قوته وتقليص ما حوله لتقوية الهيمنة البصرية.';
  } else if (ideaId === 'solitude') {
    summary = ptDist > 0.4 && person.scale <= 0.9
      ? 'صغر حجم الشخص مع المساحة المفتوحة حوله يعكسان إحساسا عميقا بالعزلة والاتساع.'
      : 'قرب الشخص من بقية العناصر يضفي أنسا على المشهد؛ لإبراز العزلة، جرّب تصغيره وإبعاده إلى مساحة مفتوحة.';
  } else if (ideaId === 'tension') {
    summary = nearEdge || Math.abs(balance) > 0.35
      ? 'الميل القوي نحو الحافة أو كسر التوازن يولّد توترا مشوّقا يدفع العين للبحث عن الاستقرار.'
      : 'التكوين متزن نسبيا الآن؛ جرّب دفع عنصر قرب الحافة أو إمالة الثقل لجهة واحدة لرفع التوتر البصري.';
  } else if (ideaId === 'depth') {
    summary = scaleSpan >= 0.4 && Math.abs(tree.y - person.y) > 0.08
      ? 'الجمع بين تفاوت الأحجام وتدرّج الارتفاع الرأسي يصنع طبقات واضحة من القريب إلى البعيد.'
      : 'لتقوية الإحساس بالعمق، جرّب جعل أحد العناصر أكبر وأقرب للأسفل والآخر أصغر وأقرب للأفق.';
  } else if (ideaId === 'dialogue') {
    summary = ptDist > 0.25 && ptDist < 0.65 && Math.abs(tree.y - person.y) < 0.14
      ? 'تقابل الشخص والشجرة على مستوى متقارب يبني حوارا بصريا متزنا بين طرفي الصورة.'
      : 'جرّب وضع عنصرين متقابلين على ارتفاع متقارب مع مسافة تنفّس بينهما لتعزيز الإحساس بالحوار.';
  }

  // Keep reference to hill so unused warning never triggers & add subtle note if hill is high
  if (hill.y < 0.6) {
    observations.push('رفع التلة يضغّط مساحة السماء ويُبرز حضور الأرض والكتلة.');
  }

  return { summary, observations: observations.slice(0, 4), balance };
}

/** Viewpoints and framing guide entries (with abstract schematic parameters). */
export interface FramingGuideItem {
  id: string;
  title: string;
  en: string;
  category: 'framing' | 'angle';
  effect: string;
  whenToUse: string;
}

export const FRAMING_GUIDE: readonly FramingGuideItem[] = [
  {
    id: 'wide',
    title: 'لقطة واسعة',
    en: 'Wide Shot',
    category: 'framing',
    effect: 'تُظهر المكان كاملا وعلاقة الشخص بالبيئة المحيطة.',
    whenToUse: 'في بداية القصة أو لإبراز العزلة أو ضخامة المكان.',
  },
  {
    id: 'medium',
    title: 'لقطة متوسطة',
    en: 'Medium Shot',
    category: 'framing',
    effect: 'توازن بين لغة الجسد والتعابير وبين خلفية المشهد.',
    whenToUse: 'في الحوارات اليومية والمشاهد الوثائقية والعملية.',
  },
  {
    id: 'closeup',
    title: 'لقطة قريبة',
    en: 'Close-Up',
    category: 'framing',
    effect: 'تركّز الانتباه كليا على الانفعال أو التفاصيل الدقيقة.',
    whenToUse: 'لإبراز المشاعر أو ملمس مادة أو تفصيل حاسم.',
  },
  {
    id: 'natural-frame',
    title: 'التأطير الطبيعي',
    en: 'Frame within a Frame',
    category: 'framing',
    effect: 'تستخدم نافذة أو قوسا أو أغصانا لتوجيه العين وإضافة عمق.',
    whenToUse: 'لعزل الموضوع داخل مشهد مزدحم وإظهار طبقات المكان.',
  },
  {
    id: 'eye-level',
    title: 'مستوى العين',
    en: 'Eye Level',
    category: 'angle',
    effect: 'تضع المشاهد في موقع مساو للموضوع وتمنح صدقا وحيادا.',
    whenToUse: 'في الصور الشخصية والوثائقية والتواصل المباشر.',
  },
  {
    id: 'low-angle',
    title: 'زاوية منخفضة',
    en: 'Low Angle',
    category: 'angle',
    effect: 'تنظر للأعلى فتجعل الموضوع يبدو أكبر وأقوى وأكثر هيبة.',
    whenToUse: 'لتصوير المباني الشاهقة أو إبراز القوة والثقة.',
  },
  {
    id: 'high-angle',
    title: 'زاوية مرتفعة',
    en: 'High Angle',
    category: 'angle',
    effect: 'تنظر للأسفل فتُصغّر الموضوع وتكشف تخطيط المكان حوله.',
    whenToUse: 'لإظهار الضعف أو الوحدة أو توضيح ترتيب العناصر.',
  },
] as const;
