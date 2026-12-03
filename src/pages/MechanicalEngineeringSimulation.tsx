import React, { useRef, useEffect, useState, useCallback } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, RotateCcw } from 'lucide-react';

type MechMode = 'lever' | 'pulley' | 'gears';

const QUIZ_QUESTIONS = [
  {
    question: 'ما الميزة الميكانيكية لنظام 4 بكرات؟',
    options: ['2', '3', '4', '8'],
    correctIndex: 2,
    explanation: 'الميزة الميكانيكية = عدد الحبال الحاملة = عدد البكرات = 4',
  },
  {
    question: 'أي نوع رافعة يكون المحور في المنتصف؟',
    options: ['الأولى', 'الثانية', 'الثالثة', 'لا يوجد'],
    correctIndex: 0,
    explanation: 'النوع الأول: المحور (الارتكاز) بين القوة والحمل، مثل الأرجوحة والمقص',
  },
  {
    question: 'إذا كانت نسبة التروس 1:3، فكم تزيد سرعة الترس الصغير؟',
    options: ['مرتين', '3 مرات', '4 مرات', 'لا تتغير'],
    correctIndex: 1,
    explanation: 'الترس الصغير يدور أسرع بنسبة عكسية لعدد الأسنان: 3 مرات أسرع',
  },
  {
    question: 'رافعة ذراعها 3:1، ما القوة اللازمة لرفع 90N؟',
    options: ['30N', '45N', '90N', '270N'],
    correctIndex: 0,
    explanation: 'F₁ × d₁ = F₂ × d₂ → F₁ × 3 = 90 × 1 → F₁ = 30N',
  },
  {
    question: 'لماذا لا تُنشئ الآلة البسيطة طاقة إضافية؟',
    options: ['بسبب الاحتكاك', 'قانون حفظ الطاقة', 'بسبب الجاذبية', 'بسبب الحرارة'],
    correctIndex: 1,
    explanation: 'قانون حفظ الطاقة: الشغل الداخل = الشغل الخارج. الآلة تغير شكل القوة لا مقدار الشغل',
  },
  {
    question: 'في أي نوع من الروافع يقع الحمل بين نقطة الارتكاز والقوة المطبقة، مثل عربة اليد وكسارة البندق؟',
    options: ['الرافعة من النوع الأول', 'الرافعة من النوع الثاني', 'الرافعة من النوع الثالث', 'البكرة الثابتة'],
    correctIndex: 1,
    explanation: 'في الرافعة من النوع الثاني يكون الحمل بين نقطة الارتكاز والقوة، فتكون ذراع القوة أطول من ذراع الحمل وتُضاعف القوة',
  },
  {
    question: 'في الرافعة من النوع الثالث (مثل الملقط وصنارة الصيد)، أين تقع القوة المطبقة وما فائدتها الرئيسة؟',
    options: [
      'بين الارتكاز والحمل، وتُستخدم لزيادة السرعة ومدى الحركة',
      'بين الارتكاز والحمل، وتُستخدم لمضاعفة القوة دائماً',
      'عند نقطة الارتكاز لتقليل الاحتكاك',
      'خلف نقطة الارتكاز لرفع أحمال ثقيلة جداً',
    ],
    correctIndex: 0,
    explanation: 'في النوع الثالث تقع القوة بين الارتكاز والحمل، فتكون الميزة الميكانيكية أقل من 1 لكنها تمنح مدى حركة وسرعة أكبر عند طرف الحمل',
  },
  {
    question: 'إذا طُبّقت قوة مقدارها 40N على رافعة نسبة ذراعها 2.5:1، فما مقدار الحمل الذي تستطيع رفعه عند الاتزان؟',
    options: ['16N', '65N', '100N', '120N'],
    correctIndex: 2,
    explanation: 'وفق قانون الرافعة F₁ × d₁ = F₂ × d₂، يكون الحمل F₂ = 40 × 2.5 = 100N',
  },
  {
    question: 'لرفع حجر ثقيل بأقل قوة ممكنة باستخدام عتلة (رافعة)، أين يجب وضع نقطة الارتكاز؟',
    options: [
      'أقرب ما يمكن إلى الحمل (الحجر)',
      'أقرب ما يمكن إلى يدك (نقطة القوة)',
      'في منتصف العتلة تماماً',
      'مكان نقطة الارتكاز لا يؤثر على القوة المطلوبة',
    ],
    correctIndex: 0,
    explanation: 'تقريب نقطة الارتكاز من الحمل يُطيل ذراع القوة d₁ ويُقصّر ذراع الحمل d₂، مما يزيد الميزة الميكانيكية ويقلل القوة اللازمة',
  },
  {
    question: 'ما الفائدة الرئيسة من استخدام بكرة ثابتة مفردة (حبل حامل واحد) لرفع دلو؟',
    options: [
      'مضاعفة القوة إلى الضعف',
      'تغيير اتجاه القوة المطبقة لتسهيل السحب للأسفل',
      'تخفيض الشغل الكلي إلى النصف',
      'إلغاء وزن الدلو تماماً',
    ],
    correctIndex: 1,
    explanation: 'الميزة الميكانيكية للبكرة الثابتة المفردة تساوي 1، فهي لا تقلل القوة لكنها تعكس اتجاهها لتسهيل السحب للأسفل',
  },
  {
    question: 'يُراد رفع صندوق وزنه 180N باستخدام نظام بكرات مثالي مكوّن من 6 حبال حاملة. ما القوة المطبقة اللازمة؟',
    options: ['18N', '30N', '60N', '1080N'],
    correctIndex: 1,
    explanation: 'القوة المطبقة = الحمل / الميزة الميكانيكية = 180 / 6 = 30N، لأن الحمل يتوزع بالتساوي على 6 حبال',
  },
  {
    question: 'في نظام بكرات ميزته الميكانيكية 4، إذا أردت رفع الحمل مسافة 1.5 متر للأعلى، فكم متراً يجب أن تسحب الحبل؟',
    options: ['0.375 متر', '1.5 متر', '4 أمتار', '6 أمتار'],
    correctIndex: 3,
    explanation: 'بسبب حفظ الشغل (F₁ × d₁ = F₂ × d₂)، تقليل القوة إلى الربع يتطلب مضاعفة مسافة السحب 4 مرات: 1.5 × 4 = 6 أمتار',
  },
  {
    question: 'عندما يتعاشق ترسان متجاوران ويدور الترس القائد مع عقارب الساعة، كيف يدور الترس المُقاد؟',
    options: [
      'في نفس الاتجاه (مع عقارب الساعة)',
      'في الاتجاه المعاكس (عكس عقارب الساعة)',
      'يتوقف الترس الثاني عن الدوران',
      'يدور باتجاه عشوائي حسب عدد أسنانه',
    ],
    correctIndex: 1,
    explanation: 'عند تعاشق ترسين خارجيين مباشرةً، تدفع أسنان الترس القائد أسنان الترس المقابل فيدور دائماً في الاتجاه المعاكس',
  },
  {
    question: 'ترس قائد يمتلك 40 سناً ويدور بسرعة 60 دورة/دقيقة، متعاشق مع ترس مُقاد يمتلك 20 سناً. ما سرعة الترس المُقاد؟',
    options: ['30 دورة/دقيقة', '60 دورة/دقيقة', '120 دورة/دقيقة', '240 دورة/دقيقة'],
    correctIndex: 2,
    explanation: 'من العلاقة ω₁ / ω₂ = N₂ / N₁ نحصل على ω₂ = 60 × (40 / 20) = 120 دورة/دقيقة',
  },
  {
    question: 'عند صعود السيارة لطريق جبلي شديد الانحدار، لماذا يُستخدم الترس المنخفض (الأول) في ناقل الحركة؟',
    options: [
      'لزيادة السرعة القصوى للسيارة وتقليل العزم',
      'لزيادة العزم على العجلات على حساب تقليل السرعة',
      'لتقليل الشغل الميكانيكي المطلوب إلى الصفر',
      'لتغيير اتجاه دوران المحرك',
    ],
    correctIndex: 1,
    explanation: 'في الترس المنخفض يقود ترس صغير ترساً كبيراً، فتقل سرعة الدوران لكن يزداد العزم الناتج ليساعد السيارة على صعود المنحدر',
  },
  {
    question: 'إذا وُضع ترس وسيط بين ترسين (ثلاثة تروس متعاشقة على التوالي)، كيف يكون اتجاه دوران الترس الثالث مقارنةً بالأول؟',
    options: [
      'عكس اتجاه الترس الأول',
      'في نفس اتجاه الترس الأول',
      'يدور نصف دورة ثم يعكس اتجاهه',
      'يعتمد على حجم الترس الوسيط فقط',
    ],
    correctIndex: 1,
    explanation: 'الترس الأول يدير الثاني بعكس اتجاهه، والثاني يدير الثالث بعكس اتجاهه أيضاً، فيدور الترس الثالث في نفس اتجاه الأول',
  },
  {
    question: 'إذا بذلت قوة مقدارها 50N لتحريك جسم مسافة 4 أمتار في اتجاه القوة، فما مقدار الشغل المبذول؟',
    options: ['12.5 جول', '54 جول', '200 جول', '400 جول'],
    correctIndex: 2,
    explanation: 'الشغل W = القوة × المسافة = F × d = 50 × 4 = 200 جول',
  },
  {
    question: 'آلة بسيطة تتطلب قوة مطبقة مقدارها 25N لرفع حمل وزنه 150N. ما الميزة الميكانيكية لهذه الآلة؟',
    options: ['4', '5', '6', '125'],
    correctIndex: 2,
    explanation: 'الميزة الميكانيكية MA = الحمل / القوة = 150 / 25 = 6، أي إن الآلة تضاعف القوة 6 مرات',
  },
  {
    question: 'في الآلات الحقيقية، لماذا تكون الكفاءة الميكانيكية دائماً أقل من 100%؟',
    options: [
      'لأن الميزة الميكانيكية تكون سالبة دائماً',
      'لأن جزءاً من الشغل الداخل يُفقد على شكل حرارة بسبب الاحتكاك',
      'لأن قانون حفظ الطاقة لا ينطبق على الآلات الحقيقية',
      'لأن الشغل الخارج أكبر دائماً من الشغل الداخل',
    ],
    correctIndex: 1,
    explanation: 'بسبب الاحتكاك بين الأجزاء المتحركة، يتحول جزء من الطاقة المبذولة إلى حرارة فيكون الشغل المفيد الخارج أقل من الشغل الداخل',
  },
  {
    question: 'عند فك صامولة عالقة باستخدام مفتاح ربط، لماذا يكون الضغط على طرف المقبض البعيد أسهل من الضغط قرب الصامولة؟',
    options: [
      'لأن زيادة طول ذراع القوة تزيد العزم الناتج لنفس القوة المطبقة',
      'لأن وزن مفتاح الربط يصبح صفراً عند الطرف البعيد',
      'لأن الاحتكاك يختفي عند إطالة ذراع القوة',
      'لأن القوة تتحول إلى سرعة زاوية فقط',
    ],
    correctIndex: 0,
    explanation: 'العزم يساوي القوة × ذراعها (τ = F × d)، لذلك كلما زادت المسافة عن محور الدوران زاد العزم الناتج بنفس القوة',
  },
];

const MechanicalEngineeringSimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [mode, setMode] = useState<MechMode>('lever');
  const [effortForce, setEffortForce] = useState(50);
  const [leverArm, setLeverArm] = useState(2);
  const [numPulleys, setNumPulleys] = useState(2);
  const [gearRatio, setGearRatio] = useState(3);
  const angleRef = useRef(0);

  const getMechanicalAdvantage = useCallback(() => {
    if (mode === 'lever') return leverArm;
    if (mode === 'pulley') return numPulleys;
    return gearRatio;
  }, [mode, leverArm, numPulleys, gearRatio]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width / 2, H = canvas.height / 2;
    ctx.clearRect(0, 0, W * 2, H * 2);
    ctx.save();

    const cx = W / 2, cy = H / 2;
    const angle = angleRef.current;

    if (mode === 'lever') {
      const beamLen = 300;
      const fulcrumX = cx, fulcrumY = cy + 50;
      const ratio = leverArm / (leverArm + 1);
      const effortX = fulcrumX - beamLen * ratio;
      const loadX = fulcrumX + beamLen * (1 - ratio);
      const tilt = Math.sin(angle) * 0.1;

      // Fulcrum triangle
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(fulcrumX, fulcrumY);
      ctx.lineTo(fulcrumX - 20, fulcrumY + 30);
      ctx.lineTo(fulcrumX + 20, fulcrumY + 30);
      ctx.closePath(); ctx.fill();

      // Beam
      ctx.save();
      ctx.translate(fulcrumX, fulcrumY);
      ctx.rotate(tilt);
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-beamLen * ratio, 0);
      ctx.lineTo(beamLen * (1 - ratio), 0);
      ctx.stroke();

      // Effort arrow
      const ey = -effortForce * 0.5;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(-beamLen * ratio, 0);
      ctx.lineTo(-beamLen * ratio, ey);
      ctx.lineTo(-beamLen * ratio - 8, ey + 15);
      ctx.moveTo(-beamLen * ratio, ey);
      ctx.lineTo(-beamLen * ratio + 8, ey + 15);
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#4ade80'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${effortForce}N`, -beamLen * ratio, ey - 10);

      // Load arrow
      const loadForce = effortForce * leverArm;
      const ly = loadForce * 0.3;
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(beamLen * (1 - ratio), 0);
      ctx.lineTo(beamLen * (1 - ratio), ly);
      ctx.lineTo(beamLen * (1 - ratio) - 8, ly - 15);
      ctx.moveTo(beamLen * (1 - ratio), ly);
      ctx.lineTo(beamLen * (1 - ratio) + 8, ly - 15);
      ctx.stroke();
      ctx.fillStyle = '#f87171'; ctx.font = '12px sans-serif';
      ctx.fillText(`${loadForce.toFixed(0)}N`, beamLen * (1 - ratio), ly + 20);

      // Labels
      ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif';
      ctx.fillText('القوة', -beamLen * ratio, 20);
      ctx.fillText('الحمل', beamLen * (1 - ratio), 20);
      ctx.restore();

    } else if (mode === 'pulley') {
      const pR = 25;
      const startY = 60;
      const spacing = 70;

      for (let i = 0; i < numPulleys; i++) {
        const py = startY + i * spacing;
        const px = cx + (i % 2 === 0 ? 0 : 30);
        // Wheel
        ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, pR, 0, Math.PI * 2);
        ctx.stroke();
        // Axle
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        // Spoke rotation
        ctx.strokeStyle = 'rgba(100,150,255,0.4)'; ctx.lineWidth = 1;
        for (let s = 0; s < 4; s++) {
          const sa = angle * (i % 2 === 0 ? 1 : -1) + s * Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + pR * Math.cos(sa), py + pR * Math.sin(sa));
          ctx.stroke();
        }
        // Rope
        if (i < numPulleys - 1) {
          const nx = cx + ((i+1) % 2 === 0 ? 0 : 30);
          const ny = startY + (i + 1) * spacing;
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + pR, py); ctx.lineTo(nx + pR, ny);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px - pR, py); ctx.lineTo(nx - pR, ny);
          ctx.stroke();
        }
      }

      // Labels
      ctx.fillStyle = '#4ade80'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`القوة المطبقة: ${(effortForce / numPulleys).toFixed(1)}N`, cx, startY + numPulleys * spacing + 30);
      ctx.fillStyle = '#f87171';
      ctx.fillText(`الحمل: ${effortForce}N`, cx, startY + numPulleys * spacing + 55);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`الميزة الميكانيكية: ${numPulleys}`, cx, startY + numPulleys * spacing + 80);

    } else {
      // Gears
      const gearR1 = 60;
      const gearR2 = gearR1 / gearRatio;
      const g1x = cx - gearR1 - 10, g1y = cy;
      const g2x = cx + gearR2 + 10, g2y = cy;
      const teeth1 = 20, teeth2 = Math.round(teeth1 / gearRatio);

      const drawGear = (gx: number, gy: number, r: number, teeth: number, ang: number, color: string) => {
        ctx.strokeStyle = color; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const a = ang + (i / (teeth * 2)) * Math.PI * 2;
          const rr = i % 2 === 0 ? r : r - 8;
          const px = gx + rr * Math.cos(a);
          const py = gy + rr * Math.sin(a);
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
        // Center
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
      };

      drawGear(g1x, g1y, gearR1, teeth1, angle, '#60a5fa');
      drawGear(g2x, g2y, gearR2, teeth2, -angle * gearRatio, '#f87171');

      ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`ترس كبير (${teeth1} سن)`, g1x, g1y + gearR1 + 25);
      ctx.fillText(`ترس صغير (${teeth2} سن)`, g2x, g2y + gearR2 + 25);
      ctx.fillStyle = '#fbbf24'; ctx.font = '14px sans-serif';
      ctx.fillText(`نسبة التروس: 1:${gearRatio}`, cx, cy + Math.max(gearR1, gearR2) + 55);
      ctx.fillText(`السرعة الزاوية للصغير: ${gearRatio}x`, cx, cy + Math.max(gearR1, gearR2) + 80);
    }

    ctx.restore();
  }, [mode, effortForce, leverArm, numPulleys, gearRatio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(2, 2);
  }, []);

  useEffect(() => {
    const animate = () => {
      if (isPlaying) angleRef.current += 0.02;
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, draw]);

  const ma = getMechanicalAdvantage();

  return (
    <SimulationLayout title="الهندسة الميكانيكية" titleGradient="from-amber-400 to-orange-400" backgroundGradient="from-slate-900 via-amber-900 to-slate-900">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <canvas ref={canvasRef} className="w-full rounded-xl border border-amber-500/30 bg-slate-900/80" style={{ height: '500px' }} />
          <div className="flex gap-2 mt-3 justify-center flex-wrap">
            <Button onClick={() => setIsPlaying(!isPlaying)} size="sm" className="bg-amber-600 hover:bg-amber-700">
              {isPlaying ? <Pause className="w-4 h-4 mr-1" /> : <Play className="w-4 h-4 mr-1" />}
              {isPlaying ? 'إيقاف' : 'تشغيل'}
            </Button>
            <Button onClick={() => angleRef.current = 0} size="sm" variant="outline" className="border-amber-500 text-amber-400">
              <RotateCcw className="w-4 h-4 mr-1" /> إعادة
            </Button>
            {(['lever','pulley','gears'] as MechMode[]).map(m => (
              <Button key={m} size="sm" onClick={() => setMode(m)} className={mode === m ? 'bg-orange-600' : 'bg-slate-700'}>
                {m === 'lever' ? '⚖️ رافعة' : m === 'pulley' ? '🔄 بكرات' : '⚙️ تروس'}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="p-4 bg-slate-800/60 rounded-xl border border-amber-500/30">
            <h3 className="text-sm font-bold text-amber-300 mb-3">أدوات التحكم</h3>
            <div className="space-y-3">
              <div><label className="text-xs text-slate-400">القوة: {effortForce}N</label>
                <Slider value={[effortForce]} onValueChange={v => setEffortForce(v[0])} min={10} max={200} step={5} className="mt-1" /></div>
              {mode === 'lever' && (
                <div><label className="text-xs text-slate-400">نسبة الذراع: {leverArm}:1</label>
                  <Slider value={[leverArm]} onValueChange={v => setLeverArm(v[0])} min={1} max={5} step={0.5} className="mt-1" /></div>
              )}
              {mode === 'pulley' && (
                <div><label className="text-xs text-slate-400">عدد البكرات: {numPulleys}</label>
                  <Slider value={[numPulleys]} onValueChange={v => setNumPulleys(v[0])} min={1} max={6} step={1} className="mt-1" /></div>
              )}
              {mode === 'gears' && (
                <div><label className="text-xs text-slate-400">نسبة التروس: 1:{gearRatio}</label>
                  <Slider value={[gearRatio]} onValueChange={v => setGearRatio(v[0])} min={1} max={6} step={1} className="mt-1" /></div>
              )}
            </div>
          </div>
          <InfoSection
            data={[
              { label: 'الميزة الميكانيكية', value: ma, color: 'text-amber-300' },
              { label: 'القوة المطبقة', value: effortForce, unit: 'N', color: 'text-green-300' },
              { label: 'القوة الناتجة', value: effortForce * ma, unit: 'N', color: 'text-red-300' },
            ]}
            explanation="الآلات البسيطة تُضاعف القوة أو تغير اتجاهها. الميزة الميكانيكية تعني أنك تبذل قوة أقل لكن على مسافة أطول - الشغل المبذول يبقى ثابتاً (حفظ الطاقة)."
            formulas={[
              { name: 'الميزة الميكانيكية', formula: 'MA = الحمل / القوة', description: 'نسبة تضخيم القوة' },
              { name: 'الرافعة', formula: 'F₁ × d₁ = F₂ × d₂', description: 'قانون العزم: القوة × ذراعها' },
              { name: 'البكرات', formula: 'MA = عدد الحبال الحاملة', description: 'كل حبل يتحمل جزءاً من الحمل' },
              { name: 'التروس', formula: 'ω₁/ω₂ = N₂/N₁', description: 'نسبة السرعات عكس نسبة الأسنان' },
              { name: 'حفظ الشغل', formula: 'W = F × d = ثابت', description: 'الآلة لا تخلق طاقة بل تحولها' },
            ]}
            facts={[
              'أرخميدس قال: "أعطني رافعة طويلة كفاية ونقطة ارتكاز وسأحرك الأرض"',
              'الأهرامات بُنيت باستخدام المنحدرات والرافعات قبل 4500 سنة',
              'التروس تُستخدم في الساعات الميكانيكية منذ القرن الثالث عشر',
              'ناقل الحركة في السيارة يستخدم مجموعات تروس لتغيير العزم والسرعة',
            ]}
          />
          <QuizSection questions={QUIZ_QUESTIONS} />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default MechanicalEngineeringSimulation;
