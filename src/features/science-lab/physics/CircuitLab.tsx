import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** الدارة الكهربائية: مقاومات على التوالي والتوازي مع رسم تفاعلي وتدفق تيار متحرك وجدول للقيم. */

type Mode = 'series' | 'parallel';
type CountId = '1' | '2' | '3' | '4';

const W = 800;
const H = 420;
const CHART_TOKENS = ['--chart-1', '--chart-2', '--chart-4', '--chart-5'] as const;

interface Point {
  x: number;
  y: number;
}

/** Sample a point at normalized distance u ∈ [0, 1) along a polyline. */
function samplePolyline(pts: Point[], u: number): Point {
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push(d);
    total += d;
  }
  if (total === 0) return pts[0];
  let target = (((u % 1) + 1) % 1) * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const ratio = segs[i] === 0 ? 0 : target / segs[i];
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
      };
    }
    target -= segs[i];
  }
  return pts[pts.length - 1];
}

/** Build an SVG zigzag path centered horizontally between x1 and x2 at height y. */
function zigzagPath(x1: number, x2: number, y: number, amp = 12, teeth = 6): string {
  const len = x2 - x1;
  const step = len / (teeth * 2);
  let d = `M ${x1} ${y}`;
  for (let i = 0; i < teeth * 2; i++) {
    const nx = x1 + (i + 0.5) * step;
    const ny = y + (i % 2 === 0 ? -amp : amp);
    d += ` L ${nx.toFixed(1)} ${ny.toFixed(1)}`;
  }
  d += ` L ${x2} ${y}`;
  return d;
}

const CircuitLab: React.FC = () => {
  const [mode, setMode] = useState<Mode>('series');
  const [countId, setCountId] = useState<CountId>('3');
  const [voltage, setVoltage] = useState(12);
  const [resistors, setResistors] = useState<[number, number, number, number]>([10, 20, 30, 40]);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  );
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [phase, setPhase] = useState(0);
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

  const count = Number(countId);
  const activeR = useMemo(() => resistors.slice(0, count), [resistors, count]);

  const calc = useMemo(() => {
    const rEq =
      mode === 'series'
        ? activeR.reduce((acc, r) => acc + r, 0)
        : 1 / activeR.reduce((acc, r) => acc + 1 / r, 0);
    const iTotal = voltage / rEq;
    const rows = activeR.map((r, idx) => {
      const i = mode === 'series' ? iTotal : voltage / r;
      const v = mode === 'series' ? iTotal * r : voltage;
      const p = i * v;
      return { idx, r, i, v, p };
    });
    const pTotal = iTotal * voltage;
    return { rEq, iTotal, pTotal, rows };
  }, [activeR, mode, voltage]);

  // Animate current dots with speed proportional to total current
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Speed proportional to current, softly bounded so very high/low currents remain legible
      const speed = Math.min(1.6, 0.04 + calc.iTotal * 0.16);
      setPhase((p) => (p + dt * speed) % 1000);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, calc.iTotal]);

  const updateResistor = (index: number, value: number) => {
    setResistors((prev) => {
      const next = [...prev] as [number, number, number, number];
      next[index] = value;
      return next;
    });
  };

  // Layout geometry
  const batX = 110;
  const topY = 95;
  const botY = 335;
  const rightX = 700;
  const batMidY = (topY + botY) / 2;

  // Series wire path (clockwise: from + top of battery → top wire → right wire → bottom wire → - bottom of battery)
  const seriesLoop: Point[] = useMemo(
    () => [
      { x: batX, y: batMidY - 22 },
      { x: batX, y: topY },
      { x: rightX, y: topY },
      { x: rightX, y: botY },
      { x: batX, y: botY },
      { x: batX, y: batMidY + 22 },
    ],
    [batMidY],
  );

  // Parallel branch y coordinates
  const parallelYs = useMemo(() => {
    if (count === 1) return [batMidY];
    const minY = 90;
    const maxY = 335;
    const step = (maxY - minY) / (count - 1);
    return Array.from({ length: count }, (_, i) => minY + i * step);
  }, [count, batMidY]);

  const pBusLeft = 240;
  const pBusRight = 670;
  const pResLeft = 395;
  const pResRight = 515;

  // Series resistor slots along top wire
  const seriesSlots = useMemo(() => {
    const startX = 165;
    const endX = 655;
    const slotW = (endX - startX) / count;
    const resW = Math.min(88, slotW - 28);
    return Array.from({ length: count }, (_, i) => {
      const cx = startX + slotW * (i + 0.5);
      return { cx, x1: cx - resW / 2, x2: cx + resW / 2 };
    });
  }, [count]);

  const seriesDotCount = 14;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="إعدادات الدارة">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">نوع التوصيل</div>
                <LabChoice
                  label="نوع التوصيل"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { id: 'series', label: 'توالي (Series)' },
                    { id: 'parallel', label: 'توازي (Parallel)' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">عدد المقاومات</div>
                <LabChoice
                  label="عدد المقاومات"
                  value={countId}
                  onChange={setCountId}
                  options={[
                    { id: '1', label: '1 مقاومة' },
                    { id: '2', label: '2 مقاومتان' },
                    { id: '3', label: '3 مقاومات' },
                    { id: '4', label: '4 مقاومات' },
                  ]}
                />
              </div>

              <LabSlider label="جهد البطارية (V)" value={voltage} min={1} max={24} step={0.5} unit="V" onChange={setVoltage} />
            </div>
          </LabPanel>

          <LabPanel title="قيم المقاومات">
            <div className="space-y-4">
              {activeR.map((r, i) => (
                <LabSlider
                  key={i}
                  label={`المقاومة R${i + 1}`}
                  value={r}
                  min={1}
                  max={100}
                  step={1}
                  unit="Ω"
                  onChange={(val) => updateResistor(i, val)}
                />
              ))}
            </div>
          </LabPanel>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setPlaying((p) => !p)} variant="outline" className="gap-2">
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'إيقاف تدفق التيار' : 'تشغيل تدفق التيار'}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {mode === 'series'
              ? 'في التوصيل على التوالي، يمر نفس التيار في جميع المقاومات، ويتوزع جهد البطارية عليها بنسبة قيمها.'
              : 'في التوصيل على التوازي، يتساوى فرق الجهد على جميع الفروع، ويتفرع التيار الكلي بحيث يمر تيار أكبر في المقاومة الأصغر.'}
          </p>
        </>
      }
      stage={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`دارة كهربائية على ${mode === 'series' ? 'التوالي' : 'التوازي'} بجهد ${fmt(voltage)} فولت ومقاومة مكافئة ${fmt(calc.rEq)} أوم وتيار كلي ${fmt(calc.iTotal)} أمبير`}
        >
          {/* subtle background grid */}
          <defs>
            <pattern id="circuit-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" className="stroke-border" strokeWidth="0.6" opacity="0.5" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="url(#circuit-grid)" />

          {/* Header badge */}
          <text x={W - 24} y={32} textAnchor="end" className="fill-muted-foreground text-[12px] font-bold">
            {mode === 'series' ? 'توصيل على التوالي' : 'توصيل على التوازي'} · اتجاه التيار الاصطلاحي (+ ← −)
          </text>

          {/* Battery symbol on left */}
          <g>
            {/* Positive plate (longer, top) */}
            <line x1={batX - 24} y1={batMidY - 12} x2={batX + 24} y2={batMidY - 12} className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
            {/* Negative plate (shorter, thicker, bottom) */}
            <line x1={batX - 13} y1={batMidY + 6} x2={batX + 13} y2={batMidY + 6} className="stroke-foreground" strokeWidth={5.5} strokeLinecap="round" />
            {/* Connection stubs */}
            <line x1={batX} y1={batMidY - 22} x2={batX} y2={batMidY - 12} className="stroke-foreground" strokeWidth={3} />
            <line x1={batX} y1={batMidY + 6} x2={batX} y2={batMidY + 22} className="stroke-foreground" strokeWidth={3} />
            {/* Polarity & label */}
            <text x={batX - 32} y={batMidY - 14} textAnchor="end" className="fill-destructive text-[15px] font-black" direction="ltr">+</text>
            <text x={batX - 32} y={batMidY + 14} textAnchor="end" className="fill-primary text-[16px] font-black" direction="ltr">−</text>
            <text x={batX - 34} y={batMidY + 2} textAnchor="end" className="fill-foreground font-mono text-[13px] font-black" direction="ltr">
              {fmt(voltage, 1)} V
            </text>
          </g>

          {mode === 'series' ? (
            <g>
              {/* Main loop wires */}
              <polyline
                points={`${batX},${batMidY - 22} ${batX},${topY} ${seriesSlots[0].x1},${topY}`}
                fill="none"
                className="stroke-foreground"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {seriesSlots.map((slot, i) => {
                const nextX = i < seriesSlots.length - 1 ? seriesSlots[i + 1].x1 : rightX;
                return (
                  <g key={i}>
                    {/* Wire after resistor */}
                    <line x1={slot.x2} y1={topY} x2={nextX} y2={topY} className="stroke-foreground" strokeWidth={3} />
                    {/* Resistor zigzag */}
                    <path
                      d={zigzagPath(slot.x1, slot.x2, topY)}
                      fill="none"
                      strokeWidth={3.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      style={{ stroke: `hsl(var(${CHART_TOKENS[i]}))` }}
                    />
                    {/* Labels */}
                    <text
                      x={slot.cx}
                      y={topY - 24}
                      textAnchor="middle"
                      className="font-mono text-[13px] font-black"
                      style={{ fill: `hsl(var(${CHART_TOKENS[i]}))` }}
                      direction="ltr"
                    >
                      R{i + 1} = {fmt(activeR[i], 0)} Ω
                    </text>
                    <text x={slot.cx} y={topY + 30} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px] font-bold" direction="ltr">
                      V{i + 1} = {fmt(calc.rows[i].v, 2)} V
                    </text>
                  </g>
                );
              })}
              <polyline
                points={`${rightX},${topY} ${rightX},${botY} ${batX},${botY} ${batX},${batMidY + 22}`}
                fill="none"
                className="stroke-foreground"
                strokeWidth={3}
                strokeLinejoin="round"
              />

              {/* Ammeter badge on bottom wire */}
              <g transform={`translate(${(batX + rightX) / 2}, ${botY})`}>
                <circle r={24} className="fill-card stroke-primary" strokeWidth={2.5} />
                <text y={-2} textAnchor="middle" className="fill-primary font-mono text-[11px] font-black" direction="ltr">A</text>
                <text y={12} textAnchor="middle" className="fill-foreground font-mono text-[10px] font-bold" direction="ltr">
                  {fmt(calc.iTotal, 2)}A
                </text>
              </g>

              {/* Animated current dots */}
              {Array.from({ length: seriesDotCount }, (_, i) => {
                const u = (i / seriesDotCount + phase) % 1;
                const pt = samplePolyline(seriesLoop, u);
                return (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r={4.5}
                    className="fill-gold stroke-card"
                    strokeWidth={1.2}
                  />
                );
              })}
            </g>
          ) : (
            <g>
              {/* Main bus from battery to left/right rails */}
              <polyline
                points={`${batX},${batMidY - 22} ${batX},${parallelYs[0]} ${pBusLeft},${parallelYs[0]}`}
                fill="none"
                className="stroke-foreground"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <polyline
                points={`${batX},${batMidY + 22} ${batX},${parallelYs[parallelYs.length - 1] + (count === 1 ? 85 : 0)} ${
                  count === 1 ? pBusRight : pBusLeft
                },${parallelYs[parallelYs.length - 1] + (count === 1 ? 85 : 0)}`}
                fill="none"
                className="stroke-foreground"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              {count === 1 && (
                <line
                  x1={pBusRight}
                  y1={parallelYs[0]}
                  x2={pBusRight}
                  y2={parallelYs[0] + 85}
                  className="stroke-foreground"
                  strokeWidth={3}
                />
              )}

              {/* Left vertical rail & right vertical rail */}
              {count > 1 && (
                <>
                  <line x1={pBusLeft} y1={parallelYs[0]} x2={pBusLeft} y2={parallelYs[count - 1]} className="stroke-foreground" strokeWidth={3} />
                  <line x1={pBusRight} y1={parallelYs[0]} x2={pBusRight} y2={parallelYs[count - 1]} className="stroke-foreground" strokeWidth={3} />
                  {/* Return wire from right rail to bottom of battery */}
                  <polyline
                    points={`${pBusRight},${parallelYs[count - 1]} ${pBusRight},${botY + 35} ${batX},${botY + 35} ${batX},${parallelYs[count - 1]}`}
                    fill="none"
                    className="stroke-foreground"
                    strokeWidth={3}
                    strokeLinejoin="round"
                  />
                </>
              )}

              {/* Junction dots */}
              {count > 1 &&
                parallelYs.map((y, idx) => (
                  <g key={`j${idx}`}>
                    <circle cx={pBusLeft} cy={y} r={4} className="fill-foreground" />
                    <circle cx={pBusRight} cy={y} r={4} className="fill-foreground" />
                  </g>
                ))}

              {/* Parallel branches */}
              {parallelYs.map((y, i) => {
                const row = calc.rows[i];
                const branchRatio = calc.iTotal > 0 ? row.i / calc.iTotal : 0;
                const branchDots = 4;
                return (
                  <g key={i}>
                    <line x1={pBusLeft} y1={y} x2={pResLeft} y2={y} className="stroke-foreground" strokeWidth={3} />
                    <path
                      d={zigzagPath(pResLeft, pResRight, y, 10, 6)}
                      fill="none"
                      strokeWidth={3.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      style={{ stroke: `hsl(var(${CHART_TOKENS[i]}))` }}
                    />
                    <line x1={pResRight} y1={y} x2={pBusRight} y2={y} className="stroke-foreground" strokeWidth={3} />

                    {/* Resistor & branch current labels */}
                    <text
                      x={(pResLeft + pResRight) / 2}
                      y={y - 16}
                      textAnchor="middle"
                      className="font-mono text-[12px] font-black"
                      style={{ fill: `hsl(var(${CHART_TOKENS[i]}))` }}
                      direction="ltr"
                    >
                      R{i + 1} = {fmt(row.r, 0)} Ω
                    </text>
                    <text x={pBusRight + 12} y={y + 4} className="fill-muted-foreground font-mono text-[11px] font-bold" direction="ltr">
                      I{i + 1} = {fmt(row.i, 2)} A
                    </text>

                    {/* Branch current dots moving proportional to branch current */}
                    {Array.from({ length: branchDots }, (_, d) => {
                      const u = (d / branchDots + phase * Math.max(0.15, branchRatio * 2.2)) % 1;
                      const x = pBusLeft + u * (pBusRight - pBusLeft);
                      return (
                        <circle
                          key={d}
                          cx={x}
                          cy={y}
                          r={4}
                          className="stroke-card"
                          strokeWidth={1.1}
                          style={{ fill: `hsl(var(${CHART_TOKENS[i]}))` }}
                        />
                      );
                    })}
                  </g>
                );
              })}

              {/* Main supply dots */}
              {Array.from({ length: 5 }, (_, d) => {
                const topRail: Point[] = [
                  { x: batX, y: batMidY - 22 },
                  { x: batX, y: parallelYs[0] },
                  { x: pBusLeft, y: parallelYs[0] },
                ];
                const u = (d / 5 + phase * 1.4) % 1;
                const pt = samplePolyline(topRail, u);
                return <circle key={`m${d}`} cx={pt.x} cy={pt.y} r={4.5} className="fill-gold stroke-card" strokeWidth={1.2} />;
              })}

              {/* Total current badge */}
              <g transform={`translate(${(batX + pBusRight) / 2}, ${count === 1 ? parallelYs[0] + 85 : botY + 35})`}>
                <rect x={-52} y={-15} width={104} height={30} rx={15} className="fill-card stroke-primary" strokeWidth={2} />
                <text y={4} textAnchor="middle" className="fill-primary font-mono text-[12px] font-black" direction="ltr">
                  I = {fmt(calc.iTotal, 2)} A
                </text>
              </g>
            </g>
          )}
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'المقاومة المكافئة', value: fmt(calc.rEq, 2), unit: 'Ω' },
              { label: 'التيار الكلي', value: fmt(calc.iTotal, 3), unit: 'A', tone: 'gold' },
              { label: 'القدرة الكلية', value: fmt(calc.pTotal, 2), unit: 'W', tone: 'success' },
              { label: 'جهد المصدر', value: fmt(voltage, 1), unit: 'V', tone: 'warning' },
            ]}
          />

          <LabPanel title="تفاصيل كل مقاومة">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pe-3 font-bold">العنصر</th>
                    <th className="px-3 py-2 font-bold">المقاومة (Ω)</th>
                    <th className="px-3 py-2 font-bold">التيار (A)</th>
                    <th className="px-3 py-2 font-bold">فرق الجهد (V)</th>
                    <th className="py-2 ps-3 font-bold">القدرة (W)</th>
                  </tr>
                </thead>
                <tbody>
                  {calc.rows.map((row) => (
                    <tr key={row.idx} className="border-b border-border/60">
                      <td className="py-2 pe-3 font-mono font-black" style={{ color: `hsl(var(${CHART_TOKENS[row.idx]}))` }} dir="ltr">
                        R{row.idx + 1}
                      </td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(row.r, 1)}</td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(row.i, 3)}</td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(row.v, 2)}</td>
                      <td className="py-2 ps-3 font-mono" dir="ltr">{fmt(row.p, 2)}</td>
                    </tr>
                  ))}
                  <tr className="bg-accent/30 font-black">
                    <td className="py-2 pe-3">المجموع / المكافئ</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(calc.rEq, 2)}</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(calc.iTotal, 3)}</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(voltage, 2)}</td>
                    <td className="py-2 ps-3 font-mono" dir="ltr">{fmt(calc.pTotal, 2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </LabPanel>

          <LabLaw
            title="القوانين المستخدمة"
            formulas={[
              'V = I · R',
              mode === 'series' ? 'R_eq = R₁ + R₂ + …' : '1/R_eq = 1/R₁ + 1/R₂ + …',
              'P = I · V = I²·R = V²/R',
            ]}
            note="تتناسب سرعة النقاط المتحركة في الرسم طردياً مع شدة التيار المار في كل سلك."
          />
        </>
      }
    />
  );
};

export default CircuitLab;
