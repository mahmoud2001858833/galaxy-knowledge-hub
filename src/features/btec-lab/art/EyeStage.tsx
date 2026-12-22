import React, { useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabSlider } from '@/features/science-lab/LabKit';
import { hslToHex } from './color';
import type {
  AnglePairTarget,
  CircleCentreTarget,
  ColorMatchAnswer,
  ColorMatchTarget,
  CopyShapeTarget,
  EyeGameId,
  GridDot,
  HueOrderTarget,
  LengthRatioTarget,
  MidpointTarget,
  NegativeSpaceAnswer,
  NegativeSpaceTarget,
  Point2D,
  ValueOrderTarget,
  VerticalLineTarget,
} from './eye-games';

export type AnyTarget =
  | ColorMatchTarget
  | AnglePairTarget
  | MidpointTarget
  | ValueOrderTarget
  | LengthRatioTarget
  | VerticalLineTarget
  | CircleCentreTarget
  | CopyShapeTarget
  | NegativeSpaceTarget
  | HueOrderTarget;

export type AnyAnswer =
  | ColorMatchAnswer
  | number
  | Point2D
  | string[]
  | GridDot[]
  | NegativeSpaceAnswer;

interface Props {
  gameId: EyeGameId;
  target: AnyTarget;
  answer: AnyAnswer;
  revealed: boolean;
  onChange: (next: AnyAnswer) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const swapIdx = (arr: string[], i: number, j: number): string[] => {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr;
  const copy = [...arr];
  const t = copy[i];
  copy[i] = copy[j];
  copy[j] = t;
  return copy;
};

/** Renders the interactive canvas/SVG + keyboard controls + post-submit comparison overlay for each of the 10 eye games. */
export const EyeStage: React.FC<Props> = ({ gameId, target, answer, revealed, onChange }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<boolean>(false);

  const svgPoint = (e: React.PointerEvent<SVGSVGElement>, vw: number, vh: number) => {
    const el = svgRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: clamp(((e.clientX - r.left) / r.width) * vw, 0, vw),
      y: clamp(((e.clientY - r.top) / r.height) * vh, 0, vh),
    };
  };

  /* 1. Color Match */
  if (gameId === 'colorMatch') {
    const t = target as ColorMatchTarget;
    const a = answer as ColorMatchAnswer;
    const guessHex = hslToHex(a.h, a.s, a.l);
    return (
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-muted-foreground">اللون الهدف</div>
            <div
              className="h-36 w-full rounded-2xl border border-border shadow-inner"
              style={{ backgroundColor: t.targetHex }}
              role="img"
              aria-label="اللون الهدف المطلوب مطابقته"
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-muted-foreground">اختيارك</div>
            <div
              className="relative h-36 w-full overflow-hidden rounded-2xl border border-border shadow-inner"
              style={{ backgroundColor: guessHex }}
              role="img"
              aria-label="اللون الذي اخترته"
            >
              {revealed && (
                <div
                  className="absolute inset-y-0 start-0 w-1/2 border-e-2 border-card"
                  style={{ backgroundColor: t.targetHex }}
                  title="اللون الهدف للمقارنة"
                />
              )}
            </div>
          </div>
        </div>
        {!revealed ? (
          <div className="space-y-3">
            <LabSlider label="الصبغة (Hue)" value={a.h} min={0} max={360} step={1} unit="°" onChange={(h) => onChange({ ...a, h })} />
            <LabSlider label="التشبع (Saturation)" value={Math.round(a.s * 100)} min={0} max={100} step={1} unit="%" onChange={(s) => onChange({ ...a, s: s / 100 })} />
            <LabSlider label="الإضاءة (Lightness)" value={Math.round(a.l * 100)} min={5} max={95} step={1} unit="%" onChange={(l) => onChange({ ...a, l: l / 100 })} />
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>الهدف: <strong className="font-mono text-foreground" dir="ltr">{t.targetHex}</strong></span>
            <span>اختيارك: <strong className="font-mono text-foreground" dir="ltr">{guessHex}</strong></span>
          </div>
        )}
      </div>
    );
  }

  /* 2. Angle Pair */
  if (gameId === 'anglePair') {
    const t = target as AnglePairTarget;
    const deg = answer as number;
    const r = 74;
    const ray = (cx: number, cy: number, aDeg: number) => {
      const rad = ((aDeg + t.baseRotation) * Math.PI) / 180;
      return { x: cx + Math.cos(rad) * r, y: cy - Math.sin(rad) * r };
    };
    const tBase = ray(110, 125, 0);
    const tArm = ray(110, 125, t.angleDeg);
    const uBase = ray(290, 125, 0);
    const uArm = ray(290, 125, deg);
    const uGhost = ray(290, 125, t.angleDeg);

    const updateAngleFromPointer = (e: React.PointerEvent<SVGSVGElement>) => {
      const pt = svgPoint(e, 400, 220);
      if (!pt) return;
      const raw = (Math.atan2(125 - pt.y, pt.x - 290) * 180) / Math.PI - t.baseRotation;
      const norm = ((raw % 360) + 360) % 360;
      const clamped = clamp(norm > 270 ? 0 : norm, 5, 175);
      onChange(Math.round(clamped));
    };

    return (
      <div className="space-y-3 p-3">
        <svg
          ref={svgRef}
          viewBox="0 0 400 220"
          role="img"
          aria-label={`مقارنة زاوية مرجعية بزاويتك الحالية ${deg} درجة`}
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (revealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = true;
            updateAngleFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (!revealed && dragRef.current) updateAngleFromPointer(e);
          }}
          onPointerUp={() => { dragRef.current = false; }}
          onPointerCancel={() => { dragRef.current = false; }}
          className="block h-auto w-full rounded-2xl bg-card"
        >
          <text x={110} y={24} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">الزاوية الهدف</text>
          <line x1={110} y1={125} x2={tBase.x} y2={tBase.y} className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
          <line x1={110} y1={125} x2={tArm.x} y2={tArm.y} style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={3} strokeLinecap="round" />
          <circle cx={110} cy={125} r={4} className="fill-foreground" />

          <line x1={200} y1={16} x2={200} y2={204} className="stroke-border" strokeDasharray="4 4" />

          <text x={290} y={24} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">زاويتك (اسحب أو استخدم المنزلق)</text>
          <line x1={290} y1={125} x2={uBase.x} y2={uBase.y} className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
          {revealed && (
            <line x1={290} y1={125} x2={uGhost.x} y2={uGhost.y} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={3} strokeDasharray="6 4" strokeLinecap="round" />
          )}
          <line x1={290} y1={125} x2={uArm.x} y2={uArm.y} className="stroke-primary" strokeWidth={3.2} strokeLinecap="round" />
          <circle cx={uArm.x} cy={uArm.y} r={7} className="fill-primary stroke-card" strokeWidth={2} />
          <circle cx={290} cy={125} r={4} className="fill-foreground" />
        </svg>
        {!revealed && (
          <LabSlider label="زاويتك" value={deg} min={5} max={175} step={1} unit="°" onChange={(v) => onChange(v)} />
        )}
      </div>
    );
  }

  /* 3. Midpoint */
  if (gameId === 'midpoint') {
    const t = target as MidpointTarget;
    const p = answer as Point2D;
    const moveTo = (e: React.PointerEvent<SVGSVGElement>) => {
      const pt = svgPoint(e, 400, 260);
      if (pt) onChange({ x: Number(pt.x.toFixed(1)), y: Number(pt.y.toFixed(1)) });
    };
    return (
      <div className="space-y-3 p-3">
        <svg
          ref={svgRef}
          viewBox="0 0 400 260"
          role="img"
          aria-label="تحديد منتصف القطعة المستقيمة"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (revealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = true;
            moveTo(e);
          }}
          onPointerMove={(e) => { if (!revealed && dragRef.current) moveTo(e); }}
          onPointerUp={() => { dragRef.current = false; }}
          onPointerCancel={() => { dragRef.current = false; }}
          className="block h-auto w-full cursor-crosshair rounded-2xl bg-card"
        >
          <line x1={t.ax} y1={t.ay} x2={t.bx} y2={t.by} className="stroke-foreground" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={t.ax} cy={t.ay} r={5} className="fill-foreground" />
          <circle cx={t.bx} cy={t.by} r={5} className="fill-foreground" />
          {revealed && (
            <>
              <line x1={p.x} y1={p.y} x2={t.midX} y2={t.midY} style={{ stroke: 'hsl(var(--warning))' }} strokeWidth={2} strokeDasharray="4 3" />
              <circle cx={t.midX} cy={t.midY} r={7} style={{ fill: 'hsl(var(--success))' }} />
            </>
          )}
          <circle cx={p.x} cy={p.y} r={7} className="fill-primary stroke-card" strokeWidth={2} />
        </svg>
        {!revealed && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">اضغط على القطعة أو حرّك النقطة بالأزرار:</span>
            <div className="flex items-center gap-1.5" dir="ltr">
              <Button type="button" size="sm" variant="outline" aria-label="يسار" onClick={() => onChange({ x: clamp(p.x - 5, 10, 390), y: p.y })}><ArrowLeft className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="أعلى" onClick={() => onChange({ x: p.x, y: clamp(p.y - 5, 10, 250) })}><ArrowUp className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="أسفل" onClick={() => onChange({ x: p.x, y: clamp(p.y + 5, 10, 250) })}><ArrowDown className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="يمين" onClick={() => onChange({ x: clamp(p.x + 5, 10, 390), y: p.y })}><ArrowRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* 4. Value Order & 10. Hue Order */
  if (gameId === 'valueOrder' || gameId === 'hueOrder') {
    const isHue = gameId === 'hueOrder';
    const order = answer as string[];
    const tiles = isHue ? (target as HueOrderTarget).tiles : (target as ValueOrderTarget).tiles;
    const correctIds = isHue ? (target as HueOrderTarget).correctIds : (target as ValueOrderTarget).correctIds;
    const byId = new Map<string, { id: string; hex: string }>(
      tiles.map((x) => [x.id, x] as const),
    );
    const anchors = isHue ? (target as HueOrderTarget) : null;

    return (
      <div className="space-y-4 p-4">
        <div className="text-xs font-bold text-muted-foreground">
          {isHue ? 'رتّب البلاطات بين الطرفين الثابتين:' : 'رتّب من الأغمق (اليسار) إلى الأفتح (اليمين):'}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2" dir="ltr">
          {anchors && (
            <div className="flex flex-col items-center gap-1">
              <div className="h-16 w-12 rounded-xl border-2 border-foreground shadow-sm" style={{ backgroundColor: anchors.startAnchor.hex }} />
              <span className="text-[10px] font-bold text-muted-foreground">ثابت</span>
            </div>
          )}
          {order.map((id, idx) => {
            const tile = byId.get(id);
            if (!tile) return null;
            const isExact = revealed && correctIds[idx] === id;
            return (
              <div key={id} className="flex flex-col items-center gap-1.5">
                <div
                  className="flex h-16 w-14 items-end justify-center rounded-xl border-2 p-1 shadow-sm"
                  style={{
                    backgroundColor: tile.hex,
                    borderColor: revealed
                      ? isExact
                        ? 'hsl(var(--success))'
                        : 'hsl(var(--destructive))'
                      : 'hsl(var(--border))',
                  }}
                />
                {!revealed && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`نقل البطاقة ${idx + 1} لليسار`}
                      onClick={() => onChange(swapIdx(order, idx, idx - 1))}
                      className="rounded-lg border border-border bg-card p-1 text-foreground disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === order.length - 1}
                      aria-label={`نقل البطاقة ${idx + 1} لليمين`}
                      onClick={() => onChange(swapIdx(order, idx, idx + 1))}
                      className="rounded-lg border border-border bg-card p-1 text-foreground disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {anchors && (
            <div className="flex flex-col items-center gap-1">
              <div className="h-16 w-12 rounded-xl border-2 border-foreground shadow-sm" style={{ backgroundColor: anchors.endAnchor.hex }} />
              <span className="text-[10px] font-bold text-muted-foreground">ثابت</span>
            </div>
          )}
        </div>

        {revealed && (
          <div className="space-y-1.5 border-t border-border pt-3">
            <div className="text-xs font-bold text-success">الترتيب الصحيح:</div>
            <div className="flex flex-wrap items-center justify-center gap-2" dir="ltr">
              {anchors && <div className="h-10 w-10 rounded-lg border border-foreground" style={{ backgroundColor: anchors.startAnchor.hex }} />}
              {correctIds.map((id) => {
                const tile = byId.get(id);
                return tile ? (
                  <div key={id} className="h-10 w-12 rounded-lg border border-border" style={{ backgroundColor: tile.hex }} />
                ) : null;
              })}
              {anchors && <div className="h-10 w-10 rounded-lg border border-foreground" style={{ backgroundColor: anchors.endAnchor.hex }} />}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* 5. Length Ratio */
  if (gameId === 'lengthRatio') {
    const t = target as LengthRatioTarget;
    const len = answer as number;
    const updateLen = (e: React.PointerEvent<SVGSVGElement>) => {
      const pt = svgPoint(e, 400, 190);
      if (pt) onChange(Math.round(clamp(pt.x - 36, 20, 340)));
    };
    return (
      <div className="space-y-3 p-3">
        <div className="rounded-xl bg-accent/40 px-3 py-2 text-center text-sm font-black text-accent-foreground">
          النسبة المطلوبة: {t.ratioLabel}
        </div>
        <svg
          ref={svgRef}
          viewBox="0 0 400 190"
          role="img"
          aria-label={`شريط مرجعي وشريط قابل للتعديل لمطابقة نسبة ${t.ratioLabel}`}
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (revealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = true;
            updateLen(e);
          }}
          onPointerMove={(e) => { if (!revealed && dragRef.current) updateLen(e); }}
          onPointerUp={() => { dragRef.current = false; }}
          onPointerCancel={() => { dragRef.current = false; }}
          className="block h-auto w-full rounded-2xl bg-card"
        >
          <text x={36} y={42} className="fill-muted-foreground text-[12px] font-bold">الشريط المرجعي</text>
          <rect x={36} y={52} width={t.refPx} height={24} rx={6} style={{ fill: 'hsl(var(--gold))' }} />

          <text x={36} y={114} className="fill-muted-foreground text-[12px] font-bold">شريطك (اسحب الطرف)</text>
          <rect x={36} y={124} width={len} height={24} rx={6} className="fill-primary" />
          <circle cx={36 + len} cy={136} r={8} className="fill-primary stroke-card" strokeWidth={2} />

          {revealed && (
            <rect
              x={36}
              y={120}
              width={t.targetPx}
              height={32}
              rx={6}
              fill="none"
              style={{ stroke: 'hsl(var(--success))' }}
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
        </svg>
        {!revealed && (
          <LabSlider label="طول شريطك" value={len} min={20} max={340} step={2} unit="px" onChange={(v) => onChange(v)} />
        )}
      </div>
    );
  }

  /* 6. Vertical Line */
  if (gameId === 'verticalLine') {
    const t = target as VerticalLineTarget;
    const deg = answer as number;
    const updateTilt = (e: React.PointerEvent<SVGSVGElement>) => {
      const pt = svgPoint(e, 400, 240);
      if (!pt) return;
      const rad = Math.atan2(pt.x - 200, 120 - pt.y);
      onChange(Number(clamp((rad * 180) / Math.PI, -25, 25).toFixed(1)));
    };
    return (
      <div className="space-y-3 p-3">
        <svg
          ref={svgRef}
          viewBox="0 0 400 240"
          role="img"
          aria-label="تعديل خط مائل ليصبح عموديا تماما"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (revealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = true;
            updateTilt(e);
          }}
          onPointerMove={(e) => { if (!revealed && dragRef.current) updateTilt(e); }}
          onPointerUp={() => { dragRef.current = false; }}
          onPointerCancel={() => { dragRef.current = false; }}
          className="block h-auto w-full rounded-2xl bg-card"
        >
          {/* Tilted background distractors on levels 2-3 */}
          {t.distractorTiltDeg !== 0 && (
            <g transform={`rotate(${t.distractorTiltDeg} 200 120)`} opacity={0.25}>
              {[-120, -60, 60, 120].map((dx) => (
                <line key={dx} x1={200 + dx} y1={-20} x2={200 + dx} y2={260} className="stroke-muted-foreground" strokeWidth={2} />
              ))}
            </g>
          )}
          {revealed && (
            <line x1={200} y1={24} x2={200} y2={216} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={3} strokeDasharray="6 4" />
          )}
          <g transform={`rotate(${deg} 200 120)`}>
            <line x1={200} y1={28} x2={200} y2={212} className="stroke-primary" strokeWidth={4} strokeLinecap="round" />
            <circle cx={200} cy={28} r={7} className="fill-primary stroke-card" strokeWidth={2} />
          </g>
          <circle cx={200} cy={120} r={4} className="fill-foreground" />
        </svg>
        {!revealed && (
          <LabSlider label="زاوية الميل" value={deg} min={-25} max={25} step={0.5} unit="°" onChange={(v) => onChange(v)} />
        )}
      </div>
    );
  }

  /* 7. Circle Centre */
  if (gameId === 'circleCentre') {
    const t = target as CircleCentreTarget;
    const p = answer as Point2D;
    const moveTo = (e: React.PointerEvent<SVGSVGElement>) => {
      const pt = svgPoint(e, 400, 260);
      if (pt) onChange({ x: Number(pt.x.toFixed(1)), y: Number(pt.y.toFixed(1)) });
    };
    return (
      <div className="space-y-3 p-3">
        <svg
          ref={svgRef}
          viewBox="0 0 400 260"
          role="img"
          aria-label="تحديد المركز الهندسي للدائرة"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (revealed) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = true;
            moveTo(e);
          }}
          onPointerMove={(e) => { if (!revealed && dragRef.current) moveTo(e); }}
          onPointerUp={() => { dragRef.current = false; }}
          onPointerCancel={() => { dragRef.current = false; }}
          className="block h-auto w-full cursor-crosshair rounded-2xl bg-card"
        >
          <circle cx={t.cx} cy={t.cy} r={t.r} fill="none" className="stroke-foreground" strokeWidth={3} />
          {revealed && (
            <>
              <line x1={t.cx - 12} y1={t.cy} x2={t.cx + 12} y2={t.cy} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={2} />
              <line x1={t.cx} y1={t.cy - 12} x2={t.cx} y2={t.cy + 12} style={{ stroke: 'hsl(var(--success))' }} strokeWidth={2} />
              <circle cx={t.cx} cy={t.cy} r={5} style={{ fill: 'hsl(var(--success))' }} />
            </>
          )}
          <circle cx={p.x} cy={p.y} r={6} className="fill-primary stroke-card" strokeWidth={2} />
        </svg>
        {!revealed && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">اضغط داخل الدائرة أو حرّك النقطة بالأزرار:</span>
            <div className="flex items-center gap-1.5" dir="ltr">
              <Button type="button" size="sm" variant="outline" aria-label="يسار" onClick={() => onChange({ x: clamp(p.x - 4, 10, 390), y: p.y })}><ArrowLeft className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="أعلى" onClick={() => onChange({ x: p.x, y: clamp(p.y - 4, 10, 250) })}><ArrowUp className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="أسفل" onClick={() => onChange({ x: p.x, y: clamp(p.y + 4, 10, 250) })}><ArrowDown className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant="outline" aria-label="يمين" onClick={() => onChange({ x: clamp(p.x + 4, 10, 390), y: p.y })}><ArrowRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* 8. Copy Shape */
  if (gameId === 'copyShape') {
    const t = target as CopyShapeTarget;
    const placed = answer as GridDot[];
    const hasDot = (list: readonly GridDot[], col: number, row: number) =>
      list.some((d) => d.col === col && d.row === row);

    const toggleDot = (col: number, row: number) => {
      if (revealed) return;
      if (hasDot(placed, col, row)) {
        onChange(placed.filter((d) => !(d.col === col && d.row === row)));
      } else if (placed.length < t.dots.length + 2) {
        onChange([...placed, { col, row }]);
      }
    };

    const polyPoints = (dots: readonly GridDot[], size: number) =>
      dots.map((d) => `${((d.col + 0.5) / size) * 160},${((d.row + 0.5) / size) * 160}`).join(' ');

    return (
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-center text-xs font-bold text-muted-foreground">
              الشكل المرجعي ({t.dots.length} نقاط)
            </div>
            <svg viewBox="0 0 160 160" className="mx-auto aspect-square w-full max-w-[220px] rounded-2xl border border-border bg-card" role="img" aria-label="الشبكة المرجعية للنسخ">
              {Array.from({ length: t.gridSize }, (_, row) =>
                Array.from({ length: t.gridSize }, (_, col) => (
                  <circle
                    key={`${col}-${row}`}
                    cx={((col + 0.5) / t.gridSize) * 160}
                    cy={((row + 0.5) / t.gridSize) * 160}
                    r={2.5}
                    className="fill-muted-foreground/40"
                  />
                )),
              )}
              <polygon points={polyPoints(t.dots, t.gridSize)} fill="none" style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={2} />
              {t.dots.map((d, i) => (
                <circle key={i} cx={((d.col + 0.5) / t.gridSize) * 160} cy={((d.row + 0.5) / t.gridSize) * 160} r={6} style={{ fill: 'hsl(var(--gold))' }} />
              ))}
            </svg>
          </div>

          <div className="space-y-1.5">
            <div className="text-center text-xs font-bold text-muted-foreground">
              شبكتك ({placed.length} / {t.dots.length} نقاط)
            </div>
            <div
              className="mx-auto grid aspect-square w-full max-w-[220px] gap-1 rounded-2xl border border-border bg-card p-2"
              style={{ gridTemplateColumns: `repeat(${t.gridSize}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: t.gridSize * t.gridSize }, (_, idx) => {
                const row = Math.floor(idx / t.gridSize);
                const col = idx % t.gridSize;
                const isPlaced = hasDot(placed, col, row);
                const isTarget = hasDot(t.dots, col, row);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={revealed}
                    aria-label={`عمود ${col + 1} صف ${row + 1}${isPlaced ? ' محدد' : ''}`}
                    onClick={() => toggleDot(col, row)}
                    className="relative flex items-center justify-center rounded-md border border-border/50 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {revealed && isTarget && (
                      <span
                        className="absolute h-4 w-4 rounded-full border-2"
                        style={{ borderColor: 'hsl(var(--success))' }}
                        aria-hidden
                      />
                    )}
                    <span
                      className={
                        isPlaced
                          ? 'h-3 w-3 rounded-full bg-primary'
                          : 'h-1.5 w-1.5 rounded-full bg-muted-foreground/30'
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 9. Negative Space */
  const t = target as NegativeSpaceTarget;
  const a = answer as NegativeSpaceAnswer;
  const blockW = 48;
  const refLeftX = 32;
  const refTopY = 55;
  const userLeftX = 224;
  const userTopY = 55;

  return (
    <div className="space-y-3 p-3">
      <svg
        ref={svgRef}
        viewBox="0 0 420 220"
        role="img"
        aria-label="مطابقة شكل الفضاء السلبي بين الكتلتين"
        className="block h-auto w-full rounded-2xl bg-card"
      >
        <text x={105} y={24} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">الفراغ الهدف</text>
        <rect x={refLeftX} y={refTopY} width={blockW} height={t.blockH} rx={4} className="fill-foreground" />
        <rect x={refLeftX + blockW + t.gapW} y={refTopY + t.offsetY} width={blockW} height={t.blockH} rx={4} className="fill-foreground" />

        <line x1={210} y1={16} x2={210} y2={204} className="stroke-border" strokeDasharray="4 4" />

        <text x={315} y={24} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">تعديلك</text>
        <rect x={userLeftX} y={userTopY} width={blockW} height={t.blockH} rx={4} className="fill-primary" />
        {revealed && (
          <rect
            x={userLeftX + blockW + t.gapW}
            y={userTopY + t.offsetY}
            width={blockW}
            height={t.blockH}
            rx={4}
            fill="none"
            style={{ stroke: 'hsl(var(--success))' }}
            strokeWidth={3}
            strokeDasharray="6 4"
          />
        )}
        <rect x={userLeftX + blockW + a.gapW} y={userTopY + a.offsetY} width={blockW} height={t.blockH} rx={4} className="fill-primary" />
      </svg>
      {!revealed && (
        <div className="space-y-3">
          <LabSlider label="عرض الفراغ الأوسط" value={a.gapW} min={12} max={118} step={1} unit="px" onChange={(gapW) => onChange({ ...a, gapW })} />
          {t.level > 1 && (
            <LabSlider label="الإزاحة الرأسية" value={a.offsetY} min={-52} max={52} step={1} unit="px" onChange={(offsetY) => onChange({ ...a, offsetY })} />
          )}
        </div>
      )}
    </div>
  );
};
