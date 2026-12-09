import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { HOME_SECTIONS, type HomeSection, type PlatformPage } from '@/config/platformSections';
import { useReveal } from '@/lib/useReveal';
import { cn } from '@/lib/utils';

/**
 * «أقسام المنصة الرئيسية»: a rail of the six sections (number, icon, name) beside a showcase panel.
 * The panel opens with a brand band (big watermark icon, name, tagline) and the section's tools as
 * cards whose icon sits in a mosaic diamond, like the logo's tiles. Phones: the rail scrolls sideways.
 * Data: HOME_SECTIONS in src/config/platformSections.ts.
 */

const ACCENT: Record<HomeSection['id'], string> = {
  experiments: '--brand-from',
  scientific: '--brand-to',
  literary: '--gold',
  bridge: '--chart-5',
  ai: '--chart-4',
  btec: '--primary',
};

const plural = (n: number) => (n >= 3 && n <= 10 ? 'أدوات' : 'أداة');

const ToolCard: React.FC<{ page: PlatformPage; accent: string; delay: number }> = ({ page, accent, delay }) => (
  <Link
    to={page.path}
    className="afaq-panel-in group relative flex flex-col gap-4 overflow-hidden rounded-[1.4rem] border border-border bg-card p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    style={{ animationDelay: `${delay}ms`, ['--accent' as string]: `var(${accent})` }}
  >
    {/* accent wash that rises on hover */}
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0 transition-all duration-500 group-hover:h-full"
      style={{ background: 'linear-gradient(to top, hsl(var(--accent) / 0.10), transparent)' }}
    />
    <span className="relative flex items-start justify-between gap-3">
      {/* icon in a mosaic diamond */}
      <span className="relative flex h-12 w-12 items-center justify-center">
        <span
          aria-hidden
          className="absolute inset-1 rotate-45 rounded-lg transition-transform duration-500 group-hover:rotate-[135deg]"
          style={{ background: 'hsl(var(--accent) / 0.14)', boxShadow: 'inset 0 0 0 1px hsl(var(--accent) / 0.25)' }}
        />
        <page.icon className="relative h-5 w-5" style={{ color: 'hsl(var(--accent))' }} aria-hidden />
      </span>
      {page.requiresAuth && (
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          <Lock className="h-3 w-3" aria-hidden />
          بحسابك
        </span>
      )}
    </span>
    <span className="relative flex-1">
      <span className="block text-base font-black text-card-foreground">{page.title}</span>
      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{page.description}</span>
    </span>
    <span className="relative flex items-center justify-between">
      <span className="text-xs font-bold text-muted-foreground transition-colors group-hover:text-foreground">افتح الأداة</span>
      <span
        className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-border transition-colors duration-300 group-hover:border-transparent group-hover:text-white"
      >
        <span aria-hidden className="absolute inset-0 scale-0 rounded-full transition-transform duration-300 group-hover:scale-100" style={{ background: 'hsl(var(--accent))' }} />
        <ArrowLeft className="relative h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
      </span>
    </span>
  </Link>
);

export const MainSections: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  const [activeId, setActiveId] = useState<HomeSection['id']>(HOME_SECTIONS[0].id);
  const active = HOME_SECTIONS.find((s) => s.id === activeId) ?? HOME_SECTIONS[0];
  const activeIndex = HOME_SECTIONS.indexOf(active);
  const total = active.groups.reduce((c, g) => c + g.pages.length, 0);
  let n = 0;

  return (
    <section aria-labelledby="main-sections-title" className="scroll-mt-24" id="main-sections">
      <div className="mb-10 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">أقسام المنصة الرئيسية</span>
        <h2 id="main-sections-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          ستة أقسام، كل واحد عالم كامل
        </h2>
        <p className="max-w-2xl text-muted-foreground">اختر قسماً لتشوف أدواته.</p>
      </div>

      <div ref={ref} data-shown={shown} className="afaq-reveal grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* rail */}
        <div
          role="tablist"
          aria-label="أقسام المنصة"
          aria-orientation="vertical"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
        >
          {HOME_SECTIONS.map((s, i) => {
            const on = s.id === activeId;
            const accent = `hsl(var(${ACCENT[s.id]}))`;
            const count = s.groups.reduce((c, g) => c + g.pages.length, 0);
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                id={`home-tab-${s.id}`}
                aria-selected={on}
                aria-controls="home-section-panel"
                onClick={() => setActiveId(s.id)}
                className={cn(
                  'group relative flex shrink-0 items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-right transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:py-4',
                  on ? 'border-border bg-card shadow-lg' : 'border-transparent hover:bg-card/70',
                )}
              >
                {/* active bar */}
                <span
                  aria-hidden
                  className={cn('absolute inset-y-3 right-0 w-1 rounded-full transition-all duration-300', on ? 'opacity-100' : 'opacity-0')}
                  style={{ background: accent }}
                />
                <span className={cn('font-brand text-sm font-bold tabular-nums transition-colors', on ? '' : 'text-muted-foreground/60')} style={on ? { color: accent } : undefined} dir="ltr">
                  0{i + 1}
                </span>
                <span
                  className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300', on ? 'text-white shadow-md' : 'bg-muted text-muted-foreground group-hover:text-foreground')}
                  style={on ? { background: accent } : undefined}
                >
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className={cn('block whitespace-nowrap font-black transition-colors', on ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground')}>{s.title}</span>
                  <span className="hidden text-xs text-muted-foreground lg:block">
                    {count} {plural(count)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* showcase panel */}
        <div
          id="home-section-panel"
          role="tabpanel"
          aria-labelledby={`home-tab-${active.id}`}
          className="overflow-hidden rounded-[2rem] border border-border bg-paper shadow-sm"
        >
          <div key={active.id}>
            {/* brand band */}
            <div className="relative overflow-hidden bg-gradient-to-l from-brand-from to-brand-to px-6 py-7 text-white sm:px-9 sm:py-9">
              <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent_70%)]">
                <div className="afaq-mosaic afaq-mosaic-light h-full w-full" />
              </div>
              <active.icon aria-hidden className="afaq-panel-in pointer-events-none absolute -left-6 -top-6 h-44 w-44 rotate-12 text-white/10" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="afaq-panel-in">
                  <span className="mb-2 inline-flex items-center gap-2 text-xs font-bold text-white/75">
                    <span className="font-brand" dir="ltr">
                      0{activeIndex + 1} / 0{HOME_SECTIONS.length}
                    </span>
                    <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden />
                    {total} {plural(total)}
                  </span>
                  <h3 className="text-3xl font-black leading-tight sm:text-4xl">{active.title}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">{active.tagline}</p>
                </div>
                <Link
                  to={active.path}
                  className="afaq-panel-in inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[hsl(var(--brand-to))] shadow-lg transition hover:bg-white/90 sm:self-auto"
                  style={{ animationDelay: '80ms' }}
                >
                  ادخل القسم
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>

            {/* tools */}
            <div className="flex flex-col gap-7 p-5 sm:p-8">
              {active.groups.map((g, gi) => (
                <div key={g.title ?? gi}>
                  {g.title && (
                    <h4 className="afaq-panel-in mb-4 flex items-center gap-3 text-sm font-black text-foreground/80">
                      <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
                      {g.title}
                      <span aria-hidden className="h-px flex-1 bg-border" />
                    </h4>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {g.pages.map((p) => (
                      <ToolCard key={p.path} page={p} accent={ACCENT[active.id]} delay={80 + n++ * 55} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
