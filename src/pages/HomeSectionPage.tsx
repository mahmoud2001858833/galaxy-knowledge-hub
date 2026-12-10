import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, Lock } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { findHomeSection, type HomeSection } from '@/config/platformSections';
import { SECTION_ACCENT } from '@/components/home/sectionAccent';
import { cn } from '@/lib/utils';
import NotFound from './NotFound';

/**
 * A home section's own page (/connect, /ai, /organize): a gradient hero in the section's colours and
 * its options as large cards. Data: HOME_SECTIONS. `children` adds section-specific content below.
 */
const HomeSectionPage: React.FC<{ sectionId: HomeSection['id']; children?: React.ReactNode; seoDescription?: string }> = ({ sectionId, children, seoDescription }) => {
  const s = findHomeSection(sectionId);
  if (!s) return <NotFound />;
  const [a, b] = SECTION_ACCENT[s.id];
  const pages = s.groups.flatMap((g) => g.pages);

  return (
    <PageShell>
      <SEO title={`${s.title} | آفاق العلم`} description={seoDescription ?? s.tagline} canonicalUrl={s.path} />

      <section
        className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
        style={{ background: `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))` }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <s.icon aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-56 w-56 -rotate-12 text-white/15 sm:h-72 sm:w-72" />
        <div className="relative max-w-2xl">
          <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">{s.title}</span>
          </nav>
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur-sm">
            <s.icon className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">{s.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">{s.tagline}</p>
        </div>
      </section>

      <div className={cn('grid gap-5', pages.length === 2 ? 'md:grid-cols-2' : pages.length === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3')}>
        {pages.map((p, i) => (
          <Link
            key={p.path}
            to={p.path}
            className="afaq-panel-in group relative flex flex-col gap-5 overflow-hidden rounded-[2rem] border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-7"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
              style={{ background: `linear-gradient(to left, hsl(var(${a})), hsl(var(${b})))` }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0 transition-all duration-500 group-hover:h-full"
              style={{ background: `linear-gradient(to top, hsl(var(${a}) / 0.08), transparent)` }}
            />
            <span className="relative flex items-start justify-between">
              <span
                className="afaq-on-color grid h-16 w-16 place-items-center rounded-2xl text-white shadow-md transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105"
                style={{ background: `linear-gradient(135deg, hsl(var(${a})), hsl(var(${b})))` }}
              >
                <p.icon className="h-8 w-8" aria-hidden />
              </span>
              {p.requiresAuth && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                  <Lock className="h-3 w-3" aria-hidden />
                  بحسابك
                </span>
              )}
            </span>
            <span className="relative flex-1">
              <span className="block text-2xl font-black text-card-foreground">{p.title}</span>
              <span className="mt-2 block leading-relaxed text-muted-foreground">{p.description}</span>
            </span>
            <span className="relative inline-flex items-center gap-2 text-sm font-black text-primary">
              ادخل
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
            </span>
          </Link>
        ))}
      </div>

      {children && <div className="mt-12">{children}</div>}
    </PageShell>
  );
};

export default HomeSectionPage;
