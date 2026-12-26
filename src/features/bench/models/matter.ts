/** Fluids, gases, radiation and the classic atomic experiments. SI unless said. */
export const G = 9.81, R = 8.314, GAMMA = 5 / 3;

/* ---- flow through a narrowing pipe */
export const RHO = { water: 1000, oil: 870, mercury: 13550 } as const;
/** Speeds and pressures (kPa) in the wide and narrow parts; p1 is the wide pressure. Radii in cm, flow in L/s. */
export function venturi(flow: number, r1: number, r2: number, rho: number, p1: number) {
  const a1 = Math.PI * (r1 / 100) ** 2, a2 = Math.PI * (r2 / 100) ** 2, v1 = flow / 1000 / a1, v2 = flow / 1000 / a2;
  return { v1, v2, p1, p2: p1 + (0.5 * rho * (v1 * v1 - v2 * v2)) / 1000 };
}

/* ---- monatomic ideal gas in a cylinder; V in litres, P in kPa, energies in J */
export interface Gas { n: number; V: number; T: number; W: number; Q: number }
export const pressure = (g: Gas) => (g.n * R * g.T) / g.V;
export type Process = 'isothermal' | 'adiabatic' | 'isobaric' | 'isochoric';
export function squeeze(g: Gas, dV: number, kind: 'isothermal' | 'adiabatic') {
  const V1 = g.V + dV, U0 = 1.5 * g.n * R * g.T;
  if (kind === 'isothermal') { const w = g.n * R * g.T * Math.log(V1 / g.V); g.W += w; g.Q += w; g.V = V1; return; }
  g.T *= (g.V / V1) ** (GAMMA - 1); g.V = V1; g.W += U0 - 1.5 * g.n * R * g.T;
}
export function warm(g: Gas, dT: number, kind: 'isobaric' | 'isochoric') {
  const dU = 1.5 * g.n * R * dT;
  if (kind === 'isobaric') { const w = g.n * R * dT; g.V *= (g.T + dT) / g.T; g.W += w; g.Q += dU + w; } else g.Q += dU;
  g.T += dT;
}

/* ---- thermal radiation */
const h = 6.62607e-34, c = 2.99792e8, kB = 1.380649e-23;
/** Spectral radiance at λ (nm), arbitrary but consistent scale. */
export const planck = (nm: number, T: number) => { const l = nm * 1e-9; return ((2 * h * c * c) / l ** 5 / (Math.exp((h * c) / (l * kB * T)) - 1)) * 1e-13; };
export const wien = (T: number) => 2.897772e6 / T; // nm
export const stefan = (T: number) => 5.670374e-8 * T ** 4;
/** Seen colour of a hot body, sRGB 0–255 (fit valid 1000–15000 K). */
export function hotColor(T: number): [number, number, number] {
  const t = Math.max(1000, T) / 100, cl = (x: number) => Math.max(0, Math.min(255, x));
  return [t <= 66 ? 255 : cl(329.7 * (t - 60) ** -0.1332), t <= 66 ? cl(99.47 * Math.log(t) - 161.12) : cl(288.12 * (t - 60) ** -0.0755), t >= 66 ? 255 : t <= 19 ? 0 : cl(138.52 * Math.log(t - 10) - 305.04)];
}

/* ---- alpha scattering, lengths in fm, energies in MeV */
export const KE2 = 1.43996; // e²/4πε₀ in MeV·fm
/** Deflection (deg) of an alpha of energy E passing a point nucleus Z at impact parameter b. */
export const rutherford = (b: number, E: number, Z: number) => (2 * Math.atan((2 * Z * KE2) / (2 * E * Math.max(1e-6, b))) * 180) / Math.PI;
export const closest = (E: number, Z: number) => (2 * Z * KE2) / E;

/* ---- oil drop: radius in µm, plate gap in mm, volts */
export const QE = 1.602e-19, OIL = 860, ETA = 1.81e-5;
export const dropMass = (r: number) => (4 / 3) * Math.PI * (r * 1e-6) ** 3 * OIL;
/** Terminal velocity (mm/s), + downwards. */
export const drift = (r: number, n: number, V: number, gap: number) => ((dropMass(r) * G - (n * QE * V) / (gap / 1000)) / (6 * Math.PI * ETA * r * 1e-6)) * 1000;

/* ---- coil and bar magnet: position x and radius in m, moment in A·m² */
const MU0 = 4e-7 * Math.PI;
export const flux = (x: number, m: number, a: number) => (MU0 * m * a * a) / (2 * (a * a + x * x) ** 1.5);
export const dflux = (x: number, m: number, a: number) => (-3 * MU0 * m * a * a * x) / (2 * (a * a + x * x) ** 2.5);
