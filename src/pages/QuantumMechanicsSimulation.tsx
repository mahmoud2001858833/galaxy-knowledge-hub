import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Pause, RotateCcw, Atom, Eye, EyeOff, Settings, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import QuizSection from '@/components/simulations/QuizSection';

type QuantumSimulationType = 'doubleslit' | 'tunneling' | 'superposition';
type CollapsedState = 'alive' | 'dead' | null;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

const DEFAULTS = {
  slitWidth: 10,
  slitSeparation: 60,
  particleWavelength: 5,
  barrierHeight: 50,
  aliveProbability: 50,
} as const;

const QUANTUM_QUIZ_QUESTIONS = [
  {
    question: 'ما الذي تعنيه خاصية ازدواجية الموجة والجسيم في ميكانيكا الكم؟',
    options: [
      'أن الجسيمات الكمومية تُظهر خصائص موجية وخصائص جسيمية بحسب طريقة الرصد والتجربة',
      'أن الإلكترونات تتحول إلى موجات صوتية داخل الذرة',
      'أن الضوء يتكون من جسيمات فقط ولا يمكن أن يتداخل',
      'أن الأجسام الكبيرة لا تخضع لقوانين الحركة الكلاسيكية',
    ],
    correctIndex: 0,
    explanation: 'في ميكانيكا الكم يتسم الإشعاع والمادة معاً بازدواجية الموجة والجسيم؛ فيُظهر الإلكترون مثلاً نمط تداخل موجي في الشق المزدوج ويُسجَّل كنقطة محددة على الشاشة.',
  },
  {
    question: 'وفقاً لفرضية دي برولي (λ = h / p)، ماذا يحدث لطول موجة جسيم مادي عند زيادة زخمه الخطي p؟',
    options: [
      'يزداد طول الموجة طردياً مع الزخم',
      'يقل طول الموجة عكسياً مع زيادة الزخم',
      'يبقى طول الموجة ثابتاً لا يتغير',
      'ينعدم طول الموجة تماماً بمجرد حركة الجسيم',
    ],
    correctIndex: 1,
    explanation: 'بحسب علاقة دي برولي λ = h / p يتناسب الطول الموجي المصاحب للجسيم عكسياً مع زخمه p، حيث h هو ثابت بلانك.',
  },
  {
    question: 'على ماذا ينص مبدأ عدم اليقين لهايزنبرغ (Δx · Δp ≥ ℏ/2)؟',
    options: [
      'يمكن قياس موضع الجسيم وزخمه بدقة لا نهائية في اللحظة نفسها إذا تطورت الأجهزة',
      'لا يمكن تحديد موضع الجسيم إطلاقاً في أي تجربة',
      'يوجد حد طبيعي أساسي يمنع معرفة موضع الجسيم وزخمه بدقة تامة في آنٍ واحد',
      'كلما زادت دقة قياس الموضع زادت دقة قياس الزخم بالقدر نفسه',
    ],
    correctIndex: 2,
    explanation: 'مبدأ عدم اليقين حدٌّ جوهري في الطبيعة وليس قصوراً في أدوات القياس؛ فكلما صغر عدم اليقين في الموضع Δx ازداد الحد الأدنى لعدم اليقين في الزخم Δp.',
  },
  {
    question: 'وفقاً لتفسير بورن في ميكانيكا الكم، ماذا يمثّل مربع مقدار الدالة الموجية |ψ(x)|²؟',
    options: [
      'السرعة اللحظية للجسيم عند الموضع x',
      'كتلة الجسيم الموزعة في الفراغ',
      'الشحنة الكهربائية للجسيم بوحدة الكولوم',
      'كثافة احتمال إيجاد الجسيم عند الموضع x عند إجراء القياس',
    ],
    correctIndex: 3,
    explanation: 'فسّر ماكس بورن المقدار |ψ(x)|² بوصفه كثافة احتمالية، بحيث يعطي تكامله على مجال معين احتمال العثور على الجسيم داخل ذلك المجال.',
  },
  {
    question: 'ما معنى شرط تطبيع الدالة الموجية (∫|ψ(x)|² dx = 1 أو |α|² + |β|² = 1)؟',
    options: [
      'أن مجموع احتمالات جميع النتائج الممكنة للقياس يساوي 1 (أي 100%)',
      'أن طاقة الجسيم تساوي دائماً واحداً جول',
      'أن الجسيم ثابت لا يتحرك من مكانه',
      'أن طول موجة الجسيم يساوي متراً واحداً',
    ],
    correctIndex: 0,
    explanation: 'شرط التطبيع يضمن أن الجسيم موجود بالتأكيد في إحدى الحالات أو المواضع الممكنة، فيكون مجموع الاحتمالات الكلي مساوياً للواحد الصحيح.',
  },
  {
    question: 'ما الدور الرئيس لمعادلة شرودنغر المستقلة عن الزمن (Ĥψ = Eψ) في وصف الأنظمة الكمومية؟',
    options: [
      'حساب قوة الاحتكاك بين الأجسام الصلبة',
      'تحديد الدوال الموجية للحالات المستقرة ومستويات الطاقة المسموح بها E للنظام',
      'قياس سرعة الضوء في الفراغ',
      'تحديد المسار الكلاسيكي الدقيق للإلكترون حول النواة',
    ],
    correctIndex: 1,
    explanation: 'حل معادلة شرودنغر المستقلة عن الزمن (Ĥψ = Eψ) يعطي القيم الذاتية للطاقة E والدوال الذاتية ψ للحالات المستقرة للنظام الكمومي.',
  },
  {
    question: 'في تجربة الشق المزدوج للجسيمات الكمومية، ماذا يحدث لنمط الكشف على الشاشة عند وضع كاشف يراقب من أي شق مرّ الجسيم؟',
    options: [
      'تزداد وضوحاً أهداب التداخل البنّاء والهدّام',
      'تتوقف الجسيمات عن الوصول إلى الشاشة نهائياً',
      'يختفي نمط التداخل الموجي ويظهر توزيع شبيه بمرور جسيمات كلاسيكية عبر شقين',
      'يندمج الشقان معاً في شق واحد',
    ],
    correctIndex: 2,
    explanation: 'معرفة المسار (تحديد الشق الذي مرّ منه الجسيم) تُفقد الترابط الطوري بين المسارين وتزيل التداخل الموجي على الشاشة.',
  },
  {
    question: 'متى تكون مستويات طاقة نظام كمومي مكممة (منفصلة) ومتى تكون مستمرة؟',
    options: [
      'تكون مستمرة دائماً داخل الذرة ومنفصلة في الفضاء الحر',
      'تكون منفصلة دائماً في جميع الحالات دون استثناء',
      'تعتمد على لون الضوء فقط ولا علاقة لها بالجهد',
      'تكون مكممة ومنفصلة في الحالات المقيدة (مثل الإلكترون في الذرة أو البئر)، ومستمرة للجسيم الحر غير المقيد',
    ],
    correctIndex: 3,
    explanation: 'الشروط الحدية للجسيم المقيد تفرض أطوالاً موجية محددة فتنشأ مستويات طاقة منفصلة، بينما يمتلك الجسيم الحر طيف طاقة مستمراً.',
  },
  {
    question: 'ما المقصود بظاهرة النفق الكمومي (Quantum Tunneling)؟',
    options: [
      'وجود احتمال غير صفري لعبور جسيم كمومي حاجز جهد تفوق طاقته طاقة الجسيم الكلاسيكية',
      'حفر الجسيم لثقب مادي دائم في الحاجز الصلب',
      'توقف الجسيم تماماً وارتداده بنسبة 100% دائماً عند أي حاجز',
      'زيادة طاقة الجسيم تلقائياً أثناء اصطدامه بالحاجز',
    ],
    correctIndex: 0,
    explanation: 'لا تنعدم الدالة الموجية فجأة عند حاجز جهد محدود؛ بل تتناقص أسياً داخله، فإذا كان الحاجز رقيقاً بما يكفي تخرج موجة نافذة بسعة غير صفرية.',
  },
  {
    question: 'في ظاهرة النفق الكمومي، كيف يتأثر احتمال نفاذ الجسيم عبر حاجز الجهد عند زيادة ارتفاع الحاجز أو سُمكه؟',
    options: [
      'يزداد احتمال النفاذ خطياً مع ارتفاع الحاجز',
      'يتناقص احتمال النفاذ أسياً كلما زاد ارتفاع الحاجز أو عرضه',
      'لا يتأثر احتمال النفاذ بارتفاع الحاجز إطلاقاً',
      'يصبح احتمال النفاذ 100% عند أعلى ارتفاع للحاجز',
    ],
    correctIndex: 1,
    explanation: 'تتضاءل سعة الدالة الموجية داخل الحاجز أسياً (e^(-κL))، فيتناقص احتمال النفاذ T = |ψ_out/ψ_in|² = e^(-2κL) سريعاً مع زيادة ارتفاع الحاجز أو عرضه.',
  },
  {
    question: 'ما الوصف الأدق لحالة التراكب الكمومي |ψ⟩ = α|0⟩ + β|1⟩ قبل إجراء القياس؟',
    options: [
      'الجسيم موجود في الحالة |0⟩ فقط لكننا نجهل ذلك بسبب ضعف المجهر',
      'الجسيم يتذبذب كلاسيكياً بسرعة بين الحالتين دون علاقة بالاحتمال',
      'النظام موصوف بتراكب خطي للحالتين بسعتي احتمال α وβ، ولا تتحدد نتيجة قياس مفردة إلا عند القياس',
      'النظام يفقد طاقته بالكامل قبل القياس',
    ],
    correctIndex: 2,
    explanation: 'التراكب الكمومي حالة كمومية قائمة بذاتها بسعات احتمال α وβ، وعند القياس تظهر إحدى الحالتين باحتمال |α|² أو |β|².',
  },
  {
    question: 'إذا كان نظام كمومي في الحالة |ψ⟩ = √(0.7)|حي⟩ + √(0.3)|ميت⟩، فما احتمال الحصول على الحالة |ميت⟩ عند إجراء قياس واحد؟',
    options: ['70%', '50%', '100%', '30%'],
    correctIndex: 3,
    explanation: 'بحسب قاعدة بورن يكون احتمال الحالة |ميت⟩ هو |β|² = (√0.3)² = 0.3 أي 30%، واحتمال الحالة |حي⟩ هو 70%.',
  },
  {
    question: 'ما الفرق الجوهري بين التوزيع الاحتمالي الكمومي ونتيجة القياس الفردي على نظام في حالة تراكب؟',
    options: [
      'التوزيع الاحتمالي يتنبأ بنسب تكرار النتائج عند إعادة التجربة مرات كثيرة، بينما يعطي القياس الفردي نتيجة واحدة محددة',
      'القياس الفردي يعرض دائماً متوسط القيمتين معاً في الوقت نفسه',
      'الاحتمال الكمومي لا علاقة له بنتائج القياسات المتكررة',
      'القياس الفردي لا يتغير أبداً حتى عند تكرار التجربة على أنظمة متطابقة',
    ],
    correctIndex: 0,
    explanation: 'القياس الفردي يُسقط النظام على حالة ذاتية واحدة محددة، أما عند تكرار القياس على أنظمة مُحضّرة بالحالة نفسها فتتقارب النسب الإحصائية مع |α|² و|β|².',
  },
  {
    question: 'في تجربة الشق المزدوج، كيف يتغير تباعد أهداب التداخل على الشاشة عند زيادة الطول الموجي λ مع ثبات المسافة بين الشقين؟',
    options: [
      'تتقارب الأهداب ويقل التباعد بينها',
      'تتباعد الأهداب ويزداد التباعد بينها',
      'يختفي التداخل وتظهر بقعة واحدة فقط',
      'لا يعتمد تباعد الأهداب على الطول الموجي',
    ],
    correctIndex: 1,
    explanation: 'يتناسب تباعد أهداب التداخل طردياً مع الطول الموجي λ وعكسياً مع المسافة بين الشقين d (Δy ∝ λ / d).',
  },
  {
    question: 'كيف ترتبط طاقة الفوتون E بتردده f وفق علاقة بلانك–أينشتاين؟',
    options: [
      'E = h / f',
      'E = f / h',
      'E = h · f',
      'E = ½ m f²',
    ],
    correctIndex: 2,
    explanation: 'تُعطى طاقة الفوتون بالعلاقة E = h·f حيث h ثابت بلانك، ما يفسّر تكميم طاقة الإشعاع الكهرومغناطيسي.',
  },
  {
    question: 'أيٌّ من التطبيقات التقنية أو الظواهر الطبيعية التالية يعتمد مباشرةً على النفق الكمومي؟',
    options: [
      'انكسار الضوء في العدسات الزجاجية العادية',
      'حركة البندول البسيط تحت الجاذبية',
      'تمدد القضبان المعدنية بالحرارة',
      'المجهر النفقي الماسح (STM) والاندماج النووي في قلوب النجوم',
    ],
    correctIndex: 3,
    explanation: 'يعمل المجهر النفقي الماسح عبر تيار إلكترونات تنفذ نفقياً بين الإبرة والسطح، كما يتيح النفق الكمومي للبروتونات تجاوز حاجز كولوم في قلب الشمس.',
  },
];

const QuantumMechanicsSimulation = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  const particlesRef = useRef<Particle[]>([]);
  const detectionPatternRef = useRef<number[]>(new Array(500).fill(0));
  const timeRef = useRef(0);
  const collapseProgressRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [simulationType, setSimulationType] = useState<QuantumSimulationType>('doubleslit');
  const [slitWidth, setSlitWidth] = useState<number>(DEFAULTS.slitWidth);
  const [slitSeparation, setSlitSeparation] = useState<number>(DEFAULTS.slitSeparation);
  const [particleWavelength, setParticleWavelength] = useState<number>(DEFAULTS.particleWavelength);
  const [barrierHeight, setBarrierHeight] = useState<number>(DEFAULTS.barrierHeight);
  const [isObserving, setIsObserving] = useState(false);

  // Superposition state & measurement statistics
  const [aliveProbability, setAliveProbability] = useState<number>(DEFAULTS.aliveProbability);
  const [collapsedState, setCollapsedState] = useState<CollapsedState>(null);
  const [measurementStats, setMeasurementStats] = useState({ alive: 0, dead: 0 });
  const [resetTick, setResetTick] = useState(0);

  const toggleObservation = () => {
    if (simulationType === 'superposition') {
      if (!isObserving) {
        const outcome: CollapsedState = Math.random() * 100 < aliveProbability ? 'alive' : 'dead';
        setCollapsedState(outcome);
        setIsObserving(true);
        collapseProgressRef.current = 0;
        setMeasurementStats((prev) => ({
          alive: prev.alive + (outcome === 'alive' ? 1 : 0),
          dead: prev.dead + (outcome === 'dead' ? 1 : 0),
        }));
      } else {
        setIsObserving(false);
        setCollapsedState(null);
        collapseProgressRef.current = 0;
      }
      return;
    }

    // Double-slit observation toggle
    setIsObserving((prev) => !prev);
    detectionPatternRef.current = new Array(500).fill(0);
    particlesRef.current = [];
  };

  // Reset buffers when switching simulation mode
  useEffect(() => {
    particlesRef.current = [];
    detectionPatternRef.current = new Array(500).fill(0);
    timeRef.current = 0;
    collapseProgressRef.current = 0;
    setIsObserving(false);
    setCollapsedState(null);
  }, [simulationType]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      if (isPlaying) {
        timeRef.current += 0.05;
      }
      if (simulationType === 'superposition' && isObserving && collapseProgressRef.current < 1) {
        collapseProgressRef.current = Math.min(1, collapseProgressRef.current + 0.08);
      }

      const t = timeRef.current;

      // Clear canvas
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);

      if (simulationType === 'doubleslit') {
        // Double-slit experiment
        const slitX = 300;
        const screenX = 700;
        const slit1Y = centerY - slitSeparation / 2;
        const slit2Y = centerY + slitSeparation / 2;

        // Draw barrier
        ctx.fillStyle = '#374151';
        ctx.fillRect(slitX - 10, 0, 20, slit1Y - slitWidth / 2);
        ctx.fillRect(slitX - 10, slit1Y + slitWidth / 2, 20, slit2Y - slitWidth / 2 - slit1Y - slitWidth / 2);
        ctx.fillRect(slitX - 10, slit2Y + slitWidth / 2, 20, height - slit2Y - slitWidth / 2);

        // Draw slits
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(slitX - 10, slit1Y - slitWidth / 2, 20, slitWidth);
        ctx.fillRect(slitX - 10, slit2Y - slitWidth / 2, 20, slitWidth);

        // Draw screen
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(screenX, 0, 10, height);

        // Emit and update particles only when playing
        if (isPlaying) {
          if (Math.random() < 0.14) {
            particlesRef.current.push({
              x: 50,
              y: centerY + (Math.random() - 0.5) * 100,
              vx: 3,
              vy: 0,
              phase: Math.random() * Math.PI * 2,
            });
          }

          particlesRef.current = particlesRef.current.filter((p) => {
            p.x += p.vx;
            p.y += p.vy;

            // Wave behavior through slits
            if (p.x >= slitX - 10 && p.x <= slitX + 10) {
              const dist1 = Math.abs(p.y - slit1Y);
              const dist2 = Math.abs(p.y - slit2Y);

              if (dist1 > slitWidth / 2 && dist2 > slitWidth / 2) {
                return false; // Particle absorbed by barrier
              }
            }

            // After passing slits, apply wave interference
            if (p.x > slitX + 10 && p.x < screenX) {
              if (!isObserving) {
                const d1 = Math.sqrt((p.x - slitX) ** 2 + (p.y - slit1Y) ** 2);
                const d2 = Math.sqrt((p.x - slitX) ** 2 + (p.y - slit2Y) ** 2);
                const phaseDiff = ((d1 - d2) * 2 * Math.PI) / (particleWavelength * 10);
                p.vy += Math.sin(phaseDiff + p.phase) * 0.2;
              }
            }

            // Detect on screen
            if (p.x >= screenX) {
              const yIndex = Math.floor(p.y);
              if (yIndex >= 0 && yIndex < height) {
                detectionPatternRef.current[yIndex] = (detectionPatternRef.current[yIndex] || 0) + 1;
              }
              return false;
            }

            return p.x < width;
          });
        }

        // Draw particles/waves
        for (const p of particlesRef.current) {
          if (isObserving || p.x < slitX) {
            ctx.fillStyle = '#60a5fa';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            const waveWidth = 40;
            const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, waveWidth);
            gradient.addColorStop(0, 'rgba(96, 165, 250, 0.8)');
            gradient.addColorStop(0.5, 'rgba(96, 165, 250, 0.3)');
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(p.x, p.y, waveWidth, 0, 2 * Math.PI);
            ctx.fill();
          }
        }

        // Draw detection pattern
        const pattern = detectionPatternRef.current;
        const maxCount = Math.max(...pattern, 1);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let y = 0; y < height; y++) {
          const intensity = (pattern[y] || 0) / maxCount;
          const x = screenX + 20 + intensity * 70;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('تجربة الشق المزدوج', width / 2, 30);

        ctx.font = '12px Arial';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('مصدر الجسيمات', 50, height - 20);
        ctx.fillText('الشقان', slitX, height - 20);
        ctx.fillText('شاشة الكشف', screenX + 40, height - 20);

        // Observer effect indicator
        ctx.fillStyle = isObserving ? '#ef4444' : '#22c55e';
        ctx.beginPath();
        ctx.arc(slitX, 50, 10, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px Arial';
        ctx.fillText(isObserving ? 'يُراقب' : 'لا يُراقب', slitX, 70);
      } else if (simulationType === 'tunneling') {
        // Quantum tunneling
        const barrierX = 350;
        const barrierWidth = 60;

        // Draw potential barrier
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.fillRect(barrierX, centerY - barrierHeight * 2, barrierWidth, barrierHeight * 4);

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(barrierX, centerY);
        ctx.lineTo(barrierX, centerY - barrierHeight * 2);
        ctx.lineTo(barrierX + barrierWidth, centerY - barrierHeight * 2);
        ctx.lineTo(barrierX + barrierWidth, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        // Incoming wave
        const waveSpeed = 2;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.beginPath();

        for (let x = 0; x < barrierX; x++) {
          const amplitude = 50;
          const k = (2 * Math.PI) / 50;
          const y = centerY - amplitude * Math.sin(k * x - t * waveSpeed);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Wave inside barrier (exponentially decaying amplitude: ψ(x) = ψ_0 * exp(-κ * Δx))
        // κ ∝ sqrt(V_0 - E), continuous at both barrier edges; Born probability T = |ψ_out/ψ_in|² = exp(-2κL)
        const kappa = Math.sqrt(barrierHeight) / 300;
        const ampRatio = Math.exp(-kappa * barrierWidth);
        const transmissionProb = ampRatio * ampRatio;

        ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
        ctx.beginPath();
        for (let x = barrierX; x <= barrierX + barrierWidth; x++) {
          const decay = Math.exp(-kappa * (x - barrierX));
          const amplitude = 50 * decay;
          const k = (2 * Math.PI) / 50;
          const y = centerY - amplitude * Math.sin(k * x - t * waveSpeed);
          if (x === barrierX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Transmitted wave (amplitude continuous with barrier right edge: 50 * exp(-κL))
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = barrierX + barrierWidth; x < width; x++) {
          const amplitude = 50 * ampRatio;
          const k = (2 * Math.PI) / 50;
          const y = centerY - amplitude * Math.sin(k * x - t * waveSpeed);
          if (x === barrierX + barrierWidth) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Probability visualization (Born rule: T = |ψ_out / ψ_in|² = exp(-2κL))
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`احتمال النفاذ (T = |ψ|²): ${(transmissionProb * 100).toFixed(1)}%`, width / 2, height - 56);
        ctx.font = '11px Arial';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`سعة الموجة النافذة: ${(ampRatio * 100).toFixed(1)}% من السعة القادمة`, width / 2, height - 34);

        // Labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 16px Arial';
        ctx.fillText('النفق الكمي', width / 2, 30);

        ctx.font = '12px Arial';
        ctx.fillStyle = '#60a5fa';
        ctx.fillText('موجة قادمة', 150, 50);
        ctx.fillStyle = '#22c55e';
        ctx.fillText('موجة نافذة', 550, 50);
        ctx.fillStyle = '#ef4444';
        ctx.fillText('حاجز الجهد', barrierX + barrierWidth / 2, centerY - barrierHeight * 2 - 15);
      } else if (simulationType === 'superposition') {
        // Quantum superposition & wave-function collapse (Schrödinger's cat)
        const centerX = width / 2;
        const boxW = 340;
        const boxH = 195;
        const boxX = centerX - boxW / 2;
        const boxY = centerY - 95;

        const pAlive = aliveProbability / 100;
        const pDead = 1 - pAlive;
        const alpha = Math.sqrt(pAlive);
        const beta = Math.sqrt(pDead);
        const superpositionPhase = t * 2;
        const collapseT = isObserving ? collapseProgressRef.current : 0;

        // Status badge at top
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('التراكب الكمي وانهيار دالة الموجة', centerX, 28);

        // Observer indicator badge
        ctx.fillStyle = isObserving ? 'rgba(239, 68, 68, 0.2)' : 'rgba(168, 85, 247, 0.2)';
        ctx.strokeStyle = isObserving ? '#ef4444' : '#a855f7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(centerX - 115, 42, 230, 26, 13);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isObserving ? '#fca5a5' : '#d8b4fe';
        ctx.font = 'bold 12px Arial';
        ctx.fillText(
          isObserving ? '👁️ تم القياس — انهارت دالة الموجة' : '⚛️ قبل القياس — حالة تراكب كمي',
          centerX,
          59
        );

        // Wave function above the box (oscillates in superposition, collapses to a sharp peak on observation)
        const waveBaseY = boxY - 36;
        const leftCenterX = boxX + boxW / 4;
        const rightCenterX = boxX + (3 * boxW) / 4;
        const targetPeakX = collapsedState === 'alive' ? leftCenterX : rightCenterX;

        ctx.strokeStyle = isObserving
          ? collapsedState === 'alive'
            ? '#22c55e'
            : '#ef4444'
          : '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = boxX - 40; x <= boxX + boxW + 40; x++) {
          const superWave = 18 * Math.sin((x - boxX) / 28 + superpositionPhase);
          const distFromPeak = (x - targetPeakX) / 22;
          const collapsedWave = -34 * Math.exp(-distFromPeak * distFromPeak);
          const y = waveBaseY + superWave * (1 - collapseT) + collapsedWave * collapseT;
          if (x === boxX - 40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Outer box frame
        ctx.strokeStyle = isObserving
          ? collapsedState === 'alive'
            ? '#22c55e'
            : '#ef4444'
          : '#8b5cf6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 12);
        ctx.stroke();

        // Compute opacities for Left (alive) & Right (dead)
        const baseLeftOpacity = 0.15 + pAlive * 0.45 + 0.12 * Math.sin(superpositionPhase);
        const baseRightOpacity = 0.15 + pDead * 0.45 + 0.12 * Math.cos(superpositionPhase);

        const aliveSelected = isObserving && collapsedState === 'alive';
        const deadSelected = isObserving && collapsedState === 'dead';

        const leftFillOpacity = isObserving
          ? aliveSelected
            ? 0.25 + 0.35 * collapseT
            : Math.max(0.04, baseLeftOpacity * (1 - collapseT))
          : baseLeftOpacity;

        const rightFillOpacity = isObserving
          ? deadSelected
            ? 0.25 + 0.35 * collapseT
            : Math.max(0.04, baseRightOpacity * (1 - collapseT))
          : baseRightOpacity;

        // Left state (alive)
        ctx.save();
        ctx.fillStyle = `rgba(34, 197, 94, ${leftFillOpacity})`;
        ctx.beginPath();
        ctx.roundRect(boxX + 12, boxY + 12, boxW / 2 - 20, boxH - 24, 8);
        ctx.fill();
        if (aliveSelected) {
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.globalAlpha = isObserving && !aliveSelected ? Math.max(0.18, 1 - collapseT * 0.82) : 1;
        ctx.fillStyle = '#4ade80';
        ctx.font = '44px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('😺', leftCenterX, centerY + 6);
        ctx.font = 'bold 14px Arial';
        ctx.fillText('حي |0⟩', leftCenterX, boxY + boxH - 42);
        ctx.font = '12px Arial';
        ctx.fillStyle = '#bbf7d0';
        ctx.fillText(
          isObserving ? (aliveSelected ? 'الاحتمال: 100%' : 'الاحتمال: 0%') : `الاحتمال: ${aliveProbability}%`,
          leftCenterX,
          boxY + boxH - 22
        );
        ctx.restore();

        // Right state (dead)
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${rightFillOpacity})`;
        ctx.beginPath();
        ctx.roundRect(boxX + boxW / 2 + 8, boxY + 12, boxW / 2 - 20, boxH - 24, 8);
        ctx.fill();
        if (deadSelected) {
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.globalAlpha = isObserving && !deadSelected ? Math.max(0.18, 1 - collapseT * 0.82) : 1;
        ctx.fillStyle = '#f87171';
        ctx.font = '44px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('💀', rightCenterX, centerY + 6);
        ctx.font = 'bold 14px Arial';
        ctx.fillText('ميت |1⟩', rightCenterX, boxY + boxH - 42);
        ctx.font = '12px Arial';
        ctx.fillStyle = '#fecaca';
        ctx.fillText(
          isObserving ? (deadSelected ? 'الاحتمال: 100%' : 'الاحتمال: 0%') : `الاحتمال: ${100 - aliveProbability}%`,
          rightCenterX,
          boxY + boxH - 22
        );
        ctx.restore();

        // Superposition '+' or Collapse arrow
        ctx.fillStyle = isObserving ? '#fbbf24' : '#a855f7';
        ctx.font = 'bold 26px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(isObserving ? '⚡' : '+', centerX, centerY + 6);

        // Collapse ripple pulse
        if (isObserving && collapseT < 1) {
          ctx.save();
          ctx.strokeStyle = collapsedState === 'alive' ? `rgba(74, 222, 128, ${1 - collapseT})` : `rgba(248, 113, 113, ${1 - collapseT})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(targetPeakX, centerY, 20 + collapseT * 75, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Mathematical representation & explanation
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        if (isObserving && collapsedState) {
          const stateLabel = collapsedState === 'alive' ? '|حي⟩' : '|ميت⟩';
          ctx.fillText(`|ψ⟩  ⟶  ${stateLabel}`, centerX, boxY + boxH + 40);
          ctx.font = '13px Arial';
          ctx.fillStyle = collapsedState === 'alive' ? '#4ade80' : '#f87171';
          ctx.fillText(
            `بعد القياس: انهارت دالة الموجة واستقر النظام في حالة واحدة محددة (${collapsedState === 'alive' ? 'حي' : 'ميت'})`,
            centerX,
            boxY + boxH + 68
          );
          ctx.fillStyle = '#fbbf24';
          ctx.font = '12px Arial';
          ctx.fillText('اضغط "إعادة التراكب" لإعادة النظام لحالة التراكب وإجراء قياس جديد', centerX, height - 22);
        } else {
          ctx.fillText(
            `|ψ⟩ = ${alpha.toFixed(2)}|حي⟩ + ${beta.toFixed(2)}|ميت⟩`,
            centerX,
            boxY + boxH + 40
          );
          ctx.font = '13px Arial';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('قبل القياس: الحالتان موجودتان معاً في تراكب كمي وفق سعات الاحتمال α و β', centerX, boxY + boxH + 68);
          ctx.fillStyle = '#fbbf24';
          ctx.font = '12px Arial';
          ctx.fillText('اضغط «راقب» لقياس الحالة وانهيار دالة الموجة', centerX, height - 22);
        }
      }

      const needsCollapseAnim =
        simulationType === 'superposition' && isObserving && collapseProgressRef.current < 1;
      if (isPlaying || needsCollapseAnim) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [
    isPlaying,
    simulationType,
    slitWidth,
    slitSeparation,
    particleWavelength,
    barrierHeight,
    isObserving,
    aliveProbability,
    collapsedState,
    resetTick,
  ]);

  const resetSimulation = () => {
    timeRef.current = 0;
    particlesRef.current = [];
    detectionPatternRef.current = new Array(500).fill(0);
    collapseProgressRef.current = 0;
    setSlitWidth(DEFAULTS.slitWidth);
    setSlitSeparation(DEFAULTS.slitSeparation);
    setParticleWavelength(DEFAULTS.particleWavelength);
    setBarrierHeight(DEFAULTS.barrierHeight);
    setAliveProbability(DEFAULTS.aliveProbability);
    setMeasurementStats({ alive: 0, dead: 0 });
    setIsObserving(false);
    setCollapsedState(null);
    setIsPlaying(true);
    setResetTick((prev) => prev + 1);
  };

  const totalMeasurements = measurementStats.alive + measurementStats.dead;

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button
          type="button"
          variant="ghost"
          onClick={() => { const isGJU = sessionStorage.getItem('gju_mode') === 'true'; navigate(isGJU ? '/gju-competition' : '/scientific-simulations'); }}
          className="text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5 ml-2" />
          {sessionStorage.getItem('gju_mode') === 'true' ? 'العودة لمستقبل التكنولوجيا' : 'العودة'}
        </Button>
        <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          مختبر ميكانيكا الكم
        </h1>
        <div className="w-24" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Canvas + Quiz */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800/50 border-purple-500/30 p-4">
            <canvas
              ref={canvasRef}
              width={800}
              height={500}
              role="img"
              aria-label="محاكاة ميكانيكا الكم التفاعلية"
              className="w-full rounded-lg"
            />
            
            {/* Controls */}
            <div className="flex items-center justify-center gap-3 mt-4 flex-wrap">
              <Button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-pressed={!isPlaying}
                aria-label={isPlaying ? 'إيقاف المحاكاة مؤقتاً' : 'تشغيل المحاكاة'}
                className="bg-purple-600 hover:bg-purple-700 gap-2"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
              </Button>
              {(simulationType === 'doubleslit' || simulationType === 'superposition') && (
                <Button
                  type="button"
                  onClick={toggleObservation}
                  className={isObserving ? 'bg-red-600 hover:bg-red-700 gap-2' : 'bg-green-600 hover:bg-green-700 gap-2'}
                >
                  {isObserving ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>
                    {simulationType === 'superposition'
                      ? isObserving
                        ? 'إعادة التراكب'
                        : 'راقب'
                      : isObserving
                        ? 'إيقاف المراقبة'
                        : 'راقب'}
                  </span>
                </Button>
              )}
              <Button
                type="button"
                onClick={resetSimulation}
                variant="outline"
                aria-label="إعادة ضبط المحاكاة إلى القيم الافتراضية"
                className="border-purple-500 text-purple-300 hover:bg-purple-500/20 gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة ضبط</span>
              </Button>
            </div>
          </Card>

          {/* Interactive Comprehension Quiz */}
          <QuizSection
            questions={QUANTUM_QUIZ_QUESTIONS}
            title="اختبر معلوماتك — ميكانيكا الكم"
            roundSize={5}
          />
        </div>

        {/* Control Panel */}
        <div className="space-y-4">
          <Card className="bg-slate-800/50 border-purple-500/30 p-4">
            <h3 className="text-lg font-bold text-purple-400 mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              لوحة التحكم
            </h3>

            {/* Simulation Type */}
            <div className="mb-6">
              <label className="block text-sm text-slate-300 mb-2">نوع المحاكاة</label>
              <Tabs value={simulationType} onValueChange={(v) => {
                setSimulationType(v as QuantumSimulationType);
              }}>
                <TabsList className="grid grid-cols-3 bg-slate-700">
                  <TabsTrigger value="doubleslit" className="text-xs">الشق المزدوج</TabsTrigger>
                  <TabsTrigger value="tunneling" className="text-xs">النفق الكمي</TabsTrigger>
                  <TabsTrigger value="superposition" className="text-xs">التراكب</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {simulationType === 'doubleslit' && (
              <>
                <div className="mb-4">
                  <label className="block text-sm text-slate-300 mb-2">
                    عرض الشق: {slitWidth} بكسل
                  </label>
                  <Slider
                    aria-label="عرض الشق"
                    value={[slitWidth]}
                    onValueChange={(v) => {
                      setSlitWidth(v[0]);
                      detectionPatternRef.current = new Array(500).fill(0);
                      particlesRef.current = [];
                    }}
                    min={5}
                    max={30}
                    step={1}
                    className="w-full"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm text-slate-300 mb-2">
                    المسافة بين الشقين: {slitSeparation} بكسل
                  </label>
                  <Slider
                    aria-label="المسافة بين الشقين"
                    value={[slitSeparation]}
                    onValueChange={(v) => {
                      setSlitSeparation(v[0]);
                      detectionPatternRef.current = new Array(500).fill(0);
                      particlesRef.current = [];
                    }}
                    min={30}
                    max={150}
                    step={5}
                    className="w-full"
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm text-slate-300 mb-2">
                    الطول الموجي النسبي (λ): {particleWavelength}
                  </label>
                  <Slider
                    aria-label="الطول الموجي النسبي"
                    value={[particleWavelength]}
                    onValueChange={(v) => {
                      setParticleWavelength(v[0]);
                      detectionPatternRef.current = new Array(500).fill(0);
                      particlesRef.current = [];
                    }}
                    min={1}
                    max={20}
                    step={1}
                    className="w-full"
                  />
                </div>
              </>
            )}

            {simulationType === 'tunneling' && (
              <div className="mb-4">
                <label className="block text-sm text-slate-300 mb-2">
                  ارتفاع الحاجز (V₀): {barrierHeight} وحدة طاقة
                </label>
                <Slider
                  aria-label="ارتفاع حاجز الجهد"
                  value={[barrierHeight]}
                  onValueChange={(v) => setBarrierHeight(v[0])}
                  min={10}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
            )}

            {simulationType === 'superposition' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-2">
                    <span>احتمال |حي⟩ (|α|²): <strong className="text-green-400">{aliveProbability}%</strong></span>
                    <span>احتمال |ميت⟩ (|β|²): <strong className="text-red-400">{100 - aliveProbability}%</strong></span>
                  </div>
                  <Slider
                    value={[aliveProbability]}
                    onValueChange={(v) => {
                      setAliveProbability(v[0]);
                      if (isObserving) {
                        setIsObserving(false);
                        setCollapsedState(null);
                        collapseProgressRef.current = 0;
                      }
                    }}
                    min={10}
                    max={90}
                    step={5}
                    className="w-full"
                  />
                </div>

                <Button
                  onClick={toggleObservation}
                  className={`w-full ${isObserving ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  {isObserving ? <EyeOff className="w-4 h-4 ml-2" /> : <Eye className="w-4 h-4 ml-2" />}
                  {isObserving ? 'إعادة التراكب لقياس جديد' : 'راقب (انهيار دالة الموجة)'}
                </Button>

                <div className="p-3 rounded-lg bg-slate-900/60 border border-purple-500/20 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-purple-300 font-semibold">سجل القياسات ({totalMeasurements})</span>
                    {totalMeasurements > 0 && (
                      <button
                        type="button"
                        onClick={() => setMeasurementStats({ alive: 0, dead: 0 })}
                        className="text-slate-400 hover:text-white underline"
                      >
                        تصفير
                      </button>
                    )}
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>😺 حي: <strong className="text-green-400">{measurementStats.alive}</strong> ({totalMeasurements ? ((measurementStats.alive / totalMeasurements) * 100).toFixed(0) : 0}%)</span>
                    <span>💀 ميت: <strong className="text-red-400">{measurementStats.dead}</strong> ({totalMeasurements ? ((measurementStats.dead / totalMeasurements) * 100).toFixed(0) : 0}%)</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-700/40 border border-slate-600/40 text-xs text-slate-300 space-y-1.5 leading-relaxed">
                  <p>
                    <strong className="text-purple-300">قبل القياس:</strong> يوجد الجسيم في تراكب خطي بين الحالتين معاً وفق دالة الموجة |ψ⟩ = α|حي⟩ + β|ميت⟩.
                  </p>
                  <p>
                    <strong className="text-amber-300">بعد القياس (المراقبة):</strong> تنهار دالة الموجة فوراً إلى حالة واحدة محددة باحتمال |α|² أو |β|² (قاعدة بورن).
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Info Card */}
          <Card className="bg-slate-800/50 border-pink-500/30 p-4">
            <h3 className="text-lg font-bold text-pink-400 mb-4 flex items-center gap-2">
              <Atom className="w-5 h-5" />
              المعلومات
            </h3>
            
            <div className="p-3 bg-slate-700/50 rounded-lg space-y-2">
              <p className="text-xs text-slate-300 leading-relaxed">
                {simulationType === 'doubleslit' && 
                  'تجربة الشق المزدوج تُظهر الطبيعة الموجية للجسيمات. عند عدم المراقبة، تتداخل الموجات لتشكل نمطاً تداخلياً. عند المراقبة وتحديد المسار، يزول التداخل!'}
                {simulationType === 'tunneling' && 
                  'النفق الكمي يسمح للجسيم بالمرور عبر حاجز جهد تفوق طاقته طاقة الجسيم؛ تتناقص سعة دالة الموجة أسياً داخل الحاجز ويكون احتمال النفاذ متناسباً مع مربع السعة |ψ|².'}
                {simulationType === 'superposition' && 
                  (isObserving && collapsedState
                    ? `تم القياس! انهارت دالة الموجة إلى حالة واحدة محددة (${collapsedState === 'alive' ? 'حي' : 'ميت'}). أعد التراكب لتكرار القياس وملاحظة تطابق النسب الإحصائية مع قاعدة بورن.`
                    : 'التراكب الكمي: لا يمتلك النظام قيمة كلاسيكية محددة قبل القياس، بل يُوصف بتراكب خطي |ψ⟩ = α|حي⟩ + β|ميت⟩ وفق شرط التطبيع |α|² + |β|² = 1.')}
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-600/40 pt-1.5">
                ملاحظة تعليمية: تستخدم هذه المحاكاة نموذجاً بصرياً مبسّطاً لتوضيح السلوك الاحتمالي والموجي لميكانيكا الكم.
              </p>
            </div>
          </Card>

          {/* Quantum Facts */}
          <Card className="bg-slate-800/50 border-blue-500/30 p-4">
            <h3 className="text-lg font-bold text-blue-400 mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              مبادئ ومعادلات كمية
            </h3>
            
            <div className="space-y-2 text-xs text-slate-300">
              <div className="p-2 bg-slate-700/50 rounded">
                <strong>مبدأ عدم اليقين لهايزنبرغ:</strong>
                <div className="font-mono mt-0.5" dir="ltr">Δx · Δp ≥ ℏ/2</div>
              </div>
              <div className="p-2 bg-slate-700/50 rounded">
                <strong>معادلة شرودنغر (المستقلة والمعتمدة على الزمن):</strong>
                <div className="font-mono mt-0.5" dir="ltr">Ĥψ = Eψ &nbsp;|&nbsp; iℏ ∂ψ/∂t = Ĥψ</div>
              </div>
              <div className="p-2 bg-slate-700/50 rounded">
                <strong>علاقة دي برولي (ثنائية موجة–جسيم):</strong>
                <div className="font-mono mt-0.5" dir="ltr">λ = h / p</div>
              </div>
              <div className="p-2 bg-slate-700/50 rounded">
                <strong>تفسير بورن وتطبيع الدالة الموجية:</strong>
                <div className="font-mono mt-0.5" dir="ltr">P = |ψ|² &nbsp;|&nbsp; ∫|ψ(x)|² dx = 1</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default QuantumMechanicsSimulation;
