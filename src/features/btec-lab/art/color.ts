/** Colour maths shared by the art tools. Pure: no React, no DOM. Channels are 0–255, hue 0–360, everything else 0–1. */
export type RGB = [number, number, number];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const wrapHue = (h: number) => ((h % 360) + 360) % 360;

/** Accepts #rgb or #rrggbb, with or without #. */
export function hexToRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
}
export const rgbToHex = ([r, g, b]: RGB) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z), min = Math.min(x, y, z), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const h = max === x ? (y - z) / d + (y < z ? 6 : 0) : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
export function hslToRgb(h: number, s: number, l: number): RGB {
  const a = clamp(s) * Math.min(clamp(l), 1 - clamp(l));
  const f = (n: number) => { const k = (n + wrapHue(h) / 30) % 12; return 255 * (clamp(l) - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}
export const hslToHex = (h: number, s: number, l: number) => rgbToHex(hslToRgb(h, s, l));

const toLinear = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** OKLab: equal steps look about equal, so use it for distances and gradients. */
export function rgbToOklab([r, g, b]: RGB): [number, number, number] {
  const [x, y, z] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z);
  const m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z);
  const s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function oklabToLinear(L: number, a: number, b: number): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** Colours outside the screen's range are clipped. */
export const oklabToRgb = (L: number, a: number, b: number): RGB => oklabToLinear(L, a, b).map((v) => fromLinear(clamp(v))) as RGB;
export function rgbToOklch(rgb: RGB): [number, number, number] {
  const [L, a, b] = rgbToOklab(rgb);
  return [L, Math.hypot(a, b), wrapHue((Math.atan2(b, a) * 180) / Math.PI)];
}
/** Keeps lightness and hue, and lowers chroma until the colour fits the screen. */
export function oklchToRgb(L: number, C: number, h: number): RGB {
  const [ca, sa] = [Math.cos((h * Math.PI) / 180), Math.sin((h * Math.PI) / 180)];
  const fits = (c: number) => oklabToLinear(L, c * ca, c * sa).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  let c = Math.max(0, C);
  if (!fits(c)) { let lo = 0, hi = c; for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } c = lo; }
  return oklabToRgb(L, c * ca, c * sa);
}
/** Perceived difference; about 0.02 is just noticeable. */
export function distance(a: RGB, b: RGB) {
  const [x, y] = [rgbToOklab(a), rgbToOklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
export function mixOklab(a: RGB, b: RGB, t: number): RGB {
  const [x, y] = [rgbToOklab(a), rgbToOklab(b)];
  return oklabToRgb(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

/** WCAG relative luminance and contrast ratio (1–21). */
export const luminance = ([r, g, b]: RGB) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
export function contrast(a: RGB, b: RGB) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function contrastVerdict(ratio: number): { ok: boolean; large: boolean; text: string } {
  if (ratio >= 7) return { ok: true, large: true, text: 'ممتاز لكل النصوص' };
  if (ratio >= 4.5) return { ok: true, large: true, text: 'مناسب لكل النصوص' };
  if (ratio >= 3) return { ok: false, large: true, text: 'مناسب للنصوص الكبيرة فقط' };
  return { ok: false, large: false, text: 'ضعيف، لا تستعمله للنصوص' };
}
export const readableOn = (bg: RGB) => (contrast(bg, [255, 255, 255]) >= contrast(bg, [0, 0, 0]) ? '#ffffff' : '#000000');

export type Harmony = 'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic' | 'mono';
/** Hue offsets from the base colour, in degrees. `mono` varies lightness instead. */
export const HARMONIES: Record<Harmony, { name: string; en: string; offsets: number[] }> = {
  complementary: { name: 'متكاملة', en: 'Complementary', offsets: [0, 180] },
  analogous: { name: 'متجاورة', en: 'Analogous', offsets: [-30, 0, 30] },
  triadic: { name: 'ثلاثية', en: 'Triadic', offsets: [0, 120, 240] },
  split: { name: 'متكاملة مجزأة', en: 'Split complementary', offsets: [0, 150, 210] },
  tetradic: { name: 'رباعية', en: 'Tetradic', offsets: [0, 90, 180, 270] },
  mono: { name: 'أحادية', en: 'Monochromatic', offsets: [0] },
};
export const harmonyHues = (hue: number, kind: Harmony) => HARMONIES[kind].offsets.map((o) => wrapHue(hue + o));

const HUES: [number, string][] = [[15, 'أحمر'], [40, 'برتقالي'], [68, 'أصفر'], [95, 'أخضر مصفر'], [150, 'أخضر'], [185, 'فيروزي'], [205, 'سماوي'], [250, 'أزرق'], [285, 'بنفسجي'], [325, 'أرجواني'], [345, 'وردي'], [361, 'أحمر']];
/** A short descriptive Arabic name, such as «أزرق فاتح». */
export function colorName(rgb: RGB): string {
  const [h, s, l] = rgbToHsl(rgb);
  if (l < 0.07) return 'أسود';
  if (l > 0.96) return 'أبيض';
  if (s < 0.1) return l < 0.35 ? 'رمادي داكن' : l > 0.7 ? 'رمادي فاتح' : 'رمادي';
  if (h >= 12 && h < 45 && (l < 0.42 || (s < 0.6 && l <= 0.7))) return l < 0.22 ? 'بني داكن' : l > 0.58 ? 'بني فاتح' : 'بني';
  if (h >= 25 && h < 60 && s < 0.6 && l > 0.7) return 'بيج';
  const name = HUES.find(([max]) => h < max)![1];
  return l < 0.3 ? `${name} داكن` : l > 0.75 ? `${name} فاتح` : name;
}

const CVD: Record<'protan' | 'deutan' | 'tritan', number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
/** How the colour looks approximately with full colour-vision deficiency (Machado et al. 2009). */
export function simulateCvd([r, g, b]: RGB, kind: keyof typeof CVD): RGB {
  const v = [toLinear(r), toLinear(g), toLinear(b)], m = CVD[kind];
  return [0, 3, 6].map((i) => fromLinear(clamp(m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]))) as RGB;
}
