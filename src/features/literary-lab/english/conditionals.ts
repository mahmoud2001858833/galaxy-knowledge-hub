/** Pure data and logic for English Conditionals (Types 0–3). No React or @/ imports. */

export type ConditionalType = 'zero' | 'first' | 'second' | 'third';

export interface ConditionalExample {
  id: string;
  ifClause: string;
  mainClause: string;
  reversed: string;
  ar: string;
  note: string;
}

export interface ConditionalInfo {
  id: ConditionalType;
  number: 0 | 1 | 2 | 3;
  shortLabel: string;
  titleAr: string;
  titleEn: string;
  probabilityPct: number;
  probabilityLabelAr: string;
  timeRefAr: string;
  structureIf: string;
  structureMain: string;
  formulas: string[];
  meaningAr: string;
  usagePoints: string[];
  commonMistake: {
    wrong: string;
    right: string;
    whyAr: string;
  };
  examples: ConditionalExample[];
}

export interface ComparisonVariant {
  ifClause: string;
  mainClause: string;
  ar: string;
  nuanceAr: string;
}

export interface ComparisonScenario {
  id: string;
  titleAr: string;
  subtitleAr: string;
  variants: Record<ConditionalType, ComparisonVariant>;
}

export interface ConditionalQuizItem {
  id: string;
  type: ConditionalType;
  promptBefore: string;
  promptAfter: string;
  arHint: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
}

export const CONDITIONAL_ORDER: readonly ConditionalType[] = ['zero', 'first', 'second', 'third'];

export const CONDITIONALS: readonly ConditionalInfo[] = [
  {
    id: 'zero',
    number: 0,
    shortLabel: 'النوع 0',
    titleAr: 'الحالة الصفرية (Zero Conditional)',
    titleEn: 'Zero Conditional',
    probabilityPct: 100,
    probabilityLabelAr: 'حقيقة ثابتة (100%)',
    timeRefAr: 'دائماً (حقائق علمية وعادات)',
    structureIf: 'If + Present Simple',
    structureMain: 'Present Simple',
    formulas: [
      'If + Subject + V1 (s/es), Subject + V1 (s/es)',
      'Subject + V1 (s/es) if + Subject + V1 (s/es)',
    ],
    meaningAr:
      'تُستخدم للتعبير عن الحقائق العلمية والقوانين الطبيعية والنتائج الحتمية التي تحدث دائماً كلما تحقّق الشرط، ويمكن استبدال (if) بـ (when) دون تغيّر المعنى.',
    usagePoints: [
      'الحقائق العلمية والفيزيائية الثابتة (مثل غليان الماء وتجمّده).',
      'القواعد العامة والعادات المتكررة التي تؤدي دائماً للنتيجة نفسها.',
      'التعليمات التلقائية (عندما تضغط على الزر يشتغل الجهاز).',
    ],
    commonMistake: {
      wrong: 'If you will heat ice, it melts.',
      right: 'If you heat ice, it melts.',
      whyAr: 'لا نضع (will) بعد (if). ذوبان الجليد بالحرارة حقيقة ثابتة، لذلك نستخدم المضارع البسيط في الطرفين.',
    },
    examples: [
      {
        id: 'z1',
        ifClause: 'If you heat water to 100°C',
        mainClause: 'it boils.',
        reversed: 'Water boils if you heat it to 100°C.',
        ar: 'إذا سخّنت الماء إلى 100 درجة مئوية، فإنه يغلي.',
        note: 'حقيقة علمية ثابتة تتحقق في كل مرة.',
      },
      {
        id: 'z2',
        ifClause: 'If plants do not get sunlight',
        mainClause: 'they die.',
        reversed: 'Plants die if they do not get sunlight.',
        ar: 'إذا لم تحصل النباتات على ضوء الشمس، فإنها تموت.',
        note: 'قانون حيوي عام بصيغة النفي في فعل الشرط.',
      },
      {
        id: 'z3',
        ifClause: 'If you mix blue and yellow',
        mainClause: 'you get green.',
        reversed: 'You get green if you mix blue and yellow.',
        ar: 'إذا مزجت الأزرق والأصفر، تحصل على اللون الأخضر.',
        note: 'نتيجة ثابتة دائماً لا تتغير.',
      },
      {
        id: 'z4',
        ifClause: 'If it rains in Wadi Rum',
        mainClause: 'the desert sand turns dark.',
        reversed: 'The desert sand turns dark if it rains in Wadi Rum.',
        ar: 'إذا أمطرت السماء في وادي رم، يصبح رمل الصحراء داكناً.',
        note: 'ظاهرة طبيعية متكررة في كل مرة يهطل فيها المطر.',
      },
      {
        id: 'z5',
        ifClause: 'If you press this button',
        mainClause: 'the screen lights up.',
        reversed: 'The screen lights up if you press this button.',
        ar: 'إذا ضغطت على هذا الزر، تضيء الشاشة.',
        note: 'تشغيل آلي مباشر لنتيجة ثابتة.',
      },
      {
        id: 'z6',
        ifClause: 'If I drink coffee late at night',
        mainClause: 'I cannot sleep well.',
        reversed: 'I cannot sleep well if I drink coffee late at night.',
        ar: 'إذا شربت القهوة في وقت متأخر من الليل، لا أستطيع النوم جيداً.',
        note: 'عادة شخصية ثابتة تكرّر النتيجة نفسها.',
      },
    ],
  },
  {
    id: 'first',
    number: 1,
    shortLabel: 'النوع 1',
    titleAr: 'الحالة الأولى (First Conditional)',
    titleEn: 'First Conditional',
    probabilityPct: 75,
    probabilityLabelAr: 'محتمل وممكن مستقبلاً',
    timeRefAr: 'الحاضر والمستقبل',
    structureIf: 'If + Present Simple',
    structureMain: 'will / can / may + V1',
    formulas: [
      'If + Present Simple, Subject + will + base verb',
      'Subject + will + base verb if + Present Simple',
    ],
    meaningAr:
      'تُستخدم للحديث عن مواقف حقيقية وممكنة الحدوث في المستقبل، وتنبّؤات ووعود وتحذيرات مرتبطة بشرط قابل للتحقّق.',
    usagePoints: [
      'الخطط والتوقعات الواقعية في المستقبل القريب أو البعيد.',
      'الوعود والتحذيرات والعروض (إذا ساعدتني سأساعدك).',
      'تذكّر: لا نضع (will) أبداً داخل جملة (If)، بل نستخدم المضارع البسيط.',
    ],
    commonMistake: {
      wrong: 'If it will rain tomorrow, we will stay at home.',
      right: 'If it rains tomorrow, we will stay at home.',
      whyAr: 'جملة الشرط بعد (if) تأخذ المضارع البسيط (rains) وليس (will rain)، حتى لو كان المعنى في المستقبل.',
    },
    examples: [
      {
        id: 'f1',
        ifClause: 'If you study hard for the Tawjihi',
        mainClause: 'you will achieve a high average.',
        reversed: 'You will achieve a high average if you study hard for the Tawjihi.',
        ar: 'إذا درست بجد للتوجيهي، ستحقق معدلاً عالياً.',
        note: 'نتيجة واقعية محتملة مرتبطة بالاجتهاد.',
      },
      {
        id: 'f2',
        ifClause: 'If the bus arrives on time',
        mainClause: 'we will reach Amman before noon.',
        reversed: 'We will reach Amman before noon if the bus arrives on time.',
        ar: 'إذا وصلت الحافلة في موعدها، سنصل إلى عمّان قبل الظهر.',
        note: 'توقّع مستقبلي وارد الحدوث.',
      },
      {
        id: 'f3',
        ifClause: 'If you do not take an umbrella',
        mainClause: 'you will get wet.',
        reversed: 'You will get wet if you do not take an umbrella.',
        ar: 'إذا لم تأخذ مظلة، ستبتلّ.',
        note: 'تحذير مستقبلي واضح.',
      },
      {
        id: 'f4',
        ifClause: 'If Salma finishes her project early',
        mainClause: 'she can join us at the library.',
        reversed: 'Salma can join us at the library if she finishes her project early.',
        ar: 'إذا أنهت سلمى مشروعها باكراً، يمكنها الانضمام إلينا في المكتبة.',
        note: 'استخدام (can) في جواب الشرط للدلالة على الإمكانية.',
      },
      {
        id: 'f5',
        ifClause: 'If we plant more olive trees',
        mainClause: 'the hillside will stay green.',
        reversed: 'The hillside will stay green if we plant more olive trees.',
        ar: 'إذا زرعنا مزيداً من أشجار الزيتون، سيبقى السفح أخضر.',
        note: 'نتيجة مستقبلية ممكنة ومباشرة.',
      },
      {
        id: 'f6',
        ifClause: 'Unless you hurry up',
        mainClause: 'you will miss the school assembly.',
        reversed: 'You will miss the school assembly unless you hurry up.',
        ar: 'ما لم تُسرع، سيفوتك الطابور الصباحي.',
        note: 'الأداة (Unless) تساوي (If ... not) وتُستخدم بنفس قواعد الحالة الأولى.',
      },
    ],
  },
  {
    id: 'second',
    number: 2,
    shortLabel: 'النوع 2',
    titleAr: 'الحالة الثانية (Second Conditional)',
    titleEn: 'Second Conditional',
    probabilityPct: 15,
    probabilityLabelAr: 'تخيّلي أو غير محتمل',
    timeRefAr: 'الحاضر أو المستقبل (افتراضي)',
    structureIf: 'If + Past Simple',
    structureMain: 'would / could + V1',
    formulas: [
      'If + Past Simple (V2), Subject + would + base verb',
      'If I were you, I would + base verb',
    ],
    meaningAr:
      'تُستخدم للتعبير عن مواقف تخيّلية أو غير حقيقية في الحاضر، أو أحداث مستبعدة جداً في المستقبل، كما تُستخدم كثيراً لتقديم النصيحة بصيغة (If I were you).',
    usagePoints: [
      'التخيّل وتمنّي وضع مختلف عن الواقع الحالي (مع أن الفعل ماضٍ في الشكل، فالمعنى للحاضر أو المستقبل).',
      'تقديم النصيحة بأسلوب مهذّب: If I were you, I would...',
      'في اللغة الرسمية نستخدم (were) مع جميع الضمائر بما فيها (I / he / she / it).',
    ],
    commonMistake: {
      wrong: 'If I would have more time, I would learn calligraphy.',
      right: 'If I had more time, I would learn calligraphy.',
      whyAr: 'لا نضع (would) في جملة الشرط بعد (if)؛ نستخدم الماضي البسيط (had) في جملة الشرط و(would + المصدر) في جواب الشرط.',
    },
    examples: [
      {
        id: 's1',
        ifClause: 'If I were you',
        mainClause: 'I would revise the vocabulary every evening.',
        reversed: 'I would revise the vocabulary every evening if I were you.',
        ar: 'لو كنت مكانك، لراجعت المفردات كل مساء.',
        note: 'أشهر صيغة لتقديم النصيحة باستخدام (were) مع (I).',
      },
      {
        id: 's2',
        ifClause: 'If we lived near Aqaba',
        mainClause: 'we would swim in the Red Sea every weekend.',
        reversed: 'We would swim in the Red Sea every weekend if we lived near Aqaba.',
        ar: 'لو كنا نعيش قرب العقبة، لسبحنا في البحر الأحمر كل عطلة نهاية أسبوع.',
        note: 'موقف غير حقيقي في الحاضر (نحن لا نعيش قرب العقبة).',
      },
      {
        id: 's3',
        ifClause: 'If Tariq had a telescope',
        mainClause: 'he could observe the rings of Saturn.',
        reversed: 'Tariq could observe the rings of Saturn if he had a telescope.',
        ar: 'لو كان لدى طارق تلسكوب، لاستطاع رصد حلقات زحل.',
        note: 'استخدام (could) للدلالة على القدرة الافتراضية.',
      },
      {
        id: 's4',
        ifClause: 'If cars ran only on solar energy',
        mainClause: 'cities would have much cleaner air.',
        reversed: 'Cities would have much cleaner air if cars ran only on solar energy.',
        ar: 'لو عملت السيارات بالطاقة الشمسية فقط، لكان هواء المدن أنقى بكثير.',
        note: 'افتراض تخيّلي للحاضر والمستقبل القريب.',
      },
      {
        id: 's5',
        ifClause: 'If she knew his phone number',
        mainClause: 'she would call him right away.',
        reversed: 'She would call him right away if she knew his phone number.',
        ar: 'لو كانت تعرف رقم هاتفه، لاتصلت به فوراً.',
        note: 'الواقع الحالي أنها لا تعرف الرقم.',
      },
      {
        id: 's6',
        ifClause: 'If I won a scholarship abroad',
        mainClause: 'I would study renewable energy engineering.',
        reversed: 'I would study renewable energy engineering if I won a scholarship abroad.',
        ar: 'لو فزت بمنحة دراسية في الخارج، لدرست هندسة الطاقة المتجددة.',
        note: 'حلم مستقبلي غير مؤكد أو بعيد الاحتمال حالياً.',
      },
    ],
  },
  {
    id: 'third',
    number: 3,
    shortLabel: 'النوع 3',
    titleAr: 'الحالة الثالثة (Third Conditional)',
    titleEn: 'Third Conditional',
    probabilityPct: 0,
    probabilityLabelAr: 'ماضٍ مستحيل تغييره (0%)',
    timeRefAr: 'الماضي فقط (ندم أو تخيّل عكس ما حدث)',
    structureIf: 'If + Past Perfect (had + V3)',
    structureMain: 'would have + V3',
    formulas: [
      'If + Subject + had + V3, Subject + would have + V3',
      'Subject + would have + V3 if + Subject + had + V3',
    ],
    meaningAr:
      'تُستخدم للتعبير عن الندم أو تخيّل نتيجة مختلفة لحدث وقع وانتهى في الماضي، فلا يمكن تغيير الشرط ولا نتيجته الآن.',
    usagePoints: [
      'التعبير عن الندم على فعل أو تقصير حدث في الماضي.',
      'تخيل ما كان سيحدث لو سارت الأمور بشكل مختلف سابقاً.',
      'انتبه: في الاختصار (I\'d) قد تعني (I had) في جملة الشرط و(I would) في جواب الشرط!',
    ],
    commonMistake: {
      wrong: 'If I would have known about the meeting, I would have come.',
      right: 'If I had known about the meeting, I would have come.',
      whyAr: 'جملة الشرط في الحالة الثالثة تأخذ الماضي التام (had + V3) دائماً، وتأتي (would have + V3) في جواب الشرط فقط.',
    },
    examples: [
      {
        id: 't1',
        ifClause: 'If I had woken up earlier',
        mainClause: 'I would not have missed the school bus.',
        reversed: 'I would not have missed the school bus if I had woken up earlier.',
        ar: 'لو كنت قد استيقظت أبكر، لما فاتتني حافلة المدرسة.',
        note: 'ندم على ما فات؛ الحدث انتهى في الماضي.',
      },
      {
        id: 't2',
        ifClause: 'If they had checked the map before leaving',
        mainClause: 'they would have found Jerash easily.',
        reversed: 'They would have found Jerash easily if they had checked the map before leaving.',
        ar: 'لو أنهم راجعوا الخريطة قبل المغادرة، لوجدوا طريق جرش بسهولة.',
        note: 'تخيّل عكس ما حدث فعلاً في الرحلة.',
      },
      {
        id: 't3',
        ifClause: 'If Omar had saved his document',
        mainClause: 'he would not have lost his essay.',
        reversed: 'Omar would not have lost his essay if he had saved his document.',
        ar: 'لو حفظ عمر ملفّه، لما فقد مقالته.',
        note: 'الواقع الماضي: لم يحفظ الملف ففقد المقالة.',
      },
      {
        id: 't4',
        ifClause: 'If the team had trained harder',
        mainClause: 'they could have won the championship.',
        reversed: 'The team could have won the championship if they had trained harder.',
        ar: 'لو تدرّب الفريق بجدّ أكبر، لكان بإمكانه الفوز بالبطولة.',
        note: 'استخدام (could have + V3) للتعبير عن فرصة ضائعة في الماضي.',
      },
      {
        id: 't5',
        ifClause: 'If she had told me about her problem',
        mainClause: 'I would have helped her immediately.',
        reversed: 'I would have helped her immediately if she had told me about her problem.',
        ar: 'لو أنها أخبرتني بمشكلتها، لساعدتها فوراً.',
        note: 'عتاب لطيف حول أمر انتهى في الماضي.',
      },
      {
        id: 't6',
        ifClause: 'If we had brought warm jackets to Ajloun',
        mainClause: 'we would have enjoyed the walk much more.',
        reversed: 'We would have enjoyed the walk much more if we had brought warm jackets to Ajloun.',
        ar: 'لو أحضرنا سترات دافئة إلى عجلون، لاستمتعنا بالمشي أكثر بكثير.',
        note: 'نتيجة ماضية متخيّلة تختلف عما وقع.',
      },
    ],
  },
];

export const COMPARISON_SCENARIOS: readonly ComparisonScenario[] = [
  {
    id: 'study',
    titleAr: 'الدراسة والنجاح',
    subtitleAr: 'كيف يتغيّر المعنى والزمن لنفس الفكرة عبر الحالات الأربع',
    variants: {
      zero: {
        ifClause: 'If you study consistently',
        mainClause: 'you understand the lessons better.',
        ar: 'إذا درست بانتظام، تفهم الدروس بشكل أفضل.',
        nuanceAr: 'قاعدة عامة تنطبق دائماً على أي طالب في كل وقت.',
      },
      first: {
        ifClause: 'If you study consistently this month',
        mainClause: 'you will pass the final exam.',
        ar: 'إذا درست بانتظام هذا الشهر، ستنجح في الامتحان النهائي.',
        nuanceAr: 'الامتحان قادم والفرصة متاحة وواقعية الآن.',
      },
      second: {
        ifClause: 'If you studied consistently',
        mainClause: 'you would not feel stressed before exams.',
        ar: 'لو كنت تدرس بانتظام، لما شعرت بالتوتر قبل الامتحانات.',
        nuanceAr: 'تخيّل عكس واقعك الحالي (أنت لا تدرس بانتظام حالياً).',
      },
      third: {
        ifClause: 'If you had studied consistently',
        mainClause: 'you would have passed last week\'s exam.',
        ar: 'لو كنت قد درست بانتظام، لنجحت في امتحان الأسبوع الماضي.',
        nuanceAr: 'الامتحان انتهى في الماضي ولا يمكن تغيير نتيجته الآن.',
      },
    },
  },
  {
    id: 'rain',
    titleAr: 'المطر والرحلة',
    subtitleAr: 'شاهد تغيّر الأزمنة من حقيقة طبيعية إلى ندم في الماضي',
    variants: {
      zero: {
        ifClause: 'If it rains heavily',
        mainClause: 'the streets become slippery.',
        ar: 'إذا هطل المطر بغزارة، تصبح الشوارع زلقة.',
        nuanceAr: 'نتيجة طبيعية ثابتة تحدث في كل مرة يمطر فيها.',
      },
      first: {
        ifClause: 'If it rains tomorrow',
        mainClause: 'we will postpone the trip to Petra.',
        ar: 'إذا أمطرت غداً، سنؤجّل الرحلة إلى البتراء.',
        nuanceAr: 'خطة مستقبلية واقعية تعتمد على طقس الغد.',
      },
      second: {
        ifClause: 'If it rained in July here',
        mainClause: 'everyone would be surprised.',
        ar: 'لو أمطرت هنا في شهر تموز، لتفاجأ الجميع.',
        nuanceAr: 'أمر نادر وتخيّلي غير متوقع في الصيف.',
      },
      third: {
        ifClause: 'If it had not rained yesterday',
        mainClause: 'we would have visited the Roman Theatre.',
        ar: 'لولا أنها أمطرت أمس، لزرنا المدرّج الروماني.',
        nuanceAr: 'لقد أمطرت أمس فعلاً فأُلغيت الزيارة (حدث ماضٍ انتهى).',
      },
    },
  },
  {
    id: 'saving',
    titleAr: 'توفير المال وشراء حاسوب',
    subtitleAr: 'نفس الهدف المالي بين العادة، الخطة، الحلم، والماضي',
    variants: {
      zero: {
        ifClause: 'If people save a little every month',
        mainClause: 'their savings grow steadily.',
        ar: 'إذا وفّر الناس قليلاً كل شهر، تنمو مدّخراتهم بثبات.',
        nuanceAr: 'حقيقة مالية عامة تتحقق دائماً.',
      },
      first: {
        ifClause: 'If Zaid saves 20 dinars every week',
        mainClause: 'he will buy a new laptop by autumn.',
        ar: 'إذا وفّر زيد 20 ديناراً كل أسبوع، سيشتري حاسوباً جديداً بحلول الخريف.',
        nuanceAr: 'هدف عملي ممكن التحقّق في المستقبل.',
      },
      second: {
        ifClause: 'If Zaid had enough money right now',
        mainClause: 'he would buy a new laptop today.',
        ar: 'لو كان لدى زيد مال كافٍ الآن، لاشترى حاسوباً جديداً اليوم.',
        nuanceAr: 'أمنية تخيّلية خلافاً لوضعه الحالي.',
      },
      third: {
        ifClause: 'If Zaid had saved his allowance last year',
        mainClause: 'he would have bought the laptop during the sale.',
        ar: 'لو كان زيد قد وفّر مصروفه العام الماضي، لاشترى الحاسوب وقت التخفيضات.',
        nuanceAr: 'فرصة ماضية فاتت وانتهت.',
      },
    },
  },
];

export const CONDITIONAL_QUIZ: readonly ConditionalQuizItem[] = [
  {
    id: 'q1',
    type: 'zero',
    promptBefore: 'If you freeze water, it',
    promptAfter: 'into ice.',
    arHint: 'حقيقة علمية ثابتة (النوع 0)',
    options: ['turns', 'will turn', 'would turn', 'turned'],
    correctIndex: 0,
    explanationAr: 'تجمّد الماء حقيقة علمية دائمة (الحالة الصفرية)، لذا نستخدم المضارع البسيط (turns) مع الفاعل المفرد (it).',
  },
  {
    id: 'q2',
    type: 'first',
    promptBefore: 'If it',
    promptAfter: 'sunny on Friday, we will go hiking in Dibeen.',
    arHint: 'خطة ممكنة في المستقبل القريب (النوع 1)',
    options: ['will be', 'is', 'was', 'had been'],
    correctIndex: 1,
    explanationAr: 'في الحالة الأولى نستخدم المضارع البسيط (is) في جملة الشرط بعد (if)، ولا نستخدم (will) داخل جملة الشرط أبداً.',
  },
  {
    id: 'q3',
    type: 'second',
    promptBefore: 'If I',
    promptAfter: 'you, I would apologise to my friend.',
    arHint: 'تقديم نصيحة في موقف افتراضي (النوع 2)',
    options: ['am', 'will be', 'were', 'had been'],
    correctIndex: 2,
    explanationAr: 'في الحالة الثانية نستخدم الماضي البسيط، والصيغة الفصيحة للنصيحة هي (If I were you) مع (would + المصدر) في جواب الشرط.',
  },
  {
    id: 'q4',
    type: 'third',
    promptBefore: 'If she had left earlier, she',
    promptAfter: 'the train.',
    arHint: 'تخيّل عكس ما حدث في الماضي (النوع 3)',
    options: ['would catch', 'will have caught', 'caught', 'would have caught'],
    correctIndex: 3,
    explanationAr: 'جملة الشرط في الماضي التام (had left)، فجواب الشرط في الحالة الثالثة يجب أن يكون (would have + V3) أي (would have caught).',
  },
  {
    id: 'q5',
    type: 'first',
    promptBefore: 'You will not improve your English unless you',
    promptAfter: 'regularly.',
    arHint: 'استخدام أداة الشرط (unless = if not)',
    options: ['practise', 'practised', 'will practise', 'had practised'],
    correctIndex: 0,
    explanationAr: 'جواب الشرط يحتوي على (will not improve)؛ إذن الجملة في الحالة الأولى وبعد (unless) يأتي مضارع بسيط مثبت (practise).',
  },
  {
    id: 'q6',
    type: 'second',
    promptBefore: 'What would you do if you',
    promptAfter: 'a wallet full of money in the street?',
    arHint: 'سؤال عن موقف تخيّلي في الحاضر (النوع 2)',
    options: ['find', 'found', 'will find', 'had found'],
    correctIndex: 1,
    explanationAr: 'وجود (would you do) في جواب الشرط يدل على الحالة الثانية، لذلك نضع الماضي البسيط (found) في جملة الشرط.',
  },
  {
    id: 'q7',
    type: 'third',
    promptBefore: 'We would have visited our grandparents if the road',
    promptAfter: 'closed because of snow.',
    arHint: 'سبب منع الزيارة في الماضي (النوع 3)',
    options: ['was not', 'would not be', 'had not been', 'is not'],
    correctIndex: 2,
    explanationAr: 'جواب الشرط (would have visited) يدل على الحالة الثالثة، فتكون جملة الشرط في الماضي التام المنفي (had not been).',
  },
  {
    id: 'q8',
    type: 'zero',
    promptBefore: 'Metal expands if you',
    promptAfter: 'it.',
    arHint: 'قانون فيزيائي ثابت مع عكس ترتيب الجملتين (النوع 0)',
    options: ['heated', 'will heat', 'would heat', 'heat'],
    correctIndex: 3,
    explanationAr: 'تمدّد المعادن بالحرارة حقيقة علمية (الحالة الصفرية)، فنستخدم المضارع البسيط (heat) حتى عندما تأتي جملة (if) في النهاية.',
  },
  {
    id: 'q9',
    type: 'second',
    promptBefore: 'If Nabil spoke French fluently, he',
    promptAfter: 'apply for that job.',
    arHint: 'نتيجة افتراضية في الحاضر (النوع 2)',
    options: ['could', 'will', 'had', 'can'],
    correctIndex: 0,
    explanationAr: 'الفعل (spoke) ماضٍ بسيط في جملة الشرط (الحالة الثانية)، لذا نستخدم (could) أو (would) + المصدر في جواب الشرط.',
  },
  {
    id: 'q10',
    type: 'third',
    promptBefore: 'If they',
    promptAfter: 'the instructions carefully, they would not have broken the device.',
    arHint: 'تخيّل عكس خطأ وقع في الماضي (النوع 3)',
    options: ['read (present)', 'had read', 'would read', 'have read'],
    correctIndex: 1,
    explanationAr: 'وجود (would not have broken) يدل على الحالة الثالثة، فتحتاج جملة الشرط إلى الماضي التام (had read).',
  },
];

export function getConditionalById(id: ConditionalType): ConditionalInfo {
  return CONDITIONALS.find((c) => c.id === id) ?? CONDITIONALS[0];
}

export function formatConditionalSentence(ex: ConditionalExample, ifFirst: boolean): string {
  return ifFirst ? `${ex.ifClause}, ${ex.mainClause}` : ex.reversed;
}

export function scoreConditionalQuiz(
  answers: Record<string, number>,
  items: readonly ConditionalQuizItem[] = CONDITIONAL_QUIZ,
): { correct: number; answered: number; total: number } {
  let correct = 0;
  let answered = 0;
  for (const item of items) {
    const pick = answers[item.id];
    if (typeof pick === 'number') {
      answered += 1;
      if (pick === item.correctIndex) correct += 1;
    }
  }
  return { correct, answered, total: items.length };
}
