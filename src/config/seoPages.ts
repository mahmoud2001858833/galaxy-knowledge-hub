/**
 * Search-engine text for the public pages: the title, description and intro that crawlers and link
 * previews (WhatsApp, Facebook, X) see before JavaScript runs. Plain data with no imports, so the
 * build plugin in `scripts/seo/seoPagesPlugin.ts` can read it. Paths must be real, public, non-redirect
 * routes from App.tsx; the plugin checks this at build time.
 * The section structure itself still lives in `platformSections.ts`.
 */

export interface SeoPage {
  path: string;
  /** Without the site name; the plugin appends « | آفاق العلم ». */
  title: string;
  /** 110–160 characters, Modern Standard Arabic. */
  description: string;
  /** Parent path for the breadcrumb (omit for top-level pages). */
  parent?: string;
  priority?: number;
}

export const SEO_PAGES: SeoPage[] = [
  // ── التعلّم والمنهاج ──
  { path: '/learn', title: 'التعلّم والمنهاج الأردني', priority: 0.9,
    description: 'ادرس مواد المنهاج الأردني من الصف السابع حتى التوجيهي: دروس وملخصات ومساعد ذكي وتجارب تفاعلية وبنك أسئلة لكل مادة على منصة آفاق العلم.' },
  { path: '/subjects', title: 'المواد الدراسية حسب الصف والوحدة', parent: '/learn', priority: 0.9,
    description: 'اختر مادتك وصفك لتصل إلى وحدات كتابك المدرسي وتجاربها وأدواتها: فيزياء وكيمياء وأحياء ورياضيات وعربي وإنجليزي وتربية إسلامية وفق المنهاج الأردني.' },
  { path: '/subjects/physics', title: 'الفيزياء للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'الفيزياء من الصف التاسع حتى التوجيهي: وحدات الكتاب المدرسي ومحاكاة تفاعلية للميكانيكا والكهرباء والبصريات والفيزياء الحديثة وأسئلة بنمط الوزارة.' },
  { path: '/subjects/chemistry', title: 'الكيمياء للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'الكيمياء وفق المنهاج الأردني: الجدول الدوري التفاعلي والتفاعلات الكيميائية والاتزان والكيمياء الكهربائية، مع تجارب افتراضية وأسئلة لكل وحدة.' },
  { path: '/subjects/biology', title: 'الأحياء للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'الأحياء من الصف التاسع حتى التوجيهي: الخلية والوراثة وجسم الإنسان والجهاز المناعي، مع محاكاة ثلاثية الأبعاد ومراجعة لكل وحدة من الكتاب المدرسي.' },
  { path: '/subjects/math', title: 'الرياضيات للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'الرياضيات وفق المنهاج الأردني: التفاضل والتكامل والهندسة والاحتمالات، مع رسم الدوال تفاعليًا وحلول خطوة بخطوة وتمارين لكل وحدة.' },
  { path: '/subjects/arabic', title: 'اللغة العربية: النحو والصرف والبلاغة', parent: '/subjects', priority: 0.8,
    description: 'اللغة العربية للمنهاج الأردني: النحو والصرف والبلاغة والعروض والأدب والنقد، مع الإعراب والتدريب على الكتابة وتصحيحها بمعايير الوزارة.' },
  { path: '/subjects/english', title: 'اللغة الإنجليزية للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'اللغة الإنجليزية للمنهاج الأردني: القواعد والمفردات والكتابة والقراءة، مع مساعد ذكي يشرح ويصحح ويدرّبك على أسئلة الامتحانات.' },
  { path: '/subjects/islamic', title: 'التربية الإسلامية للمنهاج الأردني', parent: '/subjects', priority: 0.8,
    description: 'التربية الإسلامية للمنهاج الأردني: السيرة النبوية والأحداث الهجرية والعصور الإسلامية والتلاوة والتفسير، مع مراجعة منظمة لكل وحدة.' },
  { path: '/islamic-education', title: 'التربية الإسلامية: السيرة والأحداث الهجرية', parent: '/learn', priority: 0.7,
    description: 'استكشف أحداث السيرة النبوية والتاريخ الإسلامي عامًا بعد عام، مع خط زمني تفاعلي للعصور الإسلامية يخدم منهاج التربية الإسلامية في الأردن.' },
  { path: '/btec', title: 'مسارات BTEC', parent: '/learn', priority: 0.8,
    description: 'مسارات BTEC في الأردن: تكنولوجيا المعلومات والبرمجة والفن والتصميم، مع وحدات ومهام وأدوات عملية ومشاريع طلابية حقيقية.' },
  { path: '/btec/information-technology', title: 'BTEC تكنولوجيا المعلومات', parent: '/btec', priority: 0.7,
    description: 'مسار BTEC لتكنولوجيا المعلومات: تعلّم البرمجة خطوة بخطوة، وأصلح الأخطاء البرمجية بمساعد ذكي، واطّلع على مشاريع طلاب المسار.' },
  { path: '/btec/it/programming', title: 'تعلّم البرمجة بالعربية', parent: '/btec/information-technology', priority: 0.7,
    description: 'منصة لتعلّم البرمجة بالعربية لطلاب BTEC والمدارس: دروس تفاعلية ومحرر شيفرة وتمارين من المستوى المبتدئ حتى بناء المشاريع.' },
  { path: '/btec/it/code-fixer', title: 'مصلّح الشيفرة البرمجية', parent: '/btec/information-technology', priority: 0.6,
    description: 'الصق شيفرتك البرمجية ليشرح لك المساعد الذكي سبب الخطأ ويقترح التصحيح خطوة بخطوة، بلغات بايثون وجافاسكربت وغيرها.' },
  { path: '/btec/it/student-projects', title: 'مشاريع طلاب BTEC', parent: '/btec/information-technology', priority: 0.6,
    description: 'معرض مشاريع طلاب BTEC في تكنولوجيا المعلومات: مواقع وتطبيقات وأفكار برمجية نفّذها الطلاب، مع وصف كل مشروع وما تعلّموه منه.' },
  { path: '/btec/art', title: 'الفن والتصميم', parent: '/btec', priority: 0.6,
    description: 'قسم الفن والتصميم: معرض أعمال الطلاب وتحديات الرسم والتعرّف على كبار الفنانين، مع مساعد فني يجيب عن أسئلتك في الفن وتاريخه.' },
  { path: '/scientific-platforms', title: 'المنصات العلمية', parent: '/learn', priority: 0.8,
    description: 'المنصات العلمية في آفاق العلم: الفيزياء والكيمياء والأحياء والرياضيات بأدوات تفاعلية وحاسبات ومساعد ذكي ومحتوى من المنهاج الأردني.' },
  { path: '/literary-platforms', title: 'المنصات الأدبية', parent: '/learn', priority: 0.8,
    description: 'المنصات الأدبية في آفاق العلم: اللغة العربية بفروعها واللغة الإنجليزية والتربية الإسلامية، مع منصة «بيان» لكتابة الموضوعات وتصحيحها.' },
  { path: '/visual-library', title: 'المكتبة المرئية التعليمية', parent: '/learn', priority: 0.6,
    description: 'مكتبة صور ورسوم تعليمية مصنفة حسب المادة: مخططات علمية ورسوم توضيحية تساعد الطالب والمعلم على فهم الدروس وشرحها.' },
  { path: '/scientific-journal', title: 'المجلة العلمية', parent: '/learn', priority: 0.6,
    description: 'المجلة العلمية لآفاق العلم: أبحاث ومقالات علمية يكتبها الطلاب والمعلمون في الفيزياء والكيمياء والأحياء والتقنية.' },

  // ── الامتحانات والتقييم ──
  { path: '/exams', title: 'الامتحانات والتقييم', priority: 0.8,
    description: 'امتحانات بنمط وزارة التربية الأردنية: ادخل امتحان معلمك برمز من ستة أرقام، وتدرّب على الأسئلة، وتابع تقدّمك بالمراجعة المتباعدة.' },
  { path: '/join', title: 'ادخل امتحانًا برمز المعلم', parent: '/exams', priority: 0.6,
    description: 'اكتب الرمز المكوّن من ستة أرقام الذي يعرضه معلمك لتدخل الامتحان مباشرة على منصة آفاق العلم، وتحصل على نتيجتك فور الانتهاء.' },
  { path: '/spaced-repetition', title: 'المراجعة المتباعدة', parent: '/exams', priority: 0.6,
    description: 'ثبّت المعلومة في ذاكرتك بالمراجعة المتباعدة: جدول ذكي يذكّرك بمراجعة كل درس في الوقت المناسب قبل أن تنساه.' },
  { path: '/forgetting-curve', title: 'منحنى النسيان', parent: '/organize', priority: 0.5,
    description: 'شاهد كيف تتلاشى المعلومة من الذاكرة مع الوقت وفق منحنى إبنغهاوس للنسيان، وكيف تحفظها المراجعة في الوقت المناسب.' },

  // ── التجارب العلمية ──
  { path: '/labs', title: 'التجارب العلمية والمختبرات الافتراضية', priority: 0.9,
    description: 'أكثر من ستين تجربة علمية تفاعلية ثلاثية الأبعاد في الفيزياء والكيمياء والأحياء والرياضيات، مرتبة حسب الصف والمادة ومربوطة بتجارب الكتاب المدرسي.' },
  { path: '/3d-function-visualizer', title: 'رسم الدوال ثلاثية الأبعاد', parent: '/labs', priority: 0.6,
    description: 'ارسم سطح أي دالة بمتغيرين وحرّكه في الفضاء ثلاثي الأبعاد، لفهم التفاضل والتكامل والسطوح بطريقة مرئية تفاعلية.' },
  { path: '/anatomy-mirror', title: 'مرآة التشريح', parent: '/labs', priority: 0.6,
    description: 'شاهد عظام يدك وجمجمتك تتحرك معك عبر كاميرا الجهاز، تجربة تفاعلية لتعلّم تشريح جسم الإنسان في مادة الأحياء.' },
  { path: '/science-tools', title: 'المختبر التفاعلي: أدوات علمية تفاعلية', parent: '/labs', priority: 0.8,
    description: 'ست عشرة أداة علمية تفاعلية مجانية للمنهاج الأردني: المقذوفات والدارات والموجات، وموازنة المعادلات والكتلة المولية، ومربع بانيت والخلية، وحل المعادلات والمصفوفات.' },
  { path: '/science-tools/projectile', title: 'حركة المقذوفات', parent: '/science-tools', priority: 0.6,
    description: 'محاكاة حركة المقذوفات: غيّر زاوية الإطلاق والسرعة وجاذبية الكوكب، وشاهد المسار والمدى الأفقي وأقصى ارتفاع وزمن التحليق مع القوانين.' },
  { path: '/science-tools/circuit', title: 'الدارة الكهربائية', parent: '/science-tools', priority: 0.6,
    description: 'محاكي الدارة الكهربائية: صِل المقاومات على التوالي أو التوازي، واحسب المقاومة المكافئة والتيار والجهد والقدرة لكل مقاومة بقانون أوم.' },
  { path: '/science-tools/vectors', title: 'جمع المتجهات', parent: '/science-tools', priority: 0.6,
    description: 'أداة جمع المتجهات التفاعلية: اسحب رؤوس المتجهات على الشبكة، وشاهد المحصلة ومقدارها واتجاهها ومركباتها السينية والصادية.' },
  { path: '/science-tools/waves', title: 'مختبر الموجات', parent: '/science-tools', priority: 0.6,
    description: 'مختبر الموجات التفاعلي: تحكم بالسعة والتردد والطول الموجي، وشاهد العلاقة v = fλ وتراكب موجتين والتداخل البنّاء والهدّام.' },
  { path: '/science-tools/balancer', title: 'موازنة المعادلات', parent: '/science-tools', priority: 0.6,
    description: 'موازن المعادلات الكيميائية: اكتب المتفاعلات والنواتج وتحصل على المعاملات الصحيحة مع جدول عدد ذرات كل عنصر في الطرفين.' },
  { path: '/science-tools/molar-mass', title: 'الكتلة المولية', parent: '/science-tools', priority: 0.6,
    description: 'حاسبة الكتلة المولية: اكتب أي صيغة كيميائية مثل Ca(OH)2 أو CuSO4·5H2O واحصل على الكتلة المولية والنسبة المئوية لكل عنصر.' },
  { path: '/science-tools/ph', title: 'سلّم الحموضة pH', parent: '/science-tools', priority: 0.6,
    description: 'حاسبة pH وسلم الحموضة: احسب pH وpOH وتركيز أيونات الهيدروجين والهيدروكسيد للأحماض والقواعد القوية، مع مواد يومية على السلم.' },
  { path: '/science-tools/electron-config', title: 'التوزيع الإلكتروني', parent: '/science-tools', priority: 0.6,
    description: 'التوزيع الإلكتروني ونموذج بور: اختر أي عنصر من 1 إلى 36 وشاهد توزيع إلكتروناته على المستويات والمستويات الفرعية وإلكترونات التكافؤ.' },
  { path: '/science-tools/punnett', title: 'مربع بانيت', parent: '/science-tools', priority: 0.6,
    description: 'مربع بانيت التفاعلي: اختر الطرز الجينية للأبوين لصفة أو صفتين، وشاهد جميع الاحتمالات والنسب الجينية والمظهرية للأبناء.' },
  { path: '/science-tools/dna-protein', title: 'من DNA إلى البروتين', parent: '/science-tools', priority: 0.6,
    description: 'محاكاة النسخ والترجمة: اكتب تسلسل DNA وشاهد mRNA والكودونات والأحماض الأمينية خطوة بخطوة، وجرّب أثر الطفرات على البروتين.' },
  { path: '/science-tools/cell', title: 'الخلية التفاعلية', parent: '/science-tools', priority: 0.6,
    description: 'الخلية التفاعلية: استكشف الخلية الحيوانية والنباتية، واضغط على النواة والميتوكندريا والبلاستيدات وغيرها لتعرف تركيبها ووظيفتها.' },
  { path: '/science-tools/population', title: 'نمو الجماعات', parent: '/science-tools', priority: 0.6,
    description: 'محاكاة نمو الجماعات الحيوية: قارن النمو الأسي باللوجستي، وغيّر معدل النمو والقدرة الاستيعابية وشاهد منحنى حجم الجماعة مع الزمن.' },
  { path: '/science-tools/equation-solver', title: 'حلّ المعادلات خطوة بخطوة', parent: '/science-tools', priority: 0.6,
    description: 'حل المعادلات خطوة بخطوة: معادلات خطية وتربيعية ونظام معادلتين بمجهولين، مع المميز والجذور والرسم البياني لكل خطوة.' },
  { path: '/science-tools/matrices', title: 'حاسبة المصفوفات', parent: '/science-tools', priority: 0.6,
    description: 'حاسبة المصفوفات: جمع وطرح وضرب المصفوفات وحساب المحدد والنظير الضربي للمصفوفات 2×2 و3×3 مع عرض خطوات الحل.' },
  { path: '/science-tools/statistics', title: 'الإحصاء والبيانات', parent: '/science-tools', priority: 0.6,
    description: 'حاسبة الإحصاء: أدخل البيانات واحصل على الوسط الحسابي والوسيط والمنوال والمدى والتباين والانحراف المعياري مع مدرج تكراري.' },
  { path: '/science-tools/unit-circle', title: 'دائرة الوحدة', parent: '/science-tools', priority: 0.6,
    description: 'دائرة الوحدة التفاعلية: اسحب الزاوية بالدرجات أو الراديان، وشاهد قيم الجيب وجيب التمام والظل ومنحنياتها والزوايا الخاصة.' },
  { path: '/robotics', title: 'الروبوتات', parent: '/ai', priority: 0.6,
    description: 'عالم الروبوتات في آفاق العلم: تعرّف على أنواع الروبوتات وأجزائها، وجرّب محاكاة الذراع الآلية، وصمّم روبوتك بمولّد الروبوتات.' },
  { path: '/robotics/world', title: 'عالم الروبوتات', parent: '/robotics', priority: 0.5,
    description: 'رحلة تعليمية في عالم الروبوتات: تاريخها وأنواعها ومكوّناتها واستخداماتها في الصناعة والطب والحياة اليومية.' },
  { path: '/robotics/simulation', title: 'محاكاة الذراع الآلية', parent: '/robotics', priority: 0.5,
    description: 'حرّك ذراعًا آلية ثلاثية الأبعاد وتحكّم في مفاصلها لتفهم الحركة والتحكم في الروبوتات بطريقة عملية تفاعلية.' },
  { path: '/robotics/generator', title: 'مولّد الروبوتات', parent: '/robotics', priority: 0.5,
    description: 'صف فكرة روبوتك ليصمّم لك المولّد مكوّناته ووظائفه وطريقة عمله، أداة تساعد الطلاب على ابتكار مشاريع الروبوتات.' },

  // ── أدوات الطالب والذكاء الاصطناعي ──
  { path: '/ai', title: 'الذكاء الاصطناعي في التعليم', priority: 0.8,
    description: 'أدوات الذكاء الاصطناعي في آفاق العلم: مساعدون أذكياء لكل مادة، والروبوتات، والمرشد النفسي، ومولّد الصور التعليمية، والخرائط الذهنية.' },
  { path: '/ai-assistant-section', title: 'المرشد الذكي لكل مادة', parent: '/ai', priority: 0.7,
    description: 'مساعدون أذكياء لكل مادة دراسية يشرحون الدروس ويجيبون عن الأسئلة بالعربية خطوة بخطوة، اعتمادًا على المنهاج الأردني.' },
  { path: '/omni-mind', title: 'ذكاء آفاق العلم', parent: '/ai', priority: 0.7,
    description: 'اسأل ذكاء آفاق العلم عن أي موضوع ليجيبك بالعربية من مصادر موثوقة، ويشرح خطوة بخطوة، ويختبر فهمك بأسئلة قصيرة.' },
  { path: '/lesson-mindmap-studio', title: 'الخرائط الذهنية للدروس', parent: '/ai', priority: 0.6,
    description: 'حوّل أي درس إلى خريطة ذهنية تفاعلية تلخّص أفكاره الرئيسية وتربط بينها، لتسهيل المراجعة والحفظ قبل الامتحان.' },
  { path: '/ai-image-generator', title: 'مولّد الصور التعليمية', parent: '/ai', priority: 0.5,
    description: 'أنشئ صورًا ورسومًا تعليمية بالذكاء الاصطناعي من وصف نصي بالعربية، لاستخدامها في العروض والملخصات والمشاريع المدرسية.' },
  { path: '/organize', title: 'نظّم دراستك', priority: 0.7,
    description: 'أدوات تنظيم الدراسة: خطط شهرية وجداول أسبوعية ومؤقت بومودورو ومنحنى النسيان والمراجعة المتباعدة، لتدرس بذكاء وانتظام.' },

  // ── المجتمع المدرسي ──
  { path: '/school', title: 'المجتمع المدرسي', priority: 0.7,
    description: 'المجتمع المدرسي في آفاق العلم: جسر التواصل بين الطالب والمعلم وولي الأمر، ومجتمع الطلبة، والفن، والاستدامة البيئية، والشراكات.' },
  { path: '/connect', title: 'التواصل بين المدرسة والبيت', priority: 0.7,
    description: 'واجبات وملاحظات ومحادثة وتقارير حسب دورك معلمًا أو طالبًا أو ولي أمر، ومنتدى مفتوح يتبادل فيه الطلبة الأسئلة والملخصات.' },
  { path: '/communication-bridge', title: 'جسر التواصل', parent: '/connect', priority: 0.7,
    description: 'جسر التواصل يربط المعلم بالطالب وولي الأمر: واجبات وملاحظات ومحادثة وتقارير تقدّم أسبوعية في مكان واحد.' },
  { path: '/community', title: 'مجتمع الطلبة', parent: '/connect', priority: 0.6,
    description: 'منتدى نقاش مفتوح للطلبة: اسأل وأجب وشارك ملخصاتك وتعاون مع زملائك من مدارس الأردن في المواد الدراسية.' },
  { path: '/environmental-sustainability', title: 'الاستدامة البيئية', parent: '/school', priority: 0.6,
    description: 'احسب بصمتك الكربونية، واكتشف مشاريع إعادة التدوير، وتعلّم كيف تحافظ على البيئة بخطوات عملية في المدرسة والبيت.' },
  { path: '/institutional-partnerships', title: 'الشراكات المؤسسية', parent: '/school', priority: 0.5,
    description: 'انضم إلى آفاق العلم مدرسةً أو مؤسسةً شريكة، واستفد من أدوات المنصة التعليمية في خدمة طلابك ومجتمعك.' },

  // ── عن المنصة ──
  { path: '/about', title: 'عن آفاق العلم', priority: 0.6,
    description: 'آفاق العلم منصة تعليمية أردنية بناها فريق من طلاب مدرسة عنبة الثانوية الشاملة للبنين، لخدمة الطالب والمعلم وولي الأمر بأدوات تفاعلية مجانية.' },
  { path: '/contact', title: 'تواصل معنا', priority: 0.4,
    description: 'تواصل مع فريق منصة آفاق العلم لطرح سؤال أو اقتراح أو الإبلاغ عن مشكلة، أو لطلب شراكة مع مدرستك أو مؤسستك.' },

  // ── دامج (لغة الإشارة قيد التطوير النشط) ──
  { path: '/damij', title: 'دامج: منصة التعليم الدامج لأصحاب الهمم', priority: 0.6,
    description: 'منصة دامج للتعليم الدامج: لغة الإشارة والبرايل وعين الكفيف ودعم التوحد وفرط الحركة، في منظومة واحدة تخدم الطلاب من أصحاب الهمم.' },
  { path: '/sign-language', title: 'مترجم لغة الإشارة', parent: '/damij', priority: 0.6,
    description: 'قاموس لغة الإشارة العربية ومترجم تجريبي يتعرّف على إشارات اليد عبر الكاميرا، لدعم التواصل والتعليم الدامج للصم.' },
];

/** Description template for a simulation page from `SIMULATION_PAGES` (title already stripped of « تجربة: »). */
export const simulationDescription = (name: string) =>
  `تجربة ${name} التفاعلية على منصة آفاق العلم: غيّر المتغيرات وشاهد النتائج مباشرة في محاكاة علمية تساعدك على فهم الدرس وتطبيقه وفق المنهاج الأردني.`;
