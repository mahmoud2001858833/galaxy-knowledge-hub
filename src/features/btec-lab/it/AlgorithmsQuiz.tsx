import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import { ALGO_QUIZ } from './algorithms';

interface AlgorithmsQuizProps {
  onAttempt: (item: string, correct: boolean) => void;
  onSkip: (item: string) => void;
}

export const AlgorithmsQuiz: React.FC<AlgorithmsQuizProps> = ({ onAttempt, onSkip }) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = ALGO_QUIZ.filter((q) => answers[q.id] === q.correctIndex).length;

  const choose = (qId: string, optIdx: number, correctIdx: number) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
    onAttempt(qId, optIdx === correctIdx);
  };

  const revealHint = (qId: string) => {
    setHintsShown((prev) => ({ ...prev, [qId]: true }));
    onSkip(qId);
  };

  return (
    <LabPanel title="اختبار الخوارزميات (8 أسئلة)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
            <Trophy className="h-3.5 w-3.5 text-gold" />
            النتيجة: {correctCount} من {ALGO_QUIZ.length} (أجبت عن {answeredCount})
          </div>
          {answeredCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setAnswers({});
                setHintsShown({});
              }}
              className="gap-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة الاختبار
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {ALGO_QUIZ.map((q, qi) => {
            const picked = answers[q.id];
            const isAnswered = picked !== undefined;
            const isRight = picked === q.correctIndex;

            return (
              <div key={q.id} className="space-y-2.5 rounded-2xl border border-border bg-background p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-black text-foreground">
                    {qi + 1}. {q.question}
                  </p>
                  {!isAnswered && !hintsShown[q.id] && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 shrink-0 gap-1 px-2 text-xs text-muted-foreground"
                      onClick={() => revealHint(q.id)}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      تلميح
                    </Button>
                  )}
                </div>

                {hintsShown[q.id] && !isAnswered && (
                  <p className="rounded-xl border border-gold/40 bg-accent/50 px-3 py-1.5 text-xs text-accent-foreground">
                    تلميح: {q.hint}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const isChoice = picked === oi;
                    const showCorrect = isAnswered && oi === q.correctIndex;
                    const showWrong = isAnswered && isChoice && !isRight;
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => choose(q.id, oi, q.correctIndex)}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          showCorrect
                            ? 'border-success bg-success/15 text-success'
                            : showWrong
                              ? 'border-destructive bg-destructive/15 text-destructive'
                              : isAnswered
                                ? 'border-border bg-card/50 text-muted-foreground opacity-70'
                                : 'border-border bg-card text-foreground hover:border-primary/60',
                        )}
                      >
                        <span>{opt}</span>
                        {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" aria-label="إجابة صحيحة" />}
                        {showWrong && <XCircle className="h-4 w-4 shrink-0" aria-label="إجابة خاطئة" />}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <p
                    aria-live="polite"
                    className={cn(
                      'rounded-xl px-3 py-2 text-xs leading-relaxed',
                      isRight ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
                    )}
                  >
                    <strong>{isRight ? 'إجابة صحيحة: ' : 'التوضيح: '}</strong>
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </LabPanel>
  );
};
