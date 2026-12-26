/** Chemistry behind the labs. Pure functions, checked by scripts/bench/physics.test.ts. */

/* ---- atoms: symbol, name, atomic mass, neutron numbers of the stable (or primordial) isotopes */
export const ELEMENTS: [string, string, number, number[]][] = [
  ['H', 'هيدروجين', 1.008, [0, 1]], ['He', 'هيليوم', 4.003, [1, 2]], ['Li', 'ليثيوم', 6.94, [3, 4]], ['Be', 'بيريليوم', 9.012, [5]], ['B', 'بورون', 10.81, [5, 6]], ['C', 'كربون', 12.011, [6, 7]], ['N', 'نيتروجين', 14.007, [7, 8]], ['O', 'أكسجين', 15.999, [8, 9, 10]], ['F', 'فلور', 18.998, [10]], ['Ne', 'نيون', 20.18, [10, 11, 12]],
  ['Na', 'صوديوم', 22.99, [12]], ['Mg', 'مغنيسيوم', 24.305, [12, 13, 14]], ['Al', 'ألمنيوم', 26.982, [14]], ['Si', 'سيليكون', 28.085, [14, 15, 16]], ['P', 'فوسفور', 30.974, [16]], ['S', 'كبريت', 32.06, [16, 17, 18, 20]], ['Cl', 'كلور', 35.45, [18, 20]], ['Ar', 'أرغون', 39.95, [18, 20, 22]], ['K', 'بوتاسيوم', 39.098, [20, 21, 22]], ['Ca', 'كالسيوم', 40.078, [20, 22, 23, 24, 26, 28]],
  ['Sc', 'سكانديوم', 44.956, [24]], ['Ti', 'تيتانيوم', 47.867, [24, 25, 26, 27, 28]], ['V', 'فاناديوم', 50.942, [27, 28]], ['Cr', 'كروم', 51.996, [26, 28, 29, 30]], ['Mn', 'منغنيز', 54.938, [30]], ['Fe', 'حديد', 55.845, [28, 30, 31, 32]], ['Co', 'كوبالت', 58.933, [32]], ['Ni', 'نيكل', 58.693, [30, 32, 33, 34, 36]], ['Cu', 'نحاس', 63.546, [34, 36]], ['Zn', 'زنك', 65.38, [34, 36, 37, 38, 40]],
];
/** Electrons per shell, with the 4s-before-3d filling (and the Cr, Cu exceptions). */
export function shells(e: number) { if (e === 24) return [2, 8, 13, 1]; if (e === 29) return [2, 8, 18, 1]; const out = [0, 0, 0, 0]; let left = e; for (const [n, c] of [[0, 2], [1, 8], [2, 8], [3, 2], [2, 10], [3, 6]]) { const q = Math.min(left, c); out[n] += q; left -= q; if (!left) break; } return out.filter((q) => q > 0); }
/** Binding energy (MeV) by the semi-empirical formula. */
export function binding(Z: number, n: number) { const A = Z + n; if (A < 2) return 0; const d = Z % 2 === 0 && n % 2 === 0 ? 1 : Z % 2 && n % 2 ? -1 : 0; return Math.max(0, 15.75 * A - 17.8 * A ** (2 / 3) - (0.711 * Z * (Z - 1)) / A ** (1 / 3) - (23.7 * (A - 2 * Z) ** 2) / A + (d * 11.18) / Math.sqrt(A)); }

/* ---- pH. Every solution is solved from charge balance, so strong, weak, buffer and equivalence all come out right. */
const KW = 1e-14;
export interface Mix { Ca: number; Ka: number; Cb: number; Kb: number } // mol/L after mixing; Ka or Kb of 0 means strong
export function pH(m: Mix) { let lo = -1, hi = 15; for (let i = 0; i < 60; i++) { const p = (lo + hi) / 2, h = 10 ** -p, oh = KW / h, A = m.Ka ? (m.Ca * m.Ka) / (m.Ka + h) : m.Ca, Bp = m.Kb ? (m.Cb * m.Kb) / (m.Kb + oh) : m.Cb; if (h + Bp > oh + A) lo = p; else hi = p; } return (lo + hi) / 2; }
export const INDICATORS = { phph: ['فينولفثالين', 8.2, 10, [240, 240, 244], [226, 40, 140]], methyl: ['برتقالي الميثيل', 3.1, 4.4, [222, 46, 40], [246, 176, 40]], btb: ['أزرق بروموثيمول', 6, 7.6, [238, 200, 40], [40, 96, 200]], uni: ['كاشف عام', 0, 14, [0, 0, 0], [0, 0, 0]] } as const;
const UNI = [[216, 34, 40], [226, 62, 40], [238, 104, 40], [246, 152, 44], [248, 196, 50], [226, 210, 60], [150, 196, 70], [70, 168, 90], [40, 150, 130], [40, 124, 170], [50, 92, 180], [66, 66, 176], [84, 50, 160], [92, 40, 140], [96, 30, 120]];
export function tintOf(k: keyof typeof INDICATORS, p: number): [number, number, number] { if (k === 'uni') { const q = Math.max(0, Math.min(13.999, p)), i = Math.floor(q), t = q - i; return UNI[i].map((c, j) => c + (UNI[i + 1][j] - c) * t) as [number, number, number]; } const [, a, b, A, C] = INDICATORS[k], t = Math.max(0, Math.min(1, (p - a) / (b - a))); return A.map((c, j) => c + (C[j] - c) * t) as [number, number, number]; }

/* ---- N2O4 ⇌ 2 NO2 (kJ, bar) */
export const DH = 57.2, DS = 0.17583;
export const Kp = (T: number) => Math.exp(-(DH - T * DS) / (0.0083145 * T));
/** Equilibrium moles from the total of N atoms (mol) in a volume V (L). */
export function no2(Ntot: number, V: number, T: number) { const Kc = Kp(T) / (0.083145 * T), a = 2 / (Kc * V), x = (-1 + Math.sqrt(1 + 4 * a * Ntot)) / (2 * a); return { NO2: x, N2O4: (Ntot - x) / 2 }; }

/* ---- heating a kilogram-scale sample: [melt °C, boil °C, c solid, c liquid, c gas (kJ/kg·K), Lf, Lv (kJ/kg)] */
export const STUFFS = { water: ['ماء', 0, 100, 2.1, 4.18, 2.0, 334, 2257, '#5fb0dc'], ethanol: ['إيثانول', -114, 78.4, 1.0, 2.44, 1.6, 109, 846, '#c9d8a8'], wax: ['شمع', 57, 370, 2.3, 2.9, 2.0, 200, 250, '#f0e2b6'], lead: ['رصاص', 327.5, 1749, 0.13, 0.14, 0.1, 23, 860, '#8d949c'] } as const;
export type Stuff = keyof typeof STUFFS;
/** Temperature and phase after Q kJ into m kg that started at T0 as a solid. */
export function heated(k: Stuff, m: number, T0: number, Q: number) { const [, Tm, Tb, cs, cl, cg, Lf, Lv] = STUFFS[k]; let q = Q / m; const a = cs * (Tm - T0); if (q < a) return { T: T0 + q / cs, melt: 0, boil: 0 }; q -= a; if (q < Lf) return { T: Tm, melt: q / Lf, boil: 0 }; q -= Lf; const b = cl * (Tb - Tm); if (q < b) return { T: Tm + q / cl, melt: 1, boil: 0 }; q -= b; if (q < Lv) return { T: Tb, melt: 1, boil: q / Lv }; q -= Lv; return { T: Tb + q / cg, melt: 1, boil: 1 }; }

/* ---- organic: boiling points (°C) by carbon count, starting at `from` */
export const FAMILY = {
  alkane: ['ألكان', 1, [-161.5, -88.6, -42.1, -0.5, 36.1, 68.7, 98.4, 125.6], '−'], alkene: ['ألكين', 2, [-103.7, -47.6, -6.3, 30, 63.5, 93.6, 121.3], 'C=C'], alcohol: ['كحول', 1, [64.7, 78.4, 97.2, 117.7, 138, 157, 176.5, 195], '−OH'], acid: ['حمض كربوكسيلي', 1, [100.8, 117.9, 141.2, 163.8, 186.1, 205.8, 223, 239.7], '−COOH'], amine: ['أمين', 1, [-6.3, 16.6, 48.5, 77.8, 104.4, 131.5, 155, 176], '−NH₂'], chloride: ['كلوريد ألكيل', 1, [-24.2, 12.3, 46.6, 78.4, 107.8, 134.5, 159, 182], '−Cl'],
} as const;
export type Family = keyof typeof FAMILY;
export const boil = (f: Family, n: number): number | null => FAMILY[f][2][n - FAMILY[f][1]] ?? null;
export const atomsOf = (f: Family, n: number) => ({ C: n, H: 2 * n + (f === 'alkane' ? 2 : f === 'alkene' ? 0 : f === 'alcohol' ? 2 : f === 'acid' ? 0 : f === 'amine' ? 3 : 1), O: f === 'alcohol' ? 1 : f === 'acid' ? 2 : 0, N: f === 'amine' ? 1 : 0, Cl: f === 'chloride' ? 1 : 0 });
export const molar = (a: ReturnType<typeof atomsOf>) => a.C * 12.011 + a.H * 1.008 + a.O * 15.999 + a.N * 14.007 + a.Cl * 35.45;

/* ---- rate */
export const arrhenius = (Ea: number, T: number) => Math.exp(-Ea / (0.0083145 * T));

/* ---- flame lines (nm, relative strength) */
export const FLAMES = { li: ['ليثيوم Li⁺', [[670.8, 1], [610.4, 0.35]], '#ff3040'], na: ['صوديوم Na⁺', [[589.0, 1], [589.6, 0.8]], '#ffb21f'], k: ['بوتاسيوم K⁺', [[766.5, 0.7], [769.9, 0.6], [404.4, 0.4]], '#c79bff'], ca: ['كالسيوم Ca²⁺', [[622, 1], [616, 0.6], [554, 0.5], [422.7, 0.4]], '#ff7a34'], sr: ['سترونشيوم Sr²⁺', [[606, 0.8], [641, 0.7], [675, 0.9], [460.7, 0.5]], '#ff2a34'], ba: ['باريوم Ba²⁺', [[524, 0.9], [513, 0.7], [487, 0.4], [553.5, 0.6]], '#b7f03c'], cu: ['نحاس Cu²⁺', [[510, 0.6], [521, 0.8], [537, 0.6], [435, 0.5], [450, 0.4]], '#25d8a0'] } as const;
export type Flame = keyof typeof FLAMES;
