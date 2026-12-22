import React, { Suspense } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ShieldCheck } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { SubjectArt } from '@/components/subjects/SubjectArt';
import { Skeleton } from '@/components/ui/skeleton';
import { ToolPractice } from '@/features/science-lab/ToolPractice';
import { unitById } from '@/features/btec/units';
import { BTEC_TRACKS, btecToolPath, type BtecTrack } from './catalog';
import { btecToolsFor } from './registry';
import { ToolGrid } from './ToolGrid';

/** /btec/it/tools و/btec/art/tools: صفحة جامعة لأدوات المسار، وصفحة لكل أداة. */

const HUB: Record<BtecTrack, { title: string; text: string; seo: string }> = {
  it: { title: 'المختبر التقني', text: 'اكتب شيفرة، واستعلم من قاعدة بيانات، وركّب شبكة، ودرّب نموذجًا. كل شيء يعمل في المتصفح دون تثبيت برامج.',
    seo: 'أدوات BTEC لتكنولوجيا المعلومات: بايثون وSQL ومحرر المواقع والجداول الإلكترونية ومحاكي الشبكات والأمن السيبراني والذكاء الاصطناعي، بالعربية ومجانًا.' },
  art: { title: 'المرسم التفاعلي', text: 'من عجلة الألوان والمنظور إلى الزخرفة والتطريز والتحريك. ارسم وجرّب ونزّل عملك، وصورك تبقى على جهازك.',
    seo: 'أدوات الفن والتصميم BTEC: عجلة الألوان والمنظور والضوء والظل والزخرفة الإسلامية والتطريز وفن البكسل والملصقات ودفتر الفنان، بالعربية ومجانًا.' },
};

const Hero: React.FC<{ track: BtecTrack; title: string; text: string; inTool?: boolean; children?: React.ReactNode }> = ({ track, title, text, inTool, children }) => {
  const T = BTEC_TRACKS[track];
  const [a, b] = T.accent;
  const crumbs = [{ label: 'BTEC', to: '/btec' }, { label: T.title, to: T.hub }, ...(inTool ? [{ label: HUB[track].title, to: T.tools }] : [])];
  return (
    <header className="no-print afaq-on-color relative mb-8 overflow-hidden rounded-[2rem] px-6 py-8 text-white sm:px-10" style={{ background: `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))` }}>
      <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)]"><span className="afaq-mosaic afaq-mosaic-light block h-full w-full" /></span>
      <nav aria-label="مسار الصفحة" className="relative mb-4 flex flex-wrap items-center gap-1.5 text-xs text-white/85">
        {crumbs.map((c) => <React.Fragment key={c.to}><Link to={c.to} className="hover:text-white">{c.label}</Link><ChevronLeft className="h-3 w-3" aria-hidden /></React.Fragment>)}
        <span className="text-white">{title}</span>
      </nav>
      <div className="relative flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-lg">{text}</p>
          {children}
        </div>
        <SubjectArt kind={track} className="hidden h-40 w-40 shrink-0 text-white/90 md:block" />
      </div>
    </header>
  );
};

const ToolsPage: React.FC<{ track: BtecTrack }> = ({ track }) => {
  const { toolId } = useParams();
  const T = BTEC_TRACKS[track];
  if (!toolId) {
    return (
      <PageShell>
        <SEO title={`${HUB[track].title}: أدوات ${T.title} | آفاق العلم`} description={HUB[track].seo} canonicalUrl={T.tools} />
        <Hero track={track} title={HUB[track].title} text={HUB[track].text} />
        <ToolGrid track={track} />
      </PageShell>
    );
  }
  const tool = btecToolsFor(track).find((t) => t.id === toolId);
  if (!tool) return <Navigate to={T.tools} replace />;
  const Tool = tool.component;
  const units = tool.units.map(unitById).filter((u) => u !== undefined);
  return (
    <PageShell>
      <SEO title={`${tool.title} | ${T.title} | آفاق العلم`} description={tool.seo} canonicalUrl={btecToolPath(tool)} />
      <Hero track={track} title={tool.title} text={tool.description} inTool>
        <span className="mt-4 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{tool.topic}</span>
      </Hero>
      <section aria-label={tool.title} data-track={track} className="lab-tool mb-6 rounded-[2rem] border border-border bg-card p-3 shadow-sm sm:p-6">
        <Suspense fallback={<Skeleton className="h-[28rem] rounded-3xl" />}>
          <ToolPractice key={tool.id} subject={T.title} title={tool.title} path={btecToolPath(tool)}><Tool /></ToolPractice>
        </Suspense>
      </section>
      <p className="no-print mb-10 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        ما تكتبه أو ترسمه يبقى على جهازك. استعمل الأداة للتدرّب والتجريب، واكتب مهمتك الرسمية بنفسك، واذكر الأدوات التي استعملتها.
      </p>
      {units.length > 0 && (
        <section aria-labelledby="tool-units" className="no-print mb-10">
          <h2 id="tool-units" className="mb-4 flex items-center gap-3 text-xl font-black text-foreground"><span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />وحدات تفيدك فيها هذه الأداة<span aria-hidden className="h-px flex-1 bg-border" /></h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((u) => (
              <li key={u.id}>
                <Link to={`/btec/it/units/${u.id}`} className="group flex h-full items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 flex-1"><b className="block text-card-foreground">{u.title}</b><span className="text-xs text-muted-foreground">المستوى {u.level === 2 ? 'الثاني' : 'الثالث'} · الوحدة {u.n}</span></span>
                  <ArrowLeft className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:-translate-x-1" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="no-print">
        <h2 className="mb-4 flex items-center gap-3 text-xl font-black text-foreground"><span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />أدوات أخرى<span aria-hidden className="h-px flex-1 bg-border" /></h2>
        <ToolGrid track={track} exclude={tool.id} />
      </div>
    </PageShell>
  );
};

export default ToolsPage;
