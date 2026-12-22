import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Scale, ShieldAlert, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts, LabSlider, fmt } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { AI_QUIZ, ETHICS_CASES } from './ai-data';
import { metrics } from './ai-models';

export const AiEthicsSection: React.FC = () => {
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [minorityPct, setMinorityPct] = useState(5);
  const [modelStrategy, setModelStrategy] = useState<'naive' | 'balanced'>('naive');

  // Interactive imbalanced dataset simulation (200 samples)
  const imbalanceStats = useMemo(() => {
    const total = 200;
    const minorityCount = Math.max(2, Math.round((total * minorityPct) / 100));
    const majorityCount = total - minorityCount;
    const actual: number[] = [
      ...Array.from({ length: majorityCount }, () => 0),
      ...Array.from({ length: minorityCount }, () => 1),
    ];
    let predicted: number[];
    if (modelStrategy === 'naive') {
      // Naive model always predicts majority class 0
      predicted = Array.from({ length: total }, () => 0);
    } else {
      // Balanced model detects ~85% of minority with ~8% false positives on majority
      const fp = Math.round(majorityCount * 0.08);
      const tp = Math.max(1, Math.round(minorityCount * 0.85));
      predicted = [
        ...Array.from({ length: majorityCount - fp }, () => 0),
        ...Array.from({ length: fp }, () => 1),
        ...Array.from({ length: tp }, () => 1),
        ...Array.from({ length: minorityCount - tp }, () => 0),
      ];
    }
    return {
      total,
      minorityCount,
      majorityCount,
      m: metrics(actual, predicted, 1),
    };
  }, [minorityPct, modelStrategy]);

  return (
    <div className="space-y-4">
      {/* Interactive Imbalanced Data Demo */}
      <LabPanel title="تجربة تفاعلية: فخ الدقة في البيانات غير المتوازنة (Imbalanced Data)">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            تخيّل 200 عينة فحص فيها نسبة قليلة من الحالات الحرجة (الفئة الأقلية). قارن بين «نموذج ساذج» يتوقّع الأغلبية دائما، و«نموذج متوازن» يراعي الفئة الأقلية.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <LabSlider
              label="نسبة الفئة الأقلية في البيانات"
              value={minorityPct}
              min={2}
              max={50}
              step={1}
              unit="%"
              onChange={setMinorityPct}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={modelStrategy === 'naive' ? 'default' : 'outline'}
                onClick={() => setModelStrategy('naive')}
              >
                نموذج ساذج (يتوقع الأغلبية دائما)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={modelStrategy === 'balanced' ? 'default' : 'outline'}
                onClick={() => setModelStrategy('balanced')}
              >
                نموذج متوازن (يوازن الأوزان)
              </Button>
            </div>
          </div>
          <LabReadouts
            items={[
              { label: 'الدقة الإجمالية (Accuracy)', value: `${fmt(imbalanceStats.m.accuracy * 100, 1)}%` },
              {
                label: 'استدعاء الأقلية (Recall)',
                value: `${fmt(imbalanceStats.m.recall * 100, 1)}%`,
                tone: imbalanceStats.m.recall < 0.2 ? 'destructive' : 'success',
              },
              { label: 'ضبط الأقلية (Precision)', value: `${fmt(imbalanceStats.m.precision * 100, 1)}%`, tone: 'gold' },
              { label: 'مقياس F1 للأقلية', value: `${fmt(imbalanceStats.m.f1 * 100, 1)}%`, tone: imbalanceStats.m.f1 < 0.2 ? 'destructive' : 'primary' },
            ]}
          />
          {modelStrategy === 'naive' && (
            <div className="flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive" aria-live="polite">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                انتبه: حقق النموذج الساذج دقة إجمالية {fmt(imbalanceStats.m.accuracy * 100, 1)}% لكنه فشل في اكتشاف جميع حالات الفئة الأقلية ({imbalanceStats.minorityCount} حالات) فكان الاستدعاء 0%!
              </span>
            </div>
          )}
        </div>
      </LabPanel>

      {/* 6 Ethics Cases */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ETHICS_CASES.map((c, idx) => {
          const picked = decisions[c.id];
          return (
            <LabPanel key={c.id} title={`${idx + 1}. ${c.title}`}>
              <div className="space-y-3">
                <div className="text-[11px] font-bold text-muted-foreground" dir="ltr">{c.en}</div>
                <p className="text-xs leading-relaxed text-foreground">{c.scenario}</p>
                <div className="space-y-1.5" role="radiogroup" aria-label={c.title}>
                  {c.options.map((opt) => {
                    const isPicked = picked === opt.id;
                    const isRec = opt.id === c.recommendedId;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        onClick={() => setDecisions((d) => ({ ...d, [c.id]: opt.id }))}
                        className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          !picked
                            ? 'border-border bg-background text-foreground hover:border-primary'
                            : isPicked && isRec
                              ? 'border-success bg-success/10 text-success'
                              : isPicked && !isRec
                                ? 'border-warning bg-warning/10 text-warning'
                                : isRec
                                  ? 'border-success/50 bg-success/5 text-foreground'
                                  : 'border-border bg-background text-muted-foreground'
                        }`}
                      >
                        <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <div className="rounded-xl border border-border bg-accent/40 p-3 text-xs leading-relaxed text-foreground" aria-live="polite">
                    <div className="mb-1 font-black text-accent-foreground">المناقشة الأخلاقية:</div>
                    {c.discussion}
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

export const AiQuizSection: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = AI_QUIZ.filter((q) => answers[q.id] === q.correctIndex).length;

  const choose = (qId: string, optionIdx: number, correctIdx: number) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    attempt(qId, optionIdx === correctIdx);
  };

  const revealHint = (qId: string) => {
    if (shownHints[qId]) return;
    setShownHints((prev) => ({ ...prev, [qId]: true }));
    if (answers[qId] === undefined) skip(qId);
  };

  return (
    <div className="space-y-4">
      <LabReadouts
        items={[
          { label: 'الأسئلة المجابة', value: `${answeredCount}/${AI_QUIZ.length}` },
          { label: 'الإجابات الصحيحة', value: String(correctCount), tone: 'success' },
          { label: 'نسبة الإتقان', value: answeredCount > 0 ? `${fmt((correctCount / answeredCount) * 100, 0)}%` : '—', tone: 'gold' },
          { label: 'المتبقي', value: String(AI_QUIZ.length - answeredCount), tone: 'primary' },
        ]}
      />

      <div className="space-y-3">
        {AI_QUIZ.map((q, idx) => {
          const picked = answers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === q.correctIndex;
          return (
            <LabPanel key={q.id} title={`السؤال ${idx + 1} من ${AI_QUIZ.length}`}>
              <div className="space-y-3">
                <p className="text-sm font-bold leading-relaxed text-foreground">{q.question}</p>
                {!isAnswered && (
                  <Button type="button" size="sm" variant="outline" onClick={() => revealHint(q.id)} className="gap-1.5 text-xs">
                    <HelpCircle className="h-3.5 w-3.5" /> إظهار تلميح
                  </Button>
                )}
                {shownHints[q.id] && !isAnswered && (
                  <p className="rounded-xl border border-border bg-accent/50 p-2.5 text-xs text-accent-foreground">
                    تلميح: {q.hint}
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const selected = picked === oi;
                    const right = oi === q.correctIndex;
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => choose(q.id, oi, q.correctIndex)}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          !isAnswered
                            ? 'border-border bg-background text-foreground hover:border-primary'
                            : right
                              ? 'border-success bg-success/10 text-success'
                              : selected
                                ? 'border-destructive bg-destructive/10 text-destructive'
                                : 'border-border bg-background text-muted-foreground opacity-70'
                        }`}
                      >
                        {isAnswered && right && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                        {isAnswered && selected && !right && <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <div
                    className={`rounded-xl border p-3 text-xs leading-relaxed ${
                      isCorrect ? 'border-success/40 bg-success/10 text-foreground' : 'border-destructive/40 bg-destructive/10 text-foreground'
                    }`}
                    aria-live="polite"
                  >
                    <span className="font-black">{isCorrect ? 'إجابة صحيحة: ' : 'إجابة غير صحيحة: '}</span>
                    {q.explanation}
                  </div>
                )}
              </div>
            </LabPanel>
          );
        })}
      </div>

      {answeredCount > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setAnswers({});
              setShownHints({});
            }}
          >
            إعادة الاختبار للتدريب
          </Button>
        </div>
      )}
    </div>
  );
};
