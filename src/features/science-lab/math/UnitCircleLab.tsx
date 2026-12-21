import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** دائرة الوحدة: نقطة قابلة للسحب (فأرة/لمس/لوحة مفاتيح)، التثبيت على الزوايا الخاصة بقيم جذرية دقيقة، ومنحنى sin/cos. */

type AngleUnit = 'deg' | 'rad';

interface SpecialAngle {
  deg: number;
  rad: string;
  sin: string;
  cos: string;
  tan: string;
}

const SPECIAL_ANGLES: SpecialAngle[] = [
  { deg: 0, rad: '0', sin: '0', cos: '1', tan: '0' },
  { deg: 30, rad: 'π/6', sin: '1/2', cos: '√3/2', tan: '√3/3' },
  { deg: 45, rad: 'π/4', sin: '√2/2', cos: '√2/2', tan: '1' },
  { deg: 60, rad: 'π/3', sin: '√3/2', cos: '1/2', tan: '√3' },
  { deg: 90, rad: 'π/2', sin: '1', cos: '0', tan: 'غير معرّف' },
  { deg: 120, rad: '2π/3', sin: '√3/2', cos: '−1/2', tan: '−√3' },
  { deg: 135, rad: '3π/4', sin: '√2/2', cos: '−√2/2', tan: '−1' },
  { deg: 150, rad: '5π/6', sin: '1/2', cos: '−√3/2', tan: '−√3/3' },
  { deg: 180, rad: 'π', sin: '0', cos: '−1', tan: '0' },
  { deg: 210, rad: '7π/6', sin: '−1/2', cos: '−√3/2', tan: '√3/3' },
  { deg: 225, rad: '5π/4', sin: '−√2/2', cos: '−√2/2', tan: '1' },
  { deg: 240, rad: '4π/3', sin: '−√3/2', cos: '−1/2', tan: '√3' },
  { deg: 270, rad: '3π/2', sin: '−1', cos: '0', tan: 'غير معرّف' },
  { deg: 300, rad: '5π/3', sin: '−√3/2', cos: '1/2', tan: '−√3' },
  { deg: 315, rad: '7π/4', sin: '−√2/2', cos: '√2/2', tan: '−1' },
  { deg: 330, rad: '11π/6', sin: '−1/2', cos: '√3/2', tan: '−√3/3' },
  { deg: 360, rad: '2π', sin: '0', cos: '1', tan: '0' },
];

const QUICK_ANGLES = [0, 30, 45, 60, 90, 120, 135, 150, 180, 225, 270, 315] as const;

// Combined SVG dimensions: left = unit circle, right = sin/cos wave 0..2π
const W = 820;
const H = 400;
const CX = 195;
const CY = 200;
const R = 142;

const GX0 = 415;
const GX1 = 790;
const GW = GX1 - GX0;
const GY_MID = 200;
const GY_AMP = 115;

function snapSpecial(deg: number): number {
  const norm = ((deg % 360) + 360) % 360;
  for (const sp of SPECIAL_ANGLES) {
    if (Math.abs(norm - sp.deg) <= 3.5) return sp.deg === 360 ? 0 : sp.deg;
  }
  return Math.round(norm);
}

const UnitCircleLab: React.FC = () => {
  const [deg, setDeg] = useState(30);
  const [unit, setUnit] = useState<AngleUnit>('deg');
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const rad = (deg * Math.PI) / 180;
  const sinV = Math.sin(rad);
  const cosV = Math.cos(rad);
  const isTanUndef = Math.abs(cosV) < 1e-9;
  const tanV = isTanUndef ? NaN : sinV / cosV;

  const special = useMemo(() => SPECIAL_ANGLES.find((s) => s.deg === deg) ?? null, [deg]);

  const quadrant = useMemo(() => {
    const d = ((deg % 360) + 360) % 360;
    if (d === 0 || d === 90 || d === 180 || d === 270) {
      return { name: 'على المحور', signs: 'زاوية محورية' };
    }
    if (d < 90) return { name: 'الربع الأول', signs: 'cos + ، sin + ، tan +' };
    if (d < 180) return { name: 'الربع الثاني', signs: 'cos − ، sin + ، tan −' };
    if (d < 270) return { name: 'الربع الثالث', signs: 'cos − ، sin − ، tan +' };
    return { name: 'الربع الرابع', signs: 'cos + ، sin − ، tan −' };
  }, [deg]);

  const updateFromClient = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const sx = ((clientX - rect.left) / rect.width) * W;
    const sy = ((clientY - rect.top) / rect.height) * H;
    const rawDeg = (Math.atan2(CY - sy, sx - CX) * 180) / Math.PI;
    setDeg(snapSpecial(rawDeg));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragging) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 15 : 5;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setDeg((d) => (d + step) % 360);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setDeg((d) => (d - step + 360) % 360);
    }
  };

  // Circle point coordinates
  const px = CX + R * cosV;
  const py = CY - R * sinV;

  // Arc path for angle θ
  const arcR = 34;
  const arcEndX = CX + arcR * cosV;
  const arcEndY = CY - arcR * sinV;
  const largeArc = deg > 180 ? 1 : 0;
  const angleArc = deg > 0 && deg < 360 ? `M ${CX + arcR} ${CY} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}` : '';

  // Precomputed sin & cos paths from 0 to 2π
  const { sinPath, cosPath } = useMemo(() => {
    const sPts: string[] = [];
    const cPts: string[] = [];
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const th = f * Math.PI * 2;
      const x = GX0 + f * GW;
      sPts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(GY_MID - Math.sin(th) * GY_AMP).toFixed(1)}`);
      cPts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(GY_MID - Math.cos(th) * GY_AMP).toFixed(1)}`);
    }
    return { sinPath: sPts.join(' '), cosPath: cPts.join(' ') };
  }, []);

  const curGraphX = GX0 + (deg / 360) * GW;
  const curSinY = GY_MID - sinV * GY_AMP;
  const curCosY = GY_MID - cosV * GY_AMP;

  const angleDisplay =
    unit === 'deg'
      ? `${deg}°`
      : special
        ? `${special.rad} rad`
        : `${fmt(rad, 3)} rad`;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="التحكّم بالزاوية">
            <div className="space-y-4">
              <LabChoice
                label="وحدة قياس الزاوية"
                value={unit}
                onChange={setUnit}
                options={[
                  { id: 'deg', label: 'درجات (°)' },
                  { id: 'rad', label: 'راديان (rad)' },
                ]}
              />

              <LabSlider
                label="الزاوية θ"
                value={deg}
                min={0}
                max={360}
                step={1}
                unit="°"
                onChange={setDeg}
              />

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-muted-foreground">زوايا خاصة (قيم جذرية دقيقة)</div>
                <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                  {QUICK_ANGLES.map((a) => {
                    const sp = SPECIAL_ANGLES.find((s) => s.deg === a)!;
                    return (
                      <Button
                        key={a}
                        type="button"
                        size="sm"
                        variant={deg === a ? 'default' : 'outline'}
                        onClick={() => setDeg(a)}
                        className="h-8 px-1 font-mono text-xs"
                      >
                        {unit === 'deg' ? `${a}°` : sp.rad}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          </LabPanel>

          <LabPanel title="الإحداثيات والربع">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                <span className="text-muted-foreground">إحداثيات النقطة (cos θ, sin θ)</span>
                <code className="font-mono font-black text-primary" dir="ltr">
                  ({special ? special.cos : fmt(cosV, 3)}, {special ? special.sin : fmt(sinV, 3)})
                </code>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                <span className="text-muted-foreground">الربع</span>
                <span className="font-black text-foreground">{quadrant.name}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2">
                <span className="text-muted-foreground">إشارات النسب</span>
                <span className="font-mono text-[11px] font-bold text-muted-foreground">{quadrant.signs}</span>
              </div>
            </div>
          </LabPanel>

          <p className="text-xs leading-relaxed text-muted-foreground">
            اسحب النقطة على محيط الدائرة (تلتصق تلقائياً بالزوايا الخاصة مثل 30° و45° و60°)، أو انقر عليها واستخدم الأسهم.
          </p>
        </>
      }
      stage={
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full touch-none select-none"
          role="img"
          aria-label={`دائرة الوحدة ومنحنى الجيب وجيب التمام عند الزاوية ${angleDisplay}، sin تساوي ${fmt(sinV, 3)} وcos تساوي ${fmt(cosV, 3)}`}
        >
          {/* ── LEFT: Unit Circle ── */}
          <text x={CX} y={26} textAnchor="middle" className="fill-foreground text-[13px] font-black">
            دائرة الوحدة (r = 1)
          </text>

          {/* Axes */}
          <line x1={CX - R - 26} y1={CY} x2={CX + R + 26} y2={CY} className="stroke-border" strokeWidth={1.6} />
          <line x1={CX} y1={CY - R - 26} x2={CX} y2={CY + R + 26} className="stroke-border" strokeWidth={1.6} />
          <text x={CX + R + 18} y={CY - 8} className="fill-muted-foreground font-mono text-[11px]">1</text>
          <text x={CX - R - 24} y={CY - 8} className="fill-muted-foreground font-mono text-[11px]">−1</text>
          <text x={CX + 8} y={CY - R - 10} className="fill-muted-foreground font-mono text-[11px]">1</text>
          <text x={CX + 8} y={CY + R + 18} className="fill-muted-foreground font-mono text-[11px]">−1</text>

          {/* Unit Circle */}
          <circle cx={CX} cy={CY} r={R} fill="none" className="stroke-foreground/70" strokeWidth={2.2} />

          {/* Special angle tick marks */}
          {SPECIAL_ANGLES.filter((s) => s.deg < 360).map((sp) => {
            const a = (sp.deg * Math.PI) / 180;
            const x1 = CX + (R - 5) * Math.cos(a);
            const y1 = CY - (R - 5) * Math.sin(a);
            const x2 = CX + (R + 5) * Math.cos(a);
            const y2 = CY - (R + 5) * Math.sin(a);
            return <line key={sp.deg} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-muted-foreground" strokeWidth={1.2} opacity={0.6} />;
          })}

          {/* Angle arc */}
          {angleArc && <path d={angleArc} fill="none" className="stroke-gold" strokeWidth={2.5} />}

          {/* Right triangle legs: cos (horizontal) & sin (vertical) */}
          <line x1={CX} y1={CY} x2={px} y2={CY} className="stroke-primary" strokeWidth={3.2} />
          <line x1={px} y1={CY} x2={px} y2={py} className="stroke-destructive" strokeWidth={3.2} />

          {/* Radius line */}
          <line x1={CX} y1={CY} x2={px} y2={py} className="stroke-foreground" strokeWidth={2.5} />
          <circle cx={CX} cy={CY} r={3.5} className="fill-foreground" />

          {/* Angle label near center */}
          <text x={CX + 42} y={CY - 12} className="fill-gold font-mono text-[11px] font-black" direction="ltr">
            {angleDisplay}
          </text>

          {/* Draggable handle on circumference */}
          <g
            tabIndex={0}
            role="slider"
            aria-label={`نقطة على دائرة الوحدة عند الزاوية ${angleDisplay}، استخدم الأسهم لتغيير الزاوية`}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={deg}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            className="cursor-grab active:cursor-grabbing focus:outline-none"
          >
            <circle cx={px} cy={py} r={20} fill="transparent" />
            <circle cx={px} cy={py} r={dragging ? 10 : 8} className="fill-gold stroke-card" strokeWidth={2.8} />
          </g>

          {/* ── RIGHT: sin(θ) & cos(θ) Wave Graph 0..2π ── */}
          <text x={(GX0 + GX1) / 2} y={26} textAnchor="middle" className="fill-foreground text-[13px] font-black">
            منحنى sin θ و cos θ من 0 إلى 2π
          </text>

          {/* Graph grid & ticks */}
          <g className="stroke-border" strokeWidth={1}>
            {[
              { frac: 0, degLbl: '0°', radLbl: '0' },
              { frac: 0.25, degLbl: '90°', radLbl: 'π/2' },
              { frac: 0.5, degLbl: '180°', radLbl: 'π' },
              { frac: 0.75, degLbl: '270°', radLbl: '3π/2' },
              { frac: 1, degLbl: '360°', radLbl: '2π' },
            ].map((tk) => {
              const x = GX0 + tk.frac * GW;
              return (
                <g key={tk.degLbl}>
                  <line x1={x} y1={GY_MID - GY_AMP - 10} x2={x} y2={GY_MID + GY_AMP + 10} opacity={0.65} />
                  <text x={x} y={GY_MID + GY_AMP + 26} textAnchor="middle" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                    {unit === 'deg' ? tk.degLbl : tk.radLbl}
                  </text>
                </g>
              );
            })}
            {[-1, 1].map((v) => {
              const y = GY_MID - v * GY_AMP;
              return (
                <g key={v}>
                  <line x1={GX0} y1={y} x2={GX1} y2={y} opacity={0.65} />
                  <text x={GX0 - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground stroke-none font-mono text-[10px]">
                    {v}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Horizontal zero axis */}
          <line x1={GX0} y1={GY_MID} x2={GX1} y2={GY_MID} className="stroke-foreground" strokeWidth={1.6} />

          {/* sin & cos curves */}
          <path d={cosPath} fill="none" className="stroke-primary" strokeWidth={2.5} opacity={0.9} />
          <path d={sinPath} fill="none" className="stroke-destructive" strokeWidth={2.8} opacity={0.95} />

          {/* Current angle marker on curves */}
          <line
            x1={curGraphX}
            y1={GY_MID - GY_AMP - 10}
            x2={curGraphX}
            y2={GY_MID + GY_AMP + 10}
            className="stroke-gold"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
          <circle cx={curGraphX} cy={curCosY} r={5.5} className="fill-primary stroke-card" strokeWidth={2} />
          <circle cx={curGraphX} cy={curSinY} r={5.5} className="fill-destructive stroke-card" strokeWidth={2} />

          {/* Legend */}
          <text x={GX1} y={54} textAnchor="end" className="fill-destructive font-mono text-[11px] font-black">
            ― sin θ
          </text>
          <text x={GX1 - 62} y={54} textAnchor="end" className="fill-primary font-mono text-[11px] font-black">
            ― cos θ
          </text>
        </svg>
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الزاوية θ', value: angleDisplay },
              { label: 'sin θ (الجيب)', value: special ? `${special.sin} (${fmt(sinV, 3)})` : fmt(sinV, 4), tone: 'destructive' },
              { label: 'cos θ (جيب التمام)', value: special ? `${special.cos} (${fmt(cosV, 3)})` : fmt(cosV, 4), tone: 'primary' },
              {
                label: 'tan θ (الظل)',
                value: isTanUndef ? 'غير معرّف' : special ? `${special.tan} (${fmt(tanV, 2)})` : fmt(tanV, 4),
                tone: 'gold',
              },
            ]}
          />
          <LabLaw
            title="المتطابقات والعلاقات الأساسية"
            formulas={['sin²θ + cos²θ = 1', 'tan θ = sin θ / cos θ', 'rad = deg × (π / 180)', 'P(θ) = (cos θ, sin θ)']}
            note="الضلع الأزرق الأفقي يمثل cos θ، والضلع الأحمر العمودي يمثل sin θ؛ وتلتصق النقطة بالزوايا الخاصة لعرض قيمها الجذرية الدقيقة."
          />
        </>
      }
    />
  );
};

export default UnitCircleLab;
