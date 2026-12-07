import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Pause, RotateCcw, Maximize2, Minimize2, 
  Sparkles, BookOpen, Layers, Target, CheckCircle2, 
  ArrowRight, X, Atom, Sun, Compass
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

interface ActiveQuizQuestion extends QuizQuestion {
  displayNumber: number;
}

interface QuizRoundState {
  questions: ActiveQuizQuestion[];
  seenIds: number[];
  roundNumber: number;
  startedNewCycle: boolean;
}

const QUIZ_ROUND_SIZE = 5;

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'وفقاً لنموذج بور لذرة الهيدروجين، متى ينبعث فوتون ضوئي من الذرة؟',
    options: [
      'عندما يمتص الإلكترون طاقة ويهرب خارج الذرة كلياً',
      'عندما ينتقل الإلكترون هابطاً من مستوى طاقة أعلى إلى مستوى طاقة أدنى (hν = E_high - E_low)',
      'عندما يسكن الإلكترون تماماً في مكانه دون حركة',
      'عندما ينشطر البروتون داخل النواة'
    ],
    correctIndex: 1,
    explanation: 'تكميم الطاقة يعني أن الذرة تشع طاقة على شكل فوتون مفرد بتردد محدد فقط عند انتقال الإلكترون من مستوى طاقة أعلى إلى مستوى أدنى، وتساوي طاقة الفوتون فرق الطاقة بين المستويين.'
  },
  {
    id: 2,
    question: 'لماذا فشل نموذج رذرفورد الكلاسيكي للذرة (النموذج الكوكبي) في تفسير استقرار الذرة؟',
    options: [
      'لأنه لم يفترض وجود نواة في مركز الذرة',
      'لأنه وفق الكهروديناميكا الكلاسيكية يجب أن يشع الإلكترون المتسارع طاقة باستمرار ويسقط لولبياً في النواة خلال جزء ضئيل من الثانية',
      'لأن الإلكترونات كانت أثقل من البروتونات في نموذجه',
      'لأنه افترض أن الذرة كرة مصمتة لا تحتوي فراغاً'
    ],
    correctIndex: 1,
    explanation: 'الفيزياء الكلاسيكية تقضي بأن أي شحنة متسارعة تشع طاقة كهرومغناطيسية باستمرار، ما يعني فقدان الإلكترون لطاقته وسقوطه في النواة، وهو ما يناقض استقرار الذرات في الطبيعة.'
  },
  {
    id: 3,
    question: 'في الميكانيكا الموجية لشرودنغر، ماذا تمثل السحابة المدارية (الأوربيتال) المحيطة بالنواة؟',
    options: [
      'مساراً دائرياً محدداً بدقة يسير فيه الإلكترون ككوكب حول الشمس',
      'منطقة ثلاثية الأبعاد في الفضاء تدل كثافتها على مربع الدالة الموجية |ψ|² (احتمالية العثور على الإلكترون)',
      'طبقة من الغازات تحمي النواة من الاصطدامات الخارجية',
      'حلقة صلبة غير قابلة للاختراق تحيط بالنواة'
    ],
    correctIndex: 1,
    explanation: 'لا يمتلك الإلكترون في ميكانيكا الكم مساراً محدداً؛ بل تصف الدالة الموجية ψ حالته الكمية، ويمثل مربعها |ψ|² كثافة احتمالية وجود الإلكترون في كل نقطة من الفضاء.'
  },
  {
    id: 4,
    question: 'كيف تصوّر جون دالتون الذرة في نموذجه الذري الأول؟',
    options: [
      'كرة مصمتة متجانسة غير قابلة للانقسام تتشابه في العنصر الواحد',
      'سحابة احتمالية ثلاثية الأبعاد تحيط بنواة موجبة',
      'نواة صغيرة تدور حولها إلكترونات في مستويات طاقة مكمّاة',
      'شحنة موجبة موزعة بانتظام تتخللها إلكترونات سالبة'
    ],
    correctIndex: 0,
    explanation: 'اقترح دالتون أن المادة تتكون من ذرات كروية مصمتة غير قابلة للانقسام، قبل اكتشاف الجسيمات دون الذرية مثل الإلكترون والنواة.'
  },
  {
    id: 5,
    question: 'ما الاكتشاف الذي قاد جوزيف طومسون إلى اقتراح نموذج «فطيرة الزبيب» للذرة؟',
    options: [
      'اكتشاف النيوترون المتعادل كهربائياً',
      'اكتشاف الإلكترون سالب الشحنة من خلال تجارب أشعة المهبط',
      'رصد طيف الانبعاث الخطي لذرة الهيدروجين',
      'تشتت جسيمات ألفا عبر صفيحة الذهب الرقيقة'
    ],
    correctIndex: 1,
    explanation: 'أثبت طومسون وجود الإلكترونات سالبة الشحنة داخل الذرة، فافترض أنها مغروسة داخل كرة موجبة الشحنة لتبقى الذرة متعادلة كهربائياً.'
  },
  {
    id: 6,
    question: 'ماذا أثبتت تجربة رذرفورد لتشتت جسيمات ألفا عبر صفيحة الذهب الرقيقة؟',
    options: [
      'أن الذرة مصمتة بالكامل ولا يوجد فيها فراغ',
      'أن معظم حجم الذرة فراغ وتتركز كتلتها وشحنتها الموجبة في نواة مركزية صغيرة جداً',
      'أن الإلكترونات تسكن داخل النواة ولا تتحرك',
      'أن طاقة الإلكترون مكمّاة في مستويات محددة'
    ],
    correctIndex: 1,
    explanation: 'مرور معظم جسيمات ألفا دون انحراف أثبت أن معظم الذرة فراغ، بينما ارتداد نسبة ضئيلة جداً أثبت وجود نواة مركزية صغيرة كثيفة وموجبة الشحنة.'
  },
  {
    id: 7,
    question: 'متى يمتص إلكترون ذرة الهيدروجين فوتوناً ساقطاً عليه وفق نموذج بور؟',
    options: [
      'يمتص أي فوتون مهما كانت طاقته',
      'فقط عندما تساوي طاقة الفوتون تماماً فرق الطاقة بين مستواه الحالي ومستوى طاقة أعلى مسموح به',
      'فقط عندما يكون الفوتون منخفض التردد جداً',
      'عندما يهبط الإلكترون إلى مستوى طاقة أدنى'
    ],
    correctIndex: 1,
    explanation: 'لأن مستويات الطاقة مكمّاة، لا يُمتص الفوتون إلا إذا طابقت طاقته hν تماماً فرق الطاقة ΔE اللازم لنقل الإلكترون إلى مستوى طاقة أعلى محدد.'
  },
  {
    id: 8,
    question: 'ما العلاقة الصحيحة التي تربط طاقة الفوتون (E) بتردده (ν) وثابت بلانك (h)؟',
    options: [
      'E = h × ν',
      'E = h / ν',
      'E = ν / h',
      'E = h + ν'
    ],
    correctIndex: 0,
    explanation: 'تتناسب طاقة الفوتون طردياً مع تردده وفق علاقة بلانك E = hν، وكلما زاد التردد (وقل الطول الموجي) زادت طاقة الفوتون.'
  },
  {
    id: 9,
    question: 'لماذا يظهر طيف الانبعاث لذرة الهيدروجين على شكل خطوط ملونة منفصلة وليس طيفاً مستمراً؟',
    options: [
      'لأن الإلكترون يمكنه امتلاك أي قيمة عشوائية للطاقة',
      'لأن طاقة الإلكترون مكمّاة في مستويات محددة، فتنتج فوتونات بأطوال موجية محددة فقط عند الانتقال بينها',
      'لأن الضوء ينكسر عشوائياً في المنشور الزجاجي',
      'لأن نواة الهيدروجين تبتلع معظم الألوان'
    ],
    correctIndex: 1,
    explanation: 'تكميم مستويات الطاقة يحصر الانتقالات الممكنة بقيم طاقة محددة، مما يولّد خطوطاً طيفية منفصلة تميّز ذرة الهيدروجين كبصمة ضوئية.'
  },
  {
    id: 10,
    question: 'ما أبرز أوجه القصور في نموذج بور الذري التي دفعت لتطوير ميكانيكا الكم؟',
    options: [
      'فشله في تفسير استقرار ذرة الهيدروجين كلياً',
      'عدم قدرته على تفسير أطياف الذرات متعددة الإلكترونات بدقة وتجاهله الطبيعة الموجية للإلكترون ومبدأ عدم اليقين',
      'افتراضه عدم وجود نواة في الذرة',
      'عدم قدرته على حساب طاقة مستويات الهيدروجين'
    ],
    correctIndex: 1,
    explanation: 'نجح نموذج بور في تفسير طيف الهيدروجين، لكنه فشل في تفسير أطياف الذرات ذات الإلكترونات المتعددة، كما تعارضت فكرة المسارات المحددة مع مبدأ عدم اليقين لهايزنبرغ.'
  },
  {
    id: 11,
    question: 'ما الفكرة الأساسية التي أضافها لويس دي بروي ومهّدت لمعادلة شرودنغر الموجية؟',
    options: [
      'أن الإلكترون جسيم مادي بحت لا يملك أي خواص موجية',
      'أن الجسيمات المادية كالإلكترونات تمتلك طبيعة موجية مرافقة، وتستقر المدارات عندما تكوّن موجة موقوفة حول النواة',
      'أن الفوتونات تمتلك كتلة سكون كبيرة',
      'أن النواة تتكون من إلكترونات موجبة'
    ],
    correctIndex: 1,
    explanation: 'اقترح دي بروي ازدواجية الموجة والجسيم (λ = h/p)، وفسّر تكميم مدارات بور بأن محيط المدار يجب أن يحتوي عدداً صحيحاً من الأطوال الموجية للإلكترون.'
  },
  {
    id: 12,
    question: 'ما المعنى الفيزيائي للدالة الموجية (ψ) في النموذج الميكانيكي الكمي لشرودنغر؟',
    options: [
      'تمثل المسار الدائري الدقيق الذي يسلكه الإلكترون',
      'دالة رياضية تصف الحالة الكمية للإلكترون، ويعطي مربع قيمتها المطلقة |ψ|² كثافة احتمالية وجوده في الفضاء',
      'تمثل سرعة دوران النواة حول نفسها',
      'تمثل شدة المجال المغناطيسي للنواة فقط'
    ],
    correctIndex: 1,
    explanation: 'الدالة الموجية ψ نفسها سعة احتمالية رياضية، أما |ψ|² فيحدد احتمال العثور على الإلكترون في وحدة الحجم عند كل نقطة حول النواة.'
  },
  {
    id: 13,
    question: 'ما الفرق الجوهري بين «المدار» في نموذج بور و«الأوربيتال» في نموذج شرودنغر الكمي؟',
    options: [
      'لا يوجد أي فرق علمي بينهما سوى الاسم',
      'مدار بور مسار دائري ثنائي الأبعاد محدد بدقة، بينما الأوربيتال منطقة ثلاثية الأبعاد تصف احتمالية وجود الإلكترون',
      'الأوربيتال مسار مستقيم بينما مدار بور سحابة كروية',
      'مدار بور يوجد في الذرات الثقيلة فقط بينما الأوربيتال في الهيدروجين فقط'
    ],
    correctIndex: 1,
    explanation: 'استبدل النموذج الكمي فكرة المسار الكلاسيكي المحدد (المدار) بمفهوم الأوربيتال الذي يعبّر عن التوزيع الاحتمالي ثلاثي الأبعاد للإلكترون.'
  },
  {
    id: 14,
    question: 'ما الدور الذي يؤديه عدد الكم الثانوي (الزخم الزاوي l) في تحديد خصائص الأوربيتال في نموذج شرودنغر؟',
    options: [
      'يحدد الشكل الهندسي للأوربيتال (مثل الشكل الكروي s أو الفصي p)',
      'يحدد كتلة البروتون داخل النواة',
      'يحدد شحنة الإلكترون الكهربائية',
      'يحدد درجة حرارة الغاز المحيط بالذرة'
    ],
    correctIndex: 0,
    explanation: 'يحدد عدد الكم الرئيسي n مستوى الطاقة الرئيسي وحجم الأوربيتال، بينما يحدد عدد الكم الثانوي l شكله الهندسي (l=0 للمدار الكروي s، وl=1 للمدار الفصي p)، ويحدد m اتجاهه الفراغي.'
  },
  {
    id: 15,
    question: 'في نموذج شرودنغر، أي العبارات التالية تصف الأوربيتال الكروي (1s) في ذرة الهيدروجين بشكل صحيح؟',
    options: [
      'يتكون من فصّين متقابلين على محور واحد فقط',
      'يمتلك تماثلاً كروياً حول النواة وتكون كثافة احتمالية وجود الإلكترون أعلى بالقرب من النواة وتتناقص بالابتعاد عنها',
      'يمنع وجود الإلكترون في أي منطقة قريبة من النواة',
      'يمثل مساراً دائرياً مسطحاً بنصف قطر ثابت لا يتغير'
    ],
    correctIndex: 1,
    explanation: 'الأوربيتال 1s (حيث n=1, l=0, m=0) متماثل كروياً حول النواة، وتصف سحابته الاحتمالية توزيع وجود الإلكترون في الفضاء ثلاثي الأبعاد.'
  }
];

function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildActiveQuestion(base: QuizQuestion, displayNumber: number): ActiveQuizQuestion {
  const optionOrder = shuffleList(base.options.map((_, idx) => idx));
  return {
    ...base,
    displayNumber,
    options: optionOrder.map((idx) => base.options[idx]),
    correctIndex: optionOrder.indexOf(base.correctIndex),
  };
}

function createNextQuizRound(
  bank: QuizQuestion[],
  roundSize: number,
  seenIds: number[],
  lastRoundIds: number[],
  nextRoundNumber: number
): QuizRoundState {
  const effectiveSize = Math.min(bank.length, Math.max(1, roundSize));
  const seenSet = new Set(seenIds);
  const unseen = bank.filter((q) => !seenSet.has(q.id));

  if (unseen.length >= effectiveSize) {
    const picked = shuffleList(unseen).slice(0, effectiveSize);
    return {
      questions: picked.map((q, idx) => buildActiveQuestion(q, idx + 1)),
      seenIds: [...seenIds, ...picked.map((q) => q.id)],
      roundNumber: nextRoundNumber,
      startedNewCycle: false,
    };
  }

  // Remaining unseen questions first, then start a fresh cycle avoiding the immediately previous round
  const picked: QuizQuestion[] = [...shuffleList(unseen)];
  const pickedIds = new Set(picked.map((q) => q.id));
  const lastRoundSet = new Set(lastRoundIds);

  const nonRepeatingPool = shuffleList(
    bank.filter((q) => !pickedIds.has(q.id) && !lastRoundSet.has(q.id))
  );
  for (const q of nonRepeatingPool) {
    if (picked.length >= effectiveSize) break;
    picked.push(q);
    pickedIds.add(q.id);
  }

  if (picked.length < effectiveSize) {
    const fallbackPool = shuffleList(bank.filter((q) => !pickedIds.has(q.id)));
    for (const q of fallbackPool) {
      if (picked.length >= effectiveSize) break;
      picked.push(q);
      pickedIds.add(q.id);
    }
  }

  return {
    questions: picked.map((q, idx) => buildActiveQuestion(q, idx + 1)),
    seenIds: picked.map((q) => q.id),
    roundNumber: nextRoundNumber,
    startedNewCycle: nextRoundNumber > 1,
  };
}

const LAB_MISSIONS = [
  {
    id: 'm1',
    title: 'مقارنة نماذج الذرة التاريخية',
    target: 'انتقل بين نماذج الذرة (دالتون، طومسون، رذرفورد، بور، دي بروي، شرودنغر) وشغّل مصدر الضوء لملاحظة كيفية تفسير كل نموذج للتفاعل مع الفوتونات.',
    condition: 'ملاحظة الفرق بين التنبؤ الكلاسيكي المستمر وتكميم الطيف في النماذج الكمية.'
  },
  {
    id: 'm2',
    title: 'إثارة الإلكترون بالضوء أحادي اللون',
    target: 'اضبط الضوء على الوضع أحادي اللون (Monochromatic) عند الطول الموجي 122 نانومتر (فوق بنفسجي) لإثارة الإلكترون من n=1 إلى n=2.',
    condition: 'امتصاص الإلكترون للفوتون وانتقاله إلى المدار الثاني ثم هبوطه مشعاً فوتوناً.'
  },
  {
    id: 'm3',
    title: 'استكشاف الأشكال المدارية في نموذج شرودنغر',
    target: 'اختر نموذج شرودنغر وتصفح حالات أعداد الكم (n, l, m) لمشاهدة التغير الهندسي للمدار من كروي (s) إلى فصي (p).',
    condition: 'عرض المدارات الفراغية ثلاثية الأبعاد بتوزيعاتها الاحتمالية.'
  }
];

const ModelsOfHydrogenAtomSimulation: React.FC = () => {
  const navigate = useNavigate();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'theory' | 'missions' | 'quiz'>('theory');
  const [quizRound, setQuizRound] = useState<QuizRoundState>(() =>
    createNextQuizRound(QUIZ_QUESTIONS, QUIZ_ROUND_SIZE, [], [], 1)
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [iframeKey, setIframeKey] = useState(0);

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
    if (quizSubmitted) return;
    let score = 0;
    quizRound.questions.forEach(q => {
      if (quizAnswers[q.id] === q.correctIndex) {
        score++;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === quizRound.questions.length) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
  };

  const handleRestartQuiz = () => {
    setQuizRound((prev) =>
      createNextQuizRound(
        QUIZ_QUESTIONS,
        QUIZ_ROUND_SIZE,
        prev.seenIds,
        prev.questions.map((q) => q.id),
        prev.roundNumber + 1
      )
    );
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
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
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-pink-600 flex items-center justify-center shadow-md shadow-fuchsia-500/20">
              <Atom className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xs sm:text-sm text-white tracking-tight">
                  نماذج ذرة الهيدروجين
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-fuchsia-950/80 text-fuchsia-300 font-bold border border-fuchsia-800/60 hidden md:inline">
                  مختبر ذروة العلم 2.0
                </span>
              </div>
              <div className="text-[10.5px] text-slate-400 hidden lg:block">
                التطور التاريخي للنماذج الذرية • أطياف الانبعاث والامتصاص • نموذج بور وميكانيكا الكم لشرودنغر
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
            className="h-8.5 px-3 text-xs gap-1.5 rounded-xl border-fuchsia-500/30 bg-fuchsia-950/20 text-fuchsia-300 hover:bg-fuchsia-900/40 hover:text-fuchsia-200"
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
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src="/simulations/models-of-the-hydrogen-atom.html?initialScreen=1"
          title="نماذج ذرة الهيدروجين | منصة ذروة العلم 2.0"
          className="w-full h-full border-0 block"
          allow="fullscreen; autoplay; clipboard-write"
          loading="eager"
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
                  <div className="w-8 h-8 rounded-lg bg-fuchsia-600 text-white flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">الدليل العلمي والتحديات المعملية</h3>
                    <p className="text-[11px] text-slate-400">الفيزياء الذرية وميكانيكا الكم</p>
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
                      ? 'bg-fuchsia-600/20 text-fuchsia-400 border border-fuchsia-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  الأساس العلمي
                </button>
                <button
                  onClick={() => setActiveGuideTab('missions')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    activeGuideTab === 'missions' 
                      ? 'bg-fuchsia-600/20 text-fuchsia-400 border border-fuchsia-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  المهمات والتجارب
                </button>
                <button
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    activeGuideTab === 'quiz' 
                      ? 'bg-fuchsia-600/20 text-fuchsia-400 border border-fuchsia-500/40' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  اختبار الفهم
                </button>
              </div>

              {/* Drawer Content Area */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6 text-sm text-slate-300">
                {activeGuideTab === 'theory' && (
                  <div className="space-y-4">
                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Sun className="w-4 h-4 text-amber-400" />
                        نموذج بور وتكميم مستويات الطاقة
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        افترض نيلز بور عام 1913 أن الإلكترونات تدور في مدارات دائرية محددة ذات طاقة مكممة دون أن تشع طاقة. تعطى طاقة المدار n بالعلاقة:
                      </p>
                      <div className="my-2.5 p-2.5 rounded-lg bg-slate-950/80 border border-fuchsia-500/20 font-mono text-xs text-center text-fuchsia-300" dir="ltr">
                        E_n = -13.6 eV / n²
                      </div>
                      <p className="text-[11.5px] text-slate-400">
                        يشع الإلكترون فوتوناً فقط عند هبوطه من مدار علوي n_initial إلى مدار سفلي n_final بطاقة:
                      </p>
                      <div className="my-1.5 font-mono text-xs text-center text-cyan-300" dir="ltr">
                        ΔE = h · ν = h · c / λ
                      </div>
                    </div>

                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-purple-400" />
                        موجات دي بروي والميكانيكا الموجية
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        اقترح لويس دي بروي عام 1924 أن الإلكترون يسلك سلوك موجة مستقرة (Standing Wave) في مداره، بحيث يجب أن يكون محيط المدار مساوياً لعدد صحيح من أطوال موجة دي بروي (2πr = nλ)، مما يفسر تكميم المدارات بشكل طبيعي.
                      </p>
                    </div>

                    <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl">
                      <h4 className="text-white font-bold mb-2 flex items-center gap-2">
                        <Atom className="w-4 h-4 text-fuchsia-400" />
                        نموذج شرودنغر والأعداد الكمية الثلاثة
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-300">
                        تصف معادلة شرودنغر الإلكترون كسحابة احتمالية تحددها ثلاثة أعداد كمية:
                      </p>
                      <ul className="text-xs space-y-1.5 list-disc list-inside text-slate-300 mt-2">
                        <li><strong className="text-white">العدد الكمي الرئيسي (n):</strong> يحدد مستوى الطاقة ومتوسط بعد السحابة عن النواة.</li>
                        <li><strong className="text-white">العدد الكمي المداري (l):</strong> يحدد الشكل الهندسي للسحابة المدارية (s كروي، p فصي...).</li>
                        <li><strong className="text-white">العدد الكمي المغناطيسي (m):</strong> يحدد اتجاه المدار في الفضاء ثلاثي الأبعاد.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {activeGuideTab === 'missions' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">
                      نفّذ التحديات المعملية التالية داخل المحاكاة لاكتشاف أسرار الفيزياء الذرية:
                    </p>
                    {LAB_MISSIONS.map((m, idx) => (
                      <div key={m.id} className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-fuchsia-400">المهمة {idx + 1}: {m.title}</span>
                          <Target className="w-4 h-4 text-fuchsia-400" />
                        </div>
                        <p className="text-xs text-slate-300">{m.target}</p>
                        <div className="p-2 bg-slate-950/60 rounded border border-slate-800/80 text-[11px] text-slate-400">
                          <span className="text-fuchsia-400 font-bold">معيار التحقق: </span>{m.condition}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeGuideTab === 'quiz' && (
                  <div className="space-y-4">
                    {/* Round info & progress bar */}
                    <div className="p-3 bg-slate-800/50 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span className="font-bold text-fuchsia-300">
                          الجولة {quizRound.roundNumber} • {Object.keys(quizAnswers).length} / {quizRound.questions.length} مُجاب
                        </span>
                        <span className="text-slate-400">
                          بنك الأسئلة: {quizRound.seenIds.length} / {QUIZ_QUESTIONS.length}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-fuchsia-500 transition-all duration-300"
                          style={{ width: `${(Object.keys(quizAnswers).length / quizRound.questions.length) * 100}%` }}
                        />
                      </div>
                      {quizRound.startedNewCycle && (
                        <p className="text-[11px] text-cyan-300">
                          أكملت جميع أسئلة البنك! بدأت دورة جديدة بأسئلة وترتيب خيارات مختلف.
                        </p>
                      )}
                    </div>

                    {quizRound.questions.map(q => (
                      <div key={`${quizRound.roundNumber}-${q.id}`} className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold text-white leading-relaxed">{q.displayNumber}. {q.question}</h4>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let btnStyle = "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800";
                            if (quizSubmitted) {
                              if (isCorrect) btnStyle = "bg-emerald-950/80 border-emerald-600 text-emerald-200";
                              else if (isSelected) btnStyle = "bg-rose-950/80 border-rose-600 text-rose-200";
                            } else if (isSelected) {
                              btnStyle = "bg-fuchsia-900/50 border-fuchsia-500 text-fuchsia-200";
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() => handleAnswerQuiz(q.id, oIdx)}
                                className={`w-full text-right p-2.5 text-xs rounded-lg border transition-all ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                            <span className="text-fuchsia-400 font-bold">التفسير العلمي: </span>{q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < quizRound.questions.length}
                        className="w-full bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold text-xs h-10 rounded-xl"
                      >
                        تسليم الإجابات وتقييم الفهم
                      </Button>
                    ) : (
                      <div className="p-4 bg-fuchsia-950/40 border border-fuchsia-600/40 rounded-xl text-center space-y-3">
                        <h4 className="font-bold text-fuchsia-300">النتيجة: {quizScore} من {quizRound.questions.length}</h4>
                        <div className="flex items-center justify-center gap-4 text-xs">
                          <span className="text-emerald-400 font-semibold">صحيحة: {quizScore}</span>
                          <span className="text-slate-500">•</span>
                          <span className="text-rose-400 font-semibold">خاطئة: {quizRound.questions.length - quizScore}</span>
                        </div>
                        <p className="text-xs text-slate-300">
                          {quizScore === quizRound.questions.length
                            ? 'إنجاز علمي مذهل! استوعبت تطور النماذج الذرية وميكانيكا الكم بجدارة.'
                            : 'يمكنك مراجعة التفسيرات العلمية وإعادة الأسئلة بمجموعة جديدة لتعزيز فهمك.'}
                        </p>
                        <Button
                          onClick={handleRestartQuiz}
                          variant="outline"
                          className="w-full border-fuchsia-500/60 text-fuchsia-200 hover:bg-fuchsia-900/40 text-xs font-bold h-9 rounded-xl"
                        >
                          <RotateCcw className="w-3.5 h-3.5 ml-1.5" />
                          إعادة الأسئلة (مجموعة جديدة)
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

export default ModelsOfHydrogenAtomSimulation;
