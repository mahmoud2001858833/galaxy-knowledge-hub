import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '@/features/science-lab/LabKit';
import {
  bounceDuration,
  bounceState,
  cubicBezier,
  spacing,
  spring,
  squash,
} from './easing';

const CURVE_PRESETS = [
  { id: 'linear', label: 'خطي (Linear)', pts: [0, 0, 1, 1] as const },
  { id: 'ease-in', label: 'تسارع (Ease In)', pts: [0.42, 0, 1, 1] as const },
  { id: 'ease-out', label: 'تباطؤ (Ease Out)', pts: [0, 0, 0.58, 1] as const },
  { id: 'ease-in-out', label: 'تدرّج مزدوج', pts: [0.42, 0, 0.58, 1] as const },
  { id: 'overshoot', label: 'تجاوز مرن (Overshoot)', pts: [0.34, 1.45, 0.64, 1] as const },
];

type BallPresetId = 'tennis' | 'bowling' | 'balloon';

const BALL_PRESETS: Record<
  BallPresetId,
  { name: string; en: string; restitution: number; squashAmt: number; timeScale: number; note: string }
> = {
  tennis: {
    name: 'كرة تنس',
    en: 'Tennis Ball',
    restitution: 0.76,
    squashAmt: 0.45,
    timeScale: 1,
    note: 'مرنة وخفيفة نسبيا؛ ترتد عدة مرات مع سحق وتمدد واضح عند الاصطدام.',
  },
  bowling: {
    name: 'كرة بولينغ',
    en: 'Bowling Ball',
    restitution: 0.24,
    squashAmt: 0.05,
    timeScale: 1.15,
    note: 'ثقيلة وصلبة؛ تسقط بسرعة وترتد ارتدادا ضئيلا جدا بلا تمدد يُذكر.',
  },
  balloon: {
    name: 'بالون هواء',
    en: 'Balloon',
    restitution: 0.58,
    squashAmt: 0.62,
    timeScale: 0.42,
    note: 'مقاومة الهواء تبطئ سقوطه؛ يقضي وقتا طويلا قرب القمة ويتشكل بليونة.',
  },
};

interface Props {
  playing: boolean;
  onTogglePlay: () => void;
}

export const AnimationCurvesAndBall: React.FC<Props> = ({ playing, onTogglePlay }) => {
  // Cubic bezier state
  const [x1, setX1] = useState(0.25);
  const [y1, setY1] = useState(0.1);
  const [x2, setX2] = useState(0.25);
  const [y2, setY2] = useState(1);
  const [raceB, setRaceB] = useState<'linear' | 'ease-in' | 'spring'>('linear');
  const [spacingFrames, setSpacingFrames] = useState(12);
  const [draggingHandle, setDraggingHandle] = useState<1 | 2 | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyErr, setCopyErr] = useState(false);

  // Spring comparison parameters
  const [stiffness, setStiffness] = useState(180);
  const [damping, setDamping] = useState(14);

  // Bouncing ball lab state
  const [ballPreset, setBallPreset] = useState<BallPresetId>('tennis');
  const [customRestitution, setCustomRestitution] = useState(0.76);
  const [customSquash, setCustomSquash] = useState(0.45);
  const [customPeakX, setCustomPeakX] = useState(50); // horizontal travel %
  const [customArcY, setCustomArcY] = useState(25); // student drawn bounce height control (10..80)
  const [comparePhysics, setComparePhysics] = useState(true);

  const [t, setT] = useState(0);
  const rafRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      setT((prev) => (prev + dt * 0.45) % 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const easeA = useMemo(() => cubicBezier(x1, y1, x2, y2), [x1, y1, x2, y2]);
  const easeB = useMemo(() => {
    if (raceB === 'linear') return cubicBezier(0, 0, 1, 1);
    if (raceB === 'ease-in') return cubicBezier(0.55, 0, 1, 0.45);
    const sp = spring({ stiffness, damping, mass: 1 });
    return (u: number) => sp(u * 1.4);
  }, [raceB, stiffness, damping]);

  const dotsA = useMemo(() => spacing(easeA, spacingFrames), [easeA, spacingFrames]);
  const dotsB = useMemo(() => spacing(easeB, spacingFrames), [easeB, spacingFrames]);

  const cssStr = `cubic-bezier(${x1.toFixed(2)}, ${y1.toFixed(2)}, ${x2.toFixed(2)}, ${y2.toFixed(2)})`;

  const handleCopyCss = () => {
    setCopyErr(false);
    if (!navigator.clipboard) {
      setCopyErr(true);
      return;
    }
    navigator.clipboard
      .writeText(cssStr)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopyErr(true);
      });
  };

  // Bezier SVG coordinate mapping (graph area: x in 40..240, y in 230..50 for [0..1], extra margin for overshoot)
  const GX0 = 40;
  const GW = 200;
  const GY0 = 230;
  const GH = 170;
  const toSvgX = (nx: number) => GX0 + nx * GW;
  const toSvgY = (ny: number) => GY0 - ny * GH;

  const updateHandleFromPointer = (e: React.PointerEvent<SVGSVGElement>, which: 1 | 2) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rectBox = svg.getBoundingClientRect();
    const sx = ((e.clientX - rectBox.left) / rectBox.width) * 280;
    const sy = ((e.clientY - rectBox.top) / rectBox.height) * 280;
    const nx = Math.max(0, Math.min(1, Number(((sx - GX0) / GW).toFixed(2))));
    const ny = Math.max(-0.5, Math.min(1.6, Number(((GY0 - sy) / GH).toFixed(2))));
    if (which === 1) {
      setX1(nx);
      setY1(ny);
    } else {
      setX2(nx);
      setY2(ny);
    }
  };

  const curvePathA = useMemo(() => {
    const pts = Array.from({ length: 51 }, (_, i) => {
      const u = i / 50;
      return `${toSvgX(u).toFixed(1)},${toSvgY(easeA(u)).toFixed(1)}`;
    });
    return pts.join(' ');
  }, [easeA]);

  // Bouncing ball physics calculation
  const preset = BALL_PRESETS[ballPreset];
  const physDur = bounceDuration(1, preset.restitution);
  const physTime = t * Math.min(3.4, physDur) * preset.timeScale;
  const physSample = bounceState(physTime, 1, preset.restitution);
  const physSquash = physSample.impact
    ? squash(-Math.max(4, Math.abs(physSample.vy)), preset.squashAmt)
    : squash(Math.abs(physSample.vy) * 0.7, preset.squashAmt * 0.55);

  const studentDur = bounceDuration(1, customRestitution);
  const studentSample = bounceState(t * Math.min(3.4, studentDur), 1, customRestitution);
  const studentSquash = studentSample.impact
    ? squash(-Math.max(4, Math.abs(studentSample.vy)), customSquash)
    : squash(Math.abs(studentSample.vy) * 0.7, customSquash * 0.55);

  const physArcPoints = useMemo(() => {
    const dur = Math.min(3.4, bounceDuration(1, preset.restitution));
    return Array.from({ length: 81 }, (_, i) => {
      const u = i / 80;
      const st = bounceState(u * dur * preset.timeScale, 1, preset.restitution);
      const px = 36 + u * 448;
      const py = 186 - st.y * 140;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    }).join(' ');
  }, [preset]);

  const studentArcPoints = useMemo(() => {
    const dur = Math.min(3.4, bounceDuration(1, customRestitution));
    const scaleH = (100 - customArcY) / 75;
    return Array.from({ length: 81 }, (_, i) => {
      const u = i / 80;
      const st = bounceState(u * dur, 1, customRestitution);
      const px = 36 + u * 448 * (customPeakX / 50);
      const py = 186 - st.y * 140 * Math.min(1.1, Math.max(0.4, scaleH));
      return `${Math.min(490, px).toFixed(1)},${py.toFixed(1)}`;
    }).join(' ');
  }, [customRestitution, customArcY, customPeakX]);

  return (
    <div className="space-y-6">
      {/* Section 1: Curve editor & Race */}
      <LabLayout
        controls={
          <>
            <LabPanel title="محرر منحنى التسارع (Curve Editor)">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {CURVE_PRESETS.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setX1(p.pts[0]);
                        setY1(p.pts[1]);
                        setX2(p.pts[2]);
                        setY2(p.pts[3]);
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <LabSlider label="مقبض 1 أفقي (x1)" value={x1} min={0} max={1} step={0.01} onChange={setX1} />
                  <LabSlider label="مقبض 1 عمودي (y1)" value={y1} min={-0.5} max={1.6} step={0.01} onChange={setY1} />
                  <LabSlider label="مقبض 2 أفقي (x2)" value={x2} min={0} max={1} step={0.01} onChange={setX2} />
                  <LabSlider label="مقبض 2 عمودي (y2)" value={y2} min={-0.5} max={1.6} step={0.01} onChange={setY2} />
                </div>

                <LabSlider label="عدد نقاط التباعد" value={spacingFrames} min={6} max={24} step={1} onChange={setSpacingFrames} />

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background p-2.5">
                  <code className="font-mono text-xs font-bold text-primary" dir="ltr">
                    {cssStr}
                  </code>
                  <Button type="button" size="sm" variant="outline" onClick={handleCopyCss} className="gap-1.5">
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'تم النسخ' : 'نسخ CSS'}
                  </Button>
                </div>
                {copyErr && (
                  <p aria-live="polite" className="text-xs text-warning">
                    تعذّر النسخ التلقائي؛ يمكنك نسخ النص البرمجي يدويا من الأعلى.
                  </p>
                )}
              </div>
            </LabPanel>

            <LabPanel title="مقارنة السباق (المنحنى الثاني)">
              <div className="space-y-3">
                <LabChoice
                  label="اختر منحنى المتسابق الثاني"
                  value={raceB}
                  onChange={(v) => setRaceB(v as 'linear' | 'ease-in' | 'spring')}
                  options={[
                    { id: 'linear', label: 'خطي (Linear)' },
                    { id: 'ease-in', label: 'تسارع (Ease In)' },
                    { id: 'spring', label: 'نابض فيزيائي (Spring)' },
                  ]}
                />
                {raceB === 'spring' && (
                  <div className="space-y-3 pt-1">
                    <LabSlider label="صلابة النابض" value={stiffness} min={40} max={400} step={10} onChange={setStiffness} />
                    <LabSlider label="التخميد (Damping)" value={damping} min={3} max={40} step={1} onChange={setDamping} />
                  </div>
                )}
              </div>
            </LabPanel>
          </>
        }
        stage={
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-black text-foreground">اسحب المقبضين لتشكيل المنحنى وشاهد السباق</div>
              <Button type="button" size="sm" onClick={onTogglePlay} className="gap-1.5">
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'إيقاف' : 'تشغيل'}
              </Button>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[260px_1fr]">
              {/* Draggable cubic-bezier SVG */}
              <svg
                ref={svgRef}
                viewBox="0 0 280 280"
                className="mx-auto block w-full max-w-[260px] rounded-2xl border border-border bg-card"
                style={{ touchAction: 'none' }}
                role="img"
                aria-label={`منحنى بيزييه ${cssStr}`}
                onPointerMove={(e) => {
                  if (draggingHandle) updateHandleFromPointer(e, draggingHandle);
                }}
                onPointerUp={() => setDraggingHandle(null)}
                onPointerCancel={() => setDraggingHandle(null)}
              >
                <rect x={GX0} y={GY0 - GH} width={GW} height={GH} className="fill-muted/40 stroke-border" strokeWidth={1.5} />
                <line x1={GX0} y1={GY0} x2={GX0 + GW} y2={GY0 - GH} className="stroke-border" strokeDasharray="4 4" />
                {/* Handle arms */}
                <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(x1)} y2={toSvgY(y1)} className="stroke-primary/60" strokeWidth={2} />
                <line x1={toSvgX(1)} y1={toSvgY(1)} x2={toSvgX(x2)} y2={toSvgY(y2)} style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={2} />
                {/* Curve */}
                <polyline points={curvePathA} fill="none" className="stroke-primary" strokeWidth={3} strokeLinecap="round" />
                {/* Current time indicator */}
                <circle cx={toSvgX(t)} cy={toSvgY(easeA(t))} r={5} className="fill-success stroke-card" strokeWidth={2} />
                {/* Handle 1 */}
                <circle
                  cx={toSvgX(x1)}
                  cy={toSvgY(y1)}
                  r={9}
                  className="cursor-grab fill-primary stroke-card"
                  strokeWidth={2.5}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDraggingHandle(1);
                  }}
                />
                {/* Handle 2 */}
                <circle
                  cx={toSvgX(x2)}
                  cy={toSvgY(y2)}
                  r={9}
                  style={{ fill: 'hsl(var(--gold))' }}
                  className="cursor-grab stroke-card"
                  strokeWidth={2.5}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDraggingHandle(2);
                  }}
                />
                <text x={140} y={265} textAnchor="middle" className="fill-muted-foreground text-[11px]" direction="ltr">
                  Time (t) →
                </text>
              </svg>

              {/* Spacing Charts & Live Race */}
              <div className="space-y-4">
                <div className="space-y-2 rounded-2xl border border-border bg-card p-3.5">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-primary">منحناك (A) — مخطط التباعد والسباق</span>
                    <code className="font-mono text-muted-foreground" dir="ltr">
                      y={fmt(easeA(t), 2)}
                    </code>
                  </div>
                  <svg viewBox="0 0 360 66" className="block w-full" role="img" aria-label="سباق المنحنى الأول ومخطط تباعد النقاط">
                    <line x1={24} y1={22} x2={336} y2={22} className="stroke-border" strokeWidth={2} />
                    {dotsA.map((v, idx) => (
                      <circle key={idx} cx={24 + v * 312} cy={22} r={3.5} className="fill-primary/50" />
                    ))}
                    <circle cx={24 + easeA(t) * 312} cy={48} r={11} className="fill-primary stroke-card" strokeWidth={2} />
                  </svg>
                </div>

                <div className="space-y-2 rounded-2xl border border-border bg-card p-3.5">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span style={{ color: 'hsl(var(--gold-ink))' }}>المنافس (B) — {raceB === 'linear' ? 'خطي' : raceB === 'ease-in' ? 'تسارع' : 'نابض فيزيائي'}</span>
                    <code className="font-mono text-muted-foreground" dir="ltr">
                      y={fmt(easeB(t), 2)}
                    </code>
                  </div>
                  <svg viewBox="0 0 360 66" className="block w-full" role="img" aria-label="سباق المنحنى الثاني ومخطط تباعد النقاط">
                    <line x1={24} y1={22} x2={336} y2={22} className="stroke-border" strokeWidth={2} />
                    {dotsB.map((v, idx) => (
                      <circle key={idx} cx={24 + Math.max(-0.08, Math.min(1.08, v)) * 312} cy={22} r={3.5} style={{ fill: 'hsl(var(--gold) / 0.55)' }} />
                    ))}
                    <rect
                      x={24 + Math.max(-0.08, Math.min(1.08, easeB(t))) * 312 - 10}
                      y={38}
                      width={20}
                      height={20}
                      rx={5}
                      style={{ fill: 'hsl(var(--gold))' }}
                      className="stroke-card"
                      strokeWidth={2}
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        }
      />

      {/* Section 2: Bouncing Ball Lab */}
      <LabPanel title="مختبر الكرة المرتدة (Bouncing Ball Lab)">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
          <div className="space-y-4">
            <LabChoice
              label="اختر نوع الكرة المرجعية"
              value={ballPreset}
              onChange={(v) => {
                const id = v as BallPresetId;
                setBallPreset(id);
                setCustomRestitution(BALL_PRESETS[id].restitution);
                setCustomSquash(BALL_PRESETS[id].squashAmt);
              }}
              options={[
                { id: 'tennis', label: 'كرة تنس' },
                { id: 'bowling', label: 'كرة بولينغ' },
                { id: 'balloon', label: 'بالون' },
              ]}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">{preset.note}</p>

            <div className="space-y-3 rounded-2xl border border-border bg-background p-3.5">
              <div className="text-xs font-black text-foreground">اضبط توقيتك وقوسك وقارن بالفيزياء</div>
              <LabSlider label="معامل الارتداد (Restitution)" value={customRestitution} min={0.15} max={0.9} step={0.02} onChange={setCustomRestitution} />
              <LabSlider label="السحق والتمدد" value={customSquash} min={0} max={0.8} step={0.05} onChange={setCustomSquash} />
              <LabSlider label="ارتفاع القوس المرسوم" value={100 - customArcY} min={25} max={90} step={1} unit="%" onChange={(v) => setCustomArcY(100 - v)} />
              <LabSlider label="مدى التقدم الأفقي" value={customPeakX} min={30} max={55} step={1} onChange={setCustomPeakX} />
              <label className="flex items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={comparePhysics}
                  onChange={(e) => setComparePhysics(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                أظهر مسار الفيزياء المرجعي للمقارنة
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <svg
              viewBox="0 0 520 220"
              className="block w-full rounded-2xl border border-border bg-background"
              role="img"
              aria-label={`مقارنة ارتداد ${preset.name} مع التوقيت الذي رسمته`}
            >
              <line x1={20} y1={198} x2={500} y2={198} className="stroke-foreground" strokeWidth={2} />
              {comparePhysics && (
                <polyline
                  points={physArcPoints}
                  fill="none"
                  style={{ stroke: 'hsl(var(--gold))' }}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              )}
              <polyline points={studentArcPoints} fill="none" className="stroke-primary" strokeWidth={2.5} opacity={0.75} />

              {/* Reference physics ball */}
              {comparePhysics && (
                <g
                  transform={`translate(${(36 + t * 448).toFixed(1)} ${(186 - physSample.y * 140).toFixed(1)}) scale(${physSquash.sx.toFixed(2)} ${physSquash.sy.toFixed(2)})`}
                >
                  <circle cx={0} cy={0} r={12} style={{ fill: 'hsl(var(--gold))' }} opacity={0.75} />
                </g>
              )}

              {/* Student ball */}
              <g
                transform={`translate(${Math.min(490, 36 + t * 448 * (customPeakX / 50)).toFixed(1)} ${(186 - studentSample.y * 140 * Math.min(1.1, Math.max(0.4, (100 - customArcY) / 75))).toFixed(1)}) scale(${studentSquash.sx.toFixed(2)} ${studentSquash.sy.toFixed(2)})`}
              >
                <circle cx={0} cy={0} r={13} className="fill-primary stroke-card" strokeWidth={2} />
              </g>

              <text x={32} y={24} className="fill-primary text-[11px] font-bold">
                كرتك (تعديلك)
              </text>
              {comparePhysics && (
                <text x={150} y={24} style={{ fill: 'hsl(var(--gold))' }} className="text-[11px] font-bold">
                  فيزياء {preset.name} ({preset.en})
                </text>
              )}
            </svg>

            <LabReadouts
              items={[
                { label: 'الارتداد المرجعي', value: fmt(preset.restitution, 2), tone: 'gold' },
                { label: 'ارتدادك الحالي', value: fmt(customRestitution, 2) },
                { label: 'حفظ المساحة (sx×sy)', value: fmt(studentSquash.sx * studentSquash.sy, 2), tone: 'success' },
                { label: 'الزمن الكلي للثبات', value: fmt(studentDur, 2), unit: 'ث', tone: 'warning' },
              ]}
            />
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
