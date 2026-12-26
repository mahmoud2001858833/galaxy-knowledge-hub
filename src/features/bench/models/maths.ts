/** The mathematics behind the geometry, probability and Fourier labs. Pure functions, no three.js. */
export type Solid = 'prism' | 'cylinder' | 'cone' | 'sphere' | 'pyramid';
/** Volume and surface area of a solid with base radius (or half-width) r and height h. */
export function solid(kind: Solid, r: number, h: number): { v: number; a: number } {
  const P = Math.PI;
  switch (kind) {
    case 'cylinder': return { v: P * r * r * h, a: 2 * P * r * (r + h) };
    case 'cone': { const l = Math.hypot(r, h); return { v: (P * r * r * h) / 3, a: P * r * (r + l) }; }
    case 'sphere': return { v: (4 / 3) * P * r ** 3, a: 4 * P * r * r };
    case 'prism': { const s = r * Math.sqrt(3); return { v: ((Math.sqrt(3) / 4) * s * s) * h, a: 2 * (Math.sqrt(3) / 4) * s * s + 3 * s * h }; }
    default: { const s = 2 * r, l = Math.hypot(r, h); return { v: (s * s * h) / 3, a: s * s + 2 * s * l }; }
  }
}
/** Area of the horizontal slice at height y (0 at the base, h at the top). */
export function slice(kind: Solid, r: number, h: number, y: number): number {
  if (y < 0 || y > h) return 0; const P = Math.PI;
  switch (kind) {
    case 'cylinder': return P * r * r;
    case 'cone': { const q = r * (1 - y / h); return P * q * q; }
    case 'sphere': { const c = h / 2, d = Math.abs(y - c); return d >= r ? 0 : P * (r * r - d * d); }
    case 'prism': { const s = r * Math.sqrt(3); return (Math.sqrt(3) / 4) * s * s; }
    default: { const s = 2 * r * (1 - y / h); return s * s; }
  }
}
/** Cutting a cone of half-angle `theta` (degrees from the axis) with a plane tilted `alpha`
 *  degrees from the base: the curve you get, and how far it is from a circle. */
export function conic(theta: number, alpha: number): { name: string; e: number } {
  const e = Math.sin((alpha * Math.PI) / 180) / Math.cos((theta * Math.PI) / 180);
  return { name: e < 0.02 ? 'دائرة' : e < 0.985 ? 'قطع ناقص' : e < 1.015 ? 'قطع مكافئ' : 'قطع زائد', e };
}
/* ── Probability ──────────────────────────────────────────────────────────── */
export const choose = (n: number, k: number) => { if (k < 0 || k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
export const binom = (n: number, k: number, p = 0.5) => choose(n, k) * p ** k * (1 - p) ** (n - k);
/** Chance of each total when `n` fair dice of `f` faces are thrown. Index 0 is the smallest total. */
export function dice(n: number, f = 6): number[] {
  let d = [1]; for (let i = 0; i < n; i++) { const o = new Array(d.length + f - 1).fill(0); for (let a = 0; a < d.length; a++) for (let b = 0; b < f; b++) o[a + b] += d[a] / f; d = o; }
  return d;
}
export const normal = (x: number, mu: number, sd: number) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
/* ── Fourier ──────────────────────────────────────────────────────────────── */
export type Shape = 'square' | 'saw' | 'triangle' | 'pulse';
/** Amplitude and phase of harmonic n (n ≥ 1) of a wave of period 2π and height 1. */
export function harmonic(shape: Shape, n: number): { amp: number; phase: number } {
  switch (shape) {
    case 'square': return { amp: n % 2 ? 4 / (Math.PI * n) : 0, phase: 0 };
    case 'triangle': return { amp: n % 2 ? 8 / (Math.PI * Math.PI * n * n) * (((n - 1) / 2) % 2 ? -1 : 1) : 0, phase: 0 };
    case 'saw': return { amp: (2 / (Math.PI * n)) * (n % 2 ? 1 : -1), phase: 0 };
    default: return { amp: n % 2 ? (4 / (Math.PI * n)) * (((n - 1) / 2) % 2 ? -1 : 1) : 0, phase: Math.PI / 2 };
  }
}
/** The wave rebuilt from its first `N` harmonics at angle t. */
export function partial(shape: Shape, N: number, t: number): number {
  let y = 0; for (let n = 1; n <= N; n++) { const { amp, phase } = harmonic(shape, n); if (amp) y += amp * Math.sin(n * t + phase); }
  return y;
}
/** The wave itself, for comparison. */
export function exact(shape: Shape, t: number): number {
  const x = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  switch (shape) {
    case 'square': return x < Math.PI ? 1 : -1;
    case 'triangle': return (2 / Math.PI) * Math.asin(Math.sin(t));
    case 'saw': return x < Math.PI ? x / Math.PI : (x - 2 * Math.PI) / Math.PI;
    default: return x < Math.PI / 2 || x > (3 * Math.PI) / 2 ? 1 : -1; // an even pulse, cosines only
  }
}
/* ── Surfaces ─────────────────────────────────────────────────────────────── */
export type Surf = 'saddle' | 'bowl' | 'ripple' | 'hill' | 'monkey';
export function surface(k: Surf, x: number, y: number, a = 1, b = 1): number {
  switch (k) {
    case 'bowl': return a * x * x + b * y * y;
    case 'saddle': return a * x * x - b * y * y;
    case 'ripple': { const r = Math.hypot(x, y); return a * Math.sin(b * r * 2) / (1 + r * r * 0.25); }
    case 'hill': return a * Math.exp(-(x * x + y * y) / (2 * Math.max(0.2, b))) * 3;
    default: return a * (x ** 3 - 3 * x * y * y) * 0.3 * b;
  }
}
/** Slope in x and y, worked out numerically — the gradient. */
export function grad(k: Surf, x: number, y: number, a = 1, b = 1, d = 1e-4): [number, number] {
  return [(surface(k, x + d, y, a, b) - surface(k, x - d, y, a, b)) / (2 * d), (surface(k, x, y + d, a, b) - surface(k, x, y - d, a, b)) / (2 * d)];
}
