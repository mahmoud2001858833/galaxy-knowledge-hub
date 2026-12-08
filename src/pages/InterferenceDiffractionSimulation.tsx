import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw, Aperture, CircleDot, Waves, Eye, Layers } from 'lucide-react';
import { InfoSection, QuizSection } from '@/components/simulations';
import InterferenceDiffraction3DScene, { wavelengthToRGB } from '@/components/optics/InterferenceDiffraction3DScene';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';
import { labSound } from '@/utils/labAudio';

const INITIAL_WAVELENGTH = 550;
const INITIAL_SLIT_DISTANCE = 50;
const INITIAL_SLIT_WIDTH = 10;
const INITIAL_LENS_RADIUS = 1.5;

const AdaptiveOpticalCanvas: React.FC<{
  mode: 'double-slit' | 'single-slit' | 'newton-rings';
  wavelength: number;
  slitDistance: number;
  slitWidth: number;
  lensRadius: number;
  isPlaying: boolean;
}> = ({ mode, wavelength, slitDistance, slitWidth, lensRadius, isPlaying }) => {
  const { quality, settings } = useSimQuality();
  const colorHex = wavelengthToRGB(wavelength).hex;

  return (
    <Canvas
      dpr={[1, settings.dpr]}
      camera={{ position: [0, 2.5, 7.5], fov: 45 }}
      gl={{ antialias: quality !== 'low' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={1.2} />
      <directionalLight position={[-10, 5, -5]} intensity={0.5} color={colorHex} />
      <InterferenceDiffraction3DScene
        mode={mode}
        wavelength={wavelength}
        slitDistance={slitDistance}
        slitWidth={slitWidth}
        lensRadius={lensRadius}
        isPlaying={isPlaying}
      />
      <OrbitControls enablePan={true} enableZoom={true} minDistance={3} maxDistance={15} />
    </Canvas>
  );
};

const InterferenceDiffractionSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [activeTab, setActiveTab] = useState<'double-slit' | 'single-slit' | 'newton-rings'>('double-slit');
  const [wavelength, setWavelength] = useState(INITIAL_WAVELENGTH);
  const [slitDistance, setSlitDistance] = useState(INITIAL_SLIT_DISTANCE);
  const [slitWidth, setSlitWidth] = useState(INITIAL_SLIT_WIDTH);
  const [lensRadius, setLensRadius] = useState(INITIAL_LENS_RADIUS);
  const timeRef = useRef(0);

  // Keep latest state in a ref so LabChallengeEngine checkSuccess() always reads live values
  const stateRef = useRef({
    activeTab,
    wavelength,
    slitDistance,
    slitWidth,
    lensRadius,
    isPlaying,
  });

  stateRef.current = {
    activeTab,
    wavelength,
    slitDistance,
    slitWidth,
    lensRadius,
    isPlaying,
  };

  const waveChallenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'red_fringes',
        title: 'توسيع الهدب بطول موجي أحمر',
        description:
          'اضبط الطول الموجي لليزر إلى نطاق الضوء الأحمر (λ ≥ 650 نانومتر) لملاحظة تباعد الهدب واثبت 3 ثوانٍ.',
        targetDescription: 'الطول الموجي λ ≥ 650 نانومتر + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () => stateRef.current.wavelength >= 650 && stateRef.current.isPlaying,
      },
      {
        id: 'dense_fringes',
        title: 'تضييق الفواصل الهدبية',
        description:
          'في الشق المزدوج، زد المسافة بين الشقين إلى d ≥ 75 ميكرومتر لتقريب الهدب ومضاعفة عددها واثبت 3 ثوانٍ.',
        targetDescription: 'وضع الشق المزدوج + المسافة d ≥ 75 ميكرومتر + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          stateRef.current.activeTab === 'double-slit' &&
          stateRef.current.slitDistance >= 75 &&
          stateRef.current.isPlaying,
      },
      {
        id: 'violet_newton',
        title: 'انكماش حلقات نيوتن البنفسجية',
        description:
          'انتقل لنمط حلقات نيوتن واختر ضوءاً بنفسجياً فائق الطاقة (λ ≤ 430 نانومتر) لمشاهدة انكماش أنصاف أقطار الحلقات.',
        targetDescription: 'وضع حلقات نيوتن + الطول الموجي λ ≤ 430 نانومتر + تشغيل المحاكاة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        points: 100,
        checkSuccess: () =>
          stateRef.current.activeTab === 'newton-rings' &&
          stateRef.current.wavelength <= 430 &&
          stateRef.current.isPlaying,
      },
    ],
    []
  );

  const wavelengthToColor = (wl: number): string => wavelengthToRGB(wl).hex;

  const drawDoubleSlit = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const t = timeRef.current;
      const { r: cr, g: cg, b: cb, hex: color } = wavelengthToRGB(wavelength);
      const cy = h / 2;
      const barrierX = w * 0.35;
      const screenX = w * 0.85;
      const d = slitDistance;

      const sourceX = 30;
      for (let r = 0; r < 15; r++) {
        const radius = (t * 100 + r * 30) % 400;
        if (radius < 5) continue;
        ctx.beginPath();
        ctx.arc(sourceX, cy, radius, -0.4, 0.4);
        ctx.strokeStyle = `${color}${Math.max(0, Math.floor(30 - radius * 0.08))
          .toString(16)
          .padStart(2, '0')}`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = '#475569';
      ctx.fillRect(barrierX - 4, 0, 8, cy - d / 2 - slitWidth / 2);
      ctx.fillRect(barrierX - 4, cy - d / 2 + slitWidth / 2, 8, d - slitWidth);
      ctx.fillRect(barrierX - 4, cy + d / 2 + slitWidth / 2, 8, h - cy - d / 2 - slitWidth / 2);

      const slit1Y = cy - d / 2;
      const slit2Y = cy + d / 2;

      for (let r = 0; r < 20; r++) {
        const radius = (t * 80 + r * 25) % 500;
        if (radius < 5) continue;
        const alpha = Math.max(0, 25 - radius * 0.05);
        const alphaHex = Math.floor(alpha).toString(16).padStart(2, '0');

        ctx.beginPath();
        ctx.arc(barrierX + 4, slit1Y, radius, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = `${color}${alphaHex}`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(barrierX + 4, slit2Y, radius, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = `${color}${alphaHex}`;
        ctx.stroke();
      }

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(screenX - 3, 0, 6, h);

      const lambda = wavelength / 1000;
      for (let y = 0; y < h; y++) {
        const dy = y - cy;
        const r1 = Math.sqrt((screenX - barrierX) ** 2 + (dy + d / 2) ** 2);
        const r2 = Math.sqrt((screenX - barrierX) ** 2 + (dy - d / 2) ** 2);
        const pathDiff = r2 - r1;
        const phase = (pathDiff / (lambda * 50)) * Math.PI * 2;
        const intensity = Math.cos(phase / 2) ** 2;

        const beta = (Math.PI * slitWidth * dy) / (lambda * 50 * (screenX - barrierX));
        const envelope = beta === 0 ? 1 : (Math.sin(beta) / beta) ** 2;

        const finalI = intensity * envelope;
        ctx.fillStyle = `rgb(${Math.floor(finalI * cr * 255)}, ${Math.floor(
          finalI * cg * 255
        )}, ${Math.floor(finalI * cb * 255)})`;
        ctx.fillRect(screenX + 8, y, 25, 1);
      }

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('المصدر', sourceX, 25);
      ctx.fillText('الحاجز', barrierX, 25);
      ctx.fillText('الشاشة', screenX + 15, 25);

      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Δy = λL/d', w / 2, h - 20);
    },
    [wavelength, slitDistance, slitWidth]
  );

  const drawSingleSlit = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const t = timeRef.current;
      const { r: cr, g: cg, b: cb, hex: color } = wavelengthToRGB(wavelength);
      const cy = h / 2;
      const barrierX = w * 0.4;
      const screenX = w * 0.85;
      const a = slitWidth * 2;

      for (let i = 0; i < 10; i++) {
        const x = (t * 80 + i * 40) % (barrierX - 20);
        ctx.strokeStyle = `${color}40`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, cy - 100);
        ctx.lineTo(x, cy + 100);
        ctx.stroke();
      }

      ctx.fillStyle = '#475569';
      ctx.fillRect(barrierX - 4, 0, 8, cy - a / 2);
      ctx.fillRect(barrierX - 4, cy + a / 2, 8, h - cy - a / 2);

      for (let r = 0; r < 15; r++) {
        const radius = (t * 60 + r * 30) % 400;
        if (radius < 5) continue;
        ctx.beginPath();
        ctx.arc(barrierX + 4, cy, radius, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = `${color}${Math.max(0, Math.floor(25 - radius * 0.06))
          .toString(16)
          .padStart(2, '0')}`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(screenX - 3, 0, 6, h);

      const lambda = wavelength / 1000;
      for (let y = 0; y < h; y++) {
        const dy = y - cy;
        const beta = (Math.PI * a * dy) / (lambda * 50 * (screenX - barrierX));
        const intensity = beta === 0 ? 1 : (Math.sin(beta) / beta) ** 2;
        ctx.fillStyle = `rgb(${Math.floor(intensity * cr * 255)}, ${Math.floor(
          intensity * cg * 255
        )}, ${Math.floor(intensity * cb * 255)})`;
        ctx.fillRect(screenX + 8, y, 25, 1);
      }

      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('a sinθ = mλ (الحد الأدنى)', w / 2, h - 20);
    },
    [wavelength, slitWidth]
  );

  const drawNewtonRings = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const color = wavelengthToColor(wavelength);
      const lambda = wavelength;
      const scaleR = lensRadius / 1.5;

      const maxR = Math.min(w, h) / 2 - 40;
      for (let r = 1; r < 50; r++) {
        const ringR = Math.sqrt(r * lambda * 0.3 * scaleR);
        if (ringR > maxR) break;

        const intensity = (1 + Math.cos(r * Math.PI)) / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = intensity > 0.5 ? color : '#0f172a';
        ctx.lineWidth = Math.max(1, lambda * 0.01);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`rₙ = √(nλR)  |  R = ${lensRadius.toFixed(1)} m`, cx, h - 20);
    },
    [wavelength, lensRadius]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const animate = () => {
      if (isPlaying) timeRef.current += 0.016;
      const w = canvas.width;
      const h = canvas.height;
      if (activeTab === 'double-slit') drawDoubleSlit(ctx, w, h);
      else if (activeTab === 'single-slit') drawSingleSlit(ctx, w, h);
      else drawNewtonRings(ctx, w, h);
      animRef.current = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animRef.current);
  }, [viewMode, activeTab, isPlaying, drawDoubleSlit, drawSingleSlit, drawNewtonRings]);

  // Derived optical measurements
  const L_screen = 1.0; // 1 meter screen distance
  const fringeSpacingMm = +(((wavelength * 1e-9 * L_screen) / (slitDistance * 1e-6)) * 1000).toFixed(2);
  const singleSlitWidthMm = +(((2 * wavelength * 1e-9 * L_screen) / (slitWidth * 1e-6)) * 1000).toFixed(2);
  const newtonRing1Mm = +(Math.sqrt(1 * wavelength * 1e-9 * lensRadius) * 1000).toFixed(2);

  const handleReset = () => {
    setWavelength(INITIAL_WAVELENGTH);
    setSlitDistance(INITIAL_SLIT_DISTANCE);
    setSlitWidth(INITIAL_SLIT_WIDTH);
    setLensRadius(INITIAL_LENS_RADIUS);
    setIsPlaying(true);
    timeRef.current = 0;
  };

  const formulas = [
    { name: 'تجربة يونج', formula: 'Δy = λL/d', description: 'المسافة بين هدبين متتاليين على الشاشة' },
    { name: 'حيود الشق الأحادي', formula: 'a sinθ = mλ', description: 'شرط التداخل الهدام (الحد الأدنى) في الشق الأحادي' },
    {
      name: 'حلقات نيوتن (مظلمة / مضيئة)',
      formula: 'rₙ = √(nλR)  |  rₙ(مضيئة) = √((n - ½)λR)',
      description: 'نصف قطر الحلقة المظلمة رقم n (مع المركز المظلم بتغير طور π)، بينما الحلقة المضيئة √((n - ½)λR)',
    },
    { name: 'شرط التداخل البناء', formula: 'Δ = mλ (m = 0,1,2,...)', description: 'يحدث تداخل بنّاء عند فرق مسير يساوي عدداً صحيحاً من الأطوال الموجية' },
  ];

  const quizQuestions = [
    { question: 'في تجربة الشق المزدوج، ماذا يحدث عند زيادة المسافة بين الشقين؟', options: ['تقل المسافة بين الهدب', 'تزداد المسافة بين الهدب', 'لا تتغير', 'يختفي النمط'], correctIndex: 0, explanation: 'حسب Δy = λL/d، زيادة d (المسافة بين الشقين) تقلل المسافة بين الهدب وتجعلها أكثر تقارباً.' },
    { question: 'ما شرط الحد الأدنى في حيود الشق الواحد؟', options: ['a sinθ = mλ', 'a sinθ = (m+½)λ', 'd sinθ = mλ', 'θ = 0'], correctIndex: 0, explanation: 'الحد الأدنى (التداخل الهدام) في الشق الواحد يحدث عندما a sinθ = mλ حيث m عدد صحيح غير صفري.' },
    { question: 'لماذا تكون البقعة المركزية في حلقات نيوتن مظلمة؟', options: ['بسبب تغير الطور عند الانعكاس بمقدار π', 'بسبب الامتصاص', 'بسبب التشتت', 'بسبب الانكسار'], correctIndex: 0, explanation: 'عند الانعكاس من وسط أكثف ضوئياً، يحدث تغير في الطور بمقدار 180° (π) مما يسبب تداخلاً هداماً في المركز.' },
    { question: 'ما الذي يثبت أن الضوء موجة كهرومغناطيسية؟', options: ['ظاهرة التداخل والحيود', 'انتقاله في خط مستقيم', 'سرعته العالية', 'قدرته على التسخين'], correctIndex: 0, explanation: 'التداخل والحيود لا يمكن تفسيرهما إلا بالنموذج الموجي للضوء، وهما الدليل القاطع على طبيعته الموجية.' },
    { question: 'ماذا يحدث لنمط الحيود عند تقليل عرض الشق؟', options: ['يتسع النمط وينتشر أكثر', 'يضيق النمط', 'يختفي', 'لا يتغير'], correctIndex: 0, explanation: 'كلما قل عرض الشق ازداد اتساع نمط الحيود، لأن زاوية الحيود sinθ = λ/a تتناسب عكسياً مع عرض الشق.' },
    { question: 'في تجربة الشق المزدوج ليونج، ماذا يحدث للمسافة بين الهدب المضيئة عند استبدال الضوء البنفسجي بضوء أحمر؟', options: ['تقل المسافة بين الهدب', 'تزداد المسافة بين الهدب', 'تبقى المسافة ثابتة', 'تختفي الهدب المركزية'], correctIndex: 1, explanation: 'لأن الطول الموجي للضوء الأحمر أكبر من الطول الموجي للضوء البنفسجي، ومن العلاقة Δy = λL/d فإن زيادة λ تزيد المسافة بين الهدب.' },
    { question: 'عند زيادة المسافة (L) بين حاجز الشقين والشاشة في تجربة الشق المزدوج مع ثبات بقية العوامل، فإن المسافة بين الهدب المتتالية:', options: ['تقل إلى النصف', 'تبقى ثابتة لا تتغير', 'تزداد طردياً مع L', 'تتلاشى تدريجياً'], correctIndex: 2, explanation: 'تتناسب المسافة بين الهدب طردياً مع بعد الشاشة L وفق العلاقة Δy = λL/d.' },
    { question: 'متى يحدث التداخل البناء بين موجتين ضوئيتين متشاكهتين تصلان إلى نقطة على الشاشة؟', options: ['عندما يكون فرق المسير عدداً صحيحاً من الأطوال الموجية (mλ)', 'عندما يكون فرق المسير نصف طول موجي فقط', 'عندما يكون فرق المسير عدداً فردياً من أنصاف الأطوال الموجية', 'عندما يختلف تردد الموجتين'], correctIndex: 0, explanation: 'التداخل البناء يحدث عندما تلتقي قمة مع قمة أو قاع مع قاع، أي عندما يكون فرق المسير Δ = mλ حيث m = 0, 1, 2, ...' },
    { question: 'ما شرط حدوث التداخل الهدام بين موجتين ضوئيتين متشاكهتين؟', options: ['فرق المسير يساوي mλ', 'فرق المسير يساوي صفراً', 'فرق الطور يساوي 2π', 'فرق المسير يساوي (m + ½)λ'], correctIndex: 3, explanation: 'يحدث التداخل الهدام عندما تلتقي قمة موجة مع قاع الأخرى، وذلك عند فرق مسير يساوي عدداً فردياً من أنصاف الأطوال الموجية (m + ½)λ.' },
    { question: 'لماذا يُشترط استخدام مصدر ضوئي متشاكه (مثل الليزر) للحصول على نمط تداخل مستقر وواضح؟', options: ['لأن موجاته متساوية التردد وذات فرق طور ثابت', 'لأن سرعته أكبر من سرعة الضوء العادي', 'لأنه لا يخضع لظاهرة الحيود', 'لأن طوله الموجي يساوي صفراً'], correctIndex: 0, explanation: 'التشاكه يعني ثبات فرق الطور وتساوي التردد بين الموجات المتداخلة، مما يجعل مواقع الهدب المضيئة والمظلمة ثابتة على الشاشة.' },
    { question: 'في نمط حيود الشق الواحد، كيف يُقارن عرض الهدب المضيء المركزي بعرض الهدب المضيئة الجانبية؟', options: ['يساوي نصف عرض الهدب الجانبي', 'يساوي عرض الهدب الجانبي تماماً', 'يعادل ضعف عرض الهدب الجانبي', 'يكون دائماً مظلماً'], correctIndex: 2, explanation: 'الهدب المركزي يمتد بين الحدين الأدنيين الأولين (m = ±1)، لذا يكون عرضه 2λL/a وهو ضعف عرض الهدب الجانبية (λL/a).' },
    { question: 'في تجربة حلقات نيوتن، ماذا يحدث لأنصاف أقطار الحلقات عند تقليل الطول الموجي للضوء المستخدم (مثلاً من الأحمر إلى البنفسجي)؟', options: ['تزداد أنصاف أقطار الحلقات', 'تنكمش الحلقات وتقل أنصاف أقطارها', 'تتحول البقعة المركزية إلى مضيئة', 'لا تتأثر أنصاف أقطار الحلقات'], correctIndex: 1, explanation: 'من العلاقة rₙ = √(nλR) يتناسب نصف قطر الحلقة طردياً مع الجذر التربيعي للطول الموجي، لذا يؤدي تقليل λ إلى انكماش الحلقات.' },
    { question: 'كيف تتغير المسافة الفاصلة بين حلقات نيوتن المتتالية كلما ابتعدنا عن المركز نحو الخارج؟', options: ['تزداد وتصبح الحلقات أكثر تباعداً', 'تبقى متساوية تماماً في جميع الاتجاهات', 'تقل وتتقارب الحلقات من بعضها', 'تتضاعف عند كل حلقة'], correctIndex: 2, explanation: 'بما أن نصف قطر الحلقة يتناسب مع √n، فإن الفرق بين الجذور المتتالية يقل مع زيادة رتبة الحلقة، فتتقارب الحلقات كلما ابتعدنا عن المركز.' },
    { question: 'في تجربة حلقات نيوتن، إذا استُخدمت عدسة ذات نصف قطر تقوس (R) أكبر، فماذا يحدث لأنصاف أقطار الحلقات؟', options: ['تزداد أنصاف أقطار الحلقات', 'تقل أنصاف أقطار الحلقات', 'لا تتغير أنصاف أقطار الحلقات', 'تختفي الحلقات المظلمة فقط'], correctIndex: 0, explanation: 'وفق العلاقة rₙ = √(nλR)، يزداد نصف قطر كل حلقة بزيادة نصف قطر تقوس العدسة R.' },
    { question: 'ماذا يُشاهد في مركز الشاشة عند استخدام ضوء أبيض بدلاً من ضوء أحادي اللون في تجربة الشق المزدوج؟', options: ['هدب مركزي مظلم بالكامل', 'هدب مركزي أبيض تحيط به هدب ملونة', 'هدب مركزي أحمر فقط', 'لا يظهر أي تداخل على الشاشة'], correctIndex: 1, explanation: 'عند المركز يكون فرق المسير صفراً لجميع الأطوال الموجية، فتتداخل جميع الألوان تداخلاً بناءً لتعطي هدباً مركزياً أبيض، بينما تتفرق الألوان في الهدب الجانبية لاختلاف أطوالها الموجية.' },
  ];

  const spectrumGradient = 'linear-gradient(to right, #7c3aed, #3b82f6, #22c55e, #eab308, #f97316, #ef4444)';

  const hudMetrics =
    activeTab === 'double-slit'
      ? [
          { id: 'wavelength', label: 'الطول الموجي λ', value: wavelength, unit: 'nm', status: 'optimal' },
          { id: 'fringe-spacing', label: 'فاصل الهدب Δy', value: fringeSpacingMm, unit: 'mm', status: 'optimal' },
          { id: 'slit-distance', label: 'المسافة بين الشقين d', value: slitDistance, unit: 'μm', status: 'normal' },
          { id: 'slit-width', label: 'عرض الشق a', value: slitWidth, unit: 'μm', status: 'normal' },
        ]
      : activeTab === 'single-slit'
      ? [
          { id: 'wavelength', label: 'الطول الموجي λ', value: wavelength, unit: 'nm', status: 'optimal' },
          { id: 'central-width', label: 'عرض الهدب المركزي', value: singleSlitWidthMm, unit: 'mm', status: 'optimal' },
          { id: 'slit-width', label: 'عرض الشق a', value: slitWidth, unit: 'μm', status: 'normal' },
        ]
      : [
          { id: 'wavelength', label: 'الطول الموجي λ', value: wavelength, unit: 'nm', status: 'optimal' },
          { id: 'newton-r1', label: 'نصف قطر الحلقة المظلمة الأولى', value: newtonRing1Mm, unit: 'mm', status: 'optimal' },
          { id: 'lens-radius', label: 'نصف قطر تقوس العدسة R', value: lensRadius.toFixed(1), unit: 'm', status: 'normal' },
          { id: 'central-phase', label: 'الطور المركزي', value: 'Δφ = π (هدام)', status: 'normal' },
        ];

  const canvas2DView = (
    <div data-preserve-dark className="p-3 sm:p-4 bg-slate-950">
      <canvas
        ref={canvasRef}
        width={700}
        height={420}
        className="w-full h-auto rounded-lg block"
        style={{ maxHeight: '420px' }}
      />
    </div>
  );

  return (
    <SimulationLayout
      title="التداخل والحيود الضوئي ثلاثي الأبعاد"
      titleGradient="from-brand-from to-brand-to"
      backgroundGradient="from-background via-background to-background"
    >
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as 'double-slit' | 'single-slit' | 'newton-rings');
          labSound.playLaserPulse(400);
        }}
        className="w-full"
        dir="rtl"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <TabsList className="grid grid-cols-1 sm:grid-cols-3 w-full md:w-auto h-auto bg-muted border border-border p-1 gap-1 rounded-xl">
            <TabsTrigger value="double-slit" className="text-xs py-2 px-3 gap-1.5 min-h-[36px]">
              <Aperture className="w-3.5 h-3.5 shrink-0" />
              <span>الشق المزدوج (يونج)</span>
            </TabsTrigger>
            <TabsTrigger value="single-slit" className="text-xs py-2 px-3 gap-1.5 min-h-[36px]">
              <CircleDot className="w-3.5 h-3.5 shrink-0" />
              <span>الشق الأحادي (فرانهوفر)</span>
            </TabsTrigger>
            <TabsTrigger value="newton-rings" className="text-xs py-2 px-3 gap-1.5 min-h-[36px]">
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span>حلقات نيوتن</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
              className="h-9 text-xs flex items-center gap-1.5"
            >
              {viewMode === '3d' ? <Eye className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
              <span>{viewMode === '3d' ? 'التبديل إلى العرض ثنائي الأبعاد 2D' : 'التبديل إلى المنضدة البصرية 3D'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'إيقاف المحاكاة' : 'تشغيل المحاكاة'}
              title={isPlaying ? 'إيقاف المحاكاة' : 'تشغيل المحاكاة'}
              className="h-9 px-3 text-xs flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              aria-label="إعادة ضبط المحاكاة"
              title="إعادة ضبط المحاكاة"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Viewport Box */}
        <div
          data-preserve-dark
          className="bg-slate-950 rounded-2xl overflow-hidden border border-border shadow-lg relative"
        >
          {viewMode === '3d' ? (
            <div className="h-[360px] sm:h-[440px] relative">
              <SimQualityGate fallback={canvas2DView}>
                <AdaptiveOpticalCanvas
                  mode={activeTab}
                  wavelength={wavelength}
                  slitDistance={slitDistance}
                  slitWidth={slitWidth}
                  lensRadius={lensRadius}
                  isPlaying={isPlaying}
                />
              </SimQualityGate>
            </div>
          ) : (
            canvas2DView
          )}
        </div>

        {/* Dedicated HUD Bar below viewport so it never covers the 3D scene on mobile */}
        <div className="mt-4">
          <CyberLabHUD
            title="مؤشرات القياس البصري المباشر"
            statusBadge={isPlaying ? 'نشط' : 'متوقف'}
            metrics={hudMetrics}
            waveformData={[
              (fringeSpacingMm * 10) % 35,
              (wavelength / 20) % 30,
              slitDistance % 25,
              20,
            ]}
          />
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="bg-card rounded-xl p-4 border border-border">
            <div className="flex justify-between text-xs text-foreground font-semibold mb-2">
              <span>الطول الموجي (λ)</span>
              <span className="font-mono font-bold" style={{ color: wavelengthToColor(wavelength) }}>
                {wavelength} nm
              </span>
            </div>
            <div className="h-2 rounded-full mb-3" style={{ background: spectrumGradient }} />
            <Slider
              min={380}
              max={750}
              step={5}
              value={[wavelength]}
              onValueChange={([v]) => setWavelength(v)}
            />
          </div>

          {activeTab === 'double-slit' && (
            <div className="bg-card rounded-xl p-4 border border-border">
              <div className="flex justify-between text-xs text-foreground font-semibold mb-2">
                <span>المسافة بين الشقين (d)</span>
                <span className="font-mono font-bold text-primary">{slitDistance} μm</span>
              </div>
              <Slider
                min={20}
                max={100}
                step={5}
                value={[slitDistance]}
                onValueChange={([v]) => setSlitDistance(v)}
              />
            </div>
          )}

          {(activeTab === 'double-slit' || activeTab === 'single-slit') && (
            <div className="bg-card rounded-xl p-4 border border-border">
              <div className="flex justify-between text-xs text-foreground font-semibold mb-2">
                <span>عرض الشق (a)</span>
                <span className="font-mono font-bold text-primary">{slitWidth} μm</span>
              </div>
              <Slider
                min={3}
                max={30}
                step={1}
                value={[slitWidth]}
                onValueChange={([v]) => setSlitWidth(v)}
              />
            </div>
          )}

          {activeTab === 'newton-rings' && (
            <div className="bg-card rounded-xl p-4 border border-border">
              <div className="flex justify-between text-xs text-foreground font-semibold mb-2">
                <span>نصف قطر تقوس العدسة (R)</span>
                <span className="font-mono font-bold text-primary">{lensRadius.toFixed(1)} m</span>
              </div>
              <Slider
                min={0.5}
                max={3.0}
                step={0.1}
                value={[lensRadius]}
                onValueChange={([v]) => setLensRadius(v)}
              />
            </div>
          )}
        </div>
      </Tabs>

      {/* Gamified Challenge Engine */}
      <div className="mt-6">
        <LabChallengeEngine
          challenges={waveChallenges}
          currentMetrics={{
            mode: activeTab,
            wavelength,
            slitDistance,
            slitWidth,
            lensRadius,
            fringeSpacingMm,
          }}
        />
      </div>

      {/* Live AI Lab CoPilot */}
      <div className="mt-4">
        <LiveAILabCoPilot
          experimentName="التداخل والحيود الضوئي"
          currentMetrics={{
            mode: activeTab,
            wavelength: `${wavelength} nm`,
            ...(activeTab === 'double-slit'
              ? { slitDistance: `${slitDistance} μm`, fringeSpacingMm: `${fringeSpacingMm} mm` }
              : {}),
            ...(activeTab !== 'newton-rings' ? { slitWidth: `${slitWidth} μm` } : {}),
            ...(activeTab === 'newton-rings'
              ? { lensRadius: `${lensRadius.toFixed(1)} m`, newtonRing1Mm: `${newtonRing1Mm} mm` }
              : {}),
          }}
          hint={
            activeTab === 'double-slit'
              ? `المسافة بين الهدب Δy = λL/d. بزيادة الطول الموجي لليزر (${wavelength} nm)، تتسع المسافة بين خطوط التداخل على الشاشة.`
              : activeTab === 'single-slit'
              ? 'اتساع الهدب المركزي يعادل ضعف الهدب الجانبية، وكلما ضاق الشق انتشر نمط الحيود على زاوية أوسع.'
              : `المركز مظلم دائماً بسبب تغير الطور بمقدار π عند الانعكاس، ونصف قطر الحلقة المظلمة الأولى عند R = ${lensRadius.toFixed(1)} m هو ${newtonRing1Mm} mm.`
          }
        />
      </div>

      {/* Scientific Background & Quiz */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <InfoSection
          formulas={formulas}
          explanation="التداخل والحيود ظاهرتان تثبتان الطبيعة الموجية للضوء. التداخل ينتج من تراكب موجتين أو أكثر متشاكهتين، بينما الحيود ينتج من انحناء الموجات الكهرومغناطيسية حول الحواف والفتحات الضيقة."
          facts={[
            'تجربة توماس يونج (1801) للشق المزدوج حسمت الجدل التاريخي وأثبتت طبيعة الضوء الموجية',
            'ألوان فقاعات الصابون وأجنحة الفراشات المورفو ناتجة عن تداخل الأغشية الرقيقة دون أي صبغات',
            'حيود الأشعة السينية مكن روزاليند فرانكلين وواطسون وكريك من اكتشاف اللولب المزدوج لـ DNA',
            'تقنية الهولوغرام والتصوير التجسيمي ثلاثي الأبعاد تعتمد كلياً على تداخل حزمتي ليزر متشاكهتين',
          ]}
        />
        <QuizSection questions={quizQuestions} />
      </div>
    </SimulationLayout>
  );
};

export default InterferenceDiffractionSimulation;
