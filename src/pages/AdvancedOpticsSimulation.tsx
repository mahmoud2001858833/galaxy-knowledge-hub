import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import {
  Play,
  Pause,
  RotateCcw,
  Sun,
  Eye,
  Sparkles,
  Waves,
  Circle,
  Maximize2,
  Minimize2,
  Layers,
  BookOpen,
  HelpCircle,
  RefreshCw,
  Camera,
} from 'lucide-react';
import OpticsBench3D, { type OpticsMode } from '@/components/optics/OpticsBench3D';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { type ChallengeDef } from '@/components/simulations/LabChallengeEngine';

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

const DEFAULT_PRISM_ANGLE = 60;
const DEFAULT_FOCAL_LENGTH = 100; // mm
const DEFAULT_SLIT_DISTANCE = 50; // half-separation -> total d = 100 μm
const DEFAULT_LENS_TYPE: 'convex' | 'concave' = 'convex';
const DEFAULT_POLARIZER_ANGLE = 45;
const QUIZ_ROUND_SIZE = 5;

const OPTICS_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: 'لماذا ينكسر الضوء البنفسجي بزاوية أكبر من الضوء الأحمر عند مروره في المنشور الزجاجي؟',
    options: ['لأنه أسرع في الزجاج', 'لأن معامل انكسار الزجاج له أكبر', 'لأن طوله الموجي أطول', 'لأنه أكثر سطوعاً'],
    correctIndex: 1,
    explanation: 'الضوء البنفسجي له طول موجي أقصر ومعامل انكسار أكبر في الزجاج (وفق علاقة كوشي)، لذلك ينحرف بزاوية أكبر نحو قاعدة المنشور.',
  },
  {
    id: 2,
    question: 'ما الذي يحدد نوع الصورة المتكونة في العدسة المحدبة (حقيقية أم تقديرية)؟',
    options: ['لون الضوء الساقط فقط', 'موضع الجسم بالنسبة للبؤرة (F)', 'سمك حامل العدسة', 'درجة حرارة الغرفة'],
    correctIndex: 1,
    explanation: 'موضع الجسم بالنسبة للبؤرة يحدد ما إذا كانت الصورة حقيقية مقلوبة أم تقديرية معتدلة مكبّرة.',
  },
  {
    id: 3,
    question: 'متى يحدث التداخل البنّاء (هدب مضيء) في تجربة الشق المزدوج ليونغ؟',
    options: ['عندما يكون فرق المسار = nλ', 'عندما يكون فرق المسار = (n + ½)λ', 'عندما ينعدم الطول الموجي', 'عندما يكون الضوء غير مترابط'],
    correctIndex: 0,
    explanation: 'يحدث التداخل البنّاء عندما يكون فرق المسار بين الموجتين مضاعفاً صحيحاً للطول الموجي (nλ).',
  },
  {
    id: 4,
    question: 'ماذا يحدث لشدة الضوء المستقطب خطياً عند مروره بمحلل يصنع زاوية 90° مع محور الاستقطاب؟',
    options: ['تنعدم الشدة وتصبح صفراً (0%)', 'تتضاعف الشدة مرتين', 'تبقى الشدة ثابتة (100%)', 'تنخفض إلى النصف (50%)'],
    correctIndex: 0,
    explanation: 'وفق قانون مالوس I = I₀ cos²(90°) = 0، لا ينفذ الضوء المستقطب عبر محلل متعامد معه.',
  },
  {
    id: 5,
    question: 'ما صفات الصورة التي تكوّنها العدسة المقعرة المفرّقة دائماً لأي جسم حقيقي؟',
    options: ['حقيقية ومقلوبة ومكبّرة', 'تقديرية ومعتدلة ومصغّرة', 'حقيقية ومعتدلة ومساوية', 'تقديرية ومقلوبة ومكبّرة'],
    correctIndex: 1,
    explanation: 'العدسة المقعرة تفرّق الأشعة دائماً، وتتقاطع امتداداتها لتكوين صورة تقديرية معتدلة مصغّرة في جهة الجسم نفسها.',
  },
  {
    id: 6,
    question: 'أي ظاهرة ضوئية تثبت بشكل قاطع أن الضوء موجة مستعرضة وليست طولية؟',
    options: ['الانعكاس المنتظم', 'الاستقطاب الضوئي', 'الانتشار في خطوط مستقيمة', 'تأثير دوبلر'],
    correctIndex: 1,
    explanation: 'لا يحدث الاستقطاب إلا للموجات المستعرضة التي تهتز فيها المجالات عمودياً على اتجاه انتشار الموجة.',
  },
  {
    id: 7,
    question: 'متى يحدث التداخل الهدّام (هدب مظلم) في تجربة الشقين ليونغ؟',
    options: ['عندما يكون فرق المسار = nλ', 'عندما يكون فرق المسار = (n + ½)λ', 'عندما يكون فرق الطور = 0', 'عندما يتساوى البعد البؤري'],
    correctIndex: 1,
    explanation: 'يحدث التداخل الهدّام عندما تلتقي قمة موجة مع قاع الأخرى، أي عند فرق مسار يساوي عدداً فردياً من أنصاف الطول الموجي.',
  },
  {
    id: 8,
    question: 'ما الشرط الأساسي للحصول على نمط تداخل ضوئي مستقر وواضح على الشاشة؟',
    options: ['أن يكون المصدران مترابطين (لهما التردد نفسه وفرق طور ثابت)', 'أن يكون للمصدرين ألوان مختلفة', 'أن تكون الشاشة معدنية لامعة', 'أن يكون الضوء غير مستقطب'],
    correctIndex: 0,
    explanation: 'الترابط الموجي يضمن ثبات فرق الطور بين الموجتين وبالتالي استقرار مواضع الأهداب المضيئة والمظلمة.',
  },
  {
    id: 9,
    question: 'في تجربة الشقين ليونغ، كيف تتغير المسافة بين الأهداب المضيئة المتتالية عند تقليل المسافة بين الشقين (d)؟',
    options: ['تزداد المسافة بين الأهداب', 'تقل المسافة بين الأهداب', 'تبقى المسافة ثابتة', 'تختفي الأهداب تماماً'],
    correctIndex: 0,
    explanation: 'وفق العلاقة Δy = (λL) / d، تتناسب المسافة بين الأهداب عكسياً مع المسافة بين الشقين d.',
  },
  {
    id: 10,
    question: 'إذا كانت عدسة مقعرة بعدها البؤري f = -100 مم، فكم تساوي قوتها الضوئية بوحدة الديوبتر؟',
    options: ['+10 ديوبتر', '-10 ديوبتر', '+0.1 ديوبتر', '-0.1 ديوبتر'],
    correctIndex: 1,
    explanation: 'قوة العدسة P = 1 / f(بالمتر) = 1 / (-0.10 م) = -10 ديوبتر؛ الإشارة السالبة تميز العدسة المفرّقة.',
  },
  {
    id: 11,
    question: 'وفق قانون مالوس I = I₀ cos²(θ)، إذا مرّ ضوء مستقطب عبر محلل بزاوية θ = 60°، فكم تصبح الشدة النافذة؟',
    options: ['50% من الشدة الأصلية', '25% من الشدة الأصلية', '75% من الشدة الأصلية', '0% من الشدة الأصلية'],
    correctIndex: 1,
    explanation: 'بما أن cos(60°) = 0.5 فإن cos²(60°) = 0.25، أي تنفذ 25% فقط من الشدة الأصلية.',
  },
  {
    id: 12,
    question: 'ماذا يحدث لشدة ضوء طبيعي غير مستقطب شدته I₀ عند مروره عبر مستقطب خطي مثالي واحد؟',
    options: ['تنخفض شدته إلى النصف (50%) ويصبح مستقطباً خطياً', 'تنخفض شدته إلى الصفر فوراً', 'تبقى شدته 100% دون تغير', 'تتضاعف شدته إلى 200%'],
    correctIndex: 0,
    explanation: 'يمرّر المستقطب المثالي المركّبات الموازية لمحوره فقط، وبأخذ متوسط cos²(θ) تنفذ نصف الشدة الأصلية.',
  },
  {
    id: 13,
    question: 'إذا كان فرق المسار بين موجتين ضوئيتين مترابطتين يساوي نصف طول موجي (λ/2)، فكم يساوي فرق الطور بينهما؟',
    options: ['0 راديان', 'π/2 راديان (90°)', 'π راديان (180°)', '2π راديان (360°)'],
    correctIndex: 2,
    explanation: 'يرتبط فرق الطور بفرق المسار بالعلاقة Δφ = (2π/λ) × Δr، وعند Δr = λ/2 يكون فرق الطور π راديان (180°).',
  },
  {
    id: 14,
    question: 'نحو أي جزء من المنشور الزجاجي ينحرف الشعاع الضوئي دائماً عند مروره من الهواء إلى الزجاج ثم إلى الهواء؟',
    options: ['نحو قاعدة المنشور', 'نحو رأس المنشور (القمة)', 'لا ينحرف عن مساره أبداً', 'يرتد عمودياً إلى الخلف دائماً'],
    correctIndex: 0,
    explanation: 'بسبب انكسار الشعاع مقترباً من العمود عند الدخول ومبتعداً عنه عند الخروج، ينحرف الشعاع في المحصلة نحو قاعدة المنشور.',
  },
  {
    id: 15,
    question: 'ما التطبيق العملي الأشهر لمرشحات الاستقطاب في الحياة اليومية؟',
    options: ['النظارات الشمسية المستقطبة لتقليل الوهج المنعكس أفقياً عن الماء والطرق', 'زيادة سرعة الضوء في الزجاج', 'تحويل الضوء المرئي إلى أشعة سينية', 'توليد الكهرباء من الظلام'],
    correctIndex: 0,
    explanation: 'الضوء المنعكس عن الأسطح الأفقية يكون مستقطباً أفقياً، فتحجب النظارات المستقطبة ذات المحور الرأسي هذا الوهج.',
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

function buildQuizRound(bank: QuizQuestion[], size: number, seenCounts: number[]): QuizSlot[] {
  const pickedIndices = shuffleArray(bank.map((_, i) => i))
    .sort((a, b) => (seenCounts[a] ?? 0) - (seenCounts[b] ?? 0))
    .slice(0, Math.min(bank.length, size));

  return pickedIndices.map((bankIndex) => ({
    bankIndex,
    optionOrder: shuffleArray(bank[bankIndex].options.map((_, i) => i)),
  }));
}

const AdvancedOpticsSimulation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<number>(0);
  const seenQuestionsRef = useRef<number[]>([]);

  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<OpticsMode>('prism');
  const [prismAngle, setPrismAngle] = useState(DEFAULT_PRISM_ANGLE);
  const [focalLength, setFocalLength] = useState(DEFAULT_FOCAL_LENGTH); // mm
  const [slitDistance, setSlitDistance] = useState(DEFAULT_SLIT_DISTANCE); // half-distance -> total d = 2*slitDistance μm
  const [lensType, setLensType] = useState<'convex' | 'concave'>(DEFAULT_LENS_TYPE);
  const [polarizerAngle, setPolarizerAngle] = useState(DEFAULT_POLARIZER_ANGLE);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [cameraPreset, setCameraPreset] = useState<'bench' | 'prism' | 'screen' | 'top'>('bench');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Shuffled 15-question quiz state (5 fresh questions per round)
  const [quizRoundNumber, setQuizRoundNumber] = useState(1);
  const [quizSlots, setQuizSlots] = useState<QuizSlot[]>(() =>
    buildQuizRound(OPTICS_QUIZ_BANK, QUIZ_ROUND_SIZE, [])
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const signedFocalLengthMm = lensType === 'convex' ? focalLength : -focalLength;
  const lensPowerDiopters = 1000 / signedFocalLengthMm;
  const slitSeparationUm = slitDistance * 2;
  const transmittedIntensity = Math.pow(Math.cos((polarizerAngle * Math.PI) / 180), 2) * 100;

  // Live ref for challenge checks without stale closures
  const liveRef = useRef({
    simulationType,
    prismAngle,
    lensType,
    focalLength,
    transmittedIntensity,
  });

  useEffect(() => {
    liveRef.current = {
      simulationType,
      prismAngle,
      lensType,
      focalLength,
      transmittedIntensity,
    };
  }, [simulationType, prismAngle, lensType, focalLength, transmittedIntensity]);

  // Sync fullscreen state with browser escape key
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // 2D Ray-Tracer Canvas Loop (runs via timeRef with zero 60fps React re-renders)
  useEffect(() => {
    if (viewMode !== '2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let lastNow = performance.now();

    const drawPrismSimulation = (t: number) => {
      const W = canvas.width;
      const H = canvas.height;
      const centerX = W / 2;
      const centerY = H / 2;
      const prismHeight = 170;
      const angleRad = (prismAngle * Math.PI) / 180;
      const halfBase = Math.max(48, prismHeight * Math.tan(angleRad / 2) * 0.72);

      // Prism glass body
      const prismGrad = ctx.createLinearGradient(centerX - halfBase, centerY, centerX + halfBase, centerY);
      prismGrad.addColorStop(0, 'rgba(180, 210, 255, 0.22)');
      prismGrad.addColorStop(0.5, 'rgba(220, 238, 255, 0.34)');
      prismGrad.addColorStop(1, 'rgba(180, 210, 255, 0.22)');
      ctx.fillStyle = prismGrad;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - prismHeight / 2);
      ctx.lineTo(centerX - halfBase, centerY + prismHeight / 2);
      ctx.lineTo(centerX + halfBase, centerY + prismHeight / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horizontal white light source -> left prism face
      const sourceX = 65;
      const entryY = centerY - 12;
      const entryX = centerX - halfBase * 0.56;
      const exitX = centerX + halfBase * 0.56;

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(sourceX, entryY, 16 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sourceX + 16, entryY);
      ctx.lineTo(entryX, entryY);
      ctx.stroke();

      // 7 Dispersed rays bending DOWNWARD toward the prism base via Snell's law
      const spectrum = [
        { color: '#ef4444', name: 'أحمر', wl: '700 nm', n: 1.512 },
        { color: '#f97316', name: 'برتقالي', wl: '620 nm', n: 1.516 },
        { color: '#eab308', name: 'أصفر', wl: '580 nm', n: 1.520 },
        { color: '#22c55e', name: 'أخضر', wl: '530 nm', n: 1.525 },
        { color: '#06b6d4', name: 'سماوي', wl: '490 nm', n: 1.530 },
        { color: '#3b82f6', name: 'أزرق', wl: '450 nm', n: 1.535 },
        { color: '#a855f7', name: 'بنفسجي', wl: '400 nm', n: 1.542 },
      ];

      spectrum.forEach((c, idx) => {
        const theta1 = angleRad / 2;
        const theta2 = Math.asin(Math.min(0.98, Math.sin(theta1) / c.n));
        const theta3 = Math.max(0.05, angleRad - theta2);
        const theta4 = Math.asin(Math.min(0.98, c.n * Math.sin(theta3)));
        const deviation = Math.max(0.12, theta1 + theta4 - angleRad);

        const insideY = entryY + Math.tan(Math.max(0, theta1 - theta2)) * (exitX - entryX) + idx * 1.4;
        const rayLen = 230;
        const endX = exitX + Math.cos(deviation) * rayLen;
        const endY = insideY + Math.sin(deviation) * rayLen;

        ctx.strokeStyle = c.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(entryX, entryY);
        ctx.lineTo(exitX, insideY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.fillStyle = c.color;
        ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${c.name} (${c.wl})`, Math.min(W - 95, endX + 6), endY + 4);
      });

      // RTL Info Box
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.roundRect(W - 225, 16, 210, 74, 10);
      ctx.fill();
      ctx.stroke();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`زاوية رأس المنشور: ${prismAngle}°`, W - 26, 38);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText('معامل الانكسار المتوسط: 1.52', W - 26, 58);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('تنحرف الأشعة نحو قاعدة المنشور', W - 26, 78);
      ctx.restore();
    };

    const drawLensSimulation = () => {
      const W = canvas.width;
      const H = canvas.height;
      const centerX = W / 2;
      const centerY = H / 2;

      // Optical axis
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(W, centerY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lens body
      const lensHeight = 200;
      const curvature = lensType === 'convex' ? 28 : -22;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - lensHeight / 2);
      ctx.quadraticCurveTo(centerX + curvature, centerY, centerX, centerY + lensHeight / 2);
      ctx.quadraticCurveTo(centerX - curvature, centerY, centerX, centerY - lensHeight / 2);
      ctx.fill();
      ctx.stroke();

      // Scale: 1 px = 1 mm on optical axis; object placed at d_o = 240 mm (safely > max f = 200 mm -> no division by zero!)
      const fSigned = lensType === 'convex' ? focalLength : -focalLength;
      const objectDistance = 240; // mm
      const objectX = centerX - objectDistance;
      const objectHeight = 72;

      // Focal points
      [
        { dir: -1, label: 'F' },
        { dir: 1, label: "F'" },
      ].forEach(({ dir, label }) => {
        const fx = centerX + dir * focalLength;
        ctx.fillStyle = '#fcd34d';
        ctx.beginPath();
        ctx.arc(fx, centerY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, fx, centerY + 24);
      });

      // Object arrow
      ctx.strokeStyle = '#22c55e';
      ctx.fillStyle = '#22c55e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(objectX, centerY);
      ctx.lineTo(objectX, centerY - objectHeight);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(objectX, centerY - objectHeight - 9);
      ctx.lineTo(objectX - 7, centerY - objectHeight + 4);
      ctx.lineTo(objectX + 7, centerY - objectHeight + 4);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 12px Cairo, sans-serif';
      ctx.fillText('الجسم', objectX, centerY + 20);

      // Thin lens equation: 1/f = 1/do + 1/di => di = (f * do) / (do - f)
      const denom = objectDistance - fSigned;
      const isAtFocus = Math.abs(denom) < 1e-3;
      const imageDistance = isAtFocus ? Infinity : (fSigned * objectDistance) / denom;
      const magnification = isAtFocus ? Infinity : -imageDistance / objectDistance;
      const imageHeight = isAtFocus ? 0 : objectHeight * magnification;

      if (lensType === 'convex' && Number.isFinite(imageDistance)) {
        const imgX = centerX + imageDistance;
        const imgTipY = centerY - imageHeight;

        // 1. Parallel ray -> refracts through F' toward image
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(objectX, centerY - objectHeight);
        ctx.lineTo(centerX, centerY - objectHeight);
        ctx.lineTo(imgX, imgTipY);
        ctx.stroke();

        // 2. Central ray -> straight through optical center
        ctx.strokeStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(objectX, centerY - objectHeight);
        ctx.lineTo(imgX, imgTipY);
        ctx.stroke();

        // 3. Focal ray -> through F then parallel
        ctx.strokeStyle = '#3b82f6';
        ctx.beginPath();
        ctx.moveTo(objectX, centerY - objectHeight);
        ctx.lineTo(centerX, imgTipY);
        ctx.lineTo(imgX, imgTipY);
        ctx.stroke();

        // Real inverted image arrow
        if (imgX > centerX + 10 && imgX < W - 15) {
          ctx.strokeStyle = '#f97316';
          ctx.fillStyle = '#f97316';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(imgX, centerY);
          ctx.lineTo(imgX, imgTipY);
          ctx.stroke();
          const dir = imageHeight > 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(imgX, imgTipY + dir * 9);
          ctx.lineTo(imgX - 7, imgTipY - dir * 4);
          ctx.lineTo(imgX + 7, imgTipY - dir * 4);
          ctx.closePath();
          ctx.fill();
          ctx.font = 'bold 12px Cairo, sans-serif';
          ctx.fillText('صورة حقيقية', imgX, centerY - 12);
        }
      } else if (lensType === 'concave' && Number.isFinite(imageDistance)) {
        // Virtual image is on same side as object (imageDistance < 0)
        const imgX = centerX + imageDistance;
        const imgTipY = centerY - imageHeight;

        // 1. Parallel ray -> diverges UPWARD away from virtual focus F at (centerX - focalLength, centerY)
        const divergeSlope = -objectHeight / focalLength; // negative dy/dx => goes UP in canvas coords!
        const rightX = W - 15;
        const rightY = centerY - objectHeight + divergeSlope * (rightX - centerX);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(objectX, centerY - objectHeight);
        ctx.lineTo(centerX, centerY - objectHeight);
        ctx.lineTo(rightX, rightY);
        ctx.stroke();

        // Dashed virtual extension back to virtual focus F
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - objectHeight);
        ctx.lineTo(centerX - focalLength, centerY);
        ctx.stroke();
        ctx.restore();

        // 2. Central ray -> straight through optical center
        const centralSlope = objectHeight / objectDistance;
        ctx.strokeStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(objectX, centerY - objectHeight);
        ctx.lineTo(rightX, centerY + centralSlope * (rightX - centerX));
        ctx.stroke();

        // Virtual upright reduced image arrow
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(imgX, centerY);
        ctx.lineTo(imgX, imgTipY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#f97316';
        ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('صورة تقديرية', imgX, imgTipY - 10);
      }

      // RTL Info Box
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.roundRect(16, 16, 225, 96, 10);
      ctx.fill();
      ctx.stroke();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`البعد البؤري: ${signedFocalLengthMm > 0 ? '+' : ''}${signedFocalLengthMm} مم`, 228, 38);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText(`قوة العدسة: ${lensPowerDiopters > 0 ? '+' : ''}${lensPowerDiopters.toFixed(2)} ديوبتر`, 228, 58);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`بُعد الجسم: ${objectDistance} مم`, 228, 78);
      ctx.fillText(
        `التكبير: ${Number.isFinite(magnification) ? `${Math.abs(magnification).toFixed(2)}×` : '∞'}`,
        228,
        98
      );
      ctx.restore();
    };

    const drawInterferenceSimulation = (t: number) => {
      const W = canvas.width;
      const H = canvas.height;
      const screenX = W - 85;
      const centerY = H / 2;

      // Barrier with two slits
      ctx.fillStyle = 'rgba(51, 65, 85, 0.95)';
      ctx.fillRect(220, 0, 14, H);

      const slitY1 = centerY - slitDistance;
      const slitY2 = centerY + slitDistance;
      ctx.fillStyle = '#0c0a1d';
      ctx.fillRect(220, slitY1 - 7, 14, 14);
      ctx.fillRect(220, slitY2 - 7, 14, 14);

      // Source
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(55, centerY, 16 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Propagating arcs
      const wavelengthPx = 26;
      for (let i = 0; i < 8; i++) {
        const r = (t * 28 + i * 32) % 280;
        const opacity = Math.max(0, 0.45 - r / 580);
        if (opacity > 0.02) {
          ctx.strokeStyle = `rgba(34, 197, 94, ${opacity})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(234, slitY1, r, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(234, slitY2, r, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      }

      // Screen & interference fringes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(screenX, 0, 48, H);
      for (let y = 0; y < H; y += 2) {
        const d1 = Math.hypot(screenX - 234, y - slitY1);
        const d2 = Math.hypot(screenX - 234, y - slitY2);
        const phase = (Math.abs(d1 - d2) / wavelengthPx) * Math.PI * 2;
        const intensity = Math.pow(Math.cos(phase / 2), 2);
        ctx.fillStyle = `rgba(34, 197, 94, ${intensity})`;
        ctx.fillRect(screenX, y, 48, 2);
      }

      // RTL Info Box
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.roundRect(16, 16, 220, 76, 10);
      ctx.fill();
      ctx.stroke();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(`المسافة بين الشقين: ${slitSeparationUm} ميكرومتر`, 224, 38);
      ctx.fillStyle = '#86efac';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText('التداخل البنّاء: Δ = nλ', 224, 58);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('التداخل الهدّام: Δ = (n + ½)λ', 224, 78);
      ctx.restore();
    };

    const drawPolarizationSimulation = (t: number) => {
      const W = canvas.width;
      const H = canvas.height;
      const centerY = H / 2;

      // Controlled directly by user's polarizerAngle slider!
      const analyzerAngleRad = (polarizerAngle * Math.PI) / 180;
      const intensityRatio = Math.pow(Math.cos(analyzerAngleRad), 2);

      // Source
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(55, centerY, 18, 0, Math.PI * 2);
      ctx.fill();

      // Unpolarized waves
      const waveColors = ['#f87171', '#fbbf24', '#4ade80', '#60a5fa'];
      waveColors.forEach((col, i) => {
        const planeAngle = (i * Math.PI) / 4;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 80; x <= 200; x += 4) {
          const y = centerY + Math.sin((x - 80) * 0.1 + t * 3) * 28 * Math.sin(planeAngle + 0.4);
          if (x === 80) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // First polarizer (vertical 0°)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(205, centerY - 85, 22, 170, 5);
      ctx.fill();
      ctx.stroke();

      // Polarized vertical wave
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let x = 235; x <= 425; x += 4) {
        const y = centerY + Math.sin((x - 235) * 0.1 + t * 3) * 44;
        if (x === 235) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Analyzer rotated to user's polarizerAngle
      ctx.save();
      ctx.translate(445, centerY);
      ctx.rotate(analyzerAngleRad);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-11, -85, 22, 170, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Transmitted wave after analyzer
      if (intensityRatio > 0.01) {
        ctx.strokeStyle = `rgba(250, 204, 21, ${Math.max(0.15, intensityRatio)})`;
        ctx.lineWidth = Math.max(1.5, 4 * intensityRatio);
        ctx.beginPath();
        for (let x = 475; x <= 645; x += 4) {
          const y = centerY + Math.sin((x - 475) * 0.1 + t * 3) * (44 * intensityRatio);
          if (x === 475) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Detector
      const brightness = Math.round(intensityRatio * 255);
      ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${Math.round(intensityRatio * 90)})`;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(690, centerY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // RTL Info Box
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.beginPath();
      ctx.roundRect(16, 16, 225, 76, 10);
      ctx.fill();
      ctx.stroke();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText('قانون مالوس: I = I₀ cos²θ', 228, 38);
      ctx.fillStyle = '#fde047';
      ctx.font = '12px Cairo, sans-serif';
      ctx.fillText(`الشدة النافذة: ${(intensityRatio * 100).toFixed(1)}%`, 228, 58);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`زاوية المحلّل: ${polarizerAngle}°`, 228, 78);
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (isPlaying && !document.hidden) {
        timeRef.current += dt * 2;
      }

      const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bgGradient.addColorStop(0, '#070b18');
      bgGradient.addColorStop(1, '#0f172a');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (simulationType === 'prism') drawPrismSimulation(timeRef.current);
      else if (simulationType === 'lens') drawLensSimulation();
      else if (simulationType === 'interference') drawInterferenceSimulation(timeRef.current);
      else drawPolarizationSimulation(timeRef.current);

      if (isPlaying) {
        animationId = requestAnimationFrame(renderFrame);
      }
    };

    animationId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animationId);
  }, [
    viewMode,
    isPlaying,
    simulationType,
    prismAngle,
    focalLength,
    slitDistance,
    slitSeparationUm,
    lensType,
    polarizerAngle,
    signedFocalLengthMm,
    lensPowerDiopters,
  ]);

  const resetSimulation = () => {
    timeRef.current = 0;
    setPrismAngle(DEFAULT_PRISM_ANGLE);
    setFocalLength(DEFAULT_FOCAL_LENGTH);
    setSlitDistance(DEFAULT_SLIT_DISTANCE);
    setLensType(DEFAULT_LENS_TYPE);
    setPolarizerAngle(DEFAULT_POLARIZER_ANGLE);
    setCameraPreset('bench');
    setIsPlaying(true);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void containerRef.current?.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  };

  const simulationTypes: { id: OpticsMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'prism', label: 'المنشور والتشتت', icon: Sparkles },
    { id: 'lens', label: 'العدسات الرقيقة', icon: Eye },
    { id: 'interference', label: 'تداخل الشق المزدوج', icon: Waves },
    { id: 'polarization', label: 'الاستقطاب ومالوس', icon: Circle },
  ];

  // Properly typed challenges for LabChallengeEngine
  const challenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'prism_dispersion',
        title: 'تشتت المنشور الزجاجي القياسي',
        description: 'اختر محاكاة «المنشور والتشتت» واضبط زاوية رأس المنشور عند 60° لرصد تشتت ألوان الطيف السبعة بوضوح.',
        targetDescription: 'زاوية رأس المنشور = 60° (± 2°)',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 110,
        checkSuccess: () =>
          liveRef.current.simulationType === 'prism' &&
          Math.abs(liveRef.current.prismAngle - 60) <= 2,
      },
      {
        id: 'lens_focal',
        title: 'ضبط البعد البؤري للعدسة المحدبة',
        description: 'اختر محاكاة «العدسات الرقيقة» مع عدسة محدبة واضبط البعد البؤري عند 120 مم لتجميع الأشعة المتوازية.',
        targetDescription: 'عدسة محدبة ببعد بؤري = +120 مم (± 5 مم)',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 120,
        checkSuccess: () =>
          liveRef.current.simulationType === 'lens' &&
          liveRef.current.lensType === 'convex' &&
          Math.abs(liveRef.current.focalLength - 120) <= 5,
      },
      {
        id: 'malus_extinction',
        title: 'الإخماد الضوئي التام بقانون مالوس',
        description: 'اختر محاكاة «الاستقطاب ومالوس» واضبط زاوية المحلّل عند 90° لإخماد شدة الضوء النافذ تماماً إلى 0%.',
        targetDescription: 'الشدة النافذة ≤ 1% (عند زاوية المحلّل 90°)',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 130,
        checkSuccess: () =>
          liveRef.current.simulationType === 'polarization' &&
          liveRef.current.transmittedIntensity <= 1.5,
      },
    ],
    []
  );

  // Telemetry strip cards (pure design tokens, every value has its unit, pure Arabic)
  const telemetryCards = useMemo(() => {
    if (simulationType === 'prism') {
      return [
        { label: 'زاوية رأس المنشور', value: `${prismAngle}°`, sub: 'نطاق الضبط: 30° إلى 90°' },
        { label: 'معامل انكسار الزجاج', value: '1.52', sub: 'زجاج تاجي قياسي (بلا وحدة)' },
        { label: 'حزم الطيف المنفصلة', value: '7 ألوان', sub: 'من الأحمر 700 nm إلى البنفسجي 400 nm' },
        { label: 'اتجاه الانحراف', value: 'نحو القاعدة', sub: 'وفق قانون سنل وعلاقة كوشي' },
      ];
    }
    if (simulationType === 'lens') {
      return [
        {
          label: 'البعد البؤري (f)',
          value: `${signedFocalLengthMm > 0 ? '+' : ''}${signedFocalLengthMm} مم`,
          sub: lensType === 'convex' ? 'عدسة محدبة مجمّعة' : 'عدسة مقعرة مفرّقة',
        },
        {
          label: 'قوة العدسة (P)',
          value: `${lensPowerDiopters > 0 ? '+' : ''}${lensPowerDiopters.toFixed(2)} ديوبتر`,
          sub: 'P = 1000 / f(مم)',
        },
        {
          label: 'طبيعة الصورة',
          value: lensType === 'convex' ? 'حقيقية مقلوبة' : 'تقديرية معتدلة',
          sub: 'بُعد الجسم المرجعي: 240 مم',
        },
        {
          label: 'حالة العرض',
          value: viewMode === '3d' ? 'ثلاثي الأبعاد' : 'ثنائي الأبعاد',
          sub: isPlaying ? 'الحركة نشطة' : 'متوقف مؤقتاً',
        },
      ];
    }
    if (simulationType === 'interference') {
      return [
        { label: 'المسافة بين الشقين (d)', value: `${slitSeparationUm} ميكرومتر`, sub: 'كلما زادت d تقاربت الأهداب' },
        { label: 'الهدب المركزي', value: 'رتبة m = 0', sub: 'تداخل بنّاء أعظمي' },
        { label: 'شرط التداخل البنّاء', value: 'Δ = nλ', sub: 'أهداب مضيئة' },
        { label: 'شرط التداخل الهدّام', value: 'Δ = (n + ½)λ', sub: 'أهداب مظلمة' },
      ];
    }
    return [
      { label: 'زاوية المحلّل (θ)', value: `${polarizerAngle}°`, sub: 'بالنسبة لمحور المستقطِب (0°)' },
      { label: 'الشدة النافذة (I/I₀)', value: `${transmittedIntensity.toFixed(1)}%`, sub: 'وفق قانون مالوس I = I₀ cos²θ' },
      {
        label: 'حالة الإخماد',
        value: transmittedIntensity < 2 ? 'إخماد تام' : transmittedIntensity > 98 ? 'نفاذ كامل' : 'نفاذ جزئي',
        sub: 'عند 90° تنعدم الشدة تماماً',
      },
      { label: 'نوع الاستقطاب', value: 'استقطاب خطي', sub: 'يثبت الطبيعة المستعرضة للضوء' },
    ];
  }, [
    simulationType,
    prismAngle,
    signedFocalLengthMm,
    lensType,
    lensPowerDiopters,
    viewMode,
    isPlaying,
    slitSeparationUm,
    polarizerAngle,
    transmittedIntensity,
  ]);

  // Quiz round logic
  const activeQuizQuestions = useMemo(() => {
    return quizSlots.map(({ bankIndex, optionOrder }) => {
      const q = OPTICS_QUIZ_BANK[bankIndex];
      return {
        ...q,
        options: optionOrder.map((o) => q.options[o]),
        correctIndex: optionOrder.indexOf(q.correctIndex),
      };
    });
  }, [quizSlots]);

  const answeredCount = activeQuizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const quizScore = activeQuizQuestions.reduce(
    (acc, q) => (quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleNewQuizRound = () => {
    quizSlots.forEach((slot) => {
      seenQuestionsRef.current[slot.bankIndex] = (seenQuestionsRef.current[slot.bankIndex] ?? 0) + 1;
    });
    setQuizSlots(buildQuizRound(OPTICS_QUIZ_BANK, QUIZ_ROUND_SIZE, seenQuestionsRef.current));
    setQuizRoundNumber((prev) => prev + 1);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const canvas2DElement = (
    <canvas
      ref={canvasRef}
      width={760}
      height={440}
      aria-label="مخطط مسارات الأشعة الضوئية ثنائي الأبعاد"
      className="w-full h-full block object-contain bg-[#070b18]"
    />
  );

  return (
    <PageShell>
      <PageHeader
        title="مختبر البصريات المتقدمة ثلاثي الأبعاد"
        description="استكشف تشتت الضوء في المنشور، وانكسار الأشعة في العدسات الرقيقة، وتداخل الشق المزدوج ليونغ، والاستقطاب وفق قانون مالوس."
        icon={Sun}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'مختبر البصريات المتقدمة' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={resetSimulation}
            className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
            aria-label="إعادة ضبط جميع معاملات المختبر"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط التجربة</span>
          </Button>
        }
      />

      {/* Live Telemetry Strip (never clipped inside overflow-hidden) */}
      <section aria-label="القراءات البصرية اللحظية" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {telemetryCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
            <div className="text-[11px] text-muted-foreground">{card.label}</div>
            <div className="mt-1 text-sm sm:text-base font-bold text-primary break-words">{card.value}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground leading-snug break-words">{card.sub}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Viewport & Challenges Column */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card
            ref={containerRef}
            className="rounded-3xl border border-border bg-card p-3.5 sm:p-5 shadow-sm space-y-3.5"
          >
            {/* Wrapping Top Toolbar (zero overflow on 375px) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={viewMode === '3d' ? 'default' : 'outline'}
                  onClick={() => setViewMode('3d')}
                  className="min-h-[40px] text-xs rounded-xl gap-1.5 px-3"
                >
                  <Eye className="w-4 h-4" />
                  <span>المختبر ثلاثي الأبعاد</span>
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === '2d' ? 'default' : 'outline'}
                  onClick={() => setViewMode('2d')}
                  className="min-h-[40px] text-xs rounded-xl gap-1.5 px-3"
                >
                  <Layers className="w-4 h-4" />
                  <span>مخطط المسارات ثنائي الأبعاد</span>
                </Button>
              </div>

              <Button
                size="icon"
                variant="outline"
                onClick={toggleFullscreen}
                className="min-h-[40px] min-w-[40px] rounded-xl border-border bg-background text-foreground hover:bg-accent"
                title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'عرض المختبر بملء الشاشة'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
            </div>

            {/* Camera Preset Strip for 3D Mode */}
            {viewMode === '3d' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 ml-1">
                  <Camera className="w-3.5 h-3.5 text-primary" />
                  <span>زاوية الكاميرا:</span>
                </span>
                {(
                  [
                    { id: 'bench', label: 'المنظور العام' },
                    { id: 'prism', label: 'العنصر البصري' },
                    { id: 'screen', label: 'شاشة الرصد' },
                    { id: 'top', label: 'منظور علوي' },
                  ] as const
                ).map((preset) => (
                  <Button
                    key={preset.id}
                    size="sm"
                    variant={cameraPreset === preset.id ? 'default' : 'outline'}
                    onClick={() => setCameraPreset(preset.id)}
                    className="min-h-[36px] text-xs px-3 rounded-xl"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            )}

            {/* Optical Bench Viewport (Protected by SimQualityGate + data-preserve-dark) */}
            <div
              data-preserve-dark="true"
              className="relative w-full h-[300px] sm:h-[440px] rounded-2xl overflow-hidden border border-border bg-[#070b18]"
            >
              {viewMode === '3d' ? (
                <SimQualityGate fallback={canvas2DElement}>
                  <OpticsBench3D
                    mode={simulationType}
                    prismAngle={prismAngle}
                    focalLength={focalLength}
                    lensType={lensType}
                    slitDistance={slitDistance}
                    polarizerAngle={polarizerAngle}
                    isPlaying={isPlaying}
                    cameraPreset={cameraPreset}
                  />
                </SimQualityGate>
              ) : (
                canvas2DElement
              )}
            </div>
          </Card>

          {/* Working Challenge Engine */}
          <LabChallengeEngine challenges={challenges} />

          {/* Educational Formulas & Facts (Pure Design Tokens) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">القوانين البصرية وحقائق فيزياء الضوء</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">قانون سنل للانكسار</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  n₁ sin θ₁ = n₂ sin θ₂
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  يحدد مسار انكسار الأشعة داخل المنشور وتشتتها نحو القاعدة بحسب الطول الموجي.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">معادلة العدسة الرقيقة</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  1/f = 1/dₒ + 1/dᵢ • P = 1000/f(mm)
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  تكون قوة العدسة موجبة (+ ديوبتر) للمحدبة وسالبة (− ديوبتر) للمقعرة.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">تداخل الشق المزدوج ليونغ</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  d · sin θ = mλ • Δy = λL / d
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  تتناسب المسافة بين الأهداب المضيئة عكسياً مع المسافة بين الشقين d.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">قانون مالوس للاستقطاب</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  I = I₀ · cos²(θ)
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  تبلغ الشدة النافذة 100% عند θ = 0° وتنعدم تماماً (0%) عند θ = 90°.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold text-foreground">حقائق علمية</h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside leading-relaxed">
                <li>تبلغ سرعة الضوء في الفراغ 299,792,458 م/ث بالضبط.</li>
                <li>تستطيع العين البشرية التمييز بين نحو 10 ملايين تدرّج لوني مختلف.</li>
                <li>يتكوّن قوس قزح نتيجة انكسار وتشتت وانعكاس ضوء الشمس داخل قطرات المطر.</li>
              </ul>
            </div>
          </Card>
        </div>

        {/* Controls, CoPilot & Shuffled Quiz Column */}
        <div className="space-y-5 min-w-0">
          {/* Simulation Mode Selector */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sun className="w-4 h-4 text-primary shrink-0" />
              <span>اختر الظاهرة البصرية</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {simulationTypes.map((type) => (
                <Button
                  key={type.id}
                  variant={simulationType === type.id ? 'default' : 'outline'}
                  onClick={() => setSimulationType(type.id)}
                  className="min-h-[44px] w-full justify-start gap-2.5 rounded-xl text-xs sm:text-sm"
                >
                  <type.icon className="w-4 h-4 shrink-0" />
                  <span>{type.label}</span>
                </Button>
              ))}
            </div>
          </Card>

          {/* Parameter Controls */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            {simulationType === 'prism' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span>زاوية رأس المنشور</span>
                  </span>
                  <span className="font-mono font-bold text-primary">{prismAngle}°</span>
                </div>
                <Slider
                  value={[prismAngle]}
                  onValueChange={([v]) => setPrismAngle(v)}
                  min={30}
                  max={90}
                  step={1}
                  aria-label="زاوية رأس المنشور بالدرجات"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>30°</span>
                  <span>60° (قياسي)</span>
                  <span>90°</span>
                </div>
              </div>
            )}

            {simulationType === 'lens' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-primary" />
                      <span>البعد البؤري</span>
                    </span>
                    <span className="font-mono font-bold text-primary">
                      {signedFocalLengthMm > 0 ? '+' : ''}
                      {signedFocalLengthMm} مم
                    </span>
                  </div>
                  <Slider
                    value={[focalLength]}
                    onValueChange={([v]) => setFocalLength(v)}
                    min={50}
                    max={200}
                    step={5}
                    aria-label="البعد البؤري للعدسة بالمليمتر"
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>50 مم</span>
                    <span>120 مم</span>
                    <span>200 مم</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground block">نوع العدسة</span>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={lensType === 'convex' ? 'default' : 'outline'}
                      onClick={() => setLensType('convex')}
                      className="min-h-[42px] rounded-xl text-xs"
                    >
                      عدسة محدبة (+)
                    </Button>
                    <Button
                      variant={lensType === 'concave' ? 'default' : 'outline'}
                      onClick={() => setLensType('concave')}
                      className="min-h-[42px] rounded-xl text-xs"
                    >
                      عدسة مقعرة (−)
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {simulationType === 'interference' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Waves className="w-4 h-4 text-primary" />
                    <span>المسافة بين الشقين (d)</span>
                  </span>
                  <span className="font-mono font-bold text-primary">{slitSeparationUm} ميكرومتر</span>
                </div>
                <Slider
                  value={[slitDistance]}
                  onValueChange={([v]) => setSlitDistance(v)}
                  min={20}
                  max={100}
                  step={5}
                  aria-label="المسافة بين الشقين بالميكرومتر"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>40 ميكرومتر</span>
                  <span>100 ميكرومتر</span>
                  <span>200 ميكرومتر</span>
                </div>
              </div>
            )}

            {simulationType === 'polarization' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between text-xs gap-1.5">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-primary" />
                    <span>زاوية المحلّل (θ)</span>
                  </span>
                  <span className="font-mono font-bold text-primary">
                    {polarizerAngle}° • النفاذ {transmittedIntensity.toFixed(1)}%
                  </span>
                </div>
                <Slider
                  value={[polarizerAngle]}
                  onValueChange={([v]) => setPolarizerAngle(v)}
                  min={0}
                  max={180}
                  step={1}
                  aria-label="زاوية مرشح المحلل بالدرجات"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>0° (نفاذ كامل)</span>
                  <span>90° (إخماد تام)</span>
                  <span>180°</span>
                </div>
              </div>
            )}

            {/* Playback & Reset Buttons */}
            <div className="flex gap-2 pt-1">
              <Button
                onClick={() => setIsPlaying((prev) => !prev)}
                className="flex-1 min-h-[42px] rounded-xl gap-2 text-xs font-semibold"
                aria-label={isPlaying ? 'إيقاف حركة المحاكاة' : 'تشغيل حركة المحاكاة'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'إيقاف الحركة' : 'تشغيل الحركة'}</span>
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={resetSimulation}
                className="min-h-[42px] min-w-[42px] rounded-xl border-border bg-background text-foreground hover:bg-accent"
                title="إعادة ضبط المعاملات"
                aria-label="إعادة ضبط المعاملات الافتراضية"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </Card>

          {/* Live AI Lab CoPilot */}
          <LiveAILabCoPilot
            experimentName="البصريات الهندسية والموجية"
            currentMetrics={{
              الظاهرة: simulationTypes.find((t) => t.id === simulationType)?.label ?? simulationType,
              'زاوية المنشور': simulationType === 'prism' ? `${prismAngle}°` : undefined,
              'البعد البؤري': simulationType === 'lens' ? `${signedFocalLengthMm} مم` : undefined,
              'قوة العدسة': simulationType === 'lens' ? `${lensPowerDiopters.toFixed(2)} ديوبتر` : undefined,
              'المسافة بين الشقين': simulationType === 'interference' ? `${slitSeparationUm} ميكرومتر` : undefined,
              'زاوية المحلّل': simulationType === 'polarization' ? `${polarizerAngle}°` : undefined,
              'الشدة النافذة': simulationType === 'polarization' ? `${transmittedIntensity.toFixed(1)}%` : undefined,
            }}
            hint={
              simulationType === 'prism'
                ? 'راقب انحراف الألوان السبعة نحو قاعدة المنشور بسبب اختلاف معامل الانكسار مع الطول الموجي.'
                : simulationType === 'lens'
                ? 'غيّر البعد البؤري ونوع العدسة لمقارنة العدسة المجمّعة الموجبة بالمفرّقة السالبة.'
                : simulationType === 'interference'
                ? 'غيّر المسافة بين الشقين ولاحظ كيف يتغيّر تباعد الأهداب المضيئة على الشاشة عكسياً.'
                : 'اضبط زاوية المحلّل عند 90° للتحقق من قانون مالوس وانعدام الشدة النافذة.'
            }
          />

          {/* Shuffled 15-Question Quiz Card (100% Design Tokens) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-foreground">اختبار الفهم</h2>
                  <p className="text-[11px] text-muted-foreground">
                    الجولة {quizRoundNumber} • {activeQuizQuestions.length} أسئلة من أصل {OPTICS_QUIZ_BANK.length} سؤالاً
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleNewQuizRound}
                className="min-h-[38px] text-xs gap-1.5 rounded-xl shrink-0"
                aria-label="توليد جولة جديدة بأسئلة مختلفة"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>أسئلة جديدة</span>
              </Button>
            </div>

            <div className="space-y-3">
              {activeQuizQuestions.map((q, index) => (
                <div
                  key={`${quizRoundNumber}-${q.id}`}
                  className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5"
                >
                  <h3 className="text-xs font-bold text-foreground leading-relaxed">
                    {index + 1}. {q.question}
                  </h3>
                  <div className="space-y-1.5">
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
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`w-full min-h-[44px] text-right px-3 py-2.5 text-xs rounded-xl border transition-colors leading-relaxed ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="p-2.5 rounded-xl bg-card border border-border text-[11px] text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary">التفسير العلمي: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {!quizSubmitted ? (
              <Button
                onClick={() => setQuizSubmitted(true)}
                disabled={answeredCount < activeQuizQuestions.length}
                className="w-full min-h-[44px] text-xs font-bold rounded-xl"
              >
                {answeredCount < activeQuizQuestions.length
                  ? `أجب عن جميع الأسئلة أولاً (${answeredCount}/${activeQuizQuestions.length})`
                  : 'تسليم الإجابات وتقييم الفهم'}
              </Button>
            ) : (
              <div className="rounded-2xl border border-primary/40 bg-background p-4 text-center space-y-3">
                <div className="text-sm font-bold text-foreground">
                  النتيجة: {quizScore} من {activeQuizQuestions.length}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {quizScore === activeQuizQuestions.length
                    ? 'أداء ممتاز! أتقنت مبادئ البصريات الهندسية والموجية.'
                    : 'راجع التفسيرات العلمية أعلاه ثم جرّب جولة جديدة بأسئلة مختلفة.'}
                </p>
                <Button onClick={handleNewQuizRound} className="w-full min-h-[42px] text-xs font-bold rounded-xl gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة المحاولة بأسئلة جديدة</span>
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageShell>
  );
};

export default AdvancedOpticsSimulation;
