/** Pure data and logic for English Sentence Builder (3 levels, 16 sentences each = 48 total). No React or @/ imports. */

export type BuilderLevel = 'beginner' | 'intermediate' | 'advanced';

export interface SentenceItem {
  id: string;
  level: BuilderLevel;
  tokens: string[];
  punctuation: '.' | '?' | '!';
  validOrders: string[][];
  arMeaning: string;
  ruleTitleAr: string;
  ruleExplanationAr: string;
  formula: string;
}

export interface LevelMeta {
  id: BuilderLevel;
  labelAr: string;
  gradesAr: string;
  defaultFormulas: string[];
  defaultNoteAr: string;
}

export const BUILDER_LEVELS: readonly LevelMeta[] = [
  {
    id: 'beginner',
    labelAr: 'المستوى المبتدئ',
    gradesAr: 'الصف 5–6',
    defaultFormulas: [
      'Subject + Verb + Object',
      'Subject + be + Adjective / Noun',
      'Do / Does + Subject + base verb ... ?',
    ],
    defaultNoteAr: 'تبدأ الجملة الإنجليزية الخبرية بالفاعل ثم الفعل ثم المفعول به، وتأتي الصفة دائماً قبل الاسم الذي تصفه.',
  },
  {
    id: 'intermediate',
    labelAr: 'المستوى المتوسط',
    gradesAr: 'الصف 7–9',
    defaultFormulas: [
      'Subject + Verb + Object + Manner + Place + Time',
      'Wh-word + Auxiliary + Subject + Main Verb ... ?',
      'Clause 1 + because / when / although + Clause 2',
    ],
    defaultNoteAr: 'عند وجود ظروف متعددة نرتبها غالباً: الكيفية ثم المكان ثم الزمان، ويمكن تقديم ظرف الزمان أحياناً في أول الجملة.',
  },
  {
    id: 'advanced',
    labelAr: 'المستوى المتقدم',
    gradesAr: 'الصف 10–12',
    defaultFormulas: [
      'Object + be + V3 (+ by Agent)',
      'If + Condition Clause, Main Clause',
      'Reporting Verb + Wh-word + Subject + Verb',
    ],
    defaultNoteAr: 'في الجمل المركّبة والأسئلة المنقولة والمبني للمجهول يظل الفاعل قبل الفعل، مع مراعاة ترتيب الصفات والروابط والقلب التأكيدي.',
  },
];

export const SENTENCE_ITEMS: readonly SentenceItem[] = [
  // ===================== BEGINNER (16) =====================
  {
    id: 'b01',
    level: 'beginner',
    tokens: ['Sami', 'reads', 'a', 'book', 'every', 'night'],
    punctuation: '.',
    validOrders: [
      ['Sami', 'reads', 'a', 'book', 'every', 'night'],
      ['every', 'night', 'Sami', 'reads', 'a', 'book'],
    ],
    arMeaning: 'يقرأ سامي كتاباً كل ليلة.',
    ruleTitleAr: 'الفاعل + الفعل + المفعول به + الزمان',
    ruleExplanationAr:
      'الترتيب الأساسي في الإنجليزية هو الفاعل (Sami) ثم الفعل (reads) ثم المفعول به (a book)، ويأتي ظرف الزمان (every night) عادةً في النهاية أو في بداية الجملة للتأكيد.',
    formula: 'Subject + Verb + Object + Time',
  },
  {
    id: 'b02',
    level: 'beginner',
    tokens: ['my', 'sister', 'has', 'a', 'new', 'bicycle'],
    punctuation: '.',
    validOrders: [['my', 'sister', 'has', 'a', 'new', 'bicycle']],
    arMeaning: 'تمتلك أختي دراجة جديدة.',
    ruleTitleAr: 'الصفة تأتي قبل الاسم',
    ruleExplanationAr:
      'على عكس اللغة العربية، توضع الصفة (new) قبل الاسم الموصوف (bicycle) بعد أداة النكرة (a).',
    formula: 'Subject + Verb + a + Adjective + Noun',
  },
  {
    id: 'b03',
    level: 'beginner',
    tokens: ['there', 'are', 'five', 'trees', 'in', 'our', 'garden'],
    punctuation: '.',
    validOrders: [
      ['there', 'are', 'five', 'trees', 'in', 'our', 'garden'],
      ['in', 'our', 'garden', 'there', 'are', 'five', 'trees'],
    ],
    arMeaning: 'توجد خمس شجرات في حديقتنا.',
    ruleTitleAr: 'صيغة الوجود للجمع (There are)',
    ruleExplanationAr:
      'نستخدم (There are) قبل الاسم الجمع المعدود (five trees)، ثم نذكر المكان (in our garden) في النهاية أو البداية.',
    formula: 'There are + Plural Noun + Place',
  },
  {
    id: 'b04',
    level: 'beginner',
    tokens: ['we', 'always', 'drink', 'mint', 'tea', 'after', 'lunch'],
    punctuation: '.',
    validOrders: [
      ['we', 'always', 'drink', 'mint', 'tea', 'after', 'lunch'],
      ['after', 'lunch', 'we', 'always', 'drink', 'mint', 'tea'],
    ],
    arMeaning: 'نحن نشرب شاي النعناع دائماً بعد الغداء.',
    ruleTitleAr: 'موقع ظرف التكرار (always)',
    ruleExplanationAr:
      'يأتي ظرف التكرار (always) قبل الفعل الرئيسي (drink)، ويسبق الاسم المضاف (mint) الاسم الأساسي (tea).',
    formula: 'Subject + Frequency Adverb + Main Verb + Object',
  },
  {
    id: 'b05',
    level: 'beginner',
    tokens: ['do', 'you', 'like', 'playing', 'football'],
    punctuation: '?',
    validOrders: [['do', 'you', 'like', 'playing', 'football']],
    arMeaning: 'هل تحب لعب كرة القدم؟',
    ruleTitleAr: 'سؤال نعم/لا في المضارع البسيط',
    ruleExplanationAr:
      'في السؤال نضع الفعل المساعد (Do) قبل الفاعل (you)، يليه الفعل المجرد (like) ثم المصدر بـ (-ing).',
    formula: 'Do + Subject + base verb + V-ing + Object?',
  },
  {
    id: 'b06',
    level: 'beginner',
    tokens: ['she', 'is', 'never', 'late', 'for', 'school'],
    punctuation: '.',
    validOrders: [['she', 'is', 'never', 'late', 'for', 'school']],
    arMeaning: 'هي لا تتأخر أبداً عن المدرسة.',
    ruleTitleAr: 'ظرف التكرار بعد فعل الكينونة (be)',
    ruleExplanationAr:
      'بينما يسبق ظرف التكرار الأفعال العادية، فإنه يأتي بعد فعل الكينونة (am / is / are)، فنقول (is never) وليس (never is).',
    formula: 'Subject + be + Frequency Adverb + Adjective',
  },
  {
    id: 'b07',
    level: 'beginner',
    tokens: ['Omar', 'does', 'not', 'watch', 'television', 'in', 'the', 'morning'],
    punctuation: '.',
    validOrders: [
      ['Omar', 'does', 'not', 'watch', 'television', 'in', 'the', 'morning'],
      ['in', 'the', 'morning', 'Omar', 'does', 'not', 'watch', 'television'],
    ],
    arMeaning: 'عمر لا يشاهد التلفاز في الصباح.',
    ruleTitleAr: 'النفي في المضارع البسيط مع المفرد الغائب',
    ruleExplanationAr:
      'مع الفاعل المفرد (Omar) ننفي بـ (does not) متبوعاً بالفعل المجرد (watch) دون إضافة (es).',
    formula: 'Subject + does not + base verb + Object + Time',
  },
  {
    id: 'b08',
    level: 'beginner',
    tokens: ['can', 'you', 'help', 'me', 'with', 'this', 'exercise'],
    punctuation: '?',
    validOrders: [['can', 'you', 'help', 'me', 'with', 'this', 'exercise']],
    arMeaning: 'هل يمكنك مساعدتي في هذا التمرين؟',
    ruleTitleAr: 'السؤال بالفعل الناقص (Can)',
    ruleExplanationAr:
      'نبدأ السؤال بالفعل الناقص (Can) ثم الفاعل (you) ثم الفعل المجرد (help) متبوعاً بضمير المفعول (me).',
    formula: 'Can + Subject + base verb + Object ... ?',
  },
  {
    id: 'b09',
    level: 'beginner',
    tokens: ['the', 'children', 'are', 'drawing', 'colourful', 'birds'],
    punctuation: '.',
    validOrders: [['the', 'children', 'are', 'drawing', 'colourful', 'birds']],
    arMeaning: 'الأطفال يرسمون طيوراً ملوّنة.',
    ruleTitleAr: 'المضارع المستمر مع صفة قبل الاسم',
    ruleExplanationAr:
      'يتكون المضارع المستمر من (are + V-ing) للفاعل الجمع (the children)، وتسبق الصفة (colourful) الاسم (birds).',
    formula: 'Subject + am/is/are + V-ing + Adjective + Noun',
  },
  {
    id: 'b10',
    level: 'beginner',
    tokens: ['yesterday', 'we', 'visited', 'our', 'grandparents'],
    punctuation: '.',
    validOrders: [
      ['yesterday', 'we', 'visited', 'our', 'grandparents'],
      ['we', 'visited', 'our', 'grandparents', 'yesterday'],
    ],
    arMeaning: 'زرنا جدّينا يوم أمس.',
    ruleTitleAr: 'الماضي البسيط وموقع ظرف الزمان',
    ruleExplanationAr:
      'ظرف الزمان (yesterday) يقبل الموقعين: في نهاية الجملة (الأكثر شيوعاً) أو في بدايتها لإبراز الوقت.',
    formula: 'Subject + V2 + Object + Time  |  Time + Subject + V2 + Object',
  },
  {
    id: 'b11',
    level: 'beginner',
    tokens: ['is', 'Amman', 'the', 'capital', 'of', 'Jordan'],
    punctuation: '?',
    validOrders: [['is', 'Amman', 'the', 'capital', 'of', 'Jordan']],
    arMeaning: 'هل عمّان عاصمة الأردن؟',
    ruleTitleAr: 'السؤال بفعل الكينونة (Is)',
    ruleExplanationAr:
      'عند تكوين سؤال بفعل الكينونة (is) نقلب موضعه ليأتي قبل الفاعل (Amman) دون الحاجة إلى (Do/Does).',
    formula: 'Is / Are + Subject + Complement?',
  },
  {
    id: 'b12',
    level: 'beginner',
    tokens: ['I', 'usually', 'walk', 'to', 'the', 'library', 'on', 'Saturdays'],
    punctuation: '.',
    validOrders: [
      ['I', 'usually', 'walk', 'to', 'the', 'library', 'on', 'Saturdays'],
      ['on', 'Saturdays', 'I', 'usually', 'walk', 'to', 'the', 'library'],
      ['usually', 'I', 'walk', 'to', 'the', 'library', 'on', 'Saturdays'],
    ],
    arMeaning: 'عادةً ما أمشي إلى المكتبة أيام السبت.',
    ruleTitleAr: 'المكان قبل الزمان مع ظرف التكرار',
    ruleExplanationAr:
      'تأتي الوجهة المكانية (to the library) قبل الزمان (on Saturdays)، ويمكن وضع (usually) قبل الفعل أو في أول الجملة.',
    formula: 'Subject + Adverb + Verb + Place + Time',
  },
  {
    id: 'b13',
    level: 'beginner',
    tokens: ['our', 'Arabic', 'teacher', 'writes', 'clearly', 'on', 'the', 'board'],
    punctuation: '.',
    validOrders: [
      ['our', 'Arabic', 'teacher', 'writes', 'clearly', 'on', 'the', 'board'],
      ['our', 'Arabic', 'teacher', 'clearly', 'writes', 'on', 'the', 'board'],
    ],
    arMeaning: 'يكتب معلّم اللغة العربية بوضوح على السبورة.',
    ruleTitleAr: 'ظرف الكيفية قبل المكان',
    ruleExplanationAr:
      'ظرف الكيفية (clearly) يأتي بعد الفعل وقبل المكان (on the board) وفق قاعدة: الكيفية ثم المكان.',
    formula: 'Subject + Verb + Manner + Place',
  },
  {
    id: 'b14',
    level: 'beginner',
    tokens: ['there', 'is', 'cold', 'water', 'in', 'the', 'blue', 'bottle'],
    punctuation: '.',
    validOrders: [
      ['there', 'is', 'cold', 'water', 'in', 'the', 'blue', 'bottle'],
      ['in', 'the', 'blue', 'bottle', 'there', 'is', 'cold', 'water'],
    ],
    arMeaning: 'يوجد ماء بارد في الزجاجة الزرقاء.',
    ruleTitleAr: 'صيغة الوجود للأسماء غير المعدودة (There is)',
    ruleExplanationAr:
      'الماء (water) اسم غير معدود يعامل معاملة المفرد فيأخذ (There is)، وتسبق الصفة (cold) الاسم (water) وكذلك (blue) قبل (bottle).',
    formula: 'There is + Adjective + Uncountable Noun + Place',
  },
  {
    id: 'b15',
    level: 'beginner',
    tokens: ['please', 'open', 'the', 'window', 'quietly'],
    punctuation: '.',
    validOrders: [
      ['please', 'open', 'the', 'window', 'quietly'],
      ['open', 'the', 'window', 'quietly', 'please'],
      ['please', 'quietly', 'open', 'the', 'window'],
    ],
    arMeaning: 'من فضلك افتح النافذة بهدوء.',
    ruleTitleAr: 'جملة الطلب المهذّب (Imperative)',
    ruleExplanationAr:
      'تبدأ جملة الأمر بالفعل المجرد (open) مباشرة بلا فاعل، ويمكن وضع (please) في بدايتها أو نهايتها.',
    formula: 'Please + Base Verb + Object + Manner',
  },
  {
    id: 'b16',
    level: 'beginner',
    tokens: ['my', 'friends', 'and', 'I', 'enjoy', 'science', 'experiments'],
    punctuation: '.',
    validOrders: [['my', 'friends', 'and', 'I', 'enjoy', 'science', 'experiments']],
    arMeaning: 'أستمتع أنا وأصدقائي بتجارب العلوم.',
    ruleTitleAr: 'ترتيب الضمير (I) في الفاعل المركّب',
    ruleExplanationAr:
      'من آداب اللغة الإنجليزية وضع الآخرين أولاً ثم ضمير المتكلم (my friends and I) وليس (I and my friends).',
    formula: '[Other Person] and I + Verb + Object',
  },

  // ===================== INTERMEDIATE (16) =====================
  {
    id: 'm01',
    level: 'intermediate',
    tokens: ['where', 'did', 'you', 'buy', 'that', 'dictionary'],
    punctuation: '?',
    validOrders: [['where', 'did', 'you', 'buy', 'that', 'dictionary']],
    arMeaning: 'أين اشتريتَ ذلك القاموس؟',
    ruleTitleAr: 'سؤال أداة الاستفهام في الماضي البسيط',
    ruleExplanationAr:
      'بعد أداة الاستفهام (Where) نضع المساعد (did) ثم الفاعل (you) ثم الفعل المجرد (buy) دون تصريفه للماضي.',
    formula: 'Wh-word + did + Subject + base verb + Object?',
  },
  {
    id: 'm02',
    level: 'intermediate',
    tokens: ['Petra', 'is', 'more', 'famous', 'than', 'many', 'ancient', 'cities'],
    punctuation: '.',
    validOrders: [['Petra', 'is', 'more', 'famous', 'than', 'many', 'ancient', 'cities']],
    arMeaning: 'البتراء أكثر شهرة من كثير من المدن القديمة.',
    ruleTitleAr: 'صيغة المقارنة للصفات الطويلة',
    ruleExplanationAr:
      'الصفة الطويلة (famous) تُقارن بـ (more + صفة + than)، والصفة (ancient) تسبق الاسم الجمع (cities).',
    formula: 'Subject + be + more + Adjective + than + Noun Phrase',
  },
  {
    id: 'm03',
    level: 'intermediate',
    tokens: ['we', 'stayed', 'indoors', 'because', 'the', 'wind', 'was', 'strong'],
    punctuation: '.',
    validOrders: [
      ['we', 'stayed', 'indoors', 'because', 'the', 'wind', 'was', 'strong'],
      ['because', 'the', 'wind', 'was', 'strong', 'we', 'stayed', 'indoors'],
    ],
    arMeaning: 'بقينا في الداخل لأن الرياح كانت قوية.',
    ruleTitleAr: 'جملة السبب والنتيجة مع (because)',
    ruleExplanationAr:
      'يمكن أن تأتي النتيجة أولاً متبوعة بـ (because + السبب)، أو يبدأ الكلام بجملة السبب (Because...) متبوعة بالنتيجة.',
    formula: 'Result + because + Reason  |  Because + Reason, Result',
  },
  {
    id: 'm04',
    level: 'intermediate',
    tokens: ['Lina', 'has', 'already', 'finished', 'her', 'history', 'project'],
    punctuation: '.',
    validOrders: [
      ['Lina', 'has', 'already', 'finished', 'her', 'history', 'project'],
      ['Lina', 'has', 'finished', 'her', 'history', 'project', 'already'],
    ],
    arMeaning: 'لقد أنهت لينا مشروع التاريخ بالفعل.',
    ruleTitleAr: 'موقع (already) في المضارع التام',
    ruleExplanationAr:
      'توضع (already) غالباً بين الفعل المساعد (has) والتصريف الثالث (finished)، كما يصح وضعها في نهاية الجملة للتأكيد.',
    formula: 'Subject + has/have + already + V3 + Object',
  },
  {
    id: 'm05',
    level: 'intermediate',
    tokens: ['I', 'was', 'reading', 'when', 'the', 'lights', 'went', 'out'],
    punctuation: '.',
    validOrders: [
      ['I', 'was', 'reading', 'when', 'the', 'lights', 'went', 'out'],
      ['when', 'the', 'lights', 'went', 'out', 'I', 'was', 'reading'],
    ],
    arMeaning: 'كنت أقرأ عندما انقطعت الكهرباء.',
    ruleTitleAr: 'تقاطع الماضي المستمر والماضي البسيط مع (when)',
    ruleExplanationAr:
      'الحدث المستمر (was reading) يقطعه حدث قصير بعد (when) في الماضي البسيط (went out)، ويمكن تقديم جملة (when) في البداية.',
    formula: 'Past Continuous + when + Past Simple',
  },
  {
    id: 'm06',
    level: 'intermediate',
    tokens: ['she', 'has', 'lived', 'in', 'Irbid', 'since', '2018'],
    punctuation: '.',
    validOrders: [
      ['she', 'has', 'lived', 'in', 'Irbid', 'since', '2018'],
      ['since', '2018', 'she', 'has', 'lived', 'in', 'Irbid'],
    ],
    arMeaning: 'هي تسكن في إربد منذ عام 2018.',
    ruleTitleAr: 'المضارع التام مع (since) لبداية المدة',
    ruleExplanationAr:
      'تأتي (since) قبل نقطة بداية الزمن (2018)، ويبقى المكان (in Irbid) قبل عبارة الزمان (since 2018).',
    formula: 'Subject + has/have + V3 + Place + since + Point in Time',
  },
  {
    id: 'm07',
    level: 'intermediate',
    tokens: ['my', 'grandfather', 'used', 'to', 'tell', 'us', 'wonderful', 'stories'],
    punctuation: '.',
    validOrders: [['my', 'grandfather', 'used', 'to', 'tell', 'us', 'wonderful', 'stories']],
    arMeaning: 'اعتاد جدّي أن يحكي لنا قصصاً رائعة.',
    ruleTitleAr: 'العادة الماضية (used to) والمفعولان',
    ruleExplanationAr:
      'بعد (used to) يأتي الفعل المجرد (tell)، ويأتي المفعول العاقل (us) مباشرة قبل المفعول غير العاقل (wonderful stories).',
    formula: 'Subject + used to + base verb + Indirect Obj + Direct Obj',
  },
  {
    id: 'm08',
    level: 'intermediate',
    tokens: ['how', 'long', 'have', 'you', 'studied', 'English'],
    punctuation: '?',
    validOrders: [['how', 'long', 'have', 'you', 'studied', 'English']],
    arMeaning: 'منذ متى وأنت تدرس اللغة الإنجليزية؟',
    ruleTitleAr: 'السؤال عن المدة بـ (How long)',
    ruleExplanationAr:
      'نبدأ بـ (How long) ثم الفعل المساعد (have) ثم الفاعل (you) ثم التصريف الثالث (studied).',
    formula: 'How long + have/has + Subject + V3 + Object?',
  },
  {
    id: 'm09',
    level: 'intermediate',
    tokens: ['the', 'teacher', 'gave', 'the', 'award', 'to', 'the', 'best', 'speaker'],
    punctuation: '.',
    validOrders: [['the', 'teacher', 'gave', 'the', 'award', 'to', 'the', 'best', 'speaker']],
    arMeaning: 'منح المعلّم الجائزة لأفضل متحدث.',
    ruleTitleAr: 'المفعول المباشر قبل (to + المفعول غير المباشر)',
    ruleExplanationAr:
      'مع حرف الجر (to) يوضع الشيء الممنوح أولاً (the award) ثم (to + المتلقي: the best speaker).',
    formula: 'Subject + Verb + Direct Object + to + Indirect Object',
  },
  {
    id: 'm10',
    level: 'intermediate',
    tokens: ['they', 'played', 'calmly', 'in', 'the', 'yard', 'yesterday'],
    punctuation: '.',
    validOrders: [
      ['they', 'played', 'calmly', 'in', 'the', 'yard', 'yesterday'],
      ['yesterday', 'they', 'played', 'calmly', 'in', 'the', 'yard'],
    ],
    arMeaning: 'لعبوا بهدوء في الساحة يوم أمس.',
    ruleTitleAr: 'قاعدة ترتيب الظروف (كيفية → مكان → زمان)',
    ruleExplanationAr:
      'الترتيب القياسي للظروف في الإنجليزية هو: الكيفية (calmly) ثم المكان (in the yard) ثم الزمان (yesterday) وتُعرف بقاعدة MPT.',
    formula: 'Subject + Verb + Manner + Place + Time (MPT)',
  },
  {
    id: 'm11',
    level: 'intermediate',
    tokens: ['have', 'you', 'ever', 'climbed', 'a', 'high', 'mountain'],
    punctuation: '?',
    validOrders: [['have', 'you', 'ever', 'climbed', 'a', 'high', 'mountain']],
    arMeaning: 'هل سبق لك أن تسلّقت جبلاً عالياً؟',
    ruleTitleAr: 'موقع (ever) في سؤال المضارع التام',
    ruleExplanationAr:
      'توضع (ever) في السؤال بعد الفاعل (you) وقبل التصريف الثالث (climbed).',
    formula: 'Have/Has + Subject + ever + V3 + Object?',
  },
  {
    id: 'm12',
    level: 'intermediate',
    tokens: ['although', 'it', 'was', 'cold', 'we', 'walked', 'to', 'the', 'castle'],
    punctuation: '.',
    validOrders: [
      ['although', 'it', 'was', 'cold', 'we', 'walked', 'to', 'the', 'castle'],
      ['we', 'walked', 'to', 'the', 'castle', 'although', 'it', 'was', 'cold'],
    ],
    arMeaning: 'على الرغم من أن الجو كان بارداً، مشينا إلى القلعة.',
    ruleTitleAr: 'الربط بالتناقض باستخدام (although)',
    ruleExplanationAr:
      'تتبع (although) جملة كاملة (فاعل + فعل)، ويمكن وضعها في بداية الجملة أو في منتصفها بين الشطرين.',
    formula: 'Although + Clause 1, Clause 2  |  Clause 2 + although + Clause 1',
  },
  {
    id: 'm13',
    level: 'intermediate',
    tokens: ['the', 'Dead', 'Sea', 'is', 'the', 'lowest', 'point', 'on', 'Earth'],
    punctuation: '.',
    validOrders: [['the', 'Dead', 'Sea', 'is', 'the', 'lowest', 'point', 'on', 'Earth']],
    arMeaning: 'البحر الميت هو أخفض نقطة على وجه الأرض.',
    ruleTitleAr: 'صيغة التفضيل العليا (Superlative)',
    ruleExplanationAr:
      'في التفضيل نستخدم (the + الصفة مع -est) قبل الاسم (the lowest point) متبوعاً بالنطاق المكاني (on Earth).',
    formula: 'Subject + be + the + Adjective-est + Noun + Place',
  },
  {
    id: 'm14',
    level: 'intermediate',
    tokens: ['he', 'has', 'not', 'replied', 'to', 'my', 'message', 'yet'],
    punctuation: '.',
    validOrders: [['he', 'has', 'not', 'replied', 'to', 'my', 'message', 'yet']],
    arMeaning: 'لم يردّ على رسالتي بعد.',
    ruleTitleAr: 'موقع (yet) في نهاية الجملة المنفية',
    ruleExplanationAr:
      'في المضارع التام المنفي تأتي كلمة (yet) دائماً في نهاية الجملة بعد المفعول به.',
    formula: 'Subject + has/have not + V3 + ... + yet',
  },
  {
    id: 'm15',
    level: 'intermediate',
    tokens: ['why', 'were', 'the', 'students', 'laughing', 'in', 'the', 'hall'],
    punctuation: '?',
    validOrders: [['why', 'were', 'the', 'students', 'laughing', 'in', 'the', 'hall']],
    arMeaning: 'لماذا كان الطلبة يضحكون في القاعة؟',
    ruleTitleAr: 'السؤال في الماضي المستمر',
    ruleExplanationAr:
      'بعد (Why) نضع الفعل المساعد (were) قبل الفاعل الجمع (the students)، ثم الفعل بـ (-ing) ثم المكان.',
    formula: 'Wh-word + was/were + Subject + V-ing + Place?',
  },
  {
    id: 'm16',
    level: 'intermediate',
    tokens: ['she', 'promised', 'to', 'send', 'the', 'photos', 'this', 'evening'],
    punctuation: '.',
    validOrders: [
      ['she', 'promised', 'to', 'send', 'the', 'photos', 'this', 'evening'],
      ['this', 'evening', 'she', 'promised', 'to', 'send', 'the', 'photos'],
    ],
    arMeaning: 'وعدتْ بأن ترسل الصور هذا المساء.',
    ruleTitleAr: 'الأفعال المتبوعة بـ (to + المصدر)',
    ruleExplanationAr:
      'الفعل (promise) يتبعه (to + الفعل المجرد) أي (to send)، يليه المفعول به ثم ظرف الزمان.',
    formula: 'Subject + promise + to + base verb + Object + Time',
  },

  // ===================== ADVANCED (16) =====================
  {
    id: 'a01',
    level: 'advanced',
    tokens: ['the', 'ancient', 'bridge', 'was', 'built', 'by', 'Roman', 'engineers'],
    punctuation: '.',
    validOrders: [['the', 'ancient', 'bridge', 'was', 'built', 'by', 'Roman', 'engineers']],
    arMeaning: 'بُني الجسر القديم على يد مهندسين رومان.',
    ruleTitleAr: 'ترتيب المبني للمجهول في الماضي البسيط',
    ruleExplanationAr:
      'نبدأ بالمفعول به الذي صار نائب فاعل (the ancient bridge)، ثم (was + V3)، ثم (by + الفاعل الحقيقي) في النهاية.',
    formula: 'Patient + was/were + V3 + by + Agent',
  },
  {
    id: 'a02',
    level: 'advanced',
    tokens: ['if', 'you', 'save', 'energy', 'you', 'will', 'protect', 'the', 'planet'],
    punctuation: '.',
    validOrders: [
      ['if', 'you', 'save', 'energy', 'you', 'will', 'protect', 'the', 'planet'],
      ['you', 'will', 'protect', 'the', 'planet', 'if', 'you', 'save', 'energy'],
    ],
    arMeaning: 'إذا وفّرت الطاقة، فستحمي الكوكب.',
    ruleTitleAr: 'الحالة الشرطية الأولى بترتيبيها',
    ruleExplanationAr:
      'يمكن البدء بجملة الشرط (If + مضارع بسيط) ثم جواب الشرط (will + المصدر)، أو العكس دون تغيير المعنى.',
    formula: 'If + Present Simple, will + V1  |  will + V1 + if + Present Simple',
  },
  {
    id: 'a03',
    level: 'advanced',
    tokens: ['she', 'asked', 'me', 'where', 'the', 'nearest', 'hospital', 'was'],
    punctuation: '.',
    validOrders: [['she', 'asked', 'me', 'where', 'the', 'nearest', 'hospital', 'was']],
    arMeaning: 'سألتني أين يقع أقرب مستشفى.',
    ruleTitleAr: 'ترتيب السؤال المنقول (بلا قلب)',
    ruleExplanationAr:
      'في السؤال غير المباشر بعد (where) نضع الفاعل (the nearest hospital) أولاً ثم الفعل (was) في النهاية، لا العكس!',
    formula: 'Reporting Clause + Wh-word + Subject + Verb',
  },
  {
    id: 'a04',
    level: 'advanced',
    tokens: ['the', 'scientist', 'who', 'discovered', 'penicillin', 'saved', 'millions'],
    punctuation: '.',
    validOrders: [['the', 'scientist', 'who', 'discovered', 'penicillin', 'saved', 'millions']],
    arMeaning: 'العالم الذي اكتشف البنسلين أنقذ الملايين.',
    ruleTitleAr: 'جملة الوصل المحدِّدة (Relative Clause)',
    ruleExplanationAr:
      'تأتي جملة الوصل (who discovered penicillin) مباشرة بعد الاسم العاقل الذي تعرّفه (the scientist)، ثم يأتي الفعل الرئيسي للجملة (saved).',
    formula: 'Noun + who + Relative Verb + Object + Main Verb',
  },
  {
    id: 'a05',
    level: 'advanced',
    tokens: ['she', 'bought', 'a', 'beautiful', 'small', 'wooden', 'box'],
    punctuation: '.',
    validOrders: [['she', 'bought', 'a', 'beautiful', 'small', 'wooden', 'box']],
    arMeaning: 'اشترت صندوقاً خشبياً صغيراً جميلاً.',
    ruleTitleAr: 'ترتيب الصفات المتعددة (OSASCOMP)',
    ruleExplanationAr:
      'عند تعدد الصفات قبل الاسم نرتبها: الرأي (beautiful) ثم الحجم (small) ثم المادة (wooden) ثم الاسم (box).',
    formula: 'Opinion + Size + Material + Noun',
  },
  {
    id: 'a06',
    level: 'advanced',
    tokens: ['never', 'have', 'I', 'seen', 'such', 'a', 'clear', 'night', 'sky'],
    punctuation: '!',
    validOrders: [
      ['never', 'have', 'I', 'seen', 'such', 'a', 'clear', 'night', 'sky'],
      ['I', 'have', 'never', 'seen', 'such', 'a', 'clear', 'night', 'sky'],
    ],
    arMeaning: 'لم أرَ في حياتي سماءً ليليةً بهذا الصفاء!',
    ruleTitleAr: 'القلب التأكيدي بعد الظرف المنفي (Inversion)',
    ruleExplanationAr:
      'عند تقديم ظرف نفي مثل (Never) في بداية الجملة للتأكيد، نقلب الفعل المساعد قبل الفاعل (have I seen) مثل صيغة السؤال.',
    formula: 'Negative Adverb + Auxiliary + Subject + Main Verb',
  },
  {
    id: 'a07',
    level: 'advanced',
    tokens: ['this', 'suitcase', 'is', 'too', 'heavy', 'for', 'me', 'to', 'carry'],
    punctuation: '.',
    validOrders: [['this', 'suitcase', 'is', 'too', 'heavy', 'for', 'me', 'to', 'carry']],
    arMeaning: 'هذه الحقيبة ثقيلة جداً بحيث لا أستطيع حملها.',
    ruleTitleAr: 'تركيب (too + صفة + for + شخص + to + فعل)',
    ruleExplanationAr:
      'تسبق (too) الصفة (heavy)، ثم نحدّد الشخص بـ (for me) وبعدها الفعل المجرد المسبوق بـ (to carry).',
    formula: 'Subject + be + too + Adjective + for + Object + to + V1',
  },
  {
    id: 'a08',
    level: 'advanced',
    tokens: ['is', 'Tariq', 'old', 'enough', 'to', 'drive', 'a', 'car'],
    punctuation: '?',
    validOrders: [['is', 'Tariq', 'old', 'enough', 'to', 'drive', 'a', 'car']],
    arMeaning: 'هل طارق كبير بما يكفي لقيادة سيارة؟',
    ruleTitleAr: 'موقع (enough) بعد الصفة',
    ruleExplanationAr:
      'على عكس (too) التي تسبق الصفة، تأتي (enough) دائماً بعد الصفة (old enough) ثم يتبعها (to + المصدر).',
    formula: 'Be + Subject + Adjective + enough + to + base verb?',
  },
  {
    id: 'a09',
    level: 'advanced',
    tokens: ['if', 'he', 'had', 'revised', 'he', 'would', 'have', 'passed'],
    punctuation: '.',
    validOrders: [
      ['if', 'he', 'had', 'revised', 'he', 'would', 'have', 'passed'],
      ['he', 'would', 'have', 'passed', 'if', 'he', 'had', 'revised'],
    ],
    arMeaning: 'لو أنه راجع، لكان قد نجح.',
    ruleTitleAr: 'الحالة الشرطية الثالثة (الماضي التام + would have + V3)',
    ruleExplanationAr:
      'تربط الحالة الثالثة بين الماضي التام (had revised) و(would have + التصريف الثالث)، مع جواز البدء بأي من الشطرين.',
    formula: 'If + had + V3, would have + V3',
  },
  {
    id: 'a10',
    level: 'advanced',
    tokens: ['the', 'new', 'solar', 'station', 'will', 'be', 'opened', 'next', 'month'],
    punctuation: '.',
    validOrders: [
      ['the', 'new', 'solar', 'station', 'will', 'be', 'opened', 'next', 'month'],
      ['next', 'month', 'the', 'new', 'solar', 'station', 'will', 'be', 'opened'],
    ],
    arMeaning: 'ستُفتتح محطة الطاقة الشمسية الجديدة الشهر القادم.',
    ruleTitleAr: 'المبني للمجهول في المستقبل البسيط',
    ruleExplanationAr:
      'صيغة المجهول مع (will) هي (will + be + V3)، وتسبق صفة الرأي/الحداثة (new) الصفة التصنيفية (solar) قبل (station).',
    formula: 'Subject + will + be + V3 + Time',
  },
  {
    id: 'a11',
    level: 'advanced',
    tokens: ['could', 'you', 'tell', 'me', 'what', 'time', 'the', 'bus', 'leaves'],
    punctuation: '?',
    validOrders: [['could', 'you', 'tell', 'me', 'what', 'time', 'the', 'bus', 'leaves']],
    arMeaning: 'هل يمكنك إخباري في أي وقت تغادر الحافلة؟',
    ruleTitleAr: 'السؤال المهذّب غير المباشر (Embedded Question)',
    ruleExplanationAr:
      'القلب يحدث فقط في الجزء الأول (Could you tell me)، أما الجزء الثاني (what time the bus leaves) فيأخذ ترتيباً خبرياً بلا (does).',
    formula: 'Could you tell me + Wh-phrase + Subject + Verb?',
  },
  {
    id: 'a12',
    level: 'advanced',
    tokens: ['not', 'only', 'does', 'she', 'write', 'poems', 'but', 'she', 'also', 'paints'],
    punctuation: '.',
    validOrders: [
      ['not', 'only', 'does', 'she', 'write', 'poems', 'but', 'she', 'also', 'paints'],
      ['she', 'does', 'not', 'only', 'write', 'poems', 'but', 'she', 'also', 'paints'],
    ],
    arMeaning: 'إنها لا تكتب القصائد فحسب، بل ترسم أيضاً.',
    ruleTitleAr: 'القلب بعد (Not only ... but also)',
    ruleExplanationAr:
      'عند بدء الجملة بـ (Not only) نضع الفعل المساعد قبل الفاعل (does she write)، بينما يبقى الشطر الثاني (but she also paints) بترتيب عادي.',
    formula: 'Not only + Aux + Subject + V1, but + Subject + also + Verb',
  },
  {
    id: 'a13',
    level: 'advanced',
    tokens: ['having', 'finished', 'his', 'work', 'Zaid', 'went', 'for', 'a', 'walk'],
    punctuation: '.',
    validOrders: [
      ['having', 'finished', 'his', 'work', 'Zaid', 'went', 'for', 'a', 'walk'],
      ['Zaid', 'went', 'for', 'a', 'walk', 'having', 'finished', 'his', 'work'],
    ],
    arMeaning: 'بعد أن أنهى عمله، ذهب زيد في نزهة سيراً على الأقدام.',
    ruleTitleAr: 'جملة اسم الفاعل التام (Perfect Participle)',
    ruleExplanationAr:
      'نستخدم (Having + V3) في بداية الجملة لاختصار الحدث الأسبق، ويجب أن يكون فاعل الجملة الرئيسية (Zaid) هو نفسه فاعل الحدث الأول.',
    formula: 'Having + V3 + Object, Subject + Past Simple',
  },
  {
    id: 'a14',
    level: 'advanced',
    tokens: ['the', 'village', 'where', 'my', 'father', 'grew', 'up', 'is', 'quiet'],
    punctuation: '.',
    validOrders: [['the', 'village', 'where', 'my', 'father', 'grew', 'up', 'is', 'quiet']],
    arMeaning: 'القرية التي نشأ فيها والدي هادئة.',
    ruleTitleAr: 'جملة الوصل المكانية بـ (where)',
    ruleExplanationAr:
      'تتبع جملة الوصل (where my father grew up) الاسم المكاني (the village) مباشرة قبل الخبر الرئيسي (is quiet).',
    formula: 'Place Noun + where + Subject + Verb + Main Verb',
  },
  {
    id: 'a15',
    level: 'advanced',
    tokens: ['we', 'had', 'our', 'computer', 'repaired', 'at', 'the', 'local', 'shop'],
    punctuation: '.',
    validOrders: [
      ['we', 'had', 'our', 'computer', 'repaired', 'at', 'the', 'local', 'shop'],
      ['at', 'the', 'local', 'shop', 'we', 'had', 'our', 'computer', 'repaired'],
    ],
    arMeaning: 'أصلحنا حاسوبنا (بواسطة مختص) في المحل المحلي.',
    ruleTitleAr: 'صيغة السببية (Causative: have + شيء + V3)',
    ruleExplanationAr:
      'للدلالة على أن شخصاً آخر أنجز الخدمة لنا نرتب الجملة: (Subject + had + المفعول + التصريف الثالث repaired).',
    formula: 'Subject + have/had + Object + V3 + Place',
  },
  {
    id: 'a16',
    level: 'advanced',
    tokens: ['despite', 'the', 'heavy', 'rain', 'the', 'volunteers', 'planted', 'the', 'trees'],
    punctuation: '.',
    validOrders: [
      ['despite', 'the', 'heavy', 'rain', 'the', 'volunteers', 'planted', 'the', 'trees'],
      ['the', 'volunteers', 'planted', 'the', 'trees', 'despite', 'the', 'heavy', 'rain'],
    ],
    arMeaning: 'رغم المطر الغزير، زرع المتطوعون الأشجار.',
    ruleTitleAr: 'استخدام (Despite) قبل العبارة الاسمية',
    ruleExplanationAr:
      'تُتبع (despite) بعبارة اسمية (the heavy rain) وليس جملة فعلية، ويمكن وضعها في بداية الجملة أو بعد الجملة الرئيسية.',
    formula: 'Despite + Noun Phrase, Subject + Verb + Object',
  },
];

export function normalizeToken(token: string): string {
  return token.trim().toLowerCase();
}

export function getSentencesByLevel(level: BuilderLevel): SentenceItem[] {
  return SENTENCE_ITEMS.filter((s) => s.level === level);
}

export function getLevelMeta(level: BuilderLevel): LevelMeta {
  return BUILDER_LEVELS.find((l) => l.id === level) ?? BUILDER_LEVELS[0];
}

export function formatSentence(tokens: readonly string[], punctuation: '.' | '?' | '!'): string {
  if (tokens.length === 0) return '';
  const joined = tokens.join(' ');
  const capitalized = joined.charAt(0).toUpperCase() + joined.slice(1);
  return `${capitalized}${punctuation}`;
}

function matchesOrder(placed: readonly string[], order: readonly string[]): boolean {
  if (placed.length !== order.length) return false;
  for (let i = 0; i < placed.length; i += 1) {
    if (normalizeToken(placed[i]) !== normalizeToken(order[i])) return false;
  }
  return true;
}

export function checkSentenceOrder(
  placedTokens: readonly string[],
  item: SentenceItem,
): { correct: boolean; matchedOrderIndex: number; matchingPrefixLength: number } {
  for (let oi = 0; oi < item.validOrders.length; oi += 1) {
    if (matchesOrder(placedTokens, item.validOrders[oi])) {
      return { correct: true, matchedOrderIndex: oi, matchingPrefixLength: placedTokens.length };
    }
  }

  // Compute longest matching prefix against any valid order for gentle feedback
  let bestPrefix = 0;
  for (const order of item.validOrders) {
    let prefix = 0;
    const limit = Math.min(placedTokens.length, order.length);
    while (prefix < limit && normalizeToken(placedTokens[prefix]) === normalizeToken(order[prefix])) {
      prefix += 1;
    }
    if (prefix > bestPrefix) bestPrefix = prefix;
  }

  return { correct: false, matchedOrderIndex: -1, matchingPrefixLength: bestPrefix };
}

/** Returns the next expected token based on the best-matching valid order prefix. */
export function getNextHintToken(placedTokens: readonly string[], item: SentenceItem): string | null {
  if (placedTokens.length >= item.tokens.length) return null;

  // Prefer a valid order whose prefix matches everything placed so far
  for (const order of item.validOrders) {
    let allMatch = true;
    for (let i = 0; i < placedTokens.length; i += 1) {
      if (normalizeToken(placedTokens[i]) !== normalizeToken(order[i])) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return order[placedTokens.length];
  }

  // Otherwise fall back to the canonical first valid order at the first mismatch
  const primary = item.validOrders[0];
  return primary[placedTokens.length] ?? null;
}

/** Produces a scrambled array of token indices guaranteed not to equal any valid order. */
export function scrambleIndices(
  tokens: readonly string[],
  validOrders: readonly (readonly string[])[],
): number[] {
  const n = tokens.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  if (n <= 1) return indices;

  const isSolved = (arr: number[]) => {
    const words = arr.map((idx) => tokens[idx]);
    return validOrders.some((order) => matchesOrder(words, order));
  };

  for (let attempt = 0; attempt < 16; attempt += 1) {
    for (let i = n - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (!isSolved(indices)) return indices;
  }

  // Deterministic fallback swap if all random shuffles happened to match a valid order
  for (let i = 0; i < n - 1; i += 1) {
    if (normalizeToken(tokens[indices[i]]) !== normalizeToken(tokens[indices[i + 1]])) {
      [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
      if (!isSolved(indices)) return indices;
    }
  }
  return indices;
}
