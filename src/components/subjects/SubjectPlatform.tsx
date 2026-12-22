import React, { Suspense, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, X, type LucideIcon } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { SubjectArt, type SubjectArtKind } from './SubjectArt';
import { LAB_SUBJECTS, labToolsFor, type LabSubject } from '@/features/science-lab/registry';
import { LabToolCard } from '@/features/science-lab/LabToolCard';

/**
 * One layout for the subject platforms (الفيزياء، الكيمياء، الأحياء، الرياضيات…): a gradient hero with the
 * subject's line-art, the platform's tools as cards, and the chosen tool opening right below them
 * (?tool=<id>, so it can be linked and survives a refresh). A tool can also be a link to its own page.
 */

export interface SubjectTool {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Opens inside the page. */
  render?: () => React.ReactNode;
  /** Or goes to its own page. */
  to?: string;
  badge?: string;
}

export interface SubjectLink {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
}

interface Props {
  kind: SubjectArtKind;
  title: string;
  tagline: string;
  /** Two colour tokens for the band, e.g. ['--brand-to', '--chart-4']. */
  accent: [string, string];
  parent: { label: string; to: string };
  tools: SubjectTool[];
  links?: SubjectLink[];
  stats?: { value: string; label: string }[];
  /** Shows this subject's interactive tools (المختبر التفاعلي). */
  lab?: LabSubject;
  /** Shown between the hero and the tools. */
  children?: React.ReactNode;
  seo: { title: string; description: string; keywords?: string; path: string };
}

export const SubjectPlatform: React.FC<Props> = ({ kind, title, tagline, accent: [a, b], parent, tools, links = [], stats = [], lab, children, seo }) => {
  const labTools = lab ? labToolsFor(lab) : [];
  const [params, setParams] = useSearchParams();
  const toolId = params.get('tool');
  const active = tools.find((t) => t.id === toolId && t.render) ?? null;
  const panelRef = useRef<HTMLDivElement>(null);

  const activeId = active?.id ?? null;
  useEffect(() => {
    if (activeId) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeId]);

  const choose = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('tool', id);
    else next.delete('tool');
    setParams(next, { replace: true });
  };

  const grad = `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))`;
  const cols = tools.length % 4 === 0 ? 'lg:grid-cols-4' : tools.length >= 5 ? 'lg:grid-cols-5' : tools.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3';

  return (
    <PageShell>
      <SEO title={seo.title} description={seo.description} keywords={seo.keywords} canonicalUrl={seo.path} />

      {/* ── hero ── */}
      <section className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-9 text-white sm:px-12 sm:py-12" style={{ background: grad }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
              <Link to="/" className="hover:text-white">الرئيسية</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <Link to={parent.to} className="hover:text-white">{parent.label}</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
              <span className="text-white">{title}</span>
            </nav>
            <h1 className="text-4xl font-black leading-tight sm:text-6xl">{title}</h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">{tagline}</p>
            {stats.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {stats.map((s) => (
                  <span key={s.label} className="inline-flex items-baseline gap-1.5 rounded-2xl bg-white/15 px-3.5 py-2 text-sm backdrop-blur-sm">
                    <b className="text-lg font-black">{s.value}</b>
                    <span className="text-white/85">{s.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          <SubjectArt kind={kind} className="mx-auto hidden h-52 w-52 text-white/90 drop-shadow md:block lg:h-64 lg:w-64" />
        </div>
      </section>

      {children}

      {/* ── tools ── */}
      <section aria-labelledby="subject-tools" className="mb-8">
        <h2 id="subject-tools" className="mb-4 flex items-center gap-3 text-xl font-black text-foreground">
          <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
          أدوات المنصة
          <span aria-hidden className="h-px flex-1 bg-border" />
        </h2>
        <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3', cols)}>
          {tools.map((t, i) => {
            const on = active?.id === t.id;
            const body = (
              <>
                <span
                  aria-hidden
                  className={cn('pointer-events-none absolute inset-0 transition-opacity duration-300', on ? 'opacity-100' : 'opacity-0')}
                  style={{ background: grad }}
                />
                <span
                  className={cn('afaq-on-color relative grid h-12 w-12 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105', on && 'bg-white/20 ring-1 ring-white/40')}
                  style={on ? undefined : { background: grad }}
                >
                  <t.icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="relative mt-3 block">
                  <span className={cn('flex items-center gap-1.5 font-black', on ? 'text-white' : 'text-card-foreground')}>
                    {t.title}
                    {t.badge && <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', on ? 'bg-white/25' : 'bg-gold/20 text-foreground')}>{t.badge}</span>}
                  </span>
                  <span className={cn('mt-1 block text-xs leading-relaxed sm:text-sm', on ? 'text-white/85' : 'text-muted-foreground')}>{t.description}</span>
                </span>
              </>
            );
            const cls = cn(
              'afaq-panel-in group relative flex flex-col overflow-hidden rounded-3xl border p-4 text-right shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5',
              on ? 'afaq-on-color border-transparent shadow-lg' : 'border-border bg-card',
            );
            return t.to ? (
              <Link key={t.id} to={t.to} className={cls} style={{ animationDelay: `${i * 50}ms` }}>{body}</Link>
            ) : (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => choose(on ? null : t.id)} className={cls} style={{ animationDelay: `${i * 50}ms` }}>
                {body}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── the open tool ── */}
      <div ref={panelRef} className="scroll-mt-24">
        {active?.render && (
          <section aria-label={active.title} className="afaq-panel-in mb-10 overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm">
            <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="afaq-on-color grid h-10 w-10 place-items-center rounded-xl text-white" style={{ background: grad }}>
                  <active.icon className="h-5 w-5" aria-hidden />
                </span>
                <h2 className="text-lg font-black text-card-foreground">{active.title}</h2>
              </div>
              <button type="button" onClick={() => choose(null)} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground" aria-label="إغلاق الأداة">
                <X className="h-5 w-5" />
              </button>
            </header>
            <div className="p-4 sm:p-7">
              <Suspense fallback={<Skeleton className="h-64 rounded-3xl" />}>{active.render()}</Suspense>
            </div>
          </section>
        )}
      </div>

      {/* ── interactive lab ── */}
      {labTools.length > 0 && (
        <section aria-labelledby="subject-lab" className="mb-10">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 id="subject-lab" className="flex items-center gap-3 text-xl font-black text-foreground">
              <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
              المختبر التفاعلي
            </h2>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">جديد · {labTools.length} أدوات</span>
            <span aria-hidden className="h-px flex-1 bg-border" />
            <Link to="/science-tools" className="text-xs font-bold text-primary hover:underline">كل الأدوات التفاعلية</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {labTools.map((t) => <LabToolCard key={t.id} tool={t} accent={LAB_SUBJECTS[t.subject].accent} to={`/science-tools/${t.id}`} />)}
          </div>
        </section>
      )}

      {/* ── related ── */}
      {links.length > 0 && (
        <section aria-labelledby="subject-links">
          <h2 id="subject-links" className="mb-4 flex items-center gap-3 text-xl font-black text-foreground">
            <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
            المزيد من المنصة
            <span aria-hidden className="h-px flex-1 bg-border" />
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <l.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-foreground">{l.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{l.description}</span>
                </span>
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
};
