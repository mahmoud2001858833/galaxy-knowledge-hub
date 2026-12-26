import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Atom, Waves, Play, Pause, RotateCcw, Maximize2, Minimize2, 
  Sparkles, BookOpen, Layers, Target, CheckCircle2, AlertCircle, 
  ArrowRight, X, HelpCircle, ExternalLink, Award, Lightbulb, Compass
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';
import PhetCredit from '@/components/simulations/PhetCredit';

// Physical constants & presets
const PLANCK_H = 6.62607015e-34; // J·s

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUESTIONS_PER_ROUND = 3;

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'ما الذي يحدث لنمط التداخل عند وضع كواشف لمعرفة المسار (Which-Way Detectors) على الشقين؟',
    options: [
      'يزداد وضوح نمط التداخل ويتضاعف عدد الأهداب',
      'يختفي نمط التداخل كلياً ويتحول إلى حزمتين كلاسيكيتين بسبب انهيار دالة الموجة',
      'تتحول الأهداب إلى ألوان قوس قزح فقط',
      'تتوقف الجسيمات عن الحركة تماماً'
    ],
    correctIndex: 1,
    explanation: 'وفقاً لمبدأ التكامل في ميكانيكا الكم، يؤدي قياس أو رصد مسار الجسيم إلى انهيار دالة الموجة (Wavefunction Collapse) وزوال خاصية التراكب الموجي.'
  },
  {
    id: 2,
    question: 'حسب معادلة دي برولي (λ = h / p)، إذا زادت سرعة الإلكترونات المنبعثة، فماذا يحدث لطول موجتها؟',
    options: [
      'يزداد الطول الموجي وتتباعد أهداب التداخل',
      'يقل الطول الموجي وتتقارب أهداب التداخل',
      'يبقى الطول الموجي ثابتاً دائماً',
      'يصبح الطول الموجي سالباً'
    ],
    correctIndex: 1,
    explanation: 'العلاقة بين الطول الموجي λ والزخم p عكسية (λ = h / mv). بزيادة السرعة يزداد الزخم، فيقل الطول الموجي وتتقارب أهداب التداخل على الشاشة.'
  },
  {
    id: 3,
    question: 'عند إطلاق الجسيمات واحداً تلو الآخر بمعدل بطيء جداً، ما الذي يتشكل على شاشة الكاشف بمرور الوقت؟',
    options: [
      'حزمتان متوازيتان فقط تشبهان مسار الرصاصات الكلاسيكية',
      'توزيع عشوائي متجانس لا يحمل أي نمط منظم',
      'يتراكم نمط تداخل موجي كامل يثبت أن كل جسيم يتداخل مع ذاته احتمالياً',
      'تختفي الشاشة ولا تسجل أي نقطة'
    ],
    correctIndex: 2,
    explanation: 'كل جسيم يعبر كلا الشقين كدالة موجية احتمالية ويتداخل مع نفسه، وتتراكم نقاط الارتطام الفردية لتشكل نمط تداخل دي برولي الشهير.'
  },
  {
    id: 4,
    question: 'عند مقارنة ذرات الهيليوم بالإلكترونات عند السرعة نفسها، كيف تختلف أهداب التداخل الناتجة لكل منهما؟',
    options: [
      'تكون أهداب ذرات الهيليوم أكثر تقارباً لأن كتلتها أكبر فيكون طول موجتها أقصر',
      'تكون أهداب ذرات الهيليوم أكثر تباعداً لأن كتلتها أكبر فيزداد طول موجتها',
      'يكون تباعد الأهداب متطابقاً تماماً لأن السرعة متساوية',
      'ذرات الهيليوم لا تمتلك أي خاصية موجية ولا تكوّن أهداباً مطلقاً'
    ],
    correctIndex: 0,
    explanation: 'من علاقة دي برولي λ = h / (m · v)، كلما زادت الكتلة m عند ثبات السرعة v قلّ الطول الموجي λ، وبالتالي يقل تباعد الأهداب Δy على الشاشة.'
  },
  {
    id: 5,
    question: 'وفقاً لقانون تباعد الأهداب Δy = (λ · L) / d، ماذا يحدث للمسافة بين الأهداب المضيئة عند زيادة المسافة بين الشقين (d)؟',
    options: [
      'تزداد المسافة بين الأهداب طردياً مع d',
      'لا تتأثر المسافة بين الأهداب بتغير d',
      'تقل المسافة بين الأهداب وتتقارب الأهداب أكثر على الشاشة',
      'يتحول التداخل البناء إلى تداخل هدام في جميع النقاط'
    ],
    correctIndex: 2,
    explanation: 'تتناسب المسافة بين الأهداب Δy عكسياً مع البعد بين الشقين d؛ لذلك فإن زيادة d تؤدي إلى تقارب أهداب التداخل على شاشة الكاشف.'
  },
  {
    id: 6,
    question: 'إذا أبعدنا شاشة الكاشف عن حاجز الشقين (زيادة المسافة L) مع ثبات باقي المتغيرات، فماذا نلاحظ على نمط التداخل؟',
    options: [
      'تختفي الأهداب المركزية وتبقى الأهداب الطرفية فقط',
      'تتقارب الأهداب وتندمج في نقطة واحدة',
      'ينخفض الطول الموجي للجسيمات تلقائياً',
      'تزداد المسافة الفاصلة بين الأهداب المضيئة (يتوسع نمط التداخل)'
    ],
    correctIndex: 3,
    explanation: 'تتناسب المسافة بين الأهداب Δy طردياً مع البعد بين الشقين والشاشة L وفق العلاقة Δy = (λ · L) / d، لذا تتسع الفواصل بين الأهداب بزيادة L.'
  },
  {
    id: 7,
    question: 'متى يتكون هدب مضيء (تداخل بنّاء) على شاشة الكاشف في تجربة الشق المزدوج؟',
    options: [
      'عندما يكون فرق المسار بين الموجتين الصادرتين من الشقين عدداً صحيحاً من الأطوال الموجية (nλ)',
      'عندما يكون فرق المسار بين الموجتين نصف طول موجي فقط (λ/2)',
      'عندما يُغلق أحد الشقين بالكامل',
      'عندما تتوقف الجسيمات قبل وصولها إلى الشاشة'
    ],
    correctIndex: 0,
    explanation: 'يحدث التداخل البنّاء عندما تلتقي الموجتان بالطور نفسه، أي عندما يساوي فرق المسار مضاعفاً صحيحاً للطول الموجي (nλ)، فتُقوّي كل موجة الأخرى.'
  },
  {
    id: 8,
    question: 'ماذا يحدث لنمط التداخل إذا أُغلق أحد الشقين وبقي شق واحد فقط مفتوحاً؟',
    options: [
      'يصبح نمط التداخل أكثر حدة وتزداد عدد الأهداب الرفيعة',
      'تتضاعف شدة التداخل البناء بين الشقين',
      'يتوقف وصول جميع الجسيمات إلى الشاشة',
      'تختفي أهداب تداخل الشق المزدوج ويظهر نمط حيود شق مفرد فقط'
    ],
    correctIndex: 3,
    explanation: 'تنشأ أهداب تداخل الشق المزدوج من تراكب موجتين قادمتين من شقين مختلفين؛ وبإغلاق أحد الشقين يزول هذا التراكب ويبقى نمط حيود الشق الواحد.'
  },
  {
    id: 9,
    question: 'كيف تتجلى «ازدواجية الموجة والجسيم» في تجربة الشق المزدوج الكمية؟',
    options: [
      'يتحرك الجسيم دائماً ككرة صلبة ثم يتحول إلى موجة فقط بعد اصطدامه بالشاشة',
      'ينتشر الكيان الكمي كموجة احتمالية تعبر الشقين معاً، لكنه يُرصد على الشاشة كنقطة موضعية محددة',
      'تظهر الطبيعة الموجية في الفراغ فقط والطبيعة الجسيمية في السوائل فقط',
      'لا يمكن للجسيم الواحد أن يمتلك صفتين موجية وجسيمية في التجربة نفسها'
    ],
    correctIndex: 1,
    explanation: 'يظهر السلوك الموجي أثناء الانتشار والتداخل عبر الشقين، بينما يظهر السلوك الجسيمي عند لحظة القياس والارتطام بالشاشة كوميض نقطي مفرد.'
  },
  {
    id: 10,
    question: 'في ميكانيكا الكم، ماذا يمثل مربع سعة الدالة الموجية |ψ|² عند نقطة معينة على شاشة الكاشف؟',
    options: [
      'الكتلة الحقيقية للجسيم عند تلك النقطة',
      'الشحنة الكهربائية المتراكمة على الشقين',
      'كثافة احتمالية رصد الجسيم وارتطامه عند تلك النقطة',
      'درجة حرارة شاشة الكاشف بوحدة الكلفن'
    ],
    correctIndex: 2,
    explanation: 'وفق قاعدة بورن (Born Rule)، يحدد المقدار |ψ|² احتمالية العثور على الجسيم في موضع محدد؛ لذا تكثر الارتطامات عند القمم وتنعدم عند العقد.'
  },
  {
    id: 11,
    question: 'أي من العبارات التالية صحيحة عند مقارنة تداخل الفوتونات بتداخل الجسيمات المادية كالإلكترونات والنيوترونات؟',
    options: [
      'كلاهما يُظهر ازدواجية موجة-جسيم ويكوّن نمط تداخل عند عدم رصد المسار',
      'الفوتونات فقط تكوّن نمط تداخل لأنها عديمة الكتلة السكونية',
      'الإلكترونات فقط تكوّن نمط تداخل لأنها مشحونة كهربائياً',
      'النيوترونات لا تتداخل لأنها متعادلة كهربائياً'
    ],
    correctIndex: 0,
    explanation: 'الطبيعة الموجية سمة عامة لكل الكيانات الكمية سواء كانت فوتونات أو جسيمات ذات كتلة (مشحونة كالإلكترونات أو متعادلة كالنيوترونات والذرات).'
  },
  {
    id: 12,
    question: 'لماذا لا نلاحظ أهداب تداخل كمية للأجسام العيانية الكبيرة (مثل كرة تنس) في حياتنا اليومية؟',
    options: [
      'لأن معادلة دي برولي لا تنطبق إلا على الأجسام المشحونة كهربائياً',
      'لأن ثابت بلانك يساوي صفراً للأجسام الكبيرة',
      'لأن الأجسام الكبيرة تتحرك بسرعة أكبر من سرعة الضوء',
      'لأن كتلتها كبيرة جداً وثابت بلانك ضئيل للغاية، فيكون طول موجتها أصغر بكثير من أن يُرصد'
    ],
    correctIndex: 3,
    explanation: 'بسبب صغر ثابت بلانك (h ≈ 6.626×10⁻³⁴ J·s) وكبر كتلة الأجسام العيانية، يكون طول موجة دي برولي λ متناهياً في الصغر بحيث يستحيل رصد حيوده أو تداخله.'
  }
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface QuizRoundSelection {
  questions: QuizQuestion[];
  seenIds: number[];
  startedNewCycle: boolean;
}

function selectNextQuizRound(
  pool: QuizQuestion[],
  seenIds: number[],
  previousRoundIds: number[],
  roundSize: number
): QuizRoundSelection {
  const unseen = pool.filter(q => !seenIds.includes(q.id));

  if (unseen.length >= roundSize) {
    const picked = shuffleArray(unseen).slice(0, roundSize);
    return {
      questions: picked,
      seenIds: [...seenIds, ...picked.map(q => q.id)],
      startedNewCycle: false
    };
  }

  // All questions in the current cycle have been exhausted:
  // start a fresh cycle with a new random order, avoiding immediate repeats from the last round.
  const freshCandidates = pool.filter(q => !previousRoundIds.includes(q.id));
  const source = freshCandidates.length >= roundSize ? freshCandidates : pool;
  const picked = shuffleArray(source).slice(0, roundSize);

  return {
    questions: picked,
    seenIds: picked.map(q => q.id),
    startedNewCycle: true
  };
}

const LAB_MISSIONS = [
  {
    id: 'm1',
    title: 'تأكيد الطبيعة الموجية للإلكترونات',
    target: 'اختر مصدر الإلكترونات وافتح كلا الشقين وراقب تشكل نمط التداخل.',
    condition: 'ظهور أهداب التداخل المضيئة والمعتمة على شاشة الكاشف.'
  },
  {
    id: 'm2',
    title: 'اختبار انهيار الدالة الموجية',
    target: 'ضع كاشفاً على أحد الشقين ولاحظ تحول النمط من تداخل إلى توزيع نقطي كلاسيكي.',
    condition: 'اختفاء أهداب التداخل وتجمع الضربات أمام الشق المفتوح.'
  },
  {
    id: 'm3',
    title: 'مقارنة أطوال موجات الجسيمات الثقيلة',
    target: 'قارن بين تداخل الإلكترونات وذرات الهيليوم مع ثبات السرعة ولاحظ تقارب الأهداب للجسيمات الأثقل.',
    condition: 'تحقق من صغر طول موجة ذرات الهيليوم مقارنة بالإلكترونات بسبب كبر كتلتها.'
  }
];

const QuantumWaveInterferenceSimulation: React.FC = () => {
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const drawerContentRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'theory' | 'missions' | 'quiz'>('theory');
  const [quizState, setQuizState] = useState<{
    activeQuestions: QuizQuestion[];
    seenIds: number[];
    cycleNumber: number;
  }>(() => {
    const initial = selectNextQuizRound(QUIZ_QUESTIONS, [], [], QUESTIONS_PER_ROUND);
    return {
      activeQuestions: initial.questions,
      seenIds: initial.seenIds,
      cycleNumber: 1
    };
  });
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [iframeKey, setIframeKey] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});

  const toggleMission = (id: string) => {
    setCompletedMissions((prev) => ({ ...prev, [id]: !prev[id] }));
    try { labSound?.click(); } catch (e) {}
  };

  const { activeQuestions, seenIds, cycleNumber } = quizState;
  const totalRoundsPerCycle = Math.ceil(QUIZ_QUESTIONS.length / QUESTIONS_PER_ROUND);
  const currentRoundInCycle = Math.min(
    totalRoundsPerCycle,
    Math.ceil(seenIds.length / QUESTIONS_PER_ROUND)
  );

  // Toggle fullscreen mode
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleResetIframe = () => {
    setIframeKey(prev => prev + 1);
    try { labSound?.click(); } catch(e) {}
  };

  const handleAnswerQuiz = (qId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({ ...prev, [qId]: optionIdx }));
    try { labSound?.click(); } catch(e) {}
  };

  const handleSubmitQuiz = () => {
    let score = 0;
    activeQuestions.forEach(q => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === activeQuestions.length) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleRestartQuiz = () => {
    setQuizState(prev => {
      const next = selectNextQuizRound(
        QUIZ_QUESTIONS,
        prev.seenIds,
        prev.activeQuestions.map(q => q.id),
        QUESTIONS_PER_ROUND
      );
      return {
        activeQuestions: next.questions,
        seenIds: next.seenIds,
        cycleNumber: next.startedNewCycle ? prev.cycleNumber + 1 : prev.cycleNumber
      };
    });
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    drawerContentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    try { labSound?.click(); } catch(e) {}
  };

  return (
    <div className="h-[100dvh] w-screen bg-background text-foreground flex flex-col overflow-hidden select-none font-sans" dir="rtl">
      
      {/* Sleek Top Laboratory Workbench Bar */}
      <header className="h-14 bg-card/95 border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30 backdrop-blur-md">
        
        {/* Right side: Back button & Lab Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/experiments')}
            className="gap-1.5 text-xs px-2.5 h-9 rounded-xl border-border shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
            <span className="hidden sm:inline">العودة لدليل التجارب</span>
            <span className="sm:hidden">رجوع</span>
          </Button>

          <div className="h-5 w-px bg-border hidden sm:block shrink-0" />

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm shrink-0">
              <Atom className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-xs sm:text-sm text-foreground tracking-tight truncate">
                  تداخل الموجات الكمية وازدواجية المادة
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-semibold border border-border hidden md:inline shrink-0">
                  مختبر آفاق العلم 2.0
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground hidden lg:block truncate">
                مبدأ دي برولي (λ = h/p) • تجربة الشق المزدوج للجسيمات • انهيار الدالة الموجية بالرصد
              </p>
            </div>
          </div>
        </div>

        {/* Left side: Quick Workbench Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Guide / Manual Drawer Toggle */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setIsGuideOpen(true)}
            className="h-9 px-3 text-xs gap-1.5 rounded-xl"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">دليل ومهمات التجربة</span>
            <span className="sm:hidden">الدليل</span>
          </Button>

          {/* Reset / Reload Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetIframe}
            className="h-9 w-9 p-0 rounded-xl border-border"
            title="إعادة تشغيل التجربة"
            aria-label="إعادة تشغيل التجربة"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>

          {/* Fullscreen Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleFullscreen}
            className="h-9 w-9 p-0 rounded-xl border-border"
            title="ملء الشاشة"
            aria-label="ملء الشاشة"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Main Simulation Viewport (Edge-to-Edge Direct Immersion) */}
      <main className="flex-1 min-h-0 w-full bg-background relative overflow-hidden">
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src="/simulations/quantum-wave-interference.html?locale=ar&initialScreen=1"
          title="تداخل الموجات الكمية وازدواجية المادة | منصة آفاق العلم 2.0"
          className="w-full h-full border-0 block"
          allow="fullscreen; autoplay; clipboard-write"
          loading="eager"
        />
      </main>

      <PhetCredit />

      {/* Slide-over Lab Manual Drawer (Theory, Missions, Quiz) */}
      <AnimatePresence>
        {isGuideOpen && (
          <div
            data-preserve-dark
            className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-sm"
            onClick={() => setIsGuideOpen(false)}
          >
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg h-full bg-card text-card-foreground border-l border-border shadow-2xl flex flex-col text-right overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-white flex items-center justify-center shadow-sm shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-foreground">الدليل العلمي والتحديات المعملية</h3>
                    <p className="text-xs text-muted-foreground">تداخل الموجات الكمية وازدواجية المادة</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(false)}
                  aria-label="إغلاق الدليل"
                  className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Tabs */}
              <div className="flex border-b border-border bg-muted/30 p-2 gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('theory')}
                  className={`flex-1 py-2 px-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                    activeGuideTab === 'theory'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  <Atom className="w-3.5 h-3.5" />
                  <span>الأساس العلمي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('missions')}
                  className={`flex-1 py-2 px-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                    activeGuideTab === 'missions'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>مهام التحدي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`flex-1 py-2 px-2.5 rounded-xl transition-colors flex items-center justify-center gap-1.5 ${
                    activeGuideTab === 'quiz'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>اختبار الفهم</span>
                </button>
              </div>

              {/* Drawer Content Body */}
              <div ref={drawerContentRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-foreground select-text">
                {activeGuideTab === 'theory' && (
                  <div className="space-y-3.5">
                    <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                      <div className="font-bold text-primary flex items-center gap-1.5 text-sm">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>معادلة دي برولي للموجات المادية (de Broglie Relation)</span>
                      </div>
                      <div className="font-mono text-center text-sm sm:text-base font-bold text-primary bg-background py-2.5 rounded-xl border border-border" dir="ltr">
                        λ = h / p = h / (m · v)
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        افترض لويس دي برولي عام 1924 أن كل جسيم مادي ذي كتلة <code className="text-primary font-semibold">m</code> وسرعة <code className="text-primary font-semibold">v</code> يمتلك خاصية موجية مصاحبة بطول موجي <code className="text-primary font-semibold">λ</code>.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4 text-primary shrink-0" />
                        <span>ظاهرة انهيار الدالة الموجية بالرصد (Wavefunction Collapse)</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        عندما نضع كاشفاً لمعرفة المسار (Which-Way Detector) على أحد الشقين، يُجبر الجسيم على اتخاذ مسار محدد، مما يؤدي فوراً إلى تدمير خاصية التراكب الموجي وزوال أهداب التداخل وتحول التوزيع إلى نمط كلاسيكي حتمي.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-primary shrink-0" />
                        <span>قانون تباعد الأهداب (Young Interference Fringes)</span>
                      </div>
                      <div className="font-mono text-center text-xs font-bold text-primary bg-background py-2 rounded-xl border border-border" dir="ltr">
                        Δy = (λ · L) / d
                      </div>
                      <p className="text-xs text-muted-foreground">
                        حيث <code className="text-foreground font-semibold">L</code> المسافة بين الحاجز والشاشة، و <code className="text-foreground font-semibold">d</code> المسافة بين الشقين.
                      </p>
                    </div>
                  </div>
                )}

                {activeGuideTab === 'missions' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border">
                      <span className="font-bold text-primary">
                        تقدم المهام: {Object.values(completedMissions).filter(Boolean).length} / {LAB_MISSIONS.length}
                      </span>
                      {Object.values(completedMissions).some(Boolean) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCompletedMissions({})}
                          className="h-7 px-2 text-xs"
                        >
                          إعادة الضبط
                        </Button>
                      )}
                    </div>
                    {LAB_MISSIONS.map((m, idx) => {
                      const done = Boolean(completedMissions[m.id]);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMission(m.id)}
                          className={`w-full text-right p-3.5 rounded-2xl border transition-all space-y-1.5 ${
                            done
                              ? 'bg-primary/10 border-primary/40'
                              : 'bg-muted/40 border-border hover:bg-accent'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-foreground flex items-center gap-1.5">
                              <CheckCircle2 className={`w-4 h-4 shrink-0 ${done ? 'text-primary' : 'text-muted-foreground'}`} />
                              المهمة {idx + 1}: {m.title}
                            </span>
                            <Badge variant={done ? 'default' : 'outline'} className="text-[10px] shrink-0">
                              {done ? 'مكتملة ✓' : 'تحديد كمكتملة'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{m.target}</p>
                          <div className="text-xs text-primary font-medium">معيار التحقق: {m.condition}</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeGuideTab === 'quiz' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 bg-muted/40 border border-border px-3.5 py-2.5 rounded-2xl text-xs">
                      <div className="space-y-0.5">
                        <div className="text-primary font-bold">
                          الجولة {currentRoundInCycle} من {totalRoundsPerCycle} • الدورة {cycleNumber}
                        </div>
                        <div className="text-muted-foreground text-[11px]">
                          بنك الأسئلة: {QUIZ_QUESTIONS.length} سؤالاً (عُرض {seenIds.length} من {QUIZ_QUESTIONS.length})
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRestartQuiz}
                        className="h-8 px-2.5 text-xs gap-1.5 rounded-xl border-border shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        إعادة الأسئلة
                      </Button>
                    </div>

                    {activeQuestions.map((q, qIdx) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2.5">
                        <div className="font-bold text-foreground text-xs sm:text-sm leading-relaxed">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = quizAnswers[q.id] === optIdx;
                            const isCorrect = q.correctIndex === optIdx;
                            let style = 'bg-background border-border text-foreground hover:bg-accent';
                            if (quizSubmitted) {
                              if (isCorrect) style = 'bg-emerald-500/15 border-emerald-500 text-foreground font-bold';
                              else if (isSelected) style = 'bg-destructive/15 border-destructive text-foreground';
                            } else if (isSelected) {
                              style = 'bg-primary/15 border-primary text-foreground font-bold';
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => handleAnswerQuiz(q.id, optIdx)}
                                className={`w-full text-right p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between ${style}`}
                              >
                                <span>{opt}</span>
                                {quizSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-2.5 rounded-xl bg-background border border-border text-xs text-muted-foreground leading-relaxed">
                            <strong className="text-primary">التعليل العلمي:</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < activeQuestions.length}
                        className="w-full font-bold h-10 text-xs rounded-xl"
                      >
                        تصحيح الاختبار وعرض النتيجة
                      </Button>
                    ) : (
                      <div className="p-4 rounded-2xl bg-accent/60 border border-primary/30 text-center space-y-2.5">
                        <div className="font-bold text-sm text-primary">
                          النتيجة: {quizScore} من {activeQuestions.length}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {quizScore === activeQuestions.length
                            ? 'ممتاز! إتقان تام لمفاهيم تداخل الموجات الكمية.'
                            : 'أعد مراجعة الدليل واضغط على إعادة الأسئلة لتجربة مجموعة جديدة وتحقيق الدرجة الكاملة.'}
                        </p>
                        <Button
                          type="button"
                          onClick={handleRestartQuiz}
                          className="w-full font-bold h-10 text-xs rounded-xl gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          إعادة الأسئلة
                        </Button>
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

export default QuantumWaveInterferenceSimulation;
