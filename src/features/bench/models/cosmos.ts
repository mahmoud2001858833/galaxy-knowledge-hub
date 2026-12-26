/** Reactor, shielding, superconductor, crystal, wing, rocket, collider, stars. */

/* ---- light-water reactor: one-group point kinetics with fuel heating */
export interface Core { P: number; C: number; T: number; k: number; tripped: boolean }
const BETA = 0.0065, LIFE = 0.01, LAM = 0.08;
export const kEff = (enrich: number, rods: number, water: number, T: number) => ((1.72 * enrich) / (enrich + 1.1)) * (0.35 + 0.65 * water) - 0.52 * (rods - Math.sin(2 * Math.PI * rods) / (2 * Math.PI)) - 4e-5 * (T - 300);
export const cold = (): Core => ({ P: 1, C: (1 * BETA) / (LIFE * LAM), T: 300, k: 0.9, tripped: false });
export function burn(c: Core, enrich: number, rods: number, water: number, dt: number) {
  const n = Math.ceil(dt / 0.002), h = dt / n;
  for (let i = 0; i < n; i++) {
    c.k = kEff(enrich, c.tripped ? 1 : rods, water, c.T); const rho = Math.min(0.02, (c.k - 1) / c.k), a = (rho - BETA) / LIFE;
    const P = (c.P + h * (LAM * c.C + 1e-3)) / (1 - h * a); c.C += h * ((BETA / LIFE) * P - LAM * c.C); c.P = Math.max(1e-6, P); c.T += h * (0.08 * c.P - (c.T - 300) * 0.25); if (c.P > 5000) c.tripped = true;
  }
}

/* ---- radiation through matter: fraction that gets past `x` cm */
export type Ray = 'alpha' | 'beta' | 'gamma';
export const WALLS = { air: ['بلا حاجز', 0.0012, 0, 0], paper: ['ورق', 0.8, 0.069, 0], alu: ['ألمنيوم', 2.7, 0.201, 0], concrete: ['خرسانة', 2.3, 0.178, 0], lead: ['رصاص', 11.35, 1.25, 0] } as const;
export type Wall = keyof typeof WALLS;
export const pass = (ray: Ray, wall: Wall, x: number) => { const [, rho, mu] = WALLS[wall]; if (ray === 'gamma') return Math.exp(-mu * x); const g = rho * x; if (ray === 'alpha') return g > 0.0045 ? 0 : 1; return g > 1.1 ? 0 : Math.exp(-5.2 * g); };
/** Counts per second at `d` cm; alpha also runs out of range in air. */
export const rate = (ray: Ray, wall: Wall, x: number, d: number) => (pass(ray, wall, x) * (ray === 'alpha' ? (d < 4 ? 1 : 0) : ray === 'beta' ? Math.exp(-0.0062 * d) : 1) * 40000) / (d * d) + 0.4;

/* ---- magnet over a superconductor (image dipole) and its resistance */
export const TC = 92;
export const resist = (T: number) => (T >= TC + 1.5 ? 0.02 + T * 0.0031 : T <= TC - 1.5 ? 0 : (0.02 + T * 0.0031) * ((T - TC + 1.5) / 3));
/** Height in mm at which a magnet of mass m (g) and field B (T) at its face floats. */
export const hover = (B: number, m: number) => { const V = m / 1000 / 7500, M = (B * V) / (4e-7 * Math.PI); return ((3 * 4e-7 * Math.PI * M * M) / (32 * Math.PI * (m / 1000) * 9.81)) ** 0.25 * 1000; };

/* ---- powder diffraction */
export const CRYSTALS = { nacl: ['ملح الطعام NaCl', 5.64, 'fcc'], si: ['سيليكون', 5.431, 'dia'], cu: ['نحاس', 3.615, 'fcc'], fe: ['حديد', 2.866, 'bcc'], unknown: ['عيّنة مجهولة', 4.05, 'fcc'] } as const;
export type Crystal = keyof typeof CRYSTALS;
export function peaks(k: Crystal, lam: number) {
  const [, a, type] = CRYSTALS[k], out: { two: number; I: number; hkl: string; d: number }[] = [];
  const seen = new Map<number, [number, string]>(); for (let h = 0; h <= 6; h++) for (let i = 0; i <= h; i++) for (let l = 0; l <= i; l++) {
    const s = h * h + i * i + l * l; if (!s) continue; const odd = (h & 1) + (i & 1) + (l & 1); if (type === 'bcc' ? (h + i + l) % 2 : odd % 3) continue; if (type === 'dia' && odd === 0 && (h + i + l) % 4) continue;
    const mult = (h === i && i === l ? 1 : h === i || i === l ? 3 : 6) * 2 ** [h, i, l].filter(Boolean).length, was = seen.get(s); seen.set(s, [(was?.[0] ?? 0) + mult * (k === 'nacl' && odd === 3 ? 0.15 : type === 'dia' && odd === 3 ? 0.5 : 1), was?.[1] ?? `${h}${i}${l}`]); }
  for (const [s, [m, hkl]] of seen) { const d = a / Math.sqrt(s), q = lam / (2 * d); if (q < 0.985) { const t = Math.asin(q), lp = (1 + Math.cos(2 * t) ** 2) / (Math.sin(t) ** 2 * Math.cos(t)); out.push({ two: (2 * t * 180) / Math.PI, I: m * lp * Math.exp(-3 * q * q), hkl, d }); } }
  const top = Math.max(...out.map((p) => p.I)); return out.map((p) => ({ ...p, I: (100 * p.I) / top })).sort((x, y) => x.two - y.two);
}
export const scan = (ps: { two: number; I: number }[], two: number) => ps.reduce((s, p) => s + p.I * Math.exp(-(((two - p.two) / 0.45) ** 2)), 1.5);

/* ---- Joukowski wing: unit circle through ζ = 1, centre (−e, c) */
export interface Wing { cx: number; cy: number; R: number; b: number }
export const wing = (thick: number, camber: number): Wing => { const cx = -thick * 0.77, cy = camber * 2; return { cx, cy, R: Math.hypot(1 - cx, cy), b: Math.asin(cy / Math.hypot(1 - cx, cy)) }; };
export const skin = (w: Wing, th: number) => { const x = w.cx + w.R * Math.cos(th), y = w.cy + w.R * Math.sin(th), r = x * x + y * y; return [x + x / r, y - y / r]; };
/** Share of the ideal lift that is left once the flow lets go of the wing. */
export const attached = (deg: number) => 1 / (1 + Math.exp((Math.abs(deg) - 16) / 1.1));
export const liftCoef = (w: Wing, deg: number) => { const a = (deg * Math.PI) / 180, k = attached(deg); return 2 * Math.PI * 0.92 * Math.sin(a + w.b) * k + (1 - k) * 1.1 * Math.sin(2 * a); };
export const dragCoef = (w: Wing, deg: number) => { const k = attached(deg), l = liftCoef(w, deg); return 0.007 + 0.045 * l * l * k + (1 - k) * 1.9 * Math.sin((deg * Math.PI) / 180) ** 2; };
/** Velocity in the wing's own frame at ζ, as [u, v, dζx, dζy]. */
export function wind(w: Wing, deg: number, x: number, y: number) {
  const a = (deg * Math.PI) / 180, X = x - w.cx, Y = y - w.cy, r2 = X * X + Y * Y, r4 = r2 * r2, G = 2 * w.R * Math.sin(a + w.b) * attached(deg);
  // W' = e^{-ia} − R² e^{ia}/Z² + iΓ/Z
  const c = Math.cos(a), s = Math.sin(a), zr = (X * X - Y * Y) / r4, zi = (-2 * X * Y) / r4, R2 = w.R * w.R;
  const wr = c - R2 * (c * zr - s * zi) + (G * Y) / r2, wi = -s - R2 * (c * zi + s * zr) + (G * X) / r2;
  const q = x * x + y * y, dr = 1 - (x * x - y * y) / (q * q), di = (2 * x * y) / (q * q), m = Math.max(0.02, dr * dr + di * di);
  const ur = (wr * dr + wi * di) / m, ui = (wi * dr - wr * di) / m; return [ur, -ui, wr / m, -wi / m];
}

/* ---- two-stage rocket; tonnes, kN, s, km */
export interface Ship { t: number; x: number; h: number; vx: number; vy: number; f1: number; f2: number; stage: number; on: boolean; q: number; top: number }
export const STAGES = [{ dry: 22, fuel: 400, F: 7600, isp: 300 }, { dry: 4.5, fuel: 105, F: 950, isp: 348 }];
export const newShip = (fuel: number): Ship => ({ t: 0, x: 0, h: 0, vx: 0, vy: 0, f1: STAGES[0].fuel * fuel, f2: STAGES[1].fuel * fuel, stage: 0, on: false, q: 0, top: 0 });
export const massOf = (s: Ship, load: number) => load + STAGES[1].dry + s.f2 + (s.stage === 0 ? STAGES[0].dry + s.f1 : 0);
export function ascend(s: Ship, load: number, turn: number, thrust: number, dt: number) {
  if (!s.on) return; const r = 6371 + s.h, g = 398600.4 / (r * r) * 1000, m = massOf(s, load), v = Math.hypot(s.vx, s.vy) * 1000, rho = 1.225 * Math.exp(-s.h / 7.6), st = STAGES[s.stage], fuel = s.stage ? s.f2 : s.f1, F = fuel > 0 ? st.F * thrust : 0;
  const c = Math.PI / 2 * Math.max(0, 1 - Math.max(0, s.h - 1) / turn) ** 0.6, D = 0.5 * rho * v * v * 10.5 * 0.35 / 1000; s.q = 0.5 * rho * v * v / 1000;
  const k = s.stage && s.h > 120 ? Math.max(-0.35, Math.min(0.6, (g - (s.vx * s.vx * 1e6) / (r * 1000)) * m / Math.max(1, F) - s.vy * 1.2)) : Math.sin(c), up = s.stage && s.h > 120 ? k : Math.sin(c), fwd = Math.sqrt(1 - up * up);
  s.vx += ((F * fwd - (v ? (D * s.vx * 1000) / v : 0)) / m) * dt / 1000 - (s.vx * s.vy / r) * dt; s.vy += ((F * up - (v ? (D * s.vy * 1000) / v : 0)) / m - g + (s.vx * s.vx * 1e6) / (r * 1000)) * dt / 1000;
  if (s.h <= 0 && s.vy < 0) s.vy = 0; s.h = Math.max(0, s.h + s.vy * dt); s.x += s.vx * dt; s.t += dt; s.top = Math.max(s.top, s.h);
  const use = (F / (st.isp * 9.81)) * dt; if (s.stage) s.f2 = Math.max(0, s.f2 - use); else { s.f1 = Math.max(0, s.f1 - use); if (s.f1 <= 0) s.stage = 1; }
}
export const ideal = (load: number, fuel: number) => { const a = STAGES[0], b = STAGES[1], f1 = a.fuel * fuel, f2 = b.fuel * fuel, m0 = load + a.dry + b.dry + f1 + f2, m2 = load + b.dry + f2; return (a.isp * 9.81 * Math.log(m0 / (m0 - f1)) + b.isp * 9.81 * Math.log(m2 / (m2 - f2))) / 1000; };

/* ---- stars, in units of the Sun */
export const starLife = (M: number) => 10 * M ** -2.5 * (M > 8 ? (M / 8) ** 0.7 : 1); // billion years on the main sequence
export function star(M: number, age: number) {
  const L0 = M < 0.43 ? 0.23 * M ** 2.3 : M < 2 ? M ** 4 : M < 20 ? 1.4 * M ** 3.5 : 1.4 * 20 ** 1.5 * M ** 2, T0 = 5772 * M ** (M < 0.5 ? 0.42 : M < 10 ? 0.52 : 0.47), t = age / starLife(M);
  if (t < 1) { const L = L0 * (0.75 + 0.5 * t); return { L, T: T0 * (1 - 0.03 * t), stage: 'main', t }; }
  const g = Math.min(1, (t - 1) / 0.12); if (g < 1) return M > 8 ? { L: L0 * (1.25 + g * 2), T: T0 + (3500 - T0) * Math.min(1, g * 2.2), stage: 'super', t } : { L: L0 * 1.25 * (Math.max(1500, L0 * 20) / L0) ** (g * g), T: T0 + (3300 - T0) * Math.sqrt(g), stage: 'giant', t };
  if (M < 8) return { L: 0.01 * Math.max(0.02, 1 - (t - 1.12)) , T: Math.max(5000, 25000 - (t - 1.12) * 12000), stage: 'dwarf', t }; return { L: M < 20 ? 1e-3 : 0, T: M < 20 ? 600000 : 0, stage: M < 20 ? 'neutron' : 'hole', t };
}
export const radius = (L: number, T: number) => (T ? Math.sqrt(L) * (5772 / T) ** 2 : 0);

/* ---- planets: a in AU, period years, radius km, g, e, tilt°, inclination° */
export const PLANETS = [
  ['mercury', 'عطارد', 0.3871, 0.2408, 2440, 3.7, 0.2056, 0, 7], ['venus', 'الزهرة', 0.7233, 0.6152, 6052, 8.87, 0.0068, 177, 3.4], ['earth', 'الأرض', 1, 1, 6371, 9.81, 0.0167, 23.4, 0], ['mars', 'المريخ', 1.5237, 1.8808, 3390, 3.72, 0.0934, 25.2, 1.85],
  ['jupiter', 'المشتري', 5.2029, 11.862, 69911, 24.8, 0.0484, 3.1, 1.3], ['saturn', 'زحل', 9.537, 29.457, 58232, 10.4, 0.0539, 26.7, 2.49], ['uranus', 'أورانوس', 19.189, 84.011, 25362, 8.87, 0.0473, 97.8, 0.77], ['neptune', 'نبتون', 30.07, 164.79, 24622, 11.2, 0.0086, 28.3, 1.77],
] as const;
/** Sun-centred position (AU) after `t` years, by solving Kepler's equation. */
export function kepler(a: number, e: number, P: number, t: number) { const M = (2 * Math.PI * t) / P; let E = M; for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)]; }
