/**
 * Curated drawing challenge prompts (64 prompts across 8 groups), artwork paint swatches,
 * timer maths and scanline flood-fill for the ArtChallenge tool.
 * Pure TypeScript: no React, no @/ imports.
 */

export type ArtPromptGroup =
  | 'still-life'
  | 'landscape'
  | 'character'
  | 'ornament'
  | 'design'
  | 'abstract'
  | 'story'
  | 'observation';

export type ArtPromptLevel = 'beginner' | 'intermediate' | 'advanced';

export interface ArtChallengePrompt {
  id: string;
  group: ArtPromptGroup;
  level: ArtPromptLevel;
  title: string;
  constraint: string;
  hint: string;
}

export interface ArtPaletteSwatch {
  id: string;
  nameAr: string;
  hex: string;
}

/** Artwork paper base colour (student artwork data, not UI chrome). */
export const ART_CANVAS_PAPER_HEX = '#ffffff';

/** Artwork paint palette swatches (student artwork data). */
export const ART_PALETTE_SWATCHES: readonly ArtPaletteSwatch[] = [
  { id: 'ink', nameAr: 'حبر داكن', hex: '#1a1f24' },
  { id: 'slate', nameAr: 'رمادي صخري', hex: '#5c6670' },
  { id: 'crimson', nameAr: 'قرمزي', hex: '#c0392b' },
  { id: 'terracotta', nameAr: 'طيني دافئ', hex: '#c96a3b' },
  { id: 'ochre', nameAr: 'مغرة ذهبية', hex: '#d49a2a' },
  { id: 'olive', nameAr: 'زيتوني', hex: '#4a6b3d' },
  { id: 'teal', nameAr: 'فيروزي داكن', hex: '#1f7a7a' },
  { id: 'cobalt', nameAr: 'أزرق كوبالت', hex: '#265c99' },
  { id: 'indigo', nameAr: 'نيلي', hex: '#3d3b8e' },
  { id: 'plum', nameAr: 'أرجواني', hex: '#8c3b6d' },
  { id: 'sand', nameAr: 'رملي فاتح', hex: '#e6c999' },
  { id: 'paper', nameAr: 'أبيض', hex: '#ffffff' },
];

export const ART_PROMPT_GROUPS: readonly { id: ArtPromptGroup; label: string; en: string }[] = [
  { id: 'still-life', label: 'طبيعة صامتة', en: 'Still Life' },
  { id: 'landscape', label: 'منظر', en: 'Landscape' },
  { id: 'character', label: 'شخصية', en: 'Character' },
  { id: 'ornament', label: 'زخرفة', en: 'Ornament' },
  { id: 'design', label: 'تصميم', en: 'Design' },
  { id: 'abstract', label: 'تجريد', en: 'Abstract' },
  { id: 'story', label: 'قصة', en: 'Story' },
  { id: 'observation', label: 'ملاحظة من الواقع', en: 'Observation' },
];

export const ART_PROMPT_LEVELS: readonly { id: ArtPromptLevel; label: string }[] = [
  { id: 'beginner', label: 'مبتدئ' },
  { id: 'intermediate', label: 'متوسط' },
  { id: 'advanced', label: 'متقدم' },
];

export const ART_DURATION_OPTIONS: readonly { id: string; minutes: number | null; label: string }[] = [
  { id: '10', minutes: 10, label: '10 دقائق' },
  { id: '20', minutes: 20, label: '20 دقيقة' },
  { id: '30', minutes: 30, label: '30 دقيقة' },
  { id: '60', minutes: 60, label: '60 دقيقة' },
  { id: 'none', minutes: null, label: 'بلا مؤقت' },
];

export const ART_CHALLENGE_PROMPTS: readonly ArtChallengePrompt[] = [
  // 1. طبيعة صامتة (8)
  {
    id: 'sl-1',
    group: 'still-life',
    level: 'beginner',
    title: 'إبريق شاي معدني وكوب زجاجي على صينية في مطبخ البيت',
    constraint: 'بلونين فقط',
    hint: 'ابدأ برسم محور عمودي في وسط الإبريق لضبط التناظر قبل إضافة المقبض والظل.',
  },
  {
    id: 'sl-2',
    group: 'still-life',
    level: 'beginner',
    title: 'ثلاث حبات رمان إحداها مقسومة على طبق خزفي',
    constraint: 'دون استخدام الممحاة',
    hint: 'استخدم خطوطا خفيفة في البداية، ثم كثّف التباين عند بذور الرمان اللامعة.',
  },
  {
    id: 'sl-3',
    group: 'still-life',
    level: 'beginner',
    title: 'حقيبة مدرسية مفتوحة تخرج منها دفاتر وأقلام ومسطرة',
    constraint: 'بخطوط مستقيمة فقط في البناء الأولي',
    hint: 'عامل الحقيبة والدفاتر كصناديق متداخلة، ثم ليّن الزوايا لاحقا.',
  },
  {
    id: 'sl-4',
    group: 'still-life',
    level: 'intermediate',
    title: 'وعاء زيت زيتون وخبز طابون وحبات زيتون على طاولة خشبية',
    constraint: 'بإضاءة جانبية قوية من اليمين',
    hint: 'اجعل الظلال الساقطة طويلة نحو اليسار واترك بقع ضوء بيضاء على الزجاج.',
  },
  {
    id: 'sl-5',
    group: 'still-life',
    level: 'intermediate',
    title: 'سماعات رأس وكتاب مفتوح وكوب قهوة بجانب نافذة',
    constraint: 'بثلاث درجات لونية فقط (فاتح، متوسط، داكن)',
    hint: 'رتّب العناصر في مثلث بصري يوجّه العين من الكوب إلى صفحات الكتاب.',
  },
  {
    id: 'sl-6',
    group: 'still-life',
    level: 'intermediate',
    title: 'صندوق بهارات مفتوح وملعقة خشبية في ركن المطبخ',
    constraint: 'دون رفع القلم في التخطيط الأولي',
    hint: 'ارسم الكتلة العامة للصندوق بخط متصل، ثم وزّع ألوان البهارات الدافئة.',
  },
  {
    id: 'sl-7',
    group: 'still-life',
    level: 'advanced',
    title: 'أدوات رسم مبعثرة (فرش، علب ألوان، كوب ماء يعكس الألوان)',
    constraint: 'بلوحة ألوان متكاملة (لون وضده فقط)',
    hint: 'ركز على انكسار شكل الفرشاة داخل الماء لزيادة الإقناع البصري.',
  },
  {
    id: 'sl-8',
    group: 'still-life',
    level: 'advanced',
    title: 'فانوس نحاسي قديم مضاء بجانب قماش مطوي فوق طاولة داكنة',
    constraint: 'مصدر الضوء الوحيد من داخل الفانوس',
    hint: 'ابدأ بخلفية داكنة، ثم ابن الإشعاع الدافئ بالتدريج على ثنيات القماش.',
  },

  // 2. منظر (8)
  {
    id: 'ls-1',
    group: 'landscape',
    level: 'beginner',
    title: 'جبال وادي رم الرملية عند الغروب مع أثر خطوات على الرمل',
    constraint: 'بأربع درجات من الدافئ إلى الداكن فقط',
    hint: 'اجعل الجبال البعيدة أفتح وأقل تفصيلا من الصخور القريبة لإظهار العمق.',
  },
  {
    id: 'ls-2',
    group: 'landscape',
    level: 'beginner',
    title: 'شاطئ البحر الميت وتكوينات الملح البيضاء أمام الجبال المقابلة',
    constraint: 'خط الأفق في الثلث العلوي من اللوحة',
    hint: 'أعط المساحة الأكبر لتفاصيل الملح وانعكاس السماء على سطح الماء الساكن.',
  },
  {
    id: 'ls-3',
    group: 'landscape',
    level: 'beginner',
    title: 'تلة تكسوها أشجار الزيتون وسور حجري قصير بعد المطر',
    constraint: 'بضربات فرشاة قصيرة ومتجاورة',
    hint: 'نوّع درجات الأخضر بين أوراق الزيتون الفضية والأرض المبللة الداكنة.',
  },
  {
    id: 'ls-4',
    group: 'landscape',
    level: 'intermediate',
    title: 'درج حجري ضيق بين بيوت قديمة تتدلى فوقه نباتات متسلقة',
    constraint: 'بمنظور نقطة تلاش واحدة',
    hint: 'حدّد نقطة التلاشي عند أعلى الدرج واجعل حواف الجدران تتجه إليها.',
  },
  {
    id: 'ls-5',
    group: 'landscape',
    level: 'intermediate',
    title: 'ساحة المدرسة صباحا مع ظلال طويلة للأشجار والأعمدة',
    constraint: 'الألوان الباردة للظلال والدافئة للشمس',
    hint: 'استخدم الأزرق والرمادي في الظلال بدل الأسود الخالص لتبدو الإضاءة حية.',
  },
  {
    id: 'ls-6',
    group: 'landscape',
    level: 'intermediate',
    title: 'سوق شعبي مسقوف تتسلل إليه خيوط ضوء من فتحات السقف',
    constraint: 'التركيز على تباين حزم الضوء مع الظل',
    hint: 'ارسم حزم الضوء المائلة أولا ثم ضع تفاصيل البسطات في المناطق المضاءة.',
  },
  {
    id: 'ls-7',
    group: 'landscape',
    level: 'advanced',
    title: 'منظر لمدينة جبلية ليلا من شرفة عالية مع أضواء الشوارع',
    constraint: 'بألوان داكنة وبؤرة ضوء ذهبية واحدة',
    hint: 'تجنب رسم كل نافذة؛ استخدم مجموعات من النقاط المضيئة المتقاربة.',
  },
  {
    id: 'ls-8',
    group: 'landscape',
    level: 'advanced',
    title: 'جسر قديم فوق واد ضبابي في الصباح الباكر',
    constraint: 'ثلاث طبقات واضحة: مقدمة ووسط وخلفية',
    hint: 'خفّض التباين تدريجيا في الطبقتين الوسطى والخلفية لمحاكاة الضباب.',
  },

  // 3. شخصية (8)
  {
    id: 'ch-1',
    group: 'character',
    level: 'beginner',
    title: 'بائع خضار مبتسم في سوق الحي يحمل صندوقا خشبيا',
    constraint: 'التركيز على تعبير الوجه وحركة اليدين',
    hint: 'ابدأ بكتلة الرأس والكتفين وبسّط ملامح الوجه قبل تفاصيل الملابس.',
  },
  {
    id: 'ch-2',
    group: 'character',
    level: 'beginner',
    title: 'طالبة ترتدي سماعات وتقرأ في مكتبة المدرسة',
    constraint: 'بزاوية جانبية ثلاثة أرباع',
    hint: 'راع انحناءة الرقبة نحو الكتاب؛ هي التي تعطي الإحساس بالتركيز.',
  },
  {
    id: 'ch-3',
    group: 'character',
    level: 'beginner',
    title: 'حرفي يصنع الفخار على الدولاب بيدين مكسوتين بالطين',
    constraint: 'بأشكال دائرية وانسيابية غالبة',
    hint: 'ارسم اتجاه حركة الدولاب بخطوط خفيفة حول الإناء لإبراز الدوران.',
  },
  {
    id: 'ch-4',
    group: 'character',
    level: 'intermediate',
    title: 'شخصية خيالية لمستكشفة صحراء تحمل خريطة وبوصلة قديمة',
    constraint: 'ثلاثة ألوان رئيسة للزي كله',
    hint: 'اختبر صورة ظلية واضحة للشخصية حتى يمكن تمييزها من شكلها الخارجي فقط.',
  },
  {
    id: 'ch-5',
    group: 'character',
    level: 'intermediate',
    title: 'لاعب كرة قدم في لحظة تسديد الكرة في ملعب ترابي',
    constraint: 'ارسم خط الحركة (Line of Action) أولا',
    hint: 'ميل الجذع واتجاه القدمين يحددان قوة الحركة أكثر من تفاصيل الملابس.',
  },
  {
    id: 'ch-6',
    group: 'character',
    level: 'intermediate',
    title: 'بورتريه لشخص يضع نظارة تعكس مشهد نافذة أمامه',
    constraint: 'بلون واحد بدرجاته (أحادي اللون)',
    hint: 'قسّم الوجه إلى مساحات ظل ونور كبيرة قبل رسم إطار النظارة.',
  },
  {
    id: 'ch-7',
    group: 'character',
    level: 'advanced',
    title: 'موسيقي يعزف على العود تحت إضاءة مسرحية علوية',
    constraint: 'زاوية نظر منخفضة نحو الأعلى',
    hint: 'الزاوية المنخفضة تكبّر الكتفين والعود وتمنح الشخصية حضورا قويا.',
  },
  {
    id: 'ch-8',
    group: 'character',
    level: 'advanced',
    title: 'ثلاث تعبيرات وجه مختلفة للشخصية نفسها (دهشة، تركيز، فرح)',
    constraint: 'حافظ على ثبات نسب الرأس والعينين في اللقطات الثلاث',
    hint: 'التغيير الحقيقي يأتي من الحاجبين ومحيط العينين وزوايا الفم.',
  },

  // 4. زخرفة (8)
  {
    id: 'or-1',
    group: 'ornament',
    level: 'beginner',
    title: 'شريط تطريز مستوحى من الغرزة المتقاطعة لحافة دفتر',
    constraint: 'بلونين متباينين على خلفية فاتحة',
    hint: 'قسّم الشريط إلى مربعات متساوية وكرّر وحدة مثلثة أو معينية بانتظام.',
  },
  {
    id: 'or-2',
    group: 'ornament',
    level: 'beginner',
    title: 'بلاطة أرضية قديمة بنقش نجمي متناظر من أربعة أرباع',
    constraint: 'تناظر تام حول المركز',
    hint: 'ارسم المحورين الأفقي والعمودي والقطرين أولا لتضمن اتزان النقش.',
  },
  {
    id: 'or-3',
    group: 'ornament',
    level: 'beginner',
    title: 'إطار زخرفي نباتي مستوحى من أوراق الزيتون والسنابل',
    constraint: 'بسماكتين مختلفتين للخط فقط',
    hint: 'اجعل الخط السميك للسيقان الرئيسة والخط الرفيع لعروق الأوراق.',
  },
  {
    id: 'or-4',
    group: 'ornament',
    level: 'intermediate',
    title: 'وحدة زخرفية هندسية مثمنة قابلة للتكرار على قماش',
    constraint: 'بأداة الخط المستقيم والتعبئة فقط',
    hint: 'تأكد من أن الأطراف الأربعة للوحدة تتصل ببعضها بسلاسة عند التكرار.',
  },
  {
    id: 'or-5',
    group: 'ornament',
    level: 'intermediate',
    title: 'تصميم غلاف صحن خزفي بنقوش دائرية متحدة المركز',
    constraint: 'ثلاث حلقات متدرجة من البسيط إلى الكثيف',
    hint: 'اترك فراغا مريحا بين الحلقات حتى لا يزدحم النقش بصريا.',
  },
  {
    id: 'or-6',
    group: 'ornament',
    level: 'intermediate',
    title: 'زخرفة شباك حجري تقليدي بتداخل أقواس ومعينات',
    constraint: 'باستخدام الفراغ السالب كعنصر أساسي',
    hint: 'فكّر في الضوء الذي سيمر عبر الفتحات بقدر تفكيرك في الحجر نفسه.',
  },
  {
    id: 'or-7',
    group: 'ornament',
    level: 'advanced',
    title: 'فسيفساء مستوحاة من ألوان الحجر الطبيعي في أرضية أثرية',
    constraint: 'تشكيل الصورة بمربعات صغيرة منفصلة',
    hint: 'وجّه صفوف المربعات لتتبع انحناءات الشكل الرئيس بدل وضعها أفقية فقط.',
  },
  {
    id: 'or-8',
    group: 'ornament',
    level: 'advanced',
    title: 'شعار زخرفي دائري يجمع بين الخط الهندسي وزهرة السوسنة السوداء',
    constraint: 'يعمل بوضوح بالأسود والأبيض فقط',
    hint: 'اختبر التصميم من بعيد: يجب أن تبقى الكتلة الرئيسة واضحة بلا تفاصيل زائدة.',
  },

  // 5. تصميم (8)
  {
    id: 'ds-1',
    group: 'design',
    level: 'beginner',
    title: 'ملصق ليوم القراءة في المدرسة بعنوان بارز ورمز بصري واحد',
    constraint: 'ثلاثة ألوان كحد أقصى وهامش أبيض واضح',
    hint: 'اجعل العنصر الأكبر هو الرمز أو العنوان، ولا توزّع العناصر بأحجام متساوية.',
  },
  {
    id: 'ds-2',
    group: 'design',
    level: 'beginner',
    title: 'تصميم غلاف دفتر لمادة الفن والتصميم يعبر عن أدواتك',
    constraint: 'استخدام أشكال هندسية مسطحة فقط',
    hint: 'وزّع الكتل الملونة بحيث تترك مساحة واضحة ومقروءة للعنوان.',
  },
  {
    id: 'ds-3',
    group: 'design',
    level: 'beginner',
    title: 'مجموعة من أربع أيقونات متجانسة لتطبيق تنظيم وقت الطالب',
    constraint: 'نفس سماكة الخط في الأيقونات الأربع',
    hint: 'ارسم الأيقونات الأربع داخل مربعات متساوية الحجم لتبدو عائلة واحدة.',
  },
  {
    id: 'ds-4',
    group: 'design',
    level: 'intermediate',
    title: 'ملصق توعوي لترشيد المياه في المدرسة والمنزل',
    constraint: 'فكرة بصرية واحدة توصل الرسالة بلا نص طويل',
    hint: 'استعمل استعارة بصرية بسيطة مثل قطرة ماء تحتوي مشهدا مصغرا.',
  },
  {
    id: 'ds-5',
    group: 'design',
    level: 'intermediate',
    title: 'تصميم عبوة عسل جبلي محلي بواجهة أمامية أنيقة',
    constraint: 'التوازن غير المتناظر في توزيع العناصر',
    hint: 'اربط لون العبوة بالطبيعة الدافئة واترك مساحة للوضوح والقراءة.',
  },
  {
    id: 'ds-6',
    group: 'design',
    level: 'intermediate',
    title: 'تذكرة دخول لمعرض فني طلابي بمقاس أفقي مستطيل',
    constraint: 'تقسيم التذكرة إلى قسمين بتسلسل بصري واضح',
    hint: 'أبرز اسم المعرض وتاريخه بحجم أكبر من التفاصيل الثانوية.',
  },
  {
    id: 'ds-7',
    group: 'design',
    level: 'advanced',
    title: 'ملصق لمهرجان ثقافي يجمع بين العمارة الحجرية والخط الهندسي',
    constraint: 'بشبكة أعمدة واضحة وتباين عال',
    hint: 'جرّب تداخل الشكل المعماري مع المساحات اللونية لخلق إيقاع بصري.',
  },
  {
    id: 'ds-8',
    group: 'design',
    level: 'advanced',
    title: 'تصميم خريطة إرشادية مصورة لممرات المدرسة ومرافقها',
    constraint: 'مفتاح رموز بسيط بأربعة ألوان مميزة',
    hint: 'بسّط المسارات إلى خطوط واضحة ومستقيمة يسهل تتبعها في ثوان.',
  },

  // 6. تجريد (8)
  {
    id: 'ab-1',
    group: 'abstract',
    level: 'beginner',
    title: 'تكوين تجريدي يعبر عن هدوء الصباح الباكر',
    constraint: 'خطوط أفقية ومنحنية فقط',
    hint: 'اختر ألوانا هادئة متجاورة واجعل المساحات المفتوحة أكبر من التفاصيل.',
  },
  {
    id: 'ab-2',
    group: 'abstract',
    level: 'beginner',
    title: 'إيقاع بصري مستوحى من صوت المطر على زجاج النافذة',
    constraint: 'نقاط وخطوط مائلة متكررة فقط',
    hint: 'غيّر المسافات بين الخطوط لإنشاء إحساس بالسرعة والتوقف.',
  },
  {
    id: 'ab-3',
    group: 'abstract',
    level: 'beginner',
    title: 'توازن بين دائرة واحدة كبيرة ومجموعة مثلثات صغيرة',
    constraint: 'لونان محايدان ولون واحد بارز',
    hint: 'ضع اللون البارز في أصغر مساحة لتختبر كيف يجذب العين بقوة.',
  },
  {
    id: 'ab-4',
    group: 'abstract',
    level: 'intermediate',
    title: 'تجريد هندسي لحركة السير والضجيج في شارع مزدحم',
    constraint: 'زوايا حادة وخطوط متقاطعة فقط',
    hint: 'تقاطع الخطوط القطرية يخلق إحساسا فوريا بالطاقة والازدحام.',
  },
  {
    id: 'ab-5',
    group: 'abstract',
    level: 'intermediate',
    title: 'ترجمة قطعة موسيقية هادئة إلى مساحات لونية متداخلة',
    constraint: 'باستخدام أداة قلم التحديد الشفاف لتراكب الطبقات',
    hint: 'دع الطبقات الشفافة تتقاطع لتوليد درجات جديدة دون إضافة ألوان كثيرة.',
  },
  {
    id: 'ab-6',
    group: 'abstract',
    level: 'intermediate',
    title: 'تباين بين الخشن والناعم في لوحة تجريدية مقسومة',
    constraint: 'بلون واحد فقط مع تنوع الملمس والسماكة',
    hint: 'قارن بين ضربات قصيرة متقطعة في جهة وخطوط طويلة ناعمة في الجهة الأخرى.',
  },
  {
    id: 'ab-7',
    group: 'abstract',
    level: 'advanced',
    title: 'تجريد لطبقات الصخور الرسوبية في واد صحراوي',
    constraint: 'سبع طبقات متفاوتة العرض والإيقاع',
    hint: 'تجنب جعل الطبقات متساوية الارتفاع؛ التفاوت هو ما يصنع الجاذبية.',
  },
  {
    id: 'ab-8',
    group: 'abstract',
    level: 'advanced',
    title: 'تكوين يعبر عن التوتر ثم الانفراج في اللوحة نفسها',
    constraint: 'ثلث مزدحم بالعناصر وثلثان هادئان',
    hint: 'استخدم الكثافة العالية في ركن واحد ثم أفرغ الحركة تدريجيا نحو الفضاء الواسع.',
  },

  // 7. قصة (8)
  {
    id: 'st-1',
    group: 'story',
    level: 'beginner',
    title: 'لحظة العثور على مفتاح قديم مدفون في حديقة البيت',
    constraint: 'لقطة قريبة تركز على اليد والمفتاح',
    hint: 'أحط المفتاح بتفاصيل التراب وأوراق الشجر لتوحي بقدمه.',
  },
  {
    id: 'st-2',
    group: 'story',
    level: 'beginner',
    title: 'حقيبة سفر متروكة على رصيف محطة حافلات قبيل الغروب',
    constraint: 'دون رسم أي شخص في المشهد',
    hint: 'دع الأشياء الصغيرة بجانب الحقيبة (تذكرة، وشاح، ظل) تحكي من كان هنا.',
  },
  {
    id: 'st-3',
    group: 'story',
    level: 'beginner',
    title: 'قصة قصيرة من ثلاثة إطارات متتابعة لرحلة بذرة حتى تصبح شجرة',
    constraint: 'قسّم اللوحة إلى ثلاثة مربعات متساوية',
    hint: 'غيّر حجم اللقطة بين الإطارات: قريبة، ثم متوسطة، ثم واسعة.',
  },
  {
    id: 'st-4',
    group: 'story',
    level: 'intermediate',
    title: 'رسالة ورقية تطير من نافذة صف نحو ساحة المدرسة',
    constraint: 'مسار حركة واضح يربط بين نقطتين في اللوحة',
    hint: 'اجعل النافذة في الأعلى والورقة المتطايرة تتدرج في الحجم نحو الساحة.',
  },
  {
    id: 'st-5',
    group: 'story',
    level: 'intermediate',
    title: 'دكان صغير لبيع الكتب المستعملة يضاء مصباحه في ليلة ماطرة',
    constraint: 'تباين بين دفء الداخل وبرودة الخارج',
    hint: 'اجعل الزجاج يعكس أضواء الشارع بينما يبرز الدفء الأصفر من الداخل.',
  },
  {
    id: 'st-6',
    group: 'story',
    level: 'intermediate',
    title: 'قطة تجلس على سور حجري تراقب طائرا فوق سطح مجاور',
    constraint: 'خط نظر واضح بين العنصرين',
    hint: 'اترك فراغا بين القطة والطائر على خط قطري ليقرأ المشاهد التوتر بينهما.',
  },
  {
    id: 'st-7',
    group: 'story',
    level: 'advanced',
    title: 'مخترع شاب في غرفته يعمل على نموذج طائرة ورقية ضخمة',
    constraint: 'إضاءة درامية من مصباح المكتب فقط',
    hint: 'استخدم تفاصيل الغرفة (رسومات على الجدار، أدوات) لتقديم الشخصية.',
  },
  {
    id: 'st-8',
    group: 'story',
    level: 'advanced',
    title: 'تتابع أربع لقطات لقصة صامتة عن مشاركة مظلة في يوم ممطر',
    constraint: 'قصة مفهومة بالكامل دون أي كلمة مكتوبة',
    hint: 'اعتمد على لغة الجسد والمسافة بين الشخصيتين لإيصال التحول في القصة.',
  },

  // 8. ملاحظة من الواقع (8)
  {
    id: 'ob-1',
    group: 'observation',
    level: 'beginner',
    title: 'ارسم يدك اليسرى (أو غير الكاتبة) وهي تمسك قلما',
    constraint: 'دون النظر إلى الورقة لأول دقيقتين (رسم كفاف أعمى)',
    hint: 'بطّئ حركة عينك على حواف الأصابع ودع يدك تتبعها ببطء وصبر.',
  },
  {
    id: 'ob-2',
    group: 'observation',
    level: 'beginner',
    title: 'حذاؤك الرياضي موضوع بزاوية مائلة أمامك على الأرض',
    constraint: 'ابدأ بقياس النسبة بين الطول والارتفاع بالقلم',
    hint: 'لاحظ شكل الفراغ بين الأربطة والنعل بدل أن ترسم ما تتخيله عن الحذاء.',
  },
  {
    id: 'ob-3',
    group: 'observation',
    level: 'beginner',
    title: 'زاوية من مكتبك الدراسي كما تراها الآن بكل ما عليها',
    constraint: 'الالتزام بالرسم من المشاهدة المباشرة دون حذف الفوضى',
    hint: 'الأشياء المتداخلة تمنح الرسمة صدقا وعمقا؛ ارسم القريب أولا ثم ما خلفه.',
  },
  {
    id: 'ob-4',
    group: 'observation',
    level: 'intermediate',
    title: 'ثنيات ستارة أو قميص معلق على كرسي بجانب مصدر ضوء',
    constraint: 'بالتظليل التدريجي دون خطوط تحديد خارجية داكنة',
    hint: 'ابحث عن الحواف الحادة والناعمة للظل داخل كل ثنية قماش.',
  },
  {
    id: 'ob-5',
    group: 'observation',
    level: 'intermediate',
    title: 'ما تراه من أقرب نافذة الآن مع إطار النافذة نفسه',
    constraint: 'إطار النافذة يشكل بروازا طبيعيا للمشهد',
    hint: 'اجعل الإطار الداخلي أغمق قليلا ليبرز سطوع المشهد الخارجي.',
  },
  {
    id: 'ob-6',
    group: 'observation',
    level: 'intermediate',
    title: 'انعكاس غرفتك على سطح ملعقة معدنية أو كوب زجاجي',
    constraint: 'ارسم الأشكال المشوهة كما تراها لا كما تعرفها',
    hint: 'ركّز على مساحات الضوء والظل المنحنية دون محاولة تصحيحها.',
  },
  {
    id: 'ob-7',
    group: 'observation',
    level: 'advanced',
    title: 'نبتة منزلية في أصيص مع دراسة دقيقة للفراغات بين الأوراق',
    constraint: 'ارسم الفراغ السالب حول الأوراق أولا',
    hint: 'رسم أشكال الفراغ بين الأوراق يضبط زواياها وأحجامها بدقة مفاجئة.',
  },
  {
    id: 'ob-8',
    group: 'observation',
    level: 'advanced',
    title: 'بورتريه ذاتي سريع أمام مرآة مع إضاءة من جانب واحد',
    constraint: 'في عشرين دقيقة مع الحفاظ على الخطوط البنائية',
    hint: 'قِس المسافة بين العينين وعرض الأنف مقارنة بارتفاع الوجه قبل التظليل.',
  },
];

export function filterPrompts(
  group: ArtPromptGroup | 'all',
  level: ArtPromptLevel | 'all',
): ArtChallengePrompt[] {
  return ART_CHALLENGE_PROMPTS.filter(
    (p) => (group === 'all' || p.group === group) && (level === 'all' || p.level === level),
  );
}

/** Pick a prompt from the filtered pool, avoiding the immediately previous id when possible. */
export function pickNextPrompt(
  pool: readonly ArtChallengePrompt[],
  excludeId?: string | null,
  seed = Math.random(),
): ArtChallengePrompt {
  const safePool = pool.length > 0 ? pool : ART_CHALLENGE_PROMPTS;
  const candidates =
    excludeId && safePool.length > 1 ? safePool.filter((p) => p.id !== excludeId) : safePool;
  const idx = Math.min(candidates.length - 1, Math.floor(Math.max(0, Math.min(0.999999, seed)) * candidates.length));
  return candidates[idx];
}

/** Compute remaining whole seconds from a wall-clock target timestamp (tab-sleep safe). */
export function computeRemainingSeconds(endAtMs: number | null, nowMs: number): number {
  if (endAtMs === null) return 0;
  return Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function hexToRgba(hex: string): [number, number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [26, 31, 36, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/**
 * Iterative scanline flood fill on raw pixel buffer.
 * Returns true if any pixel changed.
 */
export function floodFillImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillRgba: [number, number, number, number],
  tolerance = 32,
): boolean {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= width || sy < 0 || sy >= height) return false;

  const startOffset = (sy * width + sx) * 4;
  const sr = data[startOffset];
  const sg = data[startOffset + 1];
  const sb = data[startOffset + 2];
  const sa = data[startOffset + 3];

  const [fr, fg, fb, fa] = fillRgba;
  if (
    Math.abs(sr - fr) <= 2 &&
    Math.abs(sg - fg) <= 2 &&
    Math.abs(sb - fb) <= 2 &&
    Math.abs(sa - fa) <= 2
  ) {
    return false;
  }

  const visited = new Uint8Array(width * height);
  const matches = (pixelIdx: number): boolean => {
    if (visited[pixelIdx]) return false;
    const o = pixelIdx * 4;
    return (
      Math.abs(data[o] - sr) <= tolerance &&
      Math.abs(data[o + 1] - sg) <= tolerance &&
      Math.abs(data[o + 2] - sb) <= tolerance &&
      Math.abs(data[o + 3] - sa) <= tolerance
    );
  };

  const stack: number[] = [sx, sy];
  let changed = false;

  while (stack.length > 0) {
    const y = stack.pop()!;
    let x = stack.pop()!;

    while (x >= 0 && matches(y * width + x)) {
      x -= 1;
    }
    x += 1;

    let spanAbove = false;
    let spanBelow = false;

    while (x < width && matches(y * width + x)) {
      const idx = y * width + x;
      visited[idx] = 1;
      const o = idx * 4;
      data[o] = fr;
      data[o + 1] = fg;
      data[o + 2] = fb;
      data[o + 3] = fa;
      changed = true;

      if (y > 0) {
        const upMatches = matches((y - 1) * width + x);
        if (!spanAbove && upMatches) {
          stack.push(x, y - 1);
          spanAbove = true;
        } else if (spanAbove && !upMatches) {
          spanAbove = false;
        }
      }

      if (y < height - 1) {
        const downMatches = matches((y + 1) * width + x);
        if (!spanBelow && downMatches) {
          stack.push(x, y + 1);
          spanBelow = true;
        } else if (spanBelow && !downMatches) {
          spanBelow = false;
        }
      }

      x += 1;
    }
  }

  return changed;
}
