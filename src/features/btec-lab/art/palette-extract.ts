import {
  colorName,
  hexToRgb,
  isHex,
  oklabToRgb,
  rgbToHex,
  rgbToOklab,
  type RGB,
} from './color';

/** Pure palette extraction, value study, temperature analysis, and recolouring maths. No React, no DOM. */

export interface PaletteEntry {
  hex: string;
  share: number;
}

export type SampleSceneId = 'sunset' | 'souq' | 'desert' | 'sea';

export interface SampleSceneInfo {
  id: SampleSceneId;
  label: string;
  description: string;
}

export const SAMPLE_SCENES: readonly SampleSceneInfo[] = [
  { id: 'sunset', label: 'غروب', description: 'غروب شمس دافئ فوق جبال صخرية بظلال بنفسجية.' },
  { id: 'souq', label: 'سوق', description: 'مظلات أقمشة وتوابل زاهية بتباين لوني مرتفع.' },
  { id: 'desert', label: 'صحراء', description: 'كثبان رملية وقوس صخري بألوان ترابية متدرجة.' },
  { id: 'sea', label: 'بحر', description: 'بحر هادئ وشراع أبيض مع شعاب مرجانية دافئة.' },
];

export interface RecolorPreset {
  id: string;
  name: string;
  colors: string[];
}

export const RECOLOR_PRESETS: readonly RecolorPreset[] = [
  { id: 'earth', name: 'ترابي دافئ', colors: ['#2b1d14', '#6b3e26', '#b86f3c', '#dfae74', '#f4e6cf'] },
  { id: 'winter', name: 'أزرق شتوي', colors: ['#0f1c2e', '#1f4068', '#3c70a4', '#8fb8de', '#e8f1f8'] },
  { id: 'retro', name: 'ملصق كلاسيكي', colors: ['#1b263b', '#c1121f', '#e07a5f', '#f2cc8f', '#f4f1de'] },
  { id: 'forest', name: 'أخضر غابات', colors: ['#14281d', '#2d5a3c', '#588157', '#a3b18a', '#e9edd9'] },
];

export interface AnalysisQuestion {
  id: string;
  prompt: string;
  placeholder: string;
}

export const ANALYSIS_QUESTIONS: readonly AnalysisQuestion[] = [
  {
    id: 'dominant',
    prompt: 'ما اللون السائد في الصورة، وكيف يشكّل المزاج العام للمشهد؟',
    placeholder: 'اكتب ملاحظتك حول اللون الأكثر حضورا وتأثيره البصري...',
  },
  {
    id: 'contrast',
    prompt: 'أين يظهر أعلى تباين (لوني أو قيمي) في الصورة، وما الذي يلفت الانتباه أولا؟',
    placeholder: 'صف المنطقة التي يلتقي فيها أفتح جزء مع أغمق جزء أو لونان متقابلان...',
  },
  {
    id: 'temperature',
    prompt: 'هل تميل الصورة نحو الألوان الدافئة أم الباردة، وكيف يظهر ذلك في خريطة الحرارة؟',
    placeholder: 'اذكر توزيع المساحات الدافئة والباردة وتأثيره في الإحساس بالعمق...',
  },
  {
    id: 'values',
    prompt: 'ماذا تكشف دراسة القيم الرمادية عن توازن الظلال والدرجات المتوسطة والإضاءة؟',
    placeholder: 'لاحظ المدرج التكراري للقيم: هل تميل الصورة للظلال أم للألوان الفاتحة؟',
  },
  {
    id: 'recolor',
    prompt: 'كيف تغيّر الإحساس العام للصورة عندما جرّبت إعادة تلوينها بلوحة أخرى؟',
    placeholder: 'قارن بين الانطباع الأول والانطباع بعد تبديل الألوان مع ثبات الأشكال...',
  },
];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

interface LabSample {
  L: number;
  a: number;
  b: number;
  bucket: number;
}

/**
 * Deterministic perceptual palette extraction in OKLab using dominant-first + furthest-point
 * initialization followed by k-means refinement. Transparent pixels (alpha < 128) are ignored.
 */
export function extractPalette(pixels: Uint8ClampedArray, count: number): PaletteEntry[] {
  const kTarget = Math.min(16, Math.max(1, Math.floor(count)));
  const totalPx = Math.floor(pixels.length / 4);
  if (totalPx === 0) return [];

  // Deterministic uniform stride so large images stay fast while remaining reproducible
  const stride = Math.max(1, Math.floor(totalPx / 14000));
  const samples: LabSample[] = [];
  const bucketCounts = new Map<number, number>();
  const bucketFirst = new Map<number, number>();

  for (let idx = 0; idx < totalPx; idx += stride) {
    const off = idx * 4;
    if (pixels[off + 3] < 128) continue;
    const r = pixels[off];
    const g = pixels[off + 1];
    const b = pixels[off + 2];
    const [L, a, ob] = rgbToOklab([r, g, b]);
    const bucket = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const sIdx = samples.length;
    samples.push({ L, a, b: ob, bucket });
    bucketCounts.set(bucket, (bucketCounts.get(bucket) ?? 0) + 1);
    if (!bucketFirst.has(bucket)) bucketFirst.set(bucket, sIdx);
  }

  if (samples.length === 0) return [];

  // Pick seed 0 deterministically from the most populated quantized colour bucket
  let topBucket = samples[0].bucket;
  let topCount = -1;
  for (const [bkt, cnt] of bucketCounts.entries()) {
    if (cnt > topCount || (cnt === topCount && bkt < topBucket)) {
      topCount = cnt;
      topBucket = bkt;
    }
  }
  const firstIdx = bucketFirst.get(topBucket) ?? 0;
  const centroids: [number, number, number][] = [[samples[firstIdx].L, samples[firstIdx].a, samples[firstIdx].b]];

  // Furthest-point deterministic seeding for remaining clusters
  const minDistSq = new Float64Array(samples.length).fill(Infinity);
  for (let c = 1; c < kTarget; c++) {
    const prev = centroids[c - 1];
    let bestIdx = -1;
    let bestD = -1;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const dL = s.L - prev[0];
      const da = s.a - prev[1];
      const db = s.b - prev[2];
      const d2 = dL * dL + da * da + db * db;
      if (d2 < minDistSq[i]) minDistSq[i] = d2;
      if (minDistSq[i] > bestD) {
        bestD = minDistSq[i];
        bestIdx = i;
      }
    }
    if (bestIdx === -1 || bestD < 1e-6) break;
    centroids.push([samples[bestIdx].L, samples[bestIdx].a, samples[bestIdx].b]);
  }

  const k = centroids.length;
  const assign = new Int32Array(samples.length).fill(-1);
  const sumL = new Float64Array(k);
  const sumA = new Float64Array(k);
  const sumB = new Float64Array(k);
  const counts = new Int32Array(k);

  for (let iter = 0; iter < 14; iter++) {
    let changed = false;
    sumL.fill(0);
    sumA.fill(0);
    sumB.fill(0);
    counts.fill(0);

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const cen = centroids[c];
        const dL = s.L - cen[0];
        const da = s.a - cen[1];
        const db = s.b - cen[2];
        const d2 = dL * dL + da * da + db * db;
        if (d2 < bestD) {
          bestD = d2;
          bestC = c;
        }
      }
      if (assign[i] !== bestC) {
        assign[i] = bestC;
        changed = true;
      }
      sumL[bestC] += s.L;
      sumA[bestC] += s.a;
      sumB[bestC] += s.b;
      counts[bestC] += 1;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = [sumL[c] / counts[c], sumA[c] / counts[c], sumB[c] / counts[c]];
      }
    }
    if (!changed) break;
  }

  // Merge identical output hexes and normalize shares
  const merged = new Map<string, number>();
  for (let c = 0; c < k; c++) {
    if (counts[c] === 0) continue;
    const hex = rgbToHex(oklabToRgb(centroids[c][0], centroids[c][1], centroids[c][2]));
    merged.set(hex, (merged.get(hex) ?? 0) + counts[c]);
  }

  const totalAssigned = Array.from(merged.values()).reduce((a, b) => a + b, 0);
  if (totalAssigned === 0) return [];

  return Array.from(merged.entries())
    .map(([hex, cnt]) => ({ hex, share: cnt / totalAssigned }))
    .sort((a, b) => b.share - a.share || a.hex.localeCompare(b.hex));
}

/**
 * Perceptual value (lightness) histogram in OKLab L from dark (bin 0) to light (bin N-1).
 * Returns relative frequencies summing to 1 (or all 0 if no opaque pixels).
 */
export function valueHistogram(pixels: Uint8ClampedArray, bins = 16): number[] {
  const nBins = Math.max(2, Math.min(64, Math.floor(bins)));
  const hist = new Array<number>(nBins).fill(0);
  const totalPx = Math.floor(pixels.length / 4);
  if (totalPx === 0) return hist;

  const stride = Math.max(1, Math.floor(totalPx / 20000));
  let opaque = 0;
  for (let i = 0; i < totalPx; i += stride) {
    const off = i * 4;
    if (pixels[off + 3] < 128) continue;
    const [L] = rgbToOklab([pixels[off], pixels[off + 1], pixels[off + 2]]);
    const b = Math.min(nBins - 1, Math.max(0, Math.floor(L * nBins)));
    hist[b] += 1;
    opaque += 1;
  }

  if (opaque === 0) return hist;
  return hist.map((v) => v / opaque);
}

/** Per-pixel perceptual warmth in [-1, 1]: negative is cool (blue/cyan), positive is warm (orange/red/yellow). */
export function pixelTemperature(rgb: RGB): number {
  const [, a, b] = rgbToOklab(rgb);
  // Warm axis points roughly along (+a, +b) in OKLab (red-orange-yellow vs cyan-blue)
  return clamp((0.55 * a + 0.83 * b) / 0.22, -1, 1);
}

/** Overall image colour temperature in [-1, 1] (-1 cool to +1 warm). Ignores transparent pixels. */
export function temperature(pixels: Uint8ClampedArray): number {
  const totalPx = Math.floor(pixels.length / 4);
  if (totalPx === 0) return 0;

  const stride = Math.max(1, Math.floor(totalPx / 20000));
  let sum = 0;
  let opaque = 0;
  for (let i = 0; i < totalPx; i += stride) {
    const off = i * 4;
    if (pixels[off + 3] < 128) continue;
    sum += pixelTemperature([pixels[off], pixels[off + 1], pixels[off + 2]]);
    opaque += 1;
  }
  return opaque === 0 ? 0 : clamp(sum / opaque, -1, 1);
}

/** Quantize an image into `levels` (2–7) perceptual greyscale value bands for tonal study. */
export function buildValueStudy(pixels: Uint8ClampedArray, levels: number): Uint8ClampedArray {
  const lv = Math.min(7, Math.max(2, Math.round(levels)));
  const out = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 128) {
      out[i + 3] = 0;
      continue;
    }
    const [L] = rgbToOklab([pixels[i], pixels[i + 1], pixels[i + 2]]);
    const q = Math.round(clamp(L, 0, 1) * (lv - 1)) / (lv - 1);
    const v = Math.round(q * 255);
    out[i] = v;
    out[i + 1] = v;
    out[i + 2] = v;
    out[i + 3] = a;
  }
  return out;
}

/** Build a false-colour temperature map showing cool (blue), neutral (grey), and warm (amber/red) zones. */
export function buildTemperatureMap(pixels: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 128) {
      out[i + 3] = 0;
      continue;
    }
    const t = pixelTemperature([pixels[i], pixels[i + 1], pixels[i + 2]]);
    let r: number;
    let g: number;
    let b: number;
    if (t >= 0) {
      // Neutral light grey (#d8d8dc) -> warm amber -> warm terracotta red (#d94126)
      r = Math.round(216 + t * 28);
      g = Math.round(216 - t * 145);
      b = Math.round(220 - t * 182);
    } else {
      // Neutral light grey (#d8d8dc) -> cool cyan-blue -> deep blue (#1d56c4)
      const u = -t;
      r = Math.round(216 - u * 188);
      g = Math.round(216 - u * 124);
      b = Math.round(220 + u * 22);
    }
    out[i] = clamp(r, 0, 255);
    out[i + 1] = clamp(g, 0, 255);
    out[i + 2] = clamp(b, 0, 255);
    out[i + 3] = a;
  }
  return out;
}

/**
 * Recolour an image using another palette by matching each pixel's OKLab lightness and hue affinity
 * to the target palette, preserving the tonal structure of the original scene.
 */
export function recolorByPalette(pixels: Uint8ClampedArray, targetHexes: string[]): Uint8ClampedArray {
  const valid = targetHexes
    .filter((h) => isHex(h))
    .map((h) => {
      const rgb = hexToRgb(h)!;
      const lab = rgbToOklab(rgb);
      return { rgb, lab };
    });

  if (valid.length === 0) return new Uint8ClampedArray(pixels);

  // Sort target colours dark -> light so tonal ramp mapping stays smooth
  valid.sort((x, y) => x.lab[0] - y.lab[0]);

  const out = new Uint8ClampedArray(pixels.length);
  const n = valid.length;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 128) {
      out[i + 3] = 0;
      continue;
    }
    const [L, oa, ob] = rgbToOklab([pixels[i], pixels[i + 1], pixels[i + 2]]);
    // Blend lightness rank matching with mild chroma similarity
    const rankPos = clamp(L, 0, 1) * (n - 1);
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let j = 0; j < n; j++) {
      const dRank = Math.abs(j - rankPos) / Math.max(1, n - 1);
      const dL = Math.abs(L - valid[j].lab[0]);
      const dC = Math.hypot(oa - valid[j].lab[1], ob - valid[j].lab[2]);
      const score = dRank * 0.55 + dL * 0.35 + dC * 0.25;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }
    const [nr, ng, nb] = valid[bestIdx].rgb;
    out[i] = nr;
    out[i + 1] = ng;
    out[i + 2] = nb;
    out[i + 3] = a;
  }
  return out;
}

export function describeTemperature(t: number): string {
  if (t >= 0.35) return 'دافئ واضح';
  if (t >= 0.12) return 'يميل إلى الدفء';
  if (t <= -0.35) return 'بارد واضح';
  if (t <= -0.12) return 'يميل إلى البرودة';
  return 'متوازن بين الدافئ والبارد';
}

export function describeSwatch(hex: string): string {
  const rgb = hexToRgb(hex);
  return rgb ? colorName(rgb) : 'لون';
}
