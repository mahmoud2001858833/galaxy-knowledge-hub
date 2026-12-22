/**
 * Structured short drawing lessons grouped by skill.
 * Pure TypeScript: no React, no @/ imports.
 */

export type ArtLessonSkill =
  | 'foundations'
  | 'light-value'
  | 'perspective'
  | 'color'
  | 'composition'
  | 'observation';

export type ArtLessonDiagramId =
  | 'basic-forms'
  | 'shoulder-warmup'
  | 'grid-observation'
  | 'light-zones'
  | 'eraser-highlight'
  | 'perspective-vp'
  | 'color-harmony'
  | 'color-mixing'
  | 'ambient-light'
  | 'rule-of-thirds'
  | 'visual-balance'
  | 'mirror-review';

export interface ArtLesson {
  id: string;
  skill: ArtLessonSkill;
  title: string;
  termEn: string;
  diagram: ArtLessonDiagramId;
  diagramLabel: string;
  summary: string;
  keyPoint: string;
  exercise5Min: string;
  toolPath: string;
  toolLabel: string;
}

export const ART_LESSON_SKILLS: readonly { id: ArtLessonSkill; label: string }[] = [
  { id: 'foundations', label: 'الخط والبناء الهندسي' },
  { id: 'light-value', label: 'الضوء والظل والقيم' },
  { id: 'perspective', label: 'المنظور والعمق' },
  { id: 'color', label: 'اللون والتناغم' },
  { id: 'composition', label: 'التكوين والتصميم' },
  { id: 'observation', label: 'الملاحظة والمراجعة' },
];

export const ART_LESSONS: readonly ArtLesson[] = [
  {
    id: 'basic-forms',
    skill: 'foundations',
    title: 'تفكيك الأشكال المعقدة إلى مجسمات أولية',
    termEn: 'Basic 3D Forms',
    diagram: 'basic-forms',
    diagramLabel: 'رسم توضيحي لتحويل كرة وأسطوانة ومكعب إلى بناء جسم مركب',
    summary:
      'كل عنصر معقد كالرأس أو الإبريق أو المبنى يبدأ من أربعة مجسمات بسيطة: الكرة، الأسطوانة، المكعب، والمخروط. بناء الهيكل الأولي يضبط النسب قبل أي تفاصيل.',
    keyPoint: 'تخيل الصندوق الثلاثي الأبعاد المحيط بالجسم قبل رسم حوافه النهائية.',
    exercise5Min:
      'اختر ثلاثة أشياء على مكتبك الآن، وارسم كل واحد منها على هيئة مكعبات وأسطوانات وكرات فقط خلال خمس دقائق دون أي تفاصيل سطحية.',
    toolPath: '/btec/art/tools/proportions',
    toolLabel: 'افتح أداة نِسَب الوجه والجسم',
  },
  {
    id: 'shoulder-warmup',
    skill: 'foundations',
    title: 'الإحماء الحركي والرسم من الكتف',
    termEn: 'Line Confidence & Warm-up',
    diagram: 'shoulder-warmup',
    diagramLabel: 'مقارنة بين خطوط متقطعة من الأصابع وخطوط انسيابية طويلة من الكتف',
    summary:
      'رسم خطوط قصيرة متقطعة بحركة الأصابع يجعل الحواف مهتزة. تحريك الذراع من الكتف يمنحك خطوطا طويلة وواثقة ودوائر أكثر انتظاما.',
    keyPoint: 'خصّص ثلاث دقائق قبل كل جلسة رسم لخطوط متوازية ودوائر متكررة بسحبة واحدة.',
    exercise5Min:
      'املأ نصف ورقة بعشرة خطوط مستقيمة متوازية تصل بين نقطتين، ثم ارسم عشر دوائر متداخلة بحركة ذراع كاملة دون تقطيع الخط.',
    toolPath: '/btec/art/tools/sketch',
    toolLabel: 'افتح أداة الرسم السريع والإحماء',
  },
  {
    id: 'light-zones',
    skill: 'light-value',
    title: 'مناطق الضوء والظل الخمس على المجسم',
    termEn: 'Five Zones of Light & Shadow',
    diagram: 'light-zones',
    diagramLabel: 'مخطط كرة مضاءة يبين النور الساطع والدرجة الوسطى وخط الظل والضوء المنعكس والظل الساقط',
    summary:
      'الإضاءة هي التي تحوّل الدائرة المسطحة إلى كرة مجسمة. تتكرر على كل جسم خمس مناطق: النور الساطع، الدرجات الوسطى، خط الظل الأساسي، الضوء المنعكس، والظل الساقط.',
    keyPoint: 'حدّد موضع مصدر الضوء بسهم صغير في طرف الورقة قبل البدء بأي تظليل.',
    exercise5Min:
      'ارسم دائرتين متطابقتين، وظلّل الأولى بضوء قادم من الأعلى واليمين، والثانية بضوء قادم من اليسار، مع تعيين المناطق الخمس على كل منهما.',
    toolPath: '/btec/art/tools/light',
    toolLabel: 'افتح مختبر الضوء والظل',
  },
  {
    id: 'eraser-highlight',
    skill: 'light-value',
    title: 'استخدام الممحاة كأداة للضوء وسلّم القيم',
    termEn: 'Subtractive Highlighting & Value Scale',
    diagram: 'eraser-highlight',
    diagramLabel: 'سلم قيم متدرج من الأبيض إلى الداكن مع سحب بقع ضوء بالممحاة',
    summary:
      'الممحاة ليست لتصحيح الأخطاء فقط؛ إذ يمكنك تظليل المساحة بدرجة متوسطة ثم سحب بؤر الضوء اللامعة بالممحاة (خاصة الممحاة المعجونية) لبناء تباين نظيف.',
    keyPoint: 'قلم رصاص واحد بدرجات ضغط مختلفة يكفي لبناء سلم قيم من خمس درجات واضحة.',
    exercise5Min:
      'ارسم مستطيلا مقسما إلى خمس خانات، وتدرّج بقلم واحد من الأبيض إلى أغمق درجة، ثم اسحب بالممحاة خيط ضوء رفيعا عبر الخانة الرابعة.',
    toolPath: '/btec/art/tools/light',
    toolLabel: 'تدرّب على سلّم القيم في مختبر الضوء',
  },
  {
    id: 'perspective-vp',
    skill: 'perspective',
    title: 'خط الأفق ونقاط التلاشي وبناء العمق',
    termEn: 'Horizon Line & Vanishing Points',
    diagram: 'perspective-vp',
    diagramLabel: 'شبكة منظور بنقطة تلاش واحدة على خط الأفق مع مكعبات متقاربة نحوها',
    summary:
      'خط الأفق يمثل مستوى عين الناظر، وإليه تتجه كل الخطوط الأفقية المتوازية المبتعدة عنك لتلتقي في نقطة تلاش واحدة أو نقطتين. ضبط هذا الهيكل يمنع اعوجاج المباني.',
    keyPoint: 'ارسم خط الأفق أولا، وتأكد أن كل خط عمق يمر بنقطة التلاشي قبل إضافة النوافذ أو الأبواب.',
    exercise5Min:
      'ارسم خط أفق ونقطة تلاش في وسط الصفحة، ثم ابن ثلاثة صناديق: واحدا فوق خط الأفق، وواحدا عليه، وواحدا أسفله لتلاحظ كيف يتغير ما تراه من السطح.',
    toolPath: '/btec/art/tools/perspective',
    toolLabel: 'افتح مختبر المنظور',
  },
  {
    id: 'color-harmony',
    skill: 'color',
    title: 'عجلة الألوان والتناغم اللوني المقصود',
    termEn: 'Color Wheel & Harmony',
    diagram: 'color-harmony',
    diagramLabel: 'عجلة ألوان مبسطة توضح العلاقة المتكاملة والعلاقة المتجاورة',
    summary:
      'الألوان المتكاملة المتقابلة على العجلة تصنع تباينا قويا يجذب الانتباه، بينما تمنح الألوان المتجاورة هدوءا وانسجاما. اختيار علاقة واضحة قبل التلوين يمنع تشتت اللوحة.',
    keyPoint: 'اجعل لونا واحدا سائدا، ولونا ثانيا مساندا، ولونا ثالثا بمساحة صغيرة لنقطة التركيز.',
    exercise5Min:
      'ارسم شكلا بسيطا ثلاث مرات متجاورة، ولوّن الأول بألوان متجاورة، والثاني بلونين متكاملين، والثالث بلون واحد بدرجاته وقارن الأثر النفسي.',
    toolPath: '/btec/art/tools/color-wheel',
    toolLabel: 'افتح عجلة الألوان',
  },
  {
    id: 'color-mixing',
    skill: 'color',
    title: 'مزج الدرجات وضبط التشبع دون تغميق بالأسود',
    termEn: 'Color Mixing & Saturation',
    diagram: 'color-mixing',
    diagramLabel: 'شريط مزج يبين تهدئة اللون الساطع بإضافة قليل من لونه المكمل',
    summary:
      'تغميق الألوان بالأسود الخالص يجعلها باهتة ومسطحة في كثير من الأحيان. إضافة كمية صغيرة من اللون المكمل المقابل تخفض التشبع وتنتج ظلالا طبيعية غنية.',
    keyPoint: 'جرّب الوسائط المختلفة (رصاص، فحم، مائي، أكريليك) لتكتشف كيف يستجيب كل وسيط للمزج والطبقات.',
    exercise5Min:
      'خذ لونين متكاملين (مثل الأزرق والبرتقالي)، وامزج بينهما خمس خطوات متدرجة حتى تصل إلى درجة رمادية دافئة في المنتصف.',
    toolPath: '/btec/art/tools/palette',
    toolLabel: 'افتح أداة استخراج اللوحة اللونية',
  },
  {
    id: 'ambient-light',
    skill: 'color',
    title: 'أثر إضاءة المكان في الحكم على الألوان',
    termEn: 'Ambient Lighting & Color Judgment',
    diagram: 'ambient-light',
    diagramLabel: 'مقارنة مظهر بطاقة لون تحت ضوء أصفر دافئ مقابل ضوء نهار متوازن',
    summary:
      'الإضاءة الصفراء الدافئة تخدع العين فتجعلك ترى الدرجات الباردة أغمق مما هي عليه. ضوء النهار غير المباشر أو مصباح أبيض متوازن يظهر الألوان أقرب لحقيقتها.',
    keyPoint: 'عند الرسم ليلا، افحص تدرجاتك مرة ثانية في ضوء النهار قبل اعتماد النسخة النهائية.',
    exercise5Min:
      'ضع قطعة قماش أو غلاف كتاب قرب نافذة نهارية، ثم انقلها تحت مصباح غرفة أصفر ودوّن في سطرين كيف تغيّر لون الظل ولون الجزء المضاء.',
    toolPath: '/btec/art/tools/eye',
    toolLabel: 'افتح أداة تدريب العين على الألوان',
  },
  {
    id: 'rule-of-thirds',
    skill: 'composition',
    title: 'التكوين وقاعدة الأثلاث والفراغ السالب',
    termEn: 'Composition & Rule of Thirds',
    diagram: 'rule-of-thirds',
    diagramLabel: 'شبكة أثلاث 3 في 3 توضح نقطة التقاء بؤرة التركيز مع مساحة فراغ سالب متوازنة',
    summary:
      'تقسيم مساحة اللوحة إلى شبكة ثلاثية أفقيا وعموديا ووضع العنصر الرئيس عند أحد التقاطعات يمنح التكوين حركة وحيوية أكبر من وضعه دائما في المنتصف تماما.',
    keyPoint: 'الفراغ السالب حول العنصر ليس مساحة ضائعة؛ إنه يريح العين ويبرز الكتلة الرئيسة.',
    exercise5Min:
      'ارسم أربعة مستطيلات صغيرة بحجم البطاقة، وجرّب توزيع عنصر واحد وخط أفق في أربعة مواضع مختلفة داخلها، ثم اختر التكوين الأكثر اتزانا.',
    toolPath: '/btec/art/tools/composition',
    toolLabel: 'افتح أداة تكوين الصورة',
  },
  {
    id: 'visual-balance',
    skill: 'composition',
    title: 'التوازن والتباين والتسلسل البصري',
    termEn: 'Balance, Contrast & Hierarchy',
    diagram: 'visual-balance',
    diagramLabel: 'مخطط يوضح توازن كتلة كبيرة هادئة مع عنصر صغير عالي التباين',
    summary:
      'يمكن لمساحة صغيرة عالية التباين أن توازن كتلة كبيرة هادئة. التدرج في الحجم والتباين يحدد الترتيب الذي تقرأ به العين عناصر الرسمة أو الملصق.',
    keyPoint: 'اسأل زميلا ينظر إلى عملك لأول مرة: ما أول عنصر وقع عليه بصرك؟ لتتأكد من نجاح بؤرة التركيز.',
    exercise5Min:
      'رتّب ثلاث دوائر بأحجام مختلفة داخل إطار بحيث تقود العين من الأكبر إلى الأصغر بوضوح دون تشتت.',
    toolPath: '/btec/art/tools/principles',
    toolLabel: 'افتح أداة عناصر التصميم ومبادئه',
  },
  {
    id: 'grid-observation',
    skill: 'observation',
    title: 'الرسم من المشاهدة المباشرة والنقل بالشبكة',
    termEn: 'Observational Drawing & Grid Transfer',
    diagram: 'grid-observation',
    diagramLabel: 'شبكة مربعات مرقمة تنقل نسب شكل بدقة من المرجع إلى الورقة',
    summary:
      'العقل يميل إلى اختصار الأشكال إلى رموز محفوظة عند الرسم من الذاكرة. الملاحظة المباشرة وقياس الزوايا أو استخدام شبكة نقل يعلمان عينك رؤية النسب الحقيقية.',
    keyPoint: 'اقض نصف وقت التخطيط في النظر إلى الموضوع الفعلي ونصفه فقط في النظر إلى الورقة.',
    exercise5Min:
      'ضع كوبا أو مفتاحا أمامك، واقسم ورقتك إلى أربعة مربعات، وانقل حوافه بدقة بمقارنة موضع كل انحناء بالنسبة لخطوط الشبكة.',
    toolPath: '/btec/art/tools/grid',
    toolLabel: 'افتح أداة شبكة النقل والتكبير',
  },
  {
    id: 'mirror-review',
    skill: 'observation',
    title: 'فحص النسب بالانعكاس وحفظ دفتر التطور',
    termEn: 'Mirror Check & Sketchbook Practice',
    diagram: 'mirror-review',
    diagramLabel: 'مقارنة رسمة قبل الانعكاس الأفقي وبعده لكشف ميلان المحور والتناظر',
    summary:
      'بعد العمل المتواصل تعتاد العين على أخطاء الميلان والنسب. الابتعاد عن الرسمة دقائق أو فحصها منعكسة في مرآة يكشف الخلل فورا. كما أن حفظ الرسومات مؤرخة يوثّق تطورك الفعلي.',
    keyPoint: 'لا تمزق الصفحات التي لم تعجبك؛ اكتب التاريخ والملاحظة على هامشها لتقارنها بعملك بعد شهر.',
    exercise5Min:
      'اختر آخر رسمة أنجزتها، انظر إليها في مرآة أو اعكس صورتها أفقيا، ثم اكتب ملاحظتين محددتين فقط لتحسينهما في المحاولة القادمة.',
    toolPath: '/btec/art/tools/sketchbook',
    toolLabel: 'افتح دفتر الفنان لتوثيق تطورك',
  },
];
