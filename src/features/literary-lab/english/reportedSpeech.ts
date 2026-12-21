/** Pure data and logic for English Reported Speech (Direct → Indirect). No React or @/ imports. */

export type SpeechCategory = 'statement' | 'yes-no' | 'wh-question' | 'command';
export type ChangeKind = 'tense' | 'pronoun' | 'time-place' | 'structure';

export interface SpeechChange {
  kind: ChangeKind;
  from: string;
  to: string;
  ar: string;
}

export interface ReportedItem {
  id: string;
  category: SpeechCategory;
  direct: string;
  reported: string;
  ar: string;
  changes: SpeechChange[];
}

export interface CategoryMeta {
  id: SpeechCategory;
  labelAr: string;
  shortAr: string;
  formulas: string[];
  ruleAr: string;
}

export interface TenseBackshiftRow {
  directTense: string;
  directTenseAr: string;
  directEx: string;
  reportedTense: string;
  reportedTenseAr: string;
  reportedEx: string;
}

export interface TimeExpressionRow {
  direct: string;
  reported: string;
  ar: string;
}

export interface ReportedQuizItem {
  id: string;
  category: SpeechCategory;
  direct: string;
  ar: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
}

export const SPEECH_CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'statement',
    labelAr: 'الجمل الخبرية (Statements)',
    shortAr: 'خبرية',
    formulas: [
      'Subject + said (that) + Subject + backshifted verb ...',
      'Subject + told + object + (that) + Subject + backshifted verb ...',
    ],
    ruleAr: 'نحذف علامتي التنصيص، نربط بـ (that) اختيارياً، نُرجع الزمن خطوة إلى الماضي، ونعدّل الضمائر وظروف الزمان والمكان.',
  },
  {
    id: 'yes-no',
    labelAr: 'أسئلة نعم / لا (Yes/No Questions)',
    shortAr: 'أسئلة نعم/لا',
    formulas: [
      'Subject + asked (object) + if / whether + Subject + backshifted verb.',
      'No "do / does / did" auxiliary and no question mark (?)',
    ],
    ruleAr: 'نستخدم (if) أو (whether)، ونعيد ترتيب الجملة لتصبح خبرية (فاعل ثم فعل)، ونحذف (do/does/did) وعلامة الاستفهام.',
  },
  {
    id: 'wh-question',
    labelAr: 'أسئلة أدوات الاستفهام (Wh-Questions)',
    shortAr: 'أسئلة Wh',
    formulas: [
      'Subject + asked (object) + Wh-word + Subject + backshifted verb.',
      'Order: Wh-word + Subject + Verb (NOT Verb + Subject)',
    ],
    ruleAr: 'نُبقي أداة الاستفهام كما هي، ثم نضع الفاعل قبل الفعل (ترتيب جملة خبرية) مع تراجع الزمن وتغيير الضمائر وحذف علامة الاستفهام.',
  },
  {
    id: 'command',
    labelAr: 'الأوامر والطلبات (Commands & Requests)',
    shortAr: 'أوامر وطلبات',
    formulas: [
      'Positive: Subject + told / asked + object + to + base verb',
      'Negative: Subject + told / warned + object + not to + base verb',
    ],
    ruleAr: 'في الأمر المثبت نستخدم (to + المصدر)، وفي النهي (Don\'t...) نستخدم (not to + المصدر)، مع حذف (please) واستخدام (asked) للطلب المهذّب.',
  },
];

export const CHANGE_KIND_META: Record<ChangeKind, { labelAr: string; tokenVar: string }> = {
  tense: { labelAr: 'الزمن', tokenVar: '--chart-1' },
  pronoun: { labelAr: 'الضمير', tokenVar: '--chart-2' },
  'time-place': { labelAr: 'الزمان / المكان', tokenVar: '--gold' },
  structure: { labelAr: 'البنية', tokenVar: '--chart-4' },
};

export const REPORTED_ITEMS: readonly ReportedItem[] = [
  // --- Statements (10) ---
  {
    id: 'st1',
    category: 'statement',
    direct: 'Sami said, "I live in Amman."',
    reported: 'Sami said that he lived in Amman.',
    ar: 'قال سامي إنه يعيش في عمّان.',
    changes: [
      { kind: 'pronoun', from: 'I', to: 'he', ar: 'تحوّل ضمير المتكلم (I) ليعود على سامي (he).' },
      { kind: 'tense', from: 'live', to: 'lived', ar: 'المضارع البسيط يتراجع إلى الماضي البسيط.' },
    ],
  },
  {
    id: 'st2',
    category: 'statement',
    direct: 'Lina said, "I am revising for my exam today."',
    reported: 'Lina said that she was revising for her exam that day.',
    ar: 'قالت لينا إنها تراجع لامتحانها ذلك اليوم.',
    changes: [
      { kind: 'pronoun', from: 'I / my', to: 'she / her', ar: 'تحوّل ضميرا المتكلم والملكية ليعودا على لينا.' },
      { kind: 'tense', from: 'am revising', to: 'was revising', ar: 'المضارع المستمر يتراجع إلى الماضي المستمر.' },
      { kind: 'time-place', from: 'today', to: 'that day', ar: 'ظرف الزمان (today) يصبح (that day).' },
    ],
  },
  {
    id: 'st3',
    category: 'statement',
    direct: 'Tariq told me, "I visited Petra yesterday."',
    reported: 'Tariq told me that he had visited Petra the day before.',
    ar: 'أخبرني طارق أنه زار البتراء في اليوم السابق.',
    changes: [
      { kind: 'pronoun', from: 'I', to: 'he', ar: 'ضمير المتكلم (I) يصبح (he).' },
      { kind: 'tense', from: 'visited', to: 'had visited', ar: 'الماضي البسيط يتراجع إلى الماضي التام (had + V3).' },
      { kind: 'time-place', from: 'yesterday', to: 'the day before', ar: 'تتحوّل (yesterday) إلى (the day before).' },
    ],
  },
  {
    id: 'st4',
    category: 'statement',
    direct: 'The students said, "We have finished our science report."',
    reported: 'The students said that they had finished their science report.',
    ar: 'قال الطلبة إنهم أنهوا تقرير العلوم الخاص بهم.',
    changes: [
      { kind: 'pronoun', from: 'We / our', to: 'they / their', ar: 'تحوّل ضميرا الجمع (we/our) إلى (they/their).' },
      { kind: 'tense', from: 'have finished', to: 'had finished', ar: 'المضارع التام يتراجع إلى الماضي التام.' },
    ],
  },
  {
    id: 'st5',
    category: 'statement',
    direct: 'Nadia said, "I will call you tomorrow."',
    reported: 'Nadia said that she would call me the next day.',
    ar: 'قالت نادية إنها ستتصل بي في اليوم التالي.',
    changes: [
      { kind: 'pronoun', from: 'I / you', to: 'she / me', ar: 'المتكلمة (she) والمخاطَب (me).' },
      { kind: 'tense', from: 'will call', to: 'would call', ar: 'يتحول الفعل المساعد (will) إلى (would).' },
      { kind: 'time-place', from: 'tomorrow', to: 'the next day', ar: 'تتحول (tomorrow) إلى (the next day).' },
    ],
  },
  {
    id: 'st6',
    category: 'statement',
    direct: 'Omar said, "I can solve this equation easily."',
    reported: 'Omar said that he could solve that equation easily.',
    ar: 'قال عمر إنه يستطيع حل تلك المعادلة بسهولة.',
    changes: [
      { kind: 'pronoun', from: 'I', to: 'he', ar: 'ضمير المتكلم يعود على عمر.' },
      { kind: 'tense', from: 'can', to: 'could', ar: 'الفعل الناقص (can) يتراجع إلى (could).' },
      { kind: 'time-place', from: 'this', to: 'that', ar: 'اسم الإشارة للقريب (this) يتحول إلى (that).' },
    ],
  },
  {
    id: 'st7',
    category: 'statement',
    direct: 'The teacher said, "You must submit the essay here."',
    reported: 'The teacher said that we had to submit the essay there.',
    ar: 'قال المعلّم إن علينا تسليم المقالة هناك.',
    changes: [
      { kind: 'pronoun', from: 'You', to: 'we', ar: 'ضمير المخاطبين (you) يصبح (we).' },
      { kind: 'tense', from: 'must', to: 'had to', ar: 'فعل الوجوب (must) يتحول في المنقول إلى (had to).' },
      { kind: 'time-place', from: 'here', to: 'there', ar: 'ظرف المكان (here) يتحول إلى (there).' },
    ],
  },
  {
    id: 'st8',
    category: 'statement',
    direct: 'Rami said, "I do not like loud music now."',
    reported: 'Rami said that he did not like loud music then.',
    ar: 'قال رامي إنه لا يحب الموسيقى الصاخبة حينها.',
    changes: [
      { kind: 'pronoun', from: 'I', to: 'he', ar: 'تحوّل (I) إلى (he).' },
      { kind: 'tense', from: 'do not like', to: 'did not like', ar: 'نفي المضارع البسيط يتراجع إلى نفي الماضي البسيط.' },
      { kind: 'time-place', from: 'now', to: 'then', ar: 'يتحول ظرف الزمان (now) إلى (then).' },
    ],
  },
  {
    id: 'st9',
    category: 'statement',
    direct: 'Salma told her mother, "I am going to read these books tonight."',
    reported: 'Salma told her mother that she was going to read those books that night.',
    ar: 'أخبرت سلمى والدتها أنها ستقرأ تلك الكتب تلك الليلة.',
    changes: [
      { kind: 'pronoun', from: 'I', to: 'she', ar: 'تحوّل ضمير المتكلمة إلى (she).' },
      { kind: 'tense', from: 'am going to', to: 'was going to', ar: 'تراجع (am) إلى (was) في صيغة المستقبل.' },
      { kind: 'time-place', from: 'these / tonight', to: 'those / that night', ar: 'تغيّر (these) إلى (those) و(tonight) إلى (that night).' },
    ],
  },
  {
    id: 'st10',
    category: 'statement',
    direct: 'Huda said, "My brother may travel next week."',
    reported: 'Huda said that her brother might travel the following week.',
    ar: 'قالت هدى إن أخاها قد يسافر في الأسبوع التالي.',
    changes: [
      { kind: 'pronoun', from: 'My', to: 'her', ar: 'ضمير الملكية (my) يعود على هدى (her).' },
      { kind: 'tense', from: 'may', to: 'might', ar: 'يتراجع الفعل الناقص (may) إلى (might).' },
      { kind: 'time-place', from: 'next week', to: 'the following week', ar: 'تتحول (next week) إلى (the following week).' },
    ],
  },

  // --- Yes/No Questions (6) ---
  {
    id: 'yn1',
    category: 'yes-no',
    direct: 'She asked me, "Do you speak English?"',
    reported: 'She asked me if I spoke English.',
    ar: 'سألتني إن كنتُ أتحدث الإنجليزية.',
    changes: [
      { kind: 'structure', from: 'Do you ...?', to: 'if I ... .', ar: 'حذفنا (Do) وأضفنا (if) وحوّلنا السؤال إلى جملة خبرية بلا علامة استفهام.' },
      { kind: 'pronoun', from: 'you', to: 'I', ar: 'المخاطَب (you) هو المتكلم (I).' },
      { kind: 'tense', from: 'speak', to: 'spoke', ar: 'المضارع البسيط يتراجع إلى الماضي البسيط.' },
    ],
  },
  {
    id: 'yn2',
    category: 'yes-no',
    direct: 'Khaled asked Rami, "Are you coming to the match today?"',
    reported: 'Khaled asked Rami whether he was coming to the match that day.',
    ar: 'سأل خالد رامياً إن كان قادماً إلى المباراة ذلك اليوم.',
    changes: [
      { kind: 'structure', from: 'Are you ...?', to: 'whether he was ... .', ar: 'أضفنا (whether) وقدّمنا الفاعل على الفعل.' },
      { kind: 'pronoun', from: 'you', to: 'he', ar: 'المخاطَب هو رامي (he).' },
      { kind: 'tense', from: 'Are coming', to: 'was coming', ar: 'المضارع المستمر يتراجع إلى الماضي المستمر.' },
      { kind: 'time-place', from: 'today', to: 'that day', ar: 'تتحول (today) إلى (that day).' },
    ],
  },
  {
    id: 'yn3',
    category: 'yes-no',
    direct: 'The teacher asked us, "Did you read the chapter last night?"',
    reported: 'The teacher asked us if we had read the chapter the night before.',
    ar: 'سألنا المعلّم إن كنا قد قرأنا الفصل في الليلة السابقة.',
    changes: [
      { kind: 'structure', from: 'Did you ...?', to: 'if we ... .', ar: 'حذفنا (Did) واستخدمنا (if) بترتيب خبري.' },
      { kind: 'pronoun', from: 'you', to: 'we', ar: 'المخاطبون (us) يصبحون فاعلاً (we).' },
      { kind: 'tense', from: 'Did ... read', to: 'had read', ar: 'الماضي البسيط يتراجع إلى الماضي التام.' },
      { kind: 'time-place', from: 'last night', to: 'the night before', ar: 'تتحول (last night) إلى (the night before).' },
    ],
  },
  {
    id: 'yn4',
    category: 'yes-no',
    direct: 'Mona asked her sister, "Have you seen my notebook?"',
    reported: 'Mona asked her sister if she had seen her notebook.',
    ar: 'سألت منى أختها إن كانت قد رأت دفترها.',
    changes: [
      { kind: 'structure', from: 'Have you ...?', to: 'if she had ... .', ar: 'إضافة (if) وإعادة ترتيب الفاعل قبل الفعل المساعد.' },
      { kind: 'pronoun', from: 'you / my', to: 'she / her', ar: 'تحويل ضمير المخاطَبة إلى (she) وملكية المتكلمة إلى (her).' },
      { kind: 'tense', from: 'Have seen', to: 'had seen', ar: 'المضارع التام يتراجع إلى الماضي التام.' },
    ],
  },
  {
    id: 'yn5',
    category: 'yes-no',
    direct: 'He asked me, "Will you join the robotics club tomorrow?"',
    reported: 'He asked me if I would join the robotics club the next day.',
    ar: 'سألني إن كنت سأنضم إلى نادي الروبوتات في اليوم التالي.',
    changes: [
      { kind: 'structure', from: 'Will you ...?', to: 'if I would ... .', ar: 'إضافة (if) وترتيب الفاعل قبل (would).' },
      { kind: 'pronoun', from: 'you', to: 'I', ar: 'المخاطَب (me) يصبح (I).' },
      { kind: 'tense', from: 'Will join', to: 'would join', ar: 'تتراجع (will) إلى (would).' },
      { kind: 'time-place', from: 'tomorrow', to: 'the next day', ar: 'تتحول (tomorrow) إلى (the next day).' },
    ],
  },
  {
    id: 'yn6',
    category: 'yes-no',
    direct: 'The librarian asked Zaid, "Can you return this book on Monday?"',
    reported: 'The librarian asked Zaid whether he could return that book on Monday.',
    ar: 'سأل أمين المكتبة زيداً إن كان يستطيع إعادة ذلك الكتاب يوم الاثنين.',
    changes: [
      { kind: 'structure', from: 'Can you ...?', to: 'whether he could ... .', ar: 'استخدام (whether) وإعادة الترتيب الخبري.' },
      { kind: 'pronoun', from: 'you', to: 'he', ar: 'المخاطَب زيد يصبح (he).' },
      { kind: 'tense', from: 'Can', to: 'could', ar: 'تراجع (can) إلى (could).' },
      { kind: 'time-place', from: 'this', to: 'that', ar: 'تغيّر (this) إلى (that).' },
    ],
  },

  // --- Wh-Questions (6) ---
  {
    id: 'wh1',
    category: 'wh-question',
    direct: 'Ahmad asked me, "Where do you live?"',
    reported: 'Ahmad asked me where I lived.',
    ar: 'سألني أحمد أين أعيش.',
    changes: [
      { kind: 'structure', from: 'Where do you live?', to: 'where I lived.', ar: 'نُبقي (where)، نحذف (do)، ونضع الفاعل قبل الفعل.' },
      { kind: 'pronoun', from: 'you', to: 'I', ar: 'المخاطَب (me) يصبح (I).' },
      { kind: 'tense', from: 'live', to: 'lived', ar: 'المضارع البسيط يرجع إلى الماضي البسيط.' },
    ],
  },
  {
    id: 'wh2',
    category: 'wh-question',
    direct: 'She asked him, "What are you reading now?"',
    reported: 'She asked him what he was reading then.',
    ar: 'سألته ماذا كان يقرأ حينها.',
    changes: [
      { kind: 'structure', from: 'What are you ...?', to: 'what he was ... .', ar: 'إبقاء (what) وتقديم الفاعل (he) على الفعل (was).' },
      { kind: 'pronoun', from: 'you', to: 'he', ar: 'المخاطَب (him) يصبح (he).' },
      { kind: 'tense', from: 'are reading', to: 'was reading', ar: 'المضارع المستمر يتراجع إلى الماضي المستمر.' },
      { kind: 'time-place', from: 'now', to: 'then', ar: 'تتحول (now) إلى (then).' },
    ],
  },
  {
    id: 'wh3',
    category: 'wh-question',
    direct: 'The tourist asked, "When did the museum open?"',
    reported: 'The tourist asked when the museum had opened.',
    ar: 'سأل السائح متى افتُتح المتحف.',
    changes: [
      { kind: 'structure', from: 'When did the museum open?', to: 'when the museum had opened.', ar: 'حذف (did) واستخدام الترتيب الخبري بعد (when).' },
      { kind: 'tense', from: 'did ... open', to: 'had opened', ar: 'الماضي البسيط يتراجع إلى الماضي التام.' },
    ],
  },
  {
    id: 'wh4',
    category: 'wh-question',
    direct: 'My father asked me, "Why have you arrived late today?"',
    reported: 'My father asked me why I had arrived late that day.',
    ar: 'سألني والدي لماذا وصلتُ متأخراً ذلك اليوم.',
    changes: [
      { kind: 'structure', from: 'Why have you ...?', to: 'why I had ... .', ar: 'تقديم الفاعل (I) قبل الفعل المساعد (had).' },
      { kind: 'pronoun', from: 'you', to: 'I', ar: 'المخاطَب (me) يصبح (I).' },
      { kind: 'tense', from: 'have arrived', to: 'had arrived', ar: 'المضارع التام يتراجع إلى الماضي التام.' },
      { kind: 'time-place', from: 'today', to: 'that day', ar: 'تتحول (today) إلى (that day).' },
    ],
  },
  {
    id: 'wh5',
    category: 'wh-question',
    direct: 'Rana asked us, "How will we reach Jerash tomorrow?"',
    reported: 'Rana asked us how we would reach Jerash the next day.',
    ar: 'سألتنا رنا كيف سنصل إلى جرش في اليوم التالي.',
    changes: [
      { kind: 'structure', from: 'How will we ...?', to: 'how we would ... .', ar: 'إبقاء (how) وتقديم الفاعل (we) قبل (would).' },
      { kind: 'tense', from: 'will reach', to: 'would reach', ar: 'تراجع (will) إلى (would).' },
      { kind: 'time-place', from: 'tomorrow', to: 'the next day', ar: 'تتحول (tomorrow) إلى (the next day).' },
    ],
  },
  {
    id: 'wh6',
    category: 'wh-question',
    direct: 'The coach asked, "Who can lead the warm-up here?"',
    reported: 'The coach asked who could lead the warm-up there.',
    ar: 'سأل المدرّب من يستطيع قيادة الإحماء هناك.',
    changes: [
      { kind: 'structure', from: 'Who can ...?', to: 'who could ... .', ar: 'السؤال عن الفاعل بـ (who) يحافظ على ترتيبه مع حذف علامة الاستفهام.' },
      { kind: 'tense', from: 'can', to: 'could', ar: 'تراجع (can) إلى (could).' },
      { kind: 'time-place', from: 'here', to: 'there', ar: 'تغيّر ظرف المكان (here) إلى (there).' },
    ],
  },

  // --- Commands & Requests (6) ---
  {
    id: 'cm1',
    category: 'command',
    direct: 'The teacher told the students, "Open your books to page ten."',
    reported: 'The teacher told the students to open their books to page ten.',
    ar: 'طلب المعلّم من الطلبة أن يفتحوا كتبهم على الصفحة العاشرة.',
    changes: [
      { kind: 'structure', from: 'Open ...', to: 'to open ...', ar: 'الأمر المثبت يُنقل باستخدام (to + المصدر).' },
      { kind: 'pronoun', from: 'your', to: 'their', ar: 'ضمير الملكية (your) يعود على الطلبة (their).' },
    ],
  },
  {
    id: 'cm2',
    category: 'command',
    direct: 'The electrician warned us, "Do not touch this wire!"',
    reported: 'The electrician warned us not to touch that wire.',
    ar: 'حذّرنا الكهربائي من لمس ذلك السلك.',
    changes: [
      { kind: 'structure', from: 'Do not touch', to: 'not to touch', ar: 'الأمر المنفي (النهي) يتحول إلى (not to + المصدر).' },
      { kind: 'time-place', from: 'this', to: 'that', ar: 'تتحول (this) إلى (that).' },
    ],
  },
  {
    id: 'cm3',
    category: 'command',
    direct: 'My neighbour said to me, "Please help me carry this box."',
    reported: 'My neighbour asked me to help him carry that box.',
    ar: 'طلب مني جاري بلطف أن أساعده في حمل ذلك الصندوق.',
    changes: [
      { kind: 'structure', from: 'Please help', to: 'asked me to help', ar: 'وجود (Please) يحوّل فعل القول إلى (asked) مع (to + المصدر) وحذف (please).' },
      { kind: 'pronoun', from: 'me', to: 'him', ar: 'ضمير المتكلم (me) يعود على الجار (him).' },
      { kind: 'time-place', from: 'this', to: 'that', ar: 'تتحول (this) إلى (that).' },
    ],
  },
  {
    id: 'cm4',
    category: 'command',
    direct: 'The guide told the group, "Wait here until I return."',
    reported: 'The guide told the group to wait there until he returned.',
    ar: 'أمر المرشد المجموعة بالانتظار هناك حتى يعود.',
    changes: [
      { kind: 'structure', from: 'Wait', to: 'to wait', ar: 'نقل فعل الأمر بـ (to + المصدر).' },
      { kind: 'time-place', from: 'here', to: 'there', ar: 'تتحول (here) إلى (there).' },
      { kind: 'pronoun', from: 'I', to: 'he', ar: 'الضمير (I) يعود على المرشد (he).' },
      { kind: 'tense', from: 'return', to: 'returned', ar: 'الفعل التابع (return) يتراجع إلى الماضي البسيط.' },
    ],
  },
  {
    id: 'cm5',
    category: 'command',
    direct: 'The doctor advised my uncle, "Drink more water every day."',
    reported: 'The doctor advised my uncle to drink more water every day.',
    ar: 'نصح الطبيب عمّي بشرب المزيد من الماء كل يوم.',
    changes: [
      { kind: 'structure', from: 'Drink', to: 'to drink', ar: 'النصيحة المباشرة تُنقل بصيغة (advised + مفعول + to + المصدر).' },
    ],
  },
  {
    id: 'cm6',
    category: 'command',
    direct: 'Mother told me, "Do not forget your jacket tomorrow."',
    reported: 'Mother told me not to forget my jacket the next day.',
    ar: 'أخبرتني أمي ألا أنسى سترتي في اليوم التالي.',
    changes: [
      { kind: 'structure', from: 'Do not forget', to: 'not to forget', ar: 'النهي يُنقل بصيغة (not to + المصدر).' },
      { kind: 'pronoun', from: 'your', to: 'my', ar: 'المخاطَب (me) فتحول (your) إلى (my).' },
      { kind: 'time-place', from: 'tomorrow', to: 'the next day', ar: 'تتحول (tomorrow) إلى (the next day).' },
    ],
  },
];

export const TENSE_BACKSHIFT_TABLE: readonly TenseBackshiftRow[] = [
  { directTense: 'Present Simple', directTenseAr: 'المضارع البسيط', directEx: 'I write', reportedTense: 'Past Simple', reportedTenseAr: 'الماضي البسيط', reportedEx: 'he wrote' },
  { directTense: 'Present Continuous', directTenseAr: 'المضارع المستمر', directEx: 'I am writing', reportedTense: 'Past Continuous', reportedTenseAr: 'الماضي المستمر', reportedEx: 'he was writing' },
  { directTense: 'Past Simple', directTenseAr: 'الماضي البسيط', directEx: 'I wrote', reportedTense: 'Past Perfect', reportedTenseAr: 'الماضي التام', reportedEx: 'he had written' },
  { directTense: 'Present Perfect', directTenseAr: 'المضارع التام', directEx: 'I have written', reportedTense: 'Past Perfect', reportedTenseAr: 'الماضي التام', reportedEx: 'he had written' },
  { directTense: 'Past Continuous', directTenseAr: 'الماضي المستمر', directEx: 'I was writing', reportedTense: 'Past Perfect Continuous', reportedTenseAr: 'الماضي التام المستمر', reportedEx: 'he had been writing' },
  { directTense: 'Future (will)', directTenseAr: 'المستقبل بـ will', directEx: 'I will write', reportedTense: 'would + V1', reportedTenseAr: 'would + المصدر', reportedEx: 'he would write' },
  { directTense: 'am / is / are going to', directTenseAr: 'المستقبل بـ going to', directEx: 'I am going to write', reportedTense: 'was / were going to', reportedTenseAr: 'was / were going to', reportedEx: 'he was going to write' },
  { directTense: 'can', directTenseAr: 'القدرة (can)', directEx: 'I can swim', reportedTense: 'could', reportedTenseAr: 'could', reportedEx: 'he could swim' },
  { directTense: 'may', directTenseAr: 'الاحتمال (may)', directEx: 'It may rain', reportedTense: 'might', reportedTenseAr: 'might', reportedEx: 'it might rain' },
  { directTense: 'must', directTenseAr: 'الوجوب (must)', directEx: 'I must go', reportedTense: 'had to', reportedTenseAr: 'had to', reportedEx: 'he had to go' },
];

export const TIME_PLACE_TABLE: readonly TimeExpressionRow[] = [
  { direct: 'now', reported: 'then / at that moment', ar: 'الآن ← حينها' },
  { direct: 'today', reported: 'that day', ar: 'اليوم ← ذلك اليوم' },
  { direct: 'tonight', reported: 'that night', ar: 'الليلة ← تلك الليلة' },
  { direct: 'yesterday', reported: 'the day before / the previous day', ar: 'أمس ← اليوم السابق' },
  { direct: 'tomorrow', reported: 'the next day / the following day', ar: 'غداً ← اليوم التالي' },
  { direct: 'next week / year', reported: 'the following week / year', ar: 'الأسبوع القادم ← الأسبوع التالي' },
  { direct: 'last night / week', reported: 'the night / week before', ar: 'الليلة الماضية ← الليلة السابقة' },
  { direct: '... ago', reported: '... before', ar: 'منذ ... ← قبل ...' },
  { direct: 'here', reported: 'there', ar: 'هنا ← هناك' },
  { direct: 'this', reported: 'that', ar: 'هذا ← ذلك' },
  { direct: 'these', reported: 'those', ar: 'هؤلاء / هذه ← أولئك / تلك' },
  { direct: 'come', reported: 'go (when away from speaker)', ar: 'يأتي ← يذهب (عند الابتعاد عن المكان)' },
];

export const REPORTED_QUIZ: readonly ReportedQuizItem[] = [
  {
    id: 'rq1',
    category: 'statement',
    direct: 'Ali said, "I am tired today."',
    ar: 'اختر التحويل الصحيح للجملة الخبرية:',
    options: [
      'Ali said that he is tired today.',
      'Ali said that he was tired that day.',
      'Ali said that I was tired that day.',
      'Ali said that he had been tired today.',
    ],
    correctIndex: 1,
    explanationAr: 'يتحول (I) إلى (he)، و(am) إلى (was)، و(today) إلى (that day).',
  },
  {
    id: 'rq2',
    category: 'statement',
    direct: 'Sara said, "I visited Aqaba last year."',
    ar: 'اختر التحويل الصحيح للماضي البسيط:',
    options: [
      'Sara said that she visited Aqaba last year.',
      'Sara said that she has visited Aqaba the year before.',
      'Sara said that she had visited Aqaba the year before.',
      'Sara said that she would visit Aqaba the next year.',
    ],
    correctIndex: 2,
    explanationAr: 'الماضي البسيط (visited) يتراجع إلى الماضي التام (had visited)، و(last year) تصبح (the year before).',
  },
  {
    id: 'rq3',
    category: 'statement',
    direct: 'Zaid said, "I will finish my homework tonight."',
    ar: 'اختر التحويل الصحيح للمستقبل بـ will:',
    options: [
      'Zaid said that he would finish his homework that night.',
      'Zaid said that he will finish his homework that night.',
      'Zaid said that he would finished his homework tonight.',
      'Zaid said that he finished his homework that night.',
    ],
    correctIndex: 0,
    explanationAr: 'تتراجع (will) إلى (would + المصدر)، ويتغير (my) إلى (his)، و(tonight) إلى (that night).',
  },
  {
    id: 'rq4',
    category: 'yes-no',
    direct: 'She asked me, "Do you like Arabic poetry?"',
    ar: 'اختر التحويل الصحيح لسؤال نعم/لا:',
    options: [
      'She asked me did I like Arabic poetry.',
      'She asked me if did I like Arabic poetry.',
      'She asked me if I like Arabic poetry?',
      'She asked me if I liked Arabic poetry.',
    ],
    correctIndex: 3,
    explanationAr: 'في أسئلة نعم/لا نحذف (Do)، نربط بـ (if)، نُبقي الترتيب الخبري (I liked)، ونضع نقطة بدل علامة الاستفهام.',
  },
  {
    id: 'rq5',
    category: 'yes-no',
    direct: 'Omar asked Layla, "Have you read this novel?"',
    ar: 'اختر التحويل الصحيح لسؤال المضارع التام:',
    options: [
      'Omar asked Layla whether she had read that novel.',
      'Omar asked Layla whether had she read that novel.',
      'Omar asked Layla if she has read this novel.',
      'Omar asked Layla that she had read that novel.',
    ],
    correctIndex: 0,
    explanationAr: 'نربط بـ (if/whether) وليس (that)، نقدم الفاعل (she) قبل (had read)، ونحوّل (this) إلى (that).',
  },
  {
    id: 'rq6',
    category: 'yes-no',
    direct: 'He asked us, "Can you come here tomorrow?"',
    ar: 'اختر التحويل الصحيح للسؤال بـ Can:',
    options: [
      'He asked us if could we go there the next day.',
      'He asked us if we could go there the next day.',
      'He asked us if we can come here tomorrow.',
      'He asked us to could go there the next day.',
    ],
    correctIndex: 1,
    explanationAr: 'يتراجع (can) إلى (could) بعد الفاعل (we)، وتتحول (here) إلى (there) و(tomorrow) إلى (the next day).',
  },
  {
    id: 'rq7',
    category: 'wh-question',
    direct: 'The teacher asked me, "Where do you keep your notes?"',
    ar: 'اختر التحويل الصحيح لسؤال أداة الاستفهام:',
    options: [
      'The teacher asked me where did I keep my notes.',
      'The teacher asked me where do I keep my notes.',
      'The teacher asked me where I kept my notes.',
      'The teacher asked me if where I kept my notes.',
    ],
    correctIndex: 2,
    explanationAr: 'نحتفظ بأداة الاستفهام (where) وحدها دون (if)، نحذف (do)، ونضع الفاعل ثم الماضي البسيط (I kept).',
  },
  {
    id: 'rq8',
    category: 'wh-question',
    direct: 'Nour asked Rami, "What are you doing now?"',
    ar: 'اختر التحويل الصحيح لسؤال المضارع المستمر:',
    options: [
      'Nour asked Rami what was he doing then.',
      'Nour asked Rami what he was doing then.',
      'Nour asked Rami what he is doing now.',
      'Nour asked Rami if what he was doing then.',
    ],
    correctIndex: 1,
    explanationAr: 'بعد (what) يأتي الفاعل (he) قبل الفعل (was doing) وليس العكس، وتتحول (now) إلى (then).',
  },
  {
    id: 'rq9',
    category: 'wh-question',
    direct: 'He asked her, "When did the plane land?"',
    ar: 'اختر التحويل الصحيح لسؤال الماضي البسيط:',
    options: [
      'He asked her when did the plane land.',
      'He asked her when had the plane landed.',
      'He asked her when the plane lands.',
      'He asked her when the plane had landed.',
    ],
    correctIndex: 3,
    explanationAr: 'نحذف (did)، نضع الفاعل (the plane) أولاً، ويتراجع الماضي البسيط إلى الماضي التام (had landed).',
  },
  {
    id: 'rq10',
    category: 'command',
    direct: 'The nurse told the patient, "Take this medicine twice a day."',
    ar: 'اختر التحويل الصحيح للأمر المثبت:',
    options: [
      'The nurse told the patient to take that medicine twice a day.',
      'The nurse told the patient that take that medicine twice a day.',
      'The nurse told the patient taking that medicine twice a day.',
      'The nurse told the patient took this medicine twice a day.',
    ],
    correctIndex: 0,
    explanationAr: 'في الأوامر المثبتة نستخدم (told + المفعول + to + المصدر)، ونحوّل (this) إلى (that).',
  },
  {
    id: 'rq11',
    category: 'command',
    direct: 'The officer told the driver, "Do not park here."',
    ar: 'اختر التحويل الصحيح للنهي:',
    options: [
      'The officer told the driver to not park here.',
      'The officer told the driver did not park there.',
      'The officer told the driver not to park there.',
      'The officer told the driver not parking there.',
    ],
    correctIndex: 2,
    explanationAr: 'الصيغة الصحيحة لنقل النهي هي (not to + المصدر) مع تحويل (here) إلى (there).',
  },
  {
    id: 'rq12',
    category: 'command',
    direct: 'Rami said to his friend, "Please lend me your dictionary."',
    ar: 'اختر التحويل الصحيح للطلب المهذّب:',
    options: [
      'Rami asked his friend please lend him his dictionary.',
      'Rami asked his friend to lend him his dictionary.',
      'Rami told his friend that lend me your dictionary.',
      'Rami asked his friend to lent him his dictionary.',
    ],
    correctIndex: 1,
    explanationAr: 'نحذف (please) ونستخدم (asked + المفعول + to + المصدر)، ونحول (me) إلى (him) و(your) إلى (his).',
  },
];

export function filterReportedItems(category: SpeechCategory | 'all'): ReportedItem[] {
  if (category === 'all') return [...REPORTED_ITEMS];
  return REPORTED_ITEMS.filter((item) => item.category === category);
}

export function getCategoryMeta(category: SpeechCategory): CategoryMeta {
  return SPEECH_CATEGORIES.find((c) => c.id === category) ?? SPEECH_CATEGORIES[0];
}

export function countChangesByKind(changes: readonly SpeechChange[]): Record<ChangeKind, number> {
  const counts: Record<ChangeKind, number> = {
    tense: 0,
    pronoun: 0,
    'time-place': 0,
    structure: 0,
  };
  for (const ch of changes) counts[ch.kind] += 1;
  return counts;
}
