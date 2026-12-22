import React, { useState } from 'react';
import { CheckCircle2, Eye, KeyRound, Lightbulb, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { NORMALISATION_EXERCISES, checkNormalisationExercise } from './erd-normalise';
import type { NormalFormRule } from './erd-normalise';

export const ErdNormalisePanel: React.FC = () => {
  const practice = useToolPractice();
  const [idx, setIdx] = useState(0);
  const [chosenRule, setChosenRule] = useState<NormalFormRule | null>(null);
  const [chosenCols, setChosenCols] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ passed: boolean; message: string } | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  const ex = NORMALISATION_EXERCISES[idx];

  const selectExercise = (nextIdx: number) => {
    setIdx(nextIdx);
    setChosenRule(null);
    setChosenCols([]);
    setShowHint(false);
    setShowSolution(false);
    setFeedback(null);
  };

  const toggleCol = (col: string) => {
    setChosenCols((prev) => (prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]));
  };

  const handleCheck = () => {
    const res = checkNormalisationExercise(ex, chosenRule, chosenCols);
    setFeedback({ passed: res.passed, message: res.message });
    practice.attempt(ex.id, res.passed);
    if (res.passed && !solvedIds.includes(ex.id)) {
      setSolvedIds((prev) => [...prev, ex.id]);
    }
  };

  const handleHint = () => {
    setShowHint(true);
    practice.skip(ex.id);
  };

  const handleSolution = () => {
    setShowSolution(true);
    setChosenRule(ex.brokenRule);
    setChosenCols([...ex.columnsToMove]);
    practice.skip(ex.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-muted/40 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-foreground">
          <Trophy className="h-4 w-4 text-gold" />
          <span>تدريب على التطبيع (Normalisation: 1NF · 2NF · 3NF)</span>
        </div>
        <span className="font-mono font-bold text-primary" dir="ltr">
          {solvedIds.length} / {NORMALISATION_EXERCISES.length}
        </span>
      </div>

      {/* Exercise picker */}
      <div className="grid gap-2 sm:grid-cols-3">
        {NORMALISATION_EXERCISES.map((item, i) => {
          const solved = solvedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectExercise(i)}
              className={cn(
                'flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                i === idx
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-foreground hover:border-primary/40',
              )}
            >
              <span>{i + 1}. {item.title}</span>
              {solved && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="تم الحل" />}
            </button>
          );
        })}
      </div>

      <LabPanel title={`التمرين ${idx + 1}: ${ex.title}`}>
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-foreground">{ex.scenario}</p>

          <div className="text-xs text-muted-foreground">
            الجدول: <code dir="ltr" className="font-mono font-bold text-foreground">{ex.tableName}</code> · المفتاح الأساسي:{' '}
            <code dir="ltr" className="rounded bg-accent px-1.5 py-0.5 font-mono font-bold text-accent-foreground">
              ({ex.primaryKey.join(', ')})
            </code>
          </div>

          {/* Sample table */}
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted/70 font-mono text-muted-foreground" dir="ltr">
                <tr>
                  {ex.columns.map((col) => {
                    const isPk = ex.primaryKey.includes(col);
                    return (
                      <th key={col} className="px-3 py-2 text-left font-black">
                        <span className="inline-flex items-center gap-1">
                          {isPk && <KeyRound className="h-3 w-3 text-primary" />}
                          {col}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {ex.sampleRows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-foreground">
                        {cell || <span className="text-muted-foreground">(فارغ)</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Step 1: Select broken rule */}
          <div className="space-y-2">
            <div className="text-xs font-black text-foreground">1) ما قاعدة التطبيع المخالفة في هذا الجدول؟</div>
            <LabChoice
              label="قاعدة التطبيع المخالفة"
              value={chosenRule ?? ''}
              onChange={(v) => setChosenRule(v as NormalFormRule)}
              options={[
                { id: '1NF', label: '1NF (الذرية وعدم تكرار المجموعات)' },
                { id: '2NF', label: '2NF (منع الاعتماد الجزئي على مفتاح مركب)' },
                { id: '3NF', label: '3NF (منع الاعتماد المتعدي على عمود غير مفتاحي)' },
              ]}
            />
          </div>

          {/* Step 2: Select columns to move */}
          <div className="space-y-2">
            <div className="text-xs font-black text-foreground">2) اختر العمود أو الأعمدة التي يجب نقلها إلى جدول جديد:</div>
            <div className="flex flex-wrap gap-2" dir="ltr">
              {ex.columns.map((col) => {
                const isPk = ex.primaryKey.includes(col);
                const checked = chosenCols.includes(col);
                return (
                  <label
                    key={col}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition',
                      checked
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-foreground hover:border-primary/40',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCol(col)}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    <span>{col}{isPk ? ' (PK)' : ''}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={handleCheck}>تحقّق من الحل</Button>
            <Button type="button" size="sm" variant="outline" onClick={handleHint} className="gap-1.5">
              <Lightbulb className="h-3.5 w-3.5" /> تلميح
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleSolution} className="gap-1.5">
              <Eye className="h-3.5 w-3.5" /> اعرض الحل
            </Button>
          </div>

          {showHint && (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
              <strong>تلميح:</strong> {ex.hint}
            </div>
          )}

          {showSolution && (
            <div className="rounded-xl border border-border bg-muted/60 p-3 text-xs space-y-1 text-foreground">
              <div><strong>القاعدة المخالفة:</strong> <code dir="ltr" className="font-mono font-bold text-primary">{ex.brokenRule}</code></div>
              <div><strong>الأعمدة المنقولة:</strong> <code dir="ltr" className="font-mono font-bold">{ex.columnsToMove.join(', ')}</code></div>
              <div><strong>الجدول الجديد الناتج:</strong> <code dir="ltr" className="font-mono font-bold text-success">{ex.newTableName}</code></div>
              <p className="text-muted-foreground">{ex.explanation}</p>
            </div>
          )}

          {feedback && (
            <div
              aria-live="polite"
              className={cn(
                'rounded-xl border p-3 text-xs font-bold leading-relaxed',
                feedback.passed
                  ? 'border-success/50 bg-success/10 text-success'
                  : 'border-destructive/50 bg-destructive/10 text-destructive',
              )}
            >
              <div>{feedback.passed ? '✓ ' : '✗ '}{feedback.message}</div>
              {feedback.passed && (
                <div className="mt-1.5 font-mono text-foreground" dir="ltr">
                  الجدول الجديد: {ex.newTableName}
                </div>
              )}
            </div>
          )}
        </div>
      </LabPanel>
    </div>
  );
};
