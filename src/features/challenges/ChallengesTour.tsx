import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Lock, Play, Sparkles, Timer, Trophy, X, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BADGES, KIND, ProgressRing } from './ui';

/**
 * «جولة التحديات»: a short, animated first-visit tour (5 steps) before the challenge list.
 * Shown once (localStorage), and replayable from the page header.
 */

export const TOUR_KEY = 'challenges:tourSeen:v1';
export const tourSeen = () => { try { return localStorage.getItem(TOUR_KEY) === '1'; } catch { return true; } };

/** Step 3's live mini-demo: a question, a ticking ring, a tap, and the points flying in. */
function ScoringDemo() {
  const [t, setT] = useState(0); // 0..60 ticks, loops
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setT(40); return; }
    const id = window.setInterval(() => setT((x) => (x + 1) % 64), 110);
    return () => window.clearInterval(id);
  }, []);
  const answered = t >= 26;
  const left = answered ? 0.62 : 1 - t / 70;
  const options = ['الميتوكوندريا', 'النواة', 'الرايبوسوم', 'الجدار الخلوي'];
  return (
    <div className="mx-auto w-full max-w-sm rounded-3xl border border-border bg-card p-4 text-start shadow-lg" aria-hidden>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-bold text-muted-foreground">سؤال ٣ من ١٠</span>
        <ProgressRing value={left} size={38} stroke={4} className={left < 0.3 ? 'text-destructive' : 'text-primary'}><Timer className="h-3.5 w-3.5" /></ProgressRing>
      </div>
      <p className="mb-3 text-sm font-bold text-foreground">مين «مصنع الطاقة» في الخلية؟</p>
      <ul className="grid grid-cols-2 gap-2 text-xs">
        {options.map((o, i) => (
          <li key={o} className={cn('rounded-xl border px-2 py-2 text-center font-semibold transition-all duration-300',
            answered && i === 0 ? 'scale-105 border-success bg-success/15 text-success' : 'border-border bg-secondary/60 text-foreground')}>
            {o}
          </li>
        ))}
      </ul>
      <div className="relative mt-3 h-8">
        <AnimatePresence>
          {answered && (
            <motion.div key="pts" initial={{ opacity: 0, y: 14, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 text-sm font-black">
              <span className="rounded-full bg-primary px-2.5 py-1 text-primary-foreground">+100</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-gold-foreground"><Zap className="h-3.5 w-3.5" />+31 سرعة</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const STEPS: { title: string; text: string; body: React.ReactNode }[] = [
  {
    title: 'أهلاً بساحة التحديات',
    text: 'أسئلة قصيرة على وقت، من منهاجك، وترتيب حيّ بينك وبين زملائك والمدارس الثانية. خلّينا نوريك كيف بتشتغل بدقيقة.',
    body: (
      <div className="relative mx-auto grid h-44 w-44 place-items-center">
        <motion.span className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-from to-brand-to opacity-20" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 2.4, repeat: Infinity }} />
        <motion.span className="absolute inset-6 rounded-full bg-gradient-to-br from-brand-from to-brand-to opacity-30" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 2.4, repeat: Infinity, delay: 0.3 }} />
        <span className="afaq-on-color relative grid h-24 w-24 place-items-center rounded-[2rem] bg-gradient-to-br from-brand-from to-brand-to text-white shadow-xl">
          <Trophy className="h-12 w-12" />
        </span>
      </div>
    ),
  },
  {
    title: 'أربع أنواع من التحديات',
    text: 'كل نوع إله جمهوره وجائزته. شوف بطاقة النوع على كل تحدي لتعرف مع مين بتتنافس.',
    body: (
      <ul className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(KIND) as (keyof typeof KIND)[]).map((k, i) => {
          const K = KIND[k];
          return (
            <motion.li key={k} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}
              className="flex gap-3 rounded-2xl border border-border bg-card p-3 text-start">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><K.icon className="h-5 w-5" /></span>
              <span><span className="block text-sm font-black text-foreground">{K.label}</span><span className="block text-xs leading-relaxed text-muted-foreground">{K.hint}</span></span>
            </motion.li>
          );
        })}
      </ul>
    ),
  },
  {
    title: 'كيف بتنحسب نقاطك',
    text: '١٠٠ نقطة لكل إجابة صحيحة، وفوقها مكافأة سرعة لحد ٥٠. محاولة وحدة بس، والوقت بيمشي حتى لو طلعت من الصفحة. التصحيح على الخادم، فما في غش.',
    body: <ScoringDemo />,
  },
  {
    title: 'المواسم والشارات',
    text: 'كل شهر موسم جديد: نقاطك بتتجمع، وبتطلع بترتيب أبطال الموسم. ومع كل إنجاز بتفتح شارة.',
    body: (
      <ul className="flex flex-wrap justify-center gap-3">
        {(Object.keys(BADGES) as (keyof typeof BADGES)[]).map((b, i) => {
          const B = BADGES[b];
          return (
            <motion.li key={b} initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.12 * i, type: 'spring', stiffness: 260, damping: 16 }}
              className="flex w-24 flex-col items-center gap-1.5 text-center">
              <span className={cn('grid h-14 w-14 place-items-center rounded-2xl shadow', i < 2 ? 'bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground' : 'bg-secondary text-muted-foreground')}>
                {i < 2 ? <B.icon className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
              </span>
              <span className="text-xs font-black text-foreground">{B.label}</span>
              <span className="text-[10px] leading-tight text-muted-foreground">{B.text}</span>
            </motion.li>
          );
        })}
      </ul>
    ),
  },
  {
    title: 'جاهز؟',
    text: 'ابدأ بتحدّي الأسبوع، هو أسهل باب تدخل منه. وبالتوفيق!',
    body: (
      <motion.div className="mx-auto grid h-36 w-36 place-items-center rounded-full bg-success/15 text-success" initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
        <Sparkles className="h-16 w-16" />
      </motion.div>
    ),
  },
];

export function ChallengesTour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const last = i === STEPS.length - 1;
  const finish = () => { try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* private mode */ } onClose(); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      if (e.key === 'ArrowLeft') setI((x) => Math.min(STEPS.length - 1, x + 1)); // RTL: left = next
      if (e.key === 'ArrowRight') setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = STEPS[i];
  return (
    <section aria-label="جولة تعريفية بالتحديات" className="relative mb-10 overflow-hidden rounded-[2.5rem] border border-border bg-card shadow-xl">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-secondary">
        <motion.span className="block h-full bg-gradient-to-l from-brand-from to-brand-to" animate={{ width: `${((i + 1) / STEPS.length) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </span>
      <button type="button" onClick={finish} className="absolute left-4 top-5 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-secondary hover:text-foreground">
        تخطَّ <X className="h-3.5 w-3.5" />
      </button>

      <div className="grid gap-8 px-6 pb-8 pt-12 sm:px-12 lg:grid-cols-2 lg:items-center">
        <AnimatePresence mode="wait">
          <motion.div key={`t${i}`} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }} className="space-y-3" aria-live="polite">
            <p className="font-brand text-sm font-black text-primary">الخطوة {i + 1} من {STEPS.length}</p>
            <h2 className="text-3xl font-black leading-tight text-foreground sm:text-4xl">{s.title}</h2>
            <p className="text-base leading-relaxed text-muted-foreground">{s.text}</p>
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.div key={`b${i}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
            {s.body}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border bg-secondary/40 px-6 py-4 sm:px-12">
        <button type="button" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-bold text-muted-foreground transition hover:text-foreground disabled:opacity-0">
          <ArrowRight className="h-4 w-4" /> السابق
        </button>
        <div className="flex gap-1.5" role="tablist" aria-label="خطوات الجولة">
          {STEPS.map((_, j) => (
            <button key={j} type="button" role="tab" aria-selected={j === i} aria-label={`الخطوة ${j + 1}`} onClick={() => setI(j)}
              className={cn('h-2.5 rounded-full transition-all', j === i ? 'w-8 bg-primary' : 'w-2.5 bg-border hover:bg-muted-foreground')} />
          ))}
        </div>
        <button type="button" onClick={() => (last ? finish() : setI((x) => x + 1))}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-5 py-2.5 text-sm font-black text-primary-foreground shadow transition hover:bg-primary/90">
          {last ? <><Play className="h-4 w-4" /> يلا نبدأ</> : <>التالي <ArrowLeft className="h-4 w-4" /></>}
        </button>
      </div>
    </section>
  );
}
