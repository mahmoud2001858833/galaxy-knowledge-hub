/**
 * Pure typography math, readability evaluation, font pairing, Arabic calligraphy reference,
 * kerning targets, and quiz data for TypographyLab.
 * No React, no DOM, no `@/` imports.
 */
import { contrast, hexToRgb } from './color';

export interface ScaleStep {
  index: number;
  role: string;
  en: string;
  size: number;
  lineHeight: number;
}

export interface TypeRatioOption {
  id: string;
  label: string;
  en: string;
  value: number;
}

export const TYPE_RATIOS: readonly TypeRatioOption[] = [
  { id: 'minor-second', label: 'ثانية صغيرة', en: 'Minor Second', value: 1.067 },
  { id: 'major-second', label: 'ثانية كبيرة', en: 'Major Second', value: 1.125 },
  { id: 'minor-third', label: 'ثالثة صغيرة', en: 'Minor Third', value: 1.2 },
  { id: 'major-third', label: 'ثالثة كبيرة', en: 'Major Third', value: 1.25 },
  { id: 'perfect-fourth', label: 'رابعة تامة', en: 'Perfect Fourth', value: 1.333 },
  { id: 'golden', label: 'النسبة الذهبية', en: 'Golden Ratio', value: 1.618 },
] as const;

const ROLE_NAMES: { role: string; en: string }[] = [
  { role: 'المتن', en: 'Body' },
  { role: 'عنوان فرعي صغير', en: 'Small Subhead' },
  { role: 'عنوان فرعي', en: 'Subtitle' },
  { role: 'عنوان رئيسي', en: 'Title' },
  { role: 'عنوان عرض', en: 'Display' },
  { role: 'عنوان لافتة', en: 'Hero' },
];

/**
 * Generates a modular typographic scale starting from a caption step (-1), base (0),
 * and `steps` upward levels (1..steps).
 */
export function scale(base: number, ratio: number, steps: number): ScaleStep[] {
  const safeBase = Number.isFinite(base) && base > 4 ? base : 16;
  const safeRatio = Number.isFinite(ratio) && ratio > 1 ? ratio : 1.25;
  const safeSteps = Math.max(1, Math.min(8, Math.round(Number.isFinite(steps) ? steps : 4)));

  const list: ScaleStep[] = [];
  // Caption step (-1)
  const capSize = Number((safeBase / safeRatio).toFixed(1));
  list.push({
    index: -1,
    role: 'تعليق',
    en: 'Caption',
    size: capSize,
    lineHeight: 1.5,
  });

  for (let i = 0; i <= safeSteps; i++) {
    const px = Number((safeBase * Math.pow(safeRatio, i)).toFixed(1));
    const meta = ROLE_NAMES[Math.min(i, ROLE_NAMES.length - 1)];
    const lh = i === 0 ? 1.7 : i <= 2 ? 1.4 : 1.2;
    list.push({
      index: i,
      role: i === 0 ? 'المتن' : meta.role,
      en: i === 0 ? 'Body' : meta.en,
      size: px,
      lineHeight: lh,
    });
  }
  return list;
}

export interface ReadabilityInput {
  size: number;
  lineHeight: number;
  measure: number;
  contrast: number;
  lang: 'ar' | 'en';
}

export interface ReadabilityNote {
  level: 'good' | 'warn' | 'bad';
  text: string;
}

export interface ReadabilityResult {
  score: number;
  verdict: string;
  notes: ReadabilityNote[];
}

/**
 * Evaluates text readability for Arabic or English body copy.
 */
export function readability({ size, lineHeight, measure, contrast: ratio, lang }: ReadabilityInput): ReadabilityResult {
  let score = 100;
  const notes: ReadabilityNote[] = [];
  const isAr = lang === 'ar';

  // Size check
  const minOk = isAr ? 15 : 14;
  const minGood = isAr ? 16 : 15;
  const maxGood = isAr ? 22 : 21;
  if (size < minOk) {
    score -= 28;
    notes.push({
      level: 'bad',
      text: isAr
        ? `الحجم (${size} px) صغير على النص العربي؛ تصعب قراءة النقاط والأسنان دون 15 px.`
        : `الحجم (${size} px) صغير جدا على نص المتن الإنجليزي؛ ارفعه إلى 15 px على الأقل.`,
    });
  } else if (size < minGood) {
    score -= 10;
    notes.push({
      level: 'warn',
      text: `الحجم (${size} px) مقبول للشاشات القريبة، لكن ${minGood}–19 px أريح للقراءة الطويلة.`,
    });
  } else if (size > maxGood) {
    score -= 8;
    notes.push({
      level: 'warn',
      text: `الحجم (${size} px) أقرب إلى العناوين الفرعية منه إلى متن الفقرة.`,
    });
  } else {
    notes.push({
      level: 'good',
      text: `حجم المتن (${size} px) مريح للقراءة المتواصلة.`,
    });
  }

  // Leading / line-height check
  const lhMin = isAr ? 1.55 : 1.35;
  const lhMax = isAr ? 2.0 : 1.8;
  if (lineHeight < lhMin - 0.2) {
    score -= 26;
    notes.push({
      level: 'bad',
      text: isAr
        ? `تباعد الأسطر (${lineHeight.toFixed(2)}) ضيق جدا؛ تتداخل الصواعد والنوازل والنقاط في العربية دون 1.55.`
        : `تباعد الأسطر (${lineHeight.toFixed(2)}) ضيق جدا ويجعل الأسطر متلاصقة.`,
    });
  } else if (lineHeight < lhMin) {
    score -= 12;
    notes.push({
      level: 'warn',
      text: `تباعد الأسطر (${lineHeight.toFixed(2)}) ضيق قليلا؛ الأفضل بين ${lhMin} و${lhMax}.`,
    });
  } else if (lineHeight > lhMax + 0.2) {
    score -= 12;
    notes.push({
      level: 'warn',
      text: `تباعد الأسطر (${lineHeight.toFixed(2)}) واسع جدا فيفكك تماسك الفقرة.`,
    });
  } else {
    notes.push({
      level: 'good',
      text: `تباعد الأسطر (${lineHeight.toFixed(2)}) متوازن ويمنح العين مسارا واضحا.`,
    });
  }

  // Measure (characters per line)
  if (measure < 34) {
    score -= 14;
    notes.push({
      level: 'warn',
      text: `طول السطر (${measure} حرفا) قصير جدا فيكثف تنقل العين بين الأسطر.`,
    });
  } else if (measure > 82) {
    score -= 22;
    notes.push({
      level: 'bad',
      text: `طول السطر (${measure} حرفا) طويل جدا؛ يصعب على القارئ العثور على بداية السطر التالي (الأفضل 45–75 حرفا).`,
    });
  } else if (measure > 75) {
    score -= 8;
    notes.push({
      level: 'warn',
      text: `طول السطر (${measure} حرفا) أطول قليلا من المدى المثالي (45–75 حرفا).`,
    });
  } else {
    notes.push({
      level: 'good',
      text: `طول السطر (${measure} حرفا) ضمن المدى المريح للقراءة (45–75 حرفا).`,
    });
  }

  // Contrast ratio (WCAG)
  if (ratio < 3) {
    score -= 34;
    notes.push({
      level: 'bad',
      text: `التباين (${ratio.toFixed(1)}:1) ضعيف جدا ولا يحقق الحد الأدنى للقراءة (4.5:1 للنص العادي).`,
    });
  } else if (ratio < 4.5) {
    score -= 16;
    notes.push({
      level: 'warn',
      text: `التباين (${ratio.toFixed(1)}:1) مناسب للعناوين الكبيرة فقط، ويحتاج إلى 4.5:1 للمتن.`,
    });
  } else if (ratio >= 7) {
    notes.push({
      level: 'good',
      text: `التباين (${ratio.toFixed(1)}:1) ممتاز ويحقق أعلى مستوى وضوح.`,
    });
  } else {
    notes.push({
      level: 'good',
      text: `التباين (${ratio.toFixed(1)}:1) مناسب ويحقق معيار الوضوح للنصوص العادية.`,
    });
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const verdict =
    finalScore >= 85
      ? 'قراءة مريحة جدا'
      : finalScore >= 65
        ? 'جيد مع ملاحظات للتحسين'
        : finalScore >= 45
          ? 'يحتاج إلى ضبط أوضح'
          : 'صعب القراءة حاليا';

  return { score: finalScore, verdict, notes };
}

export type FontCategory = 'sans' | 'serif' | 'mono' | 'geometric';

export interface TypoFont {
  id: string;
  name: string;
  en: string;
  family: string;
  category: FontCategory;
  supportsArabic: boolean;
  weights: number[];
}

/** Fonts already loaded by the site (Cairo) plus standard system fonts — no network requests. */
export const TYPO_FONTS: readonly TypoFont[] = [
  { id: 'cairo', name: 'كايرو (محمّل بالموقع)', en: 'Cairo', family: "'Cairo', sans-serif", category: 'geometric', supportsArabic: true, weights: [400, 600, 700, 900] },
  { id: 'tahoma', name: 'تاهوما (نظام)', en: 'Tahoma', family: "Tahoma, 'Cairo', sans-serif", category: 'sans', supportsArabic: true, weights: [400, 700] },
  { id: 'arial', name: 'آريال (نظام)', en: 'Arial', family: "Arial, 'Cairo', sans-serif", category: 'sans', supportsArabic: true, weights: [400, 700] },
  { id: 'serif-ar', name: 'نسخ نظامي (Serif)', en: 'Traditional Serif', family: "'Geeza Pro', 'Times New Roman', Georgia, serif", category: 'serif', supportsArabic: true, weights: [400, 700] },
  { id: 'georgia', name: 'جورجيا (لاتيني Serif)', en: 'Georgia', family: "Georgia, 'Times New Roman', serif", category: 'serif', supportsArabic: false, weights: [400, 700] },
  { id: 'system', name: 'خط النظام', en: 'System UI', family: "system-ui, -apple-system, 'Segoe UI', sans-serif", category: 'sans', supportsArabic: true, weights: [400, 600, 700] },
  { id: 'mono', name: 'أحادي العرض', en: 'Monospace', family: "ui-monospace, 'Courier New', monospace", category: 'mono', supportsArabic: true, weights: [400, 700] },
] as const;

export interface PairDescriptor {
  id?: string;
  category?: FontCategory;
  weight?: number;
}

export interface PairScoreResult {
  score: number;
  verdict: string;
  reason: string;
}

function resolveFontDescriptor(input: string | PairDescriptor): { id: string; category: FontCategory; weight: number } {
  if (typeof input === 'string') {
    const found = TYPO_FONTS.find((f) => f.id === input || f.en.toLowerCase() === input.toLowerCase());
    if (found) return { id: found.id, category: found.category, weight: 700 };
    const lower = input.toLowerCase();
    const cat: FontCategory = lower.includes('serif') || lower.includes('georgia') || lower.includes('times')
      ? 'serif'
      : lower.includes('mono') || lower.includes('courier')
        ? 'mono'
        : lower.includes('cairo') || lower.includes('kufi')
          ? 'geometric'
          : 'sans';
    return { id: lower, category: cat, weight: 700 };
  }
  const found = input.id ? TYPO_FONTS.find((f) => f.id === input.id) : undefined;
  return {
    id: input.id ?? found?.id ?? 'custom',
    category: input.category ?? found?.category ?? 'sans',
    weight: input.weight ?? 600,
  };
}

/**
 * Evaluates a heading + body font pairing based on contrast, harmony, and body legibility.
 */
export function pairScore(heading: string | PairDescriptor, body: string | PairDescriptor): PairScoreResult {
  const h = resolveFontDescriptor(heading);
  const b = resolveFontDescriptor(body);

  if (b.category === 'mono') {
    return {
      score: 48,
      verdict: 'توفيق ضعيف للمتن الطويل',
      reason: 'الخط أحادي العرض مناسب للشيفرات والأرقام، لكنه يرهق العين في فقرات المتن الطويلة.',
    };
  }
  if (h.id === b.id) {
    const weightDiff = Math.abs(h.weight - (typeof body === 'object' && body.weight ? body.weight : 400));
    if (weightDiff >= 250) {
      return {
        score: 90,
        verdict: 'توفيق ممتاز (عائلة واحدة بأوزان متباينة)',
        reason: 'استخدام خط واحد متقن بوزن عريض للعنوان ووزن عادي للمتن يضمن وحدة بصرية وتسلسلا واضحا.',
      };
    }
    return {
      score: 76,
      verdict: 'توفيق منسجم لكنه يحتاج تباين وزن',
      reason: 'العائلة الواحدة آمنة؛ ارفع وزن العنوان أو حجمه بوضوح لئلا يتشابه مع المتن.',
    };
  }
  if ((h.category === 'serif' && (b.category === 'sans' || b.category === 'geometric')) || ((h.category === 'geometric' || h.category === 'sans') && b.category === 'serif')) {
    return {
      score: 92,
      verdict: 'توفيق ممتاز (تباين متوازن)',
      reason: 'الجمع بين خط هندسي أو بلا زوائد وخط نسخي تقليدي يصنع تباينا واضحا بين العنوان والمتن.',
    };
  }
  if (h.category === 'mono' && (b.category === 'sans' || b.category === 'geometric')) {
    return {
      score: 78,
      verdict: 'توفيق تقني جيد',
      reason: 'عنوان أحادي العرض مع متن بسيط يناسب الملصقات التقنية والبرمجية بشرط بساطة التفاصيل.',
    };
  }
  if (h.category === b.category) {
    return {
      score: 62,
      verdict: 'تشابه زائد بين خطين مختلفين',
      reason: 'الخطان من الفئة نفسها فيبدوان متشابهين دون سبب واضح؛ اختر عائلة واحدة أو خطين مختلفين بوضوح.',
    };
  }
  return {
    score: 84,
    verdict: 'توفيق جيد',
    reason: 'هناك فرق بصري معقول بين طابع العنوان وطابع المتن.',
  };
}

export interface ArabicStyleInfo {
  id: 'naskh' | 'ruqah' | 'kufic' | 'thuluth' | 'diwani' | 'farsi';
  name: string;
  en: string;
  distinguishing: string;
  usualUse: string;
  traits: string[];
}

export const ARABIC_STYLES: readonly ArabicStyleInfo[] = [
  {
    id: 'naskh',
    name: 'النسخ',
    en: 'Naskh',
    distinguishing: 'حروف واضحة ومتناسبة على خط السطر، مع مساحات منتظمة تتيح قراءة النقاط والتشكيل بسهولة.',
    usualUse: 'المصاحف والكتب المطبوعة والمجلات والنصوص الطويلة التي تتطلب وضوحا عاليا.',
    traits: ['استقرار على السطر', 'وضوح النقاط والحركات', 'مناسب للمتن الطويل'],
  },
  {
    id: 'ruqah',
    name: 'الرقعة',
    en: 'Ruq\'ah',
    distinguishing: 'خط موجز وسريع الكتابة، خطوطه مستقيمة نسبيا وحروفه قصيرة، مع طمس بعض رؤوس الحروف كالواو والميم وقلة الزخرفة.',
    usualUse: 'الكتابة اليدوية اليومية والملاحظات السريعة والعناوين البسيطة الواضحة.',
    traits: ['إيجاز وسرعة كتابة', 'قلة التشكيل والزخرفة', 'استقامة وميل طفيف'],
  },
  {
    id: 'kufic',
    name: 'الكوفي',
    en: 'Kufic',
    distinguishing: 'خط هندسي يعتمد على الزوايا والخطوط المستقيمة والأبعاد المحسوبة، وله تنويعات كالكوفي المربع والمورق.',
    usualUse: 'الشعارات والهويات البصرية والعناوين البارزة والزخارف المعمارية.',
    traits: ['بنية هندسية واضحة', 'زوايا وخطوط مستقيمة', 'مناسب للعناوين والشعارات'],
  },
  {
    id: 'thuluth',
    name: 'الثلث',
    en: 'Thuluth',
    distinguishing: 'صواعد طويلة رشيقة وانحناءات مرنة تسمح بتركيب الكلمات وتداخلها في تكوينات فنية متماسكة.',
    usualUse: 'اللوحات الفنية والعناوين الجليلة والكتابات المعمارية والمخطوطات التذكارية.',
    traits: ['صواعد ممتدة', 'مرونة عالية في التركيب', 'حضور بصري مهيب'],
  },
  {
    id: 'diwani',
    name: 'الديواني',
    en: 'Diwani',
    distinguishing: 'انسيابية شديدة وتقوسات لينة متداخلة تمنح السطر طابعا زخرفيا متصلا ومحتفيا.',
    usualUse: 'الشهادات التقديرية والدعوات الرسمية والبطاقات الاحتفالية واللوحات الفنية.',
    traits: ['تقوسات لينة', 'تداخل متقارب', 'طابع احتفالي رسمي'],
  },
  {
    id: 'farsi',
    name: 'الفارسي (النستعليق)',
    en: 'Persian / Nasta\'liq',
    distinguishing: 'تباين لافت بين سُمك القلم ورقته، مع ميلان لطيف للكتلة نحو اليسار وامتدادات ناعمة دون ازدحام بالتشكيل.',
    usualUse: 'الشعر والأدب وعناوين الكتب الثقافية والبطاقات الفنية.',
    traits: ['تباين السُمك والرقة', 'ميلان انسيابي نحو اليسار', 'انسيابية شعرية'],
  },
] as const;

/** Artwork colour pairs for the readability specimen (data swatches, not UI chrome). */
export const SPECIMEN_SWATCHES = [
  { id: 'ink-paper', label: 'حبر على ورق', bg: '#FAF7F0', fg: '#1B2430' },
  { id: 'navy-cream', label: 'كحلي وكريمي', bg: '#132238', fg: '#F8F4EA' },
  { id: 'sage-dark', label: 'أخضر داكن', bg: '#16302B', fg: '#EAF4EE' },
  { id: 'low-contrast', label: 'تباين ضعيف (مثال خاطئ)', bg: '#DCE3EA', fg: '#8B9AA8' },
  { id: 'amber-dark', label: 'داكن وذهبي', bg: '#1E1B18', fg: '#E5B94E' },
] as const;

export function swatchContrast(fg: string, bg: string): number {
  const a = hexToRgb(fg);
  const b = hexToRgb(bg);
  if (!a || !b) return 1;
  return Number(contrast(a, b).toFixed(2));
}

export interface KerningChallenge {
  id: string;
  word: string;
  /** Target x positions (0..500) for each letter center; first and last are locked anchors. */
  targets: number[];
  /** Starting x positions (deliberately misaligned in the middle). */
  initial: number[];
  note: string;
}

export const KERNING_CHALLENGES: readonly KerningChallenge[] = [
  {
    id: 'avoid',
    word: 'AVOID',
    targets: [82, 162, 250, 326, 408],
    initial: [82, 184, 240, 344, 408],
    note: 'حرفا A وV لهما أضلاع مائلة متقابلة، لذلك يحتاجان تقاربا بصريا أكبر مما توحي به مربعاتهما.',
  },
  {
    id: 'type',
    word: 'TYPE',
    targets: [96, 190, 294, 396],
    initial: [96, 218, 282, 396],
    note: 'الفراغ المفتوح أسفل ذراع T يبدو واسعا، فتقريب Y إليه يوازن المساحة البصرية.',
  },
  {
    id: 'wave',
    word: 'WAVE',
    targets: [92, 192, 290, 392],
    initial: [92, 214, 272, 392],
    note: 'تتوالى الحروف المائلة W وA وV فتحتاج إلى تقارب مدروس حتى لا تبدو الكلمة مفككة.',
  },
  {
    id: 'folio',
    word: 'FOLIO',
    targets: [86, 168, 254, 320, 402],
    initial: [86, 192, 242, 340, 402],
    note: 'حرف O الدائري وحرف I النحيف يتطلبان موازنة الفراغ على جانبيهما لا مجرد مسافات حسابية متساوية.',
  },
  {
    id: 'craft',
    word: 'CRAFT',
    targets: [82, 170, 256, 336, 412],
    initial: [82, 152, 278, 354, 412],
    note: 'موازنة المساحة المفتوحة حول A وF تمنع ظهور فجوة وسط الكلمة.',
  },
] as const;

export function scoreKerning(actual: number[], targets: number[]): { score: number; avgError: number; feedback: string } {
  if (actual.length !== targets.length || actual.length < 3) {
    return { score: 0, avgError: 999, feedback: 'بيانات غير مكتملة.' };
  }
  let sumErr = 0;
  const movable = targets.length - 2;
  for (let i = 1; i < targets.length - 1; i++) {
    sumErr += Math.abs(actual[i] - targets[i]);
  }
  const avgError = sumErr / movable;
  const score = Math.max(0, Math.min(100, Math.round(100 - avgError * 3.2)));
  const feedback =
    score >= 90
      ? 'ضبط بصري متقن جدا؛ تبدو المساحات بين الحروف متوازنة.'
      : score >= 75
        ? 'نتيجة جيدة؛ قارن مواضعك بالخطوط الإرشادية لتقليل الفارق الطفيف.'
        : 'هناك فجوات غير متكافئة؛ تذكر أننا نوازن المساحة البصرية بين الحروف لا المسافة بين حوافها.';
  return { score, avgError: Number(avgError.toFixed(1)), feedback };
}

export interface TypoQuizItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  answer: number;
  hint: string;
  explanation: string;
}

export const TYPO_QUIZ: readonly TypoQuizItem[] = [
  {
    id: 'tq1',
    question: 'لماذا يُنصح بتجنّب زيادة تباعد الحروف (Tracking) في النص العربي؟',
    options: [
      'لأن الحروف العربية متصلة فتنكسر وصلاتها وتتفكك الكلمات',
      'لأن المتصفحات لا تدعم اللون مع النص العربي',
      'لأن الحروف العربية لا تحتوي على صواعد أو نوازل',
      'لأن التباعد يغيّر اتجاه النص إلى اليسار',
    ],
    answer: 0,
    hint: 'فكّر في طبيعة اتصال الحروف داخل الكلمة العربية.',
    explanation: 'الحروف العربية متصلة ببعضها؛ إضافة تباعد بينها تقطع الوصلات وتشوه الكلمة، والبديل العربي الصحيح هو الكشيدة.',
  },
  {
    id: 'tq2',
    question: 'ما البديل العربي المناسب لمدّ الكلمة أو ضبط استقامة السطر بدلا من تباعد الحروف؟',
    options: ['تكبير النقاط', 'الكشيدة (التطويل)', 'تدوير الحروف', 'إزالة المسافات بين الكلمات'],
    answer: 1,
    hint: 'تُضاف هذه الوصلة الأفقية بين حرفين متصلين.',
    explanation: 'الكشيدة (ـ) تمدّ الوصلة الأفقية بين الحروف المتصلة فتطيل الكلمة مع الحفاظ على اتصالها.',
  },
  {
    id: 'tq3',
    question: 'ما مدى طول السطر (Measure) الأنسب للقراءة المريحة في فقرات المتن؟',
    options: ['10 إلى 20 حرفا', '45 إلى 75 حرفا', '110 إلى 150 حرفا', 'أكثر من 180 حرفا'],
    answer: 1,
    hint: 'السطر القصير جدا يقطع القراءة، والطويل جدا يضيع العين عند العودة.',
    explanation: 'المدى بين 45 و75 حرفا يوازن راحة العين ويسهّل الانتقال إلى بداية السطر التالي.',
  },
  {
    id: 'tq4',
    question: 'أي خط عربي تقليدي يُعد الأنسب لطباعة الكتب والنصوص الطويلة بوضوح مرتفع؟',
    options: ['الديواني', 'الكوفي المربع', 'النسخ', 'الثلث المتداخل'],
    answer: 2,
    hint: 'اسمه مرتبط بنسخ الكتب والمخطوطات.',
    explanation: 'خط النسخ يتميز بوضوح حروفه واستقرارها على السطر وقبوله للتشكيل، لذلك هو أساس كتب القراءة.',
  },
  {
    id: 'tq5',
    question: 'ما المقصود بارتفاع الحرف الصغير (x-height) في تشريح الحروف اللاتينية؟',
    options: [
      'المسافة من خط الأساس إلى أعلى الحروف الصغيرة مثل x وa',
      'المسافة بين فقرتين متتاليتين',
      'عرض الصفحة بالمليمترات',
      'سمك الحد الخارجي للإطار',
    ],
    answer: 0,
    hint: 'يُقاس على الحرف الصغير الذي لا صاعد له ولا هابط.',
    explanation: 'ارتفاع x-height يحدد الحجم البصري المدرك للخط اللاتيني ويؤثر مباشرة في سهولة القراءة.',
  },
  {
    id: 'tq6',
    question: 'عند وضع نص عربي بجانب نص إنجليزي في التصميم نفسه، ما الخطوة الأهم لتحقيق التوازن البصري؟',
    options: [
      'استخدام حجم أصغر للعربية دائما',
      'مطابقة الحجم البصري وخط الأساس حتى لو اختلف الرقم بالبكسل قليلا',
      'جعل النصين بمحاذاة الوسط دائما',
      'استخدام أربعة خطوط مختلفة لكل لغة',
    ],
    answer: 1,
    hint: 'نفس الرقم بالبكسل لا يضمن نفس الارتفاع البصري بين الخطين.',
    explanation: 'تختلف النسب البصرية بين الخطوط العربية واللاتينية، لذا نعدّل الحجم قليلا حتى تتقارب الكتلة البصرية والسطر.',
  },
  {
    id: 'tq7',
    question: 'ما الهدف الرئيسي من استخدام سلّم أحجام معياري (Modular Type Scale) مثل نسبة 1.25؟',
    options: [
      'اختيار أحجام متناسقة تصنع تسلسلا بصريا واضحا بلا عشوائية',
      'جعل كل النصوص في الصفحة بالحجم نفسه',
      'تقليل عدد الألوان في الصور الفوتوغرافية',
      'إخفاء العناوين الفرعية عن القارئ',
    ],
    answer: 0,
    hint: 'تُضرب القيمة الأساسية في النسبة للحصول على كل مستوى أعلى.',
    explanation: 'السلّم المعياري يربط العنوان والعنوان الفرعي والمتن بنسبة ثابتة فيظهر التدرج منظما ومتناغما.',
  },
  {
    id: 'tq8',
    question: 'ما الحد الأدنى لنسبة التباين اللوني (WCAG AA) لنصوص المتن العادية؟',
    options: ['1.5 : 1', '2.5 : 1', '4.5 : 1', '12 : 1'],
    answer: 2,
    hint: 'النصوص الكبيرة تكفيها 3:1، أما المتن العادي فيتطلب نسبة أعلى.',
    explanation: 'يتطلب النص العادي نسبة تباين لا تقل عن 4.5:1 لضمان وضوحه لمختلف القراء وفي ظروف الإضاءة المتنوعة.',
  },
  {
    id: 'tq9',
    question: 'أي خط عربي يتميز ببنية هندسية قائمة على الزوايا والخطوط المستقيمة ويُكثر استخدامه في الشعارات؟',
    options: ['الرقعة', 'الكوفي', 'الديواني', 'الفارسي'],
    answer: 1,
    hint: 'يشتهر منه فرع المربع والزخرفي المعماري.',
    explanation: 'الخط الكوفي يعتمد على الهندسة والخطوط المستقيمة والزوايا المحسوبة، ما يجعله مثاليا للشعارات والعناوين.',
  },
  {
    id: 'tq10',
    question: 'ما الفرق بين Kerning وLeading؟',
    options: [
      'Kerning يضبط المسافة بين زوج حروف محدد، وLeading يضبط تباعد الأسطر الرأسي',
      'Kerning خاص بالألوان، وLeading خاص بالصور',
      'كلاهما يعني محاذاة الفقرة إلى اليمين',
      'Kerning لتكبير الصفحة، وLeading لتصغير الهامش',
    ],
    answer: 0,
    hint: 'أحدهما أفقي بين حرفين والآخر رأسي بين الأسطر.',
    explanation: 'Kerning يوازن الفراغ البصري بين حرفين متجاورين (مثل A وV)، أما Leading فيتحكم في المسافة الرأسية بين الأسطر.',
  },
] as const;
