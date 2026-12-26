import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { logPractice } from '@/lib/learning/events';
import type { LabDef } from './types';

const mix = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ROUND = 5;

export function Quiz({ def }: { def: LabDef }) {
  const [round, setRound] = useState(0);
  // unseen questions come first in the next round
  const items = useMemo(() => {
    const start = (round * ROUND) % Math.max(1, def.quiz.length);
    const order = [...def.quiz.slice(start), ...def.quiz.slice(0, start)].slice(0, ROUND);
    return order.map((q) => ({ ...q, order: mix(q.options.map((_, i) => i)) }));
  }, [def, round]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const q = items[i];

  const pick = (o: number) => {
    if (picked !== null) return;
    const ok = o === q.answer;
    setPicked(o); if (ok) setRight((n) => n + 1);
    void logPractice([{ kind: 'sim_quiz', subject: def.subject, unit: def.title, item_ref: `bench:${def.id}:${def.quiz.findIndex((x) => x.q === q.q)}`, correct: ok }]);
  };
  const again = () => { setRound((n) => n + 1); setI(0); setPicked(null); setRight(0); };

  if (!q) {
    return (
      <div className="py-8 text-center">
        <p className="bench-num text-4xl font-bold">{right} / {items.length}</p>
        <p className="mt-3 text-muted-foreground">{right === items.length ? 'كل الإجابات صحيحة. أتقنت هذه التجربة.' : 'ارجع إلى التجربة وجرّب ما أخطأت فيه، ثم أعد الاختبار.'}</p>
        <button onClick={again} className="mt-5 min-h-[44px] rounded-lg bg-primary px-6 font-bold text-primary-foreground">أسئلة جديدة</button>
      </div>
    );
  }
  return (
    <div>
      <p className="text-sm text-muted-foreground">السؤال <span className="bench-num">{i + 1}</span> من <span className="bench-num">{items.length}</span></p>
      <h3 className="mt-2 text-lg font-bold leading-relaxed">{q.q}</h3>
      <div className="mt-4 space-y-2">
        {q.order.map((o) => {
          const state = picked === null ? '' : o === q.answer ? 'border-success bg-success/10' : o === picked ? 'border-destructive bg-destructive/10' : 'opacity-60';
          return (
            <button key={o} onClick={() => pick(o)} disabled={picked !== null} className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg border border-border px-4 py-2 text-right leading-relaxed transition-colors enabled:hover:border-primary ${state}`}>
              <span>{q.options[o]}</span>
              {picked !== null && o === q.answer && <Check className="h-5 w-5 shrink-0 text-success" />}
              {picked === o && o !== q.answer && <X className="h-5 w-5 shrink-0 text-destructive" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="mt-4">
          <p className="leading-loose text-muted-foreground">{q.why}</p>
          <button onClick={() => { setI(i + 1); setPicked(null); }} className="mt-4 min-h-[44px] w-full rounded-lg bg-primary font-bold text-primary-foreground">{i + 1 < items.length ? 'السؤال التالي' : 'النتيجة'}</button>
        </div>
      )}
    </div>
  );
}
