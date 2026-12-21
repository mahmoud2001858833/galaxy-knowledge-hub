export type BoundaryKind = 'divergent' | 'convergent_subduction' | 'convergent_collision' | 'transform';

export interface TectonicPlateSpec {
  id:
    | 'arabian'
    | 'african'
    | 'eurasian'
    | 'pacific'
    | 'north_american'
    | 'south_american'
    | 'nazca'
    | 'indo_australian'
    | 'antarctic'
    | 'caribbean_cocos';
  nameAr: string;
  nameEn: string;
  crustType: 'قارية غالبة' | 'محيطية غالبة' | 'مختلطة (قارية ومحيطية)';
  avgDensityGcm3: number;
  thicknessKm: number;
  speedCmPerYr: number;
  directionAr: string;
  color: string;
  accentHex: string;
  /** Approximate representative center (lat, lon in degrees) for camera focus & velocity arrow */
  centerLat: number;
  centerLon: number;
  /** Euler rotation pole (lat, lon in degrees) and angular velocity (deg / Myr) for spherical kinematics */
  eulerPole: { lat: number; lon: number; degPerMyr: number };
  /** Closed polygon in [lon, lat] degrees (-180..180, -90..90) used to partition the 3D sphere */
  polygons: [number, number][][];
  landmarksAr: string[];
  scientificSummaryAr: string;
}

export interface PlateBoundaryArc {
  id: string;
  nameAr: string;
  kind: BoundaryKind;
  platesAr: string;
  rateCmYr: number;
  earthquakeDepthAr: string;
  volcanismAr: string;
  points: [number, number][]; // [lon, lat] polyline
  deductiveClueAr: string;
}

export interface CameraHotspotPreset {
  id: string;
  labelAr: string;
  lat: number;
  lon: number;
  distance: number;
  plateId: TectonicPlateSpec['id'];
  badgeAr: string;
}

export interface MagneticStripeEpoch {
  id: string;
  nameAr: string;
  nameEn: string;
  startMyr: number;
  endMyr: number;
  polarity: 'normal' | 'reversed';
}

export interface DeductiveCase {
  id: string;
  titleAr: string;
  phenomenonAr: string;
  measuredEvidenceAr: string[];
  questionAr: string;
  optionsAr: string[];
  correctIndex: number;
  deductionExplanationAr: string;
  targetBoundaryMode?: BoundaryKind;
}

export interface TectonicQuizQuestion {
  id: number;
  difficulty: 'basic' | 'advanced';
  topicAr: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

/**
 * 10 Major & Regional Tectonic Plates with simplified geophysical boundary polygons [lon, lat]
 * and Euler rotation poles so `v = ω × r` moves each plate in its real geological direction!
 */
export const TECTONIC_PLATES: TectonicPlateSpec[] = [
  {
    id: 'arabian',
    nameAr: 'الصفيحة العربية (الأردن والجزيرة العربية)',
    nameEn: 'Arabian Plate',
    crustType: 'قارية غالبة',
    avgDensityGcm3: 2.74,
    thicknessKm: 110,
    speedCmPerYr: 2.2,
    directionAr: 'شمال - شمال شرق (NNE)',
    color: '#f59e0b',
    accentHex: '#fbbf24',
    centerLat: 24,
    centerLon: 44,
    // Rotates counterclockwise relative to Africa around an Euler pole near NE Libya/Egypt -> opens Red Sea & slips N along Dead Sea!
    eulerPole: { lat: 31.5, lon: 24.0, degPerMyr: 0.52 },
    polygons: [
      [
        [34.8, 29.5], // Aqaba / Jordan Rift
        [35.6, 33.5], // Dead Sea & Jordan Valley Transform
        [37.0, 37.5], // East Anatolian junction
        [43.5, 38.0], // Taurus-Zagros suture
        [48.5, 33.5],
        [56.5, 27.0], // Makran / Hormuz
        [60.5, 22.0], // Owen Fracture Zone
        [54.0, 14.5], // Gulf of Aden spreading ridge
        [43.3, 12.5], // Bab el-Mandeb / Afar triple junction
        [38.5, 20.5], // Red Sea axial trough
        [34.8, 29.5],
      ],
    ],
    landmarksAr: ['صدع البحر الميت ووادي عربة (تحويلي)', 'أخدود البحر الأحمر (متباعد)', 'سلسلة جبال زاغروس (تصادم قاري)'],
    scientificSummaryAr:
      'انفصلت عن الصفيحة الأفريقية قبل نحو 25–30 مليون سنة فتحوّل البحر الأحمر إلى حوض محيطي ناشئ، وتنزلق بمحاذاة فلسطين والأردن عبر صدع البحر الميت التحويلي بسرعة ~5 مم/سنة نسبياً، وتصطدم بأوراسيا رافعةً جبال زاغروس.',
  },
  {
    id: 'african',
    nameAr: 'الصفيحة الأفريقية',
    nameEn: 'African Plate',
    crustType: 'مختلطة (قارية ومحيطية)',
    avgDensityGcm3: 2.78,
    thicknessKm: 135,
    speedCmPerYr: 2.15,
    directionAr: 'شمال شرق (NE)',
    color: '#10b981',
    accentHex: '#34d399',
    centerLat: 4,
    centerLon: 18,
    eulerPole: { lat: 50.0, lon: -74.0, degPerMyr: 0.28 },
    polygons: [
      [
        [-18, 35.5], // Gibraltar / Azores-Gibraltar fault
        [10, 37.5],
        [25, 35.0],
        [34.5, 31.5], // Eastern Med / Sinai West
        [34.8, 29.5],
        [38.5, 20.5], // Red Sea West
        [43.3, 12.5], // Afar
        [52.0, 11.0],
        [64.0, -5.0], // Carlsberg / Central Indian Ridge
        [66.0, -25.0],
        [45.0, -48.0], // Southwest Indian Ridge
        [10.0, -53.0],
        [-15.0, -45.0], // South Mid-Atlantic Ridge
        [-14.0, -10.0],
        [-24.0, 2.0],
        [-30.0, 15.0],
        [-28.0, 34.0],
        [-18, 35.5],
      ],
    ],
    landmarksAr: ['الأخدود الأفريقي العظيم', 'ظهر وسط المحيط الأطلسي الجنوبي', 'التقاء مثلث عفار البركاني'],
    scientificSummaryAr:
      'تضم قارة أفريقيا وقاع الأطلسي الشرقي؛ تتباعد غرباً عن أمريكا الجنوبية وشرقاً عن الصفيحة العربية، وتشهد حالياً بداية انقسام داخلي جديد على طول الأخدود الأفريقي الشرقي.',
  },
  {
    id: 'eurasian',
    nameAr: 'الصفيحة الأوراسية',
    nameEn: 'Eurasian Plate',
    crustType: 'قارية غالبة',
    avgDensityGcm3: 2.72,
    thicknessKm: 150,
    speedCmPerYr: 1.4,
    directionAr: 'شرق - جنوب شرق ببطء',
    color: '#3b82f6',
    accentHex: '#60a5fa',
    centerLat: 52,
    centerLon: 75,
    eulerPole: { lat: 55.0, lon: -98.0, degPerMyr: 0.21 },
    polygons: [
      [
        [-28, 36], // Mid-Atlantic North
        [-26, 64], // Iceland!
        [-10, 82],
        [135, 82],
        [144, 52], // Sakhalin / Japan boundary
        [141, 36],
        [124, 23], // Taiwan / Ryukyu
        [96, 27], // Eastern Himalaya
        [75, 34], // Himalaya suture
        [62, 26], // Makran
        [56.5, 27],
        [43.5, 38],
        [37.0, 37.5],
        [25, 35], // Hellenic arc
        [10, 37.5],
        [-18, 35.5],
        [-28, 36],
      ],
    ],
    landmarksAr: ['جبال الهيمالايا والتبت', 'جزيرة آيسلندا (فوق ظهر المحيط)', 'حزام الألب والبحر المتوسط'],
    scientificSummaryAr:
      'أكبر الصفائح القارية؛ تتلقى تصادماً هائلاً من الجنوب مع كلٍّ من الصفيحة الأفريقية والعربية والهندية مما شكّل حزام الجبال الألبي-الهيمالايي الممتد من أوروبا حتى آسيا.',
  },
  {
    id: 'indo_australian',
    nameAr: 'الصفيحة الهندية - الأسترالية',
    nameEn: 'Indo-Australian Plate',
    crustType: 'مختلطة (قارية ومحيطية)',
    avgDensityGcm3: 2.84,
    thicknessKm: 125,
    speedCmPerYr: 6.4,
    directionAr: 'شمال - شمال شرق بسرعة عالية',
    color: '#ec4899',
    accentHex: '#f472b6',
    centerLat: -16,
    centerLon: 112,
    eulerPole: { lat: 33.0, lon: 37.0, degPerMyr: 0.62 },
    polygons: [
      [
        [64, 24],
        [75, 34], // Western Himalaya
        [96, 27], // Eastern Himalaya
        [94, 8], // Sunda / Sumatra trench
        [108, -9], // Java trench
        [130, -8],
        [152, -7], // New Guinea
        [176, -22], // Tonga-Kermadec
        [172, -46], // New Zealand Alpine fault
        [145, -54], // Southeast Indian Ridge
        [85, -50],
        [66, -25],
        [64, -5],
        [60.5, 22],
        [64, 24],
      ],
    ],
    landmarksAr: ['قمة إفرست وجبال الهيمالايا', 'خندق سومطرة وجاوة البركاني', 'صدع الألب في نيوزيلندا'],
    scientificSummaryAr:
      'اندفعت الهند شمالاً بسرعة قياسية (~15 سم/سنة قديماً و ~5–6 سم/سنة حالياً) لتصطدم بآسيا رافعةً أعلى قمم الأرض في الهيمالايا التي ما زالت ترتفع بضعة مليمترات سنوياً.',
  },
  {
    id: 'pacific',
    nameAr: 'صفيحة المحيط الهادئ (حزام النار)',
    nameEn: 'Pacific Plate',
    crustType: 'محيطية غالبة',
    avgDensityGcm3: 3.02,
    thicknessKm: 85,
    speedCmPerYr: 8.8,
    directionAr: 'شمال غرب (NW)',
    color: '#06b6d4',
    accentHex: '#22d3ee',
    centerLat: 6,
    centerLon: -158,
    eulerPole: { lat: -60.0, lon: 105.0, degPerMyr: 0.78 },
    polygons: [
      [
        [141, 36], // Japan trench
        [152, 52], // Kuril-Kamchatka
        [180, 54], // Aleutian trench East
        [180, -56],
        [172, -46],
        [176, -22],
        [152, -7],
        [130, 5], // Mariana / Philippine margin
        [141, 36],
      ],
      [
        [-180, 54],
        [-142, 60], // Alaska Gulf
        [-126, 48],
        [-122, 37], // San Andreas Fault!
        [-110, 22], // East Pacific Rise North
        [-104, 8],
        [-112, -25], // East Pacific Rise South
        [-130, -55], // Pacific-Antarctic Ridge
        [-180, -56],
        [-180, 54],
      ],
    ],
    landmarksAr: ['حزام النار في المحيط الهادئ', 'خندق ماريانا (أعمق نقطة 11 كم)', 'سلسلة جزر هاواي البركانية (بقعة ساخنة)'],
    scientificSummaryAr:
      'أكبر صفيحة محيطية على كوكب الأرض وأسرعها حركة؛ يحيط بها «حزام النار» حيث يستحوذ على أكثر من 75% من براكين العالم النشطة و 90% من الزلازل الكبرى.',
  },
  {
    id: 'north_american',
    nameAr: 'صفيحة أمريكا الشمالية',
    nameEn: 'North American Plate',
    crustType: 'مختلطة (قارية ومحيطية)',
    avgDensityGcm3: 2.75,
    thicknessKm: 130,
    speedCmPerYr: 2.3,
    directionAr: 'غرب - جنوب غرب (WSW)',
    color: '#8b5cf6',
    accentHex: '#a78bfa',
    centerLat: 44,
    centerLon: -96,
    eulerPole: { lat: -48.0, lon: 115.0, degPerMyr: 0.25 },
    polygons: [
      [
        [-168, 66],
        [-142, 60],
        [-126, 48],
        [-122, 37], // San Andreas
        [-106, 18],
        [-86, 17], // Cayman / Caribbean N
        [-58, 18],
        [-44, 24], // Mid-Atlantic Ridge North
        [-28, 36],
        [-26, 64],
        [-10, 82],
        [-168, 82],
        [-168, 66],
      ],
    ],
    landmarksAr: ['صدع سان أندرياس التحويلي', 'قوس جبال كاسكيد البركاني', 'ظهر وسط الأطلسي الشمالي'],
    scientificSummaryAr:
      'تتحرك غرباً مبتعدةً عن أوراسيا عبر ظهر وسط المحيط الأطلسي، وتحتك جانبياً بصفيحة المحيط الهادئ على طول صدع سان أندرياس الشهير في كاليفورنيا.',
  },
  {
    id: 'south_american',
    nameAr: 'صفيحة أمريكا الجنوبية',
    nameEn: 'South American Plate',
    crustType: 'مختلطة (قارية ومحيطية)',
    avgDensityGcm3: 2.77,
    thicknessKm: 130,
    speedCmPerYr: 2.8,
    directionAr: 'غرباً (نحو صفيحة نازكا)',
    color: '#84cc16',
    accentHex: '#a3e635',
    centerLat: -18,
    centerLon: -56,
    eulerPole: { lat: -58.0, lon: 125.0, degPerMyr: 0.31 },
    polygons: [
      [
        [-78, 10],
        [-58, 12],
        [-44, 14], // Mid-Atlantic Equatorial
        [-30, 15],
        [-24, 2],
        [-14, -10],
        [-15, -45],
        [-26, -56], // South Sandwich
        [-68, -56], // Tierra del Fuego
        [-75, -44], // Chile Trench
        [-71, -18], // Peru-Chile Trench
        [-81, -4],
        [-78, 10],
      ],
    ],
    landmarksAr: ['سلسلة جبال الأنديز البركانية', 'تطابق الساحل الشرقي مع أفريقيا (دليل فيغنر)', 'خندق بيرو - تشيلي'],
    scientificSummaryAr:
      'تزحف غرباً مبتعدةً عن أفريقيا فتصطدم بصفيحة نازكا المحيطية التي تغوص تحتها، مما رفع سلسلة جبال الأنديز البركانية الممتدة بطول 7,000 كم.',
  },
  {
    id: 'nazca',
    nameAr: 'صفيحة نازكا المحيطية',
    nameEn: 'Nazca Plate',
    crustType: 'محيطية غالبة',
    avgDensityGcm3: 3.05,
    thicknessKm: 65,
    speedCmPerYr: 7.4,
    directionAr: 'شرقاً (تغوص تحت أمريكا الجنوبية)',
    color: '#f97316',
    accentHex: '#fb923c',
    centerLat: -18,
    centerLon: -92,
    eulerPole: { lat: 56.0, lon: -94.0, degPerMyr: 0.68 },
    polygons: [
      [
        [-104, 4],
        [-80, 4],
        [-81, -4],
        [-71, -18],
        [-75, -44],
        [-112, -42],
        [-112, -25],
        [-104, 4],
      ],
    ],
    landmarksAr: ['نطاق اندساس بيرو-تشيلي العميق', 'مرتفع شرق المحيط الهادئ المتباعد', 'أعنف زلزال مسجّل في التاريخ (تشيلي 1960 — 9.5 Mw)'],
    scientificSummaryAr:
      'المثال الكلاسيكي للاندساس المحيطي-القاري: تولد في مرتفع شرق الهادئ وتندفع شرقاً بكثافتها العالية لتغوص تحت أمريكا الجنوبية مسببةً زلازل عميقة وبراكين الأنديز.',
  },
  {
    id: 'caribbean_cocos',
    nameAr: 'صفيحتا كوكوس والكاريبي',
    nameEn: 'Cocos & Caribbean Plates',
    crustType: 'محيطية غالبة',
    avgDensityGcm3: 2.94,
    thicknessKm: 75,
    speedCmPerYr: 5.1,
    directionAr: 'شمال شرق / شرق',
    color: '#e11d48',
    accentHex: '#fb7185',
    centerLat: 13,
    centerLon: -82,
    eulerPole: { lat: 35.0, lon: -115.0, degPerMyr: 0.45 },
    polygons: [
      [
        [-106, 18],
        [-86, 17],
        [-58, 18],
        [-58, 12],
        [-78, 10],
        [-80, 4],
        [-104, 4],
        [-106, 18],
      ],
    ],
    landmarksAr: ['قوس جزر الأنتيل البركاني', 'خندق أمريكا الوسطى', 'خندق بورتوريكو'],
    scientificSummaryAr:
      'منطقة تكتونية نشطة معقدة بين الأمريكتين تضم أقواس جزر بركانية ناتجة عن اندساس محيطي-محيطي وصدوع تحويلية كبرى.',
  },
  {
    id: 'antarctic',
    nameAr: 'الصفيحة القطبية الجنوبية',
    nameEn: 'Antarctic Plate',
    crustType: 'مختلطة (قارية ومحيطية)',
    avgDensityGcm3: 2.79,
    thicknessKm: 140,
    speedCmPerYr: 1.1,
    directionAr: 'دوران بطيء محاط بظهور تباعد محيطية',
    color: '#64748b',
    accentHex: '#94a3b8',
    centerLat: -76,
    centerLon: 20,
    eulerPole: { lat: -82.0, lon: 45.0, degPerMyr: 0.14 },
    polygons: [
      [
        [-180, -54],
        [180, -54],
        [180, -90],
        [-180, -90],
        [-180, -54],
      ],
    ],
    landmarksAr: ['حزام ظهور التباعد المحيطة بالقارة القطبية', 'بركان جبل إريبوس النشط', 'سلسلة الجبال العابرة للقارة القطبية'],
    scientificSummaryAr:
      'تحيط بها حدود صفائح متباعدة تقريباً من جميع الاتجاهات، مما يبقي القارة القطبية الجنوبية مستقرة نسبياً حول القطب الجنوبي.',
  },
];

/**
 * Classified Global Plate Boundaries rendered on the 3D Globe with real physics attributes
 */
export const GLOBAL_PLATE_BOUNDARIES: PlateBoundaryArc[] = [
  {
    id: 'dead_sea_red_sea',
    nameAr: 'أخدود البحر الأحمر وصدع البحر الميت التحويلي (الأردن)',
    kind: 'transform',
    platesAr: 'الصفيحة العربية ↔ الصفيحة الأفريقية',
    rateCmYr: 1.8,
    earthquakeDepthAr: 'زلازل ضحلة (5 – 25 كم)',
    volcanismAr: 'حرات بازلتية محدودة وانفتاح محيطي في البحر الأحمر',
    points: [
      [53.0, 14.0],
      [43.3, 12.6],
      [38.5, 20.5],
      [34.9, 29.5], // Aqaba
      [35.5, 31.5], // Dead Sea
      [35.6, 33.2], // Jordan Valley
      [36.8, 37.2],
    ],
    deductiveClueAr: 'انزلاق الصفيحة العربية شمالاً أسرع من سيناء وأفريقيا أنشأ حوض البحر الميت الانهدامي كأخفض بقعة على اليابسة (-430 م).',
  },
  {
    id: 'mid_atlantic_ridge',
    nameAr: 'ظهر وسط المحيط الأطلسي (Mid-Atlantic Ridge)',
    kind: 'divergent',
    platesAr: 'أمريكا الشمالية والجنوبية ← → أوراسيا وأفريقيا',
    rateCmYr: 2.5,
    earthquakeDepthAr: 'ضحلة على محور الخسف (< 15 كم)',
    volcanismAr: 'براكين بازلتية هادئة مستمرة تبني قشرة محيطية شابة (تشمل آيسلندا)',
    points: [
      [-18, 72],
      [-20, 65],
      [-29, 45],
      [-32, 30],
      [-43, 15],
      [-18, 0],
      [-14, -18],
      [-15, -42],
    ],
    deductiveClueAr: 'تزداد أعمار الصخور البازلتية وسماكة الرسوبيات تدريجياً وبشكل متماثل كلما ابتعدنا شرقاً وغرباً عن محور هذا الظهر!',
  },
  {
    id: 'peru_chile_trench',
    nameAr: 'خندق بيرو - تشيلي وجبال الأنديز',
    kind: 'convergent_subduction',
    platesAr: 'صفيحة نازكا المحيطية ↘ صفيحة أمريكا الجنوبية',
    rateCmYr: 7.4,
    earthquakeDepthAr: 'ضحلة إلى عميقة جداً (10 – 650 كم — نطاق بينيوف)',
    volcanismAr: 'قوس براكين الأنديز الأنديزيتية العنيفة على اليابسة',
    points: [
      [-79, 2],
      [-81, -5],
      [-76, -14],
      [-71, -20],
      [-72, -33],
      [-75, -44],
    ],
    deductiveClueAr: 'تزداد أعماق بؤر الزلازل كلما اتجهنا شرقاً داخل قارة أمريكا الجنوبية، مما يثبت غوص صفيحة نازكا بزاوية مائلة تحت القارة!',
  },
  {
    id: 'himalaya_zagros_collision',
    nameAr: 'حزام تصادم زاغروس والهيمالايا القاري',
    kind: 'convergent_collision',
    platesAr: 'الصفيحتان العربية والهندية ↑ الصفيحة الأوراسية',
    rateCmYr: 5.2,
    earthquakeDepthAr: 'ضحلة إلى متوسطة عنيفة ضمن القشرة السميكة (10 – 90 كم)',
    volcanismAr: 'انعدام البراكين الحديثة لعدم غوص القشرة القارية الخفيفة للأعماق المنصهرة',
    points: [
      [44, 37.5],
      [51, 32],
      [57, 27],
      [68, 30],
      [75, 34.5],
      [86, 28], // Everest!
      [96, 28],
    ],
    deductiveClueAr: 'وجود أحافير بحرية في قمة إفرست على ارتفاع 8,849 م يثبت أن قاع بحر تيثس القديم انضغط وارتفع بين قارتين متصادمتين!',
  },
  {
    id: 'pacific_ring_west',
    nameAr: 'خنادق اليابان وماريانا (حزام النار الغربي)',
    kind: 'convergent_subduction',
    platesAr: 'صفيحة المحيط الهادئ ↙ أوراسيا والفلبين',
    rateCmYr: 8.8,
    earthquakeDepthAr: 'ضحلة إلى سحيقة (حتى 680 كم)',
    volcanismAr: 'أقواس جزر بركانية نشطة (اليابان، ماريانا)',
    points: [
      [162, 54],
      [146, 42],
      [142, 35],
      [144, 22],
      [142, 12],
    ],
    deductiveClueAr: 'غوص أقدم وأبرد قشرة محيطية كثيفة على الأرض أنشأ خندق ماريانا بعمق ~11 كم.',
  },
  {
    id: 'san_andreas_fault',
    nameAr: 'صدع سان أندرياس التحويلي',
    kind: 'transform',
    platesAr: 'صفيحة المحيط الهادئ ⇅ صفيحة أمريكا الشمالية',
    rateCmYr: 4.6,
    earthquakeDepthAr: 'زلازل ضحلة قوية (< 20 كم)',
    volcanismAr: 'لا يتولد نشاط بركاني لأن القشرة لا تُبنى ولا تغوص',
    points: [
      [-125, 41],
      [-122.4, 37.7],
      [-118.5, 34.5],
      [-114, 30],
    ],
    deductiveClueAr: 'إزاحة الأودية النهرية أفقياً على جانبي الصدع تثبت الحركة القصّية الجانبية دون استحداث قشرة جديدة.',
  },
];

export const GLOBE_CAMERA_PRESETS: CameraHotspotPreset[] = [
  {
    id: 'global',
    labelAr: 'كوكب الأرض الكامل',
    lat: 20,
    lon: 32,
    distance: 8.2,
    plateId: 'arabian',
    badgeAr: 'منظور مداري (قرّب لتقسيم الصفائح)',
  },
  {
    id: 'jordan_arabia',
    labelAr: '🇯🇴 الصفيحة العربية وصدع الأردن',
    lat: 27,
    lon: 41,
    distance: 4.5,
    plateId: 'arabian',
    badgeAr: 'انفتاح البحر الأحمر وصدع البحر الميت التحويلي',
  },
  {
    id: 'atlantic_rift',
    labelAr: '🌊 توسع المحيط الأطلسي',
    lat: 8,
    lon: -26,
    distance: 4.8,
    plateId: 'south_american',
    badgeAr: 'حدود متباعدة — تباعد أفريقيا وأمريكا الجنوبية',
  },
  {
    id: 'himalaya',
    labelAr: '🏔️ تصادم الهند والهيمالايا',
    lat: 24,
    lon: 82,
    distance: 4.7,
    plateId: 'indo_australian',
    badgeAr: 'تصادم قاري-قاري ورفع أعلى جبال الأرض',
  },
  {
    id: 'andes_nazca',
    labelAr: '🌋 اندساس نازكا والأنديز',
    lat: -18,
    lon: -75,
    distance: 4.7,
    plateId: 'nazca',
    badgeAr: 'غوص صفيحة محيطية كثيفة تحت قارية',
  },
];

/**
 * Simplified continental coastline outlines [lon, lat] for crisp offline 2048×1024 procedural Earth CanvasTexture
 */
export const CONTINENT_OUTLINES: { name: string; biome: 'temperate' | 'desert' | 'ice' | 'tropical'; poly: [number, number][] }[] = [
  // Africa
  {
    name: 'africa',
    biome: 'desert',
    poly: [
      [-17, 15], [-13, 28], [-6, 35.8], [10, 37], [25, 31.5], [32.5, 31.2], [34.8, 28], [43, 12],
      [51, 11.8], [41, -2], [40, -15], [33, -26], [20, -34.8], [18, -34], [12, -17], [9, 4], [-8, 5], [-17, 15],
    ],
  },
  // Arabian Peninsula & Levant (Jordan, Palestine, Syria, Iraq, Arabia)
  {
    name: 'arabia',
    biome: 'desert',
    poly: [
      [34.5, 31.5], [35.8, 36.5], [42, 37.5], [48.5, 30], [56.3, 26.2], [59.8, 22.5],
      [54, 16.5], [43.5, 12.6], [39, 21], [34.9, 29.5], [34.5, 31.5],
    ],
  },
  // Madagascar
  {
    name: 'madagascar',
    biome: 'tropical',
    poly: [[44, -25], [49, -12], [50, -16], [47, -25], [44, -25]],
  },
  // Eurasia (Europe + Asia + India)
  {
    name: 'eurasia',
    biome: 'temperate',
    poly: [
      [-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [5, 60], [16, 69], [28, 71],
      [60, 70], [105, 76], [145, 71], [178, 66], [160, 54], [140, 54], [132, 43], [126, 38],
      [121, 31], [114, 22], [108, 16], [103, 2], [98, 16], [90, 22], [80, 12], [77, 8],
      [72, 20], [67, 25], [57, 26], [49, 30], [42, 38], [36, 36.5], [27, 37], [23, 38],
      [16, 40], [13, 45], [5, 43], [0, 38], [-5.5, 36], [-9, 37],
    ],
  },
  // UK & Japan & SE Asia islands
  { name: 'uk', biome: 'temperate', poly: [[-6, 50], [-3, 58], [1.5, 52], [-6, 50]] },
  { name: 'japan', biome: 'temperate', poly: [[130, 31], [137, 36], [142, 43], [141, 36], [130, 31]] },
  { name: 'sumatra_java', biome: 'tropical', poly: [[96, 5], [106, -6], [115, -8], [104, -3], [96, 5]] },
  { name: 'borneo', biome: 'tropical', poly: [[109, 1], [116, 6], [118, 0], [112, -3], [109, 1]] },
  // Australia & New Zealand
  {
    name: 'australia',
    biome: 'desert',
    poly: [
      [114, -22], [123, -16], [131, -12], [142, -11], [153, -27], [149, -38],
      [139, -36], [130, -32], [115, -34], [114, -22],
    ],
  },
  { name: 'nz', biome: 'temperate', poly: [[167, -46], [174, -36], [178, -38], [171, -45], [167, -46]] },
  // North America & Greenland
  {
    name: 'north_america',
    biome: 'temperate',
    poly: [
      [-166, 65], [-160, 71], [-125, 70], [-95, 72], [-80, 63], [-64, 60], [-55, 48],
      [-70, 42], [-76, 35], [-81, 25], [-83, 29], [-97, 26], [-96, 19], [-88, 21],
      [-83, 10], [-78, 8], [-85, 11], [-94, 16], [-105, 20], [-112, 29], [-117, 32],
      [-124, 42], [-125, 49], [-136, 58], [-152, 60], [-165, 55], [-166, 65],
    ],
  },
  {
    name: 'greenland',
    biome: 'ice',
    poly: [[-52, 60], [-56, 74], [-30, 83], [-18, 75], [-24, 68], [-44, 60], [-52, 60]],
  },
  // South America
  {
    name: 'south_america',
    biome: 'tropical',
    poly: [
      [-78, 9], [-72, 12], [-61, 10], [-50, 1], [-35, -6], [-39, -18], [-43, -23],
      [-53, -33], [-63, -41], [-68, -55], [-74, -52], [-73, -40], [-71, -30],
      [-70, -18], [-77, -11], [-81, -4], [-78, 9],
    ],
  },
  // Antarctica
  {
    name: 'antarctica',
    biome: 'ice',
    poly: [
      [-180, -72], [-120, -73], [-62, -64], [-40, -76], [10, -70], [75, -68],
      [140, -67], [175, -74], [180, -72], [180, -89.9], [-180, -89.9], [-180, -72],
    ],
  },
];

/**
 * Geomagnetic Polarity Time Scale (GPTS) epochs for the Paleomagnetic Seafloor Spreading Deduction Lab
 */
export const PALEOMAGNETIC_EPOCHS: MagneticStripeEpoch[] = [
  { id: 'brunhes', nameAr: 'حقبة برونز الحالية (قطبية عادية +)', nameEn: 'Brunhes Normal', startMyr: 0, endMyr: 0.78, polarity: 'normal' },
  { id: 'matuyama', nameAr: 'حقبة ماتوياما (قطبية معكوسة −)', nameEn: 'Matuyama Reversed', startMyr: 0.78, endMyr: 2.58, polarity: 'reversed' },
  { id: 'gauss', nameAr: 'حقبة غاوس (قطبية عادية +)', nameEn: 'Gauss Normal', startMyr: 2.58, endMyr: 3.58, polarity: 'normal' },
  { id: 'gilbert', nameAr: 'حقبة غيلبرت (قطبية معكوسة −)', nameEn: 'Gilbert Reversed', startMyr: 3.58, endMyr: 5.2, polarity: 'reversed' },
];

/**
 * Inquiry-based Deductive Investigation Cases
 */
export const DEDUCTIVE_CASES: DeductiveCase[] = [
  {
    id: 'case_paleomag',
    titleAr: 'الاستنتاج 1: لغز تماثل الأشرطة المغناطيسية حول ظهر المحيط',
    phenomenonAr:
      'رصدت سفينة المسح الجيوفيزيائي أن صخور البازلت على بُعد 78 كم شرق محور ظهر المحيط، وعلى بُعد 78 كم غرب المحور تماماً، تمتلكان نفس العمر الإشعاعي (2.6 مليون سنة) ونفس الانعكاس المغناطيسي السالب.',
    measuredEvidenceAr: [
      'المسافة من محور الظهر لكلا الجانبين: d = 78 km = 7,800,000 cm',
      'عمر البازلت المقاس بالنظائر المشعة: t = 2.6 مليون سنة',
      'سمك الرسوبيات البحرية صفر عند المحور ويزداد بالابتعاد في الاتجاهين',
    ],
    questionAr: 'ماذا نستنتج رياضياً وجيولوجياً عن آلية حركة قاع المحيط ومعدل التباعد الكلي بين الصفيحتين؟',
    optionsAr: [
      'قاع المحيط ثابت والأقطاب المغناطيسية تتحرك فقط فوق الصخور الصلبة',
      'تتولد قشرة جديدة عند المحور وتزحف لكل جانب بسرعة 3 سم/سنة (معدل تباعد كلي = 6 سم/سنة)',
      'تغوص القشرة داخل محور الظهر بسرعة 78 كم/سنة',
      'عمر القشرة عند المحور أقدم من عمرها قرب القارات',
    ],
    correctIndex: 1,
    deductionExplanationAr:
      'بقسمة المسافة لنصف الحوض (7.8×10⁶ سم) على العمر (2.6×10⁶ سنة) نحصل على سرعة توسع كل جانب = 3.0 سم/سنة، وبما أن الصفيحتين تتباعدان في اتجاهين متعاكسين فإن معدل التباعد الكلي = 6.0 سم/سنة (برهان هاري هيس وفين-ماثيوز).',
    targetBoundaryMode: 'divergent',
  },
  {
    id: 'case_benioff',
    titleAr: 'الاستنتاج 2: ميلان أعماق الزلازل وموقع قوس البراكين',
    phenomenonAr:
      'في الساحل الغربي لأمريكا الجنوبية، سُجّلت زلازل ضحلة (15 كم) تحت خندق المحيط مباشرة، وزلازل متوسطة (120 كم) تحت السلسلة الساحلية، وزلازل سحيقة (580 كم) شرق جبال الأنديز داخل القارة، بينما تصطف البراكين فوق منطقة عمق 110 كم.',
    measuredEvidenceAr: [
      'كثافة صفيحة نازكا المحيطية البازلتية: 3.05 غ/سم³',
      'كثافة صفيحة أمريكا الجنوبية القارية الغرانيتية: 2.72 غ/سم³',
      'تدرج مائل متصل لبؤر الزلازل (نطاق واداتي-بينيوف)',
    ],
    questionAr: 'ما التفسير الاستنتاجي الدقيق لترتيب أعماق الزلازل وتشكل البراكين على بُعد ~150 كم من الخندق؟',
    optionsAr: [
      'الصفيحة القارية الخفيفة تغوص تحت المحيطية الكثيفة عمودياً',
      'الصفيحة المحيطية الأعلى كثافة تغوص بزاوية مائلة تحت القارية، وعند عمق ~110 كم تحرر ماءها فتخفض درجة انصهار الستار مشكلةً صهارة البراكين',
      'الحد بين الصفيحتين تحويلي أفقي مثل صدع البحر الميت',
      'الزلازل العميقة ناتجة عن الرياح والتيارات البحرية',
    ],
    correctIndex: 1,
    deductionExplanationAr:
      'فارق الكثافة يجبر الغلاف الصخري المحيطي البارد والكثيف على الغوص بزاوية مائلة (تحددها بؤر الزلازل)، وعند عمق ~100–120 كم تخرج السوائل من المعادن المائية فتُحدث انصهاراً جزئياً في وشاح الصفيحة العلوية يغذي قوس البراكين.',
    targetBoundaryMode: 'convergent_subduction',
  },
  {
    id: 'case_himalaya_vs_andes',
    titleAr: 'الاستنتاج 3: لماذا تخلو جبال الهيمالايا من البراكين النشطة رغم ضخامة الزلازل؟',
    phenomenonAr:
      'كلا جبال الأنديز وجبال الهيمالايا نشأتا عند حدود صفائح متقاربة وتشهدان زلازل مدمرة، لكن الأنديز تعج بالبراكين الثائرة بينما تكاد تخلو الهيمالايا من أي بركان نشط!',
    measuredEvidenceAr: [
      'الهيمالايا: تصادم الصفيحة الهندية القارية (2.70 غ/سم³) مع الأوراسية القارية (2.72 غ/سم³)',
      'سماكة القشرة القارية تحت التبت والهيمالايا تضاعفت إلى ~75 كم',
      'وجود أحافير بحرية لبحر تيثس القديم فوق قمم الهيمالايا',
    ],
    questionAr: 'ما السبب الفيزيائي لغياب القوس البركاني في الهيمالايا مقارنةً بالأنديز؟',
    optionsAr: [
      'لأن برودة الثلوج فوق إفرست تجمّد الصهارة',
      'لأن كلتا الصفيحتين قاريتان خفيفتا الكثافة وعاليتا الطفو، فلا تغوص أيٌّ منهما في أعماق الستار لتوليد انصهار الاندساس بل تتجعدان وترتفعان للأعلى',
      'لأن الصفيحة الهندية متوقفة تماماً عن الحركة',
      'لأن الهيمالايا تقع فوق حد متباعد',
    ],
    correctIndex: 1,
    deductionExplanationAr:
      'طفو القشرة القارية الغرانيتية يمنع اندساسها العميق في الستار الأعلى الكثافة (~3.3 غ/سم³)، فتتكدس القشرتان وتنطويان صعوداً مع زلازل قشرية عنيفة دون انصهار اندساسي.',
    targetBoundaryMode: 'convergent_collision',
  },
  {
    id: 'case_dead_sea_jordan',
    titleAr: 'الاستنتاج 4: جيولوجية الأردن — إزاحة وادي عربة والبحر الميت',
    phenomenonAr:
      'لاحظ الجيولوجيون في الأردن وفلسطين أن التكوينات الصخرية وخامات النحاس والمنغنيز في «فينان» شرق وادي عربة تطابق تماماً صخور «تمناع» غرب الوادي، لكنها مزاحة شمالاً بنحو 107 كم!',
    measuredEvidenceAr: [
      'عمر بداية الحركة على صدع البحر الميت: ~18 إلى 20 مليون سنة',
      'مقدار الإزاحة الأفقية اليسارية المقاسة للصخور المتناظرة: ~107 كم',
      'غياب خندق محيطي عميق أو قوس براكين اندساسي على طول وادي الأردن',
    ],
    questionAr: 'ماذا يثبت هذا التطابق المزاح عن طبيعة حد الصفيحة العربية الغربي ومعدل حركتها؟',
    optionsAr: [
      'حد اندساس محيطي عميق بسرعة 50 سم/سنة',
      'صدع تحويلي انزلاقي يساري (Left-Lateral Transform) تتحرك فيه الصفيحة العربية شمالاً بالنسبة لسيناء وأفريقيا بمعدل وسطي ~5.5 مم/سنة',
      'تصادم قاري رفع جبال الهيمالايا في غور الأردن',
      'الصخور تشكلت مصادفةً ولا علاقة لها بحركة الصفائح',
    ],
    correctIndex: 1,
    deductionExplanationAr:
      'بقسمة الإزاحة الكلية (107,000,000 مم) على ~19 مليون سنة نستنتج معدل انزلاق وسطي ~5.6 مم/سنة يتطابق بصورة مذهلة مع قياسات أقمار GPS الحديثة في الأردن (~4.5–5 مم/سنة شمالاً)!',
    targetBoundaryMode: 'transform',
  },
];

export const TECTONICS_QUIZ: TectonicQuizQuestion[] = [
  {
    id: 1,
    difficulty: 'basic',
    topicAr: 'بنية الأرض والغلاف الصخري',
    question: 'ممّ تتكون «الصفيحة التكتونية» (الغلاف الصخري — Lithosphere) علمياً؟',
    options: [
      'القشرة الأرضية فقط دون أي جزء من الستار',
      'القشرة الأرضية (القارية أو المحيطية) مع الجزء العلوي الصلب من الستار، وتطفو فوق الغلاف المائع (Asthenosphere)',
      'اللب الخارجي السائل فقط',
      'مياه المحيطات والغلاف الجوي',
    ],
    correctAnswer: 1,
    explanation: 'يشمل الغلاف الصخري القشرة وأعلى الستار الصلب بسمك 60–150 كم، ويتحرك فوق طبقة الأسثينوسفير اللدنة المنصهرة جزئياً.',
  },
  {
    id: 2,
    difficulty: 'basic',
    topicAr: 'المحرك الفيزيائي للصفائح',
    question: 'ما القوى الفيزيائية الرئيسية التي تحرّك الصفائح التكتونية عبر ملايين السنين؟',
    options: [
      'دوران القمر والرياح السطحية فقط',
      'تيارات الحمل الحراري في الستار مع قوة سحب اللوح الغائص (Slab Pull) ودفع ظهر المحيط (Ridge Push)',
      'المجال المغناطيسي للشمس',
      'أمواج المد والجزر في المحيطات',
    ],
    correctAnswer: 1,
    explanation: 'تتضافر تيارات الحمل في الوشاح مع قوة سحب الصفيحة المحيطية الكثيفة الغائصة (وهي الأقوى) ودفع المرتفعات المحيطية لتحريك الصفائح.',
  },
  {
    id: 3,
    difficulty: 'basic',
    topicAr: 'جيولوجية الأردن والصفيحة العربية',
    question: 'ما نوع الحد التكتوني الذي يمثله صدع البحر الميت ووادي عربة في الأردن؟',
    options: [
      'حد تقارب واندساس محيطي عميق',
      'حد تحويلي انزلاقي (Transform) تنزلق على طوله الصفيحة العربية شمالاً بمحاذاة صفيحة أفريقيا/سيناء',
      'ظهر محيط هادئ قديم',
      'بقعة جليدية ثابتة',
    ],
    correctAnswer: 1,
    explanation: 'صدع البحر الميت التحويلي ينقل الحركة التباعدية في البحر الأحمر شمالاً نحو نطاق التصادم في جبال طوروس وزاغروس.',
  },
  {
    id: 4,
    difficulty: 'basic',
    topicAr: 'الحدود المتباعدة',
    question: 'أيٌّ من الظواهر التالية ينشأ عن ابتعاد صفيحتين قاريتين ثم استمرار تباعدهما لملايين السنين؟',
    options: [
      'انغلاق المحيطات وتكوّن الهيمالايا',
      'حفرة انهدام قاري (مثل الأخدود الأفريقي) تتطور إلى بحر ضيق طويل (كالبحر الأحمر) ثم حوض محيطي واسع',
      'اختفاء الصهارة وتجمد الستار',
      'تحوّل الغرانيت إلى جليد',
    ],
    correctAnswer: 1,
    explanation: 'يمثل الأخدود الأفريقي المرحلة المبكرة، والبحر الأحمر المرحلة المتوسطة، والمحيط الأطلسي المرحلة الناضجة لتباعد الصفائح.',
  },
  {
    id: 5,
    difficulty: 'basic',
    topicAr: 'فرضية فيغنر وتوسع قاع المحيط',
    question: 'لماذا رُفضت فرضية الانجراف القاري لألفريد فيغنر عام 1912 في البداية رغم قوة أدلة الأحافير وتطابق القارات؟',
    options: [
      'لأن القارات لم تكن مرسومة على الخرائط',
      'لأنه لم يتمكن من تقديم آلية فيزيائية مقنعة تفسر القوة القادرة على تحريك القارات، قبل اكتشاف توسع قاع المحيط لاحقاً',
      'لأن أحافير الميزوصور وُجدت في الفضاء',
      'لأنه ادعى أن الأرض مسطحة',
    ],
    correctAnswer: 1,
    explanation: 'ظلت آلية الحركة لغزاً حتى ستينيات القرن العشرين حين أثبت هاري هيس والأشرطة المغناطيسية توسع قاع المحيط وحركة الغلاف الصخري ككل.',
  },
  {
    id: 6,
    difficulty: 'basic',
    topicAr: 'كثافة القشرة والاندساس',
    question: 'عند تقارب صفيحة محيطية مع صفيحة قارية، لماذا تغوص الصفيحة المحيطية دائماً تحت القارية؟',
    options: [
      'لأن الصفيحة المحيطية أسمك وأخف وزناً',
      'لأن القشرة المحيطية البازلتية أعلى كثافة (~3.0 غ/سم³) من القشرة القارية الغرانيتية (~2.7 غ/سم³)',
      'بسبب ضغط الأسماك في المحيط',
      'لأن القارات تتحرك بسرعة الضوء',
    ],
    correctAnswer: 1,
    explanation: 'تركيب البازلت والجابرو الغني بالحديد والمغنيسيوم يجعل الصفيحة المحيطية أكثر كثافة وأقل طفواً فتغوص في الستار.',
  },
  {
    id: 7,
    difficulty: 'advanced',
    topicAr: 'المغناطيسية القديمة وتوسع المحيط',
    question: 'صخرة بازلتية في قاع الأطلسي عمرها 4 ملايين سنة وتبعد 100 كم عن محور ظهر وسط الأطلسي؛ كم يبلغ معدل التباعد الكلي بين الصفيحتين؟',
    options: ['1.25 سم/سنة', '2.5 سم/سنة', '5.0 سم/سنة', '25 سم/سنة'],
    correctAnswer: 2,
    explanation: 'سرعة جانب واحد = 10,000,000 سم ÷ 4,000,000 سنة = 2.5 سم/سنة؛ وبما أن التوسع متماثل للجانبين فإن معدل التباعد الكلي = 2 × 2.5 = 5.0 سم/سنة.',
  },
  {
    id: 8,
    difficulty: 'advanced',
    topicAr: 'البقع الساخنة وسلاسل الجزر',
    question: 'إذا كانت جزر أرخبيل بركاني ناتجة عن بقعة ساخنة ثابتة في الستار تزداد عمراً كلما اتجهنا نحو الشمال الغربي (NW)، فما اتجاه حركة الصفيحة التكتونية فوقها؟',
    options: ['نحو الجنوب الشرقي (SE)', 'نحو الشمال الغربي (NW)', 'نحو الشرق تماماً', 'الصفيحة لا تتحرك والبقعة تدور'],
    correctAnswer: 1,
    explanation: 'الجزر الأقدم حُملت بعيداً مع حركة الصفيحة؛ لذا فإن اتجاه تزايد عمر الجزر (NW كما في جزر هاواي) هو نفسه اتجاه حركة الصفيحة التكتونية!',
  },
  {
    id: 9,
    difficulty: 'advanced',
    topicAr: 'نطاق واداتي-بينيوف الزلزالي',
    question: 'أيٌّ من الحدود التكتونية التالية يمكن أن يولّد زلازل سحيقة العمق تصل بؤرتها إلى 600 كم تحت السطح؟',
    options: [
      'ظهر وسط المحيط المتباعد',
      'الصدوع التحويلية القارية',
      'نطاقات الاندساس حيث يغوص اللوح المحيطي البارد عميقاً في الستار (Wadati-Benioff Zone)',
      'البحيرات الجليدية',
    ],
    correctAnswer: 2,
    explanation: 'وحده الغلاف الصخري المحيطي البارد الغائص يحتفظ بهشاشته لمئات الكيلومترات داخل الستار مولّداً زلازل عميقة حتى ~680 كم.',
  },
  {
    id: 10,
    difficulty: 'advanced',
    topicAr: 'مبرهنة أويلر الحركية على الكرة',
    question: 'وفق الهندسة الكروية لحركة الصفائح على كوكب الأرض، كيف تتغير السرعة الخطية التباعدية على طول ظهر محيطي بالنسبة لقطب دوران أويلر (Euler Pole)؟',
    options: [
      'تكون عظمى عند قطب أويلر وصفرية عند خط استواء قطب الدوران',
      'تكون صفرية عند قطب أويلر وتبلغ قيمتها العظمى على بُعد 90° من قطب أويلر وفق v = ω × r',
      'تكون ثابتة تماماً في كل نقطة على الكرة',
      'تعتمد على درجة حرارة الجو فقط',
    ],
    correctAnswer: 1,
    explanation: 'لأن السرعة على سطح كرة v = ω R sin(θ) حيث θ البعد الزاوي عن قطب الدوران، تتسع المحيطات بشكل مروحي أسرع كلما ابتعدنا عن قطب أويلر حتى 90°.',
  },
  {
    id: 11,
    difficulty: 'advanced',
    topicAr: 'عمر القشرة المحيطية مقابل القارية',
    question: 'لماذا لا يتجاوز عمر أقدم قشرة محيطية في العالم ~200 مليون سنة، بينما يتجاوز عمر بعض صخور القارات 4 مليارات سنة؟',
    options: [
      'لأن المحيطات تكوّنت قبل 200 مليون سنة فقط',
      'لأن القشرة المحيطية تُعاد تدويرها باستمرار داخل الستار عبر الاندساس، بينما القشرة القارية الخفيفة تطفو ولا تندثر',
      'لأن مياه البحر تذيب البازلت خلال مليون سنة',
      'لأن البراكين القارية تمحو الصخور المحيطية',
    ],
    correctAnswer: 1,
    explanation: 'دورة التوليد عند ظهور المحيطات والاستهلاك عند خنادق الاندساس تجدد قيعان المحيطات بالكامل كل ~200 مليون سنة (دورة ويلسون).',
  },
  {
    id: 12,
    difficulty: 'advanced',
    topicAr: 'الانصهار الجزئي في نطاقات الاندساس',
    question: 'ما الآلية الجيوكيميائية الأساسية لتولّد الصهارة فوق الصفيحة الغائصة في نطاق الاندساس؟',
    options: [
      'احتكاك الهواء بقمة الجبل',
      'تحرر الماء والسوائل من المعادن المائية في اللوح الغائص إلى وشاح الصفيحة العلوية مما يخفض درجة انصهار صخور البيريدوتيت (Flux Melting)',
      'برودة مياه الخندق المحيطي',
      'تحلل النفط في القاع',
    ],
    correctAnswer: 1,
    explanation: 'إضافة البخار والماء إلى صخور الستار الساخنة تكسر روابط السيليكا فتخفض نقطة الانصهار بمئات الدرجات مولّدةً صهارة أنديزيتية صاعدة.',
  },
];
