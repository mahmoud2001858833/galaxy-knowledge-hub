import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, RotateCcw, Sparkles } from 'lucide-react';

export interface SimQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface SimQuizProps {
  questions: SimQuizQuestion[];
  title?: string;
  /** Number of questions shown per round (default: 5). */
  roundSize?: number;
}

interface QuizSlot {
  bankIndex: number;
  optionOrder: number[];
}

interface QuizRoundState {
  slots: QuizSlot[];
  seenIndices: number[];
  roundNumber: number;
  startedNewCycle: boolean;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildSlots(questions: SimQuizQuestion[], indices: number[]): QuizSlot[] {
  return indices.map((bankIndex) => ({
    bankIndex,
    optionOrder: shuffleArray(questions[bankIndex].options.map((_, i) => i)),
  }));
}

/**
 * Picks a non-repeating round of questions from the bank:
 * - Prioritizes unseen questions first until every question in the bank has been shown.
 * - When starting a new cycle, excludes the immediately preceding round whenever the bank is large enough.
 * - Shuffles both question order and each question's options.
 */
function createNextRound(
  questions: SimQuizQuestion[],
  roundSize: number,
  seenIndices: number[],
  lastRoundIndices: number[],
  nextRoundNumber: number
): QuizRoundState {
  const total = questions.length;
  const effectiveSize = Math.min(total, Math.max(1, roundSize));
  if (total === 0) {
    return { slots: [], seenIndices: [], roundNumber: nextRoundNumber, startedNewCycle: false };
  }

  const allIndices = Array.from({ length: total }, (_, i) => i);
  const seenSet = new Set(seenIndices);
  const unseen = allIndices.filter((i) => !seenSet.has(i));

  if (unseen.length >= effectiveSize) {
    const picked = shuffleArray(unseen).slice(0, effectiveSize);
    return {
      slots: buildSlots(questions, picked),
      seenIndices: [...seenIndices, ...picked],
      roundNumber: nextRoundNumber,
      startedNewCycle: false,
    };
  }

  // Fewer than `effectiveSize` unseen questions remain: show all remaining unseen first,
  // then start a fresh cycle while avoiding immediate overlap with the previous round.
  const picked: number[] = [...shuffleArray(unseen)];
  const pickedSet = new Set(picked);
  const lastSet = new Set(lastRoundIndices);

  const nonRepeatingPool = shuffleArray(
    allIndices.filter((i) => !pickedSet.has(i) && !lastSet.has(i))
  );
  for (const idx of nonRepeatingPool) {
    if (picked.length >= effectiveSize) break;
    picked.push(idx);
    pickedSet.add(idx);
  }

  if (picked.length < effectiveSize) {
    const fallbackPool = shuffleArray(allIndices.filter((i) => !pickedSet.has(i)));
    for (const idx of fallbackPool) {
      if (picked.length >= effectiveSize) break;
      picked.push(idx);
      pickedSet.add(idx);
    }
  }

  return {
    slots: buildSlots(questions, picked),
    seenIndices: picked,
    roundNumber: nextRoundNumber,
    startedNewCycle: nextRoundNumber > 1,
  };
}

/** Dynamic comprehension quiz tied to the experiment with non-repeating round rotation. */
export const SimQuiz = ({ questions, title = 'اختبار الفهم', roundSize = 5 }: SimQuizProps) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [roundState, setRoundState] = useState<QuizRoundState>(() =>
    createNextRound(questions, roundSize, [], [], 1)
  );
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const bankRef = useRef(questions);
  const roundSizeRef = useRef(roundSize);
  useEffect(() => {
    if (bankRef.current !== questions || roundSizeRef.current !== roundSize) {
      bankRef.current = questions;
      roundSizeRef.current = roundSize;
      setRoundState(createNextRound(questions, roundSize, [], [], 1));
      setAnswers({});
      setSubmitted(false);
    }
  }, [questions, roundSize]);

  const activeQuestions = useMemo<SimQuizQuestion[]>(
    () =>
      roundState.slots
        .filter((slot) => Boolean(questions[slot.bankIndex]))
        .map((slot) => {
          const base = questions[slot.bankIndex];
          return {
            ...base,
            options: slot.optionOrder.map((optIndex) => base.options[optIndex]),
            correctIndex: slot.optionOrder.indexOf(base.correctIndex),
          };
        }),
    [questions, roundState.slots]
  );

  const hasMoreQuestions = questions.length > activeQuestions.length;
  const answeredCount = Object.keys(answers).length;
  const score = activeQuestions.reduce(
    (acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0),
    0
  );

  const handleNextRound = () => {
    setRoundState((prev) => {
      const lastRoundIndices = prev.slots.map((s) => s.bankIndex);
      return createNextRound(
        questions,
        roundSize,
        prev.seenIndices,
        lastRoundIndices,
        prev.roundNumber + 1
      );
    });
    setAnswers({});
    setSubmitted(false);
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  if (activeQuestions.length === 0) return null;

  return (
    <Card ref={cardRef} dir="rtl">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1 text-xs">
            <Sparkles className="h-3 w-3 text-primary" />
            الجولة {roundState.roundNumber}
          </Badge>
          {hasMoreQuestions && (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              تم عرض {roundState.seenIndices.length} / {questions.length} سؤال
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextRound}
            className="h-7 gap-1.5 text-xs"
            aria-label="توليد أسئلة جديدة"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            توليد أسئلة جديدة
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {roundState.startedNewCycle && hasMoreQuestions && (
          <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            أكملت جميع أسئلة البنك! بدأت دورة جديدة بترتيب وخيارات مختلفة.
          </p>
        )}

        {activeQuestions.map((q, qi) => (
          <div key={`${roundState.roundNumber}-${roundState.slots[qi]?.bankIndex ?? qi}`} className="space-y-2">
            <p className="font-semibold text-sm">
              {qi + 1}. {q.question}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi;
                const isCorrect = oi === q.correctIndex;
                let variant: 'default' | 'outline' | 'secondary' = selected ? 'default' : 'outline';
                let extra = '';
                if (submitted) {
                  if (isCorrect) extra = 'border-emerald-500 text-emerald-600 dark:text-emerald-400';
                  else if (selected) extra = 'border-destructive text-destructive';
                  variant = 'outline';
                }
                return (
                  <Button
                    key={oi}
                    variant={variant}
                    className={`justify-start h-auto whitespace-normal py-2 text-right text-xs ${extra}`}
                    onClick={() => !submitted && setAnswers({ ...answers, [qi]: oi })}
                  >
                    {submitted && isCorrect && <CheckCircle2 className="ml-2 h-4 w-4 shrink-0" />}
                    {submitted && selected && !isCorrect && <XCircle className="ml-2 h-4 w-4 shrink-0" />}
                    {opt}
                  </Button>
                );
              })}
            </div>
            {submitted && q.explanation && (
              <p className="rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">{q.explanation}</p>
            )}
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-3">
          {!submitted ? (
            <>
              <Button
                onClick={() => setSubmitted(true)}
                disabled={answeredCount < activeQuestions.length}
              >
                تحقق من الإجابات
              </Button>
              <span className="text-xs text-muted-foreground">
                أجبت على {answeredCount} من {activeQuestions.length}
              </span>
            </>
          ) : (
            <>
              <span className="font-bold text-sm">
                النتيجة: {score} / {activeQuestions.length}
              </span>
              <Button variant="outline" size="sm" onClick={handleNextRound} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                {hasMoreQuestions ? 'إعادة الأسئلة (أسئلة جديدة)' : 'إعادة الأسئلة'}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
