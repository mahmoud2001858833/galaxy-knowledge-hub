import React, { useEffect, useState } from 'react';
import { BookOpenCheck, FlaskConical, LayoutGrid, LineChart, type LucideIcon } from 'lucide-react';
import { useReveal } from '@/lib/useReveal';
import { usePerfTier } from '@/contexts/PerfTierContext';
import { cn } from '@/lib/utils';

/**
 * A light intro tour: four steps on one line. The active step moves on its own every few seconds
 * once the tour is on screen (not in the light tier / reduced motion), and a tap picks a step.
 */

const STEPS: { title: string; text: string; icon: LucideIcon }[] = [
  { title: 'اختر قسمك', text: 'التجارب العلمية، المواد العلمية والأدبية، جسر التواصل، الذكاء الاصطناعي، وBTEC.', icon: LayoutGrid },
  { title: 'تعلّم من كتابك', text: 'كل مادة مرتّبة حسب صفك ووحداتك، ومساعد ذكي يشرح من الكتاب المدرسي نفسه.', icon: BookOpenCheck },
  { title: 'جرّب وتحدَّ', text: 'مختبرات تفاعلية تشوف فيها الفكرة بعينك، وألغاز وتحديات بنقاط ولوحة صدارة.', icon: FlaskConical },
  { title: 'تابع تقدّمك', text: 'ملف نموّك يبيّن قوتك وما تراجعه بعدها، ويوصل لمعلمك وأهلك عبر جسر التواصل.', icon: LineChart },
];

const STEP_MS = 3600;

export const QuickTour: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  const { isLight } = usePerfTier();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!shown || isLight || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % STEPS.length), STEP_MS);
    return () => window.clearInterval(t);
  }, [shown, isLight, paused]);

  const progress = (active / (STEPS.length - 1)) * 100;

  return (
    <section aria-labelledby="tour-title" className="scroll-mt-24" id="platform-tour">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">جولة سريعة</span>
        <h2 id="tour-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          كيف تستفيد من آفاق العلم؟
        </h2>
        <p className="max-w-2xl text-muted-foreground">أربع خطوات، ودقيقة وحدة تكفي لتعرف وين كل شي.</p>
      </div>

      <div
        ref={ref}
        data-shown={shown}
        className="afaq-reveal relative rounded-[2rem] border border-border bg-card p-5 shadow-sm sm:p-8"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative">
        {/* progress rail (desktop): runs between the centres of the first and last step icons */}
        <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[1.875rem] hidden h-[2px] bg-border sm:block">
          <div
            className="h-full bg-gradient-to-l from-brand-from via-gold to-brand-to transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ol className="relative grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-0">
          {STEPS.map(({ title, icon: Icon }, i) => {
            const on = i === active;
            const done = i < active;
            return (
              <li key={title}>
                <button
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setPaused(true);
                  }}
                  aria-current={on ? 'step' : undefined}
                  className="flex w-full flex-col items-center gap-2 rounded-2xl p-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      'relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-500',
                      on
                        ? 'scale-110 bg-gradient-to-br from-brand-from to-brand-to text-white shadow-lg shadow-brand-to/25'
                        : done
                          ? 'bg-accent text-accent-foreground'
                          : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-gold text-[10px] font-black text-gold-foreground">
                      {i + 1}
                    </span>
                  </span>
                  <span className={cn('text-sm font-bold transition-colors', on ? 'text-foreground' : 'text-muted-foreground')}>{title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        </div>

        <p key={active} className="afaq-panel-in mx-auto mt-5 max-w-xl text-center text-base leading-relaxed text-foreground/85" aria-live="polite">
          {STEPS[active].text}
        </p>
      </div>
    </section>
  );
};
