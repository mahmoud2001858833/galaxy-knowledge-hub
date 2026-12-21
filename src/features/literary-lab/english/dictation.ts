/**
 * Pure dictation sentence bank (54 sentences across 3 levels) and LCS word-by-word diff engine.
 * No React imports, no @/ imports.
 */

export type DictationLevel = 'beginner' | 'intermediate' | 'advanced';

export interface DictationSentence {
  id: string;
  level: DictationLevel;
  text: string;
  ar: string;
  focusAr: string;
}

export interface LevelInfo {
  id: DictationLevel;
  label: string;
  grades: string;
  descriptionAr: string;
}

export const DICTATION_LEVELS: readonly LevelInfo[] = [
  {
    id: 'beginner',
    label: 'مبتدئ',
    grades: 'الصف 5–7',
    descriptionAr: 'جمل قصيرة وواضحة من الحياة المدرسية واليومية',
  },
  {
    id: 'intermediate',
    label: 'متوسط',
    grades: 'الصف 8–10',
    descriptionAr: 'جمل متوسطة الطول بأزمنة متنوعة ومفردات أوسع',
  },
  {
    id: 'advanced',
    label: 'متقدم',
    grades: 'الصف 11–12',
    descriptionAr: 'جمل أكاديمية ومركّبة مناسبة للمرحلة الثانوية والتوجيهي',
  },
];

type RawSentence = [text: string, ar: string, focusAr: string];

const RAW_SENTENCES: Record<DictationLevel, RawSentence[]> = {
  beginner: [
    ['The sun rises in the east every morning.', 'تشرق الشمس من الشرق كل صباح.', 'المضارع البسيط والحقائق'],
    ['My sister reads a short story before bed.', 'تقرأ أختي قصة قصيرة قبل النوم.', 'إضافة s مع المفرد الغائب'],
    ['We play football in the school yard.', 'نلعب كرة القدم في ساحة المدرسة.', 'حروف الجر للمكان'],
    ['Please open your notebook and write the date.', 'افتح دفترك من فضلك واكتب التاريخ.', 'جمل الأمر المهذبة'],
    ['There are twelve months in a year.', 'يوجد اثنا عشر شهراً في السنة.', 'تركيب There are'],
    ['Our teacher speaks English clearly in class.', 'يتحدث معلمنا الإنجليزية بوضوح في الصف.', 'ظروف الحال البسيطة'],
    ['I drink a glass of water after lunch.', 'أشرب كوباً من الماء بعد الغداء.', 'الروتين اليومي'],
    ['The green bus stops near the main gate.', 'تتوقف الحافلة الخضراء قرب البوابة الرئيسية.', 'الصفات قبل الأسماء'],
    ['She has two brothers and one younger sister.', 'لديها أخوان وأخت واحدة أصغر منها.', 'استخدام has للملكية'],
    ['Birds build their nests in tall trees.', 'تبني الطيور أعشاشها في الأشجار العالية.', 'ضمائر الملكية والجمع'],
    ['We visited our grandparents last Friday afternoon.', 'زرنا أجدادنا عصر يوم الجمعة الماضي.', 'الماضي البسيط'],
    ['The weather is cool and windy today.', 'الطقس لطيف وعاصف اليوم.', 'وصف الطقس'],
    ['Put the sharp scissors back in the drawer.', 'أعد المقص الحاد إلى الدرج.', 'مفردات المنزل'],
    ['My favorite subject at school is science.', 'مادتي المفضلة في المدرسة هي العلوم.', 'التعبير عن التفضيل'],
    ['Fresh bread smells wonderful in the morning.', 'رائحة الخبز الطازج رائعة في الصباح.', 'أفعال الحواس'],
    ['He always checks his homework before dinner.', 'يتفقد واجبه المنزلي دائماً قبل العشاء.', 'ظروف التكرار'],
    ['The library is quiet on Tuesday mornings.', 'تكون المكتبة هادئة في صباحات الثلاثاء.', 'أيام الأسبوع'],
    ['Thank you for helping me carry these books.', 'شكراً لمساعدتي في حمل هذه الكتب.', 'أساليب الشكر واللطف'],
  ],
  intermediate: [
    ['Students should organize their study schedule before the final exams.', 'ينبغي للطلبة تنظيم جدول دراستهم قبل الامتحانات النهائية.', 'الأفعال الناقصة والنصيحة'],
    ['While we were walking to school, it suddenly began to rain.', 'بينما كنا نمشي إلى المدرسة، بدأ المطر يهطل فجأة.', 'الماضي المستمر مع البسيط'],
    ['Jordan is famous for its ancient cities and warm hospitality.', 'يشتهر الأردن بمدنه العريقة وكرم ضيافته.', 'الصفات المركبة والسياحة'],
    ['If you practice reading aloud, your pronunciation will improve quickly.', 'إذا تدرّبت على القراءة بصوت عالٍ فسيتحسن نطقك سريعاً.', 'الجملة الشرطية الأولى'],
    ['The scientist recorded every temperature change during the chemistry experiment.', 'سجّل العالم كل تغيّر في درجة الحرارة أثناء تجربة الكيمياء.', 'مفردات المختبر العلمي'],
    ['Neither the bus nor the train arrived on time yesterday.', 'لم تصل الحافلة ولا القطار في الموعد بالأمس.', 'الربط بـ neither ... nor'],
    ['Volunteers planted hundreds of olive trees along the hillside.', 'زرع المتطوعون مئات من أشجار الزيتون على امتداد سفح التل.', 'العمل التطوعي والبيئة'],
    ['Can you explain how solar panels convert sunlight into electricity?', 'هل يمكنك شرح كيف تحوّل الألواح الشمسية ضوء الشمس إلى كهرباء؟', 'صياغة السؤال والطاقة'],
    ['She has studied French for three years at the cultural center.', 'درست الفرنسية لمدة ثلاث سنوات في المركز الثقافي.', 'المضارع التام مع for'],
    ['Drinking enough water keeps your mind alert throughout the afternoon.', 'شرب كمية كافية من الماء يبقي ذهنك منتبهاً طوال فترة العصر.', 'المصدر الصريح فاعلاً (Gerund)'],
    ['The bridge was built across the valley over fifty years ago.', 'بُني الجسر عبر الوادي قبل أكثر من خمسين عاماً.', 'المبني للمجهول في الماضي'],
    ['Although the mountain trail was steep, everyone reached the summit safely.', 'رغم أن الممر الجبلي كان شديد الانحدار، وصل الجميع إلى القمة بأمان.', 'أدوات الاستدراك (Although)'],
    ['Our school team won first prize in the regional robotics competition.', 'فاز فريق مدرستنا بالجائزة الأولى في مسابقة الروبوتات الإقليمية.', 'الأنشطة والمسابقات'],
    ['Remember to back up your important files before updating the computer.', 'تذكّر حفظ نسخة احتياطية من ملفاتك المهمة قبل تحديث الحاسوب.', 'مفردات التقنية'],
    ['The museum guide described how craftsmen carved stone without modern tools.', 'شرح دليل المتحف كيف نحت الحرفيون الحجر دون أدوات حديثة.', 'الكلام غير المباشر والتاريخ'],
    ['Traveling by public transport reduces traffic congestion and air pollution.', 'التنقل بالمواصلات العامة يقلل من ازدحام المرور وتلوث الهواء.', 'القضايا البيئية'],
    ['He asked whether the library stayed open during the winter holiday.', 'سأل عما إذا كانت المكتبة تبقى مفتوحة خلال عطلة الشتاء.', 'الأسئلة المنقولة'],
    ['A balanced meal provides steady energy instead of a brief sugar rush.', 'توفر الوجبة المتوازنة طاقة مستقرة بدلاً من دفعة سكر مؤقتة.', 'التغذية والمقارنة'],
  ],
  advanced: [
    ['Renewable energy projects have significantly lowered carbon emissions across several regions.', 'خفضت مشاريع الطاقة المتجددة انبعاثات الكربون بشكل ملموس في عدة مناطق.', 'المضارع التام والمفردات الأكاديمية'],
    ['Had the engineers tested the bridge earlier, they would have prevented the delay.', 'لو اختبر المهندسون الجسر مبكراً لمنعوا التأخير.', 'الشرطية الثالثة المقلوبة'],
    ['Critical thinking enables students to evaluate sources rather than accept claims blindly.', 'يمكّن التفكير الناقد الطلبة من تقييم المصادر بدلاً من قبول الادعاءات عشوائياً.', 'المهارات الأكاديمية'],
    ['Preserving traditional architecture requires both skilled artisans and sustainable funding.', 'يتطلب الحفاظ على العمارة التقليدية حرفيين مهرة وتمويلاً مستداماً معاً.', 'التركيب المزدوج both ... and'],
    ['Scientists discovered that coastal ecosystems recover faster when fishing zones are protected.', 'اكتشف العلماء أن النظم البيئية الساحلية تتعافى أسرع عند حماية مناطق الصيد.', 'الجمل الفرعية العلمية'],
    ['Despite facing severe water scarcity, local farmers adopted efficient drip irrigation systems.', 'رغم مواجهة شحّ شديد في المياه، اعتمد المزارعون المحليون أنظمة ريّ بالتنقيط فعّالة.', 'الاستدراك مع Despite'],
    ['Not only did the students design a prototype, but they also presented a clear budget.', 'لم يصمّم الطلبة نموذجاً أولياً فحسب، بل قدّموا أيضاً ميزانية واضحة.', 'التقديم والتأخير (Inversion)'],
    ['Clear communication prevents misunderstandings when international teams collaborate remotely.', 'يمنع التواصل الواضح سوء الفهم عندما تتعاون الفرق الدولية عن بُعد.', 'بيئة العمل الحديثة'],
    ['Archaeologists carefully documented the inscriptions before the wind could erode the sandstone.', 'وثّق علماء الآثار النقوش بعناية قبل أن تعرّي الرياح الحجر الرملي.', 'مفردات الآثار والتاريخ'],
    ['The report emphasized that early literacy programs yield lasting economic and social benefits.', 'أكّد التقرير أن برامج القراءة المبكرة تحقق فوائد اقتصادية واجتماعية دائمة.', 'لغة التقارير الرسمية'],
    ['Unless communities invest in public transit, urban traffic will continue to worsen.', 'ما لم تستثمر المجتمعات في النقل العام، فسيستمر ازدحام المدن بالتفاقم.', 'الشرط باستخدام Unless'],
    ['Every participant received constructive feedback intended to refine their research methodology.', 'تلقّى كل مشارك تغذية راجعة بنّاءة تهدف إلى تحسين منهجية بحثه.', 'اسم المفعول والبحث العلمي'],
    ['Accurate translation demands sensitivity to cultural nuances as well as grammatical precision.', 'تتطلب الترجمة الدقيقة حساسية للفروق الثقافية إلى جانب الدقة النحوية.', 'التعبير بالربط as well as'],
    ['Medical researchers are investigating how sleep quality influences memory consolidation in teenagers.', 'يبحث مختصو الطب في كيفية تأثير جودة النوم على تثبيت الذاكرة لدى اليافعين.', 'المضارع المستمر والطب'],
    ['The exhibition showcased manuscripts that had been painstakingly restored over several decades.', 'عرض المعرض مخطوطات رُمّمت بدقة متناهية على مدى عدة عقود.', 'الماضي التام المبني للمجهول'],
    ['Responsible citizens verify digital news before sharing dramatic headlines on social platforms.', 'يتحقق المواطنون المسؤولون من الأخبار الرقمية قبل مشاركة العناوين المثيرة على المنصات.', 'الثقافة الرقمية'],
    ['By comparing historical climate records, researchers can distinguish natural cycles from recent trends.', 'بمقارنة سجلات المناخ التاريخية، يستطيع الباحثون التمييز بين الدورات الطبيعية والاتجاهات الحديثة.', 'التحليل العلمي'],
    ['Consistent daily practice often outweighs rare bursts of intense study before an examination.', 'غالباً ما يتفوّق التدريب اليومي المستمر على فترات الدراسة المكثفة النادرة قبل الامتحان.', 'أسلوب المقارنة والمثابرة'],
  ],
};

export const DICTATION_SENTENCES: readonly DictationSentence[] = (
  ['beginner', 'intermediate', 'advanced'] as const
).flatMap((level) =>
  RAW_SENTENCES[level].map(([text, ar, focusAr], idx) => ({
    id: `${level}-${idx + 1}`,
    level,
    text,
    ar,
    focusAr,
  })),
);

export function getSentencesForLevel(level: DictationLevel): DictationSentence[] {
  return DICTATION_SENTENCES.filter((s) => s.level === level);
}

/** Normalizes a word by lowercasing and removing all punctuation/non-alphanumeric characters. */
export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9]/g, '');
}

interface WordToken {
  raw: string;
  norm: string;
}

export function tokenizeWords(text: string): WordToken[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  const out: WordToken[] = [];
  for (const raw of parts) {
    const norm = normalizeWord(raw);
    if (norm.length > 0) {
      out.push({ raw, norm });
    }
  }
  return out;
}

export type DiffStatus = 'correct' | 'wrong' | 'missing' | 'extra';

export interface DiffToken {
  status: DiffStatus;
  expected?: string;
  actual?: string;
}

export interface DiffResult {
  tokens: DiffToken[];
  matched: number;
  totalExpected: number;
  totalActual: number;
  accuracy: number; // 0..100
  isPerfect: boolean;
}

/**
 * Word-by-word diff ignoring case and punctuation using LCS alignment.
 * Substitutions between matched anchors are paired as 'wrong'; leftover expected words are 'missing';
 * leftover typed words are 'extra'.
 */
export function diffDictation(expectedText: string, actualText: string): DiffResult {
  const exp = tokenizeWords(expectedText);
  const act = tokenizeWords(actualText);
  const m = exp.length;
  const n = act.length;

  // Build LCS table
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (exp[i].norm === act[j].norm) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  // Extract LCS anchor pairs (ei, aj)
  const anchors: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (exp[i].norm === act[j].norm) {
      anchors.push([i, j]);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }

  const tokens: DiffToken[] = [];
  const emitGap = (eStart: number, eEnd: number, aStart: number, aEnd: number) => {
    const eSlice = exp.slice(eStart, eEnd);
    const aSlice = act.slice(aStart, aEnd);
    const paired = Math.min(eSlice.length, aSlice.length);

    for (let k = 0; k < paired; k++) {
      tokens.push({
        status: 'wrong',
        expected: eSlice[k].raw,
        actual: aSlice[k].raw,
      });
    }
    for (let k = paired; k < eSlice.length; k++) {
      tokens.push({ status: 'missing', expected: eSlice[k].raw });
    }
    for (let k = paired; k < aSlice.length; k++) {
      tokens.push({ status: 'extra', actual: aSlice[k].raw });
    }
  };

  let prevE = 0;
  let prevA = 0;
  for (const [ei, aj] of anchors) {
    emitGap(prevE, ei, prevA, aj);
    tokens.push({
      status: 'correct',
      expected: exp[ei].raw,
      actual: act[aj].raw,
    });
    prevE = ei + 1;
    prevA = aj + 1;
  }
  emitGap(prevE, m, prevA, n);

  const matched = anchors.length;
  const denom = Math.max(m, n);
  const accuracy = denom === 0 ? 100 : Math.round((matched / denom) * 100);
  const isPerfect = m > 0 && matched === m && n === m;

  return {
    tokens,
    matched,
    totalExpected: m,
    totalActual: n,
    accuracy,
    isPerfect,
  };
}

export function shuffleSentences<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let idx = copy.length - 1; idx > 0; idx--) {
    const swapIdx = Math.floor(rng() * (idx + 1));
    const tmp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = tmp;
  }
  return copy;
}
