import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Wind, Play, Pause, RotateCcw, Award, 
  Activity, BookOpen, Gauge, Maximize2, Minimize2, 
  Volume2, VolumeX, Download, Target, HelpCircle, CheckCircle2, XCircle,
  Sliders, Compass, Trophy, ChevronLeft, Sparkles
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
import WindTunnelChamber3D, { AirfoilModel } from '@/components/aerodynamics/WindTunnelChamber3D';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';

const AIRFOILS: AirfoilModel[] = [
  { 
    id: 'naca-2412', 
    nameAr: 'جناح طيران عام (NACA 2412)', 
    nameEn: 'NACA 2412', 
    clMax: 1.6, 
    stallAngleDeg: 16, 
    description: 'المقطع التقليدي لطائرات سيسنا والطيران المدني',
    camber: 2,
    thickness: 12
  },
  { 
    id: 'naca-0012', 
    nameAr: 'مقطع متماثل (NACA 0012)', 
    nameEn: 'NACA 0012', 
    clMax: 1.4, 
    stallAngleDeg: 14, 
    description: 'مقطع متماثل تماماً لدفات التوجيه ومراوح المروحيات',
    camber: 0,
    thickness: 12
  },
  { 
    id: 'naca-4415', 
    nameAr: 'جناح عالي الرفع (NACA 4415)', 
    nameEn: 'NACA 4415', 
    clMax: 1.95, 
    stallAngleDeg: 15, 
    description: 'مقطع مقعر عالي الانحناء مخصص لطائرات الشحن الثقيل',
    camber: 4,
    thickness: 15
  },
  { 
    id: 'supercritical', 
    nameAr: 'مقطع فوق حرج (Supercritical)', 
    nameEn: 'Supercritical', 
    clMax: 1.8, 
    stallAngleDeg: 18, 
    description: 'مقطع طائرات الركاب النفاثة للسرعات العالية و Mach > 0.75',
    camber: 1.5,
    thickness: 9
  },
];

const AIR_DENSITY = 1.225;
const WING_AREA_M2 = 1.5;

interface AeroQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const AERO_QUIZ_BANK: AeroQuizQuestion[] = [
  {
    id: 1,
    topic: 'الانهيار الهوائي (Stall)',
    question: 'ماذا يحدث لتدفق الهواء وقوة الرفع عندما تتجاوز زاوية الهجوم (α) زاوية الانهيار الحرجة للجناح؟',
    options: [
      'تتضاعف قوة الرفع وتصل الطائرة إلى أقصى سرعة ممكنة.',
      'ينعدم السحب الهوائي تماماً خلف الجناح.',
      'ينفصل تدفق الهواء عن السطح العلوي للجناح مشكلاً دوامات مضطربة، فتهبط قوة الرفع فجأة ويزداد السحب بشدة.',
      'يتوقف الهواء تماماً عن الحركة أسفل الجناح فقط.',
    ],
    correctAnswer: 2,
    explanation:
      'عند تجاوز زاوية الهجوم الحرجة تعجز الطبقة المتاخمة عن الالتصاق بالسطح العلوي للجناح، فينفصل الجريان وتتكوّن دوامات مضطربة تؤدي إلى هبوط حاد في قوة الرفع وارتفاع كبير في السحب (Stall).',
  },
  {
    id: 2,
    topic: 'مبدأ برنولي وتفاضل الضغط',
    question: 'وفقاً لمبدأ برنولي، كيف يساهم اختلاف سرعة تدفق الهواء حول مقطع الجناح في توليد قوة الرفع إلى الأعلى؟',
    options: [
      'تزداد سرعة الهواء فوق السطح العلوي للجناح فينخفض ضغطه مقارنةً بالضغط الأعلى أسفل الجناح.',
      'تزداد سرعة الهواء أسفل الجناح فينخفض الضغط أسفله ويرفعه للأعلى.',
      'يتساوى الضغط والسرعة تماماً على السطحين العلوي والسفلي.',
      'تقل سرعة الهواء فوق الجناح فيرتفع الضغط فوقه ويدفعه للأعلى.',
    ],
    correctAnswer: 0,
    explanation:
      'بحسب مبدأ برنولي يتناسب الضغط السكوني عكسياً مع مربع سرعة المائع على خط الانسياب؛ لذا يؤدي تسارع الهواء فوق السطح العلوي المحدب إلى انخفاض الضغط فوق الجناح مقارنةً بأسفله، فتتولد محصلة قوة رفع نحو الأعلى.',
  },
  {
    id: 3,
    topic: 'معادلة الرفع وسرعة الرياح',
    question: 'وفقاً لمعادلة الرفع الديناميكي L = ½ · ρ · v² · S · Cl، ماذا يحدث لقوة الرفع (L) إذا تضاعفت سرعة الهواء (أصبحت 2v) مع ثبات كثافة الهواء ومساحة الجناح وزاوية الهجوم؟',
    options: [
      'تتضاعف قوة الرفع إلى الضعف (2L).',
      'تزداد قوة الرفع إلى أربعة أضعاف قيمتها (4L).',
      'تبقى قوة الرفع ثابتة لا تتغير.',
      'تقل قوة الرفع إلى النصف (0.5L).',
    ],
    correctAnswer: 1,
    explanation:
      'تتناسب قوة الرفع طردياً مع مربع سرعة الجريان (v²) عبر الضغط الديناميكي ½ρv²؛ لذلك فإن مضاعفة السرعة (2v) ترفع القوة بمقدار 2² = 4 أضعاف.',
  },
  {
    id: 4,
    topic: 'المقطع المتماثل (NACA 0012)',
    question: 'ما مقدار قوة الرفع النظرية التي يولّدها مقطع جناح متماثل تماماً مثل (NACA 0012 ذي انحناء 0%) عندما تكون زاوية الهجوم صفراً (α = 0°)؟',
    options: [
      'قوة رفع عظمى لأن الجناح يكون أفقياً تماماً.',
      'صفر، لأن الجريان والضغط يتماثلان تماماً على السطحين العلوي والسفلي عند α = 0°.',
      'قوة رفع سالبة كبيرة تدفع الجناح للأسفل.',
      'تساوي قوة السحب تماماً في جميع الظروف.',
    ],
    correctAnswer: 1,
    explanation:
      'في المقطع المتماثل (Camber = 0%) يكون توزيع السرعة والضغط متماثلاً على السطحين العلوي والسفلي عند زاوية هجوم صفرية (α = 0°)، فلا يتولد فرق ضغط صافي وتكون قوة الرفع صفراً حتى تُعطى زاوية هجوم موجبة.',
  },
  {
    id: 5,
    topic: 'زاوية الهجوم (Angle of Attack)',
    question: 'كيف تُعرَّف «زاوية الهجوم» (Angle of Attack α) في الديناميكا الهوائية لمقطع الجناح؟',
    options: [
      'الزاوية بين محور جسم الطائرة وخط الأفق الأرضي دائماً.',
      'الزاوية المحصورة بين خط الوتر (Chord Line) للجناح واتجاه تدفق الهواء النسبي القادم.',
      'الزاوية بين الجناحين الأيمن والأيسر للطائرة.',
      'الزاوية بين اتجاه الرياح ومركز الأرض.',
    ],
    correctAnswer: 1,
    explanation:
      'زاوية الهجوم α هي الزاوية بين خط الوتر الواصل من الحافة الأمامية إلى الحافة الخلفية للجناح وبين متجه سرعة الهواء النسبي، وهي العامل الأساسي في التحكم بمعامل الرفع Cl والاقتراب من الانهيار.',
  },
  {
    id: 6,
    topic: 'الكفاءة الإيروديناميكية (L/D)',
    question: 'ماذا تمثل النسبة بين قوة الرفع وقوة السحب (L/D = Cl/Cd) في تصميم أجنحة الطائرات؟',
    options: [
      'مقياس الكفاءة الإيروديناميكية للجناح، وكلما ارتفعت أمكن توليد رفع أكبر مقابل سحب واستهلاك وقود أقل.',
      'سرعة الصوت المحلية داخل نفق الرياح.',
      'الزاوية التي يتوقف عندها المحرك النفاث عن العمل.',
      'كثافة الهواء مقسومة على سماكة الجناح.',
    ],
    correctAnswer: 0,
    explanation:
      'تُعد نسبة الرفع إلى السحب (L/D) المؤشر الأهم لكفاءة الجناح (وتساوي أيضاً نسبة الانزلاق للطائرات الشراعية)؛ فارتفاعها يعني الحصول على أقصى رفع بأقل مقاومة هوائية ممكنة.',
  },
  {
    id: 7,
    topic: 'المقطع فوق الحرج (Supercritical)',
    question: 'ما الميزة الأساسية لتصميم المقطع فوق الحرج (Supercritical) المستخدم في طائرات الركاب النفاثة عند السرعات القريبة من سرعة الصوت (Mach > 0.75)؟',
    options: [
      'زيادة شدة موجات الصدمة فوق الجناح لإبطاء الطائرة.',
      'تأخير تكوّن موجات الصدمة القوية وتقليل سحب الموجة (Wave Drag) بفضل سطحه العلوي الأكثر تسطحاً.',
      'جعل الطائرة قادرة على الطيران في الفراغ خارج الغلاف الجوي.',
      'إلغاء الحاجة إلى أي سرعة أمامية لتوليد الرفع.',
    ],
    correctAnswer: 1,
    explanation:
      'يتميز المقطع فوق الحرج بسطح علوي أكثر تسطحاً يحدّ من تسارع الهواء الموضعي فوق سرعة الصوت، مما يؤخر نشوء موجة الصدمة ويضعفها فيخفض سحب الموجة ويزيد كفاءة الطيران السريع.',
  },
  {
    id: 8,
    topic: 'رقم ماخ (Mach Number)',
    question: 'إذا كانت سرعة الهواء في نفق الرياح هي 68 m/s وكانت سرعة الصوت المحلية تساوي 340 m/s، فكم يبلغ رقم ماخ (Mach Number)؟',
    options: [
      'Mach 0.20',
      'Mach 0.50',
      'Mach 2.00',
      'Mach 5.00',
    ],
    correctAnswer: 0,
    explanation:
      'رقم ماخ هو نسبة سرعة الجريان إلى سرعة الصوت في الوسط نفسه: M = v / a = 68 / 340 = 0.20، وهو جريان تحت صوتي غير قابل للانضغاط تقريباً.',
  },
  {
    id: 9,
    topic: 'السحب المستحث (Induced Drag)',
    question: 'كيف يرتبط «السحب المستحث» (Induced Drag) بمعامل الرفع (Cl) في الأجنحة ثلاثية الأبعاد محدودة الباع؟',
    options: [
      'يتناسب طردياً مع مربع معامل الرفع (Cd,i ∝ Cl²)، ويزداد عند زوايا الهجوم العالية نتيجة دوامات أطراف الأجنحة.',
      'يتناسب عكسياً مع معامل الرفع وينخفض كلما زادت قوة الرفع.',
      'لا يعتمد إطلاقاً على قوة الرفع أو شكل أطراف الجناح.',
      'يحدث فقط عندما تكون الطائرة متوقفة على المدرج.',
    ],
    correctAnswer: 0,
    explanation:
      'يتولد السحب المستحث بسبب تسرّب الهواء عالي الضغط من أسفل الجناح نحو الضغط المنخفض أعلاه عند طرفَي الجناح مكوناً دوامات طرفية، ويُعطى تقريبياً بالعلاقة Cd,i = Cl² / (π · AR · e) فيتناسب مع Cl².',
  },
  {
    id: 10,
    topic: 'انحناء الجناح (Camber)',
    question: 'لماذا يولّد الجناح ذو الانحناء العالي مثل (NACA 4415 بانحناء 4%) معامل رفع أكبر عند نفس زاوية الهجوم مقارنةً بالمقطع المتماثل (NACA 0012)؟',
    options: [
      'لأن زيادة الانحناء تزيد تسارع الهواء فوق السطح العلوي وحرف الجريان نحو الأسفل فتولّد رفعاً أعلى حتى عند α = 0°.',
      'لأن زيادة الانحناء تقلل كثافة الهواء داخل نفق الرياح.',
      'لأن المقاطع المنحنية لا تتعرض أبداً لظاهرة الانهيار الهوائي.',
      'لأن الانحناء يضاعف سرعة الصوت المحيطة بالجناح.',
    ],
    correctAnswer: 0,
    explanation:
      'يخلق انحناء خط المنتصف (Camber) عدم تماثل هندسياً يزيد سرعة الجريان فوق السطح العلوي ويحرّف الهواء للأسفل (Downwash)، مما يرفع معامل الرفع Cl ويسمح بتوليد رفع موجب حتى عند زاوية هجوم صفرية.',
  },
  {
    id: 11,
    topic: 'تأثير كثافة الهواء (ρ)',
    question: 'كيف يؤثر انخفاض كثافة الهواء (ρ) عند الارتفاعات الشاهقة على قوة الرفع المتولدة عند نفس السرعة الحقيقية ونفس زاوية الهجوم؟',
    options: [
      'تزداد قوة الرفع لأن الهواء الأخف يمر أسرع عبر الجناح.',
      'تقل قوة الرفع طردياً مع انخفاض كثافة الهواء ρ، ما يتطلب زيادة السرعة الحقيقية أو زاوية الهجوم لتعويضها.',
      'لا تتأثر قوة الرفع بكثافة الهواء على الإطلاق.',
      'تنقلب قوة الرفع لتصبح باتجاه الأسفل دائماً.',
    ],
    correctAnswer: 1,
    explanation:
      'في معادلة الرفع L = ½ · ρ · v² · S · Cl تتناسب قوة الرفع طردياً مع كثافة الهواء ρ؛ لذلك عند الارتفاعات العالية حيث تقل الكثافة تحتاج الطائرة إلى سرعة حقيقية أكبر أو زاوية هجوم أعلى للحفاظ على نفس الرفع.',
  },
  {
    id: 12,
    topic: 'تسمية مقاطع NACA الرباعية',
    question: 'في نظام تسمية مقاطع NACA رباعية الأرقام مثل (NACA 2412)، ماذا يمثل الرقمان الأخيران (12) في هذا الرمز؟',
    options: [
      'أقصى سماكة لمقطع الجناح كنسبة مئوية من طول الوتر (12% من طول الوتر).',
      'زاوية الانهيار الحرجة للجناح بالدرجات (12°).',
      'السرعة القصوى للطائرة بمضاعفات سرعة الصوت.',
      'وزن الجناح بالكيلوغرام لكل متر مربع.',
    ],
    correctAnswer: 0,
    explanation:
      'في تسمية NACA رباعية الأرقام، يدل الرقم الأول على نسبة الانحناء الأعظمي (2%)، والثاني على موقعه بأعشار الوتر (40%)، بينما يدل الرقمان الأخيران على أقصى سماكة للجناح كنسبة من طول الوتر (12%).',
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

const shuffleQuestionOptions = (q: AeroQuizQuestion): AeroQuizQuestion => {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((o) => o.text),
    correctAnswer: shuffled.findIndex((o) => o.isCorrect),
  };
};

const pickNextQuizRound = (seenIds: number[], lastRoundIds: number[]) => {
  const unseen = AERO_QUIZ_BANK.filter((q) => !seenIds.includes(q.id));

  if (unseen.length >= QUESTIONS_PER_ROUND) {
    const picked = shuffleArray(unseen).slice(0, QUESTIONS_PER_ROUND).map(shuffleQuestionOptions);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }

  // Remaining unseen + fresh pool excluding the immediately preceding round so questions never repeat back-to-back
  const freshPool = shuffleArray(
    AERO_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id)),
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return {
    questions: combined,
    nextSeenIds: combined.map((q) => q.id),
  };
};

export default function AerodynamicsWindTunnelSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [selectedAirfoil, setSelectedAirfoil] = useState<AirfoilModel>(AIRFOILS[0]);
  const [alphaDeg, setAlphaDeg] = useState<number>(6.0);
  const [windSpeedMs, setWindSpeedMs] = useState<number>(45);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showPressureVectors, setShowPressureVectors] = useState<boolean>(true);
  const [showShockwave, setShowShockwave] = useState<boolean>(true);

  // Quiz States (multi-round question bank with unseen-first rotation)
  const [quizRound, setQuizRound] = useState<{
    questions: AeroQuizQuestion[];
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

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const isStalled = alphaDeg >= selectedAirfoil.stallAngleDeg;

  // Thin-airfoil & finite-wing lift model:
  // Cl(α) = Cl0(camber) + Cl_α * α, so a symmetric airfoil (camber = 0, e.g. NACA 0012)
  // produces exactly Cl = 0.00 at α = 0° and negative lift at α < 0°.
  const Cl = useMemo(() => {
    const cl0 = selectedAirfoil.camber * 0.11; // 0 for NACA 0012, ~0.22 for NACA 2412, ~0.44 for NACA 4415
    const clSlopePerDeg = 0.105; // ~2π rad⁻¹ ≈ 0.1097 deg⁻¹ (adjusted for finite wing)
    if (isStalled) {
      const overStall = alphaDeg - selectedAirfoil.stallAngleDeg;
      const postStallFactor = Math.max(0.32, 0.65 - overStall * 0.03);
      return +(selectedAirfoil.clMax * postStallFactor * Math.cos((overStall * Math.PI) / 180)).toFixed(2);
    }
    const rawCl = cl0 + alphaDeg * clSlopePerDeg;
    const clampedCl = Math.max(-selectedAirfoil.clMax, Math.min(selectedAirfoil.clMax, rawCl));
    return +clampedCl.toFixed(2);
  }, [alphaDeg, isStalled, selectedAirfoil]);

  const Cd = useMemo(() => {
    const cd0 = 0.015 + (selectedAirfoil.thickness / 100) * 0.04;
    if (isStalled) {
      return +(0.25 + Math.pow((alphaDeg - selectedAirfoil.stallAngleDeg) / 10, 2) * 0.22).toFixed(3);
    }
    const cdInduced = (Cl * Cl) / (Math.PI * 6.0);
    return +(cd0 + cdInduced).toFixed(3);
  }, [alphaDeg, isStalled, Cl, selectedAirfoil]);

  const dynamicPressure = 0.5 * AIR_DENSITY * Math.pow(windSpeedMs, 2);
  // Signed aerodynamic lift (positive upward, 0 for symmetric airfoil at α = 0°, negative downforce at α < 0°)
  const liftForceN = +(dynamicPressure * WING_AREA_M2 * Cl).toFixed(0);
  const dragForceN = Math.max(0, +(dynamicPressure * WING_AREA_M2 * Cd).toFixed(0));
  const liftToDragRatio = Cd > 0 ? +(Cl / Cd).toFixed(1) : 0;
  const machNumber = +(windSpeedMs / 340).toFixed(2);

  const aeroChallenges: Challenge[] = useMemo(
    () => [
      {
        id: 'takeoff_lift',
        title: 'توليد رفع الإقلاع (Lift Generation)',
        description: 'اضبط زاوية الهجوم (بين 6° و 12°) وزد السرعة لتوليد قوة رفع L ≥ 800 N مع كفاءة L/D ≥ 8 دون انهيار.',
        targetDescription: 'قوة الرفع ≥ 800 N وكفاءة L/D ≥ 8 دون Stall',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => liftForceN >= 800 && liftToDragRatio >= 8 && !isStalled,
      },
      {
        id: 'stall_boundary',
        title: 'استكشاف الانهيار الحرج (Stall Boundary)',
        description: 'زد زاوية الهجوم لتتجاوز زاوية الانهيار الحرجة للجناح وراقب انفصال الدوامات وقفزة السحب.',
        targetDescription: 'تجاوز زاوية الانهيار الحرجة (حالة Stall)',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 150,
        checkSuccess: () => isStalled,
      },
      {
        id: 'transonic_cruise',
        title: 'اختراق السرعات العالية (Transonic High Speed)',
        description: 'اختر المقطع فوق الحرج (Supercritical) وارفع السرعة إلى ≥ 75 m/s للحفاظ على رفع مستقر L ≥ 1000 N.',
        targetDescription: 'مقطع Supercritical مع سرعة ≥ 75 m/s ورفع ≥ 1000 N',
        durationSeconds: 45,
        requiredHoldSeconds: 4,
        points: 200,
        checkSuccess: () =>
          selectedAirfoil.id === 'supercritical' && windSpeedMs >= 75 && liftForceN >= 1000,
      },
    ],
    [liftForceN, liftToDragRatio, isStalled, selectedAirfoil.id, windSpeedMs],
  );

  const setCameraView = (view: 'default' | 'top' | 'airfoil' | 'side') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 2.5, 8.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 9.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'airfoil') {
      controls.object.position.set(0, 0.8, 3.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'side') {
      controls.object.position.set(7.5, 0, 0);
      controls.target.set(0, 0, 0);
    }
    controls.update();
    labSound.playLaserPulse(500);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = 'Airfoil,Alpha(deg),WindSpeed(m/s),Mach,Lift(N),Drag(N),Cl,Cd,L/D_Ratio,IsStalled\n';
    const row = `${selectedAirfoil.nameEn},${alphaDeg},${windSpeedMs},${machNumber},${liftForceN},${dragForceN},${Cl},${Cd},${liftToDragRatio},${isStalled}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wind_tunnel_${selectedAirfoil.id}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    labSound.playSuccessChime();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const currentQuestion = quizRound.questions[currentQuestionIndex] ?? quizRound.questions[0];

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
              <div className="p-3 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-2xl shadow-lg shadow-sky-500/20">
                <Wind className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                  نفق الرياح والديناميكا الهوائية ثلاثي الأبعاد (3D Pro)
                </h1>
                <p className="text-sm text-slate-400">
                  محاكاة هندسة مقاطع NACA، مبدأ برنولي، ظاهرة الانهيار الهوائي وتكون الصدمات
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
              onClick={handleExportDataCSV}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              تصدير البيانات (CSV)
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
              onClick={() => setCameraView('default')}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200"
            >
              <RotateCcw className="w-4 h-4 ml-1 text-sky-400" />
              إعادة الكاميرا
            </Button>
          </div>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1 mb-6 rounded-xl">
            <TabsTrigger value="simulation" className="flex items-center gap-2 data-[state=active]:bg-sky-500/20 data-[state=active]:text-sky-300">
              <Activity className="w-4 h-4" />
              نفق الرياح ثلاثي الأبعاد (3D Wind Tunnel)
            </TabsTrigger>
            <TabsTrigger value="challenges" className="flex items-center gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Target className="w-4 h-4" />
              تحديات الطيران التفاعلية
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center gap-2 data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
              <BookOpen className="w-4 h-4" />
              مبدأ برنولي ومعادلات نافيير-ستوكس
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
                      <Wind className="w-4 h-4 text-sky-400" />
                      غرفة الاختبار ومسار التدفق الهوائي (NACA Airfoil Flow)
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`${isStalled ? 'border-red-500/50 text-red-400 bg-red-500/10 animate-pulse' : 'border-sky-500/50 text-sky-300 bg-sky-500/10'}`}>
                        {isStalled ? '⚠️ STALL' : selectedAirfoil.nameEn}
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
                  <CardContent data-preserve-dark className="p-0 h-[420px] sm:h-[520px] bg-slate-950 relative">
                    <Canvas camera={{ position: [0, 2.5, 8.5], fov: 45 }}>
                      <ambientLight intensity={0.6} />
                      <directionalLight position={[10, 10, 10]} intensity={1.2} />
                      <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#38bdf8" />
                      <WindTunnelChamber3D
                        alphaDeg={alphaDeg}
                        windSpeedMs={windSpeedMs}
                        selectedAirfoil={selectedAirfoil}
                        isStalled={isStalled}
                        liftForceN={Math.max(0, liftForceN)}
                        dragForceN={dragForceN}
                        isPlaying={isPlaying}
                        showPressureVectors={showPressureVectors}
                        showShockwave={showShockwave}
                      />
                      <OrbitControls
                        ref={controlsRef}
                        enablePan={true}
                        enableZoom={true}
                        minDistance={4}
                        maxDistance={16}
                      />
                    </Canvas>

                    {/* Camera Angle Presets */}
                    <div data-preserve-dark className="absolute top-3 right-3 flex items-center gap-1 flex-wrap bg-slate-900/85 backdrop-blur-md p-1 rounded-xl border border-white/15 text-[11px] z-10">
                      <button
                        type="button"
                        onClick={() => setCameraView('default')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المنظور العام
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('airfoil')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        الجناح
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('side')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        جانبي
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraView('top')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        علوي
                      </button>
                    </div>
                  </CardContent>
                </Card>

                {/* CyberLab HUD — placed cleanly outside Canvas so it never overlaps the 3D airfoil */}
                <CyberLabHUD
                  title={`القياسات الإيروديناميكية • ${selectedAirfoil.nameEn} (Mach ${machNumber})`}
                  statusBadge={isStalled ? 'تحذير: انهيار هوائي (Stall)' : isPlaying ? 'جريان نشط' : 'متوقف مؤقتاً'}
                  waveformColor={isStalled ? '#ef4444' : '#38bdf8'}
                  waveformSpeed={isPlaying ? Math.max(0.5, windSpeedMs / 45) : 0}
                  oscilloscopeWaveform={isPlaying ? 'sine' : 'flat'}
                  metrics={[
                    {
                      id: 'lift-force',
                      label: 'قوة الرفع L',
                      value: liftForceN,
                      unit: 'N',
                      color: liftForceN < 0 ? 'text-amber-400' : 'text-emerald-400',
                      progressPercent: Math.min(100, Math.round((Math.abs(liftForceN) / 5000) * 100)),
                    },
                    {
                      id: 'drag-force',
                      label: 'قوة السحب D',
                      value: dragForceN,
                      unit: 'N',
                      color: 'text-rose-400',
                      progressPercent: Math.min(100, Math.round((dragForceN / 2000) * 100)),
                    },
                    {
                      id: 'lift-drag-ratio',
                      label: 'كفاءة L/D',
                      value: liftToDragRatio,
                      color: 'text-amber-400',
                      progressPercent: Math.min(100, Math.max(0, Math.round((liftToDragRatio / 25) * 100))),
                    },
                    {
                      id: 'cl-coeff',
                      label: 'معامل الرفع Cl',
                      value: Cl.toFixed(2),
                      color: 'text-cyan-400',
                      progressPercent: Math.min(100, Math.max(0, Math.round(((Cl + 1) / 3) * 100))),
                    },
                  ]}
                />
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                  <CardHeader className="py-3 px-4 border-b border-slate-800">
                    <CardTitle className="text-base font-bold text-slate-200 flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-sky-400" />
                      التحكم بزاوية الهجوم وسرعة الرياح
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Airfoil Selector */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">اختر مقطع الجناح</label>
                      <div className="space-y-1.5">
                        {AIRFOILS.map((foil) => (
                          <button
                            key={foil.id}
                            onClick={() => {
                              setSelectedAirfoil(foil);
                              labSound.playLaserPulse(400);
                            }}
                            className={`w-full p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedAirfoil.id === foil.id
                                ? 'bg-sky-500/20 border-sky-500 text-sky-300 shadow-lg shadow-sky-500/10'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800'
                            }`}
                          >
                            <div className="font-bold text-slate-200">{foil.nameAr}</div>
                            <div className="text-[10px] opacity-75">انحناء: {foil.camber}% • سماكة: {foil.thickness}% • زاوية الانهيار: {foil.stallAngleDeg}°</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Angle Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">زاوية الهجوم (Angle of Attack α)</label>
                        <span className={`text-xs font-mono font-bold ${isStalled ? 'text-red-400' : 'text-emerald-400'}`}>
                          {alphaDeg > 0 ? `+${alphaDeg.toFixed(1)}` : alphaDeg.toFixed(1)}°
                        </span>
                      </div>
                      <Slider
                        value={[alphaDeg]}
                        min={-5}
                        max={25}
                        step={0.5}
                        onValueChange={(val) => setAlphaDeg(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Wind Speed Slider */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-300">سرعة الهواء (Airspeed)</label>
                        <span className="text-xs font-mono text-sky-400 font-bold">{windSpeedMs} m/s (Mach {machNumber})</span>
                      </div>
                      <Slider
                        value={[windSpeedMs]}
                        min={10}
                        max={110}
                        step={1}
                        onValueChange={(val) => setWindSpeedMs(val[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Visual Toggles */}
                    <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowPressureVectors(!showPressureVectors)}
                        className={`text-xs ${showPressureVectors ? 'border-sky-500/50 text-sky-300 bg-sky-500/10' : 'border-slate-800 text-slate-400'}`}
                      >
                        {showPressureVectors ? '✓ متجهات الضغط' : '✕ متجهات الضغط'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowShockwave(!showShockwave)}
                        className={`text-xs ${showShockwave ? 'border-indigo-500/50 text-indigo-300 bg-indigo-500/10' : 'border-slate-800 text-slate-400'}`}
                      >
                        {showShockwave ? '✓ موجات الصدمة' : '✕ موجات الصدمة'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Lab CoPilot */}
                <LiveAILabCoPilot
                  experimentName="نفق الرياح والديناميكا الهوائية"
                  currentMetrics={{
                    airfoil: selectedAirfoil.nameEn,
                    alphaDeg: alphaDeg,
                    windSpeedMs: windSpeedMs,
                    machNumber: machNumber,
                    liftForceN: liftForceN,
                    dragForceN: dragForceN,
                    cl: Cl,
                    cd: Cd,
                    liftToDragRatio: liftToDragRatio,
                    isStalled: isStalled,
                  }}
                  hint={isStalled 
                    ? `تحذير: تجاوزت الزاوية الحرجة (${selectedAirfoil.stallAngleDeg}°). انفصلت الطبقة الجدارية وانهار الرفع بنسبة تزيد عن 55%. اخفض الزاوية لاستعادة التدفق الانسيابي.`
                    : `سرعة الهواء فوق السطح المحدب تزداد مما يولد منطقة ضغط منخفض (مبدأ برنولي). نسبة الرفع للسحب الحالية هي ${liftToDragRatio}.`}
                />
              </div>
            </div>

            {/* Live Challenges right inside the Simulation Tab so users can adjust controls while playing */}
            <LabChallengeEngine challenges={aeroChallenges} />
          </TabsContent>

          {/* TAB 2: Challenges Engine */}
          <TabsContent value="challenges" className="space-y-4">
            <LabChallengeEngine
              challenges={aeroChallenges}
              currentMetrics={{
                airfoilId: selectedAirfoil.id,
                alphaDeg: alphaDeg,
                windSpeedMs: windSpeedMs,
                liftForceN: liftForceN,
                dragForceN: dragForceN,
                liftToDragRatio: liftToDragRatio,
                isStalled: isStalled,
              }}
            />
          </TabsContent>

          {/* TAB 3: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-sky-300">فيزياء الطيران وميكانيكا الموائع الديناميكية</h3>
              <p>
                تتولد قوة الرفع (Lift) على أجنحة الطائرات بتكامل مبدأ برنولي (تفاضل الضغط بين السطحين العلوي والسفلي) وقانون نيوتن الثالث للحركة (دفع كتلة الهواء للأسفل Downwash).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">1. معادلة الرفع والسحب الديناميكي</h4>
                  <p className="text-sm font-mono text-sky-300">L = ½ · ρ · v² · S · Cl</p>
                  <p className="text-xs text-slate-400">حيث ρ هي كثافة الهواء (1.225 kg/m³)، و v هي سرعة الجريان، و S مساحة الجناح، و Cl معامل الرفع الديناميكي.</p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">2. ظاهرة الانهيار الهوائي (Stall)</h4>
                  <p className="text-xs text-slate-400">
                    عند تجاوز زاوية الهجوم الحرجة (Critical α)، تعجز الطبقة المتاخمة عن البقاء ملتصقة بالسطح العلوي للجناح، فتنفصل مكونة دوامات هوائية مضطربة تؤدي لانهيار الرفع وارتفاع السحب بشكل كبير.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 4: Quiz */}
          <TabsContent value="quiz" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                    <HelpCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-emerald-300">
                        اختبار الفهم – مفاهيم نفق الرياح والديناميكا الهوائية
                      </h3>
                      <Badge variant="outline" className="border-cyan-500/40 text-cyan-300 bg-cyan-500/10 text-[11px] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      بنك أسئلة متنوع ({AERO_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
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
                    تم استكشاف {quizRound.seenIds.length} من {AERO_QUIZ_BANK.length} سؤالاً في البنك
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-l from-emerald-400 to-cyan-500"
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
                      <Badge variant="outline" className="border-sky-500/40 text-sky-300 bg-sky-500/10 text-[11px]">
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
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-amber-400" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xl font-extrabold text-slate-100">
                        {quizScore === quizRound.questions.length
                          ? 'إتقان كامل لمفاهيم نفق الرياح والديناميكا الهوائية!'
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
                        {quizRound.seenIds.length < AERO_QUIZ_BANK.length
                          ? `لا يزال أمامك ${AERO_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${AERO_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quizScore === quizRound.questions.length
                            ? 'bg-emerald-500'
                            : quizScore >= quizRound.questions.length / 2
                            ? 'bg-amber-500'
                            : 'bg-cyan-500'
                        }`}
                        style={{ width: `${(quizScore / quizRound.questions.length) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2 flex justify-center">
                      <Button
                        onClick={handleResetQuestions}
                        className="bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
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
