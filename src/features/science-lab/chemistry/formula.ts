import React from 'react';

/**
 * Shared chemical formula parser and standard IUPAC atomic masses (Z = 1–86)
 * for EquationBalancer and MolarMassLab.
 */

export interface ElementInfo {
  z: number;
  symbol: string;
  ar: string;
  en: string;
  mass: number;
}

/** Standard IUPAC atomic weights (2–4 significant decimal places) for elements 1–86. */
export const ELEMENTS: ElementInfo[] = [
  { z: 1, symbol: 'H', ar: 'هيدروجين', en: 'Hydrogen', mass: 1.008 },
  { z: 2, symbol: 'He', ar: 'هيليوم', en: 'Helium', mass: 4.0026 },
  { z: 3, symbol: 'Li', ar: 'ليثيوم', en: 'Lithium', mass: 6.94 },
  { z: 4, symbol: 'Be', ar: 'بيريليوم', en: 'Beryllium', mass: 9.0122 },
  { z: 5, symbol: 'B', ar: 'بورون', en: 'Boron', mass: 10.81 },
  { z: 6, symbol: 'C', ar: 'كربون', en: 'Carbon', mass: 12.011 },
  { z: 7, symbol: 'N', ar: 'نيتروجين', en: 'Nitrogen', mass: 14.007 },
  { z: 8, symbol: 'O', ar: 'أكسجين', en: 'Oxygen', mass: 15.999 },
  { z: 9, symbol: 'F', ar: 'فلور', en: 'Fluorine', mass: 18.998 },
  { z: 10, symbol: 'Ne', ar: 'نيون', en: 'Neon', mass: 20.18 },
  { z: 11, symbol: 'Na', ar: 'صوديوم', en: 'Sodium', mass: 22.99 },
  { z: 12, symbol: 'Mg', ar: 'مغنيسيوم', en: 'Magnesium', mass: 24.305 },
  { z: 13, symbol: 'Al', ar: 'ألومنيوم', en: 'Aluminium', mass: 26.982 },
  { z: 14, symbol: 'Si', ar: 'سيليكون', en: 'Silicon', mass: 28.085 },
  { z: 15, symbol: 'P', ar: 'فسفور', en: 'Phosphorus', mass: 30.974 },
  { z: 16, symbol: 'S', ar: 'كبريت', en: 'Sulfur', mass: 32.06 },
  { z: 17, symbol: 'Cl', ar: 'كلور', en: 'Chlorine', mass: 35.45 },
  { z: 18, symbol: 'Ar', ar: 'أرجون', en: 'Argon', mass: 39.948 },
  { z: 19, symbol: 'K', ar: 'بوتاسيوم', en: 'Potassium', mass: 39.098 },
  { z: 20, symbol: 'Ca', ar: 'كالسيوم', en: 'Calcium', mass: 40.078 },
  { z: 21, symbol: 'Sc', ar: 'سكانديوم', en: 'Scandium', mass: 44.956 },
  { z: 22, symbol: 'Ti', ar: 'تيتانيوم', en: 'Titanium', mass: 47.867 },
  { z: 23, symbol: 'V', ar: 'فاناديوم', en: 'Vanadium', mass: 50.942 },
  { z: 24, symbol: 'Cr', ar: 'كروم', en: 'Chromium', mass: 51.996 },
  { z: 25, symbol: 'Mn', ar: 'منغنيز', en: 'Manganese', mass: 54.938 },
  { z: 26, symbol: 'Fe', ar: 'حديد', en: 'Iron', mass: 55.845 },
  { z: 27, symbol: 'Co', ar: 'كوبالت', en: 'Cobalt', mass: 58.933 },
  { z: 28, symbol: 'Ni', ar: 'نيكل', en: 'Nickel', mass: 58.693 },
  { z: 29, symbol: 'Cu', ar: 'نحاس', en: 'Copper', mass: 63.546 },
  { z: 30, symbol: 'Zn', ar: 'خارصين', en: 'Zinc', mass: 65.38 },
  { z: 31, symbol: 'Ga', ar: 'غاليوم', en: 'Gallium', mass: 69.723 },
  { z: 32, symbol: 'Ge', ar: 'جرمانيوم', en: 'Germanium', mass: 72.63 },
  { z: 33, symbol: 'As', ar: 'زرنيخ', en: 'Arsenic', mass: 74.922 },
  { z: 34, symbol: 'Se', ar: 'سيلينيوم', en: 'Selenium', mass: 78.971 },
  { z: 35, symbol: 'Br', ar: 'بروم', en: 'Bromine', mass: 79.904 },
  { z: 36, symbol: 'Kr', ar: 'كريبتون', en: 'Krypton', mass: 83.798 },
  { z: 37, symbol: 'Rb', ar: 'روبيديوم', en: 'Rubidium', mass: 85.468 },
  { z: 38, symbol: 'Sr', ar: 'سترونشيوم', en: 'Strontium', mass: 87.62 },
  { z: 39, symbol: 'Y', ar: 'إيتريوم', en: 'Yttrium', mass: 88.906 },
  { z: 40, symbol: 'Zr', ar: 'زركونيوم', en: 'Zirconium', mass: 91.224 },
  { z: 41, symbol: 'Nb', ar: 'نيوبيوم', en: 'Niobium', mass: 92.906 },
  { z: 42, symbol: 'Mo', ar: 'موليبدنوم', en: 'Molybdenum', mass: 95.95 },
  { z: 43, symbol: 'Tc', ar: 'تكنيشيوم', en: 'Technetium', mass: 98.0 },
  { z: 44, symbol: 'Ru', ar: 'روثينيوم', en: 'Ruthenium', mass: 101.07 },
  { z: 45, symbol: 'Rh', ar: 'روديوم', en: 'Rhodium', mass: 102.91 },
  { z: 46, symbol: 'Pd', ar: 'بالاديوم', en: 'Palladium', mass: 106.42 },
  { z: 47, symbol: 'Ag', ar: 'فضة', en: 'Silver', mass: 107.87 },
  { z: 48, symbol: 'Cd', ar: 'كادميوم', en: 'Cadmium', mass: 112.41 },
  { z: 49, symbol: 'In', ar: 'إنديوم', en: 'Indium', mass: 114.82 },
  { z: 50, symbol: 'Sn', ar: 'قصدير', en: 'Tin', mass: 118.71 },
  { z: 51, symbol: 'Sb', ar: 'أنتيمون', en: 'Antimony', mass: 121.76 },
  { z: 52, symbol: 'Te', ar: 'تيلوريوم', en: 'Tellurium', mass: 127.6 },
  { z: 53, symbol: 'I', ar: 'يود', en: 'Iodine', mass: 126.9 },
  { z: 54, symbol: 'Xe', ar: 'زينون', en: 'Xenon', mass: 131.29 },
  { z: 55, symbol: 'Cs', ar: 'سيزيوم', en: 'Cesium', mass: 132.91 },
  { z: 56, symbol: 'Ba', ar: 'باريوم', en: 'Barium', mass: 137.33 },
  { z: 57, symbol: 'La', ar: 'لانثانوم', en: 'Lanthanum', mass: 138.91 },
  { z: 58, symbol: 'Ce', ar: 'سيريوم', en: 'Cerium', mass: 140.12 },
  { z: 59, symbol: 'Pr', ar: 'براسيوديميوم', en: 'Praseodymium', mass: 140.91 },
  { z: 60, symbol: 'Nd', ar: 'نيوديميوم', en: 'Neodymium', mass: 144.24 },
  { z: 61, symbol: 'Pm', ar: 'بروميثيوم', en: 'Promethium', mass: 145.0 },
  { z: 62, symbol: 'Sm', ar: 'ساماريوم', en: 'Samarium', mass: 150.36 },
  { z: 63, symbol: 'Eu', ar: 'يوروبيوم', en: 'Europium', mass: 151.96 },
  { z: 64, symbol: 'Gd', ar: 'غادولينيوم', en: 'Gadolinium', mass: 157.25 },
  { z: 65, symbol: 'Tb', ar: 'تيربيوم', en: 'Terbium', mass: 158.93 },
  { z: 66, symbol: 'Dy', ar: 'ديسبروسيوم', en: 'Dysprosium', mass: 162.5 },
  { z: 67, symbol: 'Ho', ar: 'هولميوم', en: 'Holmium', mass: 164.93 },
  { z: 68, symbol: 'Er', ar: 'إربيوم', en: 'Erbium', mass: 167.26 },
  { z: 69, symbol: 'Tm', ar: 'ثوليوم', en: 'Thulium', mass: 168.93 },
  { z: 70, symbol: 'Yb', ar: 'إيتربيوم', en: 'Ytterbium', mass: 173.05 },
  { z: 71, symbol: 'Lu', ar: 'لوتيتيوم', en: 'Lutetium', mass: 174.97 },
  { z: 72, symbol: 'Hf', ar: 'هافنيوم', en: 'Hafnium', mass: 178.49 },
  { z: 73, symbol: 'Ta', ar: 'تانتالوم', en: 'Tantalum', mass: 180.95 },
  { z: 74, symbol: 'W', ar: 'تنغستن', en: 'Tungsten', mass: 183.84 },
  { z: 75, symbol: 'Re', ar: 'رينيوم', en: 'Rhenium', mass: 186.21 },
  { z: 76, symbol: 'Os', ar: 'أوزميوم', en: 'Osmium', mass: 190.23 },
  { z: 77, symbol: 'Ir', ar: 'إيريديوم', en: 'Iridium', mass: 192.22 },
  { z: 78, symbol: 'Pt', ar: 'بلاتين', en: 'Platinum', mass: 195.08 },
  { z: 79, symbol: 'Au', ar: 'ذهب', en: 'Gold', mass: 196.97 },
  { z: 80, symbol: 'Hg', ar: 'زئبق', en: 'Mercury', mass: 200.59 },
  { z: 81, symbol: 'Tl', ar: 'ثاليوم', en: 'Thallium', mass: 204.38 },
  { z: 82, symbol: 'Pb', ar: 'رصاص', en: 'Lead', mass: 207.2 },
  { z: 83, symbol: 'Bi', ar: 'بزموت', en: 'Bismuth', mass: 208.98 },
  { z: 84, symbol: 'Po', ar: 'بولونيوم', en: 'Polonium', mass: 209.0 },
  { z: 85, symbol: 'At', ar: 'أستاتين', en: 'Astatine', mass: 210.0 },
  { z: 86, symbol: 'Rn', ar: 'رادون', en: 'Radon', mass: 222.0 },
];

export const ELEMENTS_BY_SYMBOL: Record<string, ElementInfo> = Object.fromEntries(
  ELEMENTS.map((e) => [e.symbol, e]),
);

export type ParseResult =
  | { ok: true; counts: Record<string, number>; order: string[] }
  | { ok: false; error: string };

function parseSegment(seg: string): ParseResult {
  const s = seg.trim();
  if (!s) return { ok: false, error: 'صيغة كيميائية فارغة.' };

  let i = 0;
  let leadingMult = 1;
  const leadMatch = s.match(/^\d+/);
  if (leadMatch) {
    leadingMult = parseInt(leadMatch[0], 10);
    if (!Number.isFinite(leadingMult) || leadingMult <= 0) {
      return { ok: false, error: `معامل غير صالح في "${s}".` };
    }
    i = leadMatch[0].length;
    if (i >= s.length) return { ok: false, error: `صيغة غير مكتملة: "${s}".` };
  }

  const stack: Array<{ counts: Record<string, number>; order: string[]; open?: string }> = [
    { counts: {}, order: [] },
  ];

  const addAtom = (target: { counts: Record<string, number>; order: string[] }, sym: string, n: number) => {
    if (!(sym in target.counts)) target.order.push(sym);
    target.counts[sym] = (target.counts[sym] ?? 0) + n;
  };

  const readNumber = (): number => {
    const start = i;
    while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
    if (i === start) return 1;
    const val = parseInt(s.slice(start, i), 10);
    return val;
  };

  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ') {
      i++;
      continue;
    }
    if (ch === '(' || ch === '[') {
      stack.push({ counts: {}, order: [], open: ch });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      const top = stack.pop();
      const expected = ch === ')' ? '(' : '[';
      if (!top || top.open !== expected || stack.length === 0) {
        return { ok: false, error: `أقواس غير متطابقة في الصيغة "${s}".` };
      }
      i++;
      const mult = readNumber();
      if (mult <= 0) return { ok: false, error: `عدد غير صالح بعد القوس في "${s}".` };
      const parent = stack[stack.length - 1];
      for (const sym of top.order) {
        addAtom(parent, sym, top.counts[sym] * mult);
      }
      continue;
    }
    if (ch >= 'A' && ch <= 'Z') {
      let sym = ch;
      i++;
      while (i < s.length && s[i] >= 'a' && s[i] <= 'z') {
        sym += s[i];
        i++;
      }
      if (!ELEMENTS_BY_SYMBOL[sym]) {
        return { ok: false, error: `عنصر غير معروف: "${sym}". تأكد من كتابة الرمز الكيميائي بحروفه الصحيحة (مثل Fe أو Ca).` };
      }
      const mult = readNumber();
      if (mult <= 0) return { ok: false, error: `عدد الذرات يجب أن يكون موجباً للعنصر "${sym}".` };
      addAtom(stack[stack.length - 1], sym, mult);
      continue;
    }
    return { ok: false, error: `رمز غير متوقع "${ch}" في الصيغة "${s}".` };
  }

  if (stack.length !== 1) {
    return { ok: false, error: `أقواس مفتوحة لم تُغلق في الصيغة "${s}".` };
  }

  const root = stack[0];
  if (root.order.length === 0) {
    return { ok: false, error: `لم يُعثر على عناصر في الصيغة "${s}".` };
  }

  if (leadingMult !== 1) {
    for (const sym of root.order) {
      root.counts[sym] *= leadingMult;
    }
  }
  return { ok: true, counts: root.counts, order: root.order };
}

/**
 * Parse a chemical formula including nested parentheses/brackets and hydrates (·, ., •, *).
 * Example: "Ca(OH)2", "CuSO4·5H2O", "K4[Fe(CN)6]".
 */
export function parseFormula(raw: string): ParseResult {
  const cleaned = raw.trim();
  if (!cleaned) return { ok: false, error: 'أدخل صيغة كيميائية.' };

  const parts = cleaned.split(/[·.•*]/);
  const totalCounts: Record<string, number> = {};
  const totalOrder: string[] = [];

  for (const part of parts) {
    const res = parseSegment(part);
    if (!res.ok) return res;
    for (const sym of res.order) {
      if (!(sym in totalCounts)) totalOrder.push(sym);
      totalCounts[sym] = (totalCounts[sym] ?? 0) + res.counts[sym];
    }
  }

  return { ok: true, counts: totalCounts, order: totalOrder };
}

/** Render a chemical formula with proper subscripts for atom counts (keeps hydrate multipliers normal). */
export function renderFormula(formula: string): React.ReactNode {
  const segments = formula.trim().split(/([·.•*])/);
  return segments.map((seg, sIdx) => {
    if (/^[·.•*]$/.test(seg)) {
      return React.createElement('span', { key: sIdx }, '·');
    }
    const tokens = seg.match(/^(\d+)|(\d+)|([^\d]+)/g) ?? [seg];
    return React.createElement(
      React.Fragment,
      { key: sIdx },
      tokens.map((tok, tIdx) => {
        if (/^\d+$/.test(tok)) {
          if (tIdx === 0 && sIdx > 0) return React.createElement('span', { key: tIdx }, tok);
          return React.createElement('sub', { key: tIdx, className: 'text-[0.72em]' }, tok);
        }
        return React.createElement('span', { key: tIdx }, tok);
      }),
    );
  });
}
