import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw, Maximize2, Minimize2,
  BookOpen, Layers, Target,
  ArrowRight, X, Atom, Sun
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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
      'لأن الإلكترونات كانت أثقل من البروتونات في نموذجه',
      'لأنه وفق الكهروديناميكا الكلاسيكية يجب أن يشع الإلكترون المتسارع طاقة باستمرار ويسقط لولبياً في النواة خلال جزء ضئيل من الثانية',
      'لأنه افترض أن الذرة كرة مصمتة لا تحتوي فراغاً'
    ],
    correctIndex: 2,
    explanation: 'الفيزياء الكلاسيكية تقضي بأن أي شحنة متسارعة تشع طاقة كهرومغناطيسية باستمرار، ما يعني فقدان الإلكترون لطاقته وسقوطه في النواة، وهو ما يناقض استقرار الذرات في الطبيعة.'
  },
  {
    id: 3,
    question: 'في الميكانيكا الموجية لشرودنغر، ماذا تمثل السحابة المدارية (الأوربيتال) المحيطة بالنواة؟',
    options: [
      'مساراً دائرياً محدداً بدقة يسير فيه الإلكترون ككوكب حول الشمس',
      'طبقة من الغازات تحمي النواة من الاصطدامات الخارجية',
      'حلقة صلبة غير قابلة للاختراق تحيط بالنواة',
      'منطقة ثلاثية الأبعاد في الفضاء تدل كثافتها على مربع الدالة الموجية |ψ|² (احتمالية العثور على الإلكترون)'
    ],
    correctIndex: 3,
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
      'أن الإلكترونات تسكن داخل النواة ولا تتحرك',
      'أن معظم حجم الذرة فراغ وتتركز كتلتها وشحنتها الموجبة في نواة مركزية صغيرة جداً',
      'أن طاقة الإلكترون مكمّاة في مستويات محددة'
    ],
    correctIndex: 2,
    explanation: 'مرور معظم جسيمات ألفا دون انحراف أثبت أن معظم الذرة فراغ، بينما ارتداد نسبة ضئيلة جداً أثبت وجود نواة مركزية صغيرة كثيفة وموجبة الشحنة.'
  },
  {
    id: 7,
    question: 'متى يمتص إلكترون ذرة الهيدروجين فوتوناً ساقطاً عليه وفق نموذج بور؟',
    options: [
      'يمتص أي فوتون مهما كانت طاقته',
      'فقط عندما يكون الفوتون منخفض التردد جداً',
      'عندما يهبط الإلكترون إلى مستوى طاقة أدنى',
      'فقط عندما تساوي طاقة الفوتون تماماً فرق الطاقة بين مستواه الحالي ومستوى طاقة أعلى مسموح به'
    ],
    correctIndex: 3,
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
      'افتراضه عدم وجود نواة في الذرة',
      'عدم قدرته على تفسير أطياف الذرات متعددة الإلكترونات بدقة وتجاهله الطبيعة الموجية للإلكترون ومبدأ عدم اليقين',
      'عدم قدرته على حساب طاقة مستويات الهيدروجين'
    ],
    correctIndex: 2,
    explanation: 'نجح نموذج بور في تفسير طيف الهيدروجين، لكنه فشل في تفسير أطياف الذرات ذات الإلكترونات المتعددة، كما تعارضت فكرة المسارات المحددة مع مبدأ عدم اليقين لهايزنبرغ.'
  },
  {
    id: 11,
    question: 'ما الفكرة الأساسية التي أضافها لويس دي بروي ومهّدت لمعادلة شرودنغر الموجية؟',
    options: [
      'أن الإلكترون جسيم مادي بحت لا يملك أي خواص موجية',
      'أن الفوتونات تمتلك كتلة سكون كبيرة',
      'أن النواة تتكون من إلكترونات موجبة',
      'أن الجسيمات المادية كالإلكترونات تمتلك طبيعة موجية مرافقة، وتستقر المدارات عندما تكوّن موجة موقوفة حول النواة'
    ],
    correctIndex: 3,
    explanation: 'اقترح دي بروي ازدواجية الموجة والجسيم (λ = h/p)، وفسّر تكميم مدارات بور بأن محيط المدار يجب أن يحتوي عدداً صحيحاً من الأطوال الموجية للإلكترون.'
  },
  {
    id: 12,
    question: 'ما المعنى الفيزيائي للدالة الموجية (ψ) في النموذج الميكانيكي الكمي لشرودنغر؟',
    options: [
      'دالة رياضية تصف الحالة الكمية للإلكترون، ويعطي مربع قيمتها المطلقة |ψ|² كثافة احتمالية وجوده في الفضاء',
      'تمثل المسار الدائري الدقيق الذي يسلكه الإلكترون',
      'تمثل سرعة دوران النواة حول نفسها',
      'تمثل شدة المجال المغناطيسي للنواة فقط'
    ],
    correctIndex: 0,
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
      'يحدد كتلة البروتون داخل النواة',
      'يحدد شحنة الإلكترون الكهربائية',
      'يحدد الشكل الهندسي للأوربيتال (مثل الشكل الكروي s أو الفصي p)',
      'يحدد درجة حرارة الغاز المحيط بالذرة'
    ],
    correctIndex: 2,
    explanation: 'يحدد عدد الكم الرئيسي n مستوى الطاقة الرئيسي وحجم الأوربيتال، بينما يحدد عدد الكم الثانوي l شكله الهندسي (l=0 للمدار الكروي s، وl=1 للمدار الفصي p)، ويحدد m اتجاهه الفراغي.'
  },
  {
    id: 15,
    question: 'في نموذج شرودنغر، أي العبارات التالية تصف الأوربيتال الكروي (1s) في ذرة الهيدروجين بشكل صحيح؟',
    options: [
      'يتكون من فصّين متقابلين على محور واحد فقط',
      'يمنع وجود الإلكترون في أي منطقة قريبة من النواة',
      'يمثل مساراً دائرياً مسطحاً بنصف قطر ثابت لا يتغير',
      'يمتلك تماثلاً كروياً حول النواة وتكون كثافة احتمالية وجود الإلكترون أعلى بالقرب من النواة وتتناقص بالابتعاد عنها'
    ],
    correctIndex: 3,
    explanation: 'الأوربيتال 1s (حيث n=1, l=0, m=0) متماثل كروياً حول النواة، وتصف سحابته الاحتمالية توزيع وجود الإلكترون في الفضاء ثلاثي الأبعاد.'
  },
  {
    id: 16,
    question: 'ما المقصود بالحالة الأرضية (Ground State) مقابل حالة الإثارة (Excited State) في ذرة الهيدروجين؟',
    options: [
      'الحالة الأرضية هي أدنى مستوى طاقة مسموح به (n = 1 بطاقة 13.6- eV)، بينما حالة الإثارة هي وجود الإلكترون في مستوى أعلى (n ≥ 2)',
      'الحالة الأرضية هي خروج الإلكترون نهائياً من الذرة',
      'حالة الإثارة هي أدنى طاقة ممكنة للذرة',
      'لا يوجد فرق في الطاقة بين الحالة الأرضية وحالات الإثارة'
    ],
    correctIndex: 0,
    explanation: 'تكون ذرة الهيدروجين أكثر استقراراً في حالتها الأرضية (n=1, E₁ = -13.6 eV)، وعند امتصاص فوتون مناسب تنتقل إلى حالة إثارة أعلى (n ≥ 2) ثم تعود مشعةً فوتوناً.'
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

  // Keep fullscreen state synchronized with browser fullscreenchange (including Esc key)
  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        setIsFullscreen(Boolean(document.fullscreenElement));
      });
    } else {
      document.exitFullscreen?.().catch(() => {
        setIsFullscreen(Boolean(document.fullscreenElement));
      });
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
                  نماذج ذرة الهيدروجين
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-semibold border border-border hidden md:inline shrink-0">
                  مختبر آفاق العلم 2.0
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground hidden lg:block truncate">
                التطور التاريخي للنماذج الذرية • أطياف الانبعاث والامتصاص • نموذج بور وميكانيكا الكم لشرودنغر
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
            className="h-9 px-3 text-xs gap-1.5 rounded-xl"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">دليل ومهمات التجربة</span>
            <span className="sm:hidden">الدليل</span>
          </Button>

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

          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleFullscreen}
            className="h-9 w-9 p-0 rounded-xl border-border"
            title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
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
          src="/simulations/models-of-the-hydrogen-atom.html?initialScreen=1"
          title="نماذج ذرة الهيدروجين | منصة آفاق العلم 2.0"
          className="w-full h-full border-0 block"
          allow="fullscreen; autoplay; clipboard-write"
          loading="eager"
        />
      </main>

      <PhetCredit />

      {/* Slide-over Lab Manual Drawer */}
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
                    <p className="text-xs text-muted-foreground">الفيزياء الذرية وميكانيكا الكم</p>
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

              {/* Navigation Tabs */}
              <div className="grid grid-cols-3 p-2 bg-muted/30 border-b border-border gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('theory')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-xl transition-all ${
                    activeGuideTab === 'theory'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  الأساس العلمي
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('missions')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-xl transition-all ${
                    activeGuideTab === 'missions'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  المهمات والتجارب
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('quiz')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-xl transition-all ${
                    activeGuideTab === 'quiz'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  }`}
                >
                  اختبار الفهم
                </button>
              </div>

              {/* Drawer Content Area */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-sm text-foreground select-text">
                {activeGuideTab === 'theory' && (
                  <div className="space-y-4">
                    <div className="bg-muted/40 border border-border p-4 rounded-2xl">
                      <h4 className="text-foreground font-bold mb-2 flex items-center gap-2">
                        <Sun className="w-4 h-4 text-primary shrink-0" />
                        نموذج بور وتكميم مستويات الطاقة
                      </h4>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        افترض نيلز بور عام 1913 أن الإلكترونات تدور في مدارات دائرية محددة ذات طاقة مكممة دون أن تشع طاقة. تعطى طاقة المدار n بالعلاقة:
                      </p>
                      <div className="my-2.5 p-2.5 rounded-xl bg-background border border-border font-mono text-xs text-center text-primary font-semibold" dir="ltr">
                        E_n = -13.6 eV / n²
                      </div>
                      <p className="text-xs text-muted-foreground">
                        يشع الإلكترون فوتوناً فقط عند هبوطه من مدار علوي n_initial إلى مدار سفلي n_final بطاقة:
                      </p>
                      <div className="mt-2 p-2 rounded-lg bg-background border border-border font-mono text-xs text-center text-primary font-semibold" dir="ltr">
                        ΔE = h · ν = h · c / λ
                      </div>
                    </div>

                    <div className="bg-muted/40 border border-border p-4 rounded-2xl">
                      <h4 className="text-foreground font-bold mb-2 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary shrink-0" />
                        موجات دي بروي والميكانيكا الموجية
                      </h4>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        اقترح لويس دي بروي عام 1924 أن الإلكترون يسلك سلوك موجة مستقرة (Standing Wave) في مداره، بحيث يجب أن يكون محيط المدار مساوياً لعدد صحيح من أطوال موجة دي بروي (2πr = nλ)، مما يفسر تكميم المدارات بشكل طبيعي.
                      </p>
                    </div>

                    <div className="bg-muted/40 border border-border p-4 rounded-2xl">
                      <h4 className="text-foreground font-bold mb-2 flex items-center gap-2">
                        <Atom className="w-4 h-4 text-primary shrink-0" />
                        نموذج شرودنغر والأعداد الكمية الثلاثة
                      </h4>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        تصف معادلة شرودنغر الإلكترون كسحابة احتمالية تحددها ثلاثة أعداد كمية:
                      </p>
                      <ul className="text-xs space-y-1.5 list-disc list-inside text-muted-foreground mt-2">
                        <li><strong className="text-foreground">العدد الكمي الرئيسي (n):</strong> يحدد مستوى الطاقة ومتوسط بعد السحابة عن النواة.</li>
                        <li><strong className="text-foreground">العدد الكمي المداري (l):</strong> يحدد الشكل الهندسي للسحابة المدارية (s كروي، p فصي...).</li>
                        <li><strong className="text-foreground">العدد الكمي المغناطيسي (m):</strong> يحدد اتجاه المدار في الفضاء ثلاثي الأبعاد.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {activeGuideTab === 'missions' && (
                  <div className="space-y-4">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      نفّذ التحديات المعملية التالية داخل المحاكاة لاكتشاف أسرار الفيزياء الذرية:
                    </p>
                    {LAB_MISSIONS.map((m, idx) => (
                      <div key={m.id} className="bg-muted/40 border border-border p-4 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-primary">المهمة {idx + 1}: {m.title}</span>
                          <Target className="w-4 h-4 text-primary shrink-0" />
                        </div>
                        <p className="text-xs text-foreground leading-relaxed">{m.target}</p>
                        <div className="p-2.5 bg-background rounded-xl border border-border text-xs text-muted-foreground">
                          <span className="text-primary font-bold">معيار التحقق: </span>{m.condition}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeGuideTab === 'quiz' && (
                  <div className="space-y-4">
                    {/* Round info & progress bar */}
                    <div className="p-3 bg-muted/40 border border-border rounded-2xl space-y-2">
                      <div className="flex items-center justify-between text-xs text-foreground">
                        <span className="font-bold text-primary">
                          الجولة {quizRound.roundNumber} • {Object.keys(quizAnswers).length} / {quizRound.questions.length} مُجاب
                        </span>
                        <span className="text-muted-foreground">
                          بنك الأسئلة: {quizRound.seenIds.length} / {QUIZ_QUESTIONS.length}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${(Object.keys(quizAnswers).length / quizRound.questions.length) * 100}%` }}
                        />
                      </div>
                      {quizRound.startedNewCycle && (
                        <p className="text-xs text-primary">
                          أكملت جميع أسئلة البنك! بدأت دورة جديدة بأسئلة وترتيب خيارات مختلف.
                        </p>
                      )}
                    </div>

                    {quizRound.questions.map(q => (
                      <div key={`${quizRound.roundNumber}-${q.id}`} className="bg-muted/40 border border-border p-4 rounded-2xl space-y-3">
                        <h4 className="text-xs sm:text-sm font-bold text-foreground leading-relaxed">{q.displayNumber}. {q.question}</h4>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let btnStyle = 'bg-background border-border text-foreground hover:bg-accent';
                            if (quizSubmitted) {
                              if (isCorrect) btnStyle = 'bg-emerald-500/15 border-emerald-500 text-foreground font-semibold';
                              else if (isSelected) btnStyle = 'bg-destructive/15 border-destructive text-foreground';
                            } else if (isSelected) {
                              btnStyle = 'bg-primary/15 border-primary text-foreground font-semibold';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() => handleAnswerQuiz(q.id, oIdx)}
                                className={`w-full text-right p-2.5 text-xs rounded-xl border transition-all leading-relaxed ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div className="p-3 bg-background rounded-xl border border-border text-xs text-muted-foreground leading-relaxed">
                            <span className="text-primary font-bold">التفسير العلمي: </span>{q.explanation}
                          </div>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={Object.keys(quizAnswers).length < quizRound.questions.length}
                        className="w-full font-bold text-xs h-10 rounded-xl"
                      >
                        تسليم الإجابات وتقييم الفهم
                      </Button>
                    ) : (
                      <div className="p-4 bg-accent/60 border border-primary/30 rounded-2xl text-center space-y-3">
                        <h4 className="font-bold text-primary">النتيجة: {quizScore} من {quizRound.questions.length}</h4>
                        <div className="flex items-center justify-center gap-4 text-xs">
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">صحيحة: {quizScore}</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-destructive font-semibold">خاطئة: {quizRound.questions.length - quizScore}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {quizScore === quizRound.questions.length
                            ? 'إنجاز علمي مذهل! استوعبت تطور النماذج الذرية وميكانيكا الكم بجدارة.'
                            : 'يمكنك مراجعة التفسيرات العلمية وإعادة الأسئلة بمجموعة جديدة لتعزيز فهمك.'}
                        </p>
                        <Button
                          onClick={handleRestartQuiz}
                          variant="outline"
                          className="w-full text-xs font-bold h-9 rounded-xl gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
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
