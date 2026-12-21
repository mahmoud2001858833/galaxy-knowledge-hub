/**
 * Pure Tajweed rules data & lookup logic:
 * - Noon Sakinah & Tanween (أحكام النون الساكنة والتنوين)
 * - Meem Sakinah (أحكام الميم الساكنة)
 * - Qalqalah (القلقلة)
 * - Madd types & lengths (أنواع المدود ومقاديرها عند رواية حفص عن عاصم)
 * - Letter-based quiz generator (no Quran verses quoted).
 * No React or path-alias imports so this module can be tested standalone.
 */

export interface TajweedRule {
  id: string;
  name: string;
  letters: readonly string[];
  how: string;
  mnemonic?: string;
}

export const ARABIC_LETTERS: readonly string[] = [
  'ء', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ',
  'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق',
  'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
];

export const NOON_RULES: readonly TajweedRule[] = [
  {
    id: 'izhar-halqi',
    name: 'الإظهار الحلقي',
    letters: ['ء', 'ه', 'ع', 'ح', 'غ', 'خ'],
    mnemonic: 'أخي هاك علماً حازه غير خاسر',
    how: 'إخراج النون الساكنة أو التنوين من مخرجهما بوضوح من غير غنّة زائدة ولا سكت، عند مجيء أحد حروف الحلق الستة بعدها.',
  },
  {
    id: 'idgham-ghunnah',
    name: 'الإدغام بغنة',
    letters: ['ي', 'ن', 'م', 'و'],
    mnemonic: 'ينمو',
    how: 'إدخال النون الساكنة أو التنوين في الحرف التالي بحيث يصيران حرفاً واحداً مشدداً مع غنّة بمقدار حركتين، وذلك إذا كانا في كلمتين؛ أما إذا اجتمعا في كلمة واحدة فيُظهر إظهاراً مطلقاً.',
  },
  {
    id: 'idgham-no-ghunnah',
    name: 'الإدغام بغير غنة',
    letters: ['ل', 'ر'],
    mnemonic: 'لر',
    how: 'إدخال النون الساكنة أو التنوين في اللام أو الراء إدغاماً كاملاً من غير غنّة.',
  },
  {
    id: 'iqlab',
    name: 'الإقلاب',
    letters: ['ب'],
    mnemonic: 'ب',
    how: 'قلب النون الساكنة أو التنوين ميماً مخفاة عند حرف الباء مع غنّة بمقدار حركتين وتلامس لطيف بين الشفتين.',
  },
  {
    id: 'ikhfa',
    name: 'الإخفاء الحقيقي',
    letters: ['ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك'],
    mnemonic: 'صف ذا ثنا كم جاد شخص قد سما، دم طيباً زد في تقى ضع ظالماً',
    how: 'النطق بالنون الساكنة أو التنوين بصفة بين الإظهار والإدغام عاريةً عن التشديد، مع بقاء الغنّة بمقدار حركتين وتهيئة الفم لمخرج الحرف التالي.',
  },
];

export const MEEM_RULES: readonly TajweedRule[] = [
  {
    id: 'ikhfa-shafawi',
    name: 'الإخفاء الشفوي',
    letters: ['ب'],
    mnemonic: 'ب',
    how: 'إخفاء الميم الساكنة عند ملاقاتها لحرف الباء في كلمتين مع غنّة بمقدار حركتين.',
  },
  {
    id: 'idgham-shafawi',
    name: 'الإدغام الشفوي (إدغام مثلين صغير)',
    letters: ['م'],
    mnemonic: 'م',
    how: 'إدغام الميم الساكنة في الميم المتحركة بعدها فتصيران ميماً واحدة مشددة مع غنّة بمقدار حركتين.',
  },
  {
    id: 'izhar-shafawi',
    name: 'الإظهار الشفوي',
    letters: [
      'ء', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
      'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'ن', 'ه', 'و', 'ي',
    ],
    mnemonic: 'باقي الحروف الستة والعشرون (وأشدّه عند الواو والفاء)',
    how: 'إخراج الميم الساكنة من مخرجها بوضوح من غير غنّة زائدة عند باقي الحروف، ويُحترز من إخفائها خاصةً عند الواو والفاء لاتحاد المخرج أو قربه.',
  },
];

export const QALQALAH_LETTERS: readonly string[] = ['ق', 'ط', 'ب', 'ج', 'د'];

export const QALQALAH_INFO = {
  name: 'القلقلة',
  mnemonic: 'قطب جد',
  definition: 'اضطراب الصوت عند النطق بالحرف الساكن حتى يُسمع له نبرة قوية تمنع انحباس الصوت عند انغلاق المخرج.',
  levels: [
    { name: 'قلقلة صغرى', detail: 'عندما يكون حرف القلقلة ساكناً في وسط الكلمة أو في آخرها عند الوصل.' },
    { name: 'قلقلة كبرى', detail: 'عندما يُوقف على حرف القلقلة في آخر الكلمة وكان غير مشدّد.' },
    { name: 'قلقلة أكبر (أشدّ)', detail: 'عندما يُوقف على حرف القلقلة المشدّد في آخر الكلمة.' },
  ],
} as const;

export type MaddCategory = 'original' | 'hamza' | 'sukoon';

export interface MaddEntry {
  id: string;
  name: string;
  category: MaddCategory;
  categoryLabel: string;
  cause: string;
  lengthText: string;
  minCounts: number;
  maxCounts: number;
  ruling: string;
}

export const MADD_TYPES: readonly MaddEntry[] = [
  {
    id: 'tabii',
    name: 'المد الطبيعي (الأصلي)',
    category: 'original',
    categoryLabel: 'مد أصلي وملحقاته',
    cause: 'حرف مد (ألف بعد فتح، واو ساكنة بعد ضم، ياء ساكنة بعد كسر) ليس قبله همز ولا بعده همز أو سكون.',
    lengthText: 'حركتان',
    minCounts: 2,
    maxCounts: 2,
    ruling: 'طبيعي أصلي',
  },
  {
    id: 'badal',
    name: 'مد البدل',
    category: 'hamza',
    categoryLabel: 'مد فرعي بسبب الهمز',
    cause: 'تقدّم الهمز على حرف المد في كلمة واحدة.',
    lengthText: 'حركتان (عند حفص)',
    minCounts: 2,
    maxCounts: 2,
    ruling: 'جائز',
  },
  {
    id: 'iwad',
    name: 'مد العوض',
    category: 'original',
    categoryLabel: 'مد أصلي وملحقاته',
    cause: 'الوقف على تنوين الفتح في آخر الكلمة (في غير تاء التأنيث المربوطة) بالتعويض عنه بألف مدية.',
    lengthText: 'حركتان',
    minCounts: 2,
    maxCounts: 2,
    ruling: 'ملحق بالطبيعي',
  },
  {
    id: 'silah-sughra',
    name: 'مد الصلة الصغرى',
    category: 'original',
    categoryLabel: 'مد أصلي وملحقاته',
    cause: 'وقوع هاء الضمير للمفرد المذكر الغائب متحركةً بين حرفين متحركين وليس بعدها همز.',
    lengthText: 'حركتان',
    minCounts: 2,
    maxCounts: 2,
    ruling: 'ملحق بالطبيعي',
  },
  {
    id: 'muttasil',
    name: 'المد الواجب المتصل',
    category: 'hamza',
    categoryLabel: 'مد فرعي بسبب الهمز',
    cause: 'مجيء الهمز بعد حرف المد في الكلمة نفسها.',
    lengthText: '4 أو 5 حركات (و6 عند الوقف على المتطرف)',
    minCounts: 4,
    maxCounts: 5,
    ruling: 'واجب',
  },
  {
    id: 'munfasil',
    name: 'المد الجائز المنفصل',
    category: 'hamza',
    categoryLabel: 'مد فرعي بسبب الهمز',
    cause: 'مجيء حرف المد في آخر كلمة والهمز في أول الكلمة التي تليها.',
    lengthText: '4 أو 5 حركات (طريق الشاطبية)',
    minCounts: 4,
    maxCounts: 5,
    ruling: 'جائز',
  },
  {
    id: 'silah-kubra',
    name: 'مد الصلة الكبرى',
    category: 'hamza',
    categoryLabel: 'مد فرعي بسبب الهمز',
    cause: 'وقوع هاء الضمير بين متحركين وبعدها همزة قطع في بداية الكلمة التالية.',
    lengthText: '4 أو 5 حركات',
    minCounts: 4,
    maxCounts: 5,
    ruling: 'جائز (ملحق بالمنفصل)',
  },
  {
    id: 'arid',
    name: 'المد العارض للسكون',
    category: 'sukoon',
    categoryLabel: 'مد فرعي بسبب السكون',
    cause: 'مجيء سكون عارض بسبب الوقف بعد حرف المد.',
    lengthText: '2 أو 4 أو 6 حركات',
    minCounts: 2,
    maxCounts: 6,
    ruling: 'جائز',
  },
  {
    id: 'leen',
    name: 'مد اللين',
    category: 'sukoon',
    categoryLabel: 'مد فرعي بسبب السكون',
    cause: 'الوقف بالسكون العارض على حرف بعد واو أو ياء ساكنتين مفتوح ما قبلهما.',
    lengthText: '2 أو 4 أو 6 حركات',
    minCounts: 2,
    maxCounts: 6,
    ruling: 'جائز',
  },
  {
    id: 'lazim',
    name: 'المد اللازم (الكلمي والحرفي)',
    category: 'sukoon',
    categoryLabel: 'مد فرعي بسبب السكون',
    cause: 'مجيء سكون أصلي لازم بعد حرف المد وصلاً ووقفاً (مثقّلاً مع الإدغام أو مخفّفاً من دونه).',
    lengthText: '6 حركات لزوماً',
    minCounts: 6,
    maxCounts: 6,
    ruling: 'لازم',
  },
];

function normalizeLetter(letter: string): string {
  const trimmed = letter.trim();
  if (!trimmed) return '';
  const ch = trimmed[0];
  if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ؤ' || ch === 'ئ') {
    return 'ء';
  }
  return ch;
}

export function noonRule(letter: string): TajweedRule | null {
  const ch = normalizeLetter(letter);
  if (!ch) return null;
  return NOON_RULES.find((r) => r.letters.includes(ch)) ?? null;
}

export function meemRule(letter: string): TajweedRule | null {
  const ch = normalizeLetter(letter);
  if (!ch) return null;
  return MEEM_RULES.find((r) => r.letters.includes(ch)) ?? null;
}

export function isQalqalah(letter: string): boolean {
  const ch = normalizeLetter(letter);
  return QALQALAH_LETTERS.includes(ch);
}

export interface TajweedQuizQuestion {
  id: string;
  prompt: string;
  letter?: string;
  options: { id: string; label: string }[];
  correctId: string;
  explanation: string;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Generate a fresh quiz asking about letters and Tajweed rules (never Quran verses). */
export function buildTajweedQuiz(count = 10): TajweedQuizQuestion[] {
  const pool: TajweedQuizQuestion[] = [];

  // Noon sakinah letter questions (representative set across all 5 rules)
  const noonSamples = shuffleArray([
    'ء', 'ع', 'ح', 'غ', 'خ', 'ه',
    'ي', 'ن', 'م', 'و',
    'ل', 'ر',
    'ب',
    'ت', 'ث', 'ج', 'د', 'س', 'ش', 'ص', 'ط', 'ف', 'ق', 'ك',
  ]).slice(0, 6);

  for (const letter of noonSamples) {
    const rule = noonRule(letter)!;
    pool.push({
      id: `noon-${letter}`,
      prompt: `ما حكم النون الساكنة أو التنوين إذا جاء بعدها حرف (${letter})؟`,
      letter,
      options: NOON_RULES.map((r) => ({ id: r.id, label: r.name })),
      correctId: rule.id,
      explanation: `حرف (${letter}) من حروف «${rule.name}». ${rule.how}`,
    });
  }

  // Meem sakinah letter questions
  const meemSamples = ['ب', 'م', ...shuffleArray(['و', 'ف', 'ت', 'س', 'ع', 'ل']).slice(0, 2)];
  for (const letter of meemSamples) {
    const rule = meemRule(letter)!;
    pool.push({
      id: `meem-${letter}`,
      prompt: `ما حكم الميم الساكنة إذا جاء بعدها حرف (${letter})؟`,
      letter,
      options: MEEM_RULES.map((r) => ({ id: r.id, label: r.name })),
      correctId: rule.id,
      explanation: `حرف (${letter}) مع الميم الساكنة حكمه «${rule.name}». ${rule.how}`,
    });
  }

  // Qalqalah letter questions
  const qLetters = shuffleArray(QALQALAH_LETTERS);
  const nonQ = shuffleArray(ARABIC_LETTERS.filter((l) => !QALQALAH_LETTERS.includes(l)));
  for (let i = 0; i < 2; i++) {
    const right = qLetters[i];
    const distractors = nonQ.slice(i * 3, i * 3 + 3);
    const opts = shuffleArray([right, ...distractors]).map((l) => ({ id: l, label: `حرف (${l})` }));
    pool.push({
      id: `qalqalah-${right}`,
      prompt: 'أيّ الحروف الآتية من حروف القلقلة؟',
      options: opts,
      correctId: right,
      explanation: `حرف (${right}) من حروف القلقلة الخمسة المجموعة في عبارة «قطب جد» (ق، ط، ب، ج، د).`,
    });
  }

  // Madd length questions
  pool.push(
    {
      id: 'madd-lazim',
      prompt: 'كم حركةً يُمدّ المد اللازم عند رواية حفص عن عاصم؟',
      options: [
        { id: '2', label: 'حركتان' },
        { id: '4', label: '4 حركات فقط' },
        { id: '6', label: '6 حركات لزوماً' },
        { id: '3', label: '3 حركات' },
      ],
      correctId: '6',
      explanation: 'المد اللازم (الكلمي والحرفي) يُمدّ 6 حركات لزوماً عند جميع القرّاء.',
    },
    {
      id: 'madd-tabii',
      prompt: 'ما مقدار المد الطبيعي (الأصلي)؟',
      options: [
        { id: '2', label: 'حركتان' },
        { id: '4-5', label: '4 أو 5 حركات' },
        { id: '6', label: '6 حركات' },
        { id: '1', label: 'حركة واحدة' },
      ],
      correctId: '2',
      explanation: 'المد الطبيعي لا يقوم ذات حرف المد إلا به، ومقداره حركتان فقط.',
    },
  );

  return shuffleArray(pool).slice(0, count);
}
