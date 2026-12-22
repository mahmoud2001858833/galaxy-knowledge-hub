import React, { useState } from 'react';
import { Bug, CheckCircle2, HelpCircle, Play, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { BUG_PROGRAMS, BUG_TYPE_OPTIONS, BugTypeId } from './test-bugs';

interface TrialEntry {
  input: string;
  output: string;
  revealed: boolean;
}

const TestBugLab: React.FC = () => {
  const practice = useToolPractice();
  const [idx, setIdx] = useState(0);
  const [rawInput, setRawInput] = useState('');
  const [trials, setTrials] = useState<Record<string, TrialEntry[]>>({});
  const [foundIds, setFoundIds] = useState<Record<string, string>>({});
  const [diagnosis, setDiagnosis] = useState<Record<string, { choice: BugTypeId; correct: boolean }>>({});
  const [hints, setHints] = useState<Record<string, boolean>>({});

  const prog = BUG_PROGRAMS[idx];
  const progTrials = trials[prog.id] ?? [];
  const revealedInput = foundIds[prog.id];
  const diag = diagnosis[prog.id];

  const revealedCount = Object.keys(foundIds).length;
  const solvedCount = Object.values(diagnosis).filter((d) => d.correct).length;

  const runTest = (value = rawInput) => {
    const res = prog.run(value);
    const entry: TrialEntry = { input: value, output: res.output, revealed: res.revealed };
    setTrials((prev) => ({ ...prev, [prog.id]: [entry, ...(prev[prog.id] ?? [])].slice(0, 8) }));
    if (res.revealed && !foundIds[prog.id]) {
      setFoundIds((prev) => ({ ...prev, [prog.id]: value === '' ? '(فارغ)' : value }));
    }
  };

  const submitDiagnosis = (choice: BugTypeId) => {
    if (diag) return;
    const correct = choice === prog.correctBugType;
    setDiagnosis((prev) => ({ ...prev, [prog.id]: { choice, correct } }));
    practice.attempt(`test-bug-${prog.id}`, correct);
  };

  const showHint = () => {
    if (!hints[prog.id] && !diag) {
      setHints((prev) => ({ ...prev, [prog.id]: true }));
      practice.skip(`test-bug-${prog.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <LabReadouts
        items={[
          { label: 'البرامج المجرّبة', value: `${idx + 1} / ${BUG_PROGRAMS.length}`, tone: 'primary' },
          { label: 'أخطاء كُشفت بالإدخال', value: `${revealedCount} / ${BUG_PROGRAMS.length}`, tone: 'gold' },
          { label: 'أخطاء شُخّصت بنجاح', value: `${solvedCount} / ${BUG_PROGRAMS.length}`, tone: 'success' },
          { label: 'محاولات البرنامج الحالي', value: String(progTrials.length), tone: 'warning' },
        ]}
      />

      <LabPanel title="مختبر الأخطاء البرمجية (Bug Hunt Lab)">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {BUG_PROGRAMS.map((p, i) => {
              const solved = diagnosis[p.id]?.correct;
              const found = Boolean(foundIds[p.id]);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setIdx(i); setRawInput(''); }}
                  className={`rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    i === idx
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : solved
                        ? 'border-success/50 bg-success/10 text-success'
                        : found
                          ? 'border-gold/60 bg-gold/20 text-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  برنامج {i + 1} {solved ? '✓' : found ? '•' : ''}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border bg-background p-4 space-y-4">
            <div className="flex items-start gap-2">
              <Bug className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
              <div>
                <h4 className="text-sm font-black text-foreground">{prog.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">المواصفة المطلوبة:</strong> {prog.spec}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="bug-lab-input" className="text-xs font-bold text-foreground">
                {prog.inputLabel}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="bug-lab-input"
                  type="text"
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') runTest(); }}
                  placeholder={prog.placeholder}
                  dir="auto"
                  className="flex-1 rounded-xl border border-input bg-card px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button type="button" onClick={() => runTest()} className="gap-1.5">
                  <Play className="h-4 w-4" />
                  تشغيل الاختبار
                </Button>
                <Button type="button" variant="outline" onClick={showHint} className="gap-1.5">
                  <HelpCircle className="h-4 w-4" />
                  تلميح
                </Button>
              </div>
            </div>

            {hints[prog.id] && (
              <div className="rounded-xl border border-gold/40 bg-accent/50 p-3 text-xs text-accent-foreground">
                <strong>تلميح:</strong> {prog.hint}
              </div>
            )}

            {/* Output history */}
            <div className="space-y-1.5" aria-live="polite">
              <div className="text-xs font-bold text-muted-foreground">سجل التجارب على هذا البرنامج:</div>
              {progTrials.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  أدخل قيما عادية وحدّية وخاطئة وشغّل البرنامج لمراقبة سلوكه وكشف التناقض مع المواصفة.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {progTrials.map((tr, ti) => (
                    <div
                      key={`${tr.input}-${ti}`}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        tr.revealed
                          ? 'border-destructive/50 bg-destructive/10'
                          : 'border-border bg-card'
                      }`}
                    >
                      <span>
                        الإدخال:{' '}
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono font-bold text-foreground" dir="auto">
                          {tr.input === '' ? '(فارغ)' : tr.input.trim() === '' ? '(مسافات)' : tr.input}
                        </code>
                      </span>
                      <span className="font-bold text-foreground">المخرج: {tr.output}</span>
                      {tr.revealed && (
                        <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-black text-destructive-foreground">
                          كشف الخطأ!
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 2: Name the bug once revealed (or allow naming) */}
            {revealedInput !== undefined && (
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-3">
                <div className="text-xs font-black text-primary">
                  أحسنت! الإدخال «{revealedInput}» كشف مخالفة للمواصفة. الآن سمِّ نوع هذا الخطأ:
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BUG_TYPE_OPTIONS.map((opt) => {
                    const isCorrectOpt = opt.id === prog.correctBugType;
                    const picked = diag?.choice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(diag)}
                        onClick={() => submitDiagnosis(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-right text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          diag
                            ? isCorrectOpt
                              ? 'border-success bg-success/15 text-success'
                              : picked
                                ? 'border-destructive bg-destructive/15 text-destructive'
                                : 'border-border bg-card text-muted-foreground opacity-70'
                            : 'border-border bg-card text-foreground hover:border-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {diag && (
                  <div
                    aria-live="polite"
                    className={`rounded-xl border p-3 text-xs space-y-1 ${
                      diag.correct
                        ? 'border-success/40 bg-success/10 text-success'
                        : 'border-destructive/40 bg-destructive/10 text-destructive'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-black">
                      {diag.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {diag.correct ? 'تشخيص دقيق!' : 'تشخيص غير مطابق — راجع التفسير.'}
                    </div>
                    <p className="text-foreground">{prog.explanation}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={idx === 0}
                onClick={() => { setIdx((i) => Math.max(0, i - 1)); setRawInput(''); }}
              >
                البرنامج السابق
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={idx === BUG_PROGRAMS.length - 1}
                onClick={() => { setIdx((i) => Math.min(BUG_PROGRAMS.length - 1, i + 1)); setRawInput(''); }}
              >
                البرنامج التالي
              </Button>
            </div>
          </div>
        </div>
      </LabPanel>
    </div>
  );
};

export default TestBugLab;
