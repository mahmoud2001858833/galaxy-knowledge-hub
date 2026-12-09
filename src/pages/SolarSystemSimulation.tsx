import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { ArrowLeft, Play, Pause, RotateCcw, ZoomIn, ZoomOut, Sun, Clock, Eye, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import StarField from '@/components/StarField';
import { useSolarSystemPhysics } from '@/hooks/useSolarSystemPhysics';
import SolarSystem3DScene from '@/components/astronomy/SolarSystem3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import { labSound } from '@/utils/labAudio';
import QuizSection from '@/components/simulations/QuizSection';
import { detectWebGL } from '@/components/sim3d';

const SOLAR_QUIZ_QUESTIONS = [
  {
    question: 'ما الترتيب الصحيح لكواكب النظام الشمسي الثمانية من الأقرب إلى الأبعد عن الشمس؟',
    options: [
      'عطارد، الزهرة، الأرض، المريخ، المشتري، زحل، أورانوس، نبتون',
      'الزهرة، عطارد، الأرض، المريخ، زحل، المشتري، نبتون، أورانوس',
      'عطارد، الأرض، الزهرة، المريخ، المشتري، أورانوس، زحل، نبتون',
      'المريخ، الأرض، الزهرة، عطارد، المشتري، زحل، أورانوس، نبتون',
    ],
    correctIndex: 0,
    explanation: 'الكواكب الداخلية الأربعة هي عطارد ثم الزهرة ثم الأرض ثم المريخ، تليها الكواكب الخارجية الأربعة: المشتري ثم زحل ثم أورانوس ثم نبتون.',
  },
  {
    question: 'ما الفرق الأساسي بين الكواكب الداخلية والكواكب الخارجية في النظام الشمسي؟',
    options: [
      'الكواكب الداخلية غازية ضخمة بينما الخارجية صخرية صغيرة',
      'الكواكب الداخلية صخرية صغيرة وعالية الكثافة وقليلة الأقمار، بينما الخارجية عملاقة غازية أو جليدية ولها حلقات وأقمار كثيرة',
      'الكواكب الداخلية تدور أبطأ من الخارجية حول الشمس',
      'لا يوجد أي فرق في التركيب بين الكواكب الداخلية والخارجية',
    ],
    correctIndex: 1,
    explanation: 'عطارد والزهرة والأرض والمريخ كواكب صخرية قريبة من الشمس، أما المشتري وزحل (غازيان) وأورانوس ونبتون (جليديان) فكواكب عملاقة غنية بالأقمار والحلقات.',
  },
  {
    question: 'على ماذا ينص قانون كبلر الأول لحركة الكواكب؟',
    options: [
      'تدور الكواكب في مدارات دائرية تامة وتقع الشمس في مركزها تماماً',
      'تتحرك الكواكب في خطوط مستقيمة بسرعة ثابتة',
      'تدور الكواكب في مدارات إهليلجية وتقع الشمس في إحدى بؤرتي الإهليلج',
      'تتساوى سرعة جميع الكواكب مهما اختلف بعدها عن الشمس',
    ],
    correctIndex: 2,
    explanation: 'قانون كبلر الأول (قانون المدارات) ينص على أن مدار كل كوكب قطع ناقص (إهليلج) تقع الشمس في إحدى بؤرتيه.',
  },
  {
    question: 'وفقاً لقانون كبلر الثاني (قانون المساحات المتساوية)، أين تكون السرعة المدارية للكوكب أكبر ما يمكن؟',
    options: [
      'عند نقطة الأوج (أبعد نقطة عن الشمس)',
      'تبقى ثابتة تماماً في جميع نقاط المدار الإهليلجي',
      'عند منتصف المسافة بين الحضيض والأوج فقط',
      'عند نقطة الحضيض (أقرب نقطة إلى الشمس)',
    ],
    correctIndex: 3,
    explanation: 'لكي يمسح الخط الواصل بين الشمس والكوكب مساحات متساوية في أزمنة متساوية، يجب أن يتحرك الكوكب أسرع عند الحضيض (r أصغر) وأبطأ عند الأوج (r أكبر).',
  },
  {
    question: 'باستخدام قانون كبلر الثالث للنظام الشمسي (T² = a³ بوحدة السنة والوحدة الفلكية AU)، ما الفترة المدارية لكوكب افتراضي نصف محوره الأكبر a = 4 AU؟',
    options: [
      '8 سنوات أرضية',
      '4 سنوات أرضية',
      '16 سنة أرضية',
      '2 سنتان أرضيتان',
    ],
    correctIndex: 0,
    explanation: 'من العلاقة T² = a³ نجد T² = 4³ = 64، وبالتالي T = √64 = 8 سنوات أرضية.',
  },
  {
    question: 'ما المقصود بنقطتي الحضيض (Perihelion) والأوج (Aphelion) في مدار كوكب حول الشمس؟',
    options: [
      'الحضيض هو أبعد نقطة عن الشمس والأوج هو أقرب نقطة إليها',
      'الحضيض هو أقرب نقطة في المدار إلى الشمس والأوج هو أبعد نقطة عنها',
      'كلاهما يمثّل المسافة نفسها في المدارات الإهليلجية',
      'هما نقطتا تقاطع مدار الكوكب مع مدار القمر',
    ],
    correctIndex: 1,
    explanation: 'تُعطى مسافة الحضيض بالعلاقة r_p = a(1 − e) وهي الأقرب للشمس، ومسافة الأوج r_a = a(1 + e) وهي الأبعد عنها.',
  },
  {
    question: 'كيف تتغير السرعة المدارية المتوسطة للكواكب كلما ابتعدت عن الشمس؟',
    options: [
      'تزداد السرعة المدارية طردياً مع البعد عن الشمس',
      'تبقى ثابتة عند 30 km/s لجميع الكواكب',
      'تتناقص السرعة المدارية كلما زاد البعد عن الشمس؛ لذا فإن عطارد هو الأسرع ونبتون هو الأبطأ',
      'تتضاعف السرعة بعد كوكب المشتري',
    ],
    correctIndex: 2,
    explanation: 'تتناسب السرعة المدارية عكسياً مع الجذر التربيعي للبعد عن الشمس (v ≈ √(GM/r))؛ فعطارد يدور بسرعة ~47.4 km/s بينما نبتون ~5.4 km/s.',
  },
  {
    question: 'ما الدور الفيزيائي لقوة الجاذبية الشمسية في استمرار دوران الكواكب في مداراتها؟',
    options: [
      'تدفع الكواكب للخارج بعيداً عن الشمس',
      'توقف حركة الكواكب تدريجياً بسبب الاحتكاك الفضائي',
      'تجعل الكواكب تدور حول نفسها فقط دون تأثير على المدار',
      'تعمل كقوة جذب مركزي تُحرف مسار الكوكب باستمرار نحو الشمس فيبقى في مداره المغلق',
    ],
    correctIndex: 3,
    explanation: 'توفّر جاذبية الشمس التسارع المركزي اللازم لتغيير اتجاه سرعة الكوكب باستمرار ومنعه من الانطلاق في خط مستقيم.',
  },
  {
    question: 'ما الفرق بين دوران الأرض حول محورها ودورانها حول الشمس؟',
    options: [
      'الدوران حول المحور يستغرق يوماً واحداً ويسبب تعاقب الليل والنهار، بينما الدوران حول الشمس يستغرق سنة ويسبب مع ميل المحور تعاقب الفصول',
      'الدوران حول المحور يستغرق سنة كاملة بينما الدوران حول الشمس يستغرق 24 ساعة',
      'كلاهما يستغرق 365.25 يوماً بالضبط',
      'الدوران حول المحور يسبب الفصول الأربعة فقط',
    ],
    correctIndex: 0,
    explanation: 'دوران الأرض حول محورها (~23.93 ساعة نجمية) يولّد الليل والنهار، أما دورتها حول الشمس (~365.25 يوماً) مع ميل محورها 23.44° فتولّد الفصول الأربعة.',
  },
  {
    question: 'ما المقصود بالوحدة الفلكية (1 AU) المستخدمة في قياس المسافات داخل النظام الشمسي؟',
    options: [
      'المسافة التي يقطعها الضوء في سنة كاملة',
      'متوسط المسافة بين الأرض والشمس وتساوي تقريباً 149.6 مليون كيلومتر',
      'نصف قطر الشمس بالكيلومتر',
      'المسافة بين الأرض والقمر',
    ],
    correctIndex: 1,
    explanation: 'الوحدة الفلكية (AU) هي متوسط بُعد الأرض عن الشمس (149,597,870.7 km)، وتُسهل التعبير عن أبعاد الكواكب وتطبيق قانون كبلر الثالث.',
  },
  {
    question: 'وفق معادلة فيس-فيفا v = √(GM(2/r − 1/a))، ماذا يحدث لسرعة كوكب يتحرك من الحضيض نحو الأوج في مدار إهليلجي؟',
    options: [
      'تزداد سرعته لأن المسافة r تزداد',
      'تبقى سرعته ثابتة لأن نصف المحور الأكبر a ثابت',
      'تقل سرعته لأن الحد (2/r) يصغر مع زيادة المسافة r عن الشمس',
      'تنعدم سرعته تماماً قبل وصوله إلى الأوج',
    ],
    correctIndex: 2,
    explanation: 'بزيادة r يصغر المقدار (2/r − 1/a) فتتحول جزء من الطاقة الحركية إلى طاقة وضع ثقالية وتتباطأ حركة الكوكب نحو الأوج.',
  },
  {
    question: 'لماذا تكون سرعة دوران كوكب حول الشمس شبه مستقلة عن كتلة الكوكب نفسه (عندما تكون كتلته مهملة أمام كتلة الشمس)؟',
    options: [
      'لأن الجاذبية لا تعتمد على الكتلة إطلاقاً',
      'لأن جميع الكواكب لها الكتلة نفسها',
      'لأن الهواء في الفضاء يوازن الكتلة',
      'لأن كتلة الكوكب m تُختصر من طرفي معادلة تعادل الجذب المركزي والجاذبية (m·v²/r = G·M·m/r²)',
    ],
    correctIndex: 3,
    explanation: 'عند مساواة قوة الجذب المركزي بقوة الجذب العام تُختصر كتلة الكوكب m فتعتمد السرعة المدارية أساساً على كتلة الشمس M والبعد r.',
  },
  {
    question: 'كيف تقارن السرعة الزاوية (ω = 2π / T) لكوكب المريخ بالسرعة الزاوية لكوكب المشتري؟',
    options: [
      'السرعة الزاوية للمريخ أكبر لأن فترته المدارية T أقصر بكثير من فترة المشتري',
      'السرعة الزاوية للمشتري أكبر لأن كتلته أكبر',
      'السرعتان الزاويتان متساويتان تماماً',
      'السرعة الزاوية للمريخ تساوي صفراً',
    ],
    correctIndex: 0,
    explanation: 'بما أن ω = 2π/T، فالكوكب الأقرب إلى الشمس يمتلك فترة مدارية أقصر (المريخ ~687 يوماً مقابل المشتري ~4333 يوماً) وبالتالي سرعة زاوية أكبر.',
  },
  {
    question: 'هل تخضع الأقمار الطبيعية (كالقمر حول الأرض) والأقمار الصناعية لنفس قوانين كبلر والجاذبية التي تحكم الكواكب حول الشمس؟',
    options: [
      'لا، قوانين كبلر تنطبق على الشمس فقط',
      'نعم، تخضع جميعها لنفس قوانين الجذب العام وكبلر مع استبدال كتلة الشمس بكتلة الكوكب المركزي',
      'تنطبق على الأقمار الطبيعية فقط دون الصناعية',
      'تنطبق فقط خارج الغلاف الجوي للشمس',
    ],
    correctIndex: 1,
    explanation: 'قوانين نيوتن وكبلر عامة لأي جسم يدور تحت تأثير جاذبية جسم مركزي، سواء كان كوكباً حول الشمس أو قمراً طبيعياً أو صناعياً حول كوكب.',
  },
  {
    question: 'أيٌّ من الكواكب الثمانية في النظام الشمسي يمتلك أعلى اختلاف مركزي (e ≈ 0.206) مما يجعل مداره الأكثر استطالةً عن الدائرة؟',
    options: [
      'الزهرة',
      'نبتون',
      'عطارد',
      'الأرض',
    ],
    correctIndex: 2,
    explanation: 'يمتلك عطارد أكبر اختلاف مركزي بين الكواكب الثمانية (e ≈ 0.2056)، بينما مدار الزهرة (e ≈ 0.0068) هو الأقرب إلى الدائرة التامة.',
  },
  {
    question: 'بماذا يتميز كوكب أورانوس في دورانه حول محوره مقارنةً ببقية كواكب المجموعة الشمسية؟',
    options: [
      'لا يدور حول محوره إطلاقاً',
      'ميل محوره يساوي صفراً تماماً',
      'يدور حول الشمس في يوم واحد فقط',
      'يدور على جانبه تقريباً بميل محوري يبلغ نحو 98 درجة',
    ],
    correctIndex: 3,
    explanation: 'يميل محور دوران أورانوس بنحو 97.77°، مما يجعله يبدو وكأنه يتدحرج على جانبه في مداره حول الشمس.',
  },
];

const PLANET_COLORS: Record<string, string> = {
  'عطارد': '#B5B5B5',
  'الزهرة': '#E6C229',
  'الأرض': '#4A90D9',
  'المريخ': '#E27B58',
  'المشتري': '#C9A86C',
  'زحل': '#E4D191',
  'أورانوس': '#7DE3F4',
  'نبتون': '#4B70DD',
  'بلوتو': '#9CA6B5',
  Mercury: '#B5B5B5',
  Venus: '#E6C229',
  Earth: '#4A90D9',
  Mars: '#E27B58',
  Jupiter: '#C9A86C',
  Saturn: '#E4D191',
  Uranus: '#7DE3F4',
  Neptune: '#4B70DD',
  Pluto: '#9CA6B5',
};

const MAX_ORBIT_AU = 39.48; // Pluto

/** Logarithmic orbital radius mapping so all 9 bodies (Mercury..Pluto) fit inside an 800×500 2D canvas. */
const mapOrbitRadius2D = (orbitalRadiusAU: number, maxCanvasR: number, viewScale: number): number => {
  const minOrbitR = 30;
  const usable = Math.max(maxCanvasR - minOrbitR, 40);
  const norm = Math.log(1 + orbitalRadiusAU * 2.5) / Math.log(1 + MAX_ORBIT_AU * 2.5);
  return (minOrbitR + norm * usable) * viewScale;
};

const SolarSystemSimulation = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const webglSupported = useMemo(() => detectWebGL(), []);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() => (webglSupported ? '3d' : '2d'));
  const [viewScale, setViewScale] = useState(1);
  const [resetKey, setResetKey] = useState(0);

  const {
    state,
    updatePositions,
    selectBody,
    setTimeScale,
    togglePause,
    toggleOrbits,
    toggleLabels,
    resetSimulation,
    selectedBodyInfo,
  } = useSolarSystemPhysics();

  const planets = useMemo(
    () => state.bodies.filter((b) => b.type === 'planet' || b.type === 'dwarf-planet'),
    [state.bodies]
  );

  // Deterministic starfield for 2D canvas (prevents flickering on animation frames)
  const stars2D = useMemo(() => {
    const arr: { x: number; y: number; r: number; alpha: number }[] = [];
    for (let i = 0; i < 140; i++) {
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 24634.6345;
      const seed3 = Math.sin(i * 45.164) * 19283.7465;
      arr.push({
        x: seed1 - Math.floor(seed1),
        y: seed2 - Math.floor(seed2),
        r: 0.6 + (seed3 - Math.floor(seed3)) * 1.1,
        alpha: 0.25 + (seed3 - Math.floor(seed3)) * 0.55,
      });
    }
    return arr;
  }, []);

  // Keep latest selectedBody in a ref for LabChallengeEngine checkSuccess callbacks
  const selectedBodyRef = useRef<string | null>(state.selectedBody);
  selectedBodyRef.current = state.selectedBody;

  const solarChallenges: Challenge[] = useMemo(
    () => [
      {
        id: 'mars_exploration',
        title: 'استكشاف الكوكب الأحمر (المريخ)',
        description: 'حدد كوكب المريخ (Mars) وافحص بياناته المدارية (الدور: ~687 يوماً) واثبت 3 ثوانٍ.',
        targetDescription: 'اختر كوكب المريخ من المشهد أو القائمة وثبّت الاختيار لمدة 3 ثوانٍ.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 500,
        targetMetric: 'الكوكب المحدد',
        checkSuccess: () => selectedBodyRef.current === 'mars',
      },
      {
        id: 'jupiter_titan',
        title: 'عملاق النظام الشمسي (المشتري)',
        description: 'حدد كوكب المشتري (Jupiter) وتعرف على كتلته الهائلة التي تفوق كل الكواكب مجتمعة واثبت 3 ثوانٍ.',
        targetDescription: 'اختر كوكب المشتري من المشهد أو القائمة وثبّت الاختيار لمدة 3 ثوانٍ.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 500,
        targetMetric: 'الكوكب المحدد',
        checkSuccess: () => selectedBodyRef.current === 'jupiter',
      },
      {
        id: 'saturn_rings',
        title: 'سيد الحلقات الكوكبية (زحل)',
        description: 'حدد كوكب زحل (Saturn) واستعرض نظامه الحلقي الجليدي وميله المحوري واثبت 3 ثوانٍ.',
        targetDescription: 'اختر كوكب زحل من المشهد أو القائمة وثبّت الاختيار لمدة 3 ثوانٍ.',
        durationSeconds: 45,
        requiredHoldSeconds: 3,
        points: 600,
        targetMetric: 'الكوكب المحدد',
        checkSuccess: () => selectedBodyRef.current === 'saturn',
      },
    ],
    []
  );

  // Advance physics orbital positions continuously in 2D mode via updatePositions
  useEffect(() => {
    if (viewMode !== '2d' || state.isPaused) return;
    let frameId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtMs = Math.min(now - lastTs, 50);
      lastTs = now;
      // Multiply by 15 so planetary motion matches 3D visual speed
      updatePositions(dtMs * 15);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [viewMode, state.isPaused, updatePositions]);

  // 2D Canvas Drawing (logarithmic scale fits Mercury..Pluto cleanly inside 800×500)
  useEffect(() => {
    if (viewMode !== '2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxCanvasR = Math.min(width, height) / 2 - 22;

    // Deep space background
    const bgGrad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, Math.max(width, height) * 0.65);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#050816');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Deterministic stars
    for (const s of stars2D) {
      ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Orbits
    if (state.showOrbits) {
      planets.forEach((planet) => {
        const r = mapOrbitRadius2D(planet.orbitalRadius, maxCanvasR, viewScale * state.distanceScale);
        const isSelected = state.selectedBody === planet.id;
        ctx.strokeStyle = isSelected ? 'rgba(56, 189, 248, 0.75)' : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = isSelected ? 1.8 : 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // Sun in 2D
    ctx.beginPath();
    ctx.arc(centerX, centerY, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 22;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Planets in 2D
    planets.forEach((p) => {
      const r = mapOrbitRadius2D(p.orbitalRadius, maxCanvasR, viewScale * state.distanceScale);
      const px = centerX + Math.cos(p.currentAngle) * r;
      const py = centerY + Math.sin(p.currentAngle) * r;
      const planetR = Math.max(3.5, Math.min(10, Math.log10(Math.max(p.radius, 1000)) * 2.2 - 3));
      const isSelected = state.selectedBody === p.id;

      // Saturn's rings in 2D
      if (p.id === 'saturn') {
        ctx.save();
        ctx.strokeStyle = 'rgba(228, 209, 145, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(px, py, planetR * 2.0, planetR * 0.7, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Selection halo
      if (isSelected) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, planetR + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(px, py, planetR, 0, Math.PI * 2);
      ctx.fillStyle = PLANET_COLORS[p.nameAr] || PLANET_COLORS[p.name] || '#38bdf8';
      ctx.fill();

      if (state.showLabels) {
        ctx.fillStyle = isSelected ? '#38bdf8' : '#e2e8f0';
        ctx.font = isSelected ? 'bold 11px sans-serif' : '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.nameAr, px, py - planetR - 5);
      }
    });

    // Subtle 2D HUD footer (elapsed days + scale note)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(12, height - 34, 240, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`اليوم المداري: ${Math.floor(state.elapsedDays)}  •  مقياس لوغاريتمي`, 20, height - 18);
  }, [
    viewMode,
    viewScale,
    state.distanceScale,
    state.showOrbits,
    state.showLabels,
    state.elapsedDays,
    state.selectedBody,
    planets,
    stars2D,
  ]);

  const handleSelectPlanet = useCallback(
    (bodyId: string) => {
      selectBody(bodyId);
      labSound.playLaserPulse(400);
    },
    [selectBody]
  );

  const handleCanvasClick2D = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxCanvasR = Math.min(canvas.width, canvas.height) / 2 - 22;

    if (Math.hypot(clickX - centerX, clickY - centerY) <= 18) {
      handleSelectPlanet('sun');
      return;
    }

    for (const p of planets) {
      const r = mapOrbitRadius2D(p.orbitalRadius, maxCanvasR, viewScale * state.distanceScale);
      const px = centerX + Math.cos(p.currentAngle) * r;
      const py = centerY + Math.sin(p.currentAngle) * r;
      if (Math.hypot(clickX - px, clickY - py) <= 16) {
        handleSelectPlanet(p.id);
        return;
      }
    }
  };

  const handleReset = () => {
    resetSimulation();
    setResetKey((k) => k + 1);
    setViewScale(1);
    if (controlsRef.current) {
      controlsRef.current.object.position.set(0, 14, 18);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-3 sm:p-4 relative" dir="rtl">
      <div className="hidden dark:block">
        <StarField />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex items-center justify-between mb-4 flex-wrap gap-3"
      >
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const isGJU = sessionStorage.getItem('gju_mode') === 'true';
              navigate(isGJU ? '/gju-competition' : '/scientific-simulations');
            }}
            className="text-foreground hover:bg-muted"
          >
            <ArrowLeft className="w-4 h-4 ml-1.5" />
            العودة للتجارب
          </Button>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500/15 rounded-xl border border-amber-500/30 shrink-0">
              <Sun className="w-5 h-5 sm:w-6 sm:h-6 text-amber-500 dark:text-amber-400" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-extrabold bg-gradient-to-r from-amber-500 via-orange-500 to-sky-500 dark:from-amber-300 dark:via-orange-400 dark:to-sky-400 bg-clip-text text-transparent">
                محاكاة النظام الشمسي والميكانيكا الكوكبية ثلاثية الأبعاد
              </h1>
              <p className="text-xs text-muted-foreground">
                استكشاف مدارات كواكب المجموعة الشمسية وقوانين كبلر والحسابات الفلكية الدقيقة
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!webglSupported && viewMode === '2d'}
            onClick={() => {
              if (!webglSupported && viewMode === '2d') return;
              setViewMode(viewMode === '3d' ? '2d' : '3d');
            }}
            title={!webglSupported ? 'العرض ثلاثي الأبعاد غير مدعوم على هذا الجهاز (تم تفعيل 2D تلقائياً)' : undefined}
            className="text-xs border-border bg-card text-foreground hover:bg-muted"
          >
            {viewMode === '3d' ? (
              <Layers className="w-3.5 h-3.5 ml-1 text-sky-500 dark:text-sky-400" />
            ) : (
              <Eye className="w-3.5 h-3.5 ml-1 text-amber-500 dark:text-amber-400" />
            )}
            {viewMode === '3d' ? 'التبديل إلى عرض 2D' : 'التبديل إلى عرض 3D'}
          </Button>
          <Badge variant="outline" className="bg-card border-border text-foreground text-xs">
            <Clock className="w-3 h-3 ml-1 text-amber-500 dark:text-amber-400" />
            سرعة الزمن: {state.timeScale}x
          </Badge>
        </div>
      </motion.div>

      <div className="relative z-10 flex flex-col lg:flex-row gap-4 sm:gap-6">
        {/* Main Viewport */}
        <motion.div
          initial={{ scale: 0.98, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex-1 min-w-0 space-y-4"
        >
          <div
            data-preserve-dark
            className="bg-slate-950 rounded-2xl overflow-hidden border border-border shadow-xl relative"
          >
            {viewMode === '3d' && webglSupported ? (
              <div className="h-[360px] sm:h-[460px] lg:h-[520px] relative">
                <Canvas camera={{ position: [0, 14, 18], fov: 45 }}>
                  <ambientLight intensity={0.25} />
                  <SolarSystem3DScene
                    bodies={state.bodies}
                    selectedBody={state.selectedBody}
                    onSelectBody={handleSelectPlanet}
                    timeScale={state.timeScale}
                    isPaused={state.isPaused}
                    showOrbits={state.showOrbits}
                    showLabels={state.showLabels}
                    resetKey={resetKey}
                  />
                  <OrbitControls
                    ref={controlsRef}
                    enablePan={true}
                    enableZoom={true}
                    minDistance={3}
                    maxDistance={35}
                  />
                </Canvas>
              </div>
            ) : (
              <div className="p-2 sm:p-4 relative">
                {!webglSupported && (
                  <div className="mb-2 px-3 py-1.5 rounded-lg bg-amber-950/90 border border-amber-500/40 text-amber-200 text-[11px] text-center">
                    تم تفعيل العرض ثنائي الأبعاد التفاعلي تلقائياً لعدم توفر WebGL على هذا الجهاز.
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={500}
                  onClick={handleCanvasClick2D}
                  className="w-full h-auto block rounded-lg cursor-pointer"
                />
                <div className="absolute top-4 left-4 flex gap-1.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setViewScale((s) => Math.min(2.2, +(s + 0.2).toFixed(1)))}
                    className="h-7 w-7 bg-slate-900/80 border-slate-700 text-slate-200 hover:bg-slate-800"
                    title="تكبير"
                    aria-label="تكبير العرض"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setViewScale((s) => Math.max(0.6, +(s - 0.2).toFixed(1)))}
                    className="h-7 w-7 bg-slate-900/80 border-slate-700 text-slate-200 hover:bg-slate-800"
                    title="تصغير"
                    aria-label="تصغير العرض"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* CyberLab HUD — placed cleanly outside fixed-height viewport so it is visible on all devices without overlapping */}
          <CyberLabHUD
            title={`القياسات المدارية الفلكية • ${selectedBodyInfo?.nameAr || 'الشمس'}`}
            statusBadge={state.isPaused ? 'متوقف مؤقتاً' : `رصد مباشر (${state.timeScale}x)`}
            waveformColor="#f59e0b"
            waveformSpeed={state.isPaused ? 0 : Math.min(2.5, Math.max(0.5, state.timeScale / 12))}
            oscilloscopeWaveform={state.isPaused ? 'flat' : 'sine'}
            metrics={[
              {
                id: 'selected-body',
                label: 'الجرم المحدد',
                value: selectedBodyInfo?.nameAr || 'الشمس',
                color: 'text-amber-600 dark:text-amber-400',
              },
              {
                id: 'distance-au',
                label: 'متوسط البعد (a)',
                value: selectedBodyInfo && selectedBodyInfo.orbitalRadius > 0 ? selectedBodyInfo.orbitalRadius.toFixed(2) : '0',
                unit: 'AU',
                color: 'text-sky-600 dark:text-sky-400',
                progressPercent: selectedBodyInfo
                  ? Math.min(100, Math.round((selectedBodyInfo.orbitalRadius / MAX_ORBIT_AU) * 100))
                  : 0,
              },
              {
                id: 'orbital-period',
                label: 'الفترة المدارية (T)',
                value: selectedBodyInfo && selectedBodyInfo.orbitalPeriod > 0 ? selectedBodyInfo.orbitalPeriod.toFixed(0) : '—',
                unit: selectedBodyInfo && selectedBodyInfo.orbitalPeriod > 0 ? 'يوم' : undefined,
                color: 'text-emerald-600 dark:text-emerald-400',
              },
              {
                id: 'orbital-velocity',
                label: 'السرعة المدارية (v)',
                value:
                  selectedBodyInfo && selectedBodyInfo.orbitalVelocity > 0
                    ? selectedBodyInfo.orbitalVelocity.toFixed(2)
                    : '—',
                unit: selectedBodyInfo && selectedBodyInfo.orbitalVelocity > 0 ? 'km/s' : undefined,
                color: 'text-pink-600 dark:text-pink-400',
                progressPercent: selectedBodyInfo
                  ? Math.min(100, Math.round((selectedBodyInfo.orbitalVelocity / 50) * 100))
                  : 0,
              },
            ]}
          />

          {/* Controls Bar */}
          <Card className="bg-card border-border p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={togglePause}
                  className={`text-xs text-white ${!state.isPaused ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                >
                  {!state.isPaused ? <Pause className="w-4 h-4 ml-1.5" /> : <Play className="w-4 h-4 ml-1.5" />}
                  {!state.isPaused ? 'إيقاف مؤقت' : 'تشغيل المدارات'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleReset} className="border-border text-xs">
                  <RotateCcw className="w-3.5 h-3.5 ml-1" />
                  إعادة
                </Button>
              </div>

              <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-xs">
                <span className="text-xs text-muted-foreground font-mono shrink-0">السرعة:</span>
                <Slider
                  value={[state.timeScale]}
                  onValueChange={([v]) => setTimeScale(v)}
                  min={0.5}
                  max={60}
                  step={0.5}
                  className="flex-1"
                />
                <span className="text-xs font-mono text-primary font-semibold shrink-0">{state.timeScale}x</span>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.showOrbits}
                    onChange={toggleOrbits}
                    className="rounded border-border accent-primary"
                  />
                  المدارات
                </label>
                <label className="flex items-center gap-1.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.showLabels}
                    onChange={toggleLabels}
                    className="rounded border-border accent-primary"
                  />
                  الأسماء
                </label>
              </div>
            </div>
          </Card>

          {/* Gamified Challenge Engine */}
          <LabChallengeEngine
            challenges={solarChallenges}
            currentMetrics={{
              selectedBody: state.selectedBody || 'none',
              timeScale: state.timeScale,
              isPaused: state.isPaused,
            }}
          />

          {/* Comprehension Quiz Section */}
          <QuizSection
            questions={SOLAR_QUIZ_QUESTIONS}
            title="اختبر معلوماتك — النظام الشمسي وقوانين كبلر"
            roundSize={5}
          />
        </motion.div>

        {/* Side Panel: Planets & Kepler Laws & CoPilot */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="w-full lg:w-96 space-y-4"
        >
          {/* AI Lab CoPilot */}
          <LiveAILabCoPilot
            experimentName="النظام الشمسي والميكانيكا الفلكية"
            currentMetrics={{
              selectedPlanet: selectedBodyInfo?.nameAr || 'الشمس',
              orbitalRadiusAU: selectedBodyInfo?.orbitalRadius,
              orbitalPeriodDays: selectedBodyInfo?.orbitalPeriod,
              orbitalVelocityKms: selectedBodyInfo?.orbitalVelocity,
              temperatureK: selectedBodyInfo?.surfaceTemperature,
            }}
            hint={
              selectedBodyInfo
                ? `${selectedBodyInfo.nameAr}: يبعد ${selectedBodyInfo.orbitalRadius?.toFixed(2)} وحدة فلكية عن الشمس ويستغرق ${selectedBodyInfo.orbitalPeriod?.toFixed(0)} يوماً ليكمل دورة واحدة وفق قانون كبلر الثالث T² ∝ a³.`
                : 'انقر على أي كوكب لعرض خصائصه الفيزيائية والمدارية ومقارنتها بالأرض.'
            }
          />

          <Tabs defaultValue="planets" className="w-full">
            <TabsList className="w-full grid grid-cols-2 bg-muted border border-border">
              <TabsTrigger value="planets" className="text-xs">كواكب المجموعة</TabsTrigger>
              <TabsTrigger value="laws" className="text-xs">قوانين كبلر</TabsTrigger>
            </TabsList>

            <TabsContent value="planets">
              <Card className="p-4 bg-card border-border space-y-3">
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {planets.map((planet) => (
                    <div
                      key={planet.id}
                      onClick={() => handleSelectPlanet(planet.id)}
                      className={`p-2 rounded-xl cursor-pointer transition-all flex items-center justify-between border ${
                        state.selectedBody === planet.id
                          ? 'bg-primary/15 border-primary text-primary'
                          : 'bg-muted/50 border-border hover:bg-muted text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border border-border shrink-0"
                          style={{ backgroundColor: PLANET_COLORS[planet.name] || PLANET_COLORS[planet.nameAr] }}
                        />
                        <span className="font-bold text-xs">{planet.nameAr}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {planet.orbitalRadius?.toFixed(2)} AU
                      </span>
                    </div>
                  ))}
                </div>

                {/* Selected Planet Details */}
                <AnimatePresence>
                  {selectedBodyInfo && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="p-3 rounded-xl bg-muted/50 border border-border space-y-1.5 text-xs"
                    >
                      <div className="flex justify-between items-center border-b border-border pb-1">
                        <span className="font-bold text-amber-600 dark:text-amber-300 text-sm">{selectedBodyInfo.nameAr}</span>
                        <Badge variant="outline" className="text-[10px] border-border">
                          {selectedBodyInfo.name}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">📏 نصف القطر: {selectedBodyInfo.radius?.toLocaleString()} km</p>
                      <p className="text-muted-foreground">⚖️ الكتلة: {selectedBodyInfo.mass?.toExponential(2)} kg</p>
                      {selectedBodyInfo.orbitalRadius > 0 && (
                        <>
                          <p className="text-muted-foreground">📍 متوسط البعد (a): {selectedBodyInfo.orbitalRadius.toFixed(3)} AU</p>
                          <p className="text-muted-foreground">
                            🧭 الحضيض / الأوج: {(selectedBodyInfo.orbitalRadius * (1 - selectedBodyInfo.eccentricity)).toFixed(3)} / {(selectedBodyInfo.orbitalRadius * (1 + selectedBodyInfo.eccentricity)).toFixed(3)} AU
                          </p>
                          <p className="text-muted-foreground">🔄 الفترة المدارية: {selectedBodyInfo.orbitalPeriod.toFixed(1)} يوم ({(selectedBodyInfo.orbitalPeriod / 365.25).toFixed(2)} سنة)</p>
                          <p className="text-muted-foreground">🌀 السرعة المدارية المتوسطة: {selectedBodyInfo.orbitalVelocity.toFixed(2)} km/s</p>
                          <p className="text-muted-foreground">📐 الاختلاف المركزي (e): {selectedBodyInfo.eccentricity.toFixed(4)} • الميل المداري: {selectedBodyInfo.inclination}°</p>
                        </>
                      )}
                      <p className="text-muted-foreground">🌙 عدد الأقمار المعروفة: {selectedBodyInfo.moons} • الميل المحوري: {selectedBodyInfo.axialTilt}°</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </TabsContent>

            <TabsContent value="laws">
              <Card className="p-4 bg-card border-border space-y-3 text-xs leading-relaxed text-muted-foreground">
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border space-y-1">
                  <h4 className="font-bold text-sky-600 dark:text-sky-400">1. قانون كبلر الأول (المدارات الإهليلجية)</h4>
                  <p>تدور الكواكب حول الشمس في مدارات إهليلجية تقع الشمس في إحدى بؤرتيها، وتُعطى مسافتا الحضيض والأوج بـ r_p = a(1−e) و r_a = a(1+e).</p>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border space-y-1">
                  <h4 className="font-bold text-emerald-600 dark:text-emerald-400">2. قانون كبلر الثاني (المساحات المتساوية)</h4>
                  <p>الخط الواصل بين الكوكب والشمس يمسح مساحات متساوية في أزمنة متساوية (dA/dt = ثابت)، فتزداد سرعة الكوكب عند الحضيض وتقل عند الأوج.</p>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border space-y-1">
                  <h4 className="font-bold text-purple-600 dark:text-purple-400">3. قانون كبلر الثالث (القانون التوافقي)</h4>
                  <p>مربع الفترة المدارية يتناسب طردياً مع مكعب نصف المحور الأكبر:</p>
                  <p className="font-mono text-foreground" dir="ltr">T² = (4π²/GM)·a³  ⇒  T² ≈ a³ (سنوات / AU)</p>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/50 border border-border space-y-1">
                  <h4 className="font-bold text-amber-600 dark:text-amber-400">4. معادلة فيس-فيفا (Vis-Viva)</h4>
                  <p className="font-mono text-foreground" dir="ltr">v = √(GM · (2/r − 1/a))</p>
                  <p>تحدد السرعة المدارية اللحظية للكوكب عند أي مسافة r من الشمس.</p>
                </div>
                <p className="text-[11px] text-muted-foreground border-t border-border pt-2">
                  ملاحظة تعليمية: أبعاد المدارات وأحجام الكواكب في المشهد البصري مضبوطة بمقياس تقريبي/لوغاريتمي لتسهيل المشاهدة، بينما القيم الرقمية والقوانين المعروضة دقيقة فلكياً.
                </p>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
};

export default SolarSystemSimulation;