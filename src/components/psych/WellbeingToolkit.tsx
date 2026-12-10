import React, { useMemo, useState } from 'react';
import { BedDouble, BookHeart, CalendarHeart, Check, ClipboardCheck, HeartHandshake, Phone, Sparkles, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * «أدوات العافية» under the psychological guide: a private mood journal, a gratitude notebook, an exam-anxiety
 * plan, a sleep-cycle calculator and «متى أطلب مساعدة». Everything stays on this device (localStorage);
 * nothing is sent anywhere.
 */

type Tool = 'mood' | 'gratitude' | 'exam' | 'sleep' | 'help';
const TOOLS: { id: Tool; icon: LucideIcon; title: string; text: string }[] = [
  { id: 'mood', icon: CalendarHeart, title: 'يوميات المزاج', text: 'سجّل مزاجك كل يوم وشوف نمطك' },
  { id: 'gratitude', icon: BookHeart, title: 'دفتر الامتنان', text: '٣ أشياء حلوة صارت اليوم' },
  { id: 'exam', icon: ClipboardCheck, title: 'خطة قلق الامتحان', text: 'قبل وخلال وبعد الامتحان' },
  { id: 'sleep', icon: BedDouble, title: 'حاسبة النوم', text: 'أفضل وقت تنام فيه حسب دورات النوم' },
  { id: 'help', icon: HeartHandshake, title: 'متى أطلب مساعدة؟', text: 'علامات مهمة ومين تحكي معه' },
];

const MOODS = [
  { v: 1, emoji: '😞', label: 'تعبان كثير', tone: '--destructive' },
  { v: 2, emoji: '😕', label: 'مش منيح', tone: '--warning' },
  { v: 3, emoji: '😐', label: 'عادي', tone: '--muted-foreground' },
  { v: 4, emoji: '🙂', label: 'منيح', tone: '--chart-4' },
  { v: 5, emoji: '😄', label: 'ممتاز', tone: '--success' },
];

const today = () => new Date().toISOString().slice(0, 10);
const daysBack = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};
function useLocal<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : init; } catch { return init; }
  });
  return [v, (next: T) => { setV(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ } }];
}

/* ── mood journal ── */
type MoodLog = Record<string, { v: number; note?: string }>;
const MoodJournal: React.FC = () => {
  const [log, setLog] = useLocal<MoodLog>('wellbeing:mood', {});
  const [note, setNote] = useState(log[today()]?.note ?? '');
  const days = Array.from({ length: 14 }, (_, i) => daysBack(13 - i));
  const logged = days.filter((d) => log[d]);
  const avg = logged.length ? logged.reduce((s, d) => s + log[d].v, 0) / logged.length : 0;
  let streak = 0;
  for (let i = 0; i < 60 && log[daysBack(i)]; i++) streak++;
  const low = days.slice(-5).filter((d) => log[d] && log[d].v <= 2).length;
  const set = (v: number) => setLog({ ...log, [today()]: { v, note: note.trim() || undefined } });

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-bold text-foreground">كيف حاسس اليوم؟</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="مزاج اليوم">
          {MOODS.map((m) => (
            <button key={m.v} type="button" role="radio" aria-checked={log[today()]?.v === m.v} onClick={() => set(m.v)}
              className={cn('flex min-w-[4.75rem] flex-col items-center gap-1 rounded-2xl border px-3 py-2 transition',
                log[today()]?.v === m.v ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40')}>
              <span className="text-2xl" aria-hidden>{m.emoji}</span>
              <span className="text-xs font-bold text-muted-foreground">{m.label}</span>
            </button>
          ))}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => log[today()] && set(log[today()].v)} maxLength={200}
          placeholder="ليش؟ (اختياري، بيضل على جهازك بس)" className="mt-3 w-full rounded-2xl border border-border bg-secondary px-3 py-2 text-sm text-foreground outline-none focus:border-primary" rows={2} />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
          <span>آخر أسبوعين</span>
          <span>{streak ? `سلسلة ${streak} ${streak === 1 ? 'يوم' : 'أيام'} 🔥` : 'ابدأ سلسلتك اليوم'}</span>
        </div>
        <div className="flex items-end gap-1.5" dir="ltr">
          {days.map((d) => {
            const e = log[d];
            const m = e ? MOODS[e.v - 1] : null;
            return (
              <div key={d} className="flex flex-1 flex-col items-center gap-1" title={e?.note || d}>
                <div className="flex h-24 w-full items-end rounded-lg bg-secondary">
                  <div className="w-full rounded-lg transition-all" style={{ height: `${(e?.v ?? 0) * 20}%`, background: m ? `hsl(var(${m.tone}))` : 'transparent' }} />
                </div>
                <span className="text-[10px] text-muted-foreground">{Number(d.slice(8))}</span>
              </div>
            );
          })}
        </div>
      </div>
      {logged.length >= 3 && (
        <p className="rounded-2xl bg-secondary/70 px-3 py-2 text-sm leading-relaxed text-foreground">
          معدّل مزاجك {avg.toFixed(1)} من 5.
          {low >= 3 ? ' لاحظنا إنك تعبان أكثر من يومين بآخر فترة. احكي مع حدا بتثق فيه أو مع المرشد بمدرستك، ما في داعي تحمل الحمل لحالك.' : avg >= 3.5 ? ' أيامك ماشية منيح، كمّل على اللي بتعمله.' : ' جرّب تنفس الصندوق أو دفتر الامتنان بالأيام الصعبة.'}
        </p>
      )}
    </div>
  );
};

/* ── gratitude ── */
const Gratitude: React.FC = () => {
  const [book, setBook] = useLocal<Record<string, string[]>>('wellbeing:gratitude', {});
  const [items, setItems] = useState<string[]>(book[today()] ?? ['', '', '']);
  const saved = (book[today()] ?? []).filter(Boolean).length;
  const past = Object.entries(book).filter(([d]) => d !== today()).sort(([a], [b]) => b.localeCompare(a)).slice(0, 4);
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted-foreground">الدراسات بتقول إنه كتابة ٣ أشياء إيجابية كل يوم بتحسّن المزاج والنوم مع الوقت. ولا شي صغير كثير: فنجان قهوة مع أهلك، علامة منيحة، صاحب ضحّكك.</p>
      {items.map((it, i) => (
        <label key={i} className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold/20 text-sm font-black text-foreground">{i + 1}</span>
          <input value={it} maxLength={120} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder="اليوم كنت ممتن لـ…" className="flex-1 rounded-2xl border border-border bg-secondary px-3 py-2 text-sm text-foreground outline-none focus:border-primary" />
        </label>
      ))}
      <button type="button" onClick={() => setBook({ ...book, [today()]: items.map((x) => x.trim()) })}
        className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
        <Check className="h-4 w-4" /> احفظ
      </button>
      {saved > 0 && <p className="text-sm font-bold text-success">انحفظ ✓</p>}
      {past.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">من أيامك السابقة</p>
          {past.map(([d, xs]) => (
            <div key={d} className="rounded-2xl bg-secondary/70 px-3 py-2 text-sm">
              <span className="text-xs font-bold text-muted-foreground">{new Date(d).toLocaleDateString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              <p className="text-foreground">{xs.filter(Boolean).join(' · ')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── exam anxiety plan ── */
const EXAM_PLAN: { phase: string; items: string[] }[] = [
  { phase: 'الليلة اللي قبل', items: ['راجع الملخص بس، مش الكتاب كله', 'جهّز أغراضك (هوية، أقلام، آلة حاسبة) من الليل', 'نام ٧–٩ ساعات: النوم بيثبّت اللي درسته', 'خفّف الشاشات آخر ساعة قبل النوم'] },
  { phase: 'صباح الامتحان', items: ['افطر شي خفيف فيه بروتين', 'اشرب مي، وخفّف المنبهات', 'وصل بدري ١٥ دقيقة', 'ابعد عن نقاشات «شو درست؟» قبل الامتحان'] },
  { phase: 'خلال الامتحان', items: ['اقرأ الأسئلة كلها أول ٣ دقائق', 'ابدأ بالأسهل لتاخذ ثقة', 'إذا علقت: تنفّس ٤-٤-٤-٤ وانتقل للي بعده', 'خلي ٥ دقائق بالآخر للمراجعة'] },
  { phase: 'بعد الامتحان', items: ['ما تحاسب حالك على كل سؤال', 'اعمل شي بتحبه ساعة قبل ما ترجع تدرس', 'اكتب شو اشتغل معك لتعيده المرة الجاية'] },
];
const ExamPlan: React.FC = () => {
  const [done, setDone] = useLocal<string[]>('wellbeing:exam', []);
  const total = EXAM_PLAN.reduce((s, p) => s + p.items.length, 0);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-gradient-to-l from-brand-from to-brand-to transition-all" style={{ width: `${(done.length / total) * 100}%` }} /></span>
        <span className="text-xs font-bold text-muted-foreground">{done.length}/{total}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {EXAM_PLAN.map((p) => (
          <div key={p.phase} className="rounded-2xl border border-border bg-card p-4">
            <p className="mb-2 font-black text-foreground">{p.phase}</p>
            <ul className="space-y-1.5">
              {p.items.map((it) => {
                const on = done.includes(it);
                return (
                  <li key={it}>
                    <button type="button" onClick={() => setDone(on ? done.filter((x) => x !== it) : [...done, it])} className="flex w-full items-start gap-2 text-start text-sm">
                      <span className={cn('mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-success bg-success text-primary-foreground' : 'border-border')}>{on && <Check className="h-3 w-3" />}</span>
                      <span className={cn(on ? 'text-muted-foreground line-through' : 'text-foreground')}>{it}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setDone([])} className="text-xs font-bold text-muted-foreground hover:text-foreground">ابدأ من جديد لامتحان جديد</button>
    </div>
  );
};

/* ── sleep calculator ── */
const SleepCalc: React.FC = () => {
  const [wake, setWake] = useState('06:30');
  const options = useMemo(() => {
    const [h, m] = wake.split(':').map(Number);
    const wakeMin = h * 60 + m;
    return [6, 5, 4].map((cycles) => {
      const t = (((wakeMin - cycles * 90 - 15) % 1440) + 1440) % 1440;
      const hh = Math.floor(t / 60);
      const mm = t % 60;
      const label = new Date(2000, 0, 1, hh, mm).toLocaleTimeString('ar-JO', { hour: 'numeric', minute: '2-digit' });
      return { cycles, label, hours: (cycles * 1.5).toString() };
    });
  }, [wake]);
  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-3 text-sm font-bold text-foreground">
        بدي أصحى الساعة
        <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="rounded-2xl border border-border bg-secondary px-3 py-2 text-foreground outline-none focus:border-primary" dir="ltr" />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((o, i) => (
          <div key={o.cycles} className={cn('rounded-2xl border p-4 text-center', i === 0 ? 'border-primary bg-primary/10' : 'border-border bg-card')}>
            <p className="text-2xl font-black text-foreground">{o.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{o.cycles} دورات نوم · {o.hours} ساعات {i === 0 ? '(الأفضل)' : ''}</p>
          </div>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">دورة النوم حوالي ٩٠ دقيقة، والصحيان بآخر دورة بيخليك أنشط من الصحيان بنصّها. حسبنا ١٥ دقيقة لتغفى. المراهقين بيحتاجوا ٨–١٠ ساعات بالعادة.</p>
    </div>
  );
};

/* ── when to ask for help ── */
const AskHelp: React.FC = () => (
  <div className="space-y-4">
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="mb-2 font-black text-foreground">احكي مع حدا إذا لاحظت إنك:</p>
      <ul className="grid gap-1.5 text-sm text-foreground sm:grid-cols-2">
        {['حزين أو متضايق أغلب الأيام لأكثر من أسبوعين', 'ما عدت تستمتع بأشياء كنت تحبها', 'نومك أو أكلك تغيّر كثير', 'صعب عليك تركّز بالدراسة', 'بتبعد عن أهلك وصحابك', 'بتفكر تأذي حالك'].map((t) => (
          <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />{t}</li>
        ))}
      </ul>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl bg-secondary/70 p-4">
        <p className="font-black text-foreground">المرشد التربوي</p>
        <p className="mt-1 text-sm text-muted-foreground">بمدرستك، وكلامك معه سرّي. هو موجود لهالشي بالضبط.</p>
      </div>
      <div className="rounded-2xl bg-secondary/70 p-4">
        <p className="font-black text-foreground">شخص بالغ بتثق فيه</p>
        <p className="mt-1 text-sm text-muted-foreground">أهلك، معلم قريب منك، قريب. ابدأ بجملة: «بدي أحكي معك بشي مضايقني».</p>
      </div>
      <a href="tel:911" className="afaq-on-color rounded-2xl bg-destructive p-4 text-white">
        <p className="flex items-center gap-2 font-black"><Phone className="h-4 w-4" /> الطوارئ ٩١١</p>
        <p className="mt-1 text-sm text-white/90">إذا إنت أو حدا قريب منك بخطر الآن، اتصل فوراً.</p>
      </a>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">المرشد النفسي بالمنصة بيساعدك تفهم مشاعرك وتهدّي حالك، بس ما بيغني عن مختص.</p>
  </div>
);

export const WellbeingToolkit: React.FC = () => {
  const [tool, setTool] = useState<Tool>('mood');
  return (
    <section className="mt-10" aria-labelledby="wellbeing-title">
      <h2 id="wellbeing-title" className="mb-1 flex items-center gap-2 text-xl font-black text-foreground"><Sparkles className="h-5 w-5 text-primary" /> أدوات العافية</h2>
      <p className="mb-4 text-sm text-muted-foreground">كلها خاصة فيك وبتنحفظ على جهازك بس.</p>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tool === t.id} onClick={() => setTool(t.id)}
            className={cn('flex min-w-[10rem] shrink-0 items-center gap-2.5 rounded-2xl border p-3 text-start transition',
              tool === t.id ? 'afaq-on-color border-transparent bg-gradient-to-br from-brand-from to-brand-to text-white' : 'border-border bg-card hover:border-primary/40')}>
            <t.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span>
              <span className="block text-sm font-black">{t.title}</span>
              <span className={cn('block text-[11px]', tool === t.id ? 'text-white/85' : 'text-muted-foreground')}>{t.text}</span>
            </span>
          </button>
        ))}
      </div>
      <div role="tabpanel" key={tool} className="afaq-panel-in rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        {tool === 'mood' && <MoodJournal />}
        {tool === 'gratitude' && <Gratitude />}
        {tool === 'exam' && <ExamPlan />}
        {tool === 'sleep' && <SleepCalc />}
        {tool === 'help' && <AskHelp />}
      </div>
    </section>
  );
};
