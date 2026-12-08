import { Suspense, lazy, useMemo, useState } from 'react';
import { Flame, Play, Pause, RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  LineChart,
  Line as RLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  SimCanvas,
  SimCanvasFallback,
  SimHUD,
  SimLessonShell,
  SimNotebook,
  SimQualityGate,
  SimQuiz,
  SimViewButtons,
  useSimNotebook,
} from '@/components/sim3d';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine, { Challenge } from '@/components/simulations/LabChallengeEngine';
import type { SimQuizQuestion, SimView } from '@/components/sim3d';
import {
  MATERIALS,
  ThermoMode,
  GasProcess,
  computeThermo,
  processCurve,
  speedDistribution,
  efficiencySweep,
  thicknessSweep,
} from '@/lib/sim-physics/thermo';

const ThermoScene3D = lazy(() =>
  import('@/components/simulations3d/thermo/ThermoScene3D').then((m) => ({ default: m.ThermoScene3D }))
);

const QUIZ: SimQuizQuestion[] = [
  {
    question: 'عند ثبات الحجم وزيادة درجة الحرارة المطلقة للضعف، فإن ضغط الغاز المثالي:',
    options: ['ينصف', 'يتضاعف', 'لا يتغيّر', 'يصبح 4 أضعاف'],
    correctIndex: 1,
    explanation: 'من PV = nRT وبثبات V و n فإن P ∝ T.',
  },
  {
    question: 'الطاقة الحركية المتوسطة لجزيء غاز مثالي تتناسب مع:',
    options: ['الضغط', 'الحجم', 'درجة الحرارة المطلقة', 'الكتلة المولية'],
    correctIndex: 2,
    explanation: 'E_k = (3/2) k_B T — الحرارة مقياس مباشر للطاقة الحركية المتوسطة.',
  },
  {
    question: 'كفاءة محرك كارنو تُعطى بالعلاقة:',
    options: ['η = T_c / T_h', 'η = 1 − T_c / T_h', 'η = W / T_h', 'η = Q_c / Q_h'],
    correctIndex: 1,
    explanation: 'وهي الحد الأعلى النظري لأي محرك حراري يعمل بين الخزانين.',
  },
  {
    question: 'لماذا لا يمكن أن تصل كفاءة أي محرك حراري إلى 100%؟',
    options: [
      'بسبب الاحتكاك فقط',
      'لأن القانون الثاني يمنع تحويل كل الحرارة إلى شغل دون طرح حرارة',
      'لأن الوقود محدود',
      'لأن المحرك يسخن',
    ],
    correctIndex: 1,
    explanation: 'يتطلب ذلك T_c = 0 K وهو مستحيل عملياً (القانون الثالث والثاني معاً).',
  },
  {
    question: 'انتقال الحرارة بالتوصيل خلال جدار يتناسب عكسياً مع:',
    options: ['فرق الحرارة', 'المساحة', 'سماكة الجدار', 'الموصلية k'],
    correctIndex: 2,
    explanation: 'Q̇ = k·A·ΔT / d — مضاعفة السماكة تنصف معدّل التوصيل.',
  },
  {
    question: 'الإشعاع الحراري يتناسب مع:',
    options: ['T', 'T²', 'T³', 'T⁴'],
    correctIndex: 3,
    explanation: 'قانون ستيفان–بولتزمان: Q̇ = εσA(T_h⁴ − T_c⁴).',
  },
  {
    question: 'في عملية أيزوثيرمية (درجة حرارة ثابتة) لكمية ثابتة من غاز مثالي، إذا ضُغط الغاز حتى قلّ حجمه إلى النصف (V/2)، فإن ضغطه:',
    options: ['يقلّ إلى النصف', 'يتضاعف إلى الضعف', 'يزداد إلى أربعة أضعاف', 'يبقى ثابتاً'],
    correctIndex: 1,
    explanation: 'وفق قانون بويل (P·V = ثابت عند ثبات T و n)، يتناسب الضغط عكسياً مع الحجم؛ فتقليص الحجم إلى النصف يضاعف الضغط.',
  },
  {
    question: 'ما مقدار الشغل الميكانيكي W الذي يبذله غاز مثالي خلال عملية أيزوكورية (ثبات الحجم)؟',
    options: [
      'يساوي صفراً لأن تغيّر الحجم ΔV = 0',
      'يساوي P·V',
      'يساوي n·R·T',
      'يساوي نصف الحرارة المضافة دائماً',
    ],
    correctIndex: 0,
    explanation: 'الشغل المبذول يرتبط بتغيّر الحجم (W = ∫P dV)، وبما أن الحجم ثابت (ΔV = 0) فإن W = 0 وتتحوّل كل الحرارة المضافة إلى زيادة في الطاقة الداخلية.',
  },
  {
    question: 'في عملية أديباتية (معزولة حرارياً، Q = 0) يتمدّد فيها غاز مثالي ويبذل شغلاً موجباً على المكبس، ماذا يحدث لدرجة حرارته؟',
    options: [
      'تزداد لأن الحجم زاد',
      'تنخفض لأن الشغل يُبذل على حساب الطاقة الداخلية للغاز',
      'تبقى ثابتة تماماً',
      'ترتفع ثم تعود لقيمتها الأصلية',
    ],
    correctIndex: 1,
    explanation: 'في العملية الأديباتية لا يوجد تبادل حراري (Q = 0)، ومن القانون الأول ΔU = Q − W = −W؛ فعندما يتمدّد الغاز (W > 0) تنخفض طاقته الداخلية وبالتالي تنخفض درجة حرارته.',
  },
  {
    question: 'على مخطط الضغط–الحجم (P–V)، كيف يقارَن انحدار منحنى العملية الأديباتية (P·V^γ = ثابت، حيث γ > 1) بانحدار منحنى العملية الأيزوثيرمية (P·V = ثابت) عند نقطة تقاطعهما؟',
    options: [
      'منحنى الأديباتي أكثر انحداراً (أشدّ ميلاً) من منحنى الأيزوثيرمي',
      'منحنى الأيزوثيرمي أكثر انحداراً من منحنى الأديباتي',
      'لهما الانحدار نفسه تماماً',
      'منحنى الأديباتي يكون خطاً أفقياً موازياً لمحور الحجم',
    ],
    correctIndex: 0,
    explanation: 'ميل المنحنى الأيزوثيرمي يساوي −P/V بينما ميل المنحنى الأديباتي يساوي −γ·(P/V)، وبما أن γ > 1 فإن المنحنى الأديباتي أشدّ انحداراً عند نقطة التقاطع.',
  },
  {
    question: 'امتصّ غاز مثالي كمية حرارة مقدارها Q = 600 J وبذل شغلاً خارجياً مقداره W = 250 J. وفق القانون الأول للديناميكا الحرارية (ΔU = Q − W)، ما مقدار التغيّر في طاقته الداخلية ΔU؟',
    options: ['+850 J', '+350 J', '−350 J', '+250 J'],
    correctIndex: 1,
    explanation: 'بتطبيق القانون الأول للديناميكا الحرارية: ΔU = Q − W = 600 − 250 = +350 J، أي ازدادت الطاقة الداخلية للغاز بمقدار 350 جول.',
  },
  {
    question: 'من علاقة السرعة الجذرية المتوسطة لجزيئات الغاز المثالي v_rms = √(3RT/M)، إذا تضاعفت درجة الحرارة المطلقة T أربع مرّات (4T) للغاز نفسه، فإن v_rms:',
    options: ['تبقى ثابتة', 'تتضاعف إلى الضعف (2 v_rms)', 'تزداد أربع مرّات (4 v_rms)', 'تقلّ إلى النصف'],
    correctIndex: 1,
    explanation: 'تتناسب v_rms طردياً مع الجذر التربيعي لدرجة الحرارة المطلقة (v_rms ∝ √T)، لذا عند زيادة T بمقدار 4 مرّات تزداد v_rms بمقدار √4 = 2.',
  },
  {
    question: 'عند رفع درجة حرارة غاز مثالي، كيف يتغيّر منحنى توزيع ماكسويل–بولتزمان لسرعات الجزيئات؟',
    options: [
      'تنزاح قمته نحو سرعات أعلى ويصبح المنحنى أعرض وأقل ارتفاعاً',
      'تنزاح قمته نحو سرعات أقل ويصبح المنحنى أضيق وأعلى',
      'يبقى شكل المنحنى وموقع قمته ثابتين تماماً',
      'تتحرك جميع الجزيئات بالسرعة نفسها تماماً',
    ],
    correctIndex: 0,
    explanation: 'رفع الحرارة يزيد متوسط سرعات الجزيئات فتنزاح القمة نحو سرعات أعلى، وبما أن المساحة الكلية تحت المنحنى تبقى ثابتة فإن المنحنى يتّسع وتنخفض قمته.',
  },
  {
    question: 'يعمل محرك كارنو بين خزان ساخن حرارته T_h = 800 K وخزان بارد حرارته T_c = 400 K، ويمتصّ حرارة مقدارها Q_h = 1000 J في الدورة. ما كفاءة المحرك η والشغل الناتج W؟',
    options: [
      'η = 50% و W = 500 J',
      'η = 25% و W = 250 J',
      'η = 50% و W = 1000 J',
      'η = 75% و W = 750 J',
    ],
    correctIndex: 0,
    explanation: 'كفاءة كارنو η = 1 − T_c/T_h = 1 − 400/800 = 50%، والشغل الناتج W = η·Q_h = 0.5 × 1000 = 500 J (بينما تُطرح Q_c = 500 J للخزان البارد).',
  },
  {
    question: 'لزيادة كفاءة محرك كارنو النظري (η = 1 − T_c / T_h) إلى أقصى حدّ ممكن، أي إجراء هو الأنسب؟',
    options: [
      'رفع حرارة الخزان الساخن T_h وخفض حرارة الخزان البارد T_c',
      'خفض حرارة الخزان الساخن T_h ورفع حرارة الخزان البارد T_c',
      'جعل T_h مساوية لـ T_c تماماً',
      'زيادة كمية الحرارة Q_h فقط مع إبقاء T_h و T_c ثابتتين',
    ],
    correctIndex: 0,
    explanation: 'تزداد الكفاءة كلما صغرت النسبة T_c / T_h، ويتحقق ذلك برفع T_h أو خفض T_c (أو كليهما)، مع استخدام مقياس كلفن المطلق دائماً.',
  },
  {
    question: 'ممَّ تتكوّن دورة كارنو الانعكاسية الكاملة على مخطط الضغط–الحجم (P–V)؟',
    options: [
      'عمليتين أيزوثيرميتين وعمليتين أديباتيتين',
      'عمليتين أيزوباريتين وعمليتين أيزوكوريتين',
      'أربع عمليات أيزوثيرمية متتالية',
      'أربع عمليات أديباتية فقط',
    ],
    correctIndex: 0,
    explanation: 'تتكوّن دورة كارنو من أربع مراحل انعكاسية: تمدّد أيزوثيرمي عند T_h، ثم تمدّد أديباتي، ثم انضغاط أيزوثيرمي عند T_c، ثم انضغاط أديباتي للعودة للحالة الابتدائية.',
  },
  {
    question: 'في أي دورة حرارية مغلقة لغاز مثالي (مثل دورة كارنو) مرسومة على مخطط الضغط–الحجم (P–V)، ماذا تمثّل المساحة المحصورة داخل الحلقة المغلقة؟',
    options: [
      'صافي الشغل الميكانيكي المبذول خلال دورة كاملة',
      'درجة حرارة الخزان الساخن T_h',
      'الموصلية الحرارية للغاز k',
      'التغيّر الكلي في الطاقة الداخلية ΔU (وهو لا يساوي صفراً)',
    ],
    correctIndex: 0,
    explanation: 'المساحة تحت منحنى التمدّد تمثّل الشغل الموجب وتحت منحنى الانضغاط تمثّل الشغل السالب، لذا فإن المساحة المحصورة داخل الحلقة تساوي صافي الشغل W_net للدورة (بينما ΔU_cycle = 0).',
  },
  {
    question: 'وفق القانون الثاني للديناميكا الحرارية، ماذا يحدث للإنتروبيا الكلية (S) لنظام معزول أثناء حدوث أي عملية تلقائية غير انعكاسية (مثل انتقال الحرارة من جسم ساخن إلى بارد)؟',
    options: [
      'تزداد دائماً (ΔS > 0)',
      'تنقص دائماً (ΔS < 0)',
      'تبقى مساوية للصفر دائماً',
      'تتناوب بين الزيادة والنقصان عشوائياً',
    ],
    correctIndex: 0,
    explanation: 'ينصّ القانون الثاني على أن الإنتروبيا الكلية لنظام معزول لا تنقص أبداً (ΔS ≥ 0)؛ تبقى ثابتة في العمليات الانعكاسية المثالية وتزداد في جميع العمليات التلقائية الحقيقية.',
  },
  {
    question: 'تُعرَّف المقاومة الحرارية لوحدة المساحة لجدار بالعلاقة R = d / k (حيث d السماكة و k الموصلية الحرارية). لماذا يُعدّ عازل الفوم (k = 0.033 W/m·K) أفضل بكثير في العزل من النحاس (k = 401 W/m·K) عند السماكة نفسها؟',
    options: [
      'لأن موصليته الحرارية k صغيرة جداً فتكون مقاومته الحرارية R كبيرة جداً',
      'لأن موصليته الحرارية k أكبر بكثير من النحاس',
      'لأن الفوم يمنع الإشعاع الحراري بنسبة 100% دائماً',
      'لأن النحاس لا ينقل الحرارة بالتوصيل',
    ],
    correctIndex: 0,
    explanation: 'كلما صغرت الموصلية الحرارية k زادت المقاومة الحرارية R = d/k وانخفض معدّل التوصيل الحراري Q̇ = k·A·ΔT/d، وهو مبدأ العزل الحراري في المباني.',
  },
  {
    question: 'أيّ آلية من آليات انتقال الحرارة تستطيع نقل الطاقة الحرارية عبر الفراغ (مثل وصول حرارة الشمس إلى الأرض)؟',
    options: [
      'التوصيل الحراري فقط',
      'الحمل الحراري فقط',
      'الإشعاع الحراري (الموجات الكهرومغناطيسية)',
      'التوصيل والحمل معاً دون الإشعاع',
    ],
    correctIndex: 2,
    explanation: 'يحتاج كلٌّ من التوصيل (تصادمات جزيئية) والحمل (حركة مائع) إلى وسط مادي، بينما ينتقل الإشعاع الحراري عبر موجات كهرومغناطيسية ولا يحتاج إلى وسط مادي.',
  },
];

const MODE_LABEL: Record<ThermoMode, string> = {
  'ideal-gas': 'الغاز المثالي',
  carnot: 'محرك كارنو',
  'heat-transfer': 'انتقال الحرارة',
};

const PROCESS_LABEL: Record<GasProcess, string> = {
  isothermal: 'أيزوثيرمي (T ثابتة)',
  isobaric: 'أيزوباري (P ثابت)',
  isochoric: 'أيزوكوري (V ثابت)',
  adiabatic: 'أديباتي (لا تبادل حراري)',
};

const DEFAULTS = {
  process: 'isothermal' as GasProcess,
  moles: 1,
  temperature: 300,
  volume: 30,
  gamma: 1.4,
  tHot: 800,
  tCold: 300,
  qHot: 1000,
  materialKey: 'brick',
  area: 2,
  thickness: 0.2,
  surfaceHot: 350,
  surfaceCold: 290,
  hConv: 10,
  timeScale: 1,
  showVectors: true,
  view: 'default' as SimView,
  autoRotate: false,
};

const Thermodynamics3D = () => {
  const [mode, setMode] = useState<ThermoMode>('ideal-gas');
  const [process, setProcess] = useState<GasProcess>(DEFAULTS.process);
  const [moles, setMoles] = useState(DEFAULTS.moles);
  const [temperature, setTemperature] = useState(DEFAULTS.temperature);
  const [volume, setVolume] = useState(DEFAULTS.volume);
  const [gamma, setGamma] = useState(DEFAULTS.gamma);
  const [tHot, setTHot] = useState(DEFAULTS.tHot);
  const [tCold, setTCold] = useState(DEFAULTS.tCold);
  const [qHot, setQHot] = useState(DEFAULTS.qHot);
  const [materialKey, setMaterialKey] = useState(DEFAULTS.materialKey);
  const [area, setArea] = useState(DEFAULTS.area);
  const [thickness, setThickness] = useState(DEFAULTS.thickness);
  const [surfaceHot, setSurfaceHot] = useState(DEFAULTS.surfaceHot);
  const [surfaceCold, setSurfaceCold] = useState(DEFAULTS.surfaceCold);
  const [hConv, setHConv] = useState(DEFAULTS.hConv);

  const [playing, setPlaying] = useState(true);
  const [timeScale, setTimeScale] = useState(DEFAULTS.timeScale);
  const [showVectors, setShowVectors] = useState(DEFAULTS.showVectors);
  const [view, setView] = useState<SimView>(DEFAULTS.view);
  const [autoRotate, setAutoRotate] = useState(DEFAULTS.autoRotate);
  const [resetKey, setResetKey] = useState(0);
  const [challenge, setChallenge] = useState<number | null>(null);

  const params = useMemo(
    () => ({
      mode,
      process,
      moles,
      temperature,
      volume,
      gamma,
      tHot,
      tCold,
      qHot,
      materialKey,
      area,
      thickness,
      surfaceHot,
      surfaceCold,
      hConv,
    }),
    [
      mode,
      process,
      moles,
      temperature,
      volume,
      gamma,
      tHot,
      tCold,
      qHot,
      materialKey,
      area,
      thickness,
      surfaceHot,
      surfaceCold,
      hConv,
    ]
  );

  const stats = useMemo(() => computeThermo(params), [params]);
  const pv = useMemo(() => processCurve(params), [params]);
  const maxwell = useMemo(() => speedDistribution(temperature), [temperature]);
  const effSweep = useMemo(() => efficiencySweep(params), [params]);
  const thickSweep = useMemo(() => thicknessSweep(params), [params]);

  const { entries, record, clear } = useSimNotebook('thermo-3d');

  const reset = () => {
    setProcess(DEFAULTS.process);
    setMoles(DEFAULTS.moles);
    setTemperature(DEFAULTS.temperature);
    setVolume(DEFAULTS.volume);
    setGamma(DEFAULTS.gamma);
    setTHot(DEFAULTS.tHot);
    setTCold(DEFAULTS.tCold);
    setQHot(DEFAULTS.qHot);
    setMaterialKey(DEFAULTS.materialKey);
    setArea(DEFAULTS.area);
    setThickness(DEFAULTS.thickness);
    setSurfaceHot(DEFAULTS.surfaceHot);
    setSurfaceCold(DEFAULTS.surfaceCold);
    setHConv(DEFAULTS.hConv);
    setTimeScale(DEFAULTS.timeScale);
    setShowVectors(DEFAULTS.showVectors);
    setView(DEFAULTS.view);
    setAutoRotate(DEFAULTS.autoRotate);
    setChallenge(null);
    setResetKey((k) => k + 1);
    setPlaying(true);
  };

  const newChallenge = () => setChallenge(Math.round(35 + Math.random() * 45));
  const challengeError = challenge === null ? null : Math.abs(stats.efficiency * 100 - challenge);

  const hudReadings =
    mode === 'ideal-gas'
      ? [
          { label: 'الضغط', value: stats.pressureAtm.toFixed(2), unit: 'ضغط جوي', tone: 'primary' as const },
          { label: 'درجة الحرارة', value: temperature.toFixed(0), unit: 'كلفن', tone: 'warning' as const },
          { label: 'الحجم', value: volume.toFixed(1), unit: 'لتر' },
          { label: 'السرعة الجذرية', value: stats.vRms.toFixed(0), unit: 'م/ث', tone: 'success' as const },
          { label: 'الطاقة الداخلية', value: (stats.internalEnergy / 1000).toFixed(2), unit: 'كيلو جول' },
          { label: 'عدد المولات', value: moles.toFixed(2), unit: 'مول' },
        ]
      : mode === 'carnot'
      ? [
          { label: 'الكفاءة', value: (stats.efficiency * 100).toFixed(1), unit: '%', tone: 'success' as const },
          { label: 'الشغل الناتج', value: stats.work.toFixed(0), unit: 'جول', tone: 'primary' as const },
          { label: 'الحرارة الممتصّة', value: qHot.toFixed(0), unit: 'جول', tone: 'warning' as const },
          { label: 'الحرارة المطروحة', value: stats.qCold.toFixed(0), unit: 'جول' },
          { label: 'معامل أداء التبريد', value: stats.cop.toFixed(2) },
          { label: 'تغيّر الإنتروبيا', value: stats.entropyHot.toFixed(2), unit: 'جول/كلفن' },
        ]
      : [
          { label: 'التوصيل', value: stats.conduction.toFixed(0), unit: 'واط', tone: 'warning' as const },
          { label: 'الحمل', value: stats.convection.toFixed(0), unit: 'واط', tone: 'primary' as const },
          { label: 'الإشعاع', value: stats.radiation.toFixed(0), unit: 'واط' },
          { label: 'الفيض الإجمالي', value: stats.totalFlux.toFixed(0), unit: 'واط', tone: 'success' as const },
          { label: 'المقاومة الحرارية', value: stats.rValue.toFixed(3), unit: 'م²·كلفن/واط' },
          { label: 'فرق الحرارة', value: (surfaceHot - surfaceCold).toFixed(0), unit: 'كلفن' },
        ];

  const scene = (
    <SimQualityGate>
      <SimCanvas cameraPosition={[10, 7, 14]} environment="warehouse">
        <Suspense fallback={null}>
          <ThermoScene3D
            mode={mode}
            stats={stats}
            moles={moles}
            temperature={temperature}
            volume={volume}
            tHot={tHot}
            tCold={tCold}
            qHot={qHot}
            materialKey={materialKey}
            thickness={thickness}
            surfaceHot={surfaceHot}
            surfaceCold={surfaceCold}
            playing={playing}
            timeScale={timeScale}
            showVectors={showVectors}
            view={view}
            autoRotate={autoRotate}
            resetKey={resetKey}
          />
        </Suspense>
      </SimCanvas>
      <SimHUD title="قراءات حيّة" readings={hudReadings} />
      <SimViewButtons
        view={view}
        onViewChange={setView}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
      />
    </SimQualityGate>
  );

  const controls = (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">لوحة التحكّم</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <Tabs value={mode} onValueChange={(v) => setMode(v as ThermoMode)} dir="rtl">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="ideal-gas" className="text-xs">غاز مثالي</TabsTrigger>
              <TabsTrigger value="carnot" className="text-xs">كارنو</TabsTrigger>
              <TabsTrigger value="heat-transfer" className="text-xs">انتقال الحرارة</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2">
            <Button
              className="flex-1 gap-2"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'إيقاف المحاكاة مؤقتاً' : 'تشغيل المحاكاة'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              onClick={reset}
              className="gap-1.5"
              title="إعادة ضبط التجربة إلى القيم الافتراضية"
              aria-label="إعادة ضبط التجربة إلى القيم الافتراضية"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="text-xs">إعادة الضبط</span>
            </Button>
          </div>

          {mode === 'ideal-gas' && (
            <>
              <div className="space-y-2">
                <Label className="text-xs">العملية الديناميكية</Label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PROCESS_LABEL) as GasProcess[]).map((p) => (
                    <Button
                      key={p}
                      size="sm"
                      variant={process === p ? 'default' : 'outline'}
                      className="min-h-9 px-3 text-xs"
                      onClick={() => setProcess(p)}
                    >
                      {PROCESS_LABEL[p].split(' ')[0]}
                    </Button>
                  ))}
                </div>
                <p className="text-[0.7rem] text-muted-foreground">{PROCESS_LABEL[process]}</p>
              </div>

              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>درجة الحرارة المطلقة</span>
                  <span className="font-mono text-primary">{temperature} كلفن</span>
                </Label>
                <Slider
                  aria-label="درجة الحرارة المطلقة بالكلفن"
                  value={[temperature]}
                  min={50}
                  max={1000}
                  step={5}
                  onValueChange={([v]) => setTemperature(v)}
                />
              </div>

              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>حجم الإناء</span>
                  <span className="font-mono text-primary">{volume.toFixed(1)} لتر</span>
                </Label>
                <Slider
                  aria-label="حجم الإناء باللتر"
                  value={[volume]}
                  min={5}
                  max={60}
                  step={0.5}
                  onValueChange={([v]) => setVolume(v)}
                />
              </div>

              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>عدد المولات</span>
                  <span className="font-mono text-primary">{moles.toFixed(2)} مول</span>
                </Label>
                <Slider
                  aria-label="عدد مولات الغاز"
                  value={[moles]}
                  min={0.1}
                  max={5}
                  step={0.05}
                  onValueChange={([v]) => setMoles(v)}
                />
              </div>

              {process === 'adiabatic' && (
                <div className="space-y-2">
                  <Label className="flex justify-between text-xs">
                    <span>المعامل الأديباتي γ</span>
                    <span className="font-mono text-primary">{gamma.toFixed(2)}</span>
                  </Label>
                  <Slider
                    aria-label="المعامل الأديباتي غاما"
                    value={[gamma]}
                    min={1.1}
                    max={1.7}
                    step={0.01}
                    onValueChange={([v]) => setGamma(v)}
                  />
                </div>
              )}
            </>
          )}

          {mode === 'carnot' && (
            <>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>حرارة الخزان الساخن</span>
                  <span className="font-mono text-primary">{tHot} كلفن</span>
                </Label>
                <Slider
                  aria-label="درجة حرارة الخزان الساخن بالكلفن"
                  value={[tHot]}
                  min={310}
                  max={1500}
                  step={10}
                  onValueChange={([v]) => setTHot(Math.max(v, tCold + 10))}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>حرارة الخزان البارد</span>
                  <span className="font-mono text-primary">{tCold} كلفن</span>
                </Label>
                <Slider
                  aria-label="درجة حرارة الخزان البارد بالكلفن"
                  value={[tCold]}
                  min={100}
                  max={700}
                  step={5}
                  onValueChange={([v]) => setTCold(Math.min(v, tHot - 10))}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>الحرارة الممتصّة</span>
                  <span className="font-mono text-primary">{qHot} جول</span>
                </Label>
                <Slider
                  aria-label="كمية الحرارة الممتصة من الخزان الساخن بالجول"
                  value={[qHot]}
                  min={100}
                  max={5000}
                  step={50}
                  onValueChange={([v]) => setQHot(v)}
                />
              </div>
            </>
          )}

          {mode === 'heat-transfer' && (
            <>
              <div className="space-y-2">
                <Label className="text-xs">مادة الجدار</Label>
                <div className="flex flex-wrap gap-2">
                  {MATERIALS.map((m) => (
                    <Button
                      key={m.key}
                      size="sm"
                      variant={materialKey === m.key ? 'default' : 'outline'}
                      className="min-h-9 px-3 text-xs"
                      onClick={() => setMaterialKey(m.key)}
                    >
                      {m.name}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>سماكة الجدار</span>
                  <span className="font-mono text-primary">{thickness.toFixed(2)} م</span>
                </Label>
                <Slider
                  aria-label="سماكة الجدار بالمتر"
                  value={[thickness]}
                  min={0.01}
                  max={0.5}
                  step={0.01}
                  onValueChange={([v]) => setThickness(v)}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>مساحة المقطع</span>
                  <span className="font-mono text-primary">{area.toFixed(1)} م²</span>
                </Label>
                <Slider
                  aria-label="مساحة الجدار بالمتر المربع"
                  value={[area]}
                  min={0.2}
                  max={20}
                  step={0.2}
                  onValueChange={([v]) => setArea(v)}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>حرارة الوجه الساخن</span>
                  <span className="font-mono text-primary">{surfaceHot} كلفن</span>
                </Label>
                <Slider
                  aria-label="درجة حرارة الوجه الساخن بالكلفن"
                  value={[surfaceHot]}
                  min={300}
                  max={900}
                  step={5}
                  onValueChange={([v]) => setSurfaceHot(Math.max(v, surfaceCold + 5))}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>حرارة الوجه البارد</span>
                  <span className="font-mono text-primary">{surfaceCold} كلفن</span>
                </Label>
                <Slider
                  aria-label="درجة حرارة الوجه البارد بالكلفن"
                  value={[surfaceCold]}
                  min={200}
                  max={500}
                  step={5}
                  onValueChange={([v]) => setSurfaceCold(Math.min(v, surfaceHot - 5))}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>معامل الحمل الحراري</span>
                  <span className="font-mono text-primary">{hConv} واط/(م²·كلفن)</span>
                </Label>
                <Slider
                  aria-label="معامل الحمل الحراري"
                  value={[hConv]}
                  min={1}
                  max={100}
                  step={1}
                  onValueChange={([v]) => setHConv(v)}
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>سرعة العرض</span>
              <span className="font-mono text-primary">{timeScale}×</span>
            </Label>
            <Slider
              aria-label="سرعة عرض المحاكاة"
              value={[timeScale]}
              min={0.1}
              max={3}
              step={0.1}
              onValueChange={([v]) => setTimeScale(v)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="thermo-show-vectors" className="text-xs">
              إظهار المؤشرات والملصقات
            </Label>
            <Switch
              id="thermo-show-vectors"
              aria-label="إظهار المؤشرات والملصقات ثلاثية الأبعاد"
              checked={showVectors}
              onCheckedChange={setShowVectors}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">النتائج المحسوبة</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-center">
          {(mode === 'ideal-gas'
            ? [
                { l: 'الضغط', v: `${(stats.pressure / 1000).toFixed(1)} كيلو باسكال` },
                { l: 'الضغط الجوي', v: `${stats.pressureAtm.toFixed(2)} جو` },
                { l: 'السرعة الجذرية', v: `${stats.vRms.toFixed(0)} م/ث` },
                { l: 'طاقة الجزيء', v: `${(stats.kineticPerMolecule * 1e21).toFixed(2)} زبتو جول` },
                { l: 'الطاقة الداخلية', v: `${(stats.internalEnergy / 1000).toFixed(2)} كيلو جول` },
                { l: 'التركيز المولي', v: `${stats.density.toFixed(3)} مول/لتر` },
              ]
            : mode === 'carnot'
            ? [
                { l: 'الكفاءة', v: `${(stats.efficiency * 100).toFixed(1)} %` },
                { l: 'الشغل الناتج', v: `${stats.work.toFixed(0)} جول` },
                { l: 'الحرارة المطروحة', v: `${stats.qCold.toFixed(0)} جول` },
                { l: 'معامل أداء التبريد', v: stats.cop.toFixed(2) },
                { l: 'تغيّر الإنتروبيا', v: `${stats.entropyHot.toFixed(2)} جول/كلفن` },
                { l: 'فرق الحرارة', v: `${(tHot - tCold).toFixed(0)} كلفن` },
              ]
            : [
                { l: 'التوصيل', v: `${stats.conduction.toFixed(1)} واط` },
                { l: 'الحمل', v: `${stats.convection.toFixed(1)} واط` },
                { l: 'الإشعاع', v: `${stats.radiation.toFixed(1)} واط` },
                { l: 'الإجمالي', v: `${stats.totalFlux.toFixed(1)} واط` },
                { l: 'المقاومة الحرارية', v: `${stats.rValue.toFixed(3)} م²·كلفن/واط` },
                { l: 'الفيض لكل م²', v: `${(stats.totalFlux / Math.max(area, 0.01)).toFixed(1)} واط/م²` },
              ]
          ).map((r) => (
            <div key={r.l} className="rounded-lg bg-muted/40 p-2">
              <div className="text-[0.7rem] text-muted-foreground">{r.l}</div>
              <div className="font-mono text-sm font-bold">{r.v}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      <LiveAILabCoPilot
        experimentName="الديناميكا الحرارية والغاز المثالي وكارنو"
        currentMetrics={{
          'النمط': MODE_LABEL[mode],
          'درجة الحرارة (كلفن)': temperature,
          'الحجم (لتر)': Number(volume.toFixed(1)),
          'الضغط (كيلو باسكال)': Number((stats.pressure / 1000).toFixed(2)),
          ...(mode === 'carnot'
            ? {
                'كفاءة كارنو (%)': Number((stats.efficiency * 100).toFixed(1)),
                'الشغل الناتج (جول)': Number(stats.work.toFixed(0)),
              }
            : {}),
          ...(mode === 'heat-transfer'
            ? {
                'التوصيل الحراري (واط)': Number(stats.conduction.toFixed(1)),
                'الفيض الإجمالي (واط)': Number(stats.totalFlux.toFixed(1)),
              }
            : {}),
        }}
        hint={
          mode === 'ideal-gas'
            ? 'ارفع درجة الحرارة ولاحظ زيادة سرعة حركة الجزيئات العشوائية وارتفاع الضغط وفق معادلة الحالة PV = nRT.'
            : mode === 'carnot'
            ? 'تعتمد كفاءة كارنو فقط على حرارة الخزانين η = 1 − Tc/Th، ولا يمكن الوصول لكفاءة 100% عملياً.'
            : 'اختر مادة عازلة وراقب كيف يقل معدل التوصيل الحراري مع زيادة السماكة وفق قانون فورييه.'
        }
      />
    </>
  );

  const explanation = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">الأساس العلمي</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          الديناميكا الحرارية تربط بين الحرارة والشغل والطاقة الداخلية. على المستوى المجهري، درجة الحرارة
          ليست سوى مقياس لمتوسط الطاقة الحركية للجزيئات، والضغط ينشأ من تصادماتها المستمرة بجدران الإناء.
          أمّا على المستوى العملي فيحدّ القانون الثاني من كفاءة أي محرك حراري بحدّ كارنو.
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { t: 'قانون الغاز المثالي', f: 'P V = n R T' },
            { t: 'الطاقة الداخلية', f: 'U = n R T / (γ − 1)' },
            { t: 'الطاقة الحركية المتوسطة', f: 'E_k = (3/2) k_B T' },
            { t: 'السرعة الجذرية المتوسطة', f: 'v_rms = √(3 R T / M)' },
            { t: 'كفاءة محرك كارنو', f: 'η = 1 − T_c / T_h' },
            { t: 'القانون الأول', f: 'ΔU = Q − W' },
            { t: 'التوصيل (فورييه)', f: 'Q̇ = k A ΔT / d' },
            { t: 'الحمل (نيوتن)', f: 'Q̇ = h A ΔT' },
            { t: 'الإشعاع (ستيفان–بولتزمان)', f: 'Q̇ = ε σ A (T_h⁴ − T_c⁴)' },
          ].map((e) => (
            <div key={e.t} className="rounded-lg border border-border bg-muted/30 p-3 text-center">
              <div className="mb-1 text-xs font-bold text-foreground">{e.t}</div>
              <div className="font-mono text-xs" dir="ltr">
                {e.f}
              </div>
            </div>
          ))}
        </div>
        <p>
          لاحظ في المشهد: رفع الحرارة يسرّع الجزيئات ويغيّر لونها نحو الأحمر، وخفض الحجم بالمكبس يزيد
          معدّل التصادم فيرتفع الضغط. وفي نمط انتقال الحرارة، استبدال الطوب بعازل الفوم يخفض التوصيل عشرات
          المرّات — وهو جوهر العزل الحراري في المباني.
        </p>
      </CardContent>
    </Card>
  );

  const charts = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {mode === 'carnot'
              ? 'الكفاءة والشغل مقابل حرارة الخزان الساخن'
              : mode === 'heat-transfer'
              ? 'التوصيل الحراري والمقاومة مقابل السماكة'
              : 'منحنى الضغط–الحجم والحرارة للعملية'}
          </CardTitle>
        </CardHeader>
        <CardContent className="h-80 px-2 sm:px-6">
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'carnot' ? (
              <LineChart data={effSweep} margin={{ top: 12, right: 16, left: 8, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="tHot"
                  tick={{ fontSize: 11 }}
                  label={{ value: 'حرارة الخزان الساخن (كلفن)', position: 'insideBottom', offset: -14, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, 100]}
                  tick={{ fontSize: 11 }}
                  width={44}
                  label={{ value: 'الكفاءة (%)', angle: -90, position: 'insideLeft', offset: 4, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11 }}
                  width={52}
                  label={{ value: 'الشغل (جول)', angle: 90, position: 'insideRight', offset: 4, fontSize: 11 }}
                />
                <Tooltip />
                <Legend verticalAlign="top" height={28} />
                <RLine
                  yAxisId="left"
                  type="monotone"
                  dataKey="الكفاءة (%)"
                  stroke="#22c55e"
                  dot={false}
                  strokeWidth={2}
                />
                <RLine
                  yAxisId="right"
                  type="monotone"
                  dataKey="الشغل (جول)"
                  stroke="#f97316"
                  dot={false}
                  strokeWidth={2}
                />
              </LineChart>
            ) : mode === 'heat-transfer' ? (
              <LineChart data={thickSweep} margin={{ top: 12, right: 16, left: 8, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="thickness"
                  tick={{ fontSize: 11 }}
                  label={{ value: 'سماكة الجدار (م)', position: 'insideBottom', offset: -14, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11 }}
                  width={52}
                  label={{ value: 'التوصيل (واط)', angle: -90, position: 'insideLeft', offset: 4, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11 }}
                  width={56}
                  label={{
                    value: 'المقاومة (م²·كلفن/واط)',
                    angle: 90,
                    position: 'insideRight',
                    offset: 4,
                    fontSize: 10,
                  }}
                />
                <Tooltip />
                <Legend verticalAlign="top" height={28} />
                <RLine
                  yAxisId="left"
                  type="monotone"
                  dataKey="التوصيل (واط)"
                  stroke="#f97316"
                  dot={false}
                  strokeWidth={2}
                />
                <RLine
                  yAxisId="right"
                  type="monotone"
                  dataKey="المقاومة الحرارية"
                  name="المقاومة الحرارية (م²·كلفن/واط)"
                  stroke="#38bdf8"
                  dot={false}
                  strokeWidth={2}
                />
              </LineChart>
            ) : (
              <LineChart data={pv} margin={{ top: 12, right: 16, left: 8, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis
                  dataKey="volume"
                  type="number"
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11 }}
                  label={{ value: 'الحجم (لتر)', position: 'insideBottom', offset: -14, fontSize: 11 }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11 }}
                  width={52}
                  label={{ value: 'الضغط (كيلو باسكال)', angle: -90, position: 'insideLeft', offset: 4, fontSize: 10 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11 }}
                  width={48}
                  label={{ value: 'الحرارة (كلفن)', angle: 90, position: 'insideRight', offset: 4, fontSize: 11 }}
                />
                <Tooltip />
                <Legend verticalAlign="top" height={28} />
                <RLine
                  yAxisId="left"
                  type="monotone"
                  dataKey="الضغط (كيلو باسكال)"
                  stroke="#38bdf8"
                  dot={false}
                  strokeWidth={2}
                />
                <RLine
                  yAxisId="right"
                  type="monotone"
                  dataKey="الحرارة (كلفن)"
                  stroke="#ef4444"
                  dot={false}
                  strokeWidth={2}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">توزيع ماكسويل–بولتزمان للسرعات عند {temperature} كلفن</CardTitle>
        </CardHeader>
        <CardContent className="h-80 px-2 sm:px-6">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={maxwell} margin={{ top: 12, right: 16, left: 12, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="speed"
                tick={{ fontSize: 11 }}
                label={{ value: 'السرعة الجزيئية (م/ث)', position: 'insideBottom', offset: -14, fontSize: 11 }}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                width={52}
                label={{ value: 'كثافة الاحتمال (×10⁻³ ث/م)', angle: -90, position: 'insideLeft', offset: 4, fontSize: 10 }}
              />
              <Tooltip />
              <Legend verticalAlign="top" height={28} />
              <RLine
                type="monotone"
                dataKey="التوزيع"
                name="توزيع السرعات (×10⁻³ ث/م)"
                stroke="#a855f7"
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );

  const thermoChallenges: Challenge[] = useMemo(() => {
    return [
      {
        id: 'carnot_opt',
        title: 'تحقيق أقصى كفاءة لمحرك كارنو (كفاءة ≥ 65%)',
        description:
          'انتقل إلى نمط «كارنو» وارفع درجة حرارة الخزان الساخن مع تبريد الخزان البارد لتحقيق كفاءة تحويل حراري تساوي أو تتجاوز 65%.',
        targetDescription: 'النمط: كارنو · الكفاءة الحرارية ≥ 65% لمدة 3 ثوانٍ متواصلة',
        durationSeconds: 60,
        requiredHoldSeconds: 3,
        checkSuccess: () => mode === 'carnot' && stats.efficiency * 100 >= 65,
      },
      {
        id: 'ideal_gas_isothermal',
        title: 'تمدّد أيزوثيرمي متوازن (ثبات درجة الحرارة)',
        description:
          'في نمط «غاز مثالي» ومع اختيار العملية الأيزوثيرمية، اضبط الحجم عند 40 لتر مع إبقاء درجة الحرارة قريبة من 300 كلفن لتطبيق قانون بويل.',
        targetDescription: 'النمط: غاز مثالي (أيزوثيرمي) · الحرارة 300 ± 15 كلفن · الحجم 40 ± 2 لتر',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        checkSuccess: () =>
          mode === 'ideal-gas' &&
          process === 'isothermal' &&
          Math.abs(temperature - 300) <= 15 &&
          Math.abs(volume - 40) <= 2,
      },
      {
        id: 'insulation_shield',
        title: 'العزل الحراري الفائق (خفض التوصيل الحراري)',
        description:
          'في نمط «انتقال الحرارة»، اختر مادة عازلة مناسبة وزد سماكة الجدار لتقليل معدّل التوصيل الحراري النافذ عبر الجدار إلى أقل من 50 واط.',
        targetDescription: 'النمط: انتقال الحرارة · معدّل التوصيل الحراري < 50 واط لمدة ثانيتين',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        checkSuccess: () => mode === 'heat-transfer' && stats.conduction < 50,
      },
    ];
  }, [mode, process, stats.efficiency, stats.conduction, temperature, volume]);

  const challengeCard = (
    <div className="space-y-4">
      <LabChallengeEngine challenges={thermoChallenges} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="h-5 w-5 text-warning" />
            تحدّي: اضبط كفاءة المحرك
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            انتقل إلى نمط «كارنو» واضبط حرارتَي الخزانين للوصول إلى الكفاءة المطلوبة بفارق أقل من 1.5%.
          </p>
          <Button onClick={newChallenge} className="min-h-10 gap-2">
            <Trophy className="h-4 w-4" /> تحدٍّ جديد
          </Button>
          {challenge !== null && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <span>الكفاءة المطلوبة</span>
                <Badge variant="secondary" className="font-mono">{challenge}%</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>كفاءتك الحالية</span>
                <span className="font-mono font-bold">{(stats.efficiency * 100).toFixed(1)}%</span>
              </div>
              <div
                className={`rounded-md p-2 text-center font-bold ${
                  (challengeError ?? 99) <= 1.5
                    ? 'bg-success/15 text-success'
                    : 'bg-warning/15 text-warning'
                }`}
              >
                {(challengeError ?? 99) <= 1.5
                  ? `ممتاز! الفارق ${challengeError?.toFixed(2)}% فقط.`
                  : `الفارق ${challengeError?.toFixed(2)}% — واصل الضبط.`}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  return (
    <SimLessonShell
      title="الديناميكا الحرارية ثلاثية الأبعاد"
      subtitle="مختبر الديناميكا الحرارية التفاعلي — الغاز المثالي، محرك كارنو، وانتقال الحرارة"
      icon={<Flame className="h-8 w-8 text-primary" />}
      objectives={[
        'ربط المشاهدة المجهرية لحركة الجزيئات بالمتغيّرات العيانية: الضغط والحجم ودرجة الحرارة',
        'تطبيق قانون الغاز المثالي PV = nRT وتمييز العمليات الأيزوثيرمية والأيزوبارية والأيزوكورية والأديباتية',
        'حساب كفاءة محرك كارنو وتفسير حدود القانون الثاني للديناميكا الحرارية',
        'مقارنة التوصيل والحمل والإشعاع كمياً واختيار العازل الحراري الأنسب',
      ]}
      concepts={['الغاز المثالي', 'الطاقة الداخلية', 'الإنتروبيا', 'كفاءة كارنو', 'التوصيل الحراري', 'ستيفان–بولتزمان']}
      steps={[
        'في نمط «غاز مثالي»: ارفع الحرارة وراقب تسارع الجزيئات وتغيّر لونها وارتفاع الضغط.',
        'ثبّت الحرارة وحرّك الحجم — تحقّق من قانون بويل (حاصل ضرب الضغط في الحجم ثابت).',
        'اختر العملية الأديباتية وقارن منحنى الضغط–الحجم بالمنحنى الأيزوثيرمي.',
        'انتقل إلى «كارنو»: ارفع حرارة الخزان الساخن وراقب تسارع الدولاب وزيادة الشغل.',
        'اخفض حرارة الخزان البارد وسجّل الكفاءة، ثم استنتج لماذا يستحيل بلوغ 100%.',
        'في «انتقال الحرارة» بدّل بين النحاس والفوم بنفس السماكة وقارن معدّل التوصيل الحراري.',
      ]}
      scene={<Suspense fallback={<SimCanvasFallback />}>{scene}</Suspense>}
      controls={controls}
      explanation={explanation}
      charts={charts}
      challenge={challengeCard}
      quiz={<SimQuiz questions={QUIZ} title="اختبر معلوماتك — اختبار الفهم" roundSize={5} />}
      notebook={
        <SimNotebook
          entries={entries}
          onClear={clear}
          fileName="thermodynamics-3d"
          onRecord={() =>
            record({
              'النمط': MODE_LABEL[mode],
              'العملية': PROCESS_LABEL[process],
              'الحرارة (كلفن)': temperature.toFixed(0),
              'الحجم (لتر)': volume.toFixed(1),
              'الضغط (كيلو باسكال)': (stats.pressure / 1000).toFixed(2),
              'السرعة الجذرية (م/ث)': stats.vRms.toFixed(0),
              'الكفاءة (%)': (stats.efficiency * 100).toFixed(1),
              'الشغل (جول)': stats.work.toFixed(0),
              'التوصيل (واط)': stats.conduction.toFixed(1),
              'الإجمالي (واط)': stats.totalFlux.toFixed(1),
            })
          }
        />
      }
    />
  );
};

export default Thermodynamics3D;
