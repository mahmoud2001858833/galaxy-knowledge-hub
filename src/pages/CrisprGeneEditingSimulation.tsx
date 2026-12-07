import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Scissors, Play, Pause, RotateCcw, Award, CheckCircle2, XCircle, HelpCircle, 
  Activity, BookOpen, Dna, Maximize2, Minimize2, Sparkles, Trophy, ChevronLeft,
  Volume2, VolumeX, Download, Lightbulb, Target, CheckSquare 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import StarField from '@/components/StarField';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

interface TargetGene {
  id: string;
  nameAr: string;
  nameEn: string;
  diseaseAr: string;
  targetSequence: string;
  pamSequence: string;
  mutantBaseIndex: number;
  correctSequence: string;
}

const TARGET_GENES: TargetGene[] = [
  {
    id: 'hbb',
    nameAr: 'جين بيتا غلوبين (HBB)',
    nameEn: 'HBB Gene',
    diseaseAr: 'أنيميا الخلايا المنجلية (Sickle Cell Anemia)',
    targetSequence: 'CACCTGACTCCTGAGGAGAA',
    pamSequence: 'TGG',
    mutantBaseIndex: 11,
    correctSequence: 'CACCTGACTCCTGTGGAGAA',
  },
  {
    id: 'cftr',
    nameAr: 'جين قناة الكلوريد (CFTR)',
    nameEn: 'CFTR Gene',
    diseaseAr: 'التليف الكيسي (Cystic Fibrosis - ΔF508)',
    targetSequence: 'ATCATCTTTGGTGTTTCCTA',
    pamSequence: 'CGG',
    mutantBaseIndex: 7,
    correctSequence: 'ATCATCTTTGGTGTTTCCTA',
  },
];

interface CrisprQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const CRISPR_QUIZ_BANK: CrisprQuizQuestion[] = [
  {
    id: 1,
    topic: 'مفهوم تقنية CRISPR-Cas9',
    question: 'ما المبدأ الأساسي الذي تقوم عليه تقنية كريسبر-كاس9 (CRISPR-Cas9) في الهندسة الوراثية؟',
    options: [
      'إعادة برمجة نظام مناعة بكتيري طبيعي لاستخدامه كمقص جزيئي دقيق يقص الـ DNA ويعدّله في مواقع محددة.',
      'تدمير جميع جزيئات الـ DNA داخل الخلية وإعادة بنائها من الصفر بشكل عشوائي.',
      'نقل الميتوكوندريا بين الخلايا لتغيير الصبغات الوراثية دون تعديل النواة.',
      'تحويل البروتينات الخلوية مباشرة إلى أحماض نووية دون الحاجة لإنزيمات.',
    ],
    correctAnswer: 0,
    explanation: 'اكتُشفت تقنية CRISPR-Cas9 أصلاً كآلية دفاع مناعية في البكتيريا ضد الفيروسات، وأُعيدت برمجتها لتعمل كأداة تحرير جيني فائقة الدقة نالت عنها شاربنتييه وداودنا جائزة نوبل في الكيمياء لعام 2020.',
  },
  {
    id: 2,
    topic: 'وظيفة إنزيم Cas9',
    question: 'ما الوظيفة الرئيسية لإنزيم Cas9 داخل مجمع التعديل الجيني CRISPR-Cas9؟',
    options: [
      'نسخ شريط mRNA ونقله إلى الرايبوسومات لتصنيع البروتين.',
      'العمل كمقص جزيئي (إنزيم قطع نووي) يُحدث قطعاً مزدوجاً في شريطي الـ DNA عند الموقع المستهدف.',
      'إنتاج جزيئات الطاقة ATP اللازمة لانقسام الخلية.',
      'تغليف الخلية بغشاء دهني يمنع دخول قوالب الإصلاح الجينية.',
    ],
    correctAnswer: 1,
    explanation: 'إنزيم Cas9 هو إنزيم قطع نووي داخلي (Endonuclease) يعتمد على RNA الدليل، ويقوم بقص كلا شريطي الـ DNA في الموضع المحدد بدقة.',
  },
  {
    id: 3,
    topic: 'دور RNA الدليل (gRNA)',
    question: 'ما الدور المحوري لجزيء RNA الدليل (Guide RNA / gRNA) في عملية التعديل الجيني بكريسبر؟',
    options: [
      'تدمير إنزيم Cas9 قبل وصوله إلى النواة.',
      'توفير الطاقة الكيميائية لالتحام شريطي الـ DNA بعد القطع.',
      'التعرف على التسلسل المكمل له في الـ DNA وتوجيه إنزيم Cas9 إلى الموقع الجيني المستهدف بدقة.',
      'تحويل طفرة الحذف إلى طفرة تضاعف تلقائياً دون الحاجة للقطع.',
    ],
    correctAnswer: 2,
    explanation: 'يحتوي مرشد gRNA على تسلسل مبرمج بطول نحو 20 نيوكليوتيد يتزاوج قاعدياً مع شريط الـ DNA المستهدف، فيقود إنزيم Cas9 إلى النقطة المطلوبة تماماً.',
  },
  {
    id: 4,
    topic: 'تحديد الموقع المستهدف (PAM)',
    question: 'ما هو الدور الحيوي لتسلسل PAM (مثل NGG) في تحديد الموقع المستهدف ضمن آلية عمل CRISPR-Cas9؟',
    options: [
      'يعمل كجسر لنقل البروتينات إلى خارج النواة.',
      'يمنع ارتباط جزيء RNA الدليل بالشريط المستهدف.',
      'إشارة تعرف ضرورية لإنزيم Cas9 للارتباط بشريط الـ DNA وفتح الحلزون المزدوج قبل بدء المطابقة والقطع.',
      'يقوم بتفكيك قالب الإصلاح HDR بعد انتهاء التعديل.',
    ],
    correctAnswer: 2,
    explanation: 'تسلسل PAM (المكون من 3 نيوكليوتيدات مثل TGG أو CGG بجوار الهدف) هو المفتاح الحاسم لتعرف إنزيم Cas9 المبدئي على الـ DNA وفك التفاف شريطيه لمطابقة مرشد gRNA.',
  },
  {
    id: 5,
    topic: 'آلية القطع المزدوج (DSB)',
    question: 'كيف يُحدث إنزيم Cas9 قطعاً مزدوجاً (Double-Strand Break) في كلا شريطي الحلزون المزدوج للـ DNA؟',
    options: [
      'باستخدام نطاقين نوويين متخصصين هما HNH و RuvC، حيث يقص كل نطاق أحد شريطي الـ DNA.',
      'برفع درجة حرارة النواة حتى ينصهر شريطا الـ DNA بالكامل.',
      'بواسطة أشعة فوق بنفسجية يطلقها جزيء gRNA.',
      'بقص شريط واحد فقط ثم انتظار انقسام الخلية لانفصال الشريط الآخر.',
    ],
    correctAnswer: 0,
    explanation: 'يمتلك إنزيم Cas9 نطاقين للقطع النووي: يقص نطاق HNH الشريط المكمل لمرشد gRNA، بينما يقص نطاق RuvC الشريط المقابل، فينتج قطع مزدوج (DSB).',
  },
  {
    id: 6,
    topic: 'مسار الإصلاح HDR',
    question: 'لماذا يُعتمد مسار الإصلاح الموجه بالتماثل (HDR) في التجارب العلاجية لتصحيح الطفرات الوراثية؟',
    options: [
      'لأنه يعطل الجين بالكامل عبر إدخالات وحذوفات عشوائية.',
      'لأنه يستخدم قالب DNA سليماً متماثلاً لاستبدال الجزء المصاب واستعادة التسلسل الوراثي الصحيح بدقة.',
      'لأنه لا يتطلب حدوث أي قطع في شريط الـ DNA.',
      'لأنه يوقف عملية تضاعف الـ DNA نهائياً داخل الخلية.',
    ],
    correctAnswer: 1,
    explanation: 'في مسار HDR (Homology-Directed Repair) تُزوَّد الخلية بقالب DNA سليم متماثل مع حواف القطع، فتنسخ منه التسلسل الطبيعي لتصحيح الطفرة بدقة (Knock-in).',
  },
  {
    id: 7,
    topic: 'مسار الإصلاح NHEJ',
    question: 'ما النتيجة الأكثر شيوعاً عند إصلاح القطع المزدوج عبر مسار NHEJ (ضم النهايات غير المتماثلة) دون وجود قالب إصلاح؟',
    options: [
      'تصحيح الطفرة النقطية بنسبة 100% واستعادة الجين الطبيعي تماماً.',
      'حدوث إدخالات أو حذوفات صغيرة عشوائية (Indels) تؤدي غالباً إلى تعطيل الجين (Knockout).',
      'تحويل جزيء الـ DNA إلى جزيء RNA دائم داخل النواة.',
      'تضاعف عدد الكروموسومات في الخلية فوراً.',
    ],
    correctAnswer: 1,
    explanation: 'مسار NHEJ سريع لكنه عُرضة للأخطاء؛ إذ يضم طرفي الكسر مباشرة دون قالب مما يُحدث غالباً طفرات إدخال أو حذف (Indels) تُستخدم بحثياً لتعطيل الجينات (Knockout).',
  },
  {
    id: 8,
    topic: 'التطبيقات العلاجية (جين HBB)',
    question: 'في تجربة تصحيح جين بيتا غلوبين (HBB) المسبب لأنيميا الخلايا المنجلية، ماذا يحقق إدخال قالب HDR بعد القطع بإنزيم Cas9؟',
    options: [
      'حذف جين الهيموغلوبين بالكامل من خلايا الدم الحمراء.',
      'استبدال النيوكليوتيد المصاب في التسلسل المستهدف بالتسلسل السليم لإنتاج هيموغلوبين طبيعي.',
      'تغيير تسلسل PAM من TGG إلى بروتين مناعي.',
      'منع كريات الدم الحمراء من حمل الأكسجين.',
    ],
    correctAnswer: 1,
    explanation: 'تنجم أنيميا الخلايا المنجلية عن طفرة نقطية في جين HBB؛ وعند قطع موقع الطفرة وتوفير قالب HDR سليم، تستبدل الخلية القاعدة الخاطئة بالصحيحة فتستعيد إنتاج بيتا غلوبين طبيعي.',
  },
  {
    id: 9,
    topic: 'التطبيقات العلاجية (جين CFTR)',
    question: 'ما الهدف العلاجي من توجيه نظام CRISPR-Cas9 نحو جين CFTR المصاب بطفرة ΔF508؟',
    options: [
      'إصلاح الخلل الوراثي في قناة أيونات الكلوريد الخلوية المسبب لمرض التليف الكيسي.',
      'إيقاف عمل جميع القنوات الأيونية في غشاء الخلية.',
      'زيادة طول شريط gRNA إلى 1000 نيوكليوتيد.',
      'تدمير إنزيمات التنفس الخلوي في الرئتين.',
    ],
    correctAnswer: 0,
    explanation: 'يُشفّر جين CFTR لبروتين قناة الكلوريد في أغشية الخلايا الظهارية، وتؤدي طفرة ΔF508 إلى التليف الكيسي؛ لذا يستهدف كريسبر هذا الجين لاستعادة التسلسل السليم ووظيفة القناة.',
  },
  {
    id: 10,
    topic: 'دقة الاستهداف ومنع الأخطاء',
    question: 'كيف يسهم تصميم مرشد gRNA بطول 20 نيوكليوتيد مع اشتراط وجود تسلسل PAM في رفع دقة التعديل الجيني؟',
    options: [
      'يجعل إنزيم Cas9 يقص كل موقع في الجينوم بشكل عشوائي لزيادة السرعة.',
      'يقلل احتمال الارتباط والقطع في مواقع غير مقصودة (Off-target) لأن التطابق المزدوج نادر جداً في الجينوم.',
      'يسمح بالقطع حتى في حال عدم تطابق أي قاعدة من قواعد الـ DNA.',
      'يُلغي الحاجة إلى إنزيم Cas9 أثناء عملية القص.',
    ],
    correctAnswer: 1,
    explanation: 'اشتراط تطابق 20 نيوكليوتيد مكملة في gRNA مع وجود تسلسل PAM مجاور يضاعف الانتقائية ويحدّ بشكل كبير من القطع العشوائي خارج الموقع المستهدف (Off-target effects).',
  },
  {
    id: 11,
    topic: 'بروتوكول التعديل الجيني',
    question: 'ما الترتيب الصحيح لمراحل تنفيذ التعديل الجيني التصحيحي في مختبر كريسبر؟',
    options: [
      'إدخال قالب HDR ← القطع المزدوج DSB ← فحص الطفرة ← توجيه gRNA.',
      'القطع المزدوج DSB ← توجيه gRNA ← فحص الطفرة ← إدخال قالب HDR.',
      'فحص الطفرة وتحديد الموقع ← توجيه gRNA وارتباط Cas9 عند PAM ← القطع المزدوج DSB ← إدخال قالب الإصلاح HDR.',
      'توجيه gRNA ← إدخال قالب HDR ← تعطيل PAM ← فحص الطفرة.',
    ],
    correctAnswer: 2,
    explanation: 'يبدأ البروتوكول بتحديد الطفرة وتسلسل PAM المجاور، ثم ارتباط مجمع gRNA-Cas9 بالموقع المستهدف، يليه إحداث القطع المزدوج DSB، وأخيراً تزويد الخلية بقالب HDR لإتمام التصحيح.',
  },
  {
    id: 12,
    topic: 'تكامل القواعد النيتروجينية',
    question: 'على أي أساس كيميائي-حيوي يتعرف جزيء gRNA على تسلسل الـ DNA المستهدف ويلتصق به؟',
    options: [
      'التنافر المغناطيسي بين جزيئات السكر الخماسي.',
      'الازدواج القاعدي المكمل (Base Pairing) بين قواعد gRNA وقواعد شريط الـ DNA المستهدف.',
      'تشابه الوزن الذري بين إنزيم Cas9 وجين HBB.',
      'انكسار العمود الفقري السكري الفوسفاتي تلقائياً قبل وصول الإنزيم.',
    ],
    correctAnswer: 1,
    explanation: 'يعتمد التهجين (Hybridization) بين مرشد gRNA وشريط الـ DNA المستهدف على مبدأ تكامل القواعد النيتروجينية (G مع C، وA في DNA مع U في RNA، وT في DNA مع A في RNA).',
  },
];

const QUESTIONS_PER_ROUND = 4;
const OPTION_LABELS = ['أ', 'ب', 'ج', 'د'];

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const shuffleQuestionOptions = (q: CrisprQuizQuestion): CrisprQuizQuestion => {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((o) => o.text),
    correctAnswer: shuffled.findIndex((o) => o.isCorrect),
  };
};

const pickNextQuizRound = (seenIds: number[], lastRoundIds: number[]) => {
  const unseen = CRISPR_QUIZ_BANK.filter((q) => !seenIds.includes(q.id));

  if (unseen.length >= QUESTIONS_PER_ROUND) {
    const picked = shuffleArray(unseen).slice(0, QUESTIONS_PER_ROUND).map(shuffleQuestionOptions);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }

  // Remaining unseen + fresh pool excluding the immediately preceding round so questions never repeat back-to-back
  const freshPool = shuffleArray(
    CRISPR_QUIZ_BANK.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id)),
  );
  const combined = shuffleArray([...unseen, ...freshPool].slice(0, QUESTIONS_PER_ROUND)).map(shuffleQuestionOptions);
  return {
    questions: combined,
    nextSeenIds: combined.map((q) => q.id),
  };
};

type EditingStep = 'inspect' | 'hybridize' | 'cleave' | 'repair_hdr' | 'repaired';

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CrisprFallback2D({
  step,
  selectedGene,
}: {
  step: EditingStep;
  selectedGene: TargetGene;
}) {
  const isBound = step === 'hybridize' || step === 'cleave' || step === 'repair_hdr';
  const isCleaved = step === 'cleave';
  const isRepairing = step === 'repair_hdr';
  const isRepaired = step === 'repaired';

  return (
    <div
      dir="rtl"
      className="w-full h-full flex flex-col justify-between bg-slate-950 p-4 gap-3 overflow-y-auto"
    >
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
        العرض ثلاثي الأبعاد (WebGL) غير متاح على هذا الجهاز حالياً؛ تم تفعيل العرض التفاعلي ثنائي الأبعاد مع استمرار عمل جميع مراحل التعديل والمهام والاختبار.
      </div>

      <svg
        viewBox="0 0 640 210"
        className="w-full h-44 rounded-xl border border-slate-800 bg-slate-900/70 shrink-0"
        role="img"
        aria-label="مخطط تفاعلي ثنائي الأبعاد لآلية كريسبر-كاس9"
      >
        {/* Top & bottom DNA strands */}
        <line x1="30" y1="78" x2={isCleaved ? 306 : 610} y2="78" stroke={isRepaired ? '#10b981' : '#38bdf8'} strokeWidth="5" />
        {isCleaved && <line x1="334" y1="78" x2="610" y2="78" stroke="#38bdf8" strokeWidth="5" />}
        <line x1="30" y1="132" x2={isCleaved ? 306 : 610} y2="132" stroke={isRepaired ? '#10b981' : '#ec4899'} strokeWidth="5" />
        {isCleaved && <line x1="334" y1="132" x2="610" y2="132" stroke="#ec4899" strokeWidth="5" />}

        {/* Base pair rungs */}
        {Array.from({ length: 16 }, (_, i) => {
          const x = 60 + i * 35;
          if (isCleaved && i === 7) return null;
          const isTarget = i >= 5 && i <= 10;
          const isPam = i === 11;
          return (
            <line
              key={i}
              x1={x}
              y1="78"
              x2={x}
              y2="132"
              stroke={isPam ? '#f59e0b' : isTarget ? (isRepaired ? '#34d399' : '#fb923c') : '#64748b'}
              strokeWidth={isPam || isTarget ? '3.5' : '2'}
            />
          );
        })}

        {/* PAM highlight */}
        <rect x="425" y="64" width="44" height="82" rx="6" fill="#f59e0b" fillOpacity="0.18" stroke="#f59e0b" strokeDasharray="4 2" />
        <text x="447" y="55" fill="#fbbf24" fontSize="11" fontWeight="bold" textAnchor="middle">
          PAM ({selectedGene.pamSequence})
        </text>

        {/* Cas9 complex */}
        {isBound && (
          <g>
            <ellipse cx="320" cy="105" rx="95" ry="56" fill="#8b5cf6" fillOpacity="0.24" stroke="#a855f7" strokeWidth="2" />
            <text x="320" y="38" fill="#d8b4fe" fontSize="12" fontWeight="bold" textAnchor="middle">
              إنزيم Cas9
            </text>
          </g>
        )}

        {/* gRNA guide */}
        {isBound && (
          <g>
            <path d="M 225 96 Q 272 86 320 96 T 415 96" fill="none" stroke="#f97316" strokeWidth="4" />
            <text x="275" y="162" fill="#fdba74" fontSize="11" fontWeight="bold" textAnchor="middle">
              مرشد gRNA (مكمل للهدف)
            </text>
          </g>
        )}

        {/* Cleavage indicator */}
        {isCleaved && (
          <g>
            <line x1="320" y1="62" x2="320" y2="148" stroke="#ef4444" strokeWidth="3" strokeDasharray="5 3" />
            <text x="320" y="182" fill="#f87171" fontSize="11" fontWeight="bold" textAnchor="middle">
              موضع القطع المزدوج (DSB)
            </text>
          </g>
        )}

        {/* HDR template */}
        {isRepairing && (
          <g>
            <rect x="235" y="156" width="170" height="22" rx="6" fill="#10b981" fillOpacity="0.25" stroke="#10b981" strokeWidth="2" />
            <text x="320" y="171" fill="#6ee7b7" fontSize="11" fontWeight="bold" textAnchor="middle">
              قالب الإصلاح الموجّه (HDR)
            </text>
          </g>
        )}

        <text x="64" y="64" fill="#94a3b8" fontSize="11">DNA</text>
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-slate-300">
          <strong className="text-amber-300">NHEJ:</strong> ضم مباشر للنهايات قد يُحدث إدخالاً أو حذفاً عشوائياً (تعطيل الجين).
        </div>
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-slate-200">
          <strong className="text-emerald-300">HDR:</strong> إصلاح دقيق باستخدام قالب DNA سليم لاستبدال الطفرة واستعادة التسلسل الطبيعي.
        </div>
      </div>
    </div>
  );
}

interface Crispr3DProps {
  step: EditingStep;
  selectedGene: TargetGene;
  isPlaying: boolean;
}

function CrisprComplex3D({ step, selectedGene, isPlaying }: Crispr3DProps) {
  const dnaGroupRef = useRef<THREE.Group>(null);
  const cas9Ref = useRef<THREE.Group>(null);
  const rnaRef = useRef<THREE.Group>(null);

  const basePairCount = 28;
  const basePairs = useMemo(() => {
    return Array.from({ length: basePairCount }, (_, i) => {
      const angle = (i * 0.45);
      const x = (i - basePairCount / 2) * 0.38;
      const y1 = Math.sin(angle) * 0.9;
      const z1 = Math.cos(angle) * 0.9;
      const y2 = -y1;
      const z2 = -z1;
      const isTarget = i >= 10 && i <= 16;
      return { id: i, x, y1, z1, y2, z2, angle, isTarget };
    });
  }, [basePairCount]);

  useFrame((state) => {
    if (!isPlaying) return;

    if (dnaGroupRef.current && step !== 'cleave') {
      dnaGroupRef.current.rotation.x += 0.003;
    }

    if (cas9Ref.current) {
      if (step === 'hybridize' || step === 'cleave') {
        cas9Ref.current.position.y = THREE.MathUtils.lerp(cas9Ref.current.position.y, 0, 0.05);
        cas9Ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 3) * 0.02);
      } else {
        cas9Ref.current.position.y = THREE.MathUtils.lerp(cas9Ref.current.position.y, 3.2, 0.05);
      }
    }
  });

  return (
    <group>
      {/* 3D DOUBLE-HELIX DNA STRAND */}
      <group ref={dnaGroupRef}>
        {basePairs.map((bp) => {
          const isBroken = step === 'cleave' && bp.id === 13;
          const isRepaired = step === 'repaired' && bp.isTarget;

          return (
            <group key={`bp-${bp.id}`} position={[bp.x, 0, 0]}>
              <mesh position={[0, bp.y1, bp.z1]}>
                <sphereGeometry args={[0.12, 12, 12]} />
                <meshStandardMaterial color={isRepaired ? '#10b981' : '#38bdf8'} metalness={0.5} roughness={0.2} />
              </mesh>
              <mesh position={[0, bp.y2, bp.z2]}>
                <sphereGeometry args={[0.12, 12, 12]} />
                <meshStandardMaterial color={isRepaired ? '#10b981' : '#ec4899'} metalness={0.5} roughness={0.2} />
              </mesh>

              {!isBroken && (
                <mesh position={[0, 0, 0]} rotation={[0, 0, bp.angle]}>
                  <cylinderGeometry args={[0.035, 0.035, 1.8, 8]} />
                  <meshStandardMaterial
                    color={bp.isTarget ? (isRepaired ? '#34d399' : '#f59e0b') : '#cbd5e1'}
                    emissive={bp.isTarget ? '#d97706' : '#000000'}
                    emissiveIntensity={bp.isTarget ? 0.4 : 0}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* 3D CAS9 PROTEIN */}
      <group ref={cas9Ref} position={[0, 3.2, 0]}>
        <mesh position={[-0.8, 0, 0]}>
          <sphereGeometry args={[1.35, 24, 24]} />
          <meshPhysicalMaterial
            color="#8b5cf6"
            roughness={0.3}
            metalness={0.2}
            transmission={0.4}
            transparent
            opacity={0.85}
          />
        </mesh>
        <mesh position={[0.8, 0, 0]}>
          <sphereGeometry args={[1.2, 24, 24]} />
          <meshPhysicalMaterial
            color="#a855f7"
            roughness={0.3}
            metalness={0.2}
            transmission={0.4}
            transparent
            opacity={0.85}
          />
        </mesh>
        {step === 'cleave' && (
          <group position={[0, -0.4, 0]}>
            <mesh position={[0, 0, 0.3]}>
              <cylinderGeometry args={[0.04, 0.04, 1.2, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <pointLight color="#ef4444" intensity={4} distance={4} />
          </group>
        )}
        <Html position={[0, 1.6, 0]} center>
          <div className="bg-purple-900/90 text-purple-200 text-xs font-bold px-2 py-0.5 rounded border border-purple-400/40 pointer-events-none whitespace-nowrap shadow-lg">
            إنزيم Cas9 النووي (RuvC + HNH)
          </div>
        </Html>
      </group>

      {/* 3D GUIDE RNA */}
      {(step === 'hybridize' || step === 'cleave' || step === 'repair_hdr') && (
        <group ref={rnaRef} position={[0, 0.45, 0]}>
          {[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((x, idx) => (
            <mesh key={`rna-${idx}`} position={[x, Math.sin(idx * 0.7) * 0.2, 0.6]}>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.6} />
            </mesh>
          ))}
          <Html position={[0, 0.9, 0.6]} center>
            <div className="bg-orange-900/90 text-orange-200 text-xs font-bold px-2 py-0.5 rounded border border-orange-400/40 pointer-events-none whitespace-nowrap shadow-lg">
              مرشد gRNA (مكمل للهدف)
            </div>
          </Html>
        </group>
      )}

      {/* HDR REPAIR TEMPLATE */}
      {step === 'repair_hdr' && (
        <group position={[0, -1.8, 0]}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.06, 3.2, 16]} />
            <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.8} />
          </mesh>
          <Html position={[0, -0.5, 0]} center>
            <div className="bg-emerald-900/90 text-emerald-200 text-xs font-bold px-2 py-0.5 rounded border border-emerald-400/40 pointer-events-none whitespace-nowrap shadow-lg">
              قالب الإصلاح الموجّه (HDR)
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

export default function CrisprGeneEditingSimulation() {
  const navigate = useNavigate();
  const controlsRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // States
  const [selectedGene, setSelectedGene] = useState<TargetGene>(TARGET_GENES[0]);
  const [step, setStep] = useState<EditingStep>('inspect');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('simulation');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Missions
  const [mission1Completed, setMission1Completed] = useState<boolean>(false);
  const [mission2Completed, setMission2Completed] = useState<boolean>(false);
  const [mission3Completed, setMission3Completed] = useState<boolean>(false);

  // Dynamic Quiz States
  const [quizRound, setQuizRound] = useState<{
    questions: CrisprQuizQuestion[];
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

  const handleNextStep = () => {
    if (step === 'inspect') {
      setStep('hybridize');
      labSound.playLaserPulse(600);
      setMission1Completed(true);
    } else if (step === 'hybridize') {
      setStep('cleave');
      labSound.playElectricZap();
      setMission2Completed(true);
    } else if (step === 'cleave') {
      setStep('repair_hdr');
      labSound.playLaserPulse(800);
    } else if (step === 'repair_hdr') {
      setStep('repaired');
      labSound.playSuccessChime();
      setMission3Completed(true);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
  };

  const setCameraView = (view: 'default' | 'top' | 'mutation' | 'cas9') => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    if (view === 'default') {
      controls.object.position.set(0, 2.0, 7.5);
      controls.target.set(0, 0, 0);
    } else if (view === 'top') {
      controls.object.position.set(0, 8.5, 0.1);
      controls.target.set(0, 0, 0);
    } else if (view === 'mutation') {
      controls.object.position.set(0, 0.5, 3.2);
      controls.target.set(0, 0, 0);
    } else if (view === 'cas9') {
      controls.object.position.set(0, 3.0, 5.0);
      controls.target.set(0, 2.0, 0);
    }
    controls.update();
    labSound.playLaserPulse(700);
  };

  const toggleSound = () => {
    const muted = labSound.toggleMute();
    setIsMuted(muted);
  };

  const handleExportDataCSV = () => {
    const headers = 'Gene,Disease,TargetSequence,PAM,MutantIndex,RepairedSequence,Status\n';
    const row = `${selectedGene.nameEn},${selectedGene.diseaseAr.split('(')[0].trim()},${selectedGene.targetSequence},${selectedGene.pamSequence},${selectedGene.mutantBaseIndex},${selectedGene.correctSequence},${step}\n`;
    const blob = new Blob([headers + row], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crispr_protocol_${selectedGene.id}.csv`;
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
    setStep('inspect');
    if (controlsRef.current) {
      controlsRef.current.reset();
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
      labSound.playGeigerClick();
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
              <div className="p-3 bg-gradient-to-br from-pink-500 via-purple-600 to-indigo-600 rounded-2xl shadow-lg shadow-pink-500/20">
                <Scissors className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-pink-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
                  مختبر كريسبر والمقص الجيني Cas9 – المختبر ثلاثي الأبعاد المتقدم
                </h1>
                <p className="text-sm text-slate-400">
                  تصميم المرشد gRNA، التعرف على تسلسل PAM، والقطع المزدوج والإصلاح الجيني فائق الدقة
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
              aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              aria-pressed={isMuted}
              title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 focus-visible:ring-2 focus-visible:ring-pink-400"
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
              تصدير البروتوكول (CSV)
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
              إعادة التجربة
            </Button>
          </div>
        </div>

        {/* Live Status Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">الجين المستهدف</span>
              <p className="text-sm font-bold text-pink-400 mt-1">{selectedGene.nameAr}</p>
              <span className="text-xs text-slate-400">{selectedGene.diseaseAr.split('(')[0]}</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">تسلسل PAM الأساسي</span>
              <p className="text-lg font-bold text-amber-400 font-mono">{selectedGene.pamSequence}</p>
              <span className="text-xs text-slate-400">محدد موقع القطع NGG</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">طول مرشد RNA</span>
              <p className="text-lg font-bold text-cyan-400 font-mono">20 nt</p>
              <span className="text-xs text-slate-400">نيوكليوتيدات مكملة</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">مرحلة المعالجة الحالية</span>
              <p className="text-xs font-bold text-purple-400 mt-1">
                {step === 'inspect' && '1. فحص الطفرة'}
                {step === 'hybridize' && '2. توجيه gRNA و Cas9'}
                {step === 'cleave' && '3. قطع مزدوج DSB'}
                {step === 'repair_hdr' && '4. إدخال قالب HDR'}
                {step === 'repaired' && '✓ تم العلاج بنجاح'}
              </p>
              <span className="text-xs text-slate-400">بروتوكول Cas9</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">مسار الإصلاح المعتمد</span>
              <p className="text-sm font-bold text-emerald-400 mt-1">HDR (استبدال دقيق)</p>
              <span className="text-xs text-slate-400">علاج تصحيحي</span>
            </CardContent>
          </Card>
          <Card className="bg-slate-900/70 border-slate-800">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-slate-400">دقة التعديل المستهدفة</span>
              <p className="text-lg font-bold text-emerald-400 font-mono">99.8%</p>
              <span className="text-xs text-slate-400">خالٍ من الأخطاء العشوائية</span>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-slate-900/90 border border-slate-800 p-1.5 mb-6 rounded-xl flex flex-wrap h-auto w-full gap-1.5 justify-start">
            <TabsTrigger value="simulation" className="flex items-center gap-2 whitespace-normal text-right data-[state=active]:bg-pink-500/20 data-[state=active]:text-pink-300">
              <Activity className="w-4 h-4 shrink-0" />
              مجمع Cas9 الجزيئي – المختبر ثلاثي الأبعاد
            </TabsTrigger>
            <TabsTrigger value="missions" className="flex items-center gap-2 whitespace-normal text-right data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Target className="w-4 h-4 shrink-0" />
              مهام التعديل الجيني ({[mission1Completed, mission2Completed, mission3Completed].filter(Boolean).length}/3)
            </TabsTrigger>
            <TabsTrigger value="theory" className="flex items-center gap-2 whitespace-normal text-right data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-300">
              <BookOpen className="w-4 h-4 shrink-0" />
              البيولوجيا الجزيئية وآلية كريسبر
            </TabsTrigger>
            <TabsTrigger value="quiz" className="flex items-center gap-2 whitespace-normal text-right data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-300">
              <Award className="w-4 h-4 shrink-0" />
              اختبار الفهم
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: 3D Simulation */}
          <TabsContent value="simulation" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 3D WebGL Canvas */}
              <div className="lg:col-span-2 space-y-3" ref={containerRef}>
                <Card className="bg-slate-900/90 border-slate-800 overflow-hidden shadow-2xl relative">
                  <CardHeader className="py-3 px-4 bg-slate-900/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2 text-slate-200 leading-snug">
                      <Dna className="w-4 h-4 text-pink-400 shrink-0" />
                      <span>معقّد كريسبر–كاس9 ثلاثي الأبعاد</span>
                    </CardTitle>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="border-pink-500/50 text-pink-300 bg-pink-500/10 text-xs">
                        {selectedGene.nameAr}
                      </Badge>
                      <button
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                        aria-pressed={isFullscreen}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
                        title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                      >
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 h-[460px] bg-slate-950 relative">
                    <SimQualityGate
                      fallback={<CrisprFallback2D step={step} selectedGene={selectedGene} />}
                    >
                      <WebGLErrorBoundary
                        fallback={<CrisprFallback2D step={step} selectedGene={selectedGene} />}
                      >
                        <Canvas camera={{ position: [0, 2.0, 7.5], fov: 45 }}>
                          <ambientLight intensity={0.7} />
                          <directionalLight position={[10, 10, 10]} intensity={1.2} />
                          <directionalLight position={[-10, -5, -10]} intensity={0.4} color="#ec4899" />
                          <CrisprComplex3D
                            step={step}
                            selectedGene={selectedGene}
                            isPlaying={isPlaying}
                          />
                          <OrbitControls
                            ref={controlsRef}
                            enablePan={true}
                            enableZoom={true}
                            minDistance={3.5}
                            maxDistance={14}
                          />
                        </Canvas>
                      </WebGLErrorBoundary>
                    </SimQualityGate>

                    {/* Camera Angle Presets */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-800 text-[11px]">
                      <button
                        onClick={() => setCameraView('default')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        المنظور العام
                      </button>
                      <button
                        onClick={() => setCameraView('mutation')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        الطفرة
                      </button>
                      <button
                        onClick={() => setCameraView('cas9')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        إنزيم Cas9
                      </button>
                      <button
                        onClick={() => setCameraView('top')}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        علوي
                      </button>
                    </div>

                    {/* Live Assistant Hint */}
                    <div className="absolute bottom-3 left-3 right-3 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-pink-400 shrink-0" />
                      <span>
                        {step === 'inspect' && `💡 المرحلة 1: تم تحديد طفرة ${selectedGene.diseaseAr.split('(')[0]} عند النيوكليوتيد ${selectedGene.mutantBaseIndex}. اضغط الزر بالأسفل لتوجيه مرشد gRNA.`}
                        {step === 'hybridize' && `💡 المرحلة 2: ارتبط مرشد gRNA مع شريط DNA المستهدف بعد التعرف على تسلسل PAM (${selectedGene.pamSequence}).`}
                        {step === 'cleave' && `💡 المرحلة 3: قام إنزيم Cas9 بإحداث قطع مزدوج DSB في شريطي الـ DNA.`}
                        {step === 'repair_hdr' && `💡 المرحلة 4: تم إدخال قالب الإصلاح HDR المتماثل لتصحيح التسلسل الجيني.`}
                        {step === 'repaired' && `💡 مبروك! تم تصحيح الطفرة الجينية بدقة متناهية واستعادة التسلسل الوراثي السليم.`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Controls Column */}
              <div className="space-y-4">
                <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
                  <CardHeader className="py-3 px-4 border-b border-slate-800">
                    <CardTitle className="text-base font-bold text-slate-200 flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-pink-400" />
                      لوحة قيادة التعديل الجيني
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-5">
                    {/* Gene Target Selector */}
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-2">اختر الجين والطفرة المستهدفة</label>
                      <div className="space-y-1.5">
                        {TARGET_GENES.map((gene) => (
                          <button
                            key={gene.id}
                            onClick={() => {
                              setSelectedGene(gene);
                              handleReset();
                              labSound.playLaserPulse(550);
                            }}
                            className={`w-full p-2.5 rounded-xl text-xs font-medium border transition-all text-right ${
                              selectedGene.id === gene.id
                                ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400'
                            }`}
                          >
                            <div className="font-bold text-slate-200">{gene.nameAr}</div>
                            <div className="text-xs opacity-80">{gene.diseaseAr}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Sequence Preview Box */}
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2 font-mono text-xs">
                      <span className="text-xs text-slate-400 block font-sans">تسلسل الهدف والـ PAM:</span>
                      <div className="text-slate-200 tracking-wider break-all">
                        {selectedGene.targetSequence}
                        <span className="text-amber-400 font-bold bg-amber-500/20 px-1 rounded ml-1">
                          [{selectedGene.pamSequence}]
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="pt-2">
                      <Button
                        onClick={handleNextStep}
                        disabled={step === 'repaired'}
                        className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-xs"
                      >
                        {step === 'inspect' && '1. إرسال وتوجيه مرشد gRNA و Cas9 🚀'}
                        {step === 'hybridize' && '2. تنفيذ القطع المزدوج DSB ✂️'}
                        {step === 'cleave' && '3. إدخال قالب الإصلاح HDR 🧬'}
                        {step === 'repair_hdr' && '4. إتمام العلاج الجيني والتصحيح ✓'}
                        {step === 'repaired' && 'تم استبدال الطفرة بنجاح 🎉'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: Guided Missions */}
          <TabsContent value="missions" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 shadow-xl space-y-6">
              <div>
                <CardTitle className="text-lg font-bold text-pink-300 flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  مهام وتحديات التعديل الجيني الموجه (مهام كريسبر)
                </CardTitle>
                <p className="text-xs text-slate-400 mt-1">
                  أكمل هذه المهام بالترتيب لعلاج الأمراض الوراثية وتصحيح الشيفرة الجينية بدقة.
                </p>
              </div>

              <div className="space-y-4">
                {/* Mission 1 */}
                <div className={`p-4 rounded-xl border transition-all ${mission1Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission1Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 1: تحديد موقع الطفرة الجينية وتوجيه مرشد gRNA و Cas9
                      </div>
                      <p className="text-xs text-slate-400">
                        اضغط على زر إرسال مرشد gRNA للارتباط مع شريط DNA المستهدف بعد مطابقة تسلسل الـ PAM.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission1Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission1Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 2 */}
                <div className={`p-4 rounded-xl border transition-all ${mission2Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission2Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 2: تفعيل النطاقات النووية وقص شريطي DNA (Double-Strand Break)
                      </div>
                      <p className="text-xs text-slate-400">
                        قم بتنفيذ القطع المزدوج بواسطة نطاقي RuvC و HNH لقطع الطفرة الوراثية بدقة.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission2Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission2Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>

                {/* Mission 3 */}
                <div className={`p-4 rounded-xl border transition-all ${mission3Completed ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <CheckSquare className={`w-4 h-4 ${mission3Completed ? 'text-emerald-400' : 'text-slate-500'}`} />
                        المهمة 3: إدخال قالب الإصلاح المتماثل HDR واستعادة التسلسل الطبيعي
                      </div>
                      <p className="text-xs text-slate-400">
                        أدخل قالب الـ DNA السليم لإصلاح الشق الوراثي واستبدال النيوكليوتيد المصاب بالتسلسل الصحيح بنسبة 100%.
                      </p>
                    </div>
                    <Badge variant="outline" className={mission3Completed ? 'border-emerald-500 text-emerald-400' : 'border-slate-700 text-slate-500'}>
                      {mission3Completed ? 'مكتملة ✓' : 'قيد الإنجاز'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* TAB 3: Theory */}
          <TabsContent value="theory" className="space-y-4">
            <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-4 text-slate-300 leading-relaxed">
              <h3 className="text-xl font-bold text-pink-300">نظام كريسبر-كاس9 والتعديل الجيني الثوري (جائزة نوبل 2020)</h3>
              <p>
                نالت العالمتان إيمانويل شاربنتييه وجينيفر داودنا جائزة نوبل في الكيمياء لعام 2020 لاكتشافهما إعادة برمجة نظام المناعة البكتيري CRISPR-Cas9 واستخدامه كأدق مقص جزيئي في تاريخ البشرية لتعديل الشيفرة الوراثية بدقة النيوكليوتيد الواحد.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">1. تسلسل PAM (Protospacer Adjacent Motif)</h4>
                  <p className="text-xs text-slate-400">
                    تسلسل قصير يتكون من 3 نيوكليوتيدات (عادة NGG) بجوار موقع الهدف مباشرة، بدونه لا يستطيع إنزيم Cas9 فتح شريطي الـ DNA أو إحداث القطع.
                  </p>
                </div>
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-300">2. مسارات الإصلاح الخلوي</h4>
                  <p className="text-xs text-slate-400">
                    <strong>NHEJ (ضم النهايات غير المتماثلة):</strong> يؤدي لتعطيل الجين (Knockout).<br/>
                    <strong>HDR (الإصلاح الموجه بالتماثل):</strong> يتيح إدخال تسلسل سليم وتصحيح الطفرة بدقة (Knock-in).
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
                        اختبار الفهم – مفاهيم كريسبر-كاس9
                      </h3>
                      <Badge variant="outline" className="border-pink-500/40 text-pink-300 bg-pink-500/10 text-[11px] flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        الجولة {quizRound.roundNumber}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      بنك أسئلة متنوع ({CRISPR_QUIZ_BANK.length} سؤالاً) يتجدد بأسئلة مختلفة في كل جولة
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
                    تم استكشاف {quizRound.seenIds.length} من {CRISPR_QUIZ_BANK.length} سؤالاً في البنك
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-l from-emerald-400 to-pink-500"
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
                      <span className="text-xs text-slate-400 font-mono">
                        السؤال رقم {currentQuestion.id}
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
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500/20 to-pink-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-amber-400" />
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xl font-extrabold text-slate-100">
                        {quizScore === quizRound.questions.length
                          ? 'إتقان كامل لمفاهيم كريسبر-كاس9!'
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
                        {quizRound.seenIds.length < CRISPR_QUIZ_BANK.length
                          ? `لا يزال أمامك ${CRISPR_QUIZ_BANK.length - quizRound.seenIds.length} سؤالاً جديداً لم تشاهده بعد في بنك الأسئلة.`
                          : `أحسنت! استكشفت جميع الأسئلة الـ ${CRISPR_QUIZ_BANK.length} في بنك الأسئلة، ويمكنك بدء دورة جديدة بترتيب وخيارات متجددة.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quizScore === quizRound.questions.length
                            ? 'bg-emerald-500'
                            : quizScore >= quizRound.questions.length / 2
                            ? 'bg-amber-500'
                            : 'bg-pink-500'
                        }`}
                        style={{ width: `${(quizScore / quizRound.questions.length) * 100}%` }}
                      />
                    </div>

                    <div className="pt-2 flex justify-center">
                      <Button
                        onClick={handleResetQuestions}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2"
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
