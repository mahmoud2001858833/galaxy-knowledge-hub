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
  image_url: string;
  image_source?: string;
  image_license?: string;
  artwork_sample: string;
  biography: string;
  famous_works: string[];
  key_techniques: string[];
}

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
    image_url: "/images/artists/leonardo-da-vinci.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Leonardo_self.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/leonardo-da-vinci.jpg",
    biography: "عبقري عصر النهضة الإيطالية، جمع بين الفن والعلوم والتشريح والهندسة. اشتُهر بابتكاره تقنية «السفوماتو» (Sfumato) التي تمزج الألوان بتدرج ناعم يحاكي الضباب دون خطوط حادة، مما منح وجوهه عمقاً وحياة استثنائية.",
    famous_works: ["لوحة الموناليزا (La Gioconda)", "العشاء الأخير (The Last Supper)", "الرجل الفيتروفي (Vitruvian Man)", "عذراء الصخور"],
    key_techniques: ["تقنية التظليل الناعم (Sfumato)", "المنظور الهوائي الجوي", "التشريح الدقيق للجسد البشري"]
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
    image_url: "/images/artists/vincent-van-gogh.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project_(454045).jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/vincent-van-gogh.jpg",
    biography: "أحد أشهر رواد ما بعد الانطباعية، تميزت أعماله بضربات الفرشاة السميكة المشحونة بالعاطفة (Impasto) والألوان النابضة التي تعكس مشاعره الجياشة وأفكاره الوجودية حول الطبيعة والكون.",
    famous_works: ["ليلة النجوم (The Starry Night)", "دوار الشمس (Sunflowers)", "غرفة نوم في آرل (The Bedroom)", "شرفة مقهى في الليل"],
    key_techniques: ["الضربات الكثيفة للفرشاة (Impasto)", "التباين اللوني الحار والبارد", "الحركة الدائرية التعبيرية للضوء"]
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
    image_url: "/images/artists/pablo-picasso.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Portrait_de_Picasso,_1908.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/pablo-picasso.jpg",
    biography: "أيقونة الفن الحديث في القرن العشرين ومؤسس المدرسة التكعيبية بالشراكة مع جورج براك. أعاد تعريف المفهوم الكلاسيكي للرسم عبر تفكيك الأشكال الهندسية وعرض زوايا نظر متعددة في وقت واحد داخل مسطح اللوحة.",
    famous_works: ["غيرنيكا (Guernica)", "آنسات أفينيون (Les Demoiselles d'Avignon)", "المرأة الباكية", "عازف الغيتار العجوز"],
    key_techniques: ["التفكيك الهندسي متعدد الزوايا", "الكولاج الفني (Collage)", "المرحلة الزرقاء والوردية التعبيرية"]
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
    image_url: "/images/artists/claude-monet.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Claude_Monet_1899_Nadar_crop.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/claude-monet.jpg",
    biography: "الأب الروحي للمدرسة الانطباعية وصاحب لوحة «انطباع شروق الشمس» التي اشتُق منها اسم الحركة. كرّس حياته لدراسة تأثير الضوء الطبيعي وتغير الألوان في الهواء الطلق في أوقات مختلفة من اليوم.",
    famous_works: ["زنابق الماء (Water Lilies)", "انطباع شروق الشمس (Impression, Sunrise)", "سلسلة كاتدرائية روان", "كومات القش"],
    key_techniques: ["الرسم في الهواء الطلق (En plein air)", "اللمسات السريعة المتجاورة للون", "دراسة انعكاسات الماء والضوء"]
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
    image_url: "/images/artists/michelangelo.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Michelangelo_Daniele_da_Volterra_(dettaglio).jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/michelangelo.jpg",
    biography: "نحات ورسام ومهندس معماري عبقري جسد قمة النهضة الإيطالية. اشتهر بقدرته الفائقة على إخراج الروح والكتلة العضلية من الرخام، وبلوحاته الجدارية الأسطورية في سقف كنيسة سيستينا.",
    famous_works: ["تمثال دافيد (David)", "سقف كنيسة سيستينا (The Creation of Adam)", "تمثال الرحمة (Pietà)", "يوم الحساب الأخير"],
    key_techniques: ["النحت الرخامي التشريحي", "رسم الفريسكو (Fresco) الجداري", "التناغم الديناميكي للشكل الإنساني"]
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
    image_url: "/images/artists/salvador-dali.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Salvador_Dal%C3%AD_1939.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/salvador-dali.jpg",
    biography: "أبرز أقطاب السريالية، اشتهر بأسلوبه البصري الصادم والمبهر الذي يجسد الأحلام واللاوعي عبر تفاصيل فائقة الدقة تحاكي الواقع وتنقضه في آن واحد (الساعات الذائبة والأفيال ذات السيقان الطويلة).",
    famous_works: ["إصرار الذاكرة (الساعات الذائبة)", "الأفيال (The Elephants)", "تأملات البجعات في الفيلة", "صدمة الجاذبية"],
    key_techniques: ["المنهج البارانويدي النقدي (Paranoiac-critical method)", "الدقة الأكاديمية في رسم عوالم الأحلام", "التجسيم الرمزي المزدوج"]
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
    image_url: "/images/artists/raphael.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Raffaello_Sanzio.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/raphael.jpg",
    biography: "معلم عصر النهضة الإيطالي الشهير بنقاء التكوين وتوازن الخطوط والجمال الهادئ. تُعد لوحته «مدرسة أثينا» أروع تمثيل بصري لفلسفة النهضة والانسجام الهندسي بين كبار مفكري الإنسانية.",
    famous_works: ["مدرسة أثينا (The School of Athens)", "عذراء سيستينا", "التجلي (The Transfiguration)", "غالياتيا"],
    key_techniques: ["المنظور الخطي المركزي المتناظر", "النعومة اللطيفة في ملامح الوجوه", "التوازن الهرمي الهندسي للتكوين"]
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
    image_url: "/images/artists/caravaggio.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Bild-Ottavio_Leoni,_Caravaggio.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/caravaggio.jpg",
    biography: "ثائر فن الباروك ومبتكر أسلوب التباين الضوئي الحاد (Tenebrism / Chiaroscuro)، حيث تسطع الأضواء الدرامية وسط ظلام دامس لتمنح المشاهد واقعية حية وإثارة بصرية غير مسبوقة.",
    famous_works: ["دعوة القديس متى", "جوديث تقطع رأس هولوفيرنس", "الشك في القديس توما", "موسيقيو القصر"],
    key_techniques: ["الضوء التينبري الدرامي الحاد (Tenebrism)", "الواقعية الصريحة للشخصيات الشعبية", "التكوين المسرحي المركز"]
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
    image_url: "/images/artists/gustav-klimt.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Klimt.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/gustav-klimt.jpg",
    biography: "رائد الانفصال الفني في فيينا، اشتُهر بمرحلته الذهبية البديعة التي دمج فيها رقائق الذهب والزخارف الهندسية المتقنة مع التعبير الإنساني الرمزي عن الحب والخلود.",
    famous_works: ["القبلة (The Kiss)", "لوحة أديل بلوخ باور الأولى", "شجرة الحياة", "الموت والحياة"],
    key_techniques: ["توظيف ورق الذهب والألوان المعدنية", "الزخارف الهندسية والفسيفسائية المجرّدة", "الرمزية التزيينية الفاخرة"]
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
    image_url: "/images/artists/rembrandt.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Rembrandt_van_Rijn_-_Self-Portrait_-_Google_Art_Project.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/rembrandt.jpg",
    biography: "أعظم سادة فن البورتريه والضوء الذهبي في التاريخ البشري، تميّزت لوحاته بقدرة عجيبة على كشف كوامن النفس البشرية واستخدام درجات الظل والضوء الدافئ بفرشاة مفعمة بالحميمية.",
    famous_works: ["دورية الليل (The Night Watch)", "درس التشريح مع الدكتور تولب", "الابن الضال", "بورتريهات ذاتية متعددة"],
    key_techniques: ["الضوء الذهبي الدافئ المركز", "الطبقات المتراكبة الشفافة (Glazing)", "العمق النفسي الصادق في البورتريه"]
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
    image_url: "/images/artists/edvard-munch.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Edvard_Munch_1933-2.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/edvard-munch.jpg",
    biography: "رائد التعبيرية الحديثة الذي حوّل المشاعر النفسية كالقلق والعزلة والرعب الوجودي إلى صرخات لونية وأشكال متموجة، لاسيما في لوحته العالمية الأيقونية «الصرخة».",
    famous_works: ["الصرخة (The Scream)", "مادونا (Madonna)", "رقصة الحياة", "الطفل المريض"],
    key_techniques: ["الألوان المشحونة بالتوتر النفسي", "الخطوط المتموجة الدائرية للبيئة المحيطة", "التكثيف التعبيري الرمزي"]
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
    image_url: "/images/artists/frida-kahlo.jpg",
    image_source: "https://commons.wikimedia.org/wiki/File:Frida_Kahlo,_by_Guillermo_Kahlo.jpg",
    image_license: "Public Domain",
    artwork_sample: "/images/artists/frida-kahlo.jpg",
    biography: "فنانة مكسيكية استثنائية حولت آلامها الجسدية والنفسية إلى لوحات بورتريه ذاتية ملهمة ومكثفة بالرموز الفولكلورية المكسيكية والرمزية العميقة حول الهوية والصمود والحرية.",
    famous_works: ["الفريـدتان (The Two Fridas)", "بورتريه ذاتي مع عقد الشوك", "العمود المكسور", "أملي الصغير"],
    key_techniques: ["البورتريه الذاتي الرمزي", "دمج الفولكلور الشعبي المكسيكي", "الرمزية السريالية المباشرة للجسد والألم"]
  }
];

export function searchArtistKnowledge(query: string): string | null {
  const q = query.trim().toLowerCase();
  
  const found = FAMOUS_ARTISTS.find(artist => 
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
    (q.includes("رافائيل") && artist.id.includes("raphael"))
  );

  if (!found) return null;

  return `### 🎨 بطاقة الفنان: ${found.nameAr} (${found.name})

**المدرسة والأسلوب الفني:** ${found.art_styleAr} (${found.art_style})
**الجنسية وسنوات الحياة:** ${found.nationalityAr} (${found.birth_year} - ${found.death_year}م)

---

#### 📖 السيرة الذاتية والأثر الفني:
${found.biography}

---

#### 🌟 أشهر الأعمال الفنية الخالدة:
${found.famous_works.map((w, i) => `${i + 1}. **${w}**`).join('\n')}

---

#### 🖌️ أبرز التقنيات والبصمات الأسلوبية:
${found.key_techniques.map(t => `• ${t}`).join('\n')}

---
💡 **نصيحة للمبدعين والطلاب:** دراسة أسلوب ${found.nameAr} في معالجة الضوء واللون تمنحك فهماً عميقاً لبناء التكوين الفني الاحترافي والتعبير عن رسالتك الإبداعية الخاصة.`;
}
