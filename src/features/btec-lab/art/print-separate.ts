import { hexToRgb, rgbToOklab, type RGB } from './color';

/** Pure printmaking image processing: posterize, ink separation, CMYK, halftone, Floyd-Steinberg dithering, linocut analysis. No React, no DOM. */

export type PrintMode = 'screen' | 'halftone' | 'linocut' | 'dither';
export type HalftoneShape = 'dot' | 'line' | 'square';

export interface HalftoneDot {
  x: number;
  y: number;
  r: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Quantize RGB channels to `levels` discrete steps (2–16), preserving alpha. */
export function posterize(pixels: Uint8ClampedArray, levels: number): Uint8ClampedArray {
  const lv = Math.min(16, Math.max(2, Math.round(levels)));
  const out = new Uint8ClampedArray(pixels.length);
  const scale = lv - 1;
  const step = 255 / scale;
  for (let i = 0; i < pixels.length; i += 4) {
    out[i] = Math.round(Math.round((pixels[i] / 255) * scale) * step);
    out[i + 1] = Math.round(Math.round((pixels[i + 1] / 255) * scale) * step);
    out[i + 2] = Math.round(Math.round((pixels[i + 2] / 255) * scale) * step);
    out[i + 3] = pixels[i + 3];
  }
  return out;
}

/** Assign each pixel the index (0..inks.length-1) of the perceptually nearest ink in OKLab. */
export function separate(pixels: Uint8ClampedArray, inks: string[]): Uint8Array {
  const count = Math.floor(pixels.length / 4);
  const out = new Uint8Array(count);
  if (count === 0 || inks.length === 0) return out;

  const inkLabs: [number, number, number][] = inks.map((hex) => {
    const rgb = hexToRgb(hex) ?? [0, 0, 0];
    return rgbToOklab(rgb);
  });

  for (let i = 0; i < count; i++) {
    const off = i * 4;
    if (pixels[off + 3] < 128) {
      out[i] = 0;
      continue;
    }
    const [L, a, b] = rgbToOklab([pixels[off], pixels[off + 1], pixels[off + 2]]);
    let bestIdx = 0;
    let bestD = Infinity;
    for (let k = 0; k < inkLabs.length; k++) {
      const il = inkLabs[k];
      const dL = L - il[0];
      const da = a - il[1];
      const db = b - il[2];
      const d2 = dL * dL + da * da + db * db;
      if (d2 < bestD) {
        bestD = d2;
        bestIdx = k;
      }
    }
    out[i] = bestIdx;
  }
  return out;
}

/** Convert 8-bit RGB (0–255) to CMYK channels in 0–1: [c, m, y, k]. */
export function cmyk(r: number, g: number, b: number): [number, number, number, number] {
  const rn = clamp(r / 255, 0, 1);
  const gn = clamp(g / 255, 0, 1);
  const bn = clamp(b / 255, 0, 1);
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999999) return [0, 0, 0, 1];
  const inv = 1 - k;
  const c = clamp((1 - rn - k) / inv, 0, 1);
  const m = clamp((1 - gn - k) / inv, 0, 1);
  const y = clamp((1 - bn - k) / inv, 0, 1);
  return [c, m, y, k];
}

/**
 * Rotated screen halftone sampling on a grayscale brightness buffer (0 = black/full ink, 1 = white/no ink).
 * Returns dot positions and radii `{ x, y, r }` for drawing circles, lines, or squares.
 */
export function halftone(
  gray: Float32Array,
  w: number,
  h: number,
  cell: number,
  angleDeg: number,
  shape: HalftoneShape,
): HalftoneDot[] {
  const width = Math.max(1, Math.floor(w));
  const height = Math.max(1, Math.floor(h));
  const step = Math.max(2, cell);
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const cx = width / 2;
  const cy = height / 2;
  const diag = Math.hypot(width, height) / 2 + step;

  const sampleRadius = Math.max(1, Math.floor(step / 3));
  const dots: HalftoneDot[] = [];

  for (let v = -diag; v <= diag; v += step) {
    for (let u = -diag; u <= diag; u += step) {
      const x = cx + u * cos - v * sin;
      const y = cy + u * sin + v * cos;
      if (x < 0 || x >= width || y < 0 || y >= height) continue;

      const ix = Math.floor(x);
      const iy = Math.floor(y);
      let sum = 0;
      let cnt = 0;
      const y0 = Math.max(0, iy - sampleRadius);
      const y1 = Math.min(height - 1, iy + sampleRadius);
      const x0 = Math.max(0, ix - sampleRadius);
      const x1 = Math.min(width - 1, ix + sampleRadius);

      for (let sy = y0; sy <= y1; sy++) {
        const rowOff = sy * width;
        for (let sx = x0; sx <= x1; sx++) {
          sum += gray[rowOff + sx];
          cnt += 1;
        }
      }

      const avgGray = cnt > 0 ? clamp(sum / cnt, 0, 1) : 1;
      const darkness = 1 - avgGray;
      if (darkness <= 0.01) continue;

      const r =
        shape === 'line'
          ? step * 0.48 * darkness
          : shape === 'square'
            ? step * 0.5 * Math.sqrt(darkness)
            : step * 0.52 * Math.sqrt(darkness);

      dots.push({ x, y, r });
    }
  }
  return dots;
}

/** Floyd-Steinberg error-diffusion dithering on a grayscale buffer (0..1). Returns binary Uint8Array (0 or 255). */
export function dither(gray: Float32Array, w: number, h: number): Uint8Array {
  const width = Math.max(1, Math.floor(w));
  const height = Math.max(1, Math.floor(h));
  const len = width * height;
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    buf[i] = i < gray.length ? clamp(gray[i], 0, 1) : 1;
  }

  const out = new Uint8Array(len);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      const oldVal = buf[idx];
      const newVal = oldVal >= 0.5 ? 1 : 0;
      out[idx] = newVal ? 255 : 0;
      const err = oldVal - newVal;

      if (x + 1 < width) buf[idx + 1] += err * (7 / 16);
      if (y + 1 < height) {
        const nextRow = row + width;
        if (x > 0) buf[nextRow + x - 1] += err * (3 / 16);
        buf[nextRow + x] += err * (5 / 16);
        if (x + 1 < width) buf[nextRow + x + 1] += err * (1 / 16);
      }
    }
  }
  return out;
}

/** Convert RGBA pixels to perceptual OKLab lightness (0 = black, 1 = white) with optional contrast & brightness adjust. */
export function pixelsToGray(
  pixels: Uint8ClampedArray,
  contrastFactor = 1,
  brightnessOffset = 0,
): Float32Array {
  const count = Math.floor(pixels.length / 4);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const off = i * 4;
    if (pixels[off + 3] < 128) {
      out[i] = 1;
      continue;
    }
    const [L] = rgbToOklab([pixels[off], pixels[off + 1], pixels[off + 2]]);
    out[i] = clamp((L - 0.5) * contrastFactor + 0.5 + brightnessOffset, 0, 1);
  }
  return out;
}

/** Extract inverted CMYK channel buffers (1 - ink) so each can be fed directly into `halftone()`. */
export function cmykGrayChannels(pixels: Uint8ClampedArray): {
  c: Float32Array;
  m: Float32Array;
  y: Float32Array;
  k: Float32Array;
} {
  const count = Math.floor(pixels.length / 4);
  const c = new Float32Array(count);
  const m = new Float32Array(count);
  const y = new Float32Array(count);
  const k = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const off = i * 4;
    if (pixels[off + 3] < 128) {
      c[i] = 1;
      m[i] = 1;
      y[i] = 1;
      k[i] = 1;
      continue;
    }
    const [cv, mv, yv, kv] = cmyk(pixels[off], pixels[off + 1], pixels[off + 2]);
    c[i] = 1 - cv;
    m[i] = 1 - mv;
    y[i] = 1 - yv;
    k[i] = 1 - kv;
  }
  return { c, m, y, k };
}

export interface LinocutResult {
  mask: Uint8Array;
  inkCoverage: number;
  thinDetailRatio: number;
  warning: boolean;
}

/**
 * Threshold grayscale image into a binary linocut relief mask (1 = raised ink area, 0 = carved white)
 * and detect fragile 1-pixel ridges/islands that risk crumbling during carving.
 */
export function linocutThreshold(
  gray: Float32Array,
  w: number,
  h: number,
  threshold: number,
  invert = false,
): LinocutResult {
  const width = Math.max(1, Math.floor(w));
  const height = Math.max(1, Math.floor(h));
  const len = width * height;
  const t = clamp(threshold, 0.05, 0.95);
  const mask = new Uint8Array(len);
  let inkPixels = 0;

  for (let i = 0; i < len; i++) {
    const dark = gray[i] < t;
    const raised = invert ? !dark : dark;
    mask[i] = raised ? 1 : 0;
    if (raised) inkPixels += 1;
  }

  // Count fragile single-pixel ridges or isolated specks
  let thinCount = 0;
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const v = mask[idx];
      const hThin = mask[idx - 1] !== v && mask[idx + 1] !== v;
      const vThin = mask[idx - width] !== v && mask[idx + width] !== v;
      if (hThin || vThin) thinCount += 1;
    }
  }

  const thinDetailRatio = len > 0 ? thinCount / len : 0;
  return {
    mask,
    inkCoverage: len > 0 ? inkPixels / len : 0,
    thinDetailRatio,
    warning: thinDetailRatio > 0.045,
  };
}

/** Standard CMYK screen angles (degrees) chosen to minimize Moire interference patterns. */
export const CMYK_PLATES = [
  { id: 'c', label: 'سماوي (Cyan)', angle: 15, hex: '#00a6d6' },
  { id: 'm', label: 'أرجواني (Magenta)', angle: 75, hex: '#e01a7b' },
  { id: 'y', label: 'أصفر (Yellow)', angle: 0, hex: '#f5d000' },
  { id: 'k', label: 'أسود (Key / Black)', angle: 45, hex: '#1c1d22' },
] as const;

/** Multiply-blend two RGB colours for realistic translucent overprint simulation. */
export function multiplyRgb(base: RGB, ink: RGB): RGB {
  return [
    Math.round((base[0] * ink[0]) / 255),
    Math.round((base[1] * ink[1]) / 255),
    Math.round((base[2] * ink[2]) / 255),
  ];
}

export interface TechniqueGuide {
  id: PrintMode;
  name: string;
  en: string;
  history: string;
  materials: readonly string[];
  safety: readonly string[];
}

export const TECHNIQUE_GUIDES: Record<PrintMode, TechniqueGuide> = {
  screen: {
    id: 'screen',
    name: 'الشاشة الحريرية',
    en: 'Screen Printing',
    history:
      'بدأت طباعة الاستنسل والشاشة الحريرية في شرق آسيا حيث استعمل الحرفيون شبكات منسوجة لنقل الحبر بدقة إلى القماش والورق، ثم تطورت في القرن العشرين مع الحساسات الضوئية لتصبح أداة رئيسة في طباعة الملصقات الفنية والتصميم المعاصر.',
    materials: [
      'إطار شاشة مشدود بشبكة مناسبة لنوع الحبر (ورق أو قماش)',
      'مكشطة حبر (Squeegee) بعرض أكبر بقليل من التصميم',
      'أحبار مائية للشاشة الحريرية وورق ثقيل أو قماش قطني',
      'ورق شفاف لطباعة كل طبقة باللون الأسود المعتم مع علامات التطابق',
    ],
    safety: [
      'اعمل في مكان جيد التهوية خاصة عند استخدام المنظفات أو المزيلات.',
      'ارتدِ قفازات واقية ومريول عمل لحماية الجلد والملابس من الأحبار.',
      'اغسل الشاشة بالماء مباشرة بعد الانتهاء حتى لا يجف الحبر ويسد المسام.',
    ],
  },
  halftone: {
    id: 'halftone',
    name: 'النقاط النصفية',
    en: 'Halftone',
    history:
      'تعتمد الطباعة بالنقاط النصفية على تحويل التدرجات المتصلة إلى شبكة نقاط بأحجام مختلفة تخدع العين فتراها تدرجا ناعما، وقد استعملت على نطاق واسع في الصحف والمجلات والطباعة رباعية الألوان (CMYK) بزوايا شبكية مدروسة لتجنب نمط التداخل (Moiré).',
    materials: [
      'أفلام شفافة عالية التباين لكل لون أو لكل قناة في الطباعة رباعية الألوان',
      'شبكة شاشة حريرية ذات كثافة خيوط عالية لتحمل النقاط الدقيقة',
      'عدسة مكبّرة لفحص التطابق وزوايا النقاط قبل الطباعة النهائية',
    ],
    safety: [
      'تجنب النظر المباشر إلى مصابيح التعريض الضوئي القوية فوق البنفسجية.',
      'تأكد من جفاف كل طبقة قبل طباعة الطبقة التالية في الطباعة المتعددة.',
      'ثبّت الورق جيدا لتفادي انزلاق النقاط وتشوّه التطابق.',
    ],
  },
  linocut: {
    id: 'linocut',
    name: 'اللينوكت',
    en: 'Linocut Relief Print',
    history:
      'اللينوكت تقنية طباعة بارزة ظهر استخدامها الفني بعد تصنيع ألواح اللينوليوم في القرن التاسع عشر، حيث ينحت الفنان الأجزاء البيضاء ويبقي الأجزاء البارزة لتحمل الحبر، وتظهر الطبعة النهائية معكوسة الاتجاه مقارنة باللوح المنحوت.',
    materials: [
      'لوح لينوليوم ناعم وأقلام حفر بمقاسات مختلفة (V وU)',
      'لوح تثبيت للحفر (Bench Hook) يمنع انزلاق قطعة اللينوليوم',
      'أسطوانة تحبير (Brayer) ولوح زجاجي أو بلاستيكي لفرد الحبر',
      'حبر طباعة بارزة مائي وملعقة خشبية أو مكبس يدوي للضغط',
    ],
    safety: [
      'وجّه شفرة الحفر بعيدا عن يدك وجسمك في كل حركة دون استثناء.',
      'أبقِ اليد التي تثبت اللوح خلف أداة الحفر دائما، ولا تضعها أمام مسار الشفرة.',
      'استعمل لوح التثبيت (Bench Hook) على طاولة مستقرة وتأكد من حدة الشفرات.',
    ],
  },
  dither: {
    id: 'dither',
    name: 'التنقيط الرقمي',
    en: 'Floyd-Steinberg Dithering',
    history:
      'طوّرت خوارزمية فلويد وستاينبرغ لتوزيع خطأ التكميم في سبعينيات القرن العشرين لتمثيل التدرجات الرمادية باستخدام لونين فقط (الأبيض والأسود) على الشاشات والطابعات المبكرة، ولا تزال شائعة في الطباعة الحرارية والريزوغراف (Risograph) وفن المطبوعات المستقلة.',
    materials: [
      'طابعة ليزر أو نافثة حبر قادرة على طباعة نقاط حادة بدقة عالية',
      'ورق غير لامع يظهر تباين النقاط بوضوح دون تسرّب الحبر',
      'شاشة رقمية لمعاينة التباين قبل الطباعة على مقاس 100%',
    ],
    safety: [
      'افحص المطبوعة على مقاسها الحقيقي لأن تصغير الصورة يغير مظهر النقاط.',
      'تأكد من تهوية المكان عند استخدام طابعات الليزر لفترات طويلة.',
      'احفظ الأحبار والورق في مكان جاف بعيدا عن الرطوبة.',
    ],
  },
};
