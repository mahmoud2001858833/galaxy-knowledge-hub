import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Download, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabSlider, fmt, token } from '@/features/science-lab/LabKit';
import { svgToPng } from '../shared/download';
import type { DescriptiveStats, FrequencyItem, LinearRegressionResult, OutlierResult } from './statistics';
import { histogram } from './statistics';

const W = 680;
const H = 310;
const PAD = { top: 26, right: 24, bottom: 50, left: 56 };

interface HistogramCardProps {
  colName: string;
  values: number[];
}

export const HistogramChart: React.FC<HistogramCardProps> = ({ colName, values }) => {
  const defaultBins = Math.max(4, Math.min(10, Math.ceil(Math.log2(Math.max(2, values.length)) + 1)));
  const [bins, setBins] = useState(defaultBins);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const data = useMemo(() => histogram(values, bins), [values, bins]);
  const maxCount = Math.max(1, ...data.map((d) => d.count));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const yPos = (c: number) => PAD.top + plotH - (c / maxCount) * plotH;
  const yTicks = Array.from({ length: 5 }, (_, i) => Math.round((maxCount * i) / 4));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-xs">
          <LabSlider label="عدد الفئات (Bins)" value={bins} min={3} max={15} step={1} onChange={setBins} />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => svgRef.current && void svgToPng(svgRef.current, `histogram-${colName}.png`, 1400, token('--card'))}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> تنزيل PNG
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`مدرج تكراري للعمود ${colName} مقسم إلى ${data.length} فئات`}
        >
          {yTicks.map((t, i) => (
            <g key={i}>
              <line x1={PAD.left} x2={W - PAD.right} y1={yPos(t)} y2={yPos(t)} className="stroke-border" strokeDasharray={i === 0 ? undefined : '4 4'} />
              <text x={PAD.left - 8} y={yPos(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]" direction="ltr">{t}</text>
            </g>
          ))}
          <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="stroke-foreground/60" strokeWidth={1.5} />
          <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={H - PAD.bottom} className="stroke-foreground/40" />

          {data.map((bin, i) => {
            const bw = plotW / data.length;
            const x = PAD.left + i * bw + 2;
            const w = Math.max(4, bw - 4);
            const y = yPos(bin.count);
            const h = Math.max(0, H - PAD.bottom - y);
            return (
              <g key={i}>
                <rect x={x} y={y} width={w} height={h} rx={4} style={{ fill: 'hsl(var(--chart-1))' }} opacity={0.88}>
                  <title>{`${bin.label}: ${bin.count} (${fmt(bin.percent, 1)}%)`}</title>
                </rect>
                {bin.count > 0 && (
                  <text x={x + w / 2} y={Math.max(PAD.top + 10, y - 5)} textAnchor="middle" className="fill-foreground text-[11px] font-bold" direction="ltr">
                    {bin.count}
                  </text>
                )}
                <text x={x + w / 2} y={H - PAD.bottom + 18} textAnchor="middle" className="fill-muted-foreground text-[10px]" direction="ltr">
                  {fmt(bin.start, 1)}
                </text>
              </g>
            );
          })}
          <text x={W - PAD.right} y={H - PAD.bottom + 18} textAnchor="end" className="fill-muted-foreground text-[10px]" direction="ltr">
            {data.length > 0 ? fmt(data[data.length - 1].end, 1) : ''}
          </text>
          <text x={W / 2} y={H - 8} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
            {colName}
          </text>
        </svg>
      </div>
    </div>
  );
};

interface BoxPlotCardProps {
  colName: string;
  stats: DescriptiveStats;
  outlierInfo: OutlierResult;
  values: number[];
}

export const BoxPlotChart: React.FC<BoxPlotCardProps> = ({ colName, stats, outlierInfo, values }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const BH = 220;
  const plotW = W - PAD.left - PAD.right;

  const nonOutliers = values.filter((v) => v >= outlierInfo.lowerFence - 1e-12 && v <= outlierInfo.upperFence + 1e-12);
  const whiskerLo = nonOutliers.length ? Math.min(...nonOutliers) : stats.min;
  const whiskerHi = nonOutliers.length ? Math.max(...nonOutliers) : stats.max;
  const minVal = stats.min;
  const maxVal = stats.max;
  const span = maxVal - minVal || 1;
  const xPos = (v: number) => PAD.left + ((v - minVal) / span) * plotW;
  const cy = 92;
  const boxH = 54;
  const ticks = Array.from({ length: 6 }, (_, i) => minVal + (span * i) / 5);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground">
          المدى الربيعي <code dir="ltr" className="font-mono font-bold text-foreground">IQR = {fmt(stats.iqr)}</code> · القيم الشاذة:{' '}
          <strong className={outlierInfo.values.length > 0 ? 'text-destructive' : 'text-success'}>
            {outlierInfo.values.length === 0 ? 'لا توجد' : outlierInfo.values.map((v) => fmt(v)).join('، ')}
          </strong>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => svgRef.current && void svgToPng(svgRef.current, `boxplot-${colName}.png`, 1400, token('--card'))}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> تنزيل PNG
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${BH}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`مخطط الصندوق للعمود ${colName}: الربيع الأول ${fmt(stats.q1)} والوسيط ${fmt(stats.median)} والربيع الثالث ${fmt(stats.q3)}`}
        >
          {/* Axis */}
          <line x1={PAD.left} x2={W - PAD.right} y1={164} y2={164} className="stroke-foreground/50" strokeWidth={1.5} />
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={xPos(t)} x2={xPos(t)} y1={160} y2={168} className="stroke-foreground/50" />
              <text x={xPos(t)} y={184} textAnchor="middle" className="fill-muted-foreground text-[11px]" direction="ltr">{fmt(t, 1)}</text>
            </g>
          ))}

          {/* Whiskers */}
          <line x1={xPos(whiskerLo)} x2={xPos(stats.q1)} y1={cy} y2={cy} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-1))' }} />
          <line x1={xPos(stats.q3)} x2={xPos(whiskerHi)} y1={cy} y2={cy} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-1))' }} />
          <line x1={xPos(whiskerLo)} x2={xPos(whiskerLo)} y1={cy - 18} y2={cy + 18} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-1))' }} />
          <line x1={xPos(whiskerHi)} x2={xPos(whiskerHi)} y1={cy - 18} y2={cy + 18} strokeWidth={2.5} style={{ stroke: 'hsl(var(--chart-1))' }} />

          {/* Box Q1..Q3 */}
          <rect
            x={xPos(stats.q1)}
            y={cy - boxH / 2}
            width={Math.max(3, xPos(stats.q3) - xPos(stats.q1))}
            height={boxH}
            rx={6}
            style={{ fill: 'hsl(var(--chart-1) / 0.22)', stroke: 'hsl(var(--chart-1))' }}
            strokeWidth={2.5}
          />
          {/* Median line */}
          <line
            x1={xPos(stats.median)}
            x2={xPos(stats.median)}
            y1={cy - boxH / 2}
            y2={cy + boxH / 2}
            strokeWidth={3.5}
            style={{ stroke: 'hsl(var(--gold))' }}
          />
          {/* Mean diamond */}
          <circle cx={xPos(stats.mean)} cy={cy} r={5} style={{ fill: 'hsl(var(--chart-2))' }} className="stroke-card" strokeWidth={1.5}>
            <title>{`المتوسط: ${fmt(stats.mean)}`}</title>
          </circle>

          {/* Outliers */}
          {outlierInfo.values.map((v, idx) => (
            <circle key={idx} cx={xPos(v)} cy={cy} r={6} style={{ fill: 'hsl(var(--destructive))' }} className="stroke-card" strokeWidth={2}>
              <title>{`قيمة شاذة: ${fmt(v)}`}</title>
            </circle>
          ))}

          {/* Labels */}
          <text x={xPos(stats.q1)} y={cy - boxH / 2 - 10} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold" direction="ltr">Q1={fmt(stats.q1, 1)}</text>
          <text x={xPos(stats.median)} y={cy + boxH / 2 + 18} textAnchor="middle" className="fill-foreground text-[11px] font-black" direction="ltr">Med={fmt(stats.median, 1)}</text>
          <text x={xPos(stats.q3)} y={cy - boxH / 2 - 10} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold" direction="ltr">Q3={fmt(stats.q3, 1)}</text>
          <text x={W / 2} y={BH - 6} textAnchor="middle" className="fill-foreground text-[12px] font-bold">{colName}</text>
        </svg>
      </div>
    </div>
  );
};

interface ScatterCardProps {
  xName: string;
  yName: string;
  xs: number[];
  ys: number[];
  reg: LinearRegressionResult;
}

export const ScatterRegressionChart: React.FC<ScatterCardProps> = ({ xName, yName, xs, ys, reg }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [predictInput, setPredictInput] = useState<string>(() => (Number.isFinite(reg.xMin) ? String(+((reg.xMin + reg.xMax) / 2).toFixed(1)) : ''));

  const pts = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    const n = Math.min(xs.length, ys.length);
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(xs[i]) && Number.isFinite(ys[i])) out.push({ x: xs[i], y: ys[i] });
    }
    return out;
  }, [xs, ys]);

  const xMin = pts.length ? Math.min(...pts.map((p) => p.x)) : 0;
  const xMax = pts.length ? Math.max(...pts.map((p) => p.x)) : 10;
  const yMin = pts.length ? Math.min(...pts.map((p) => p.y)) : 0;
  const yMax = pts.length ? Math.max(...pts.map((p) => p.y)) : 10;
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;
  const xLo = xMin - xSpan * 0.08;
  const xHi = xMax + xSpan * 0.08;
  const yLo = yMin - ySpan * 0.1;
  const yHi = yMax + ySpan * 0.1;

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const X = (v: number) => PAD.left + ((v - xLo) / (xHi - xLo)) * plotW;
  const Y = (v: number) => PAD.top + plotH - ((v - yLo) / (yHi - yLo)) * plotH;

  const xTicks = Array.from({ length: 5 }, (_, i) => xLo + ((xHi - xLo) * i) / 4);
  const yTicks = Array.from({ length: 5 }, (_, i) => yLo + ((yHi - yLo) * i) / 4);

  const predX = Number(predictInput);
  const hasPred = predictInput.trim() !== '' && Number.isFinite(predX) && Number.isFinite(reg.slope);
  const predY = hasPred ? reg.predict(predX) : NaN;
  const outOfRange = hasPred && (predX < reg.xMin || predX > reg.xMax);

  const rStrength = !Number.isFinite(reg.r)
    ? 'غير محدد'
    : Math.abs(reg.r) >= 0.75
      ? 'قوي'
      : Math.abs(reg.r) >= 0.4
        ? 'متوسط'
        : 'ضعيف';
  const rDir = !Number.isFinite(reg.r) ? '' : reg.r > 0.05 ? 'طردي (موجب)' : reg.r < -0.05 ? 'عكسي (سالب)' : 'شبه معدوم';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-xl border border-border bg-muted/60 px-2.5 py-1 font-mono font-bold text-foreground" dir="ltr">
            y = {fmt(reg.slope, 3)}x {reg.intercept >= 0 ? '+' : '−'} {fmt(Math.abs(reg.intercept), 3)}
          </span>
          <span className="rounded-xl border border-border bg-muted/60 px-2.5 py-1 font-mono font-bold text-primary" dir="ltr">
            r = {fmt(reg.r, 3)} · R² = {fmt(reg.r2, 3)}
          </span>
          <span className="font-bold text-muted-foreground">ارتباط {rStrength} {rDir}</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => svgRef.current && void svgToPng(svgRef.current, `scatter-${xName}-${yName}.png`, 1400, token('--card'))}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> تنزيل PNG
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`مخطط انتشار بين ${xName} و${yName} مع خط الانحدار الخطي، معامل الارتباط ${fmt(reg.r, 2)}`}
        >
          {yTicks.map((t, i) => (
            <g key={`y-${i}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={Y(t)} y2={Y(t)} className="stroke-border" strokeDasharray="4 4" />
              <text x={PAD.left - 8} y={Y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]" direction="ltr">{fmt(t, 1)}</text>
            </g>
          ))}
          {xTicks.map((t, i) => (
            <g key={`x-${i}`}>
              <line x1={X(t)} x2={X(t)} y1={PAD.top} y2={H - PAD.bottom} className="stroke-border" strokeDasharray="4 4" />
              <text x={X(t)} y={H - PAD.bottom + 18} textAnchor="middle" className="fill-muted-foreground text-[11px]" direction="ltr">{fmt(t, 1)}</text>
            </g>
          ))}
          <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="stroke-foreground/60" strokeWidth={1.5} />
          <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={H - PAD.bottom} className="stroke-foreground/60" strokeWidth={1.5} />

          {Number.isFinite(reg.slope) && (
            <line
              x1={X(xMin)}
              y1={Y(reg.predict(xMin))}
              x2={X(xMax)}
              y2={Y(reg.predict(xMax))}
              strokeWidth={3}
              style={{ stroke: 'hsl(var(--gold))' }}
            />
          )}

          {pts.map((p, i) => (
            <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={5} style={{ fill: 'hsl(var(--chart-1))' }} className="stroke-card" strokeWidth={1.5}>
              <title>{`(${fmt(p.x)}, ${fmt(p.y)})`}</title>
            </circle>
          ))}

          {hasPred && !outOfRange && Number.isFinite(predY) && (
            <circle cx={X(predX)} cy={Y(predY)} r={7} style={{ fill: 'hsl(var(--destructive))' }} className="stroke-card" strokeWidth={2}>
              <title>{`التنبؤ: (${fmt(predX)}, ${fmt(predY)})`}</title>
            </circle>
          )}

          <text x={W / 2} y={H - 8} textAnchor="middle" className="fill-foreground text-[12px] font-bold">{xName}</text>
          <text x={16} y={H / 2} textAnchor="middle" transform={`rotate(-90 16 ${H / 2})`} className="fill-foreground text-[12px] font-bold">{yName}</text>
        </svg>
      </div>

      {/* Regression Prediction */}
      <div className="grid gap-4 md:grid-cols-2">
        <LabPanel title="التنبؤ من خط الانحدار (Prediction)">
          <div className="space-y-2.5">
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <label htmlFor="reg-predict-x" className="block text-xs font-bold text-foreground">
                  أدخل قيمة «{xName}» للتنبؤ بقيمة «{yName}»
                </label>
                <input
                  id="reg-predict-x"
                  type="number"
                  step="any"
                  dir="ltr"
                  value={predictInput}
                  onChange={(e) => setPredictInput(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="rounded-xl border border-border bg-muted/60 px-3 py-1.5 text-center">
                <div className="text-[10px] font-bold text-muted-foreground">القيمة المتوقعة</div>
                <div className="font-mono text-base font-black text-primary" dir="ltr">
                  {hasPred ? fmt(predY, 2) : '—'}
                </div>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              نطاق بيانات العينة لـ «{xName}»: <code dir="ltr" className="font-mono font-bold text-foreground">[{fmt(reg.xMin, 2)} ، {fmt(reg.xMax, 2)}]</code>
            </div>
            {outOfRange && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-warning/60 bg-warning/10 p-2.5 text-xs text-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <span>
                  <strong>تحذير (استيفاء خارجي Extrapolation):</strong> القيمة {fmt(predX)} تقع خارج نطاق البيانات المقيسة، لذا قد يكون التنبؤ غير دقيق أو غير واقعي.
                </span>
              </div>
            )}
          </div>
        </LabPanel>

        <LabPanel title="ارتباط لا يعني سببية (Correlation ≠ Causation)">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="space-y-1.5">
              <p className="text-foreground">
                حتى لو كان معامل الارتباط <code dir="ltr" className="font-mono font-bold">r</code> قريبا من 1 أو −1، فهذا يثبت ترافقا رقميا فقط ولا يثبت أن أحد المتغيرين يسبّب الآخر.
              </p>
              <p>
                <strong>مثال:</strong> ترتفع مبيعات المثلجات ومعدل الغرق في المسابح معا في الصيف (ارتباط قوي)، لكن المثلجات لا تسبب الغرق؛ بل ارتفاع حرارة الجو هو العامل المشترك الذي يرفع الاثنين معا.
              </p>
            </div>
          </div>
        </LabPanel>
      </div>
    </div>
  );
};

interface CategoryBarProps {
  colName: string;
  items: FrequencyItem[];
}

export const CategoryBarChart: React.FC<CategoryBarProps> = ({ colName, items }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const topItems = items.slice(0, 12);
  const maxCount = Math.max(1, ...topItems.map((i) => i.count));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const yPos = (c: number) => PAD.top + plotH - (c / maxCount) * plotH;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground">
          عدد الفئات المختلفة في «{colName}»: <strong className="text-foreground">{items.length}</strong>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => svgRef.current && void svgToPng(svgRef.current, `bar-${colName}.png`, 1400, token('--card'))}
          className="gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> تنزيل PNG
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`مخطط أعمدة لتكرارات الفئات في العمود ${colName}`}
        >
          <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="stroke-foreground/60" strokeWidth={1.5} />
          <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={H - PAD.bottom} className="stroke-foreground/40" />
          {topItems.map((item, i) => {
            const slot = plotW / Math.max(1, topItems.length);
            const barW = Math.min(58, slot * 0.65);
            const x = PAD.left + i * slot + (slot - barW) / 2;
            const y = yPos(item.count);
            const h = Math.max(2, H - PAD.bottom - y);
            const tok = `--chart-${(i % 5) + 1}`;
            return (
              <g key={item.value}>
                <rect x={x} y={y} width={barW} height={h} rx={6} style={{ fill: `hsl(var(${tok}))` }}>
                  <title>{`${item.value}: ${item.count} (${fmt(item.percent, 1)}%)`}</title>
                </rect>
                <text x={x + barW / 2} y={Math.max(PAD.top + 10, y - 6)} textAnchor="middle" className="fill-foreground text-[11px] font-bold" direction="ltr">
                  {item.count} ({fmt(item.percent, 0)}%)
                </text>
                <text x={x + barW / 2} y={H - PAD.bottom + 18} textAnchor="middle" className="fill-foreground text-[11px] font-bold">
                  {item.value.length > 10 ? `${item.value.slice(0, 9)}…` : item.value}
                </text>
              </g>
            );
          })}
          <text x={W / 2} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">{colName}</text>
        </svg>
      </div>
    </div>
  );
};
