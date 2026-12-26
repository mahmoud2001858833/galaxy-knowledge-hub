/** Circuits, relativity, quantum waves, fusion, materials, orbits and nuclei. */

/* ---- three lamps on one battery. An empty holder is Infinity. */
export type Wiring = 'series' | 'parallel' | 'mixed';
export function circuit(kind: Wiring, E: number, r: number, R: [number, number, number]) {
  const par = (a: number, b: number) => (a === Infinity ? b : b === Infinity ? a : (a * b) / (a + b));
  const Rt = kind === 'series' ? R[0] + R[1] + R[2] : kind === 'parallel' ? par(par(R[0], R[1]), R[2]) : R[0] + par(R[1], R[2]);
  const I = Rt === Infinity ? 0 : E / (Rt + r), V = E - I * r, on = (v: number, q: number) => (q === Infinity ? 0 : v / q);
  const i = kind === 'series' ? [I, I, I] : kind === 'parallel' ? R.map((q) => on(V, q)) : [I, on(V - I * R[0], R[1]), on(V - I * R[0], R[2])];
  if (kind === 'mixed' && (R[0] === Infinity || I === 0)) { i[1] = 0; i[2] = 0; }
  return { Rt, I, V, i, u: i.map((q, k) => (R[k] === Infinity ? 0 : q * R[k])), P: E * I };
}

export const gamma = (b: number) => 1 / Math.sqrt(1 - b * b);

/* ---- one electron meeting a barrier; units: nm, eV, fs */
const H2M = 0.0380998; // ħ²/2m in eV·nm²
const HBAR = 0.6582119; // eV·fs
/** Exact transmission of a square barrier. */
export function transmission(E: number, V: number, w: number) {
  if (V <= 0) return 1; if (Math.abs(E - V) < 1e-6) return 1 / (1 + (V * w * w) / (4 * H2M));
  const k = Math.sqrt(Math.abs(V - E) / H2M) * w, s = E < V ? Math.sinh(k) : Math.sin(k); return 1 / (1 + (V * V * s * s) / (4 * E * Math.abs(V - E)));
}
export interface Wave { n: number; dx: number; re: Float64Array; im: Float64Array; V: Float64Array; cr: Float64Array; ci: Float64Array; dr: Float64Array; di: Float64Array }
export function packet(n: number, L: number, x0: number, s: number, E: number, V0: number, w: number): Wave {
  const dx = L / n, k = Math.sqrt(E / H2M), z = () => new Float64Array(n), q: Wave = { n, dx, re: z(), im: z(), V: z(), cr: z(), ci: z(), dr: z(), di: z() };
  let t = 0; for (let i = 0; i < n; i++) { const x = (i + 0.5) * dx - L / 2, a = Math.exp(-(((x - x0) / (2 * s)) ** 2)); q.re[i] = a * Math.cos(k * x); q.im[i] = a * Math.sin(k * x); q.V[i] = Math.abs(x) <= w / 2 ? V0 : 0; t += a * a * dx; }
  const m = 1 / Math.sqrt(t); for (let i = 0; i < n; i++) { q.re[i] *= m; q.im[i] *= m; } return q;
}
/** Crank–Nicolson step: keeps the total probability at exactly one. */
export function evolve(q: Wave, dt: number) {
  const { n, dx, re, im, V, cr, ci, dr, di } = q, a = (dt * H2M) / (2 * HBAR * dx * dx), v = dt / (2 * HBAR);
  let pr = 0, pi = 0, er = 0, ei = 0; // Thomas algorithm for  −ia·ψ(i±1) + (1 + i(2a + vV))ψ
  for (let i = 0; i < n; i++) {
    const b = 2 * a + v * V[i], lr = i ? re[i - 1] : 0, li = i ? im[i - 1] : 0, rr = i < n - 1 ? re[i + 1] : 0, ri = i < n - 1 ? im[i + 1] : 0;
    const sr = re[i] + b * im[i] - a * (li + ri), si = im[i] - b * re[i] + a * (lr + rr);
    const mr = 1 - a * pi, mi = b + a * pr, m = mr * mr + mi * mi, nr = sr - a * ei, ni = si + a * er; // m = diag + ia·c(i−1)
    cr[i] = (-a * mi) / m; ci[i] = (-a * mr) / m; dr[i] = (nr * mr + ni * mi) / m; di[i] = (ni * mr - nr * mi) / m; pr = cr[i]; pi = ci[i]; er = dr[i]; ei = di[i];
  }
  for (let i = n - 1; i >= 0; i--) { const r = i < n - 1 ? re[i + 1] : 0, m = i < n - 1 ? im[i + 1] : 0; re[i] = dr[i] - (cr[i] * r - ci[i] * m); im[i] = di[i] - (cr[i] * m + ci[i] * r); }
}
export const share = (q: Wave, from: number, to: number) => { let s = 0; for (let i = Math.max(0, Math.floor(from * q.n)); i < Math.min(q.n, Math.floor(to * q.n)); i++) s += (q.re[i] ** 2 + q.im[i] ** 2) * q.dx; return s; };

/* ---- D–T plasma. T in keV, n in 10²⁰ m⁻³ */
/** Reactivity ⟨σv⟩ in m³/s (Bosch & Hale 1992 fit, 0.2–100 keV). */
export function reactivity(T: number) {
  const th = T / (1 - (T * (1.51361e-2 + T * (4.6064e-3 - T * 1.0675e-4))) / (1 + T * (7.51886e-2 + T * (1.35e-2 + T * 1.366e-5)))), x = (34.3827 ** 2 / (4 * th)) ** (1 / 3);
  return 1.17302e-9 * th * Math.sqrt(x / (1124656 * T ** 3)) * Math.exp(-3 * x) * 1e-6;
}
export function fusion(n: number, T: number, tau: number, B: number, vol = 830) {
  const N = n * 1e20, Pf = (N * N * 0.25 * reactivity(T) * 17.6e6 * 1.602e-19 * vol) / 1e6, loss = (3 * N * T * 1.602e-16 * vol) / tau / 1e6, heat = Math.max(0, loss - Pf / 5);
  return { Pf, loss, heat, Q: heat > 0.02 * loss ? Pf / heat : Infinity, triple: N * T * tau, beta: (2 * N * T * 1.602e-16 * 2 * 1.25664e-6) / (B * B) / 2 * 100, gyro: (Math.sqrt(2 * 2 * 1.6726e-27 * T * 1.602e-16) / (1.602e-19 * B)) * 1000 };
}

/* ---- pulling a metal bar */
export interface Stuff { name: string; color: string; E: number; yield: number; top: number; at: number; end: number; rough: number }
/** Young's modulus GPa, stresses MPa, strains as fractions. Typical handbook values. */
export const STUFF: Record<string, Stuff> = {
  steel: { name: 'فولاذ طري', color: '#9aa3a8', E: 200, yield: 250, top: 420, at: 0.2, end: 0.32, rough: 0.35 }, alu: { name: 'ألمنيوم 6061', color: '#cfd6da', E: 69, yield: 276, top: 310, at: 0.09, end: 0.15, rough: 0.3 }, copper: { name: 'نحاس ملدّن', color: '#c87a4a', E: 117, yield: 70, top: 220, at: 0.35, end: 0.48, rough: 0.28 },
  iron: { name: 'حديد زهر', color: '#54585a', E: 100, yield: 200, top: 202, at: 0.0055, end: 0.0056, rough: 0.7 }, glass: { name: 'زجاج', color: '#a9d6cf', E: 70, yield: 50, top: 50, at: 0.00071, end: 0.00072, rough: 0.05 }, nylon: { name: 'نايلون', color: '#eee6d2', E: 2.8, yield: 60, top: 75, at: 0.4, end: 0.9, rough: 0.5 },
};
export function stress(m: Stuff, e: number) {
  if (e >= m.end) return 0; const y = m.yield / (m.E * 1000); if (e <= y) return m.E * 1000 * e;
  if (e <= m.at) return m.yield + (m.top - m.yield) * Math.min(1, (e - y) / (m.at - y || 1)) ** 0.45; return m.top * (1 - 0.28 * ((e - m.at) / (m.end - m.at)) ** 2);
}

/* ---- orbits round a planet: km, s */
export const EARTH = { mu: 398600.4, R: 6371 };
export const circularSpeed = (r: number, mu = EARTH.mu) => Math.sqrt(mu / r);
export function orbitOf(x: number, y: number, vx: number, vy: number, mu = EARTH.mu) {
  const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, en = v2 / 2 - mu / r, hz = x * vy - y * vx, a = -mu / (2 * en), e = Math.sqrt(Math.max(0, 1 + (2 * en * hz * hz) / (mu * mu)));
  return { r, v: Math.sqrt(v2), a, e, peri: (hz * hz) / mu / (1 + e), apo: e < 1 ? a * (1 + e) : Infinity, T: e < 1 ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : Infinity, energy: en };
}
/** Leapfrog, so a closed orbit stays closed. */
export function coast(s: { x: number; y: number; vx: number; vy: number }, dt: number, mu = EARTH.mu) {
  const f = () => { const r3 = Math.hypot(s.x, s.y) ** 3; s.vx -= (mu * s.x * dt) / 2 / r3; s.vy -= (mu * s.y * dt) / 2 / r3; }; f(); s.x += s.vx * dt; s.y += s.vy * dt; f();
}
