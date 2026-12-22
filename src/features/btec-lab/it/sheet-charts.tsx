import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, fmt, token } from '@/features/science-lab/LabKit';
import { downloadSvg, svgToPng } from '../shared/download';
import type { CellResult } from './sheet-engine';
import { indexToCol } from './sheet-engine';

export type SheetChartKind = 'bar' | 'line' | 'pie';

export interface SelectionRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

interface ChartSeries {
  name: string;
  values: number[];
}

interface ParsedChartData {
  labels: string[];
  series: ChartSeries[];
}

const CHART_TOKENS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'];

function extractChartData(
  rect: SelectionRect,
  evaluated: Record<string, CellResult>,
): ParsedChartData {
  const minR = Math.min(rect.r1, rect.r2);
  const maxR = Math.max(rect.r1, rect.r2);
  const minC = Math.min(rect.c1, rect.c2);
  const maxC = Math.max(rect.c1, rect.c2);

  const rowCount = maxR - minR + 1;
  const colCount = maxC - minC + 1;

  const getVal = (r: number, c: number) => evaluated[`${indexToCol(c)}${r + 1}`]?.value ?? null;

  // Single column of numbers -> auto row labels
  if (colCount === 1) {
    const firstIsHeader = typeof getVal(minR, minC) === 'string' && rowCount > 1;
    const startR = firstIsHeader ? minR + 1 : minR;
    const labels: string[] = [];
    const values: number[] = [];
    for (let r = startR; r <= maxR; r++) {
      const v = getVal(r, minC);
      if (typeof v === 'number') {
        labels.push(`${indexToCol(minC)}${r + 1}`);
        values.push(v);
      }
    }
    return {
      labels,
      series: values.length ? [{ name: firstIsHeader ? String(getVal(minR, minC)) : 'القيم', values }] : [],
    };
  }

  // Multi-column: check if first row is header (all strings/empty in value columns)
  let firstRowHasHeader = false;
  if (rowCount > 1) {
    let anyValNumInFirst = false;
    for (let c = minC + 1; c <= maxC; c++) {
      if (typeof getVal(minR, c) === 'number') anyValNumInFirst = true;
    }
    firstRowHasHeader = !anyValNumInFirst;
  }

  const startR = firstRowHasHeader ? minR + 1 : minR;
  const labels: string[] = [];
  const rawSeries: ChartSeries[] = [];
  for (let c = minC + 1; c <= maxC; c++) {
    const h = firstRowHasHeader ? getVal(minR, c) : null;
    rawSeries.push({ name: h ? String(h) : `العمود ${indexToCol(c)}`, values: [] });
  }

  for (let r = startR; r <= maxR; r++) {
    const lbl = getVal(r, minC);
    let rowHasNumber = false;
    const rowNums: number[] = [];
    for (let c = minC + 1; c <= maxC; c++) {
      const v = getVal(r, c);
      if (typeof v === 'number' && Number.isFinite(v)) {
        rowHasNumber = true;
        rowNums.push(v);
      } else {
        rowNums.push(0);
      }
    }
    if (rowHasNumber) {
      labels.push(lbl !== null && lbl !== '' ? String(lbl) : `صف ${r + 1}`);
      rowNums.forEach((n, idx) => rawSeries[idx].values.push(n));
    }
  }

  const series = rawSeries.filter((s) => s.values.some((v) => v !== 0) || s.values.length > 0);
  return { labels, series: labels.length ? series : [] };
}

interface SheetChartProps {
  selection: SelectionRect;
  evaluated: Record<string, CellResult>;
}

const W = 680;
const H = 320;
const PAD = { top: 32, right: 24, bottom: 56, left: 60 };

export const SheetChartPanel: React.FC<SheetChartProps> = ({ selection, evaluated }) => {
  const [kind, setKind] = useState<SheetChartKind>('bar');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const data = useMemo(() => extractChartData(selection, evaluated), [selection, evaluated]);

  const allVals = data.series.flatMap((s) => s.values);
  const rawMin = allVals.length ? Math.min(0, ...allVals) : 0;
  const rawMax = allVals.length ? Math.max(0, ...allVals) : 10;
  const span = rawMax - rawMin || 1;
  const yMin = rawMin < 0 ? rawMin - span * 0.1 : 0;
  const yMax = rawMax + span * 0.12;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const yPos = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);

  const rangeLabel = `${indexToCol(Math.min(selection.c1, selection.c2))}${Math.min(selection.r1, selection.r2) + 1}:${indexToCol(Math.max(selection.c1, selection.c2))}${Math.max(selection.r1, selection.r2) + 1}`;

  const handlePng = () => {
    if (svgRef.current) {
      void svgToPng(svgRef.current, 'spreadsheet-chart.png', 1400, token('--card'));
    }
  };

  const handleSvg = () => {
    if (svgRef.current) downloadSvg(svgRef.current, 'spreadsheet-chart.svg');
  };

  const pieSlices = useMemo(() => {
    if (kind !== 'pie' || !data.series.length) return [];
    const vals = data.series[0].values.map((v) => Math.max(0, v));
    const sum = vals.reduce((a, b) => a + b, 0);
    if (sum <= 0) return [];
    let angle = -Math.PI / 2;
    return vals.map((v, i) => {
      const frac = v / sum;
      const start = angle;
      const end = angle + frac * Math.PI * 2;
      angle = end;
      return { label: data.labels[i] ?? `#${i + 1}`, value: v, frac, start, end, colorVar: CHART_TOKENS[i % CHART_TOKENS.length] };
    });
  }, [kind, data]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <LabChoice
            label="نوع الرسم البياني"
            value={kind}
            onChange={setKind}
            options={[
              { id: 'bar', label: 'أعمدة (Bar)' },
              { id: 'line', label: 'خطي (Line)' },
              { id: 'pie', label: 'دائري (Pie)' },
            ]}
          />
          <span className="rounded-lg border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs text-muted-foreground" dir="ltr">
            {rangeLabel}
          </span>
        </div>
        {data.labels.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={handlePng} className="gap-1.5">
              <Download className="h-3.5 w-3.5" /> PNG
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleSvg} className="gap-1.5">
              <Download className="h-3.5 w-3.5" /> SVG
            </Button>
          </div>
        )}
      </div>

      {data.labels.length === 0 || data.series.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          حدّد نطاقا في الجدول يحتوي على تسميات وأرقام (مثلا <code dir="ltr" className="font-mono font-bold text-foreground">A1:B6</code>) لعرض الرسم البياني تلقائيا.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="block h-auto w-full"
              role="img"
              aria-label={`رسم بياني من نوع ${kind === 'bar' ? 'أعمدة' : kind === 'line' ? 'خطي' : 'دائري'} للنطاق ${rangeLabel}`}
            >
              {kind !== 'pie' ? (
                <>
                  {/* Horizontal grid + Y axis */}
                  {ticks.map((tv, idx) => (
                    <g key={idx}>
                      <line x1={PAD.left} x2={W - PAD.right} y1={yPos(tv)} y2={yPos(tv)} className="stroke-border" strokeDasharray={idx === 0 ? undefined : '4 4'} />
                      <text x={PAD.left - 8} y={yPos(tv) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]" direction="ltr">
                        {fmt(tv, 1)}
                      </text>
                    </g>
                  ))}
                  {/* Zero baseline */}
                  <line x1={PAD.left} x2={W - PAD.right} y1={yPos(0)} y2={yPos(0)} className="stroke-foreground/60" strokeWidth={1.5} />
                  <line x1={PAD.left} x2={PAD.left} y1={PAD.top} y2={H - PAD.bottom} className="stroke-foreground/40" />

                  {kind === 'bar' && data.labels.map((lbl, i) => {
                    const groupW = plotW / data.labels.length;
                    const innerW = groupW * 0.72;
                    const barW = Math.max(4, innerW / data.series.length - 2);
                    const gx = PAD.left + i * groupW + (groupW - innerW) / 2;
                    return (
                      <g key={i}>
                        {data.series.map((s, si) => {
                          const v = s.values[i] ?? 0;
                          const y0 = yPos(0);
                          const yv = yPos(v);
                          const top = Math.min(y0, yv);
                          const h = Math.max(1, Math.abs(y0 - yv));
                          return (
                            <rect
                              key={si}
                              x={gx + si * (barW + 2)}
                              y={top}
                              width={barW}
                              height={h}
                              rx={4}
                              style={{ fill: `hsl(var(${CHART_TOKENS[si % CHART_TOKENS.length]}))` }}
                            >
                              <title>{`${lbl} (${s.name}): ${fmt(v)}`}</title>
                            </rect>
                          );
                        })}
                        <text
                          x={PAD.left + (i + 0.5) * groupW}
                          y={H - PAD.bottom + 18}
                          textAnchor="middle"
                          className="fill-foreground text-[11px] font-bold"
                        >
                          {lbl.length > 10 ? `${lbl.slice(0, 9)}…` : lbl}
                        </text>
                      </g>
                    );
                  })}

                  {kind === 'line' && (
                    <>
                      {data.labels.map((lbl, i) => {
                        const x = data.labels.length === 1
                          ? PAD.left + plotW / 2
                          : PAD.left + (i / (data.labels.length - 1)) * plotW;
                        return (
                          <text key={i} x={x} y={H - PAD.bottom + 18} textAnchor="middle" className="fill-foreground text-[11px] font-bold">
                            {lbl.length > 10 ? `${lbl.slice(0, 9)}…` : lbl}
                          </text>
                        );
                      })}
                      {data.series.map((s, si) => {
                        const pts = s.values.map((v, i) => {
                          const x = data.labels.length === 1
                            ? PAD.left + plotW / 2
                            : PAD.left + (i / (data.labels.length - 1)) * plotW;
                          return { x, y: yPos(v), v };
                        });
                        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
                        const stroke = `hsl(var(${CHART_TOKENS[si % CHART_TOKENS.length]}))`;
                        return (
                          <g key={si}>
                            <path d={d} fill="none" stroke={stroke} strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" />
                            {pts.map((p, i) => (
                              <circle key={i} cx={p.x} cy={p.y} r={4.5} style={{ fill: stroke }} className="stroke-card" strokeWidth={2}>
                                <title>{`${data.labels[i]} (${s.name}): ${fmt(p.v)}`}</title>
                              </circle>
                            ))}
                          </g>
                        );
                      })}
                    </>
                  )}
                </>
              ) : pieSlices.length === 0 ? (
                <text x={W / 2} y={H / 2} textAnchor="middle" className="fill-muted-foreground text-sm">
                  يحتاج الرسم الدائري إلى قيم موجبة أكبر من الصفر.
                </text>
              ) : (
                <g>
                  {pieSlices.map((sl, idx) => {
                    const cx = W * 0.34;
                    const cy = H / 2;
                    const r = Math.min(W * 0.25, H * 0.38);
                    if (sl.frac >= 0.9999) {
                      return (
                        <circle key={idx} cx={cx} cy={cy} r={r} style={{ fill: `hsl(var(${sl.colorVar}))` }}>
                          <title>{`${sl.label}: ${fmt(sl.value)} (100%)`}</title>
                        </circle>
                      );
                    }
                    const x1 = cx + r * Math.cos(sl.start);
                    const y1 = cy + r * Math.sin(sl.start);
                    const x2 = cx + r * Math.cos(sl.end);
                    const y2 = cy + r * Math.sin(sl.end);
                    const large = sl.end - sl.start > Math.PI ? 1 : 0;
                    const path = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
                    return (
                      <path key={idx} d={path} style={{ fill: `hsl(var(${sl.colorVar}))` }} className="stroke-card" strokeWidth={2}>
                        <title>{`${sl.label}: ${fmt(sl.value)} (${fmt(sl.frac * 100, 1)}%)`}</title>
                      </path>
                    );
                  })}
                  {/* Legend inside SVG so downloads keep it */}
                  {pieSlices.slice(0, 8).map((sl, idx) => (
                    <g key={idx} transform={`translate(${W * 0.65}, ${48 + idx * 28})`}>
                      <rect x={0} y={-10} width={12} height={12} rx={3} style={{ fill: `hsl(var(${sl.colorVar}))` }} />
                      <text x={20} y={0} className="fill-foreground text-[12px] font-bold">
                        {`${sl.label.slice(0, 14)} — ${fmt(sl.frac * 100, 1)}%`}
                      </text>
                    </g>
                  ))}
                </g>
              )}
            </svg>
          </div>

          {kind !== 'pie' && data.series.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {data.series.map((s, si) => (
                <span key={si} className="inline-flex items-center gap-1.5 font-bold text-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: `hsl(var(${CHART_TOKENS[si % CHART_TOKENS.length]}))` }} />
                  {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
