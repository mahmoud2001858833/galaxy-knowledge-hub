import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Zap, Play, Pause, RotateCcw, Maximize2, Minimize2, 
  Sparkles, BookOpen, Layers, Target, CheckCircle2, 
  ArrowRight, X, Cpu, Gauge, ShieldAlert
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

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
    question: 'عند إضافة مقاوم إضافي على التوالي في دائرة كهربائية بسيطة مع ثبات جهد البطارية، ماذا يحدث للتيار الكلي المار؟',
    options: [
      'يزداد التيار الكلي بسبب زيادة عدد المقاومات',
      'يقل التيار الكلي لأن المقاومة المكافئة للدائرة تزداد (Req = R1 + R2)',
      'يبقى التيار ثابتاً ولا يتغير',
      'ينعكس اتجاه التيار فوراً'
    ],
    correctIndex: 1,
    explanation: 'وفقاً لقانون أوم (I = V / Req)، في التوصيل على التوالي تزداد المقاومة المكافئة (Req = R1 + R2)، مما يؤدي لنقصان شدة التيار الكلي المار في الدائرة.'
  },
  {
    id: 2,
    question: 'كيف يجب توصيل جهاز الفولتميتر لقياس فرق الجهد الكهربائي بين طرفي مصباح في الدائرة؟',
    options: [
      'على التوازي مباشرة بين طرفي المصباح',
      'على التوالي بقطع السلك ووضع الجهاز في مسار التيار',
      'في أي مكان عشوائي دون الحاجة لتوصيل السلكين',
      'توصيله مع القطب السالب فقط'
    ],
    correctIndex: 0,
    explanation: 'يوصل الفولتميتر دائماً على التوازي لقياس فرق الجهد بين نقطتين، ويتميز بمقاومة داخلية عالية جداً حتى لا يسحب تياراً من الدائرة الأصلية.'
  },
  {
    id: 3,
    question: 'ما الوظيفة الأساسية للمنصهر الكهربائي (Fuse) في الدوائر الإلكترونية؟',
    options: [
      'تخزين الشحنات الكهربائية لاستخدامها لاحقاً',
      'حماية عناصر الدائرة والأسلاك من الاحتراق عند حدوث قصر دارة (Short Circuit) بقطع التيار فوراً',
      'زيادة شدة إضاءة المصابيح',
      'تحويل التيار المستمر إلى تيار متناوب'
    ],
    correctIndex: 1,
    explanation: 'المنصهر يحتوي على سلك فلزي رقيق ينصهر وينقطع عند مرور تيار يتجاوز حده المقنن، مما يفتح الدائرة ويمنع نشوب حرائق أو تلف المكونات الحساسة.'
  },
  {
    id: 4,
    question: 'كيف يُوصل جهاز الأميتر في الدائرة الكهربائية لقياس شدة التيار المار في مقاوم، ولماذا؟',
    options: [
      'على التوازي مع المقاوم لأن مقاومته الداخلية كبيرة جداً',
      'على التوالي مع المقاوم لأن مقاومته الداخلية صغيرة جداً فلا يُغير من شدة التيار المقاس',
      'بين قطبي البطارية مباشرة دون وجود أي مقاوم',
      'على التوازي مع المفتاح الكهربائي وهو مفتوح'
    ],
    correctIndex: 1,
    explanation: 'يوصل الأميتر على التوالي ليمر فيه التيار نفسه المار في المقاوم، وتُصمَّم مقاومته الداخلية لتكون قريبة من الصفر حتى لا يؤثر في قيمة التيار الكلي.'
  },
  {
    id: 5,
    question: 'عند إضافة مقاوم ثانٍ على التوازي مع مقاوم أول في دائرة متصلة ببطارية ثابتة الجهد، ماذا يحدث للمقاومة المكافئة والتيار الكلي؟',
    options: [
      'تزداد المقاومة المكافئة ويقل التيار الكلي',
      'تبقى المقاومة المكافئة ثابتة ويبقى التيار الكلي ثابتاً',
      'تقل المقاومة المكافئة ويزداد التيار الكلي الخارج من البطارية',
      'تنعدم المقاومة المكافئة ويتوقف التيار عن المرور'
    ],
    correctIndex: 2,
    explanation: 'إضافة فرع جديد على التوازي يوفر مساراً إضافياً للتيار، فتقل المقاومة المكافئة وفق العلاقة (1/Req = 1/R1 + 1/R2) ويزداد التيار الكلي المسحوب من البطارية.'
  },
  {
    id: 6,
    question: 'دائرة كهربائية تحتوي على بطارية جهدها 12 فولت موصلة بمقاوم وحيد قيمته 4 أوم. ما شدة التيار الكهربائي المار في الدائرة؟',
    options: [
      '48 أمبير',
      '8 أمبير',
      '0.33 أمبير',
      '3 أمبير'
    ],
    correctIndex: 3,
    explanation: 'بتطبيق قانون أوم: I = V / R = 12 / 4 = 3 أمبير.'
  },
  {
    id: 7,
    question: 'وفقاً لقانون كيرشوف الأول (قانون التيار عند العقدة)، إذا دخل تيار شدته 5 أمبير إلى نقطة تفرع وانقسم إلى فرعين، وكان تيار الفرع الأول 2 أمبير، فكم تكون شدة تيار الفرع الثاني؟',
    options: [
      '7 أمبير',
      '3 أمبير',
      '2.5 أمبير',
      '10 أمبير'
    ],
    correctIndex: 1,
    explanation: 'ينص قانون كيرشوف للتيار (حفظ الشحنة) على أن مجموع التيارات الداخلة إلى عقدة يساوي مجموع التيارات الخارجة منها، لذا يكون تيار الفرع الثاني 5 - 2 = 3 أمبير.'
  },
  {
    id: 8,
    question: 'في دائرة تحتوي على بطارية جهدها 9 فولت ومصباحين متماثلين موصلين على التوالي، ما مقدار فرق الجهد بين طرفي كل مصباح؟',
    options: [
      '4.5 فولت لكل مصباح',
      '9 فولت لكل مصباح',
      '18 فولت لكل مصباح',
      'صفر فولت لكل مصباح'
    ],
    correctIndex: 0,
    explanation: 'في التوصيل على التوالي يتجزأ جهد البطارية على المقاومات حسب قانون كيرشوف للجهد؛ وبما أن المصباحين متماثلان، يحصل كل منهما على نصف الجهد الكلي (9 / 2 = 4.5 فولت).'
  },
  {
    id: 9,
    question: 'في دائرة تحتوي على مصباحين موصلين على التوازي مع بطارية، ماذا يحدث للمصباح الثاني إذا احترق المصباح الأول أو فُصل من مكانه؟',
    options: [
      'ينطفئ المصباح الثاني فوراً لانقطاع الدائرة كاملة',
      'تقل شدة إضاءة المصباح الثاني إلى النصف',
      'يبقى المصباح الثاني مضيئاً بالشدة نفسها لأن فرعه ما زال مغلقاً وجهده ثابت',
      'يحترق المصباح الثاني مباشرة بسبب ارتفاع الجهد'
    ],
    correctIndex: 2,
    explanation: 'في التوصيل على التوازي لكل فرع مسار مستقل متصل بقطبي البطارية؛ لذا لا يتأثر عمل المصباح الثاني ولا فرق الجهد عليه عند فتح فرع المصباح الأول.'
  },
  {
    id: 10,
    question: 'عند إدراج مادة عازلة مثل المطاط أو البلاستيك على التوالي ضمن دائرة مغلقة تحتوي على بطارية ومصباح، ماذا يُلاحظ في المحاكاة؟',
    options: [
      'تزداد إضاءة المصباح بسبب تراكم الشحنات',
      'ينطفئ المصباح ولا يمر تيار كهربائي لأن المادة العازلة تمنع حركة الإلكترونات الحرة',
      'يمر التيار في الاتجاه المعاكس فقط',
      'ينصهر السلك الموصل فوراً بسبب قصر الدارة'
    ],
    correctIndex: 1,
    explanation: 'المواد العازلة تفتقر إلى الإلكترونات الحرة وتمتلك مقاومة كهربائية هائلة، مما يمنع سريان التيار الكهربائي في الدائرة وكأنها مفتاح مفتوح.'
  },
  {
    id: 11,
    question: 'كيف يُقارن اتجاه حركة الإلكترونات الفعلية باتجاه التيار الاصطلاحي خارج البطارية في دائرة تيار مستمر (DC)؟',
    options: [
      'يتحرك كلاهما من القطب الموجب إلى القطب السالب',
      'يتحرك كلاهما من القطب السالب إلى القطب الموجب',
      'تتحرك الإلكترونات من القطب السالب إلى الموجب، بينما يُعرَّف التيار الاصطلاحي من الموجب إلى السالب',
      'لا تتحرك الإلكترونات وإنما تتحرك البروتونات داخل الأسلاك النحاسية'
    ],
    correctIndex: 2,
    explanation: 'الإلكترونات سالبة الشحنة فتندفع من القطب السالب للبطارية نحو القطب الموجب عبر الدائرة الخارجية، في حين يُمثَّل التيار الاصطلاحي تاريخياً بالاتجاه المعاكس من الموجب إلى السالب.'
  },
  {
    id: 12,
    question: 'إذا ضاعفنا فرق جهد البطارية في دائرة تحتوي على مقاوم ثابت القيمة (من 6 فولت إلى 12 فولت)، ماذا يحدث لشدة التيار الكهربائي المار في المقاوم؟',
    options: [
      'تتضاعف شدة التيار إلى مثلي قيمتها الأولى',
      'تقل شدة التيار إلى النصف',
      'تبقى شدة التيار ثابتة لا تتغير',
      'تزداد شدة التيار إلى أربعة أمثال قيمتها'
    ],
    correctIndex: 0,
    explanation: 'وفقاً لقانون أوم (I = V / R)، عند ثبات المقاومة R تتناسب شدة التيار طردياً مع فرق الجهد V؛ فمضاعفة الجهد تؤدي إلى مضاعفة شدة التيار.'
  },
  {
    id: 13,
    question: 'مقاومتان قيمتاهما 6 Ω و3 Ω موصلتان معاً على التوازي. ما قيمة المقاومة المكافئة (Req) لهما؟',
    options: [
      '9 Ω',
      '4.5 Ω',
      '2 Ω',
      '1.5 Ω'
    ],
    correctIndex: 2,
    explanation: 'في التوصيل على التوازي: 1/Req = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2، إذن Req = 2 Ω.'
  },
  {
    id: 14,
    question: 'مقاوم قيمته 4 Ω يمر فيه تيار كهربائي شدته 2 A. ما القدرة الكهربائية المستهلكة فيه؟',
    options: [
      '8 W',
      '16 W',
      '2 W',
      '32 W'
    ],
    correctIndex: 1,
    explanation: 'باستخدام قانون القدرة الكهربائية P = I² · R = (2)² × 4 = 4 × 4 = 16 واط (W).'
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

  // All questions in the current cycle have been shown (or fewer than roundSize remain):
  // start a fresh cycle while avoiding repeating questions from the immediately preceding round.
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
    title: 'التحقق من قانون أوم عملياً',
    target: 'ابنِ دائرة تحتوي على بطارية 9 فولت ومقاوم 10 أوم، ثم قس شدة التيار باستخدام الأميتر وتأكد من مطابقتها للقيمة النظرية (0.9 أمبير).',
    condition: 'قراءة أميتر مستقرة تساوي 0.90 A.'
  },
  {
    id: 'm2',
    title: 'المقارنة بين التوصيل على التوالي والتوازي',
    target: 'وصّل مصباحين متماثلين أولاً على التوالي ثم على التوازي، وقارن بين شدة إضاءة المصابيح وقراءة التيار في الحالتين.',
    condition: 'ملاحظة إضاءة أشد في التوازي وثبات فرق الجهد على كل مصباح مساوياً لجهد البطارية.'
  },
  {
    id: 'm3',
    title: 'اختبار قصر الدارة وأمان المنصهر',
    target: 'أضف منصهر كهربائي بقيمة 4 أمبير في الدائرة، ثم اصنع سلكاً مباشراً يقصر طرفي البطارية ولاحظ انصهار الفيوز وحماية الدائرة.',
    condition: 'انقطاع سلك المنصهر فور تجاوز التيار للحد الأقصى.'
  }
];

const CircuitConstructionKitDcSimulation: React.FC = () => {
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
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const { activeQuestions, seenIds, cycleNumber } = quizState;
  const totalRoundsPerCycle = Math.ceil(QUIZ_QUESTIONS.length / QUESTIONS_PER_ROUND);
  const currentRoundInCycle = Math.min(
    totalRoundsPerCycle,
    Math.ceil(seenIds.length / QUESTIONS_PER_ROUND)
  );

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
    setIframeLoaded(false);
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
    <div className="h-screen w-screen bg-[#030712] text-slate-100 flex flex-col overflow-hidden select-none" dir="rtl">
      
      {/* Sleek Top Laboratory Workbench Bar */}
      <header className="h-14 bg-slate-950/95 border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 backdrop-blur-md">
        
        {/* Right side: Back button & Lab Identity */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/experiments')}
            className="text-slate-300 hover:text-white hover:bg-slate-800/80 gap-1.5 text-xs px-2.5 h-8.5 rounded-xl border border-slate-800"
          >
            <ArrowRight className="w-4 h-4 ml-0.5" />
            <span className="hidden sm:inline">العودة لدليل التجارب</span>
            <span className="sm:hidden">رجوع</span>
          </Button>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-600 via-orange-600 to-yellow-500 flex items-center justify-center shadow-md shadow-amber-500/20">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xs sm:text-sm text-white tracking-tight">
                  بناء الدوائر الكهربائية (DC)
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 font-bold border border-amber-800/60 hidden md:inline">
                  مختبر ذروة العلم 2.0
                </span>
              </div>
              <div className="text-[10.5px] text-slate-400 hidden lg:block">
                قانون أوم (V = I·R) • قوانين كيرشوف للجهد والتيار • التوصيل على التوالي والتوازي
              </div>
            </div>
          </div>
        </div>

        {/* Left side: Quick Workbench Controls */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsGuideOpen(true)}
            className="h-8.5 px-3 text-xs gap-1.5 rounded-xl border-amber-500/30 bg-amber-950/20 text-amber-300 hover:bg-amber-900/40 hover:text-amber-200"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">دليل ومهمات التجربة</span>
            <span className="sm:hidden">الدليل</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetIframe}
            className="h-8.5 w-8.5 p-0 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            title="إعادة تشغيل التجربة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleFullscreen}
            className="h-8.5 w-8.5 p-0 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            title="ملء الشاشة"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </header>

      {/* Main Simulation Viewport (Edge-to-Edge Direct Immersion) */}
      <main className="flex-1 w-full h-[calc(100vh-56px)] bg-black relative overflow-hidden">
        {!iframeLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-300">
            <Zap className="w-8 h-8 text-amber-400 animate-pulse" />
            <p className="text-xs font-medium">جاري تحميل مختبر بناء الدوائر الكهربائية (DC)...</p>
          </div>
        )}
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src="/simulations/circuit-construction-kit-dc.html?initialScreen=1"
          title="بناء الدوائر الكهربائية (DC) | منصة ذروة العلم 2.0"
          className="w-full h-full border-0 block"
          allow="fullscreen; autoplay; clipboard-write"
          loading="eager"
          onLoad={() => setIframeLoaded(true)}
        />
      </main>

      {/* Slide-over Lab Manual Drawer */}
      <AnimatePresence>
        {isGuideOpen && (
          <div className="fixed inset-0 z-50 flex justify-start bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-lg h-full bg-slate-900/98 border-l border-slate-800 shadow-2xl flex flex-col text-right overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">الدليل العلمي والتحديات المعملية</h3>
                    <p className="text-[11px] text-slate-400">بناء الدوائر الكهربائية وقوانين كيرشوف</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsGuideOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-3 p-2 bg-slate-950/40 border-b border-slate-800 gap-1">
                <button
                  onClick={() => setActiveGuideTab('theory')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    activeGuideTab === 'theory' 
                      ? 'bg-amber-600/20 text-amber-400 border border-amber-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  الأساس العلمي
                </button>
                <button
                  onClick={() => setActiveGuideTab('missions')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    activeGuideTab === 'missions' 
                      ? 'bg-amber-600/20 text-amber-400 border border-amber-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  المهمات والتجارب
                </button>
                <button
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    activeGuideTab === 'quiz' 
                      ? 'bg-amber-600/20 text-amber-400 border border-amber-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  اختبار الفهم
                </button>
              </div>

              {/* Drawer Content Area */}
              <div ref={drawerContentRef} className="flex-1 overflow-y-auto p-5 space-y-6 text-sm text-slate-300">
                {activeGuideTab === 'theory' && (
                  <div className="space-y-4">
                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        قانون أوم الأساسي
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        ينص قانون أوم على أن شدة التيار المار في موصل تتناسب طردياً مع فرق الجهد بين طرفيه وعكسياً مع مقاومته:
                      </p>
                      <div className="my-2.5 p-2.5 rounded-lg bg-slate-950/80 border border-amber-500/20 font-mono text-xs text-center text-amber-300" dir="ltr">
                        V = I · R &nbsp;|&nbsp; I = V / R &nbsp;|&nbsp; R = V / I
                      </div>
                    </div>

                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-cyan-400" />
                        التوالي مقابل التوازي
                      </h4>
                      <ul className="text-xs space-y-2 list-disc list-inside text-slate-300">
                        <li>
                          <strong className="text-white">التوصيل على التوالي:</strong> يمر نفس التيار في جميع المقاومات، بينما يتجزأ الجهد:
                          <div className="font-mono text-cyan-300 my-1 text-center" dir="ltr">R_eq = R_1 + R_2 + ...</div>
                        </li>
                        <li>
                          <strong className="text-white">التوصيل على التوازي:</strong> يتساوى فرق الجهد على جميع الفروع، بينما يتجزأ التيار الكلي:
                          <div className="font-mono text-cyan-300 my-1 text-center" dir="ltr">1/R_eq = 1/R_1 + 1/R_2 + ...</div>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Gauge className="w-4 h-4 text-emerald-400" />
                        القدرة الكهربائية
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        تُقاس القدرة الكهربائية المستهلكة في عنصر مقاوم بوحدة الواط (W) وتُحسب بالعلاقات المتكافئة:
                      </p>
                      <div className="my-2.5 p-2.5 rounded-lg bg-slate-950/80 border border-emerald-500/20 font-mono text-xs text-center text-emerald-300" dir="ltr">
                        P = V · I &nbsp;|&nbsp; P = I² · R &nbsp;|&nbsp; P = V² / R
                      </div>
                    </div>

                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                        قصر الدارة والأمان الكهربائي
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        عند توصيل قطبي المصدر بسلك عديم المقاومة، تقترب المقاومة الكلية من الصفر وتتصاعد شدة التيار إلى ما لا نهاية نظرياً، مما يولد حرارة شديدة قد تشعل حرائق ما لم يتوفر منصهر قاطع.
                      </p>
                    </div>
                  </div>
                )}

                {activeGuideTab === 'missions' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">
                      نفّذ التحديات المعملية التالية داخل المحاكاة لإتقان تصميم وتحليل الدوائر:
                    </p>
                    {LAB_MISSIONS.map((m, idx) => (
                      <div key={m.id} className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-amber-400">المهمة {idx + 1}: {m.title}</span>
                          <Target className="w-4 h-4 text-amber-400" />
                        </div>
                        <p className="text-xs text-slate-300">{m.target}</p>
                        <div className="p-2 bg-slate-950/60 rounded border border-slate-800/80 text-[11px] text-slate-400">
                          <span className="text-amber-400 font-bold">معيار التحقق: </span>{m.condition}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeGuideTab === 'quiz' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2 bg-slate-800/50 border border-slate-800 px-3.5 py-2.5 rounded-xl text-[11px]">
                      <div className="space-y-0.5">
                        <div className="text-amber-300 font-bold">
                          الجولة {currentRoundInCycle} من {totalRoundsPerCycle} • الدورة {cycleNumber}
                        </div>
                        <div className="text-slate-400">
                          بنك الأسئلة: {QUIZ_QUESTIONS.length} سؤالاً (عُرض {seenIds.length} من {QUIZ_QUESTIONS.length})
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRestartQuiz}
                        className="h-8 px-2.5 text-[11px] gap-1.5 rounded-lg border-amber-500/30 bg-amber-950/20 text-amber-300 hover:bg-amber-900/40 hover:text-amber-200 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        إعادة الأسئلة
                      </Button>
                    </div>

                    {activeQuestions.map((q, qIdx) => (
                      <div key={q.id} className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold text-white">{qIdx + 1}. {q.question}</h4>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let btnStyle = "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800";
                            if (quizSubmitted) {
                              if (isCorrect) btnStyle = "bg-emerald-950/80 border-emerald-600 text-emerald-200";
                              else if (isSelected) btnStyle = "bg-rose-950/80 border-rose-600 text-rose-200";
                            } else if (isSelected) {
                              btnStyle = "bg-amber-900/50 border-amber-500 text-amber-200";
                            }
                            return (
                              <button
                                key={oIdx}
                                onClick={() => handleAnswerQuiz(q.id, oIdx)}
                                className={`w-full text-right p-2.5 text-xs rounded-lg border transition-all ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-[11px] text-slate-300">
                            <span className="text-amber-400 font-bold">التفسير العلمي: </span>{q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < activeQuestions.length}
                        className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs h-10 rounded-xl"
                      >
                        تسليم الإجابات وتقييم الفهم
                      </Button>
                    ) : (
                      <div className="p-4 bg-amber-950/40 border border-amber-600/40 rounded-xl text-center space-y-3">
                        <h4 className="font-bold text-amber-300">النتيجة: {quizScore} من {activeQuestions.length}</h4>
                        <p className="text-xs text-slate-300">
                          {quizScore === activeQuestions.length 
                            ? 'أداء متميز جداً! أصبحت خبيراً في هندسة الدوائر الكهربائية وقوانين كيرشوف.' 
                            : 'يمكنك مراجعة الأساس العلمي وإعادة الأسئلة لتجربة مجموعة جديدة وتحقيق الدرجة الكاملة.'}
                        </p>
                        <Button
                          type="button"
                          onClick={handleRestartQuiz}
                          className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs h-10 rounded-xl gap-1.5"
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

export default CircuitConstructionKitDcSimulation;
