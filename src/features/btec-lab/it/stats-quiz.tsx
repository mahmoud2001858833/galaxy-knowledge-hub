import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import type { ParsedTable, PivotAgg } from './statistics';
import { STATS_QUIZ, pivot } from './statistics';

interface PivotPanelProps {
  table: ParsedTable;
}

export const StatsPivotPanel: React.FC<PivotPanelProps> = ({ table }) => {
  const textCols = table.columns.filter((c) => c.type === 'text');
  const numCols = table.columns.filter((c) => c.type === 'number');

  const [byCol, setByCol] = useState<string>(textCols[0]?.name ?? table.headers[0] ?? '');
  const [valCol, setValCol] = useState<string>(numCols[0]?.name ?? table.headers[0] ?? '');
  const [agg, setAgg] = useState<PivotAgg>('avg');

  const effectiveBy = table.headers.includes(byCol) ? byCol : (textCols[0]?.name ?? table.headers[0] ?? '');
  const effectiveVal = table.headers.includes(valCol) ? valCol : (numCols[0]?.name ?? table.headers[0] ?? '');

  const rows = useMemo(
    () => (effectiveBy && effectiveVal ? pivot(table.rows, effectiveBy, effectiveVal, agg) : []),
    [table.rows, effectiveBy, effectiveVal, agg],
  );

  if (table.headers.length === 0) {
    return <p className="text-sm text-muted-foreground">أدخل جدولا يحتوي على بيانات أولا لإنشاء جدول محوري.</p>;
  }

  const aggLabel: Record<PivotAgg, string> = {
    sum: 'المجموع (Sum)',
    avg: 'المتوسط (Average)',
    count: 'العدد (Count)',
    min: 'الأدنى (Min)',
    max: 'الأعلى (Max)',
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="pivot-by" className="block text-xs font-bold text-foreground">تجميع حسب (Group By)</label>
          <select
            id="pivot-by"
            value={effectiveBy}
            onChange={(e) => setByCol(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {table.headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="pivot-val" className="block text-xs font-bold text-foreground">عمود القيم (Value)</label>
          <select
            id="pivot-val"
            value={effectiveVal}
            onChange={(e) => setValCol(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {table.headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="pivot-agg" className="block text-xs font-bold text-foreground">العملية (Aggregation)</label>
          <select
            id="pivot-agg"
            value={agg}
            onChange={(e) => setAgg(e.target.value as PivotAgg)}
            className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="avg">المتوسط (Average)</option>
            <option value="sum">المجموع (Sum)</option>
            <option value="count">العدد (Count)</option>
            <option value="min">الأدنى (Min)</option>
            <option value="max">الأعلى (Max)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/70 text-xs font-black text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-start">{effectiveBy}</th>
              <th className="px-3 py-2 text-center">عدد السجلات</th>
              <th className="px-3 py-2 text-start">{aggLabel[agg]} — {effectiveVal}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="px-3 py-2 font-bold text-foreground">{r.key}</td>
                <td className="px-3 py-2 text-center font-mono text-muted-foreground" dir="ltr">{r.count}</td>
                <td className="px-3 py-2 font-mono font-bold text-primary" dir="ltr">
                  {Number.isFinite(r.result) ? fmt(r.result, 2) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const StatsQuizPanel: React.FC = () => {
  const practice = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const correctCount = STATS_QUIZ.filter(
    (q) => submitted[q.id] && answers[q.id] === q.correctIndex && !revealed[q.id],
  ).length;
  const answeredCount = STATS_QUIZ.filter((q) => submitted[q.id] || revealed[q.id]).length;

  const handleSubmit = (qId: string, correctIndex: number) => {
    const picked = answers[qId];
    if (picked === undefined || submitted[qId]) return;
    setSubmitted((prev) => ({ ...prev, [qId]: true }));
    practice.attempt(qId, picked === correctIndex);
  };

  const handleReveal = (qId: string) => {
    if (!submitted[qId]) {
      practice.skip(qId);
    }
    setRevealed((prev) => ({ ...prev, [qId]: true }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-muted/40 px-4 py-2.5 text-xs">
        <span className="font-bold text-foreground">اختبار الفهم الإحصائي (8 أسئلة)</span>
        <span className="font-mono font-bold text-primary" dir="ltr">
          {correctCount} / {STATS_QUIZ.length} ({answeredCount} مجاب)
        </span>
      </div>

      <div className="space-y-3">
        {STATS_QUIZ.map((q, qi) => {
          const picked = answers[q.id];
          const isDone = Boolean(submitted[q.id]);
          const isShown = Boolean(revealed[q.id]);
          const isRight = isDone && picked === q.correctIndex;

          return (
            <LabPanel key={q.id} className="p-4">
              <div className="space-y-3">
                <div className="text-sm font-black text-foreground">
                  {qi + 1}. {q.question}
                </div>
                <div role="radiogroup" aria-label={`خيارات السؤال ${qi + 1}`} className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const selected = picked === oi;
                    const showCorrect = (isDone || isShown) && oi === q.correctIndex;
                    const showWrong = isDone && selected && oi !== q.correctIndex;
                    return (
                      <button
                        key={oi}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isDone || isShown}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-xl border p-2.5 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          showCorrect
                            ? 'border-success bg-success/10 text-success'
                            : showWrong
                              ? 'border-destructive bg-destructive/10 text-destructive'
                              : selected
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        <span>{opt}</span>
                        {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {showWrong && <XCircle className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {!isDone && !isShown && (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" disabled={picked === undefined} onClick={() => handleSubmit(q.id, q.correctIndex)}>
                      تحقّق
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => handleReveal(q.id)} className="gap-1.5">
                      <Eye className="h-3.5 w-3.5" /> اعرض الإجابة
                    </Button>
                  </div>
                )}

                {(isDone || isShown) && (
                  <div
                    aria-live="polite"
                    className={cn(
                      'rounded-xl border p-2.5 text-xs leading-relaxed',
                      isRight
                        ? 'border-success/40 bg-success/10 text-foreground'
                        : isShown && !isDone
                          ? 'border-border bg-muted/60 text-foreground'
                          : 'border-destructive/40 bg-destructive/10 text-foreground',
                    )}
                  >
                    <strong className={isRight ? 'text-success' : isDone ? 'text-destructive' : 'text-primary'}>
                      {isRight ? 'إجابة صحيحة! ' : isDone ? 'إجابة غير دقيقة. ' : 'الإجابة الصحيحة: '}
                    </strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            </LabPanel>
          );
        })}
      </div>
    </div>
  );
};
