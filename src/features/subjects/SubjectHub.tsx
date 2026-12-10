import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Box, ChevronDown, FlaskConical, GraduationCap, Lock, Wrench } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell, PageHeader, PageSection, PageCardLink } from '@/components/layout/PageShell';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  countExperiments, expLabel, fetchCurriculumExperiments, fetchLabExperiments, fetchLinks, gradeLabel,
  type CurriculumExperiment, type LabExperiment,
} from '@/features/labs/api';
import { COMMON_TOOLS, SUBJECT_GROUPS, SUBJECTS, findSubject, type SubjectConfig, type SubjectTool } from './subjects';
import { fetchUnits, type CurriculumLesson, type CurriculumUnit } from './api';

/**
 * القالب الموحّد للمواد: /subjects ← /subjects/:subject ← /subjects/:subject/:grade (الوحدات بنفس الصفحة).
 * كل مادة بنفس الأقسام: وحدات الكتاب وتجاربها، المختبر، التعلّم والتقييم، أدوات المادة.
 */

const grid = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';
const is3D = (l: LabExperiment) => l.kind === '3d' || /3d/i.test(l.title);
const clean = (t: string) => t.replace(/\s*3D\s*$/i, '');

const ToolCards: React.FC<{ tools: SubjectTool[] }> = ({ tools }) => (
  <div className={grid}>
    {tools.map((t) => (
      <PageCardLink key={t.path + t.title} to={t.path} title={t.title} description={t.description} icon={t.icon} badge={t.requiresAuth ? 'بتسجيل دخول' : undefined} />
    ))}
  </div>
);

/** /subjects — كل المواد مجمّعة. */
const SubjectsIndex: React.FC = () => (
  <PageShell>
    <SEO title="المواد الدراسية | آفاق العلم" description="كل مواد المنهاج الأردني بنفس الشكل: اختر مادتك وصفك وشوف وحداتها وتجاربها وأدواتها." />
    <PageHeader
      title="المواد الدراسية"
      description="اختر مادتك، بعدين صفك، وبتلاقي وحدات كتابك وتجاربها وأدواتها بمكان واحد."
      icon={GraduationCap}
      crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'التعلّم', to: '/learn' }, { label: 'المواد الدراسية' }]}
    />
    {SUBJECT_GROUPS.map((g) => (
      <PageSection key={g.key} title={g.title}>
        <div className={grid}>
          {SUBJECTS.filter((s) => s.group === g.key).map((s) => (
            <PageCardLink key={s.key} to={`/subjects/${s.key}`} title={s.title} description={s.tagline} icon={s.icon} badge={`${gradeLabel(s.grades[0]).replace('الصف ', '')}–${gradeLabel(s.grades[s.grades.length - 1]).replace('الصف ', '')}`} />
          ))}
        </div>
      </PageSection>
    ))}
  </PageShell>
);

const GradeChips: React.FC<{ subject: SubjectConfig; active?: number }> = ({ subject, active }) => (
  <nav aria-label="الصف" className="mb-8 flex flex-wrap gap-2">
    {subject.grades.map((g) => (
      <Link
        key={g}
        to={`/subjects/${subject.key}/${g}`}
        aria-current={active === g ? 'page' : undefined}
        className={cn(
          'rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active === g ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
        )}
      >
        {gradeLabel(g)}
      </Link>
    ))}
  </nav>
);

/** /subjects/:subject — اختيار الصف. */
const SubjectPage: React.FC<{ subject: SubjectConfig }> = ({ subject }) => {
  const remembered = Number(localStorage.getItem('subjects:grade'));
  if (subject.grades.includes(remembered)) return <Navigate to={`/subjects/${subject.key}/${remembered}`} replace />;
  return (
    <PageShell>
      <SEO title={`${subject.title} | آفاق العلم`} description={subject.tagline} />
      <PageHeader
        title={subject.title}
        description={`${subject.tagline}. اختر صفك.`}
        icon={subject.icon}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المواد', to: '/subjects' }, { label: subject.title }]}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {subject.grades.map((g) => (
          <Link
            key={g}
            to={`/subjects/${subject.key}/${g}`}
            className="rounded-3xl border border-border bg-card p-6 text-right shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="block text-lg font-black">{gradeLabel(g)}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{subject.title}</span>
          </Link>
        ))}
      </div>
      {subject.tools.length > 0 && (
        <PageSection title="أدوات المادة" className="mt-10">
          <ToolCards tools={subject.tools} />
        </PageSection>
      )}
    </PageShell>
  );
};

type GradeData = { loading: boolean; error: boolean; toc: CurriculumUnit[]; cxs: CurriculumExperiment[]; labs: LabExperiment[]; links: Map<string, string[]> };

function useGradeData(subject: SubjectConfig, grade: number): GradeData {
  const [state, setState] = useState<GradeData>({ loading: true, error: false, toc: [], cxs: [], labs: [], links: new Map() });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    const lab = subject.lab
      ? Promise.all([fetchCurriculumExperiments(), fetchLabExperiments(), fetchLinks({ confirmedOnly: true })])
      : Promise.resolve([[], [], []] as [CurriculumExperiment[], LabExperiment[], { curriculum_experiment_id: string; lab_experiment_id: string }[]]);
    Promise.all([fetchUnits(subject.key, grade), lab])
      .then(([toc, [cxs, labs, links]]) => {
        if (!alive) return;
        const m = new Map<string, string[]>();
        for (const l of links) m.set(l.curriculum_experiment_id, [...(m.get(l.curriculum_experiment_id) ?? []), l.lab_experiment_id]);
        setState({
          loading: false,
          error: false,
          toc,
          cxs: cxs.filter((c) => c.subject === subject.lab && c.grade === grade),
          labs: labs.filter((l) => l.is_published && l.subject === subject.lab && l.grades.some((g) => g === grade || (grade <= 9 && g <= 9))),
          links: m,
        });
      })
      .catch(() => alive && setState((s) => ({ ...s, loading: false, error: true })));
    return () => { alive = false; };
  }, [subject.key, subject.lab, grade]);
  return state;
}

type UnitView = { key: string; semester: number | null; no: number | null; title: string | null; lessons: CurriculumLesson[]; pages: string | null; items: CurriculumExperiment[] };
const normTitle = (t: string | null | undefined) => (t ?? '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim();

/** وحدات الفهرس (إذا موجودة) مع تجارب الكتاب جوّا وحدتها؛ وإلا الوحدات من خريطة التجارب. */
function buildUnits(toc: CurriculumUnit[], cxs: CurriculumExperiment[]): UnitView[] {
  const byPage = (a: CurriculumExperiment, b: CurriculumExperiment) => (a.page ?? 0) - (b.page ?? 0);
  const fromToc: UnitView[] = toc.map((u) => ({
    key: u.id, semester: u.semester, no: u.unit_no, title: u.unit_title, lessons: u.lessons,
    pages: u.page_start ? `ص ${u.page_start}${u.page_end ? `–${u.page_end}` : ''}` : null, items: [],
  }));
  const rest: CurriculumExperiment[] = [];
  for (const c of cxs) {
    const hit = fromToc.find((u) =>
      (u.no != null && u.no === c.unit_no && (u.semester == null || c.semester == null || u.semester === c.semester)) ||
      (!!c.unit_title && normTitle(u.title) === normTitle(c.unit_title)));
    if (hit) hit.items.push(c); else rest.push(c);
  }
  const m = new Map<string, UnitView>();
  for (const c of rest) {
    const key = `x-${c.semester ?? 0}-${c.unit_no ?? c.unit_title ?? 0}`;
    const u = m.get(key) ?? { key, semester: c.semester, no: c.unit_no, title: c.unit_title, lessons: [], pages: null, items: [] };
    u.items.push(c);
    m.set(key, u);
  }
  return [...fromToc, ...m.values()]
    .sort((a, b) => (a.semester ?? 9) - (b.semester ?? 9) || (a.no ?? 99) - (b.no ?? 99))
    .map((u) => ({ ...u, items: u.items.sort(byPage) }));
}

const LabLink: React.FC<{ lab: LabExperiment }> = ({ lab }) => (
  <Link
    to={lab.route ?? '/labs'}
    className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground">
      {is3D(lab) ? <Box className="h-4 w-4" aria-hidden /> : <FlaskConical className="h-4 w-4" aria-hidden />}
    </span>
    <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{clean(lab.title)}</span>
    <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
  </Link>
);

/** /subjects/:subject/:grade — صفحة المادة لصف معيّن. */
const SubjectGradePage: React.FC<{ subject: SubjectConfig; grade: number }> = ({ subject, grade }) => {
  const { loading, error, toc, cxs, labs, links } = useGradeData(subject, grade);
  useEffect(() => localStorage.setItem('subjects:grade', String(grade)), [grade]);

  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  const units = useMemo(() => buildUnits(toc, cxs), [toc, cxs]);
  const sims = useMemo(() => [...labs].sort((a, b) => Number(is3D(b)) - Number(is3D(a)) || a.sort_order - b.sort_order), [labs]);

  return (
    <PageShell>
      <SEO title={`${subject.title} · ${gradeLabel(grade)} | آفاق العلم`} description={`${subject.title} ${gradeLabel(grade).replace('الصف', 'للصف')}: وحدات الكتاب وتجاربها والمختبر والأدوات.`} />
      <PageHeader
        title={`${subject.title} · ${gradeLabel(grade)}`}
        description={subject.tagline}
        icon={subject.icon}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المواد', to: '/subjects' }, { label: subject.title }, { label: gradeLabel(grade) }]}
      />
      <GradeChips subject={subject} active={grade} />

      {/* 1. وحدات الكتاب */}
      <PageSection title="وحدات الكتاب">
        {loading ? (
          <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-16 rounded-3xl" />)}</div>
        ) : units.length > 0 ? (
          <div className="space-y-3">
            {units.map((u, i) => (
              <details key={u.key} open={i === 0} className="group rounded-3xl border border-border bg-card shadow-sm">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-3xl">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-sm font-black text-accent-foreground">{u.no ?? '•'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug">{u.title ?? `الوحدة ${u.no ?? ''}`}</span>
                    <span className="block text-xs text-muted-foreground">
                      {[
                        u.semester ? `الفصل ${u.semester === 1 ? 'الأول' : 'الثاني'}` : null,
                        u.lessons.length ? `${u.lessons.length} ${u.lessons.length > 2 && u.lessons.length <= 10 ? 'دروس' : u.lessons.length === 2 ? 'درسان' : 'درس'}` : null,
                        u.items.length ? `${countExperiments(u.items.length)} من الكتاب` : null,
                        u.pages,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                {u.lessons.length > 0 && (
                  <ol className="grid gap-1.5 border-t border-border p-4 sm:grid-cols-2">
                    {u.lessons.map((l, j) => (
                      <li key={j} className="flex items-baseline gap-2 text-sm">
                        <span className="shrink-0 text-xs font-bold text-primary">{l.no ?? j + 1}.</span>
                        <span className="min-w-0 flex-1 leading-snug">{l.title}</span>
                        {l.page != null && <span className="shrink-0 text-xs text-muted-foreground">ص {l.page}</span>}
                      </li>
                    ))}
                  </ol>
                )}
                {u.items.length > 0 && <ul className="space-y-3 border-t border-border p-4">
                  {u.items.map((c) => {
                    const linked = (links.get(c.id) ?? []).map((id) => labById.get(id)).filter((l): l is LabExperiment => !!l);
                    return (
                      <li key={c.id} className="rounded-2xl bg-secondary/60 p-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">{expLabel(c)}</span>
                          {c.page && <span className="inline-flex items-center gap-1"><BookOpen className="h-3 w-3" aria-hidden />ص {c.page}</span>}
                          {c.lesson_title && <span className="truncate">· {c.lesson_title}</span>}
                        </div>
                        <p className="mt-1 font-semibold leading-snug">{c.title}</p>
                        {c.aim && <p className="mt-0.5 text-sm text-muted-foreground leading-relaxed">{c.aim}</p>}
                        {linked.length > 0 && <div className="mt-2 grid gap-2">{linked.map((l) => <LabLink key={l.id} lab={l} />)}</div>}
                      </li>
                    );
                  })}
                </ul>}
              </details>
            ))}
          </div>
        ) : (
          <p className="rounded-3xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
            {error ? 'ما قدرنا نحمّل وحدات الكتاب هلأ، جرّب تحدّث الصفحة.' : `فهرس وحدات ${subject.title} ${gradeLabel(grade).replace('الصف', 'للصف')} قيد التجهيز. لحد ما يجهز، اسأل المساعد الأردني عن أي درس من كتابك.`}
          </p>
        )}
      </PageSection>

      {/* 2. المختبر */}
      {subject.lab && (
        <PageSection title="المختبر" className="mt-10">
          {loading ? (
            <div className={grid}>{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
          ) : sims.length > 0 ? (
            <>
              <div className={grid}>{sims.map((l) => <LabLink key={l.id} lab={l} />)}</div>
              <Link to="/labs" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                كل المختبرات حسب الصف ←
              </Link>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">ما في محاكاة لهذا الصف بعد. <Link to="/labs" className="font-semibold text-primary hover:underline">شوف كل المختبرات</Link></p>
          )}
        </PageSection>
      )}

      {/* 3. أدوات المادة */}
      <PageSection title="أدوات المادة" className="mt-10">
        <ToolCards tools={subject.tools} />
        {subject.fullPage && (
          <Link
            to={subject.fullPage.path}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary/40"
          >
            <Wrench className="h-4 w-4 text-primary" aria-hidden />
            كل محتوى وأدوات {subject.title}
            {subject.fullPage.requiresAuth && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="بتسجيل دخول" />}
          </Link>
        )}
      </PageSection>

      {/* 4. تدرّب وقيّم نفسك */}
      <PageSection title="تدرّب وقيّم نفسك" className="mt-10">
        <ToolCards tools={COMMON_TOOLS} />
      </PageSection>
    </PageShell>
  );
};

/** The science platforms keep their own pages (the user asked for them back as they were). */
const OWN_PAGE: Record<string, string> = { physics: '/physics', chemistry: '/chemistry', biology: '/biology', math: '/mathematics', english: '/english-language', islamic: '/islamic-education', arabic: '/literary-platforms' };

const SubjectHub: React.FC = () => {
  const { subject: key, grade: gradeParam } = useParams();
  const own = key ? OWN_PAGE[key] : undefined;
  if (own) return <Navigate to={own} replace />;
  if (!key) return <SubjectsIndex />;
  const subject = findSubject(key);
  if (!subject) return <Navigate to="/subjects" replace />;
  if (!gradeParam) return <SubjectPage subject={subject} />;
  const grade = Number(gradeParam);
  if (!subject.grades.includes(grade)) return <Navigate to={`/subjects/${subject.key}`} replace />;
  return <SubjectGradePage subject={subject} grade={grade} />;
};

export default SubjectHub;
