import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Check, ClipboardCheck, FileText, Loader2, RotateCcw, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { cleanScientificText as clean } from '@/lib/text/cleanScientificText';
import { SUBJECTS } from '@/components/spacedRepetition/types';
import { scheduleLessonReview, type Difficulty } from '@/components/spacedRepetition/schedule';
import { quizApi, type Quiz, type QuizQuestion } from './api';

type Answer = { pick?: number | boolean; text?: string; score: number; feedback?: string };
type SourceRef = { bookId: string; bookTitle: string; pageNumber: number | null };

const LETTERS = ['أ', 'ب', 'ج', 'د'];
const DIFFICULTY_AR: Record<Difficulty, string> = { easy: 'سهل', medium: 'متوسط', hard: 'متقدّم' };
const NEXT_DIFFICULTY: Record<Difficulty, Difficulty> = { easy: 'medium', medium: 'hard', hard: 'hard' };
const TYPE_AR: Record<QuizQuestion['type'], string> = { mcq: 'اختيار من متعدد', tf: 'صح أو خطأ', short: 'علّل / فسّر' };

const questionsAr = (n: number) => (n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? `${n} أسئلة` : `${n} سؤالاً`);

function verdict(pct: number) {
  if (pct >= 90) return 'ممتاز — متمكّن من الدرس';
  if (pct >= 70) return 'جيد جداً — راجع النقاط اللي فاتتك';
  if (pct >= 50) return 'جيد — في أفكار محتاجة مراجعة';
  return 'محتاج مراجعة للدرس قبل ما تكمّل';
}

/** «اختبرني على الدرس»: one question at a time, instant feedback with the book page it came from,
 * AI-graded «علّل» answers, a score, retry-the-mistakes, and a push into spaced repetition. */
export function QuizCard({
  quiz: given, quizId, onOpenSource, onNewQuiz,
}: {
  quiz?: Quiz;
  quizId?: string;
  onOpenSource?: (s: SourceRef) => void;
  onNewQuiz?: (q: Quiz, difficulty: Difficulty) => void;
}) {
  const [quiz, setQuiz] = useState<Quiz | null>(given ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [round, setRound] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [draft, setDraft] = useState('');
  const [grading, setGrading] = useState(false);
  const [done, setDone] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const firstRound = useRef(true);

  useEffect(() => {
    if (given || !quizId) return;
    quizApi.get(quizId).then(setQuiz).catch((e) => setLoadError(String(e?.message ?? e)));
  }, [given, quizId]);

  useEffect(() => {
    if (quiz && !round.length) setRound(quiz.questions.map((_, i) => i));
  }, [quiz, round.length]);

  const qi = round[pos];
  const q = quiz && qi !== undefined ? quiz.questions[qi] : null;
  const a = qi !== undefined ? answers[qi] : undefined;

  const pct = useMemo(() => {
    if (!round.length) return 0;
    return Math.round((round.reduce((s, i) => s + (answers[i]?.score ?? 0), 0) / round.length) * 100);
  }, [round, answers]);

  if (loadError) return <div className="rounded-3xl border border-border bg-card p-5 text-sm text-destructive">{loadError}</div>;
  if (!quiz || !q) return <div className="grid place-items-center rounded-3xl border border-border bg-card p-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  const answer = (patch: Answer) => setAnswers((s) => ({ ...s, [qi]: patch }));

  async function gradeShort() {
    if (q?.type !== 'short' || !draft.trim()) return;
    setGrading(true);
    try {
      const r = await quizApi.grade({ question: q.question, model_answer: q.model_answer, student_answer: draft });
      answer({ text: draft, score: r.score, feedback: r.feedback });
    } catch (e) {
      toast.error(`تعذّر التصحيح: ${String((e as Error)?.message ?? e).slice(0, 80)}`);
    } finally {
      setGrading(false);
    }
  }

  function next() {
    setDraft('');
    if (pos + 1 < round.length) { setPos(pos + 1); return; }
    setDone(true);
    if (firstRound.current) {
      firstRound.current = false;
      const total = Math.round((round.reduce((s, i) => s + (answers[i]?.score ?? 0), 0) / round.length) * 100);
      void quizApi.result({ id: quiz!.id, score: total, answers }).catch(() => {});
    }
  }

  function retryMistakes() {
    const wrong = round.filter((i) => (answers[i]?.score ?? 0) < 1);
    setAnswers((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !wrong.includes(Number(k)))));
    setRound(wrong);
    setPos(0);
    setDone(false);
  }

  async function schedule() {
    setScheduling(true);
    try {
      const difficulty: Difficulty = pct < 50 ? 'hard' : pct < 80 ? 'medium' : 'easy';
      const first = await scheduleLessonReview(quiz!.subject, quiz!.topic || quiz!.title, difficulty);
      setScheduled(true);
      toast.success(`انضاف لجدول المراجعة المتباعدة — أول مراجعة ${first.toLocaleDateString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long' })}`);
    } catch (e) {
      toast.error(String((e as Error)?.message ?? e));
    } finally {
      setScheduling(false);
    }
  }

  const subjectLabel = SUBJECTS.find((s) => s.value === quiz.subject)?.label;
  const sourceChip = (x: QuizQuestion) =>
    x.bookId && onOpenSource ? (
      <button
        type="button"
        onClick={() => onOpenSource({ bookId: x.bookId!, bookTitle: x.bookTitle ?? 'الكتاب', pageNumber: x.page })}
        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary/50 hover:text-primary"
      >
        <FileText className="h-3 w-3" /> {x.bookTitle}{x.page ? ` — ص${x.page}` : ''}
      </button>
    ) : null;

  const header = (
    <div className="mb-4 flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow">
        <ClipboardCheck className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-bold text-foreground">{clean(quiz.title)}</p>
        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
          {subjectLabel && <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">{subjectLabel}</span>}
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{DIFFICULTY_AR[quiz.difficulty] ?? ''}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{questionsAr(round.length)}{round.length < quiz.questions.length ? ' (الأخطاء)' : ''}</span>
        </div>
      </div>
    </div>
  );

  if (done) {
    const wrong = round.filter((i) => (answers[i]?.score ?? 0) < 1).length;
    return (
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm" dir="rtl">
        {header}
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-muted/50 p-4">
          <div
            className="grid h-20 w-20 shrink-0 place-items-center rounded-full text-xl font-black text-foreground"
            style={{ background: `conic-gradient(hsl(var(--primary)) ${pct * 3.6}deg, hsl(var(--muted)) 0deg)` }}
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-card">{pct}%</span>
          </div>
          <div>
            <p className="font-bold text-foreground">{verdict(pct)}</p>
            <p className="text-xs text-muted-foreground">{round.length - wrong} من {round.length} صحيحة كاملة</p>
          </div>
        </div>
        <ol className="mb-4 space-y-1.5">
          {round.map((i, n) => {
            const s = answers[i]?.score ?? 0;
            return (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', s === 1 ? 'bg-primary/15 text-primary' : 'bg-destructive/15 text-destructive')}>
                  {s === 1 ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                </span>
                <span className="line-clamp-2 text-foreground">{n + 1}. {clean(quiz.questions[i].question)}</span>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-2">
          {wrong > 0 && (
            <button type="button" onClick={retryMistakes} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/50">
              <RotateCcw className="h-3.5 w-3.5" /> أعد الأسئلة الخاطئة ({wrong})
            </button>
          )}
          {onNewQuiz && (
            <button type="button" onClick={() => onNewQuiz(quiz, NEXT_DIFFICULTY[quiz.difficulty] ?? 'hard')} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/50">
              <Sparkles className="h-3.5 w-3.5" /> اختبار جديد {quiz.difficulty === 'hard' ? 'بنفس المستوى' : 'أصعب'}
            </button>
          )}
          <button
            type="button"
            onClick={schedule}
            disabled={scheduling || scheduled}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
          >
            {scheduling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : scheduled ? <Check className="h-3.5 w-3.5" /> : <CalendarClock className="h-3.5 w-3.5" />}
            {scheduled ? 'بجدول المراجعة' : 'أضف للمراجعة المتباعدة'}
          </button>
        </div>
      </div>
    );
  }

  const answered = !!a;
  const optionClass = (correct: boolean, picked: boolean) =>
    cn(
      'flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-right text-sm transition-colors',
      !answered && 'border-border bg-background hover:border-primary/50',
      answered && correct && 'border-2 border-primary bg-primary/15 font-semibold text-foreground',
      answered && !correct && picked && 'border-2 border-destructive bg-destructive/15 text-foreground',
      answered && !correct && !picked && 'border-border opacity-60',
    );

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm" dir="rtl">
      {header}
      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>سؤال {pos + 1} من {round.length} · {TYPE_AR[q.type]}</span>
        <span>{pct}%</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-gradient-to-l from-brand-from to-brand-to transition-all" style={{ width: `${((pos + (answered ? 1 : 0)) / round.length) * 100}%` }} />
      </div>

      <p className="mb-4 text-base font-bold leading-relaxed text-foreground">{clean(q.question)}</p>

      {q.type === 'mcq' && (
        <div className="grid gap-2">
          {q.options.map((opt, i) => (
            <button key={i} type="button" disabled={answered} onClick={() => answer({ pick: i, score: i === q.answer ? 1 : 0 })} className={optionClass(i === q.answer, a?.pick === i)}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-foreground">{LETTERS[i]}</span>
              <span className="flex-1">{clean(opt)}</span>
              {answered && i === q.answer && <Check className="h-4 w-4 text-primary" />}
              {answered && a?.pick === i && i !== q.answer && <X className="h-4 w-4 text-destructive" />}
            </button>
          ))}
        </div>
      )}

      {q.type === 'tf' && (
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" disabled={answered} onClick={() => answer({ pick: v, score: v === q.answer ? 1 : 0 })} className={cn(optionClass(v === q.answer, a?.pick === v), 'justify-center')}>
              {v ? 'صح' : 'خطأ'}
            </button>
          ))}
        </div>
      )}

      {q.type === 'short' && (
        <div className="space-y-2">
          <textarea
            value={answered ? a?.text ?? '' : draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={answered}
            rows={3}
            placeholder="اكتب إجابتك بأسلوبك…"
            className="w-full resize-none rounded-2xl border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary/60"
          />
          {!answered && (
            <button type="button" onClick={gradeShort} disabled={grading || !draft.trim()} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50">
              {grading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} صحّح إجابتي
            </button>
          )}
          {answered && (
            <div className={cn('rounded-2xl border p-3 text-sm', a!.score === 1 ? 'border-primary/40 bg-primary/5' : a!.score > 0 ? 'border-border bg-muted/50' : 'border-destructive/40 bg-destructive/5')}>
              <p className="font-bold text-foreground">{a!.score === 1 ? 'إجابة كاملة' : a!.score > 0 ? 'إجابة ناقصة' : 'إجابة غير صحيحة'}</p>
              {a!.feedback && <p className="mt-1 leading-relaxed text-muted-foreground">{clean(a!.feedback)}</p>}
              <p className="mt-2 text-xs text-foreground"><b>الإجابة النموذجية:</b> {clean(q.model_answer)}</p>
            </div>
          )}
        </div>
      )}

      {answered && (
        <div className="mt-4 space-y-2">
          {q.explanation && <p className="rounded-2xl bg-muted/50 p-3 text-sm leading-relaxed text-foreground">{clean(q.explanation)}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {sourceChip(q) ?? <span />}
            <button type="button" onClick={next} className="rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2 text-xs font-semibold text-primary-foreground">
              {pos + 1 < round.length ? 'التالي' : 'النتيجة'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuizCard;
