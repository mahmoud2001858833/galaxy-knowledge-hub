export interface SpeciesInfo {
  symbol: string;
  nameAr: string;
}

export type ReactionId = 'haber' | 'no2-dimer' | 'hi-synthesis';

export interface ReactionSystem {
  id: ReactionId;
  nameAr: string;
  equationAr: string;
  reactantsAr: string;
  productsAr: string;
  qFormulaText: string;
  speciesA: SpeciesInfo;
  speciesB: SpeciesInfo | null;
  speciesC: SpeciesInfo;
  coeffA: number;
  coeffB: number;
  coeffC: number;
  deltaH: number; // kJ/mol
  deltaMolesGas: number; // coeffC - (coeffA + coeffB)
  kcStandard: number; // Kc at refTempK
  refTempK: number; // reference temperature (K) for Van 't Hoff
  initialMoles: MoleState;
  reactantColor: string;
  productColor: string;
}

export interface MoleState {
  a: number;
  b: number;
  c: number;
}

export interface ConcentrationState {
  concA: number;
  concB: number;
  concC: number;
  volumeL: number;
}

export const MIN_MOLES = 0.01;
export const MAX_SPECIES_MOLES = 12.0;
export const DEFAULT_TEMPERATURE_K = 450;
export const DEFAULT_PRESSURE_ATM = 1.0;

export const REACTIONS: ReactionSystem[] = [
  {
    id: 'haber',
    nameAr: 'تخليق الأمونيا (عملية هابر-بوش)',
    equationAr: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)',
    reactantsAr: 'نيتروجين N₂ + هيدروجين H₂',
    productsAr: 'أمونيا NH₃',
    qFormulaText: '[NH₃]² / ([N₂] · [H₂]³)',
    speciesA: { symbol: 'N₂', nameAr: 'النيتروجين' },
    speciesB: { symbol: 'H₂', nameAr: 'الهيدروجين' },
    speciesC: { symbol: 'NH₃', nameAr: 'الأمونيا' },
    coeffA: 1,
    coeffB: 3,
    coeffC: 2,
    deltaH: -92.4,
    deltaMolesGas: -2,
    kcStandard: 0.5,
    refTempK: 450,
    initialMoles: { a: 1.5, b: 3.0, c: 1.2 },
    reactantColor: '#fbbf24',
    productColor: '#38bdf8',
  },
  {
    id: 'no2-dimer',
    nameAr: 'توازن ثاني أكسيد النيتروجين الملون',
    equationAr: '2NO₂(g) [بني محمر] ⇌ N₂O₄(g) [عديم اللون]',
    reactantsAr: 'ثاني أكسيد النيتروجين NO₂ (بني محمر)',
    productsAr: 'رباعي أكسيد ثنائي النيتروجين N₂O₄ (شفاف)',
    qFormulaText: '[N₂O₄] / [NO₂]²',
    speciesA: { symbol: 'NO₂', nameAr: 'ثاني أكسيد النيتروجين' },
    speciesB: null,
    speciesC: { symbol: 'N₂O₄', nameAr: 'رباعي أكسيد ثنائي النيتروجين' },
    coeffA: 2,
    coeffB: 0,
    coeffC: 1,
    deltaH: -57.2,
    deltaMolesGas: -1,
    kcStandard: 1.2,
    refTempK: 373,
    initialMoles: { a: 2.4, b: 0, c: 1.2 },
    reactantColor: '#ef4444',
    productColor: '#93c5fd',
  },
  {
    id: 'hi-synthesis',
    nameAr: 'تكوين يوديد الهيدروجين',
    equationAr: 'H₂(g) + I₂(g) ⇌ 2HI(g)',
    reactantsAr: 'هيدروجين H₂ + بخار يود I₂ (بنفسجي)',
    productsAr: 'يوديد الهيدروجين HI (عديم اللون)',
    qFormulaText: '[HI]² / ([H₂] · [I₂])',
    speciesA: { symbol: 'H₂', nameAr: 'الهيدروجين' },
    speciesB: { symbol: 'I₂', nameAr: 'بخار اليود' },
    speciesC: { symbol: 'HI', nameAr: 'يوديد الهيدروجين' },
    coeffA: 1,
    coeffB: 1,
    coeffC: 2,
    deltaH: -9.5,
    deltaMolesGas: 0,
    kcStandard: 50.0,
    refTempK: 600,
    initialMoles: { a: 1.5, b: 1.5, c: 1.0 },
    reactantColor: '#a855f7',
    productColor: '#34d399',
  },
];

/**
 * Van 't Hoff equation:
 * Kc(T) = Kc(T_ref) * exp(-(ΔH / R) * (1/T - 1/T_ref))
 * Kc depends ONLY on temperature, never on pressure or concentration.
 */
export function computeKc(reaction: ReactionSystem, temperatureK: number): number {
  const R_GAS = 8.314;
  const deltaH_J = reaction.deltaH * 1000;
  const exponent = -(deltaH_J / R_GAS) * (1 / temperatureK - 1 / reaction.refTempK);
  const clampedExp = Math.max(-20, Math.min(20, exponent));
  const kc = reaction.kcStandard * Math.exp(clampedExp);
  return Math.max(0.001, Math.min(999, +kc.toFixed(3)));
}

/**
 * Reactor volume inversely proportional to applied piston pressure (Boyle's law scaling):
 * V(P) = V0 * (P0 / P) with V0 = 1.0 L at P0 = 1.0 atm.
 */
export function computeVolumeL(pressureAtm: number): number {
  const safeP = Math.max(0.2, pressureAtm);
  return +(1.0 / safeP).toFixed(4);
}

/**
 * Converts species moles into molar concentrations (mol/L) at the current pressure/volume:
 * [X] = n_X / V(P) = n_X * P
 */
export function computeConcentrations(
  moles: MoleState,
  pressureAtm: number,
  reaction: ReactionSystem,
): ConcentrationState {
  const volumeL = computeVolumeL(pressureAtm);
  const safeP = Math.max(0.2, pressureAtm);
  return {
    concA: +(moles.a * safeP).toFixed(3),
    concB: reaction.coeffB > 0 ? +(moles.b * safeP).toFixed(3) : 0,
    concC: +(moles.c * safeP).toFixed(3),
    volumeL,
  };
}

/**
 * Exact stoichiometric reaction quotient:
 * Q = [C]^c / ([A]^a * [B]^b)
 * Because [X] = n_X * P, Q automatically scales as P^(c - a - b) = P^(Δn).
 */
export function computeReactionQuotient(
  concA: number,
  concB: number,
  concC: number,
  reaction: ReactionSystem,
): number {
  const safeA = Math.max(1e-6, concA);
  const safeB = Math.max(1e-6, concB);
  const safeC = Math.max(1e-6, concC);

  const numerator = Math.pow(safeC, reaction.coeffC);
  const denomA = Math.pow(safeA, reaction.coeffA);
  const denomB = reaction.coeffB > 0 ? Math.pow(safeB, reaction.coeffB) : 1;
  const q = numerator / (denomA * denomB);

  if (!Number.isFinite(q)) return 9999;
  return Math.min(9999, +q.toFixed(3));
}

function logQAtExtent(
  moles: MoleState,
  xi: number,
  pressureAtm: number,
  reaction: ReactionSystem,
): number {
  const safeP = Math.max(0.2, pressureAtm);
  const cA = Math.max(1e-9, (moles.a - reaction.coeffA * xi) * safeP);
  const cB = reaction.coeffB > 0 ? Math.max(1e-9, (moles.b - reaction.coeffB * xi) * safeP) : 1;
  const cC = Math.max(1e-9, (moles.c + reaction.coeffC * xi) * safeP);

  return (
    reaction.coeffC * Math.log(cC) -
    reaction.coeffA * Math.log(cA) -
    (reaction.coeffB > 0 ? reaction.coeffB * Math.log(cB) : 0)
  );
}

/**
 * Finds the unique mass-conserving equilibrium reaction extent ξ_eq via bisection.
 * Along the stoichiometric line:
 *   nA(ξ) = nA - a*ξ
 *   nB(ξ) = nB - b*ξ  (if b > 0)
 *   nC(ξ) = nC + c*ξ
 * Since d/dξ [ln Q(ξ)] > 0 everywhere on (ξ_min, ξ_max), the root is unique and guaranteed to converge.
 */
export function solveEquilibriumExtent(
  moles: MoleState,
  pressureAtm: number,
  kc: number,
  reaction: ReactionSystem,
): number {
  const targetLogKc = Math.log(Math.max(1e-6, kc));

  const maxFromA = (moles.a - MIN_MOLES) / reaction.coeffA;
  const maxFromB =
    reaction.coeffB > 0 ? (moles.b - MIN_MOLES) / reaction.coeffB : Number.POSITIVE_INFINITY;
  const xiMax = Math.max(0, Math.min(maxFromA, maxFromB));
  const xiMin = Math.min(0, -(moles.c - MIN_MOLES) / reaction.coeffC);

  if (xiMax - xiMin < 1e-7) return 0;

  const fMin = logQAtExtent(moles, xiMin, pressureAtm, reaction) - targetLogKc;
  if (fMin >= 0) return xiMin;

  const fMax = logQAtExtent(moles, xiMax, pressureAtm, reaction) - targetLogKc;
  if (fMax <= 0) return xiMax;

  let lo = xiMin;
  let hi = xiMax;
  for (let iter = 0; iter < 36; iter++) {
    const mid = 0.5 * (lo + hi);
    const fMid = logQAtExtent(moles, mid, pressureAtm, reaction) - targetLogKc;
    if (Math.abs(fMid) < 1e-6) return mid;
    if (fMid < 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Advances moles one smooth, strictly mass-conserving relaxation step toward equilibrium.
 */
export function stepEquilibriumMoles(
  moles: MoleState,
  pressureAtm: number,
  kc: number,
  reaction: ReactionSystem,
  relaxationRate = 0.22,
): { nextMoles: MoleState; deltaXi: number; xiEq: number } {
  const xiEq = solveEquilibriumExtent(moles, pressureAtm, kc, reaction);
  const deltaXi = Math.abs(xiEq) < 1e-4 ? xiEq : xiEq * relaxationRate;

  const nextA = Math.max(MIN_MOLES, moles.a - reaction.coeffA * deltaXi);
  const nextB =
    reaction.coeffB > 0 ? Math.max(MIN_MOLES, moles.b - reaction.coeffB * deltaXi) : 0;
  const nextC = Math.max(MIN_MOLES, moles.c + reaction.coeffC * deltaXi);

  return {
    nextMoles: {
      a: +nextA.toFixed(4),
      b: +nextB.toFixed(4),
      c: +nextC.toFixed(4),
    },
    deltaXi,
    xiEq,
  };
}

/**
 * Adds or removes moles of a specific species, clamping safely to [MIN_MOLES, MAX_SPECIES_MOLES].
 */
export function perturbSpeciesMoles(
  moles: MoleState,
  species: 'a' | 'b' | 'c',
  deltaMoles: number,
  reaction: ReactionSystem,
): MoleState {
  if (species === 'b' && reaction.coeffB === 0) {
    return moles;
  }
  const current = moles[species];
  const updated = Math.max(0.05, Math.min(MAX_SPECIES_MOLES, +(current + deltaMoles).toFixed(4)));
  return {
    ...moles,
    [species]: updated,
  };
}

/**
 * Determines whether the system is effectively at equilibrium.
 */
export function isAtEquilibrium(Q: number, Kc: number, xiEq: number): boolean {
  if (Math.abs(xiEq) < 0.008) return true;
  const relDiff = Math.abs(Q - Kc) / Math.max(Kc, 0.05);
  return relDiff < 0.04 || Math.abs(Q - Kc) < 0.05;
}

/**
 * Product mole fraction in [0, 1] for visual molecule representation.
 */
export function computeProductFraction(moles: MoleState, reaction: ReactionSystem): number {
  const total = moles.a + (reaction.coeffB > 0 ? moles.b : 0) + moles.c;
  return total > 0 ? moles.c / total : 0.5;
}
