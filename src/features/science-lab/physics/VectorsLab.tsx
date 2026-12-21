import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** جمع المتجهات: سحب رؤوس 2–3 متجهات على الشبكة (بالفأرة واللمس ولوحة المفاتيح) مع تركيب رأس بذيل والمحصلة. */

interface Vec {
  x: number;
  y: number;
}

const W = 800;
const H = 500;
const CX = W / 2;
const CY = H / 2;
const SCALE = 30; // px per unit
const MAX_X = 12;
const MAX_Y = 7.5;

const VEC_META = [
  { name: 'A', label: 'المتجه A', token: '--chart-1' },
  { name: 'B', label: 'المتجه B', token: '--chart-4' },
  { name: 'C', label: 'المتجه C', token: '--chart-2' },
] as const;

const snapHalf = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, Math.round(v * 2) / 2));

const mag = (v: Vec) => Math.hypot(v.x, v.y);
const angleDeg = (v: Vec) => {
  if (v.x === 0 && v.y === 0) return 0;
  const deg = (Math.atan2(v.y, v.x) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
};

/** Compute SVG arrow polygon points for a vector from (x1,y1) to (x2,y2). */
function arrowHead(x1: number, y1: number, x2: number, y2: number, size = 11): string {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const p1x = x2 - size * Math.cos(ang - 0.42);
  const p1y = y2 - size * Math.sin(ang - 0.42);
  const p2x = x2 - size * Math.cos(ang + 0.42);
  const p2y = y2 - size * Math.sin(ang + 0.42);
  return `${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
}

const INITIAL: [Vec, Vec, Vec] = [
  { x: 5, y: 2 },
  { x: -2, y: 4 },
  { x: 3, y: -2.5 },
];

const VectorsLab: React.FC = () => {
  const [countId, setCountId] = useState<'2' | '3'>('2');
  const [vectors, setVectors] = useState<[Vec, Vec, Vec]>(INITIAL);
  const [showTipToTail, setShowTipToTail] = useState(true);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const count = Number(countId);
  const active = useMemo(() => vectors.slice(0, count), [vectors, count]);

  const resultant = useMemo(
    () => active.reduce((acc: Vec, v) => ({ x: acc.x + v.x, y: acc.y + v.y }), { x: 0, y: 0 } as Vec),
    [active],
  );

  const toScreen = useCallback((v: Vec) => ({ sx: CX + v.x * SCALE, sy: CY - v.y * SCALE }), []);

  const updateVec = useCallback((idx: number, next: Vec) => {
    setVectors((prev) => {
      const copy = [...prev] as [Vec, Vec, Vec];
      copy[idx] = { x: snapHalf(next.x, MAX_X), y: snapHalf(next.y, MAX_Y) };
      return copy;
    });
  }, []);

  const clientToWorld = useCallback((clientX: number, clientY: number): Vec | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const sx = ((clientX - rect.left) / rect.width) * W;
    const sy = ((clientY - rect.top) / rect.height) * H;
    return {
      x: snapHalf((sx - CX) / SCALE, MAX_X),
      y: snapHalf((CY - sy) / SCALE, MAX_Y),
    };
  }, []);

  const handlePointerDown = (idx: number, e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingIdx(idx);
    const pt = clientToWorld(e.clientX, e.clientY);
    if (pt) updateVec(idx, pt);
  };

  const handlePointerMove = (idx: number, e: React.PointerEvent<SVGGElement>) => {
    if (draggingIdx !== idx) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    if (pt) updateVec(idx, pt);
  };

  const handlePointerUp = (idx: number, e: React.PointerEvent<SVGGElement>) => {
    if (draggingIdx !== idx) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingIdx(null);
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 1 : 0.5;
    const cur = vectors[idx];
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateVec(idx, { x: cur.x + step, y: cur.y });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateVec(idx, { x: cur.x - step, y: cur.y });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateVec(idx, { x: cur.x, y: cur.y + step });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateVec(idx, { x: cur.x, y: cur.y - step });
    }
  };

  // Tip-to-tail chain segments
  const chain = useMemo(() => {
    const segs: { from: Vec; to: Vec; idx: number }[] = [];
    let cur: Vec = { x: 0, y: 0 };
    active.forEach((v, idx) => {
      const next = { x: cur.x + v.x, y: cur.y + v.y };
      segs.push({ from: cur, to: next, idx });
      cur = next;
    });
    return segs;
  }, [active]);

  const rScreen = toScreen(resultant);

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="خيارات المتجهات">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">عدد المتجهات</div>
                <LabChoice
                  label="عدد المتجهات"
                  value={countId}
                  onChange={setCountId}
                  options={[
                    { id: '2', label: 'متجهان (A + B)' },
                    { id: '3', label: 'ثلاثة متجهات (A + B + C)' },
                  ]}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={showTipToTail ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowTipToTail((s) => !s)}
                >
                  {showTipToTail ? 'إخفاء طريقة رأس بذيل' : 'إظهار طريقة رأس بذيل'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setVectors(INITIAL)} className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  إعادة الضبط
                </Button>
              </div>
            </div>
          </LabPanel>

          {active.map((v, i) => (
            <LabPanel key={VEC_META[i].name} title={VEC_META[i].label}>
              <div className="space-y-3">
                <LabSlider
                  label={`المركبة السينية (${VEC_META[i].name}x)`}
                  value={v.x}
                  min={-MAX_X}
                  max={MAX_X}
                  step={0.5}
                  onChange={(x) => updateVec(i, { x, y: v.y })}
                />
                <LabSlider
                  label={`المركبة الصادية (${VEC_META[i].name}y)`}
                  value={v.y}
                  min={-MAX_Y}
                  max={MAX_Y}
                  step={0.5}
                  onChange={(y) => updateVec(i, { x: v.x, y })}
                />
              </div>
            </LabPanel>
          ))}

          <p className="text-xs leading-relaxed text-muted-foreground">
            اسحب رأس أي متجه مباشرةً على الشبكة (يلتصق بخطوة 0.5)، أو انقر عليه واستخدم مفاتيح الأسهم للتحريك الدقيق.
          </p>
        </>
      }
      stage={
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full touch-none select-none"
          role="img"
          aria-label={`شبكة جمع المتجهات: المحصلة R تساوي (${fmt(resultant.x, 1)}, ${fmt(resultant.y, 1)}) بمقدار ${fmt(mag(resultant), 2)} وزاوية ${fmt(angleDeg(resultant), 1)} درجة`}
        >
          {/* Grid lines */}
          <g className="stroke-border" strokeWidth={1}>
            {Array.from({ length: MAX_X * 2 + 1 }, (_, i) => i - MAX_X).map((gx) => {
              const sx = CX + gx * SCALE;
              return (
                <g key={`gx${gx}`}>
                  <line x1={sx} y1={16} x2={sx} y2={H - 16} opacity={gx === 0 ? 0 : 0.7} />
                  {gx !== 0 && gx % 2 === 0 && (
                    <text x={sx} y={CY + 16} textAnchor="middle" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                      {gx}
                    </text>
                  )}
                </g>
              );
            })}
            {Array.from({ length: 15 }, (_, i) => i - 7).map((gy) => {
              const sy = CY - gy * SCALE;
              return (
                <g key={`gy${gy}`}>
                  <line x1={16} y1={sy} x2={W - 16} y2={sy} opacity={gy === 0 ? 0 : 0.7} />
                  {gy !== 0 && gy % 2 === 0 && (
                    <text x={CX - 10} y={sy + 3} textAnchor="end" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                      {gy}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Axes */}
          <line x1={16} y1={CY} x2={W - 16} y2={CY} className="stroke-foreground" strokeWidth={1.8} />
          <line x1={CX} y1={16} x2={CX} y2={H - 16} className="stroke-foreground" strokeWidth={1.8} />
          <text x={W - 22} y={CY - 8} textAnchor="end" className="fill-foreground font-mono text-[12px] font-bold">x</text>
          <text x={CX + 10} y={28} className="fill-foreground font-mono text-[12px] font-bold">y</text>

          {/* Resultant component projections */}
          {(resultant.x !== 0 || resultant.y !== 0) && (
            <g className="stroke-gold" strokeDasharray="4 4" strokeWidth={1.5} opacity={0.7}>
              <line x1={rScreen.sx} y1={rScreen.sy} x2={rScreen.sx} y2={CY} />
              <line x1={rScreen.sx} y1={rScreen.sy} x2={CX} y2={rScreen.sy} />
            </g>
          )}

          {/* Tip-to-tail construction (skip index 0 since it's already from origin) */}
          {showTipToTail &&
            chain.slice(1).map((seg) => {
              const p1 = toScreen(seg.from);
              const p2 = toScreen(seg.to);
              const token = VEC_META[seg.idx].token;
              return (
                <g key={`chain-${seg.idx}`} opacity={0.65}>
                  <line
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    strokeWidth={2.2}
                    strokeDasharray="6 5"
                    style={{ stroke: `hsl(var(${token}))` }}
                  />
                  {Math.hypot(p2.sx - p1.sx, p2.sy - p1.sy) > 8 && (
                    <polygon points={arrowHead(p1.sx, p1.sy, p2.sx, p2.sy, 8)} style={{ fill: `hsl(var(${token}))` }} />
                  )}
                </g>
              );
            })}

          {/* Individual vectors from origin */}
          {active.map((v, i) => {
            const p = toScreen(v);
            const token = VEC_META[i].token;
            const lenPx = Math.hypot(p.sx - CX, p.sy - CY);
            return (
              <g key={VEC_META[i].name}>
                <line
                  x1={CX}
                  y1={CY}
                  x2={p.sx}
                  y2={p.sy}
                  strokeWidth={3}
                  strokeLinecap="round"
                  style={{ stroke: `hsl(var(${token}))` }}
                />
                {lenPx > 8 && (
                  <polygon points={arrowHead(CX, CY, p.sx, p.sy, 11)} style={{ fill: `hsl(var(${token}))` }} />
                )}
                {/* Label near midpoint */}
                <text
                  x={(CX + p.sx) / 2 + (v.y >= 0 ? -12 : 12)}
                  y={(CY + p.sy) / 2 + (v.x >= 0 ? -8 : 14)}
                  className="font-mono text-[13px] font-black"
                  style={{ fill: `hsl(var(${token}))` }}
                >
                  {VEC_META[i].name}
                </text>
              </g>
            );
          })}

          {/* Resultant vector R */}
          {(resultant.x !== 0 || resultant.y !== 0) && (
            <g>
              <line
                x1={CX}
                y1={CY}
                x2={rScreen.sx}
                y2={rScreen.sy}
                className="stroke-destructive"
                strokeWidth={4}
                strokeLinecap="round"
              />
              <polygon points={arrowHead(CX, CY, rScreen.sx, rScreen.sy, 13)} className="fill-destructive" />
              <text
                x={rScreen.sx + (resultant.x >= 0 ? 12 : -12)}
                y={rScreen.sy + (resultant.y >= 0 ? -10 : 18)}
                textAnchor={resultant.x >= 0 ? 'start' : 'end'}
                className="fill-destructive font-mono text-[13px] font-black"
                direction="ltr"
              >
                R ({fmt(resultant.x, 1)}, {fmt(resultant.y, 1)})
              </text>
            </g>
          )}

          {/* Origin marker */}
          <circle cx={CX} cy={CY} r={4} className="fill-foreground" />

          {/* Draggable / keyboard-focusable vector tips */}
          {active.map((v, i) => {
            const p = toScreen(v);
            const token = VEC_META[i].token;
            const isDrag = draggingIdx === i;
            return (
              <g
                key={`handle-${VEC_META[i].name}`}
                tabIndex={0}
                role="slider"
                aria-label={`رأس ${VEC_META[i].label}، الموقع (${fmt(v.x, 1)}, ${fmt(v.y, 1)})، استخدم الأسهم للتحريك`}
                aria-valuetext={`x=${fmt(v.x, 1)}, y=${fmt(v.y, 1)}`}
                onPointerDown={(e) => handlePointerDown(i, e)}
                onPointerMove={(e) => handlePointerMove(i, e)}
                onPointerUp={(e) => handlePointerUp(i, e)}
                onPointerCancel={(e) => handlePointerUp(i, e)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="cursor-grab active:cursor-grabbing focus:outline-none"
              >
                <circle cx={p.sx} cy={p.sy} r={18} fill="transparent" />
                <circle
                  cx={p.sx}
                  cy={p.sy}
                  r={isDrag ? 9 : 7}
                  className="stroke-card"
                  strokeWidth={2.5}
                  style={{ fill: `hsl(var(${token}))` }}
                />
              </g>
            );
          })}
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'مقدار المحصلة |R|', value: fmt(mag(resultant), 2), tone: 'destructive' },
              { label: 'اتجاه المحصلة θ', value: fmt(angleDeg(resultant), 1), unit: '°', tone: 'gold' },
              { label: 'المركبة السينية Rx', value: fmt(resultant.x, 1), tone: 'primary' },
              { label: 'المركبة الصادية Ry', value: fmt(resultant.y, 1), tone: 'success' },
            ]}
          />

          <LabPanel title="جدول المركبات والمقادير والزوايا">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pe-3 font-bold">المتجه</th>
                    <th className="px-3 py-2 font-bold">المركبة x</th>
                    <th className="px-3 py-2 font-bold">المركبة y</th>
                    <th className="px-3 py-2 font-bold">المقدار</th>
                    <th className="py-2 ps-3 font-bold">الاتجاه (°)</th>
                  </tr>
                </thead>
                <tbody>
                  {active.map((v, i) => (
                    <tr key={VEC_META[i].name} className="border-b border-border/60">
                      <td className="py-2 pe-3 font-mono font-black" style={{ color: `hsl(var(${VEC_META[i].token}))` }} dir="ltr">
                        {VEC_META[i].name}
                      </td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(v.x, 1)}</td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(v.y, 1)}</td>
                      <td className="px-3 py-2 font-mono" dir="ltr">{fmt(mag(v), 2)}</td>
                      <td className="py-2 ps-3 font-mono" dir="ltr">{fmt(angleDeg(v), 1)}°</td>
                    </tr>
                  ))}
                  <tr className="bg-accent/30 font-black">
                    <td className="py-2 pe-3 font-mono text-destructive" dir="ltr">R (المحصلة)</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(resultant.x, 1)}</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(resultant.y, 1)}</td>
                    <td className="px-3 py-2 font-mono" dir="ltr">{fmt(mag(resultant), 2)}</td>
                    <td className="py-2 ps-3 font-mono" dir="ltr">{fmt(angleDeg(resultant), 1)}°</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </LabPanel>

          <LabLaw
            title="القوانين المستخدمة"
            formulas={['Rx = ΣVx', 'Ry = ΣVy', '|R| = √(Rx² + Ry²)', 'θ = atan2(Ry, Rx)']}
            note="الزاوية θ تُقاس عكس عقارب الساعة بدءاً من محور السينات الموجب (+x) بين 0° و 360°."
          />
        </>
      }
    />
  );
};

export default VectorsLab;
