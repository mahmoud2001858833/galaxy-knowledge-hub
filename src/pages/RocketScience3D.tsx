import { Suspense, lazy, useMemo, useState } from 'react';
import { Rocket, Play, Pause, RotateCcw, Trophy } from 'lucide-react';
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
import type { SimQuizQuestion, SimView } from '@/components/sim3d';
import {
  RocketMode,
  RocketParams,
  computeRocket,
  simulateAscent,
  trajectoryCurve,
  loadsCurve,
  orbitSweep,
  landingProfile,
  R_EARTH,
} from '@/lib/sim-physics/rocket';

const RocketScene3D = lazy(() =>
  import('@/components/simulations3d/rocket/RocketScene3D').then((m) => ({ default: m.RocketScene3D }))
);

const QUIZ: SimQuizQuestion[] = [
  {
    question: 'معادلة تسيولكوفسكي تربط Δv بـ:',
    options: ['الدفع فقط', 'زمن الحرق', 'الاندفاع النوعي ونسبة الكتلة', 'مساحة المقطع'],
    correctIndex: 2,
    explanation: 'Δv = I_sp · g₀ · ln(m₀/m_f) — نسبة الكتلة تدخل لوغاريتمياً.',
  },
  {
    question: 'لكي يقلع الصاروخ من المنصّة يجب أن تكون نسبة الدفع إلى الوزن TWR:',
    options: ['أقل من 1', 'تساوي 0', 'أكبر من 1', 'لا علاقة لها'],
    correctIndex: 2,
    explanation: 'إذا كان الدفع أقل من الوزن يبقى الصاروخ على المنصة.',
  },
  {
    question: 'السرعة المدارية الدائرية تُعطى بـ:',
    options: ['v = √(GM/r)', 'v = √(2GM/r)', 'v = GM/r²', 'v = 2πr'],
    correctIndex: 0,
    explanation: 'سرعة الإفلات هي √2 من هذه القيمة: v_esc = √(2GM/r).',
  },
  {
    question: 'ماذا يمثّل Max-Q في الإطلاق؟',
    options: [
      'أقصى ارتفاع',
      'أقصى ضغط ديناميكي على الهيكل',
      'أقصى استهلاك وقود',
      'أقصى تسارع',
    ],
    correctIndex: 1,
    explanation: 'q = ½ρv² — يبلغ ذروته حين يوازن ازدياد السرعة تناقص كثافة الهواء.',
  },
  {
    question: 'كلما ارتفع المدار عن سطح الأرض فإن:',
    options: [
      'السرعة المدارية تزيد والزمن الدوري يقل',
      'السرعة تقل والزمن الدوري يزيد',
      'كلاهما يقل',
      'كلاهما يزيد',
    ],
    correctIndex: 1,
    explanation: 'v ∝ 1/√r بينما T ∝ r^{3/2} حسب قانون كبلر الثالث.',
  },
  {
    question: 'في «حرق التوقف» (Suicide Burn) يبدأ التشغيل عند ارتفاع:',
    options: ['ثابت دائماً', 'h = v²/(2a)', 'h = v·t', 'h = ½gt² فقط'],
    correctIndex: 1,
    explanation: 'اشتقاق مباشر من v² = v₀² − 2a·h بجعل السرعة النهائية صفراً.',
  },
  // ===== أسئلة إضافية لتوسيع بنك الأسئلة ومنع تكرار الجولات =====
  {
    question: 'على أي قانون فيزيائي يعتمد مبدأ دفع الصاروخ أساساً؟',
    options: [
      'قانون نيوتن الثالث (الفعل وردّ الفعل)',
      'قانون أوم',
      'قانون بويل',
      'قانون سنل للانكسار',
    ],
    correctIndex: 0,
    explanation: 'يدفع المحرك الغازات إلى الخلف بقوة، فتدفع الغازات الصاروخ إلى الأمام بقوة مساوية ومعاكسة.',
  },
  {
    question: 'لماذا يستطيع الصاروخ العمل في الفراغ حيث لا يوجد هواء؟',
    options: [
      'لأنه يدفع الهواء المحيط به إلى الخلف',
      'لأنه يحمل الوقود والمؤكسد معاً ولا يحتاج إلى وسط يرتكز عليه',
      'لأن الجاذبية تنعدم في الفضاء',
      'لا يستطيع الصاروخ العمل في الفراغ',
    ],
    correctIndex: 1,
    explanation: 'الدفع ناتج عن قذف كتلة العادم نفسها (حفظ الزخم)، والمؤكسد محمول على متن الصاروخ، فلا حاجة لهواء خارجي.',
  },
  {
    question: 'قوة دفع المحرك الصاروخي (مع إهمال فرق الضغط عند الفوهة) تساوي تقريباً:',
    options: ['F = m·g', 'F = ṁ·vₑ', 'F = ½·m·v²', 'F = P·V'],
    correctIndex: 1,
    explanation: 'الدفع = معدل تدفق الكتلة × سرعة العادم، ويُضاف إليه الحد (pₑ − pₐ)·Aₑ عند الحاجة.',
  },
  {
    question: 'ماذا يقيس الاندفاع النوعي I_sp لمحرك صاروخي؟',
    options: [
      'أقصى ارتفاع يصله الصاروخ',
      'كفاءة استخدام الوقود: الدفع لكل وحدة وزن من الوقود المستهلك في الثانية (ويُقاس بالثانية)',
      'درجة حرارة غرفة الاحتراق',
      'زمن احتراق المرحلة الأولى فقط',
    ],
    correctIndex: 1,
    explanation: 'I_sp = F / (ṁ·g₀) = vₑ/g₀؛ كلما ارتفع كان المحرك أكفأ في تحويل الوقود إلى تغيّر في السرعة.',
  },
  {
    question: 'ما الفائدة الرئيسة من تقسيم الصاروخ إلى مراحل (Staging)؟',
    options: [
      'تقليل مقاومة الهواء فقط',
      'زيادة الوزن لتحسين الثبات',
      'التخلص من الخزانات والمحركات الفارغة لتحسين نسبة الكتلة وزيادة Δv الكلية',
      'تبريد المحركات أثناء الطيران',
    ],
    correctIndex: 2,
    explanation: 'حمل كتلة ميتة يقلل Δv؛ فصل المراحل الفارغة يجعل كل مرحلة لاحقة تبدأ بنسبة كتلة أفضل.',
  },
  {
    question: 'كم تبلغ سرعة الإفلات من سطح الأرض تقريباً (بإهمال الغلاف الجوي)؟',
    options: ['7.9 km/s', '3.0 km/s', '11.2 km/s', '30 km/s'],
    correctIndex: 2,
    explanation: 'v_esc = √(2GM/R) ≈ 11.2 km/s، أي √2 ضعف السرعة المدارية الدائرية عند السطح (~7.9 km/s).',
  },
  {
    question: 'ما السرعة التقريبية لمركبة في مدار أرضي منخفض (LEO) على ارتفاع نحو 400 km؟',
    options: ['نحو 0.5 km/s', 'نحو 7.7 km/s', 'نحو 11.2 km/s', 'نحو 42 km/s'],
    correctIndex: 1,
    explanation: 'من v = √(GM/r) مع r ≈ 6771 km نحصل على ~7.7 km/s، وتكمل محطة الفضاء الدولية دورتها في ~92 دقيقة.',
  },
  {
    question: 'مدار هوهمان الانتقالي بين مدارين دائريين في المستوى نفسه هو:',
    options: [
      'مدار دائري ثالث بينهما',
      'مدار إهليلجي مماسّ للمدارين يحتاج حرقين فقط، وهو غالباً الأوفر في الوقود',
      'مسار مستقيم بين المدارين',
      'مدار قطع زائد يُفلت من الأرض',
    ],
    correctIndex: 1,
    explanation: 'حرق أول عند الحضيض لدخول الإهليلج، وحرق ثانٍ عند الأوج لتدوير المدار الجديد.',
  },
  {
    question: 'ما الغرض من مناورة «الانعطاف بالجاذبية» (Gravity Turn) أثناء الصعود؟',
    options: [
      'إمالة المسار تدريجياً نحو الأفق باستخدام الجاذبية لتقليل خسائر الجاذبية والأحمال الجانبية',
      'إيقاف المحركات لتوفير الوقود',
      'الصعود عمودياً حتى الوصول إلى المدار',
      'عكس اتجاه الصاروخ للهبوط',
    ],
    correctIndex: 0,
    explanation: 'بعد صعود عمودي قصير يميل الصاروخ قليلاً فتتولى الجاذبية تدوير المسار تدريجياً مع إبقاء زاوية الهجوم قريبة من الصفر.',
  },
  {
    question: 'لماذا تُطلق معظم الصواريخ المدارية نحو الشرق ومن مواقع قريبة من خط الاستواء؟',
    options: [
      'لأن الهواء أخف في الشرق',
      'للاستفادة من سرعة دوران الأرض (~465 m/s عند الاستواء) التي تضاف مجاناً إلى سرعة الصاروخ',
      'لأن الجاذبية أقوى عند خط الاستواء',
      'لتجنّب ضوء الشمس',
    ],
    correctIndex: 1,
    explanation: 'الأرض تدور من الغرب إلى الشرق، وسرعة سطحها أكبر ما تكون عند الاستواء، فيقل Δv المطلوب.',
  },
  {
    question: 'ما وظيفة الفوهة المتقاربة-المتباعدة (فوهة دي لافال) في المحرك الصاروخي؟',
    options: [
      'تبريد الوقود قبل الاحتراق',
      'تقليل سرعة الغازات لحماية الصاروخ',
      'تسريع غازات العادم إلى سرعات فوق صوتية لزيادة الدفع',
      'خلط الوقود بالمؤكسد',
    ],
    correctIndex: 2,
    explanation: 'يتسارع الغاز في الجزء المتقارب حتى سرعة الصوت عند العنق، ثم يتمدد ويتسارع أكثر في الجزء المتباعد.',
  },
  {
    question: 'لماذا تزداد نسبة الدفع إلى الوزن TWR تدريجياً أثناء صعود المرحلة الواحدة؟',
    options: [
      'لأن الجاذبية تختفي بعد الإقلاع مباشرة',
      'لأن كتلة الصاروخ تتناقص باستهلاك الوقود بينما يبقى الدفع ثابتاً تقريباً (ويزداد قليلاً مع انخفاض ضغط الهواء)',
      'لأن المحرك يسخن فيقل الدفع',
      'لا تتغير TWR أبداً أثناء الطيران',
    ],
    correctIndex: 1,
    explanation: 'TWR = F/(m·g)؛ مع تناقص m يرتفع التسارع، لذلك تُخفَّض قوة المحركات أحياناً قرب Max-Q أو نهاية الحرق.',
  },
  {
    question: 'ما الذي يميز المحرك الأيوني (الكهربائي) عن المحرك الكيميائي؟',
    options: [
      'دفع هائل واندفاع نوعي منخفض',
      'يعمل فقط داخل الغلاف الجوي',
      'لا يحتاج إلى أي كتلة دافعة',
      'اندفاع نوعي مرتفع جداً (آلاف الثواني) لكن دفعه ضئيل جداً',
    ],
    correctIndex: 3,
    explanation: 'يسرّع الأيونات بمجال كهربائي إلى سرعات عالية جداً، فيوفّر الوقود لكنه يحتاج شهوراً من التشغيل المستمر.',
  },
  {
    question: 'ما خصائص المدار الثابت بالنسبة للأرض (Geostationary)؟',
    options: [
      'ارتفاعه نحو 400 km ويمر فوق القطبين',
      'ارتفاعه نحو 35,786 km فوق خط الاستواء وزمنه الدوري يساوي يوماً نجمياً (~23 h 56 min)',
      'زمنه الدوري ساعة واحدة',
      'يقع على مسافة القمر من الأرض',
    ],
    correctIndex: 1,
    explanation: 'بمطابقة الزمن الدوري لدوران الأرض يبقى القمر الصناعي فوق النقطة نفسها، وهو مفيد للاتصالات والأرصاد.',
  },
];

/** عدد الأسئلة في كل جولة — البنك (20 سؤالاً) يكفي لأربع جولات متتالية بلا تكرار مباشر. */
const QUIZ_ROUND_SIZE = 5;

const MODE_LABEL: Record<RocketMode, string> = {
  launch: 'الإطلاق',
  orbit: 'المدارات',
  landing: 'الهبوط',
};

const DEFAULT_STATE = {
  wetMass: 50000,
  dryMass: 6000,
  isp: 300,
  burnTime: 240,
  thrust: 900,
  dragCoeff: 0.3,
  area: 10,
  pitch: 35,
  altitude: 400,
  eccentricity: 0.1,
  landAltitude: 600,
  landSpeed: 80,
  throttle: 0.6,
  timeScale: 1,
  showVectors: true,
} as const;

const RocketScience3D = () => {
  const [mode, setMode] = useState<RocketMode>('launch');
  const [wetMass, setWetMass] = useState<number>(DEFAULT_STATE.wetMass);
  const [dryMass, setDryMass] = useState<number>(DEFAULT_STATE.dryMass);
  const [isp, setIsp] = useState<number>(DEFAULT_STATE.isp);
  const [burnTime, setBurnTime] = useState<number>(DEFAULT_STATE.burnTime);
  const [thrust, setThrust] = useState<number>(DEFAULT_STATE.thrust);
  const [dragCoeff, setDragCoeff] = useState<number>(DEFAULT_STATE.dragCoeff);
  const [area, setArea] = useState<number>(DEFAULT_STATE.area);
  const [pitch, setPitch] = useState<number>(DEFAULT_STATE.pitch);
  const [altitude, setAltitude] = useState<number>(DEFAULT_STATE.altitude);
  const [eccentricity, setEccentricity] = useState<number>(DEFAULT_STATE.eccentricity);
  const [landAltitude, setLandAltitude] = useState<number>(DEFAULT_STATE.landAltitude);
  const [landSpeed, setLandSpeed] = useState<number>(DEFAULT_STATE.landSpeed);
  const [throttle, setThrottle] = useState<number>(DEFAULT_STATE.throttle);

  const [playing, setPlaying] = useState(true);
  const [timeScale, setTimeScale] = useState<number>(DEFAULT_STATE.timeScale);
  const [showVectors, setShowVectors] = useState<boolean>(DEFAULT_STATE.showVectors);
  const [view, setView] = useState<SimView>('default');
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [challenge, setChallenge] = useState<number | null>(null);

  const params: RocketParams = useMemo(
    () => ({
      mode,
      wetMass,
      dryMass: Math.min(dryMass, wetMass - 500),
      isp,
      burnTime,
      thrust,
      dragCoeff,
      area,
      pitch,
      altitude,
      eccentricity,
      landAltitude,
      landSpeed,
      throttle,
    }),
    [
      mode,
      wetMass,
      dryMass,
      isp,
      burnTime,
      thrust,
      dragCoeff,
      area,
      pitch,
      altitude,
      eccentricity,
      landAltitude,
      landSpeed,
      throttle,
    ]
  );

  const flight = useMemo(() => simulateAscent(params), [params]);
  const stats = useMemo(() => computeRocket(params, flight), [params, flight]);
  const traj = useMemo(() => trajectoryCurve(flight), [flight]);
  const loads = useMemo(() => loadsCurve(flight), [flight]);
  const orbits = useMemo(() => orbitSweep(eccentricity), [eccentricity]);
  const landing = useMemo(() => landingProfile(params, stats), [params, stats]);

  const { entries, record, clear } = useSimNotebook('rocket-3d');

  const reset = () => {
    setWetMass(DEFAULT_STATE.wetMass);
    setDryMass(DEFAULT_STATE.dryMass);
    setIsp(DEFAULT_STATE.isp);
    setBurnTime(DEFAULT_STATE.burnTime);
    setThrust(DEFAULT_STATE.thrust);
    setDragCoeff(DEFAULT_STATE.dragCoeff);
    setArea(DEFAULT_STATE.area);
    setPitch(DEFAULT_STATE.pitch);
    setAltitude(DEFAULT_STATE.altitude);
    setEccentricity(DEFAULT_STATE.eccentricity);
    setLandAltitude(DEFAULT_STATE.landAltitude);
    setLandSpeed(DEFAULT_STATE.landSpeed);
    setThrottle(DEFAULT_STATE.throttle);
    setTimeScale(DEFAULT_STATE.timeScale);
    setShowVectors(DEFAULT_STATE.showVectors);
    setView('default');
    setAutoRotate(false);
    setResetKey((k) => k + 1);
    setPlaying(true);
  };

  const newChallenge = () => setChallenge(Math.round(7000 + Math.random() * 4000));
  const challengeError = challenge === null ? null : Math.abs(stats.deltaV - challenge);

  const hudReadings =
    mode === 'launch'
      ? [
          { label: 'Δv', value: (stats.deltaV / 1000).toFixed(2), unit: 'كم/ث', tone: 'primary' as const },
          { label: 'TWR', value: stats.twr.toFixed(2), unit: '', tone: stats.twr > 1 ? ('success' as const) : ('warning' as const) },
          { label: 'الأوج', value: (stats.apogee / 1000).toFixed(1), unit: 'كم' },
          { label: 'أقصى سرعة', value: stats.maxSpeed.toFixed(0), unit: 'م/ث' },
          { label: 'Max-Q', value: (stats.maxQ / 1000).toFixed(1), unit: 'kPa', tone: 'warning' as const },
          { label: 'الوقود', value: (stats.propellant / 1000).toFixed(1), unit: 'طن' },
        ]
      : mode === 'orbit'
      ? [
          { label: 'السرعة المدارية', value: (stats.orbitSpeed / 1000).toFixed(3), unit: 'كم/ث', tone: 'primary' as const },
          { label: 'الزمن الدوري', value: (stats.period / 60).toFixed(1), unit: 'دقيقة', tone: 'success' as const },
          { label: 'سرعة الإفلات', value: (stats.escapeSpeed / 1000).toFixed(2), unit: 'كم/ث', tone: 'warning' as const },
          { label: 'الأوج', value: ((stats.apoapsis - R_EARTH) / 1000).toFixed(0), unit: 'كم' },
          { label: 'الحضيض', value: ((stats.periapsis - R_EARTH) / 1000).toFixed(0), unit: 'كم' },
          { label: 'الطاقة النوعية', value: (stats.specificEnergy / 1e6).toFixed(2), unit: 'MJ/kg' },
        ]
      : [
          { label: 'ارتفاع بدء الحرق', value: stats.suicideBurnAlt.toFixed(0), unit: 'م', tone: 'primary' as const },
          { label: 'التباطؤ', value: stats.landingDecel.toFixed(1), unit: 'م/ث²', tone: 'warning' as const },
          { label: 'سرعة الملامسة', value: stats.touchdownSpeed.toFixed(1), unit: 'م/ث', tone: stats.safeLanding ? ('success' as const) : ('warning' as const) },
          { label: 'الخانق', value: (throttle * 100).toFixed(0), unit: '%' },
          { label: 'وقود الهبوط', value: stats.landingFuel.toFixed(0), unit: 'كغ' },
          { label: 'الحالة', value: stats.safeLanding ? 'آمن' : 'ارتطام', unit: '' },
        ];

  const scene = (
    <SimQualityGate>
      <SimCanvas cameraPosition={[18, 14, 26]} environment="night">
        <Suspense fallback={null}>
          <RocketScene3D
            mode={mode}
            params={params}
            stats={stats}
            flight={flight}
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

  const slider = (
    label: string,
    value: number,
    set: (v: number) => void,
    min: number,
    max: number,
    step: number,
    unit = ''
  ) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <Label>{label}</Label>
        <span className="font-mono text-xs text-muted-foreground">
          {value} {unit}
        </span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={([v]) => set(v)} />
    </div>
  );

  const controls = (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">لوحة التحكّم</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <Tabs value={mode} onValueChange={(v) => setMode(v as RocketMode)} dir="rtl">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="launch" className="text-xs">الإطلاق</TabsTrigger>
              <TabsTrigger value="orbit" className="text-xs">المدارات</TabsTrigger>
              <TabsTrigger value="landing" className="text-xs">الهبوط</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2">
            <Button className="flex-1 gap-2" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف مؤقت' : 'تشغيل'}
            </Button>
            <Button variant="outline" className="gap-2" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> إعادة
            </Button>
          </div>

          {mode === 'launch' && (
            <>
              {slider('الكتلة الكلية', wetMass, setWetMass, 10000, 200000, 1000, 'كغ')}
              {slider('الكتلة الجافة', dryMass, setDryMass, 2000, 60000, 500, 'كغ')}
              {slider('الاندفاع النوعي I_sp', isp, setIsp, 180, 460, 5, 'ث')}
              {slider('الدفع', thrust, setThrust, 200, 4000, 50, 'kN')}
              {slider('زمن الحرق', burnTime, setBurnTime, 40, 400, 5, 'ث')}
              {slider('زاوية الميل', pitch, setPitch, 0, 80, 1, '°')}
              {slider('معامل السحب C_d', dragCoeff, setDragCoeff, 0.1, 1.2, 0.05)}
              {slider('مساحة المقطع', area, setArea, 2, 40, 1, 'م²')}
            </>
          )}

          {mode === 'orbit' && (
            <>
              {slider('ارتفاع المدار', altitude, setAltitude, 150, 36000, 50, 'كم')}
              {slider('الاختلاف المركزي e', eccentricity, setEccentricity, 0, 0.8, 0.01)}
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs leading-6">
                مدار منخفض LEO ≈ 400 كم، ومدار ثابت بالنسبة للأرض GEO ≈ 35786 كم بزمن دوري 24 ساعة.
              </div>
            </>
          )}

          {mode === 'landing' && (
            <>
              {slider('ارتفاع بدء المناورة', landAltitude, setLandAltitude, 100, 3000, 50, 'م')}
              {slider('سرعة الهبوط الابتدائية', landSpeed, setLandSpeed, 20, 300, 5, 'م/ث')}
              {slider('نسبة الخانق', throttle, setThrottle, 0.1, 1, 0.05)}
              {slider('الكتلة الجافة', dryMass, setDryMass, 2000, 60000, 500, 'كغ')}
              {slider('الدفع', thrust, setThrust, 200, 4000, 50, 'kN')}
            </>
          )}

          {slider('سرعة المحاكاة', timeScale, setTimeScale, 0.2, 3, 0.1, '×')}

          <div className="flex items-center justify-between">
            <Label htmlFor="vec">إظهار متجهات القوى</Label>
            <Switch id="vec" checked={showVectors} onCheckedChange={setShowVectors} />
          </div>
        </CardContent>
      </Card>
    </>
  );

  const explanation = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">الفيزياء خلف المشهد</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm leading-7 text-muted-foreground">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { t: 'معادلة الصاروخ', f: 'Δv = I_sp g₀ ln(m₀/m_f)' },
            { t: 'معادلة الدفع', f: 'F = ṁ · I_sp · g₀' },
            { t: 'الضغط الديناميكي', f: 'q = ½ ρ v²' },
            { t: 'معادلة فيس-فيفا', f: 'v = √(GM(2/r - 1/a))' },
            { t: 'قانون كبلر الثالث', f: 'T = 2π √(a³ / GM)' },
            { t: 'حرق التوقف', f: 'h_b = (v₀² + 2g₀H) / (2a_T)' },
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
          لاحظ في المشهد: يبدأ الصاروخ رأسياً ثم ينفّذ «دوران الجاذبية» تدريجياً نحو الأفق لتحويل الطاقة إلى
          سرعة أفقية — فالمدار ليس ارتفاعاً بل سرعة أفقية كافية. عند Max-Q يكون الإجهاد على الهيكل أعظمياً
          لذلك تخفّض الصواريخ الحقيقية الدفع لحظياً. وفي نمط الهبوط، كل تأخير في بدء الحرق يعني ارتطاماً،
          وكل تبكير يعني استهلاك وقود إضافي وتوقّفاً في الهواء.
        </p>
      </CardContent>
    </Card>
  );

  const charts = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {mode === 'orbit'
              ? 'السرعة والزمن الدوري مقابل الارتفاع'
              : mode === 'landing'
              ? 'السرعة مقابل الارتفاع أثناء الهبوط'
              : 'مسار الطيران (الارتفاع مقابل المدى)'}
          </CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'orbit' ? (
              <LineChart data={orbits} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="altitude" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <RLine type="monotone" dataKey="السرعة (km/s)" stroke="#38bdf8" dot={false} strokeWidth={2} />
                <RLine type="monotone" dataKey="الزمن الدوري (دقيقة)" stroke="#f97316" dot={false} strokeWidth={2} />
              </LineChart>
            ) : mode === 'landing' ? (
              <LineChart data={landing} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="altitude" tick={{ fontSize: 11 }} reversed />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <RLine type="monotone" dataKey="السرعة (m/s)" stroke="#f43f5e" dot={false} strokeWidth={2} />
              </LineChart>
            ) : (
              <LineChart data={traj} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="downrange" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <RLine type="monotone" dataKey="الارتفاع (km)" stroke="#22c55e" dot={false} strokeWidth={2} />
                <RLine type="monotone" dataKey="السرعة (m/s)" stroke="#a855f7" dot={false} strokeWidth={2} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">الأحمال أثناء الصعود (Max-Q والتسارع)</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={loads} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="t" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <RLine type="monotone" dataKey="الضغط الديناميكي (kPa)" stroke="#f59e0b" dot={false} strokeWidth={2} />
              <RLine type="monotone" dataKey="التسارع (g)" stroke="#38bdf8" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );

  const challengeCard = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Trophy className="h-5 w-5 text-amber-500" />
          تحدّي: صمّم صاروخاً بميزانية Δv محددة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          اضبط الكتل والاندفاع النوعي للوصول إلى Δv المطلوبة بفارق أقل من 150 م/ث، مع بقاء TWR أكبر من 1.2.
        </p>
        <Button onClick={newChallenge} className="gap-2">
          <Trophy className="h-4 w-4" /> تحدٍّ جديد
        </Button>
        {challenge !== null && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span>Δv المطلوبة</span>
              <Badge variant="secondary" className="font-mono">{challenge} م/ث</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Δv الحالية</span>
              <span className="font-mono font-bold">{stats.deltaV.toFixed(0)} م/ث</span>
            </div>
            <div className="flex items-center justify-between">
              <span>TWR</span>
              <span className="font-mono font-bold">{stats.twr.toFixed(2)}</span>
            </div>
            <div
              className={`rounded-md p-2 text-center font-bold ${
                (challengeError ?? 9999) <= 150 && stats.twr > 1.2
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {(challengeError ?? 9999) <= 150 && stats.twr > 1.2
                ? `ممتاز! الفارق ${challengeError?.toFixed(0)} م/ث فقط.`
                : `الفارق ${challengeError?.toFixed(0)} م/ث — واصل الضبط.`}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <SimLessonShell
      title="علوم الصواريخ والفضاء ثلاثية الأبعاد"
      subtitle="Rocket Science 3D — الإطلاق، المدارات، والهبوط المُوجَّه"
      icon={<Rocket className="h-8 w-8 text-primary" />}
      objectives={[
        'تطبيق معادلة تسيولكوفسكي لحساب ميزانية Δv',
        'تفسير دوران الجاذبية وأثر السحب الجوي وMax-Q',
        'حساب السرعة المدارية والزمن الدوري وسرعة الإفلات',
        'تصميم مناورة هبوط مُوجَّه وحساب ارتفاع بدء حرق التوقف',
      ]}
      concepts={['معادلة الصاروخ', 'نسبة الدفع للوزن', 'Max-Q', 'قوانين كبلر', 'سرعة الإفلات', 'الهبوط المُوجَّه']}
      steps={[
        'في نمط «الإطلاق»: ارفع الدفع وراقب TWR — إن قلّ عن 1 لن يقلع الصاروخ.',
        'غيّر زاوية الميل وقارن بين الارتفاع والمدى الأفقي.',
        'راقب منحنى الأحمال وحدّد لحظة Max-Q.',
        'انتقل إلى «المدارات»: قارن مدار 400 كم بمدار 35786 كم في السرعة والزمن.',
        'ارفع الاختلاف المركزي e ولاحظ تحوّل المدار من دائري إلى إهليلجي.',
        'في «الهبوط»: اضبط الخانق حتى تصبح سرعة الملامسة أقل من 6 م/ث.',
      ]}
      scene={<Suspense fallback={<SimCanvasFallback />}>{scene}</Suspense>}
      controls={controls}
      explanation={explanation}
      charts={charts}
      challenge={challengeCard}
      quiz={<SimQuiz questions={QUIZ} roundSize={QUIZ_ROUND_SIZE} />}
      notebook={
        <SimNotebook
          entries={entries}
          onClear={clear}
          fileName="rocket-science-3d"
          onRecord={() =>
            record({
              'النمط': MODE_LABEL[mode],
              'Δv (م/ث)': stats.deltaV.toFixed(0),
              'TWR': stats.twr.toFixed(2),
              'الأوج (كم)': (stats.apogee / 1000).toFixed(1),
              'Max-Q (kPa)': (stats.maxQ / 1000).toFixed(1),
              'سرعة المدار (كم/ث)': (stats.orbitSpeed / 1000).toFixed(3),
              'الزمن الدوري (د)': (stats.period / 60).toFixed(1),
              'حرق التوقف (م)': stats.suicideBurnAlt.toFixed(0),
              'سرعة الملامسة (م/ث)': stats.touchdownSpeed.toFixed(1),
            })
          }
        />
      }
    />
  );
};

export default RocketScience3D;
