import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, Clock, ExternalLink, Lock, type LucideIcon } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { SubjectArt, type SubjectArtKind } from './SubjectArt';

/**
 * «المنصات العلمية» / «المنصات الأدبية»: one big card per platform with its animated line-art, its tools
 * as chips, and the way in. A platform can be internal (to), external (href) or not live yet (soon).
 */
export interface CatalogPlatform {
  id: string;
  kind: SubjectArtKind;
  title: string;
  tagline: string;
  accent: [string, string];
  icon: LucideIcon;
  tools: string[];
  to?: string;
  href?: string;
  soon?: boolean;
  requiresAuth?: boolean;
}

interface Props {
  title: string;
  tagline: string;
  icon: LucideIcon;
  accent: [string, string];
  platforms: CatalogPlatform[];
  seo: { title: string; description: string; keywords?: string; path: string };
  /** Breadcrumb between «الرئيسية» and this page. */
  parent?: { label: string; to: string };
  children?: React.ReactNode;
}

const PlatformCard: React.FC<{ p: CatalogPlatform; index: number }> = ({ p, index }) => {
  const [a, b] = p.accent;
  const grad = `linear-gradient(125deg, hsl(var(${a})), hsl(var(${b})))`;
  const inner = (
    <>
      <div className="afaq-on-color relative h-44 overflow-hidden sm:h-52" style={{ background: grad }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <SubjectArt kind={p.kind} className="absolute -bottom-4 left-4 h-48 w-48 text-white/85 transition-transform duration-700 group-hover:scale-105 sm:h-56 sm:w-56" />
        <span className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-2xl bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
          <p.icon className="h-6 w-6" aria-hidden />
        </span>
        <span className="absolute bottom-4 right-5 font-brand text-3xl font-bold text-white/90" dir="ltr">0{index + 1}</span>
        {p.soon && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-foreground">
            <Clock className="h-3 w-3" aria-hidden />قريباً
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-black text-card-foreground">
            {p.title}
            {p.requiresAuth && <Lock className="h-4 w-4 text-muted-foreground" aria-label="يحتاج تسجيل دخول" />}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.tagline}</p>
        </div>
        <ul className="flex flex-wrap gap-1.5" aria-label={`أدوات ${p.title}`}>
          {p.tools.map((t) => (
            <li key={t} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">{t}</li>
          ))}
        </ul>
        <span className={cn('mt-auto inline-flex items-center gap-2 text-sm font-black', p.soon ? 'text-muted-foreground' : 'text-primary')}>
          {p.soon ? 'تفتح قريباً' : p.href ? 'افتح المنصة' : 'ادخل المنصة'}
          {p.href ? <ExternalLink className="h-4 w-4" aria-hidden /> : !p.soon && <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />}
        </span>
      </div>
    </>
  );
  const cls = cn(
    'afaq-panel-in group flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    !p.soon && 'hover:-translate-y-1 hover:shadow-xl',
  );
  const style = { animationDelay: `${index * 80}ms` };
  if (p.soon) return <article id={p.id} className={cls} style={style} aria-disabled>{inner}</article>;
  if (p.href) return <a id={p.id} href={p.href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>{inner}</a>;
  return <Link id={p.id} to={p.to ?? '/'} className={cls} style={style}>{inner}</Link>;
};

export const PlatformsCatalog: React.FC<Props> = ({ title, tagline, icon: Icon, accent: [a, b], platforms, seo, parent, children }) => (
  <PageShell>
    <SEO title={seo.title} description={seo.description} keywords={seo.keywords} canonicalUrl={seo.path} />
    <section
      className="afaq-on-color relative mb-10 overflow-hidden rounded-[2.5rem] px-6 py-10 text-white sm:px-12 sm:py-14"
      style={{ background: `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))` }}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
        <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
      </span>
      <Icon aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-60 w-60 -rotate-12 text-white/15" />
      <div className="relative max-w-2xl">
        <nav aria-label="مسار الصفحة" className="mb-5 flex items-center gap-1.5 text-xs text-white/80">
          <Link to="/" className="hover:text-white">الرئيسية</Link>
          <ChevronLeft className="h-3 w-3" aria-hidden />
          {parent && (
            <>
              <Link to={parent.to} className="hover:text-white">{parent.label}</Link>
              <ChevronLeft className="h-3 w-3" aria-hidden />
            </>
          )}
          <span className="text-white">{title}</span>
        </nav>
        <h1 className="text-4xl font-black leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">{tagline}</p>
      </div>
    </section>
    <div className="grid gap-6 sm:grid-cols-2">
      {platforms.map((p, i) => <PlatformCard key={p.id} p={p} index={i} />)}
    </div>
    {children}
  </PageShell>
);
