import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Target, Play, Pause, RotateCcw, Trophy, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  GRAVITY_PRESETS,
  ProjectileSample,
  analyticRange,
  computeStats,
  simulateTrajectory,
} from '@/lib/sim-physics/projectile';

const ProjectileScene3D = lazy(() =>
  import('@/components/simulations3d/projectile/ProjectileScene3D').then((m) => ({
    default: m.ProjectileScene3D,
  }))
);

const QUIZ: SimQuizQuestion[] = [
  {
    question: 'في غياب مقاومة الهواء، أي زاوية إطلاق تُعطي أكبر مدى أفقي من مستوى الأرض؟',
    options: ['30°', '45°', '60°', '75°'],
    correctIndex: 1,
    explanation: 'المدى R = v²sin(2θ)/g يبلغ أقصاه عندما sin(2θ)=1 أي θ = 45°.',
  },
  {
    question: 'ماذا يحدث للمركبة الأفقية للسرعة أثناء الطيران في الفراغ؟',
    options: ['تزداد', 'تنقص', 'تبقى ثابتة', 'تتغير عشوائياً'],
    correctIndex: 2,
    explanation: 'لا توجد قوة أفقية في الفراغ، لذلك vₓ ثابتة والتسارع يؤثر رأسياً فقط.',
  },
  {
    question: 'عند تفعيل مقاومة الهواء، كيف يتغيّر شكل المسار مقارنة بالقطع المكافئ؟',
    options: [
      'يبقى متماثلاً تماماً',
      'يصبح غير متماثل ويقصر فرع الهبوط',
      'يصبح خطاً مستقيماً',
      'يرتفع أكثر',
    ],
    correctIndex: 1,
    explanation: 'المقاومة تستهلك الطاقة، فيصبح فرع الهبوط أقصر وأكثر انحداراً — مسار غير متماثل.',
  },
  {
    question: 'إذا أطلقنا نفس الجسم على القمر (g = 1.62 م/ث²) بدل الأرض، فإن زمن التحليق:',
    options: ['يقلّ', 'لا يتغير', 'يزداد كثيراً', 'يصبح صفراً'],
    correctIndex: 2,
    explanation: 'زمن التحليق يتناسب عكسياً مع g، وبما أن جاذبية القمر أضعف بنحو 6 مرات يزداد الزمن.',
  },
  {
    question: 'الطاقة الميكانيكية الكلية في الفراغ خلال الطيران:',
    options: ['تزداد', 'تنقص', 'محفوظة', 'تتحول إلى حرارة'],
    correctIndex: 2,
    explanation: 'بغياب قوى غير محافظة (مثل المقاومة) تبقى طاقة الحركة + الوضع ثابتة.',
  },
  {
    question: 'تُعدّ حركة المقذوف في بعدين (في الفراغ) تركيباً لحركتين مستقلتين هما:',
    options: [
      'حركة أفقية بسرعة ثابتة وحركة رأسية بتسارع جاذبية ثابت',
      'حركة أفقية متسارعة وحركة رأسية بسرعة ثابتة',
      'حركتان متسارعتان بالتساوي في الاتجاهين الأفقي والرأسي',
      'حركتان منتظمتان بسرعة ثابتة في كلا الاتجاهين',
    ],
    correctIndex: 0,
    explanation:
      'في الفراغ لا توجد قوة أفقية فتكون الحركة الأفقية منتظمة (vₓ ثابتة)، بينما تؤثر الجاذبية رأسياً فقط فتجعل الحركة الرأسية بتسارع ثابت مقداره g نحو الأسفل.',
  },
  {
    question: 'إذا أُطلق جسم بسرعة ابتدائية v₀ وزاوية θ مع الأفق، فإن المركبتين الابتدائيتين للسرعة هما:',
    options: [
      'vₓ = v₀·sinθ و vᵧ = v₀·cosθ',
      'vₓ = v₀·cosθ و vᵧ = v₀·sinθ',
      'vₓ = v₀·tanθ و vᵧ = v₀',
      'vₓ = v₀ و vᵧ = 0 دائماً',
    ],
    correctIndex: 1,
    explanation:
      'بتحليل متجه السرعة الابتدائية v₀ بزاوية θ مع المحور الأفقي نحصل على vₓ = v₀·cosθ أفقياً و vᵧ = v₀·sinθ رأسياً.',
  },
  {
    question: 'عند وصول المقذوف (المُطلق بزاوية 0° < θ < 90° في الفراغ) إلى أقصى ارتفاع، ماذا يحدث لسرعته؟',
    options: [
      'تساوي صفراً بالكامل',
      'تنعدم المركبة الأفقية وتبقى الرأسية عظمى',
      'تنعدم المركبة الرأسية وتبقى السرعة مساوية للمركبة الأفقية vₓ',
      'تصل سرعته الكلية إلى قيمتها العظمى',
    ],
    correctIndex: 2,
    explanation:
      'عند القمة تتوقف الحركة الصاعدة لحظياً فتصبح vᵧ = 0، بينما تستمر المركبة الأفقية vₓ = v₀·cosθ كما هي، لذا لا تنعدم السرعة الكلية إلا في الإطلاق الرأسي (90°).',
  },
  {
    question: 'ما مقدار واتجاه تسارع المقذوف في الفراغ عند لحظة وصوله إلى أقصى ارتفاع؟',
    options: [
      'يساوي صفراً لأن السرعة الرأسية منعدمة',
      'يساوي g ويتجه رأسياً نحو الأسفل',
      'يساوي g ويتجه رأسياً نحو الأعلى',
      'يساوي g ويتجه أفقياً مع اتجاه الحركة',
    ],
    correctIndex: 1,
    explanation:
      'تؤثر قوة الجاذبية على المقذوف باستمرار طوال مساره، لذلك يبقى التسارع ثابتاً يساوي g نحو الأسفل حتى عند أقصى ارتفاع.',
  },
  {
    question: 'في الفراغ ومن مستوى الأرض نفسه، أي زوج من زوايا الإطلاق يُعطي المدى الأفقي نفسه عند ثبات السرعة الابتدائية؟',
    options: ['20° و 40°', '30° و 60°', '45° و 90°', '15° و 45°'],
    correctIndex: 1,
    explanation:
      'الزوايا المتتامة (مجموعها 90° مثل 30° و 60°) تعطي نفس قيمة sin(2θ)، وبالتالي نفس المدى الأفقي R، مع اختلاف أقصى ارتفاع وزمن التحليق.',
  },
  {
    question:
      'إذا ضاعفنا السرعة الابتدائية v₀ للمقذوف إلى الضعف (2v₀) مع ثبات الزاوية والجاذبية في الفراغ ومن مستوى الأرض، فإن المدى الأفقي R:',
    options: [
      'يزداد إلى الضعف (2R)',
      'يزداد إلى أربعة أضعاف (4R)',
      'يبقى كما هو',
      'يقلّ إلى النصف (R/2)',
    ],
    correctIndex: 1,
    explanation:
      'من العلاقة R = v₀²·sin(2θ)/g يتناسب المدى طردياً مع مربع السرعة الابتدائية، فعند مضاعفة v₀ يتضاعف المدى 2² = 4 مرات.',
  },
  {
    question:
      'عند إطلاق مقذوفين بالسرعة الابتدائية نفسها في الفراغ (أحدهما بزاوية 30° والآخر بزاوية 60°)، أي العبارات التالية صحيحة؟',
    options: [
      'زاوية 30° تصل إلى ارتفاع أكبر وزمن تحليق أطول',
      'زاوية 60° تصل إلى ارتفاع أكبر وزمن تحليق أطول مع نفس المدى الأفقي',
      'كلاهما يصل إلى نفس أقصى ارتفاع تماماً',
      'زاوية 60° لها مدى أفقي أكبر بكثير من 30°',
    ],
    correctIndex: 1,
    explanation:
      'المركبة الرأسية v₀·sinθ أكبر عند 60° منها عند 30°، لذلك يكون أقصى ارتفاع وزمن التحليق أكبر عند 60°، بينما يتساوى المدى لأن 30° + 60° = 90°.',
  },
  {
    question: 'ما الشكل الهندسي لمسار مقذوف أُطلق بزاوية مائلة في مجال جاذبية منتظم وبغياب مقاومة الهواء؟',
    options: ['قوس دائري', 'قطع مكافئ (Parabola)', 'خط مستقيم مائل', 'قطع زائد'],
    correctIndex: 1,
    explanation:
      'بحذف الزمن t من معادلتي الموضع x = v₀cosθ·t و y = h + v₀sinθ·t − ½gt² نحصل على معادلة تربيعية في x تمثّل قطعاً مكافئاً.',
  },
  {
    question:
      'إذا أُطلقت كرة أفقياً (θ = 0°) من ارتفاع h، وفي اللحظة نفسها أُسقطت كرة أخرى من السكون من الارتفاع نفسه في الفراغ، فأيهما تصل الأرض أولاً؟',
    options: [
      'الكرة الساقطة رأسياً تصل أولاً لأنها تقطع مسافة أقصر',
      'الكرة المُطلقة أفقياً تصل أولاً بسبب سرعتها',
      'تصلان إلى الأرض في اللحظة نفسها',
      'الكرة الأثقل كتلة تصل أولاً دائماً',
    ],
    correctIndex: 2,
    explanation:
      'الحركة الرأسية مستقلة عن الأفقية؛ كلا الكرتين تبدأ بسرعة رأسية ابتدائية vᵧ = 0 وتتسارعان بنفس التسارع g، فيكون زمن السقوط √(2h/g) متساوياً لهما.',
  },
  {
    question:
      'عند إطلاق مقذوف من ارتفاع كبير فوق مستوى الأرض (h > 0) في الفراغ، فإن الزاوية التي تُعطي أكبر مدى أفقي تصبح:',
    options: [
      'أكبر من 45°',
      'أقل من 45°',
      'تساوي 45° دائماً مهما كان الارتفاع',
      'تساوي 90°',
    ],
    correctIndex: 1,
    explanation:
      'وجود ارتفاع ابتدائي يمنح المقذوف زمناً إضافياً للتحليق أصلاً، لذا يستفيد المدى أكثر من زيادة المركبة الأفقية v₀·cosθ عبر تقليل الزاوية إلى ما دون 45°.',
  },
  {
    question:
      'في الفراغ، إذا ضاعفنا كتلة المقذوف من 1 كغم إلى 4 كغم مع تثبيت السرعة الابتدائية والزاوية والارتفاع، ماذا يحدث للمدى الأفقي وطاقة الحركة الابتدائية؟',
    options: [
      'يقل المدى إلى الربع وتبقى طاقة الحركة ثابتة',
      'يزداد المدى 4 مرات وتزداد طاقة الحركة 4 مرات',
      'يبقى المدى ثابتاً وتزداد طاقة الحركة الابتدائية 4 مرات',
      'يتضاعف المدى وتقل طاقة الحركة للنصف',
    ],
    correctIndex: 2,
    explanation:
      'معادلات الحركة في الفراغ لا تعتمد على الكتلة فيبقى المسار والمدى دون تغيير، أما طاقة الحركة KE = ½mv² فتتناسب طردياً مع الكتلة فتزداد 4 مرات.',
  },
  {
    question:
      'في الفراغ، عند أي نقطة في مسار المقذوف تكون طاقة الوضع الجاذبية في قيمتها العظمى وطاقة الحركة في قيمتها الصغرى؟',
    options: [
      'عند نقطة الإطلاق',
      'عند أقصى ارتفاع في المسار',
      'قبل الارتطام بالأرض مباشرة',
      'في منتصف فرع الصعود',
    ],
    correctIndex: 1,
    explanation:
      'بما أن طاقة الوضع PE = mgy تتناسب مع الارتفاع y، فهي تبلغ أقصاها عند القمة، وبموجب حفظ الطاقة الميكانيكية تكون طاقة الحركة عندها في أدنى قيمة لها.',
  },
  {
    question:
      'عند إطلاق مقذوف من مستوى الأرض (h = 0) بسرعة v₀ وزاوية θ في الفراغ، ما مقدار سرعته لحظة عودته إلى مستوى الأرض؟',
    options: [
      'أكبر من v₀ بسبب الجاذبية',
      'أقل من v₀ لأن السرعة الرأسية تتناقص',
      'تساوي v₀ تماماً وتكون زاوية الارتطام مساوية لـ θ',
      'تساوي v₀·cosθ فقط',
    ],
    correctIndex: 2,
    explanation:
      'لتماثل القطع المكافئ وحفظ الطاقة الميكانيكية في الفراغ، يعود الجسم إلى مستوى الإطلاق بنفس مقدار السرعة الابتدائية v₀ وبزاوية هبوط مساوية لزاوية الإطلاق θ.',
  },
  {
    question:
      'إذا أجرينا التجربة نفسها على كوكب المشتري (g = 24.79 م/ث²) مقارنة بالأرض (g = 9.81 م/ث²) بنفس السرعة والزاوية في الفراغ، فماذا يحدث للمدى وأقصى ارتفاع؟',
    options: [
      'يزداد كلاهما إلى أكثر من الضعف',
      'يقلّ كلاهما إلى أقل من النصف',
      'يزداد المدى ويقل أقصى ارتفاع',
      'لا يتغير أي منهما',
    ],
    correctIndex: 1,
    explanation:
      'كل من المدى R = v₀²sin(2θ)/g وأقصى ارتفاع H = (v₀sinθ)²/(2g) يتناسب عكسياً مع g؛ وبما أن جاذبية المشتري تفوق ضعف جاذبية الأرض بنحو 2.5 مرة، يقل كلاهما إلى أقل من النصف.',
  },
  {
    question:
      'عند زيادة معامل مقاومة الهواء (k) في المحاكاة، ماذا تلاحظ في منحنى الطاقة الكلية والمدى الأفقي للمقذوف؟',
    options: [
      'تبقى الطاقة الكلية ثابتة ويزداد المدى الأفقي',
      'تتناقص الطاقة الميكانيكية تدريجياً ويقل المدى الأفقي مقارنة بالمسار المثالي',
      'تزداد الطاقة الميكانيكية ويقل زمن التحليق',
      'تقل طاقة الوضع فقط بينما يبقى المدى مساوياً للمدى النظري',
    ],
    correctIndex: 1,
    explanation:
      'مقاومة الهواء قوة غير محافظة تبذل شغلاً سالباً يبدّد جزءاً من الطاقة الميكانيكية، مما يقلّص السرعة والمدى وأقصى ارتفاع مقارنة بالمسار المثالي في الفراغ.',
  },
  {
    question:
      'أُطلق مقذوف من مستوى الأرض بسرعة ابتدائية v₀ = 20 م/ث وزاوية 30° في الفراغ (اعتبر g = 10 م/ث² و sin 30° = 0.5). ما زمن التحليق الكلي؟',
    options: ['1 ثانية', '2 ثانية', '4 ثوانٍ', '10 ثوانٍ'],
    correctIndex: 1,
    explanation:
      'زمن التحليق من مستوى الأرض T = 2v₀·sinθ / g = (2 × 20 × 0.5) / 10 = 2 ثانية.',
  },
  {
    question:
      'أُطلق جسم من مستوى الأرض بسرعة v₀ = 20 م/ث وزاوية 45° في الفراغ (اعتبر g = 10 م/ث²). ما المدى الأفقي التقريبي R؟',
    options: ['20 م', '40 م', '80 م', '10 م'],
    correctIndex: 1,
    explanation:
      'من العلاقة R = v₀²·sin(2θ)/g نجد R = (20² × sin 90°) / 10 = 400 / 10 = 40 متراً.',
  },
  {
    question:
      'عند إطلاق مقذوف من مستوى الأرض (h = 0) في الفراغ، كيف يقارَن زمن الصعود إلى أقصى ارتفاع بزمن الهبوط إلى الأرض؟',
    options: [
      'زمن الصعود أكبر دائماً من زمن الهبوط',
      'زمن الهبوط أكبر لأن السرعة تزداد أثناء النزول',
      'زمن الصعود يساوي زمن الهبوط، ويبلغ المقذوف القمة عند نصف زمن التحليق',
      'لا توجد علاقة ثابتة بين الزمنين',
    ],
    correctIndex: 2,
    explanation:
      'بسبب تماثل القطع المكافئ وثبات تسارع الجاذبية g في الفراغ عند h = 0، يساوي زمن الصعود v₀sinθ/g زمن الهبوط تماماً، وتقع القمة عند منتصف زمن التحليق.',
  },
  {
    question:
      'إذا اخترت بيئة «الفضاء» (g = 0) في المحاكاة بدون مقاومة هواء، فكيف يتحرك المقذوف بعد إطلاقه؟',
    options: [
      'يسقط رأسياً نحو الأسفل فوراً',
      'يتحرك في خط مستقيم وبسرعة ثابتة في اتجاه الإطلاق',
      'يرسم قطعاً مكافئاً أضيق مما على الأرض',
      'يتوقف تلقائياً بعد قطع مسافة قصيرة',
    ],
    correctIndex: 1,
    explanation:
      'عند انعدام الجاذبية ومقاومة الهواء تكون محصلة القوى المؤثرة صفراً، فيستمر الجسم وفق قانون نيوتن الأول بالحركة في خط مستقيم وبسرعة ثابتة.',
  },
  {
    question:
      'في المحاكاة ثلاثية الأبعاد، ماذا يحدث للمدى الأفقي وأقصى ارتفاع عند تغيير زاوية «الاتجاه الأفقي» (السمت) مع ثبات السرعة وزاوية الإطلاق؟',
    options: [
      'يتغيّر اتجاه المسار في المستوى الأفقي فقط، بينما يبقى المدى وأقصى ارتفاع ثابتين',
      'يزداد أقصى ارتفاع كلما كبرت زاوية الاتجاه الأفقي',
      'يقل المدى الأفقي إلى النصف عند الانحراف جانبياً',
      'تتغيّر قيمة تسارع الجاذبية g تلقائياً',
    ],
    correctIndex: 0,
    explanation:
      'تغيير الاتجاه الأفقي يدوّر مستوى الحركة حول المحور الرأسي دون تغيير المركبة الرأسية vᵧ أو مقدار السرعة الأفقية الكلية، لذا يبقى المدى وأقصى ارتفاع وزمن التحليق دون تغيير.',
  },
];

const ProjectileMotion3D = () => {
  const [speed, setSpeed] = useState(30);
  const [angle, setAngle] = useState(45);
  const [azimuth, setAzimuth] = useState(0);
  const [height, setHeight] = useState(0);
  const [mass, setMass] = useState(1);
  const [drag, setDrag] = useState(0);
  const [planet, setPlanet] = useState('earth');

  const [playing, setPlaying] = useState(false);
  const [timeScale, setTimeScale] = useState(1);
  const [showVectors, setShowVectors] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [showIdeal, setShowIdeal] = useState(true);
  const [view, setView] = useState<SimView>('default');
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const [live, setLive] = useState<ProjectileSample | null>(null);
  const [challengeTarget, setChallengeTarget] = useState<number | null>(null);
  const [challengeResult, setChallengeResult] = useState<{ hit: boolean; message: string } | null>(null);
  const liveRef = useRef<ProjectileSample | null>(null);

  const gravity = GRAVITY_PRESETS[planet].g;

  const samples = useMemo(
    () => simulateTrajectory({ speed, angle, azimuth, height, gravity, drag, mass }),
    [speed, angle, azimuth, height, gravity, drag, mass]
  );
  const idealSamples = useMemo(
    () => simulateTrajectory({ speed, angle, azimuth, height, gravity, drag: 0, mass }),
    [speed, angle, azimuth, height, gravity, mass]
  );
  const stats = useMemo(() => computeStats(samples), [samples]);
  const ideal = useMemo(() => analyticRange(speed, angle, height, gravity), [speed, angle, height, gravity]);

  const chartData = useMemo(() => {
    const step = Math.max(1, Math.floor(samples.length / 120));
    return samples
      .filter((_, i) => i % step === 0)
      .map((s) => ({
        t: Number(s.t.toFixed(2)),
        الارتفاع: Number(s.y.toFixed(2)),
        المسافة: Number(Math.hypot(s.x, s.z).toFixed(2)),
        السرعة: Number(s.speed.toFixed(2)),
        'طاقة الحركة': Number(s.ke.toFixed(1)),
        'طاقة الوضع': Number(s.pe.toFixed(1)),
      }));
  }, [samples]);

  const { entries, record, clear } = useSimNotebook('projectile-3d');

  const handleTick = (s: ProjectileSample, done: boolean) => {
    liveRef.current = s;
    setLive((prev) =>
      !prev || Math.abs(prev.t - s.t) > 0.03 || done ? s : prev
    );
    if (done && playing) {
      setPlaying(false);
      if (challengeTarget !== null) {
        const landing = samples[samples.length - 1] ?? s;
        const err = Math.hypot(landing.x - challengeTarget, landing.z);
        const hit = err <= 2;
        setChallengeResult({
          hit,
          message: hit
            ? `أحسنت! أصبت الهدف بفارق ${err.toFixed(2)} م فقط.`
            : `سقط المقذوف على بُعد ${err.toFixed(1)} م من الهدف (المدى الشعاعي ${stats.range.toFixed(1)} م). عدّل الزاوية أو الاتجاه الأفقي أو السرعة وحاول مجدداً.`,
        });
      }
    }
  };

  const relaunch = () => {
    setResetKey((k) => k + 1);
    setPlaying(true);
    setChallengeResult(null);
  };

  const newChallenge = () => {
    setChallengeTarget(Math.round(20 + Math.random() * 80));
    setChallengeResult(null);
  };

  const scene = (
    <SimQualityGate>
      <SimCanvas cameraPosition={[10, 6, 16]}>
        <Suspense fallback={null}>
          <ProjectileScene3D
            samples={samples}
            idealSamples={idealSamples}
            playing={playing}
            speedFactor={timeScale}
            showVectors={showVectors}
            showTrail={showTrail}
            showIdealPath={showIdeal && drag > 0}
            angle={angle}
            azimuth={azimuth}
            height={height}
            targetDistance={challengeTarget ?? undefined}
            view={view}
            autoRotate={autoRotate}
            resetKey={resetKey}
            onTick={handleTick}
          />
        </Suspense>
      </SimCanvas>
      <SimHUD
        title="قراءات حيّة"
        readings={[
          { label: 'الزمن', value: (live?.t ?? 0).toFixed(2), unit: 'ث', tone: 'primary' },
          { label: 'الارتفاع', value: (live?.y ?? height).toFixed(2), unit: 'م' },
          { label: 'المسافة', value: Math.hypot(live?.x ?? 0, live?.z ?? 0).toFixed(2), unit: 'م' },
          { label: 'السرعة', value: (live?.speed ?? speed).toFixed(2), unit: 'م/ث', tone: 'success' },
          { label: 'ط. الحركة', value: (live?.ke ?? 0).toFixed(1), unit: 'J' },
          { label: 'ط. الوضع', value: (live?.pe ?? 0).toFixed(1), unit: 'J', tone: 'warning' },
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
          <div className="flex gap-2">
            <Button className="flex-1 gap-2" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف' : 'إطلاق'}
            </Button>
            <Button variant="outline" onClick={relaunch} title="إعادة الإطلاق" aria-label="إعادة الإطلاق">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>السرعة الابتدائية</span>
              <span className="font-mono text-primary">{speed} م/ث</span>
            </Label>
            <Slider value={[speed]} min={5} max={90} step={1} onValueChange={([v]) => setSpeed(v)} />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>زاوية الإطلاق</span>
              <span className="font-mono text-primary">{angle}°</span>
            </Label>
            <Slider value={[angle]} min={5} max={85} step={1} onValueChange={([v]) => setAngle(v)} />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>الاتجاه الأفقي (ثلاثي الأبعاد)</span>
              <span className="font-mono text-primary">{azimuth}°</span>
            </Label>
            <Slider value={[azimuth]} min={-60} max={60} step={1} onValueChange={([v]) => setAzimuth(v)} />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>ارتفاع نقطة الإطلاق</span>
              <span className="font-mono text-primary">{height} م</span>
            </Label>
            <Slider value={[height]} min={0} max={40} step={1} onValueChange={([v]) => setHeight(v)} />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>كتلة الجسم</span>
              <span className="font-mono text-primary">{mass} كغم</span>
            </Label>
            <Slider value={[mass]} min={0.1} max={10} step={0.1} onValueChange={([v]) => setMass(v)} />
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>مقاومة الهواء (k)</span>
              <span className="font-mono text-primary">{drag.toFixed(2)} 1/ث</span>
            </Label>
            <Slider value={[drag]} min={0} max={0.6} step={0.01} onValueChange={([v]) => setDrag(v)} />
          </div>

          <div className="space-y-2">
            <Label className="text-xs">الجاذبية</Label>
            <Select value={planet} onValueChange={setPlanet}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(GRAVITY_PRESETS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.label} — {v.g} م/ث²
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex justify-between text-xs">
              <span>سرعة العرض</span>
              <span className="font-mono text-primary">×{timeScale}</span>
            </Label>
            <Slider value={[timeScale]} min={0.1} max={3} step={0.1} onValueChange={([v]) => setTimeScale(v)} />
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs">إظهار متجهات السرعة</Label>
              <Switch checked={showVectors} onCheckedChange={setShowVectors} />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">أثر الحركة</Label>
              <Switch checked={showTrail} onCheckedChange={setShowTrail} />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">المسار المثالي (بدون مقاومة)</Label>
              <Switch checked={showIdeal} onCheckedChange={setShowIdeal} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">النتائج المحسوبة</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-xs">
          {[
            { l: 'المدى', v: `${stats.range.toFixed(2)} م` },
            { l: 'أقصى ارتفاع', v: `${stats.maxHeight.toFixed(2)} م` },
            { l: 'زمن التحليق', v: `${stats.flightTime.toFixed(2)} ث` },
            { l: 'سرعة الارتطام', v: `${stats.impactSpeed.toFixed(2)} م/ث` },
            { l: 'زاوية الارتطام', v: `${stats.impactAngle.toFixed(1)}°` },
            { l: 'الطاقة الابتدائية', v: `${stats.initialEnergy.toFixed(1)} J` },
            { l: 'المدى النظري', v: Number.isFinite(ideal) ? `${ideal.toFixed(2)} م` : '∞' },
            {
              l: 'أثر المقاومة',
              v: Number.isFinite(ideal) ? `${(ideal - stats.range).toFixed(2)} م` : '—',
            },
          ].map((r) => (
            <div key={r.l} className="rounded-lg bg-muted/40 p-2">
              <div className="text-muted-foreground">{r.l}</div>
              <div className="font-mono font-bold text-primary">{r.v}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );

  const explanation = (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">الأساس العلمي</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          حركة المقذوف هي تركيب لحركتين مستقلتين: حركة أفقية منتظمة (سرعة ثابتة في الفراغ) وحركة رأسية
          بتسارع ثابت مقداره <span className="font-mono text-foreground">g</span>. عند إضافة مقاومة الهواء
          يصبح التسارع <span className="font-mono text-foreground">a = −g ĵ − k·v</span> فيفقد المسار
          تماثله.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { t: 'الموضع', f: 'x = v₀cosθ·t ,  y = h + v₀sinθ·t − ½g t²' },
            { t: 'المدى (الفراغ)', f: 'R = v₀²·sin(2θ) / g' },
            { t: 'أقصى ارتفاع', f: 'H = h + (v₀sinθ)² / (2g)' },
          ].map((e) => (
            <div key={e.t} className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="mb-1 text-xs font-bold text-foreground">{e.t}</div>
              <div dir="ltr" className="font-mono text-xs">
                {e.f}
              </div>
            </div>
          ))}
        </div>
        <p>
          الطاقة الميكانيكية محفوظة في الفراغ؛ لاحظ في الرسم البياني كيف تتحوّل طاقة الحركة إلى طاقة وضع
          ثم تعود. عند رفع معامل المقاومة ستلاحظ نقصاً في الطاقة الكلية بسبب الشغل المبذول ضد الهواء.
        </p>
      </CardContent>
    </Card>
  );

  const charts = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">الارتفاع والمسافة (م) مقابل الزمن (ث)</CardTitle>
        </CardHeader>
        <CardContent className="h-64" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="t"
                tick={{ fontSize: 11 }}
                label={{ value: 'الزمن (ث)', position: 'insideBottom', offset: -12, fontSize: 11 }}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                label={{ value: 'المسافة / الارتفاع (م)', angle: -90, position: 'insideLeft', fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [`${value} م`, name]}
                labelFormatter={(label) => `الزمن: ${label} ث`}
              />
              <Legend verticalAlign="top" height={28} />
              <RLine type="monotone" dataKey="الارتفاع" stroke="#38bdf8" dot={false} strokeWidth={2} />
              <RLine type="monotone" dataKey="المسافة" stroke="#f59e0b" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">تحوّل الطاقة (J) مقابل الزمن (ث)</CardTitle>
        </CardHeader>
        <CardContent className="h-64" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="t"
                tick={{ fontSize: 11 }}
                label={{ value: 'الزمن (ث)', position: 'insideBottom', offset: -12, fontSize: 11 }}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                label={{ value: 'الطاقة (J)', angle: -90, position: 'insideLeft', fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [`${value} J`, name]}
                labelFormatter={(label) => `الزمن: ${label} ث`}
              />
              <Legend verticalAlign="top" height={28} />
              <RLine type="monotone" dataKey="طاقة الحركة" stroke="#22c55e" dot={false} strokeWidth={2} />
              <RLine type="monotone" dataKey="طاقة الوضع" stroke="#a855f7" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );

  const challenge = (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Trophy className="h-5 w-5 text-amber-500" />
          وضع التحدي
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          سيظهر هدف على أرض المشهد عند مسافة عشوائية. اضبط الزاوية والسرعة لتُصيبه بفارق لا يتجاوز مترين.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={newChallenge} className="gap-2">
            <Target className="h-4 w-4" /> تحدٍّ جديد
          </Button>
          {challengeTarget !== null && (
            <>
              <Badge variant="secondary">الهدف عند {challengeTarget} م</Badge>
              <Button variant="outline" onClick={relaunch}>
                أطلق الآن
              </Button>
            </>
          )}
        </div>
        {challengeResult && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-3 ${
              challengeResult.hit
                ? 'border-primary/40 bg-primary/10 text-foreground'
                : 'border-destructive/40 bg-destructive/10 text-destructive'
            }`}
          >
            {challengeResult.hit ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            )}
            <span>{challengeResult.message}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <SimLessonShell
      title="حركة المقذوفات ثلاثية الأبعاد"
      subtitle="مختبر تفاعلي بمتجهات وقياسات حيّة"
      icon={<Target className="h-7 w-7 text-primary" />}
      objectives={[
        'تحليل حركة المقذوف إلى مركبتين أفقية ورأسية مستقلتين',
        'استنتاج علاقة زاوية الإطلاق بالمدى وأقصى ارتفاع',
        'مقارنة المسار الحقيقي مع المسار المثالي عند وجود مقاومة الهواء',
        'تتبّع تحوّل الطاقة بين الحركية والوضع خلال الطيران',
      ]}
      concepts={['التسارع الثابت', 'استقلالية المركبات', 'حفظ الطاقة', 'مقاومة الهواء', 'الجاذبية الكوكبية']}
      steps={[
        'اضبط السرعة الابتدائية والزاوية من لوحة التحكّم.',
        'اضغط «إطلاق» وراقب المتجهات والقراءات الحيّة أثناء الحركة.',
        'غيّر الزاوية إلى 45° وقارن المدى مع زوايا أخرى بنفس السرعة.',
        'فعّل مقاومة الهواء تدريجياً ولاحظ انكسار تماثل المسار.',
        'بدّل الجاذبية إلى القمر أو المريخ وسجّل الفروق في زمن التحليق.',
        'سجّل قراءاتك في دفتر التجربة ثم صدّرها كملف CSV.',
      ]}
      scene={<Suspense fallback={<SimCanvasFallback />}>{scene}</Suspense>}
      controls={controls}
      explanation={explanation}
      charts={charts}
      challenge={challenge}
      quiz={<SimQuiz questions={QUIZ} title="اختبر معلوماتك — اختبار الفهم" roundSize={5} />}
      notebook={
        <SimNotebook
          entries={entries}
          onClear={clear}
          fileName="projectile-3d"
          onRecord={() =>
            record({
              'السرعة (م/ث)': speed,
              'الزاوية (°)': angle,
              'الاتجاه الأفقي (°)': azimuth,
              'الارتفاع (م)': height,
              'الكتلة (كغم)': mass,
              'المقاومة k (1/ث)': drag,
              الجاذبية: GRAVITY_PRESETS[planet].label,
              'المدى (م)': stats.range.toFixed(2),
              'أقصى ارتفاع (م)': stats.maxHeight.toFixed(2),
              'الزمن (ث)': stats.flightTime.toFixed(2),
            })
          }
        />
      }
    />
  );
};

export default ProjectileMotion3D;
