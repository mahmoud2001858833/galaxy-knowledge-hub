import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  CRITICAL_PATH_QUIZ,
  type GanttTaskInput,
  type ScheduledTask,
} from './gantt-schedule';

interface GanttKanbanProps {
  tasks: GanttTaskInput[];
  scheduled: ScheduledTask[];
  onUpdateDone: (taskId: string, done: number) => void;
}

const COLUMNS = [
  { id: 'todo', title: 'لم تبدأ', filter: (d: number) => d === 0, targetDone: 0 },
  { id: 'doing', title: 'قيد التنفيذ', filter: (d: number) => d > 0 && d < 100, targetDone: 50 },
  { id: 'done', title: 'مكتملة', filter: (d: number) => d >= 100, targetDone: 100 },
] as const;

export const GanttKanbanBoard: React.FC<GanttKanbanProps> = ({ tasks, scheduled, onUpdateDone }) => {
  const schedById = new Map(scheduled.map((s) => [s.id, s]));

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {COLUMNS.map((col) => {
        const items = tasks.filter((t) => col.filter(t.done ?? 0));
        return (
          <LabPanel key={col.id} title={`${col.title} (${items.length})`}>
            <div className="space-y-2.5">
              {items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  لا توجد مهام في هذا العمود.
                </p>
              ) : (
                items.map((t) => {
                  const s = schedById.get(t.id);
                  return (
                    <div key={t.id} className="rounded-2xl border border-border bg-background p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-black text-foreground">{t.name}</div>
                        {s?.critical && (
                          <span className="shrink-0 rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-black text-destructive">
                            مسار حرج
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {t.owner && <span>المسؤول: {t.owner}</span>}
                        <span className="font-mono" dir="ltr">
                          {t.days === 0 ? 'معلم' : `${t.days}d`} · {t.done ?? 0}%
                        </span>
                        {s && <span className="font-mono" dir="ltr">{s.start} → {s.end}</span>}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {COLUMNS.filter((c) => c.id !== col.id).map((dest) => (
                          <Button
                            key={dest.id}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => onUpdateDone(t.id, dest.targetDone)}
                          >
                            انقل إلى «{dest.title}»
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </LabPanel>
        );
      })}
    </div>
  );
};

export const GanttCriticalQuiz: React.FC = () => {
  const practice = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = CRITICAL_PATH_QUIZ.filter((q) => answers[q.id] === q.answerIndex).length;

  const choose = (qId: string, optionIdx: number, answerIdx: number) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    if (!hintsShown[qId]) {
      practice.attempt(qId, optionIdx === answerIdx);
    }
  };

  const showHint = (qId: string) => {
    if (!hintsShown[qId] && answers[qId] === undefined) {
      practice.skip(qId);
    }
    setHintsShown((prev) => ({ ...prev, [qId]: true }));
  };

  const resetQuiz = () => {
    setAnswers({});
    setHintsShown({});
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="text-sm font-black text-foreground">
          اختبار المسار الحرج (6 أسئلة مشروحة)
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-muted-foreground">
            النتيجة: <span className="font-mono text-primary" dir="ltr">{correctCount}/{CRITICAL_PATH_QUIZ.length}</span>
          </span>
          {answeredCount > 0 && (
            <Button type="button" size="sm" variant="outline" onClick={resetQuiz}>
              إعادة الاختبار
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {CRITICAL_PATH_QUIZ.map((q, idx) => {
          const picked = answers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === q.answerIndex;
          return (
            <LabPanel key={q.id} title={`السؤال ${idx + 1} من ${CRITICAL_PATH_QUIZ.length}`}>
              <div className="space-y-3">
                <p className="text-sm font-bold leading-relaxed text-foreground">{q.prompt}</p>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const selected = picked === oi;
                    const right = isAnswered && oi === q.answerIndex;
                    const wrong = isAnswered && selected && !right;
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => choose(q.id, oi, q.answerIndex)}
                        className={
                          right
                            ? 'flex w-full items-center justify-between rounded-xl border border-success bg-success/10 px-3 py-2 text-right text-xs font-bold text-success'
                            : wrong
                              ? 'flex w-full items-center justify-between rounded-xl border border-destructive bg-destructive/10 px-3 py-2 text-right text-xs font-bold text-destructive'
                              : 'flex w-full items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-right text-xs font-bold text-foreground transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-75'
                        }
                      >
                        <span>{opt}</span>
                        {right && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {wrong && <XCircle className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {!isAnswered && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => showHint(q.id)} className="gap-1.5 text-xs">
                    <HelpCircle className="h-3.5 w-3.5" />
                    تلميح
                  </Button>
                )}

                <div aria-live="polite">
                  {hintsShown[q.id] && !isAnswered && (
                    <p className="rounded-xl border border-gold/40 bg-accent/40 p-2.5 text-xs text-foreground">
                      تلميح: {q.hint}
                    </p>
                  )}
                  {isAnswered && (
                    <p className="rounded-xl border border-border bg-muted/40 p-2.5 text-xs leading-relaxed text-muted-foreground">
                      <span className={isCorrect ? 'font-black text-success' : 'font-black text-destructive'}>
                        {isCorrect ? 'صحيح: ' : 'التفسير: '}
                      </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            </LabPanel>
          );
        })}
      </div>
    </div>
  );
};
