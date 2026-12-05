import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Atom, BookOpen, Box, Cpu, FlaskConical, Globe2, Microscope, Search, Sigma, Sparkles, Wrench, Zap, WifiOff, X,
  type LucideIcon,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell, PageHeader, PageSection, PageCardLink } from '@/components/layout/PageShell';
import { CORE_SECTIONS } from '@/config/platformSections';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  expLabel, fetchCurriculumExperiments, fetchLabExperiments, fetchLinks, gradeLabel, KIND_LABEL, SUBJECT_LABEL, SUBJECT_ORDER,
  type CurriculumExperiment, type LabExperiment, type LabSubject,
} from './api';

/**
 * /labs — opens on the platform's 3D simulations split by grade (7–9, 10, 11, 12, advanced), only the
 * grades that have any. ?kind=all adds the 2D/HTML labs. ?grade=N is the textbook view:
 * grade → subject → unit (from the experiments printed in their own textbook) → experiments.
 * A simulation that matches a book experiment carries «من كتابك ص N»; the rest are «إثرائية».
 * Data: lab_experiments (registry), curriculum_experiments (from the books), confirmed links.
 * Cards are plain links: nothing of a simulation loads until it is opened.
 */

const SUBJECT_ICON: Record<LabSubject, LucideIcon> = {
  physics: Atom, chemistry: FlaskConical, biology: Microscope, earth: Globe2, math: Sigma, engineering: Cpu,
};
const BASE_GRADES = [9, 10, 11, 12];
type Filter = '3d' | 'light' | 'offline';

/** 3D by kind, or a lab whose title says 3D (a few were registered as 2D). */
const is3D = (l: LabExperiment) => l.kind === '3d' || /3d/i.test(l.title);
const clean = (t: string) => t.replace(/\s*3D\s*$/i, '');

type GroupKey = 'lower' | '10' | '11' | '12' | 'advanced';
const GRADE_GROUPS: { key: GroupKey; label: string; book?: number; match: (g: number[]) => boolean }[] = [
  { key: 'lower', label: 'الصفوف 7–9', book: 9, match: (g) => g.some((x) => x <= 9) },
  { key: '10', label: 'الصف العاشر', book: 10, match: (g) => g.includes(10) },
  { key: '11', label: 'الصف الحادي عشر', book: 11, match: (g) => g.includes(11) },
  { key: '12', label: 'الصف الثاني عشر', book: 12, match: (g) => g.includes(12) },
  { key: 'advanced', label: 'إثرائية متقدمة', match: (g) => g.length === 0 },
];
const bySubject = (a: LabExperiment, b: LabExperiment) =>
  SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject) || a.sort_order - b.sort_order;

const norm = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

function useLabsData() {
  const [state, setState] = useState<{
    loading: boolean; error: string | null; labs: LabExperiment[]; cxs: CurriculumExperiment[]; links: Map<string, string[]>;
  }>({ loading: true, error: null, labs: [], cxs: [], links: new Map() });
  useEffect(() => {
    let alive = true;
    Promise.all([fetchLabExperiments(), fetchCurriculumExperiments(), fetchLinks({ confirmedOnly: true })])
      .then(([labs, cxs, links]) => {
        if (!alive) return;
        const m = new Map<string, string[]>(); // curriculum experiment id → lab ids
        for (const l of links) m.set(l.curriculum_experiment_id, [...(m.get(l.curriculum_experiment_id) ?? []), l.lab_experiment_id]);
        setState({ loading: false, error: null, labs: labs.filter((l) => l.is_published), cxs, links: m });
      })
      .catch((e: Error) => alive && setState((s) => ({ ...s, loading: false, error: e.message })));
    return () => { alive = false; };
  }, []);
  return state;
}

const passes = (lab: LabExperiment, filters: Set<Filter>) =>
  (!filters.has('3d') || lab.kind === '3d') && (!filters.has('light') || lab.perf_weight <= 1) && (!filters.has('offline') || lab.offline);

const Chip: React.FC<{ active?: boolean; onClick: () => void; children: React.ReactNode; icon?: LucideIcon }> = ({ active, onClick, children, icon: Icon }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40',
    )}
  >
    {Icon && <Icon className="h-4 w-4" aria-hidden />}
    {children}
  </button>
);

const Tag: React.FC<{ children: React.ReactNode; tone?: 'book' | 'muted' }> = ({ children, tone = 'muted' }) => (
  <span className={cn(
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
    tone === 'book' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground',
  )}>
    {children}
  </span>
);

/** One simulation as a light card (link only; the simulation loads when opened). */
const LabCard: React.FC<{ lab: LabExperiment; bookTag?: string | null; compact?: boolean; showSubject?: boolean }> = ({ lab, bookTag, compact, showSubject }) => {
  const Icon = lab.kind === '3d' ? Box : lab.kind === 'practical' ? Wrench : SUBJECT_ICON[lab.subject];
  const body = (
    <>
      <div className="flex items-start gap-3">
        <div className="shrink-0 h-10 w-10 rounded-2xl bg-accent text-accent-foreground flex items-center justify-center transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <h4 className="font-bold text-card-foreground leading-snug">{clean(lab.title)}</h4>
          {!compact && lab.description && <p className="mt-1 text-sm text-muted-foreground leading-relaxed line-clamp-2">{lab.description}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {bookTag ? <Tag tone="book"><BookOpen className="h-3 w-3" aria-hidden />{bookTag}</Tag> : !showSubject && <Tag>إثرائية</Tag>}
        {showSubject && <Tag>{SUBJECT_LABEL[lab.subject]}</Tag>}
        <Tag>{is3D(lab) ? KIND_LABEL['3d'] : KIND_LABEL[lab.kind]}</Tag>
        {lab.perf_weight <= 1 && <Tag><Zap className="h-3 w-3" aria-hidden />خفيفة</Tag>}
        {lab.offline && <Tag><WifiOff className="h-3 w-3" aria-hidden />بدون نت</Tag>}
        {lab.duration_min && <Tag>{lab.duration_min} دقيقة</Tag>}
      </div>
    </>
  );
  const cls = 'group block rounded-3xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  if (lab.route) return <Link to={lab.route} className={cls}>{body}</Link>;
  if (lab.video_url) return <a href={lab.video_url} target="_blank" rel="noreferrer" className={cls}>{body}</a>;
  return <div className={cls}>{body}</div>;
};

/** A book experiment with the simulations that cover it (or a note that it is done in the school lab). */
const BookExperimentCard: React.FC<{ cx: CurriculumExperiment; labs: LabExperiment[] }> = ({ cx, labs }) => (
  <article className="rounded-3xl border border-border bg-card p-4 shadow-sm">
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <span className="font-semibold text-foreground">{expLabel(cx)}</span>
      {cx.page && <Tag tone="book"><BookOpen className="h-3 w-3" aria-hidden />من كتابك ص {cx.page}</Tag>}
      {cx.lesson_title && <span className="truncate">· {cx.lesson_title}</span>}
    </div>
    <h4 className="mt-2 font-bold text-card-foreground leading-snug">{cx.title}</h4>
    {cx.aim && <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{cx.aim}</p>}
    {labs.length > 0 ? (
      <div className="mt-3 grid gap-2">
        {labs.map((l) => <LabCard key={l.id} lab={l} bookTag={`محاكاة لهذه التجربة`} compact />)}
      </div>
    ) : (
      <p className="mt-3 rounded-2xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
        تُنفَّذ في مختبر المدرسة؛ محاكاتها على المنصة قيد البناء.
      </p>
    )}
    {cx.tools.length > 0 && (
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">المواد والأدوات ({cx.tools.length})</summary>
        <p className="mt-1.5 text-muted-foreground leading-relaxed">{cx.tools.join('، ')}</p>
      </details>
    )}
  </article>
);

const grid = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

const LabsPage: React.FC = () => {
  const { loading, error, labs, cxs, links } = useLabsData();
  const [params, setParams] = useSearchParams();
  const gradeParam = params.get('grade');
  const grade = gradeParam === 'all' ? 'all' : gradeParam ? Number(gradeParam) : null;
  const subject = (params.get('subject') as LabSubject | null) ?? null;
  const q = params.get('q') ?? '';
  const group = (params.get('g') as GroupKey | null) ?? null;
  const allKinds = params.get('kind') === 'all';
  const filters = useMemo(() => new Set((params.get('f') ?? '').split(',').filter(Boolean) as Filter[]), [params]);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };
  const toggleFilter = (f: Filter) => {
    const s = new Set(filters);
    if (s.has(f)) s.delete(f); else s.add(f);
    set({ f: [...s].join(',') || null });
  };
  useEffect(() => {
    if (typeof grade === 'number') localStorage.setItem('labs:grade', String(grade));
  }, [grade]);

  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  // lab id → the book experiments it is confirmed for (for «من كتاب الصف … ص …» outside the unit view)
  const bookRefs = useMemo(() => {
    const m = new Map<string, CurriculumExperiment[]>();
    for (const cx of cxs) for (const id of links.get(cx.id) ?? []) m.set(id, [...(m.get(id) ?? []), cx]);
    return m;
  }, [cxs, links]);
  const bookTagFor = (lab: LabExperiment, g?: number) => {
    const refs = (bookRefs.get(lab.id) ?? []).filter((c) => !g || c.grade === g);
    const r = refs[0];
    if (!r) return null;
    return g ? `من كتابك ص ${r.page ?? '—'}` : `${gradeLabel(r.grade)} · ص ${r.page ?? '—'}`;
  };

  const grades = useMemo(() => [...new Set([...BASE_GRADES, ...cxs.map((c) => c.grade)])].sort((a, b) => a - b), [cxs]);
  const filtersOn = filters.size > 0;

  // ── search: flat results across everything ──
  const searchResults = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return null;
    const hit = (s: string | null | undefined) => !!s && norm(s).includes(n);
    return {
      labs: labs.filter((l) => passes(l, filters) && (hit(l.title) || hit(l.description) || hit(l.concept))),
      cxs: filtersOn ? [] : cxs.filter((c) => hit(c.title) || hit(c.aim) || hit(c.unit_title) || hit(c.lesson_title)),
    };
  }, [q, labs, cxs, filters, filtersOn]);

  // ── grade view ──
  const gradeView = useMemo(() => {
    if (typeof grade !== 'number') return null;
    const gradeCx = cxs.filter((c) => c.grade === grade);
    const gradeLabs = labs.filter((l) => l.grades.includes(grade));
    const subjects = SUBJECT_ORDER.filter((s) => gradeCx.some((c) => c.subject === s) || gradeLabs.some((l) => l.subject === s));
    const subj = subject && subjects.includes(subject) ? subject : subjects[0] ?? null;
    if (!subj) return { subjects, subj: null, units: [], enrichment: [], hasBook: false };
    const units = new Map<string, { key: string; semester: number | null; unit_no: number | null; unit_title: string | null; items: { cx: CurriculumExperiment; labs: LabExperiment[] }[] }>();
    const linkedHere = new Set<string>();
    for (const cx of gradeCx.filter((c) => c.subject === subj)) {
      const sims = (links.get(cx.id) ?? []).map((id) => labById.get(id)).filter((l): l is LabExperiment => !!l);
      sims.forEach((s) => linkedHere.add(s.id));
      const shown = sims.filter((s) => passes(s, filters));
      if (filtersOn && shown.length === 0) continue;
      const key = `${cx.semester ?? 0}-${cx.unit_no ?? 0}-${cx.unit_no ? '' : cx.unit_title ?? ''}`;
      const u = units.get(key) ?? { key, semester: cx.semester, unit_no: cx.unit_no, unit_title: cx.unit_title, items: [] };
      u.items.push({ cx, labs: shown });
      units.set(key, u);
    }
    const sorted = [...units.values()].sort((a, b) => (a.semester ?? 9) - (b.semester ?? 9) || (a.unit_no ?? 99) - (b.unit_no ?? 99));
    for (const u of sorted) u.items.sort((a, b) => (a.cx.page ?? 0) - (b.cx.page ?? 0));
    const enrichment = gradeLabs.filter((l) => l.subject === subj && !linkedHere.has(l.id) && passes(l, filters));
    return { subjects, subj, units: sorted, enrichment, hasBook: gradeCx.some((c) => c.subject === subj) };
  }, [grade, subject, cxs, labs, links, labById, filters, filtersOn]);

  // ── all labs, by subject ──
  const allView = useMemo(() => {
    if (grade !== 'all') return null;
    return SUBJECT_ORDER.map((s) => ({ s, labs: labs.filter((l) => l.subject === s && passes(l, filters)) })).filter((g) => g.labs.length);
  }, [grade, labs, filters]);

  // ── default: the simulations (3D unless ?kind=all) by grade group, only groups that have any ──
  const simsView = useMemo(() => {
    const pool = labs.filter((l) => (allKinds || is3D(l)) && passes(l, filters));
    return GRADE_GROUPS.map((g) => ({ ...g, labs: pool.filter((l) => g.match(l.grades)).sort(bySubject) })).filter((g) => g.labs.length);
  }, [labs, allKinds, filters]);
  const shownGroups = group ? simsView.filter((g) => g.key === group) : simsView;

  const section = CORE_SECTIONS.find((s) => s.id === 'labs');
  const otherTools = section?.pages ?? [];
  const anyOffline = labs.some((l) => l.offline);

  return (
    <PageShell>
      <SEO title="المختبرات والمحاكاة حسب الصف | ذروة العلم" description="تجارب كتابك المدرسي ومحاكاتها التفاعلية، مرتبة حسب الصف والمادة والوحدة." />
      <PageHeader
        title="المختبرات والمحاكاة"
        description="تجارب المنصة ثلاثية الأبعاد مقسّمة حسب الصف. افتح أي تجربة وجرّبها بنفسك."
        icon={Atom}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المختبرات والمحاكاة' }]}
      />

      {/* search + filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="ابحث عن تجربة أو مفهوم: الانكسار، الزخم، المعايرة…"
            className="h-11 rounded-2xl pr-9"
            aria-label="بحث في التجارب"
          />
          {q && (
            <button type="button" onClick={() => set({ q: null })} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="مسح البحث">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {grade !== null && <Chip active={filters.has('3d')} onClick={() => toggleFilter('3d')} icon={Box}>ثلاثية الأبعاد</Chip>}
          <Chip active={filters.has('light')} onClick={() => toggleFilter('light')} icon={Zap}>خفيفة</Chip>
          {anyOffline && <Chip active={filters.has('offline')} onClick={() => toggleFilter('offline')} icon={WifiOff}>بدون نت</Chip>}
        </div>
      </div>

      {/* grade picker: simulation groups by default; the textbook grades inside the book view */}
      {grade === null ? (
        <nav aria-label="الصف" className="mb-6 flex flex-wrap items-center gap-2">
          <Chip active={!group} onClick={() => set({ g: null })} icon={Sparkles}>كل الصفوف</Chip>
          {simsView.map((g) => (
            <Chip key={g.key} active={group === g.key} onClick={() => set({ g: g.key })}>{g.label} ({g.labs.length})</Chip>
          ))}
          <span className="mx-1 h-6 w-px bg-border" aria-hidden />
          <Chip active={!allKinds} onClick={() => set({ kind: null })} icon={Box}>ثلاثية الأبعاد</Chip>
          <Chip active={allKinds} onClick={() => set({ kind: 'all' })}>كل المحاكاة</Chip>
        </nav>
      ) : (
        <nav aria-label="الصف" className="mb-6 flex flex-wrap gap-2">
          <Chip onClick={() => set({ grade: null, subject: null })} icon={Box}>المحاكاة حسب الصف</Chip>
          {grades.map((g) => (
            <Chip key={g} active={grade === g} onClick={() => set({ grade: String(g), subject: null })}>تجارب كتاب {gradeLabel(g)}</Chip>
          ))}
        </nav>
      )}

      {loading ? (
        <div className={grid}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}</div>
      ) : error ? (
        <div className="rounded-3xl border border-border bg-card p-6 text-center">
          <p className="font-semibold">ما قدرنا نحمّل قائمة المختبرات هلأ.</p>
          <p className="mt-1 text-sm text-muted-foreground">جرّب تحدّث الصفحة، أو افتح الفهرس القديم مؤقتاً.</p>
          <Link to="/experiments-section" className="mt-4 inline-flex rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">كل المحاكاة</Link>
        </div>
      ) : searchResults ? (
        <PageSection title={`نتائج «${q}»`}>
          {searchResults.labs.length === 0 && searchResults.cxs.length === 0 && (
            <p className="text-sm text-muted-foreground">ما في نتائج. جرّب كلمة ثانية.</p>
          )}
          {searchResults.cxs.length > 0 && (
            <>
              <h3 className="mb-3 text-sm font-bold text-muted-foreground">من كتبك</h3>
              <div className={cn(grid, 'mb-6')}>
                {searchResults.cxs.slice(0, 30).map((cx) => (
                  <div key={cx.id}>
                    <p className="mb-1 text-xs text-muted-foreground">{gradeLabel(cx.grade)} · {SUBJECT_LABEL[cx.subject]}</p>
                    <BookExperimentCard cx={cx} labs={(links.get(cx.id) ?? []).map((id) => labById.get(id)).filter((l): l is LabExperiment => !!l)} />
                  </div>
                ))}
              </div>
            </>
          )}
          {searchResults.labs.length > 0 && (
            <>
              <h3 className="mb-3 text-sm font-bold text-muted-foreground">المحاكاة</h3>
              <div className={grid}>{searchResults.labs.map((l) => <LabCard key={l.id} lab={l} bookTag={bookTagFor(l)} />)}</div>
            </>
          )}
        </PageSection>
      ) : grade === null ? (
        <>
          {shownGroups.length === 0 && <p className="text-sm text-muted-foreground">ما في تجارب تطابق الفلاتر المختارة.</p>}
          {shownGroups.map((g) => (
            <PageSection key={g.key} title={`${g.label} · ${g.labs.length} ${g.labs.length > 10 || g.labs.length < 3 ? 'تجربة' : 'تجارب'}`}>
              <div className={grid}>{g.labs.map((l) => <LabCard key={l.id} lab={l} bookTag={g.book ? bookTagFor(l, g.book) : null} showSubject />)}</div>
              {g.book && cxs.some((c) => c.grade === g.book) && (
                <button
                  type="button"
                  onClick={() => set({ grade: String(g.book), subject: null, g: null })}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <BookOpen className="h-4 w-4" aria-hidden />
                  تجارب كتاب {gradeLabel(g.book)} حسب الوحدة ←
                </button>
              )}
            </PageSection>
          ))}
        </>
      ) : grade === 'all' && allView ? (
        <>
          {allView.map(({ s, labs: list }) => (
            <PageSection key={s} title={`${SUBJECT_LABEL[s]} (${list.length})`}>
              <div className={grid}>{list.map((l) => <LabCard key={l.id} lab={l} bookTag={bookTagFor(l)} />)}</div>
            </PageSection>
          ))}
        </>
      ) : gradeView ? (
        <>
          {gradeView.subjects.length > 1 && (
            <nav aria-label="المادة" className="mb-8 flex flex-wrap gap-2">
              {gradeView.subjects.map((s) => (
                <Chip key={s} active={gradeView.subj === s} onClick={() => set({ subject: s })} icon={SUBJECT_ICON[s]}>{SUBJECT_LABEL[s]}</Chip>
              ))}
            </nav>
          )}
          {!gradeView.subj && <p className="text-sm text-muted-foreground">ما في تجارب لهذا الصف بعد.</p>}
          {gradeView.subj && !gradeView.hasBook && (
            <p className="mb-6 rounded-2xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
              خريطة تجارب كتاب {SUBJECT_LABEL[gradeView.subj]} لـ{gradeLabel(grade as number)} قيد التجهيز؛ هاي المحاكاة المناسبة لصفك لحد ما تجهز.
            </p>
          )}
          {gradeView.units.map((u) => (
            <PageSection
              key={u.key}
              title={`${u.semester ? `الفصل ${u.semester === 1 ? 'الأول' : 'الثاني'} · ` : ''}${u.unit_no ? `الوحدة ${u.unit_no}` : 'الوحدة'}${u.unit_title ? `: ${u.unit_title}` : ''}`}
            >
              <div className={grid}>{u.items.map(({ cx, labs: l }) => <BookExperimentCard key={cx.id} cx={cx} labs={l} />)}</div>
            </PageSection>
          ))}
          {gradeView.enrichment.length > 0 && (
            <PageSection title={gradeView.hasBook ? 'تجارب إثرائية' : 'المحاكاة'}>
              <div className={grid}>{gradeView.enrichment.map((l) => <LabCard key={l.id} lab={l} />)}</div>
            </PageSection>
          )}
          {gradeView.subj && gradeView.units.length === 0 && gradeView.enrichment.length === 0 && (
            <p className="text-sm text-muted-foreground">ما في تجارب تطابق الفلاتر المختارة.</p>
          )}
        </>
      ) : null}

      {otherTools.length > 0 && (
        <PageSection title="أدوات ومختبرات أخرى" className="mt-12">
          <div className={grid}>
            {otherTools.map((p) => <PageCardLink key={p.path} to={p.path} title={p.title} description={p.description} icon={p.icon} />)}
          </div>
        </PageSection>
      )}
    </PageShell>
  );
};

export default LabsPage;
