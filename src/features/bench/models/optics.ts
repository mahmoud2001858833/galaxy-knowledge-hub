/** Geometric and wave optics. Lengths in the unit the caller uses unless said otherwise. */
/** Thin lens: image distance (+ real, − virtual) for object distance u and focal length f (f<0 diverging). */
export const imageAt = (u: number, f: number) => (Math.abs(u - f) < 1e-9 ? Infinity : (u * f) / (u - f));

/** Cauchy dispersion n(λ) with λ in nm. */
export const GLASS = {
  crown: { name: 'زجاج تاجي', a: 1.5046, b: 0.0042 },
  flint: { name: 'زجاج صوّاني', a: 1.6700, b: 0.00743 },
  water: { name: 'ماء', a: 1.3240, b: 0.003046 },
  diamond: { name: 'ألماس', a: 2.3787, b: 0.01343 },
} as const;
export type GlassId = keyof typeof GLASS;
export const index = (g: GlassId, nm: number) => GLASS[g].a + GLASS[g].b / (nm / 1000) ** 2;

export type P2 = [number, number];
/** A ray through an equilateral prism (side s, centred, apex up). Returns the corners of its path and the deviation (deg), or total reflection. */
export function prism(n: number, incDeg: number, s: number, far: number): { path: P2[]; dev: number; r1: number; out: number | null } {
  const h = (s * Math.sqrt(3)) / 2, A: P2 = [0, (2 * h) / 3], Bl: P2 = [-s / 2, -h / 3], C: P2 = [s / 2, -h / 3];
  const e: P2 = [(A[0] + Bl[0]) / 2, (A[1] + Bl[1]) / 2 - s * 0.06];
  const nrm: P2 = [-Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]; // outward normal of the left face
  const i = (incDeg * Math.PI) / 180, rot = (v: P2, a: number): P2 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const inward: P2 = [-nrm[0], -nrm[1]];
  const d0 = rot(inward, i); // comes from below the normal, bends towards the base
  const start: P2 = [e[0] - d0[0] * far, e[1] - d0[1] * far];
  const r = Math.asin(Math.sin(i) / n), d1 = rot(inward, r);
  const hit = (p: P2, d: P2, a: P2, b: P2): number | null => { const ex = b[0] - a[0], ey = b[1] - a[1], q = d[0] * ey - d[1] * ex; if (Math.abs(q) < 1e-9) return null; const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / q, u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / q; return t > 1e-6 && u >= 0 && u <= 1 ? t : null; };
  const faces: [P2, P2, P2][] = [[A, C, [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]], [Bl, C, [0, -1]]];
  const path: P2[] = [start, e]; let p = e, d = d1, out: number | null = null;
  for (let k = 0; k < 3; k++) {
    let best: { t: number; nn: P2 } | null = null;
    for (const [a, b, nn] of [...faces, [A, Bl, nrm] as [P2, P2, P2]]) { const t = hit(p, d, a, b); if (t !== null && (!best || t < best.t)) best = { t, nn }; }
    if (!best) break;
    p = [p[0] + d[0] * best.t, p[1] + d[1] * best.t]; path.push(p);
    const c = d[0] * best.nn[0] + d[1] * best.nn[1], s1 = Math.sqrt(Math.max(0, 1 - c * c)), s2 = n * s1;
    if (s2 < 1) {
      const cr = d[0] * best.nn[1] - d[1] * best.nn[0], a2 = Math.asin(s2) * -Math.sign(cr);
      d = rot(best.nn, a2); out = (Math.asin(s2) * 180) / Math.PI; path.push([p[0] + d[0] * far, p[1] + d[1] * far]);
      const dev = (Math.acos(Math.max(-1, Math.min(1, d0[0] * d[0] + d0[1] * d[1]))) * 180) / Math.PI;
      return { path, dev, r1: (r * 180) / Math.PI, out: k === 0 ? out : null };
    }
    d = [d[0] - 2 * c * best.nn[0], d[1] - 2 * c * best.nn[1]];
  }
  return { path, dev: NaN, r1: (r * 180) / Math.PI, out: null };
}

const sinc = (x: number) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x);
/** Fraunhofer intensity (0…1) at angle θ for `slits` slits of width a, spacing d (all metres). */
export function slitPattern(theta: number, lambda: number, slits: number, d: number, a: number): number {
  const s = Math.sin(theta), env = sinc((Math.PI * a * s) / lambda) ** 2;
  if (slits < 2) return env;
  const g = (Math.PI * d * s) / lambda, den = Math.sin(g);
  const m = Math.abs(den) < 1e-6 ? 1 : (Math.sin(slits * g) / (slits * den)) ** 2;
  return env * m;
}

export const HC = 1239.84; // eV·nm
export const WORK = { Cs: [2.1, 'السيزيوم'], Na: [2.36, 'الصوديوم'], Ca: [2.9, 'الكالسيوم'], Zn: [4.3, 'الخارصين'], Pt: [5.65, 'البلاتين'] } as const;
/** Largest kinetic energy of photoelectrons in eV (negative: none come out). */
export const kmax = (nm: number, metal: keyof typeof WORK) => HC / nm - WORK[metal][0];
/** Share of the electrons that reach the collector at voltage V. */
export const collected = (k: number, V: number) => (k <= 0 ? 0 : V >= 0 ? 1 : V <= -k ? 0 : (1 + V / k) ** 1.5);
/** Speed of sound in air (m/s) at t °C. */
export const soundSpeed = (t: number) => 331.3 * Math.sqrt(1 + t / 273.15);
