import React, { Suspense } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, Lock } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { SubjectArt } from '@/components/subjects/SubjectArt';
import { Skeleton } from '@/components/ui/skeleton';
import { LabToolCard } from '@/features/science-lab/LabToolCard';
import { ToolPractice } from '@/features/science-lab/ToolPractice';
import { LITERARY_SUBJECTS, literaryToolsFor, type LiterarySubject } from '@/features/literary-lab/registry';

/** /english-tools و/islamic-tools: صفحة لكل أداة، وصفحة جامعة لأدوات الإنجليزية (التربية الإسلامية صفحتها الجامعة /islamic-education). */

const Hero: React.FC<{ subject: LiterarySubject; title: string; text: string; crumbs: { label: string; to: string }[]; children?: React.ReactNode }> = ({ subject, title, text, crumbs, children }) => {
  const [a, b] = LITERARY_SUBJECTS[subject].accent;
  return (
    <header className="afaq-on-color relative mb-8 overflow-hidden rounded-[2rem] px-6 py-8 text-white sm:px-10" style={{ background: `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))` }}>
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
        <SubjectArt kind={subject} className="hidden h-44 w-44 shrink-0 text-white/90 md:block" />
      </div>
    </header>
  );
};

const LiteraryTools: React.FC<{ subject: LiterarySubject }> = ({ subject }) => {
  const { toolId } = useParams();
  const S = LITERARY_SUBJECTS[subject];
  const tools = literaryToolsFor(subject);
  const crumbs = [{ label: 'الرئيسية', to: '/' }, { label: 'المنصات الأدبية', to: '/literary-platforms' }];

  if (!toolId && subject === 'english') {
    return (
      <PageShell>
        <SEO title="أدوات اللغة الإنجليزية التفاعلية | آفاق العلم" description="ثماني أدوات تفاعلية مجانية لتعلّم الإنجليزية بشرح عربي: الأزمنة والأفعال الشاذة والمبني للمجهول والجمل الشرطية والكلام المنقول والمفردات والاستماع." canonicalUrl="/english-tools" />
        <Hero subject="english" title="أدوات اللغة الإنجليزية" text="ثماني أدوات بشرح عربي: ابنِ الجملة، وتدرّب على القواعد، واسمع النطق، واحفظ المفردات. دون تسجيل دخول." crumbs={crumbs} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => <LabToolCard key={t.id} tool={t} accent={S.accent} to={`${S.tools}/${t.id}`} />)}
        </div>
        <Link to="/english-language" className="mt-8 flex items-center gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Lock className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="flex-1"><b className="block text-card-foreground">منصة الإنجليزية الكاملة</b><span className="text-sm text-muted-foreground">المساعد الذكي والمترجم والمحادثة وتصحيح التعبير وبنك الأسئلة، وتحتاج تسجيل دخول.</span></span>
          <ArrowLeft className="h-5 w-5 text-primary" aria-hidden />
        </Link>
      </PageShell>
    );
  }

  const tool = tools.find((t) => t.id === toolId);
  if (!tool) return <Navigate to={S.hub} replace />;
  const Tool = tool.component;
  return (
    <PageShell>
      <SEO title={`${tool.title} | ${S.title} | آفاق العلم`} description={tool.seo} canonicalUrl={`${S.tools}/${tool.id}`} />
      <Hero subject={subject} title={tool.title} text={tool.description} crumbs={[...crumbs, { label: S.title, to: S.hub }]}>
        <span className="mt-4 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{tool.grades}</span>
      </Hero>
      <section aria-label={tool.title} className="lab-tool mb-10 rounded-[2rem] border border-border bg-card p-3 shadow-sm sm:p-6">
        <Suspense fallback={<Skeleton className="h-[28rem] rounded-3xl" />}><ToolPractice key={tool.id} subject={S.title} title={tool.title} path={`${S.tools}/${tool.id}`}><Tool /></ToolPractice></Suspense>
      </section>
      <h2 className="mb-4 flex items-center gap-3 text-xl font-black text-foreground"><span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />أدوات أخرى<span aria-hidden className="h-px flex-1 bg-border" /></h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.filter((t) => t.id !== tool.id).map((t) => <LabToolCard key={t.id} tool={t} accent={S.accent} to={`${S.tools}/${t.id}`} />)}
      </div>
    </PageShell>
  );
};

export default LiteraryTools;
