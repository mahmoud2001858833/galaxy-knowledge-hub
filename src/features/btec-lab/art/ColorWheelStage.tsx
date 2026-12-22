import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Eye, AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import {
  HARMONIES,
  colorName,
  contrast,
  contrastVerdict,
  hexToRgb,
  readableOn,
  rgbToHex,
  simulateCvd,
  wrapHue,
  type Harmony,
} from './color';
import {
  formatColorCodes,
  isWarmAngle,
  tintsTonesShades,
  wheelColorAt,
  type WheelMode,
  type WheelSwatch,
} from './color-wheel';

type CvdMode = 'none' | 'protan' | 'deutan' | 'tritan';
type ExampleKind = 'poster' | 'room' | 'logo';

const CVD_OPTIONS = [
  { id: 'none', label: 'رؤية طبيعية' },
  { id: 'protan', label: 'عمى الأحمر (Protanopia)' },
  { id: 'deutan', label: 'عمى الأخضر (Deuteranopia)' },
  { id: 'tritan', label: 'عمى الأزرق (Tritanopia)' },
] as const;

const EXAMPLE_OPTIONS = [
  { id: 'poster', label: 'ملصق' },
  { id: 'room', label: 'غرفة' },
  { id: 'logo', label: 'شعار' },
] as const;

const WHEEL_SEGMENTS = 72;
const WHEEL_CX = 160;
const WHEEL_CY = 160;
const WHEEL_R_OUTER = 124;
const WHEEL_R_INNER = 64;
const WHEEL_R_HANDLE = 94;

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function wedgePath(cx: number, cy: number, rIn: number, rOut: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, rOut, a0);
  const [x1, y1] = polar(cx, cy, rOut, a1);
  const [x2, y2] = polar(cx, cy, rIn, a1);
  const [x3, y3] = polar(cx, cy, rIn, a0);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rOut} ${rOut} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${rIn} ${rIn} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`;
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const span = ((a1 - a0) + 360) % 360;
  const largeArc = span > 180 ? 1 : 0;
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function applyCvd(hex: string, mode: CvdMode): string {
  if (mode === 'none') return hex;
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return rgbToHex(simulateCvd(rgb, mode));
}

interface WheelStageProps {
  angle: number;
  saturation: number;
  lightness: number;
  harmony: Harmony;
  mode: WheelMode;
  swatches: WheelSwatch[];
  ratios: [number, number, number];
  roleOffset: number;
  onAngleChange: (next: number) => void;
  onRatiosChange: (next: [number, number, number]) => void;
  onRotateRoles: () => void;
}

export const ColorWheelStage: React.FC<WheelStageProps> = ({
  angle,
  saturation,
  lightness,
  harmony,
  mode,
  swatches,
  ratios,
  roleOffset,
  onAngleChange,
  onRatiosChange,
  onRotateRoles,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [cvd, setCvd] = useState<CvdMode>('none');
  const [example, setExample] = useState<ExampleKind>('poster');
  const [selectedSwatchHex, setSelectedSwatchHex] = useState<string | null>(null);
  const [fgIdx, setFgIdx] = useState(0);
  const [bgIdx, setBgIdx] = useState(1);

  const safeFgIdx = fgIdx < swatches.length ? fgIdx : 0;
  const safeBgIdx = bgIdx < swatches.length ? bgIdx : Math.min(1, swatches.length - 1);

  const segments = useMemo(() => {
    const step = 360 / WHEEL_SEGMENTS;
    return Array.from({ length: WHEEL_SEGMENTS }, (_, i) => {
      const a0 = i * step;
      const a1 = (i + 1) * step + 0.5;
      const mid = a0 + step / 2;
      const hex = applyCvd(wheelColorAt(mid, saturation, lightness, mode), cvd);
      return { id: i, d: wedgePath(WHEEL_CX, WHEEL_CY, WHEEL_R_INNER, WHEEL_R_OUTER, a0, a1), hex };
    });
  }, [saturation, lightness, mode, cvd]);

  const warmSpan = mode === 'ryb' ? [330, 150] : mode === 'oklch' ? [345, 125] : [330, 90];
  const coolSpan = [warmSpan[1], warmSpan[0]];

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 320 - WHEEL_CX;
    const y = ((clientY - rect.top) / rect.height) * 320 - WHEEL_CY;
    const deg = wrapHue((Math.atan2(y, x) * 180) / Math.PI + 90);
    onAngleChange(Math.round(deg));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 15 : 5;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onAngleChange(wrapHue(angle + step));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onAngleChange(wrapHue(angle - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onAngleChange(0);
    }
  };

  const displaySwatches = useMemo(
    () => swatches.map((s) => ({ ...s, viewHex: applyCvd(s.hex, cvd) })),
    [swatches, cvd],
  );

  // Assign 60 / 30 / 10 roles from the palette (with safe fallbacks for 2-colour complementary)
  const roleColors = useMemo(() => {
    const list = displaySwatches.map((s) => s.viewHex);
    const base = list[roleOffset % list.length] ?? '#3b82f6';
    const second = list[(roleOffset + 1) % list.length] ?? tintsTonesShades(base).tints[2];
    const third =
      list.length >= 3
        ? list[(roleOffset + 2) % list.length]
        : tintsTonesShades(base).shades[2];
    return {
      c60: base,
      c30: second,
      c10: third,
    };
  }, [displaySwatches, roleOffset]);

  const activeHex = selectedSwatchHex && swatches.some((s) => s.hex === selectedSwatchHex)
    ? selectedSwatchHex
    : swatches[0]?.hex ?? '#3b82f6';

  const strip = useMemo(() => tintsTonesShades(activeHex), [activeHex]);
  const activeCodes = useMemo(() => formatColorCodes(activeHex), [activeHex]);
  const activeName = useMemo(() => colorName(hexToRgb(activeHex) ?? [128, 128, 128]), [activeHex]);

  // Contrast checker between two selected swatches
  const fgSwatch = displaySwatches[safeFgIdx] ?? displaySwatches[0];
  const bgSwatch = displaySwatches[safeBgIdx] ?? displaySwatches[0];
  const contrastRatio = useMemo(() => {
    const a = hexToRgb(fgSwatch?.viewHex ?? '#000000') ?? [0, 0, 0];
    const b = hexToRgb(bgSwatch?.viewHex ?? '#ffffff') ?? [255, 255, 255];
    return contrast(a, b);
  }, [fgSwatch, bgSwatch]);
  const verdict = contrastVerdict(contrastRatio);

  const handlePrimaryRatio = (nextPrimary: number) => {
    const p = Math.min(80, Math.max(40, Math.round(nextPrimary)));
    const rem = 100 - p;
    const sec = Math.min(rem - 5, Math.max(5, Math.round(rem * 0.72)));
    const acc = 100 - p - sec;
    onRatiosChange([p, sec, acc]);
  };

  const handleSecondaryRatio = (nextSec: number) => {
    const maxSec = 100 - ratios[0] - 5;
    const s = Math.min(maxSec, Math.max(5, Math.round(nextSec)));
    onRatiosChange([ratios[0], s, 100 - ratios[0] - s]);
  };

  const polygonPoints =
    harmony !== 'mono' && displaySwatches.length > 1
      ? displaySwatches
          .map((s) => {
            const [x, y] = polar(WHEEL_CX, WHEEL_CY, WHEEL_R_HANDLE, s.angle);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Top interactive wheel + swatch readouts */}
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="flex flex-col items-center">
          <svg
            ref={svgRef}
            viewBox="0 0 320 320"
            role="img"
            tabIndex={0}
            aria-label={`عجلة الألوان بزاوية ${angle} درجة وتناسق ${HARMONIES[harmony].name}. اسحب المؤشر أو استعمل الأسهم لتغيير اللون الأساسي.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            className="h-auto w-full max-w-[290px] cursor-grab select-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            style={{ touchAction: 'none' }}
          >
            {/* Warm and cool outer arcs */}
            <path
              d={arcPath(WHEEL_CX, WHEEL_CY, 138, warmSpan[0], warmSpan[1])}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              style={{ stroke: 'hsl(var(--warning))' }}
            />
            <path
              d={arcPath(WHEEL_CX, WHEEL_CY, 138, coolSpan[0], coolSpan[1])}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              style={{ stroke: 'hsl(var(--primary))' }}
            />
            <text x={WHEEL_CX} y={14} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
              دافئ (Warm)
            </text>
            <text x={WHEEL_CX} y={313} textAnchor="middle" className="fill-muted-foreground text-[10px] font-bold">
              بارد (Cool)
            </text>

            {/* Colour wheel ring */}
            {segments.map((seg) => (
              <path key={seg.id} d={seg.d} style={{ fill: seg.hex }} />
            ))}

            {/* Inner disc showing base colour */}
            <circle
              cx={WHEEL_CX}
              cy={WHEEL_CY}
              r={WHEEL_R_INNER - 6}
              style={{ fill: displaySwatches[0]?.viewHex }}
              className="stroke-border"
              strokeWidth={2}
            />
            <text
              x={WHEEL_CX}
              y={WHEEL_CY - 4}
              textAnchor="middle"
              style={{ fill: readableOn(hexToRgb(displaySwatches[0]?.viewHex ?? '#000000') ?? [0, 0, 0]) }}
              className="text-[12px] font-black"
            >
              {displaySwatches[0]?.name}
            </text>
            <text
              x={WHEEL_CX}
              y={WHEEL_CY + 14}
              textAnchor="middle"
              style={{ fill: readableOn(hexToRgb(displaySwatches[0]?.viewHex ?? '#000000') ?? [0, 0, 0]) }}
              className="text-[11px] font-bold"
            >
              <tspan className="font-mono" direction="ltr">{angle}°</tspan>
              {' · '}
              {isWarmAngle(angle, mode) ? 'دافئ' : 'بارد'}
            </text>

            {/* Connecting harmony geometry */}
            {polygonPoints && (
              <polygon
                points={polygonPoints}
                fill="none"
                className="stroke-foreground/75"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            )}

            {/* Handles */}
            {displaySwatches.map((s, idx) => {
              const rPos = harmony === 'mono' ? WHEEL_R_INNER + 14 + idx * 14 : WHEEL_R_HANDLE;
              const [hx, hy] = polar(WHEEL_CX, WHEEL_CY, rPos, s.angle);
              const isPrimary = idx === 0 || (harmony === 'mono' && idx === 1);
              return (
                <g key={`${s.role}-${idx}`}>
                  <circle
                    cx={hx}
                    cy={hy}
                    r={isPrimary ? 12 : 9}
                    style={{ fill: s.viewHex }}
                    className="stroke-card"
                    strokeWidth={isPrimary ? 3.5 : 2.5}
                  />
                  <circle
                    cx={hx}
                    cy={hy}
                    r={isPrimary ? 14 : 11}
                    fill="none"
                    className="stroke-foreground/80"
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}
          </svg>
          <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
            اسحب الدائرة أو استعمل الأسهم (Shift للقفز 15°)
          </p>
        </div>

        {/* Swatch cards & active codes */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-foreground">
              ألوان التناسق ({HARMONIES[harmony].name} — <span dir="ltr">{HARMONIES[harmony].en}</span>)
            </div>
            <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-bold text-muted-foreground">
              {displaySwatches.length === 2 ? 'لونان' : `${displaySwatches.length} ألوان`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {displaySwatches.map((s, idx) => {
              const selected = s.hex === activeHex;
              const fg = readableOn(hexToRgb(s.viewHex) ?? [128, 128, 128]);
              return (
                <button
                  key={`${s.hex}-${idx}`}
                  type="button"
                  onClick={() => setSelectedSwatchHex(s.hex)}
                  className={`flex flex-col justify-between rounded-2xl border p-2.5 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected ? 'border-primary ring-2 ring-primary/40' : 'border-border'
                  }`}
                  style={{ backgroundColor: s.viewHex, color: fg }}
                >
                  <span className="text-[10px] font-bold opacity-85">{s.role}</span>
                  <div className="mt-4">
                    <div className="text-xs font-black">{s.name}</div>
                    <div className="font-mono text-[11px] font-bold opacity-90" dir="ltr">
                      {s.hex.toUpperCase()}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected swatch codes */}
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-foreground">القيم الرقمية للون المحدد ({activeName}):</span>
              <span className="text-[11px] text-muted-foreground">انقر على أي لون لتحديث الشريط أدناه</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-xs" dir="ltr">
              <span className="rounded-lg bg-muted px-2 py-1 font-bold text-foreground">{activeCodes.hex}</span>
              <span className="rounded-lg bg-muted px-2 py-1 text-muted-foreground">{activeCodes.hsl}</span>
              <span className="rounded-lg bg-muted px-2 py-1 text-muted-foreground">{activeCodes.oklch}</span>
            </div>
          </div>

          {/* Tints / Tones / Shades strip */}
          <div className="space-y-2 rounded-2xl border border-border bg-card p-3">
            <div className="text-xs font-black text-foreground">
              التفتيح والتكسير والتعتيم (<span dir="ltr">Tints · Tones · Shades</span>)
            </div>
            {[
              { label: 'تفتيح (+ أبيض)', list: strip.tints },
              { label: 'تكسير (+ رمادي)', list: strip.tones },
              { label: 'تعتيم (+ أسود)', list: strip.shades },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-[95px_1fr] items-center gap-2">
                <span className="text-[11px] font-bold text-muted-foreground">{row.label}</span>
                <div className="grid grid-cols-5 gap-1">
                  {row.list.map((hex, i) => {
                    const shown = applyCvd(hex, cvd);
                    return (
                      <div
                        key={`${row.label}-${i}`}
                        className="flex h-7 items-end justify-center rounded-lg border border-border/50 pb-0.5 font-mono text-[9px] font-bold"
                        style={{
                          backgroundColor: shown,
                          color: readableOn(hexToRgb(shown) ?? [128, 128, 128]),
                        }}
                        dir="ltr"
                        title={hex.toUpperCase()}
                      >
                        {hex.slice(1, 5).toUpperCase()}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live 60-30-10 SVG Examples */}
      <LabPanel title="معاينة حية للوحة بقاعدة التوزيع (60-30-10)">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="اختر نموذج المعاينة"
              value={example}
              onChange={(v) => setExample(v as ExampleKind)}
              options={EXAMPLE_OPTIONS}
            />
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onRatiosChange([60, 30, 10])}
              >
                60-30-10
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onRatiosChange([70, 20, 10])}
              >
                70-20-10
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onRotateRoles}
                className="gap-1.5"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                بدّل أدوار الألوان
              </Button>
            </div>
          </div>

          {/* Proportion bar */}
          <div
            className="flex h-6 w-full overflow-hidden rounded-xl border border-border"
            role="img"
            aria-label={`نسب توزيع الألوان: سائد ${ratios[0]}%، ثانوي ${ratios[1]}%، إبراز ${ratios[2]}%`}
          >
            {[
              { pct: ratios[0], hex: roleColors.c60, label: 'سائد' },
              { pct: ratios[1], hex: roleColors.c30, label: 'ثانوي' },
              { pct: ratios[2], hex: roleColors.c10, label: 'إبراز' },
            ].map((part) => (
              <div
                key={part.label}
                style={{
                  width: `${part.pct}%`,
                  backgroundColor: part.hex,
                  color: readableOn(hexToRgb(part.hex) ?? [128, 128, 128]),
                }}
                className="flex items-center justify-center text-[11px] font-black transition-all"
              >
                {part.pct >= 12 ? `${part.label} ${part.pct}%` : `${part.pct}%`}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="space-y-3">
              <LabSlider
                label="اللون السائد (Dominant)"
                value={ratios[0]}
                min={40}
                max={80}
                unit="%"
                onChange={handlePrimaryRatio}
              />
              <LabSlider
                label="اللون الثانوي (Secondary)"
                value={ratios[1]}
                min={5}
                max={Math.max(5, 100 - ratios[0] - 5)}
                unit="%"
                onChange={handleSecondaryRatio}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                لون الإبراز (Accent) يأخذ النسبة المتبقية ({ratios[2]}%) لجذب العين نحو العنصر الأهم مثل العنوان أو الزر.
              </p>
            </div>

            {/* SVG Live Scene */}
            <div className="overflow-hidden rounded-2xl border border-border bg-background p-2">
              {example === 'poster' && (
                <svg
                  viewBox="0 0 420 230"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="معاينة ملصق فني يطبق ألوان اللوحة المختارة ونسبها"
                >
                  <rect x={0} y={0} width={420} height={230} rx={12} style={{ fill: roleColors.c60 }} />
                  <rect
                    x={20}
                    y={20}
                    width={Math.max(90, Math.round(380 * (ratios[1] / 65)))}
                    height={190}
                    rx={14}
                    style={{ fill: roleColors.c30 }}
                    opacity={0.94}
                  />
                  <circle
                    cx={330}
                    cy={115}
                    r={Math.max(24, Math.min(68, ratios[2] * 2.4))}
                    style={{ fill: roleColors.c10 }}
                  />
                  <rect
                    x={36}
                    y={44}
                    width={110}
                    height={12}
                    rx={6}
                    style={{ fill: roleColors.c10 }}
                  />
                  <text
                    x={36}
                    y={104}
                    style={{ fill: readableOn(hexToRgb(roleColors.c30) ?? [0, 0, 0]) }}
                    className="text-[22px] font-black"
                  >
                    معرض الفنون
                  </text>
                  <text
                    x={36}
                    y={132}
                    style={{ fill: readableOn(hexToRgb(roleColors.c30) ?? [0, 0, 0]) }}
                    className="text-[12px] font-bold"
                    opacity={0.85}
                  >
                    عمان · تصميم بصري معاصر
                  </text>
                  <rect x={36} y={162} width={96} height={28} rx={14} style={{ fill: roleColors.c10 }} />
                  <text
                    x={84}
                    y={180}
                    textAnchor="middle"
                    style={{ fill: readableOn(hexToRgb(roleColors.c10) ?? [0, 0, 0]) }}
                    className="text-[11px] font-black"
                  >
                    احجز تذكرتك
                  </text>
                </svg>
              )}

              {example === 'room' && (
                <svg
                  viewBox="0 0 420 230"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="معاينة تصميم داخلي لغرفة يطبق ألوان اللوحة المختارة"
                >
                  {/* Wall (60%) */}
                  <rect x={0} y={0} width={420} height={158} style={{ fill: roleColors.c60 }} />
                  {/* Floor */}
                  <rect x={0} y={158} width={420} height={72} style={{ fill: tintsTonesShades(roleColors.c60).shades[2] }} />
                  {/* Rug (30% family) */}
                  <ellipse cx={210} cy={196} rx={138} ry={22} style={{ fill: roleColors.c30 }} opacity={0.85} />
                  {/* Framed artwork on wall */}
                  <rect x={165} y={24} width={90} height={58} rx={4} style={{ fill: roleColors.c30 }} className="stroke-foreground/40" strokeWidth={2} />
                  <circle cx={210} cy={53} r={16} style={{ fill: roleColors.c10 }} />
                  {/* Sofa (30%) */}
                  <rect x={95} y={114} width={230} height={54} rx={14} style={{ fill: roleColors.c30 }} />
                  <rect x={85} y={132} width={22} height={42} rx={8} style={{ fill: roleColors.c30 }} />
                  <rect x={313} y={132} width={22} height={42} rx={8} style={{ fill: roleColors.c30 }} />
                  {/* Accent pillows & lamp (10%) */}
                  <rect x={120} y={124} width={34} height={26} rx={7} style={{ fill: roleColors.c10 }} />
                  <rect x={266} y={124} width={34} height={26} rx={7} style={{ fill: roleColors.c10 }} />
                  <line x1={368} y1={174} x2={368} y2={88} className="stroke-foreground/60" strokeWidth={3} />
                  <path d="M 348 88 L 388 88 L 378 58 L 358 58 Z" style={{ fill: roleColors.c10 }} />
                </svg>
              )}

              {example === 'logo' && (
                <svg
                  viewBox="0 0 420 230"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="معاينة شعار وهوية بصرية تطبق ألوان اللوحة المختارة"
                >
                  <rect x={0} y={0} width={420} height={230} rx={12} style={{ fill: roleColors.c60 }} />
                  <g transform="translate(210, 96)">
                    <polygon points="0,-58 50,-29 50,29 0,58 -50,29 -50,-29" style={{ fill: roleColors.c30 }} />
                    <polygon points="0,-34 29,-17 29,17 0,34 -29,17 -29,-17" style={{ fill: roleColors.c60 }} />
                    <circle cx={0} cy={0} r={Math.max(11, Math.min(24, ratios[2] + 6))} style={{ fill: roleColors.c10 }} />
                  </g>
                  <text
                    x={210}
                    y={184}
                    textAnchor="middle"
                    style={{ fill: readableOn(hexToRgb(roleColors.c60) ?? [0, 0, 0]) }}
                    className="text-[19px] font-black"
                  >
                    استوديو مدار
                  </text>
                  <text
                    x={210}
                    y={204}
                    textAnchor="middle"
                    direction="ltr"
                    style={{ fill: readableOn(hexToRgb(roleColors.c60) ?? [0, 0, 0]) }}
                    className="font-mono text-[10px] font-bold"
                    opacity={0.8}
                  >
                    MADAR VISUAL STUDIO
                  </text>
                </svg>
              )}
            </div>
          </div>
        </div>
      </LabPanel>

      {/* Contrast checker + Colour-blind preview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LabPanel title="فاحص التباين اللوني (WCAG Contrast)">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1.5 text-[11px] font-bold text-muted-foreground">لون النص</div>
                <div className="flex flex-wrap gap-1.5">
                  {displaySwatches.map((s, i) => (
                    <button
                      key={`fg-${i}`}
                      type="button"
                      onClick={() => setFgIdx(i)}
                      aria-label={`لون النص ${s.name}`}
                      aria-pressed={safeFgIdx === i}
                      className={`h-8 w-8 rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        safeFgIdx === i ? 'border-foreground ring-2 ring-primary' : 'border-border'
                      }`}
                      style={{ backgroundColor: s.viewHex }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-[11px] font-bold text-muted-foreground">لون الخلفية</div>
                <div className="flex flex-wrap gap-1.5">
                  {displaySwatches.map((s, i) => (
                    <button
                      key={`bg-${i}`}
                      type="button"
                      onClick={() => setBgIdx(i)}
                      aria-label={`لون الخلفية ${s.name}`}
                      aria-pressed={safeBgIdx === i}
                      className={`h-8 w-8 rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        safeBgIdx === i ? 'border-foreground ring-2 ring-primary' : 'border-border'
                      }`}
                      style={{ backgroundColor: s.viewHex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl border border-border p-4 transition"
              style={{
                backgroundColor: bgSwatch?.viewHex,
                color: fgSwatch?.viewHex,
              }}
            >
              <div className="text-lg font-black">عنوان تجريبي بحجم كبير</div>
              <p className="mt-1 text-xs leading-relaxed">
                هذا نص عادي لفحص سهولة القراءة بين اللونين المختارين في تصميمك.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs">
              <span className="font-mono text-sm font-black text-foreground" dir="ltr">
                {contrastRatio.toFixed(2)} : 1
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  verdict.ok ? 'text-success' : verdict.large ? 'text-warning' : 'text-destructive'
                }`}
              >
                {verdict.ok ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : verdict.large ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {verdict.text}
              </span>
            </div>
          </div>
        </LabPanel>

        <LabPanel title="محاكاة قصور رؤية الألوان (Colour-Blind Preview)">
          <div className="space-y-3">
            <LabChoice
              label="اختر نوع المحاكاة البصرية"
              value={cvd}
              onChange={(v) => setCvd(v as CvdMode)}
              options={CVD_OPTIONS}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              <Eye className="me-1 inline h-3.5 w-3.5 text-primary" />
              تتيح لك هذه المحاكاة اختبار ما إذا كانت ألوان لوحتك تبقى مميزة لبعضها دون الاعتماد على الصبغة وحدها. غيّر السطوع إذا بدت درجتان متشابهتين.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {swatches.map((s, i) => {
                const sim = applyCvd(s.hex, cvd);
                return (
                  <div key={`cvd-${i}`} className="flex overflow-hidden rounded-xl border border-border">
                    <div className="flex-1 p-2 text-center" style={{ backgroundColor: s.hex }}>
                      <span
                        className="text-[10px] font-bold"
                        style={{ color: readableOn(s.rgb) }}
                      >
                        الأصل
                      </span>
                    </div>
                    <div className="flex-1 p-2 text-center" style={{ backgroundColor: sim }}>
                      <span
                        className="text-[10px] font-bold"
                        style={{ color: readableOn(hexToRgb(sim) ?? [128, 128, 128]) }}
                      >
                        المحاكاة
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </LabPanel>
      </div>
    </div>
  );
};
