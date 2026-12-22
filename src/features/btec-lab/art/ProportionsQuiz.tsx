import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { PROPORTIONS_QUIZ, type ProportionsQuestion } from './proportions';

interface QuizAnswer {
  picked: number;
  correct: boolean;
}

const MiniDiagram: React.FC<{ kind: ProportionsQuestion['diagram'] }> = ({ kind }) => {
  if (kind.startsWith('face')) {
    return (
      <svg viewBox="0 0 260 260" className="mx-auto block h-56 w-56 rounded-2xl bg-card" role="img" aria-label="رسم توضيحي لمسألة نسب الوجه">
        <ellipse cx={130} cy={130} rx={64} ry={88} className="fill-primary/10 stroke-foreground" strokeWidth={2} />
        <line x1={130} y1={34} x2={130} y2={226} style={{ stroke: 'hsl(var(--gold))' }} strokeDasharray="4 4" strokeWidth={1.4} />
        {kind === 'face-eyes' && (
          <>
            <line x1={48} y1={130} x2={212} y2={130} className="stroke-primary" strokeWidth={2} />
            <text x={218} y={134} className="fill-primary text-[11px] font-black">؟</text>
          </>
        )}
        {kind === 'face-five' && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <line key={i} x1={66 + i * 25.6} y1={110} x2={66 + i * 25.6} y2={150} className="stroke-primary" strokeWidth={1.4} strokeDasharray="3 3" />
            ))}
            <ellipse cx={104} cy={130} rx={11} ry={5} className="fill-card stroke-foreground" strokeWidth={1.6} />
            <ellipse cx={156} cy={130} rx={11} ry={5} className="fill-card stroke-foreground" strokeWidth={1.6} />
          </>
        )}
        {kind === 'face-ear' && (
          <>
            <line x1={52} y1={112} x2={208} y2={112} style={{ stroke: 'hsl(var(--chart-2))' }} strokeDasharray="4 3" strokeWidth={1.5} />
            <line x1={52} y1={164} x2={208} y2={164} style={{ stroke: 'hsl(var(--chart-2))' }} strokeDasharray="4 3" strokeWidth={1.5} />
            <path d="M 66 114 C 52 114, 52 162, 66 162" fill="none" className="stroke-primary" strokeWidth={2.5} />
            <path d="M 194 114 C 208 114, 208 162, 194 162" fill="none" className="stroke-primary" strokeWidth={2.5} />
          </>
        )}
        {kind === 'face-child' && (
          <>
            <circle cx={130} cy={112} r={58} fill="none" className="stroke-primary" strokeDasharray="4 4" strokeWidth={1.6} />
            <line x1={55} y1={146} x2={205} y2={146} style={{ stroke: 'hsl(var(--chart-5))' }} strokeWidth={2} />
          </>
        )}
      </svg>
    );
  }

  if (kind.startsWith('body')) {
    return (
      <svg viewBox="0 0 260 260" className="mx-auto block h-56 w-56 rounded-2xl bg-card" role="img" aria-label="رسم توضيحي لمسألة نسب الجسم">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={42} y1={24 + i * 28} x2={218} y2={24 + i * 28} className="stroke-border" strokeDasharray="3 3" strokeWidth={1} />
        ))}
        <ellipse cx={130} cy={38} rx={11} ry={14} className="fill-primary/15 stroke-foreground" strokeWidth={1.8} />
        <line x1={130} y1={52} x2={130} y2={136} className="stroke-foreground" strokeWidth={2.2} />
        <line x1={104} y1={64} x2={156} y2={64} className="stroke-foreground" strokeWidth={2.2} />
        <line x1={104} y1={64} x2={98} y2={134} className="stroke-foreground" strokeWidth={2} />
        <line x1={156} y1={64} x2={162} y2={134} className="stroke-foreground" strokeWidth={2} />
        <line x1={116} y1={136} x2={144} y2={136} className="stroke-foreground" strokeWidth={2.2} />
        <line x1={116} y1={136} x2={114} y2={236} className="stroke-foreground" strokeWidth={2.2} />
        <line x1={144} y1={136} x2={146} y2={236} className="stroke-foreground" strokeWidth={2.2} />
        {kind === 'body-mid' && <line x1={40} y1={136} x2={220} y2={136} className="stroke-primary" strokeWidth={2.2} />}
        {kind === 'body-elbow' && <line x1={40} y1={102} x2={220} y2={102} style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={2.2} />}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 260" className="mx-auto block h-56 w-56 rounded-2xl bg-card" role="img" aria-label="رسم توضيحي لمسألة نسب اليد">
      <polygon points="100,218 92,140 130,130 176,146 168,218" className="fill-primary/15 stroke-foreground" strokeWidth={2} />
      <line x1={130} y1={130} x2={130} y2={48} className="stroke-primary" strokeWidth={2.5} />
      <line x1={104} y1={138} x2={96} y2={62} className="stroke-foreground" strokeWidth={2} />
      <line x1={154} y1={138} x2={162} y2={62} className="stroke-foreground" strokeWidth={2} />
      <line x1={172} y1={148} x2={188} y2={90} className="stroke-foreground" strokeWidth={2} />
      <path d="M 90 142 Q 130 120 178 148" fill="none" style={{ stroke: 'hsl(var(--gold))' }} strokeWidth={2.2} strokeDasharray="4 3" />
    </svg>
  );
};

export const ProportionsQuiz: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});

  const q = PROPORTIONS_QUIZ[idx];
  const ans = answers[q.id];
  const hintShown = Boolean(hints[q.id]);

  const choose = (optIdx: number) => {
    if (ans) return;
    const correct = optIdx === q.correctIndex;
    attempt(q.id, correct);
    setAnswers((prev) => ({ ...prev, [q.id]: { picked: optIdx, correct } }));
  };

  const revealHint = () => {
    if (!hintShown && !ans) skip(q.id);
    setHints((prev) => ({ ...prev, [q.id]: true }));
  };

  const resetQuiz = () => {
    setAnswers({});
    setHints({});
    setIdx(0);
  };

  const solved = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <LabLayout
      controls={
        <>
          <LabPanel title={`السؤال ${idx + 1} من ${PROPORTIONS_QUIZ.length}`}>
            <div className="space-y-3">
              <p className="text-sm font-black leading-relaxed text-foreground">{q.prompt}</p>

              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const isPicked = ans?.picked === i;
                  const isRight = Boolean(ans) && i === q.correctIndex;
                  const isWrongPicked = Boolean(ans) && isPicked && !ans.correct;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={Boolean(ans)}
                      onClick={() => choose(i)}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-start text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isRight
                          ? 'border-success bg-success/15 text-foreground'
                          : isWrongPicked
                            ? 'border-destructive bg-destructive/15 text-foreground'
                            : 'border-border bg-background text-foreground hover:border-primary/60'
                      }`}
                    >
                      <span>{opt}</span>
                      {isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
                      {isWrongPicked && <XCircle className="h-4 w-4 shrink-0 text-destructive" />}
                    </button>
                  );
                })}
              </div>

              {!ans && (
                <Button type="button" size="sm" variant="outline" onClick={revealHint} className="gap-1.5">
                  <HelpCircle className="h-4 w-4" />
                  تلميح
                </Button>
              )}

              {hintShown && (
                <div className="rounded-2xl border border-border bg-accent/45 p-3 text-xs leading-relaxed text-accent-foreground" aria-live="polite">
                  <strong>تلميح:</strong> {q.hint}
                </div>
              )}

              {ans && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                    ans.correct
                      ? 'border-success/40 bg-success/10 text-foreground'
                      : 'border-destructive/40 bg-destructive/10 text-foreground'
                  }`}
                >
                  <div className="mb-1 font-black">{ans.correct ? 'إجابة صحيحة' : 'توضيح الإجابة الصحيحة'}</div>
                  <p>{q.explanation}</p>
                </div>
              )}
            </div>
          </LabPanel>

          <LabPanel title="التنقل بين الأسئلة">
            <div className="flex flex-wrap gap-1.5">
              {PROPORTIONS_QUIZ.map((item, i) => {
                const a = answers[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`السؤال ${i + 1}${a ? (a.correct ? ' (صحيح)' : ' (مراجعة)') : ''}`}
                    className={`h-8 w-8 rounded-full border text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      i === idx
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : a?.correct
                          ? 'border-success/50 bg-success/15 text-success'
                          : a
                            ? 'border-destructive/50 bg-destructive/15 text-destructive'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {idx < PROPORTIONS_QUIZ.length - 1 && (
                <Button type="button" size="sm" onClick={() => setIdx((i) => i + 1)}>
                  السؤال التالي
                </Button>
              )}
              {solved > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={resetQuiz} className="gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  أعد الاختبار
                </Button>
              )}
            </div>
          </LabPanel>
        </>
      }
      stage={
        <div className="flex flex-col items-center justify-center gap-4 p-6 text-center">
          <MiniDiagram kind={q.diagram} />
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            تدريب ذاتي على أدلة نسب الوجه والجسم واليد. النتيجة هنا للمراجعة والتعلّم وليست درجة رسمية.
          </p>
        </div>
      }
      footer={
        <LabReadouts
          items={[
            { label: 'الأسئلة المجابة', value: `${solved}/${PROPORTIONS_QUIZ.length}` },
            { label: 'الإجابات الصحيحة', value: String(correctCount), tone: 'success' },
            { label: 'السؤال الحالي', value: String(idx + 1), tone: 'gold' },
            { label: 'نسبة الدقة', value: solved > 0 ? `${Math.round((correctCount / solved) * 100)}%` : '—', tone: 'warning' },
          ]}
        />
      }
    />
  );
};
