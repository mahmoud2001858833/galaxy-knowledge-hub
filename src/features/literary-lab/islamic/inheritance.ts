/**
 * Pure Islamic inheritance (علم المواريث) distribution logic.
 * Uses exact rational arithmetic (no floating-point rounding for shares).
 * No React or path-alias imports so this module can be tested standalone.
 */

export interface HeirsInput {
  husband: number;
  wives: number;
  sons: number;
  daughters: number;
  sonsSons: number;
  sonsDaughters: number;
  father: number;
  mother: number;
  grandfather: number;
  grandmother: number;
  fullBrothers: number;
  fullSisters: number;
  paternalBrothers: number;
  paternalSisters: number;
  maternalSiblings: number;
}

export type HeirKey = keyof HeirsInput;

export interface HeirShare {
  heir: HeirKey;
  count: number;
  num: number;
  den: number;
  reason: string;
  blockedBy?: string;
}

export interface DistributionResult {
  base: number;
  awl: boolean;
  radd: boolean;
  unsupported?: string;
  shares: HeirShare[];
}

export interface HeirMeta {
  key: HeirKey;
  label: string;
  pluralLabel: string;
  group: 'spouses' | 'descendants' | 'ascendants' | 'collaterals';
  max: number;
}

export const HEIR_META: readonly HeirMeta[] = [
  { key: 'husband', label: 'الزوج', pluralLabel: 'الزوج', group: 'spouses', max: 1 },
  { key: 'wives', label: 'الزوجة', pluralLabel: 'الزوجات', group: 'spouses', max: 4 },
  { key: 'sons', label: 'الابن', pluralLabel: 'الأبناء', group: 'descendants', max: 20 },
  { key: 'daughters', label: 'البنت', pluralLabel: 'البنات', group: 'descendants', max: 20 },
  { key: 'sonsSons', label: 'ابن الابن', pluralLabel: 'أبناء الابن', group: 'descendants', max: 20 },
  { key: 'sonsDaughters', label: 'بنت الابن', pluralLabel: 'بنات الابن', group: 'descendants', max: 20 },
  { key: 'father', label: 'الأب', pluralLabel: 'الأب', group: 'ascendants', max: 1 },
  { key: 'mother', label: 'الأم', pluralLabel: 'الأم', group: 'ascendants', max: 1 },
  { key: 'grandfather', label: 'الجد (أبو الأب)', pluralLabel: 'الجد (أبو الأب)', group: 'ascendants', max: 1 },
  { key: 'grandmother', label: 'الجدة الصحيحة', pluralLabel: 'الجدة الصحيحة', group: 'ascendants', max: 1 },
  { key: 'fullBrothers', label: 'الأخ الشقيق', pluralLabel: 'الإخوة الأشقاء', group: 'collaterals', max: 20 },
  { key: 'fullSisters', label: 'الأخت الشقيقة', pluralLabel: 'الأخوات الشقيقات', group: 'collaterals', max: 20 },
  { key: 'paternalBrothers', label: 'الأخ لأب', pluralLabel: 'الإخوة لأب', group: 'collaterals', max: 20 },
  { key: 'paternalSisters', label: 'الأخت لأب', pluralLabel: 'الأخوات لأب', group: 'collaterals', max: 20 },
  { key: 'maternalSiblings', label: 'الأخ/الأخت لأم', pluralLabel: 'الإخوة لأم', group: 'collaterals', max: 20 },
];

export const EMPTY_HEIRS: HeirsInput = {
  husband: 0,
  wives: 0,
  sons: 0,
  daughters: 0,
  sonsSons: 0,
  sonsDaughters: 0,
  father: 0,
  mother: 0,
  grandfather: 0,
  grandmother: 0,
  fullBrothers: 0,
  fullSisters: 0,
  paternalBrothers: 0,
  paternalSisters: 0,
  maternalSiblings: 0,
};

export interface InheritancePreset {
  id: string;
  label: string;
  description: string;
  heirs: Partial<HeirsInput>;
}

export const INHERITANCE_PRESETS: readonly InheritancePreset[] = [
  {
    id: 'family',
    label: 'أسرة (زوجة وابن وبنتان)',
    description: 'الزوجة تأخذ الثمن فرضاً، والباقي للأبناء والبنات للذكر مثل حظ الأنثيين.',
    heirs: { wives: 1, sons: 1, daughters: 2 },
  },
  {
    id: 'umariyyah-1',
    label: 'العمرية الأولى (زوج وأم وأب)',
    description: 'الزوج يأخذ النصف، والأم ثلث الباقي (السدس)، والأب الباقي تعصيباً (الثلث).',
    heirs: { husband: 1, mother: 1, father: 1 },
  },
  {
    id: 'minbariyyah',
    label: 'العول: المنبرية',
    description: 'زوجة وأب وأم وبنتان؛ تعول المسألة من 24 إلى 27 لزيادة مجموع الفروض على الواحد.',
    heirs: { wives: 1, father: 1, mother: 1, daughters: 2 },
  },
  {
    id: 'radd-wife',
    label: 'الرد مع الزوجة',
    description: 'زوجة وبنت وأم؛ تأخذ الزوجة الثمن ولا يُردّ عليها، ويُردّ الباقي على البنت والأم بنسبة فرضيهما.',
    heirs: { wives: 1, daughters: 1, mother: 1 },
  },
  {
    id: 'asabah-with-daughters',
    label: 'عصبة مع الغير وحجب',
    description: 'بنت وأخت شقيقة وأخ لأب؛ تصير الأخت الشقيقة عصبة مع البنت وتحجب الأخ لأب.',
    heirs: { daughters: 1, fullSisters: 1, paternalBrothers: 1 },
  },
  {
    id: 'mushtaraka',
    label: 'المسألة المشتركة (خلافية)',
    description: 'زوج وأم وأخوان لأم وأخ شقيق؛ مسألة خلافية مشهورة بين المذاهب الفقهية.',
    heirs: { husband: 1, mother: 1, maternalSiblings: 2, fullBrothers: 1 },
  },
];

interface Frac {
  num: number;
  den: number;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

function frac(num: number, den = 1): Frac {
  if (num === 0) return { num: 0, den: 1 };
  const sign = den < 0 ? -1 : 1;
  const g = gcd(num, den);
  return { num: (sign * num) / g, den: Math.abs(den) / g };
}

function add(a: Frac, b: Frac): Frac {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function sub(a: Frac, b: Frac): Frac {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mul(a: Frac, b: Frac): Frac {
  return frac(a.num * b.num, a.den * b.den);
}

function div(a: Frac, b: Frac): Frac {
  return frac(a.num * b.den, a.den * b.num);
}

function cmp(a: Frac, b: Frac): number {
  const diff = a.num * b.den - b.num * a.den;
  return diff < 0 ? -1 : diff > 0 ? 1 : 0;
}

const ZERO: Frac = { num: 0, den: 1 };
const ONE: Frac = { num: 1, den: 1 };

function clampCount(v: number | undefined, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(max, Math.floor(v)));
}

function normalizeInput(input: Partial<HeirsInput>): HeirsInput {
  return {
    husband: clampCount(input.husband, 1),
    wives: clampCount(input.wives, 4),
    sons: clampCount(input.sons, 50),
    daughters: clampCount(input.daughters, 50),
    sonsSons: clampCount(input.sonsSons, 50),
    sonsDaughters: clampCount(input.sonsDaughters, 50),
    father: clampCount(input.father, 1),
    mother: clampCount(input.mother, 1),
    grandfather: clampCount(input.grandfather, 1),
    grandmother: clampCount(input.grandmother, 1),
    fullBrothers: clampCount(input.fullBrothers, 50),
    fullSisters: clampCount(input.fullSisters, 50),
    paternalBrothers: clampCount(input.paternalBrothers, 50),
    paternalSisters: clampCount(input.paternalSisters, 50),
    maternalSiblings: clampCount(input.maternalSiblings, 50),
  };
}

function computeBase(shares: HeirShare[]): number {
  let b = 1;
  for (const s of shares) {
    if (s.num > 0) b = lcm(b, s.den);
  }
  return b;
}

export function distribute(rawHeirs: Partial<HeirsInput>): DistributionResult {
  const h = normalizeInput(rawHeirs);

  if (h.husband > 0 && h.wives > 0) {
    return {
      base: 0,
      awl: false,
      radd: false,
      unsupported: 'لا يجتمع الزوج والزوجة في مسألة واحدة؛ لأن المتوفى إما ذكر يترك زوجة، أو أنثى تترك زوجاً.',
      shares: [],
    };
  }

  const presentKeys = (Object.keys(EMPTY_HEIRS) as HeirKey[]).filter((k) => h[k] > 0);
  if (presentKeys.length === 0) {
    return { base: 0, awl: false, radd: false, shares: [] };
  }

  const hasMaleDescendant = h.sons > 0 || h.sonsSons > 0;
  const hasFemaleDescendant = h.daughters > 0 || h.sonsDaughters > 0;
  const hasDescendant = hasMaleDescendant || hasFemaleDescendant;
  const hasMaleAscendant = h.father > 0 || h.grandfather > 0;
  const totalSiblings =
    h.fullBrothers + h.fullSisters + h.paternalBrothers + h.paternalSisters + h.maternalSiblings;

  // 1. Disputed case: Grandfather without father alongside full or paternal siblings (not blocked by male descendant)
  if (
    h.grandfather > 0 &&
    h.father === 0 &&
    !hasMaleDescendant &&
    (h.fullBrothers > 0 || h.fullSisters > 0 || h.paternalBrothers > 0 || h.paternalSisters > 0)
  ) {
    return {
      base: 0,
      awl: false,
      radd: false,
      unsupported:
        'مسألة ميراث الجد مع الإخوة الأشقاء أو لأب (عند عدم وجود الأب والفرع الوارث المذكر) من المسائل الخلافية بين المذاهب الفقهية: فيرى الحنفية أن الجد يحجب الإخوة كالأب، بينما يرى جمهور الفقهاء (المالكية والشافعية والحنابلة) أن الجد يقاسم الإخوة وفق تفصيل خاص. يرجى مراجعة أهل العلم أو المحكمة الشرعية في هذه المسألة.',
      shares: [],
    };
  }

  // 2. Disputed case: Mushtaraka / Himariyyah (المسألة المشتركة / الحمارية)
  if (
    h.husband === 1 &&
    (h.mother === 1 || h.grandmother === 1) &&
    h.maternalSiblings >= 2 &&
    h.fullBrothers >= 1 &&
    !hasDescendant &&
    !hasMaleAscendant
  ) {
    return {
      base: 0,
      awl: false,
      radd: false,
      unsupported:
        'هذه هي «المسألة المشتركة» (وتُعرف بالحمارية)، وفيها خلاف مشهور بين المذاهب الفقهية؛ إذ تستغرق الفروضُ التركةَ (النصف للزوج، والسدس للأم أو الجدة، والثلث للإخوة لأم): فيرى الحنفية والحنابلة سقوط الإخوة الأشقاء لعدم بقاء شيء للتعصيب، بينما يرى المالكية والشافعية تشريك الأشقاء مع الإخوة لأم في الثلث بالتساوي. يرجى الرجوع إلى المحكمة الشرعية أو أهل العلم.',
      shares: [],
    };
  }

  // Track blocked heirs (حجب الحرمان)
  const blocked = new Map<HeirKey, { blockedBy: string; reason: string }>();

  if (h.grandfather > 0 && h.father > 0) {
    blocked.set('grandfather', {
      blockedBy: 'الأب',
      reason: 'محجوب حجب حرمان بالأب الأقرب منه درجةً.',
    });
  }

  if (h.grandmother > 0 && h.mother > 0) {
    blocked.set('grandmother', {
      blockedBy: 'الأم',
      reason: 'محجوبة حجب حرمان بالأم.',
    });
  }

  if (h.sonsSons > 0 && h.sons > 0) {
    blocked.set('sonsSons', {
      blockedBy: 'الابن',
      reason: 'محجوب حجب حرمان بالابن الأقرب منه درجةً.',
    });
  }

  if (h.sonsDaughters > 0) {
    if (h.sons > 0) {
      blocked.set('sonsDaughters', {
        blockedBy: 'الابن',
        reason: 'محجوبة حجب حرمان بالابن.',
      });
    } else if (h.daughters >= 2 && h.sonsSons === 0) {
      blocked.set('sonsDaughters', {
        blockedBy: 'البنتان فأكثر',
        reason: 'محجوبة لاستغراق البنتين فأكثر نصيب الثلثين، وعدم وجود ابن ابن يعصّبها.',
      });
    }
  }

  // Determine whether full sisters act as agnatic residuaries with daughters/son's daughters (عصبة مع الغير)
  const fullSiblingsBlockedBy =
    h.sons > 0 ? 'الابن' : h.sonsSons > 0 ? 'ابن الابن' : h.father > 0 ? 'الأب' : null;

  if (h.fullBrothers > 0 && fullSiblingsBlockedBy) {
    blocked.set('fullBrothers', {
      blockedBy: fullSiblingsBlockedBy,
      reason: `محجوب حجب حرمان بـ${fullSiblingsBlockedBy}.`,
    });
  }

  if (h.fullSisters > 0 && fullSiblingsBlockedBy) {
    blocked.set('fullSisters', {
      blockedBy: fullSiblingsBlockedBy,
      reason: `محجوبة حجب حرمان بـ${fullSiblingsBlockedBy}.`,
    });
  }

  const fullSistersAreAsabahWithGirls =
    !fullSiblingsBlockedBy && h.fullSisters > 0 && h.fullBrothers === 0 && hasFemaleDescendant;

  if (h.paternalBrothers > 0) {
    const pbBlocker =
      fullSiblingsBlockedBy ??
      (h.fullBrothers > 0
        ? 'الأخ الشقيق'
        : fullSistersAreAsabahWithGirls
          ? 'الأخت الشقيقة (عصبة مع الغير)'
          : null);
    if (pbBlocker) {
      blocked.set('paternalBrothers', {
        blockedBy: pbBlocker,
        reason: `محجوب حجب حرمان بـ${pbBlocker}.`,
      });
    }
  }

  if (h.paternalSisters > 0) {
    const psBlocker =
      fullSiblingsBlockedBy ??
      (h.fullBrothers > 0
        ? 'الأخ الشقيق'
        : fullSistersAreAsabahWithGirls
          ? 'الأخت الشقيقة (عصبة مع الغير)'
          : null);
    if (psBlocker) {
      blocked.set('paternalSisters', {
        blockedBy: psBlocker,
        reason: `محجوبة حجب حرمان بـ${psBlocker}.`,
      });
    } else if (h.fullSisters >= 2 && h.paternalBrothers === 0) {
      blocked.set('paternalSisters', {
        blockedBy: 'الشقيقتان فأكثر',
        reason: 'محجوبة لاستغراق الشقيقتين فأكثر نصيب الثلثين، وعدم وجود أخ لأب يعصّبها.',
      });
    }
  }

  if (h.maternalSiblings > 0) {
    const msBlocker =
      h.sons > 0
        ? 'الابن'
        : h.daughters > 0
          ? 'البنت'
          : h.sonsSons > 0
            ? 'ابن الابن'
            : h.sonsDaughters > 0
              ? 'بنت الابن'
              : h.father > 0
                ? 'الأب'
                : h.grandfather > 0
                  ? 'الجد'
                  : null;
    if (msBlocker) {
      blocked.set('maternalSiblings', {
        blockedBy: msBlocker,
        reason: `محجوب حجب حرمان بـ${msBlocker} (الإخوة لأم يُحجبون بالفرع الوارث مطلقاً والأصل الوارث المذكر).`,
      });
    }
  }

  // 3. Special case: The two Umariyyah cases (العمريتان / الغراوان)
  // Active heirs are solely: (husband OR wives) + mother + father, with no descendants and fewer than 2 siblings.
  const isUmariyyah =
    (h.husband === 1 || h.wives > 0) &&
    h.father === 1 &&
    h.mother === 1 &&
    !hasDescendant &&
    totalSiblings < 2;

  if (isUmariyyah) {
    const shares: HeirShare[] = [];
    for (const key of presentKeys) {
      const blk = blocked.get(key);
      if (blk) {
        shares.push({ heir: key, count: h[key], num: 0, den: 1, reason: blk.reason, blockedBy: blk.blockedBy });
        continue;
      }
      if (key === 'husband') {
        shares.push({
          heir: 'husband',
          count: 1,
          num: 1,
          den: 2,
          reason: 'النصف فرضاً لعدم وجود الفرع الوارث.',
        });
      } else if (key === 'wives') {
        shares.push({
          heir: 'wives',
          count: h.wives,
          num: 1,
          den: 4,
          reason:
            h.wives > 1
              ? 'الربع فرضاً لعدم وجود الفرع الوارث، يشتركن فيه بالتساوي.'
              : 'الربع فرضاً لعدم وجود الفرع الوارث.',
        });
      } else if (key === 'mother') {
        if (h.husband === 1) {
          shares.push({
            heir: 'mother',
            count: 1,
            num: 1,
            den: 6,
            reason: 'ثلث الباقي بعد فرض الزوج (المسألة العمرية الأولى)؛ حتى لا يزيد نصيبها على نصف نصيب الأب.',
          });
        } else {
          shares.push({
            heir: 'mother',
            count: 1,
            num: 1,
            den: 4,
            reason: 'ثلث الباقي بعد فرض الزوجة (المسألة العمرية الثانية)؛ حتى لا يزيد نصيبها على نصف نصيب الأب.',
          });
        }
      } else if (key === 'father') {
        if (h.husband === 1) {
          shares.push({
            heir: 'father',
            count: 1,
            num: 1,
            den: 3,
            reason: 'الباقي تعصيباً بعد فرض الزوج وثلث الباقي للأم (مثلا نصيب الأم).',
          });
        } else {
          shares.push({
            heir: 'father',
            count: 1,
            num: 1,
            den: 2,
            reason: 'الباقي تعصيباً بعد فرض الزوجة وثلث الباقي للأم (مثلا نصيب الأم).',
          });
        }
      }
    }
    return {
      base: computeBase(shares),
      awl: false,
      radd: false,
      shares,
    };
  }

  // 4. Compute fixed shares (أصحاب الفروض)
  const fixedMap = new Map<HeirKey, { share: Frac; reason: string }>();

  if (h.husband === 1) {
    fixedMap.set('husband', {
      share: hasDescendant ? frac(1, 4) : frac(1, 2),
      reason: hasDescendant ? 'الربع فرضاً لوجود الفرع الوارث.' : 'النصف فرضاً لعدم وجود الفرع الوارث.',
    });
  }

  if (h.wives > 0) {
    const sharedText = h.wives > 1 ? '، يشتركن فيه بالتساوي.' : '.';
    fixedMap.set('wives', {
      share: hasDescendant ? frac(1, 8) : frac(1, 4),
      reason: hasDescendant
        ? `الثمن فرضاً لوجود الفرع الوارث${sharedText}`
        : `الربع فرضاً لعدم وجود الفرع الوارث${sharedText}`,
    });
  }

  if (h.father === 1 && hasDescendant) {
    fixedMap.set('father', {
      share: frac(1, 6),
      reason: hasMaleDescendant
        ? 'السدس فرضاً لوجود الفرع الوارث المذكر.'
        : 'السدس فرضاً لوجود الفرع الوارث المؤنث، ويستحق الباقي تعصيباً إن وُجد.',
    });
  }

  if (h.grandfather === 1 && !blocked.has('grandfather') && hasDescendant) {
    fixedMap.set('grandfather', {
      share: frac(1, 6),
      reason: hasMaleDescendant
        ? 'السدس فرضاً لعدم وجود الأب ووجود الفرع الوارث المذكر.'
        : 'السدس فرضاً لعدم وجود الأب ووجود الفرع الوارث المؤنث، ويستحق الباقي تعصيباً إن وُجد.',
    });
  }

  if (h.mother === 1) {
    if (hasDescendant || totalSiblings >= 2) {
      const cause =
        hasDescendant && totalSiblings >= 2
          ? 'لوجود الفرع الوارث وجمع من الإخوة'
          : hasDescendant
            ? 'لوجود الفرع الوارث'
            : 'لوجود جمع من الإخوة (اثنان فأكثر)';
      fixedMap.set('mother', {
        share: frac(1, 6),
        reason: `السدس فرضاً ${cause}.`,
      });
    } else {
      fixedMap.set('mother', {
        share: frac(1, 3),
        reason: 'الثلث فرضاً لعدم وجود الفرع الوارث ولا جمع من الإخوة.',
      });
    }
  }

  if (h.grandmother === 1 && !blocked.has('grandmother')) {
    const fatherNote =
      h.father === 1
        ? ' (لأم الأم بالاتفاق، وفي حجب الأب لأم الأب خلاف بين المذاهب).'
        : '.';
    fixedMap.set('grandmother', {
      share: frac(1, 6),
      reason: `السدس فرضاً لعدم وجود الأم${fatherNote}`,
    });
  }

  if (h.daughters > 0 && h.sons === 0) {
    if (h.daughters === 1) {
      fixedMap.set('daughters', {
        share: frac(1, 2),
        reason: 'النصف فرضاً لانفرادها وعدم وجود المعصّب (الابن).',
      });
    } else {
      fixedMap.set('daughters', {
        share: frac(2, 3),
        reason: 'الثلثان فرضاً لتعددهن وعدم وجود المعصّب (الابن)، يشتركن فيه بالتساوي.',
      });
    }
  }

  if (h.sonsDaughters > 0 && !blocked.has('sonsDaughters') && h.sonsSons === 0) {
    if (h.daughters === 0) {
      if (h.sonsDaughters === 1) {
        fixedMap.set('sonsDaughters', {
          share: frac(1, 2),
          reason: 'النصف فرضاً لانفرادها وعدم وجود الفرع الأعلى ولا المعصّب.',
        });
      } else {
        fixedMap.set('sonsDaughters', {
          share: frac(2, 3),
          reason: 'الثلثان فرضاً لتعددهن وعدم وجود الفرع الأعلى ولا المعصّب.',
        });
      }
    } else if (h.daughters === 1) {
      fixedMap.set('sonsDaughters', {
        share: frac(1, 6),
        reason: 'السدس فرضاً تكملةً للثلثين مع البنت الواحدة.',
      });
    }
  }

  if (h.maternalSiblings > 0 && !blocked.has('maternalSiblings')) {
    if (h.maternalSiblings === 1) {
      fixedMap.set('maternalSiblings', {
        share: frac(1, 6),
        reason: 'السدس فرضاً لانفراده وعدم وجود الفرع الوارث والأصل الوارث المذكر.',
      });
    } else {
      fixedMap.set('maternalSiblings', {
        share: frac(1, 3),
        reason: 'الثلث فرضاً لتعددهم، يشتركون فيه بالتساوي ذكوراً وإناثاً.',
      });
    }
  }

  if (
    h.fullSisters > 0 &&
    !blocked.has('fullSisters') &&
    h.fullBrothers === 0 &&
    !hasFemaleDescendant
  ) {
    if (h.fullSisters === 1) {
      fixedMap.set('fullSisters', {
        share: frac(1, 2),
        reason: 'النصف فرضاً لانفرادها وعدم وجود الفرع الوارث والأصل المذكر والمعصّب.',
      });
    } else {
      fixedMap.set('fullSisters', {
        share: frac(2, 3),
        reason: 'الثلثان فرضاً لتعددهن وعدم وجود المعصّب، يشتركن فيه بالتساوي.',
      });
    }
  }

  if (
    h.paternalSisters > 0 &&
    !blocked.has('paternalSisters') &&
    h.paternalBrothers === 0 &&
    !hasFemaleDescendant
  ) {
    if (h.fullSisters === 0) {
      if (h.paternalSisters === 1) {
        fixedMap.set('paternalSisters', {
          share: frac(1, 2),
          reason: 'النصف فرضاً لانفرادها وعدم وجود الأشقاء والفرع الوارث والأصل المذكر والمعصّب.',
        });
      } else {
        fixedMap.set('paternalSisters', {
          share: frac(2, 3),
          reason: 'الثلثان فرضاً لتعددهن وعدم وجود الأشقاء والمعصّب.',
        });
      }
    } else if (h.fullSisters === 1) {
      fixedMap.set('paternalSisters', {
        share: frac(1, 6),
        reason: 'السدس فرضاً تكملةً للثلثين مع الأخت الشقيقة الواحدة.',
      });
    }
  }

  // 5. Identify the highest-priority agnatic residuary (العصبة الأولى بالباقي)
  interface ResiduarySpec {
    members: { key: HeirKey; weight: number; reason: string }[];
  }

  let residuary: ResiduarySpec | null = null;

  if (h.sons > 0) {
    const members: ResiduarySpec['members'] = [
      {
        key: 'sons',
        weight: 2 * h.sons,
        reason:
          h.daughters > 0
            ? 'الباقي تعصيباً مع البنات (للذكر مثل حظ الأنثيين).'
            : 'الباقي تعصيباً بالنفس.',
      },
    ];
    if (h.daughters > 0) {
      members.push({
        key: 'daughters',
        weight: h.daughters,
        reason: 'عصبة بالغير مع الابن (للذكر مثل حظ الأنثيين).',
      });
    }
    residuary = { members };
  } else if (h.sonsSons > 0 && !blocked.has('sonsSons')) {
    const members: ResiduarySpec['members'] = [
      {
        key: 'sonsSons',
        weight: 2 * h.sonsSons,
        reason:
          h.sonsDaughters > 0
            ? 'الباقي تعصيباً مع بنات الابن (للذكر مثل حظ الأنثيين).'
            : 'الباقي تعصيباً بالنفس.',
      },
    ];
    if (h.sonsDaughters > 0 && !blocked.has('sonsDaughters')) {
      members.push({
        key: 'sonsDaughters',
        weight: h.sonsDaughters,
        reason: 'عصبة بالغير مع ابن الابن (للذكر مثل حظ الأنثيين).',
      });
    }
    residuary = { members };
  } else if (h.father === 1 && !hasMaleDescendant) {
    residuary = {
      members: [
        {
          key: 'father',
          weight: 1,
          reason: hasFemaleDescendant
            ? 'السدس فرضاً بالإضافة إلى الباقي تعصيباً لوجود الفرع الوارث المؤنث.'
            : 'الباقي تعصيباً بالنفس لعدم وجود الفرع الوارث.',
        },
      ],
    };
  } else if (h.grandfather === 1 && !blocked.has('grandfather') && !hasMaleDescendant) {
    residuary = {
      members: [
        {
          key: 'grandfather',
          weight: 1,
          reason: hasFemaleDescendant
            ? 'السدس فرضاً بالإضافة إلى الباقي تعصيباً لعدم وجود الأب ووجود الفرع المؤنث.'
            : 'الباقي تعصيباً بالنفس لعدم وجود الأب والفرع الوارث.',
        },
      ],
    };
  } else if (h.fullBrothers > 0 && !blocked.has('fullBrothers')) {
    const members: ResiduarySpec['members'] = [
      {
        key: 'fullBrothers',
        weight: 2 * h.fullBrothers,
        reason:
          h.fullSisters > 0
            ? 'الباقي تعصيباً مع الأخوات الشقيقات (للذكر مثل حظ الأنثيين).'
            : 'الباقي تعصيباً بالنفس.',
      },
    ];
    if (h.fullSisters > 0 && !blocked.has('fullSisters')) {
      members.push({
        key: 'fullSisters',
        weight: h.fullSisters,
        reason: 'عصبة بالغير مع الأخ الشقيق (للذكر مثل حظ الأنثيين).',
      });
    }
    residuary = { members };
  } else if (fullSistersAreAsabahWithGirls) {
    residuary = {
      members: [
        {
          key: 'fullSisters',
          weight: h.fullSisters,
          reason: 'عصبة مع الغير لوجود الفرع الوارث المؤنث، فتأخذ الباقي بعد أصحاب الفروض.',
        },
      ],
    };
  } else if (h.paternalBrothers > 0 && !blocked.has('paternalBrothers')) {
    const members: ResiduarySpec['members'] = [
      {
        key: 'paternalBrothers',
        weight: 2 * h.paternalBrothers,
        reason:
          h.paternalSisters > 0
            ? 'الباقي تعصيباً مع الأخوات لأب (للذكر مثل حظ الأنثيين).'
            : 'الباقي تعصيباً بالنفس.',
      },
    ];
    if (h.paternalSisters > 0 && !blocked.has('paternalSisters')) {
      members.push({
        key: 'paternalSisters',
        weight: h.paternalSisters,
        reason: 'عصبة بالغير مع الأخ لأب (للذكر مثل حظ الأنثيين).',
      });
    }
    residuary = { members };
  } else if (
    h.paternalSisters > 0 &&
    !blocked.has('paternalSisters') &&
    h.paternalBrothers === 0 &&
    h.fullSisters === 0 &&
    hasFemaleDescendant
  ) {
    residuary = {
      members: [
        {
          key: 'paternalSisters',
          weight: h.paternalSisters,
          reason: 'عصبة مع الغير لوجود الفرع الوارث المؤنث وعدم وجود الأشقاء، فتأخذ الباقي.',
        },
      ],
    };
  }

  // 6. Sum fixed shares and determine Exact / Awl / Residue / Radd
  let fixedSum = ZERO;
  for (const { share } of fixedMap.values()) {
    fixedSum = add(fixedSum, share);
  }

  const finalShares = new Map<HeirKey, { share: Frac; reason: string }>();
  let awl = false;
  let radd = false;

  const cmpOne = cmp(fixedSum, ONE);

  if (cmpOne > 0) {
    // Awl (العول): proportionally scale all fixed shares down so they sum to 1
    awl = true;
    for (const [key, entry] of fixedMap.entries()) {
      finalShares.set(key, {
        share: div(entry.share, fixedSum),
        reason: `${entry.reason} (نُقص النصيب نسبياً بالعول).`,
      });
    }
    if (residuary) {
      for (const m of residuary.members) {
        if (!finalShares.has(m.key)) {
          finalShares.set(m.key, {
            share: ZERO,
            reason: 'عصبة، ولم يبقَ شيء بعد استغراق أصحاب الفروض للتركة وحدوث العول.',
          });
        }
      }
    }
  } else if (cmpOne === 0) {
    // Exact fit (مسألة عادلة)
    for (const [key, entry] of fixedMap.entries()) {
      finalShares.set(key, entry);
    }
    if (residuary) {
      for (const m of residuary.members) {
        if (!finalShares.has(m.key)) {
          finalShares.set(m.key, {
            share: ZERO,
            reason: 'عصبة، ولم يبقَ شيء بعد استغراق أصحاب الفروض للتركة.',
          });
        }
      }
    }
  } else {
    // fixedSum < 1: there is a remainder
    const remainder = sub(ONE, fixedSum);

    if (residuary) {
      for (const [key, entry] of fixedMap.entries()) {
        finalShares.set(key, entry);
      }
      const totalWeight = residuary.members.reduce((acc, m) => acc + m.weight, 0);
      for (const m of residuary.members) {
        const resShare = mul(remainder, frac(m.weight, totalWeight));
        const existing = finalShares.get(m.key);
        if (existing) {
          finalShares.set(m.key, {
            share: add(existing.share, resShare),
            reason: m.reason,
          });
        } else {
          finalShares.set(m.key, {
            share: resShare,
            reason: m.reason,
          });
        }
      }
    } else {
      // No residuary exists -> Radd (الرد)
      radd = true;
      const nonSpouseKeys = Array.from(fixedMap.keys()).filter(
        (k) => k !== 'husband' && k !== 'wives',
      );

      if (nonSpouseKeys.length > 0) {
        // Spouses keep their fixed share; remainder is distributed proportionally among non-spouse fixed heirs
        let spouseTotal = ZERO;
        for (const k of ['husband', 'wives'] as HeirKey[]) {
          const sp = fixedMap.get(k);
          if (sp) {
            finalShares.set(k, {
              share: sp.share,
              reason: `${sp.reason} (لا يُردّ على أحد الزوجين مع وجود ورثة آخرين).`,
            });
            spouseTotal = add(spouseTotal, sp.share);
          }
        }
        const poolForRadd = sub(ONE, spouseTotal);
        let nonSpouseFixedSum = ZERO;
        for (const k of nonSpouseKeys) {
          nonSpouseFixedSum = add(nonSpouseFixedSum, fixedMap.get(k)!.share);
        }
        for (const k of nonSpouseKeys) {
          const entry = fixedMap.get(k)!;
          const boosted = mul(poolForRadd, div(entry.share, nonSpouseFixedSum));
          finalShares.set(k, {
            share: boosted,
            reason: `${entry.reason} (زِيد النصيب بالردّ لعدم وجود عاصب).`,
          });
        }
      } else {
        // Only a spouse exists and no other heirs at all
        for (const [key, entry] of fixedMap.entries()) {
          finalShares.set(key, {
            share: ONE,
            reason: `${entry.reason} وردّ الباقي لعدم وجود أي وارث آخر (وفق المعمول به في القوانين المعاصرة، وفي المسألة خلاف فقهي مع القول ببيت المال).`,
          });
        }
      }
    }
  }

  // Assemble ordered output list for all present heirs
  const shares: HeirShare[] = [];
  for (const key of presentKeys) {
    const blk = blocked.get(key);
    if (blk) {
      shares.push({
        heir: key,
        count: h[key],
        num: 0,
        den: 1,
        reason: blk.reason,
        blockedBy: blk.blockedBy,
      });
      continue;
    }
    const assigned = finalShares.get(key);
    if (assigned) {
      shares.push({
        heir: key,
        count: h[key],
        num: assigned.share.num,
        den: assigned.share.den,
        reason: assigned.reason,
      });
    } else {
      // Present non-blocked lower-priority residuary superseded by a closer residuary
      shares.push({
        heir: key,
        count: h[key],
        num: 0,
        den: 1,
        reason: 'محجوب بعاصب أولى منه جهةً أو درجةً.',
        blockedBy: 'عاصب أولى',
      });
    }
  }

  return {
    base: computeBase(shares),
    awl,
    radd,
    shares,
  };
}
