import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { HOME_SECTIONS, type HomeSection } from '@/config/platformSections';
import { useReveal } from '@/lib/useReveal';
import { cn } from '@/lib/utils';
import { SECTION_ACCENT } from './sectionAccent';

/**
 * «أقسام المنصة»: all seven sections visible at once as a bento grid, so a visitor sees the whole
 * platform at a glance. Each card: a gradient band (number + icon), title, tagline, its options as
 * direct links, and «ادخل القسم». Data: HOME_SECTIONS in src/config/platformSections.ts.
 */

/** Bento spans on large screens (6 columns): 3+3 / 2+2+2 / 3+3. */
const SPAN: Record<HomeSection['id'], string> = {
  experiments: 'lg:col-span-3',
  scientific: 'lg:col-span-3',
  literary: 'lg:col-span-2',
  bridge: 'lg:col-span-2',
  ai: 'lg:col-span-2',
  btec: 'lg:col-span-3',
  organize: 'lg:col-span-3',
};

const SectionCard: React.FC<{ s: HomeSection; index: number; shown: boolean }> = ({ s, index, shown }) => {
  const [a, b] = SECTION_ACCENT[s.id];
  const pages = s.groups.flatMap((g) => g.pages);
  const wide = SPAN[s.id] === 'lg:col-span-3';
  return (
    <article
      data-shown={shown}
      className={cn('afaq-reveal group/card relative flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-shadow duration-300 hover:shadow-xl', SPAN[s.id])}
      style={{ transitionDelay: `${index * 70}ms` }}
    >
      {/* band */}
      <Link
        to={s.path}
        aria-label={`ادخل قسم ${s.title}`}
        className="afaq-on-color relative block h-32 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-36"
        style={{ background: `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))` }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_75%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <s.icon
          aria-hidden
          className="absolute -bottom-6 left-4 h-36 w-36 -rotate-12 text-white/20 transition-transform duration-700 group-hover/card:-rotate-3 group-hover/card:scale-110"
        />
        <span className="absolute right-5 top-4 font-brand text-4xl font-bold text-white/90 drop-shadow-sm" dir="ltr">
          0{index + 1}
        </span>
        <span className="absolute bottom-4 right-5 grid h-12 w-12 place-items-center rounded-2xl bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
          <s.icon className="h-6 w-6" aria-hidden />
        </span>
      </Link>

      {/* body */}
      <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <div>
          <h3 className="text-2xl font-black text-card-foreground">{s.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.tagline}</p>
        </div>

        <ul className={cn('grid grid-cols-1 gap-2', wide && pages.length > 2 ? 'sm:grid-cols-2' : '')}>
          {pages.map((p) => (
            <li key={p.path}>
              <Link
                to={p.path}
                className="group/opt flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent hover:bg-card hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className="afaq-on-color grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white transition-transform duration-300 group-hover/opt:-rotate-6"
                  style={{ background: `linear-gradient(135deg, hsl(var(${a})), hsl(var(${b})))` }}
                >
                  <p.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <span className="truncate">{p.title}</span>
                    {p.requiresAuth && <Lock className="h-3 w-3 shrink-0 text-muted-foreground" aria-label="يحتاج تسجيل دخول" />}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{p.description}</span>
                </span>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover/opt:-translate-x-1 group-hover/opt:text-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>

        <Link
          to={s.path}
          className="mt-auto inline-flex items-center gap-2 self-start rounded-xl px-1 text-sm font-black text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          ادخل القسم
          <ArrowLeft className="h-4 w-4 transition-transform group-hover/card:-translate-x-1" aria-hidden />
        </Link>
      </div>
    </article>
  );
};

export const MainSections: React.FC = () => {
  const [ref, shown] = useReveal<HTMLDivElement>();
  return (
    <section aria-labelledby="main-sections-title" className="scroll-mt-24" id="main-sections">
      <div className="mb-10 flex flex-col items-center gap-3 text-center">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">أقسام المنصة</span>
        <h2 id="main-sections-title" className="text-3xl font-black tracking-tight sm:text-4xl">
          سبعة أقسام، كل واحد عالم كامل
        </h2>
        <p className="max-w-2xl text-muted-foreground">كل اللي بتحتاجه بالمدرسة قدّامك: اضغط على أي قسم، أو افتح أداته مباشرة.</p>
      </div>

      <div ref={ref} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {HOME_SECTIONS.map((s, i) => <SectionCard key={s.id} s={s} index={i} shown={shown} />)}
      </div>
    </section>
  );
};
