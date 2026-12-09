import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Play,
  Pause,
  RotateCcw,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Activity,
  BookOpen,
  Timer,
  Eye,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Download,
  Trophy,
  ChevronLeft,
  Sparkles,
  Camera,
  Layers,
} from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import BlackHoleChamber3D, { type BlackHolePreset } from '@/components/astronomy/BlackHoleChamber3D';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type ChallengeDef } from '@/components/simulations/LabChallengeEngine';

const PRESETS: BlackHolePreset[] = [
  {
    id: 'cygnus-x1',
    nameAr: 'الدجاجة X-1 (نجمي)',
    nameEn: 'Cygnus X-1',
    solarMasses: 21.2,
    typeAr: 'ثقب أسود نجمي',
    description: 'أول ثقب أسود تم تأكيد وجوده رصدياً في مجرتنا',
    color: '#38bdf8',
  },
  {
    id: 'sagittarius-a',
    nameAr: 'الرامي A* (مركز المجرة)',
    nameEn: 'Sagittarius A*',
    solarMasses: 4.15e6,
    typeAr: 'ثقب أسود فائق الكتلة',
    description: 'الثقب الأسود الهائل في مركز مجرة درب التبانة',
    color: '#fbbf24',
  },
  {
    id: 'm87',
    nameAr: 'مسييه 87*',
    nameEn: 'M87*',
    solarMasses: 6.5e9,
    typeAr: 'عملاق فائق الكتلة',
    description: 'أول ثقب أسود التقطت له شبكة تلسكوب أفق الحدث صورة مباشرة',
    color: '#f97316',
  },
];

const G = 6.6743e-11;
const C = 299792458;
const SOLAR_MASS_KG = 1.989e30;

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
      'عندما ينفد الوقود النووي في لُب نجم ضخم الكتلة، يختفي الضغط الحراري المقاوم للجاذبية، فينهار اللُب على نفسه بعنف في انفجار مستعر أعظم ليتكوّن ثقب أسود نجمي إذا تجاوزت كتلة اللُب الحد الحرج.',
  },
  {
    id: 2,
    topic: 'أفق الحدث',
    question: 'ما المعنى العلمي الدقيق لـ «أفق الحدث» المحيط بالثقب الأسود؟',
    options: [
      'سطح صلب شديد الحرارة يحيط بالثقب الأسود ويمكن الهبوط عليه.',
      'الحد الكروي الذي تصبح عنده سرعة الإفلات مساوية لسرعة الضوء، فلا يستطيع أي جسم أو إشعاع جاوزه العودة إلى الخارج.',
      'أبعد مسافة تصل إليها جاذبية الثقب الأسود وتنعدم بعدها تماماً.',
      'طبقة من الغبار الكوني تحجب رؤية النجوم القريبة فقط.',
    ],
    correctAnswer: 1,
    explanation:
      'أفق الحدث ليس سطحاً مادياً صلباً، بل هو حد زمكاني عند نصف قطر شفارتزشيلد (r = rs) تصبح عنده سرعة الإفلات مساوية لسرعة الضوء (c).',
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
      'وفقاً لعلاقة تمدد الزمن الثقالي dτ = dt · √(1 − rs/r)، كلما اقترب r من rs يؤول معدل الزمن الذاتي إلى الصفر بالنسبة للراصد البعيد.',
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
      'في النسبية العامة، الجاذبية تعبير عن انحناء نسيج الزمكان بفعل الكتلة والطاقة؛ وكلما زادت الكتلة المركّزة اشتد انحناء الزمكان حولها.',
  },
  {
    id: 5,
    topic: 'نصف قطر شفارتزشيلد',
    question: 'حسب معادلة نصف قطر شفارتزشيلد (rs = 2GM / c²)، ماذا يحدث لنصف قطر أفق الحدث إذا تضاعفت كتلة ثقب أسود غير دوّار؟',
    options: [
      'ينخفض نصف قطر أفق الحدث إلى النصف.',
      'يبقى نصف قطر أفق الحدث ثابتاً لأنه يعتمد على سرعة الضوء فقط.',
      'يتضاعف نصف قطر أفق الحدث إلى الضعف أيضاً لأن العلاقة طردية خطية مع الكتلة.',
      'يزداد نصف قطر أفق الحدث بمقدار أربعة أضعاف.',
    ],
    correctAnswer: 2,
    explanation:
      'بما أن G وc ثوابت فيزيائية، فإن نصف قطر شفارتزشيلد rs = 2GM / c² يتناسب طردياً وخطياً مع كتلة الثقب الأسود M.',
  },
  {
    id: 6,
    topic: 'مقارنة الزمن قرب الثقب الأسود',
    question: 'إذا بقي مسبار فضائي عند مسافة r = 1.25 rs من ثقب أسود بينما بقي راصد آخر بعيداً جداً، كيف يُقارن مرور الزمن بينهما؟',
    options: [
      'يمر الزمن على المسبار القريب أبطأ مقارنة بالراصد البعيد (بنحو 44.7% من معدل ساعة الراصد البعيد).',
      'يمر الزمن على المسبار القريب أسرع من الراصد البعيد.',
      'يمر الزمن بالمعدل نفسه تماماً في الموقعين.',
      'يتوقف الزمن لدى الراصد البعيد بينما يستمر طبيعياً عند المسبار.',
    ],
    correctAnswer: 0,
    explanation:
      'عند r = 1.25 rs يكون عامل التمدد √(1 − 1/1.25) = √0.2 ≈ 0.447، أي نحو 44.7% من سرعة ساعة الراصد البعيد.',
  },
  {
    id: 7,
    topic: 'الزمن الذاتي للمسبار',
    question: 'ماذا يلاحظ رائد فضاء داخل مركبة تقترب من أفق الحدث عند النظر إلى ساعة يده الخاصة؟',
    options: [
      'يرى ساعة يده تتجمد وتتوقف تماماً قبل وصوله إلى أفق الحدث.',
      'يرى ساعة يده تدق بمعدلها الطبيعي المعتاد بالنسبة له، لأن تمدد الزمن تأثير نسبي يُقاس مقارنة براصد بعيد.',
      'يرى ساعة يده تدور بسرعة مضاعفة عشر مرات.',
      'تتلاشى ساعة يده وتختفي بمجرد دخول مجال الجاذبية.',
    ],
    correctAnswer: 1,
    explanation:
      'الزمن الذاتي لأي راصد يسير دائماً بشكل طبيعي في إطاره المحلي، ويظهر التباطؤ عند مقارنته بساعة راصد في مجال جاذبية أضعف.',
  },
  {
    id: 8,
    topic: 'قوى المد الثقالي',
    question: 'ما السبب الفيزيائي وراء ظاهرة التمدد المدّي (التأثير المعكروني) التي تمزق الأجسام القريبة من الثقب الأسود؟',
    options: [
      'التفاوت الهائل في شدة الجاذبية بين الطرف الأقرب للثقب الأسود والطرف الأبعد من الجسم نفسه.',
      'انخفاض درجة الحرارة الشديد في الفضاء الخارجي.',
      'تصادم الجسم بسطح الثقب الأسود الصلب.',
      'انعدام الجاذبية تماماً بالقرب من أفق الحدث.',
    ],
    correctAnswer: 0,
    explanation:
      'يزداد التدرج الثقالي بشدة قرب الثقب الأسود بحيث تفوق الجاذبية على الطرف الأقرب نظيرتها على الطرف الأبعد، مما يمدّد الجسم طولياً.',
  },
  {
    id: 9,
    topic: 'كرة الفوتونات',
    question: 'ما الظاهرة المميزة التي تحدث للضوء عند مسافة r = 1.5 rs حول ثقب أسود غير دوّار (كرة الفوتونات)؟',
    options: [
      'ينعكس الضوء تماماً كالمرآة ويعود نحو مصدره مباشرة.',
      'تُجبر الجاذبية الشديدة الفوتونات على الدوران في مدارات دائرية مغلقة غير مستقرة حول الثقب الأسود.',
      'تتوقف سرعة الضوء تماماً وتصبح صفراً.',
      'يتحول الضوء إلى مادة صلبة مستقرة في المدار.',
    ],
    correctAnswer: 1,
    explanation:
      'عند المسافة r = 1.5 rs ينحني مسار الضوء في دائرة مغلقة غير مستقرة حول الثقب الأسود.',
  },
  {
    id: 10,
    topic: 'مدار الاستقرار الدائري الأخير',
    question: 'ما أهمية المسافة r = 3.0 rs بالنسبة لحركة المسبار حول ثقب أسود غير دوّار؟',
    options: [
      'هي أبعد مسافة يمكن أن توجد فيها الكواكب والنجوم.',
      'هي أضيق مدار دائري مستقر ممكن، وأي جسم يدور أقرب منها دون دفع صاروخي يسقط لولبياً نحو الثقب الأسود.',
      'هي النقطة التي تتعادل عندها جاذبية الثقب الأسود مع جاذبية الأرض.',
      'هي المسافة التي يتوقف عندها تمدد الزمن الثقالي تماماً.',
    ],
    correctAnswer: 1,
    explanation:
      'تُعرف المسافة r = 3 rs بمدار الاستقرار الدائري الأخير؛ فداخلها تصبح المدارات الدائرية غير مستقرة.',
  },
  {
    id: 11,
    topic: 'الإزاحة الثقالية نحو الأحمر',
    question: 'لماذا تبدو الإشارات الضوئية القادمة من مسبار يقترب من أفق الحدث أكثر احمراراً وخفوتاً للراصد البعيد؟',
    options: [
      'لأن الفوتونات تفقد طاقة أثناء تسلقها بئر الجاذبية العميق، فيقل ترددها ويزداد طولها الموجي.',
      'لأن المسبار يغير لون مصابيحه تلقائياً إلى الأحمر.',
      'لأن سرعة الضوء تنخفض إلى النصف أثناء خروجه من الثقب الأسود.',
      'لأن الغبار الفضائي يمتص اللون الأحمر ويترك الألوان الأخرى.',
    ],
    correctAnswer: 0,
    explanation:
      'تبقى سرعة الضوء ثابتة، لكن الفوتونات الخارجة من مجال جاذبية شديد تفقد طاقة، فينخفض ترددها ويزداد طولها الموجي.',
  },
  {
    id: 12,
    topic: 'أنواع الثقوب السوداء',
    question: 'أيّ من الثقوب السوداء التالية يُعد ثقباً أسود فائق الكتلة ويقع في مركز مجرتنا درب التبانة؟',
    options: [
      'الدجاجة X-1 بكتلة تقارب 21 كتلة شمسية.',
      'الرامي A* بكتلة تفوق 4 ملايين كتلة شمسية.',
      'مسييه 87* في مركز مجرة إهليلجية أخرى.',
      'نجم الشعرى اليمانية.',
    ],
    correctAnswer: 1,
    explanation:
      'يقع الثقب الأسود فائق الكتلة «الرامي A*» في مركز مجرة درب التبانة بكتلة تقارب 4.15 مليون كتلة شمسية.',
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
    return { questions: picked, nextSeenIds: [...seenIds, ...picked.map((q) => q.id)] };
  }
  const freshPool = shuffleArray(
    BLACK_HOLE_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id))
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return { questions: combined, nextSeenIds: combined.map((q) => q.id) };
};

// Lightweight Interactive 2D Canvas Fallback for Black Hole & Relativistic Probe
const BlackHole2DFallback: React.FC<{
  probeDistanceMultiplier: number;
  isPlaying: boolean;
  selectedPreset: BlackHolePreset;
  timeDilationFactor: number;
}> = ({ probeDistanceMultiplier, isPlaying, selectedPreset, timeDilationFactor }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (isPlaying && !document.hidden) {
        const kepler = 1.15 / Math.sqrt(Math.max(1.01, probeDistanceMultiplier));
        angleRef.current += dt * kepler * Math.max(0.015, timeDilationFactor);
      }

      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;
      const rsPx = Math.min(W, H) * 0.08;

      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, W, H);

      // Accretion disk glow
      const diskGrad = ctx.createRadialGradient(cx, cy, rsPx * 1.1, cx, cy, rsPx * 4.5);
      diskGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      diskGrad.addColorStop(0.5, `${selectedPreset.color}55`);
      diskGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = diskGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rsPx * 4.5, 0, Math.PI * 2);
      ctx.fill();

      // ISCO ring (3 rs)
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rsPx * 3, 0, Math.PI * 2);
      ctx.stroke();

      // Photon sphere (1.5 rs)
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
      ctx.beginPath();
      ctx.arc(cx, cy, rsPx * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Event horizon (1 rs)
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rsPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orbiting probe
      const rPx = Math.min(Math.min(W, H) * 0.45, probeDistanceMultiplier * rsPx);
      const px = cx + Math.cos(angleRef.current) * rPx;
      const py = cy + Math.sin(angleRef.current) * rPx;

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`المسبار (${probeDistanceMultiplier.toFixed(2)} rs)`, px, py - 12);

      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [probeDistanceMultiplier, isPlaying, selectedPreset, timeDilationFactor]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={420}
      aria-label="عرض ثنائي الأبعاد للثقب الأسود وحركة المسبار النسبي"
      className="w-full h-full block object-contain bg-[#030712]"
    />
  );
};

// Inner adaptive 3D Canvas consuming SimQualityGate
const BlackHoleCanvas3D: React.FC<{
  probeDistanceMultiplier: number;
  isPlaying: boolean;
  selectedPreset: BlackHolePreset;
  timeDilationFactor: number;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
}> = ({ probeDistanceMultiplier, isPlaying, selectedPreset, timeDilationFactor, controlsRef }) => {
  const { quality } = useSimQuality();
  return (
    <Canvas
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ position: [0, 4.5, 9.0], fov: 45 }}
      className="w-full h-full block"
    >
      <ambientLight intensity={0.45} />
      <pointLight position={[10, 10, 10]} intensity={1.4} color="#ffffff" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#38bdf8" />
      <BlackHoleChamber3D
        probeDistanceMultiplier={probeDistanceMultiplier}
        isPlaying={isPlaying}
        selectedPreset={selectedPreset}
        timeDilationFactor={timeDilationFactor}
      />
      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        minDistance={3.5}
        maxDistance={18}
      />
    </Canvas>
  );
};

export default function BlackHoleSimulation() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedPreset, setSelectedPreset] = useState<BlackHolePreset>(PRESETS[1]);
  const [probeDistanceMultiplier, setProbeDistanceMultiplier] = useState<number>(3.0);
  const [isFalling, setIsFalling] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [use2DMode, setUse2DMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const [coordinateTimeSec, setCoordinateTimeSec] = useState<number>(0);
  const [probeProperTimeSec, setProbeProperTimeSec] = useState<number>(0);

  const [quizRound, setQuizRound] = useState<{
    questions: BlackHoleQuizQuestion[];
    seenIds: number[];
    roundNumber: number;
  }>(() => {
    const initial = pickNextQuizRound([], []);
    return { questions: initial.questions, seenIds: initial.nextSeenIds, roundNumber: 1 };
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [isQuizComplete, setIsQuizComplete] = useState<boolean>(false);
  const [freshRoundNotice, setFreshRoundNotice] = useState<boolean>(false);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Physics Calculations
  const massKg = selectedPreset.solarMasses * SOLAR_MASS_KG;
  const schwarzschildRadiusM = (2 * G * massKg) / (C * C);
  const schwarzschildRadiusKm = +(schwarzschildRadiusM / 1000).toFixed(2);
  const currentRadiusKm = +((probeDistanceMultiplier * schwarzschildRadiusM) / 1000).toFixed(2);

  const timeDilationFactor = useMemo(() => {
    if (probeDistanceMultiplier <= 1.0001) return 0.00001;
    return Math.sqrt(1 - 1 / probeDistanceMultiplier);
  }, [probeDistanceMultiplier]);

  const gravitationalRedshift = useMemo(() => {
    if (probeDistanceMultiplier <= 1.0001) return 9999;
    return +(1 / timeDilationFactor - 1).toFixed(3);
  }, [probeDistanceMultiplier, timeDilationFactor]);

  // Live ref for challenge checks without stale closures
  const liveRef = useRef({ probeDistanceMultiplier, timeDilationFactor });
  useEffect(() => {
    liveRef.current = { probeDistanceMultiplier, timeDilationFactor };
  }, [probeDistanceMultiplier, timeDilationFactor]);

  const blackHoleChallenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'isco_stabilization',
        title: 'مدار الاستقرار الدائري الأخير',
        description: 'وجّه المسبار ليستقر عند أضيق مدار دائري مستقر ممكن (r ≈ 3.00 rs ± 0.25) واثبت 3 ثوانٍ.',
        targetDescription: 'مسافة المسبار r بين 2.75 rs و3.25 rs',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 120,
        checkSuccess: () => Math.abs(liveRef.current.probeDistanceMultiplier - 3.0) <= 0.25,
      },
      {
        id: 'photon_sphere',
        title: 'مدار كرة الفوتونات',
        description: 'اقترب بالمسبار من كرة الفوتونات (r ≈ 1.50 rs ± 0.15) حيث تحني الجاذبية الضوء في دوائر مغلقة.',
        targetDescription: 'مسافة المسبار r بين 1.35 rs و1.65 rs',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 140,
        checkSuccess: () => Math.abs(liveRef.current.probeDistanceMultiplier - 1.5) <= 0.15,
      },
      {
        id: 'horizon_freeze',
        title: 'تجميد الزمن عند أفق الحدث',
        description: 'انحدر بالمسبار إلى الحافة الفائقة (r ≤ 1.15 rs) ليتباطأ سريان زمن المسبار إلى أقل من 36% مقارنة بالأرض.',
        targetDescription: 'مسافة المسبار r ≤ 1.15 rs (سريان الزمن ≤ 36%)',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 160,
        checkSuccess: () => liveRef.current.probeDistanceMultiplier <= 1.15,
      },
    ],
    []
  );

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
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
    try {
      labSound.playLaserPulse(400);
    } catch {
      // ignore audio error
    }
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportTelemetryCSV = () => {
    const headers =
      'Preset,Mass(M_sun),SchwarzschildRadius(km),ProbeDistance(rs),ProbeDistance(km),ProperTimeRate,Redshift,CoordinateTime(s),ProbeProperTime(s)\n';
    const row = `${selectedPreset.nameEn},${selectedPreset.solarMasses},${schwarzschildRadiusKm},${probeDistanceMultiplier.toFixed(3)},${currentRadiusKm},${(timeDilationFactor * 100).toFixed(2)}%,${gravitationalRedshift},${coordinateTimeSec.toFixed(1)},${probeProperTimeSec.toFixed(1)}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `black_hole_${selectedPreset.id}_telemetry.csv`;
    link.click();
    URL.revokeObjectURL(url);
    try {
      labSound.playSuccessChime();
    } catch {
      // ignore audio error
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  };

  const handleReset = () => {
    setSelectedPreset(PRESETS[1]);
    setProbeDistanceMultiplier(3.0);
    setIsFalling(false);
    setIsPlaying(true);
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
      try {
        labSound.playSuccessChime();
      } catch {
        // ignore audio error
      }
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.65 } });
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizRound.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setQuizAnswer(null);
      setQuizSubmitted(false);
      setFreshRoundNotice(false);
    } else {
      setIsQuizComplete(true);
      if (quizScore >= Math.ceil(quizRound.questions.length * 0.75)) {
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
  };

  const fallback2D = (
    <BlackHole2DFallback
      probeDistanceMultiplier={probeDistanceMultiplier}
      isPlaying={isPlaying}
      selectedPreset={selectedPreset}
      timeDilationFactor={timeDilationFactor}
    />
  );

  return (
    <PageShell>
      <PageHeader
        title="الثقوب السوداء وتمدد الزمن الثقالي"
        description="استكشف متريّة شفارتزشيلد وأفق الحدث وتباطؤ ساعات المسبار النسبي والإزاحة الثقالية نحو الأحمر."
        icon={Globe}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'الثقوب السوداء وتمدد الزمن الثقالي' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleSound}
              className="min-h-[40px] min-w-[40px] rounded-xl border-border bg-card text-foreground hover:bg-accent"
              title={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              aria-label={isMuted ? 'تفعيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              aria-pressed={!isMuted}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-destructive" /> : <Volume2 className="w-4 h-4 text-primary" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUse2DMode((prev) => !prev)}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent text-xs"
              aria-label={use2DMode ? 'التبديل إلى العرض ثلاثي الأبعاد' : 'التبديل إلى الوضع الخفيف ثنائي الأبعاد'}
              aria-pressed={use2DMode}
            >
              <Layers className="w-4 h-4 text-primary" />
              <span>{use2DMode ? 'العرض ثلاثي الأبعاد' : 'الوضع الخفيف (2D)'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportTelemetryCSV}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent text-xs"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>تصدير البيانات (CSV)</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying((prev) => !prev)}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent text-xs"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent text-xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة الضبط</span>
            </Button>
          </div>
        }
      />

      {/* Live Relativistic Telemetry Strip (Pure Design Tokens, Readable text-xs, Every Value with Unit) */}
      <section aria-label="القياسات النسبية اللحظية" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">نصف قطر شفارتزشيلد</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-primary font-mono break-words" dir="ltr">
            {schwarzschildRadiusKm.toLocaleString('en-US')} km
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">أفق الحدث (rs)</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">مسافة المسبار (r)</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-foreground font-mono break-words" dir="ltr">
            {probeDistanceMultiplier.toFixed(2)} rs
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground break-words" dir="ltr">
            {currentRadiusKm.toLocaleString('en-US')} km
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">معدل سريان الزمن</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-primary font-mono">
            {(timeDilationFactor * 100).toFixed(1)}%
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">نسبة لراصد بعيد</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">الإزاحة نحو الأحمر</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-destructive font-mono" dir="ltr">
            z = +{gravitationalRedshift}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">خفوت الإشارات</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">ساعة الراصد البعيد (t)</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-success font-mono">
            {coordinateTimeSec.toFixed(1)} ثانية
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">زمن الإحداثيات</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm text-center min-w-0">
          <div className="text-xs text-muted-foreground">ساعة المسبار (τ)</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-foreground font-mono">
            {probeProperTimeSec.toFixed(1)} ثانية
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">الزمن الذاتي</div>
        </div>
      </section>

      {/* Responsive Non-Overflowing Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full grid grid-cols-1 sm:grid-cols-3 h-auto gap-1 p-1 mb-6 bg-card border border-border rounded-2xl">
          <TabsTrigger value="simulation" className="min-h-[42px] text-xs sm:text-sm rounded-xl gap-2">
            <Activity className="w-4 h-4 shrink-0" />
            <span>المحاكي والتحديات</span>
          </TabsTrigger>
          <TabsTrigger value="theory" className="min-h-[42px] text-xs sm:text-sm rounded-xl gap-2">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>النسبية العامة ومتريّة شفارتزشيلد</span>
          </TabsTrigger>
          <TabsTrigger value="quiz" className="min-h-[42px] text-xs sm:text-sm rounded-xl gap-2">
            <Award className="w-4 h-4 shrink-0" />
            <span>اختبار الفهم</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Simulation + Controls + Challenges (accessible side-by-side so probeDistanceMultiplier can be adjusted during challenges!) */}
        <TabsContent value="simulation" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Viewport + Challenges Column */}
            <div className="lg:col-span-2 space-y-5 min-w-0" ref={containerRef}>
              <Card className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
                <CardHeader className="py-3.5 px-4 border-b border-border flex flex-wrap flex-row items-center justify-between gap-2">
                  <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-foreground">
                    <Eye className="w-4 h-4 text-primary shrink-0" />
                    <span>محاكاة الثقب الأسود وقرص التراكم</span>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-border bg-background text-primary text-xs">
                      {selectedPreset.nameAr}
                    </Badge>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={toggleFullscreen}
                      className="min-h-[38px] min-w-[38px] rounded-xl border-border bg-background text-foreground hover:bg-accent"
                      title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                      aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'عرض المشهد بملء الشاشة'}
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardHeader>

                {/* Non-overlapping Camera Preset Toolbar above 3D Canvas */}
                {!use2DMode && (
                  <div className="px-4 py-2.5 border-b border-border bg-background/60 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 ml-1">
                      <Camera className="w-3.5 h-3.5 text-primary" />
                      <span>زاوية الكاميرا:</span>
                    </span>
                    {(
                      [
                        { id: 'default', label: 'المنظور العام' },
                        { id: 'event_horizon', label: 'أفق الحدث' },
                        { id: 'accretion_disk', label: 'قرص التراكم' },
                        { id: 'top', label: 'منظور علوي' },
                      ] as const
                    ).map((view) => (
                      <Button
                        key={view.id}
                        size="sm"
                        variant="outline"
                        onClick={() => setCameraView(view.id)}
                        className="min-h-[36px] text-xs px-3 rounded-xl border-border bg-card text-foreground hover:bg-accent"
                      >
                        {view.label}
                      </Button>
                    ))}
                  </div>
                )}

                <CardContent className="p-0">
                  <div
                    data-preserve-dark="true"
                    className="w-full h-[300px] sm:h-[460px] bg-[#030712] relative overflow-hidden"
                  >
                    {use2DMode ? (
                      fallback2D
                    ) : (
                      <SimQualityGate fallback={fallback2D}>
                        <BlackHoleCanvas3D
                          probeDistanceMultiplier={probeDistanceMultiplier}
                          isPlaying={isPlaying}
                          selectedPreset={selectedPreset}
                          timeDilationFactor={timeDilationFactor}
                          controlsRef={controlsRef}
                        />
                      </SimQualityGate>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Challenge Engine right under the 3D scene so controls stay visible during challenges */}
              <LabChallengeEngine challenges={blackHoleChallenges} />
            </div>

            {/* Controls & CoPilot Column */}
            <div className="space-y-5 min-w-0">
              <Card className="rounded-3xl border border-border bg-card shadow-sm">
                <CardHeader className="py-3.5 px-4 border-b border-border">
                  <CardTitle className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                    <Timer className="w-4 h-4 text-primary shrink-0" />
                    <span>التحكم بالمسبار والثقب الأسود</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-5">
                  {/* Preset Selector */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-foreground block">اختر الثقب الأسود:</span>
                    <div className="space-y-2">
                      {PRESETS.map((preset) => {
                        const isSel = selectedPreset.id === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setSelectedPreset(preset);
                              try {
                                labSound.playLaserPulse(350);
                              } catch {
                                // ignore audio error
                              }
                            }}
                            className={`w-full min-h-[56px] p-3 rounded-2xl text-xs border transition-colors text-right ${
                              isSel
                                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                : 'bg-background border-border text-foreground hover:bg-accent'
                            }`}
                          >
                            <div className="font-bold">{preset.nameAr}</div>
                            <div className={`text-xs mt-0.5 ${isSel ? 'opacity-90' : 'text-muted-foreground'}`}>
                              {preset.typeAr} • {preset.solarMasses.toLocaleString('en-US')} كتلة شمسية
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Radial Distance Slider */}
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-background border border-border">
                    <div className="flex flex-wrap justify-between items-center gap-1">
                      <span className="text-xs font-semibold text-foreground">مسافة المسبار (مضاعفات rs)</span>
                      <span className="text-xs font-mono text-primary font-bold" dir="ltr">
                        {probeDistanceMultiplier.toFixed(2)} rs
                      </span>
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
                      aria-label="مسافة المسبار بمضاعفات نصف قطر شفارتزشيلد"
                      className="py-1"
                    />
                    <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                      <span>1.01 rs (الأفق)</span>
                      <span>1.50 rs (الفوتونات)</span>
                      <span>3.00 rs (الاستقرار)</span>
                    </div>
                  </div>

                  {/* Free Fall Button */}
                  <Button
                    onClick={() => setIsFalling((prev) => !prev)}
                    variant={isFalling ? 'destructive' : 'default'}
                    className="w-full min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold"
                  >
                    {isFalling ? 'إيقاف السقوط الحر' : 'بدء السقوط الحر نحو أفق الحدث'}
                  </Button>
                </CardContent>
              </Card>

              {/* AI Lab CoPilot (with corrected dτ/dt = √(1 - rs/r) formula!) */}
              <LiveAILabCoPilot
                experimentName="الثقوب السوداء والنسبية العامة"
                currentMetrics={{
                  'الثقب الأسود': selectedPreset.nameAr,
                  'الكتلة (كتلة شمسية)': selectedPreset.solarMasses,
                  'نصف قطر شفارتزشيلد': `${schwarzschildRadiusKm} كم`,
                  'مسافة المسبار': `${probeDistanceMultiplier.toFixed(2)} rs`,
                  'معدل سريان الزمن': `${(timeDilationFactor * 100).toFixed(1)}%`,
                  'الإزاحة نحو الأحمر': `+${gravitationalRedshift}`,
                }}
                hint={
                  probeDistanceMultiplier <= 1.15
                    ? 'تحذير: المسبار عند حافة أفق الحدث! يتجمد الزمن ظاهرياً للراصد البعيد، وتشتد قوى المد الثقالية الممزقة للأجسام.'
                    : probeDistanceMultiplier <= 1.6
                    ? 'المسبار قرب كرة الفوتونات (r = 1.5 rs): الضوء نفسه يدور في مدارات دائرية غير مستقرة، ولا يمكن للبقاء هنا دون دفع صاروخي.'
                    : `عامل تمدد الزمن: dτ/dt = √(1 − rs/r). ساعة المسبار تدق بمعدل ${(timeDilationFactor * 100).toFixed(1)}% من سرعة ساعة الراصد البعيد.`
                }
              />
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: Theory */}
        <TabsContent value="theory" className="space-y-4">
          <Card className="rounded-3xl border border-border bg-card p-5 sm:p-6 space-y-4 text-muted-foreground leading-relaxed shadow-sm">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">النسبية العامة وهندسة الزمكان المنحني</h2>
            <p className="text-sm">
              وفقاً لنظرية النسبية العامة لأينشتاين (1915م)، لا يُعدّ الثقب الأسود مجرد جرم ذي جاذبية مرتفعة، بل هو انحناء شديد في نسيج الزمكان يبلغ ذروته عند أفق الحدث.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-background rounded-2xl border border-border space-y-2">
                <h3 className="font-bold text-foreground text-sm">1. نصف قطر شفارتزشيلد</h3>
                <p className="text-sm font-mono text-primary font-bold" dir="ltr">
                  rs = 2GM / c²
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  نصف القطر الحرج الذي إذا انضغطت ضمنه كتلة الجرم M، تصبح سرعة الإفلات مساوية لسرعة الضوء تماماً، مشكّلاً أفق الحدث.
                </p>
              </div>
              <div className="p-4 bg-background rounded-2xl border border-border space-y-2">
                <h3 className="font-bold text-foreground text-sm">2. تمدد الزمن الثقالي</h3>
                <p className="text-sm font-mono text-primary font-bold" dir="ltr">
                  dτ / dt = √(1 − rs / r)
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  كلما اقترب المسبار من أفق الحدث (r → rs)، يقترب معدل الزمن الذاتي dτ/dt من الصفر بالنسبة لراصد بعيد، فيبدو المسبار متباطئاً حتى يكاد يتجمد عند الأفق.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: Quiz (100% Design Tokens) */}
        <TabsContent value="quiz" className="space-y-4">
          <Card className="rounded-3xl border border-border bg-card p-5 sm:p-6 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-accent text-primary shrink-0">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-bold text-foreground">
                      اختبار الفهم – فيزياء الثقوب السوداء وتمدد الزمن الثقالي
                    </h2>
                    <Badge variant="outline" className="border-border bg-background text-primary text-xs gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>الجولة {quizRound.roundNumber}</span>
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    بنك أسئلة متنوع ({BLACK_HOLE_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="border-border bg-background text-foreground text-xs">
                  السؤال {Math.min(currentQuestionIndex + 1, quizRound.questions.length)} من {quizRound.questions.length}
                </Badge>
                <Badge variant="outline" className="border-border bg-background text-success text-xs font-semibold">
                  النقاط: {quizScore} / {quizRound.questions.length}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetQuestions}
                  className="min-h-[38px] rounded-xl border-border bg-background text-foreground hover:bg-accent text-xs gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-primary" />
                  <span>أسئلة جديدة</span>
                </Button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>تقدم الجولة الحالية</span>
                <span>
                  تم استكشاف {quizRound.seenIds.length} من {BLACK_HOLE_QUIZ_BANK.length} سؤالاً
                </span>
              </div>
              <div className="w-full h-2 bg-background border border-border rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary"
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
              <div className="px-3.5 py-2.5 rounded-xl bg-accent border border-primary/30 text-foreground text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0 text-primary" />
                <span>تم تحميل مجموعة جديدة ومختلفة من الأسئلة للجولة {quizRound.roundNumber}.</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {!isQuizComplete && currentQuestion ? (
                <motion.div
                  key={`${quizRound.roundNumber}-${currentQuestion.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="p-4 sm:p-5 bg-background rounded-2xl border border-border space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Badge variant="outline" className="border-border bg-card text-primary text-xs">
                      {currentQuestion.topic}
                    </Badge>
                    <span className="text-xs text-muted-foreground">سؤال رقم {currentQuestion.id}</span>
                  </div>

                  <p className="font-bold text-foreground text-sm sm:text-base leading-relaxed">
                    {currentQuestion.question}
                  </p>

                  <div className="space-y-2.5">
                    {currentQuestion.options.map((option, idx) => {
                      const isSelected = quizAnswer === idx;
                      const isCorrect = idx === currentQuestion.correctAnswer;

                      let btnStyle = 'bg-card border-border text-foreground hover:bg-accent';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-success/10 border-success text-foreground font-bold';
                        } else if (isSelected) {
                          btnStyle = 'bg-destructive/10 border-destructive text-foreground';
                        } else {
                          btnStyle = 'bg-card border-border text-muted-foreground opacity-75';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => handleQuizSubmit(idx)}
                          className={`w-full min-h-[48px] text-right p-3.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-center justify-between gap-3 ${btnStyle}`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border border-border bg-background text-foreground">
                              {OPTION_LABELS[idx] ?? idx + 1}
                            </span>
                            <span className="flex-1 leading-relaxed">{option}</span>
                          </div>
                          {quizSubmitted && isCorrect && <CheckCircle2 className="w-5 h-5 text-success shrink-0" />}
                          {quizSubmitted && isSelected && !isCorrect && (
                            <XCircle className="w-5 h-5 text-destructive shrink-0" />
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
                            ? 'bg-success/10 border-success/40 text-foreground'
                            : 'bg-destructive/10 border-destructive/40 text-foreground'
                        }`}
                      >
                        <div className="font-bold mb-1.5 flex items-center gap-1.5 text-sm">
                          {quizAnswer === currentQuestion.correctAnswer ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                              <span>إجابة صحيحة!</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-destructive shrink-0" />
                              <span>إجابة غير صحيحة — التفسير العلمي:</span>
                            </>
                          )}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{currentQuestion.explanation}</p>
                      </div>

                      <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                        <Button
                          variant="outline"
                          onClick={handleResetQuestions}
                          className="min-h-[42px] rounded-xl border-border bg-card text-foreground hover:bg-accent text-xs gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-primary" />
                          <span>مجموعة أسئلة جديدة</span>
                        </Button>
                        <Button
                          onClick={handleNextQuestion}
                          className="min-h-[42px] px-5 rounded-xl font-bold text-xs sm:text-sm gap-2"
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
                  className="p-6 bg-background rounded-2xl border border-border text-center space-y-4"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-accent text-primary flex items-center justify-center">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-extrabold text-foreground">
                      {quizScore === quizRound.questions.length
                        ? 'إتقان كامل لفيزياء الثقوب السوداء وتمدد الزمن الثقالي!'
                        : 'أداء جيد! يمكنك تعزيز فهمك بجولة جديدة بأسئلة مختلفة.'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      النتيجة:{' '}
                      <span className="font-bold text-primary">
                        {quizScore} من {quizRound.questions.length}
                      </span>{' '}
                      ({Math.round((quizScore / quizRound.questions.length) * 100)}%) في الجولة {quizRound.roundNumber}
                    </p>
                  </div>
                  <Button
                    onClick={handleResetQuestions}
                    className="min-h-[44px] px-6 rounded-xl font-bold text-sm gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إعادة الاختبار بأسئلة جديدة</span>
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
