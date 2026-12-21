import React, { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider, fmt } from '../LabKit';

/** الإحصاء والبيانات: مقاييس النزعة المركزية والتشتت والربيعيات، مدرج تكراري ومخطط صندوق وعارضتين مع خطوات الحل. */

const DATASETS = [
  {
    label: 'علامات صف (متماثلة)',
    data: '72, 78, 80, 82, 85, 85, 88, 90, 92, 95, 76, 84, 86, 81, 89',
  },
  {
    label: 'درجات مع قيمة متطرفة',
    data: '12، 14، 15، 15، 16، 18، 19، 20، 22، 48',
  },
  {
    label: 'قياسات مختبرية (عشرية)',
    data: '9.75 9.81 9.79 9.84 9.80 9.78 9.82 9.81 9.77 9.83 9.80 9.76',
  },
] as const;

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '٫': '.', '−': '-',
};

function parseNumbers(raw: string): number[] {
  const normalized = raw.replace(/[٠-٩٫−]/g, (ch) => ARABIC_DIGITS[ch] ?? ch);
  const tokens = normalized
    .split(/[\s,،;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const nums: number[] = [];
  for (const t of tokens) {
    const v = Number(t);
    if (Number.isFinite(v)) nums.push(v);
  }
  return nums;
}

function medianOf(sorted: number[]): number {
  const m = sorted.length;
  if (m === 0) return 0;
  const mid = Math.floor(m / 2);
  return m % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const W = 780;
const H = 390;
const PAD_L = 56;
const PAD_R = 28;
const HIST_TOP = 30;
const HIST_H = 195;
const BOX_Y = 305;
const PLOT_W = W - PAD_L - PAD_R;

const StatisticsLab: React.FC = () => {
  const [rawText, setRawText] = useState<string>(DATASETS[0].data);
  const [binCount, setBinCount] = useState(6);

  const stats = useMemo(() => {
    const values = parseNumbers(rawText);
    const n = values.length;
    if (n === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = medianOf(sorted);

    // Modes
    const freq = new Map<number, number>();
    let maxFreq = 0;
    for (const v of sorted) {
      const f = (freq.get(v) ?? 0) + 1;
      freq.set(v, f);
      if (f > maxFreq) maxFreq = f;
    }
    const modes = maxFreq > 1 ? Array.from(freq.entries()).filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    // Quartiles (standard split-half median)
    const lowerHalf = sorted.slice(0, Math.floor(n / 2));
    const upperHalf = sorted.slice(Math.ceil(n / 2));
    const q1 = n >= 2 ? medianOf(lowerHalf) : sorted[0];
    const q3 = n >= 2 ? medianOf(upperHalf) : sorted[0];
    const iqr = q3 - q1;

    // Variance & Standard Deviation
    const sumSq = values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0);
    const popVar = sumSq / n;
    const popSd = Math.sqrt(popVar);
    const sampVar = n > 1 ? sumSq / (n - 1) : NaN;
    const sampSd = n > 1 ? Math.sqrt(sampVar) : NaN;

    // Histogram bins
    const span = range > 0 ? range : 1;
    const binW = span / binCount;
    const bins = Array.from({ length: binCount }, (_, i) => ({
      lo: min + i * binW,
      hi: min + (i + 1) * binW,
      count: 0,
    }));
    for (const v of sorted) {
      let idx = range === 0 ? 0 : Math.floor((v - min) / binW);
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      bins[idx].count += 1;
    }
    const maxBinCount = Math.max(...bins.map((b) => b.count), 1);

    return {
      n, sorted, sum, mean, median, modes, maxFreq, min, max, range, q1, q3, iqr,
      popVar, popSd, sampVar, sampSd, bins, maxBinCount,
    };
  }, [rawText, binCount]);

  const mapX = (v: number) => {
    if (!stats) return PAD_L;
    if (stats.range === 0) return PAD_L + PLOT_W / 2;
    return PAD_L + ((v - stats.min) / stats.range) * PLOT_W;
  };

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title="أدخل البيانات العددية">
            <div className="space-y-3">
              <label htmlFor="stats-data-input" className="block text-xs font-bold text-muted-foreground">
                افصل بين الأرقام بمسافة أو فاصلة <code dir="ltr">,</code> أو فاصلة عربية «،»
              </label>
              <Textarea
                id="stats-data-input"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="72, 78, 80, 85, 90"
                dir="ltr"
                className="font-mono text-sm"
              />
              <div className="flex flex-wrap gap-1.5">
                {DATASETS.map((ds) => (
                  <Button
                    key={ds.label}
                    type="button"
                    size="sm"
                    variant={rawText === ds.data ? 'default' : 'outline'}
                    onClick={() => setRawText(ds.data)}
                  >
                    {ds.label}
                  </Button>
                ))}
              </div>
            </div>
          </LabPanel>

          <LabPanel title="إعدادات المدرج التكراري">
            <LabSlider label="عدد الفئات (Bins)" value={binCount} min={3} max={12} step={1} onChange={setBinCount} />
          </LabPanel>

          {stats && (
            <LabPanel title="طريقة حساب الوسط والوسيط">
              <div className="space-y-2.5 text-xs leading-relaxed">
                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="font-black text-primary">1. الوسط الحسابي (x̄):</div>
                  <p className="mt-1 text-muted-foreground">نجمع جميع القيم ثم نقسم على عددها (n = {stats.n}):</p>
                  <code className="mt-1 block font-mono font-bold text-foreground" dir="ltr">
                    x̄ = {fmt(stats.sum, 2)} / {stats.n} = {fmt(stats.mean, 3)}
                  </code>
                </div>

                <div className="rounded-2xl border border-border bg-background p-3">
                  <div className="font-black text-success">2. الوسيط (Median):</div>
                  <p className="mt-1 text-muted-foreground">
                    نرتّب القيم تصاعدياً ({stats.sorted.slice(0, 6).map((v) => fmt(v, 2)).join(', ')}{stats.n > 6 ? ' …' : ''}):
                  </p>
                  <code className="mt-1 block font-mono font-bold text-foreground" dir="ltr">
                    {stats.n % 2 === 1
                      ? `n فردي → القيمة رقم ${(stats.n + 1) / 2} = ${fmt(stats.median, 3)}`
                      : `n زوجي → (${fmt(stats.sorted[stats.n / 2 - 1], 2)} + ${fmt(stats.sorted[stats.n / 2], 2)}) / 2 = ${fmt(stats.median, 3)}`}
                  </code>
                </div>
              </div>
            </LabPanel>
          )}
        </>
      }
      stage={
        !stats ? (
          <div role="alert" className="m-5 flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-black">لا توجد أرقام صالحة</div>
              <p className="mt-1 text-xs text-foreground">أدخل رقماً واحداً على الأقل لعرض الحسابات والرسوم البيانية.</p>
            </div>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`مدرج تكراري ومخطط صندوق وعارضتين لـ ${stats.n} قيمة، الوسط الحسابي ${fmt(stats.mean, 2)} والوسيط ${fmt(stats.median, 2)}`}
          >
            {/* Histogram Title */}
            <text x={PAD_L} y={20} className="fill-muted-foreground text-[11px] font-bold">
              المدرج التكراري (Histogram) · خط الوسط الحسابي بالأحمر
            </text>

            {/* Horizontal grid lines */}
            {Array.from({ length: Math.min(5, stats.maxBinCount) + 1 }, (_, i) => {
              const step = Math.max(1, Math.ceil(stats.maxBinCount / 4));
              const val = i * step;
              if (val > stats.maxBinCount + step) return null;
              const y = HIST_TOP + HIST_H - (Math.min(val, stats.maxBinCount) / stats.maxBinCount) * HIST_H;
              return (
                <g key={i}>
                  <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} className="stroke-border" strokeWidth={1} opacity={0.65} />
                  <text x={PAD_L - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[10px]">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Histogram Bars */}
            {stats.bins.map((b, idx) => {
              const bx = PAD_L + (idx / binCount) * PLOT_W;
              const bw = PLOT_W / binCount;
              const bh = (b.count / stats.maxBinCount) * HIST_H;
              const by = HIST_TOP + HIST_H - bh;
              return (
                <g key={idx}>
                  <rect
                    x={bx + 2}
                    y={by}
                    width={Math.max(4, bw - 4)}
                    height={bh}
                    rx={6}
                    className="fill-primary/75 stroke-primary"
                    strokeWidth={1.5}
                  />
                  {b.count > 0 && (
                    <text x={bx + bw / 2} y={by - 5} textAnchor="middle" className="fill-foreground font-mono text-[11px] font-bold">
                      {b.count}
                    </text>
                  )}
                  <text x={bx} y={HIST_TOP + HIST_H + 16} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                    {fmt(b.lo, 1)}
                  </text>
                  {idx === binCount - 1 && (
                    <text x={bx + bw} y={HIST_TOP + HIST_H + 16} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                      {fmt(b.hi, 1)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Histogram baseline */}
            <line x1={PAD_L} y1={HIST_TOP + HIST_H} x2={W - PAD_R} y2={HIST_TOP + HIST_H} className="stroke-foreground" strokeWidth={1.6} />

            {/* Mean vertical line spanning histogram + boxplot */}
            <g>
              <line
                x1={mapX(stats.mean)}
                y1={HIST_TOP - 4}
                x2={mapX(stats.mean)}
                y2={BOX_Y + 34}
                className="stroke-destructive"
                strokeWidth={2.2}
                strokeDasharray="6 4"
              />
              <text
                x={mapX(stats.mean)}
                y={HIST_TOP - 8}
                textAnchor="middle"
                className="fill-destructive font-mono text-[11px] font-black"
                direction="ltr"
              >
                x̄ = {fmt(stats.mean, 2)}
              </text>
            </g>

            {/* Box Plot Section */}
            <text x={PAD_L} y={BOX_Y - 30} className="fill-muted-foreground text-[11px] font-bold">
              مخطط الصندوق والعارضتين (Min · Q1 · Median · Q3 · Max)
            </text>
            <g>
              {/* Whiskers line */}
              <line x1={mapX(stats.min)} y1={BOX_Y} x2={mapX(stats.max)} y2={BOX_Y} className="stroke-foreground" strokeWidth={2.2} />
              {/* Min & Max caps */}
              <line x1={mapX(stats.min)} y1={BOX_Y - 14} x2={mapX(stats.min)} y2={BOX_Y + 14} className="stroke-foreground" strokeWidth={2.5} />
              <line x1={mapX(stats.max)} y1={BOX_Y - 14} x2={mapX(stats.max)} y2={BOX_Y + 14} className="stroke-foreground" strokeWidth={2.5} />
              {/* IQR Box */}
              <rect
                x={mapX(stats.q1)}
                y={BOX_Y - 18}
                width={Math.max(4, mapX(stats.q3) - mapX(stats.q1))}
                height={36}
                rx={6}
                style={{ fill: 'hsl(var(--chart-2) / 0.3)', stroke: 'hsl(var(--chart-2))' }}
                strokeWidth={2.5}
              />
              {/* Median line inside box */}
              <line x1={mapX(stats.median)} y1={BOX_Y - 18} x2={mapX(stats.median)} y2={BOX_Y + 18} className="stroke-gold" strokeWidth={3.5} />

              {/* Labels under box plot */}
              <text x={mapX(stats.min)} y={BOX_Y + 34} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                Min {fmt(stats.min, 1)}
              </text>
              <text x={mapX(stats.q1)} y={BOX_Y - 24} textAnchor="middle" className="fill-foreground font-mono text-[10px] font-bold">
                Q1 {fmt(stats.q1, 1)}
              </text>
              <text x={mapX(stats.median)} y={BOX_Y + 48} textAnchor="middle" className="fill-gold font-mono text-[11px] font-black">
                Med {fmt(stats.median, 2)}
              </text>
              <text x={mapX(stats.q3)} y={BOX_Y - 24} textAnchor="middle" className="fill-foreground font-mono text-[10px] font-bold">
                Q3 {fmt(stats.q3, 1)}
              </text>
              <text x={mapX(stats.max)} y={BOX_Y + 34} textAnchor="middle" className="fill-muted-foreground font-mono text-[10px]">
                Max {fmt(stats.max, 1)}
              </text>
            </g>
          </svg>
        )
      }
      footer={
        <>
          <LabReadouts
            items={[
              { label: 'الوسط الحسابي (x̄)', value: stats ? fmt(stats.mean, 3) : '—' },
              { label: 'الوسيط (Median)', value: stats ? fmt(stats.median, 3) : '—', tone: 'gold' },
              { label: 'المنوال (Mode)', value: stats ? (stats.modes.length > 0 ? stats.modes.map((m) => fmt(m, 2)).join(' , ') : 'لا يوجد') : '—', tone: 'success' },
              { label: 'الانحراف المعياري (العينة s)', value: stats && Number.isFinite(stats.sampSd) ? fmt(stats.sampSd, 3) : '—', tone: 'warning' },
            ]}
          />

          {stats && (
            <LabPanel title="جميع المقاييس الإحصائية">
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {[
                  ['العدد (n)', fmt(stats.n, 0)],
                  ['المجموع (Σx)', fmt(stats.sum, 2)],
                  ['المدى (Range)', fmt(stats.range, 3)],
                  ['المدى الربيعي (IQR)', fmt(stats.iqr, 3)],
                  ['الربيع الأول (Q1)', fmt(stats.q1, 3)],
                  ['الربيع الثالث (Q3)', fmt(stats.q3, 3)],
                  ['تباين المجتمع (σ²)', fmt(stats.popVar, 3)],
                  ['انحراف المجتمع (σ)', fmt(stats.popSd, 3)],
                  ['تباين العينة (s²)', Number.isFinite(stats.sampVar) ? fmt(stats.sampVar, 3) : '—'],
                  ['انحراف العينة (s)', Number.isFinite(stats.sampSd) ? fmt(stats.sampSd, 3) : '—'],
                  ['أصغر قيمة (Min)', fmt(stats.min, 3)],
                  ['أكبر قيمة (Max)', fmt(stats.max, 3)],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-border bg-background px-3 py-2">
                    <div className="text-[11px] text-muted-foreground">{label}</div>
                    <div className="mt-0.5 font-mono text-sm font-black text-foreground" dir="ltr">{val}</div>
                  </div>
                ))}
              </div>
            </LabPanel>
          )}

          <LabLaw
            title="القوانين الإحصائية"
            formulas={['x̄ = Σxᵢ / n', 'σ² = Σ(xᵢ − x̄)² / n', 's² = Σ(xᵢ − x̄)² / (n − 1)', 'IQR = Q3 − Q1']}
            note="تباين العينة يقسم على (n − 1) لتصحيح انحياز التقدير، بينما يقسم تباين المجتمع على n."
          />
        </>
      }
    />
  );
};

export default StatisticsLab;
