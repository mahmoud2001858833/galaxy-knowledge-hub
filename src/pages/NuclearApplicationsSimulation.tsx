import React, { useRef, useEffect, useState, useCallback } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Play, Pause, RotateCcw } from 'lucide-react';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';

interface MedicineOrgan {
  id: string;
  label: string;
  isotope: string;
  halfLifeHours: number;
  xOffset: number;
  yOffset: number;
  side: 'left' | 'right';
}

const MEDICINE_ORGANS: MedicineOrgan[] = [
  { id: 'brain', label: 'الدماغ', isotope: 'Tc-99m', halfLifeHours: 6, xOffset: 0, yOffset: -95, side: 'left' },
  { id: 'heart', label: 'القلب', isotope: 'Tl-201', halfLifeHours: 73, xOffset: -16, yOffset: -32, side: 'left' },
  { id: 'liver', label: 'الكبد', isotope: 'Tc-99m', halfLifeHours: 6, xOffset: 22, yOffset: -10, side: 'right' },
  { id: 'bones', label: 'العظام', isotope: 'Tc-99m', halfLifeHours: 6, xOffset: 0, yOffset: 78, side: 'right' },
];

const QUIZ_QUESTIONS = [
  {
    question: 'ما هو عمر النصف للكربون-14؟',
    options: ['1000 سنة', '5730 سنة', '10000 سنة', '100000 سنة'],
    correctIndex: 1,
    explanation: 'عمر النصف للكربون-14 هو 5730 سنة، مما يجعله مناسباً لتأريخ المواد العضوية حتى نحو 50000 سنة.',
  },
  {
    question: 'ما النظير المستخدم في مسح القلب؟',
    options: ['I-131', 'Tl-201', 'Co-60', 'U-235'],
    correctIndex: 1,
    explanation: 'الثاليوم-201 (Tl-201) يُستخدم في التصوير القلبي لأنه يتراكم في عضلة القلب.',
  },
  {
    question: 'ما الوقود الرئيسي في المفاعلات النووية؟',
    options: ['الكربون-14', 'اليورانيوم-235', 'الكوبالت-60', 'الراديوم-226'],
    correctIndex: 1,
    explanation: 'اليورانيوم-235 هو النظير القابل للانشطار المستخدم في معظم المفاعلات النووية.',
  },
  {
    question: 'ما الفرق بين الانشطار والاندماج النووي؟',
    options: [
      'الانشطار يقسم نواة ثقيلة والاندماج يدمج أنوية خفيفة',
      'لا فرق بينهما',
      'الانشطار أسرع دائماً',
      'الاندماج لا ينتج طاقة',
    ],
    correctIndex: 0,
    explanation:
      'الانشطار يقسم نواة ثقيلة (مثل U-235) إلى أنوية أخف، بينما الاندماج يدمج أنوية خفيفة (مثل نظائر الهيدروجين) لتكوين نواة أثقل.',
  },
  {
    question: 'ما أنواع الإشعاع النووي الثلاثة الرئيسية؟',
    options: ['ألفا وبيتا وغاما', 'أحمر وأخضر وأزرق', 'فوق بنفسجي وتحت أحمر وميكروويف', 'سيني وغاما وكوني'],
    correctIndex: 0,
    explanation: 'الأنواع الثلاثة هي: ألفا (نوى هيليوم)، وبيتا (إلكترونات)، وغاما (فوتونات عالية الطاقة).',
  },
  {
    question: 'إذا بدأت عينة بـ 100 غرام من الكربون-14، فكم يتبقى منها بعد مرور فترتي نصف عمر (11460 سنة)؟',
    options: ['50 غراماً', '25 غراماً', '12.5 غراماً', 'صفر غرام'],
    correctIndex: 1,
    explanation: 'بعد نصف عمر واحد يتبقى 50% (50 غراماً)، وبعد نصف عمر ثانٍ يتبقى 25% أي 25 غراماً وفق العلاقة N = N₀·(1/2)².',
  },
  {
    question: 'إلى أي عنصر يتحلل الكربون-14 (C-14) عند انبعاث جسيم بيتا السالب؟',
    options: ['الأكسجين-16', 'النيتروجين-14', 'الكربون-12', 'الهيليوم-4'],
    correctIndex: 1,
    explanation: 'يتحول نيوترون داخل نواة الكربون-14 إلى بروتون وإلكترون (جسيم بيتا)، فيزداد العدد الذري بمقدار 1 ويتكون النيتروجين-14.',
  },
  {
    question: 'عُثر على قطعة خشب أثرية تحتوي على 12.5% فقط من نسبة الكربون-14 الأصلية؛ كم عدد أنصاف الأعمار التي مرت عليها؟',
    options: ['نصف عمر واحد', 'نصفا عمر', 'ثلاثة أنصاف أعمار', 'أربعة أنصاف أعمار'],
    correctIndex: 2,
    explanation: 'لأن (1/2)³ = 1/8 = 12.5%، فهذا يعني مرور 3 أنصاف أعمار (نحو 17190 سنة).',
  },
  {
    question: 'أي المواد الآتية يمكن تحديد عمرها باستخدام التأريخ بالكربون-14؟',
    options: ['الصخور البركانية القديمة', 'المعادن مثل الذهب والحديد', 'البقايا العضوية كالأخشاب والعظام', 'الزجاج الصناعي الحديث'],
    correctIndex: 2,
    explanation: 'التأريخ بالكربون-14 يقتصر على المواد العضوية التي كانت جزءاً من كائنات حية تتبادل الكربون مع الغلاف الجوي.',
  },
  {
    question: 'لماذا يبدأ تناقص نسبة الكربون-14 في الكائن الحي بعد موته فقط؟',
    options: [
      'لأنه يتوقف عن تبادل الكربون مع البيئة فيستمر التحلل دون تعويض',
      'لأن الكربون-14 لا يتحلل داخل الكائن الحي',
      'لأن درجة حرارة الجسم ترتفع بعد الموت',
      'لأن الأكسجين يدمر الكربون-14 بعد الموت',
    ],
    correctIndex: 0,
    explanation: 'أثناء الحياة يعوّض الكائن ما يتحلل من الكربون-14 عبر التنفس والغذاء، وعند الموت يتوقف التعويض فتتناقص نسبته بمعدل ثابت.',
  },
  {
    question: 'ما النظير المشع الأكثر استخداماً في التصوير الطبي التشخيصي للدماغ والعظام والكبد؟',
    options: ['اليورانيوم-238', 'التكنيشيوم-99m (Tc-99m)', 'البلوتونيوم-239', 'الكربون-14'],
    correctIndex: 1,
    explanation: 'يُعد التكنيشيوم-99m (Tc-99m) مثالياً للتصوير الطبي لأن عمر نصفه قصير (نحو 6 ساعات) ويصدر أشعة غاما مناسبة للتصوير بجرعة إشعاعية منخفضة.',
  },
  {
    question: 'أي النظائر المشعة الآتية يُستخدم في تشخيص وعلاج أمراض الغدة الدرقية؟',
    options: ['اليود-131 (I-131)', 'الكربون-14 (C-14)', 'اليورانيوم-235 (U-235)', 'الراديوم-226 (Ra-226)'],
    correctIndex: 0,
    explanation: 'تمتص الغدة الدرقية اليود بشكل انتقائي، لذا يُستخدم اليود-131 لتصويرها وعلاج فرط نشاطها وأورامها.',
  },
  {
    question: 'كيف تتحول الطاقة النووية الناتجة عن الانشطار داخل المفاعل النووي إلى طاقة كهربائية؟',
    options: [
      'تُحوَّل الإشعاعات مباشرة إلى تيار في الأسلاك دون حرارة',
      'تُسخّن الحرارة الناتجة الماء لتوليد بخار يدير التوربين والمولد الكهربائي',
      'يُحرق اليورانيوم بالأكسجين لتشغيل المحرك',
      'تُستخدم أشعة ألفا لدفع شفرات التوربين مباشرة',
    ],
    correctIndex: 1,
    explanation: 'تُستخدم حرارة الانشطار النووي لتسخين الماء وإنتاج بخار عالي الضغط يدير التوربين المتصل بالمولد الكهربائي.',
  },
  {
    question: 'ما الوظيفة الأساسية لقضبان التحكم داخل المفاعل النووي؟',
    options: [
      'امتصاص النيوترونات الزائدة لتنظيم سرعة التفاعل المتسلسل',
      'زيادة كمية الوقود النووي داخل القلب',
      'توليد الكهرباء مباشرة من البخار',
      'تبريد التوربين الكهربائي',
    ],
    correctIndex: 0,
    explanation: 'تُصنع قضبان التحكم من مواد ماصة للنيوترونات (مثل البورون أو الكادميوم) للتحكم في معدل الانشطار ومنع تسارع التفاعل المتسلسل.',
  },
  {
    question: 'أي أنواع الإشعاع النووي الآتية يمتلك أعلى قدرة على النفاذ عبر المواد ويتطلب حاجزاً سميكاً من الرصاص أو الخرسانة لإيقافه؟',
    options: ['جسيمات ألفا', 'جسيمات بيتا', 'أشعة غاما', 'البروتونات البطيئة'],
    correctIndex: 2,
    explanation: 'أشعة غاما موجات كهرومغناطيسية عالية الطاقة عديمة الشحنة والكتلة، لذا تتميز بأعلى قدرة على الاختراق مقارنة بجسيمات ألفا وبيتا.',
  },
];

const NuclearApplicationsSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const animTimeRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [activeTab, setActiveTab] = useState<'carbon-dating' | 'medicine' | 'reactor'>('carbon-dating');

  // Carbon-14 state
  const [halfLives, setHalfLives] = useState(1.0);

  // Nuclear medicine state
  const [selectedOrganId, setSelectedOrganId] = useState<string>('brain');
  const [medicineHours, setMedicineHours] = useState<number>(6);

  // Nuclear reactor state
  const [controlRods, setControlRods] = useState<number>(20); // 0% = full power, 100% = shutdown

  const selectedOrgan = MEDICINE_ORGANS.find((o) => o.id === selectedOrganId) ?? MEDICINE_ORGANS[0];
  const medicineRemainingPct = Math.pow(0.5, medicineHours / selectedOrgan.halfLifeHours) * 100;

  const reactorPowerFraction = Math.max(0, (100 - controlRods) / 100);
  const reactorPowerMW = reactorPowerFraction * 1000;
  const turbineRPM = Math.round(reactorPowerFraction * 1800);
  const steamTempC = Math.round(100 + reactorPowerFraction * 220);

  const medicineMaxHours = selectedOrgan.halfLifeHours > 24 ? 144 : 24;
  const medicineStepHours = selectedOrgan.halfLifeHours > 24 ? 2 : 1;

  const handleSelectOrgan = (organId: string) => {
    setSelectedOrganId(organId);
    const nextOrgan = MEDICINE_ORGANS.find((o) => o.id === organId) ?? MEDICINE_ORGANS[0];
    const nextMax = nextOrgan.halfLifeHours > 24 ? 144 : 24;
    setMedicineHours((prev) => Math.min(prev, nextMax));
  };

  const handleReset = () => {
    animTimeRef.current = 0;
    if (activeTab === 'carbon-dating') {
      setHalfLives(0);
    } else if (activeTab === 'medicine') {
      setSelectedOrganId('brain');
      setMedicineHours(0);
    } else {
      setControlRods(20);
    }
    setIsPlaying(true);
  };

  const drawCarbonDating = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const decayFraction = Math.pow(0.5, halfLives);
      const totalAtoms = 100;
      const remaining = Math.round(totalAtoms * decayFraction);

      // Title
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 17px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('التأريخ بالكربون-14 (C-14 → N-14)', w / 2, 26);

      // Atom grid (left side)
      const gridX = 28;
      const gridY = 54;
      const cols = 10;
      const cellSize = 22;
      for (let i = 0; i < totalAtoms; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = gridX + col * cellSize + cellSize / 2;
        const y = gridY + row * cellSize + cellSize / 2;
        const isC14 = i < remaining;
        const pulse = isC14 ? Math.sin(t * 3 + i * 0.45) * 0.9 : 0;

        ctx.beginPath();
        ctx.arc(x, y, 7.2 + pulse, 0, Math.PI * 2);
        ctx.fillStyle = isC14 ? '#22c55e' : '#64748b';
        if (isC14) {
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 4 + (pulse + 1) * 2;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Legend placed cleanly below the atom grid (no overlap with graph)
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`● C-14 المتبقي: ${remaining} ذرة`, gridX, 298);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`● N-14 المتحلل: ${totalAtoms - remaining} ذرة`, gridX, 320);

      // Decay curve (right side) with proper axes, ticks, and units
      const gx = 320;
      const gy = 68;
      const gw = 248;
      const gh = 200;

      // Grid lines
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let step = 0; step <= 4; step++) {
        const y = gy + (step / 4) * gh;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + gw, y);
        ctx.stroke();
      }
      for (let step = 0; step <= 5; step++) {
        const x = gx + (step / 5) * gw;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x, gy + gh);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      // Y-axis ticks & label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      ctx.textAlign = 'right';
      ctx.fillText('100%', gx - 6, gy + 4);
      ctx.fillText('50%', gx - 6, gy + gh / 2 + 4);
      ctx.fillText('0%', gx - 6, gy + gh + 4);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('النسبة المتبقية (%)', gx + gw / 2, gy - 12);

      // X-axis ticks & label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Arial';
      for (let step = 0; step <= 5; step++) {
        const x = gx + (step / 5) * gw;
        ctx.fillText(`${step}`, x, gy + gh + 16);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px Arial';
      ctx.fillText('عدد أنصاف الأعمار (t / t½)', gx + gw / 2, gy + gh + 34);

      // Exponential curve
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x = gx + (i / 100) * gw;
        const y = gy + gh - Math.pow(0.5, (i / 100) * 5) * gh;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Current position on curve
      const cx = gx + (halfLives / 5) * gw;
      const cy = gy + gh - decayFraction * gh;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Summary bar at bottom
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `أنصاف الأعمار: ${halfLives.toFixed(1)}   |   العمر المقدّر: ${(halfLives * 5730).toFixed(0)} سنة   |   المتبقي: ${(decayFraction * 100).toFixed(1)}%`,
        w / 2,
        h - 18
      );
    },
    [halfLives]
  );

  const drawNuclearMedicine = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 17px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('التصوير بالنظائر المشعة في الطب النووي', w / 2, 28);

      // Human body outline
      const cx = w / 2;
      const cy = h / 2 + 12;

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      // Head
      ctx.beginPath();
      ctx.arc(cx, cy - 95, 26, 0, Math.PI * 2);
      ctx.stroke();
      // Torso, arms, legs
      ctx.beginPath();
      ctx.moveTo(cx, cy - 69);
      ctx.lineTo(cx, cy + 42);
      ctx.moveTo(cx - 56, cy - 45);
      ctx.lineTo(cx + 56, cy - 45);
      ctx.moveTo(cx, cy + 42);
      ctx.lineTo(cx - 34, cy + 105);
      ctx.moveTo(cx, cy + 42);
      ctx.lineTo(cx + 34, cy + 105);
      ctx.stroke();

      // Radioactive tracer spots
      MEDICINE_ORGANS.forEach((organ, i) => {
        const sx = cx + organ.xOffset;
        const sy = cy + organ.yOffset;
        const isSelected = organ.id === selectedOrganId;
        const activityFactor = Math.pow(0.5, medicineHours / organ.halfLifeHours);
        const pulseBase = isSelected ? 12 : 8;
        const pulse = Math.sin(t * 3 + i) * 4 * activityFactor + pulseBase;

        // Glow ring
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(5, pulse), 0, Math.PI * 2);
        ctx.fillStyle = isSelected
          ? `rgba(34, 197, 94, ${0.25 + 0.45 * activityFactor})`
          : `rgba(56, 189, 248, ${0.15 + 0.25 * activityFactor})`;
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(sx, sy, isSelected ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#4ade80' : '#38bdf8';
        ctx.fill();

        // Leader line & readable 14px labels
        const labelX = organ.side === 'left' ? sx - 68 : sx + 68;
        ctx.strokeStyle = isSelected ? '#4ade80' : '#64748b';
        ctx.lineWidth = isSelected ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(sx + (organ.side === 'left' ? -10 : 10), sy);
        ctx.lineTo(labelX + (organ.side === 'left' ? 8 : -8), sy);
        ctx.stroke();

        ctx.textAlign = organ.side === 'left' ? 'right' : 'left';
        ctx.fillStyle = isSelected ? '#f8fafc' : '#cbd5e1';
        ctx.font = isSelected ? 'bold 15px Arial' : 'bold 14px Arial';
        ctx.fillText(`مسح ${organ.label}`, labelX, sy - 3);

        ctx.fillStyle = isSelected ? '#4ade80' : '#7dd3fc';
        ctx.font = '13px Arial';
        ctx.fillText(`${organ.isotope} (t½ = ${organ.halfLifeHours} ساعة)`, labelX, sy + 15);
      });

      // Bottom status bar
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `العضو المحدد: ${selectedOrgan.label} (${selectedOrgan.isotope})  |  بعد ${medicineHours} ساعة: النشاط المتبقي ${medicineRemainingPct.toFixed(1)}%`,
        w / 2,
        h - 18
      );
    },
    [selectedOrganId, selectedOrgan, medicineHours, medicineRemainingPct]
  );

  const drawNuclearReactor = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 17px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('محطة الطاقة النووية (الانشطار المتسلسل)', w / 2, 28);

      // Reactor vessel
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(45, 90, 155, 195, 10);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Fuel rods (U-235)
      for (let i = 0; i < 5; i++) {
        const rx = 64 + i * 26;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(rx, 130, 8, 135);
        const glow = (Math.sin(t * 4 + i) * 0.25 + 0.45) * reactorPowerFraction;
        if (glow > 0.02) {
          ctx.fillStyle = `rgba(251, 191, 36, ${glow})`;
          ctx.fillRect(rx - 4, 130, 16, 135);
        }
      }

      // Control rods (move down as controlRods % increases)
      const rodDepth = (controlRods / 100) * 130;
      ctx.fillStyle = '#94a3b8';
      for (let i = 0; i < 4; i++) {
        const cxRod = 77 + i * 26;
        ctx.fillRect(cxRod, 72, 6, 35 + rodDepth);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 13px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`قضبان التحكم (${controlRods}%)`, 122, 62);

      // Reactor vessel label (readable 14px)
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('قلب المفاعل', 122, 308);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '13px Arial';
      ctx.fillText('(يورانيوم-235)', 122, 328);

      // Pipes between reactor and steam generator
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(200, 155);
      ctx.lineTo(255, 155);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(200, 240);
      ctx.lineTo(255, 240);
      ctx.stroke();

      // Steam generator
      ctx.fillStyle = '#1e40af';
      ctx.beginPath();
      ctx.roundRect(255, 110, 90, 165, 8);
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Steam generator label (previously missing)
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('مولّد البخار', 300, 308);

      // Steam pipe to turbine
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(345, 165);
      ctx.lineTo(395, 165);
      ctx.stroke();

      // Steam particles rising
      if (reactorPowerFraction > 0.05) {
        for (let i = 0; i < 6; i++) {
          const sx = 300 + Math.sin(t * 2.5 + i) * 14;
          const sy = 104 - ((t * 28 * reactorPowerFraction + i * 14) % 45);
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.fill();
        }
      }

      // Turbine
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(435, 175, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 4 * reactorPowerFraction;
        ctx.beginPath();
        ctx.moveTo(435, 175);
        ctx.lineTo(435 + Math.cos(a) * 34, 175 + Math.sin(a) * 34);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('التوربين', 435, 238);

      // Shaft & Generator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(475, 175);
      ctx.lineTo(500, 175);
      ctx.stroke();

      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.roundRect(500, 148, 66, 54, 6);
      ctx.fill();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Arial';
      ctx.fillText('⚡', 533, 182);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px Arial';
      ctx.fillText('المولّد', 533, 224);

      // Energy output in Arabic units
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `القدرة الكهربائية: ${reactorPowerMW.toFixed(0)} ميغاواط   |   حرارة البخار: ${steamTempC} °م`,
        w / 2,
        h - 18
      );
    },
    [controlRods, reactorPowerFraction, reactorPowerMW, steamTempC]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    lastFrameRef.current = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - lastFrameRef.current) / 1000, 0.05);
      lastFrameRef.current = now;
      if (isPlaying) {
        animTimeRef.current += dt;
      }

      const cw = canvas.width;
      const ch = canvas.height;
      if (activeTab === 'carbon-dating') {
        drawCarbonDating(ctx, cw, ch, animTimeRef.current);
      } else if (activeTab === 'medicine') {
        drawNuclearMedicine(ctx, cw, ch, animTimeRef.current);
      } else {
        drawNuclearReactor(ctx, cw, ch, animTimeRef.current);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [activeTab, isPlaying, drawCarbonDating, drawNuclearMedicine, drawNuclearReactor]);

  // Dynamic InfoSection content per active tab
  const infoContent =
    activeTab === 'carbon-dating'
      ? {
          data: [
            { label: 'عدد أنصاف الأعمار', value: halfLives.toFixed(1), unit: 'نصف عمر', color: 'text-primary' },
            { label: 'العمر المقدّر للعينة', value: (halfLives * 5730).toFixed(0), unit: 'سنة', color: 'text-foreground' },
            { label: 'النسبة المتبقية من C-14', value: (Math.pow(0.5, halfLives) * 100).toFixed(1), unit: '%', color: 'text-primary' },
          ],
          formulas: [
            { name: 'قانون التحلل الإشعاعي', formula: 'N(t) = N₀ · (1/2)^(t / t½)', description: 'كمية الكربون-14 المتبقية بعد زمن t (حيث t½ = 5730 سنة)' },
          ],
          explanation:
            'يعتمد التأريخ بالكربون-14 على قياس النسبة المتبقية من النظير المشع C-14 في البقايا العضوية بعد موت الكائن الحي وتوقفه عن تبادل الكربون مع الغلاف الجوي.',
          facts: [
            'اكتشف ويلارد ليبي طريقة التأريخ بالكربون-14 عام 1949 ونال بها جائزة نوبل في الكيمياء.',
            'يتحلل الكربون-14 بإصدار جسيم بيتا السالب ليتحول إلى النيتروجين-14 المستقر.',
            'تصل دقة التأريخ بالكربون-14 إلى نحو 50,000 سنة للعينات العضوية كالأخشاب والعظام.',
          ],
        }
      : activeTab === 'medicine'
        ? {
            data: [
              { label: 'النظير المستخدم', value: selectedOrgan.isotope, color: 'text-primary' },
              { label: 'عمر النصف للنظير', value: String(selectedOrgan.halfLifeHours), unit: 'ساعة', color: 'text-foreground' },
              { label: 'النشاط الإشعاعي المتبقي', value: medicineRemainingPct.toFixed(1), unit: '%', color: 'text-primary' },
            ],
            formulas: [
              { name: 'النشاط الإشعاعي الطبي', formula: 'A(t) = A₀ · (1/2)^(t / t½)', description: 'تناقص النشاط الإشعاعي للنظير داخل الجسم مع مرور الساعات' },
            ],
            explanation:
              'يستخدم الطب النووي كميات دقيقة من النظائر المشعة قصيرة العمر مثل التكنيشيوم-99m والثاليوم-201 لتصوير الأعضاء الداخلية وتشخيص الأمراض بدقة عالية وبأقل جرعة إشعاعية ممكنة.',
            facts: [
              'التكنيشيوم-99m (Tc-99m) هو الأكثر استخداماً عالمياً لأن عمر نصفه 6 ساعات فقط.',
              'يُستخدم اليود-131 (I-131) لتصوير الغدة الدرقية وعلاج فرط نشاطها وأورامها.',
              'تُلتقط أشعة غاما المنبعثة من النظائر بواسطة كاميرا غاما لتكوين صورة وظيفية للعضو.',
            ],
          }
        : {
            data: [
              { label: 'إدخال قضبان التحكم', value: String(controlRods), unit: '%', color: 'text-foreground' },
              { label: 'القدرة الكهربائية', value: reactorPowerMW.toFixed(0), unit: 'ميغاواط', color: 'text-primary' },
              { label: 'سرعة دوران التوربين', value: String(turbineRPM), unit: 'دورة/دقيقة', color: 'text-foreground' },
            ],
            formulas: [
              { name: 'طاقة الانشطار النووي', formula: 'E = Δm · c²', description: 'تحوّل النقص الكتلي أثناء انشطار اليورانيوم-235 إلى طاقة حرارية هائلة' },
            ],
            explanation:
              'في المفاعل النووي تُنتج انشطارات اليورانيوم-235 حرارة عالية تُسخّن الماء في مولّد البخار؛ فيدير البخار التوربين المتصل بالمولّد الكهربائي، بينما تنظم قضبان التحكم سرعة التفاعل بامتصاص النيوترونات.',
            facts: [
              'تُنتج المفاعلات النووية نحو 10% من الكهرباء العالمية دون انبعاثات مباشرة لثاني أكسيد الكربون.',
              'تُصنع قضبان التحكم من البورون أو الكادميوم لامتصاص النيوترونات الزائدة وإيقاف التفاعل عند الحاجة.',
              'إدخال قضبان التحكم بنسبة 100% يوقف التفاعل المتسلسل ويخفض القدرة الكهربائية إلى الصفر.',
            ],
          };

  return (
    <div data-preserve-dark>
      <SimulationLayout
        title="الكيمياء النووية التطبيقية"
        titleGradient="from-green-400 to-yellow-400"
        backgroundGradient="from-slate-900 via-green-900 to-slate-900"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as 'carbon-dating' | 'medicine' | 'reactor')}
              dir="rtl"
            >
              <TabsList className="grid w-full grid-cols-3 border border-border bg-card">
                <TabsTrigger value="carbon-dating" className="min-h-10 text-xs sm:text-sm">
                  التأريخ بالكربون
                </TabsTrigger>
                <TabsTrigger value="medicine" className="min-h-10 text-xs sm:text-sm">
                  الطب النووي
                </TabsTrigger>
                <TabsTrigger value="reactor" className="min-h-10 text-xs sm:text-sm">
                  المفاعل النووي
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <canvas
              ref={canvasRef}
              width={600}
              height={400}
              className="w-full rounded-xl border border-border bg-card"
            />

            {/* Shared Play/Pause & Reset + Tab-specific interactive controls */}
            <div className="space-y-4 rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="min-h-11 flex-1 gap-2"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'إيقاف الحركة' : 'تشغيل الحركة'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className="min-h-11 gap-2"
                  aria-label="إعادة ضبط التجربة"
                >
                  <RotateCcw className="h-4 w-4" />
                  إعادة ضبط
                </Button>
              </div>

              {activeTab === 'carbon-dating' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-muted-foreground">عدد أنصاف الأعمار</span>
                    <span className="font-mono font-bold text-foreground">
                      {halfLives.toFixed(1)} نصف عمر ({(halfLives * 5730).toFixed(0)} سنة)
                    </span>
                  </div>
                  <Slider
                    value={[halfLives]}
                    onValueChange={(v) => setHalfLives(v[0])}
                    min={0}
                    max={5}
                    step={0.1}
                  />
                </div>
              )}

              {activeTab === 'medicine' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="block text-xs text-muted-foreground sm:text-sm">اختر العضو المراد فحصه:</span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {MEDICINE_ORGANS.map((organ) => (
                        <Button
                          key={organ.id}
                          type="button"
                          variant={selectedOrganId === organ.id ? 'default' : 'outline'}
                          onClick={() => handleSelectOrgan(organ.id)}
                          className="min-h-11 text-xs sm:text-sm"
                        >
                          {organ.label} ({organ.isotope})
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="text-muted-foreground">الزمن المنقضي بعد الحقن</span>
                      <span className="font-mono font-bold text-foreground">{medicineHours} ساعة</span>
                    </div>
                    <Slider
                      value={[medicineHours]}
                      onValueChange={(v) => setMedicineHours(v[0])}
                      min={0}
                      max={medicineMaxHours}
                      step={medicineStepHours}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'reactor' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-muted-foreground">نسبة إدخال قضبان التحكم</span>
                    <span className="font-mono font-bold text-foreground">
                      {controlRods}% — القدرة: {reactorPowerMW.toFixed(0)} ميغاواط
                    </span>
                  </div>
                  <Slider
                    value={[controlRods]}
                    onValueChange={(v) => setControlRods(v[0])}
                    min={0}
                    max={100}
                    step={5}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <InfoSection
              data={infoContent.data}
              formulas={infoContent.formulas}
              explanation={infoContent.explanation}
              facts={infoContent.facts}
            />
            <QuizSection questions={QUIZ_QUESTIONS} />
          </div>
        </div>
      </SimulationLayout>
    </div>
  );
};

export default NuclearApplicationsSimulation;
