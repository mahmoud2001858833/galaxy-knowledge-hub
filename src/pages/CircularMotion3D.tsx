import { Suspense, lazy, useMemo, useState } from 'react';
import { Orbit, Play, Pause, RotateCcw, Scissors, Trophy } from 'lucide-react';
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
  CIRCULAR_LIMITS,
  CentripetalChallenge,
  CircularMode,
  computeCircular,
  generateCentripetalChallenge,
  getCentripetalChallengeSpec,
  radiusSweep,
  sceneRadius,
} from '@/lib/sim-physics/circular';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';

const CircularScene3D = lazy(() =>
  import('@/components/simulations3d/circular/CircularScene3D').then((m) => ({
    default: m.CircularScene3D,
  }))
);

const QUIZ: SimQuizQuestion[] = [
  {
    question: 'في الحركة الدائرية المنتظمة، اتجاه متجه السرعة يكون:',
    options: ['نحو المركز', 'بعيداً عن المركز', 'مماسياً للدائرة', 'رأسياً للأعلى'],
    correctIndex: 2,
    explanation: 'السرعة دائماً مماسية للمسار، بينما التسارع المركزي يتجه نحو المركز.',
  },
  {
    question: 'إذا تضاعفت السرعة الزاوية ω مع ثبات نصف القطر، فإن التسارع المركزي:',
    options: ['يتضاعف', 'يصبح 4 أضعاف', 'ينصف', 'لا يتغير'],
    correctIndex: 1,
    explanation: 'a_c = ω²r، فمضاعفة ω تضرب التسارع في 4.',
  },
  {
    question: 'عند قطع الخيط فجأة، يتحرك الجسم:',
    options: ['نحو المركز', 'بعيداً عن المركز شعاعياً', 'على خط مماسي مستقيم', 'يتوقف فوراً'],
    correctIndex: 2,
    explanation: 'بزوال القوة المركزية يستمر الجسم بالقصور الذاتي على المماس (قانون نيوتن الأول).',
  },
  {
    question: 'ما مصدر القوة المركزية للقمر الصناعي حول الأرض؟',
    options: ['الاحتكاك', 'قوة الجاذبية', 'شدّ الخيط', 'الدفع الصاروخي'],
    correctIndex: 1,
    explanation: 'الجاذبية الأرضية هي القوة المركزية: GMm/r² = mv²/r.',
  },
  {
    question: 'في البندول المخروطي، ماذا يحدث لزاوية المخروط θ عند زيادة السرعة الزاوية؟',
    options: ['تصغر', 'تكبر وتقترب من 90°', 'تبقى ثابتة', 'تصبح صفراً'],
    correctIndex: 1,
    explanation: 'tanθ = ω²r/g، فزيادة ω تزيد θ ويقترب المسار من المستوى الأفقي.',
  },
  {
    question: '"القوة الطاردة المركزية" التي نشعر بها داخل سيارة تدور هي:',
    options: [
      'قوة حقيقية تدفعنا للخارج',
      'قوة وهمية ناتجة عن القصور الذاتي في إطار دوّار',
      'قوة الجاذبية',
      'قوة الاحتكاك',
    ],
    correctIndex: 1,
    explanation: 'في الإطار القصوري لا توجد قوة للخارج؛ الجسم يميل للاستمرار مستقيماً فقط.',
  },
  {
    question: 'في الحركة الدائرية المنتظمة، ما الزاوية بين متجه السرعة المماسية v ومتجه التسارع المركزي a_c في أي لحظة؟',
    options: ['0° (في الاتجاه نفسه)', '45°', '90° (متعامدان دائماً)', '180° (متعاكسان دائماً)'],
    correctIndex: 2,
    explanation:
      'السرعة المماسية تقع دائماً على المماس للمسار الدائري، بينما يتجه التسارع المركزي نحو مركز الدائرة على امتداد نصف القطر، ونصف القطر عمودي دائماً على المماس (90°).',
  },
  {
    question: 'في الحركة الدائرية المنتظمة، ما مقدار الشغل الذي تبذله القوة المركزية F_c على الجسم خلال دورة كاملة؟',
    options: [
      'يساوي صفراً لأن القوة المركزية عمودية دائماً على اتجاه الإزاحة اللحظية',
      'يساوي F_c × 2πr',
      'يساوي ½mv²',
      'يساوي F_c × r',
    ],
    correctIndex: 0,
    explanation:
      'بما أن القوة المركزية عمودية دائماً على اتجاه الحركة المماسي (cos 90° = 0)، فإنها لا تبذل شغلاً ولا تغيّر مقدار السرعة أو طاقة الحركة.',
  },
  {
    question:
      'إذا تضاعفت السرعة الخطية v لجسم يتحرك في مسار دائري نصف قطره ثابت r (أصبحت 2v)، فكيف يتغيّر التسارع المركزي a_c؟',
    options: ['يبقى ثابتاً', 'يتضاعف (2a_c)', 'يزداد إلى أربعة أضعاف (4a_c)', 'يقلّ إلى النصف (a_c / 2)'],
    correctIndex: 2,
    explanation:
      'من العلاقة a_c = v²/r يتناسب التسارع المركزي طردياً مع مربع السرعة الخطية عند ثبات نصف القطر؛ فعند مضاعفة v يتضاعف a_c بمقدار 2² = 4 مرات.',
  },
  {
    question:
      'يتحرك جسم في مسار دائري بسرعة خطية ثابتة المقدار v. إذا ضاعفنا نصف قطر المسار إلى الضعف (2r) مع بقاء v ثابتة، فإن القوة المركزية اللازمة F_c:',
    options: ['تتضاعف إلى الضعف', 'تقلّ إلى النصف', 'تزداد إلى أربعة أضعاف', 'لا تتغيّر'],
    correctIndex: 1,
    explanation:
      'عند ثبات السرعة الخطية v والكتلة m، تتناسب القوة المركزية F_c = mv²/r عكسياً مع نصف القطر r؛ فمضاعفة نصف القطر تُقلّل القوة المطلوبة إلى النصف.',
  },
  {
    question:
      'عند تثبيت السرعة الزاوية ω ومضاعفة نصف القطر r إلى الضعف (2r)، ماذا يحدث لكلٍّ من السرعة الخطية v والتسارع المركزي a_c؟',
    options: [
      'يتضاعف كلٌّ من v و a_c إلى الضعف',
      'يقلّ كلٌّ من v و a_c إلى النصف',
      'تتضاعف v ويزداد a_c أربعة أضعاف',
      'تبقى v ثابتة ويتضاعف a_c',
    ],
    correctIndex: 0,
    explanation:
      'من العلاقتين v = ωr و a_c = ω²r يتناسب كلٌّ من السرعة الخطية والتسارع المركزي طردياً مع نصف القطر r عند ثبات ω، كما يظهر خطياً في الرسم البياني للتجربة.',
  },
  {
    question:
      'يتحرك جسم كتلته m = 2 كغم في مسار دائري نصف قطره r = 4 م بسرعة خطية ثابتة مقدارها v = 6 م/ث. ما مقدار القوة المركزية المؤثرة فيه؟',
    options: ['9 N', '12 N', '18 N', '36 N'],
    correctIndex: 2,
    explanation:
      'التسارع المركزي a_c = v²/r = 36/4 = 9 م/ث²، فتكون القوة المركزية F_c = m·a_c = 2 × 9 = 18 نيوتن.',
  },
  {
    question: 'إذا أتمّ جسم 10 دورات كاملة خلال 5 ثوانٍ في حركة دائرية منتظمة، فما تردده f وزمنه الدوري T؟',
    options: ['f = 2 Hz و T = 0.5 ث', 'f = 0.5 Hz و T = 2 ث', 'f = 50 Hz و T = 0.02 ث', 'f = 5 Hz و T = 10 ث'],
    correctIndex: 0,
    explanation:
      'التردد هو عدد الدورات في الثانية: f = 10 / 5 = 2 Hz، والزمن الدوري هو مقلوب التردد: T = 1/f = 0.5 ثانية.',
  },
  {
    question:
      'يدور قرص بسرعة زاوية ثابتة ω = 2 راد/ث، وُضعت عليه قطعة صغيرة على بُعد r = 3 م من المركز. ما مقدار سرعتها الخطية v وتسارعها المركزي a_c؟',
    options: [
      'v = 6 م/ث و a_c = 12 م/ث²',
      'v = 6 م/ث و a_c = 6 م/ث²',
      'v = 1.5 م/ث و a_c = 12 م/ث²',
      'v = 12 م/ث و a_c = 6 م/ث²',
    ],
    correctIndex: 0,
    explanation:
      'السرعة الخطية v = ωr = 2 × 3 = 6 م/ث، والتسارع المركزي a_c = ω²r = 2² × 3 = 12 م/ث².',
  },
  {
    question:
      'وفق علاقة السرعة المدارية v = √(GM/r) لقمر صناعي في مدار دائري حول الأرض، ماذا يحدث لسرعته المدارية وزمنه الدوري عند نقله إلى مدار أعلى (نصف قطر r أكبر)؟',
    options: [
      'تزداد سرعته المدارية ويقلّ زمنه الدوري',
      'تقلّ سرعته المدارية ويزداد زمنه الدوري',
      'تبقى سرعته المدارية ثابتة لأن كتلة الأرض لم تتغيّر',
      'تزداد سرعته المدارية ويبقى زمنه الدوري ثابتاً',
    ],
    correctIndex: 1,
    explanation:
      'بما أن v = √(GM/r) تتناسب عكسياً مع √r، فكلما ارتفع المدار قلّت السرعة المدارية وزاد محيط المدار معاً، مما يجعل الزمن الدوري T = 2πr/v يزداد بوضوح.',
  },
  {
    question:
      'يدور قمران صناعيان في المدار الدائري نفسه حول الأرض، لكن كتلة القمر الثاني ضعف كتلة القمر الأول (m₂ = 2m₁). كيف تقارَن سرعتاهما المداريتان؟',
    options: [
      'سرعة القمر الأثقل ضعف سرعة القمر الأخف',
      'سرعة القمر الأثقل نصف سرعة القمر الأخف',
      'لهما السرعة المدارية نفسها تماماً',
      'سرعة القمر الأثقل تساوي √2 ضعف سرعة القمر الأخف',
    ],
    correctIndex: 2,
    explanation:
      'عند مساواة الجاذبية بالقوة المركزية (GMm/r² = mv²/r) تُختصر كتلة القمر m من الطرفين، فتصبح v = √(GM/r) مستقلة عن كتلة القمر الصناعي.',
  },
  {
    question:
      'ما الخاصية المميّزة للقمر الصناعي في «المدار الجغرافي الثابت» (على ارتفاع نحو 35,786 كم فوق سطح الأرض عند خط الاستواء)؟',
    options: [
      'يساوي زمنه الدوري 24 ساعة فيبدو ثابتاً فوق النقطة نفسها على سطح الأرض',
      'لا تؤثر فيه جاذبية الأرض إطلاقاً',
      'تكون سرعته المدارية صفراً بالنسبة لمركز الأرض',
      'يدور حول الأرض مرة كل 90 دقيقة',
    ],
    correctIndex: 0,
    explanation:
      'في المدار الجغرافي الثابت يتطابق الزمن الدوري للقمر مع زمن دوران الأرض حول محورها (نحو 24 ساعة)، فيبدو ثابتاً في السماء بالنسبة للمراقب على سطح الأرض.',
  },
  {
    question: 'في البندول المخروطي، ما القوة التي توفّر القوة المركزية اللازمة لإبقاء الكرة في مسارها الدائري الأفقي؟',
    options: [
      'المركبة الأفقية لقوة شدّ الخيط (T·sinθ)',
      'المركبة الرأسية لقوة شدّ الخيط (T·cosθ)',
      'وزن الكرة (mg) وحده',
      'قوة الاحتكاك مع الهواء',
    ],
    correctIndex: 0,
    explanation:
      'تتزن المركبة الرأسية لشدّ الخيط مع الوزن (T·cosθ = mg)، بينما تتجه المركبة الأفقية للشدّ (T·sinθ) نحو مركز الدائرة وتوفّر القوة المركزية (T·sinθ = mω²r).',
  },
  {
    question: 'في البندول المخروطي أثناء دورانه بزاوية مخروط θ > 0، كيف يقارَن مقدار شدّ الخيط T بوزن الكرة mg؟',
    options: [
      'شدّ الخيط أكبر دائماً من الوزن لأن T = m√((ω²r)² + g²)',
      'شدّ الخيط أصغر دائماً من الوزن',
      'شدّ الخيط يساوي الوزن دائماً مهما كانت السرعة',
      'شدّ الخيط يساوي صفراً عند ثبات السرعة الزاوية',
    ],
    correctIndex: 0,
    explanation:
      'شدّ الخيط يحمل الوزن رأسياً (T·cosθ = mg) ويوفّر القوة المركزية أفقياً (T·sinθ = mω²r) معاً؛ لذا T = m√((ω²r)² + g²) = mg/cosθ، وهو أكبر دائماً من mg عندما θ > 0.',
  },
  {
    question:
      'إذا تضاعفت كتلة الجسم المتحرك في مسار دائري مع ثبات نصف القطر r والسرعة الزاوية ω، فماذا يحدث لكلٍّ من التسارع المركزي a_c والقوة المركزية F_c؟',
    options: [
      'يبقى التسارع المركزي a_c ثابتاً وتتضاعف القوة المركزية F_c إلى الضعف',
      'يتضاعف كلٌّ من a_c و F_c إلى الضعف',
      'يبقى كلٌّ من a_c و F_c ثابتاً',
      'يقلّ التسارع المركزي إلى النصف وتبقى القوة المركزية ثابتة',
    ],
    correctIndex: 0,
    explanation:
      'التسارع المركزي a_c = ω²r لا يعتمد على الكتلة فيبقى ثابتاً، بينما القوة المركزية F_c = m·a_c تتناسب طردياً مع الكتلة فتتضاعف عند مضاعفة m.',
  },
];

const MODE_LABEL: Record<CircularMode, string> = {
  uniform: 'حركة دائرية منتظمة',
  conical: 'البندول المخروطي',
  orbit: 'مدار قمر صناعي',
};

const CircularMotion3D = () => {
  const [mode, setMode] = useState<CircularMode>('uniform');
  const [radius, setRadius] = useState(2);
  const [orbitRadius, setOrbitRadius] = useState(7000);
  const [omega, setOmega] = useState(2);
  const [mass, setMass] = useState(1);

  const [playing, setPlaying] = useState(true);
  const [timeScale, setTimeScale] = useState(1);
  const [showVectors, setShowVectors] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [released, setReleased] = useState(false);
  const [view, setView] = useState<SimView>('default');
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const [challenge, setChallenge] = useState<CentripetalChallenge | null>(null);

  const params = useMemo(
    () => ({ mode, radius: mode === 'orbit' ? orbitRadius : radius, omega, mass }),
    [mode, radius, orbitRadius, omega, mass]
  );
  const stats = useMemo(() => computeCircular(params), [params]);
  const worldRadius = useMemo(() => sceneRadius(params), [params]);
  const sweep = useMemo(() => radiusSweep(params), [params]);
  const challengeSpec = useMemo(() => getCentripetalChallengeSpec(mode), [mode]);

  const { entries, record, clear } = useSimNotebook('circular-3d');

  const reset = () => {
    setReleased(false);
    setResetKey((k) => k + 1);
    setPlaying(true);
  };

  const changeMode = (m: CircularMode) => {
    setMode(m);
    setReleased(false);
    setResetKey((k) => k + 1);
    setChallenge(null);
  };

  const newChallenge = () => setChallenge(generateCentripetalChallenge(mode, stats.ac));

  const challengeError = challenge === null ? null : Math.abs(stats.ac - challenge.target);
  const challengeSolved =
    challenge !== null && challengeError !== null && challengeError <= challenge.tolerance;

  const scene = (
    <SimQualityGate>
      <SimCanvas cameraPosition={[10, 7, 14]} environment={mode === 'orbit' ? 'night' : 'city'}>
        <Suspense fallback={null}>
          <CircularScene3D
            mode={mode}
            radius={params.radius}
            stats={stats}
            worldRadius={worldRadius}
            playing={playing}
            timeScale={timeScale}
            showVectors={showVectors}
            showTrail={showTrail}
            released={released}
            view={view}
            autoRotate={autoRotate}
            resetKey={resetKey}
          />
        </Suspense>
      </SimCanvas>
      <SimHUD
        title="قراءات حيّة"
        readings={[
          { label: 'السرعة v', value: stats.v.toFixed(2), unit: 'م/ث', tone: 'success' },
          { label: 'التسارع a_c', value: stats.ac.toFixed(2), unit: 'م/ث²', tone: 'primary' },
          { label: 'القوة F_c', value: stats.fc.toFixed(2), unit: 'N' },
          { label: 'الزمن الدوري', value: stats.period.toFixed(2), unit: 'ث' },
          { label: 'التردد', value: stats.frequency.toFixed(3), unit: 'Hz' },
          { label: 'عدد g', value: stats.gForce.toFixed(2), unit: 'g', tone: 'warning' },
        ]}
      />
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
          <Tabs value={mode} onValueChange={(v) => changeMode(v as CircularMode)} dir="rtl">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="uniform" className="text-xs">منتظمة</TabsTrigger>
              <TabsTrigger value="conical" className="text-xs">مخروطي</TabsTrigger>
              <TabsTrigger value="orbit" className="text-xs">مدار</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2">
            <Button className="min-h-11 flex-1 gap-2" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف' : 'تشغيل'}
            </Button>
            <Button
              variant="outline"
              className="min-h-11 min-w-11"
              onClick={reset}
              title="إعادة ضبط التجربة"
              aria-label="إعادة ضبط التجربة"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {mode !== 'orbit' && (
            <Button
              variant={released ? 'default' : 'secondary'}
              className="min-h-11 w-full gap-2 whitespace-normal text-center"
              onClick={() => setReleased((r) => !r)}
            >
              <Scissors className="h-4 w-4 shrink-0" />
              {released ? 'إعادة ربط الخيط' : 'اقطع الخيط (اختبر القصور الذاتي)'}
            </Button>
          )}

          {mode === 'orbit' ? (
            <div className="space-y-2">
              <Label className="flex justify-between text-xs">
                <span>نصف قطر المدار من مركز الأرض</span>
                <span className="font-mono text-primary">{orbitRadius} كم</span>
              </Label>
              <Slider
                value={[orbitRadius]}
                min={CIRCULAR_LIMITS.orbitRadiusKm.min}
                max={CIRCULAR_LIMITS.orbitRadiusKm.max}
                step={CIRCULAR_LIMITS.orbitRadiusKm.step}
                onValueChange={([v]) => setOrbitRadius(v)}
              />
              <p className="text-[0.7rem] text-muted-foreground">
                الارتفاع عن السطح: {stats.altitudeKm.toFixed(0)} كم
                {Math.abs(stats.altitudeKm - 35786) < 700 && ' — مدار ثابت بالنسبة للأرض!'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>نصف القطر r</span>
                  <span className="font-mono text-primary">{radius.toFixed(2)} م</span>
                </Label>
                <Slider
                  value={[radius]}
                  min={CIRCULAR_LIMITS.radius.min}
                  max={CIRCULAR_LIMITS.radius.max}
                  step={CIRCULAR_LIMITS.radius.step}
                  onValueChange={([v]) => setRadius(v)}
                />
              </div>

              <div className="space-y-2">
                <Label className="flex justify-between text-xs">
                  <span>السرعة الزاوية ω</span>
                  <span className="font-mono text-primary">{omega.toFixed(2)} راد/ث</span>
                </Label>
                <Slider
                  value={[omega]}
                  min={CIRCULAR_LIMITS.omega.min}
                  max={CIRCULAR_LIMITS.omega.max}
                  step={CIRCULAR_LIMITS.omega.step}
                  onValueChange={([v]) => setOmega(v)}
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>الكتلة m</span>
              <span className="font-mono text-primary">{mass.toFixed(1)} كغم</span>
            </Label>
            <Slider
              value={[mass]}
              min={CIRCULAR_LIMITS.mass.min}
              max={CIRCULAR_LIMITS.mass.max}
              step={CIRCULAR_LIMITS.mass.step}
              onValueChange={([v]) => setMass(v)}
            />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>سرعة العرض</span>
              <span className="font-mono text-primary">{timeScale}×</span>
            </Label>
            <Slider value={[timeScale]} min={0.1} max={3} step={0.1} onValueChange={([v]) => setTimeScale(v)} />
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs">إظهار المتجهات</Label>
              <Switch checked={showVectors} onCheckedChange={setShowVectors} />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">أثر الحركة</Label>
              <Switch checked={showTrail} onCheckedChange={setShowTrail} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">النتائج المحسوبة</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-center">
          {[
            { l: 'السرعة الخطية', v: `${stats.v.toFixed(2)} م/ث` },
            { l: 'التسارع المركزي', v: `${stats.ac.toFixed(2)} م/ث²` },
            { l: 'القوة المركزية', v: `${stats.fc.toFixed(2)} N` },
            { l: 'الزمن الدوري', v: `${stats.period.toFixed(2)} ث` },
            { l: 'الدورات/دقيقة', v: `${stats.rpm.toFixed(1)} rpm` },
            { l: 'طاقة الحركة', v: `${stats.ke.toFixed(1)} J` },
            ...(mode === 'conical'
              ? [
                  { l: 'زاوية المخروط', v: `${stats.coneAngle.toFixed(1)}°` },
                  { l: 'طول الخيط', v: `${stats.stringLength.toFixed(2)} م` },
                  { l: 'شدّ الخيط', v: `${stats.tension.toFixed(2)} N` },
                ]
              : []),
            ...(mode === 'orbit'
              ? [
                  { l: 'الارتفاع', v: `${stats.altitudeKm.toFixed(0)} كم` },
                  { l: 'زمن الدورة', v: `${(stats.period / 60).toFixed(1)} دقيقة` },
                ]
              : []),
          ].map((r) => (
            <div key={r.l} className="rounded-lg bg-muted/40 p-2">
              <div className="text-[0.7rem] text-muted-foreground">{r.l}</div>
              <div className="font-mono text-sm font-bold">{r.v}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      <LiveAILabCoPilot
        experimentName="الحركة الدائرية والقوة المركزية"
        currentMetrics={{
          mode: MODE_LABEL[mode],
          radius: mode === 'orbit' ? orbitRadius : radius,
          omega: stats.omega,
          v: Number(stats.v.toFixed(2)),
          ac: Number(stats.ac.toFixed(2)),
          fc: Number(stats.fc.toFixed(2)),
          period: Number(stats.period.toFixed(2)),
          released: released,
        }}
        hint="لاحظ أن مضاعفة السرعة الزاوية ω يضاعف التسارع المركزي 4 أضعاف لأن a_c = ω²r. عند قطع الخيط، ينطلق الجسم مماسياً في خط مستقيم بفعل القصور الذاتي."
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
          في الحركة الدائرية المنتظمة يبقى مقدار السرعة ثابتاً بينما يتغيّر اتجاهها باستمرار، وهذا التغيّر في
          الاتجاه هو بحدّ ذاته تسارع يُسمّى التسارع المركزي ويتجه دائماً نحو المركز. القوة المسبّبة له ليست
          نوعاً جديداً من القوى، بل هي محصّلة قوى حقيقية: شدّ خيط، أو احتكاك إطارات، أو جاذبية.
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { t: 'السرعة الخطية', f: 'v = ω · r = 2πr / T' },
            { t: 'التسارع المركزي', f: 'a_c = v² / r = ω² r' },
            { t: 'القوة المركزية', f: 'F_c = m ω² r' },
            { t: 'البندول المخروطي', f: 'tan θ = ω² r / g' },
            { t: 'شدّ الخيط المخروطي', f: 'T = m √((ω²r)² + g²)' },
            { t: 'سرعة المدار', f: 'v = √(GM / r)' },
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
          جرّب زر «اقطع الخيط»: ستلاحظ أنّ الجسم لا يندفع للخارج شعاعياً كما يتصوّر كثيرون، بل يستمر على
          خط مماسي مستقيم — دليل مباشر على قانون نيوتن الأول وعلى أنّ «القوة الطاردة المركزية» قوة وهمية.
        </p>
      </CardContent>
    </Card>
  );

  const charts = (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          {mode === 'orbit' ? 'تأثير نصف قطر المدار على v و a_c و F_c' : 'تأثير نصف القطر عند ثبات ω'}
        </CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sweep} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="radius" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <RLine type="monotone" dataKey="التسارع المركزي" stroke="#ef4444" dot={false} strokeWidth={2} />
            <RLine type="monotone" dataKey="السرعة" stroke="#22c55e" dot={false} strokeWidth={2} />
            <RLine type="monotone" dataKey="القوة المركزية" stroke="#38bdf8" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );

  const challengeCard = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Trophy className="h-5 w-5 text-primary" />
          تحدّي: اضبط التسارع المركزي
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          {mode === 'orbit'
            ? `سيُعطيك النظام قيمة مطلوبة للتسارع المركزي ضمن نطاق المدار (${challengeSpec.minAc.toFixed(2)} – ${challengeSpec.maxAc.toFixed(2)} م/ث²). اضبط نصف قطر المدار للوصول إليها بفارق أقل من ${challengeSpec.tolerance} م/ث².`
            : `سيُعطيك النظام قيمة مطلوبة للتسارع المركزي. اضبط نصف القطر والسرعة الزاوية للوصول إليها بفارق أقل من ${challengeSpec.tolerance} م/ث².`}
        </p>
        <Button onClick={newChallenge} className="gap-2">
          <Trophy className="h-4 w-4" /> تحدٍّ جديد
        </Button>
        {challenge !== null && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span>الهدف المطلوب</span>
              <Badge variant="secondary" className="font-mono">
                {challenge.target.toFixed(challenge.decimals)} م/ث²
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>قيمتك الحالية</span>
              <span className="font-mono font-bold">{stats.ac.toFixed(2)} م/ث²</span>
            </div>
            <div
              className={`rounded-md border p-2 text-center font-bold ${
                challengeSolved
                  ? 'border-primary/30 bg-primary/15 text-primary'
                  : 'border-border bg-muted text-foreground'
              }`}
            >
              {challengeSolved
                ? `أحسنت! الفارق ${challengeError?.toFixed(2)} م/ث² فقط.`
                : `الفارق ${challengeError?.toFixed(2)} م/ث² — واصل الضبط.`}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <SimLessonShell
      title="الحركة الدائرية ثلاثية الأبعاد"
      subtitle="حركة دائرية منتظمة، بندول مخروطي، ومدارات فضائية"
      icon={<Orbit className="h-8 w-8 text-primary" />}
      objectives={[
        'تمييز اتجاه السرعة المماسية عن اتجاه التسارع المركزي',
        'اشتقاق العلاقة a_c = ω²r وتطبيقها عددياً',
        'تفسير ما يحدث عند زوال القوة المركزية (قطع الخيط)',
        'ربط الحركة الدائرية بالمدارات الفضائية والبندول المخروطي',
      ]}
      concepts={['السرعة الزاوية', 'التسارع المركزي', 'القصور الذاتي', 'البندول المخروطي', 'السرعة المدارية']}
      steps={[
        'اختر النمط: حركة منتظمة أو بندول مخروطي أو مدار قمر صناعي.',
        'ثبّت ω وغيّر نصف القطر، وسجّل قيمة a_c في كل مرة.',
        'ثبّت r وضاعف ω، ولاحظ أنّ a_c تتضاعف أربع مرات.',
        'فعّل «اقطع الخيط» وراقب اتجاه انطلاق الجسم.',
        'في نمط المدار، ابحث عن الارتفاع الذي يعطي زمن دورة 24 ساعة (المدار الجغرافي الثابت).',
        'سجّل قراءاتك في الدفتر وصدّرها كملف CSV لتحليلها.',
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
          fileName="circular-motion-3d"
          onRecord={() =>
            record({
              'النمط': MODE_LABEL[mode],
              'نصف القطر r': mode === 'orbit' ? `${orbitRadius} كم` : `${radius.toFixed(2)} م`,
              'ω (راد/ث)': stats.omega.toFixed(4),
              'm (كغم)': mass.toFixed(1),
              'v (م/ث)': stats.v.toFixed(2),
              'a_c (م/ث²)': stats.ac.toFixed(2),
              'F_c (نيوتن)': stats.fc.toFixed(2),
              'T (ث)': stats.period.toFixed(2),
            })
          }
        />
      }
    />
  );
};

export default CircularMotion3D;
