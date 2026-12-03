import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, Send, Timer, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { submitChallenge, type StartResult, type SubmitResult } from './api';
import { ar, celebrate, fmtClock, NOUN, ProgressRing } from './ui';

type Started = Extract<StartResult, { ok: true }>;
const LETTER = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

function storeKey(id: string) { return `challenge-answers:${id}`; }
function loadAnswers(id: string, n: number): (number | null)[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(storeKey(id)) || 'null');
    if (Array.isArray(v) && v.length === n) return v;
  } catch { /* private mode */ }
  return Array(n).fill(null);
}

/** The timed run: one question at a time, submits on its own when the clock reaches zero. */
export function PlayChallenge({ id, game, onDone }: { id: string; game: Started; onDone: (r: SubmitResult) => void }) {
  const n = game.questions.length;
  const [answers, setAnswers] = useState<(number | null)[]>(() => loadAnswers(id, n));
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(game.seconds_left);
  const [sending, setSending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const sent = useRef(false);
  const deadline = useRef(Date.now() + game.seconds_left * 1000);

  useEffect(() => {
    try { sessionStorage.setItem(storeKey(id), JSON.stringify(answers)); } catch { /* ignore */ }
  }, [id, answers]);

  const send = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setSending(true);
    try {
      const r = await submitChallenge(id, answers);
      if (!r.ok) throw new Error(r.reason === 'done' ? 'سُلّمت إجاباتك من قبل' : 'تعذّر التسليم');
      try { sessionStorage.removeItem(storeKey(id)); } catch { /* ignore */ }
      onDone(r);
    } catch (e) {
      sent.current = false;
      setSending(false);
      toast.error((e as Error).message || 'تعذّر التسليم، حاول مرة أخرى');
    }
  }, [id, answers, onDone]);

  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(t); void send(); }
    }, 500);
    return () => clearInterval(t);
  }, [send]);

  const q = game.questions[cur];
  const answered = answers.filter((a) => a !== null).length;
  const urgent = left <= 30;

  function pick(i: number) {
    setAnswers((a) => a.map((x, k) => (k === cur ? i : x)));
    if (cur < n - 1) setTimeout(() => setCur((c) => Math.min(n - 1, c + 1)), 250);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="sticky top-16 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-3">
          <ProgressRing value={left / game.time_limit_s} size={48} stroke={5} className={urgent ? 'text-destructive' : 'text-primary'} label={`متبقٍ ${fmtClock(left)}`}>
            <Timer className="h-4 w-4" />
          </ProgressRing>
          <div>
            <p className={cn('text-xl font-black tabular-nums leading-none', urgent && 'text-destructive')} aria-live="polite">{fmtClock(left)}</p>
            <p className="mt-1 text-xs text-muted-foreground">أجبت {answered} من {n}</p>
          </div>
        </div>
        <Button onClick={() => (answered < n ? setConfirm(true) : void send())} disabled={sending} className="gap-1.5">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} سلّم
        </Button>
      </div>

      <nav className="flex flex-wrap justify-center gap-1.5" aria-label="الأسئلة">
        {game.questions.map((_, i) => (
          <button key={i} type="button" onClick={() => setCur(i)} aria-label={`السؤال ${i + 1}${answers[i] !== null ? '، مُجاب' : ''}`} aria-current={i === cur}
            className={cn('h-8 w-8 rounded-full text-xs font-bold tabular-nums transition-colors',
              i === cur ? 'bg-primary text-primary-foreground' : answers[i] !== null ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground hover:bg-muted/70')}>
            {i + 1}
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.section key={cur} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.2 }}
          className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <p className="text-xs font-semibold text-muted-foreground">السؤال {cur + 1} من {n}{q.subject ? ` · ${q.subject}` : ''}</p>
          <h2 className="mt-2 whitespace-pre-line text-lg font-bold leading-relaxed sm:text-xl">{q.question}</h2>
          <div className="mt-5 grid gap-2.5" role="radiogroup" aria-label="الخيارات">
            {q.options.map((o, i) => {
              const on = answers[cur] === i;
              return (
                <motion.button key={i} type="button" role="radio" aria-checked={on} onClick={() => pick(i)} whileTap={{ scale: 0.98 }}
                  className={cn('flex items-center gap-3 rounded-2xl border-2 p-3.5 text-start transition-colors',
                    on ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40 hover:bg-muted/50')}>
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black', on ? 'bg-primary text-primary-foreground' : 'bg-muted')}>{LETTER[i]}</span>
                  <span className="font-medium leading-relaxed">{o}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.section>
      </AnimatePresence>

      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => setCur((c) => Math.max(0, c - 1))} disabled={cur === 0} className="gap-1"><ChevronRight className="h-4 w-4" />السابق</Button>
        <Button variant="ghost" onClick={() => setCur((c) => Math.min(n - 1, c + 1))} disabled={cur === n - 1} className="gap-1">التالي<ChevronLeft className="h-4 w-4" /></Button>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تسلّم الآن؟</AlertDialogTitle>
            <AlertDialogDescription>بقي {ar(n - answered, NOUN.q)} بلا إجابة. لديك محاولة واحدة فقط في هذا التحدي.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>أكمل الإجابة</AlertDialogCancel>
            <AlertDialogAction onClick={() => void send()}>سلّم</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** What the student sees right after submitting. */
export function ChallengeResult({ r, onBoard }: { r: SubmitResult; onBoard: () => void }) {
  const perfect = r.total > 0 && r.correct === r.total;
  useEffect(() => {
    if (!r.late && r.total && r.correct / r.total >= 0.6) void celebrate(perfect || r.rank <= 3);
  }, [r, perfect]);
  const after = new Date(r.answers_after).toLocaleString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
      className="mx-auto max-w-xl space-y-6 rounded-3xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
      {r.late ? (
        <p className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">وصل التسليم بعد انتهاء الوقت بأكثر من دقيقتين، فلم تُحتسب الإجابات.</p>
      ) : (
        <>
          <div className="flex justify-center">
            <ProgressRing value={r.total ? r.correct / r.total : 0} size={132} stroke={10} className="text-primary" label={`${r.correct} من ${r.total}`}>
              <div>
                <p className="text-3xl font-black tabular-nums leading-none">{r.correct}/{r.total}</p>
                <p className="mt-1 text-xs text-muted-foreground">إجابات صحيحة</p>
              </div>
            </ProgressRing>
          </div>
          <div>
            <h2 className="text-2xl font-black">{perfect ? 'علامة كاملة!' : r.rank <= 3 ? 'أنت على منصة التتويج الآن!' : 'أحسنت، سُلّمت إجاباتك'}</h2>
            <p className="mt-1 text-muted-foreground">ترتيبك الحالي <b className="text-foreground tabular-nums">{r.rank}</b> · نقاطك <b className="text-foreground tabular-nums">{r.score}</b> · الوقت {fmtClock(r.time_used_s)}</p>
          </div>
          <ul className="flex flex-wrap justify-center gap-1.5" aria-label="نتيجة كل سؤال">
            {r.results.map((ok, i) => (
              <li key={i} className={cn('grid h-8 w-8 place-items-center rounded-full', ok ? 'bg-success/15 text-success' : 'bg-destructive/10 text-destructive')}
                aria-label={`السؤال ${i + 1}: ${ok ? 'صحيح' : 'خطأ'}`}>
                {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">النقاط: 100 لكل إجابة صحيحة + مكافأة سرعة حتى 50. الإجابات الصحيحة تظهر بعد انتهاء التحدي ({after}) حتى لا تُتداول قبل أن يُنهيه الجميع.</p>
        </>
      )}
      <Button onClick={onBoard} size="lg" className="w-full sm:w-auto">لوحة الصدارة</Button>
    </motion.div>
  );
}
