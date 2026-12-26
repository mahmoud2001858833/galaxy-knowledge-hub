/** The cell: osmosis, diffusion, enzymes and respiration. Pure functions, no three.js. */
export const R_GAS = 8.314; // J/(mol·K)
/** Osmotic pressure of a solution, van 't Hoff: Π = i·c·R·T (c in mol/m³, T in K) → kPa */
export const osmotic = (c: number, T = 310, i = 1) => (i * c * R_GAS * T) / 1000;
/** Water moves until the two sides match. Returns the new cell volume after dt seconds.
 *  cIn, cOut in mmol/L; V in picolitres; perm in pL per second per kPa. */
export function osmose(V: number, nIn: number, cOut: number, dt: number, perm = 0.012, T = 310): number {
  const cIn = nIn / Math.max(1e-6, V); // mmol/L
  const dP = osmotic((cIn - cOut) * 1, T) * 0.001; // kPa, 1 mmol/L ≈ 2.58 kPa at 310 K → scaled by caller
  return Math.max(0.15, Math.min(4, V + perm * dP * dt * 1000));
}
/** Where the water goes, in words. */
export const tonic = (cIn: number, cOut: number) => (cOut > cIn * 1.05 ? 'محلول مرتفع التركيز' : cOut < cIn * 0.95 ? 'محلول منخفض التركيز' : 'محلول متساوي التركيز');
/** Fick's law: how fast a substance crosses the membrane (arbitrary units per second). */
export const fick = (cOut: number, cIn: number, area: number, P = 0.02) => P * area * (cOut - cIn);
/** A carrier protein saturates: Michaelis–Menten. */
export const carrier = (c: number, vmax = 12, km = 5) => (vmax * c) / (km + c);
/** The sodium pump works only while ATP lasts, and costs one ATP per three ions. */
export const pump = (atp: number, rate = 9) => (atp > 0.05 ? rate : 0);
/** Respiration: glucose + oxygen → ATP. Aerobic gives about 30, fermentation 2. */
export function respire(glucose: number, oxygen: number, mito: number): { atp: number; mode: string; co2: number } {
  const aer = Math.min(glucose, oxygen / 6) * Math.min(1, mito / 60);
  const ana = Math.max(0, glucose - aer);
  return { atp: aer * 30 + ana * 2, mode: aer > ana * 2 ? 'تنفّس هوائي' : aer > 0.05 ? 'الاثنان معاً' : 'تخمّر لاهوائي', co2: aer * 6 };
}
/** Photosynthesis hands the same sugar back: light and CO₂ in, O₂ out (relative units). */
export const photo = (light: number, co2: number, T = 25) => Math.min(light / (light + 25), co2 / (co2 + 180)) * Math.exp(-(((T - 28) / 14) ** 2)) * 100;
/** A cell cannot grow for ever: surface rises as r², volume as r³. */
export function sizeLimit(r: number): { area: number; volume: number; ratio: number; alive: boolean } {
  const area = 4 * Math.PI * r * r, volume = (4 / 3) * Math.PI * r ** 3;
  return { area, volume, ratio: area / volume, alive: area / volume > 1.2 };
}
