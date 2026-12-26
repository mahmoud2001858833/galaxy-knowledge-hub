/** Laser rate equations, simple machines and electrostatics. Pure functions, no three.js. */
/* ── Laser ────────────────────────────────────────────────────────────────── */
export interface Laser { N: number; n: number } // N: fraction of atoms excited, n: photons in the cavity
export const C = 2.998e8;
/** Gain per pass grows with the inversion; the mirrors and the medium take their loss. */
export const gain = (N: number, g0 = 2.4) => g0 * N;
/** The pumping rate at which gain just balances loss: below it there is no beam. */
export const threshold = (loss: number, tau = 1, g0 = 2.4) => { const Nth = loss / g0; return Nth >= 1 ? Infinity : Nth / (tau * (1 - Nth)); };
/** One step of the four-level laser: pumping lifts atoms, stimulated emission knocks them down. */
export function laserStep(s: Laser, pumpRate: number, loss: number, dt: number, tau = 1, g0 = 2.4, spont = 1e-4): Laser {
  const stim = g0 * s.N * s.n;
  const N = Math.max(0, Math.min(1, s.N + (pumpRate * (1 - s.N) - s.N / tau - stim) * dt));
  const n = Math.max(0, s.n + (stim + spont * s.N - loss * s.n) * dt);
  return { N, n };
}
/** Settle the equations: what a laser does after it has been running a while. */
export function laserSteady(pumpRate: number, loss: number, tau = 1, g0 = 2.4): Laser {
  let s: Laser = { N: 0, n: 0.001 }; for (let i = 0; i < 4000; i++) s = laserStep(s, pumpRate, loss, 0.004, tau, g0);
  return s;
}
/** Photon energy from wavelength in nm → electron-volts. */
export const photonEV = (nm: number) => 1239.84 / nm;
/* ── Simple machines ──────────────────────────────────────────────────────── */
/** A gear train: every pair reverses the turning and trades speed for torque. */
export function gears(teeth: number[]): { ratio: number; sameWay: boolean } {
  let ratio = 1; for (let i = 1; i < teeth.length; i++) ratio *= teeth[i] / teeth[i - 1];
  return { ratio, sameWay: teeth.length % 2 === 1 };
}
export const outSpeed = (rpm: number, ratio: number) => rpm / ratio;
export const outTorque = (torque: number, ratio: number, eff = 1) => torque * ratio * eff;
/** Mechanical advantage of the three classic machines. */
export const lever = (effortArm: number, loadArm: number) => effortArm / Math.max(1e-9, loadArm);
export const pulley = (ropes: number) => Math.max(1, Math.round(ropes));
export const ramp = (length: number, height: number) => length / Math.max(1e-9, height);
/** No machine gives free energy: what you gain in force you lose in distance. */
export const effortNeeded = (load: number, MA: number, eff = 1) => load / (MA * eff);
export const efficiency = (workOut: number, workIn: number) => (workIn <= 0 ? 0 : (100 * workOut) / workIn);
/** Friction eats part of the work, and more of it in a steep or long machine. */
export const machineEff = (MA: number, mu = 0.08) => Math.max(20, 100 * (1 / (1 + mu * MA)));
/* ── Electrostatics ───────────────────────────────────────────────────────── */
export const K_E = 8.988e9;
/** Coulomb's law in newtons: charges in nC, distance in cm. Positive means repulsion. */
export const coulomb = (q1: number, q2: number, rCm: number) => (K_E * (q1 * 1e-9) * (q2 * 1e-9)) / Math.max(1e-6, (rCm / 100) ** 2);
/** Field in N/C at distance r (cm) from a point charge (nC). */
export const field = (q: number, rCm: number) => (K_E * Math.abs(q * 1e-9)) / Math.max(1e-6, (rCm / 100) ** 2);
export const potential = (q: number, rCm: number) => (K_E * q * 1e-9) / Math.max(1e-4, rCm / 100);
/** Rubbing moves electrons: the one higher in the series ends up positive. */
export const SERIES = ['فرو القطة', 'زجاج', 'شعر', 'صوف', 'حرير', 'ورق', 'قطن', 'خشب', 'كهرمان', 'مطاط', 'بوليستر', 'شريط لاصق'];
export function rub(a: string, b: string): { aCharge: number; bCharge: number; moved: number } {
  const i = SERIES.indexOf(a), j = SERIES.indexOf(b); if (i < 0 || j < 0 || i === j) return { aCharge: 0, bCharge: 0, moved: 0 };
  const moved = Math.abs(i - j) * 1.6; return { aCharge: i < j ? moved : -moved, bCharge: i < j ? -moved : moved, moved };
}
/** The leaves of an electroscope push apart as the square root of the force. */
export const leaves = (q: number) => Math.min(42, 42 * Math.sqrt(Math.min(1, Math.abs(q) / 18)));
/** Air breaks down near 30 kV/cm: that is when the spark jumps. */
export const sparks = (q: number, gapCm: number) => field(q, gapCm) > 3e6;
