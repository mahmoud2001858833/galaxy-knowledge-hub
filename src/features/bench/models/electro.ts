/** Galvanic cells: standard reduction potentials (25 °C), Nernst equation, Faraday's laws. */
export const F = 96485, R = 8.314;
export const METALS = {
  Mg: { e0: -2.37, n: 2, M: 24.305, name: 'المغنيسيوم', ion: 'Mg²⁺', color: '#d5d8da' },
  Al: { e0: -1.66, n: 3, M: 26.982, name: 'الألمنيوم', ion: 'Al³⁺', color: '#cfd4d8' },
  Zn: { e0: -0.76, n: 2, M: 65.38, name: 'الخارصين', ion: 'Zn²⁺', color: '#9fa9ae' },
  Fe: { e0: -0.45, n: 2, M: 55.845, name: 'الحديد', ion: 'Fe²⁺', color: '#6f7375' },
  Ni: { e0: -0.26, n: 2, M: 58.693, name: 'النيكل', ion: 'Ni²⁺', color: '#b9b39e' },
  Pb: { e0: -0.13, n: 2, M: 207.2, name: 'الرصاص', ion: 'Pb²⁺', color: '#7b8088' },
  Cu: { e0: 0.34, n: 2, M: 63.546, name: 'النحاس', ion: 'Cu²⁺', color: '#c06c3e' },
  Ag: { e0: 0.8, n: 1, M: 107.868, name: 'الفضة', ion: 'Ag⁺', color: '#e6e8ea' },
} as const;
export type MetalId = keyof typeof METALS;

/** Reduction potential of M^n+ / M at concentration c (mol/L) and temperature T (K). */
export const halfCell = (id: MetalId, c: number, T: number) => METALS[id].e0 + ((R * T) / (METALS[id].n * F)) * Math.log(Math.max(c, 1e-9));

export const VOLUME = 0.25; // L in each beaker
export interface Cell { left: MetalId; right: MetalId; cL: number; cR: number; dmL: number; dmR: number; q: number; t: number }
export const makeCell = (left: MetalId, right: MetalId, cL: number, cR: number): Cell => ({ left, right, cL, cR, dmL: 0, dmR: 0, q: 0, t: 0 });
/** Voltmeter reading, red lead on the right electrode. */
export const emf = (s: Cell, T: number) => halfCell(s.right, s.cR, T) - halfCell(s.left, s.cL, T);
/** Lets current flow for dt seconds through a total resistance ohm; returns the current (A), + when the right electrode is the cathode. */
export function discharge(s: Cell, T: number, ohm: number, dt: number) {
  const i = emf(s, T) / ohm, dq = i * dt;
  const L = METALS[s.left], Rr = METALS[s.right];
  const nR = dq / (Rr.n * F), nL = dq / (L.n * F); // mol deposited on the right, dissolved on the left
  s.cR = Math.max(1e-7, s.cR - nR / VOLUME); s.cL = Math.max(1e-7, s.cL + nL / VOLUME);
  s.dmR += nR * Rr.M; s.dmL -= nL * L.M;
  s.q += Math.abs(dq); s.t += dt;
  return i;
}
