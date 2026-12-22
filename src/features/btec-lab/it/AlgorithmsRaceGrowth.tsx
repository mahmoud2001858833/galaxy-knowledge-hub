import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import {
  ALGORITHMS,
  GROWTH_SIZES,
  generateDataset,
  measureGrowth,
  sortSteps,
  type DatasetPreset,
  type SortKind,
  type Step,
} from './algorithms';

const ALL_SORTS: SortKind[] = ['bubble', 'selection', 'insertion', 'merge', 'quick', 'shell'];

const CHART_VARS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--primary'] as const;

/* =========================
 * 1. Race Mode Component
 * ========================= */

interface RaceProps {
  data: number[];
  preset: DatasetPreset;
  onChangePreset: (p: DatasetPreset) => void;
}

export const AlgorithmsRace: React.FC<RaceProps> = ({ data, preset, onChangePreset }) => {
  const [selected, setSelected] = useState<SortKind[]>(['bubble', 'insertion', 'merge', 'quick']);
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(140);
  const timerRef = useRef<number | null>(null);

  const toggleSort = (k: SortKind) => {
    setPlaying(false);
    setTick(0);
    setSelected((prev) => {
      if (prev.includes(k)) {
        if (prev.length <= 2) return prev; // keep at least 2 racers
        return prev.filter((x) => x !== k);
      }
      return [...prev, k];
    });
  };

  const raceData = useMemo(() => data.slice(0, 20), [data]);

  const runs = useMemo(() => {
    const map: Record<string, Step[]> = {};
    for (const k of selected) {
      map[k] = sortSteps(k, raceData);
    }
    return map;
  }, [selected, raceData]);

  const maxLen = useMemo(() => Math.max(1, ...selected.map((k) => runs[k]?.length ?? 1)), [selected, runs]);

  useEffect(() => {
    setTick(0);
    setPlaying(false);
  }, [raceData, selected]);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = window.setTimeout(() => {
      setTick((t) => {
        if (t + 1 >= maxLen - 1) {
          setPlaying(false);
          return maxLen - 1;
        }
        return t + 1;
      });
    }, speedMs);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playing, tick, maxLen, speedMs]);

  const maxVal = Math.max(1, ...raceData.map((v) => Math.abs(v)));

  return (
    <div className="space-y-4">
      <LabPanel title="إعداد سباق الخوارزميات (Race Mode)">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="text-xs font-bold text-muted-foreground">اختر خوارزميتين أو أكثر للمقارنة على البيانات نفسها:</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SORTS.map((k) => {
                  const active = selected.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSort(k)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'border-transparent bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {ALGORITHMS[k].arName}
                    </button>
                  );
                })}
              </div>
            </div>

            <LabChoice
              label="توزيع البيانات"
              value={preset}
              onChange={(v) => onChangePreset(v as DatasetPreset)}
              options={[
                { id: 'random', label: 'عشوائي' },
                { id: 'nearly', label: 'شبه مرتّب' },
                { id: 'reversed', label: 'معكوس' },
                { id: 'equal', label: 'قيم متكررة' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (tick >= maxLen - 1) setTick(0);
                setPlaying((p) => !p);
              }}
              className="gap-1.5"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'إيقاف' : 'ابدأ السباق'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={tick <= 0}
              onClick={() => {
                setPlaying(false);
                setTick((t) => Math.max(0, t - 1));
              }}
              aria-label="خطوة للخلف"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={tick >= maxLen - 1}
              onClick={() => {
                setPlaying(false);
                setTick((t) => Math.min(maxLen - 1, t + 1));
              }}
              aria-label="خطوة للأمام"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false);
                setTick(0);
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة
            </Button>
            <div className="min-w-[180px] flex-1">
              <LabSlider label="الفاصل الزمني" value={speedMs} min={30} max={500} step={10} unit="مللي ثانية" onChange={setSpeedMs} />
            </div>
          </div>
        </div>
      </LabPanel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {selected.map((k) => {
          const list = runs[k] ?? [];
          const idx = Math.min(tick, list.length - 1);
          const step = list[idx];
          const done = tick >= list.length - 1;
          return (
            <div key={k} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-foreground">{ALGORITHMS[k].arName}</div>
                  <div className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                    {ALGORITHMS[k].enName} · {ALGORITHMS[k].average}
                  </div>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-black',
                    done ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {done ? `انتهى (${list.length} خطوة)` : `الخطوة ${idx + 1}/${list.length}`}
                </span>
              </div>

              {step && (
                <>
                  <svg
                    viewBox="0 0 320 110"
                    className="block h-28 w-full rounded-xl bg-background p-1.5"
                    role="img"
                    aria-label={`أعمدة ${ALGORITHMS[k].arName} في الخطوة ${idx + 1}`}
                  >
                    {step.array.map((val, bi) => {
                      const bw = 300 / Math.max(1, step.array.length);
                      const h = Math.max(6, (Math.abs(val) / maxVal) * 90);
                      const isSwap = step.swap?.includes(bi);
                      const isCmp = step.compare?.includes(bi);
                      const isSorted = step.sorted?.includes(bi);
                      const fill = isSwap
                        ? 'hsl(var(--destructive))'
                        : isCmp
                          ? 'hsl(var(--gold))'
                          : isSorted
                            ? 'hsl(var(--success))'
                            : 'hsl(var(--primary))';
                      return (
                        <rect
                          key={bi}
                          x={10 + bi * bw + 1}
                          y={102 - h}
                          width={Math.max(2, bw - 2)}
                          height={h}
                          rx={2}
                          style={{ fill }}
                        />
                      );
                    })}
                  </svg>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>المقارنات: <strong className="font-mono text-foreground">{step.comparisons}</strong></span>
                    <span>الكتابات: <strong className="font-mono text-foreground">{step.writes}</strong></span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================
 * 2. Growth Chart Component (n = 8..256)
 * ========================= */

export const AlgorithmsGrowthChart: React.FC = () => {
  const [preset, setPreset] = useState<DatasetPreset>('random');
  const [showQuad, setShowQuad] = useState(true);
  const [visibleSorts, setVisibleSorts] = useState<SortKind[]>(['bubble', 'insertion', 'shell', 'merge', 'quick']);

  const measured = useMemo(() => measureGrowth(ALL_SORTS, preset), [preset]);

  const toggle = (k: SortKind) => {
    setVisibleSorts((prev) =>
      prev.includes(k) ? (prev.length > 1 ? prev.filter((x) => x !== k) : prev) : [...prev, k],
    );
  };

  // Compute yMax across selected curves and reference curves
  const yMax = useMemo(() => {
    let m = 10;
    for (const k of visibleSorts) {
      for (const pt of measured[k]) m = Math.max(m, pt.comparisons);
    }
    if (showQuad) m = Math.max(m, 256 * 256 * 0.5);
    return m;
  }, [measured, visibleSorts, showQuad]);

  const W = 640;
  const H = 340;
  const PAD_L = 58;
  const PAD_R = 24;
  const PAD_T = 22;
  const PAD_B = 42;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const xOf = (n: number) => PAD_L + ((n - 8) / (256 - 8)) * plotW;
  const yOf = (val: number) => PAD_T + plotH - (Math.min(val, yMax) / yMax) * plotH;

  const refCurve = (fn: (n: number) => number) =>
    GROWTH_SIZES.map((n) => `${xOf(n).toFixed(1)},${yOf(fn(n)).toFixed(1)}`).join(' ');

  return (
    <LabPanel title="مخطط نمو المقارنات (Growth Chart: n = 8 إلى 256)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LabChoice
            label="توزيع بيانات القياس"
            value={preset}
            onChange={(v) => setPreset(v as DatasetPreset)}
            options={[
              { id: 'random', label: 'عشوائي' },
              { id: 'nearly', label: 'شبه مرتّب' },
              { id: 'reversed', label: 'معكوس' },
              { id: 'equal', label: 'قيم متكررة' },
            ]}
          />
          <button
            type="button"
            aria-pressed={showQuad}
            onClick={() => setShowQuad((s) => !s)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-bold',
              showQuad ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground',
            )}
          >
            {showQuad ? 'إخفاء المرجع n²/2' : 'إظهار المرجع n²/2'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_SORTS.map((k, i) => {
            const on = visibleSorts.includes(k);
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(k)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition',
                  on ? 'border-foreground/30 bg-card text-foreground' : 'border-border bg-background text-muted-foreground opacity-60',
                )}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: `hsl(var(${CHART_VARS[i % CHART_VARS.length]}))` }}
                  aria-hidden
                />
                {ALGORITHMS[k].arName}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-background p-2" dir="ltr">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="mx-auto block h-auto w-full min-w-[340px]"
            role="img"
            aria-label="مخطط بياني يقارن عدد المقارنات الفعلية لخوارزميات الفرز من حجم 8 إلى 256 مقارنة بالمنحنيات النظرية"
          >
            {/* Horizontal grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = PAD_T + plotH * (1 - f);
              const val = Math.round(yMax * f);
              return (
                <g key={f}>
                  <line x1={PAD_L} x2={W - PAD_R} y1={y} y2={y} className="stroke-border" strokeWidth={1} />
                  <text x={PAD_L - 8} y={y + 4} textAnchor="end" fontSize={10} className="fill-muted-foreground font-mono">
                    {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                  </text>
                </g>
              );
            })}

            {/* X axis labels */}
            {GROWTH_SIZES.map((n) => (
              <g key={n}>
                <line x1={xOf(n)} x2={xOf(n)} y1={PAD_T} y2={PAD_T + plotH} className="stroke-border/50" strokeDasharray="3 4" />
                <text x={xOf(n)} y={H - 16} textAnchor="middle" fontSize={10} className="fill-muted-foreground font-mono">
                  {n}
                </text>
              </g>
            ))}
            <text x={PAD_L + plotW / 2} y={H - 2} textAnchor="middle" fontSize={11} className="fill-foreground font-bold">
              n (حجم البيانات)
            </text>

            {/* Reference curves: n²/2, n log2 n, n */}
            {showQuad && (
              <polyline
                points={refCurve((n) => (n * n) / 2)}
                fill="none"
                strokeDasharray="6 4"
                strokeWidth={1.6}
                style={{ stroke: 'hsl(var(--muted-foreground))' }}
              />
            )}
            <polyline
              points={refCurve((n) => n * Math.log2(n))}
              fill="none"
              strokeDasharray="4 4"
              strokeWidth={1.6}
              style={{ stroke: 'hsl(var(--success))' }}
            />
            <polyline
              points={refCurve((n) => n)}
              fill="none"
              strokeDasharray="2 4"
              strokeWidth={1.6}
              style={{ stroke: 'hsl(var(--gold))' }}
            />

            {/* Measured curves */}
            {ALL_SORTS.map((k, idx) => {
              if (!visibleSorts.includes(k)) return null;
              const pts = measured[k].map((p) => `${xOf(p.n).toFixed(1)},${yOf(p.comparisons).toFixed(1)}`).join(' ');
              const col = `hsl(var(${CHART_VARS[idx % CHART_VARS.length]}))`;
              return (
                <g key={k}>
                  <polyline points={pts} fill="none" strokeWidth={2.5} style={{ stroke: col }} />
                  {measured[k].map((p) => (
                    <circle key={p.n} cx={xOf(p.n)} cy={yOf(p.comparisons)} r={3.5} style={{ fill: col }} />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="font-mono" dir="ltr">--- n²/2 (تربيعي)</span>
          <span className="font-mono text-success" dir="ltr">··· n log₂ n (لوغاريتمي خطي)</span>
          <span className="font-mono text-gold" dir="ltr">··· n (خطي)</span>
        </div>

        {/* Measured table */}
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[440px] text-right text-xs">
            <thead className="bg-muted/70 text-muted-foreground">
              <tr>
                <th className="px-2.5 py-2">الخوارزمية</th>
                {GROWTH_SIZES.map((n) => (
                  <th key={n} className="px-2 py-2 font-mono" dir="ltr">
                    n={n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleSorts.map((k) => (
                <tr key={k} className="border-t border-border/60">
                  <td className="px-2.5 py-1.5 font-bold text-foreground">{ALGORITHMS[k].arName}</td>
                  {measured[k].map((p) => (
                    <td key={p.n} className="px-2 py-1.5 font-mono" dir="ltr">
                      {p.comparisons.toLocaleString('en-US')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LabPanel>
  );
};
