import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Globe, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle, 
  Activity, BookOpen, Timer, Eye, Maximize2, Minimize2, 
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare, BarChart3,
  Trophy, ChevronLeft, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import BlackHoleChamber3D, { BlackHolePreset } from '@/components/astronomy/BlackHoleChamber3D';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';

const PRESETS: BlackHolePreset[] = [
  { id: 'cygnus-x1', nameAr: 'الدجاجة X-1 (نجمي)', nameEn: 'Cygnus X-1', solarMasses: 21.2, typeAr: 'ثقب أسود نجمي', description: 'أول ثقب أسود تم تأكيد وجوده رصدياً في مجرتنا', color: '#38bdf8' },
  { id: 'sagittarius-a', nameAr: 'الرامي A* (مركز المجرة)', nameEn: 'Sagittarius A*', solarMasses: 4.15e6, typeAr: 'فائق الكتلة (SMBH)', description: 'الثقب الأسود الهائل في مركز مجرة درب التبانة', color: '#fbbf24' },
  { id: 'm87', nameAr: 'مسييه 87* (M87*)', nameEn: 'M87*', solarMasses: 6.5e9, typeAr: 'عملاق فائق الكتلة', description: 'أول ثقب أسود التقط له تلسكوب أفق الحدث EHT صورة مباشرة', color: '#f97316' },
];

const G = 6.67430e-11;
const C = 299792458;
const SOLAR_MASS_KG = 1.989e30;

const blackHoleChallenges: Challenge[] = [
  {
    id: 'isco_stabilization',
    title: 'مدار الاستقرار الدائري الأخير (ISCO Orbit)',
    description: 'وجّه المسبار ليستقر عند أضيق مدار دائري مستقر ممكن (r ≈ 3.00 rs ± 0.2) واثبت 3 ثوانٍ.',
    targetMetric: 'المسافة r',
    targetValue: 3.0,
    unit: 'rs',
    holdDuration: 3,
    check: (m) => Math.abs((m.probeDistance ?? 0) - 3.0) <= 0.25,
  },
  {
    id: 'photon_sphere',
    title: 'كرة مسار الفوتونات (Photon Sphere)',
    description: 'اقترب بالمسبار من مدار الفوتونات (r ≈ 1.50 rs ± 0.15) حيث تحني الجاذبية الضوء في دوائر مغلقة.',
    targetMetric: 'المسافة r',
    targetValue: 1.5,
    unit: 'rs',
    holdDuration: 3,
    check: (m) => Math.abs((m.probeDistance ?? 0) - 1.5) <= 0.15,
  },
  {
    id: 'horizon_freeze',
    title: 'تجميد الزمن عند أفق الحدث',
    description: 'انحدر بالمسبار إلى الحافة الفائقة (r ≤ 1.15 rs) لتشهد تباطؤ الزمن الخاص بالمسبار إلى أقل من 36% نسبة للأرض.',
    targetMetric: 'سريان الزمن',
    targetValue: 36,
    unit: '%',
    holdDuration: 3,
    check: (m) => (m.probeDistance ?? 0) <= 1.15,
  },
];

interface BlackHoleQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const BLACK_HOLE_QUIZ_BANK: BlackHoleQuizQuestion[] = [
  {
    id: 1,
    topic: 'تشكّل الثقوب السوداء',
    question: 'كيف يتشكّل الثقب الأسود النجمي عادةً في نهاية دورة حياة نجم فائق الكتلة؟',
    options: [
      'عند نفاد الوقود النووي للنجم، ينهار لُبّه تحت تأثير جاذبيته الهائلة مكوناً منطقة ذات كثافة وجاذبية فائقة لا يفلت منها حتى الضوء.',
      'عندما يبرد النجم تدريجياً ويتحول إلى كوكب صخري مظلم لا يعكس الضوء.',
      'نتيجة تصادم كوكبين غازيين صغيرين في النظام الشمسي.',
      'بسبب توقف النجم عن الدوران حول محوره مع بقاء حجمه ثابتاً.',
    ],
    correctAnswer: 0,
    explanation:
      'عندما ينفد الوقود النووي في لُب نجم ضخم الكتلة، يختفي الضغط الحراري المقاوم للجاذبية، فينهار اللُب على نفسه بعنف في انفجار مستعر أعظم (Supernova) ليتكوّن ثقب أسود نجمي إذا تجاوزت كتلة اللُب الحد الحرج.',
  },
  {
    id: 2,
    topic: 'أفق الحدث (Event Horizon)',
    question: 'ما المعنى العلمي الدقيق لـ «أفق الحدث» (Event Horizon) المحيط بالثقب الأسود؟',
    options: [
      'سطح صلب شديد الحرارة يحيط بالثقب الأسود ويمكن الهبوط عليه.',
      'الحد الكروي الذي تصبح عنده سرعة الإفلات مساوية لسرعة الضوء، فلا يستطيع أي جسم أو إشعاع جاوزه العودة إلى الخارج.',
      'أبعد مسافة تصل إليها جاذبية الثقب الأسود وتنعدم بعدها تماماً.',
      'طبقة من الغبار الكوني تحجب رؤية النجوم القريبة فقط.',
    ],
    correctAnswer: 1,
    explanation:
      'أفق الحدث ليس سطحاً مادياً صلباً، بل هو حد زمكاني عند نصف قطر شفارتزشيلد (r = rs) تصبح عنده سرعة الإفلات مساوية لسرعة الضوء (c)، مما يجعل العودة من داخله مستحيلة فيزيائياً.',
  },
  {
    id: 3,
    topic: 'تمدد الزمن الثقالي',
    question: 'ماذا يلاحظ راصد يقف بعيداً على الأرض عند مراقبة ساعة مسبار يقترب تدريجياً من أفق حدث ثقب أسود؟',
    options: [
      'تدق ساعة المسبار أسرع بكثير وتسبق ساعة الأرض.',
      'تتباطأ ساعة المسبار تدريجياً وتبدو وكأنها تجمدت تماماً عند ملامسة أفق الحدث مع انزياح ضوئها نحو الأحمر.',
      'لا يتغير معدل سريان الزمن لأن الزمن مطلق في جميع أنحاء الكون.',
      'تعود عقارب ساعة المسبار للوراء ويسافر المسبار إلى الماضي.',
    ],
    correctAnswer: 1,
    explanation:
      'وفقاً لعلاقة تمدد الزمن الثقالي dτ = dt · √(1 - rs/r)، كلما اقترب r من rs يؤول معدل الزمن الذاتي إلى الصفر بالنسبة للراصد البعيد، فيبدو المسبار وكأنه يتجمد عند أفق الحدث بينما تخفت إشاراته بسبب الإزاحة الثقالية نحو الأحمر.',
  },
  {
    id: 4,
    topic: 'الجاذبية وانحناء الزمكان',
    question: 'كيف تفسر نظرية النسبية العامة لأينشتاين الجاذبية الشديدة حول الثقوب السوداء؟',
    options: [
      'كقوة مغناطيسية هائلة ناتجة عن الشحنة الكهربائية للثقب الأسود فقط.',
      'كانحناء وتشوه بالغ الشدة في نسيج الزمكان تسببه الكتلة المركّزة، فتتبع الأجسام والضوء مسارات منحنية فيه.',
      'كضغط هوائي كوني يدفع الأجسام نحو مركز المجرة.',
      'كقوة احتكاك بين النجوم والغاز المحيط بها.',
    ],
    correctAnswer: 1,
    explanation:
      'في النسبية العامة، الجاذبية ليست مجرد قوة جذب تقليدية عن بُعد، بل هي تعبير عن انحناء نسيج الزمكان بفعل الكتلة والطاقة؛ وكلما زادت الكتلة المركّزة اشتد انحناء الزمكان حولها.',
  },
  {
    id: 5,
    topic: 'تأثير الكتلة في نصف قطر شفارتزشيلد',
    question: 'حسب معادلة نصف قطر شفارتزشيلد (rs = 2GM / c²)، ماذا يحدث لنصف قطر أفق الحدث إذا تضاعفت كتلة ثقب أسود غير دوّار إلى الضعف؟',
    options: [
      'ينخفض نصف قطر أفق الحدث إلى النصف.',
      'يبقى نصف قطر أفق الحدث ثابتاً لأنه يعتمد على سرعة الضوء فقط.',
      'يتضاعف نصف قطر أفق الحدث إلى الضعف أيضاً لأن العلاقة طردية خطية مع الكتلة.',
      'يزداد نصف قطر أفق الحدث بمقدار أربعة أضعاف.',
    ],
    correctAnswer: 2,
    explanation:
      'بما أن G و c ثوابت فيزيائية، فإن نصف قطر شفارتزشيلد rs = 2GM / c² يتناسب طردياً وخطياً مع كتلة الثقب الأسود M؛ فمضاعفة الكتلة تضاعف نصف قطر أفق الحدث تماماً.',
  },
  {
    id: 6,
    topic: 'مقارنة الزمن قرب الثقب الأسود وبعيداً عنه',
    question: 'إذا بقي مسبار فضائي عند مسافة r = 1.25 rs من ثقب أسود بينما بقي راصد آخر بعيداً جداً، كيف يُقارن مرور الزمن بينهما؟',
    options: [
      'يمر الزمن على المسبار القريب أبطأ مقارنة بالراصد البعيد (بنحو 44.7% من معدل ساعة الراصد البعيد).',
      'يمر الزمن على المسبار القريب أسرع من الراصد البعيد.',
      'يمر الزمن بالمعدل نفسه تماماً في الموقعين.',
      'يتوقف الزمن لدى الراصد البعيد بينما يستمر طبيعياً عند المسبار.',
    ],
    correctAnswer: 0,
    explanation:
      'كلما كان الجسم أعمق في بئر الجاذبية (أقرب إلى الثقب الأسود)، تباطأ زمنه مقارنة بمراقب بعيد؛ فعند r = 1.25 rs يكون عامل التمدد √(1 - 1/1.25) = √0.2 ≈ 0.447، أي نحو 44.7% من سرعة ساعة الراصد البعيد.',
  },
  {
    id: 7,
    topic: 'الزمن الذاتي للمسبار',
    question: 'ماذا يلاحظ رائد فضاء داخل مركبة تقترب من أفق الحدث عند النظر إلى ساعة يده الخاصة؟',
    options: [
      'يرى ساعة يده تتجمد وتتوقف تماماً قبل وصوله إلى أفق الحدث.',
      'يرى ساعة يده تدق بمعدلها الطبيعي المعتاد بالنسبة له، لأن تمدد الزمن تأثير نسبي يُقاس مقارنة براصد في مجال جاذبية مختلف.',
      'يرى ساعة يده تدور بسرعة مضاعفة عشر مرات.',
      'تتلاشى ساعة يده وتختفي بمجرد دخول مجال الجاذبية.',
    ],
    correctAnswer: 1,
    explanation:
      'الزمن الذاتي (Proper Time) لأي راصد يسير دائماً بشكل طبيعي تماماً في إطاره المرجعي المحلي؛ وإنما يظهر التباطؤ والاختلاف عند مقارنة ساعته بساعة راصد آخر في مجال جاذبية أضعف بعيداً عن الثقب الأسود.',
  },
  {
    id: 8,
    topic: 'قوى المد الثقالي (Spaghettification)',
    question: 'ما السبب الفيزيائي وراء ظاهرة «التأثير المعكروني» (Spaghettification) التي تمزق الأجسام القريبة من الثقب الأسود؟',
    options: [
      'التفاوت الهائل في شدة الجاذبية بين الطرف الأقرب للثقب الأسود والطرف الأبعد من الجسم نفسه (قوى المد الثقالي).',
      'انخفاض درجة الحرارة الشديد في الفضاء الخارجي.',
      'تصادم الجسم بسطح الثقب الأسود الصلب.',
      'انعدام الجاذبية تماماً بالقرب من أفق الحدث.',
    ],
    correctAnswer: 0,
    explanation:
      'بالقرب من الثقوب السوداء يزداد التدرج الثقالي بشدة كبيرة لدرجة أن الجاذبية على الطرف الأقرب من الجسم تفوق بكثير الجاذبية على الطرف الأبعد، مما يؤدي إلى تمديده طولياً وضغطه عرضياً.',
  },
  {
    id: 9,
    topic: 'كرة الفوتونات (Photon Sphere)',
    question: 'ما الظاهرة المميزة التي تحدث للضوء عند مسافة r = 1.5 rs حول ثقب أسود غير دوّار (كرة الفوتونات)؟',
    options: [
      'ينعكس الضوء تماماً كالمرآة ويعود نحو مصدره مباشرة.',
      'تُجبر الجاذبية الشديدة الفوتونات على الدوران في مدارات دائرية مغلقة غير مستقرة حول الثقب الأسود.',
      'تتوقف سرعة الضوء تماماً وتصبح صفراً.',
      'يتحول الضوء إلى مادة صلبة مستقرة في المدار.',
    ],
    correctAnswer: 1,
    explanation:
      'عند المسافة r = 1.5 rs (كرة الفوتونات)، يكون انحناء الزمكان شديداً بما يكفي لجعل مسار الضوء ينحني في دائرة كاملة حول الثقب الأسود، وهو مدار غير مستقر أي أن أدنى اضطراب يُسقط الفوتون للداخل أو يُفلته للخارج.',
  },
  {
    id: 10,
    topic: 'مدار الاستقرار الدائري الأخير (ISCO)',
    question: 'ما أهمية المسافة r = 3.0 rs بالنسبة لحركة المسبار أو المادة حول ثقب أسود شفارتزشيلد غير دوّار؟',
    options: [
      'هي أبعد مسافة يمكن أن توجد فيها الكواكب والنجوم.',
      'هي أضيق مدار دائري مستقر ممكن (ISCO)، وأي جسم يدور أقرب منها دون دفع صاروخي سيسقط لولبياً نحو الثقب الأسود.',
      'هي النقطة التي تتعادل عندها جاذبية الثقب الأسود مع جاذبية الأرض.',
      'هي المسافة التي يتوقف عندها تمدد الزمن الثقالي تماماً.',
    ],
    correctAnswer: 1,
    explanation:
      'يُعرف r = 3 rs بمدار الاستقرار الدائري الأخير (Innermost Stable Circular Orbit - ISCO)؛ فخارج هذه المسافة يمكن للمادة الدوران باستقرار، أما داخلها فتصبح المدارات الدائرية غير مستقرة وتسقط المادة نحو أفق الحدث.',
  },
  {
    id: 11,
    topic: 'الإزاحة الثقالية نحو الأحمر',
    question: 'لماذا تبدو الإشارات الضوئية واللاسلكية القادمة من مسبار يقترب من أفق الحدث أكثر احمراراً وخفوتاً بالنسبة للراصد البعيد؟',
    options: [
      'لأن الفوتونات تفقد طاقة أثناء تسلقها بئر الجاذبية العميق للثقب الأسود، فيقل ترددها ويزداد طولها الموجي.',
      'لأن المسبار يغير لون مصابيحه تلقائياً إلى الأحمر عند الاقتراب.',
      'لأن سرعة الضوء تنخفض إلى النصف أثناء خروجه من الثقب الأسود.',
      'لأن الغبار الفضائي يمتص اللون الأحمر ويترك الألوان الأخرى.',
    ],
    correctAnswer: 0,
    explanation:
      'تبقى سرعة الضوء ثابتة (c)، لكن الفوتونات الخارجة من مجال جاذبية شديد تفقد جزءاً من طاقتها، فينخفض ترددها ويزداد طولها الموجي نحو الطرف الأحمر من الطيف، وتُعرف هذه الظاهرة بالإزاحة الثقالية نحو الأحمر.',
  },
  {
    id: 12,
    topic: 'أنواع الثقوب السوداء',
    question: 'أي من الثقوب السوداء التالية يُعد ثقباً أسود فائق الكتلة (Supermassive Black Hole) ويقع في مركز مجرتنا درب التبانة؟',
    options: [
      'الدجاجة X-1 (Cygnus X-1) بكتلة تقارب 21 كتلة شمسية.',
      'الرامي A* (Sagittarius A*) بكتلة تفوق 4 ملايين كتلة شمسية.',
      'مسييه 87* (M87*) الذي يقع في مركز مجرة إهليلجية عملاقة أخرى.',
      'نجم الشعرى اليمانية (Sirius).',
    ],
    correctAnswer: 1,
    explanation:
      'يقع الثقب الأسود فائق الكتلة «الرامي A*» (Sagittarius A*) في مركز مجرة درب التبانة بكتلة تقارب 4.15 مليون كتلة شمسية، بينما يُعد «الدجاجة X-1» ثقباً أسود نجمياً، ويقع «M87*» في مجرة مسييه 87 البعيدة.',
  },
];

const QUESTIONS_PER_ROUND = 3;
const OPTION_LABELS = ['أ', 'ب', 'ج', 'د'];

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const shuffleQuestionOptions = (q: BlackHoleQuizQuestion): BlackHoleQuizQuestion => {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((o) => o.text),
    correctAnswer: shuffled.findIndex((o) => o.isCorrect),
  };
};

const pickNextQuizRound = (seenIds: number[], lastRoundIds: number[]) => {
  const unseen = BLACK_HOLE_QUIZ_BANK.filter((q) => !seenIds.includes(q.id));

  if (unseen.length >= QUESTIONS_PER_ROUND) {
    const picked = shuffleArray(unseen).slice(0, QUESTIONS_PER_ROUND).map(shuffleQuestionOptions);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }

  // Remaining unseen + fresh pool excluding the immediately preceding round so questions never repeat back-to-back
  const freshPool = shuffleArray(
    BLACK_HOLE_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id)),
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return {
    questions: combined,
    nextSeenIds: combined.map((q) => q.id),
  };
};

export default function BlackHoleSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [selectedPreset, setSelectedPreset] = useState<BlackHolePreset>(PRESETS[1]);
  const [probeDistanceMultiplier, setProbeDistanceMultiplier] = useState<number>(3.0);
  const [isFalling, setIsFalling] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Relative Clocks
  const [coordinateTimeSec, setCoordinateTimeSec] = useState<number>(0);
  const [probeProperTimeSec, setProbeProperTimeSec] = useState<number>(0);

  // Quiz state (multi-round question bank with unseen-first rotation)
  const [quizRound, setQuizRound] = useState<{
    questions: BlackHoleQuizQuestion[];
    seenIds: number[];
    roundNumber: number;
  }>(() => {
    const initial = pickNextQuizRound([], []);
    return {
      questions: initial.questions,
      seenIds: initial.nextSeenIds,
      roundNumber: 1,
    };
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [isQuizComplete, setIsQuizComplete] = useState<boolean>(false);
  const [freshRoundNotice, setFreshRoundNotice] = useState<boolean>(false);

  // Physics Calculations
  const massKg = selectedPreset.solarMasses * SOLAR_MASS_KG;
  const schwarzschildRadiusM = (2 * G * massKg) / (C * C);
  const schwarzschildRadiusKm = +(schwarzschildRadiusM / 1000).toFixed(2);

  const currentRadiusM = probeDistanceMultiplier * schwarzschildRadiusM;
  const currentRadiusKm = +(currentRadiusM / 1000).toFixed(2);

  const timeDilationFactor = useMemo(() => {
    if (probeDistanceMultiplier <= 1.0001) return 0.00001;
    return Math.sqrt(1 - 1 / probeDistanceMultiplier);
  }, [probeDistanceMultiplier]);

  const gravitationalRedshift = useMemo(() => {
    if (probeDistanceMultiplier <= 1.0001) return 9999;
    return +( (1 / timeDilationFactor) - 1 ).toFixed(3);
  }, [probeDistanceMultiplier, timeDilationFactor]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCoordinateTimeSec((t) => t + 0.1);
      setProbeProperTimeSec((tau) => tau + 0.1 * timeDilationFactor);

      if (isFalling) {
        setProbeDistanceMultiplier((r) => {
          if (r <= 1.01) {
            setIsFalling(false);
            return 1.01;
          }
          const dr = 0.03 * Math.sqrt(Math.max(0.01, 1 - 1 / r));
          return Math.max(1.01, r - dr);
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, isFalling, timeDilationFactor]);

  const setCameraView = (view: 'default' | 'top' | 'event_horizon' | 'accretion_disk') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 4.5, 9.0);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 11.0, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'event_horizon') {
      controls.object.position.set(0, 0.5, 2.8);
      controls.target.set(0, 0, 0);
    } else if (view === 'accretion_disk') {
      controls.object.position.set(5.5, 2.5, 5.5);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playLaserPulse(400);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportTelemetryCSV = () => {
    const headers = 'Preset,Mass(M_sun),SchwarzschildRadius(km),ProbeDistance(rs),ProbeDistance(km),ProperTimeRate,Redshift,CoordinateTime(s),ProbeProperTime(s)\n';
    const row = `${selectedPreset.nameEn},${selectedPreset.solarMasses},${schwarzschildRadiusKm},${probeDistanceMultiplier.toFixed(3)},${currentRadiusKm},${(timeDilationFactor * 100).toFixed(2)}%,${gravitationalRedshift},${coordinateTimeSec.toFixed(1)},${probeProperTimeSec.toFixed(1)}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `black_hole_${selectedPreset.id}_telemetry.csv`;
    link.click();
    labSound.playSuccessChime();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleReset = () => {
    setProbeDistanceMultiplier(3.0);
    setIsFalling(false);
    setCoordinateTimeSec(0);
    setProbeProperTimeSec(0);
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const currentQuestion = quizRound.questions[currentQuestionIndex];

  const handleQuizSubmit = (selected: number) => {
    if (quizSubmitted || !currentQuestion) return;
    setQuizAnswer(selected);
    setQuizSubmitted(true);
    setFreshRoundNotice(false);
    if (selected === currentQuestion.correctAnswer) {
      setQuizScore((prev) => prev + 1);
      labSound.playSuccessChime();
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.65 } });
    } else {
      labSound.playLaserPulse(260);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizRound.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setQuizAnswer(null);
      setQuizSubmitted(false);
      setFreshRoundNotice(false);
      labSound.playLaserPulse(520);
    } else {
      setIsQuizComplete(true);
      if (quizScore >= Math.ceil(quizRound.questions.length * 0.75)) {
        labSound.playSuccessChime();
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      }
    }
  };

  const handleResetQuestions = () => {
    const lastRoundIds = quizRound.questions.map((q) => q.id);
    const next = pickNextQuizRound(quizRound.seenIds, lastRoundIds);
    setQuizRound((prev) => ({
      questions: next.questions,
      seenIds: next.nextSeenIds,
      roundNumber: prev.roundNumber + 1,
    }));
    setCurrentQuestionIndex(0);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setQuizScore(0);
    setIsQuizComplete(false);
    setFreshRoundNotice(true);
    labSound.playLaserPulse(720);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir="rtl">
      <StarField />
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-24 pb-16 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <Button
              variant="ghost"
              onClick={() => navigate('/experiments')}
              className="text-slate-400 hover:text-white mb-2 p-0 h-auto font-normal flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 ml-1" />
              العودة إلى مختبر التجارب العلمية
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-purple-600 via-indigo-600 to-black rounded-2xl shadow-lg shadow-purple-500/20 border border-purple-500/30">
                <Globe className="w-8 h-8 text-purple-200" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-purple-300 via-pink-200 to-amber-200 bg-clip-text text-transparent">
                  الثقوب السوداء وتمدد الزمن الثقالي ثلاثية الأبعاد (3D Pro)
                </h1>
                <p className="text-sm text-slate-400">
                  استكشاف متريّة شفارتزشيلد، أفق الحدث، وتجمد ساعات المسبار عند حافة الزمكان
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportTelemetryCSV}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              تصدير التيليمترية (CSV)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              {isPlaying ? <Pause className="w-4 h-4 ml-1 text-amber-400" /> : <Play className="w-4 h-4 ml-1 text-emerald-400" />}
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              <RotateCcw className="w-4 h-4 ml-1 text-sky-400" />
              إعادة الضبط
            </Button>
          </div>
        </div>

        {/* Live Relativistic Telemetry */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">نصف قطر شفارتزشيلد (rs)</span>
              <p className="text-lg font-bold text-amber-400 font-mono">{schwarzschildRadiusKm.toLocaleString()} km</p>
              <span className="text-[10px] text-slate-500">أفق الحدث المباشر</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">مسافة المسبار الحالية (r)</span>
              <p className="text-lg font-bold text-sky-400 font-mono">{probeDistanceMultiplier.toFixed(2)} rs</p>
              <span className="text-[10px] text-slate-500">{currentRadiusKm.toLocaleString()} km</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">معدل سريان زمن المسبار</span>
              <p className="text-lg font-bold text-purple-400 font-mono">{(timeDilationFactor * 100).toFixed(1)}%</p>
              <span className="text-[10px] text-slate-500">نسبة إلى راصد بعيد</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">الإزاحة نحو الأحمر (Redshift)</span>
              <p className="text-lg font-bold text-rose-400 font-mono">+{gravitationalRedshift}</p>
              <span className="text-[10px] text-slate-500">خفوت الإشارات اللاسلكية</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">ساعة الراصد البعيد (t)</span>
              <p className="text-lg font-bold text-emerald-400 font-mono">{coordinateTimeSec.toFixed(1)} s</p>
              <span className="text-[10px] text-slate-500">زمن الإحداثيات الكوني</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">ساعة المسبار الخاصة (τ)</span>
              <p className="text-lg font-bold text-cyan-400 font-mono">{probeProperTimeSec.toFixed(1)} s</p>
              <span className="text-[10px] text-slate-500">الزمن الذاتي الحقيقي</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="flex items-center gap-2 data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-300">
              <Activity className="w-4 h-4" />
              أفق الحدث والمسبار ثلاثي الأبعاد (3D Space)
            </TabsTrigger>
            <TabsTrigger value="challenges" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Target className="w-4 h-4" />
              تحديات النسبية العامة
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center gap-2 data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
              <BookOpen className="w-4 h-4" />
              النسبية العامة ومتريّة شفارتزشيلد
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Award className="w-4 h-4" />
              اختبار الفهم
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas + HUD */}
              <div className="lg:col-span-2 space-y-3" ref={containerRef}>
                <Card className="bg-slate-900/90 border-slate-800 overflow-hidden shadow-2xl relative">
                  <CardHeader className="py-3 px-4 bg-slate-900/60 border-b border-slate-800/80 flex flex-row items-center justify-between">
                    <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-200">
                      <Eye className="w-4 h-4 text-purple-400" />
                      محاكاة الثقب الأسود وقرص التراكم ثلاثية الأبعاد (3D Scene)
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-purple-500/50 text-purple-300 bg-purple-500/10">
                        {selectedPreset.nameAr}
                      </Badge>
                      <button
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
                        title="ملء الشاشة"
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 h-[520px] bg-slate-950 relative">
                    <Canvas camera={{ position: [0, 4.5, 9.0], fov: 45 }}>
                      <ambientLight intensity={0.4} />
                      <pointLight position={[10, 10, 10]} intensity={1.5} color="#ffffff" />
                      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#38bdf8" />
                      <BlackHoleChamber3D
                        probeDistanceMultiplier={probeDistanceMultiplier}
                        isPlaying={isPlaying}
                        selectedPreset={selectedPreset}
                        timeDilationFactor={timeDilationFactor}
                      />
                      <OrbitControls
                        ref={controlsRef}
                        enablePan={true}
                        enableZoom={true}
                        minDistance={3.5}
                        maxDistance={18}
                      />
                    </Canvas>

                    {/* CyberLab HUD */}
                    <div className="absolute top-3 left-3 pointer-events-none">
                      <CyberLabHUD
                        metrics={[
                          { label: 'سريان زمن المسبار', value: `${(timeDilationFactor * 100).toFixed(1)}%`, color: '#c084fc' },
                          { label: 'المسافة r/rs', value: probeDistanceMultiplier.toFixed(2), color: '#38bdf8' },
                          { label: 'الانزياح الأحمر z', value: `+${gravitationalRedshift}`, color: '#f43f5e' },
                          { label: 'نصف قطر أفق الحدث', value: `${schwarzschildRadiusKm} km`, color: '#f59e0b' },
                        ]}
                        status={probeDistanceMultiplier <= 1.15 ? 'ERROR' : isPlaying ? 'ACTIVE' : 'IDLE'}
                        waveformData={[
                          timeDilationFactor * 40,
                          (probeDistanceMultiplier * 10) % 35,
                          gravitationalRedshift % 30,
                          20,
                        ]}
                      />
                    </div>

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px] z-10">
                      <button
                        onClick={() => setCameraView('default')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المنظور العام
                      </button>
                      <button
                        onClick={() => setCameraView('event_horizon')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        أفق الحدث
                      </button>
                      <button
                        onClick={() => setCameraView('accretion_disk')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        قرص التراكم
                      </button>
                      <button
                        onClick={() => setCameraView('top')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        علوي
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                  <CardHeader className="py-3 px-4 border-b border-slate-800">
                    <CardTitle className="text-base font-bold text-slate-200 flex items-center gap-2">
                      <Timer className="w-4 h-4 text-purple-400" />
                      التحكم بالمسبار والثقب الأسود
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Preset Selector */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">اختر الثقب الأسود</label>
                      <div className="space-y-1.5">
                        {PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            onClick={() => {
                              setSelectedPreset(preset);
                              labSound.playLaserPulse(350);
                            }}
                            className={`w-full p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedPreset.id === preset.id
                                ? 'bg-purple-500/20 border-purple-500 text-purple-300 shadow-lg shadow-purple-500/10'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800'
                            }`}
                          >
                            <div className="font-bold text-slate-200">{preset.nameAr}</div>
                            <div className="text-[10px] opacity-75">{preset.typeAr} • {preset.solarMasses.toLocaleString()} M☉</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Radial Distance Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">مسافة المسبار (مضاعفات أفق الحدث)</label>
                        <span className="text-xs font-mono text-purple-400 font-bold">{probeDistanceMultiplier.toFixed(2)} rs</span>
                      </div>
                      <Slider
                        value={[probeDistanceMultiplier]}
                        min={1.01}
                        max={6.0}
                        step={0.01}
                        onValueChange={(val) => {
                          setProbeDistanceMultiplier(val[0]);
                          setIsFalling(false);
                        }}
                        className="py-1"
                      />
                    </div>

                    {/* Fall Button */}
                    <Button
                      onClick={() => setIsFalling(!isFalling)}
                      variant={isFalling ? 'destructive' : 'default'}
                      className="w-full text-xs"
                    >
                      {isFalling ? 'إلغاء السقوط الحر' : 'بدء السقوط الحر نحو أفق الحدث (Free Fall)'}
                    </Button>
                  </CardContent>
                </Card>

                {/* AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="الثقوب السوداء والنسبية العامة"
                  currentMetrics={{
                    blackHole: selectedPreset.nameEn,
                    massSolar: selectedPreset.solarMasses,
                    schwarzschildRadiusKm: schwarzschildRadiusKm,
                    probeDistanceRs: Number(probeDistanceMultiplier.toFixed(2)),
                    timeDilationPct: Number((timeDilationFactor * 100).toFixed(1)),
                    redshift: gravitationalRedshift,
                  }}
                  hint={
                    probeDistanceMultiplier <= 1.15
                      ? 'تحذير: المسبار عند حافة أفق الحدث! تجمد الزمن تقريباً بالنسبة للراصد الخارجي، وقوى المد الثقالية تمزق الأجسام (التأثير المعكروني Spaghettification).'
                      : probeDistanceMultiplier <= 1.6
                      ? 'المسبار داخل كرة الفوتونات (r = 1.5 rs): الضوء نفسه يدور في مدارات دائرية، ولا يمكن لأي جسم البقاء في مدار مستقر دون دفع صاروخي مستمر.'
                      : `عامل تمدد الزمن: dt/dτ = √(1 - rs/r). ساعة المسبار تدق بمعدل ${(timeDilationFactor * 100).toFixed(1)}% من سرعة ساعة الراصد البعيد.`
                  }
                />
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Challenges Engine */}
          <TabsContent value="challenges" className="space-y-4">
            <LabChallengeEngine
              challenges={blackHoleChallenges}
              currentMetrics={{
                probeDistance: probeDistanceMultiplier,
                timeDilationFactor: timeDilationFactor,
                presetId: selectedPreset.id,
              }}
            />
          </TabsContent>

          {/* TAB 3: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-purple-300">النسبية العامة وهندسة الزمكان المشوهة</h3>
              <p>
                وفقاً لنظرية النسبية العامة لأينشتاين (1915)، الثقب الأسود ليس مجرد جرم ذي جاذبية عالية، بل هو انحناء لا نهائي في نسيج الزمكان (Spacetime Curvature).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">1. نصف قطر شفارتزشيلد (Schwarzschild Radius)</h4>
                  <p className="text-sm font-mono text-purple-300">rs = 2GM / c²</p>
                  <p className="text-xs text-slate-400">
                    نصف القطر الحرج الذي إذا ضُغطت فيه كتلة الجرم M، تصبح سرعة الإفلات مساوية لسرعة الضوء تماماً، مشكلاً أفق الحدث (Event Horizon).
                  </p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">2. تمدد الزمن الثقالي (Gravitational Time Dilation)</h4>
                  <p className="text-sm font-mono text-purple-300">dτ = dt · √(1 - rs / r)</p>
                  <p className="text-xs text-slate-400">
                    كلما اقترب المسبار من أفق الحدث (r → rs)، يقترب الزمن الذاتي dτ من الصفر بالنسبة لراصد بعيد، فيبدو المسبار وكأنه تجمد للأبد عند الأفق.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-6">
              {/* Quiz Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 shrink-0">
                    <HelpCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-emerald-300">
                        اختبار الفهم – فيزياء الثقوب السوداء وتمدد الزمن الثقالي
                      </h3>
                      <Badge variant="outline" className="border-purple-500/40 text-purple-300 bg-purple-500/10 text-[11px] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      بنك أسئلة متنوع ({BLACK_HOLE_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="border-slate-700 text-slate-300 bg-slate-800/60 text-xs">
                    السؤال {Math.min(currentQuestionIndex + 1, quizRound.questions.length)} من {quizRound.questions.length}
                  </Badge>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-500/30 bg-emerald-500/10 text-xs">
                    النقاط: {quizScore} / {quizRound.questions.length}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetQuestions}
                    className="border-slate-700 bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                    إعادة الأسئلة
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>تقدم الجولة الحالية</span>
                  <span>
                    تم استكشاف {quizRound.seenIds.length} من {BLACK_HOLE_QUIZ_BANK.length} سؤالاً في البنك
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-l from-emerald-400 to-purple-500"
                    initial={false}
                    animate={{
                      width: `${
                        isQuizComplete
                          ? 100
                          : ((currentQuestionIndex + (quizSubmitted ? 1 : 0)) / quizRound.questions.length) * 100
                      }%`,
                    }}
                    transition={{ duration: 0.35 }}
                  />
                </div>
              </div>

              {freshRoundNotice && !isQuizComplete && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>تم تحميل مجموعة جديدة ومختلفة من الأسئلة للجولة {quizRound.roundNumber}!</span>
                </div>
              )}

              <AnimatePresence mode="wait">
                {!isQuizComplete && currentQuestion ? (
                  <motion.div
                    key={`${quizRound.roundNumber}-${currentQuestion.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="p-5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Badge variant="outline" className="border-purple-500/40 text-purple-300 bg-purple-500/10 text-[11px]">
                        {currentQuestion.topic}
                      </Badge>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Q#{currentQuestion.id}
                      </span>
                    </div>

                    <p className="font-semibold text-slate-100 text-base leading-relaxed">
                      {currentQuestion.question}
                    </p>

                    <div className="space-y-2.5">
                      {currentQuestion.options.map((option, idx) => {
                        const isSelected = quizAnswer === idx;
                        const isCorrect = idx === currentQuestion.correctAnswer;

                        return (
                          <button
                            key={idx}
                            disabled={quizSubmitted}
                            onClick={() => handleQuizSubmit(idx)}
                            className={`w-full text-right p-3.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${
                              quizSubmitted
                                ? isCorrect
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-md shadow-emerald-500/10'
                                  : isSelected
                                  ? 'bg-red-500/20 border-red-500 text-red-300'
                                  : 'bg-slate-900/60 border-slate-800/70 text-slate-500 opacity-60'
                                : 'bg-slate-900/80 border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-200 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border ${
                                  quizSubmitted
                                    ? isCorrect
                                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                                      : isSelected
                                      ? 'bg-red-500/30 border-red-400 text-red-200'
                                      : 'bg-slate-900 border-slate-800 text-slate-500'
                                    : 'bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {OPTION_LABELS[idx] ?? idx + 1}
                              </span>
                              <span className="flex-1 leading-relaxed">{option}</span>
                            </div>
                            {quizSubmitted && isCorrect && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                            )}
                            {quizSubmitted && isSelected && !isCorrect && (
                              <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="space-y-4 pt-2">
                        <div
                          className={`p-4 rounded-xl text-xs leading-relaxed border ${
                            quizAnswer === currentQuestion.correctAnswer
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : 'bg-red-500/10 text-red-300 border-red-500/30'
                          }`}
                        >
                          <div className="font-bold mb-1.5 flex items-center gap-1.5 text-sm">
                            {quizAnswer === currentQuestion.correctAnswer ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>إجابة صحيحة ورائعة!</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                                <span>إجابة غير صحيحة. التفسير العلمي:</span>
                              </>
                            )}
                          </div>
                          <p className="text-slate-300 leading-relaxed">{currentQuestion.explanation}</p>
                        </div>

                        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                          <Button
                            variant="outline"
                            onClick={handleResetQuestions}
                            className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                            إعادة الأسئلة (مجموعة جديدة)
                          </Button>
                          <Button
                            onClick={handleNextQuestion}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
                          >
                            <span>
                              {currentQuestionIndex < quizRound.questions.length - 1
                                ? 'السؤال التالي'
                                : 'عرض نتيجة الجولة'}
                            </span>
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`summary-${quizRound.roundNumber}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="p-6 bg-slate-950/80 rounded-xl border border-slate-800 text-center space-y-5"
                  >
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/20 to-purple-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-amber-400" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xl font-extrabold text-slate-100">
                        {quizScore === quizRound.questions.length
                          ? 'إتقان كامل لفيزياء الثقوب السوداء وتمدد الزمن الثقالي!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.75)
                          ? 'أداء متميز جداً!'
                          : quizScore >= Math.ceil(quizRound.questions.length * 0.5)
                          ? 'أداء جيد، يمكنك تعزيز فهمك بجولة جديدة!'
                          : 'محاولة جيدة، جرّب جولة جديدة لتثبيت المفاهيم!'}
                      </h4>
                      <p className="text-sm text-slate-300">
                        حصلت على{' '}
                        <span className="font-bold text-emerald-400">
                          {quizScore} من {quizRound.questions.length}
                        </span>{' '}
                        ({Math.round((quizScore / quizRound.questions.length) * 100)}%) في الجولة {quizRound.roundNumber}
                      </p>
                      <p className="text-xs text-slate-400">
                        {quizRound.seenIds.length < BLACK_HOLE_QUIZ_BANK.length
                          ? `لا يزال أمامك ${BLACK_HOLE_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${BLACK_HOLE_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quizScore === quizRound.questions.length
                            ? 'bg-emerald-500'
                            : quizScore >= quizRound.questions.length / 2
                            ? 'bg-amber-500'
                            : 'bg-purple-500'
                        }`}
                        style={{ width: `${(quizScore / quizRound.questions.length) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2 flex justify-center">
                      <Button
                        onClick={handleResetQuestions}
                        className="bg-gradient-to-r from-emerald-600 to-purple-600 hover:from-emerald-500 hover:to-purple-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        إعادة الأسئلة (أسئلة جديدة)
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
