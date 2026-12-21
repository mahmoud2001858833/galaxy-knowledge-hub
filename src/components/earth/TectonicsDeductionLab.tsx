import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Microscope,
  ArrowUpRight,
  Flame,
  HelpCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { labSound } from '@/utils/labAudio';
import {
  PALEOMAGNETIC_EPOCHS,
  DEDUCTIVE_CASES,
  TECTONICS_QUIZ,
  type BoundaryKind,
  type TectonicQuizQuestion,
} from '@/data/plate-tectonics-data';

export const TectonicsDeductionLab: React.FC<{
  onJumpTo3DBoundary?: (kind: BoundaryKind) => void;
}> = ({ onJumpTo3DBoundary }) => {
  // 1. Paleomagnetic Seafloor Scanner State
  const [halfRateCmYr, setHalfRateCmYr] = useState<number>(3.0); // 1 km/Myr = 0.1 cm/yr -> 3 cm/yr = 30 km/Myr
  const [probeOffsetKm, setProbeOffsetKm] = useState<number>(65); // -160 .. +160 km from ridge axis
  const [mysteryMode, setMysteryMode] = useState<boolean>(false);
  const [mysteryTrueHalfRate, setMysteryTrueHalfRate] = useState<number>(4.0);
  const [studentRateGuess, setStudentRateGuess] = useState<string>('');
  const [mysterySolved, setMysterySolved] = useState<boolean>(false);

  // 2. Guided Deductive Cases State
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0);
  const [caseAnswers, setCaseAnswers] = useState<Record<string, number>>({});

  const effectiveHalfRate = mysteryMode ? mysteryTrueHalfRate : halfRateCmYr;
  const kmPerMyr = effectiveHalfRate * 10; // 1 cm/yr = 10 km / Myr

  const probeMetrics = useMemo(() => {
    const absKm = Math.abs(probeOffsetKm);
    const ageMyr = absKm / Math.max(1, kmPerMyr);
    const epoch =
      PALEOMAGNETIC_EPOCHS.find((e) => ageMyr >= e.startMyr && ageMyr < e.endMyr) ??
      (Math.floor(ageMyr) % 2 === 0
        ? {
            id: 'older_norm',
            nameAr: 'حقبة مغناطيسية قديمة (قطبية عادية +)',
            nameEn: 'Older Normal',
            startMyr: 5.2,
            endMyr: 20,
            polarity: 'normal' as const,
          }
        : {
            id: 'older_rev',
            nameAr: 'حقبة مغناطيسية قديمة (قطبية معكوسة −)',
            nameEn: 'Older Reversed',
            startMyr: 5.2,
            endMyr: 20,
            polarity: 'reversed' as const,
          });

    const sedimentMeters = Math.round(ageMyr * 48);
    const magneticNanotesla =
      epoch.polarity === 'normal'
        ? Math.round(420 + Math.cos(absKm * 0.15) * 45)
        : Math.round(-410 - Math.cos(absKm * 0.15) * 45);

    return {
      absKm,
      sideAr: probeOffsetKm === 0 ? 'محور الخسف البركاني تماماً' : probeOffsetKm > 0 ? 'شرق ظهر المحيط' : 'غرب ظهر المحيط',
      ageMyr: Number(ageMyr.toFixed(2)),
      epoch,
      sedimentMeters,
      magneticNanotesla,
    };
  }, [probeOffsetKm, kmPerMyr]);

  const startNewMystery = () => {
    const options = [2.0, 2.5, 3.5, 4.0, 4.5, 5.0];
    const picked = options[Math.floor(Math.random() * options.length)];
    setMysteryTrueHalfRate(picked);
    setMysteryMode(true);
    setMysterySolved(false);
    setStudentRateGuess('');
    setProbeOffsetKm(80);
    toast.info('بدأ تحدي ظهر المحيط المجهول! قِس المسافة والعمر واستنتج معدل التباعد الكلي (سم/سنة).');
  };

  const verifyMysteryGuess = () => {
    const val = parseFloat(studentRateGuess);
    const expectedFullRate = mysteryTrueHalfRate * 2;
    if (!Number.isFinite(val)) {
      toast.error('أدخل رقماً علمياً لمعدل التباعد الكلي (سم/سنة).');
      return;
    }
    if (Math.abs(val - expectedFullRate) <= 0.35) {
      setMysterySolved(true);
      labSound.playSuccessChime();
      toast.success(`أحسنت الاستنتاج! معدل التباعد الكلي الصحيح هو ${expectedFullRate.toFixed(1)} سم/سنة.`);
    } else {
      labSound.playLaserPulse(240);
      toast.error(
        `قيمة غير دقيقة. تذكّر: سرعة جانب واحد = المسافة (كم) ÷ العمر (مليون سنة) ÷ 10، ومعدل التباعد الكلي = ضعف سرعة الجانب الواحد!`
      );
    }
  };

  // Precompute symmetric SVG magnetic stripe rectangles across [-160 km .. +160 km]
  const stripeRects = useMemo(() => {
    const maxKm = 160;
    const W = 720;
    const center = W / 2;
    const scaleX = (W - 80) / (maxKm * 2); // px per km
    const rects: { x: number; w: number; polarity: 'normal' | 'reversed'; label: string }[] = [];

    PALEOMAGNETIC_EPOCHS.forEach((ep) => {
      const startKm = Math.min(maxKm, ep.startMyr * kmPerMyr);
      const endKm = Math.min(maxKm, ep.endMyr * kmPerMyr);
      if (endKm <= startKm) return;
      const wPx = (endKm - startKm) * scaleX;

      // Right (East) wing
      rects.push({
        x: center + startKm * scaleX,
        w: wPx,
        polarity: ep.polarity,
        label: ep.id,
      });
      // Left (West) wing — exact mirror symmetry!
      rects.push({
        x: center - endKm * scaleX,
        w: wPx,
        polarity: ep.polarity,
        label: ep.id,
      });
    });

    const probeX = center + probeOffsetKm * scaleX;
    const mirrorProbeX = center - probeOffsetKm * scaleX;
    return { W, center, scaleX, rects, probeX, mirrorProbeX };
  }, [kmPerMyr, probeOffsetKm]);

  const currentCase = DEDUCTIVE_CASES[activeCaseIdx] ?? DEDUCTIVE_CASES[0];
  const chosenForCurrent = caseAnswers[currentCase.id];
  const solvedCasesCount = DEDUCTIVE_CASES.filter((c) => caseAnswers[c.id] === c.correctIndex).length;

  return (
    <div className="space-y-6">
      {/* 1. Interactive Seafloor Paleomagnetism & Radiometric Age Scanner */}
      <Card className="bg-slate-900/90 border-slate-800 shadow-xl overflow-hidden">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-100">
              <Compass className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />
              مختبر المغناطيسية القديمة وتوسع قاع المحيط (برهان فين - ماثيوز - هيس)
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={mysteryMode ? 'default' : 'outline'}
                onClick={() => (mysteryMode ? setMysteryMode(false) : startNewMystery())}
                className={
                  mysteryMode
                    ? 'bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold'
                    : 'border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-bold'
                }
              >
                <HelpCircle className="w-3.5 h-3.5 ml-1" />
                {mysteryMode ? 'العودة للوضع الحر' : 'تحدي استنتاج السرعة المجهولة'}
              </Button>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            حرّك مسبار السفينة على جانبي ظهر المحيط لقياس القطبية المغناطيسية المحفوظة في معدن الماغنيتيت وعمر البازلت وسمك الرواسب، واستنتج سرعة زحف الصفائح.
          </p>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-5">
          {/* SVG Seafloor Cross-Section & Magnetometer Profile */}
          <div
            data-preserve-dark
            className="w-full rounded-2xl border border-slate-800 p-3 overflow-x-auto"
            style={{ backgroundColor: '#020617' }}
          >
            <svg
              viewBox={`0 0 ${stripeRects.W} 195`}
              className="w-full min-w-[560px] h-auto select-none"
              direction="ltr"
            >
              {/* Ocean Water Background */}
              <rect x="40" y="18" width="640" height="86" fill="rgba(14, 116, 144, 0.22)" rx="6" />

              {/* Symmetric Sediment Wedge thickening away from ridge axis */}
              <polygon points="40,104 360,122 40,122" fill="rgba(234, 179, 8, 0.32)" />
              <polygon points="680,104 360,122 680,122" fill="rgba(234, 179, 8, 0.32)" />

              {/* Basalt Seafloor Base */}
              <rect x="40" y="122" width="640" height="46" fill="#1e293b" />

              {/* Symmetric Normal (+) and Reversed (−) Paleomagnetic Stripes */}
              {stripeRects.rects.map((r, i) => (
                <rect
                  key={i}
                  x={r.x}
                  y={122}
                  width={Math.max(1, r.w)}
                  height={46}
                  fill={r.polarity === 'normal' ? '#f97316' : '#334155'}
                  opacity={0.9}
                  stroke="#020617"
                  strokeWidth="1"
                />
              ))}

              {/* Central Mid-Ocean Rift Magma Plume */}
              <polygon points="350,188 370,188 363,120 357,120" fill="#ef4444" />

              {/* Mirror Symmetry Ghost Probe Line */}
              {Math.abs(probeOffsetKm) > 4 && (
                <g opacity="0.55">
                  <line
                    x1={stripeRects.mirrorProbeX}
                    y1={36}
                    x2={stripeRects.mirrorProbeX}
                    y2={168}
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <circle cx={stripeRects.mirrorProbeX} cy={145} r="4.5" fill="#94a3b8" />
                </g>
              )}

              {/* Active Magnetometer Ship & Drill Probe */}
              <g>
                <line
                  x1={stripeRects.probeX}
                  y1={28}
                  x2={stripeRects.probeX}
                  y2={168}
                  stroke="#22d3ee"
                  strokeWidth="2.4"
                />
                <rect
                  x={stripeRects.probeX - 26}
                  y={13}
                  width={52}
                  height={19}
                  rx={5}
                  fill="#0891b2"
                  stroke="#67e8f9"
                />
                <text
                  x={stripeRects.probeX}
                  y="26"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="700"
                >
                  مسبار
                </text>
                <circle
                  cx={stripeRects.probeX}
                  cy={145}
                  r="6.5"
                  fill="#22d3ee"
                  stroke="#020617"
                  strokeWidth="2"
                />
              </g>
            </svg>

            {/* Clean HTML Flexbox Legend & Axis Caption (100% immune to SVG RTL clipping) */}
            <div
              dir="rtl"
              className="mt-2.5 pt-2 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-3 px-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                  <span className="w-3 h-3 rounded-sm bg-orange-500 inline-block shrink-0" />
                  قطبية مغناطيسية عادية (+ Normal)
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300 font-semibold">
                  <span className="w-3 h-3 rounded-sm bg-slate-700 border border-slate-500 inline-block shrink-0" />
                  قطبية مغناطيسية معكوسة (− Reversed)
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300/90 font-semibold">
                  <span className="w-3 h-3 rounded-sm bg-yellow-500/40 border border-yellow-500/60 inline-block shrink-0" />
                  سمك الرواسب البحرية
                </span>
              </div>
              <span className="text-[11px] font-bold text-orange-400">
                ▲ المحور الأوسط (0 km): صهارة بازلتية صاعدة بعمر 0 Myr
              </span>
            </div>
          </div>

          {/* Controls & Live Readouts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-300">موقع مسبار الحفر من محور ظهر المحيط:</span>
                  <span dir="ltr" className="font-mono font-extrabold text-cyan-500 dark:text-cyan-400">
                    {probeOffsetKm > 0 ? `+${probeOffsetKm}` : probeOffsetKm} km ({probeMetrics.sideAr})
                  </span>
                </div>
                <Slider
                  value={[probeOffsetKm]}
                  min={-155}
                  max={155}
                  step={1}
                  onValueChange={(v) => setProbeOffsetKm(v[0])}
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>155 كم غرباً</span>
                  <span>0 كم (المحور البركاني)</span>
                  <span>155 كم شرقاً</span>
                </div>
              </div>

              {!mysteryMode ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">سرعة زحف الصفيحة الواحدة (نصف التوسع):</span>
                    <span dir="ltr" className="font-mono font-extrabold text-emerald-500 dark:text-emerald-400">
                      {halfRateCmYr.toFixed(1)} cm/yr (تباعد كلي {(halfRateCmYr * 2).toFixed(1)} cm/yr)
                    </span>
                  </div>
                  <Slider
                    value={[halfRateCmYr]}
                    min={1.0}
                    max={6.5}
                    step={0.5}
                    onValueChange={(v) => setHalfRateCmYr(v[0])}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
                  <div className="text-xs font-bold text-amber-600 dark:text-amber-300">
                    🔍 وضع الاستنتاج العملي: احسب «معدل التباعد الكلي بين الصفيحتين (سم/سنة)» من المسافة والعمر المقاسين!
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      dir="ltr"
                      value={studentRateGuess}
                      onChange={(e) => setStudentRateGuess(e.target.value)}
                      placeholder="مثال: 8.0"
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-slate-100"
                    />
                    <Button onClick={verifyMysteryGuess} className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs">
                      تحقق من الاستنتاج
                    </Button>
                  </div>
                  {mysterySolved && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-300 font-bold">
                      ✅ استنتاج علمي سليم! السرعة لكل جانب = {mysteryTrueHalfRate} سم/سنة ← التباعد الكلي ={' '}
                      {(mysteryTrueHalfRate * 2).toFixed(1)} سم/سنة.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 4 Measured Core-Drill Instrument Cards */}
            <div className="lg:col-span-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <span className="text-[11px] text-slate-400">العمر الإشعاعي للبازلت (t)</span>
                <p dir="ltr" className="text-xl font-mono font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                  {probeMetrics.ageMyr} Myr
                </p>
                <span className="text-[10px] text-slate-500">يزداد طردياً بالابتعاد عن المحور</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <span className="text-[11px] text-slate-400">شدة الشذوذ المغناطيسي</span>
                <p
                  dir="ltr"
                  className={`text-xl font-mono font-extrabold mt-1 ${
                    probeMetrics.epoch.polarity === 'normal'
                      ? 'text-orange-500 dark:text-orange-400'
                      : 'text-sky-500 dark:text-sky-400'
                  }`}
                >
                  {probeMetrics.magneticNanotesla > 0 ? `+${probeMetrics.magneticNanotesla}` : probeMetrics.magneticNanotesla} nT
                </p>
                <span className="text-[10px] text-slate-500">{probeMetrics.epoch.nameAr}</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <span className="text-[11px] text-slate-400">سماكة الرواسب البحرية فوق البازلت</span>
                <p dir="ltr" className="text-xl font-mono font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">
                  {probeMetrics.sedimentMeters} m
                </p>
                <span className="text-[10px] text-slate-500">صفر عند المحور وتزداد مع العمر</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <span className="text-[11px] text-slate-400">العلاقة الرياضية الحاكمة</span>
                <p dir="ltr" className="text-sm font-mono font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5">
                  {mysteryMode && !mysterySolved
                    ? 'v_full = 2 × (d / t)'
                    : `v = 2 × ${(probeMetrics.absKm / Math.max(0.01, probeMetrics.ageMyr) / 10 || effectiveHalfRate).toFixed(1)} = ${(effectiveHalfRate * 2).toFixed(1)} cm/yr`}
                </p>
                <span className="text-[10px] text-slate-500">تماثل تام مع النقطة المقابلة بالجانب الآخر</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Guided Scientific Deduction Cases */}
      <Card className="bg-slate-900/90 border-slate-800 shadow-xl">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-100">
              <Microscope className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              قضايا الاستنتاج الجيولوجي المبني على الأدلة الميدانية
            </CardTitle>
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-300 bg-emerald-500/10">
              الاستنتاجات المكتملة: {solvedCasesCount} / {DEDUCTIVE_CASES.length}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-5">
          {/* Case Selector Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {DEDUCTIVE_CASES.map((c, idx) => {
              const solved = caseAnswers[c.id] === c.correctIndex;
              const isCurrent = idx === activeCaseIdx;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCaseIdx(idx)}
                  className={`p-3 rounded-xl border text-right text-xs font-bold transition-all flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="line-clamp-2">{c.titleAr}</span>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Active Case Investigation Workspace */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-base sm:text-lg font-extrabold text-slate-100">{currentCase.titleAr}</h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{currentCase.phenomenonAr}</p>
              </div>
              {currentCase.targetBoundaryMode && onJumpTo3DBoundary && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onJumpTo3DBoundary(currentCase.targetBoundaryMode!)}
                  className="border-cyan-500/40 text-cyan-600 dark:text-cyan-300 text-xs font-bold shrink-0"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                  عاين المقطع في المختبر 3D
                </Button>
              )}
            </div>

            {/* Measured Field Evidence */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {currentCase.measuredEvidenceAr.map((ev, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-200">
                  <span className="text-[10px] font-bold text-amber-500 block mb-1">دليل رصدي #{i + 1}</span>
                  {ev}
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                ❓ {currentCase.questionAr}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {currentCase.optionsAr.map((opt, idx) => {
                  const answered = chosenForCurrent !== undefined;
                  const isCorrect = idx === currentCase.correctIndex;
                  const isPicked = chosenForCurrent === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setCaseAnswers((prev) => ({ ...prev, [currentCase.id]: idx }));
                        if (idx === currentCase.correctIndex) labSound.playSuccessChime();
                        else labSound.playLaserPulse(220);
                      }}
                      className={`w-full text-right p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 text-xs sm:text-sm ${
                        !answered
                          ? 'border-slate-800 bg-slate-900/60 hover:border-emerald-500/50 text-slate-200'
                          : isCorrect
                          ? 'border-emerald-500 bg-emerald-500/15 text-slate-100 font-bold'
                          : isPicked
                          ? 'border-rose-500 bg-rose-500/15 text-slate-200'
                          : 'border-slate-800 opacity-55 text-slate-400'
                      }`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                      {answered && isPicked && !isCorrect && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {chosenForCurrent !== undefined && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
              >
                <strong className="text-emerald-600 dark:text-emerald-300 block mb-1">
                  البرهان والاستنتاج الجيوفيزيائي:
                </strong>
                {currentCase.deductionExplanationAr}
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// -------------------------------------------------------------
// Adaptive Plate Tectonics Quiz Component
// -------------------------------------------------------------
export const TectonicsQuiz: React.FC = () => {
  const QUESTIONS_PER_ROUND = 5;
  const [filter, setFilter] = useState<'all' | 'basic' | 'advanced'>('all');
  const [round, setRound] = useState(1);
  const [questions, setQuestions] = useState<TectonicQuizQuestion[]>(() =>
    TECTONICS_QUIZ.slice(0, QUESTIONS_PER_ROUND)
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[idx] ?? questions[0];

  const startWithFilter = (nextFilter: 'all' | 'basic' | 'advanced', nextRound = 1) => {
    setFilter(nextFilter);
    const pool =
      nextFilter === 'all' ? TECTONICS_QUIZ : TECTONICS_QUIZ.filter((x) => x.difficulty === nextFilter);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(QUESTIONS_PER_ROUND, pool.length));
    setQuestions(shuffled);
    setRound(nextRound);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setDone(false);
  };

  const onAnswer = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    if (optIdx === q.correctAnswer) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
      labSound.playSuccessChime();
    } else {
      setStreak(0);
      labSound.playLaserPulse(230);
    }
  };

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="text-center space-y-5 py-6">
        <div className="text-6xl">{pct >= 80 ? '🌍' : '🧭'}</div>
        <h3 className="text-2xl font-extrabold text-slate-100">
          {pct >= 80 ? 'باحث جيولوجي متمكّن!' : 'جولة استقصائية جيدة!'}
        </h3>
        <div className="inline-block rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-8 py-5">
          <div className="text-4xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
            {score} / {questions.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">الدقة الاستنتاجية: {pct}%</div>
        </div>
        <div>
          <Button
            onClick={() => startWithFilter(filter, round + 1)}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            جولة جديدة بأسئلة مختلفة
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `شامل (${TECTONICS_QUIZ.length})` },
              { id: 'basic', label: 'مفاهيم أساسية' },
              { id: 'advanced', label: 'استنتاجي متقدم' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => startWithFilter(f.id, 1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                filter === f.id
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-600 dark:text-amber-300">
              <Flame className="w-3.5 h-3.5" />
              سلسلة: {streak}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-bold text-cyan-600 dark:text-cyan-300">
            <Sparkles className="w-3 h-3" />
            السؤال {idx + 1}/{questions.length}
          </span>
          <span className="font-mono font-bold text-slate-300">النقاط: {score}</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${round}-${q.id}`}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          className="space-y-4"
        >
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="border-cyan-500/40 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10">
                {q.topicAr}
              </Badge>
              <span className="text-xs text-slate-400">
                {q.difficulty === 'advanced' ? 'مستوى استنتاجي متقدم' : 'مستوى تأسيسي'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-100 leading-relaxed">{q.question}</h3>

            <div className="space-y-2.5">
              {q.options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => onAnswer(i)}
                  className={`w-full text-right p-3.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 text-sm ${
                    picked === null
                      ? 'border-slate-800 hover:border-emerald-500/50 text-slate-200'
                      : i === q.correctAnswer
                      ? 'border-emerald-500 bg-emerald-500/15 text-slate-100 font-bold'
                      : picked === i
                      ? 'border-rose-500 bg-rose-500/15 text-slate-200'
                      : 'border-slate-800 opacity-50 text-slate-400'
                  }`}
                >
                  <span>{opt}</span>
                  {picked !== null && i === q.correctAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  )}
                  {picked === i && i !== q.correctAnswer && (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {picked !== null && (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
                <strong className="block mb-1 text-emerald-600 dark:text-emerald-300">التفسير العلمي:</strong>
                {q.explanation}
              </div>
              <div className="flex justify-center">
                <Button
                  onClick={() => {
                    if (idx < questions.length - 1) {
                      setIdx((x) => x + 1);
                      setPicked(null);
                    } else {
                      setDone(true);
                    }
                  }}
                  className="bg-gradient-to-r from-emerald-600 to-cyan-600 text-white font-bold"
                >
                  {idx < questions.length - 1 ? 'السؤال التالي' : 'عرض النتيجة'}
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
