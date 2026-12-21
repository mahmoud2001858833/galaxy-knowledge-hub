import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** مختبر الموجات: موجة جيبية متحركة مع السعة والتردد والطول الموجي وتراكب موجتين والتداخل البناء والهدام. */

const W = 800;
const H = 380;
const PAD_X = 48;
const MID_Y = H / 2;
const X_SPAN = 12; // meters across visible axis
const Y_SCALE = 36; // px per meter of amplitude
const SAMPLES = 220;

const WavesLab: React.FC = () => {
  const [amp1, setAmp1] = useState(1.5);
  const [freq, setFreq] = useState(1.0);
  const [lambda, setLambda] = useState(4.0);
  const [superposition, setSuperposition] = useState(true);
  const [amp2, setAmp2] = useState(1.5);
  const [phaseDeg, setPhaseDeg] = useState(0);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  );
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [time, setTime] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) setPlaying(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const speed = freq * lambda;
  const period = 1 / freq;
  const phaseRad = (phaseDeg * Math.PI) / 180;

  // Resultant amplitude of two same-frequency waves with phase difference φ
  const resultantAmp = superposition
    ? Math.sqrt(amp1 * amp1 + amp2 * amp2 + 2 * amp1 * amp2 * Math.cos(phaseRad))
    : amp1;

  const interferenceKind = useMemo(() => {
    const norm = ((phaseDeg % 360) + 360) % 360;
    if (norm <= 10 || norm >= 350) return 'constructive' as const;
    if (Math.abs(norm - 180) <= 10) return 'destructive' as const;
    return 'partial' as const;
  }, [phaseDeg]);

  const { path1, path2, pathSum } = useMemo(() => {
    const plotW = W - PAD_X * 2;
    const pts1: string[] = [];
    const pts2: string[] = [];
    const ptsSum: string[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const frac = i / SAMPLES;
      const xMeters = frac * X_SPAN;
      const sx = PAD_X + frac * plotW;
      const arg1 = 2 * Math.PI * (xMeters / lambda - freq * time);
      const y1 = amp1 * Math.sin(arg1);
      const y2 = amp2 * Math.sin(arg1 + phaseRad);
      const ySum = y1 + y2;

      const cmd = i === 0 ? 'M' : 'L';
      pts1.push(`${cmd} ${sx.toFixed(1)} ${(MID_Y - y1 * Y_SCALE).toFixed(1)}`);
      if (superposition) {
        pts2.push(`${cmd} ${sx.toFixed(1)} ${(MID_Y - y2 * Y_SCALE).toFixed(1)}`);
        ptsSum.push(`${cmd} ${sx.toFixed(1)} ${(MID_Y - ySum * Y_SCALE).toFixed(1)}`);
      }
    }
    return {
      path1: pts1.join(' '),
      path2: pts2.join(' '),
      pathSum: ptsSum.join(' '),
    };
  }, [amp1, amp2, freq, lambda, phaseRad, superposition, time]);

  const xToSvg = (m: number) => PAD_X + (m / X_SPAN) * (W - PAD_X * 2);
  const lamEndX = xToSvg(Math.min(lambda, X_SPAN));

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="خصائص الموجة الأولى">
            <div className="space-y-4">
              <LabSlider label="السعة (A₁)" value={amp1} min={0.2} max={2.2} step={0.1} unit="م" onChange={setAmp1} />
              <LabSlider label="التردد (f)" value={freq} min={0.2} max={4} step={0.1} unit="Hz" onChange={setFreq} />
              <LabSlider label="الطول الموجي (λ)" value={lambda} min={1} max={8} step={0.2} unit="م" onChange={setLambda} />
            </div>
          </LabPanel>

          <LabPanel title="تراكب موجتين">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={superposition ? 'default' : 'outline'}
                  onClick={() => setSuperposition((s) => !s)}
                >
                  {superposition ? 'إلغاء التراكب' : 'تفعيل التراكب'}
                </Button>
                {superposition && (
                  <>
                    <Button type="button" size="sm" variant="outline" onClick={() => setPhaseDeg(0)}>
                      تداخل بنّاء (0°)
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setPhaseDeg(180)}>
                      تداخل هدّام (180°)
                    </Button>
                  </>
                )}
              </div>

              {superposition && (
                <>
                  <LabSlider label="سعة الموجة الثانية (A₂)" value={amp2} min={0.2} max={2.2} step={0.1} unit="م" onChange={setAmp2} />
                  <LabSlider label="فرق الطور (φ)" value={phaseDeg} min={0} max={360} step={5} unit="°" onChange={setPhaseDeg} />
                  <div className="rounded-2xl border border-border bg-background p-3 text-xs leading-relaxed">
                    {interferenceKind === 'constructive' ? (
                      <p className="font-bold text-success">
                        تداخل بنّاء (φ ≈ 0°): تتطابق القمم مع القمم فتتضاعف السعة المحصلة إلى {fmt(resultantAmp, 2)} م.
                      </p>
                    ) : interferenceKind === 'destructive' ? (
                      <p className="font-bold text-destructive">
                        تداخل هدّام (φ ≈ 180°): تقابل كل قمة قاعاً فتلغي الموجتان بعضهما (السعة المحصلة {fmt(resultantAmp, 2)} م).
                      </p>
                    ) : (
                      <p className="text-muted-foreground">
                        تداخل جزئي عند فرق طور {fmt(phaseDeg, 0)}°: السعة المحصلة تساوي {fmt(resultantAmp, 2)} م.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </LabPanel>

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => setPlaying((p) => !p)} className="gap-2">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف مؤقت' : 'تشغيل الموجة'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setTime(0)} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              تصفير الزمن
            </Button>
          </div>
          {reducedMotion && (
            <p className="text-xs text-muted-foreground">
              تم إيقاف الحركة التلقائية احتراماً لإعداد تقليل الحركة؛ يمكنك تشغيلها يدوياً بالزر أعلاه.
            </p>
          )}
        </>
      }
      stage={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`رسم موجة جيبية بتردد ${fmt(freq)} هرتز وطول موجي ${fmt(lambda)} متر وسرعة ${fmt(speed)} متر لكل ثانية`}
        >
          {/* Vertical meter grid */}
          <g className="stroke-border" strokeWidth={1}>
            {Array.from({ length: X_SPAN + 1 }, (_, i) => i).map((m) => {
              const sx = xToSvg(m);
              return (
                <g key={`x${m}`}>
                  <line x1={sx} y1={28} x2={sx} y2={H - 34} opacity={0.65} />
                  {m % 2 === 0 && (
                    <text x={sx} y={H - 14} textAnchor="middle" className="fill-muted-foreground stroke-none font-mono text-[11px]">
                      {m} م
                    </text>
                  )}
                </g>
              );
            })}
            {[-4, -2, 2, 4].map((u) => {
              const sy = MID_Y - u * Y_SCALE;
              return (
                <g key={`y${u}`}>
                  <line x1={PAD_X} y1={sy} x2={W - PAD_X} y2={sy} opacity={0.55} />
                  <text x={PAD_X - 8} y={sy + 4} textAnchor="end" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                    {u}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Equilibrium line */}
          <line x1={PAD_X} y1={MID_Y} x2={W - PAD_X} y2={MID_Y} className="stroke-foreground" strokeWidth={1.6} />

          {/* Wavelength indicator bracket */}
          <g>
            <line x1={PAD_X} y1={34} x2={lamEndX} y2={34} className="stroke-primary" strokeWidth={2} />
            <line x1={PAD_X} y1={28} x2={PAD_X} y2={40} className="stroke-primary" strokeWidth={2} />
            <line x1={lamEndX} y1={28} x2={lamEndX} y2={40} className="stroke-primary" strokeWidth={2} />
            <text x={(PAD_X + lamEndX) / 2} y={24} textAnchor="middle" className="fill-primary font-mono text-[12px] font-black" direction="ltr">
              λ = {fmt(lambda, 1)} m
            </text>
          </g>

          {/* Wave 1 */}
          <path
            d={path1}
            fill="none"
            className="stroke-primary"
            strokeWidth={superposition ? 2.2 : 3.2}
            opacity={superposition ? 0.7 : 0.95}
          />

          {/* Wave 2 and Sum */}
          {superposition && (
            <>
              <path
                d={path2}
                fill="none"
                strokeWidth={2.2}
                strokeDasharray="6 5"
                style={{ stroke: 'hsl(var(--chart-4))' }}
                opacity={0.85}
              />
              <path
                d={pathSum}
                fill="none"
                strokeWidth={3.5}
                style={{ stroke: 'hsl(var(--gold))' }}
              />
            </>
          )}

          {/* Legend */}
          <g transform={`translate(${W - PAD_X}, 26)`}>
            <text x={0} y={0} textAnchor="end" className="fill-primary text-[11px] font-bold">
              ― الموجة 1
            </text>
            {superposition && (
              <>
                <text x={-78} y={0} textAnchor="end" className="text-[11px] font-bold" style={{ fill: 'hsl(var(--chart-4))' }}>
                  ┄ الموجة 2
                </text>
                <text x={-158} y={0} textAnchor="end" className="text-[11px] font-black" style={{ fill: 'hsl(var(--gold))' }}>
                  ━ المحصلة (y₁+y₂)
                </text>
              </>
            )}
          </g>
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'سرعة الموجة (v)', value: fmt(speed, 2), unit: 'م/ث' },
              { label: 'الزمن الدوري (T)', value: fmt(period, 3), unit: 'ث', tone: 'gold' },
              { label: 'السعة المحصلة', value: fmt(resultantAmp, 2), unit: 'م', tone: interferenceKind === 'destructive' && superposition ? 'destructive' : 'success' },
              { label: 'فرق الطور (φ)', value: superposition ? `${fmt(phaseDeg, 0)}°` : '—', tone: 'warning' },
            ]}
          />
          <LabLaw
            title="القوانين المستخدمة"
            formulas={['v = f · λ', 'T = 1 / f', 'y(x,t) = A·sin(2π(x/λ − f·t) + φ)', 'y_total = y₁ + y₂']}
            note="عندما يكون فرق الطور 0° يحدث تداخل بنّاء (السعة = A₁ + A₂)، وعند 180° يحدث تداخل هدّام (السعة = |A₁ − A₂|)."
          />
        </>
      }
    />
  );
};

export default WavesLab;
