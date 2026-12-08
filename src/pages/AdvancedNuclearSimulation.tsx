import React, { useState, useEffect, useRef } from 'react';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Atom,
  Zap,
  Activity,
  Play,
  Pause,
  RotateCcw,
  Lightbulb,
  Beaker,
  BookOpen,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  CheckCircle,
  XCircle,
  Trophy,
  RefreshCw,
} from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';

type SimulationType = 'alpha' | 'beta' | 'gamma' | 'halflife';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface Slot {
  idx: number;
  order: number[];
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question: 'ما هو جسيم ألفا؟',
    options: ['نواة ذرة الهيليوم', 'إلكترون', 'فوتون', 'نيوترون'],
    correctIndex: 0,
    explanation: 'جسيم ألفا هو نواة ذرة الهيليوم المكونة من بروتونين ونيوترونين (⁴He).',
  },
  {
    question: 'ماذا يحدث للعدد الذري عند انحلال بيتا السالب؟',
    options: ['يقل بمقدار 2', 'يزيد بمقدار 1', 'لا يتغير', 'يقل بمقدار 1'],
    correctIndex: 1,
    explanation: 'في انحلال بيتا السالب يتحول نيوترون إلى بروتون، فيزيد العدد الذري بمقدار 1.',
  },
  {
    question: 'ما هي أشعة غاما؟',
    options: ['جسيمات مشحونة', 'موجات كهرومغناطيسية عالية الطاقة', 'إلكترونات سريعة', 'نيوترونات'],
    correctIndex: 1,
    explanation: 'أشعة غاما هي فوتونات عالية الطاقة (موجات كهرومغناطيسية) تنبعث من النواة المثارة.',
  },
  {
    question: 'إذا كان عمر النصف لعنصر 10 سنوات، فما نسبة المتبقي بعد 20 سنة؟',
    options: ['50%', '25%', '12.5%', '75%'],
    correctIndex: 1,
    explanation: 'بعد عمر نصف أول (10 سنوات) يتبقى 50%، وبعد عمر نصف ثانٍ (20 سنة) يتبقى 25% من الكمية الأصلية.',
  },
  {
    question: 'أي نوع من الإشعاع له أكبر قدرة على الاختراق؟',
    options: ['ألفا', 'بيتا', 'غاما', 'كلها متساوية'],
    correctIndex: 2,
    explanation: 'أشعة غاما لها أكبر قدرة اختراق لأنها موجات كهرومغناطيسية عديمة الشحنة والكتلة.',
  },
  {
    question: 'ماذا يحدث للعدد الكتلي (A) والعدد الذري (Z) للنواة عند انبعاث جسيم ألفا؟',
    options: [
      'ينقص A بمقدار 4 وينقص Z بمقدار 2',
      'ينقص A بمقدار 2 وينقص Z بمقدار 4',
      'يبقى A ثابتاً ويزيد Z بمقدار 1',
      'يبقى A و Z ثابتين دون تغيير',
    ],
    correctIndex: 0,
    explanation: 'تفقد النواة بروتونين ونيوترونين (نواة هيليوم ⁴He)، لذلك يقل العدد الكتلي بمقدار 4 ويقل العدد الذري بمقدار 2.',
  },
  {
    question: 'ما أبسط حاجز يكفي لإيقاف جسيمات ألفا ومنع اختراقها؟',
    options: [
      'جدار سميك من الرصاص',
      'ورقة عادية أو الطبقة الخارجية من الجلد',
      'لوح سميك من الخرسانة المسلحة',
      'لا يمكن إيقافها بأي مادة',
    ],
    correctIndex: 1,
    explanation: 'جسيمات ألفا ثقيلة وتحمل شحنة موجبة (+2)، لذا تفقد طاقتها بسرعة كبيرة ويمكن إيقافها بورقة عادية.',
  },
  {
    question: 'ماذا يحدث للعدد الكتلي (A) للنواة أثناء انحلال بيتا السالب (β⁻)؟',
    options: ['يزيد بمقدار 1', 'يقل بمقدار 1', 'يبقى ثابتاً لا يتغير', 'يقل بمقدار 4'],
    correctIndex: 2,
    explanation: 'في انحلال بيتا السالب يتحول نيوترون إلى بروتون داخل النواة، فيبقى مجموع النيوكليونات (العدد الكتلي A) ثابتاً.',
  },
  {
    question: 'في انحلال بيتا السالب (¹⁴C → ¹⁴N + e⁻ + ν̄)، ما الجسيم الآخر الذي ينبعث مع الإلكترون لحفظ الطاقة والزخم؟',
    options: ['جسيم ألفا', 'البروتون الحر', 'النيوترون السريع', 'النيوترينو المضاد (ν̄)'],
    correctIndex: 3,
    explanation: 'عند تحول النيوترون إلى بروتون ينبعث إلكترون (β⁻) مع نيوترينو مضاد (ν̄) لضمان حفظ الطاقة والزخم والعدد اللبتوني.',
  },
  {
    question: 'كيف يتغير العدد الذري (Z) والعدد الكتلي (A) عند انحلال غاما (⁶⁰Co* → ⁶⁰Co + γ)؟',
    options: [
      'لا يتغير العدد الذري ولا العدد الكتلي',
      'ينقص العدد الذري بمقدار 1',
      'ينقص العدد الكتلي بمقدار 2',
      'يزيد العدد الذري بمقدار 2',
    ],
    correctIndex: 0,
    explanation: 'في انحلال غاما تتخلص النواة المثارة من طاقتها الفائضة على شكل فوتون غاما دون تغير في عدد البروتونات أو النيوترونات.',
  },
  {
    question: 'ما المقصود بعمر النصف (t½) لمادة مشعة؟',
    options: [
      'الزمن اللازم لانحلال جميع ذرات العينة بالكامل',
      'الزمن اللازم لانحلال نصف عدد الذرات المشعة في العينة',
      'نصف عمر الكوكب الذي وُجدت فيه المادة',
      'الزمن اللازم لتضاعف عدد الذرات المشعة',
    ],
    correctIndex: 1,
    explanation: 'عمر النصف هو الفترة الزمنية الثابتة التي ينحل خلالها نصف الأنوية المشعة المتبقية في العينة.',
  },
  {
    question: 'إذا بدأنا بعينة تحتوي على 800 ذرة مشعة، فكم ذرة متبقية منها بعد مرور ثلاثة أعمار نصف (3 × t½)؟',
    options: ['400 ذرة', '200 ذرة', '100 ذرة', '50 ذرة'],
    correctIndex: 2,
    explanation: 'وفق القانون N = N₀ × (½)³ = 800 × (1/8) = 100 ذرة، حيث ينخفض العدد من 800 إلى 400 ثم 200 ثم 100 ذرة.',
  },
  {
    question: 'ما العلاقة الرياضية التي تربط ثابت الانحلال الإشعاعي (λ) بعمر النصف (t½)؟',
    options: ['λ = t½ × 2', 'λ = t½ / ln(2)', 'λ = 1 / t½²', 'λ = ln(2) / t½'],
    correctIndex: 3,
    explanation: 'يرتبط ثابت الانحلال بعمر النصف بالعلاقة λ = ln(2) / t½ ≈ 0.693 / t½، فكلما قصر عمر النصف زاد معدل الانحلال.',
  },
  {
    question: 'أي نظير مشع يُستخدم بشكل شائع لتحديد عمر الآثار والمواد العضوية القديمة حتى 50,000 سنة؟',
    options: ['الكربون-14 (¹⁴C)', 'اليورانيوم-238 (²³⁸U)', 'الكوبالت-60 (⁶⁰Co)', 'الهيليوم-4 (⁴He)'],
    correctIndex: 0,
    explanation: 'يتناقص الكربون-14 في بقايا الكائنات الحية بعد موتها بمعدل ثابت معروف، مما يسمح بحساب عمر العينات الأثرية العضوية.',
  },
  {
    question: 'أي من الإشعاعات النووية التالية لا ينحرف عند مروره في مجال كهربائي أو مغناطيسي؟',
    options: ['جسيمات ألفا (α)', 'أشعة غاما (γ)', 'جسيمات بيتا السالبة (β⁻)', 'البروتونات المنبعثة'],
    correctIndex: 1,
    explanation: 'أشعة غاما عبارة عن فوتونات كهرومغناطيسية متعادلة كهربائياً (شحنتها صفر)، لذا لا تتأثر بالمجالات الكهربائية أو المغناطيسية.',
  },
];

const FACTS = [
  'يُستخدم الكربون-14 لتحديد عمر الآثار العضوية حتى 50,000 سنة.',
  'يبلغ عمر النصف لليورانيوم-238 نحو 4.5 مليار سنة.',
  'تُستخدم أشعة غاما بدقة في العلاج الإشعاعي للأورام.',
  'يمكن إيقاف جسيمات ألفا بسهولة باستخدام ورقة عادية.',
  'الرادون غاز مشع طبيعي ينشأ من سلسلة انحلال اليورانيوم في التربة.',
];

const shuffle = <T,>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const firstRound = (n: number, size: number): Slot[] =>
  Array.from({ length: Math.min(n, size) }, (_, i) => ({ idx: i, order: [] }));

const nextRound = (questions: QuizQuestion[], size: number, seen: number[]): Slot[] => {
  const picked = shuffle(questions.map((_, i) => i))
    .sort((a, b) => (seen[a] ?? 0) - (seen[b] ?? 0))
    .slice(0, Math.min(questions.length, size));
  return picked.map((idx) => ({
    idx,
    order: shuffle(questions[idx].options.map((_, i) => i)),
  }));
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const AdvancedNuclearSimulation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<SimulationType>('alpha');
  const [halfLife, setHalfLife] = useState(5);
  const [showFacts, setShowFacts] = useState(false);

  // Quiz state
  const roundSize = 5;
  const [round, setRound] = useState<Slot[]>(() => firstRound(QUIZ_QUESTIONS.length, roundSize));
  const seenRef = useRef<number[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);

  const activeQuestions: QuizQuestion[] = round
    .filter((s) => QUIZ_QUESTIONS[s.idx])
    .map(({ idx, order }) => {
      const q = QUIZ_QUESTIONS[idx];
      if (!order.length) return q;
      return {
        ...q,
        options: order.map((o) => q.options[o]),
        correctIndex: order.indexOf(q.correctIndex),
      };
    });

  const handleSelectAnswer = (index: number) => {
    if (showResult) return;
    setSelectedAnswer(index);
    setShowResult(true);
    if (index === activeQuestions[currentQuestionIdx].correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIdx < activeQuestions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setIsQuizComplete(true);
    }
  };

  const handleResetQuiz = () => {
    for (const s of round) {
      seenRef.current[s.idx] = (seenRef.current[s.idx] ?? 0) + 1;
    }
    setRound(nextRound(QUIZ_QUESTIONS, roundSize, seenRef.current));
    setCurrentQuestionIdx(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setIsQuizComplete(false);
  };

  const handleResetSimulation = () => {
    timeRef.current = 0;
    setHalfLife(5);
    setIsPlaying(true);
  };

  const getFormulas = () => {
    const decayConstant = (Math.LN2 / halfLife).toFixed(3);
    switch (simulationType) {
      case 'alpha':
        return [
          { name: 'معادلة انحلال ألفا', formula: '²³⁸U → ²³⁴Th + ⁴He', description: 'فقدان بروتونين ونيوترونين' },
          { name: 'تغيّر الأعداد النووية', formula: 'A − 4 , Z − 2', description: 'ينقص العدد الكتلي 4 والذري 2' },
        ];
      case 'beta':
        return [
          { name: 'معادلة انحلال بيتا السالب', formula: '¹⁴C → ¹⁴N + e⁻ + ν̄', description: 'تحول نيوترون إلى بروتون وإلكترون ونيوترينو مضاد' },
          { name: 'تغيّر الأعداد النووية', formula: 'A ثابت , Z + 1', description: 'يزداد العدد الذري بمقدار 1 ويبقى الكتلي ثابتاً' },
        ];
      case 'gamma':
        return [
          { name: 'معادلة انحلال غاما', formula: '⁶⁰Co* → ⁶⁰Co + γ', description: 'إطلاق طاقة فائضة على شكل فوتون غاما' },
          { name: 'تغيّر الأعداد النووية', formula: 'A ثابت , Z ثابت', description: 'لا يحدث تغير في تركيب النواة' },
        ];
      case 'halflife':
        return [
          { name: 'قانون التناقص الإشعاعي', formula: 'N(t) = N₀ × (½)^(t / t½)', description: 'عدد الذرات المتبقية عند الزمن t' },
          {
            name: 'ثابت الانحلال الإشعاعي',
            formula: 'λ = ln(2) / t½',
            description: `معدل الانحلال الحالي: λ = ${decayConstant} ث⁻¹`,
          },
        ];
    }
  };

  const getExplanation = () => {
    switch (simulationType) {
      case 'alpha':
        return 'في انحلال ألفا تطلق النواة الثقيلة غير المستقرة جسيم ألفا (نواة هيليوم مكونة من بروتونين ونيوترونين)، فتتحول نواة اليورانيوم-238 إلى نواة الثوريوم-234.';
      case 'beta':
        return 'في انحلال بيتا السالب يتحول أحد النيوترونات داخل نواة الكربون-14 إلى بروتون، مع انبعاث إلكترون سريع ونيوترينو مضاد، فتتحول النواة إلى النيتروجين-14.';
      case 'gamma':
        return 'في انحلال غاما تتخلص نواة الكوبالت-60 المثارة من طاقتها الفائضة بإطلاق فوتون كهرومغناطيسي عالي الطاقة دون تغير في العدد الذري أو العدد الكتلي.';
      case 'halflife':
        return 'عمر النصف هو الزمن اللازم لانحلال نصف عدد الذرات المشعة في العينة. يتناقص عدد الذرات أسياً مع الزمن وفق علاقة التناقص الإشعاعي.';
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let lastTimestamp = performance.now();

    const drawLegend = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      const y = 32;
      ctx.save();
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'right';

      // Proton legend
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(canvas.width - 28, y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('بروتون (+)', canvas.width - 42, y);

      // Neutron legend
      ctx.fillStyle = '#4ecdc4';
      ctx.beginPath();
      ctx.arc(canvas.width - 135, y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('نيوترون (0)', canvas.width - 149, y);
      ctx.restore();
    };

    /**
     * Draws a nucleus with proportional proton/neutron representation and full-radius spiral packing.
     */
    const drawNucleus = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      protons: number,
      neutrons: number,
      radius: number,
      t: number,
      jitterScale = 1
    ) => {
      const total = protons + neutrons;
      const displayCount = Math.min(total, 48);
      const displayProtons = Math.round((protons / total) * displayCount);
      const nucleonRadius = displayCount > 30 ? 8.5 : 10;

      for (let i = 0; i < displayCount; i++) {
        // Interleave protons and neutrons evenly according to exact ratio
        const isProton =
          Math.floor(((i + 1) * displayProtons) / displayCount) >
          Math.floor((i * displayProtons) / displayCount);

        const frac = (i + 0.5) / displayCount;
        const r = Math.sqrt(frac) * (radius - nucleonRadius);
        const angle = i * GOLDEN_ANGLE + Math.sin(t * 2 + i) * 0.08 * jitterScale;
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;

        ctx.fillStyle = isProton ? '#ff6b6b' : '#4ecdc4';
        ctx.beginPath();
        ctx.arc(px, py, nucleonRadius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle highlight for depth
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.arc(px - nucleonRadius * 0.28, py - nucleonRadius * 0.28, nucleonRadius * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawAlphaDecay = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, t: number) => {
      const centerX = 245;
      const centerY = 250;
      const cycle = (t * 0.65) % 3.4;
      const hasEmitted = cycle >= 0.75;
      const emissionProgress = hasEmitted ? cycle - 0.75 : 0;

      // Parent U-238 transitions cleanly to daughter Th-234 upon emission
      const protons = hasEmitted ? 90 : 92;
      const neutrons = hasEmitted ? 144 : 146;
      const nucleusRadius = hasEmitted ? 64 : 68;

      ctx.save();
      ctx.shadowBlur = 24;
      ctx.shadowColor = hasEmitted ? '#38bdf8' : '#22c55e';
      drawNucleus(ctx, centerX, centerY, protons, neutrons, nucleusRadius, t, hasEmitted ? 0.6 : 1.4);
      ctx.restore();

      if (hasEmitted) {
        const startX = centerX + nucleusRadius + 8;
        const startY = centerY;
        const alphaX = startX + emissionProgress * 145;
        const alphaY = startY - emissionProgress * 28;

        // Straight dashed trajectory
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(alphaX, alphaY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Alpha particle (2 protons + 2 neutrons)
        ctx.shadowBlur = 16;
        ctx.shadowColor = '#f59e0b';
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(alphaX - 8, alphaY - 6, 9, 0, Math.PI * 2);
        ctx.arc(alphaX + 8, alphaY - 6, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4ecdc4';
        ctx.beginPath();
        ctx.arc(alphaX - 8, alphaY + 8, 9, 0, Math.PI * 2);
        ctx.arc(alphaX + 8, alphaY + 8, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('α (⁴He²⁺)', alphaX, alphaY - 26);
      }

      // Nucleus label transitions completely from U-238 to Th-234
      ctx.textAlign = 'center';
      ctx.fillStyle = hasEmitted ? '#7dd3fc' : '#86efac';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(hasEmitted ? '²³⁴Th (الثوريوم-234)' : '²³⁸U (اليورانيوم-238)', centerX, centerY - 92);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px sans-serif';
      ctx.fillText(hasEmitted ? 'Z = 90 ، A = 234 (نواة ابنة)' : 'Z = 92 ، A = 238 (نواة أم)', centerX, centerY + 98);

      // Header & footer
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('انحلال ألفا (α)', canvas.width / 2, 42);

      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('²³⁸U → ²³⁴Th + ⁴He', canvas.width / 2, canvas.height - 46);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('ينقص العدد الكتلي بمقدار 4 والعدد الذري بمقدار 2', canvas.width / 2, canvas.height - 22);
      drawLegend(ctx, canvas);
    };

    const drawBetaDecay = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, t: number) => {
      const centerX = 245;
      const centerY = 250;
      const cycle = (t * 0.7) % 3.2;
      const hasEmitted = cycle >= 0.65;
      const emissionProgress = hasEmitted ? cycle - 0.65 : 0;

      // Parent C-14 (6p, 8n) transitions cleanly to daughter N-14 (7p, 7n)
      const protons = hasEmitted ? 7 : 6;
      const neutrons = hasEmitted ? 7 : 8;
      const nucleusRadius = 44;

      ctx.save();
      ctx.shadowBlur = 22;
      ctx.shadowColor = hasEmitted ? '#38bdf8' : '#60a5fa';
      drawNucleus(ctx, centerX, centerY, protons, neutrons, nucleusRadius, t, hasEmitted ? 0.6 : 1.3);
      ctx.restore();

      if (hasEmitted) {
        const startX = centerX + nucleusRadius + 6;
        const startY = centerY;

        // Electron moves in a straight path (no sine wave)
        const betaX = startX + emissionProgress * 175;
        const betaY = startY + emissionProgress * 32;

        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(betaX, betaY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.shadowBlur = 16;
        ctx.shadowColor = '#facc15';
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(betaX, betaY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('β⁻ (e⁻)', betaX, betaY - 18);

        // Antineutrino moves in a separate straight path
        const nuX = startX + emissionProgress * 155;
        const nuY = startY - emissionProgress * 52;

        ctx.save();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(nuX, nuY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.shadowBlur = 12;
        ctx.shadowColor = '#c084fc';
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(nuX, nuY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#e9d5ff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ν̄ (نيوترينو مضاد)', nuX, nuY - 16);
      }

      // Nucleus label transitions completely from C-14 to N-14
      ctx.textAlign = 'center';
      ctx.fillStyle = hasEmitted ? '#7dd3fc' : '#93c5fd';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(hasEmitted ? '¹⁴N (النيتروجين-14)' : '¹⁴C (الكربون-14)', centerX, centerY - 72);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px sans-serif';
      ctx.fillText(hasEmitted ? 'Z = 7 ، A = 14 (نواة ابنة)' : 'Z = 6 ، A = 14 (نواة أم)', centerX, centerY + 78);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('انحلال بيتا السالب (β⁻)', canvas.width / 2, 42);

      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#60a5fa';
      ctx.fillText('¹⁴C → ¹⁴N + e⁻ + ν̄', canvas.width / 2, canvas.height - 46);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('يتحول نيوترون إلى بروتون + إلكترون + نيوترينو مضاد', canvas.width / 2, canvas.height - 22);
      drawLegend(ctx, canvas);
    };

    const drawGammaDecay = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, t: number) => {
      const centerX = 245;
      const centerY = 250;
      const cycle = (t * 0.7) % 3.2;
      const hasEmitted = cycle >= 0.7;
      const emissionProgress = hasEmitted ? cycle - 0.7 : 0;
      const nucleusRadius = 54;

      ctx.save();
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#a855f7';
      drawNucleus(ctx, centerX, centerY, 27, 33, nucleusRadius, t, hasEmitted ? 0.5 : 1.4);
      ctx.restore();

      // Excitation ring fades as gamma photon leaves
      const excitationAlpha = hasEmitted
        ? Math.max(0, 0.7 - emissionProgress * 0.7)
        : 0.45 + Math.sin(t * 8) * 0.3;

      if (excitationAlpha > 0.05) {
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${excitationAlpha})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(centerX, centerY, nucleusRadius + 12 + Math.sin(t * 8) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (hasEmitted) {
        const startX = centerX + nucleusRadius + 14;
        const rayLength = Math.min(emissionProgress * 185, 380);

        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3.5;
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#a855f7';
        ctx.beginPath();
        for (let i = 0; i <= rayLength; i += 2) {
          const x = startX + i;
          const y = centerY + Math.sin(i * 0.28 - t * 14) * 16;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#e9d5ff';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('γ (فوتون عالي الطاقة)', startX + rayLength / 2, centerY - 34);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = hasEmitted ? '#c084fc' : '#fde047';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(hasEmitted ? '⁶⁰Co (حالة مستقرة)' : '⁶⁰Co* (حالة مثارة)', centerX, centerY - 82);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px sans-serif';
      ctx.fillText('Z = 27 ، A = 60', centerX, centerY + 86);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('انحلال غاما (γ)', canvas.width / 2, 42);

      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#c084fc';
      ctx.fillText('⁶⁰Co* → ⁶⁰Co + γ', canvas.width / 2, canvas.height - 46);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('تتخلص النواة من الطاقة الفائضة دون تغير في A أو Z', canvas.width / 2, canvas.height - 22);
      drawLegend(ctx, canvas);
    };

    const drawHalfLife = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, t: number) => {
      // Graph layout on the left — zero overlap with sample box on the right
      const graphX = 90;
      const graphY = 415;
      const graphW = 460;
      const graphH = 290;

      // Dynamic time scale so t1..t4 always fit cleanly inside graphW for any halfLife (1..15 s)
      const maxTime = halfLife * 4.5;
      const elapsed = t % maxTime;

      // Draw subtle horizontal grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const gy = graphY - (graphH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(graphX, gy);
        ctx.lineTo(graphX + graphW, gy);
        ctx.stroke();
      }
      ctx.restore();

      // Draw clean L-shaped axes (vertical Y-axis then horizontal X-axis)
      ctx.save();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(graphX, graphY - graphH);
      ctx.lineTo(graphX, graphY);
      ctx.lineTo(graphX + graphW, graphY);
      ctx.stroke();
      ctx.restore();

      // Decay curve
      const N0 = graphH - 18;
      ctx.save();
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#22c55e';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let px = 0; px <= graphW; px += 2) {
        const timeVal = (px / graphW) * maxTime;
        const N = N0 * Math.pow(0.5, timeVal / halfLife);
        const x = graphX + px;
        const y = graphY - N;
        if (px === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Half-life markers t1..t4 (always inside [0, 0.89 * graphW])
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;

      for (let i = 1; i <= 4; i++) {
        const markerTime = halfLife * i;
        const xPos = graphX + (markerTime / maxTime) * graphW;
        const yPos = graphY - N0 * Math.pow(0.5, i);

        ctx.beginPath();
        ctx.moveTo(xPos, graphY);
        ctx.lineTo(xPos, yPos);
        ctx.lineTo(graphX, yPos);
        ctx.stroke();

        // Point on curve
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(xPos, yPos, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.setLineDash([5, 5]);

        // X-axis label (t1..t4 + seconds)
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`t${i}`, xPos, graphY + 18);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(`${markerTime} ث`, xPos, graphY + 34);

        // Y-axis fraction label
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`N₀/${Math.pow(2, i)}`, graphX - 10, yPos + 4);
      }
      ctx.restore();

      // Moving indicator dot on the curve for current elapsed time
      const currentRatio = Math.pow(0.5, elapsed / halfLife);
      const curX = graphX + (elapsed / maxTime) * graphW;
      const curY = graphY - N0 * currentRatio;
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#38bdf8';
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Axis titles
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('الزمن (ثانية)', graphX + graphW / 2, graphY + 58);

      ctx.save();
      ctx.translate(28, graphY - graphH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('عدد الذرات المتبقية (N)', 0, 0);
      ctx.restore();

      // Live sample box on the right — completely clear of the graph
      const boxX = 590;
      const boxY = 125;
      const boxW = 185;
      const boxH = 155;
      const totalAtoms = 50;
      const numRemaining = Math.round(currentRatio * totalAtoms);

      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('العينة المشعة (50 ذرة)', boxX + boxW / 2, boxY + 24);

      const cols = 10;
      const cellW = 16;
      const cellH = 20;
      const gridStartX = boxX + (boxW - (cols - 1) * cellW) / 2;
      const gridStartY = boxY + 48;

      for (let i = 0; i < totalAtoms; i++) {
        const ax = gridStartX + (i % cols) * cellW;
        const ay = gridStartY + Math.floor(i / cols) * cellH;
        const isActive = i < numRemaining;

        ctx.fillStyle = isActive ? '#ff6b6b' : 'rgba(148, 163, 184, 0.22)';
        ctx.beginPath();
        ctx.arc(ax, ay, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live metrics panel below the sample box
      const statsCenterX = boxX + boxW / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`عمر النصف: ${halfLife} ثانية`, statsCenterX, boxY + boxH + 30);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '14px sans-serif';
      ctx.fillText(`الزمن المنقضي: ${elapsed.toFixed(1)} ثانية`, statsCenterX, boxY + boxH + 56);

      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`المتبقي: ${(currentRatio * 100).toFixed(1)}%`, statsCenterX, boxY + boxH + 82);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '13px sans-serif';
      ctx.fillText(`الذرات المتبقية: ${numRemaining} / ${totalAtoms} ذرة`, statsCenterX, boxY + boxH + 106);

      // Title & formula
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('منحنى عمر النصف والتناقص الإشعاعي', canvas.width / 2, 42);
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('N(t) = N₀ × (½)^(t / t½)', canvas.width / 2, 72);
    };

    const animate = (now: number) => {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      if (isPlaying) {
        timeRef.current += dt;
      }

      const t = timeRef.current;

      // Dark scientific viewport background
      const gradient = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        0,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.65
      );
      gradient.addColorStop(0, '#0c1f17');
      gradient.addColorStop(1, '#090d16');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle background stars
      for (let i = 0; i < 40; i++) {
        const x = (i * 137.5 + t * 4) % canvas.width;
        const y = (i * 73.3) % canvas.height;
        const alpha = 0.14 + Math.sin(t * 2 + i) * 0.08;
        ctx.fillStyle = `rgba(148, 255, 190, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (simulationType === 'alpha') drawAlphaDecay(ctx, canvas, t);
      else if (simulationType === 'beta') drawBetaDecay(ctx, canvas, t);
      else if (simulationType === 'gamma') drawGammaDecay(ctx, canvas, t);
      else drawHalfLife(ctx, canvas, t);

      if (isPlaying) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, simulationType, halfLife]);

  const currentQuestion = activeQuestions[currentQuestionIdx];

  return (
    <PageShell>
      <PageHeader
        title="الفيزياء النووية المتقدمة"
        description="استكشف أنواع الانحلال الإشعاعي (ألفا، بيتا، غاما) وتابع التناقص الأسي لعمر النصف عبر محاكاة تفاعلية دقيقة."
        icon={Atom}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المحاكاة التفاعلية', to: '/simulations' },
          { label: 'الفيزياء النووية المتقدمة' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Simulation Canvas Card */}
        <section className="lg:col-span-2 rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
          <div
            data-preserve-dark
            className="w-full overflow-hidden rounded-xl border border-border bg-slate-950"
          >
            <canvas
              ref={canvasRef}
              width={800}
              height={500}
              role="img"
              className="block w-full h-auto aspect-[8/5]"
              aria-label="محاكاة تفاعلية للفيزياء النووية المتقدمة"
            />
          </div>
        </section>

        {/* Controls & Scientific Info Column */}
        <aside className="space-y-4">
          {/* Decay Type Selector */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
              <Atom className="h-5 w-5 text-primary" aria-hidden />
              نوع الانحلال
            </h2>
            <Tabs
              value={simulationType}
              onValueChange={(v) => {
                setSimulationType(v as SimulationType);
                timeRef.current = 0;
              }}
            >
              <TabsList
                aria-label="اختيار نوع الانحلال النووي"
                className="grid grid-cols-2 gap-1.5 h-auto bg-muted p-1.5 rounded-xl"
              >
                <TabsTrigger
                  value="alpha"
                  className="min-h-[42px] text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <Zap className="h-3.5 w-3.5 ml-1" aria-hidden />
                  ألفا α
                </TabsTrigger>
                <TabsTrigger
                  value="beta"
                  className="min-h-[42px] text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  بيتا β⁻
                </TabsTrigger>
                <TabsTrigger
                  value="gamma"
                  className="min-h-[42px] text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  غاما γ
                </TabsTrigger>
                <TabsTrigger
                  value="halflife"
                  className="min-h-[42px] text-xs sm:text-sm font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  عمر النصف
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Half-life Slider */}
          {simulationType === 'halflife' && (
            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-semibold text-foreground">عمر النصف (t½)</span>
                <span className="text-sm font-mono font-bold text-primary">{halfLife} ثانية</span>
              </div>
              <Slider
                value={[halfLife]}
                onValueChange={([v]) => setHalfLife(v)}
                min={1}
                max={15}
                step={1}
                className="py-3"
                aria-label="ضبط عمر النصف بالثواني"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1 ثانية</span>
                <span>15 ثانية</span>
              </div>
            </div>
          )}

          {/* Playback Controls */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-pressed={isPlaying}
                className="flex-1 min-h-[44px] font-semibold"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 ml-2" aria-hidden />
                    إيقاف مؤقت
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 ml-2" aria-hidden />
                    تشغيل
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleResetSimulation}
                aria-label="إعادة ضبط المحاكاة"
                className="min-h-[44px] px-4 font-semibold"
              >
                <RotateCcw className="h-4 w-4 ml-1.5" aria-hidden />
                إعادة ضبط
              </Button>
            </div>
          </div>

          {/* Scientific Info Card */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" aria-hidden />
              المعلومات العلمية
            </h2>

            {/* Explanation */}
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="flex items-start gap-2">
                <Lightbulb className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <p className="text-xs sm:text-sm text-foreground leading-relaxed">{getExplanation()}</p>
              </div>
            </div>

            {/* Formulas */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Beaker className="h-4 w-4 text-primary" aria-hidden />
                <span>المعادلات والعلاقات</span>
              </div>
              {getFormulas().map((item, idx) => (
                <div key={idx} className="rounded-xl border border-border bg-muted/40 p-3 text-center">
                  <div className="text-xs font-semibold text-foreground mb-1">{item.name}</div>
                  <div className="font-mono text-sm font-bold text-primary break-words" dir="ltr">
                    {item.formula}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{item.description}</div>
                </div>
              ))}
            </div>

            {/* Facts Accordion */}
            <div>
              <button
                type="button"
                onClick={() => setShowFacts((prev) => !prev)}
                aria-expanded={showFacts}
                aria-controls="nuclear-facts-list"
                className="w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl border border-border bg-muted/40 hover:bg-muted transition-colors text-sm font-semibold text-foreground"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                  حقائق علمية سريعة
                </span>
                {showFacts ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
                )}
              </button>
              {showFacts && (
                <ul
                  id="nuclear-facts-list"
                  className="mt-2 space-y-2 pr-4 list-disc text-xs sm:text-sm text-muted-foreground leading-relaxed"
                >
                  {FACTS.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Interactive Quiz Section */}
      {currentQuestion && (
        <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" aria-hidden />
              اختبر معلوماتك في الفيزياء النووية
            </h2>
            {!isQuizComplete && (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
                السؤال {currentQuestionIdx + 1} من {activeQuestions.length}
              </span>
            )}
          </div>

          {isQuizComplete ? (
            <div className="text-center py-6 space-y-4">
              <Trophy className="h-12 w-12 text-primary mx-auto" aria-hidden />
              <div className="text-2xl font-black text-foreground">
                النتيجة: {score} / {activeQuestions.length}
              </div>
              <p className="text-sm text-muted-foreground">
                {score === activeQuestions.length
                  ? 'أداء ممتاز! أجبت عن جميع الأسئلة بشكل صحيح.'
                  : score >= Math.ceil(activeQuestions.length / 2)
                    ? 'نتيجة جيدة جداً! يمكنك المحاولة مجدداً بأسئلة جديدة.'
                    : 'راجع المعلومات العلمية أعلاه وجرّب جولة جديدة.'}
              </p>
              <Button type="button" onClick={handleResetQuiz} className="min-h-[44px] px-6 font-semibold">
                <RefreshCw className="h-4 w-4 ml-2" aria-hidden />
                جولة أسئلة جديدة
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-base sm:text-lg font-semibold text-foreground leading-relaxed">
                {currentQuestion.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswer === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  let buttonStyle =
                    'border-border bg-background hover:bg-muted text-foreground';
                  if (showResult) {
                    if (isCorrect) {
                      buttonStyle = 'border-primary bg-primary/15 text-foreground font-semibold';
                    } else if (isSelected) {
                      buttonStyle = 'border-destructive bg-destructive/15 text-foreground';
                    } else {
                      buttonStyle = 'border-border bg-muted/30 text-muted-foreground opacity-75';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={showResult}
                      onClick={() => handleSelectAnswer(idx)}
                      className={`min-h-[48px] w-full text-right rounded-xl border px-4 py-3 text-sm transition-colors flex items-center justify-between gap-2 ${buttonStyle}`}
                    >
                      <span className="leading-snug">{option}</span>
                      {showResult && isCorrect && (
                        <CheckCircle className="h-5 w-5 text-primary shrink-0" aria-hidden />
                      )}
                      {showResult && isSelected && !isCorrect && (
                        <XCircle className="h-5 w-5 text-destructive shrink-0" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>

              {showResult && (
                <div className="rounded-xl border border-border bg-muted/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-foreground leading-relaxed">
                    <span className="font-bold text-primary ml-1">التوضيح:</span>
                    {currentQuestion.explanation}
                  </p>
                  <Button
                    type="button"
                    onClick={handleNextQuestion}
                    className="min-h-[44px] shrink-0 font-semibold"
                  >
                    {currentQuestionIdx < activeQuestions.length - 1 ? 'السؤال التالي' : 'عرض النتيجة'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
};

export default AdvancedNuclearSimulation;
