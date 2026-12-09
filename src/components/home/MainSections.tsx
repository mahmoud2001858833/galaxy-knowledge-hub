import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpLeft, Lock } from 'lucide-react';
import { HOME_SECTIONS, type PlatformPage } from '@/config/platformSections';
import { useReveal } from '@/lib/useReveal';
import { cn } from '@/lib/utils';

/**
 * «أقسام المنصة الرئيسية»: six section tiles; picking one opens its tools below with a soft
 * slide-in. Data: HOME_SECTIONS in src/config/platformSections.ts.
 */

const PageLink: React.FC<{ page: PlatformPage; delay: number }> = ({ page, delay }) => (
  <Link
    to={page.path}
    className="afaq-panel-in group flex items-start gap-3 rounded-2xl border border-border bg-background/70 p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    style={{ animationDelay: `${delay}ms` }}
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
      <page.icon className="h-5 w-5" aria-hidden />
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-1.5 font-bold text-card-foreground">
        {page.title}
        {page.requiresAuth && <Lock className="h-3 w-3 text-muted-foreground" aria-label="يتطلب تسجيل الدخول" />}
      </span>
      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{page.description}</span>
    </span>
    <ArrowUpLeft className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" aria-hidden />
  </Link>
);

export const MainSections: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  const [activeId, setActiveId] = useState(HOME_SECTIONS[0].id);
  const active = HOME_SECTIONS.find((s) => s.id === activeId) ?? HOME_SECTIONS[0];
  let n = 0;

  return (
    <section aria-labelledby="main-sections-title" className="scroll-mt-24" id="main-sections">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">أقسام المنصة الرئيسية</span>
        <h2 id="main-sections-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          ستة أقسام، كل واحد عالم كامل
        </h2>
        <p className="max-w-2xl text-muted-foreground">اختر قسماً لتشوف أدواته.</p>
      </div>

      <div ref={ref} role="tablist" aria-label="أقسام المنصة" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {HOME_SECTIONS.map((s, i) => {
          const on = s.id === activeId;
          const count = s.groups.reduce((c, g) => c + g.pages.length, 0);
          return (
            <div key={s.id} data-shown={shown} className="afaq-reveal flex" style={{ transitionDelay: `${i * 70}ms` }}>
            <button
              type="button"
              role="tab"
              id={`home-tab-${s.id}`}
              aria-selected={on}
              aria-controls="home-section-panel"
              onClick={() => setActiveId(s.id)}
              className={cn(
                'group relative flex w-full flex-col items-center gap-3 overflow-hidden rounded-[1.5rem] border p-5 text-center transition-[border-color,box-shadow,background-color] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                on
                  ? 'border-transparent bg-gradient-to-br from-brand-from to-brand-to text-white shadow-xl shadow-brand-to/20'
                  : 'border-border bg-card hover:border-primary/40 hover:shadow-lg',
              )}
            >
              <span aria-hidden className={cn('absolute -left-3 -top-3 h-10 w-10 rotate-45 rounded-md', on ? 'bg-white/15' : 'bg-gold/15')} />
              <span
                className={cn(
                  'relative flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105',
                  on ? 'bg-white/20 text-white' : 'bg-accent text-accent-foreground',
                )}
              >
                <s.icon className="h-7 w-7" aria-hidden />
              </span>
              <span className="relative text-base font-black leading-tight">{s.title}</span>
              <span className={cn('relative text-xs font-semibold', on ? 'text-white/80' : 'text-muted-foreground')}>{count} {count >= 3 && count <= 10 ? 'أدوات' : 'أداة'}</span>
            </button>
            </div>
          );
        })}
      </div>

      <div
        id="home-section-panel"
        role="tabpanel"
        aria-labelledby={`home-tab-${active.id}`}
        className="relative mt-5 overflow-hidden rounded-[2rem] border border-border bg-card p-5 shadow-sm sm:p-8"
      >
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 [mask-image:linear-gradient(to_right,black,transparent)]">
          <div className="afaq-mosaic h-full w-full" />
        </div>
        <div key={active.id} className="relative">
          <div className="afaq-panel-in mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-2xl font-black">
                <active.icon className="h-6 w-6 text-primary" aria-hidden />
                {active.title}
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{active.tagline}</p>
            </div>
            <Link
              to={active.path}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-border px-4 py-2 text-sm font-bold text-primary transition hover:border-primary/40 hover:bg-accent sm:self-auto"
            >
              افتح القسم
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          <div className="flex flex-col gap-6">
            {active.groups.map((g, gi) => (
              <div key={g.title ?? gi}>
                {g.title && (
                  <h4 className="afaq-panel-in mb-3 flex items-center gap-2 text-sm font-black text-muted-foreground">
                    <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
                    {g.title}
                  </h4>
                )}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.pages.map((p) => (
                    <PageLink key={p.path} page={p} delay={60 + n++ * 45} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
