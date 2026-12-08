import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw, Maximize2, Minimize2,
  BookOpen, Layers, Target, CheckCircle2,
  ArrowRight, X, Activity, Droplets,
  Loader2, AlertCircle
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
    question: 'أي من الجزيئات التالية يمكنها عبور طبقة الفسفوليبيد الثنائية عن طريق الانتشار البسيط دون الحاجة لبروتين ناقل؟',
    options: [
      'الأيونات المشحونة مثل الصوديوم (Na⁺) والبوتاسيوم (K⁺)',
      'الجزيئات الغازية الصغيرة غير القطبية مثل الأكسجين (O₂) وثاني أكسيد الكربون (CO₂)',
      'جزيئات السكر الضخمة مثل الغلوكوز',
      'جزيئات الـ ATP الكبيرة'
    ],
    correctIndex: 1,
    explanation: 'تستطيع الغازات غير القطبية الصغيرة الذوبان في اللب الكاره للماء لطبقة الفسفوليبيد والعبور بحرية تامة مع تدرج التركيز بالانتشار البسيط.'
  },
  {
    id: 2,
    question: 'كم عدد أيونات الصوديوم والبوتاسيوم التي تنقلها مضخة (Na⁺/K⁺ ATPase) في كل دورة استهلاك لجزيء ATP واحد؟',
    options: [
      'ضخ 3 أيونات صوديوم لخارج الخلية وإدخال أيوني بوتاسيوم لداخلها',
      'ضخ أيوني صوديوم للداخل و 3 أيونات بوتاسيوم للخارج',
      'ضخ أيون صوديوم واحد وأيون بوتاسيوم واحد فقط',
      'نقل 5 أيونات صوديوم دون نقل أي بوتاسيوم'
    ],
    correctIndex: 0,
    explanation: 'تعمل مضخة الصوديوم-البوتاسيوم على نقل 3 أيونات Na⁺ عكس تدرج تركيزها إلى خارج الخلية وإدخال أيوني K⁺ إلى داخلها باستهلاك جزيء ATP واحد، مما يولد فرق جهد كهربائي سالب داخل الخلية.'
  },
  {
    id: 3,
    question: 'ما الفرق الجوهري بين الانتشار الميسر (Facilitated Diffusion) والنقل النشط (Active Transport)؟',
    options: [
      'الانتشار الميسر لا يتطلب بروتينات بينما النقل النشط يتطلبها',
      'الانتشار الميسر يحدث مع تدرج التركيز ولا يستهلك طاقة ATP، بينما النقل النشط ينقل المواد ضد تدرج التركيز ويستهلك ATP',
      'الانتشار الميسر ينقل المواد الصلبة فقط والنقل النشط ينقل السوائل',
      'كلاهما يتطلب استهلاك كميات متطابقة من طاقة ATP'
    ],
    correctIndex: 1,
    explanation: 'الانتشار الميسر عملية سلبية (Passive) تعتمد على الطاقة الحركية للجزيئات لنقلها عبر القنوات من التركيز الأعلى إلى الأقل، بينما النقل النشط يضخ المواد قسراً ضد تدرج التركيز مستهلكاً طاقة الخلية.'
  },
  {
    id: 4,
    question: 'عندما يتساوى تركيز جزيئات الأكسجين (O₂) على جانبي الغشاء الخلوي (حالة الاتزان الديناميكي)، ماذا يحدث لحركة هذه الجزيئات؟',
    options: [
      'تتوقف الجزيئات تماماً عن الحركة على جانبي الغشاء',
      'تتحرك جميع الجزيئات باتجاه داخل الخلية فقط',
      'تستمر الجزيئات في الحركة العشوائية عبر الغشاء بمعدل متساوٍ في الاتجاهين دون تغيّر في صافي التركيز',
      'تتجمع الجزيئات داخل طبقة الفسفوليبيد ولا تغادرها'
    ],
    correctIndex: 2,
    explanation: 'في الاتزان الديناميكي لا تتوقف الحركة الحرارية للجزيئات، وإنما يتساوى معدل الدخول مع معدل الخروج، فيبقى التركيز الكلي ثابتاً على الجانبين.'
  },
  {
    id: 5,
    question: 'لماذا تعجز الأيونات المشحونة مثل (Na⁺) و(K⁺) عن اختراق طبقة الفسفوليبيد الثنائية مباشرة دون قنوات بروتينية؟',
    options: [
      'لأن حجم الأيونات أكبر من حجم الخلية نفسها',
      'لأن اللب الداخلي لطبقة الفسفوليبيد يتكون من ذيول دهنية كارهة للماء (غير قطبية) تمنع مرور الأيونات المشحونة',
      'لأن الرؤوس الفوسفاتية تطرد جميع أنواع الغازات والأيونات معاً',
      'لأن الأيونات لا تتحرك في المحاليل المائية'
    ],
    correctIndex: 1,
    explanation: 'تشكل الذيول الهيدروكربونية الكارهة للماء في منتصف الغشاء حاجزاً غير قطبي يمنع عبور الأيونات المشحونة والجزيئات القطبية المحبة للماء إلا عبر بروتينات ناقلة متخصصة.'
  },
  {
    id: 6,
    question: 'إذا أضفنا إلى الغشاء الخلوي قنوات تسريب مخصصة لأيونات البوتاسيوم (K⁺) فقط، فماذا يحدث لأيونات الصوديوم (Na⁺) الموجودة بتركيز عالٍ خارج الخلية؟',
    options: [
      'تعبر أيونات الصوديوم بسهولة عبر قنوات البوتاسيوم نفسها',
      'تتحول أيونات الصوديوم إلى أيونات بوتاسيوم لتتمكن من العبور',
      'لا تعبر أيونات الصوديوم عبر قنوات البوتاسيوم لأن القنوات الأيونية متخصصة نوعياً بأيون محدد',
      'تنغلق قنوات البوتاسيوم نهائياً وتمنع عبور أي أيون'
    ],
    correctIndex: 2,
    explanation: 'تتميز القنوات البروتينية الأيونية بانتقائية عالية تحددها أبعاد المسام وتوزيع الشحنات داخلها، فلا تسمح عادةً إلا بمرور نوع محدد من الأيونات.'
  },
  {
    id: 7,
    question: 'في الحالة الفسيولوجية الطبيعية للخلية (تركيز Na⁺ أعلى في الخارج، وتركيز K⁺ أعلى في الداخل)، ما اتجاه التدفق التلقائي لكل منهما عند فتح قنوات التسريب؟',
    options: [
      'يتدفق Na⁺ إلى داخل الخلية، ويتدفق K⁺ إلى خارجها مع تدرج تركيز كل منهما',
      'يتدفق Na⁺ إلى خارج الخلية، ويتدفق K⁺ إلى داخلها',
      'يتدفق كلا الأيونين إلى داخل الخلية فقط',
      'يتدفق كلا الأيونين إلى خارج الخلية فقط'
    ],
    correctIndex: 0,
    explanation: 'قنوات التسريب تنقل الأيونات بالانتشار الميسر من التركيز الأعلى إلى الأقل؛ لذا يدخل Na⁺ إلى الخلية ويخرج K⁺ منها.'
  },
  {
    id: 8,
    question: 'ماذا يحدث لعمل مضخة الصوديوم-البوتاسيوم وتدرج تركيز الأيونات إذا توقف تزويد الخلية بجزيئات الطاقة (ATP)؟',
    options: [
      'تستمر المضخة في ضخ الأيونات بالسرعة نفسها دون تأثر',
      'تنعكس وظيفة المضخة وتبدأ بإنتاج جزيئات الأكسجين',
      'تتضاعف سرعة المضخة لتعويض نقص الطاقة',
      'تتوقف المضخة عن النقل النشط ويتلاشى تدرج التركيز الأيوني تدريجياً عبر قنوات التسريب'
    ],
    correctIndex: 3,
    explanation: 'تعتمد مضخة (Na⁺/K⁺ ATPase) مباشرة على تحلل ATP لتغيير شكلها وضخ الأيونات ضد تدرج التركيز؛ وعند غياب ATP تتوقف المضخة وتتوازن التراكيز تدريجياً عبر التسريب السلبي.'
  },
  {
    id: 9,
    question: 'ما المقصود بخاصية «النفاذية الاختيارية» (Selective Permeability) للغشاء البلازمي؟',
    options: [
      'السماح لجميع المواد بالدخول والخروج دون أي قيود',
      'منع مرور جميع الجزيئات والغازات والماء بشكل كامل',
      'السماح بمرور بعض المواد بحرية، وتنظيم مرور مواد أخرى، ومنع بعضها للحفاظ على الاتزان الداخلي للخلية',
      'السماح بمرور المواد في اتجاه الدخول فقط ومنع خروج الفضلات'
    ],
    correctIndex: 2,
    explanation: 'تُعد النفاذية الاختيارية الأساس في حفظ الاتزان الداخلي (Homeostasis)، إذ يتحكم الغشاء بما يدخل الخلية ويخرج منها وفق حاجتها.'
  },
  {
    id: 10,
    question: 'ما الفرق الوظيفي بين القنوات الأيونية المبوبة (Gated Channels) وقنوات التسريب (Leak Channels) في الغشاء الخلوي؟',
    options: [
      'القنوات المبوبة تفتح وتغلق استجابةً لمؤثر محدد كفرق الجهد أو ارتباط مادة كيميائية، بينما قنوات التسريب تبقى مفتوحة باستمرار',
      'قنوات التسريب تستهلك ATP بينما القنوات المبوبة لا تستهلكه',
      'القنوات المبوبة تنقل الدهون فقط بينما قنوات التسريب تنقل البروتينات',
      'لا يوجد أي فرق وظيفي بين النوعين'
    ],
    correctIndex: 0,
    explanation: 'توفر القنوات المبوبة تحكماً دقيقاً في توقيت تدفق الأيونات (كما في السيالات العصبية)، إذ لا تنفتح إلا عند توفر المحفز الكهربائي أو الكيميائي المناسب.'
  },
  {
    id: 11,
    question: 'عند وجود فرق كبير في تركيز أيون معين على جانبي الغشاء، كيف تؤثر زيادة عدد القنوات البروتينية المخصصة له على معدل الانتشار الميسر؟',
    options: [
      'يقل معدل انتقال الأيونات بسبب ازدحام الغشاء',
      'لا يتأثر معدل الانتقال نهائياً بعدد القنوات',
      'يزداد معدل انتقال الأيونات نحو حالة الاتزان بتوفر مسارات عبور أكثر',
      'يتحول الانتشار الميسر تلقائياً إلى نقل نشط يستهلك ATP'
    ],
    correctIndex: 2,
    explanation: 'زيادة عدد القنوات المفتوحة تزيد من نفاذية الغشاء لذلك الأيون، مما يسرّع الوصول إلى حالة الاتزان ما دام تدرج التركيز قائماً.'
  },
  {
    id: 12,
    question: 'لماذا تُسهم مضخة الصوديوم-البوتاسيوم في جعل السطح الداخلي للغشاء الخلوي سالباً كهربائياً مقارنة بالخارج؟',
    options: [
      'لأنها تضخ أيونات سالبة الشحنة إلى داخل الخلية مباشرة',
      'لأنها تُخرج ثلاث شحنات موجبة (3 Na⁺) مقابل إدخال شحنتين موجبتين فقط (2 K⁺) في كل دورة',
      'لأنها تمنع خروج أيونات البوتاسيوم تماماً من الخلية',
      'لأن جزيء ATP يحمل شحنة موجبة تُنقل إلى خارج الخلية'
    ],
    correctIndex: 1,
    explanation: 'بسبب عدم تكافؤ الشحنات المنقولة (3 موجبة للخارج مقابل 2 موجبة للداخل)، ينتج صافي خروج شحنة موجبة واحدة في كل دورة، مما يعزز سالبية داخل الخلية واستقطاب الغشاء.'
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
    screen: 'الانتشار البسيط',
    title: 'توازن الانتشار البسيط للغازات',
    target: 'في شاشة «الانتشار البسيط» (الشاشة الافتراضية)، أضف كمية كبيرة من جزيئات الأكسجين (O₂) خارج الخلية وراقب حركتها العشوائية حتى يتساوى تركيزها على جانبي الغشاء.',
    condition: 'وصول النظام إلى حالة اتزان ديناميكي تتساوى فيها معدلات الدخول والخروج.'
  },
  {
    id: 'm2',
    screen: 'الانتشار الميسر',
    title: 'تفعيل قنوات التسريب الأيونية',
    target: 'انتقل أولاً إلى شاشة «الانتشار الميسر» من الشريط السفلي داخل المحاكاة، ثم أضف قنوات تسريب الصوديوم (Na⁺) والبوتاسيوم (K⁺) إلى الغشاء الخلوي ولاحظ حركة الأيونات مع تدرج تركيزها.',
    condition: 'تدفق أيونات Na⁺ إلى الداخل وتدفق أيونات K⁺ إلى الخارج عبر قنواتها المخصصة.'
  },
  {
    id: 'm3',
    screen: 'النقل النشط',
    title: 'إعادة بناء تدرج التركيز بالمضخة النشطة',
    target: 'انتقل أولاً إلى شاشة «النقل النشط» من الشريط السفلي داخل المحاكاة، ثم ضع مضخة الصوديوم-البوتاسيوم (Na⁺/K⁺) وزوّدها بطاقة ATP لضخ 3 أيونات Na⁺ إلى الخارج وإدخال أيوني K⁺ إلى الداخل.',
    condition: 'تراكم أيونات الصوديوم خارج الخلية وأيونات البوتاسيوم داخلها واستعادة الجهد الغشائي الطبيعي.'
  }
];

const MembraneTransportSimulation: React.FC = () => {
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const drawerContentRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'theory' | 'missions' | 'quiz'>('theory');
  const [iframeStatus, setIframeStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [isSlowLoad, setIsSlowLoad] = useState(false);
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

  const { activeQuestions, seenIds, cycleNumber } = quizState;
  const totalRoundsPerCycle = Math.ceil(QUIZ_QUESTIONS.length / QUESTIONS_PER_ROUND);
  const currentRoundInCycle = Math.min(
    totalRoundsPerCycle,
    Math.ceil(seenIds.length / QUESTIONS_PER_ROUND)
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (iframeStatus !== 'loading') {
      setIsSlowLoad(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsSlowLoad(true);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [iframeStatus, iframeKey]);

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

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleResetIframe = () => {
    setIframeStatus('loading');
    setIsSlowLoad(false);
    setIframeKey(prev => prev + 1);
    try { labSound?.click(); } catch (e) {}
  };

  const handleAnswerQuiz = (qId: number, optionIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({ ...prev, [qId]: optionIdx }));
    try { labSound?.click(); } catch (e) {}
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
    try { labSound?.click(); } catch (e) {}
  };

  return (
    <div className="h-[100dvh] w-full bg-background text-foreground flex flex-col overflow-hidden" dir="rtl">

      {/* Top Laboratory Workbench Bar */}
      <header className="min-h-[3.5rem] bg-card/95 border-b border-border px-2.5 sm:px-6 py-1.5 flex items-center justify-between gap-2 shrink-0 z-30 backdrop-blur-md">

        {/* Right side: Back button & Lab Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/experiments')}
            className="shrink-0 h-10 px-2.5 sm:px-3 gap-1.5 text-xs sm:text-sm rounded-xl border-border bg-background text-foreground hover:bg-muted"
            aria-label="العودة لدليل التجارب"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">العودة لدليل التجارب</span>
            <span className="sm:hidden">رجوع</span>
          </Button>

          <div className="h-5 w-px bg-border hidden sm:block shrink-0" />

          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="hidden sm:flex w-9 h-9 rounded-xl bg-primary text-primary-foreground items-center justify-center shrink-0 shadow-sm">
              <Droplets className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-bold text-sm sm:text-base text-foreground tracking-tight truncate">
                  النقل عبر الغشاء الخلوي
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold border border-primary/20 hidden md:inline-block shrink-0">
                  مختبر ذروة العلم 2.0
                </span>
              </div>
              <p className="text-xs text-muted-foreground hidden lg:block truncate">
                الانتشار البسيط والميسر • النقل النشط ومضخة Na⁺/K⁺ • الجهد الغشائي وقنوات الأيونات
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
            className="h-10 px-3 text-xs sm:text-sm gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shrink-0"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">دليل ومهمات التجربة</span>
            <span className="sm:hidden">الدليل</span>
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={handleResetIframe}
            className="h-10 w-10 rounded-xl border-border bg-background text-foreground hover:bg-muted shrink-0"
            title="إعادة تشغيل التجربة"
            aria-label="إعادة تشغيل التجربة"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={handleToggleFullscreen}
            className="hidden sm:inline-flex h-10 w-10 rounded-xl border-border bg-background text-foreground hover:bg-muted shrink-0"
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Main Simulation Viewport (Dynamic Viewport Height for Mobile Compatibility) */}
      <main className="flex-1 min-h-0 w-full bg-background relative overflow-hidden">
        {iframeStatus === 'loading' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-background/95 p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <p className="text-sm sm:text-base font-bold text-foreground">
                جارٍ تحميل محاكاة النقل عبر الغشاء الخلوي...
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                قد يستغرق التحميل بضع ثوانٍ في المرة الأولى (حجم المحاكاة نحو 3.3 ميجابايت).
              </p>
            </div>
            {isSlowLoad && (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetIframe}
                className="h-10 px-4 text-xs sm:text-sm gap-2 rounded-xl border-border"
              >
                <RotateCcw className="w-4 h-4" />
                إعادة محاولة التحميل
              </Button>
            )}
          </div>
        )}

        {iframeStatus === 'error' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background p-6">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-center shadow-sm space-y-4">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-foreground">تعذّر تحميل المحاكاة التفاعلية</h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  حدث خطأ أثناء تحميل ملف المحاكاة. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleResetIframe}
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 gap-2 text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                إعادة تحميل المحاكاة
              </Button>
            </div>
          </div>
        )}

        <iframe
          key={iframeKey}
          ref={iframeRef}
          src="/simulations/membrane-transport.html?initialScreen=1"
          title="النقل عبر الغشاء الخلوي | منصة ذروة العلم 2.0"
          className="w-full h-full border-0 block"
          allow="fullscreen; autoplay; clipboard-write"
          loading="eager"
          onLoad={() => setIframeStatus('loaded')}
          onError={() => setIframeStatus('error')}
        />
      </main>

      {/* Slide-over Lab Manual Drawer */}
      <AnimatePresence>
        {isGuideOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-start bg-foreground/40 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsGuideOpen(false);
              }
            }}
          >
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-lg h-full bg-card text-foreground border-l border-border shadow-2xl flex flex-col text-right overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-muted/40 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-sm sm:text-base text-foreground truncate">
                      الدليل العلمي والتحديات المعملية
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      آليات النقل الحيوي والفسيولوجيا الخلوية
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGuideOpen(false)}
                  className="h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors shrink-0"
                  aria-label="إغلاق الدليل"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-3 p-2 bg-muted/30 border-b border-border gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('theory')}
                  className={`min-h-[40px] py-2 px-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                    activeGuideTab === 'theory'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  الأساس العلمي
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('missions')}
                  className={`min-h-[40px] py-2 px-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                    activeGuideTab === 'missions'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  المهمات والتجارب
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`min-h-[40px] py-2 px-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                    activeGuideTab === 'quiz'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  اختبار الفهم
                </button>
              </div>

              {/* Drawer Content Area */}
              <div ref={drawerContentRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-sm text-foreground">
                {activeGuideTab === 'theory' && (
                  <div className="space-y-4">
                    <div className="bg-muted/40 border border-border p-4 rounded-xl space-y-2">
                      <h3 className="text-foreground font-bold text-sm flex items-center gap-2">
                        <Droplets className="w-4 h-4 text-primary shrink-0" />
                        الانتشار البسيط (Simple Diffusion)
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                        حركة تلقائية للجزيئات الصغيرة غير المشحونة (مثل O₂ و CO₂) عبر طبقة الفسفوليبيد الثنائية من منطقة التركيز المرتفع إلى التركيز المنخفض حتى الوصول لحالة الاتزان الديناميكي دون استهلاك أي طاقة خلوية.
                      </p>
                    </div>

                    <div className="bg-muted/40 border border-border p-4 rounded-xl space-y-2">
                      <h3 className="text-foreground font-bold text-sm flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary shrink-0" />
                        الانتشار الميسر (Facilitated Diffusion)
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                        يحدث للمواد القطبية أو الأيونات المشحونة (مثل Na⁺ و K⁺ والغلوكوز) التي لا تستطيع اختراق طبقة الليبيدات بمفردها، فتستعين بقنوات بروتينية متخصصة أو نواقل جزيئية، ويتم دائماً مع تدرج التركيز ودون استهلاك ATP.
                      </p>
                    </div>

                    <div className="bg-muted/40 border border-border p-4 rounded-xl space-y-2">
                      <h3 className="text-foreground font-bold text-sm flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary shrink-0" />
                        النقل النشط ومضخة (Na⁺/K⁺ Pump)
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                        ضخ المواد عكس تدرج التركيز الطبيعي (من التركيز المنخفض إلى المرتفع). تستهلك مضخة الصوديوم والبوتاسيوم جزيء ATP واحداً لتضخ 3 أيونات Na⁺ للخارج وتدخل أيوني K⁺ للداخل، مما يحافظ على استقطاب الغشاء وإمكانية توليد السيالات العصبية.
                      </p>
                    </div>
                  </div>
                )}

                {activeGuideTab === 'missions' && (
                  <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      نفّذ التحديات المعملية التالية داخل المحاكاة لإتقان آليات النقل الحيوي. يمكنك التنقل بين شاشات التجربة الثلاث من الشريط السفلي داخل المحاكاة:
                    </p>
                    {LAB_MISSIONS.map((m, idx) => (
                      <div key={m.id} className="bg-muted/40 border border-border p-4 rounded-xl space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <span className="inline-block text-xs px-2 py-0.5 rounded-md bg-primary/10 text-primary font-semibold border border-primary/20">
                              الشاشة: {m.screen}
                            </span>
                            <h3 className="font-bold text-sm text-foreground">
                              المهمة {idx + 1}: {m.title}
                            </h3>
                          </div>
                          <Target className="w-4 h-4 text-primary shrink-0 mt-1" />
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{m.target}</p>
                        <div className="p-2.5 bg-card rounded-lg border border-border text-xs text-muted-foreground leading-relaxed">
                          <span className="text-primary font-bold">معيار التحقق: </span>{m.condition}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeGuideTab === 'quiz' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 border border-border px-3.5 py-3 rounded-xl text-xs">
                      <div className="space-y-0.5">
                        <div className="text-primary font-bold">
                          الجولة {currentRoundInCycle} من {totalRoundsPerCycle} • الدورة {cycleNumber}
                        </div>
                        <div className="text-muted-foreground">
                          بنك الأسئلة: {QUIZ_QUESTIONS.length} سؤالاً (عُرض {seenIds.length} من {QUIZ_QUESTIONS.length})
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRestartQuiz}
                        className="h-9 px-3 text-xs gap-1.5 rounded-lg border-border bg-card text-foreground hover:bg-muted shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        إعادة الأسئلة
                      </Button>
                    </div>

                    {activeQuestions.map((q, qIdx) => (
                      <div key={q.id} className="bg-muted/40 border border-border p-4 rounded-xl space-y-3">
                        <h3 className="text-xs sm:text-sm font-bold text-foreground leading-relaxed">
                          {qIdx + 1}. {q.question}
                        </h3>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let btnStyle = 'bg-card border-border text-foreground hover:bg-muted';
                            if (quizSubmitted) {
                              if (isCorrect) {
                                btnStyle = 'bg-primary/15 border-primary text-foreground font-semibold';
                              } else if (isSelected) {
                                btnStyle = 'bg-destructive/15 border-destructive text-foreground';
                              }
                            } else if (isSelected) {
                              btnStyle = 'bg-primary/15 border-primary text-foreground font-semibold';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => handleAnswerQuiz(q.id, oIdx)}
                                className={`w-full min-h-[44px] text-right p-3 text-xs sm:text-sm rounded-xl border transition-all flex items-center justify-between gap-2 ${btnStyle}`}
                              >
                                <span className="leading-relaxed">{opt}</span>
                                {quizSubmitted && isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-3 bg-card rounded-lg border border-border text-xs text-muted-foreground leading-relaxed">
                            <span className="text-primary font-bold">التفسير العلمي: </span>{q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        type="button"
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < activeQuestions.length}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm h-11 rounded-xl"
                      >
                        تسليم الإجابات وتقييم الفهم
                      </Button>
                    ) : (
                      <div className="p-4 bg-primary/10 border border-primary/30 rounded-xl text-center space-y-3">
                        <h3 className="font-bold text-base text-foreground">
                          النتيجة: {quizScore} من {activeQuestions.length}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {quizScore === activeQuestions.length
                            ? 'أداء علمي باهر! لقد أتقنت آليات النقل عبر الأغشية الخلوية بدقة.'
                            : 'يمكنك مراجعة الأساس العلمي وإعادة الأسئلة لتجربة مجموعة جديدة وتحقيق الدرجة الكاملة.'}
                        </p>
                        <Button
                          type="button"
                          onClick={handleRestartQuiz}
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm h-11 rounded-xl gap-2"
                        >
                          <RotateCcw className="w-4 h-4" />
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

export default MembraneTransportSimulation;
