export type ArtistEra = 'renaissance' | 'baroque' | 'nineteenth' | 'modern';
export type ArtistRegion = 'europe' | 'americas' | 'arab-jordan';
export type ArtistMovementGroup =
  | 'renaissance'
  | 'baroque'
  | 'impressionism'
  | 'cubism-abstract'
  | 'surrealism'
  | 'expressionism-symbolism'
  | 'modern-arab';

export interface ArtistToolLink {
  label: string;
  to: string;
  hint: string;
}

export interface ArtistData {
  id: string;
  name: string;
  nameAr: string;
  birth_year: string;
  death_year: string;
  nationality: string;
  nationalityAr: string;
  art_style: string;
  art_styleAr: string;
  era: ArtistEra;
  eraAr: string;
  movementGroup: ArtistMovementGroup;
  movementGroupAr: string;
  region: ArtistRegion;
  regionAr: string;
  image_url: string;
  image_source?: string;
  image_license?: string;
  artwork_sample: string;
  monogram?: string;
  accentToken?: '--chart-1' | '--chart-2' | '--chart-3' | '--chart-4' | '--chart-5' | '--primary';
  biography: string;
  famous_works: string[];
  key_techniques: string[];
  how_to_look: [string, string, string];
  try_tools: ArtistToolLink[];
}

export const ARTIST_ERA_FILTERS: readonly { id: ArtistEra | 'all'; label: string }[] = [
  { id: 'all', label: 'كل العصور' },
  { id: 'renaissance', label: 'عصر النهضة' },
  { id: 'baroque', label: 'الباروك والقرن السابع عشر' },
  { id: 'nineteenth', label: 'القرن التاسع عشر' },
  { id: 'modern', label: 'القرن العشرون والحديث' },
];

export const ARTIST_MOVEMENT_FILTERS: readonly { id: ArtistMovementGroup | 'all'; label: string }[] = [
  { id: 'all', label: 'كل الحركات' },
  { id: 'renaissance', label: 'النهضة' },
  { id: 'baroque', label: 'الباروك' },
  { id: 'impressionism', label: 'الانطباعية وما بعدها' },
  { id: 'cubism-abstract', label: 'التكعيبية والتجريد' },
  { id: 'surrealism', label: 'السريالية' },
  { id: 'expressionism-symbolism', label: 'التعبيرية والرمزية' },
  { id: 'modern-arab', label: 'الفن العربي الحديث' },
];

export const ARTIST_REGION_FILTERS: readonly { id: ArtistRegion | 'all'; label: string }[] = [
  { id: 'all', label: 'كل المناطق' },
  { id: 'arab-jordan', label: 'الأردن والعالم العربي' },
  { id: 'europe', label: 'أوروبا' },
  { id: 'americas', label: 'الأمريكيتان' },
];

export const FAMOUS_ARTISTS: ArtistData[] = [
  {
    id: "leonardo-da-vinci",
    name: "Leonardo da Vinci",
    nameAr: "ليوناردو دافنشي",
    birth_year: "1452",
    death_year: "1519",
    nationality: "Italian",
    nationalityAr: "إيطالي",
    art_style: "High Renaissance",
    art_styleAr: "عصر النهضة",
    era: "renaissance",
    eraAr: "عصر النهضة",
    movementGroup: "renaissance",
    movementGroupAr: "النهضة",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/leonardo-da-vinci.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Leonardo_self.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/leonardo-da-vinci.jpg",
    accentToken: "--chart-1",
    biography: "عبقري عصر النهضة الإيطالية، جمع بين الفن والعلوم والتشريح والهندسة. اشتُهر بابتكاره تقنية «السفوماتو» (Sfumato) التي تمزج الألوان بتدرج ناعم يحاكي الضباب دون خطوط حادة، مما منح وجوهه عمقا وحياة استثنائية.",
    famous_works: ["لوحة الموناليزا (La Gioconda)", "العشاء الأخير (The Last Supper)", "الرجل الفيتروفي (Vitruvian Man)", "عذراء الصخور"],
    key_techniques: ["تقنية التظليل الناعم (Sfumato)", "المنظور الهوائي الجوي", "التشريح الدقيق للجسد البشري"],
    how_to_look: [
      "تأمل كيف تختفي الخطوط القاطعة حول العينين والفم لصالح انتقال تدريجي ناعم بين النور والظل.",
      "لاحظ كيف تصبح الجبال البعيدة في خلفياته مائلة إلى الزرقة وأقل تباينا لإظهار عمق المسافة.",
      "تتبّع البناء الهرمي الذي يجمع الشخصيات في كتلة متماسكة ومستقرة بصريا.",
    ],
    try_tools: [
      { label: "مختبر الضوء والظل", to: "/btec/art/tools/light", hint: "اختبر التدرجات الناعمة للظل حول المجسمات" },
      { label: "نِسَب الوجه والجسم", to: "/btec/art/tools/proportions", hint: "راجع نسب الوجه والجسم الكلاسيكية" },
      { label: "مختبر المنظور", to: "/btec/art/tools/perspective", hint: "طبّق المنظور الخطي المركزي كما في العشاء الأخير" },
    ],
  },
  {
    id: "vincent-van-gogh",
    name: "Vincent van Gogh",
    nameAr: "فنسنت فان غوخ",
    birth_year: "1853",
    death_year: "1890",
    nationality: "Dutch",
    nationalityAr: "هولندي",
    art_style: "Post-Impressionism",
    art_styleAr: "ما بعد الانطباعية",
    era: "nineteenth",
    eraAr: "القرن التاسع عشر",
    movementGroup: "impressionism",
    movementGroupAr: "الانطباعية وما بعدها",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/vincent-van-gogh.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project_(454045).jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/vincent-van-gogh.jpg",
    accentToken: "--chart-3",
    biography: "أحد أشهر رواد ما بعد الانطباعية، تميزت أعماله بضربات الفرشاة السميكة المشحونة بالعاطفة (Impasto) والألوان النابضة التي تعكس مشاعره الجياشة وأفكاره الوجودية حول الطبيعة والكون.",
    famous_works: ["ليلة النجوم (The Starry Night)", "دوار الشمس (Sunflowers)", "غرفة نوم في آرل (The Bedroom)", "شرفة مقهى في الليل"],
    key_techniques: ["الضربات الكثيفة للفرشاة (Impasto)", "التباين اللوني الحار والبارد", "الحركة الدائرية التعبيرية للضوء"],
    how_to_look: [
      "اتبع اتجاه ضربات الفرشاة القصيرة؛ لاحظ أنها تتبع حركة الهواء والضوء وتصنع إيقاعا نابضا.",
      "قارن بين مساحات الأزرق العميق وبقع الأصفر والبرتقالي المتقابلة على عجلة الألوان.",
      "راقب كيف يستخدم كثافة اللون نفسها لبناء الملمس بدلا من تسوية السطح.",
    ],
    try_tools: [
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "جرّب التباين المتكامل بين الأزرق والأصفر البرتقالي" },
      { label: "لوحة من صورة", to: "/btec/art/tools/palette", hint: "حلّل نسب الألوان الدافئة والباردة في عملك" },
      { label: "عناصر التصميم ومبادئه", to: "/btec/art/tools/principles", hint: "استكشف الإيقاع والحركة البصرية" },
    ],
  },
  {
    id: "pablo-picasso",
    name: "Pablo Picasso",
    nameAr: "بابلو بيكاسو",
    birth_year: "1881",
    death_year: "1973",
    nationality: "Spanish",
    nationalityAr: "إسباني",
    art_style: "Cubism",
    art_styleAr: "التكعيبية",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "cubism-abstract",
    movementGroupAr: "التكعيبية والتجريد",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/pablo-picasso.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Portrait_de_Picasso,_1908.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/pablo-picasso.jpg",
    accentToken: "--chart-4",
    biography: "أيقونة الفن الحديث في القرن العشرين ومؤسس المدرسة التكعيبية بالشراكة مع جورج براك. أعاد تعريف المفهوم الكلاسيكي للرسم عبر تفكيك الأشكال الهندسية وعرض زوايا نظر متعددة في وقت واحد داخل مسطح اللوحة.",
    famous_works: ["غيرنيكا (Guernica)", "آنسات أفينيون (Les Demoiselles d'Avignon)", "المرأة الباكية", "عازف الغيتار العجوز"],
    key_techniques: ["التفكيك الهندسي متعدد الزوايا", "الكولاج الفني (Collage)", "المرحلة الزرقاء والوردية التعبيرية"],
    how_to_look: [
      "ابحث عن الوجه أو الجسم نفسه مرسوما من الأمام ومن الجانب داخل الشكل ذاته.",
      "لاحظ كيف تحوّلت الكتل المستديرة إلى أسطح هندسية متجاورة تتكسر عليها الإضاءة.",
      "في «غيرنيكا» راقب كيف يحقق التباين بين الأبيض والأسود والرمادي أثرا دراميا قويا دون ألوان زاهية.",
    ],
    try_tools: [
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "جرّب تقسيم الكادر وتوزيع الأقطار" },
      { label: "عناصر التصميم ومبادئه", to: "/btec/art/tools/principles", hint: "اختبر التباين الحاد وتوازن الكتل" },
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "قارن بين اللوحة الأحادية والمتباينة" },
    ],
  },
  {
    id: "claude-monet",
    name: "Claude Monet",
    nameAr: "كلود مونيه",
    birth_year: "1840",
    death_year: "1926",
    nationality: "French",
    nationalityAr: "فرنسي",
    art_style: "Impressionism",
    art_styleAr: "المدرسة الانطباعية",
    era: "nineteenth",
    eraAr: "القرن التاسع عشر",
    movementGroup: "impressionism",
    movementGroupAr: "الانطباعية وما بعدها",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/claude-monet.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Claude_Monet_1899_Nadar_crop.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/claude-monet.jpg",
    accentToken: "--chart-2",
    biography: "الأب الروحي للمدرسة الانطباعية وصاحب لوحة «انطباع شروق الشمس» التي اشتُق منها اسم الحركة. كرّس حياته لدراسة تأثير الضوء الطبيعي وتغير الألوان في الهواء الطلق في أوقات مختلفة من اليوم.",
    famous_works: ["زنابق الماء (Water Lilies)", "انطباع شروق الشمس (Impression, Sunrise)", "سلسلة كاتدرائية روان", "كومات القش"],
    key_techniques: ["الرسم في الهواء الطلق (En plein air)", "اللمسات السريعة المتجاورة للون", "دراسة انعكاسات الماء والضوء"],
    how_to_look: [
      "انظر إلى اللوحة من مسافة قريبة ثم ابتعد؛ ستلاحظ أن اللمسات المنفصلة تمتزج في عينك لتشكل الضوء.",
      "افحص لون الظلال في أعماله؛ فهي مكونة من الأزرق والبنفسجي والأخضر بدلا من الأسود الخالص.",
      "قارن بين لوحتين للموضوع نفسه في وقتين مختلفين لترى كيف يبدّل الضوء لون الحجر والماء.",
    ],
    try_tools: [
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "استكشف التناغمات المتجاورة والظلال الملونة" },
      { label: "درّب عينك", to: "/btec/art/tools/eye", hint: "تدرّب على التقاط الفروق الدقيقة بين الدرجات" },
      { label: "لوحة من صورة", to: "/btec/art/tools/palette", hint: "استخرج ألوان الضوء في صور الطبيعة" },
    ],
  },
  {
    id: "michelangelo",
    name: "Michelangelo Buonarroti",
    nameAr: "مايكل أنجلو",
    birth_year: "1475",
    death_year: "1564",
    nationality: "Italian",
    nationalityAr: "إيطالي",
    art_style: "Renaissance",
    art_styleAr: "عصر النهضة",
    era: "renaissance",
    eraAr: "عصر النهضة",
    movementGroup: "renaissance",
    movementGroupAr: "النهضة",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/michelangelo.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Michelangelo_Daniele_da_Volterra_(dettaglio).jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/michelangelo.jpg",
    accentToken: "--chart-5",
    biography: "نحات ورسام ومهندس معماري عبقري جسد قمة النهضة الإيطالية. اشتهر بقدرته الفائقة على إخراج الروح والكتلة العضلية من الرخام، وبلوحاته الجدارية الأسطورية في سقف كنيسة سيستينا.",
    famous_works: ["تمثال دافيد (David)", "سقف كنيسة سيستينا (The Creation of Adam)", "تمثال الرحمة (Pietà)", "يوم الحساب الأخير"],
    key_techniques: ["النحت الرخامي التشريحي", "رسم الفريسكو (Fresco) الجداري", "التناغم الديناميكي للشكل الإنساني"],
    how_to_look: [
      "تتبّع التواء الجذع واتجاه الكتفين والوركين؛ هذا التضاد الحركي يمنح الجسد طاقة حية حتى في السكون.",
      "لاحظ وضوح الكتلة والحجم العضلي من خلال انتقال الضوء على الأسطح البارزة والغائرة.",
      "انتبه إلى حجم الفراغ الدرامي بين الأصابع والكتل في لوحاته الجدارية؛ إنه يضاعف التوتر البصري.",
    ],
    try_tools: [
      { label: "نِسَب الوجه والجسم", to: "/btec/art/tools/proportions", hint: "ادرس نسب الجسم وتوازن الكتل" },
      { label: "الرسم السريع", to: "/btec/art/tools/sketch", hint: "تدرّب على التقاط وضعيات الجسم وخط الحركة" },
      { label: "الضوء والظل", to: "/btec/art/tools/light", hint: "أبرز الكتلة ثلاثية الأبعاد بالضوء" },
    ],
  },
  {
    id: "salvador-dali",
    name: "Salvador Dalí",
    nameAr: "سلفادور دالي",
    birth_year: "1904",
    death_year: "1989",
    nationality: "Spanish",
    nationalityAr: "إسباني",
    art_style: "Surrealism",
    art_styleAr: "السريالية",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "surrealism",
    movementGroupAr: "السريالية",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/salvador-dali.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Salvador_Dal%C3%AD_1939.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/salvador-dali.jpg",
    accentToken: "--chart-3",
    biography: "أبرز أقطاب السريالية، اشتهر بأسلوبه البصري الصادم والمبهر الذي يجسد الأحلام واللاوعي عبر تفاصيل فائقة الدقة تحاكي الواقع وتنقضه في آن واحد (الساعات الذائبة والأفيال ذات السيقان الطويلة).",
    famous_works: ["إصرار الذاكرة (الساعات الذائبة)", "الأفيال (The Elephants)", "تأملات البجعات في الفيلة", "صدمة الجاذبية"],
    key_techniques: ["المنهج البارانويدي النقدي (Paranoiac-critical method)", "الدقة الأكاديمية في رسم عوالم الأحلام", "التجسيم الرمزي المزدوج"],
    how_to_look: [
      "لاحظ المفارقة بين الفكرة الغريبة الحالمة والأسلوب الدقيق الواقعي في رسم الظلال والأسطح.",
      "تأمل اتساع الفضاء الفارغ والظلال الطويلة الحادة التي تمنح المشهد إحساسا بالزمن المعلّق.",
      "ابحث عن الأشكال المزدوجة التي يمكن قراءتها بصورتين مختلفتين حسب زاوية انتباهك.",
    ],
    try_tools: [
      { label: "مختبر المنظور", to: "/btec/art/tools/perspective", hint: "ابن فضاءات واسعة وعميقة بخط أفق منخفض" },
      { label: "الضوء والظل", to: "/btec/art/tools/light", hint: "اصنع ظلالا طويلة وحادة تزيد الإقناع الواقعي" },
      { label: "القصة المصوّرة", to: "/btec/art/tools/storyboard", hint: "حوّل فكرة خيالية إلى مشهد بصري مترابط" },
    ],
  },
  {
    id: "raphael",
    name: "Raphael Sanzio",
    nameAr: "رافائيل سانزيو",
    birth_year: "1483",
    death_year: "1520",
    nationality: "Italian",
    nationalityAr: "إيطالي",
    art_style: "High Renaissance",
    art_styleAr: "عصر النهضة العالي",
    era: "renaissance",
    eraAr: "عصر النهضة",
    movementGroup: "renaissance",
    movementGroupAr: "النهضة",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/raphael.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Raffaello_Sanzio.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/raphael.jpg",
    accentToken: "--chart-1",
    biography: "معلم عصر النهضة الإيطالي الشهير بنقاء التكوين وتوازن الخطوط والجمال الهادئ. تُعد لوحته «مدرسة أثينا» أروع تمثيل بصري لفلسفة النهضة والانسجام الهندسي بين كبار مفكري الإنسانية.",
    famous_works: ["مدرسة أثينا (The School of Athens)", "عذراء سيستينا", "التجلي (The Transfiguration)", "غالياتيا"],
    key_techniques: ["المنظور الخطي المركزي المتناظر", "النعومة اللطيفة في ملامح الوجوه", "التوازن الهرمي الهندسي للتكوين"],
    how_to_look: [
      "تتبّع الأقواس المعمارية وخطوط الأرضية في «مدرسة أثينا»؛ كل خط يقود نظرك مباشرة إلى الشخصيتين في المركز.",
      "راقب كيف يوزّع الشخصيات في مجموعات متوازنة على الجانبين بحيث لا يطغى طرف على آخر.",
      "لاحظ الوضوح والصفاء اللوني والانتقالات الهادئة التي تمنح المشهد سكينة واتزانا.",
    ],
    try_tools: [
      { label: "مختبر المنظور", to: "/btec/art/tools/perspective", hint: "جرّب نقطة التلاشي المركزية للأقواس والممرات" },
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "اختبر التوازن المتناظر والتكوين الهرمي" },
      { label: "نِسَب الوجه والجسم", to: "/btec/art/tools/proportions", hint: "تدرّب على اتزان ملامح الوجه" },
    ],
  },
  {
    id: "caravaggio",
    name: "Caravaggio",
    nameAr: "كارافاجيو",
    birth_year: "1571",
    death_year: "1610",
    nationality: "Italian",
    nationalityAr: "إيطالي",
    art_style: "Baroque",
    art_styleAr: "الباروك",
    era: "baroque",
    eraAr: "الباروك والقرن السابع عشر",
    movementGroup: "baroque",
    movementGroupAr: "الباروك",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/caravaggio.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Bild-Ottavio_Leoni,_Caravaggio.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/caravaggio.jpg",
    accentToken: "--chart-5",
    biography: "ثائر فن الباروك ومبتكر أسلوب التباين الضوئي الحاد (Tenebrism / Chiaroscuro)، حيث تسطع الأضواء الدرامية وسط ظلام دامس لتمنح المشاهد واقعية حية وإثارة بصرية غير مسبوقة.",
    famous_works: ["دعوة القديس متى", "جوديث تقطع رأس هولوفيرنس", "الشك في القديس توما", "موسيقيو القصر"],
    key_techniques: ["الضوء التينبري الدرامي الحاد (Tenebrism)", "الواقعية الصريحة للشخصيات الشعبية", "التكوين المسرحي المركز"],
    how_to_look: [
      "تعرّف أولا إلى زاوية شعاع الضوء القادم من خارج الإطار؛ إنه يعمل ككشّاف مسرحي يحدد أهم لحظة في المشهد.",
      "لاحظ كيف يغرق الخلفية في ظلام عميق لإزالة أي تشتيت وتركيز الانتباه على الوجوه والأيدي.",
      "تأمل الصدق في رسم التجاعيد والأيدي والملابس اليومية بلا مثالية مصطنعة.",
    ],
    try_tools: [
      { label: "مختبر الضوء والظل", to: "/btec/art/tools/light", hint: "اختبر الإضاءة الجانبية الحادة والتباين العالي" },
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "وجّه عين المشاهد بخطوط الضوء القطرية" },
    ],
  },
  {
    id: "gustav-klimt",
    name: "Gustav Klimt",
    nameAr: "غوستاف كليمت",
    birth_year: "1862",
    death_year: "1918",
    nationality: "Austrian",
    nationalityAr: "نمساوي",
    art_style: "Art Nouveau / Symbolism",
    art_styleAr: "الفن الجديد والرمزية",
    era: "nineteenth",
    eraAr: "القرن التاسع عشر",
    movementGroup: "expressionism-symbolism",
    movementGroupAr: "التعبيرية والرمزية",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/gustav-klimt.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Klimt.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/gustav-klimt.jpg",
    accentToken: "--chart-3",
    biography: "رائد الانفصال الفني في فيينا، اشتُهر بمرحلته الذهبية البديعة التي دمج فيها رقائق الذهب والزخارف الهندسية المتقنة مع التعبير الإنساني الرمزي عن الحب والخلود.",
    famous_works: ["القبلة (The Kiss)", "لوحة أديل بلوخ باور الأولى", "شجرة الحياة", "الموت والحياة"],
    key_techniques: ["توظيف ورق الذهب والألوان المعدنية", "الزخارف الهندسية والفسيفسائية المجرّدة", "الرمزية التزيينية الفاخرة"],
    how_to_look: [
      "قارن بين الوجوه والأيدي المرسومة بواقعية ناعمة وبين الملابس المسطحة المملوءة بالزخارف الهندسية.",
      "لاحظ كيف يستخدم المستطيلات والدوائر واللولبيات لتفريق الإيقاع البصري بين أجزاء اللوحة.",
      "راقب كيف تجمع المساحة الذهبية بين الخلفية والعناصر في وحدة تزيينية متماسكة.",
    ],
    try_tools: [
      { label: "النقش المتكرر", to: "/btec/art/tools/repeat", hint: "صمّم وحدات زخرفية متكررة بأشكال هندسية" },
      { label: "الزخرفة الهندسية", to: "/btec/art/tools/islamic-pattern", hint: "استكشف بناء الأنماط التزيينية المتناظرة" },
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "نسّق درجات الذهبي الدافئ مع ألوان مساندة" },
    ],
  },
  {
    id: "rembrandt",
    name: "Rembrandt van Rijn",
    nameAr: "رامبرانت فان راين",
    birth_year: "1606",
    death_year: "1669",
    nationality: "Dutch",
    nationalityAr: "هولندي",
    art_style: "Dutch Golden Age / Baroque",
    art_styleAr: "العصر الذهبي الهولندي",
    era: "baroque",
    eraAr: "الباروك والقرن السابع عشر",
    movementGroup: "baroque",
    movementGroupAr: "الباروك",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/rembrandt.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/rembrandt.jpg",
    accentToken: "--chart-3",
    biography: "أعظم سادة فن البورتريه والضوء الذهبي في التاريخ البشري، تميّزت لوحاته بقدرة عجيبة على كشف كوامن النفس البشرية واستخدام درجات الظل والضوء الدافئ بفرشاة مفعمة بالحميمية.",
    famous_works: ["دورية الليل (The Night Watch)", "درس التشريح مع الدكتور تولب", "الابن الضال", "بورتريهات ذاتية متعددة"],
    key_techniques: ["الضوء الذهبي الدافئ المركز", "الطبقات المتراكبة الشفافة (Glazing)", "العمق النفسي الصادق في البورتريه"],
    how_to_look: [
      "ابحث عن المثلث المضيء الصغير تحت العين في الجانب المظلل من الوجه (إضاءة رامبرانت الشهيرة).",
      "لاحظ كيف يركز التفاصيل الحادة في الوجه والعينين بينما يترك الملابس والخلفيات أكثر ليونة وذوبانا.",
      "تأمل دفء لوحته اللونية المحدودة من البني والمغرة والذهبي؛ عدد قليل من الألوان يكفي لعمق هائل.",
    ],
    try_tools: [
      { label: "مختبر الضوء والظل", to: "/btec/art/tools/light", hint: "حرّك الإضاءة بزاوية 45 درجة لمحاكاة إضاءة رامبرانت" },
      { label: "لوحة من صورة", to: "/btec/art/tools/palette", hint: "جرّب لوحة لونية دافئة ومحدودة الدرجات" },
    ],
  },
  {
    id: "edvard-munch",
    name: "Edvard Munch",
    nameAr: "إدفارد مونك",
    birth_year: "1863",
    death_year: "1944",
    nationality: "Norwegian",
    nationalityAr: "نرويجي",
    art_style: "Expressionism",
    art_styleAr: "المدرسة التعبيرية",
    era: "nineteenth",
    eraAr: "القرن التاسع عشر",
    movementGroup: "expressionism-symbolism",
    movementGroupAr: "التعبيرية والرمزية",
    region: "europe",
    regionAr: "أوروبا",
    image_url: "/images/artists/edvard-munch.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Edvard_Munch_1933-2.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/edvard-munch.jpg",
    accentToken: "--chart-5",
    biography: "رائد التعبيرية الحديثة الذي حوّل المشاعر النفسية كالقلق والعزلة والرعب الوجودي إلى صرخات لونية وأشكال متموجة، لاسيما في لوحته العالمية الأيقونية «الصرخة».",
    famous_works: ["الصرخة (The Scream)", "مادونا (Madonna)", "رقصة الحياة", "الطفل المريض"],
    key_techniques: ["الألوان المشحونة بالتوتر النفسي", "الخطوط المتموجة الدائرية للبيئة المحيطة", "التكثيف التعبيري الرمزي"],
    how_to_look: [
      "قارن بين استقامة الجسر القطرية الحادة وبين تموج السماء والماء؛ هذا التضاد يخلق توترا بصريا فوريا.",
      "لاحظ أن اللون لا ينقل الواقع الحرفي للسماء بل ينقل الشعور الداخلي للّحظة.",
      "انتبه إلى تبسيط الملامح إلى خطوط أساسية معبّرة بدلا من التفاصيل الأكاديمية.",
    ],
    try_tools: [
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "اختبر الألوان التعبيرية ذات التباين العاطفي" },
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "وظّف الخطوط القطرية لتوجيه التوتر البصري" },
      { label: "مختبر الطباعة", to: "/btec/art/tools/print", hint: "تعرّف إلى التباين الطباعي القوي الذي أحبه مونك" },
    ],
  },
  {
    id: "frida-kahlo",
    name: "Frida Kahlo",
    nameAr: "فريدا كاهلو",
    birth_year: "1907",
    death_year: "1954",
    nationality: "Mexican",
    nationalityAr: "مكسيكية",
    art_style: "Surrealism / Magical Realism",
    art_styleAr: "السريالية والواقعية السحرية",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "surrealism",
    movementGroupAr: "السريالية",
    region: "americas",
    regionAr: "الأمريكيتان",
    image_url: "/images/artists/frida-kahlo.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Frida_Kahlo,_by_Guillermo_Kahlo.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/frida-kahlo.jpg",
    accentToken: "--chart-2",
    biography: "فنانة مكسيكية استثنائية حولت آلامها الجسدية والنفسية إلى لوحات بورتريه ذاتية ملهمة ومكثفة بالرموز الفولكلورية المكسيكية والرمزية العميقة حول الهوية والصمود والحرية.",
    famous_works: ["الفريدتان (The Two Fridas)", "بورتريه ذاتي مع عقد الشوك", "العمود المكسور", "أملي الصغير"],
    key_techniques: ["البورتريه الذاتي الرمزي", "دمج الفولكلور الشعبي المكسيكي", "الرمزية السريالية المباشرة للجسد والألم"],
    how_to_look: [
      "انظر إلى النظرة المباشرة الثابتة نحو المشاهد؛ فهي تمنح البورتريه حضورا شخصيا صريحا.",
      "اقرأ العناصر المحيطة بالوجه (النباتات، الأزياء التقليدية، الرموز) كجزء من السرد لا كخلفية تزيينية فقط.",
      "لاحظ كثافة الألوان التراثية المشبعة وكيف توازنها خلفية نباتية متقاربة.",
    ],
    try_tools: [
      { label: "نِسَب الوجه والجسم", to: "/btec/art/tools/proportions", hint: "ابن بورتريها ذاتيا متزن النسب" },
      { label: "مصمّم التطريز", to: "/btec/art/tools/cross-stitch", hint: "أدرج نقوشا شعبية وتراثية في تصميمك" },
      { label: "دفتر الفنان", to: "/btec/art/tools/sketchbook", hint: "وثّق الرموز والهوية الشخصية في بحثك الفني" },
    ],
  },
  // Arab & Jordanian artists (shown with a monogram: no picture with a confirmed licence)
  {
    id: "fahrelnissa-zeid",
    name: "Fahrelnissa Zeid",
    nameAr: "فخر النساء زيد",
    birth_year: "1901",
    death_year: "1991",
    nationality: "Turkish-Jordanian",
    nationalityAr: "تركية - أردنية",
    art_style: "Abstract / Modernist",
    art_styleAr: "التجريد الحديث",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "cubism-abstract",
    movementGroupAr: "التكعيبية والتجريد",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "ف ز",
    accentToken: "--chart-4",
    biography: "من أبرز رائدات الفن التجريدي في القرن العشرين. جمعت في لوحاتها الضخمة بين روح الفسيفساء والزجاج المعشّق والزخرفة الشرقية والتجريد الأوروبي الحديث. استقرت في عمّان في منتصف السبعينيات وأسست فيها معهدا للفنون الجميلة تتلمذت على يديه أجيال من الفنانات والفنانين في الأردن.",
    famous_works: ["جحيمي (My Hell)", "انشطار الذرة والحياة النباتية (Break of the Atom and Vegetal Life)", "سلسلة البورتريهات التعبيرية في عمّان"],
    key_techniques: ["مساحات لونية متعددة الأضلاع محاطة بخطوط داكنة", "إيقاع شبيه بالزجاج المعشّق والفسيفساء", "لوحات جدارية واسعة النطاق ذات طاقة لونية عالية"],
    how_to_look: [
      "تأمل كيف تحيط الخطوط السوداء القوية بمساحات الألوان النقية كما في الزجاج المعشّق.",
      "تتبّع التداخل الدوامي بين الأشكال الهندسية والعضوية لتشعر بالحركة المستمرة عبر اللوحة.",
      "لاحظ كيف تحوّل المساحات الصغيرة المتجاورة اللوحة كلها إلى نسيج ضوئي نابض.",
    ],
    try_tools: [
      { label: "الزخرفة الهندسية", to: "/btec/art/tools/islamic-pattern", hint: "استكشف الشبكات الهندسية المتشابكة" },
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "ابن تناغمات لونية جريئة ومتباينة" },
      { label: "عناصر التصميم ومبادئه", to: "/btec/art/tools/principles", hint: "تدرّب على الإيقاع والوحدة البصرية" },
    ],
  },
  {
    id: "muhanna-durra",
    name: "Muhanna Durra",
    nameAr: "مهنا الدرة",
    birth_year: "1938",
    death_year: "2021",
    nationality: "Jordanian",
    nationalityAr: "أردني",
    art_style: "Cubism / Abstract",
    art_styleAr: "التكعيبية والتجريد",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "modern-arab",
    movementGroupAr: "الفن العربي الحديث",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "م د",
    accentToken: "--chart-1",
    biography: "من أبرز رواد الحركة التشكيلية الأردنية الحديثة. درس الفن في أكاديمية الفنون الجميلة في روما، وأدخل الأساليب التكعيبية والتجريدية إلى المشهد الفني في الأردن، كما أسس في جبل اللويبدة بعمّان معهدا للفنون والموسيقى في مطلع السبعينيات تعلّم فيه فنانون أردنيون.",
    famous_works: ["تكوينات تجريدية بألوان البادية والبيئة الأردنية", "لوحات بورتريه ومشاهد من عمّان", "أعمال تكعيبية تجمع الخط الهندسي باللون الترابي"],
    key_techniques: ["تفكيك المساحات إلى سطوح هندسية متداخلة", "توظيف الألوان الترابية والدافئة المستمدة من البيئة المحلية", "الانتقال السلس بين التشخيص والتجريد"],
    how_to_look: [
      "لاحظ كيف يبسط المشهد المألوف إلى مساحات هندسية متجاورة تحتفظ بروح المكان دون نقل حرفي.",
      "راقب دفء لوحته اللونية المستمدة من الحجر والرمل والشمس مع لمسات باردة متوازنة.",
      "تتبّع تداخل الخطوط المستقيمة والمنحنية التي تبني عمقا دون منظور تقليدي صارم.",
    ],
    try_tools: [
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "قسّم المساحة إلى كتل متوازنة" },
      { label: "لوحة من صورة", to: "/btec/art/tools/palette", hint: "استخرج لوحة لونية من صور بيئتك المحلية" },
      { label: "عناصر التصميم ومبادئه", to: "/btec/art/tools/principles", hint: "جرّب التوازن والتباين في التكوين المجرد" },
    ],
  },
  {
    id: "mona-saudi",
    name: "Mona Saudi",
    nameAr: "منى السعودي",
    birth_year: "1945",
    death_year: "2022",
    nationality: "Jordanian",
    nationalityAr: "أردنية",
    art_style: "Modern Sculpture",
    art_styleAr: "النحت الحديث",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "modern-arab",
    movementGroupAr: "الفن العربي الحديث",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "م س",
    accentToken: "--chart-2",
    biography: "نحاتة أردنية بارزة وُلدت في عمّان ودرست النحت في المدرسة الوطنية العليا للفنون الجميلة في باريس. عُرفت بنحت الحجر والرخام بأشكال عضوية وهندسية نقية تستلهم النمو والطبيعة والشعر العربي، وعُرضت منحوتاتها في متاحف وساحات عالمية بينها معهد العالم العربي في باريس.",
    famous_works: ["هندسة الروح (Geometry of the Spirit, 1987)", "منحوتات حجرية تجريدية تستلهم النمو والأرض", "رسوم مستوحاة من الشعر العربي"],
    key_techniques: ["النحت المباشر في الحجر والرخام", "التبسيط الهندسي للأشكال العضوية", "العناية بصقل السطح وتفاعل الضوء مع الانحناءات"],
    how_to_look: [
      "تأمل كيف تحوّل الحجر الصلب إلى انحناءات لينة توحي بالنمو والحياة والاتزان.",
      "لاحظ أثر الفراغات والفتحات داخل الكتلة المنحوتة في تخفيف الوزن البصري للحجر.",
      "راقب انتقال الضوء على الأسطح المصقولة مقارنة بالحواف الواضحة.",
    ],
    try_tools: [
      { label: "مختبر الضوء والظل", to: "/btec/art/tools/light", hint: "ادرس كيف ينزلق الضوء على الأسطح المنحنية والمصقولة" },
      { label: "عناصر التصميم ومبادئه", to: "/btec/art/tools/principles", hint: "اختبر بساطة الشكل وقوة الفراغ السالب" },
    ],
  },
  {
    id: "ismail-shammout",
    name: "Ismail Shammout",
    nameAr: "إسماعيل شموط",
    birth_year: "1930",
    death_year: "2006",
    nationality: "Palestinian",
    nationalityAr: "فلسطيني",
    art_style: "Modern Arab Figurative",
    art_styleAr: "التشخيص العربي الحديث",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "modern-arab",
    movementGroupAr: "الفن العربي الحديث",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "إ ش",
    accentToken: "--chart-5",
    biography: "من أبرز رواد الفن التشكيلي الفلسطيني والعربي الحديث، وُلد في اللد عام 1930 ودرس الفن في القاهرة، وكرّس لوحاته وجدارياته لتوثيق الذاكرة والهوية والإنسان بواقعية تعبيرية واضحة السرد وقريبة من الناس.",
    famous_works: ["إلى أين؟ (Where To?, 1953)", "مجموعة جداريات السيرة والمسيرة", "لوحات التراث والذاكرة الشعبية"],
    key_techniques: ["التكوين السردي الجماعي", "توظيف رموز الأرض والتراث والزي الشعبي", "تباين الإضاءة لإبراز تعابير الوجوه وحركة الأيدي"],
    how_to_look: [
      "تتبّع اتجاه نظرات الشخصيات وحركة خطواتها داخل اللوحة؛ فهي تقودك مباشرة إلى محور القصة.",
      "لاحظ كيف يمزج بين الألوان الترابية الهادئة ولمسات لونية دافئة مأخوذة من التطريز التراثي.",
      "انظر إلى تنظيم المجموعات البشرية في طبقات أمامية وخلفية لبناء عمق سردي واضح.",
    ],
    try_tools: [
      { label: "القصة المصوّرة", to: "/btec/art/tools/storyboard", hint: "ابن مشهدا بصريا يحكي قصة واضحة بلا كلام" },
      { label: "مصمّم التطريز", to: "/btec/art/tools/cross-stitch", hint: "تعرّف إلى وحدات التطريز التراثي وألوانه" },
      { label: "تكوين الصورة", to: "/btec/art/tools/composition", hint: "نظّم حركة العناصر وتوجيه البصر" },
    ],
  },
  {
    id: "jewad-selim",
    name: "Jewad Selim",
    nameAr: "جواد سليم",
    birth_year: "1919",
    death_year: "1961",
    nationality: "Iraqi",
    nationalityAr: "عراقي",
    art_style: "Modern Arab Art",
    art_styleAr: "جماعة بغداد للفن الحديث",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "modern-arab",
    movementGroupAr: "الفن العربي الحديث",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "ج س",
    accentToken: "--primary",
    biography: "رسام ونحات عراقي رائد وأحد مؤسسي جماعة بغداد للفن الحديث عام 1951. دعا إلى استلهام التراث الرافديني والإسلامي بلغة فنية حديثة، وخلّد اسمه عبر جدارية «نصب الحرية» البرونزية في ساحة التحرير ببغداد.",
    famous_works: ["نصب الحرية (بغداد)", "سلسلة البغداديات", "أعمال نحتية وتخطيطية مستوحاة من التراث الرافديني"],
    key_techniques: ["الجمع بين تبسيط الشكل الحديث ومفردات التراث المحلي", "توظيف الهلال والقوس والخطوط الإيقاعية المتكررة", "النحت البارز السردي الممتد أفقيا"],
    how_to_look: [
      "لاحظ تكرار الأشكال المقوّسة والهلالية في الوجوه والأقواس والزخارف لتوحيد إيقاع العمل.",
      "في «نصب الحرية» اقرأ التشكيلات من اليمين إلى اليسار كما تقرأ سطرا من الشعر أو القصة.",
      "راقب التوازن بين الخط البسيط الواضح والكتل البرونزية البارزة على الجدار الفاتح.",
    ],
    try_tools: [
      { label: "الزخرفة الهندسية", to: "/btec/art/tools/islamic-pattern", hint: "استلهم الإيقاع الهندسي والتراثي في بناء وحدات حديثة" },
      { label: "مختبر الخطوط", to: "/btec/art/tools/typography", hint: "اربط الإيقاع البصري بقراءة اليمين إلى اليسار" },
      { label: "مصمّم الملصقات", to: "/btec/art/tools/poster", hint: "ركّب عناصر رمزية حديثة ذات طابع محلي" },
    ],
  },
  {
    id: "mahmoud-said",
    name: "Mahmoud Said",
    nameAr: "محمود سعيد",
    birth_year: "1897",
    death_year: "1964",
    nationality: "Egyptian",
    nationalityAr: "مصري",
    art_style: "Modern Egyptian Painting",
    art_styleAr: "التصوير المصري الحديث",
    era: "modern",
    eraAr: "القرن العشرون والحديث",
    movementGroup: "modern-arab",
    movementGroupAr: "الفن العربي الحديث",
    region: "arab-jordan",
    regionAr: "الأردن والعالم العربي",
    image_url: "",
    artwork_sample: "",
    monogram: "م س",
    accentToken: "--chart-3",
    biography: "من أبرز رواد التصوير الزيتي الحديث في مصر والعالم العربي، وُلد وعاش في الإسكندرية. جمع بين البناء الكلاسيكي للضوء والكتلة وبين روح الحياة الشعبية والمناظر المصرية، فابتكر أسلوبا مميزا بألوان دافئة متوهجة وإحساس نحتي بالكتل.",
    famous_works: ["المدينة (The City, 1937)", "بنات بحري", "ذات الرداء الأزرق"],
    key_techniques: ["الإضاءة الذهبية الدافئة على البشرة والملابس", "إعطاء الشخصيات حضورا نحتيا مهيبا", "تكوينات متزنة تمزج بين المعمار والبحر والحياة اليومية"],
    how_to_look: [
      "تأمل الوهج الذهبي الداخلي الذي يضيء الوجوه والملابس ويمنح الكتل استدارة واضحة.",
      "لاحظ كيف يقابل بين درجات البني والذهبي الدافئ وبين الأزرق العميق للبحر والملابس.",
      "انتبه إلى تماسك التكوين وتدرج الأحجام بين الشخصيات الأمامية والخلفية.",
    ],
    try_tools: [
      { label: "مختبر الضوء والظل", to: "/btec/art/tools/light", hint: "جرّب تجسيم الكتل بتدرجات دافئة واضحة" },
      { label: "عجلة الألوان", to: "/btec/art/tools/color-wheel", hint: "اختبر تباين الدافئ الذهبي مع الأزرق العميق" },
    ],
  },
];

export function searchArtistKnowledge(query: string): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const found = FAMOUS_ARTISTS.find(
    (artist) =>
      q.includes(artist.name.toLowerCase()) ||
      q.includes(artist.nameAr) ||
      artist.name.toLowerCase().includes(q) ||
      artist.nameAr.includes(q) ||
      (q.includes("دافنشي") && artist.id.includes("vinci")) ||
      (q.includes("فان غوخ") && artist.id.includes("gogh")) ||
      (q.includes("بيكاسو") && artist.id.includes("picasso")) ||
      (q.includes("مونيه") && artist.id.includes("monet")) ||
      (q.includes("مايكل") && artist.id.includes("michelangelo")) ||
      (q.includes("دالي") && artist.id.includes("dali")) ||
      (q.includes("كليمت") && artist.id.includes("klimt")) ||
      (q.includes("رامبرانت") && artist.id.includes("rembrandt")) ||
      (q.includes("مونك") && artist.id.includes("munch")) ||
      (q.includes("كاهلو") && artist.id.includes("kahlo")) ||
      (q.includes("كارافاجيو") && artist.id.includes("caravaggio")) ||
      (q.includes("رافائيل") && artist.id.includes("raphael")) ||
      (q.includes("فخر النساء") && artist.id.includes("zeid")) ||
      (q.includes("مهنا") && artist.id.includes("durra")) ||
      (q.includes("منى السعودي") && artist.id.includes("saudi")) ||
      (q.includes("شموط") && artist.id.includes("shammout")) ||
      (q.includes("جواد سليم") && artist.id.includes("selim")) ||
      (q.includes("محمود سعيد") && artist.id.includes("said")),
  );

  if (!found) return null;

  return `${found.nameAr} (${found.name})\nالمدرسة: ${found.art_styleAr} (${found.art_style})\nالجنسية وسنوات الحياة: ${found.nationalityAr} (${found.birth_year} - ${found.death_year}م)\n\n${found.biography}`;
}
