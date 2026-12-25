/**
 * Pure shading, value quantization, analytical ray-caster, hatching generator,
 * and match-the-light round data for LightLab.
 * No React, no DOM, no @/ imports (only relative import of ./color).
 */
import { mixOklab, type RGB } from './color';

export type Vec3 = [number, number, number];
export type ShapeKind = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'vase' | 'head';
export type LightZone = 'highlight' | 'light' | 'halftone' | 'core' | 'reflected' | 'cast';
export type HatchStyle = 'hatching' | 'cross' | 'stipple' | 'gradient';

export interface LightParams {
  /** Horizontal angle in degrees: -180 to 180 (0 = front, -90 = left, 90 = right, 180 = back). */
  azimuth: number;
  /** Vertical elevation in degrees: 5 to 85. */
  elevation: number;
  /** Key light strength (0.3 to 1.5). */
  intensity: number;
  /** Shadow & terminator softness (0 = hard, 1 = very soft). */
  softness: number;
  /** Reflected bounce light from table (0 to 1). */
  reflected: number;
  /** Warm (+1) vs cool (-1) light temperature; shadows shift toward the complementary hue. */
  warmth: number;
  /** Ambient fill (default 0.1). */
  ambient?: number;
  /** Specular strength (default 0.55). */
  specular?: number;
  /** Specular shininess exponent (default 36). */
  shininess?: number;
}

export interface SceneParams {
  shape: ShapeKind;
  light: LightParams;
  /** 0 for continuous tones, or 3 / 5 / 9 discrete value steps. */
  valueSteps?: number;
  /** True for pure grayscale value view (سلم القيم). */
  monochrome?: boolean;
  /** Optional base object color (RGB 0-255). */
  baseColor?: RGB;
}

export interface ShadeParams {
  intensity?: number;
  softness?: number;
  ambient?: number;
  reflected?: number;
  specular?: number;
  shininess?: number;
}

export interface ShadeResult {
  value: number;
  diffuse: number;
  specular: number;
  reflected: number;
  ndotl: number;
  zone: LightZone;
}

export interface ZoneMeta {
  id: LightZone;
  ar: string;
  en: string;
  desc: string;
}

export const ZONE_META: ZoneMeta[] = [
  { id: 'highlight', ar: 'اللمعة', en: 'Highlight', desc: 'أسطع نقطة تعكس مصدر الضوء مباشرة نحو العين.' },
  { id: 'light', ar: 'المنطقة المضاءة', en: 'Center Light', desc: 'السطح المواجه للضوء المباشر بدرجة فاتحة واضحة.' },
  { id: 'halftone', ar: 'نصف الظل', en: 'Halftone', desc: 'المنطقة الانتقالية حيث ينحرف السطح تدريجيا عن الضوء.' },
  { id: 'core', ar: 'قلب الظل', en: 'Core Shadow', desc: 'أغمق حزام على الجسم نفسه عند خط انقطاع الضوء، قبل وصول الضوء المنعكس.' },
  { id: 'reflected', ar: 'الضوء المنعكس', en: 'Reflected Light', desc: 'إضاءة خفيفة مرتدة من الطاولة إلى أسفل جانب الظل، تبقى أغمق من المنطقة المضاءة.' },
  { id: 'cast', ar: 'الظل الساقط', en: 'Cast Shadow', desc: 'الظل الذي يلقيه الجسم على الطاولة في الاتجاه المعاكس لمصدر الضوء.' },
];

export const PORTRAIT_PRESETS: {
  id: 'front' | 'split' | 'rembrandt' | 'rim';
  ar: string;
  en: string;
  azimuth: number;
  elevation: number;
  softness: number;
  reflected: number;
  note: string;
}[] = [
  {
    id: 'front',
    ar: 'أمامية',
    en: 'Front / Flat',
    azimuth: 4,
    elevation: 22,
    softness: 0.45,
    reflected: 0.35,
    note: 'تُضيء جانبي الوجه بالتساوي تقريبا فتخفّف الظلال وتُظهر الشكل مسطّحا أكثر.',
  },
  {
    id: 'split',
    ar: 'جانبية',
    en: 'Split Lighting',
    azimuth: -86,
    elevation: 18,
    softness: 0.25,
    reflected: 0.3,
    note: 'تقسم الوجه إلى نصف مضاء ونصف مظلّل بدرامية واضحة وتباين عال.',
  },
  {
    id: 'rembrandt',
    ar: 'رامبرانت',
    en: 'Rembrandt',
    azimuth: -48,
    elevation: 42,
    softness: 0.3,
    reflected: 0.35,
    note: 'ضوء علوي جانبي بزاوية تقارب 45° يترك مثلثا صغيرا مضاء تحت العين في الجانب المظلّل.',
  },
  {
    id: 'rim',
    ar: 'خلفية',
    en: 'Back / Rim',
    azimuth: -150,
    elevation: 32,
    softness: 0.2,
    reflected: 0.45,
    note: 'يأتي الضوء من الخلف فيرسم حافة لامعة تفصل الرأس عن الخلفية ويغمر الوجه بظل هادئ.',
  },
];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l > 1e-8 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Converts azimuth (deg) and elevation (deg) to a unit 3D vector pointing toward the lamp. */
export function lightDirection(azimuthDeg: number, elevationDeg: number): Vec3 {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  const cosEl = Math.cos(el);
  return norm3([Math.sin(az) * cosEl, Math.sin(el), Math.cos(az) * cosEl]);
}

/**
 * Quantizes a scalar value in `[0, 1]` into `levels` evenly spaced steps.
 * Returns exact `[0, 1]` bounds so `levels` distinct outputs appear across `[0, 1]`.
 */
export function quantize(v: number, levels: number): number {
  const lv = Math.max(1, Math.round(levels));
  if (lv <= 1) return 0.5;
  const c = clamp(v, 0, 1);
  return Math.round(c * (lv - 1)) / (lv - 1);
}

/** Classifies a scalar luminance value `[0, 1]` into one of the six classical light/shadow zones. */
export function zones(value: number): LightZone {
  const v = clamp(value, 0, 1);
  if (v >= 0.88) return 'highlight';
  if (v >= 0.64) return 'light';
  if (v >= 0.4) return 'halftone';
  if (v >= 0.23) return 'reflected';
  if (v >= 0.11) return 'core';
  return 'cast';
}

/**
 * Analytical shading model for a surface point with unit normal `(nx, ny, nz)`.
 * Produces highlight, light, halftone, core shadow, and ground-reflected bounce light.
 */
export function shadeSphere(
  nx: number,
  ny: number,
  nz: number,
  light: Vec3 | LightParams,
  params?: ShadeParams,
): ShadeResult {
  const L: Vec3 = Array.isArray(light) ? norm3(light) : lightDirection(light.azimuth, light.elevation);
  const intensity = params?.intensity ?? (Array.isArray(light) ? 1.0 : light.intensity);
  const softness = params?.softness ?? (Array.isArray(light) ? 0.25 : light.softness);
  const ambient = params?.ambient ?? (Array.isArray(light) ? 0.1 : (light.ambient ?? 0.1));
  const reflectedAmt = params?.reflected ?? (Array.isArray(light) ? 0.4 : light.reflected);
  const specularAmt = params?.specular ?? (Array.isArray(light) ? 0.55 : (light.specular ?? 0.55));
  const shininess = params?.shininess ?? (Array.isArray(light) ? 38 : (light.shininess ?? 38));

  const N = norm3([nx, ny, nz]);
  const ndotl = dot3(N, L);

  // Wrapped diffuse models light-source softness across the terminator
  const wrap = softness * 0.28;
  const diffRaw = clamp((ndotl + wrap) / (1 + wrap), 0, 1);
  const diffuse = diffRaw * intensity * 0.78;

  // Blinn-Phong specular highlight (viewer along +Z)
  const H = norm3([L[0], L[1], L[2] + 1]);
  const ndoth = Math.max(0, dot3(N, H));
  const specGate = ndotl > -0.05 ? clamp((ndotl + 0.05) / 0.25, 0, 1) : 0;
  const specular = specGate * Math.pow(ndoth, shininess * (1.25 - softness * 0.5)) * specularAmt * intensity;

  // Core shadow dip sits right behind the terminator; bounce light lifts the downward-facing shadow underside
  const shadowSide = clamp((-ndotl + 0.08) / 0.55, 0, 1);
  const downward = clamp((-N[1] + 0.22) / 1.15, 0, 1);
  const bounceDir = clamp((-L[0] * N[0] - L[2] * N[2] + 0.5) * 0.5, 0.25, 1);
  const reflected = shadowSide * downward * bounceDir * reflectedAmt * 0.32 * Math.max(0.4, intensity);

  // Subtle core-shadow darkening along the terminator band so core shadow reads clearly darker than reflected light
  const coreBand = Math.exp(-Math.pow((ndotl + 0.14) / (0.22 + softness * 0.12), 2));
  const coreDarken = coreBand * 0.065 * (1 - softness * 0.35);

  const value = clamp(ambient + diffuse + reflected + specular * 0.42 - coreDarken, 0.02, 1);

  let zone: LightZone;
  if (specular > 0.24 || value >= 0.9) zone = 'highlight';
  else if (ndotl >= 0.42) zone = 'light';
  else if (ndotl >= 0.04) zone = 'halftone';
  else if (reflected > 0.055 && N[1] < -0.18) zone = 'reflected';
  else zone = 'core';

  return { value, diffuse, specular, reflected, ndotl, zone };
}

interface Hit {
  t: number;
  p: Vec3;
  n: Vec3;
  kind: 'object' | 'table';
}

const TABLE_Y = -1.0;

function hitSphere(ro: Vec3, rd: Vec3, center: Vec3, radius: number): Hit | null {
  const ox = ro[0] - center[0];
  const oy = ro[1] - center[1];
  const oz = ro[2] - center[2];
  const b = ox * rd[0] + oy * rd[1] + oz * rd[2];
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  let t = -b - s;
  if (t < 1e-4) t = -b + s;
  if (t < 1e-4) return null;
  const p: Vec3 = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
  return { t, p, n: norm3([p[0] - center[0], p[1] - center[1], p[2] - center[2]]), kind: 'object' };
}

function hitEllipsoid(ro: Vec3, rd: Vec3, center: Vec3, rad: Vec3): Hit | null {
  const roS: Vec3 = [(ro[0] - center[0]) / rad[0], (ro[1] - center[1]) / rad[1], (ro[2] - center[2]) / rad[2]];
  const rdS: Vec3 = [rd[0] / rad[0], rd[1] / rad[1], rd[2] / rad[2]];
  const a = dot3(rdS, rdS);
  const b = dot3(roS, rdS);
  const c = dot3(roS, roS) - 1;
  const disc = b * b - a * c;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  let t = (-b - s) / a;
  if (t < 1e-4) t = (-b + s) / a;
  if (t < 1e-4) return null;
  const p: Vec3 = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
  const n = norm3([
    (p[0] - center[0]) / (rad[0] * rad[0]),
    (p[1] - center[1]) / (rad[1] * rad[1]),
    (p[2] - center[2]) / (rad[2] * rad[2]),
  ]);
  return { t, p, n, kind: 'object' };
}

function hitRotatedBox(ro: Vec3, rd: Vec3, center: Vec3, half: Vec3, rotY: number): Hit | null {
  const c = Math.cos(-rotY);
  const s = Math.sin(-rotY);
  const ox = ro[0] - center[0];
  const oy = ro[1] - center[1];
  const oz = ro[2] - center[2];
  const lro: Vec3 = [ox * c - oz * s, oy, ox * s + oz * c];
  const lrd: Vec3 = [rd[0] * c - rd[2] * s, rd[1], rd[0] * s + rd[2] * c];

  let tmin = -1e9;
  let tmax = 1e9;
  let hitAxis = 0;
  let hitSign = 1;

  for (let i = 0; i < 3; i++) {
    if (Math.abs(lrd[i]) < 1e-8) {
      if (lro[i] < -half[i] || lro[i] > half[i]) return null;
    } else {
      const inv = 1 / lrd[i];
      let t1 = (-half[i] - lro[i]) * inv;
      let t2 = (half[i] - lro[i]) * inv;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitAxis = i;
        hitSign = sign;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  const t = tmin > 1e-4 ? tmin : tmax > 1e-4 ? tmax : -1;
  if (t < 0) return null;

  const ln: Vec3 = [0, 0, 0];
  ln[hitAxis] = hitSign;
  const cf = Math.cos(rotY);
  const sf = Math.sin(rotY);
  const n: Vec3 = [ln[0] * cf - ln[2] * sf, ln[1], ln[0] * sf + ln[2] * cf];
  const p: Vec3 = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
  return { t, p, n, kind: 'object' };
}

function hitCylinder(ro: Vec3, rd: Vec3, cx: number, cz: number, yMin: number, yMax: number, r: number): Hit | null {
  const ox = ro[0] - cx;
  const oz = ro[2] - cz;
  let best: Hit | null = null;

  const a = rd[0] * rd[0] + rd[2] * rd[2];
  const b = 2 * (ox * rd[0] + oz * rd[2]);
  const c = ox * ox + oz * oz - r * r;
  const disc = b * b - 4 * a * c;
  if (disc >= 0 && a > 1e-8) {
    const s = Math.sqrt(disc);
    for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
      if (t > 1e-4) {
        const y = ro[1] + rd[1] * t;
        if (y >= yMin && y <= yMax && (!best || t < best.t)) {
          const p: Vec3 = [ro[0] + rd[0] * t, y, ro[2] + rd[2] * t];
          best = { t, p, n: norm3([p[0] - cx, 0, p[2] - cz]), kind: 'object' };
        }
      }
    }
  }
  // Top & bottom caps
  if (Math.abs(rd[1]) > 1e-8) {
    for (const [capY, ny] of [[yMax, 1], [yMin, -1]] as [number, number][]) {
      const t = (capY - ro[1]) / rd[1];
      if (t > 1e-4 && (!best || t < best.t)) {
        const px = ro[0] + rd[0] * t;
        const pz = ro[2] + rd[2] * t;
        if ((px - cx) * (px - cx) + (pz - cz) * (pz - cz) <= r * r) {
          best = { t, p: [px, capY, pz], n: [0, ny, 0], kind: 'object' };
        }
      }
    }
  }
  return best;
}

function hitCone(ro: Vec3, rd: Vec3, yBase: number, height: number, radius: number): Hit | null {
  const yTip = yBase + height;
  const k = radius / height;
  const k2 = k * k;
  const oy = ro[1] - yTip;
  const a = rd[0] * rd[0] + rd[2] * rd[2] - k2 * rd[1] * rd[1];
  const b = 2 * (ro[0] * rd[0] + ro[2] * rd[2] - k2 * oy * rd[1]);
  const c = ro[0] * ro[0] + ro[2] * ro[2] - k2 * oy * oy;
  const disc = b * b - 4 * a * c;
  let best: Hit | null = null;
  if (disc >= 0 && Math.abs(a) > 1e-8) {
    const s = Math.sqrt(disc);
    for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
      if (t > 1e-4) {
        const y = ro[1] + rd[1] * t;
        if (y >= yBase && y <= yTip && (!best || t < best.t)) {
          const px = ro[0] + rd[0] * t;
          const pz = ro[2] + rd[2] * t;
          const rNow = Math.hypot(px, pz);
          const n = norm3([px, rNow * k, pz]);
          best = { t, p: [px, y, pz], n, kind: 'object' };
        }
      }
    }
  }
  // Base cap
  if (Math.abs(rd[1]) > 1e-8) {
    const t = (yBase - ro[1]) / rd[1];
    if (t > 1e-4 && (!best || t < best.t)) {
      const px = ro[0] + rd[0] * t;
      const pz = ro[2] + rd[2] * t;
      if (px * px + pz * pz <= radius * radius) {
        best = { t, p: [px, yBase, pz], n: [0, -1, 0], kind: 'object' };
      }
    }
  }
  return best;
}

/** Vase / egg lathe surface via fast bounded ray-marching with bisection refinement. */
function vaseRadius(y: number): number {
  // Smooth classical ceramic vase resting on y=-1 to y=+0.95
  const t = clamp((y - TABLE_Y) / 1.95, 0, 1);
  return 0.34 + 0.42 * Math.sin(t * Math.PI * 0.88) - 0.16 * Math.sin(t * Math.PI * 2.1) * t + 0.08 * t * t;
}

function hitVase(ro: Vec3, rd: Vec3): Hit | null {
  // Fast bounding cylinder test
  const bound = hitCylinder(ro, rd, 0, 0, TABLE_Y, 0.95, 0.86);
  if (!bound) return null;

  const tStart = Math.max(0.05, bound.t - 0.02);
  const tEnd = tStart + 2.4;
  const steps = 36;
  const dt = (tEnd - tStart) / steps;

  const evalF = (t: number) => {
    const px = ro[0] + rd[0] * t;
    const py = ro[1] + rd[1] * t;
    const pz = ro[2] + rd[2] * t;
    if (py < TABLE_Y || py > 0.95) return 1;
    return Math.hypot(px, pz) - vaseRadius(py);
  };

  let prevT = tStart;
  let prevF = evalF(prevT);
  for (let i = 1; i <= steps; i++) {
    const curT = tStart + i * dt;
    const curF = evalF(curT);
    if (curF <= 0 && prevF > 0) {
      let lo = prevT;
      let hi = curT;
      for (let b = 0; b < 7; b++) {
        const mid = (lo + hi) * 0.5;
        if (evalF(mid) <= 0) hi = mid;
        else lo = mid;
      }
      const t = (lo + hi) * 0.5;
      const p: Vec3 = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
      const eps = 0.015;
      const drdy = (vaseRadius(p[1] + eps) - vaseRadius(p[1] - eps)) / (2 * eps);
      const rLen = Math.hypot(p[0], p[2]) || 1;
      const n = norm3([p[0] / rLen, -drdy, p[2] / rLen]);
      return { t, p, n, kind: 'object' };
    }
    prevT = curT;
    prevF = curF;
  }
  return null;
}

/** Simplified sculptor's head made from geometric primitives (cranium, jaw, brow, nose, cheek planes, neck). */
function hitHead(ro: Vec3, rd: Vec3): Hit | null {
  let best: Hit | null = null;
  const pick = (h: Hit | null) => {
    if (h && (!best || h.t < best.t)) best = h;
  };
  // Cranium
  pick(hitEllipsoid(ro, rd, [0, 0.28, -0.04], [0.64, 0.72, 0.68]));
  // Lower face / jaw
  pick(hitEllipsoid(ro, rd, [0, -0.16, 0.08], [0.46, 0.52, 0.52]));
  // Cheekbones (catch Rembrandt triangle cleanly!)
  pick(hitEllipsoid(ro, rd, [-0.28, -0.02, 0.44], [0.22, 0.18, 0.2]));
  pick(hitEllipsoid(ro, rd, [0.28, -0.02, 0.44], [0.22, 0.18, 0.2]));
  // Brow ridge
  pick(hitEllipsoid(ro, rd, [0, 0.26, 0.5], [0.42, 0.1, 0.16]));
  // Nose bridge & tip (casts nose shadow onto cheek for Rembrandt lighting!)
  pick(hitEllipsoid(ro, rd, [0, 0.06, 0.66], [0.11, 0.2, 0.17]));
  pick(hitEllipsoid(ro, rd, [0, -0.07, 0.74], [0.12, 0.09, 0.14]));
  // Chin
  pick(hitEllipsoid(ro, rd, [0, -0.5, 0.44], [0.18, 0.14, 0.18]));
  // Ears
  pick(hitEllipsoid(ro, rd, [-0.63, 0.08, -0.06], [0.09, 0.19, 0.12]));
  pick(hitEllipsoid(ro, rd, [0.63, 0.08, -0.06], [0.09, 0.19, 0.12]));
  // Neck & bust base
  pick(hitCylinder(ro, rd, 0, -0.08, TABLE_Y, -0.45, 0.27));
  pick(hitEllipsoid(ro, rd, [0, -0.94, -0.06], [0.76, 0.26, 0.42]));
  return best;
}

function hitObject(ro: Vec3, rd: Vec3, shape: ShapeKind): Hit | null {
  switch (shape) {
    case 'sphere':
      return hitSphere(ro, rd, [0, -0.05, 0], 0.95);
    case 'cube':
      return hitRotatedBox(ro, rd, [0, -0.22, 0], [0.76, 0.78, 0.76], 0.52);
    case 'cylinder':
      return hitCylinder(ro, rd, 0, 0, TABLE_Y, 0.85, 0.72);
    case 'cone':
      return hitCone(ro, rd, TABLE_Y, 1.9, 0.88);
    case 'vase':
      return hitVase(ro, rd);
    case 'head':
      return hitHead(ro, rd);
  }
}

function hitTable(ro: Vec3, rd: Vec3): Hit | null {
  if (rd[1] >= -1e-5) return null;
  const t = (TABLE_Y - ro[1]) / rd[1];
  if (t <= 1e-4 || t > 30) return null;
  const p: Vec3 = [ro[0] + rd[0] * t, TABLE_Y, ro[2] + rd[2] * t];
  return { t, p, n: [0, 1, 0], kind: 'table' };
}

/** Soft shadow visibility factor (1 = fully lit, 0 = deep cast shadow). */
function shadowVisibility(p: Vec3, L: Vec3, shape: ShapeKind, softness: number): number {
  const origin: Vec3 = [p[0] + L[0] * 0.02, p[1] + L[1] * 0.02, p[2] + L[2] * 0.02];
  if (softness < 0.08) {
    return hitObject(origin, L, shape) ? 0 : 1;
  }
  // 5-sample disk around light direction for smooth penumbra
  const spread = softness * 0.14;
  const up: Vec3 = Math.abs(L[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const tx = up[1] * L[2] - up[2] * L[1];
  const ty = up[2] * L[0] - up[0] * L[2];
  const tz = up[0] * L[1] - up[1] * L[0];
  const tU = norm3([tx, ty, tz]);
  const tV = norm3([
    L[1] * tU[2] - L[2] * tU[1],
    L[2] * tU[0] - L[0] * tU[2],
    L[0] * tU[1] - L[1] * tU[0],
  ]);

  const offsets: [number, number][] = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let lit = 0;
  for (const [ox, oy] of offsets) {
    const dir = norm3([
      L[0] + (tU[0] * ox + tV[0] * oy) * spread,
      L[1] + (tU[1] * ox + tV[1] * oy) * spread,
      L[2] + (tU[2] * ox + tV[2] * oy) * spread,
    ]);
    if (!hitObject(origin, dir, shape)) lit += 1;
  }
  return lit / offsets.length;
}

/** Applies warm/cool key tinting with complementary shadow tinting using OKLab mixing. */
function tintValue(value: number, warmth: number, monochrome: boolean, baseColor?: RGB): RGB {
  const v = clamp(value, 0, 1);
  if (monochrome) {
    const g = Math.round(v * 255);
    return [g, g, g];
  }
  const neutral: RGB = baseColor
    ? [baseColor[0] * v, baseColor[1] * v, baseColor[2] * v]
    : [v * 238, v * 234, v * 228];

  if (Math.abs(warmth) < 0.03) return neutral;

  const w = Math.abs(warmth);
  const warmLight: RGB = [255, 224, 174];
  const coolShadow: RGB = [42, 56, 98];
  const coolLight: RGB = [194, 224, 255];
  const warmShadow: RGB = [82, 54, 42];

  const lightTint = warmth > 0 ? warmLight : coolLight;
  const shadowTint = warmth > 0 ? coolShadow : warmShadow;

  const lightTarget: RGB = [
    (neutral[0] * 0.5 + lightTint[0] * 0.5) * (0.4 + 0.65 * v),
    (neutral[1] * 0.5 + lightTint[1] * 0.5) * (0.4 + 0.65 * v),
    (neutral[2] * 0.5 + lightTint[2] * 0.5) * (0.4 + 0.65 * v),
  ];
  const shadowTarget: RGB = [
    shadowTint[0] * (0.35 + v * 1.1),
    shadowTint[1] * (0.35 + v * 1.1),
    shadowTint[2] * (0.35 + v * 1.1),
  ];

  const tinted = mixOklab(shadowTarget, lightTarget, clamp((v - 0.08) / 0.82, 0, 1));
  return mixOklab(neutral, tinted, w * 0.72);
}

/**
 * Analytical ray-caster rendering the chosen 3D object on a studio table with cast shadow,
 * core shadow, reflected bounce light, highlight, warm/cool complementary tinting,
 * and optional discrete value-step quantization.
 */
export function renderScene(w: number, h: number, scene: SceneParams): Uint8ClampedArray<ArrayBuffer> {
  const width = Math.max(1, Math.round(w));
  const height = Math.max(1, Math.round(h));
  const out = new Uint8ClampedArray(width * height * 4);

  const L = lightDirection(scene.light.azimuth, scene.light.elevation);
  const steps = scene.valueSteps && scene.valueSteps >= 2 ? scene.valueSteps : 0;
  const mono = Boolean(scene.monochrome);
  const warmth = scene.light.warmth ?? 0;
  const camPos: Vec3 = [0, 0.32, 4.15];
  const lookAt: Vec3 = [0, -0.18, 0];
  const fwd = norm3([lookAt[0] - camPos[0], lookAt[1] - camPos[1], lookAt[2] - camPos[2]]);
  // fwd × worldUp: camera right points to +X when looking down −Z, so the picture is neither mirrored nor upside down.
  const right = norm3([-fwd[2], 0, fwd[0]]);
  const up = norm3([
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ]);

  const aspect = width / height;
  const tanHalf = Math.tan((36 * Math.PI) / 180 / 2);

  for (let py = 0; py < height; py++) {
    const ndcY = (1 - (2 * (py + 0.5)) / height) * tanHalf;
    for (let px = 0; px < width; px++) {
      const ndcX = ((2 * (px + 0.5)) / width - 1) * aspect * tanHalf;
      const rd = norm3([
        fwd[0] + right[0] * ndcX + up[0] * ndcY,
        fwd[1] + right[1] * ndcX + up[1] * ndcY,
        fwd[2] + right[2] * ndcX + up[2] * ndcY,
      ]);

      const objHit = hitObject(camPos, rd, scene.shape);
      const tblHit = hitTable(camPos, rd);
      const hit =
        objHit && tblHit ? (objHit.t < tblHit.t ? objHit : tblHit) : objHit ?? tblHit;

      let scalar: number;
      if (!hit) {
        // Studio backdrop gradient
        const grad = 0.2 + 0.16 * (1 - py / height);
        scalar = clamp(grad * (0.75 + scene.light.intensity * 0.25), 0.08, 0.48);
      } else if (hit.kind === 'object') {
        const res = shadeSphere(hit.n[0], hit.n[1], hit.n[2], scene.light);
        // Self-shadow for head / vase nose & brow
        let selfVis = 1;
        if (scene.shape === 'head' && res.ndotl > 0.02) {
          selfVis = shadowVisibility(hit.p, L, 'head', scene.light.softness * 0.65);
        }
        const ambient = scene.light.ambient ?? 0.1;
        scalar = clamp(
          ambient + (res.diffuse + res.specular * 0.42) * selfVis + res.reflected,
          0.03,
          1,
        );
      } else {
        // Table plane with distance falloff and cast shadow
        const dist = Math.hypot(hit.p[0], hit.p[2]);
        const falloff = clamp(1 - dist * 0.12, 0.32, 1);
        const vis = shadowVisibility(hit.p, L, scene.shape, scene.light.softness);
        const litTable = (0.28 + 0.44 * Math.max(0.15, L[1]) * scene.light.intensity) * falloff;
        // Contact shadow gets slightly deeper near base of object
        const contact = 0.85 + 0.15 * clamp((dist - 0.6) / 0.9, 0, 1);
        const shadowFloor = 0.065 + scene.light.softness * 0.045;
        scalar = clamp(shadowFloor + (litTable - shadowFloor) * vis * contact, 0.04, 0.88);
      }

      if (steps > 0) scalar = quantize(scalar, steps);

      const rgb = tintValue(scalar, warmth, mono, hit?.kind === 'object' ? scene.baseColor : undefined);
      const idx = (py * width + px) * 4;
      out[idx] = Math.round(clamp(rgb[0], 0, 255));
      out[idx + 1] = Math.round(clamp(rgb[1], 0, 255));
      out[idx + 2] = Math.round(clamp(rgb[2], 0, 255));
      out[idx + 3] = 255;
    }
  }

  return out;
}

/** Computes approximate 2D normalized `[0..1, 0..1]` callout positions for the 6 zones on a sphere. */
export function getZoneCallouts(light: LightParams): { id: LightZone; x: number; y: number; ar: string; en: string }[] {
  const L = lightDirection(light.azimuth, light.elevation);
  const cx = 0.5;
  const cy = 0.49;
  const rx = 0.25;
  const ry = 0.34;
  // Half-vector projected
  const H = norm3([L[0], L[1], L[2] + 1]);
  const hx = clamp(cx + H[0] * rx * 0.9, 0.16, 0.84);
  const hy = clamp(cy - H[1] * ry * 0.9, 0.12, 0.82);

  const lx = clamp(cx + L[0] * rx * 0.95, 0.18, 0.82);
  const ly = clamp(cy - L[1] * ry * 0.95, 0.12, 0.82);

  const htx = clamp(cx - L[0] * rx * 0.05, 0.2, 0.8);
  const hty = clamp(cy + L[1] * ry * 0.08, 0.2, 0.8);

  const coreX = clamp(cx - L[0] * rx * 0.52, 0.18, 0.82);
  const coreY = clamp(cy + L[1] * ry * 0.38, 0.2, 0.78);

  const refX = clamp(cx - L[0] * rx * 0.42, 0.2, 0.8);
  const refY = clamp(cy + ry * 0.76, 0.55, 0.86);

  const castX = clamp(cx - L[0] * rx * 1.48, 0.12, 0.88);
  const castY = 0.86;

  const lookup = (id: LightZone) => ZONE_META.find((z) => z.id === id)!;
  return [
    { id: 'highlight', x: hx, y: hy, ar: lookup('highlight').ar, en: lookup('highlight').en },
    { id: 'light', x: lx, y: ly, ar: lookup('light').ar, en: lookup('light').en },
    { id: 'halftone', x: htx, y: hty, ar: lookup('halftone').ar, en: lookup('halftone').en },
    { id: 'core', x: coreX, y: coreY, ar: lookup('core').ar, en: lookup('core').en },
    { id: 'reflected', x: refX, y: refY, ar: lookup('reflected').ar, en: lookup('reflected').en },
    { id: 'cast', x: castX, y: castY, ar: lookup('cast').ar, en: lookup('cast').en },
  ];
}

/** Procedural SVG primitives for hatching, cross-hatching, stippling, and gradation driven by shaded value. */
export interface HatchPrimitive {
  kind: 'line' | 'dot';
  x1: number;
  y1: number;
  x2?: number;
  y2?: number;
  r?: number;
  opacity: number;
}

export function generateHatchingPrimitives(opts: {
  style: HatchStyle;
  light: LightParams;
  density: number; // 0.5 to 1.8
  angleDeg: number;
  cx: number;
  cy: number;
  radius: number;
}): HatchPrimitive[] {
  const { style, light, density, angleDeg, cx, cy, radius } = opts;
  const out: HatchPrimitive[] = [];

  const sampleDarkness = (px: number, py: number): number | null => {
    const nx = (px - cx) / radius;
    const ny = -(py - cy) / radius;
    const r2 = nx * nx + ny * ny;
    if (r2 > 0.98) return null;
    const nz = Math.sqrt(Math.max(0, 1 - r2));
    const s = shadeSphere(nx, ny, nz, light);
    return 1 - s.value;
  };

  if (style === 'stipple') {
    const step = Math.max(4.5, 11 / density);
    let idx = 0;
    for (let y = cy - radius; y <= cy + radius; y += step) {
      for (let x = cx - radius; x <= cx + radius; x += step) {
        idx += 1;
        // Deterministic jitter from grid index
        const jx = (((idx * 73) % 19) / 19 - 0.5) * step * 0.72;
        const jy = (((idx * 41) % 17) / 17 - 0.5) * step * 0.72;
        const px = x + jx;
        const py = y + jy;
        const dark = sampleDarkness(px, py);
        if (dark === null || dark < 0.14) continue;
        // Keep dot probabilistically (deterministically) proportional to darkness
        const threshold = ((idx * 31 + Math.round(px) * 13) % 100) / 100;
        if (threshold < dark * 1.15) {
          out.push({
            kind: 'dot',
            x1: px,
            y1: py,
            r: 0.75 + dark * 1.45,
            opacity: clamp(0.35 + dark * 0.65, 0.25, 0.95),
          });
        }
      }
    }
    return out;
  }

  const addHatchPass = (deg: number, minDark: number, stepScale = 1) => {
    const rad = (deg * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const px = -dy;
    const py = dx;
    const spacing = Math.max(4.5, (10.5 / density) * stepScale);
    const segStep = 7;

    for (let offset = -radius; offset <= radius; offset += spacing) {
      const bx = cx + px * offset;
      const by = cy + py * offset;
      let segStart: [number, number] | null = null;
      let darkAccum = 0;
      let darkCount = 0;

      for (let s = -radius; s <= radius; s += segStep) {
        const x = bx + dx * s;
        const y = by + dy * s;
        const dark = sampleDarkness(x, y);
        const active = dark !== null && dark >= minDark;
        if (active) {
          if (!segStart) segStart = [x, y];
          darkAccum += dark;
          darkCount += 1;
        } else if (segStart) {
          const avgD = darkAccum / Math.max(1, darkCount);
          out.push({
            kind: 'line',
            x1: segStart[0],
            y1: segStart[1],
            x2: bx + dx * (s - segStep),
            y2: by + dy * (s - segStep),
            opacity: clamp(0.28 + avgD * 0.72, 0.25, 0.95),
          });
          segStart = null;
          darkAccum = 0;
          darkCount = 0;
        }
      }
      if (segStart) {
        const avgD = darkAccum / Math.max(1, darkCount);
        out.push({
          kind: 'line',
          x1: segStart[0],
          y1: segStart[1],
          x2: bx + dx * radius,
          y2: by + dy * radius,
          opacity: clamp(0.28 + avgD * 0.72, 0.25, 0.95),
        });
      }
    }
  };

  if (style === 'hatching') {
    addHatchPass(angleDeg, 0.22, 1.0);
    addHatchPass(angleDeg, 0.52, 0.65);
  } else if (style === 'cross') {
    addHatchPass(angleDeg, 0.2, 1.05);
    addHatchPass(angleDeg + 65, 0.44, 1.05);
    addHatchPass(angleDeg - 55, 0.7, 1.1);
  } else {
    // Gradation: soft dense strokes following sphere curvature approximation
    addHatchPass(angleDeg, 0.12, 0.72);
    addHatchPass(angleDeg + 14, 0.35, 0.72);
  }

  return out;
}

/** Compares a student's painted grayscale array inside a sphere against the analytical reference. */
export function compareSphereValues(
  studentValues: Float32Array,
  w: number,
  h: number,
  light: LightParams,
): {
  similarityPct: number;
  lightZoneDiff: number;
  shadowZoneDiff: number;
  summary: string;
} {
  let totalAbs = 0;
  let count = 0;
  let lightSum = 0;
  let lightCnt = 0;
  let shadowSum = 0;
  let shadowCnt = 0;

  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.42;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - cx) / r;
      const ny = -(y + 0.5 - cy) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 0.96) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2));
      const ref = shadeSphere(nx, ny, nz, light);
      const stu = clamp(studentValues[y * w + x], 0, 1);
      const diff = stu - ref.value;
      totalAbs += Math.abs(diff);
      count += 1;
      if (ref.ndotl >= 0.1) {
        lightSum += diff;
        lightCnt += 1;
      } else {
        shadowSum += diff;
        shadowCnt += 1;
      }
    }
  }

  const mae = count > 0 ? totalAbs / count : 1;
  const similarityPct = Math.round(clamp(1 - mae * 1.45, 0, 1) * 100);
  const lightZoneDiff = lightCnt > 0 ? lightSum / lightCnt : 0;
  const shadowZoneDiff = shadowCnt > 0 ? shadowSum / shadowCnt : 0;

  let summary = 'توزيع الدرجات قريب جدا من المرجع، مع انتقال متوازن بين الإضاءة والظل.';
  if (shadowZoneDiff > 0.14) {
    summary = 'منطقة الظل في رسمك أفتح من المرجع؛ جرّب تعميق قلب الظل لإبراز الحجم.';
  } else if (lightZoneDiff < -0.14) {
    summary = 'الجانب المضاء في رسمك أغمق من المرجع؛ اترك درجة أفتح قرب اللمعة.';
  } else if (similarityPct < 60) {
    summary = 'تحقّق من اتجاه مصدر الضوء وضع أفتح الدرجات مقابل الضوء وأغمقها في قلب الظل.';
  }

  return { similarityPct, lightZoneDiff, shadowZoneDiff, summary };
}

/** 8 rounds for «أين مصدر الضوء؟» (Match-the-light game). */
export interface LightGameRound {
  id: string;
  shape: ShapeKind;
  azimuth: number;
  elevation: number;
  label: string;
  hint: string;
}

export const LIGHT_GAME_ROUNDS: LightGameRound[] = [
  { id: 'light-round-1', shape: 'sphere', azimuth: -48, elevation: 42, label: 'كرة تحت ضوء علوي يساري', hint: 'تتبع موضع اللمعة العلوية واتجاه الظل الساقط نحو اليمين.' },
  { id: 'light-round-2', shape: 'cube', azimuth: 55, elevation: 32, label: 'مكعب بضوء جانبي يميني', hint: 'الوجه الأكثر سطوعا يواجه المصباح مباشرة، والظل الساقط يمتد إلى اليسار.' },
  { id: 'light-round-3', shape: 'cylinder', azimuth: -78, elevation: 22, label: 'أسطوانة بإضاءة جانبية منخفضة', hint: 'لاحظ الظل الساقط الطويل؛ الظل الطويل يعني ارتفاعا منخفضا للضوء.' },
  { id: 'light-round-4', shape: 'cone', azimuth: 20, elevation: 68, label: 'مخروط بإضاءة علوية قريبة من الرأس', hint: 'الظل الساقط قصير وقريب من القاعدة لأن المصباح مرتفع جدا.' },
  { id: 'light-round-5', shape: 'vase', azimuth: 72, elevation: 38, label: 'مزهرية بضوء يميني متوسط الارتفاع', hint: 'ابحث عن خط اللمعة اللامع على جانب المزهرية الأيمن.' },
  { id: 'light-round-6', shape: 'sphere', azimuth: -125, elevation: 28, label: 'كرة بإضاءة خلفية جانبية', hint: 'معظم الوجه الأمامي مظلل، وتظهر حافة مضيئة رفيعة على اليسار.' },
  { id: 'light-round-7', shape: 'head', azimuth: -46, elevation: 44, label: 'رأس بإضاءة رامبرانت', hint: 'انظر إلى مثلث الضوء على الخد الأيمن وظل الأنف الممتد لليمين والأسفل.' },
  { id: 'light-round-8', shape: 'cube', azimuth: 132, elevation: 48, label: 'مكعب بإضاءة خلفية يمينية', hint: 'الظل الساقط يتجه للأمام واليسار، والسطح العلوي يتلقى معظم الضوء.' },
];

export const VALUE_BRUSHES: { id: string; label: string; value: number; swatch: string }[] = [
  { id: 'v1', label: 'لمعة (أبيض)', value: 0.96, swatch: '#f5f5f5' },
  { id: 'v2', label: 'فاتح', value: 0.76, swatch: '#c2c2c2' },
  { id: 'v3', label: 'متوسط', value: 0.52, swatch: '#858585' },
  { id: 'v4', label: 'ظل داكن', value: 0.28, swatch: '#474747' },
  { id: 'v5', label: 'قلب الظل', value: 0.1, swatch: '#1a1a1a' },
];

/** Angular error in degrees between two light directions. */
export function lightAngleErrorDeg(az1: number, el1: number, az2: number, el2: number): number {
  const a = lightDirection(az1, el1);
  const b = lightDirection(az2, el2);
  const d = clamp(dot3(a, b), -1, 1);
  return (Math.acos(d) * 180) / Math.PI;
}
