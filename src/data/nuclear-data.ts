export interface Nucleus {
  id: string;
  element: string;
  symbol: string;
  massNumber: number;
  protons: number;
  neutrons: number;
  color: string;
  glowColor: string;
}

export interface FissionProduct {
  nucleus1: Nucleus;
  nucleus2: Nucleus;
  neutrons: number;
  energyMeV: number;
}

export interface FusionProduct {
  resultNucleus: Nucleus;
  energyMeV: number;
  particles: string[];
}

export interface FissileTargetSpec {
  id: 'u235' | 'pu239' | 'u238' | 'u233';
  label: string;
  isotopeFormula: string;
  classification: 'انشطاري (Fissile)' | 'خصب مولّد (Fertile)';
  protons: number;
  neutrons: number;
  thermalCrossSectionBarns: number;
  fastCrossSectionBarns: number;
  halfLife: string;
  massDefectU: number;
  energyMeV: number;
  promptNeutrons: number;
  thermalBehavior: 'fission' | 'capture';
  fastBehavior: 'fission' | 'scatter_low_prob';
  equationThermal: string;
  equationFast: string;
  fragmentA: { label: string; symbol: string; protons: number; neutrons: number; keMeV: number; colorTheme: 'barium' | 'xenon' | 'cesium' };
  fragmentB: { label: string; symbol: string; protons: number; neutrons: number; keMeV: number; colorTheme: 'krypton' | 'strontium' | 'rubidium' };
  captureProductLabel?: string;
  scientificNote: string;
}

export interface FusionCycleSpec {
  id: 'dt' | 'dd' | 'dhe3' | 'pb11';
  name: string;
  shortName: string;
  equation: string;
  qValueMeV: number;
  ignitionTempMK: number;
  optimalTempMK: number;
  lawsonThreshold: number; // in 10^21 m^-3 * s * keV units
  aneutronic: boolean;
  reactantA: { label: string; protons: number; neutrons: number; color: string };
  reactantB: { label: string; protons: number; neutrons: number; color: string };
  productMain: string;
  productSecondary: string;
  energyPerKgTJ: number;
  description: string;
}

export interface ReactorDesignSpec {
  id: 'pwr' | 'candu' | 'htgr';
  name: string;
  shortLabel: string;
  moderator: string;
  coolant: string;
  enrichmentLabel: string;
  nominalTempC: number;
  warningTempC: number;
  scramTempC: number;
  nominalPressureBar: number;
  thermalEfficiency: number; // 0..1
  dopplerCoeffPcmPerC: number; // negative reactivity feedback
  baseReactivityExcess: number;
  hasCherenkovPool: boolean;
  poolColor: string;
  description: string;
}

export interface BindingEnergyPoint {
  symbol: string;
  nameAr: string;
  massNumber: number;
  protons: number;
  bindingPerNucleonMeV: number;
  region: 'fusion' | 'peak' | 'fission';
  note: string;
}

export interface MassDefectPreset {
  id: string;
  name: string;
  kind: 'fission' | 'fusion';
  equation: string;
  reactantMassU: number;
  productMassU: number;
  energyPerEventMeV: number;
  molarMassG: number;
}

export interface InspectorItem3D {
  id: string;
  title: string;
  subtitle: string;
  material: string;
  physicsRole: string;
  keyMetric: string;
}

export interface NuclearQuizQuestion {
  id: number;
  category: 'fission' | 'fusion' | 'reactor' | 'energy';
  difficulty: 'basic' | 'advanced';
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  formulaHint?: string;
}

export const NUCLEAR_ELEMENTS: Record<string, Nucleus> = {
  uranium235: {
    id: 'U-235',
    element: 'يورانيوم',
    symbol: 'U',
    massNumber: 235,
    protons: 92,
    neutrons: 143,
    color: '#10b981',
    glowColor: '#34d399',
  },
  deuterium: {
    id: 'H-2',
    element: 'ديوتيريوم',
    symbol: 'D',
    massNumber: 2,
    protons: 1,
    neutrons: 1,
    color: '#3b82f6',
    glowColor: '#60a5fa',
  },
  tritium: {
    id: 'H-3',
    element: 'تريتيوم',
    symbol: 'T',
    massNumber: 3,
    protons: 1,
    neutrons: 2,
    color: '#8b5cf6',
    glowColor: '#a78bfa',
  },
  helium: {
    id: 'He-4',
    element: 'هيليوم',
    symbol: 'He',
    massNumber: 4,
    protons: 2,
    neutrons: 2,
    color: '#f59e0b',
    glowColor: '#fbbf24',
  },
  barium: {
    id: 'Ba-141',
    element: 'باريوم',
    symbol: 'Ba',
    massNumber: 141,
    protons: 56,
    neutrons: 85,
    color: '#ec4899',
    glowColor: '#f472b6',
  },
  krypton: {
    id: 'Kr-92',
    element: 'كريبتون',
    symbol: 'Kr',
    massNumber: 92,
    protons: 36,
    neutrons: 56,
    color: '#14b8a6',
    glowColor: '#2dd4bf',
  },
  helium3: {
    id: 'He-3',
    element: 'هيليوم-3',
    symbol: 'He',
    massNumber: 3,
    protons: 2,
    neutrons: 1,
    color: '#f97316',
    glowColor: '#fb923c',
  },
  strontium: {
    id: 'Sr-90',
    element: 'سترونتيوم',
    symbol: 'Sr',
    massNumber: 90,
    protons: 38,
    neutrons: 52,
    color: '#06b6d4',
    glowColor: '#22d3ee',
  },
  xenon: {
    id: 'Xe-140',
    element: 'زينون',
    symbol: 'Xe',
    massNumber: 140,
    protons: 54,
    neutrons: 86,
    color: '#8b5cf6',
    glowColor: '#a78bfa',
  },
  rubidium: {
    id: 'Rb-93',
    element: 'روبيديوم',
    symbol: 'Rb',
    massNumber: 93,
    protons: 37,
    neutrons: 56,
    color: '#f43f5e',
    glowColor: '#fb7185',
  },
  cesium: {
    id: 'Cs-137',
    element: 'سيزيوم',
    symbol: 'Cs',
    massNumber: 137,
    protons: 55,
    neutrons: 82,
    color: '#eab308',
    glowColor: '#facc15',
  },
  yttrium: {
    id: 'Y-93',
    element: 'إتريوم',
    symbol: 'Y',
    massNumber: 93,
    protons: 39,
    neutrons: 54,
    color: '#14b8a6',
    glowColor: '#2dd4bf',
  },
  zirconium: {
    id: 'Zr-97',
    element: 'زركونيوم',
    symbol: 'Zr',
    massNumber: 97,
    protons: 40,
    neutrons: 57,
    color: '#84cc16',
    glowColor: '#a3e635',
  },
  tellurium: {
    id: 'Te-134',
    element: 'تيلوريوم',
    symbol: 'Te',
    massNumber: 134,
    protons: 52,
    neutrons: 82,
    color: '#f59e0b',
    glowColor: '#fbbf24',
  },
  lithium: {
    id: 'Li-7',
    element: 'ليثيوم',
    symbol: 'Li',
    massNumber: 7,
    protons: 3,
    neutrons: 4,
    color: '#6366f1',
    glowColor: '#818cf8',
  },
  beryllium: {
    id: 'Be-9',
    element: 'بيريليوم',
    symbol: 'Be',
    massNumber: 9,
    protons: 4,
    neutrons: 5,
    color: '#14b8a6',
    glowColor: '#2dd4bf',
  },
};

export const FISSILE_TARGETS: Record<FissileTargetSpec['id'], FissileTargetSpec> = {
  u235: {
    id: 'u235',
    label: 'يورانيوم-235 (الوقود القياسي)',
    isotopeFormula: '²³⁵U',
    classification: 'انشطاري (Fissile)',
    protons: 92,
    neutrons: 143,
    thermalCrossSectionBarns: 585,
    fastCrossSectionBarns: 1.2,
    halfLife: '703.8 مليون سنة',
    massDefectU: 0.2174,
    energyMeV: 202.5,
    promptNeutrons: 3,
    thermalBehavior: 'fission',
    fastBehavior: 'scatter_low_prob',
    equationThermal: '¹n (0.025 eV) + ²³⁵U → ²³⁶U* → ¹⁴¹Ba + ⁹²Kr + 3¹n + 202.5 MeV',
    equationFast: '¹n (2 MeV) + ²³⁵U → احتمال انشطار ضعيف جداً (σ = 1.2 barn فقط بدون مهدئ)',
    fragmentA: { label: 'باريوم ¹⁴¹Ba', symbol: '¹⁴¹Ba', protons: 56, neutrons: 85, keMeV: 101, colorTheme: 'barium' },
    fragmentB: { label: 'كريبتون ⁹²Kr', symbol: '⁹²Kr', protons: 36, neutrons: 56, keMeV: 66, colorTheme: 'krypton' },
    scientificNote: 'النظير الطبيعي الوحيد القابل للانشطار بنيوترونات حرارية بطيئة؛ ترتفع مساحة مقطعه العرضي 480 ضعفاً عند تهدئة النيوترون!',
  },
  pu239: {
    id: 'pu239',
    label: 'بلوتونيوم-239 (وقود المفاعلات السريعة)',
    isotopeFormula: '²³⁹Pu',
    classification: 'انشطاري (Fissile)',
    protons: 94,
    neutrons: 145,
    thermalCrossSectionBarns: 747,
    fastCrossSectionBarns: 1.85,
    halfLife: '24,110 سنة',
    massDefectU: 0.2223,
    energyMeV: 207.1,
    promptNeutrons: 3,
    thermalBehavior: 'fission',
    fastBehavior: 'fission',
    equationThermal: '¹n + ²³⁹Pu → ²⁴⁰Pu* → ¹³⁴Xe + ¹⁰³Zr + 3¹n + 207.1 MeV',
    equationFast: '¹n (سريع) + ²³⁹Pu → ¹³⁴Xe + ¹⁰³Zr + 3¹n + 207.1 MeV',
    fragmentA: { label: 'زينون ¹³⁴Xe', symbol: '¹³⁴Xe', protons: 54, neutrons: 80, keMeV: 104, colorTheme: 'xenon' },
    fragmentB: { label: 'زركونيوم ¹⁰³Zr', symbol: '¹⁰³Zr', protons: 40, neutrons: 63, keMeV: 71, colorTheme: 'strontium' },
    scientificNote: 'يُنتَج صناعياً داخل المفاعلات من اليورانيوم-238، وينشطر بكفاءة عالية بالنيوترونات الحرارية والسريعة على حد سواء.',
  },
  u238: {
    id: 'u238',
    label: 'يورانيوم-238 (خصب — التوليد النووي)',
    isotopeFormula: '²³⁸U',
    classification: 'خصب مولّد (Fertile)',
    protons: 92,
    neutrons: 146,
    thermalCrossSectionBarns: 0.00005,
    fastCrossSectionBarns: 0.54,
    halfLife: '4.468 مليار سنة',
    massDefectU: 0.2125,
    energyMeV: 198.0,
    promptNeutrons: 2,
    thermalBehavior: 'capture',
    fastBehavior: 'fission',
    equationThermal: '¹n (بطيء) + ²³⁸U → ²³⁹U* → ²³⁹Np + β⁻ → ²³⁹Pu (توليد وقود جديد بدون انشطار!)',
    equationFast: '¹n (>1.5 MeV) + ²³⁸U → ¹⁴⁰Xe + ⁹⁶Sr + 2¹n + 198.0 MeV',
    fragmentA: { label: 'زينون ¹⁴⁰Xe', symbol: '¹⁴⁰Xe', protons: 54, neutrons: 86, keMeV: 98, colorTheme: 'xenon' },
    fragmentB: { label: 'سترونتيوم ⁹⁶Sr', symbol: '⁹⁶Sr', protons: 38, neutrons: 58, keMeV: 68, colorTheme: 'strontium' },
    captureProductLabel: 'تحوّل بالتوليد النووي إلى بلوتونيوم ²³⁹Pu',
    scientificNote: 'يشكّل 99.27% من اليورانيوم الطبيعي؛ لا ينشطر بالنيوترون البطيء بل يأسره ليتحول إلى بلوتونيوم-239، ولا ينشطر إلا بنيوترون سريع عالي الطاقة!',
  },
  u233: {
    id: 'u233',
    label: 'يورانيوم-233 (دورة الثوريوم المتقدمة)',
    isotopeFormula: '²³³U',
    classification: 'انشطاري (Fissile)',
    protons: 92,
    neutrons: 141,
    thermalCrossSectionBarns: 531,
    fastCrossSectionBarns: 1.9,
    halfLife: '159,200 سنة',
    massDefectU: 0.2124,
    energyMeV: 197.9,
    promptNeutrons: 2,
    thermalBehavior: 'fission',
    fastBehavior: 'fission',
    equationThermal: '¹n + ²³³U → ²³⁴U* → ¹³⁷Cs + ⁹⁴Rb + 3¹n + 197.9 MeV',
    equationFast: '¹n (سريع) + ²³³U → ¹³⁷Cs + ⁹⁴Rb + 3¹n + 197.9 MeV',
    fragmentA: { label: 'سيزيوم ¹³⁷Cs', symbol: '¹³⁷Cs', protons: 55, neutrons: 82, keMeV: 99, colorTheme: 'cesium' },
    fragmentB: { label: 'روبيديوم ⁹⁴Rb', symbol: '⁹⁴Rb', protons: 37, neutrons: 57, keMeV: 67, colorTheme: 'rubidium' },
    scientificNote: 'وقود مفاعلات الملح المنصهر المعتمدة على الثوريوم-232؛ يتميز بأمان عالٍ ونفايات أقل عمراً من دورة اليورانيوم التقليدية.',
  },
};

export const FUSION_CYCLES: Record<FusionCycleSpec['id'], FusionCycleSpec> = {
  dt: {
    id: 'dt',
    name: 'دورة الديوتيريوم - التريتيوم (ITER D-T)',
    shortName: 'D - T',
    equation: '²H + ³H → ⁴He (3.5 MeV) + ¹n (14.1 MeV)',
    qValueMeV: 17.59,
    ignitionTempMK: 100,
    optimalTempMK: 150,
    lawsonThreshold: 3.0,
    aneutronic: false,
    reactantA: { label: 'ديوتيريوم ²H', protons: 1, neutrons: 1, color: '#38bdf8' },
    reactantB: { label: 'تريتيوم ³H', protons: 1, neutrons: 2, color: '#c084fc' },
    productMain: 'جسيم ألفا ⁴He (يُسخّن البلازما ذاتياً)',
    productSecondary: 'نيوترون سريع 14.1 MeV (يُمتص في غلاف الليثيوم)',
    energyPerKgTJ: 338,
    description: 'أسهل تفاعلات الاندماج تحقيقاً على الأرض وأعلاها مقطعاً عرضياً؛ هو الوقود المعتمد في مشروع ITER الدولي.',
  },
  dd: {
    id: 'dd',
    name: 'دورة الديوتيريوم النقي من مياه البحر (D-D)',
    shortName: 'D - D',
    equation: '²H + ²H → ³He (0.82 MeV) + ¹n (2.45 MeV)',
    qValueMeV: 3.27,
    ignitionTempMK: 260,
    optimalTempMK: 400,
    lawsonThreshold: 38.0,
    aneutronic: false,
    reactantA: { label: 'ديوتيريوم ²H', protons: 1, neutrons: 1, color: '#38bdf8' },
    reactantB: { label: 'ديوتيريوم ²H', protons: 1, neutrons: 1, color: '#0ea5e9' },
    productMain: 'هيليوم-3 (³He)',
    productSecondary: 'نيوترون 2.45 MeV',
    energyPerKgTJ: 78,
    description: 'يعتمد حصراً على الديوتيريوم المستخلص من مياه المحيطات بوفرة شبه لا نهائية، لكنه يتطلب حرارة وحصراً أعلى بكثير من D-T.',
  },
  dhe3: {
    id: 'dhe3',
    name: 'اندماج الهيليوم-3 اللا-نيوتروني (D-³He)',
    shortName: 'D - ³He',
    equation: '²H + ³He → ⁴He (3.6 MeV) + ¹H (14.7 MeV)',
    qValueMeV: 18.35,
    ignitionTempMK: 390,
    optimalTempMK: 580,
    lawsonThreshold: 48.0,
    aneutronic: true,
    reactantA: { label: 'ديوتيريوم ²H', protons: 1, neutrons: 1, color: '#38bdf8' },
    reactantB: { label: 'هيليوم-3 ³He', protons: 2, neutrons: 1, color: '#fb923c' },
    productMain: 'هيليوم-4 (⁴He)',
    productSecondary: 'بروتون مشحون 14.7 MeV (تحويل كهربائي مباشر!)',
    energyPerKgTJ: 353,
    description: 'تفاعل نظيف لا يُطلق نيوترونات مدمرة للجدران (Aneutronic)، ونواتجه مشحونة كهربائياً ومثالية لمحركات الفضاء المستقبلية.',
  },
  pb11: {
    id: 'pb11',
    name: 'اندماج البروتون - البورون المتقدم (p-¹¹B)',
    shortName: 'p - ¹¹B',
    equation: '¹H + ¹¹B → 3 ⁴He (8.68 MeV)',
    qValueMeV: 8.68,
    ignitionTempMK: 520,
    optimalTempMK: 650,
    lawsonThreshold: 85.0,
    aneutronic: true,
    reactantA: { label: 'بروتون ¹H', protons: 1, neutrons: 0, color: '#f43f5e' },
    reactantB: { label: 'بورون ¹¹B', protons: 5, neutrons: 6, color: '#2dd4bf' },
    productMain: '3 أنوية هيليوم-4 خاملة تماماً',
    productSecondary: 'صفر نيوترونات (طاقة نظيفة 100%)',
    energyPerKgTJ: 70,
    description: 'الحلم الأسمى للفيزياء النووية: وقود صلب متوفر وآمن، وصفر إشعاع نيوتروني، لكنه الأصعب في تحقيق معيار لوسون.',
  },
};

export const REACTOR_DESIGNS: Record<ReactorDesignSpec['id'], ReactorDesignSpec> = {
  pwr: {
    id: 'pwr',
    name: 'مفاعل الماء المضغوط (PWR)',
    shortLabel: 'PWR — ماء خفيف H₂O',
    moderator: 'ماء خفيف عالي النقاء (H₂O)',
    coolant: 'ماء مضغوط (155 bar لمنع الغليان)',
    enrichmentLabel: '3.5% – 4.8% ²³⁵U',
    nominalTempC: 315,
    warningTempC: 580,
    scramTempC: 720,
    nominalPressureBar: 155,
    thermalEfficiency: 0.34,
    dopplerCoeffPcmPerC: -3.8,
    baseReactivityExcess: 1.36,
    hasCherenkovPool: true,
    poolColor: '#06b6d4',
    description: 'يشكّل أكثر من 65% من مفاعلات الطاقة العالمية؛ يتميز بمعامل حرارة سالب (أمان ذاتي) وتوهج تشيرينكوف الأزرق.',
  },
  candu: {
    id: 'candu',
    name: 'مفاعل الماء الثقيل الكندي (CANDU)',
    shortLabel: 'CANDU — ماء ثقيل D₂O',
    moderator: 'ماء ثقيل (أكسيد الديوتيريوم D₂O)',
    coolant: 'ماء ثقيل مضغوط في أنابيب أفقية',
    enrichmentLabel: '0.72% يورانيوم طبيعي غير مخصب',
    nominalTempC: 298,
    warningTempC: 540,
    scramTempC: 680,
    nominalPressureBar: 100,
    thermalEfficiency: 0.315,
    dopplerCoeffPcmPerC: -2.4,
    baseReactivityExcess: 1.33,
    hasCherenkovPool: true,
    poolColor: '#14b8a6',
    description: 'بفضل ندرة امتصاص الماء الثقيل للنيوترونات، يعمل باليورانيوم الطبيعي مباشرة دون الحاجة لمصانع تخصيب.',
  },
  htgr: {
    id: 'htgr',
    name: 'مفاعل الغاز عالي الحرارة (HTGR Gen-IV)',
    shortLabel: 'HTGR — غرافيت وهيليوم',
    moderator: 'غرافيت نووي عالي النقاء (Graphite)',
    coolant: 'غاز الهيليوم الخامل (He)',
    enrichmentLabel: '8% – 12% وقود TRISO الخزفي',
    nominalTempC: 720,
    warningTempC: 920,
    scramTempC: 1120,
    nominalPressureBar: 70,
    thermalEfficiency: 0.44,
    dopplerCoeffPcmPerC: -5.4,
    baseReactivityExcess: 1.39,
    hasCherenkovPool: false,
    poolColor: '#f59e0b',
    description: 'مفاعل الجيل الرابع المغلف بكرات السيراميك (TRISO)؛ يعمل بحرارة عالية وكفاءة كهربائية 44% مع مقاومة فائقة للانصهار.',
  },
};

export const BINDING_ENERGY_CURVE: BindingEnergyPoint[] = [
  { symbol: '²H', nameAr: 'ديوتيريوم', massNumber: 2, protons: 1, bindingPerNucleonMeV: 1.11, region: 'fusion', note: 'طاقة ربط ضعيفة جداً؛ اندماجه يحرر طاقة هائلة.' },
  { symbol: '³H', nameAr: 'تريتيوم', massNumber: 3, protons: 1, bindingPerNucleonMeV: 2.83, region: 'fusion', note: 'نظير الهيدروجين المشع المستخدم في تفاعلات التوكاماك.' },
  { symbol: '⁴He', nameAr: 'هيليوم-4 (ألفا)', massNumber: 4, protons: 2, bindingPerNucleonMeV: 7.07, region: 'fusion', note: 'قمة استقرار محلية مذهلة (نواة سحرية مزدوجة) تفسر ضخامة طاقة اندماج D-T!' },
  { symbol: '⁷Li', nameAr: 'ليثيوم-7', massNumber: 7, protons: 3, bindingPerNucleonMeV: 5.61, region: 'fusion', note: 'يُستخدم لتوليد التريتيوم في غلاف مفاعلات الاندماج.' },
  { symbol: '¹²C', nameAr: 'كربون-12', massNumber: 12, protons: 6, bindingPerNucleonMeV: 7.68, region: 'fusion', note: 'يتكون في النجوم العملاقة عبر عملية ألفا الثلاثية.' },
  { symbol: '¹⁶O', nameAr: 'أكسجين-16', massNumber: 16, protons: 8, bindingPerNucleonMeV: 7.98, region: 'fusion', note: 'نواة سحرية مزدوجة شديدة التماسك.' },
  { symbol: '⁵⁶Fe', nameAr: 'حديد-56 (قمة الاستقرار)', massNumber: 56, protons: 26, bindingPerNucleonMeV: 8.79, region: 'peak', note: 'منتهى الاستقرار النووي في الكون؛ يتوقف الاندماج النجمي عنده ولا ينشطر تلقائياً.' },
  { symbol: '⁹²Kr', nameAr: 'كريبتون-92', massNumber: 92, protons: 36, bindingPerNucleonMeV: 8.51, region: 'fission', note: 'إحدى الشظيتين الوليدتين الأكثر استقراراً من اليورانيوم.' },
  { symbol: '¹⁴¹Ba', nameAr: 'باريوم-141', massNumber: 141, protons: 56, bindingPerNucleonMeV: 8.33, region: 'fission', note: 'الشظية الثقيلة الناتجة عن انشطار اليورانيوم-235.' },
  { symbol: '²⁰⁸Pb', nameAr: 'رصاص-208', massNumber: 208, protons: 82, bindingPerNucleonMeV: 7.87, region: 'fission', note: 'أثقل نواة مستقرة غير مشعة في الجدول الدوري.' },
  { symbol: '²³⁵U', nameAr: 'يورانيوم-235', massNumber: 235, protons: 92, bindingPerNucleonMeV: 7.59, region: 'fission', note: 'الانتقال منه (7.59 MeV) إلى الباريوم والكريبتون (~8.45 MeV) يحرر فرقاً قدره ~0.86 MeV لكل نوكليون = 202.5 MeV!' },
  { symbol: '²³⁸U', nameAr: 'يورانيوم-238', massNumber: 238, protons: 92, bindingPerNucleonMeV: 7.57, region: 'fission', note: 'تنافر 92 بروتوناً يضعف طاقة الربط لكل نوكليون ويجعل النوى الثقيلة قابلة للانشطار.' },
];

export const MASS_DEFECT_REACTIONS: MassDefectPreset[] = [
  {
    id: 'u235',
    name: 'انشطار اليورانيوم-235 الحراري',
    kind: 'fission',
    equation: '¹n + ²³⁵U → ¹⁴¹Ba + ⁹²Kr + 3¹n',
    reactantMassU: 236.05259,
    productMassU: 235.83519,
    energyPerEventMeV: 202.5,
    molarMassG: 235.044,
  },
  {
    id: 'pu239',
    name: 'انشطار البلوتونيوم-239',
    kind: 'fission',
    equation: '¹n + ²³⁹Pu → ¹³⁴Xe + ¹⁰³Zr + 3¹n',
    reactantMassU: 240.06088,
    productMassU: 239.83855,
    energyPerEventMeV: 207.1,
    molarMassG: 239.052,
  },
  {
    id: 'dt',
    name: 'اندماج الديوتيريوم والتريتيوم (D-T)',
    kind: 'fusion',
    equation: '²H + ³H → ⁴He + ¹n',
    reactantMassU: 5.03015,
    productMassU: 5.01127,
    energyPerEventMeV: 17.59,
    molarMassG: 5.03,
  },
  {
    id: 'dhe3',
    name: 'اندماج الديوتيريوم والهيليوم-3 اللا-نيوتروني',
    kind: 'fusion',
    equation: '²H + ³He → ⁴He + ¹H',
    reactantMassU: 5.03013,
    productMassU: 5.01043,
    energyPerEventMeV: 18.35,
    molarMassG: 5.03,
  },
];

export const INSPECTOR_COMPONENTS_3D: Record<string, InspectorItem3D> = {
  target_nucleus: {
    id: 'target_nucleus',
    title: 'النواة الهدف الثقيلة (Target Nucleus)',
    subtitle: 'نموذج قطرة السائل لبور وويلر (Liquid-Drop Model)',
    material: 'تجمع بروتونات ونيوترونات مترابطة بالقوة النووية القوية',
    physicsRole: 'عند امتصاص نيوترون تتشوه النواة كقطرة سائل مهتزة؛ فإذا تغلب تنافر كولوم الكهربائي على التوتر السطحي النووي تنشطر لشظيتين.',
    keyMetric: 'نصف القطر R ≈ 1.2 × A^(1/3) fm (~7.4 فيمتومتر)',
  },
  incident_neutron: {
    id: 'incident_neutron',
    title: 'النيوترون القاذف (Incident Neutron)',
    subtitle: 'مفتاح بدء التفاعل النووي بلا حاجز كولوم',
    material: 'باريون متعادل الشحنة (udd quarks)',
    physicsRole: 'لأنه متعادل كهربائياً، يخترق السحابة الإلكترونية ونواة اليورانيوم الموجبة دون أي تنافر كهروستاتيكي.',
    keyMetric: 'حراري: 0.025 eV (2,200 m/s) | سريع: 2 MeV (20,000 km/s)',
  },
  fission_fragment: {
    id: 'fission_fragment',
    title: 'الشظايا النووية الوليدة (Fission Daughters)',
    subtitle: 'تحمل ~84% من إجمالي طاقة الانشطار كطاقة حركية',
    material: 'أنوية متوسطة الكتلة غنية بالنيوترونات (مثل Ba-141 و Kr-92)',
    physicsRole: 'تندفع الشظيتان في اتجاهين متعاكسين بسرعة هائلة بفعل التنافر الكهربائي، وتتصادم مع الذرات المحيطة محولةً طاقتها إلى حرارة.',
    keyMetric: 'الطاقة الحركية للشظايا ≈ 167 MeV من أصل 202.5 MeV',
  },
  fuel_assembly: {
    id: 'fuel_assembly',
    title: 'حزمة قضبان الوقود النووي (Fuel Assembly)',
    subtitle: 'أقراص ثنائي أكسيد اليورانيوم UO₂ داخل أنابيب زركالوي',
    material: 'سبائك الزركونيوم (Zircaloy-4) منخفضة امتصاص النيوترونات',
    physicsRole: 'تحتجز نواتج الانشطار المشعة وتنقل الحرارة المتولدة بمعدل آلاف الميجاواط إلى سائل التبريد المحيط.',
    keyMetric: 'درجة انصهار UO₂ ≈ 2,865 °C',
  },
  control_rods: {
    id: 'control_rods',
    title: 'منظومة قضبان التحكم والأمان (Control Rod Spider)',
    subtitle: 'ماصّات نيوترونات فائقة لضبط الحرجية والإغلاق الطارئ SCRAM',
    material: 'سبيكة الفضة-الإنديوم-الكادميوم (Ag-In-Cd) وكربيد البورون (B₄C)',
    physicsRole: 'تلتهم النيوترونات الحرارية الفائضة لضبط k_eff عند 1.000 تماماً، وتسقط بالجاذبية خلال أقل من ثانيتين عند الطوارئ.',
    keyMetric: 'مقطع امتصاص الكادميوم-113 ≈ 20,600 barn',
  },
  moderator_pool: {
    id: 'moderator_pool',
    title: 'المُهدّئ وسائل التبريد وتوهج تشيرينكوف',
    subtitle: 'تبطئة النيوترونات من 2 MeV إلى 0.025 eV ونقل الحرارة',
    material: 'ماء خفيف مضغوط H₂O أو ماء ثقيل D₂O أو غرافيت',
    physicsRole: 'بدونه تهرب النيوترونات السريعة دون شطر U-235. يظهر التوهج الأزرق لأن جسيمات بيتا تعبر الماء أسرع من الضوء في الماء (0.75c).',
    keyMetric: 'ضغط التشغيل القياسي في PWR: 155 بار',
  },
  pressure_vessel: {
    id: 'pressure_vessel',
    title: 'وعاء ضغط المفاعل الفولاذي (Reactor Pressure Vessel)',
    subtitle: 'الحاجز الهندسي المدرع لاحتواء الضغط والإشعاع',
    material: 'فولاذ منخفض السبائك مطلي بالفولاذ المقاوم للصدأ بسماكة ~22 سم',
    physicsRole: 'يحافظ على الماء في الحالة السائلة عند درجات تفوق 315°C لضمان كفاءة التبادل الحراري نحو مولدات البخار.',
    keyMetric: 'عمر تشغيلي تصميمي: 60 إلى 80 سنة',
  },
  tokamak_coils: {
    id: 'tokamak_coils',
    title: 'ملفات المجال المغناطيسي الحلقية فائقة التوصيل (TF Coils)',
    subtitle: 'قفص مغناطيسي غير مرئي يعزل البلازما عن الجدران',
    material: 'موصلات فائقة من النيوبيوم-القصدير (Nb₃Sn) مبردة بالهيليوم السائل (4 K)',
    physicsRole: 'تولّد مجالاً مغناطيسياً حلزونياً يجبر الأيونات المشحونة عند 150 مليون كلفن على الدوران حول خطوط المجال دون لمس المعدن.',
    keyMetric: 'المجال الأقصى في ITER: 11.8 تسلا',
  },
  plasma_torus: {
    id: 'plasma_torus',
    title: 'حلقة البلازما المشتعلة (Burning Plasma Torus)',
    subtitle: 'الحالة الرابعة للمادة — نجم مصغّر محصور مغناطيسياً',
    material: 'أيونات الديوتيريوم والتريتيوم المتأينة بالكامل وجسيمات ألفا',
    physicsRole: 'تتصادم الأنوية بطاقة تتخطى حاجز كولوم الكهربائي بفضل النفق الكمومي والحرارة الفائقة فتندمج مطلقةً طاقة نظيفة.',
    keyMetric: 'أكثر سخونة من مركز الشمس بـ 10 مرات (150 مليون كلفن)',
  },
};

export const FISSION_REACTIONS = [
  {
    id: 'u235-fission',
    name: 'انشطار اليورانيوم-235',
    description: 'عند قذف نواة اليورانيوم-235 بنيوترون، تنقسم إلى نواتين أصغر مع إطلاق طاقة هائلة',
    fuel: NUCLEAR_ELEMENTS.uranium235,
    products: {
      nucleus1: NUCLEAR_ELEMENTS.barium,
      nucleus2: NUCLEAR_ELEMENTS.krypton,
      neutrons: 3,
      energyMeV: 202.5,
    },
  },
];

export const FUSION_REACTIONS = [
  {
    id: 'dt-fusion',
    name: 'اندماج الديوتيريوم-تريتيوم',
    description: 'اندماج نواتي الديوتيريوم والتريتيوم لتكوين الهيليوم مع إطلاق طاقة',
    reactants: [NUCLEAR_ELEMENTS.deuterium, NUCLEAR_ELEMENTS.tritium],
    product: {
      resultNucleus: NUCLEAR_ELEMENTS.helium,
      energyMeV: 17.6,
      particles: ['نيوترون'],
    },
  },
];

export const NUCLEAR_QUIZ: NuclearQuizQuestion[] = [
  {
    id: 1,
    category: 'fission',
    difficulty: 'basic',
    question: 'ما الفرق الجوهري بين الانشطار النووي والاندماج النووي؟',
    options: [
      'الانشطار يقسم نواة ثقيلة، والاندماج يدمج نوى خفيفة نحو قمة استقرار الحديد-56',
      'الانشطار يطلق طاقة أكبر لكل كيلوغرام وقود من الاندماج',
      'الاندماج يحدث تلقائياً في درجة حرارة الغرفة',
      'لا يوجد فرق فيزيائي بينهما',
    ],
    correctAnswer: 0,
    explanation: 'كلتا العمليتين تتحركان نحو زيادة طاقة الربط لكل نوكليون باتجاه قمة الحديد-56: النوى الثقيلة تنشطر، والنوى الخفيفة تندمج.',
    formulaHint: 'ΔE = Δm · c²',
  },
  {
    id: 2,
    category: 'fusion',
    difficulty: 'basic',
    question: 'أي التفاعلات التالية هو مصدر الطاقة الساطع في قلب الشمس والنجوم؟',
    options: ['الانشطار النووي لليورانيوم', 'الاندماج النووي لأنوية الهيدروجين', 'التحلل الكيميائي', 'إشعاع تشيرينكوف'],
    correctAnswer: 1,
    explanation: 'تنتج الشمس طاقتها عبر سلسلة البروتون-البروتون الاندماجية حيث تتحول أنوية الهيدروجين إلى هيليوم-4.',
  },
  {
    id: 3,
    category: 'fission',
    difficulty: 'basic',
    question: 'كم تبلغ تقريباً الطاقة المنطلقة من انشطار نواة واحدة من اليورانيوم-235؟',
    options: ['20 eV', '202.5 MeV', '2000 GeV', '0.5 MeV'],
    correctAnswer: 1,
    explanation: 'يتحول فرق كتلة قدره ~0.217 وحدة كتل ذرية (u) في انشطار U-235 إلى نحو 202.5 مليون إلكترون فولت (MeV).',
    formulaHint: '1 u × c² ≈ 931.5 MeV',
  },
  {
    id: 4,
    category: 'reactor',
    difficulty: 'basic',
    question: 'ما هي الوظيفة الأساسية لقضبان التحكم (الكادميوم / البورون) في قلب المفاعل النووي؟',
    options: [
      'تسريع النيوترونات لزيادة الحرارة',
      'امتصاص النيوترونات الفائضة للتحكم في معامل الحرجية وإيقاف التفاعل عند الطوارئ',
      'تدوير التوربين البخاري ميكانيكياً',
      'تخصيب اليورانيوم داخل الماء',
    ],
    correctAnswer: 1,
    explanation: 'تمتص قضبان الكادميوم أو كربيد البورون النيوترونات الحرة لضبط k_eff عند 1.000 أو إسقاط التفاعل فوراً في نظام SCRAM.',
  },
  {
    id: 5,
    category: 'fusion',
    difficulty: 'basic',
    question: 'ما هما النظيران المستخدمان في تفاعل الاندماج القياسي داخل مفاعل ITER (D-T)؟',
    options: [
      'الهيليوم-4 والكربون-12',
      'الديوتيريوم (²H) والتريتيوم (³H)',
      'اليورانيوم-235 والبلوتونيوم-239',
      'الليثيوم والرصاص',
    ],
    correctAnswer: 1,
    explanation: 'يندمج الديوتيريوم مع التريتيوم لإنتاج نواة هيليوم-4 (3.5 MeV) ونيوترون سريع (14.1 MeV) بمجموع 17.59 MeV.',
  },
  {
    id: 6,
    category: 'reactor',
    difficulty: 'basic',
    question: 'ماذا يعني وصول معامل التضاعف النيوتروني الفعال (k_eff) إلى 1.000 تماماً؟',
    options: [
      'توقف التفاعل بالكامل',
      'حالة حرجة مستقرة: كل جيل انشطار ينتج بالمتوسط انشطاراً واحداً جديداً فتثبت القدرة',
      'انفلات حراري متسارع فوق حرج',
      'انقطاع سائل التبريد',
    ],
    correctAnswer: 1,
    explanation: 'عند k_eff = 1.000 تتعادل النيوترونات المتولدة مع الممتصة والهاربة، فيعمل المفاعل بقدرة كهربائية ثابتة ومستقرة.',
  },
  {
    id: 7,
    category: 'reactor',
    difficulty: 'basic',
    question: 'لماذا يظهر التوهج الأزرق الساحر (إشعاع تشيرينكوف) في حوض المفاعل المائي؟',
    options: [
      'بسبب تلوين الماء بمواد كيميائية زرقاء',
      'لأن الجسيمات المشحونة تعبر الماء بسرعة تفوق سرعة الضوء داخل وسط الماء (0.75c)',
      'بسبب احتراق غاز الأكسجين',
      'بسبب انعكاس قضبان الزركونيوم',
    ],
    correctAnswer: 1,
    explanation: 'تماماً كاختراق حاجز الصوت، عندما تتحرك الإلكترونات النسبية أسرع من سرعة الطور للضوء في الماء ينبعث مخروط ضوئي أزرق.',
  },
  {
    id: 8,
    category: 'energy',
    difficulty: 'basic',
    question: 'ما التفسير الفيزيائي لانطلاق طاقة مليونية في التفاعلات النووية مقارنة بالكيميائية؟',
    options: [
      'احتكاك الغلاف الإلكتروني',
      'تحوّل النقص الكتلي (Δm) بين المتفاعلات والنواتج إلى طاقة وفق E = Δmc²',
      'ضغط البخار في الأنابيب',
      'تغير درجة حرارة الغرفة',
    ],
    correctAnswer: 1,
    explanation: 'لأن مربع سرعة الضوء c² = 9×10¹⁶ كبير جداً، فإن تحوّل جزء ضئيل من الكتلة الذرية يحرر طاقة تفوق التفاعلات الكيميائية بملايين المرات.',
  },
  {
    id: 9,
    category: 'fission',
    difficulty: 'basic',
    question: 'لماذا يُفضّل قذف اليورانيوم-235 بنيوترون حراري بطيء بدلاً من بروتون؟',
    options: [
      'لأن البروتون أخف من الإلكترون',
      'لأن النيوترون متعادل فلا يتنافر مع النواة الموجبة، وبطؤه يرفع احتمال أسره وانشطار U-235',
      'لأن النيوترون يحمل شحنة سالبة تنجذب للنواة',
      'لأن البروتون لا يمتلك كتلة',
    ],
    correctAnswer: 1,
    explanation: 'تبلغ مساحة المقطع العرضي لانشطار U-235 بالنيوترون الحراري 585 بارن مقارنة بـ 1.2 بارن فقط للنيوترون السريع!',
  },
  {
    id: 10,
    category: 'fusion',
    difficulty: 'basic',
    question: 'لماذا يتطلب الاندماج النووي حرارة تتجاوز 100 مليون كلفن؟',
    options: [
      'لتبخير قضبان التحكم',
      'لمنح النوى الموجبة طاقة حركية تتغلب على حاجز تنافر كولوم الكهربائي فتصل لمدى القوة النووية القوية',
      'لتبريد المغناطيس فائق التوصيل',
      'لتفكيك النيوترونات إلى إلكترونات',
    ],
    correctAnswer: 1,
    explanation: 'القوة النووية القوية جاذبة لكن مداها قصير جداً (~2 فيمتومتر)، لذا يلزم التغلب على التنافر الكهروستاتيكي أولاً.',
  },
  {
    id: 11,
    category: 'fission',
    difficulty: 'advanced',
    question: 'ماذا يحدث غالباً عند قذف نواة اليورانيوم-238 الخصبة (Fertile) بنيوترون حراري منخفض الطاقة؟',
    options: [
      'تنشطر فوراً بنسبة 100% مثل U-235',
      'تأسر النيوترون دون انشطار وتتحول بعد اضمحلالي بيتا إلى بلوتونيوم-239 انشطاري',
      'تتحول إلى ذرة هيليوم',
      'تختفي كتلتها بالكامل',
    ],
    correctAnswer: 1,
    explanation: 'U-238 نظير خصب وليس انشطارياً حرارياً؛ أسره للنيوترون هو أساس المفاعلات المولّدة: ²³⁸U + n → ²³⁹U → ²³⁹Np → ²³⁹Pu.',
    formulaHint: '²³⁸U(n,γ)²³⁹U → ²³⁹Pu',
  },
  {
    id: 12,
    category: 'reactor',
    difficulty: 'advanced',
    question: 'ما أهمية معامل دوبلر الحراري السالب (Negative Doppler Temperature Coefficient) في مفاعلات PWR؟',
    options: [
      'يجعل المفاعل يسرّع تفاعله كلما سخن',
      'يوفر استقراراً وأماناً ذاتياً: كلما ارتفعت حرارة الوقود اتسع امتصاص الرنين في U-238 فتنخفض التفاعلية تلقائياً',
      'يزيد من استهلاك الكهرباء',
      'يلغي الحاجة لسائل التبريد نهائياً',
    ],
    correctAnswer: 1,
    explanation: 'توسع قمم الرنين الحراري في U-238 مع الحرارة يلتقط مزيداً من النيوترونات قبل وصولها لـ U-235، فيكبح أي ارتفاع مفاجئ بالقدرة.',
  },
  {
    id: 13,
    category: 'reactor',
    difficulty: 'advanced',
    question: 'لماذا يستطيع مفاعل CANDU العمل باليورانيوم الطبيعي (0.72% U-235) دون تخصيب، بينما يحتاج مفاعل الماء الخفيف PWR للتخصيب؟',
    options: [
      'لأن الماء الثقيل (D₂O) يمتص نيوترونات أقل بكثير من الماء العادي (H₂O) فيحافظ على اقتصاد النيوترونات',
      'لأن CANDU لا يستخدم مهدئاً',
      'لأن الماء الثقيل أثقل وزناً على التوربين',
      'لأن كندا أكثر برودة',
    ],
    correctAnswer: 0,
    explanation: 'نواة الديوتيريوم في الماء الثقيل تحتوي نيوتروناً مسبقاً، فمقطع امتصاصها للنيوترونات ضئيل جداً مقارنة بالهيدروجين العادي.',
  },
  {
    id: 14,
    category: 'fusion',
    difficulty: 'advanced',
    question: 'ماذا ينص «معيار لوسون» (Lawson Criterion — الحاصل الثلاثي n·τ_E·T) في فيزياء البلازما؟',
    options: [
      'شرط حاصل ضرب كثافة البلازما وزمن الحصر الطاقي ودرجة الحرارة اللازم لتجاوز طاقة الاندماج الفاقد الحراري (الاشتعال)',
      'عدد ملفات التوكاماك مقسوماً على نصف القطر',
      'سرعة دوران التوربين البخاري',
      'نسبة البورون في الماء',
    ],
    correctAnswer: 0,
    explanation: 'لاشتعال بلازما D-T ذاتياً يجب أن يتجاوز الحاصل الثلاثي n·τ_E·T نحو 3×10²¹ m⁻³·s·keV بحيث تكفي جسيمات ألفا لتسخين البلازما.',
    formulaHint: 'n · τ_E · T ≥ 3 × 10²¹ m⁻³·s·keV',
  },
  {
    id: 15,
    category: 'energy',
    difficulty: 'advanced',
    question: 'لماذا تقع نواة الحديد-56 (⁵⁶Fe) في قمة منحنى طاقة الربط النووي لكل نوكليون (~8.79 MeV)؟',
    options: [
      'لأنها لا تحتوي نيوترونات',
      'لتوازن مثالي بين التجاذب النووي القوي قصير المدى والتنافر الكهربائي المتراكم للبروتونات',
      'لأنها أثقل عنصر في الكون',
      'لأن الحديد معدن ممغنط',
    ],
    correctAnswer: 1,
    explanation: 'بعد الحديد-56 يزداد تنافر كولوم طويل المدى بين البروتونات أسرع من تجاذب الجيران النووي قصير المدى، فتهبط طاقة الربط لكل نوكليون.',
  },
  {
    id: 16,
    category: 'reactor',
    difficulty: 'advanced',
    question: 'ما هو «تسمم الزينون-135» (Xenon-135 Poisoning) الذي يواجهه مشغلو المفاعلات النووية؟',
    options: [
      'تسرب غاز سام إلى غرفة التحكم',
      'تراكم نظير ¹³⁵Xe الناتج من الانشطار، وهو أشره ممتص للنيوترونات الحرارية معروف (2.6 مليون بارن)، مما يكبح التفاعلية مؤقتاً',
      'صدأ أنابيب البخار',
      'انخفاض ملوحة ماء التبريد',
    ],
    correctAnswer: 1,
    explanation: 'يمتلك الزينون-135 مقطع امتصاص هائلاً (2.6×10⁶ بارن)، ويتراكم بعد خفض قدرة المفاعل نتيجة اضمحلال اليود-135 فيتطلب موازنة دقيقة بالبورون والقضبان.',
  },
  {
    id: 17,
    category: 'fusion',
    difficulty: 'advanced',
    question: 'ما الميزة الفريدة لوقود الاندماج المتقدم (D-³He) أو (p-¹¹B) المسمّى بالاندماج اللا-نيوتروني (Aneutronic Fusion)؟',
    options: [
      'يعمل بدون حرارة',
      'نواتجه جسيمات مشحونة فقط دون نيوترونات عالية الطاقة، فلا يُنشّط جدران المفاعل إشعاعياً ويسمح بتحويل كهرومغناطيسي مباشر للكهرباء',
      'يستخدم الفحم كمحفز',
      'لا يحتاج مجالاً مغناطيسياً',
    ],
    correctAnswer: 1,
    explanation: 'غياب النيوترونات السريعة يحمي جدران المفاعل من التلف الإشعاعي ويسمح باستخلاص طاقة البروتونات وجسيمات ألفا كهربائياً بكفاءة عالية.',
  },
  {
    id: 18,
    category: 'reactor',
    difficulty: 'advanced',
    question: 'ما دور حمض البوريك المذاب (Soluble Boron Shim) في دائرة التبريد الأولية لمفاعلات الماء المضغوط PWR؟',
    options: [
      'تلوين الماء باللون الأخضر',
      'توفير امتصاص نيوتروني متجانس داخل كامل القلب لمعادلة التفاعلية الفائضة للوقود الطازج ببطء ودقة',
      'زيادة غليان الماء',
      'تشحيم التوربينات',
    ],
    correctAnswer: 1,
    explanation: 'بينما تتحرك قضبان التحكم للاستجابة السريعة، يُضبط تركيز البورون-10 المذاب (ppm) لتوزيع القدرة بانتظام عبر كامل قلب المفاعل.',
  },
];

export const EDUCATIONAL_CONTENT = {
  fission: {
    title: 'الانشطار النووي ونموذج قطرة السائل',
    content: [
      'انقسام نواة ثقيلة (مثل ²³⁵U أو ²³⁹Pu) بعد أسر نيوترون وتجاوز حاجز طاقة التنشيط',
      'تتشوه النواة المركبة المثارة وتستطيل لتكون عنقاً رفيعاً ثم تنفصل بفعل تنافر كولوم',
      'تتحول ~0.09% من الكتلة إلى طاقة حركية للشظايا وأشعة غاما و 2–3 نيوترونات فورية',
      'يُتحكم بالتفاعل المتسلسل عبر المهدئات وماصات النيوترونات لتوليد كهرباء نظيفة من الكربون',
    ],
    facts: [
      'اكتشفه أوتو هان وفريتز شتراسمان وفسرته ليز مايتنر وأوتو فريش عام 1938',
      'مقطع انشطار ²³⁵U بالنيوترون الحراري (585 بارن) يفوق السريع بنحو 480 مرة',
      '1 غرام من اليورانيوم المنشطر يعادل حرق نحو 2.7 طن من الفحم الحجري',
    ],
  },
  fusion: {
    title: 'الاندماج النووي والحصر المغناطيسي (توكاماك)',
    content: [
      'اتحاد نواتين خفيفتين لتكوين نواة أشد ترابطاً مع تحرير فرق طاقة الربط الهائل',
      'يتطلب التغلب على حاجز كولوم الكهربائي عبر حرارة تفوق 100 مليون كلفن والنفق الكمومي',
      'يحصر مفاعل التوكاماك البلازما في مسار حلزوني بمجالات مغناطيسية حلقية وقطبية فائقة التوصيل',
      'تحقيق معيار لوسون (n·τ_E·T) ضروري للوصول إلى معامل كسب طاقي Q > 1 ثم الاشتعال الذاتي',
    ],
    facts: [
      'تدمج الشمس 600 مليون طن هيدروجين كل ثانية في قلبها بضغط الجاذبية',
      'مفاعل ITER الدولي مصمم لتحقيق كسب بلازما Q ≥ 10 (500 MW من 50 MW تسخين)',
      'الناتج الأساسي لاندماج D-T هو غاز الهيليوم الخامل دون نفايات أكتينيدات طويلة العمر',
    ],
  },
};
