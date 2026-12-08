import React, { useRef, useEffect, useState, useCallback } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw } from 'lucide-react';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import CyberLabHUD from '@/components/simulations/CyberLabHUD';
import LiveAILabCoPilot from '@/components/simulations/LiveAILabCoPilot';
import LabChallengeEngine from '@/components/simulations/LabChallengeEngine';

const EVOLUTION_CHALLENGES = [
  {
    id: 'adaptation-streak',
    title: 'تحدي استمرار التكيف وبلوغ الجيل الخامس',
    description: 'حافظ على استمرار أجيال الكائنات الحية حتى بلوغ الجيل 5 بنجاح.',
    targetCondition: (params: Record<string, any>) => params.generation >= 5 && params.aliveCount > 5,
    hint: 'اترك المحاكاة تعمل ليقوم الانتخاب الطبيعي باختيار الكائنات الأكثر ملاءمة للبيئة.'
  },
  {
    id: 'mutation-control',
    title: 'تحدي معايرة الطفرات الجينية',
    description: 'اضبط معدل الطفرات بين 20% و 40% لزيادة التنوع الجيني مع بقاء الأفراد على قيد الحياة.',
    targetCondition: (params: Record<string, any>) => params.mutationRate >= 20 && params.mutationRate <= 40,
    hint: 'حرك شريط معدل الطفرات إلى قيمة بين 20% و 40%.'
  }
];

interface Organism { x: number; y: number; color: string; fitness: number; size: number; speed: number; alive: boolean; }

const EvolutionSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const organismsRef = useRef<Organism[]>([]);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeTab, setActiveTab] = useState('natural-selection');
  const [generation, setGeneration] = useState(1);
  const [mutationRate, setMutationRate] = useState(10);
  const [envColor, setEnvColor] = useState('#4a7c59');

  const initOrganisms = useCallback(() => {
    const orgs: Organism[] = [];
    for (let i = 0; i < 30; i++) {
      const hue = Math.random() * 360;
      orgs.push({
        x: 50 + Math.random() * 500, y: 80 + Math.random() * 260,
        color: `hsl(${hue}, 70%, 50%)`, fitness: Math.random(),
        size: 5 + Math.random() * 8, speed: 0.5 + Math.random() * 2, alive: true,
      });
    }
    organismsRef.current = orgs;
    setGeneration(1);
  }, []);

  useEffect(() => { initOrganisms(); }, [initOrganisms]);

  const drawNaturalSelection = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    // Environment background
    ctx.fillStyle = envColor + '30';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Ground
    ctx.fillStyle = envColor + '40';
    ctx.fillRect(0, h * 0.85, w, h * 0.15);

    const t = Date.now() / 1000;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`الانتخاب الطبيعي - الجيل ${generation}`, w / 2, 20);

    // Update organisms
    organismsRef.current.forEach(org => {
      if (!org.alive || !isPlaying) return;
      org.x += (Math.random() - 0.5) * org.speed * 2;
      org.y += (Math.random() - 0.5) * org.speed;
      org.x = Math.max(10, Math.min(w - 10, org.x));
      org.y = Math.max(50, Math.min(h - 30, org.y));
    });

    // Draw organisms
    organismsRef.current.forEach(org => {
      if (!org.alive) return;
      ctx.beginPath();
      ctx.arc(org.x, org.y, org.size, 0, Math.PI * 2);
      ctx.fillStyle = org.color;
      ctx.fill();
      // Fitness indicator
      ctx.strokeStyle = org.fitness > 0.7 ? '#22c55e' : org.fitness > 0.4 ? '#f59e0b' : '#ef4444';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Stats
    const alive = organismsRef.current.filter(o => o.alive).length;
    const avgFitness = organismsRef.current.filter(o => o.alive).reduce((s, o) => s + o.fitness, 0) / Math.max(alive, 1);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`أحياء: ${alive} | متوسط اللياقة: ${avgFitness.toFixed(2)}`, w / 2, h - 8);
  }, [isPlaying, generation, envColor]);

  const drawMutations = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    const t = Date.now() / 1000;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('الطفرات الجينية', w / 2, 25);

    // DNA strand
    const dnaX = w / 2;
    for (let i = 0; i < 20; i++) {
      const y = 60 + i * 16;
      const offset = Math.sin(t * 2 + i * 0.5) * 30;
      const isMutated = i === 8 || i === 14;

      // Left strand
      ctx.beginPath();
      ctx.arc(dnaX - 50 + offset, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = isMutated ? '#ef4444' : (i % 2 === 0 ? '#3b82f6' : '#22c55e');
      ctx.fill();

      // Right strand
      ctx.beginPath();
      ctx.arc(dnaX + 50 - offset, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = isMutated ? '#f97316' : (i % 2 === 0 ? '#f59e0b' : '#a78bfa');
      ctx.fill();

      // Base pair connection
      ctx.beginPath();
      ctx.moveTo(dnaX - 45 + offset, y);
      ctx.lineTo(dnaX + 45 - offset, y);
      ctx.strokeStyle = isMutated ? '#ef444460' : '#64748b40';
      ctx.lineWidth = isMutated ? 2 : 1;
      ctx.stroke();

      if (isMutated) {
        ctx.fillStyle = '#ef4444';
        ctx.font = '9px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('← طفرة!', dnaX + 60, y + 3);
      }
    }

    // Types of mutations
    const types = [
      { name: 'استبدال', desc: 'تغيير قاعدة بأخرى', color: '#f59e0b', x: 80 },
      { name: 'إضافة', desc: 'إضافة قاعدة جديدة', color: '#22c55e', x: w / 2 },
      { name: 'حذف', desc: 'حذف قاعدة', color: '#ef4444', x: w - 80 },
    ];

    types.forEach(tp => {
      ctx.fillStyle = tp.color + '20';
      ctx.beginPath();
      ctx.roundRect(tp.x - 55, h - 60, 110, 45, 6);
      ctx.fill();
      ctx.fillStyle = tp.color;
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(tp.name, tp.x, h - 38);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px Arial';
      ctx.fillText(tp.desc, tp.x, h - 22);
    });
  }, []);

  const drawAdaptation = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    const t = Date.now() / 1000;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('بقاء الأصلح والتكيف', w / 2, 25);

    // Timeline of adaptation
    const stages = [
      { gen: 'الجيل 1', desc: 'تنوع عشوائي في الصفات', diversity: [0.2, 0.4, 0.6, 0.8, 1.0] },
      { gen: 'الجيل 10', desc: 'الأقوى ينجو ويتكاثر', diversity: [0.5, 0.6, 0.7, 0.8, 0.9] },
      { gen: 'الجيل 50', desc: 'الصفات المفيدة تسود', diversity: [0.7, 0.75, 0.8, 0.85, 0.9] },
      { gen: 'الجيل 100', desc: 'تكيف شبه كامل', diversity: [0.85, 0.88, 0.9, 0.92, 0.95] },
    ];

    stages.forEach((s, si) => {
      const y = 60 + si * 80;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(30, y, w - 60, 65, 8);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(s.gen, w - 45, y + 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Arial';
      ctx.fillText(s.desc, w - 45, y + 38);

      // Fitness circles
      s.diversity.forEach((d, di) => {
        const cx = 70 + di * 40;
        const pulse = Math.sin(t * 2 + si + di) * 2;
        ctx.beginPath();
        ctx.arc(cx, y + 30 + pulse, 8 + d * 5, 0, Math.PI * 2);
        const green = Math.floor(d * 200);
        ctx.fillStyle = `rgb(${255 - green}, ${green}, 50)`;
        ctx.fill();
      });
    });
  }, []);

  // Auto advance generation
  useEffect(() => {
    if (!isPlaying || activeTab !== 'natural-selection') return;
    const interval = setInterval(() => {
      // Selection: remove weakest
      const sorted = organismsRef.current.filter(o => o.alive).sort((a, b) => b.fitness - a.fitness);
      if (sorted.length > 10) {
        sorted.slice(-3).forEach(o => o.alive = false);
      }
      // Reproduction with mutation
      const parents = sorted.filter(o => o.alive).slice(0, 5);
      parents.forEach(p => {
        if (organismsRef.current.filter(o => o.alive).length < 30) {
          const mutation = (Math.random() - 0.5) * (mutationRate / 50);
          organismsRef.current.push({
            x: p.x + (Math.random() - 0.5) * 50,
            y: p.y + (Math.random() - 0.5) * 30,
            color: p.color, fitness: Math.max(0, Math.min(1, p.fitness + mutation)),
            size: p.size + (Math.random() - 0.5) * 2,
            speed: p.speed + (Math.random() - 0.5) * 0.3,
            alive: true,
          });
        }
      });
      setGeneration(g => g + 1);
    }, 2000);
    return () => clearInterval(interval);
  }, [isPlaying, activeTab, mutationRate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = () => {
      const cw = canvas.width, ch = canvas.height;
      if (activeTab === 'natural-selection') drawNaturalSelection(ctx, cw, ch);
      else if (activeTab === 'mutations') drawMutations(ctx, cw, ch);
      else drawAdaptation(ctx, cw, ch);
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [activeTab, drawNaturalSelection, drawMutations, drawAdaptation]);

  const quizQuestions = [
    { question: 'من صاحب نظرية التطور بالانتخاب الطبيعي؟', options: ['نيوتن', 'أينشتاين', 'داروين', 'مندل'], correctIndex: 2, explanation: 'تشارلز داروين نشر نظرية التطور بالانتخاب الطبيعي في كتابه "أصل الأنواع" عام 1859.' },
    { question: 'ما المقصود ببقاء الأصلح؟', options: ['بقاء الأقوى جسدياً', 'بقاء الأكثر تكيفاً مع البيئة', 'بقاء الأكبر حجماً', 'بقاء الأسرع'], correctIndex: 1, explanation: 'بقاء الأصلح يعني أن الكائنات الأكثر تكيفاً مع بيئتها هي التي تنجو وتتكاثر.' },
    { question: 'ما مصدر التنوع الوراثي؟', options: ['التغذية', 'الطفرات والتكاثر الجنسي', 'التعليم', 'البيئة فقط'], correctIndex: 1, explanation: 'الطفرات والتكاثر الجنسي (العبور والتوزيع الحر) هما المصدران الرئيسيان للتنوع الوراثي.' },
    { question: 'ما الدليل الأقوى على التطور؟', options: ['السجل الأحفوري والتشريح المقارن', 'لون الحيوانات', 'حجم الكائنات', 'سرعة الحركة'], correctIndex: 0, explanation: 'السجل الأحفوري يوثق تغير الكائنات عبر الزمن، والتشريح المقارن يكشف عن أعضاء متماثلة بين الأنواع.' },
    { question: 'ما الانتواع (Speciation)؟', options: ['تكوّن أنواع جديدة من نوع واحد', 'انقراض الأنواع', 'هجرة الحيوانات', 'تكاثر الأنواع'], correctIndex: 0, explanation: 'الانتواع يحدث عندما تنعزل مجموعة عن النوع الأصلي وتتراكم اختلافات وراثية كافية لتكوين نوع جديد.' },
    { question: 'أي أنواع الطفرات النقطية ينتج عن تغيير قاعدة نيتروجينية واحدة بأخرى في شريط DNA؟', options: ['طفرة الاستبدال', 'طفرة الحذف', 'طفرة الإضافة', 'طفرة التضاعف الكروموسومي'], correctIndex: 0, explanation: 'طفرة الاستبدال تحدث عند إحلال قاعدة نيتروجينية محل أخرى في تسلسل DNA، وقد تغيّر حمضاً أمينياً واحداً أو لا تغيّره.' },
    { question: 'كيف تتطور مقاومة البكتيريا للمضادات الحيوية عبر الانتخاب الطبيعي؟', options: ['تتعلم البكتيريا تفادي المضاد بالتدريب', 'تنجو البكتيريا الحاملة لطفرات مقاومة وتتكاثر لتنقل الصفة', 'يحوّل المضاد الحيوي جميع البكتيريا إلى سلالات مقاومة', 'تختفي الجينات في البكتيريا عند تعرضها للمضاد'], correctIndex: 1, explanation: 'يقضي المضاد الحيوي على البكتيريا الحساسة بينما تنجو الأفراد التي تمتلك طفرات مقاومة وتتكاثر، فتسود الصفة في الأجيال التالية.' },
    { question: 'ماذا تصف معادلة هاردي-واينبرغ (p² + 2pq + q² = 1) في علم الوراثة السكانية؟', options: ['سرعة انقسام الخلايا الجسدية', 'ثبات الترددات الأليلية والجينية في جماعة لا تتطور', 'معدل استهلاك الطاقة في الكائنات الحية', 'عدد الكروموسومات في الأمشاج'], correctIndex: 1, explanation: 'توضح معادلة هاردي-واينبرغ أن ترددات الأليلات والطرز الجينية تبقى ثابتة عبر الأجيال عند غياب عوامل التطور كالانتخاب والطفرات والهجرة.' },
    { question: 'أي الشروط الآتية يخلّ بتوازن هاردي-واينبرغ ويؤدي إلى تغير التردد الأليلي في الجماعة؟', options: ['تزاوج عشوائي بين الأفراد', 'حجم جماعة كبير جداً', 'حدوث انتخاب طبيعي أو طفرات وراثية', 'عدم وجود هجرة للأفراد'], correctIndex: 2, explanation: 'يشترط توازن هاردي-واينبرغ غياب الانتخاب الطبيعي والطفرات والهجرة والانجراف الوراثي مع تزاوج عشوائي وحجم جماعة كبير.' },
    { question: 'تطابق لون الفراشات مع لون لحاء الأشجار لتجنب المفترسات يُعد مثالاً على:', options: ['التمويه بوصفه تكيفاً تركيبياً', 'الطفرة المميتة', 'الانجراف الوراثي العشوائي', 'الانتخاب الاصطناعي'], correctIndex: 0, explanation: 'التمويه تكيف تركيبي يساعد الكائن الحي على الاندماج في بيئته، مما يزيد فرص بقائه وتكاثره.' },
    { question: 'كيف تُقاس اللياقة التطورية (Fitness) لكائن حي في علم الأحياء التطوري؟', options: ['بكتلة الجسم وطوله فقط', 'بسرعته في الجري والهرب', 'بقدرته على البقاء وإنتاج نسل خصب ينقل جيناته', 'بطول عمره بغض النظر عن التكاثر'], correctIndex: 2, explanation: 'اللياقة التطورية تعبّر عن مدى نجاح الكائن الحي في البقاء والتكاثر وتمرير أليلاته إلى الأجيال القادمة.' },
    { question: 'تشابه البنية العظمية في ذراع الإنسان وجناح الخفاش وزعنفة الحوت يُعرف بـ:', options: ['الأعضاء المتماثلة وتدل على سلف مشترك', 'الأعضاء المتناظرة الناتجة عن بيئة واحدة فقط', 'الصفات المكتسبة غير الموروثة', 'الطفرات الكروموسومية العشوائية'], correctIndex: 0, explanation: 'الأعضاء المتماثلة تتشابه في الأصل التشريحي والبنية الأساسية رغم اختلاف وظائفها، مما يشير إلى انحدارها من سلف مشترك.' },
    { question: 'ما المقصود بالانجراف الوراثي (Genetic Drift)؟', options: ['انتقال الأفراد بين البيئات المختلفة', 'تغير عشوائي في تردد الأليلات يكون أثره أكبر في الجماعات الصغيرة', 'اختيار الإنسان للصفات المرغوبة في المحاصيل', 'زيادة حجم الجماعة نتيجة وفرة الغذاء'], correctIndex: 1, explanation: 'الانجراف الوراثي هو تغير عشوائي في الترددات الأليلية بفعل الصدفة، ويظهر تأثيره بوضوح أكبر في الجماعات صغيرة الحجم.' },
    { question: 'ما الفرق الرئيسي بين الانتخاب الطبيعي والانتخاب الاصطناعي؟', options: ['الانتخاب الاصطناعي يحدث دون وجود تنوع وراثي', 'في الانتخاب الاصطناعي يختار الإنسان الصفات المرغوبة للتكاثر، بينما تفرض البيئة ذلك في الطبيعي', 'الانتخاب الطبيعي يقتصر على النباتات فقط', 'الانتخاب الاصطناعي لا يؤثر في تردد الأليلات'], correctIndex: 1, explanation: 'في الانتخاب الاصطناعي يوجّه الإنسان التكاثر لانتقاء صفات محددة كما في تربية الحيوانات والمحاصيل، أما الانتخاب الطبيعي فتحكمه عوامل البيئة.' },
    { question: 'كيف تسهم العزلة الجغرافية في حدوث الانتواع (تكون أنواع جديدة)؟', options: ['تزيد من التزاوج بين جميع أفراد الجماعة', 'تمنع التدفق الجيني بين المجموعتين فتتراكم اختلافات وراثية منفصلة', 'توقف حدوث الطفرات الوراثية تماماً', 'تؤدي دائماً إلى انقراض المجموعتين فوراً'], correctIndex: 1, explanation: 'العزلة الجغرافية تقطع التدفق الجيني بين المجموعات المنفصلة، ومع مرور الزمن وتراكم الطفرات والانتخاب الطبيعي قد تصبح غير قادرة على التزاوج فتشكّل أنواعاً جديدة.' },
  ];

  const aliveCount = organismsRef.current.filter(o => o.alive).length;
  const avgFitness = (organismsRef.current.filter(o => o.alive).reduce((s, o) => s + o.fitness, 0) / Math.max(aliveCount, 1)).toFixed(2);

  return (
    <SimulationLayout title="التطور والانتخاب الطبيعي" titleGradient="from-brand-from to-brand-to">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* CyberLabHUD Telemetry */}
          <CyberLabHUD
            title="مؤشرات الانتخاب الطبيعي والتكيف"
            metrics={[
              { label: 'الجيل الحالي', value: `الجيل ${generation}`, status: 'optimal' },
              { label: 'متوسط اللياقة (Fitness)', value: `${avgFitness}`, status: Number(avgFitness) > 0.5 ? 'optimal' : 'warning' },
              { label: 'الأفراد الأحياء', value: `${aliveCount}`, status: aliveCount > 10 ? 'optimal' : 'warning' },
              { label: 'معدل الطفرات', value: `${mutationRate}%`, status: 'normal' }
            ]}
          />

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-muted/60 border border-border w-full p-1 rounded-xl">
              <TabsTrigger value="natural-selection" className="flex-1 text-xs rounded-lg">الانتخاب الطبيعي</TabsTrigger>
              <TabsTrigger value="mutations" className="flex-1 text-xs rounded-lg">الطفرات</TabsTrigger>
              <TabsTrigger value="adaptation" className="flex-1 text-xs rounded-lg">التكيف</TabsTrigger>
            </TabsList>
          </Tabs>
          <canvas
            ref={canvasRef}
            width={600}
            height={400}
            data-preserve-dark
            className="w-full rounded-2xl border border-border bg-slate-950 shadow-sm"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="rounded-xl gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4 text-primary" /> : <Play className="w-4 h-4 text-primary" />}
              <span className="text-xs">{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={initOrganisms}
              aria-label="إعادة التشغيل"
              className="rounded-xl gap-1.5"
            >
              <RotateCcw className="w-4 h-4 text-primary" />
              <span className="text-xs">إعادة الجيل</span>
            </Button>
          </div>
          {activeTab === 'natural-selection' && (
            <div className="p-4 bg-card border border-border rounded-2xl shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-foreground">معدل الطفرات الوراثية</label>
                <span className="font-mono font-bold text-primary">{mutationRate}%</span>
              </div>
              <Slider value={[mutationRate]} onValueChange={v => setMutationRate(v[0])} min={1} max={50} step={1} />
            </div>
          )}
        </div>
        <div className="space-y-4">
          <LiveAILabCoPilot
            simName="التطور والانتخاب الطبيعي"
            currentParameters={{
              "الجيل": `الجيل ${generation}`,
              "اللياقة المتوسطة": `${avgFitness}`,
              "الأحياء": `${aliveCount}`,
              "الطفرات": `${mutationRate}%`
            }}
            subject="biology"
            liveHint={
              Number(avgFitness) > 0.6
                ? "تراكم الصفات المفيدة أدى إلى زيادة لياقة المجموعة وتكيفها مع خلفية البيئة!"
                : "الانتخاب الطبيعي يغربل الأفراد ذوي التمويه الأضعف لتمرير جينات الأكثر تكيفاً."
            }
          />

          <LabChallengeEngine
            challenges={EVOLUTION_CHALLENGES}
            currentParams={{
              generation,
              aliveCount,
              mutationRate
            }}
          />

          <InfoSection
            data={[
              { label: 'الجيل', value: generation, color: 'text-amber-300' },
              { label: 'معدل الطفرات', value: mutationRate, unit: '%', color: 'text-green-300' },
              { label: 'أحياء', value: organismsRef.current.filter(o => o.alive).length, color: 'text-cyan-300' },
            ]}
            formulas={[
              { name: 'معادلة هاردي-واينبرغ', formula: 'p² + 2pq + q² = 1', description: 'توازن التردد الأليلي في غياب التطور' },
            ]}
            facts={[
              'التطور عملية تستغرق ملايين السنين عادة',
              'البكتيريا يمكن أن تتطور في أسابيع (مقاومة المضادات الحيوية)',
              'كل الكائنات الحية تشترك في سلف مشترك',
            ]}
          />
          <QuizSection questions={quizQuestions} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default EvolutionSimulation;
