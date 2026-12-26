import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  RotateCcw,
  Maximize2,
  Minimize2,
  BookOpen,
  Target,
  CheckCircle2,
  ArrowRight,
  X,
  Activity,
  Flame,
  Calculator,
  RefreshCw,
  HelpCircle,
  Check,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import PhetCredit from '@/components/simulations/PhetCredit';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizSlot {
  bankIndex: number;
  optionOrder: number[];
}

interface GravityPreset {
  id: string;
  label: string;
  value: number;
}

const GRAVITY_PRESETS: GravityPreset[] = [
  { id: 'moon', label: 'القمر (1.6 m/s²)', value: 1.6 },
  { id: 'earth', label: 'الأرض (9.8 m/s²)', value: 9.8 },
  { id: 'jupiter', label: 'المشتري (24.8 m/s²)', value: 24.8 },
];

const DEFAULT_CALC = {
  mass: 60,
  initialHeight: 6,
  currentHeight: 0,
  gravity: 9.8,
  frictionPercent: 0,
};

const QUIZ_ROUND_SIZE = 6;

const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: 'أين تكون السرعة اللحظية والطاقة الحركية للمتزلج أكبر ما يمكن في المسار المقعر المنحني عديم الاحتكاك؟',
    options: [
      'عند أعلى نقطة على حافة المسار',
      'عند أدنى نقطة في قاع المسار حيث تكون طاقة الوضع في حدها الأدنى',
      'في منتصف المسار تماماً بين القمة والقاع',
      'السرعة ثابتة في جميع نقاط المسار',
    ],
    correctIndex: 1,
    explanation:
      'وفقاً لقانون حفظ الطاقة الميكانيكية، تتحول طاقة الوضع التثاقلية بالكامل إلى طاقة حركية عند أخفض نقطة في المسار، فتصل السرعة إلى قيمتها القصوى.',
  },
  {
    id: 2,
    question: 'عند تفعيل قوة الاحتكاك بين عجلات لوح التزلج والمسار، ماذا يحدث للطاقة الكلية للنظام؟',
    options: [
      'تختفي الطاقة كلياً وتفنى',
      'تزداد الطاقة الميكانيكية تدريجياً',
      'تبقى الطاقة الكلية محفوظة، ولكن يتحول جزء من الطاقة الميكانيكية إلى طاقة حرارية',
      'تتحول الطاقة الميكانيكية إلى طاقة نووية',
    ],
    correctIndex: 2,
    explanation:
      'الطاقة لا تفنى ولا تستحدث من العدم؛ الاحتكاك يبذل شغلاً سالباً يحول الطاقة الميكانيكية (الحركية والوضعية) إلى طاقة حرارية مع بقاء المجموع الكلي ثابتاً.',
  },
  {
    id: 3,
    question: 'إذا تضاعفت كتلة المتزلج في غياب الاحتكاك، ماذا يحدث لأقصى ارتفاع يبلغه على الطرف المقابل من المسار؟',
    options: [
      'يصل إلى نصف الارتفاع فقط',
      'يصل إلى نفس الارتفاع الأصلي تماماً لأن الكتلة تختصر من طرفي معادلة الطاقة',
      'يصل إلى ضعف الارتفاع السابق',
      'يتوقف عند القاع ولا يستطيع الصعود',
    ],
    correctIndex: 1,
    explanation:
      'من معادلة حفظ الطاقة: m·g·h = 0.5·m·v²، تختصر الكتلة m من الطرفين، لذا فإن أقصى ارتفاع والسرعة مستقلان عن كتلة المتزلج في غياب الاحتكاك.',
  },
  {
    id: 4,
    question: 'إذا تضاعفت كتلة المتزلج وهو عند الارتفاع نفسه فوق سطح الإسناد، فماذا يحدث لطاقة وضعه التثاقلية (Ep)؟',
    options: [
      'تبقى ثابتة لا تتغير',
      'تقل إلى النصف',
      'تتضاعف إلى مثلي قيمتها',
      'تزداد إلى أربعة أمثال قيمتها',
    ],
    correctIndex: 2,
    explanation:
      'تُحسب طاقة الوضع من العلاقة Ep = m·g·h، فهي تتناسب طردياً مع الكتلة m عند ثبات الجاذبية والارتفاع، لذا تتضاعف عند مضاعفة الكتلة.',
  },
  {
    id: 5,
    question: 'عند تحرير المتزلج من السكون ومن نفس الارتفاع دون احتكاك، أين تكون سرعته القصوى عند القاع أكبر ما يمكن؟',
    options: [
      'على سطح القمر (g = 1.6 م/ث²)',
      'على سطح الأرض (g = 9.8 م/ث²)',
      'على سطح المشتري (g = 24.8 م/ث²)',
      'تكون السرعة القصوى متساوية على جميع الكواكب',
    ],
    correctIndex: 2,
    explanation:
      'تُعطى السرعة عند القاع بالعلاقة v = √(2·g·h)، وكلما زاد تسارع الجاذبية g زادت السرعة القصوى، ولذلك تكون أكبر على المشتري.',
  },
  {
    id: 6,
    question: 'متزلج كتلته 60 كغ يقف ساكناً عند ارتفاع 5 أمتار عن سطح الإسناد (بافتراض g = 10 م/ث²). ما مقدار طاقة وضعه التثاقلية؟',
    options: ['300 جول', '600 جول', '3000 جول', '6000 جول'],
    correctIndex: 2,
    explanation: 'بتطبيق القانون Ep = m·g·h نجد: Ep = 60 × 10 × 5 = 3000 جول.',
  },
  {
    id: 7,
    question: 'حُرّر متزلج من السكون من ارتفاع 5 أمتار على مسار أملس عديم الاحتكاك (g = 10 م/ث²). كم تبلغ سرعته عند الوصول إلى القاع (h = 0)؟',
    options: ['5 م/ث', '10 م/ث', '25 م/ث', '50 م/ث'],
    correctIndex: 1,
    explanation: 'من حفظ الطاقة: v = √(2·g·h) = √(2 × 10 × 5) = √100 = 10 م/ث.',
  },
  {
    id: 8,
    question: 'إذا انطلق المتزلج من السكون على مسار عديم الاحتكاك ووصل إلى منتصف الارتفاع الابتدائي (h = 0.5·h₀)، فما العلاقة بين طاقته الحركية وطاقة وضعه عند تلك النقطة؟',
    options: [
      'الطاقة الحركية تساوي طاقة الوضع وكل منهما يساوي نصف الطاقة الكلية',
      'الطاقة الحركية تساوي صفراً وطاقة الوضع عظمى',
      'الطاقة الحركية تساوي ضعف طاقة الوضع',
      'طاقة الوضع تساوي ثلاثة أمثال الطاقة الحركية',
    ],
    correctIndex: 0,
    explanation:
      'عند منتصف الارتفاع تنخفض طاقة الوضع إلى نصف قيمتها الابتدائية، ويتحول النصف الآخر بالكامل إلى طاقة حركية، فيكون Ek = Ep = 0.5·E_total.',
  },
  {
    id: 9,
    question: 'إذا تضاعفت سرعة المتزلج مرتين (من v إلى 2v) مع ثبات كتلته، فكيف تتغير طاقته الحركية (Ek)؟',
    options: [
      'تتضاعف مرتين',
      'تتضاعف أربع مرات',
      'تبقى ثابتة',
      'تقل إلى الربع',
    ],
    correctIndex: 1,
    explanation:
      'لأن الطاقة الحركية تتناسب طردياً مع مربع السرعة (Ek = 0.5·m·v²)، فإن مضاعفة السرعة تجعل الطاقة الحركية تزداد بمقدار 2² = 4 مرات.',
  },
  {
    id: 10,
    question: 'في مسار عديم الاحتكاك، إذا حُرّر المتزلج من السكون من ارتفاع h₀، هل يمكنه الصعود إلى قمة ارتفاعها أكبر من h₀ دون دفع إضافي؟',
    options: [
      'نعم، إذا زادت كتلته أثناء الحركة',
      'نعم، إذا كان المسار شديد الانحدار',
      'لا، لأن ذلك يتطلب طاقة وضع أكبر من الطاقة الميكانيكية الكلية المتاحة للنظام',
      'نعم، فقط عند تقليل تسارع الجاذبية',
    ],
    correctIndex: 2,
    explanation:
      'الطاقة الميكانيكية الكلية تساوي m·g·h₀، ولأن الطاقة الحركية لا يمكن أن تكون سالبة، فإن أقصى ارتفاع يمكن بلوغه لا يتجاوز h₀.',
  },
  {
    id: 11,
    question: 'في وجود احتكاك على مسار مقعر، لماذا يتوقف المتزلج في النهاية عند أخفض نقطة في المسار؟',
    options: [
      'لأن الجاذبية تنعدم في القاع',
      'لأن الاحتكاك يحول الطاقة الميكانيكية تدريجياً إلى طاقة حرارية حتى تنعدم الطاقة الحركية ويستقر عند أدنى طاقة وضع',
      'لأن كتلة المتزلج تزداد مع الزمن',
      'لأن الطاقة الكلية تصبح صفراً',
    ],
    correctIndex: 1,
    explanation:
      'يستمر الاحتكاك في تبديد الطاقة الميكانيكية إلى حرارة في كل ذبذبة حتى تنعدم الطاقة الحركية ويستقر المتزلج في وضع الاتزان الأدنى.',
  },
  {
    id: 12,
    question: 'إذا انتقل متزلج من السكون بين الارتفاعين نفسيهما على مسارين عديمي الاحتكاك أحدهما شديد الانحدار والآخر لطيف الانحدار، فماذا نستنتج عن سرعته عند القاع؟',
    options: [
      'تكون أكبر بكثير على المسار شديد الانحدار',
      'تكون أكبر على المسار لطيف الانحدار',
      'تكون متساوية في المسارين لأن الجاذبية قوة محافظة والسرعة تعتمد على فرق الارتفاع الرأسي فقط',
      'لا يمكن تحديدها دون معرفة طول المسار',
    ],
    correctIndex: 2,
    explanation:
      'الجاذبية قوة محافظة، لذا فإن التغير في طاقة الوضع يعتمد فقط على فرق الارتفاع الرأسي Δh لا على شكل المسار، فتكون السرعة النهائية متساوية.',
  },
  {
    id: 13,
    question: 'عند رفع خط مستوى الإسناد (Reference Height) في المحاكاة مع بقاء حركة المتزلج كما هي، أي كمية مما يأتي تتغير قيمتها المقاسة؟',
    options: [
      'سرعة المتزلج اللحظية',
      'الطاقة الحركية (Ek)',
      'قيمة طاقة الوضع التثاقلية المقاسة (Ep) عند كل نقطة',
      'التغير في طاقة الوضع (ΔEp) بين نقطتين',
    ],
    correctIndex: 2,
    explanation:
      'طاقة الوضع كمية نسبية تعتمد على اختيار مستوى الإسناد (h = 0)، أما السرعة والطاقة الحركية وفرق طاقة الوضع ΔEp فلا تتأثر بتغيير مستوى الإسناد.',
  },
  {
    id: 14,
    question: 'ما وحدة القياس الدولية (SI) للطاقة الحركية وطاقة الوضع والطاقة الحرارية؟',
    options: [
      'النيوتن (N)',
      'الواط (W)',
      'الجول (J) ويكافئ كغ·م²/ث²',
      'الباسكال (Pa)',
    ],
    correctIndex: 2,
    explanation:
      'تُقاس جميع أشكال الطاقة في النظام الدولي بوحدة الجول (J)، حيث 1 جول = 1 نيوتن·متر = 1 كغ·م²/ث².',
  },
  {
    id: 15,
    question: 'في مخطط الأعمدة البيانية للطاقة على مسار عديم الاحتكاك، ماذا تلاحظ على عمود «الطاقة الكلية» أثناء صعود المتزلج وهبوطه؟',
    options: [
      'يرتفع عند القمة وينخفض عند القاع',
      'ينخفض عند القمة ويرتفع عند القاع',
      'يبقى ارتفاعه ثابتاً تماماً طوال الحركة بينما تتبادل الطاقة الحركية وطاقة الوضع قيمهما',
      'يتناقص تدريجياً حتى يصل إلى الصفر',
    ],
    correctIndex: 2,
    explanation:
      'في غياب القوى غير المحافظة، يبقى مجموع Ek + Ep ثابتاً في كل لحظة، لذا يظل عمود الطاقة الكلية ثابت الارتفاع.',
  },
];

const LAB_MISSIONS = [
  {
    id: 'm1',
    title: 'التحقق من حفظ الطاقة الميكانيكية',
    target:
      'اضبط الاحتكاك على (معدوم)، ثم حرر المتزلج من قمة المسار وراقب ثبات عمود الطاقة الكلية في المخطط البياني.',
    condition: 'بقاء مجموع الطاقة الحركية والوضعية ثابتاً طوال مسار التذبذب.',
  },
  {
    id: 'm2',
    title: 'تأثير تسارع الجاذبية الكونية',
    target:
      'قارن بين حركة المتزلج وسرعته عند التبديل بين بيئات الجاذبية: القمر (1.6 م/ث²)، الأرض (9.8 م/ث²)، والمشتري (24.8 م/ث²).',
    condition: 'ملاحظة ازدياد السرعة القصوى وتردد الحركة بزيادة تسارع الجاذبية.',
  },
  {
    id: 'm3',
    title: 'الاحتكاك والتبدد الحراري',
    target:
      'زد الاحتكاك تدريجياً وراقب تحول الطاقة الميكانيكية إلى طاقة حرارية حتى يسكن المتزلج في قاع المنحنى.',
    condition: 'تحول كامل الطاقة الميكانيكية إلى طاقة حرارية واستقرار المتزلج عند أدنى نقطة.',
  },
  {
    id: 'm4',
    title: 'استقلالية السرعة عن الكتلة',
    target:
      'في غياب الاحتكاك، غيّر كتلة المتزلج من الحد الأدنى إلى الحد الأقصى، وقارن أقصى ارتفاع وسرعة يبلغها عند القاع.',
    condition: 'تتضاعف قيمتا Ek و Ep مع الكتلة بينما تبقى السرعة وأقصى ارتفاع ثابتين.',
  },
];

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildQuizRound(
  bank: QuizQuestion[],
  size: number,
  seenCounts: number[],
  previousIndices: number[] = [],
): QuizSlot[] {
  const prevSet = new Set(previousIndices);
  const pickedIndices = shuffleArray(bank.map((_, i) => i))
    .sort((a, b) => {
      const aPrev = prevSet.has(a) ? 1 : 0;
      const bPrev = prevSet.has(b) ? 1 : 0;
      if (aPrev !== bPrev) return aPrev - bPrev;
      return (seenCounts[a] ?? 0) - (seenCounts[b] ?? 0);
    })
    .slice(0, Math.min(bank.length, size));

  return pickedIndices.map((bankIndex) => ({
    bankIndex,
    optionOrder: shuffleArray(bank[bankIndex].options.map((_, i) => i)),
  }));
}

const EnergySkateParkSimulation: React.FC = () => {
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const seenQuestionsRef = useRef<number[]>([]);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'theory' | 'calculator' | 'missions' | 'quiz'>('theory');
  const [iframeKey, setIframeKey] = useState(0);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [iframeLoadSlow, setIframeLoadSlow] = useState(false);
  const [iframeLoadError, setIframeLoadError] = useState(false);

  // Track slow loading for the ~4.9 MB simulation bundle
  useEffect(() => {
    setIsIframeLoading(true);
    setIframeLoadSlow(false);
    setIframeLoadError(false);
    const timer = window.setTimeout(() => {
      setIframeLoadSlow(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [iframeKey]);

  // Interactive Energy Calculator state
  const [mass, setMass] = useState(DEFAULT_CALC.mass);
  const [initialHeight, setInitialHeight] = useState(DEFAULT_CALC.initialHeight);
  const [currentHeight, setCurrentHeight] = useState(DEFAULT_CALC.currentHeight);
  const [gravity, setGravity] = useState(DEFAULT_CALC.gravity);
  const [frictionPercent, setFrictionPercent] = useState(DEFAULT_CALC.frictionPercent);

  // Missions completion state
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});

  // Quiz state (supports retries with fresh questions from the 15-question bank)
  const [quizRoundNumber, setQuizRoundNumber] = useState(1);
  const [quizSlots, setQuizSlots] = useState<QuizSlot[]>(() =>
    buildQuizRound(QUIZ_BANK, QUIZ_ROUND_SIZE, [])
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Sync fullscreen state with browser fullscreenchange events (including Esc key)
  useEffect(() => {
    const syncFullscreen = () => {
      const fsElement =
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      setIsFullscreen(Boolean(fsElement));
    };

    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Close drawer with Escape key when open
  useEffect(() => {
    if (!isGuideOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsGuideOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGuideOpen]);

  // Keep currentHeight logically bounded by initialHeight
  useEffect(() => {
    if (currentHeight > initialHeight) {
      setCurrentHeight(initialHeight);
    }
  }, [initialHeight, currentHeight]);

  // Active round questions with shuffled options
  const activeQuizQuestions = useMemo(() => {
    return quizSlots.map(({ bankIndex, optionOrder }) => {
      const q = QUIZ_BANK[bankIndex];
      return {
        ...q,
        options: optionOrder.map((o) => q.options[o]),
        correctIndex: optionOrder.indexOf(q.correctIndex),
      };
    });
  }, [quizSlots]);

  // Deterministic energy physics calculation for the interactive calculator
  const energyMetrics = useMemo(() => {
    const clampedH = Math.min(currentHeight, initialHeight);
    const totalEnergy = mass * gravity * initialHeight;
    const potentialEnergy = mass * gravity * clampedH;
    const availableForMotion = Math.max(0, totalEnergy - potentialEnergy);
    const thermalEnergy = availableForMotion * (frictionPercent / 100);
    const kineticEnergy = Math.max(0, availableForMotion - thermalEnergy);
    const speed = mass > 0 ? Math.sqrt((2 * kineticEnergy) / mass) : 0;

    const safeTotal = totalEnergy > 0 ? totalEnergy : 1;
    return {
      totalEnergy,
      potentialEnergy,
      kineticEnergy,
      thermalEnergy,
      speed,
      epPct: Math.min(100, (potentialEnergy / safeTotal) * 100),
      ekPct: Math.min(100, (kineticEnergy / safeTotal) * 100),
      thPct: Math.min(100, (thermalEnergy / safeTotal) * 100),
    };
  }, [mass, initialHeight, currentHeight, gravity, frictionPercent]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen errors if blocked by browser policy
    } finally {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  };

  const handleResetIframe = () => {
    setIframeKey((prev) => prev + 1);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleResetCalculator = () => {
    setMass(DEFAULT_CALC.mass);
    setInitialHeight(DEFAULT_CALC.initialHeight);
    setCurrentHeight(DEFAULT_CALC.currentHeight);
    setGravity(DEFAULT_CALC.gravity);
    setFrictionPercent(DEFAULT_CALC.frictionPercent);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleToggleMission = (missionId: string) => {
    setCompletedMissions((prev) => ({ ...prev, [missionId]: !prev[missionId] }));
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleResetMissions = () => {
    setCompletedMissions({});
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleAnswerQuiz = (qId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleSubmitQuiz = () => {
    let score = 0;
    activeQuizQuestions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === activeQuizQuestions.length) {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleRetryNewRound = () => {
    const previousIndices = quizSlots.map((slot) => slot.bankIndex);
    quizSlots.forEach((slot) => {
      seenQuestionsRef.current[slot.bankIndex] =
        (seenQuestionsRef.current[slot.bankIndex] ?? 0) + 1;
    });
    setQuizSlots(
      buildQuizRound(QUIZ_BANK, QUIZ_ROUND_SIZE, seenQuestionsRef.current, previousIndices),
    );
    setQuizRoundNumber((prev) => prev + 1);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const handleRetrySameRound = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    try {
      labSound?.click();
    } catch {
      // ignore audio error
    }
  };

  const answeredCount = activeQuizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const completedMissionsCount = LAB_MISSIONS.filter((m) => completedMissions[m.id]).length;
  const fullscreenLabel = isFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة';

  return (
    <div
      className="h-[100dvh] w-full bg-background text-foreground flex flex-col overflow-hidden"
      dir="rtl"
    >
      {/* Top Laboratory Workbench Bar */}
      <header className="min-h-14 py-2 bg-card border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30">
        {/* Right side: Back button & Lab Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/experiments')}
            className="shrink-0 gap-1.5 text-xs px-2.5 min-h-[40px] rounded-xl border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">العودة لدليل التجارب</span>
            <span className="sm:hidden">رجوع</span>
          </Button>

          <div className="h-5 w-px bg-border hidden sm:block shrink-0" />

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-xs sm:text-sm text-foreground truncate">
                  حديقة التزلج وحفظ الطاقة
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-semibold border border-border hidden md:inline shrink-0">
                  مختبر آفاق العلم 2.0
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate hidden lg:block">
                حفظ الطاقة الميكانيكية (E = Eₖ + Eₚ) • تحول الطاقة الحركية والوضعية • تأثير الاحتكاك والجاذبية
              </p>
            </div>
          </div>
        </div>

        {/* Left side: Quick Workbench Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Button
            variant="default"
            size="sm"
            onClick={() => setIsGuideOpen(true)}
            className="min-h-[40px] px-2.5 sm:px-3 text-xs gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">دليل ومهمات التجربة</span>
            <span className="sm:hidden">الدليل</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetIframe}
            className="min-h-[40px] min-w-[40px] p-0 rounded-xl border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground shrink-0"
            title="إعادة تشغيل التجربة"
            aria-label="إعادة تشغيل التجربة"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleFullscreen}
            className="min-h-[40px] min-w-[40px] p-0 rounded-xl border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground shrink-0"
            title={fullscreenLabel}
            aria-label={fullscreenLabel}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Main Simulation Viewport */}
      <main className="flex-1 min-h-0 w-full bg-background relative overflow-hidden">
        {isIframeLoading && !iframeLoadError && (
          <div className="absolute inset-0 z-20 bg-background/95 flex flex-col items-center justify-center p-6 text-center gap-3">
            <Loader2 className="w-9 h-9 text-primary animate-spin" />
            <p className="text-sm font-bold text-foreground">جارٍ تحميل محاكاة حديقة التزلج التفاعلية...</p>
            <p className="text-xs text-muted-foreground max-w-sm">
              {iframeLoadSlow
                ? 'يبدو أن الاتصال بطيء بعض الشيء (حجم المحاكاة نحو 5 ميجابايت). يمكنك الانتظار قليلاً أو إعادة المحاولة.'
                : 'يُرجى الانتظار لحظات حتى تجهز بيئة التجربة بالكامل.'}
            </p>
            {iframeLoadSlow && (
              <Button variant="outline" size="sm" onClick={handleResetIframe} className="min-h-[40px] gap-1.5 text-xs">
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة تحميل المحاكاة
              </Button>
            )}
          </div>
        )}

        {iframeLoadError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 bg-background">
            <AlertTriangle className="w-10 h-10 text-destructive" />
            <p className="text-sm font-bold text-foreground">تعذّر تحميل محاكاة حديقة التزلج</p>
            <p className="text-xs text-muted-foreground max-w-sm">
              تحقق من اتصالك بالإنترنت ثم أعد المحاولة، أو افتح «دليل ومهمات التجربة» لاستخدام حاسبة الطاقة والاختبار التفاعلي.
            </p>
            <Button size="sm" onClick={handleResetIframe} className="min-h-[40px] gap-1.5 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة المحاولة
            </Button>
          </div>
        ) : (
          <iframe
            key={iframeKey}
            ref={iframeRef}
            src="/simulations/energy-skate-park.html?initialScreen=1"
            title="حديقة التزلج وحفظ الطاقة | منصة آفاق العلم 2.0"
            className="w-full h-full border-0 block"
            allow="fullscreen; autoplay; clipboard-write"
            loading="eager"
            onLoad={() => {
              setIsIframeLoading(false);
              setIframeLoadSlow(false);
            }}
            onError={() => {
              setIsIframeLoading(false);
              setIframeLoadError(true);
            }}
          />
        )}
      </main>

      <PhetCredit />

      {/* Slide-over Lab Manual Drawer */}
      <AnimatePresence>
        {isGuideOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-start bg-foreground/40 backdrop-blur-sm"
            onClick={() => setIsGuideOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="الدليل العلمي والتحديات المعملية"
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg h-full bg-card text-foreground border-l border-border shadow-2xl flex flex-col text-right overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-border flex items-center justify-between gap-2 bg-card shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm text-foreground truncate">
                      الدليل العلمي والتحديات المعملية
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      حديقة التزلج وحفظ الطاقة الميكانيكية
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(false)}
                  aria-label="إغلاق الدليل العلمي"
                  title="إغلاق الدليل العلمي"
                  className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 p-2 bg-secondary/50 border-b border-border gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('theory')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    activeGuideTab === 'theory'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>الأساس العلمي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('calculator')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    activeGuideTab === 'calculator'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5 shrink-0" />
                  <span>حاسبة الطاقة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('missions')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    activeGuideTab === 'missions'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>المهمات ({completedMissionsCount}/{LAB_MISSIONS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    activeGuideTab === 'quiz'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>اختبار الفهم</span>
                </button>
              </div>

              {/* Drawer Content Area */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5 text-sm text-foreground">
                {/* Theory Tab */}
                {activeGuideTab === 'theory' && (
                  <div className="space-y-4">
                    <div className="bg-background border border-border p-4 rounded-xl space-y-2.5">
                      <h3 className="text-foreground font-bold flex items-center gap-2 text-sm">
                        <Activity className="w-4 h-4 text-primary shrink-0" />
                        قانون حفظ الطاقة الميكانيكية
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        في أي نظام معزول لا تؤثر فيه قوى غير محافظة (كالاحتكاك ومقاومة الهواء)، تظل الطاقة الميكانيكية الكلية ثابتة عند جميع نقاط المسار:
                      </p>
                      <div className="p-2.5 rounded-lg bg-card border border-border text-xs text-center text-primary font-bold flex items-center justify-center gap-2 flex-wrap">
                        <span className="font-mono" dir="ltr">
                          E<sub>total</sub> = E<sub>k</sub> + E<sub>p</sub>
                        </span>
                        <span>= مقدار ثابت</span>
                      </div>
                    </div>

                    <div className="bg-background border border-border p-4 rounded-xl space-y-3">
                      <h3 className="text-foreground font-bold flex items-center gap-2 text-sm">
                        <Zap className="w-4 h-4 text-primary shrink-0" />
                        الطاقة الحركية وطاقة الوضع والسرعة
                      </h3>
                      <ul className="text-xs space-y-2.5 text-muted-foreground">
                        <li className="space-y-1">
                          <div>
                            <strong className="text-foreground">طاقة الوضع التثاقلية (E<sub>p</sub>):</strong> ترتبط بكتلة المتزلج وتسارع الجاذبية وارتفاعه الرأسي h عن مستوى الإسناد:
                          </div>
                          <div className="font-mono text-foreground bg-card border border-border rounded-lg py-1.5 text-center" dir="ltr">
                            E<sub>p</sub> = m · g · h
                          </div>
                        </li>
                        <li className="space-y-1">
                          <div>
                            <strong className="text-foreground">الطاقة الحركية (E<sub>k</sub>):</strong> ترتبط بكتلة المتزلج ومربع سرعته اللحظية:
                          </div>
                          <div className="font-mono text-foreground bg-card border border-border rounded-lg py-1.5 text-center" dir="ltr">
                            E<sub>k</sub> = 0.5 · m · v²
                          </div>
                        </li>
                        <li className="space-y-1">
                          <div>
                            <strong className="text-foreground">السرعة في غياب الاحتكاك:</strong> عند الانطلاق من السكون من ارتفاع h₀، تختصر الكتلة وتصبح السرعة عند أي ارتفاع h:
                          </div>
                          <div className="font-mono text-foreground bg-card border border-border rounded-lg py-1.5 text-center" dir="ltr">
                            v = √(2 · g · (h₀ − h))
                          </div>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-background border border-border p-4 rounded-xl space-y-2">
                      <h3 className="text-foreground font-bold flex items-center gap-2 text-sm">
                        <Flame className="w-4 h-4 text-destructive shrink-0" />
                        الاحتكاك والتبدد الحراري
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        عند تفعيل الاحتكاك، تبذل قوة الاحتكاك شغلاً سالباً يحول الطاقة الميكانيكية تدريجياً إلى طاقة حرارية (E<sub>th</sub>). يبقى المجموع الكلي للطاقة محفوظاً (<span className="font-mono text-foreground" dir="ltr">E<sub>total</sub> = E<sub>k</sub> + E<sub>p</sub> + E<sub>th</sub></span>)، ولكن الطاقة الميكانيكية تتناقص حتى يتوقف المتزلج في أدنى نقطة.
                      </p>
                    </div>
                  </div>
                )}

                {/* Interactive Energy Calculator Tab */}
                {activeGuideTab === 'calculator' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-foreground">
                          حاسبة حفظ الطاقة التفاعلية
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          حرّك المنزلقات للتحقق من حسابات الطاقة والسرعة لحظياً
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResetCalculator}
                        className="h-8 px-2.5 text-xs gap-1.5 rounded-lg border-border bg-card text-foreground hover:bg-accent shrink-0"
                        title="إعادة ضبط قيم الحاسبة"
                        aria-label="إعادة ضبط قيم الحاسبة"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة ضبط</span>
                      </Button>
                    </div>

                    {/* Gravity Presets */}
                    <div className="bg-background border border-border p-3.5 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">بيئة الجاذبية (g)</span>
                        <span className="font-mono text-primary font-bold" dir="ltr">
                          {gravity.toFixed(1)} m/s²
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {GRAVITY_PRESETS.map((preset) => {
                          const isActive = Math.abs(gravity - preset.value) < 0.05;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setGravity(preset.value)}
                              className={`py-1.5 px-2 text-xs font-semibold rounded-lg border transition-colors ${
                                isActive
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-card text-foreground border-border hover:bg-accent'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                      <Slider
                        value={[gravity]}
                        min={1}
                        max={30}
                        step={0.2}
                        onValueChange={([val]) => setGravity(val)}
                        aria-label="تسارع الجاذبية"
                      />
                    </div>

                    {/* Sliders */}
                    <div className="bg-background border border-border p-3.5 rounded-xl space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">كتلة المتزلج (m)</span>
                          <span className="font-mono text-primary font-bold" dir="ltr">
                            {mass} kg
                          </span>
                        </div>
                        <Slider
                          value={[mass]}
                          min={20}
                          max={120}
                          step={5}
                          onValueChange={([val]) => setMass(val)}
                          aria-label="كتلة المتزلج"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">ارتفاع البداية من السكون (h₀)</span>
                          <span className="font-mono text-primary font-bold" dir="ltr">
                            {initialHeight.toFixed(1)} m
                          </span>
                        </div>
                        <Slider
                          value={[initialHeight]}
                          min={1}
                          max={10}
                          step={0.5}
                          onValueChange={([val]) => setInitialHeight(val)}
                          aria-label="ارتفاع البداية"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">الارتفاع الحالي للمتزلج (h)</span>
                          <span className="font-mono text-primary font-bold" dir="ltr">
                            {Math.min(currentHeight, initialHeight).toFixed(1)} m
                          </span>
                        </div>
                        <Slider
                          value={[Math.min(currentHeight, initialHeight)]}
                          min={0}
                          max={initialHeight}
                          step={0.5}
                          onValueChange={([val]) => setCurrentHeight(val)}
                          aria-label="الارتفاع الحالي"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">نسبة التبدد بالاحتكاك</span>
                          <span className="font-mono text-primary font-bold" dir="ltr">
                            {frictionPercent}%
                          </span>
                        </div>
                        <Slider
                          value={[frictionPercent]}
                          min={0}
                          max={100}
                          step={5}
                          onValueChange={([val]) => setFrictionPercent(val)}
                          aria-label="نسبة التبدد بالاحتكاك"
                        />
                      </div>
                    </div>

                    {/* Deterministic Outputs */}
                    <div className="bg-background border border-border p-4 rounded-xl space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="bg-card border border-border rounded-lg p-2.5">
                          <div className="text-xs text-muted-foreground">الطاقة الكلية (E<sub>total</sub>)</div>
                          <div className="text-sm font-bold text-foreground font-mono" dir="ltr">
                            {energyMetrics.totalEnergy.toFixed(0)} J
                          </div>
                        </div>
                        <div className="bg-card border border-border rounded-lg p-2.5">
                          <div className="text-xs text-muted-foreground">السرعة اللحظية (v)</div>
                          <div className="text-sm font-bold text-primary font-mono" dir="ltr">
                            {energyMetrics.speed.toFixed(2)} m/s
                          </div>
                        </div>
                      </div>

                      {/* Energy Distribution Bars */}
                      <div className="space-y-2.5 pt-1">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">طاقة الوضع (Ep)</span>
                            <span className="font-mono font-semibold text-foreground" dir="ltr">
                              {energyMetrics.potentialEnergy.toFixed(0)} J ({energyMetrics.epPct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all duration-150"
                              style={{ width: `${energyMetrics.epPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">الطاقة الحركية (Ek)</span>
                            <span className="font-mono font-semibold text-foreground" dir="ltr">
                              {energyMetrics.kineticEnergy.toFixed(0)} J ({energyMetrics.ekPct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full bg-success transition-all duration-150"
                              style={{ width: `${energyMetrics.ekPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">الطاقة الحرارية (E<sub>th</sub>)</span>
                            <span className="font-mono font-semibold text-foreground" dir="ltr">
                              {energyMetrics.thermalEnergy.toFixed(0)} J ({energyMetrics.thPct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full bg-destructive transition-all duration-150"
                              style={{ width: `${energyMetrics.thPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Missions Tab */}
                {activeGuideTab === 'missions' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground">
                        نفّذ التحديات التالية داخل المحاكاة ثم حدّد كل مهمة بعد إنجازها:
                      </p>
                      {completedMissionsCount > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetMissions}
                          className="h-8 px-2.5 text-xs gap-1 rounded-lg border-border bg-card text-foreground hover:bg-accent shrink-0"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>إعادة ضبط</span>
                        </Button>
                      )}
                    </div>

                    {LAB_MISSIONS.map((m, idx) => {
                      const done = Boolean(completedMissions[m.id]);
                      return (
                        <div
                          key={m.id}
                          className={`bg-background border p-4 rounded-xl space-y-2.5 transition-colors ${
                            done ? 'border-success' : 'border-border'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Target className="w-4 h-4 text-primary shrink-0" />
                              <span className="font-bold text-xs text-foreground">
                                المهمة {idx + 1}: {m.title}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleMission(m.id)}
                              aria-label={done ? `إلغاء إكمال ${m.title}` : `تحديد ${m.title} كمكتملة`}
                              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                                done
                                  ? 'bg-success/10 text-success border-success'
                                  : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent'
                              }`}
                            >
                              {done ? <Check className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              <span>{done ? 'مكتملة' : 'تأكيد'}</span>
                            </button>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{m.target}</p>
                          <div className="p-2.5 bg-card rounded-lg border border-border text-[11px] text-muted-foreground">
                            <span className="text-primary font-bold">معيار التحقق: </span>
                            {m.condition}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quiz Tab */}
                {activeGuideTab === 'quiz' && (
                  <div className="space-y-4">
                    {/* Quiz Header Bar */}
                    <div className="bg-background border border-border p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-foreground">
                          الجولة {quizRoundNumber} • {activeQuizQuestions.length} أسئلة من أصل {QUIZ_BANK.length} سؤالاً
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          تمت الإجابة على {answeredCount} من {activeQuizQuestions.length} • أسئلة جديدة في كل إعادة
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRetryNewRound}
                        className="h-8 px-2.5 text-xs gap-1.5 rounded-lg border-border bg-card text-foreground hover:bg-accent shrink-0"
                        title="توليد أسئلة جديدة"
                        aria-label="توليد أسئلة جديدة"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>أسئلة جديدة</span>
                      </Button>
                    </div>

                    {/* Questions List */}
                    {activeQuizQuestions.map((q, index) => (
                      <div
                        key={`${quizRoundNumber}-${q.id}`}
                        className="bg-background border border-border p-4 rounded-xl space-y-3"
                      >
                        <h3 className="text-xs font-bold text-foreground leading-relaxed">
                          {index + 1}. {q.question}
                        </h3>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;

                            let btnStyle =
                              'bg-card border-border text-foreground hover:bg-accent hover:text-accent-foreground';

                            if (quizSubmitted) {
                              if (isCorrect) {
                                btnStyle = 'bg-success/10 border-success text-foreground font-semibold';
                              } else if (isSelected) {
                                btnStyle = 'bg-destructive/10 border-destructive text-foreground';
                              } else {
                                btnStyle = 'bg-card border-border text-muted-foreground opacity-80';
                              }
                            } else if (isSelected) {
                              btnStyle = 'bg-primary text-primary-foreground border-primary font-semibold';
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() => handleAnswerQuiz(q.id, oIdx)}
                                className={`w-full text-right p-2.5 text-xs rounded-lg border transition-colors leading-relaxed ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-2.5 bg-card rounded-lg border border-border text-[11px] text-muted-foreground leading-relaxed">
                            <span className="text-primary font-bold">التفسير العلمي: </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Quiz Actions / Result */}
                    {!quizSubmitted ? (
                      <div className="space-y-2">
                        <Button
                          onClick={handleSubmitQuiz}
                          disabled={answeredCount < activeQuizQuestions.length}
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 rounded-xl"
                        >
                          {answeredCount < activeQuizQuestions.length
                            ? `أجب عن جميع الأسئلة أولاً (${answeredCount}/${activeQuizQuestions.length})`
                            : 'تسليم الإجابات وتقييم الفهم'}
                        </Button>
                        {answeredCount > 0 && (
                          <Button
                            variant="outline"
                            onClick={handleRetrySameRound}
                            className="w-full h-9 text-xs rounded-xl border-border bg-card text-foreground hover:bg-accent"
                          >
                            مسح الإجابات الحالية
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 bg-background border border-primary/40 rounded-xl text-center space-y-3">
                        <div className="space-y-1">
                          <h3 className="font-bold text-sm text-foreground">
                            النتيجة: {quizScore} من {activeQuizQuestions.length}
                          </h3>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {quizScore === activeQuizQuestions.length
                              ? 'أداء ممتاز! لقد استوعبت مبادئ حفظ الطاقة الميكانيكية بدقة عالية.'
                              : 'يمكنك مراجعة التفسيرات العلمية أعلاه ثم إعادة المحاولة بأسئلة جديدة لتحسين نتيجتك.'}
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Button
                            onClick={handleRetryNewRound}
                            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 rounded-xl gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>إعادة المحاولة بأسئلة جديدة</span>
                          </Button>
                          <Button
                            variant="outline"
                            onClick={handleRetrySameRound}
                            className="flex-1 h-10 text-xs rounded-xl border-border bg-card text-foreground hover:bg-accent gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>إعادة نفس الجولة</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnergySkateParkSimulation;
