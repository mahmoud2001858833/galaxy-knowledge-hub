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

  const ma = getMechanicalAdvantage();
  const appliedForce = effortForce;
  const loadForce = appliedForce * ma;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 2, 2);
    const W = canvas.width / dpr;
    const H = canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();

    const cx = W / 2;
    const cy = H / 2;
    const angle = angleRef.current;

    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      lineWidth = 3,
      headLen = 10
    ) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const a = Math.atan2(dy, dx);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(a - Math.PI / 6), y2 - headLen * Math.sin(a - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(a + Math.PI / 6), y2 - headLen * Math.sin(a + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    };

    const drawSummaryBox = (lines: { text: string; color: string }[]) => {
      const boxH = lines.length * 22 + 16;
      const boxW = Math.min(W - 32, 460);
      const bx = cx - boxW / 2;
      const by = H - boxH - 12;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, idx) => {
        ctx.fillStyle = line.color;
        ctx.fillText(line.text, cx, by + 18 + idx * 22);
      });
    };

    if (mode === 'lever') {
      const beamLen = Math.min(W - 120, 340);
      const fulcrumX = cx;
      const fulcrumY = cy - 10;
      const ratio = leverArm / (leverArm + 1);
      const leftArmPx = beamLen * ratio;
      const rightArmPx = beamLen * (1 - ratio);
      const tilt = Math.sin(angle) * 0.08;

      // Ground line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - beamLen * 0.65, fulcrumY + 34);
      ctx.lineTo(cx + beamLen * 0.65, fulcrumY + 34);
      ctx.stroke();

      // Fulcrum triangle
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(fulcrumX, fulcrumY + 2);
      ctx.lineTo(fulcrumX - 22, fulcrumY + 34);
      ctx.lineTo(fulcrumX + 22, fulcrumY + 34);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('نقطة الارتكاز', fulcrumX, fulcrumY + 50);

      // Beam & forces
      ctx.save();
      ctx.translate(fulcrumX, fulcrumY);
      ctx.rotate(tilt);

      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-leftArmPx, 0);
      ctx.lineTo(rightArmPx, 0);
      ctx.stroke();

      // Arm length annotations (d1 and d2)
      ctx.fillStyle = '#93c5fd';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`d₁ = ${leverArm}`, -leftArmPx / 2, -14);
      ctx.fillText('d₂ = 1', rightArmPx / 2, -14);

      // Effort arrow (pushing DOWN on left end to balance load on right)
      const effortArrowLen = 36 + (appliedForce / 200) * 60;
      drawArrow(-leftArmPx, -effortArrowLen - 10, -leftArmPx, -8, '#4ade80', 3, 10);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`القوة المطبقة (F₁): ${appliedForce}N`, -leftArmPx, -effortArrowLen - 22);

      // Load block & downward gravity arrow on right end
      const loadBoxSize = 28;
      ctx.fillStyle = 'rgba(248, 113, 113, 0.25)';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(rightArmPx - loadBoxSize / 2, -loadBoxSize - 4, loadBoxSize, loadBoxSize, 4);
      ctx.fill();
      ctx.stroke();

      const loadArrowLen = 36 + (Math.min(loadForce, 1000) / 1000) * 75;
      drawArrow(rightArmPx, 8, rightArmPx, 8 + loadArrowLen, '#f87171', 3, 10);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`الحمل (F₂): ${loadForce.toFixed(0)}N`, rightArmPx, 24 + loadArrowLen);

      ctx.restore();

      drawSummaryBox([
        {
          text: `القوة المطبقة (F₁): ${appliedForce}N  |  الحمل (F₂): ${loadForce.toFixed(0)}N`,
          color: '#e2e8f0',
        },
        {
          text: `قانون الرافعة: F₁ × d₁ = F₂ × d₂  ←  ${appliedForce} × ${leverArm} = ${loadForce.toFixed(0)} × 1`,
          color: '#fbbf24',
        },
      ]);
    } else if (mode === 'pulley') {
      const ceilingY = 30;
      const beamW = Math.min(W - 80, 320);

      // Ceiling support beam
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - beamW / 2, ceilingY - 8, beamW, 10);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - beamW / 2, ceilingY + 2);
      ctx.lineTo(cx + beamW / 2, ceilingY + 2);
      ctx.stroke();

      const drawSheave = (px: number, py: number, r: number, rotDir: number) => {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.stroke();

        // Spokes
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.5)';
        ctx.lineWidth = 1.5;
        for (let s = 0; s < 4; s++) {
          const sa = angle * rotDir + (s * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + (r - 3) * Math.cos(sa), py + (r - 3) * Math.sin(sa));
          ctx.stroke();
        }

        // Axle
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      };

      const lift = Math.sin(angle) * 14;
      const pullShift = lift * Math.min(numPulleys, 3) * 0.55;

      if (numPulleys === 1) {
        // Single fixed pulley (MA = 1, changes force direction only)
        const r = 26;
        const px = cx;
        const py = 96;

        // Ceiling bracket
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, ceilingY + 2);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Ropes
        const loadY = 250 - lift;
        const effortY = 235 + lift;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - r, py);
        ctx.lineTo(px - r, loadY);
        ctx.moveTo(px + r, py);
        ctx.lineTo(px + r, effortY);
        ctx.stroke();

        // Rope over top of wheel
        ctx.beginPath();
        ctx.arc(px, py, r + 1, Math.PI, 0, false);
        ctx.stroke();

        drawSheave(px, py, r, 1);

        // Load box (left)
        const boxW = 76;
        const boxH = 44;
        ctx.fillStyle = 'rgba(248, 113, 113, 0.22)';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px - r - boxW / 2, loadY, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('الحمل (F₂)', px - r, loadY + 18);
        ctx.fillText(`${loadForce}N`, px - r, loadY + 35);

        drawArrow(px - r, loadY + boxH + 4, px - r, loadY + boxH + 34, '#f87171', 3, 9);

        // Effort pull arrow (right)
        drawArrow(px + r, effortY, px + r, effortY + 46, '#4ade80', 3, 10);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('القوة المطبقة (F₁)', px + r + 52, effortY + 18);
        ctx.fillText(`${appliedForce}N`, px + r + 52, effortY + 36);
      } else {
        // Multi-pulley block-and-tackle system with `numPulleys` supporting rope strands
        const r = 19;
        const upperCount = Math.ceil(numPulleys / 2);
        const lowerCount = Math.floor(numPulleys / 2);
        const gapX = 46;
        const upperY = 92;
        const lowerY = 212 - lift;
        const blockCenterX = cx - 28;

        const upperXs = Array.from(
          { length: upperCount },
          (_, i) => blockCenterX + (i - (upperCount - 1) / 2) * gapX
        );
        const lowerXs = Array.from(
          { length: lowerCount },
          (_, i) => blockCenterX + (i - (lowerCount - 1) / 2) * gapX
        );

        // Ceiling mounts for upper block
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        upperXs.forEach((ux) => {
          ctx.beginPath();
          ctx.moveTo(ux, ceilingY + 2);
          ctx.lineTo(ux, upperY);
          ctx.stroke();
        });

        // Draw supporting rope strands (exact count = numPulleys)
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        let strandsDrawn = 0;
        for (let i = 0; i < upperCount; i++) {
          const ux = upperXs[i];
          const lx = lowerXs[Math.min(i, lowerCount - 1)];

          // Left-side strand from upper to lower
          if (strandsDrawn < numPulleys) {
            ctx.beginPath();
            ctx.moveTo(ux - r, upperY);
            ctx.lineTo(lx - r, lowerY);
            ctx.stroke();
            strandsDrawn++;
          }

          // Right-side strand from lower back to upper (or next upper)
          if (strandsDrawn < numPulleys) {
            const nextUx = i + 1 < upperCount ? upperXs[i + 1] : ux;
            ctx.beginPath();
            ctx.moveTo(lx + r, lowerY);
            ctx.lineTo(nextUx + (i + 1 < upperCount ? -r : r), upperY);
            ctx.stroke();
            strandsDrawn++;
          }
        }

        // Effort pull rope off rightmost upper pulley
        const pullStartX = upperXs[upperCount - 1] + r;
        const pullX = pullStartX + 44;
        const pullEndY = 205 + pullShift;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pullStartX, upperY);
        ctx.lineTo(pullX, pullEndY);
        ctx.stroke();

        // Draw upper & lower sheaves
        upperXs.forEach((ux, i) => drawSheave(ux, upperY, r, i % 2 === 0 ? 1 : -1));
        lowerXs.forEach((lx, i) => drawSheave(lx, lowerY, r, i % 2 === 0 ? -1 : 1));

        // Lower movable block bar connecting lower sheaves to Load
        const barLeft = lowerXs[0] - 10;
        const barRight = lowerXs[lowerCount - 1] + 10;
        const barY = lowerY + r + 8;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        lowerXs.forEach((lx) => {
          ctx.beginPath();
          ctx.moveTo(lx, lowerY);
          ctx.lineTo(lx, barY);
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(barLeft, barY);
        ctx.lineTo(barRight, barY);
        ctx.stroke();

        // Load box hanging below lower block
        const loadBoxW = 98;
        const loadBoxH = 44;
        const loadBoxY = barY + 12;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(blockCenterX, barY);
        ctx.lineTo(blockCenterX, loadBoxY);
        ctx.stroke();

        ctx.fillStyle = 'rgba(248, 113, 113, 0.22)';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(blockCenterX - loadBoxW / 2, loadBoxY, loadBoxW, loadBoxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('الحمل (F₂)', blockCenterX, loadBoxY + 17);
        ctx.fillText(`${loadForce}N`, blockCenterX, loadBoxY + 34);

        drawArrow(
          blockCenterX,
          loadBoxY + loadBoxH + 4,
          blockCenterX,
          loadBoxY + loadBoxH + 30,
          '#f87171',
          3,
          9
        );

        // Effort force arrow on pull rope
        drawArrow(pullX, pullEndY, pullX, pullEndY + 42, '#4ade80', 3, 10);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('القوة المطبقة (F₁)', pullX, pullEndY + 60);
        ctx.fillText(`${appliedForce}N`, pullX, pullEndY + 77);
      }

      drawSummaryBox([
        {
          text: `القوة المطبقة (F₁): ${appliedForce}N  |  الحمل (F₂): ${loadForce}N`,
          color: '#e2e8f0',
        },
        {
          text: `الميزة الميكانيكية (MA) = عدد البكرات = ${numPulleys}`,
          color: '#fbbf24',
        },
        {
          text: `F₂ = F₁ × MA  ←  ${appliedForce} × ${numPulleys} = ${loadForce}N   (أو F₁ = F₂ / ${numPulleys})`,
          color: '#4ade80',
        },
      ]);
    } else {
      // Gears: Small gear (Driver, N1) drives Large gear (Driven, N2) -> MA = N2 / N1 = gearRatio
      const teethDriver = 8;
      const teethDriven = teethDriver * gearRatio;
      const totalR = Math.min(W * 0.34, 160);
      const rDriver = Math.max(22, totalR / (gearRatio + 1));
      const rDriven = rDriver * gearRatio;
      const toothDepth = Math.max(5, Math.min(10, rDriver * 0.22));
      const dist = rDriver + rDriven - toothDepth * 0.35;

      const driverX = cx - dist / 2 + (rDriven - rDriver) * 0.15;
      const drivenX = driverX + dist;
      const gearY = cy - 28;

      const drawGear = (
        gx: number,
        gy: number,
        r: number,
        teeth: number,
        ang: number,
        color: string
      ) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = `${color}22`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const a = ang + (i / (teeth * 2)) * Math.PI * 2;
          const rr = i % 2 === 0 ? r : r - toothDepth;
          const px = gx + rr * Math.cos(a);
          const py = gy + rr * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner ring & spoke to show rotation clearly
        ctx.strokeStyle = `${color}88`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (r - toothDepth - 2) * Math.cos(ang), gy + (r - toothDepth - 2) * Math.sin(ang));
        ctx.stroke();

        // Center axle
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(gx, gy, 5, 0, Math.PI * 2);
        ctx.fill();
      };

      const driverAngle = angle * gearRatio;
      const drivenAngle = -angle + Math.PI / teethDriven;

      drawGear(driverX, gearY, rDriver, teethDriver, driverAngle, '#4ade80');
      drawGear(drivenX, gearY, rDriven, teethDriven, drivenAngle, '#60a5fa');

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`الترس القائد (${teethDriver} سن)`, driverX, gearY + rDriver + 22);
      ctx.fillText(`السرعة: ${gearRatio}x`, driverX, gearY + rDriver + 39);

      ctx.fillStyle = '#93c5fd';
      ctx.fillText(`الترس المُقاد (${teethDriven} سن)`, drivenX, gearY + rDriven + 22);
      ctx.fillText('السرعة: 1x', drivenX, gearY + rDriven + 39);

      drawSummaryBox([
        {
          text: `القوة المطبقة (F₁): ${appliedForce}N  |  القوة الناتجة (F₂): ${loadForce}N`,
          color: '#e2e8f0',
        },
        {
          text: `نسبة التروس (MA) = N₂ / N₁ = ${teethDriven} / ${teethDriver} = ${gearRatio}:1`,
          color: '#fbbf24',
        },
        {
          text: `نسبة السرعة الزاوية: ω₁ / ω₂ = ${gearRatio}:1  (يدور الصغير أسرع ${gearRatio} مرات)`,
          color: '#4ade80',
        },
      ]);
    }

    ctx.restore();
  }, [mode, appliedForce, loadForce, leverArm, numPulleys, gearRatio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 2, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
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

  const infoData = [
    {
      label: 'الميزة الميكانيكية (MA)',
      value: Number.isInteger(ma) ? `${ma}` : ma.toFixed(1),
      color: 'text-amber-300',
    },
    {
      label: 'القوة المطبقة (F₁)',
      value: `${appliedForce}`,
      unit: 'N',
      color: 'text-green-300',
    },
    {
      label: 'الحمل / القوة الناتجة (F₂)',
      value: Number.isInteger(loadForce) ? `${loadForce}` : loadForce.toFixed(1),
      unit: 'N',
      color: 'text-red-300',
    },
    ...(mode === 'pulley'
      ? [
          {
            label: 'عدد الحبال الحاملة',
            value: `${numPulleys}`,
            color: 'text-sky-300',
          },
          {
            label: 'العلاقة الرياضية',
            value: `F₂ = F₁ × ${numPulleys}`,
            color: 'text-amber-200',
          },
        ]
      : mode === 'lever'
        ? [
            {
              label: 'نسبة الذراع (d₁ : d₂)',
              value: `${leverArm}:1`,
              color: 'text-sky-300',
            },
          ]
        : [
            {
              label: 'نسبة السرعة (القائد : المُقاد)',
              value: `${gearRatio}:1`,
              color: 'text-sky-300',
            },
          ]),
  ];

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
              <div><label className="text-xs text-slate-400">القوة المطبقة (F₁): {effortForce}N</label>
                <Slider value={[effortForce]} onValueChange={v => setEffortForce(v[0])} min={10} max={200} step={5} className="mt-1" /></div>
              {mode === 'lever' && (
                <div><label className="text-xs text-slate-400">نسبة الذراع: {leverArm}:1</label>
                  <Slider value={[leverArm]} onValueChange={v => setLeverArm(v[0])} min={1} max={5} step={0.5} className="mt-1" /></div>
              )}
              {mode === 'pulley' && (
                <div><label className="text-xs text-slate-400">عدد البكرات (الحبال الحاملة): {numPulleys}</label>
                  <Slider value={[numPulleys]} onValueChange={v => setNumPulleys(v[0])} min={1} max={6} step={1} className="mt-1" /></div>
              )}
              {mode === 'gears' && (
                <div><label className="text-xs text-slate-400">نسبة التروس: {gearRatio}:1</label>
                  <Slider value={[gearRatio]} onValueChange={v => setGearRatio(v[0])} min={1} max={6} step={1} className="mt-1" /></div>
              )}
            </div>
          </div>
          <InfoSection
            data={infoData}
            explanation="الآلات البسيطة تُضاعف القوة أو تغير اتجاهها. الميزة الميكانيكية (MA) تساوي نسبة الحمل (F₂) إلى القوة المطبقة (F₁)، أي أن F₂ = F₁ × MA؛ فبذل قوة أصغر يتطلب مسافة سحب أكبر ليظل الشغل المبذول ثابتاً (حفظ الطاقة)."
            formulas={[
              { name: 'الميزة الميكانيكية', formula: 'MA = F₂ / F₁ = الحمل / القوة المطبقة', description: 'نسبة تضخيم القوة: F₂ = F₁ × MA' },
              { name: 'الرافعة', formula: 'F₁ × d₁ = F₂ × d₂', description: 'قانون العزم: القوة المطبقة × ذراعها = الحمل × ذراعه' },
              { name: 'البكرات', formula: 'MA = عدد البكرات = عدد الحبال الحاملة', description: 'الحمل F₂ = F₁ × MA، والقوة اللازمة F₁ = F₂ / MA' },
              { name: 'التروس', formula: 'ω₁ / ω₂ = N₂ / N₁ = MA', description: 'نسبة السرعة الزاوية عكس نسبة عدد الأسنان' },
              { name: 'حفظ الشغل', formula: 'W = F₁ × d₁ = F₂ × d₂ = ثابت', description: 'الآلة لا تخلق طاقة بل تحول القوة والمسافة' },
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
