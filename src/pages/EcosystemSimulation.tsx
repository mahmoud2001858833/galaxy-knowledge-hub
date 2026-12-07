import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Sun,
  AlertTriangle,
  Volume2,
  VolumeX,
  Flame,
  Droplets,
  Mountain,
  BookOpen,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine from '@/components/simulations/LabChallengeEngine';
import QuizSection from '@/components/simulations/QuizSection';

interface OrganismConfig {
  icon: string;
  color: string;
  name: string;
  type:
    | 'producer'
    | 'herbivore'
    | 'carnivore'
    | 'apex'
    | 'bird'
    | 'apex_bird'
    | 'aquatic'
    | 'apex_aquatic'
    | 'human'
    | 'decomposer';
  energy: number;
  speed: number;
  metabolicRate: number; // energy consumed per second (kcal/s)
  preyTypes: string[];
  isAquatic?: boolean;
}

// Enhanced organism types with ecological traits
const ORGANISM_TYPES: Record<string, OrganismConfig> = {
  // Producers (المنتجات)
  plant: {
    icon: '🌿',
    color: '#22C55E',
    name: 'نباتات',
    type: 'producer',
    energy: 100,
    speed: 0,
    metabolicRate: 0,
    preyTypes: [],
  },
  tree: {
    icon: '🌳',
    color: '#166534',
    name: 'أشجار',
    type: 'producer',
    energy: 150,
    speed: 0,
    metabolicRate: 0,
    preyTypes: [],
  },
  cactus: {
    icon: '🌵',
    color: '#84CC16',
    name: 'صبار',
    type: 'producer',
    energy: 120,
    speed: 0,
    metabolicRate: 0,
    preyTypes: [],
  },
  seaweed: {
    icon: '🌾',
    color: '#06B6D4',
    name: 'طحالب',
    type: 'producer',
    energy: 90,
    speed: 0,
    metabolicRate: 0,
    preyTypes: [],
    isAquatic: true,
  },

  // Herbivores (آكلات العشب)
  rabbit: {
    icon: '🐰',
    color: '#F472B6',
    name: 'أرانب',
    type: 'herbivore',
    energy: 80,
    speed: 3,
    metabolicRate: 2.2,
    preyTypes: ['plant', 'tree', 'cactus'],
  },
  deer: {
    icon: '🦌',
    color: '#92400E',
    name: 'غزلان',
    type: 'herbivore',
    energy: 100,
    speed: 2.5,
    metabolicRate: 2.5,
    preyTypes: ['plant', 'tree'],
  },

  // Carnivores (آكلات اللحوم)
  fox: {
    icon: '🦊',
    color: '#EA580C',
    name: 'ثعالب',
    type: 'carnivore',
    energy: 95,
    speed: 3.8,
    metabolicRate: 2.4,
    preyTypes: ['rabbit', 'bird'],
  },
  wolf: {
    icon: '🐺',
    color: '#6B7280',
    name: 'ذئاب',
    type: 'carnivore',
    energy: 115,
    speed: 3.5,
    metabolicRate: 2.6,
    preyTypes: ['rabbit', 'deer', 'fox'],
  },
  lion: {
    icon: '🦁',
    color: '#F59E0B',
    name: 'أسود',
    type: 'apex',
    energy: 145,
    speed: 4.5,
    metabolicRate: 3.0,
    preyTypes: ['deer', 'rabbit', 'wolf', 'fox'],
  },

  // Birds (الطيور)
  bird: {
    icon: '🐦',
    color: '#3B82F6',
    name: 'طيور',
    type: 'bird',
    energy: 70,
    speed: 5,
    metabolicRate: 2.0,
    preyTypes: ['plant', 'tree', 'cactus'],
  },
  eagle: {
    icon: '🦅',
    color: '#78350F',
    name: 'نسور',
    type: 'apex_bird',
    energy: 110,
    speed: 5.8,
    metabolicRate: 2.6,
    preyTypes: ['rabbit', 'bird', 'fish'],
  },

  // Aquatic (الكائنات المائية)
  fish: {
    icon: '🐟',
    color: '#0EA5E9',
    name: 'أسماك',
    type: 'aquatic',
    energy: 75,
    speed: 3.6,
    metabolicRate: 1.9,
    preyTypes: ['seaweed', 'plant'],
    isAquatic: true,
  },
  shark: {
    icon: '🦈',
    color: '#1E3A8A',
    name: 'قروش',
    type: 'apex_aquatic',
    energy: 135,
    speed: 4.6,
    metabolicRate: 2.7,
    preyTypes: ['fish', 'dolphin'],
    isAquatic: true,
  },
  dolphin: {
    icon: '🐬',
    color: '#06B6D4',
    name: 'دلافين',
    type: 'aquatic',
    energy: 105,
    speed: 5.0,
    metabolicRate: 2.3,
    preyTypes: ['fish'],
    isAquatic: true,
  },

  // Humans (البشر)
  human: {
    icon: '👨',
    color: '#F97316',
    name: 'بشر',
    type: 'human',
    energy: 110,
    speed: 2.2,
    metabolicRate: 2.0,
    preyTypes: ['plant', 'tree', 'fish', 'rabbit', 'deer'],
  },

  // Decomposers (المحللات)
  mushroom: {
    icon: '🍄',
    color: '#8B5CF6',
    name: 'فطريات',
    type: 'decomposer',
    energy: 65,
    speed: 0,
    metabolicRate: 0.35,
    preyTypes: [],
  },
};

// Environment configurations
const ENVIRONMENTS = {
  forest: {
    name: '🌲 غابة',
    bgGradient: 'from-green-900 via-emerald-900 to-green-950',
    groundColor: '#166534',
    defaultOrganisms: ['tree', 'plant', 'rabbit', 'deer', 'fox', 'wolf', 'bird', 'mushroom'],
    defaultProducer: 'plant',
  },
  desert: {
    name: '🏜️ صحراء',
    bgGradient: 'from-amber-800 via-orange-900 to-yellow-900',
    groundColor: '#92400E',
    defaultOrganisms: ['cactus', 'rabbit', 'fox', 'eagle', 'human', 'mushroom'],
    defaultProducer: 'cactus',
  },
  ocean: {
    name: '🌊 محيط',
    bgGradient: 'from-blue-900 via-cyan-900 to-blue-950',
    groundColor: '#0369A1',
    defaultOrganisms: ['seaweed', 'fish', 'shark', 'dolphin'],
    defaultProducer: 'seaweed',
  },
  savanna: {
    name: '🦁 سافانا',
    bgGradient: 'from-yellow-700 via-amber-800 to-orange-900',
    groundColor: '#854D0E',
    defaultOrganisms: ['plant', 'deer', 'lion', 'eagle', 'human', 'mushroom'],
    defaultProducer: 'plant',
  },
  rainforest: {
    name: '🌴 غابة استوائية',
    bgGradient: 'from-green-800 via-teal-900 to-emerald-950',
    groundColor: '#065F46',
    defaultOrganisms: ['tree', 'plant', 'rabbit', 'fox', 'bird', 'mushroom', 'human'],
    defaultProducer: 'tree',
  },
  arctic: {
    name: '❄️ قطب شمالي',
    bgGradient: 'from-slate-700 via-blue-900 to-cyan-950',
    groundColor: '#334155',
    defaultOrganisms: ['plant', 'rabbit', 'wolf', 'bird', 'fish'],
    defaultProducer: 'plant',
  },
};

// Disaster types
const DISASTERS = {
  flood: {
    name: '🌊 فيضان',
    icon: <Droplets className="w-5 h-5" />,
    effect: 'يقتل بعض الكائنات الأرضية ويضيف كائنات مائية جديدة',
    color: 'bg-blue-600',
    aquaticSpawnTypes: ['fish', 'fish', 'fish', 'seaweed', 'seaweed', 'dolphin'] as string[],
  },
  volcano: {
    name: '🌋 بركان',
    icon: <Flame className="w-5 h-5" />,
    effect: 'يدمر المنطقة ويقتل معظم الكائنات البرية',
    color: 'bg-red-600',
  },
  fire: {
    name: '🔥 حريق',
    icon: <Flame className="w-5 h-5" />,
    effect: 'يحرق النباتات والحيوانات البطيئة دون المائيات',
    color: 'bg-orange-600',
  },
  drought: {
    name: '☀️ جفاف',
    icon: <Sun className="w-5 h-5" />,
    effect: 'يقلل طاقة الكائنات (الصبار أكثر مقاومة)',
    color: 'bg-yellow-600',
  },
  storm: {
    name: '🌪️ عاصفة',
    icon: <Mountain className="w-5 h-5" />,
    effect: 'يؤثر بشدة على الطيور والكائنات الصغيرة',
    color: 'bg-gray-600',
  },
  earthquake: {
    name: '💥 زلزال',
    icon: <Mountain className="w-5 h-5" />,
    effect: 'يخلخل الموائل ويقلل الكائنات البرية عشوائياً',
    color: 'bg-amber-700',
  },
};

interface Organism {
  id: string;
  type: string;
  x: number;
  y: number;
  energy: number;
  maxEnergy: number;
  vx: number;
  vy: number;
  reproduceCooldown: number;
  age: number;
}

interface Detritus {
  id: string;
  x: number;
  y: number;
  nutrients: number;
  age: number;
}

const ECO_CHALLENGES = [
  {
    id: 'eco-balance',
    title: 'تحدي توازن السلسلة الغذائية',
    description:
      'حافظ على بقاء الكائنات الحية فوق 15 كائناً مع بقاء المنتجات أعلى من المستهلكات للحفاظ على قاعدة الهرم البيئي.',
    targetCondition: (params: Record<string, number>) =>
      params.organismCount >= 15 &&
      params.producers > params.herbivores + params.carnivores,
    hint: 'أضف نباتات أو أشجار كافية أو ارفع شدة الإضاءة لضمان تفوق المنتجات على المستهلكات.',
  },
  {
    id: 'biodiversity-surge',
    title: 'تحدي ذروة التنوع البيولوجي',
    description: 'أدخل كائنات من 4 فئات مختلفة على الأقل في البيئة الحالية.',
    targetCondition: (params: Record<string, number>) => params.categoryCount >= 4,
    hint: 'استخدم تبويب "إضافة" لإدخال نباتات وآكلات عشب ومفترسات وطيور أو مائيات.',
  },
  {
    id: 'flood-recovery',
    title: 'تحدي التنوع المائي بعد الفيضان',
    description: 'اجعل النظام يحتوي على 5 كائنات مائية على الأقل مع بقاء المنتجات فوق 8.',
    targetCondition: (params: Record<string, number>) =>
      params.aquatic >= 5 && params.producers >= 8,
    hint: 'طبّق كارثة الفيضان أو أضف أسماكاً وطحالب من تبويب "إضافة".',
  },
];

// 15 curriculum-level, scientifically accurate comprehension quiz questions
const ECOSYSTEM_QUIZ_QUESTIONS = [
  {
    question: 'ما الدور الأساسي للمنتِجات (النباتات والطحالب) في النظام البيئي؟',
    options: [
      'تحويل الطاقة الضوئية إلى طاقة كيميائية عبر عملية البناء الضوئي',
      'تحليل بقايا الكائنات الميتة وإعادتها إلى التربة',
      'افتراس آكلات العشب لتقليل أعدادها',
      'استهلاك الأكسجين فقط دون إنتاج غذاء',
    ],
    correctIndex: 0,
    explanation:
      'تمثل المنتجات قاعدة الهرم البيئي لأنها ذاتية التغذية وتثبت الطاقة الشمسية في صورة مركبات عضوية.',
  },
  {
    question:
      'وفقاً لقاعدة ليندمان (Lindeman 10% Law)، ما النسبة التقريبية للطاقة التي تنتقل من مستوى غذائي إلى المستوى الذي يليه؟',
    options: ['حوالي 10% فقط', 'حوالي 50%', 'حوالي 90%', '100% دون أي فقدان'],
    correctIndex: 0,
    explanation:
      'ينتقل نحو 10% فقط من الطاقة إلى المستوى الغذائي الأعلى، بينما يُفقد حوالي 90% في التنفس الخلوي والنشاط الحيوي على هيئة حرارة.',
  },
  {
    question:
      'إذا كانت المنتجات في غابة تخزّن 10,000 kcal من الطاقة، فكم تبلغ الطاقة التقريبية التي تصل إلى المستهلك الثانوي (آكل اللحوم)؟',
    options: ['100 kcal', '1,000 kcal', '5,000 kcal', '10 kcal'],
    correctIndex: 0,
    explanation:
      'يحصل المستهلك الأولي على 10% من 10,000 kcal أي 1,000 kcal، ثم يحصل المستهلك الثانوي على 10% منها أي 100 kcal.',
  },
  {
    question: 'ماذا يحدث للنظام البيئي إذا اختفت المحللات (مثل الفطريات والبكتيريا) تماماً؟',
    options: [
      'تتراكم المواد العضوية الميتة ويتوقف تدوير العناصر الغذائية اللازمة لنمو النباتات',
      'تزداد خصوبة التربة تلقائياً وتتضاعف النباتات',
      'تتحول آكلات اللحوم إلى نباتات لتعويض النقص',
      'لا يتأثر النظام البيئي لأن المحللات غير ضرورية للسلسلة الغذائية',
    ],
    correctIndex: 0,
    explanation:
      'المحللات تفكك الجثث والفضلات العضوية وتعيد الأملاح المعدنية (مثل النيتروجين والفوسفور) إلى التربة لتستخدمها المنتجات مجدداً.',
  },
  {
    question: 'لماذا يجب أن يكون عدد المنتجات وكتلتها الحيوية أكبر من المستهلكات في نظام بيئي مستقر؟',
    options: [
      'لتعويض فقدان الطاقة الكبير عبر المستويات الغذائية المتعاقبة',
      'لأن النباتات تتحرك بسرعة أكبر من الحيوانات',
      'لأن المفترسات تتغذى مباشرة على ضوء الشمس',
      'لأن المنتجات تستهلك كمية طاقة أكبر من المفترسات',
    ],
    correctIndex: 0,
    explanation:
      'بسبب تناقص الطاقة المتاحة عند كل انتقال غذائي، لا بد من وجود قاعدة عريضة من المنتجات لدعم المستهلكات الأولية ثم الثانوية.',
  },
  {
    question: 'ماذا يحدث غالباً عند اختفاء المفترسات (آكلات اللحوم) من نظام بيئي متوازن؟',
    options: [
      'تتزايد آكلات العشب بسرعة فيحدث رعي جائر يستنزف النباتات ثم تنهار أعدادها لاحقاً',
      'تزداد أعداد النباتات بشكل دائم دون توقف',
      'تتحول الطحالب إلى مفترسات قمة',
      'يبقى عدد آكلات العشب ثابتاً تماماً إلى الأبد',
    ],
    correctIndex: 0,
    explanation:
      'المفترسات تضبط أعداد الفرائس (وفق نموذج Lotka-Volterra)؛ وغيابها يؤدي لتضخم آكلات العشب وتدمير الغطاء النباتي.',
  },
  {
    question: 'ما المقصود بالسعة التحملية (Carrying Capacity - K) في علم البيئة؟',
    options: [
      'أقصى حجم جماعة حيوية يمكن لموارد البيئة دعمه بشكل مستدام',
      'أقل عدد من الكائنات اللازم لحدوث كارثة طبيعية',
      'السرعة القصوى لحركة المفترسات في الغابة',
      'مقدار الطاقة المفقودة في عملية التنفس الخلوي',
    ],
    correctIndex: 0,
    explanation:
      'السعة التحملية K تحدد الحد الأقصى لعدد الأفراد الذي يستطيع الموطن إعالته بناءً على الغذاء والماء والمساحة المتاحة.',
  },
  {
    question: 'كيف يؤثر خفض شدة الإضاءة الشمسية بشكل كبير على الشبكة الغذائية؟',
    options: [
      'يقل معدل البناء الضوئي لدى المنتجات فتتراجع الطاقة المتاحة لجميع المستهلكات',
      'يزداد معدل تكاثر آكلات اللحوم مباشرة',
      'تتحول المستهلكات إلى منتجات ذاتية التغذية',
      'لا تتأثر سوى الكائنات المائية فقط',
    ],
    correctIndex: 0,
    explanation:
      'الضوء هو المصدر الرئيسي للطاقة في معظم الأنظمة البيئية؛ ونقصه يضعف نمو المنتجات مما ينعكس تنازلياً على السلسلة الغذائية كلها.',
  },
  {
    question: 'أي الكائنات التالية يُصنّف كمستهلك أولي (آكل أعشاب) في السلسلة الغذائية؟',
    options: ['الأرانب والغزلان', 'الذئاب والثعالب', 'النسور وأسماك القرش', 'الفطريات المحللة'],
    correctIndex: 0,
    explanation:
      'المستهلكات الأولية هي الكائنات التي تتغذى مباشرة على المنتجات النباتية مثل الأرانب والغزلان.',
  },
  {
    question: 'ما الأثر البيئي المباشر لحدوث فيضان (Flood) في نظام بيئي بري؟',
    options: [
      'تضرر الكائنات الأرضية وزيادة المساحة الملائمة لدخول وتكاثر الكائنات المائية',
      'تحوّل جميع الأسماك إلى كائنات برية',
      'اختفاء جميع الطحالب والأسماك فوراً',
      'ارتفاع حرارة التربة وجفافها التام',
    ],
    correctIndex: 0,
    explanation:
      'الفيضان يغمر الموائل الأرضية مما يقلل أعداد الكائنات البرية، بينما يوفّر بيئة مائية تجلب وتدعم الكائنات المائية كالأسماك والطحالب.',
  },
  {
    question: 'أي المنتجات التالية يتميز بتكيفات تركيبية تجعله الأكثر مقاومة للجفاف (Drought)؟',
    options: ['الصبار', 'الطحالب البحرية', 'الأعشاب الرطبة', 'أشجار الغابة الاستوائية'],
    correctIndex: 0,
    explanation:
      'يمتلك الصبار ساقاً عصارية تخزن الماء وأوراقاً متحورة إلى أشواك لتقليل النتح وفقدان الماء أثناء الجفاف.',
  },
  {
    question: 'ما الفرق العلمي الدقيق بين السلسلة الغذائية والشبكة الغذائية؟',
    options: [
      'السلسلة تمثل مساراً خطياً واحداً للطاقة، بينما الشبكة تمثل تداخل عدة سلاسل غذائية مترابطة',
      'السلسلة توجد في المحيط فقط والشبكة في الصحراء فقط',
      'الشبكة الغذائية لا تحتوي على منتجات',
      'لا يوجد أي فرق بين المصطلحين',
    ],
    correctIndex: 0,
    explanation:
      'في الطبيعة يتغذى الكائن الواحد على أكثر من نوع، فتتشابك السلاسل الغذائية لتكوّن شبكة غذائية معقدة وأكثر استقراراً.',
  },
  {
    question: 'كيف يؤثر ارتفاع التنوع البيولوجي على قدرة النظام البيئي على مقاومة الكوارث؟',
    options: [
      'يزيد استقرار النظام البيئي ومرونته لوجود بدائل غذائية متعددة عند تضرر أحد الأنواع',
      'يجعل النظام البيئي أضعف وأسرع انهياراً',
      'يمنع حدوث عملية البناء الضوئي',
      'يؤدي إلى توقف تدوير العناصر الغذائية',
    ],
    correctIndex: 0,
    explanation:
      'التنوع الحيوي المرتفع يمنح الشبكة الغذائية مسارات بديلة لتدفق الطاقة مما يقلل احتمالية الانهيار الشامل.',
  },
  {
    question: 'متى تحدث ظاهرة الرعي الجائر (Overgrazing) في النظام البيئي؟',
    options: [
      'عندما يتجاوز معدل استهلاك آكلات العشب للنباتات معدل نموها وتجددها الطبيعي',
      'عندما يزداد عدد الأشجار عن عدد الأرانب',
      'عندما تقوم الفطريات بتحليل أوراق الشجر المتساقطة',
      'عندما ترتفع شدة الإضاءة في فصل الصيف',
    ],
    correctIndex: 0,
    explanation:
      'إذا فاق عدد آكلات العشب قدرة الغطاء النباتي على التجدد، تتناقص المنتجات بشدة مما يهدد النظام البيئي بالتصحر والانهيار.',
  },
  {
    question: 'ما الدور البيئي للمفترسات القمية (Apex Predators) مثل الأسود والنسور وأسماك القرش؟',
    options: [
      'تنظيم أعداد الفرائس ومنع تضخمها المفرط بما يحافظ على توازن الشبكة الغذائية',
      'إنتاج الأكسجين من خلال البناء الضوئي',
      'تحليل المعادن الصخرية في التربة',
      'زيادة الرعي الجائر في المراعي',
    ],
    correctIndex: 0,
    explanation:
      'المفترسات القمية تحافظ على صحة الجماعات الحيوية عبر التحكم في أعداد المستهلكات الوسطى ومنع استنزاف المنتجات.',
  },
];

const DEFAULT_SPEED = 1;
const DEFAULT_SUNLIGHT = 100;
const DEFAULT_CARRYING_CAPACITY = 80;

const EcosystemSimulation = () => {
  const navigate = useNavigate();
  const [environment, setEnvironment] = useState<keyof typeof ENVIRONMENTS>('forest');
  const [organisms, setOrganisms] = useState<Organism[]>([]);
  const [detritus, setDetritus] = useState<Detritus[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(DEFAULT_SPEED);
  const [sunlight, setSunlight] = useState(DEFAULT_SUNLIGHT);
  const [carryingCapacity, setCarryingCapacity] = useState(DEFAULT_CARRYING_CAPACITY);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeDisaster, setActiveDisaster] = useState<string | null>(null);
  const [populationHistory, setPopulationHistory] = useState<Record<string, number>[]>([]);
  const [time, setTime] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const lastFrameRef = useRef<number>(0);
  const disasterTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idCounterRef = useRef<number>(1);

  // Refs for latest simulation state (prevents interval teardown in populationHistory effect)
  const organismsRef = useRef<Organism[]>(organisms);
  const detritusRef = useRef<Detritus[]>(detritus);
  const timeRef = useRef<number>(time);
  const speedRef = useRef<number>(speed);
  const sunlightRef = useRef<number>(sunlight);
  const carryingCapacityRef = useRef<number>(carryingCapacity);
  const environmentRef = useRef<keyof typeof ENVIRONMENTS>(environment);

  useEffect(() => {
    organismsRef.current = organisms;
  }, [organisms]);

  useEffect(() => {
    detritusRef.current = detritus;
  }, [detritus]);

  useEffect(() => {
    timeRef.current = time;
  }, [time]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    sunlightRef.current = sunlight;
  }, [sunlight]);

  useEffect(() => {
    carryingCapacityRef.current = carryingCapacity;
  }, [carryingCapacity]);

  useEffect(() => {
    environmentRef.current = environment;
  }, [environment]);

  const nextId = useCallback((prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${Date.now()}-${idCounterRef.current}`;
  }, []);

  // Subtle Web Audio feedback when sound is enabled
  const playTone = useCallback(
    (freq: number, duration = 0.08, type: OscillatorType = 'sine') => {
      if (!soundEnabled) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // Ignore audio errors when blocked by browser autoplay policy
      }
    },
    [soundEnabled]
  );

  const createOrganism = useCallback(
    (type: string, x?: number, y?: number, initialEnergyRatio = 0.9): Organism => {
      const config = ORGANISM_TYPES[type];
      const angle = Math.random() * Math.PI * 2;
      const baseSpeed = config.speed * 18;
      return {
        id: nextId(type),
        type,
        x: x ?? Math.random() * 660 + 20,
        y: y ?? Math.random() * 410 + 20,
        energy: config.energy * initialEnergyRatio,
        maxEnergy: config.energy,
        vx: config.speed > 0 ? Math.cos(angle) * baseSpeed : 0,
        vy: config.speed > 0 ? Math.sin(angle) * baseSpeed : 0,
        reproduceCooldown: 5 + Math.random() * 5,
        age: 0,
      };
    },
    [nextId]
  );

  const buildSnapshot = useCallback((orgs: Organism[], currentTime: number) => {
    const counts: Record<string, number> = { time: Math.floor(currentTime) };
    Object.keys(ORGANISM_TYPES).forEach((type) => {
      counts[type] = orgs.filter((o) => o.type === type).length;
    });
    return counts;
  }, []);

  // Reset sliders to default values
  const resetSliders = useCallback(() => {
    setSpeed(DEFAULT_SPEED);
    setSunlight(DEFAULT_SUNLIGHT);
    setCarryingCapacity(DEFAULT_CARRYING_CAPACITY);
    playTone(520, 0.08);
  }, [playTone]);

  // Initialize ecosystem
  const initializeEcosystem = useCallback(() => {
    const envConfig = ENVIRONMENTS[environment];
    const newOrganisms: Organism[] = [];

    envConfig.defaultOrganisms.forEach((type) => {
      const config = ORGANISM_TYPES[type];
      const count =
        config.type === 'producer'
          ? 10
          : config.type === 'decomposer'
          ? 4
          : config.type === 'herbivore' || config.type === 'aquatic' || config.type === 'bird'
          ? 5
          : 2;

      for (let i = 0; i < count; i++) {
        newOrganisms.push(createOrganism(type, undefined, undefined, 0.75 + Math.random() * 0.25));
      }
    });

    organismsRef.current = newOrganisms;
    detritusRef.current = [];
    timeRef.current = 0;

    setOrganisms(newOrganisms);
    setDetritus([]);
    setTime(0);
    setPopulationHistory([buildSnapshot(newOrganisms, 0)]);
    setActiveDisaster(null);
    if (disasterTimeoutRef.current) {
      clearTimeout(disasterTimeoutRef.current);
      disasterTimeoutRef.current = null;
    }
  }, [environment, createOrganism, buildSnapshot]);

  useEffect(() => {
    initializeEcosystem();
  }, [initializeEcosystem]);

  useEffect(() => {
    return () => {
      if (disasterTimeoutRef.current) {
        clearTimeout(disasterTimeoutRef.current);
      }
    };
  }, []);

  // Scientifically balanced ecological simulation loop (feeding, predation, reproduction, decomposition)
  useEffect(() => {
    if (isPaused) return;
    lastFrameRef.current = performance.now();

    const animate = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      const dt = rawDt * speedRef.current;

      const currentOrgs = organismsRef.current.map((o) => ({ ...o }));
      const currentDetritus = detritusRef.current.map((d) => ({ ...d }));
      const sunFactor = sunlightRef.current / 100;
      const cap = carryingCapacityRef.current;
      const envConfig = ENVIRONMENTS[environmentRef.current];

      const consumedIds = new Set<string>();
      const newBirths: Organism[] = [];
      const newDetritus: Detritus[] = [];

      const producerCount = currentOrgs.filter(
        (o) => ORGANISM_TYPES[o.type].type === 'producer'
      ).length;
      const decomposerCount = currentOrgs.filter(
        (o) => ORGANISM_TYPES[o.type].type === 'decomposer'
      ).length;
      const producerCap = Math.max(18, Math.floor(cap * 0.45));

      // 1. Update each organism
      for (let i = 0; i < currentOrgs.length; i++) {
        const org = currentOrgs[i];
        if (consumedIds.has(org.id) || org.energy <= 0) continue;

        const config = ORGANISM_TYPES[org.type];
        org.age += dt;
        org.reproduceCooldown = Math.max(0, org.reproduceCooldown - dt);

        // --- PRODUCERS: Photosynthesis & vegetative growth ---
        if (config.type === 'producer') {
          // Nearby decomposers boost nutrient availability
          let nutrientBoost = 1;
          for (let j = 0; j < currentOrgs.length; j++) {
            const other = currentOrgs[j];
            if (ORGANISM_TYPES[other.type].type === 'decomposer') {
              const dist = Math.hypot(other.x - org.x, other.y - org.y);
              if (dist < 110) {
                nutrientBoost = 1.45;
                break;
              }
            }
          }
          const photosynthesisGain = 4.2 * sunFactor * nutrientBoost * dt;
          org.energy = Math.min(org.maxEnergy, org.energy + photosynthesisGain);

          // Reproduce when healthy and under carrying capacity
          if (
            org.energy >= org.maxEnergy * 0.92 &&
            org.reproduceCooldown <= 0 &&
            producerCount + newBirths.filter((b) => ORGANISM_TYPES[b.type].type === 'producer').length < producerCap &&
            currentOrgs.length + newBirths.length < cap
          ) {
            org.energy *= 0.65;
            org.reproduceCooldown = 9 + Math.random() * 6;
            const sproutX = Math.max(18, Math.min(682, org.x + (Math.random() - 0.5) * 90));
            const sproutY = Math.max(18, Math.min(432, org.y + (Math.random() - 0.5) * 90));
            newBirths.push(createOrganism(org.type, sproutX, sproutY, 0.55));
          }
          continue;
        }

        // --- DECOMPOSERS: Break down dead organic matter & recycle nutrients ---
        if (config.type === 'decomposer') {
          let absorbed = false;
          for (let d = 0; d < currentDetritus.length; d++) {
            const det = currentDetritus[d];
            if (det.nutrients <= 0) continue;
            const dist = Math.hypot(det.x - org.x, det.y - org.y);
            if (dist < 130) {
              const take = Math.min(det.nutrients, 12 * dt);
              det.nutrients -= take;
              org.energy = Math.min(org.maxEnergy, org.energy + take * 1.4);
              absorbed = true;
            }
          }
          // Background soil organic matter sustains decomposers slowly
          if (!absorbed) {
            org.energy = Math.min(org.maxEnergy, Math.max(org.maxEnergy * 0.35, org.energy - config.metabolicRate * dt + 0.3 * dt));
          }
          if (
            org.energy >= org.maxEnergy * 0.92 &&
            org.reproduceCooldown <= 0 &&
            decomposerCount < 10 &&
            currentOrgs.length + newBirths.length < cap
          ) {
            org.energy *= 0.65;
            org.reproduceCooldown = 14 + Math.random() * 6;
            const sx = Math.max(18, Math.min(682, org.x + (Math.random() - 0.5) * 80));
            const sy = Math.max(18, Math.min(432, org.y + (Math.random() - 0.5) * 80));
            newBirths.push(createOrganism('mushroom', sx, sy, 0.6));
          }
          continue;
        }

        // --- MOBILE CONSUMERS: Foraging, predation, fleeing, metabolism, reproduction ---
        const baseSpeed = config.speed * 18;
        let steerX = org.vx;
        let steerY = org.vy;

        // 1) Flee from nearby predators if this organism is prey
        let closestPredator: Organism | null = null;
        let minPredDist = 65;
        for (let j = 0; j < currentOrgs.length; j++) {
          const other = currentOrgs[j];
          if (other.id === org.id || consumedIds.has(other.id) || other.energy <= 0) continue;
          if (ORGANISM_TYPES[other.type].preyTypes.includes(org.type)) {
            const dist = Math.hypot(other.x - org.x, other.y - org.y);
            if (dist < minPredDist) {
              minPredDist = dist;
              closestPredator = other;
            }
          }
        }

        // 2) Seek nearest valid food/prey when hungry (< 85% max energy)
        let closestPrey: Organism | null = null;
        let minPreyDist = 200;
        if (org.energy < org.maxEnergy * 0.85 && config.preyTypes.length > 0) {
          for (let j = 0; j < currentOrgs.length; j++) {
            const candidate = currentOrgs[j];
            if (
              candidate.id === org.id ||
              consumedIds.has(candidate.id) ||
              candidate.energy <= 0
            ) {
              continue;
            }
            if (config.preyTypes.includes(candidate.type)) {
              const dist = Math.hypot(candidate.x - org.x, candidate.y - org.y);
              if (dist < minPreyDist) {
                minPreyDist = dist;
                closestPrey = candidate;
              }
            }
          }
        }

        if (closestPredator) {
          const dx = org.x - closestPredator.x;
          const dy = org.y - closestPredator.y;
          const len = Math.hypot(dx, dy) || 1;
          steerX = (dx / len) * baseSpeed * 1.25;
          steerY = (dy / len) * baseSpeed * 1.25;
        } else if (closestPrey) {
          const dx = closestPrey.x - org.x;
          const dy = closestPrey.y - org.y;
          const len = Math.hypot(dx, dy) || 1;
          steerX = (dx / len) * baseSpeed * 1.1;
          steerY = (dy / len) * baseSpeed * 1.1;

          // Feeding / Predation interaction when within contact radius
          if (len < 22) {
            const preyConfig = ORGANISM_TYPES[closestPrey.type];
            if (preyConfig.type === 'producer') {
              // Herbivores graze on plants (partial bite or full consumption)
              const bite = Math.min(closestPrey.energy, 32);
              closestPrey.energy -= bite;
              org.energy = Math.min(org.maxEnergy, org.energy + bite * 0.9);
              if (closestPrey.energy <= 5) {
                consumedIds.add(closestPrey.id);
              }
            } else {
              // Carnivore/predator captures prey
              const gained = Math.min(org.maxEnergy - org.energy, closestPrey.energy * 0.75 + 25);
              org.energy = Math.min(org.maxEnergy, org.energy + gained);
              consumedIds.add(closestPrey.id);
              // Leave organic remains for decomposers
              newDetritus.push({
                id: nextId('detritus'),
                x: closestPrey.x,
                y: closestPrey.y,
                nutrients: 35,
                age: 0,
              });
            }
          }
        } else if (Math.random() < 1.5 * dt) {
          // Gentle random wander
          const angle = Math.random() * Math.PI * 2;
          steerX = Math.cos(angle) * baseSpeed;
          steerY = Math.sin(angle) * baseSpeed;
        }

        // Smooth velocity update and position integration
        org.vx = org.vx * 0.8 + steerX * 0.2;
        org.vy = org.vy * 0.8 + steerY * 0.2;
        org.x += org.vx * dt;
        org.y += org.vy * dt;

        // Bounce off arena boundaries
        if (org.x < 16 || org.x > 684) {
          org.vx = -org.vx;
          org.x = Math.max(16, Math.min(684, org.x));
        }
        if (org.y < 16 || org.y > 434) {
          org.vy = -org.vy;
          org.y = Math.max(16, Math.min(434, org.y));
        }

        // Metabolic energy expenditure
        org.energy = Math.max(0, org.energy - config.metabolicRate * dt);

        // Starvation -> leaves detritus for decomposers
        if (org.energy <= 0) {
          newDetritus.push({
            id: nextId('detritus'),
            x: org.x,
            y: org.y,
            nutrients: 40,
            age: 0,
          });
          continue;
        }

        // Reproduction when well-fed and within carrying capacity
        const sameSpeciesCount = currentOrgs.filter((o) => o.type === org.type).length;
        const speciesLimit =
          config.type === 'apex' || config.type === 'apex_bird' || config.type === 'apex_aquatic'
            ? 6
            : config.type === 'carnivore'
            ? 10
            : 18;

        if (
          org.energy >= org.maxEnergy * 0.84 &&
          org.reproduceCooldown <= 0 &&
          sameSpeciesCount < speciesLimit &&
          currentOrgs.length + newBirths.length < cap
        ) {
          org.energy *= 0.58;
          org.reproduceCooldown = 12 + Math.random() * 6;
          const childX = Math.max(18, Math.min(682, org.x + (Math.random() - 0.5) * 36));
          const childY = Math.max(18, Math.min(432, org.y + (Math.random() - 0.5) * 36));
          newBirths.push(createOrganism(org.type, childX, childY, 0.62));
        }
      }

      // 2. Process detritus decomposition -> fertilizes soil and sprouts a producer when producers are low
      const updatedDetritus: Detritus[] = [];
      for (const det of [...currentDetritus, ...newDetritus]) {
        det.age += dt;
        det.nutrients -= 1.8 * dt;
        if (det.nutrients <= 0 || det.age > 25) {
          // Recycled nutrients can sprout a new producer if ecosystem is below producer cap
          if (
            producerCount + newBirths.filter((b) => ORGANISM_TYPES[b.type].type === 'producer').length <
              Math.min(producerCap, 16) &&
            Math.random() < 0.55 * sunFactor
          ) {
            newBirths.push(createOrganism(envConfig.defaultProducer, det.x, det.y, 0.65));
          }
        } else {
          updatedDetritus.push(det);
        }
      }

      // Natural seed-bank regeneration if producers drop very low while sunlight is available
      const survivingOrgs = currentOrgs.filter(
        (o) => !consumedIds.has(o.id) && o.energy > 0
      );
      const totalProducersNow =
        survivingOrgs.filter((o) => ORGANISM_TYPES[o.type].type === 'producer').length +
        newBirths.filter((o) => ORGANISM_TYPES[o.type].type === 'producer').length;

      if (totalProducersNow < 4 && Math.random() < 0.4 * sunFactor * dt && survivingOrgs.length + newBirths.length < cap) {
        newBirths.push(createOrganism(envConfig.defaultProducer, undefined, undefined, 0.7));
      }

      const nextOrgs = [...survivingOrgs, ...newBirths];
      organismsRef.current = nextOrgs;
      detritusRef.current = updatedDetritus.slice(-30);
      timeRef.current = timeRef.current + dt;

      setOrganisms(nextOrgs);
      setDetritus(detritusRef.current);
      setTime(timeRef.current);

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPaused, createOrganism, nextId]);

  // Update population history every 1 second (fixed dependency array using refs so interval is never cancelled mid-second)
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      const snapshot = buildSnapshot(organismsRef.current, timeRef.current);
      setPopulationHistory((prev) => [...prev.slice(-49), snapshot]);
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, buildSnapshot]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const envConfig = ENVIRONMENTS[environment];

    // Clear and draw background
    ctx.fillStyle = envConfig.groundColor;
    ctx.fillRect(0, 0, 700, 450);

    // Subtle sunlight tint based on sunlight slider
    if (sunlight !== 100) {
      ctx.fillStyle =
        sunlight > 100
          ? `rgba(253, 224, 71, ${((sunlight - 100) / 100) * 0.14})`
          : `rgba(15, 23, 42, ${((100 - sunlight) / 100) * 0.35})`;
      ctx.fillRect(0, 0, 700, 450);
    }

    // Draw environment-specific features
    if (environment === 'ocean') {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      for (let y = 30; y < 450; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x < 700; x += 20) {
          ctx.quadraticCurveTo(x + 10, y - 8 + Math.sin(time * 2 + x * 0.08) * 4, x + 20, y);
        }
        ctx.stroke();
      }
    } else if (environment === 'forest' || environment === 'rainforest') {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = 'rgba(13, 66, 32, 0.55)';
        ctx.beginPath();
        ctx.moveTo(i * 90 + 45, 430);
        ctx.lineTo(i * 90 + 25, 360);
        ctx.lineTo(i * 90 + 65, 360);
        ctx.fill();
      }
    } else if (environment === 'desert') {
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(0, 450);
      ctx.quadraticCurveTo(175, 355, 350, 450);
      ctx.quadraticCurveTo(525, 385, 700, 450);
      ctx.fill();
    }

    // Draw organic detritus (nutrients being decomposed)
    detritus.forEach((det) => {
      ctx.fillStyle = 'rgba(161, 98, 7, 0.75)';
      ctx.beginPath();
      ctx.arc(det.x, det.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw disaster effects
    if (activeDisaster) {
      ctx.globalAlpha = 0.35;
      if (activeDisaster === 'flood') {
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(0, 240, 700, 210);
      } else if (activeDisaster === 'volcano' || activeDisaster === 'fire') {
        ctx.fillStyle = '#EF4444';
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          ctx.arc(((i * 97) % 660) + 20, ((i * 53) % 410) + 20, 24 + (i % 3) * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (activeDisaster === 'drought') {
        ctx.fillStyle = '#EAB308';
        ctx.fillRect(0, 0, 700, 450);
      } else if (activeDisaster === 'storm') {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        for (let i = 0; i < 20; i++) {
          const sx = (i * 45 + time * 120) % 700;
          const sy = (i * 31) % 450;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 35, sy + 18);
          ctx.stroke();
        }
      } else if (activeDisaster === 'earthquake') {
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(100, 0);
        ctx.lineTo(250, 180);
        ctx.lineTo(210, 310);
        ctx.lineTo(360, 450);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Draw organisms
    organisms.forEach((org) => {
      const config = ORGANISM_TYPES[org.type];
      const energyRatio = Math.max(0, Math.min(1, org.energy / org.maxEnergy));
      ctx.font = `${18 + Math.round(energyRatio * 6)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.icon, org.x, org.y);

      // Energy bar
      const barWidth = 24;
      const barHeight = 4;
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(org.x - barWidth / 2, org.y - 18, barWidth, barHeight);
      ctx.fillStyle = energyRatio > 0.5 ? '#22C55E' : energyRatio > 0.25 ? '#F59E0B' : '#EF4444';
      ctx.fillRect(org.x - barWidth / 2, org.y - 18, energyRatio * barWidth, barHeight);
    });
  }, [organisms, detritus, environment, activeDisaster, time, sunlight]);

  // Apply disaster (with flood actually spawning new aquatic organisms!)
  const applyDisaster = (disasterType: string) => {
    setActiveDisaster(disasterType);
    playTone(180, 0.22, 'sawtooth');

    setOrganisms((prev) => {
      const casualties: Detritus[] = [];
      let updated: Organism[] = [];

      switch (disasterType) {
        case 'flood': {
          const survivors = prev.filter((org) => {
            const config = ORGANISM_TYPES[org.type];
            const isWaterSpecies = config.isAquatic || config.type.includes('aquatic');
            const survives = isWaterSpecies || Math.random() > 0.55;
            if (!survives) {
              casualties.push({
                id: nextId('detritus'),
                x: org.x,
                y: org.y,
                nutrients: 30,
                age: 0,
              });
            }
            return survives;
          });

          // Actually spawn new aquatic organisms during a flood
          const spawnedAquatic = DISASTERS.flood.aquaticSpawnTypes.map((type) =>
            createOrganism(
              type,
              Math.random() * 640 + 30,
              Math.random() * 170 + 250,
              0.9
            )
          );
          updated = [...survivors, ...spawnedAquatic];
          break;
        }
        case 'volcano': {
          updated = prev.filter((org) => {
            const config = ORGANISM_TYPES[org.type];
            const survives = config.isAquatic ? Math.random() > 0.35 : Math.random() > 0.7;
            if (!survives) {
              casualties.push({
                id: nextId('detritus'),
                x: org.x,
                y: org.y,
                nutrients: 35,
                age: 0,
              });
            }
            return survives;
          });
          break;
        }
        case 'fire': {
          updated = prev.filter((org) => {
            const config = ORGANISM_TYPES[org.type];
            // Aquatic species survive fire; plants & slow species are heavily hit
            if (config.isAquatic) return true;
            const surviveChance = config.type === 'producer' ? 0.25 : config.speed >= 4 ? 0.65 : 0.4;
            const survives = Math.random() < surviveChance;
            if (!survives) {
              casualties.push({
                id: nextId('detritus'),
                x: org.x,
                y: org.y,
                nutrients: 25,
                age: 0,
              });
            }
            return survives;
          });
          break;
        }
        case 'drought': {
          updated = prev.map((org) => {
            // Cactus is drought-adapted and loses much less energy
            const factor = org.type === 'cactus' ? 0.85 : 0.5;
            return { ...org, energy: Math.max(5, org.energy * factor) };
          });
          break;
        }
        case 'storm': {
          updated = prev.filter((org) => {
            const config = ORGANISM_TYPES[org.type];
            const isVulnerable =
              config.type === 'bird' || config.type === 'apex_bird' || org.type === 'rabbit';
            const survives = !isVulnerable || Math.random() > 0.5;
            if (!survives) {
              casualties.push({
                id: nextId('detritus'),
                x: org.x,
                y: org.y,
                nutrients: 25,
                age: 0,
              });
            }
            return survives;
          });
          break;
        }
        case 'earthquake': {
          updated = prev.filter((org) => {
            const config = ORGANISM_TYPES[org.type];
            const survives = config.isAquatic || config.type === 'bird' ? Math.random() > 0.15 : Math.random() > 0.4;
            if (!survives) {
              casualties.push({
                id: nextId('detritus'),
                x: org.x,
                y: org.y,
                nutrients: 30,
                age: 0,
              });
            }
            return survives;
          });
          break;
        }
        default:
          updated = prev;
      }

      if (casualties.length > 0) {
        const nextDet = [...detritusRef.current, ...casualties].slice(-30);
        detritusRef.current = nextDet;
        setDetritus(nextDet);
      }

      organismsRef.current = updated;
      return updated;
    });

    if (disasterTimeoutRef.current) {
      clearTimeout(disasterTimeoutRef.current);
    }
    disasterTimeoutRef.current = setTimeout(() => {
      setActiveDisaster(null);
      disasterTimeoutRef.current = null;
    }, 3000);
  };

  // Add organism
  const addOrganism = (type: string) => {
    const newOrg = createOrganism(type);
    playTone(640, 0.06);
    setOrganisms((prev) => {
      const next = [...prev, newOrg];
      organismsRef.current = next;
      return next;
    });
  };

  // Remove one organism from a category
  const removeOrganismFromTypes = (types: string[]) => {
    playTone(320, 0.06);
    setOrganisms((prev) => {
      const idx = prev.findIndex((o) => types.includes(o.type));
      if (idx === -1) return prev;
      const next = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
      organismsRef.current = next;
      return next;
    });
  };

  // Get organism counts by category
  const getOrganismsByCategory = () => {
    const categories: Record<string, { count: number; types: string[] }> = {
      نباتات: { count: 0, types: ['plant', 'tree', 'cactus', 'seaweed'] },
      'آكلات العشب': { count: 0, types: ['rabbit', 'deer'] },
      'آكلات اللحوم': { count: 0, types: ['fox', 'wolf', 'lion'] },
      طيور: { count: 0, types: ['bird', 'eagle'] },
      مائيات: { count: 0, types: ['fish', 'shark', 'dolphin'] },
      بشر: { count: 0, types: ['human'] },
      محللات: { count: 0, types: ['mushroom'] },
    };

    organisms.forEach((org) => {
      for (const [cat, data] of Object.entries(categories)) {
        if (data.types.includes(org.type)) {
          categories[cat].count++;
          break;
        }
      }
    });

    return categories;
  };

  const categories = getOrganismsByCategory();

  // Scientific energy pyramid metrics (kcal)
  const producerEnergy = Math.round(
    organisms
      .filter((o) => ORGANISM_TYPES[o.type].type === 'producer')
      .reduce((sum, o) => sum + o.energy, 0)
  );
  const primaryConsumerEnergy = Math.round(
    organisms
      .filter((o) => ['herbivore', 'bird', 'aquatic'].includes(ORGANISM_TYPES[o.type].type))
      .reduce((sum, o) => sum + o.energy, 0)
  );
  const secondaryConsumerEnergy = Math.round(
    organisms
      .filter((o) =>
        ['carnivore', 'apex', 'apex_bird', 'apex_aquatic', 'human'].includes(
          ORGANISM_TYPES[o.type].type
        )
      )
      .reduce((sum, o) => sum + o.energy, 0)
  );
  const photosynthesisRate = (sunlight * 0.042).toFixed(1);
  const capacityOccupancy = Math.min(100, Math.round((organisms.length / carryingCapacity) * 100));

  // Chart data
  const chartData = populationHistory.slice(-30).map((d) => ({
    time: d.time,
    نباتات: (d.plant || 0) + (d.tree || 0) + (d.cactus || 0) + (d.seaweed || 0),
    آكلات_العشب: (d.rabbit || 0) + (d.deer || 0),
    آكلات_اللحوم: (d.fox || 0) + (d.wolf || 0) + (d.lion || 0),
    طيور: (d.bird || 0) + (d.eagle || 0),
    مائيات: (d.fish || 0) + (d.shark || 0) + (d.dolphin || 0),
    محللات: d.mushroom || 0,
  }));

  return (
    <div
      className={`min-h-screen bg-gradient-to-br ${ENVIRONMENTS[environment].bgGradient} transition-colors duration-500`}
    >
      {/* Header */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="p-4 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5 ml-2" />
            رجوع
          </Button>
          <h1 className="text-2xl font-bold text-white">🌍 محاكاة النظام البيئي المتقدمة</h1>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-green-400 border-green-400">
            الزمن: {Math.floor(time)}s
          </Badge>
          <Badge variant="outline" className="text-blue-400 border-blue-400">
            الكائنات: {organisms.length} / {carryingCapacity}
          </Badge>
          <Badge variant="outline" className="text-amber-300 border-amber-400">
            طاقة المنتجات: {producerEnergy} kcal
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="text-white"
            title={soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
        </div>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-4 p-4">
        {/* Main Canvas */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex-1 space-y-3"
        >
          {/* CyberLabHUD Floating Telemetry */}
          <CyberLabHUD
            title="مؤشرات الاتزان البيئي والديناميكا السكانية"
            metrics={[
              {
                label: 'إجمالي الكائنات الحية',
                value: `${organisms.length}`,
                status: organisms.length >= 15 ? 'optimal' : 'warning',
              },
              {
                label: 'المنتجات (نباتات)',
                value: `${categories['نباتات'].count}`,
                status: categories['نباتات'].count > 5 ? 'optimal' : 'warning',
              },
              {
                label: 'آكلات العشب',
                value: `${categories['آكلات العشب'].count}`,
                status: 'normal',
              },
              {
                label: 'المفترسات',
                value: `${categories['آكلات اللحوم'].count}`,
                status: 'normal',
              },
            ]}
          />

          <Card className="bg-gray-900/70 border-green-500/30 p-4 backdrop-blur-sm">
            {/* Canvas container with relative positioning for disaster overlay */}
            <div className="relative">
              <AnimatePresence>
                {activeDisaster && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/45 rounded-lg pointer-events-none"
                  >
                    <div className="text-6xl animate-pulse">
                      {activeDisaster === 'flood' && '🌊'}
                      {activeDisaster === 'volcano' && '🌋'}
                      {activeDisaster === 'fire' && '🔥'}
                      {activeDisaster === 'drought' && '☀️'}
                      {activeDisaster === 'storm' && '🌪️'}
                      {activeDisaster === 'earthquake' && '💥'}
                    </div>
                    <p className="text-white font-bold mt-2 bg-black/60 px-3 py-1 rounded-full text-sm">
                      {DISASTERS[activeDisaster as keyof typeof DISASTERS]?.name} —{' '}
                      {DISASTERS[activeDisaster as keyof typeof DISASTERS]?.effect}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <canvas
                ref={canvasRef}
                width={700}
                height={450}
                className="w-full rounded-lg border border-white/10"
              />
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
              <Button
                onClick={() => setIsPaused(!isPaused)}
                className={
                  !isPaused ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                }
              >
                {!isPaused ? <Pause className="w-4 h-4 ml-2" /> : <Play className="w-4 h-4 ml-2" />}
                {!isPaused ? 'إيقاف' : 'تشغيل'}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  resetSliders();
                  initializeEcosystem();
                }}
                className="border-gray-600 text-white"
              >
                <RotateCcw className="w-4 h-4 ml-2" />
                إعادة ضبط
              </Button>
            </div>

            {/* Interactive Parameter Sliders with Logical Outputs & Reset */}
            <div className="mt-4 p-3 rounded-xl bg-gray-800/50 border border-gray-700/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  عوامل التحكم البيئي والنتائج الفورية
                </h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={resetSliders}
                  className="h-7 text-xs border-gray-600 text-gray-200 hover:bg-gray-700"
                >
                  <RotateCcw className="w-3 h-3 ml-1" />
                  إعادة ضبط المنزلقات
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Speed Slider */}
                <div className="space-y-1.5 bg-gray-900/50 p-2.5 rounded-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-300">سرعة المحاكاة</span>
                    <span className="text-cyan-300 font-bold">{speed}x</span>
                  </div>
                  <Slider
                    value={[speed]}
                    onValueChange={([v]) => setSpeed(v)}
                    min={0.5}
                    max={5}
                    step={0.5}
                  />
                  <p className="text-[11px] text-gray-400">
                    النتيجة: معدل الزمن <span className="text-white font-semibold">{speed.toFixed(1)} s/s</span>
                  </p>
                </div>

                {/* Sunlight Slider */}
                <div className="space-y-1.5 bg-gray-900/50 p-2.5 rounded-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-300">شدة الإضاءة (البناء الضوئي)</span>
                    <span className="text-amber-300 font-bold">{sunlight}%</span>
                  </div>
                  <Slider
                    value={[sunlight]}
                    onValueChange={([v]) => setSunlight(v)}
                    min={20}
                    max={200}
                    step={10}
                  />
                  <p className="text-[11px] text-gray-400">
                    النتيجة: إنتاج الطاقة <span className="text-white font-semibold">+{photosynthesisRate} kcal/s</span> لكل منتِج
                  </p>
                </div>

                {/* Carrying Capacity Slider */}
                <div className="space-y-1.5 bg-gray-900/50 p-2.5 rounded-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-300">السعة التحملية (K)</span>
                    <span className="text-emerald-300 font-bold">{carryingCapacity}</span>
                  </div>
                  <Slider
                    value={[carryingCapacity]}
                    onValueChange={([v]) => setCarryingCapacity(v)}
                    min={40}
                    max={120}
                    step={10}
                  />
                  <p className="text-[11px] text-gray-400">
                    النتيجة: نسبة الإشغال <span className="text-white font-semibold">{capacityOccupancy}%</span> (K = {carryingCapacity})
                  </p>
                </div>
              </div>
            </div>

            {/* Environment Selection */}
            <div className="mt-4">
              <h4 className="text-gray-400 text-sm mb-2">نوع البيئة:</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(ENVIRONMENTS).map(([key, env]) => (
                  <Button
                    key={key}
                    variant={environment === key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setEnvironment(key as keyof typeof ENVIRONMENTS)}
                    className={environment !== key ? 'border-gray-600 text-white' : ''}
                  >
                    {env.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Organism Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 mt-4">
              {Object.entries(categories).map(([name, data]) => (
                <div key={name} className="p-2 bg-gray-800/50 rounded-lg text-center">
                  <p className="text-xs text-gray-400">{name}</p>
                  <p className="text-lg font-bold text-white">{data.count}</p>
                  <div className="flex justify-center gap-1 mt-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-green-400 hover:text-green-300"
                      onClick={() => data.types[0] && addOrganism(data.types[0])}
                      title={`إضافة ${name}`}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-red-400 hover:text-red-300"
                      onClick={() => removeOrganismFromTypes(data.types)}
                      disabled={data.count === 0}
                      title={`إزالة ${name}`}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Scientific Principles & Live Energy Pyramid */}
            <div className="mt-4 p-3 rounded-xl bg-slate-900/60 border border-emerald-500/20">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold mb-2">
                <BookOpen className="w-4 h-4" />
                القوانين العلمية وتدفق الطاقة في الهرم البيئي
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-gray-300">
                <div className="p-2 rounded-lg bg-gray-800/60">
                  <p className="font-semibold text-green-400">Lindeman 10% Law (قاعدة الـ 10%)</p>
                  <p className="mt-1">
                    المنتجات: <span className="text-white font-bold">{producerEnergy} kcal</span> | الأولية:{' '}
                    <span className="text-white font-bold">{primaryConsumerEnergy} kcal</span> | العليا:{' '}
                    <span className="text-white font-bold">{secondaryConsumerEnergy} kcal</span>
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-gray-800/60">
                  <p className="font-semibold text-cyan-400">Lotka-Volterra (المفترس والفريسة)</p>
                  <p className="mt-1">
                    تتذبذب أعداد آكلات العشب والمفترسات دورياً بناءً على توفر الغذاء ومعدل الافتراس.
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-gray-800/60">
                  <p className="font-semibold text-purple-400">دورة التحلل وتدوير العناصر</p>
                  <p className="mt-1">
                    بقايا عضوية قيد التحلل: <span className="text-white font-bold">{detritus.length}</span> | محللات:{' '}
                    <span className="text-white font-bold">{categories['محللات'].count}</span>
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Side Panel */}
        <motion.div
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="w-full lg:w-[26rem]"
        >
          <Tabs defaultValue="disasters" className="w-full">
            <TabsList className="w-full grid grid-cols-4 bg-gray-800/50">
              <TabsTrigger value="disasters">الكوارث</TabsTrigger>
              <TabsTrigger value="graph">الرسم البياني</TabsTrigger>
              <TabsTrigger value="add">إضافة</TabsTrigger>
              <TabsTrigger value="quiz" className="flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" />
                الاختبار
              </TabsTrigger>
            </TabsList>

            <TabsContent value="disasters">
              <Card className="bg-gray-900/70 border-red-500/30 p-4 backdrop-blur-sm">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  الكوارث الطبيعية
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(DISASTERS).map(([key, disaster]) => (
                    <motion.button
                      key={key}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => applyDisaster(key)}
                      className={`p-3 rounded-xl ${disaster.color} text-white text-right`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {disaster.icon}
                        <span className="font-bold">{disaster.name}</span>
                      </div>
                      <p className="text-xs opacity-90">{disaster.effect}</p>
                    </motion.button>
                  ))}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="graph">
              <Card className="bg-gray-900/70 border-green-500/30 p-4 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-bold">📈 تغير الأعداد عبر الزمن (s)</h3>
                  <Badge variant="outline" className="text-xs text-emerald-300 border-emerald-400">
                    {chartData.length} نقطة
                  </Badge>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="time" stroke="#9CA3AF" unit="s" />
                      <YAxis stroke="#9CA3AF" allowDecimals={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none' }} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="نباتات"
                        stroke="#22C55E"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="آكلات_العشب"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="آكلات_اللحوم"
                        stroke="#EF4444"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="طيور"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="مائيات"
                        stroke="#06B6D4"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="محللات"
                        stroke="#A855F7"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="add">
              <Card className="bg-gray-900/70 border-blue-500/30 p-4 backdrop-blur-sm">
                <h3 className="text-white font-bold mb-4">➕ إضافة كائنات</h3>
                <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
                  {Object.entries(ORGANISM_TYPES).map(([type, config]) => (
                    <motion.button
                      key={type}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => addOrganism(type)}
                      className="p-3 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors"
                    >
                      <div className="text-2xl mb-1">{config.icon}</div>
                      <p className="text-white text-xs">{config.name}</p>
                    </motion.button>
                  ))}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="quiz">
              <QuizSection
                questions={ECOSYSTEM_QUIZ_QUESTIONS}
                title={`اختبار الفهم (${ECOSYSTEM_QUIZ_QUESTIONS.length} سؤالاً)`}
                roundSize={5}
              />
            </TabsContent>
          </Tabs>

          {/* Live AI Lab CoPilot & Challenge Engine */}
          <div className="mt-4 space-y-4">
            <LiveAILabCoPilot
              simName="النظام البيئي والديناميكا السكانية"
              currentParameters={{
                البيئة: ENVIRONMENTS[environment].name,
                'إجمالي الكائنات': `${organisms.length}`,
                المنتجات: `${categories['نباتات'].count}`,
                'آكلات العشب': `${categories['آكلات العشب'].count}`,
                المفترسات: `${categories['آكلات اللحوم'].count}`,
                'شدة الإضاءة': `${sunlight}%`,
                'السعة التحملية K': `${carryingCapacity}`,
              }}
              subject="biology"
              liveHint={
                organisms.length < 5
                  ? 'تحذير: النظام البيئي مهدد بالانهيار بسبب ندرة الكائنات! أضف نباتات لإعادة بناء قاعدة الهرم.'
                  : categories['نباتات'].count < categories['آكلات العشب'].count
                  ? 'الرعي الجائر: عدد آكلات الأعشاب يتجاوز الغطاء النباتي المتاح!'
                  : 'النظام في حالة اتزان بيئي مستقر وتدفق طاقة سليم عبر السلسلة الغذائية.'
              }
            />

            <LabChallengeEngine
              challenges={ECO_CHALLENGES}
              currentParams={{
                organismCount: organisms.length,
                producers: categories['نباتات'].count,
                herbivores: categories['آكلات العشب'].count,
                carnivores: categories['آكلات اللحوم'].count,
                aquatic: categories['مائيات'].count,
                categoryCount: Object.values(categories).filter((c) => c.count > 0).length,
              }}
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default EcosystemSimulation;
