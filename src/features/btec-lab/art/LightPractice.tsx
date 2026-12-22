import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, Eraser, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, token } from '@/features/science-lab/LabKit';
import { canvasToPng, downloadSvg, svgToPng } from '../shared/download';
import {
  VALUE_BRUSHES,
  compareSphereValues,
  generateHatchingPrimitives,
  renderScene,
  type HatchStyle,
  type LightParams,
} from './light-render';

type SubMode = 'paint' | 'hatch';

const CANVAS_SIZE = 280;
const HATCH_STYLES: { id: HatchStyle; label: string; en: string; desc: string }[] = [
  { id: 'hatching', label: 'تهشير', en: 'Hatching', desc: 'خطوط متوازية تزداد كثافتها وتقاربها في مناطق الظل.' },
  { id: 'cross', label: 'تهشير متقاطع', en: 'Cross-hatching', desc: 'طبقات متقاطعة من الخطوط تمنح عمقا وتدرجا غنيا في الظلال.' },
  { id: 'stipple', label: 'تنقيط', en: 'Stippling', desc: 'نقاط متقاربة في الظل ومتباعدة في الضوء لإنشاء ملمس دقيق.' },
  { id: 'gradient', label: 'تدرج ناعم', en: 'Gradation', desc: 'انتقال ناعم ومتدرج بين الدرجات من اللمعة حتى قلب الظل.' },
];

interface Props {
  light: LightParams;
}

export const LightPractice: React.FC<Props> = ({ light }) => {
  const [subMode, setSubMode] = useState<SubMode>('paint');

  // Painting practice state
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const refCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<[number, number] | null>(null);

  const [brushIdx, setBrushIdx] = useState(3);
  const [brushSize, setBrushSize] = useState(24);
  const [showRef, setShowRef] = useState(true);
  const [comparison, setComparison] = useState<ReturnType<typeof compareSphereValues> | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  // Hatching SVG generator state
  const hatchSvgRef = useRef<SVGSVGElement | null>(null);
  const [hatchStyle, setHatchStyle] = useState<HatchStyle>('cross');
  const [hatchDensity, setHatchDensity] = useState(1.1);
  const [hatchAngle, setHatchAngle] = useState(-35);
  const [hatchAzimuth, setHatchAzimuth] = useState(light.azimuth);

  // Initialize paint canvas with neutral mid-paper tone + outline
  const clearCanvas = () => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = VALUE_BRUSHES[0].swatch;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    setComparison(null);
  };

  useEffect(() => {
    if (subMode === 'paint') {
      clearCanvas();
    }
  }, [subMode]);

  // Render reference sphere thumbnail
  useEffect(() => {
    if (subMode !== 'paint' || !showRef) return;
    const canvas = refCanvasRef.current;
    if (!canvas) return;
    const size = 140;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const px = renderScene(size, size, { shape: 'sphere', light, monochrome: true, valueSteps: 5 });
    ctx.putImageData(new ImageData(px, size, size), 0, 0);
  }, [subMode, showRef, light]);

  const paintDot = (x: number, y: number, from?: [number, number] | null) => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const brush = VALUE_BRUSHES[brushIdx];
    ctx.save();
    // Clip inside sphere circle so student stays cleanly inside the sphere outline
    ctx.beginPath();
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE * 0.42, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = brush.swatch;
    ctx.fillStyle = brush.swatch;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.globalAlpha = 0.72;
    if (from) {
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    ];
  };

  const handleCompare = () => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
    const vals = new Float32Array(CANVAS_SIZE * CANVAS_SIZE);
    for (let i = 0; i < vals.length; i++) {
      vals[i] = img[i * 4] / 255;
    }
    setComparison(compareSphereValues(vals, CANVAS_SIZE, CANVAS_SIZE, light));
  };

  // Keyboard accessible quick-shade stamp helper (paints one of 5 regions with active brush)
  const stampRegion = (dx: number, dy: number) => {
    paintDot(CANVAS_SIZE / 2 + dx, CANVAS_SIZE / 2 + dy);
  };

  const hatchLight = useMemo<LightParams>(
    () => ({ ...light, azimuth: hatchAzimuth }),
    [light, hatchAzimuth],
  );

  const hatchPrimitives = useMemo(
    () =>
      generateHatchingPrimitives({
        style: hatchStyle,
        light: hatchLight,
        density: hatchDensity,
        angleDeg: hatchAngle,
        cx: 220,
        cy: 180,
        radius: 118,
      }),
    [hatchStyle, hatchLight, hatchDensity, hatchAngle],
  );

  const exportPaint = async () => {
    if (!paintCanvasRef.current) return;
    try {
      await canvasToPng(paintCanvasRef.current, 'sphere-shading-practice.png');
      setExportMsg('تم تنزيل تمرين تظليل الكرة بصيغة PNG.');
    } catch {
      setExportMsg('تعذّر تنزيل الصورة.');
    }
  };

  const exportHatchSvg = () => {
    if (!hatchSvgRef.current) return;
    downloadSvg(hatchSvgRef.current, `shading-${hatchStyle}.svg`);
    setExportMsg('تم تنزيل نموذج التظليل بصيغة SVG.');
  };

  const exportHatchPng = async () => {
    if (!hatchSvgRef.current) return;
    try {
      await svgToPng(hatchSvgRef.current, `shading-${hatchStyle}.png`, 1400, token('--card'));
      setExportMsg('تم تنزيل نموذج التظليل بصيغة PNG.');
    } catch {
      setExportMsg('تعذّر تنزيل PNG.');
    }
  };

  const styleMeta = HATCH_STYLES.find((s) => s.id === hatchStyle)!;

  return (
    <div className="space-y-4">
      <LabChoice
        label="اختر نوع التدريب على التظليل"
        value={subMode}
        onChange={setSubMode}
        options={[
          { id: 'paint', label: 'ظلّل الكرة بيدك' },
          { id: 'hatch', label: 'تقنيات التهشير والتنقيط' },
        ]}
      />

      {subMode === 'paint' && (
        <LabLayout
          controls={
            <>
              <LabPanel title="فرشاة سلّم القيم (5 درجات)">
                <div className="space-y-3">
                  <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="اختر درجة القيمة الضوئية للفرشاة">
                    {VALUE_BRUSHES.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        role="radio"
                        aria-checked={brushIdx === idx}
                        aria-label={b.label}
                        onClick={() => setBrushIdx(idx)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          brushIdx === idx ? 'border-primary bg-primary/10 text-foreground' : 'border-border bg-card text-muted-foreground'
                        }`}
                      >
                        <span
                          className="h-6 w-full rounded-lg border border-border"
                          style={{ backgroundColor: b.swatch }}
                          aria-hidden
                        />
                        <span>{idx + 1}</span>
                      </button>
                    ))}
                  </div>
                  <div className="text-xs font-bold text-foreground">الدرجة المختارة: {VALUE_BRUSHES[brushIdx].label}</div>
                  <LabSlider
                    label="حجم الفرشاة"
                    value={brushSize}
                    min={8}
                    max={52}
                    step={2}
                    unit="بكسل"
                    onChange={setBrushSize}
                  />

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-muted-foreground">تطبيق سريع باللوحة (بديل لوحة المفاتيح):</div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button type="button" size="sm" variant="outline" onClick={() => stampRegion(-45, -45)}>أعلى يسار</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => stampRegion(45, -45)}>أعلى يمين</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => stampRegion(0, 0)}>المركز</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => stampRegion(-45, 45)}>أسفل يسار</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => stampRegion(45, 45)}>أسفل يمين</Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="button" onClick={handleCompare} className="gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      قارن بالمرجع
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={clearCanvas} className="gap-1.5">
                      <Eraser className="h-3.5 w-3.5" />
                      امسح اللوحة
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowRef((s) => !s)}>
                      {showRef ? 'أخفِ المرجع' : 'أظهر المرجع'}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={exportPaint} className="gap-1.5">
                      <Download className="h-3.5 w-3.5" />
                      PNG
                    </Button>
                  </div>
                </div>
              </LabPanel>

              {comparison && (
                <LabPanel title="تحليل المقارنة البصرية">
                  <div className="space-y-2 text-xs leading-relaxed" role="status" aria-live="polite">
                    <div className="text-sm font-black text-primary">
                      نسبة التقارب مع المرجع: <span className="font-mono" dir="ltr">{comparison.similarityPct}%</span>
                    </div>
                    <p className="text-foreground">{comparison.summary}</p>
                    <p className="text-[11px] text-muted-foreground">
                      هذا القياس أداة مقارنة بصرية للتدرّب فقط، وليس تقييما أو درجة رسمية.
                    </p>
                  </div>
                </LabPanel>
              )}
              {exportMsg && (
                <p className="text-xs font-bold text-success" role="status" aria-live="polite">
                  {exportMsg}
                </p>
              )}
            </>
          }
          stage={
            <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-start sm:justify-center">
              <div className="space-y-2 text-center">
                <div className="text-xs font-black text-foreground">لوحة التظليل (ارسم داخل الكرة)</div>
                <div className="relative inline-block overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                  <canvas
                    ref={paintCanvasRef}
                    width={CANVAS_SIZE}
                    height={CANVAS_SIZE}
                    role="img"
                    aria-label="لوحة تدريب تظليل الكرة بالفرشاة على سلّم من 5 درجات"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drawingRef.current = true;
                      const pt = getCanvasPoint(e);
                      lastPtRef.current = pt;
                      paintDot(pt[0], pt[1]);
                    }}
                    onPointerMove={(e) => {
                      if (!drawingRef.current) return;
                      const pt = getCanvasPoint(e);
                      paintDot(pt[0], pt[1], lastPtRef.current);
                      lastPtRef.current = pt;
                    }}
                    onPointerUp={() => {
                      drawingRef.current = false;
                      lastPtRef.current = null;
                    }}
                    onPointerCancel={() => {
                      drawingRef.current = false;
                      lastPtRef.current = null;
                    }}
                    className="block h-[260px] w-[260px] cursor-crosshair touch-none sm:h-[280px] sm:w-[280px]"
                  />
                  {/* Crisp sphere outline overlay */}
                  <svg
                    viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden
                  >
                    <circle
                      cx={CANVAS_SIZE / 2}
                      cy={CANVAS_SIZE / 2}
                      r={CANVAS_SIZE * 0.42}
                      fill="none"
                      className="stroke-foreground/60"
                      strokeWidth={1.6}
                    />
                  </svg>
                </div>
              </div>

              {showRef && (
                <div className="space-y-2 text-center">
                  <div className="text-xs font-black text-muted-foreground">المرجع (5 درجات)</div>
                  <canvas
                    ref={refCanvasRef}
                    width={140}
                    height={140}
                    role="img"
                    aria-label="صورة مرجعية للكرة المظللة بسلّم من 5 درجات"
                    className="mx-auto block h-[140px] w-[140px] rounded-2xl border border-border"
                  />
                  <div className="text-[11px] text-muted-foreground">
                    اتجاه الضوء: <span className="font-mono" dir="ltr">{light.azimuth}°</span>
                  </div>
                </div>
              )}
            </div>
          }
          footer={
            comparison ? (
              <LabReadouts
                items={[
                  { label: 'التقارب البصري', value: `${comparison.similarityPct}%`, tone: comparison.similarityPct >= 75 ? 'success' : 'warning' },
                  { label: 'فرق الجانب المضاء', value: `${comparison.lightZoneDiff >= 0 ? '+' : ''}${Math.round(comparison.lightZoneDiff * 100)}%` },
                  { label: 'فرق جانب الظل', value: `${comparison.shadowZoneDiff >= 0 ? '+' : ''}${Math.round(comparison.shadowZoneDiff * 100)}%`, tone: 'gold' },
                  { label: 'درجات الفرشاة', value: '5', tone: 'primary' },
                ]}
              />
            ) : undefined
          }
        />
      )}

      {subMode === 'hatch' && (
        <LabLayout
          controls={
            <LabPanel title="مولّد تقنيات التظليل بالخط">
              <div className="space-y-3.5">
                <LabChoice
                  label="اختر تقنية التظليل"
                  value={hatchStyle}
                  onChange={setHatchStyle}
                  options={HATCH_STYLES.map((s) => ({ id: s.id, label: s.label }))}
                />
                <div className="rounded-2xl border border-border bg-accent/40 p-3 text-xs leading-relaxed">
                  <div className="mb-1 flex items-center justify-between font-black text-foreground">
                    <span>{styleMeta.label}</span>
                    <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {styleMeta.en}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{styleMeta.desc}</p>
                </div>

                <LabSlider
                  label="كثافة الخطوط / النقاط"
                  value={Math.round(hatchDensity * 100)}
                  min={55}
                  max={175}
                  step={10}
                  unit="%"
                  onChange={(v) => setHatchDensity(v / 100)}
                />
                {hatchStyle !== 'stipple' && (
                  <LabSlider
                    label="زاوية التهشير"
                    value={hatchAngle}
                    min={-80}
                    max={80}
                    step={5}
                    unit="°"
                    onChange={setHatchAngle}
                  />
                )}
                <LabSlider
                  label="اتجاه الضوء"
                  value={hatchAzimuth}
                  min={-135}
                  max={135}
                  step={5}
                  unit="°"
                  onChange={setHatchAzimuth}
                />

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button type="button" size="sm" onClick={exportHatchSvg} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    تنزيل SVG
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={exportHatchPng} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    تنزيل PNG
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setHatchDensity(1.1);
                      setHatchAngle(-35);
                      setHatchAzimuth(-45);
                    }}
                    className="gap-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    افتراضي
                  </Button>
                </div>
                {exportMsg && (
                  <p className="text-xs font-bold text-success" role="status" aria-live="polite">
                    {exportMsg}
                  </p>
                )}
              </div>
            </LabPanel>
          }
          stage={
            <svg
              ref={hatchSvgRef}
              viewBox="0 0 600 360"
              role="img"
              aria-label={`نموذج تظليل بتقنية ${styleMeta.label} على كرة وشريط درجات قيم ضوئية`}
              className="block h-auto w-full bg-card"
            >
              {/* Soft cast shadow ellipse */}
              <ellipse
                cx={220 - Math.sin((hatchAzimuth * Math.PI) / 180) * 65}
                cy={304}
                rx={105}
                ry={18}
                className="fill-foreground"
                opacity={0.14}
              />

              {/* Sphere base circle */}
              <circle cx={220} cy={180} r={118} className="fill-card stroke-foreground" strokeWidth={1.8} />

              {/* Generated hatching / stippling / gradation strokes */}
              {hatchStyle === 'gradient' && (
                <>
                  <defs>
                    <radialGradient
                      id="grad-sphere-shade"
                      cx={`${50 + Math.sin((hatchAzimuth * Math.PI) / 180) * 28}%`}
                      cy="32%"
                      r="72%"
                    >
                      <stop offset="0%" stopColor="hsl(var(--card))" stopOpacity="0" />
                      <stop offset="55%" stopColor="hsl(var(--foreground))" stopOpacity="0.22" />
                      <stop offset="85%" stopColor="hsl(var(--foreground))" stopOpacity="0.62" />
                      <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity="0.45" />
                    </radialGradient>
                  </defs>
                  <circle cx={220} cy={180} r={117} fill="url(#grad-sphere-shade)" />
                </>
              )}

              <g className="stroke-foreground fill-foreground" strokeLinecap="round">
                {hatchPrimitives.map((p, i) =>
                  p.kind === 'dot' ? (
                    <circle key={i} cx={p.x1} cy={p.y1} r={p.r ?? 1} stroke="none" opacity={p.opacity} />
                  ) : (
                    <line
                      key={i}
                      x1={p.x1}
                      y1={p.y1}
                      x2={p.x2}
                      y2={p.y2}
                      strokeWidth={hatchStyle === 'gradient' ? 1.5 : 1.1}
                      opacity={hatchStyle === 'gradient' ? p.opacity * 0.35 : p.opacity}
                    />
                  ),
                )}
              </g>

              {/* 5-step value density bar beside the sphere */}
              <g transform="translate(410, 56)">
                <text x={70} y={-10} textAnchor="middle" className="fill-foreground text-[12px] font-black">
                  كثافة الخط حسب القيمة
                </text>
                {[0.1, 0.3, 0.52, 0.74, 0.92].map((dark, idx) => {
                  const y = idx * 48;
                  const lineCount = Math.round(dark * 14 * hatchDensity);
                  return (
                    <g key={idx} transform={`translate(0, ${y})`}>
                      <rect x={0} y={0} width={140} height={40} rx={8} className="fill-card stroke-border" strokeWidth={1.2} />
                      {hatchStyle === 'stipple'
                        ? Array.from({ length: Math.max(2, lineCount * 3) }, (_, d) => (
                            <circle
                              key={d}
                              cx={8 + ((d * 29) % 124)}
                              cy={7 + ((d * 17) % 26)}
                              r={1.1}
                              className="fill-foreground"
                              opacity={0.35 + dark * 0.6}
                            />
                          ))
                        : Array.from({ length: Math.max(1, lineCount) }, (_, l) => {
                            const lx = 8 + (l / Math.max(1, lineCount)) * 124;
                            return (
                              <g key={l} className="stroke-foreground" opacity={0.3 + dark * 0.65}>
                                <line x1={lx} y1={4} x2={Math.min(134, lx + 12)} y2={36} strokeWidth={1.1} />
                                {hatchStyle === 'cross' && dark > 0.4 && (
                                  <line x1={lx + 10} y1={4} x2={Math.max(6, lx - 6)} y2={36} strokeWidth={1.0} />
                                )}
                              </g>
                            );
                          })}
                      <text x={-10} y={24} textAnchor="end" className="fill-muted-foreground text-[11px] font-bold">
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          }
          footer={
            <LabLaw
              title="التحكم بالقيمة الضوئية بالخطوط"
              formulas={['Closer lines / More crossings / More dots  ⇒  Darker value']}
              note="في الرسم بالحبر أو قلم الرصاص لا نحتاج دائما لطمس الورقة؛ تقريب المسافة بين الخطوط أو تقاطعها يصنع تدرجا واضحا ونظيفا."
            />
          }
        />
      )}
    </div>
  );
};
