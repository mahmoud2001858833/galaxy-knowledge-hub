import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, RotateCcw, Sparkles, Upload, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts, fmt } from '@/features/science-lab/LabKit';
import { downloadCsv } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  SAMPLE_DATASETS,
  describe,
  frequency,
  linearRegression,
  outliers,
  parseNumberCell,
  parseTable,
  serializeTableCsv,
  suggestChartKind,
} from './statistics';
import { BoxPlotChart, CategoryBarChart, HistogramChart, ScatterRegressionChart } from './stats-charts';
import { StatsPivotPanel, StatsQuizPanel } from './stats-quiz';

type StatsTab = 'summary' | 'charts' | 'pivot' | 'quiz';
type ChartSubTab = 'histogram' | 'boxplot' | 'scatter' | 'bar';

interface StoredStats {
  csv: string;
  datasetNote: string;
}

const DEFAULT_STORED: StoredStats = {
  csv: SAMPLE_DATASETS[0].csv,
  datasetNote: SAMPLE_DATASETS[0].note,
};

function parseStoredStats(raw: unknown): StoredStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<StoredStats>;
  if (typeof o.csv !== 'string') return null;
  return { csv: o.csv, datasetNote: typeof o.datasetNote === 'string' ? o.datasetNote : '' };
}

const StatisticsLab: React.FC = () => {
  const [stored, setStored] = useStored<StoredStats>('statistics', DEFAULT_STORED, parseStoredStats);
  const [tab, setTab] = useState<StatsTab>('summary');
  const [chartTab, setChartTab] = useState<ChartSubTab>('histogram');
  const [colAName, setColAName] = useState<string>('');
  const [colBName, setColBName] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [cleanMsg, setCleanMsg] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const table = useMemo(() => parseTable(stored.csv), [stored.csv]);
  const numCols = useMemo(() => table.columns.filter((c) => c.type === 'number'), [table.columns]);
  const textCols = useMemo(() => table.columns.filter((c) => c.type === 'text'), [table.columns]);

  const effectiveColA = useMemo(() => {
    const found = table.columns.find((c) => c.name === colAName);
    return found ?? numCols[0] ?? table.columns[0];
  }, [table.columns, numCols, colAName]);

  const effectiveColB = useMemo(() => {
    const found = numCols.find((c) => c.name === colBName && c.name !== effectiveColA?.name);
    if (found) return found;
    return numCols.find((c) => c.name !== effectiveColA?.name) ?? numCols[0];
  }, [numCols, colBName, effectiveColA?.name]);

  const effectiveCatCol = useMemo(() => {
    if (effectiveColA?.type === 'text') return effectiveColA;
    return textCols[0] ?? effectiveColA;
  }, [effectiveColA, textCols]);

  const activeNumCol = effectiveColA?.type === 'number' ? effectiveColA : numCols[0];

  const colAValues = useMemo(
    () => (activeNumCol ? activeNumCol.numericValues.filter((v): v is number => v !== null) : []),
    [activeNumCol],
  );
  const stats = useMemo(() => describe(colAValues), [colAValues]);
  const outlierInfo = useMemo(() => outliers(colAValues), [colAValues]);
  const catFreq = useMemo(
    () => (effectiveCatCol ? frequency(effectiveCatCol.rawValues) : []),
    [effectiveCatCol],
  );

  // Paired numeric columns for scatter & regression
  const scatterData = useMemo(() => {
    const xCol = activeNumCol;
    const yCol = effectiveColB && effectiveColB.name !== xCol?.name ? effectiveColB : numCols.find((c) => c.name !== xCol?.name);
    if (!xCol || !yCol) return null;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < table.rawRows.length; i++) {
      const xv = xCol.numericValues[i];
      const yv = yCol.numericValues[i];
      if (xv !== null && yv !== null) {
        xs.push(xv);
        ys.push(yv);
      }
    }
    return { xName: xCol.name, yName: yCol.name, xs, ys, reg: linearRegression(xs, ys) };
  }, [activeNumCol, effectiveColB, numCols, table.rawRows.length]);

  const guide = useMemo(
    () => suggestChartKind(effectiveColA, effectiveColB),
    [effectiveColA, effectiveColB],
  );

  // Data quality totals
  const quality = useMemo(() => {
    const missing = table.columns.reduce((s, c) => s + c.missingCount, 0);
    const invalid = table.columns.reduce((s, c) => s + c.invalidCount, 0);
    const duplicates = table.duplicateRowIndices.length;
    return { missing, invalid, duplicates, clean: missing === 0 && invalid === 0 && duplicates === 0 };
  }, [table]);

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setStored({ csv: String(reader.result ?? ''), datasetNote: `بيانات من ملف محلي: ${file.name}` });
      setCleanMsg('');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleRemoveDuplicates = () => {
    const dupSet = new Set(table.duplicateRowIndices);
    const kept = table.rawRows.filter((_, i) => !dupSet.has(i));
    setStored((prev) => ({ ...prev, csv: serializeTableCsv(table.headers, kept) }));
    setCleanMsg(`تمت إزالة ${dupSet.size} صفا مكررا.`);
  };

  const handleDropBadRows = () => {
    const kept = table.rawRows.filter((row) =>
      table.columns.every((col, ci) => {
        const cell = (row[ci] ?? '').trim();
        if (cell === '') return false;
        if (col.type === 'number' && parseNumberCell(cell) === null) return false;
        return true;
      }),
    );
    const removed = table.rawRows.length - kept.length;
    setStored((prev) => ({ ...prev, csv: serializeTableCsv(table.headers, kept) }));
    setCleanMsg(`تم حذف ${removed} صفا يحتوي قيما مفقودة أو غير رقمية.`);
  };

  const handleImputeMedian = () => {
    const medians = table.columns.map((col) => {
      if (col.type !== 'number') return null;
      const nums = col.numericValues.filter((v): v is number => v !== null);
      const d = describe(nums);
      return Number.isFinite(d.median) ? d.median : null;
    });
    let fixed = 0;
    const updated = table.rawRows.map((row) =>
      row.map((cell, ci) => {
        const col = table.columns[ci];
        if (col.type === 'number' && parseNumberCell(cell) === null && medians[ci] !== null) {
          fixed++;
          return String(+medians[ci]!.toFixed(2));
        }
        return cell;
      }),
    );
    setStored((prev) => ({ ...prev, csv: serializeTableCsv(table.headers, updated) }));
    setCleanMsg(`تم تعويض ${fixed} قيمة رقمية مفقودة أو غير صالحة بالوسيط.`);
  };

  const handleExportSummaryCsv = () => {
    if (!activeNumCol) return;
    const rows: (string | number)[][] = [
      ['المقياس', 'القيمة', 'العمود'],
      ['العدد (n)', stats.n, activeNumCol.name],
      ['المجموع (Sum)', +stats.sum.toFixed(4), activeNumCol.name],
      ['المتوسط الحسابي (Mean)', +stats.mean.toFixed(4), activeNumCol.name],
      ['الوسيط (Median)', +stats.median.toFixed(4), activeNumCol.name],
      ['المنوال (Mode)', stats.modes.length ? stats.modes.join(' / ') : 'لا يوجد', activeNumCol.name],
      ['الأدنى (Min)', +stats.min.toFixed(4), activeNumCol.name],
      ['الأعلى (Max)', +stats.max.toFixed(4), activeNumCol.name],
      ['المدى (Range)', +stats.range.toFixed(4), activeNumCol.name],
      ['الربيع الأول (Q1)', +stats.q1.toFixed(4), activeNumCol.name],
      ['الربيع الثالث (Q3)', +stats.q3.toFixed(4), activeNumCol.name],
      ['المدى الربيعي (IQR)', +stats.iqr.toFixed(4), activeNumCol.name],
      ['تباين العينة (s²)', Number.isFinite(stats.sampleVariance) ? +stats.sampleVariance.toFixed(4) : '—', activeNumCol.name],
      ['الانحراف المعياري للعينة (s)', Number.isFinite(stats.sampleStdDev) ? +stats.sampleStdDev.toFixed(4) : '—', activeNumCol.name],
      ['تباين المجتمع (σ²)', +stats.populationVariance.toFixed(4), activeNumCol.name],
      ['الانحراف المعياري للمجتمع (σ)', +stats.populationStdDev.toFixed(4), activeNumCol.name],
      ['القيم الشاذة (1.5 IQR)', outlierInfo.values.length ? outlierInfo.values.join(' / ') : 'لا توجد', activeNumCol.name],
    ];
    downloadCsv(rows, `summary-${activeNumCol.name}.csv`);
  };

  const handleReset = () => {
    setStored(DEFAULT_STORED);
    setColAName('');
    setColBName('');
    setCleanMsg('');
    setConfirmReset(false);
  };

  return (
    <div className="space-y-4">
      {/* Data input + presets */}
      <LabPanel title="مصدر البيانات">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_DATASETS.map((ds) => (
                <Button
                  key={ds.id}
                  type="button"
                  size="sm"
                  variant={stored.csv === ds.csv ? 'default' : 'outline'}
                  onClick={() => {
                    setStored({ csv: ds.csv, datasetNote: ds.note });
                    setColAName('');
                    setColBName('');
                    setCleanMsg('');
                  }}
                >
                  {ds.title.replace(' (بيانات افتراضية)', '')}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv" onChange={handleUploadCsv} className="sr-only" />
              <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()} className="gap-1.5">
                <Upload className="h-3.5 w-3.5" /> افتح ملف CSV
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> ابدأ من جديد
              </Button>
            </div>
          </div>

          {stored.datasetNote && (
            <p className="rounded-xl border border-border bg-accent/40 px-3 py-1.5 text-xs font-bold text-accent-foreground">
              ملاحظة: {stored.datasetNote}
            </p>
          )}

          {confirmReset && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/50 bg-warning/10 p-3 text-xs">
              <span className="font-bold text-foreground">هل تريد استرجاع بيانات علامات الصف الافتراضية؟</span>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="destructive" onClick={handleReset}>نعم، ابدأ من جديد</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>إلغاء</Button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="stats-csv-input" className="block text-xs font-bold text-muted-foreground">
              ألصق جدولا بصيغة CSV أو منسوخا من Excel (يدعم الأرقام العربية ٠-٩ والفواصل التلقائية)
            </label>
            <textarea
              id="stats-csv-input"
              rows={4}
              dir="auto"
              value={stored.csv}
              onChange={(e) => {
                setStored({ csv: e.target.value, datasetNote: 'بيانات مدخلة يدويا من الطالب' });
                setCleanMsg('');
              }}
              className="w-full rounded-2xl border border-border bg-background p-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>
      </LabPanel>

      {/* Data Quality Report + One-tap cleaning */}
      {table.headers.length > 0 && (
        <LabPanel title="تقرير جودة البيانات والتنظيف السريع">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-xl border border-border bg-muted/60 px-2.5 py-1 font-bold text-foreground">
                الصفوف: <strong dir="ltr" className="font-mono">{table.rawRows.length}</strong> · الأعمدة: <strong dir="ltr" className="font-mono">{table.columns.length}</strong>
              </span>
              <span className={quality.missing > 0 ? 'font-bold text-warning' : 'font-bold text-success'}>
                قيم مفقودة: {quality.missing}
              </span>
              <span className={quality.invalid > 0 ? 'font-bold text-destructive' : 'font-bold text-success'}>
                قيم غير رقمية في أعمدة رقمية: {quality.invalid}
              </span>
              <span className={quality.duplicates > 0 ? 'font-bold text-warning' : 'font-bold text-success'}>
                صفوف مكررة: {quality.duplicates}
              </span>
            </div>

            {quality.clean ? (
              <div className="flex items-center gap-2 text-xs font-bold text-success">
                <CheckCircle2 className="h-4 w-4" /> البيانات نظيفة: لا توجد قيم مفقودة أو نصوص خاطئة أو صفوف مكررة.
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <AlertCircle className="h-4 w-4 text-warning" />
                {quality.duplicates > 0 && (
                  <Button type="button" size="sm" variant="outline" onClick={handleRemoveDuplicates} className="gap-1.5">
                    <Wand2 className="h-3.5 w-3.5" /> أزل المكرر ({quality.duplicates})
                  </Button>
                )}
                {(quality.missing > 0 || quality.invalid > 0) && (
                  <>
                    <Button type="button" size="sm" variant="outline" onClick={handleImputeMedian} className="gap-1.5">
                      <Wand2 className="h-3.5 w-3.5" /> عوّض الرقمي المفقود بالوسيط
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleDropBadRows} className="gap-1.5">
                      <Wand2 className="h-3.5 w-3.5" /> احذف الصفوف الناقصة
                    </Button>
                  </>
                )}
              </div>
            )}

            {cleanMsg && (
              <div aria-live="polite" className="text-xs font-bold text-primary">
                {cleanMsg}
              </div>
            )}
          </div>
        </LabPanel>
      )}

      {/* Column picker + Chart Guide */}
      {table.headers.length > 0 && (
        <LabPanel title="اختيار الأعمدة ودليل الرسم المناسب">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="stats-col-a" className="block text-xs font-bold text-foreground">العمود الأساسي</label>
                <select
                  id="stats-col-a"
                  value={effectiveColA?.name ?? ''}
                  onChange={(e) => setColAName(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {table.columns.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.type === 'number' ? 'رقمي' : 'نصي'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="stats-col-b" className="block text-xs font-bold text-foreground">العمود الثاني (للعلاقة والانحدار)</label>
                <select
                  id="stats-col-b"
                  value={effectiveColB?.name ?? ''}
                  onChange={(e) => setColBName(e.target.value)}
                  disabled={numCols.length < 2}
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {numCols.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-accent/40 p-3">
              <div className="space-y-0.5 text-xs">
                <div className="flex items-center gap-1.5 font-black text-accent-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-gold" /> الرسم المقترح: {guide.title}
                </div>
                <p className="text-muted-foreground">{guide.reason}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setTab('charts');
                  setChartTab(guide.chart);
                }}
              >
                اعرضه الآن
              </Button>
            </div>
          </div>
        </LabPanel>
      )}

      {/* Main Analysis Tabs */}
      <LabPanel>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="أقسام التحليل الإحصائي"
              value={tab}
              onChange={(v) => setTab(v as StatsTab)}
              options={[
                { id: 'summary', label: 'الملخص والشرح' },
                { id: 'charts', label: 'الرسوم والانحدار' },
                { id: 'pivot', label: 'الجدول المحوري (Pivot)' },
                { id: 'quiz', label: 'اختبار الفهم (8 أسئلة)' },
              ]}
            />
            {activeNumCol && tab === 'summary' && (
              <Button type="button" size="sm" variant="outline" onClick={handleExportSummaryCsv} className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> تصدير الملخص CSV
              </Button>
            )}
          </div>

          {tab === 'summary' && (
            activeNumCol && stats.n > 0 ? (
              <div className="space-y-4">
                <LabReadouts
                  items={[
                    { label: 'المتوسط الحسابي (Mean)', value: fmt(stats.mean, 2), tone: 'primary' },
                    { label: 'الوسيط (Median)', value: fmt(stats.median, 2), tone: 'gold' },
                    { label: 'الانحراف المعياري (s)', value: fmt(stats.sampleStdDev, 2), tone: 'success' },
                    { label: 'المدى الربيعي (IQR)', value: fmt(stats.iqr, 2), tone: 'warning' },
                  ]}
                />

                {/* Plain explanations applied to the student's actual data */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-background p-3.5 text-xs leading-relaxed">
                    <div className="font-black text-foreground">النزعة المركزية لـ «{activeNumCol.name}»</div>
                    <ul className="mt-2 space-y-1.5 text-muted-foreground">
                      <li>
                        <strong className="text-foreground">المتوسط ({fmt(stats.mean, 2)}):</strong> لو وزّعنا مجموع قيم «{activeNumCol.name}» ({fmt(stats.sum, 1)}) بالتساوي على {stats.n} سجلا، لنال كل سجل {fmt(stats.mean, 2)}.
                      </li>
                      <li>
                        <strong className="text-foreground">الوسيط ({fmt(stats.median, 2)}):</strong> نصف القيم أصغر من أو تساوي {fmt(stats.median, 2)} والنصف الآخر أكبر منها؛{' '}
                        {Math.abs(stats.mean - stats.median) > (stats.sampleStdDev || 0) * 0.35
                          ? 'الفرق الملحوظ بين المتوسط والوسيط يشير إلى وجود التواء أو قيم متطرفة.'
                          : 'تقارب المتوسط والوسيط يدل على توزيع متوازن نسبيا.'}
                      </li>
                      <li>
                        <strong className="text-foreground">المنوال (Mode):</strong>{' '}
                        {stats.modes.length > 0 ? `أكثر قيمة تكرارا هي ${stats.modes.map((m) => fmt(m)).join(' و')}.` : 'لم تتكرر أي قيمة أكثر من مرة.'}
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-border bg-background p-3.5 text-xs leading-relaxed">
                    <div className="font-black text-foreground">التشتت والقيم الشاذة لـ «{activeNumCol.name}»</div>
                    <ul className="mt-2 space-y-1.5 text-muted-foreground">
                      <li>
                        <strong className="text-foreground">النطاق (Range = {fmt(stats.range, 2)}):</strong> تمتد القيم من الأدنى {fmt(stats.min, 2)} إلى الأعلى {fmt(stats.max, 2)}.
                      </li>
                      <li>
                        <strong className="text-foreground">الربيعيات (QUARTILE.INC):</strong> يقع 50% الوسطى من البيانات بين <code dir="ltr" className="font-mono">Q1={fmt(stats.q1, 2)}</code> و<code dir="ltr" className="font-mono">Q3={fmt(stats.q3, 2)}</code>.
                      </li>
                      <li>
                        <strong className="text-foreground">التباين والانحراف:</strong> للعينة <code dir="ltr" className="font-mono">s²={fmt(stats.sampleVariance, 2)}، s={fmt(stats.sampleStdDev, 2)}</code> · وللمجتمع <code dir="ltr" className="font-mono">σ²={fmt(stats.populationVariance, 2)}، σ={fmt(stats.populationStdDev, 2)}</code>.
                      </li>
                      <li>
                        <strong className="text-foreground">القيم الشاذة (1.5 IQR):</strong>{' '}
                        {outlierInfo.values.length === 0
                          ? `لا توجد قيم خارج السياج [${fmt(outlierInfo.lowerFence, 1)} ، ${fmt(outlierInfo.upperFence, 1)}].`
                          : `رُصدت ${outlierInfo.values.length} قيمة شاذة: ${outlierInfo.values.map((v) => fmt(v)).join('، ')}.`}
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Data preview table */}
                <div className="relative overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/70 font-black text-muted-foreground">
                      <tr>
                        <th className="px-2.5 py-2 text-center">#</th>
                        {table.columns.map((c) => (
                          <th key={c.name} className="px-2.5 py-2 text-start">
                            {c.name} <span className="text-[10px] font-normal">({c.type === 'number' ? 'رقم' : 'نص'})</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {table.rawRows.slice(0, 12).map((row, ri) => (
                        <tr key={ri}>
                          <td className="px-2.5 py-1.5 text-center font-mono text-muted-foreground" dir="ltr">{ri + 1}</td>
                          {row.map((cell, ci) => {
                            const bad = table.columns[ci]?.type === 'number' && cell.trim() !== '' && parseNumberCell(cell) === null;
                            return (
                              <td
                                key={ci}
                                className={
                                  bad
                                    ? 'bg-destructive/10 px-2.5 py-1.5 font-bold text-destructive'
                                    : cell.trim() === ''
                                      ? 'bg-warning/10 px-2.5 py-1.5 text-warning'
                                      : 'px-2.5 py-1.5 text-foreground'
                                }
                              >
                                {cell.trim() === '' ? '(فارغ)' : cell}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {table.rawRows.length > 12 && (
                  <p className="text-[11px] text-muted-foreground">يُعرض أول 12 صفا من أصل {table.rawRows.length} صفا، بينما تشمل الحسابات جميع الصفوف.</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">أدخل جدولا يحتوي على عمود رقمي واحد على الأقل لعرض الإحصاءات الوصفية.</p>
            )
          )}

          {tab === 'charts' && (
            <div className="space-y-4">
              <LabChoice
                label="نوع المخطط الإحصائي"
                value={chartTab}
                onChange={(v) => setChartTab(v as ChartSubTab)}
                options={[
                  { id: 'histogram', label: 'مدرج تكراري (Histogram)' },
                  { id: 'boxplot', label: 'مخطط الصندوق (Box Plot)' },
                  { id: 'scatter', label: 'الانتشار والانحدار (Scatter)' },
                  { id: 'bar', label: 'أعمدة الفئات (Bar)' },
                ]}
              />

              {chartTab === 'histogram' && (
                activeNumCol && colAValues.length > 0 ? (
                  <HistogramChart colName={activeNumCol.name} values={colAValues} />
                ) : (
                  <p className="text-sm text-muted-foreground">اختر عمودا رقميا لعرض المدرج التكراري.</p>
                )
              )}

              {chartTab === 'boxplot' && (
                activeNumCol && stats.n > 0 ? (
                  <BoxPlotChart colName={activeNumCol.name} stats={stats} outlierInfo={outlierInfo} values={colAValues} />
                ) : (
                  <p className="text-sm text-muted-foreground">اختر عمودا رقميا لعرض مخطط الصندوق.</p>
                )
              )}

              {chartTab === 'scatter' && (
                scatterData && scatterData.xs.length >= 2 ? (
                  <ScatterRegressionChart
                    xName={scatterData.xName}
                    yName={scatterData.yName}
                    xs={scatterData.xs}
                    ys={scatterData.ys}
                    reg={scatterData.reg}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">يحتاج مخطط الانتشار إلى عمودين رقميين مختلفين على الأقل (مثل ساعات الدراسة والعلامة).</p>
                )
              )}

              {chartTab === 'bar' && (
                effectiveCatCol && catFreq.length > 0 ? (
                  <CategoryBarChart colName={effectiveCatCol.name} items={catFreq} />
                ) : (
                  <p className="text-sm text-muted-foreground">لا توجد فئات للعرض في العمود المختار.</p>
                )
              )}
            </div>
          )}

          {tab === 'pivot' && <StatsPivotPanel table={table} />}

          {tab === 'quiz' && <StatsQuizPanel />}
        </div>
      </LabPanel>
    </div>
  );
};

export default StatisticsLab;
