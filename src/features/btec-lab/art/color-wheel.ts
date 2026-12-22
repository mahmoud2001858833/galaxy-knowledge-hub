import {
  HARMONIES,
  colorName,
  distance,
  harmonyHues,
  hexToRgb,
  hslToHex,
  hslToRgb,
  isHex,
  mixOklab,
  oklchToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
  wrapHue,
  type Harmony,
  type RGB,
} from './color';

/** Pure logic and colour data for ColorWheelLab. No React, no DOM. */

export type WheelMode = 'ryb' | 'hsl' | 'oklch';

export interface SavedPalette {
  name: string;
  colors: string[];
}

export const MAX_SAVED_PALETTES = 24;
export const SHARED_PALETTES_KEY = 'art-palettes';

/**
 * Painter's RYB wheel angle (0° Red, 120° Yellow, 240° Blue) mapped to standard HSL hue degrees.
 * Red (0°) faces Green (120° HSL), Yellow (120°) faces Violet (290° HSL), Blue (240°) faces Orange (30° HSL).
 */
export const RYB_TO_HUE: readonly (readonly [number, number])[] = [
  [0, 0],
  [30, 15],
  [60, 30],
  [90, 45],
  [120, 60],
  [150, 88],
  [180, 125],
  [210, 182],
  [240, 232],
  [270, 265],
  [300, 290],
  [330, 330],
  [360, 360],
];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Interpolate an RYB wheel angle (0–360) into an RGB/HSL hue angle (0–360). */
export function rybToHue(rybDeg: number): number {
  const a = wrapHue(rybDeg);
  for (let i = 0; i < RYB_TO_HUE.length - 1; i++) {
    const [x0, y0] = RYB_TO_HUE[i];
    const [x1, y1] = RYB_TO_HUE[i + 1];
    if (a >= x0 && a <= x1) {
      const t = (a - x0) / (x1 - x0);
      return wrapHue(y0 + (y1 - y0) * t);
    }
  }
  return a;
}

/** Inverse mapping: RGB/HSL hue angle (0–360) back to RYB wheel angle (0–360). */
export function hueToRyb(hueDeg: number): number {
  const h = wrapHue(hueDeg);
  for (let i = 0; i < RYB_TO_HUE.length - 1; i++) {
    const [x0, y0] = RYB_TO_HUE[i];
    const [x1, y1] = RYB_TO_HUE[i + 1];
    if (h >= y0 && h <= y1) {
      const t = (h - y0) / (y1 - y0);
      return wrapHue(x0 + (x1 - x0) * t);
    }
  }
  return h;
}

/** Convert a wheel angle, saturation (0–1), and lightness (0–1) to a hex colour in the active wheel model. */
export function wheelColorAt(angle: number, saturation: number, lightness: number, mode: WheelMode): string {
  const s = clamp(saturation, 0, 1);
  const l = clamp(lightness, 0.05, 0.95);
  if (mode === 'ryb') {
    return hslToHex(rybToHue(angle), s, l);
  }
  if (mode === 'oklch') {
    // Map lightness 0..1 to perceptual OKLab L 0.15..0.93 and saturation to chroma 0..0.28
    const okL = 0.14 + l * 0.78;
    const okC = s * 0.27;
    return rgbToHex(oklchToRgb(okL, okC, wrapHue(angle)));
  }
  return hslToHex(wrapHue(angle), s, l);
}

export interface WheelSwatch {
  angle: number;
  hex: string;
  rgb: RGB;
  name: string;
  role: string;
}

/** Compute the harmony swatches for the given wheel angle, saturation, lightness, harmony type, and wheel mode. */
export function buildWheelPalette(
  angle: number,
  saturation: number,
  lightness: number,
  harmony: Harmony,
  mode: WheelMode,
): WheelSwatch[] {
  if (harmony === 'mono') {
    const levels = [
      { l: clamp(lightness - 0.22, 0.12, 0.88), s: clamp(saturation * 0.95, 0.1, 1), role: 'داكن' },
      { l: lightness, s: saturation, role: 'الأساسي' },
      { l: clamp(lightness + 0.16, 0.15, 0.92), s: clamp(saturation * 0.85, 0.08, 1), role: 'متوسط فاتح' },
      { l: clamp(lightness + 0.3, 0.2, 0.95), s: clamp(saturation * 0.65, 0.06, 1), role: 'فاتح' },
    ];
    return levels.map((lv) => {
      const hex = wheelColorAt(angle, lv.s, lv.l, mode);
      const rgb = hexToRgb(hex) ?? [128, 128, 128];
      return { angle: wrapHue(angle), hex, rgb, name: colorName(rgb), role: lv.role };
    });
  }

  const angles = harmonyHues(angle, harmony);
  return angles.map((a, idx) => {
    const hex = wheelColorAt(a, saturation, lightness, mode);
    const rgb = hexToRgb(hex) ?? [128, 128, 128];
    const role = idx === 0 ? 'الأساسي' : `متناسق ${idx + 1}`;
    return { angle: a, hex, rgb, name: colorName(rgb), role };
  });
}

/** Warm half vs cool half on the active wheel. */
export function isWarmAngle(angle: number, mode: WheelMode): boolean {
  const a = wrapHue(angle);
  if (mode === 'ryb') {
    // RYB: Red-Violet (330°) through Red (0°), Orange (60°), Yellow (120°) to Yellow-Green (150°)
    return a >= 330 || a <= 150;
  }
  if (mode === 'oklch') {
    // OKLCH: ~0° is magenta-red, ~30° red, ~60° orange, ~105° yellow
    return a >= 345 || a <= 125;
  }
  // HSL: Red (0°), Orange (30°), Yellow (60°), Magenta-Red (330°)
  return a >= 330 || a <= 90;
}

export interface TintToneShadeStrip {
  tints: string[];
  tones: string[];
  shades: string[];
}

/** Five tints (+white), five tones (+mid-grey), and five shades (+black) in perceptual OKLab steps. */
export function tintsTonesShades(hex: string): TintToneShadeStrip {
  const rgb = hexToRgb(hex) ?? [120, 120, 120];
  const white: RGB = [255, 255, 255];
  const grey: RGB = [128, 128, 128];
  const black: RGB = [18, 18, 18];
  const steps = [0.16, 0.34, 0.52, 0.7, 0.86];
  return {
    tints: steps.map((t) => rgbToHex(mixOklab(rgb, white, t))),
    tones: steps.map((t) => rgbToHex(mixOklab(rgb, grey, t))),
    shades: steps.map((t) => rgbToHex(mixOklab(rgb, black, t))),
  };
}

/**
 * Spectral 6-band Kubelka-Munk subtractive paint mixing model.
 * Bands (approx nm): [430 Violet, 475 Blue, 520 Cyan-Green, 560 Yellow-Green, 600 Orange, 650 Red].
 * Smooth overlapping reflectance curves ensure Blue + Yellow reflects strongly in 520-560nm -> real Green.
 */
const toLinear = (c: number) => {
  const v = clamp(c / 255, 0, 1);
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => {
  const c = clamp(v, 0, 1);
  return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
};

// Map linear RGB [r, g, b] to 6 spectral reflectance bands.
// Yellow pigments strongly absorb 430nm/475nm (blue/violet) while reflecting 520-650nm;
// Blue pigments strongly absorb 600nm/650nm (orange/red) while reflecting 430-560nm.
// Their shared reflectance window around 520-560nm naturally yields a clear green when mixed.
function rgbToSpectrum([r, g, b]: RGB): number[] {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  return [
    clamp(0.03 * lr + 0.01 * lg + 0.96 * lb, 0.008, 0.992), // 430nm Violet
    clamp(0.01 * lr + 0.03 * lg + 0.96 * lb, 0.008, 0.992), // 475nm Blue
    clamp(0.02 * lr + 0.60 * lg + 0.38 * lb, 0.008, 0.992), // 520nm Cyan-Green
    clamp(0.10 * lr + 0.74 * lg + 0.16 * lb, 0.008, 0.992), // 560nm Yellow-Green
    clamp(0.76 * lr + 0.23 * lg + 0.01 * lb, 0.008, 0.992), // 600nm Orange
    clamp(0.97 * lr + 0.02 * lg + 0.01 * lb, 0.008, 0.992), // 650nm Red
  ];
}

// Reconstruct linear RGB from 6 spectral reflectance bands.
function spectrumToRgb(spec: number[]): RGB {
  const [s0, s1, s2, s3, s4, s5] = spec;
  const lr = clamp(0.04 * s0 + 0.0 * s1 + 0.0 * s2 + 0.06 * s3 + 0.30 * s4 + 0.60 * s5, 0, 1);
  const lg = clamp(0.0 * s0 + 0.02 * s1 + 0.44 * s2 + 0.50 * s3 + 0.04 * s4 + 0.0 * s5, 0, 1);
  const lb = clamp(0.42 * s0 + 0.54 * s1 + 0.04 * s2 + 0.0 * s3 + 0.0 * s4 + 0.0 * s5, 0, 1);
  return [fromLinear(lr), fromLinear(lg), fromLinear(lb)];
}

/**
 * Subtractive paint mixing model using Kubelka-Munk K/S absorption-to-scattering ratios across 6 spectral bands.
 * Blue + yellow yields a natural green; adding white tints; adding black shades.
 */
export function mixPaints(parts: { hex: string; amount: number }[]): string {
  const valid = parts
    .filter((p) => p.amount > 0 && isHex(p.hex))
    .map((p) => ({ rgb: hexToRgb(p.hex)!, hex: p.hex.toLowerCase(), amount: p.amount }));

  if (valid.length === 0) return '#f5f2eb';
  if (valid.length === 1) return valid[0].hex;

  const total = valid.reduce((sum, p) => sum + p.amount, 0);
  if (total <= 0) return '#f5f2eb';

  const ks = [0, 0, 0, 0, 0, 0];
  for (const p of valid) {
    const w = p.amount / total;
    const spec = rgbToSpectrum(p.rgb);
    for (let i = 0; i < 6; i++) {
      const r = spec[i];
      const ksBand = ((1 - r) * (1 - r)) / (2 * r);
      ks[i] += w * ksBand;
    }
  }

  const outSpec = ks.map((k) => clamp(1 + k - Math.sqrt(k * k + 2 * k), 0, 1));
  // Slight chroma recovery in green/orange regions to match real acrylic/gouache saturation
  const rgb = spectrumToRgb(outSpec);
  const [h, s, l] = rgbToHsl(rgb);
  const boosted = hslToRgb(h, clamp(s * 1.12, 0, 1), l);
  return rgbToHex(boosted);
}

/** Additive light mixing (screen/stage lights): adds linear RGB intensities proportional to parts. */
export function mixLight(parts: { hex: string; amount: number }[]): string {
  const valid = parts
    .filter((p) => p.amount > 0 && isHex(p.hex))
    .map((p) => ({ rgb: hexToRgb(p.hex)!, amount: p.amount }));

  if (valid.length === 0) return '#0f1117';
  const maxPart = Math.max(...valid.map((p) => p.amount));
  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (const p of valid) {
    const intensity = p.amount / maxPart;
    lr += toLinear(p.rgb[0]) * intensity;
    lg += toLinear(p.rgb[1]) * intensity;
    lb += toLinear(p.rgb[2]) * intensity;
  }
  return rgbToHex([fromLinear(clamp(lr, 0, 1)), fromLinear(clamp(lg, 0, 1)), fromLinear(clamp(lb, 0, 1))]);
}

export interface BasicPaint {
  id: string;
  name: string;
  en: string;
  hex: string;
}

export const BASIC_PAINTS: readonly BasicPaint[] = [
  { id: 'red', name: 'أحمر قرمزي', en: 'Crimson Red', hex: '#d62828' },
  { id: 'yellow', name: 'أصفر ليموني', en: 'Cadmium Yellow', hex: '#f4d018' },
  { id: 'blue', name: 'أزرق ألترامارين', en: 'Ultramarine Blue', hex: '#1d4ed8' },
  { id: 'magenta', name: 'أرجواني', en: 'Magenta', hex: '#c02678' },
  { id: 'white', name: 'أبيض تيتانيوم', en: 'Titanium White', hex: '#f7f7f5' },
  { id: 'black', name: 'أسود عاجي', en: 'Ivory Black', hex: '#1c1d20' },
];

export interface PaintChallenge {
  id: string;
  name: string;
  targetHex: string;
  hint: string;
  recipe: Record<string, number>;
}

export const PAINT_CHALLENGES: readonly PaintChallenge[] = [
  {
    id: 'green-leaf',
    name: 'أخضر أوراق الشجر',
    targetHex: mixPaints([
      { hex: '#1d4ed8', amount: 1 },
      { hex: '#f4d018', amount: 2 },
    ]),
    hint: 'امزج الأصفر مع مقدار أقل من الأزرق.',
    recipe: { yellow: 2, blue: 1 },
  },
  {
    id: 'warm-orange',
    name: 'برتقالي دافئ',
    targetHex: mixPaints([
      { hex: '#d62828', amount: 1 },
      { hex: '#f4d018', amount: 2 },
    ]),
    hint: 'الأصفر أضعف صبغيا من الأحمر، فاستخدم منه جزأين مقابل جزء أحمر.',
    recipe: { red: 1, yellow: 2 },
  },
  {
    id: 'royal-violet',
    name: 'بنفسجي عميق',
    targetHex: mixPaints([
      { hex: '#1d4ed8', amount: 2 },
      { hex: '#c02678', amount: 2 },
    ]),
    hint: 'امزج الأزرق مع الأرجواني بنسب متساوية لتفادي البني.',
    recipe: { blue: 2, magenta: 2 },
  },
  {
    id: 'soft-sky',
    name: 'سماوي ناعم',
    targetHex: mixPaints([
      { hex: '#1d4ed8', amount: 1 },
      { hex: '#f7f7f5', amount: 3 },
    ]),
    hint: 'أضف ثلاثة أجزاء من الأبيض إلى جزء واحد من الأزرق.',
    recipe: { blue: 1, white: 3 },
  },
  {
    id: 'olive-moss',
    name: 'زيتوني مطفأ',
    targetHex: mixPaints([
      { hex: '#f4d018', amount: 3 },
      { hex: '#1d4ed8', amount: 1 },
      { hex: '#d62828', amount: 1 },
    ]),
    hint: 'اصنع أخضر من الأصفر والأزرق، ثم كسّره بجزء صغير من الأحمر.',
    recipe: { yellow: 3, blue: 1, red: 1 },
  },
  {
    id: 'pastel-rose',
    name: 'وردي هادئ',
    targetHex: mixPaints([
      { hex: '#c02678', amount: 1 },
      { hex: '#f7f7f5', amount: 4 },
    ]),
    hint: 'خفّف الأرجواني بأربعة أجزاء من الأبيض.',
    recipe: { magenta: 1, white: 4 },
  },
];

/** Match percentage (0–100) between a mixed paint and target paint in perceptual OKLab distance. */
export function paintMatchPercent(mixedHex: string, targetHex: string): number {
  const a = hexToRgb(mixedHex);
  const b = hexToRgb(targetHex);
  if (!a || !b) return 0;
  const d = distance(a, b);
  // d = 0 -> 100%, d >= 0.35 -> 0%
  return Math.round(clamp(1 - d / 0.35, 0, 1) * 100);
}

export interface CulturalColorNote {
  name: string;
  swatchHex: string;
  contexts: string;
}

/** Colour associations presented explicitly as cultural and contextual, never fixed universal rules. */
export const CULTURAL_COLOR_NOTES: readonly CulturalColorNote[] = [
  {
    name: 'الأبيض',
    swatchHex: '#f4f4f0',
    contexts: 'يرتبط بالاحتفال والنقاء في كثير من الثقافات، بينما يرتبط بالحداد في تقاليد أخرى في شرق آسيا.',
  },
  {
    name: 'الأحمر',
    swatchHex: '#d63031',
    contexts: 'يستعمل للتنبيه والخطر في إشارات المرور، لكنه يرمز للحظ والفرح في المناسبات التقليدية الصينية، وللتراث في التطريز الأردني والفلسطيني.',
  },
  {
    name: 'الأخضر',
    swatchHex: '#2e8b57',
    contexts: 'يدل غالبا على الطبيعة والخصوبة والسلامة، وتختلف درجته بين البهجة في الأخضر الربيعي والوقار في الأخضر الزيتوني.',
  },
  {
    name: 'الأزرق',
    swatchHex: '#2563eb',
    contexts: 'يرتبط بالماء والسماء والهدوء في التصميم المعاصر، بينما تشير تعبيرات لغوية في الإنجليزية إلى ارتباطه بالحزن أحيانا.',
  },
  {
    name: 'الأصفر',
    swatchHex: '#eab308',
    contexts: 'يعبّر عن الضوء والدفء والانتباه، وقد يظهر مريحا في درجاته الرملية ومزعجا إذا استعمل مشبعا على مساحات واسعة.',
  },
];

export interface HarmonyQuizQuestion {
  id: string;
  index: number;
  answer: Harmony;
  colors: string[];
  angles: number[];
  hint: string;
}

const HARMONY_KEYS: readonly Harmony[] = ['complementary', 'analogous', 'triadic', 'split', 'tetradic', 'mono'];

const HARMONY_HINTS: Record<Harmony, string> = {
  complementary: 'تقع الألوان المتكاملة في جهتين متقابلتين على عجلة الألوان (بفارق 180°).',
  analogous: 'تقع الألوان المتجاورة جنبا إلى جنب على عجلة الألوان بفارق صغير (نحو 30°).',
  triadic: 'تشكل الألوان الثلاثية مثلثا متساوي الأضلاع على العجلة (بفارق 120° بين كل لونين).',
  split: 'تجمع المتكاملة المجزأة بين لون أساسي واللونين المجاورين لمكمّله (150° و210°).',
  tetradic: 'توزع الألوان الرباعية على أربع زوايا متوازنة حول العجلة (بفارق 90°).',
  mono: 'التناسق الأحادي يستخدم صبغة واحدة فقط مع تغيير السطوع أو التشبع.',
};

/** Deterministic PRNG (Mulberry32) so quiz questions are never generated with Math.random() during render. */
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate a 10-question harmony quiz with varied generated colours. */
export function generateHarmonyQuiz(seed: number): HarmonyQuizQuestion[] {
  const rand = mulberry32(seed);
  // Cover all 6 harmonies at least once, then 4 more varied ones
  const pool: Harmony[] = [...HARMONY_KEYS];
  while (pool.length < 10) {
    pool.push(HARMONY_KEYS[Math.floor(rand() * HARMONY_KEYS.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.map((harmony, index) => {
    const baseHue = Math.round(rand() * 359);
    const sat = 0.58 + rand() * 0.28;
    const light = 0.44 + rand() * 0.14;
    const swatches = buildWheelPalette(baseHue, sat, light, harmony, 'hsl');
    return {
      id: `color-wheel:harmony-q${index + 1}`,
      index,
      answer: harmony,
      colors: swatches.map((s) => s.hex),
      angles: swatches.map((s) => s.angle),
      hint: HARMONY_HINTS[harmony],
    };
  });
}

/** Build CSS custom properties snippet for a palette. */
export function paletteToCssVars(name: string, colors: string[], ratios?: [number, number, number]): string {
  const safeName = name.trim() || 'لوحة ألوان';
  const lines = [
    `/* ${safeName} */`,
    ':root {',
    ...colors.map((hex, i) => `  --palette-color-${i + 1}: ${hex};`),
  ];
  if (ratios) {
    lines.push(`  /* التوزيع المقترح: ${ratios[0]}% / ${ratios[1]}% / ${ratios[2]}% */`);
  }
  lines.push('}');
  return lines.join('\n');
}

/** Validate stored palettes from localStorage (`art-palettes`). */
export function parseSavedPalettes(raw: unknown): SavedPalette[] | null {
  if (!Array.isArray(raw)) return null;
  const out: SavedPalette[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.name !== 'string' || !Array.isArray(rec.colors)) continue;
    const colors = rec.colors.filter((c): c is string => isHex(c)).slice(0, 10);
    if (colors.length > 0) {
      out.push({ name: rec.name.slice(0, 60), colors });
    }
    if (out.length >= MAX_SAVED_PALETTES) break;
  }
  return out;
}

export function formatColorCodes(hex: string): { hex: string; hsl: string; oklch: string } {
  const rgb = hexToRgb(hex) ?? [128, 128, 128];
  const [h, s, l] = rgbToHsl(rgb);
  const [okL, okC, okH] = rgbToOklch(rgb);
  return {
    hex: hex.toUpperCase(),
    hsl: `hsl(${Math.round(h)}° ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`,
    oklch: `oklch(${Math.round(okL * 100)}% ${okC.toFixed(2)} ${Math.round(okH)}°)`,
  };
}

export const HARMONY_OPTIONS = (Object.keys(HARMONIES) as Harmony[]).map((id) => ({
  id,
  label: HARMONIES[id].name,
  en: HARMONIES[id].en,
}));
