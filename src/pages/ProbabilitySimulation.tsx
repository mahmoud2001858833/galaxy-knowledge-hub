import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import SimulationLayout from '@/components/simulations/SimulationLayout';
import InfoSection from '@/components/simulations/InfoSection';
import QuizSection from '@/components/simulations/QuizSection';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Square, RotateCcw, Loader2 } from 'lucide-react';

type SimMode = 'dice' | 'coin' | 'normal';

const PROBABILITY_QUIZ_QUESTIONS = [
  { question: 'ما احتمال الحصول على صورة عند رمي عملة؟', options: ['1/4', '1/2', '1/3', '1/6'], correctIndex: 1, explanation: 'نتيجتان محتملتان (صورة أو كتابة)، والمرغوبة واحدة: P = 1/2' },
  { question: 'ما المتوسط المتوقع لرمي نرد؟', options: ['3', '3.5', '4', '2.5'], correctIndex: 1, explanation: 'المتوسط = (1+2+3+4+5+6)/6 = 21/6 = 3.5' },
  { question: 'ما احتمال الحصول على رقم زوجي عند رمي نرد؟', options: ['1/3', '1/2', '2/3', '1/6'], correctIndex: 1, explanation: 'الأرقام الزوجية: 2، 4، 6 = 3 من أصل 6 = 1/2' },
  { question: 'ما نسبة البيانات ضمن انحراف معياري واحد في التوزيع الطبيعي؟', options: ['50%', '68%', '95%', '99%'], correctIndex: 1, explanation: 'قاعدة 68-95-99.7: حوالي 68% من البيانات تقع ضمن ±σ من المتوسط' },
  { question: 'عند رمي عملتين، ما احتمال الحصول على صورتين؟', options: ['1/2', '1/3', '1/4', '1/8'], correctIndex: 2, explanation: 'P(صورة وصورة) = 1/2 × 1/2 = 1/4 (أحداث مستقلة)' },
  { question: 'عند رمي حجرَي نرد معاً، ما احتمال أن يكون مجموع العددين 7؟', options: ['1/6', '1/12', '1/36', '7/36'], correctIndex: 0, explanation: 'النواتج الممكنة 36، والمواتية 6: (1،6) (2،5) (3،4) (4،3) (5،2) (6،1)، إذن P = 6/36 = 1/6' },
  { question: 'إذا كان احتمال وقوع حادث A يساوي 0.3، فما احتمال عدم وقوعه؟', options: ['0.3', '0.7', '1.3', '0.03'], correctIndex: 1, explanation: 'احتمال الحادث المتمم: P(A′) = 1 − P(A) = 1 − 0.3 = 0.7' },
  { question: 'ما المجال الذي تقع فيه قيمة احتمال أي حادث؟', options: ['من −1 إلى 1', 'من 1 إلى 10', 'من 0 إلى 1', 'أي عدد حقيقي'], correctIndex: 2, explanation: 'الاحتمال عدد بين 0 (حادث مستحيل) و1 (حادث مؤكد): 0 ≤ P(A) ≤ 1' },
  { question: 'كيس فيه 3 كرات حمراء و5 كرات زرقاء، سُحبت كرة عشوائياً. ما احتمال أن تكون حمراء؟', options: ['3/5', '5/8', '1/3', '3/8'], correctIndex: 3, explanation: 'عدد الكرات الكلي 8، والحمراء 3، إذن P(حمراء) = 3/8' },
  { question: 'في التوزيع الطبيعي، ما العلاقة بين الوسط الحسابي والوسيط والمنوال؟', options: ['الوسط أكبر من الوسيط', 'الثلاثة متساوية', 'المنوال أكبر من الوسط', 'لا توجد علاقة بينها'], correctIndex: 1, explanation: 'منحنى التوزيع الطبيعي متماثل حول قمته، لذا يتساوى الوسط الحسابي والوسيط والمنوال' },
  { question: 'وفق القاعدة التجريبية، ما النسبة التقريبية للبيانات الواقعة ضمن انحرافين معياريين من الوسط في التوزيع الطبيعي؟', options: ['68%', '50%', '95%', '99.7%'], correctIndex: 2, explanation: 'قاعدة 68-95-99.7: نحو 95% من البيانات تقع بين μ − 2σ و μ + 2σ' },
  { question: 'علامات اختبار تتبع توزيعاً طبيعياً وسطه 70 وانحرافه المعياري 10. ما العلامة المعيارية (z) لطالب علامته 85؟', options: ['1.5', '15', '0.15', '−1.5'], correctIndex: 0, explanation: 'z = (x − μ) / σ = (85 − 70) / 10 = 1.5' },
  { question: 'إذا كان A وB حادثين متنافيين، وP(A) = 0.2 وP(B) = 0.5، فما P(A أو B)؟', options: ['0.1', '0.3', '0.6', '0.7'], correctIndex: 3, explanation: 'للحادثين المتنافيين: P(A ∪ B) = P(A) + P(B) = 0.2 + 0.5 = 0.7' },
  { question: 'ماذا يحدث للاحتمال التجريبي كلما زاد عدد مرات تكرار التجربة؟', options: ['يقترب من الاحتمال النظري', 'يبتعد عن الاحتمال النظري', 'يصبح صفراً', 'يتضاعف'], correctIndex: 0, explanation: 'قانون الأعداد الكبيرة: بزيادة عدد المحاولات يقترب التكرار النسبي من الاحتمال النظري' },
  { question: 'عند رمي ثلاث قطع نقد، ما احتمال ظهور صورة واحدة على الأقل؟', options: ['1/8', '3/8', '7/8', '1/2'], correctIndex: 2, explanation: 'باستخدام المتمم: P(صورة على الأقل) = 1 − P(لا صور) = 1 − 1/8 = 7/8' },
];

const ProbabilitySimulation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const runIdRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const resultsRef = useRef<number[]>([]);

  const [mode, setMode] = useState<SimMode>('dice');
  const modeRef = useRef<SimMode>('dice');
  modeRef.current = mode;

  const [trials, setTrials] = useState(100);
  const [results, setResults] = useState<number[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progressCount, setProgressCount] = useState(0);

  const cancelActiveRun = useCallback(() => {
    runIdRef.current += 1;
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: W, height: H, dpr } = sizeRef.current;
    if (W <= 0 || H <= 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();

    const data = resultsRef.current;
    const activeMode = modeRef.current;

    if (data.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('اضغط "تشغيل التجربة" للبدء', W / 2, H / 2);
      ctx.restore();
      return;
    }

    const marginX = Math.max(24, Math.min(50, W * 0.08));
    const marginTop = 52;
    const marginBottom = 46;
    const chartW = Math.max(40, W - marginX * 2);
    const chartH = Math.max(40, H - marginTop - marginBottom);

    if (activeMode === 'dice') {
      const counts = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < data.length; i++) {
        const face = data[i];
        if (face >= 1 && face <= 6) counts[face - 1]++;
      }
      const max = Math.max(...counts, 1);
      const barW = chartW / 6;
      const gap = Math.min(10, barW * 0.16);

      counts.forEach((c, i) => {
        const barH = (c / max) * chartH;
        const x = marginX + i * barW;
        const y = marginTop + chartH - barH;
        const gradient = ctx.createLinearGradient(x, y, x, y + Math.max(barH, 1));
        gradient.addColorStop(0, `hsl(${i * 60}, 70%, 60%)`);
        gradient.addColorStop(1, `hsl(${i * 60}, 70%, 40%)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x + gap / 2, y, Math.max(4, barW - gap), barH);

        ctx.fillStyle = '#fff';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, x + barW / 2, marginTop + chartH + 20);
        ctx.fillText(`${c}`, x + barW / 2, Math.max(marginTop - 4, y - 6));
      });
    } else if (activeMode === 'coin') {
      let heads = 0;
      for (let i = 0; i < data.length; i++) {
        if (data[i] === 1) heads++;
      }
      const tails = data.length - heads;
      const cx = W / 2;
      const cy = marginTop + (chartH - 34) / 2;
      const r = Math.max(24, Math.min(chartW, chartH - 44) / 2.4);
      const headAngle = (heads / data.length) * 2 * Math.PI;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + headAngle);
      ctx.closePath();
      ctx.fillStyle = '#4ade80';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, -Math.PI / 2 + headAngle, -Math.PI / 2 + 2 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#f87171';
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`صورة: ${heads} (${((heads / data.length) * 100).toFixed(1)}%)`, cx, cy + r + 26);
      ctx.fillText(`كتابة: ${tails} (${((tails / data.length) * 100).toFixed(1)}%)`, cx, cy + r + 46);
    } else {
      const bins = 20;
      let minVal = data[0];
      let maxVal = data[0];
      for (let i = 1; i < data.length; i++) {
        if (data[i] < minVal) minVal = data[i];
        if (data[i] > maxVal) maxVal = data[i];
      }
      const range = maxVal - minVal || 1;
      const binCounts = new Array(bins).fill(0);
      for (let i = 0; i < data.length; i++) {
        const idx = Math.min(Math.floor(((data[i] - minVal) / range) * bins), bins - 1);
        binCounts[idx]++;
      }
      const max = Math.max(...binCounts, 1);
      const barW = chartW / bins;

      binCounts.forEach((c, i) => {
        const barH = (c / max) * chartH;
        const x = marginX + i * barW;
        const y = marginTop + chartH - barH;
        ctx.fillStyle = `rgba(129, 140, 248, ${0.4 + (c / max) * 0.6})`;
        ctx.fillRect(x + 1, y, Math.max(1, barW - 2), barH);
      });

      const meanVal = data.reduce((a, b) => a + b, 0) / data.length;
      const variance = data.reduce((a, b) => a + (b - meanVal) ** 2, 0) / data.length;
      const stdVal = Math.sqrt(variance);

      if (stdVal > 1e-6) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const steps = Math.max(40, Math.round(chartW));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = minVal + t * range;
          const normalizedY = Math.exp(-0.5 * ((x - meanVal) / stdVal) ** 2) * chartH;
          const px = marginX + t * chartW;
          const py = marginTop + chartH - normalizedY;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`عدد التجارب: ${data.length}`, W / 2, 26);
    ctx.restore();
  }, []);

  // Responsive canvas sizing via ResizeObserver + devicePixelRatio
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (width <= 0 || height <= 0) return;
      if (
        sizeRef.current.width === width &&
        sizeRef.current.height === height &&
        sizeRef.current.dpr === dpr
      ) {
        return;
      }

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw();
    };

    updateSize();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', updateSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [draw]);

  // Redraw only when mode or results change (no idle requestAnimationFrame loop)
  useEffect(() => {
    draw();
  }, [draw, mode, results]);

  // Cleanup any active animation frame on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };
  }, []);

  const runExperiment = useCallback(() => {
    cancelActiveRun();
    const currentRunId = runIdRef.current;
    const totalTrials = trials;
    const activeMode = modeRef.current;
    const batchSize = Math.max(1, Math.ceil(totalTrials / 18));
    const accumulated: number[] = [];

    resultsRef.current = [];
    setResults([]);
    setProgressCount(0);
    setIsRunning(true);

    const step = () => {
      if (runIdRef.current !== currentRunId) return;

      try {
        const remaining = totalTrials - accumulated.length;
        const count = Math.min(batchSize, remaining);

        if (activeMode === 'dice') {
          for (let i = 0; i < count; i++) {
            accumulated.push(Math.floor(Math.random() * 6) + 1);
          }
        } else if (activeMode === 'coin') {
          for (let i = 0; i < count; i++) {
            accumulated.push(Math.random() < 0.5 ? 0 : 1);
          }
        } else {
          for (let i = 0; i < count; i++) {
            const u1 = Math.max(Math.random(), 1e-12);
            const u2 = Math.random();
            accumulated.push(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
          }
        }

        resultsRef.current = accumulated;
        setProgressCount(accumulated.length);
        draw();

        if (accumulated.length < totalTrials) {
          animRef.current = requestAnimationFrame(step);
        } else {
          animRef.current = null;
          setResults([...accumulated]);
          setIsRunning(false);
        }
      } catch {
        animRef.current = null;
        setResults([...accumulated]);
        setIsRunning(false);
      }
    };

    animRef.current = requestAnimationFrame(step);
  }, [cancelActiveRun, draw, trials]);

  const handleReset = useCallback(() => {
    cancelActiveRun();
    resultsRef.current = [];
    setResults([]);
    setProgressCount(0);
    draw();
  }, [cancelActiveRun, draw]);

  const handleModeChange = useCallback(
    (nextMode: SimMode) => {
      cancelActiveRun();
      setMode(nextMode);
      modeRef.current = nextMode;
      resultsRef.current = [];
      setResults([]);
      setProgressCount(0);
    },
    [cancelActiveRun]
  );

  const { mean, stdDev } = useMemo(() => {
    if (results.length === 0) return { mean: 0, stdDev: 0 };
    const m = results.reduce((a, b) => a + b, 0) / results.length;
    const v = results.reduce((a, b) => a + (b - m) ** 2, 0) / results.length;
    return { mean: Number(m.toFixed(3)), stdDev: Number(Math.sqrt(v).toFixed(3)) };
  }, [results]);

  return (
    <SimulationLayout title="نظرية الاحتمالات" titleGradient="from-green-400 to-cyan-400" backgroundGradient="from-slate-900 via-green-900 to-slate-900">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <div className="relative">
            <canvas
              ref={canvasRef}
              className="w-full block rounded-xl border border-green-500/30 bg-slate-900/80 h-[360px] sm:h-[440px] lg:h-[500px]"
            />
            {isRunning && (
              <div className="absolute top-3 right-3 flex items-center gap-2 rounded-lg bg-slate-900/90 border border-green-500/40 px-3 py-1.5 text-xs text-green-300 shadow-lg">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  جاري تنفيذ التجربة... ({progressCount} / {trials})
                </span>
              </div>
            )}
          </div>
          <div className="flex gap-2 mt-3 justify-center flex-wrap">
            <Button onClick={runExperiment} disabled={isRunning} size="sm" className="bg-green-600 hover:bg-green-700">
              {isRunning ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
              {isRunning ? 'جاري التنفيذ...' : 'تشغيل التجربة'}
            </Button>
            {isRunning && (
              <Button onClick={cancelActiveRun} size="sm" variant="destructive">
                <Square className="w-4 h-4 mr-1" /> إيقاف
              </Button>
            )}
            <Button onClick={handleReset} size="sm" variant="outline" className="border-green-500 text-green-400">
              <RotateCcw className="w-4 h-4 mr-1" /> إعادة
            </Button>
            {(['dice', 'coin', 'normal'] as SimMode[]).map(m => (
              <Button
                key={m}
                size="sm"
                onClick={() => handleModeChange(m)}
                className={mode === m ? 'bg-cyan-600' : 'bg-slate-700'}
              >
                {m === 'dice' ? '🎲 نرد' : m === 'coin' ? '🪙 عملة' : '📊 توزيع طبيعي'}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="p-4 bg-slate-800/60 rounded-xl border border-green-500/30">
            <h3 className="text-sm font-bold text-green-300 mb-3">عدد التجارب</h3>
            <Slider value={[trials]} onValueChange={v => setTrials(v[0])} min={10} max={10000} step={10} disabled={isRunning} />
            <span className="text-xs text-slate-400 mt-1 block">{trials} تجربة</span>
          </div>
          <InfoSection
            data={[
              { label: 'عدد التجارب', value: results.length, color: 'text-green-300' },
              { label: 'المتوسط', value: mean, color: 'text-cyan-300' },
              { label: 'الانحراف المعياري', value: stdDev, color: 'text-amber-300' },
            ]}
            explanation="نظرية الاحتمالات تدرس قياس إمكانية وقوع الأحداث. قانون الأعداد الكبيرة يثبت أن المتوسط التجريبي يقترب من القيمة المتوقعة كلما زاد عدد التجارب."
            formulas={[
              { name: 'الاحتمال', formula: 'P(A) = n(A) / n(S)', description: 'عدد النتائج المرغوبة ÷ الإجمالي' },
              { name: 'المتوسط', formula: 'μ = Σxᵢ / n', description: 'مجموع القيم ÷ عددها' },
              { name: 'الانحراف المعياري', formula: 'σ = √(Σ(xᵢ-μ)² / n)', description: 'يقيس تشتت البيانات حول المتوسط' },
              { name: 'التوزيع الطبيعي', formula: 'f(x) = e^(-(x-μ)²/2σ²) / (σ√2π)', description: 'منحنى الجرس الشهير' },
            ]}
            facts={[
              'قانون الأعداد الكبيرة: كلما زادت التجارب اقترب المتوسط من القيمة المتوقعة',
              'احتمال الحصول على 6 في رمي النرد = 1/6 ≈ 16.67%',
              'التوزيع الطبيعي يصف 68% من البيانات ضمن انحراف معياري واحد من المتوسط',
              'مفارقة عيد الميلاد: في مجموعة من 23 شخصاً، احتمال تطابق عيد ميلاد اثنين يتجاوز 50%',
            ]}
          />
          <QuizSection questions={PROBABILITY_QUIZ_QUESTIONS} title="اختبر فهمك" />
        </div>
      </div>
    </SimulationLayout>
  );
};

export default ProbabilitySimulation;
