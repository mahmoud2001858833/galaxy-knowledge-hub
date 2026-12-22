import React, { Suspense, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, FlaskConical, Search, Sparkles } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell } from '@/components/layout/PageShell';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { LAB_SUBJECTS, LAB_TOOLS, labTool, labToolsFor, type LabSubject } from '@/features/science-lab/registry';
import { LabToolCard } from '@/features/science-lab/LabToolCard';
import { ToolPractice } from '@/features/science-lab/ToolPractice';

/** /science-tools: كل الأدوات التفاعلية، و/science-tools/:toolId: أداة واحدة بصفحتها. */

const SUBJECT_ORDER: LabSubject[] = ['physics', 'chemistry', 'biology', 'math'];

const ToolPage: React.FC<{ id: string }> = ({ id }) => {
  const tool = labTool(id);
  if (!tool) return <Navigate to="/science-tools" replace />;
  const subj = LAB_SUBJECTS[tool.subject];
  const [a, b] = subj.accent;
  const grad = `linear-gradient(120deg, hsl(var(${a})), hsl(var(${b})))`;
  const siblings = labToolsFor(tool.subject).filter((t) => t.id !== tool.id);
  const Tool = tool.component;
  return (
    <PageShell>
      <SEO title={`${tool.title}: أداة تفاعلية في ${subj.title} | آفاق العلم`} description={tool.seo} canonicalUrl={`/science-tools/${tool.id}`} />
      <header className="afaq-on-color relative mb-6 overflow-hidden rounded-[2rem] px-5 py-6 text-white sm:px-8" style={{ background: grad }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)]"><span className="afaq-mosaic afaq-mosaic-light block h-full w-full" /></span>
        <nav aria-label="مسار الصفحة" className="relative mb-3 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
          <Link to="/" className="hover:text-white">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden />
          <Link to="/science-tools" className="hover:text-white">المختبر التفاعلي</Link><ChevronLeft className="h-3 w-3" aria-hidden />
          <span className="text-white">{tool.title}</span>
        </nav>
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/40"><tool.icon className="h-7 w-7" aria-hidden /></span>
          <h1 className="min-w-0 flex-1 text-2xl font-black sm:text-4xl">{tool.title}</h1>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{subj.title} · {tool.grades}</span>
        </div>
        <p className="relative mt-3 max-w-2xl text-sm text-white/90 sm:text-base">{tool.description}</p>
      </header>

      <section aria-label={tool.title} className="lab-tool mb-10 rounded-[2rem] border border-border bg-card p-3 shadow-sm sm:p-6">
        <Suspense fallback={<Skeleton className="h-[28rem] rounded-3xl" />}><ToolPractice subject={subj.title} title={tool.title} path={`/science-tools/${tool.id}`}><Tool /></ToolPractice></Suspense>
      </section>

      <section aria-labelledby="more-tools">
        <h2 id="more-tools" className="mb-4 flex items-center gap-3 text-xl font-black text-foreground">
          <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />أدوات أخرى في {subj.title}<span aria-hidden className="h-px flex-1 bg-border" />
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {siblings.map((t) => <LabToolCard key={t.id} tool={t} accent={LAB_SUBJECTS[t.subject].accent} to={`/science-tools/${t.id}`} />)}
        </div>
        <Link to={subj.platform} className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
          كل أدوات منصة {subj.title}<ArrowLeft className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    </PageShell>
  );
};

const Hub: React.FC = () => {
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState<LabSubject | 'all'>('all');
  const norm = (s: string) => s.replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
  const list = useMemo(() => {
    const n = norm(q.trim());
    return LAB_TOOLS.filter((t) => (subject === 'all' || t.subject === subject) && (!n || norm(`${t.title} ${t.description} ${LAB_SUBJECTS[t.subject].title}`).includes(n)));
  }, [q, subject]);

  return (
    <PageShell>
      <SEO
        title="المختبر التفاعلي: 16 أداة علمية في الفيزياء والكيمياء والأحياء والرياضيات | آفاق العلم"
        description="أدوات علمية تفاعلية مجانية للمنهاج الأردني: المقذوفات والدارات والموجات، موازنة المعادلات والكتلة المولية، مربع بانيت والخلية، وحل المعادلات والمصفوفات."
        canonicalUrl="/science-tools"
      />
      <section className="relative mb-8 overflow-hidden rounded-[2.5rem] border border-border bg-card px-6 py-10 shadow-sm sm:px-12">
        <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-brand-from to-brand-to opacity-15 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-gold opacity-10 blur-3xl" />
        <nav aria-label="مسار الصفحة" className="relative mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden />
          <Link to="/labs" className="hover:text-foreground">التجارب العلمية</Link><ChevronLeft className="h-3 w-3" aria-hidden />
          <span className="text-foreground">المختبر التفاعلي</span>
        </nav>
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground"><Sparkles className="h-3.5 w-3.5" aria-hidden />جرّب بنفسك، والحسابات دقيقة 100%</span>
          <h1 className="mt-4 text-4xl font-black leading-tight text-foreground sm:text-6xl">
            المختبر <span className="bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-transparent">التفاعلي</span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {LAB_TOOLS.length} أداة في الفيزياء والكيمياء والأحياء والرياضيات. حرّك وغيّر الأرقام وشاهد القانون يعمل أمامك خطوة بخطوة، دون تسجيل، وعلى الهاتف أيضاً.
          </p>
        </div>
        <div className="relative mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">ابحث عن أداة</span>
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث: موازنة، بانيت، مصفوفة…" className="h-12 w-full rounded-2xl border border-border bg-background pr-10 pl-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          </label>
          <div role="radiogroup" aria-label="المادة" className="flex flex-wrap gap-1.5">
            {(['all', ...SUBJECT_ORDER] as const).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={subject === s} onClick={() => setSubject(s)}
                className={cn('h-10 rounded-full border px-4 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', subject === s ? 'border-transparent bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:text-foreground')}>
                {s === 'all' ? 'الكل' : LAB_SUBJECTS[s].title}
              </button>
            ))}
          </div>
        </div>
      </section>

      {SUBJECT_ORDER.filter((s) => list.some((t) => t.subject === s)).map((s) => {
        const S = LAB_SUBJECTS[s];
        return (
          <section key={s} aria-labelledby={`lab-${s}`} className="mb-10">
            <div className="mb-4 flex items-center gap-3">
              <span className="afaq-on-color grid h-9 w-9 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, hsl(var(${S.accent[0]})), hsl(var(${S.accent[1]})))` }}><S.icon className="h-5 w-5" aria-hidden /></span>
              <h2 id={`lab-${s}`} className="text-xl font-black text-foreground">{S.title}</h2>
              <span aria-hidden className="h-px flex-1 bg-border" />
              <Link to={S.platform} className="text-xs font-bold text-primary hover:underline">منصة {S.title}</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {list.filter((t) => t.subject === s).map((t) => <LabToolCard key={t.id} tool={t} accent={LAB_SUBJECTS[t.subject].accent} to={`/science-tools/${t.id}`} />)}
            </div>
          </section>
        );
      })}
      {list.length === 0 && (
        <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <FlaskConical className="mx-auto mb-2 h-8 w-8" aria-hidden />لا توجد أداة بهذا الاسم. جرّب كلمة أخرى.
        </p>
      )}
    </PageShell>
  );
};

const ScienceTools: React.FC = () => {
  const { toolId } = useParams();
  return toolId ? <ToolPage key={toolId} id={toolId} /> : <Hub />;
};

export default ScienceTools;
