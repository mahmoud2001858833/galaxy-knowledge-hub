import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RefreshCw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { makeQuestion, type IpQuestionKind, type IpQuestionLevel } from './ip-math';

type FilterKind = 'all' | IpQuestionKind;

const LEVEL_OPTIONS: { id: '1' | '2' | '3'; label: string }[] = [
  { id: '1', label: 'المستوى 1 (أساسي)' },
  { id: '2', label: 'المستوى 2 (متوسط)' },
  { id: '3', label: 'المستوى 3 (متقدم)' },
];

const KIND_OPTIONS: { id: FilterKind; label: string }[] = [
  { id: 'all', label: 'منوع' },
  { id: 'network', label: 'عنوان الشبكة' },
  { id: 'broadcast', label: 'عنوان البث' },
  { id: 'hosts', label: 'عدد المضيفين' },
  { id: 'mask', label: 'قناع الشبكة' },
  { id: 'same-subnet', label: 'الشبكة نفسها؟' },
  { id: 'first-last', label: 'أول/آخر مضيف' },
];

interface IpPracticePanelProps {
  seed: number;
  level: IpQuestionLevel;
  solved: number;
  attempted: number;
  onNextSeed: () => void;
  onLevelChange: (level: IpQuestionLevel) => void;
  onRecordResult: (correct: boolean) => void;
}

export const IpPracticePanel: React.FC<IpPracticePanelProps> = ({
  seed,
  level,
  solved,
  attempted,
  onNextSeed,
  onLevelChange,
  onRecordResult,
}) => {
  const practice = useToolPractice();
  const [kindFilter, setKindFilter] = useState<FilterKind>('all');
  const [userAnswer, setUserAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const question = useMemo(
    () => makeQuestion(seed, level, kindFilter === 'all' ? undefined : kindFilter),
    [seed, level, kindFilter],
  );

  const resetCurrent = () => {
    setUserAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setShowSolution(false);
  };

  const handleNext = () => {
    resetCurrent();
    onNextSeed();
  };

  const handleLevelChange = (v: '1' | '2' | '3') => {
    resetCurrent();
    onLevelChange(Number(v) as IpQuestionLevel);
  };

  const handleKindChange = (v: FilterKind) => {
    resetCurrent();
    setKindFilter(v);
  };

  const handleRevealHint = () => {
    if (!showHint && !submitted) {
      practice.skip(question.id);
    }
    setShowHint(true);
  };

  const handleRevealSolution = () => {
    if (!showSolution && !submitted) {
      practice.skip(question.id);
    }
    setShowSolution(true);
  };

  const checkAnswer = (override?: string) => {
    const raw = (override ?? userAnswer).trim();
    if (!raw || submitted) return;
    const ok = raw.toLowerCase() === question.answer.toLowerCase();
    setSubmitted(true);
    setIsCorrect(ok);
    setShowSolution(true);
    if (!showHint && !showSolution) {
      practice.attempt(question.id, ok);
    }
    onRecordResult(ok);
  };

  return (
    <div className="space-y-4">
      <LabPanel title="مولد تمارين الشبكات الفرعية">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="اختر مستوى الصعوبة"
              value={String(level) as '1' | '2' | '3'}
              options={LEVEL_OPTIONS}
              onChange={handleLevelChange}
            />
            <div className="rounded-full border border-border bg-background px-3 py-1 text-xs font-bold text-foreground">
              النتيجة: <span className="font-mono text-success" dir="ltr">{solved}/{attempted}</span>
            </div>
          </div>

          <LabChoice
            label="اختر نوع السؤال"
            value={kindFilter}
            options={KIND_OPTIONS}
            onChange={handleKindChange}
          />
        </div>
      </LabPanel>

      <LabPanel title={`سؤال رقم #${seed}`}>
        <div className="space-y-4">
          <p className="text-base font-black text-foreground">{question.prompt}</p>
          <div className="rounded-2xl border border-border bg-muted/50 px-4 py-3 text-center">
            <code className="font-mono text-lg font-black text-primary" dir="ltr">
              {question.code}
            </code>
          </div>

          {question.inputType === 'choice' && question.choices ? (
            <div className="flex flex-wrap gap-2">
              {question.choices.map((c) => (
                <Button
                  key={c}
                  type="button"
                  variant={submitted && c === question.answer ? 'default' : 'outline'}
                  disabled={submitted}
                  onClick={() => {
                    setUserAnswer(c);
                    checkAnswer(c);
                  }}
                >
                  {c}
                </Button>
              ))}
            </div>
          ) : (
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                checkAnswer();
              }}
            >
              <label htmlFor="ip-practice-input" className="sr-only">إجابتك</label>
              <input
                id="ip-practice-input"
                type="text"
                dir="ltr"
                value={userAnswer}
                disabled={submitted}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder={question.placeholder ?? 'أدخل الإجابة'}
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="submit" disabled={submitted || !userAnswer.trim()}>
                تحقق من الإجابة
              </Button>
            </form>
          )}

          <div className="flex flex-wrap gap-2">
            {!submitted && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={handleRevealHint} className="gap-1.5">
                  <HelpCircle className="h-4 w-4" />
                  تلميح
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={handleRevealSolution}>
                  اعرض الحل المفصل
                </Button>
              </>
            )}
            <Button type="button" variant={submitted ? 'default' : 'outline'} size="sm" onClick={handleNext} className="gap-1.5">
              <RefreshCw className="h-4 w-4" />
              سؤال جديد
            </Button>
          </div>

          <div aria-live="polite" className="space-y-3">
            {showHint && !submitted && (
              <div className="rounded-2xl border border-gold/40 bg-accent/40 p-3 text-xs font-bold text-foreground">
                تلميح: {question.hint}
              </div>
            )}

            {submitted && isCorrect !== null && (
              <div
                className={
                  isCorrect
                    ? 'flex items-center gap-2 rounded-2xl border border-success/40 bg-success/10 p-3 text-sm font-black text-success'
                    : 'flex items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm font-black text-destructive'
                }
              >
                {isCorrect ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <XCircle className="h-5 w-5 shrink-0" />}
                <span>
                  {isCorrect
                    ? 'إجابة صحيحة! أحسنت.'
                    : `إجابة غير مطابقة. الإجابة الصحيحة هي: ${question.answer}`}
                </span>
              </div>
            )}

            {showSolution && (
              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="mb-2 text-xs font-black text-foreground">خطوات الحل</div>
                <ol className="list-decimal space-y-1.5 ps-5 text-xs leading-relaxed text-muted-foreground">
                  {question.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </LabPanel>
    </div>
  );
};
