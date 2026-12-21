import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Atom, BookOpen, Bone, Box, ChevronLeft, Cpu, FlaskConical, Globe2, Layers, LineChart, Microscope, Search,
  Sigma, Sparkles, Waves, WifiOff, Wrench, X, Zap,
  type LucideIcon,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageShell, PageSection } from '@/components/layout/PageShell';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  countExperiments, expLabel, fetchCurriculumExperiments, fetchLabExperiments, fetchLinks, gradeLabel, KIND_LABEL, SUBJECT_LABEL, SUBJECT_ORDER,
  type CurriculumExperiment, type LabExperiment, type LabSubject,
} from './api';

/**
 * /labs — «التجارب العلمية»: the one entry to every experiment on the platform.
 *  - Hero with the grade picker («اختر صفك», remembered in localStorage).
 *  - Featured interactive tools (3D functions, graphs, anatomy mirror, Fourier).
 *  - Subject tabs + type filters over ALL labs (3D, interactive, HTML), grouped by subject.
 *  - For a single grade with textbook data: «تجارب كتابي» shows the book's experiments by unit.
 * URL state: ?grade=lower|10|11|12  ?subject=  ?type=3d|light|offline  ?view=book  ?q=
 * Data: lab_experiments (registry), curriculum_experiments (from the books), confirmed links.
 * Cards are plain links: nothing of a simulation loads until it is opened.
 */

const SUBJECT_ICON: Record<LabSubject, LucideIcon> = {
  physics: Atom, chemistry: FlaskConical, biology: Microscope, earth: Globe2, math: Sigma, engineering: Cpu,
};
/** Subject accents, from the brand tokens only. */
const SUBJECT_ACCENT: Record<LabSubject, string> = {
  physics: '--brand-to', chemistry: '--chart-4', biology: '--brand-from', earth: '--gold', math: '--chart-5', engineering: '--primary',
};

type GradeKey = 'lower' | '10' | '11' | '12';
const GRADES: { key: GradeKey; num: string; label: string; book?: number; match: (g: number[]) => boolean }[] = [
  { key: 'lower', num: '7–9', label: 'الصفوف 7 إلى 9', book: 9, match: (g) => g.some((x) => x <= 9) },
  { key: '10', num: '10', label: 'الصف العاشر', book: 10, match: (g) => g.includes(10) },
  { key: '11', num: '11', label: 'الصف الحادي عشر', book: 11, match: (g) => g.includes(11) },
  { key: '12', num: '12', label: 'الصف الثاني عشر', book: 12, match: (g) => g.includes(12) },
];
const isGradeKey = (v: string | null): v is GradeKey => !!v && GRADES.some((g) => g.key === v);

type TypeFilter = '3d' | 'light' | 'offline';

/** Hand-picked interactive tools shown above the catalogue (they are also in the registry). */
const FEATURED: { title: string; description: string; to: string; icon: LucideIcon; accent: string; badge: string }[] = [
  { title: 'الصفائح التكتونية 3D', description: 'قرّب على كوكب الأرض لتتفكك قشرته لصفائح متحركة واستنتج قوانين انجراف القارات', to: '/simulation/plate-tectonics', icon: Globe2, accent: '--gold', badge: 'استنتاجية 3D' },
  { title: 'الدوال ثلاثية الأبعاد', description: 'اكتب أي دالة بمتغيّرين وشوف سطحها يتشكّل وتدوّره بإيدك', to: '/3d-function-visualizer', icon: Layers, accent: '--brand-to', badge: 'ثلاثية الأبعاد' },
  { title: 'رسم الدوال', description: 'ارسم عدة دوال مع بعض، وحرّك المعاملات وشوف أثرها لحظياً', to: '/mathematics/graph-visualizer', icon: LineChart, accent: '--chart-5', badge: 'تفاعلية' },
  { title: 'مرآة التشريح', description: 'عظام إيدك وجمجمتك بتتحرك معك قدّام الكاميرا', to: '/anatomy-mirror', icon: Bone, accent: '--brand-from', badge: 'بالكاميرا' },
  { title: 'سلسلة فورييه', description: 'ركّب الموجات من دوائر دوّارة وشوف كيف تنبني الإشارة', to: '/fourier-series', icon: Waves, accent: '--chart-4', badge: 'ثلاثية الأبعاد' },
];
const FEATURED_ROUTES = new Set(FEATURED.map((f) => f.to));

/** 3D by kind, or a lab whose title says 3D (a few were registered as 2D). */
const is3D = (l: LabExperiment) => l.kind === '3d' || /3d|ثلاثية الأبعاد/i.test(l.title);
const clean = (t: string) => t.replace(/\s*3D\s*$/i, '');
const bySubject = (a: LabExperiment, b: LabExperiment) =>
  SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject) || a.sort_order - b.sort_order;
const norm = (s: string) =>
  s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const passes = (lab: LabExperiment, t: TypeFilter | null) =>
  !t || (t === '3d' ? is3D(lab) : t === 'light' ? lab.perf_weight <= 1 : lab.offline);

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

/* ───────────────────────── small pieces ───────────────────────── */

const Chip: React.FC<{ active?: boolean; onClick: () => void; children: React.ReactNode; icon?: LucideIcon; count?: number }> = ({ active, onClick, children, icon: Icon, count }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
    )}
  >
    {Icon && <Icon className="h-4 w-4" aria-hidden />}
    {children}
    {count !== undefined && (
      <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-primary-foreground/20' : 'bg-secondary')}>{count}</span>
    )}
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
const LabCard: React.FC<{ lab: LabExperiment; bookTag?: string | null; compact?: boolean }> = ({ lab, bookTag, compact }) => {
  const Icon = is3D(lab) ? Box : lab.kind === 'practical' ? Wrench : SUBJECT_ICON[lab.subject];
  const accent = SUBJECT_ACCENT[lab.subject];
  const body = (
    <>
      <span aria-hidden className="absolute inset-y-0 right-0 w-1 rounded-r-3xl" style={{ background: `hsl(var(${accent}))` }} />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 transition-all duration-500 group-hover:h-full"
        style={{ background: `linear-gradient(to top, hsl(var(${accent}) / 0.09), transparent)` }}
      />
      <div className="relative flex items-start gap-3">
        <span
          className="afaq-on-color grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
          style={{ background: `linear-gradient(135deg, hsl(var(${accent})), hsl(var(${accent}) / 0.7))` }}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold" style={{ color: `hsl(var(${accent}))` }}>{SUBJECT_LABEL[lab.subject]}</p>
          <h4 className="font-bold leading-snug text-card-foreground">{clean(lab.title)}</h4>
          {!compact && lab.description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{lab.description}</p>}
        </div>
        <ChevronLeft className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-foreground" aria-hidden />
      </div>
      <div className="relative mt-3 flex flex-wrap gap-1.5">
        {bookTag && <Tag tone="book"><BookOpen className="h-3 w-3" aria-hidden />{bookTag}</Tag>}
        <Tag>{is3D(lab) ? KIND_LABEL['3d'] : KIND_LABEL[lab.kind]}</Tag>
        {lab.grades.length > 0 && <Tag>{lab.grades.length === 1 ? gradeLabel(lab.grades[0]) : `الصفوف ${Math.min(...lab.grades)}–${Math.max(...lab.grades)}`}</Tag>}
        {lab.perf_weight <= 1 && <Tag><Zap className="h-3 w-3" aria-hidden />خفيفة</Tag>}
        {lab.offline && <Tag><WifiOff className="h-3 w-3" aria-hidden />بدون نت</Tag>}
        {lab.duration_min && <Tag>{lab.duration_min} دقيقة</Tag>}
      </div>
    </>
  );
  const cls = 'group relative block overflow-hidden rounded-3xl border border-border bg-card p-4 pr-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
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
    <h4 className="mt-2 font-bold leading-snug text-card-foreground">{cx.title}</h4>
    {cx.aim && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{cx.aim}</p>}
    {labs.length > 0 ? (
      <div className="mt-3 grid gap-2">
        {labs.map((l) => <LabCard key={l.id} lab={l} bookTag="محاكاة لهذه التجربة" compact />)}
      </div>
    ) : (
      <p className="mt-3 rounded-2xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
        تُنفَّذ في مختبر المدرسة؛ محاكاتها على المنصة قيد البناء.
      </p>
    )}
    {cx.tools.length > 0 && (
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">المواد والأدوات ({cx.tools.length})</summary>
        <p className="mt-1.5 leading-relaxed text-muted-foreground">{cx.tools.join('، ')}</p>
      </details>
    )}
  </article>
);

const FeaturedCard: React.FC<(typeof FEATURED)[number]> = ({ title, description, to, icon: Icon, accent, badge }) => (
  <Link
    to={to}
    className="group relative flex flex-col overflow-hidden rounded-[1.6rem] border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <div
      className="afaq-on-color relative grid h-28 place-items-center overflow-hidden"
      style={{ background: `linear-gradient(135deg, hsl(var(${accent})), hsl(var(${accent}) / 0.55))` }}
    >
      <span aria-hidden className="afaq-mosaic-light pointer-events-none absolute inset-0 opacity-30" />
      <Icon className="relative h-12 w-12 text-white drop-shadow transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6" aria-hidden />
      <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-foreground">{badge}</span>
    </div>
    <div className="flex flex-1 flex-col gap-1.5 p-4">
      <h3 className="font-bold text-card-foreground">{title}</h3>
      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <span className="mt-2 inline-flex items-center gap-1 text-sm font-bold" style={{ color: `hsl(var(${accent}))` }}>
        جرّبها الآن <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" aria-hidden />
      </span>
    </div>
  </Link>
);

const grid = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';
const GRADE_STORE = 'labs:gradeGroup';

/* ───────────────────────── page ───────────────────────── */

const LabsPage: React.FC = () => {
  const { loading, error, labs, cxs, links } = useLabsData();
  const [params, setParams] = useSearchParams();
  const gradeParam = params.get('grade');
  const grade: GradeKey | null = isGradeKey(gradeParam) ? gradeParam : null;
  const subjectParam = params.get('subject') as LabSubject | null;
  const subject = subjectParam && SUBJECT_ORDER.includes(subjectParam) ? subjectParam : null;
  const typeParam = params.get('type');
  const type: TypeFilter | null = typeParam === '3d' || typeParam === 'light' || typeParam === 'offline' ? typeParam : null;
  const bookView = params.get('view') === 'book';
  const q = params.get('q') ?? '';

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  // remember the student's grade; open on it next time (only when the URL does not say otherwise)
  useEffect(() => {
    if (grade) localStorage.setItem(GRADE_STORE, grade);
  }, [grade]);
  useEffect(() => {
    if (params.has('grade')) return;
    const saved = localStorage.getItem(GRADE_STORE);
    if (isGradeKey(saved)) set({ grade: saved });
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pickGrade = (g: GradeKey | null) => {
    if (!g) localStorage.removeItem(GRADE_STORE);
    set({ grade: g, view: null });
  };

  const gradeDef = GRADES.find((g) => g.key === grade) ?? null;
  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  const bookRefs = useMemo(() => {
    const m = new Map<string, CurriculumExperiment[]>();
    for (const cx of cxs) for (const id of links.get(cx.id) ?? []) m.set(id, [...(m.get(id) ?? []), cx]);
    return m;
  }, [cxs, links]);
  const bookTagFor = (lab: LabExperiment) => {
    const refs = (bookRefs.get(lab.id) ?? []).filter((c) => !gradeDef?.book || c.grade === gradeDef.book);
    const r = refs[0];
    if (!r) return null;
    return gradeDef ? `من كتابك ص ${r.page ?? '—'}` : `${gradeLabel(r.grade)} · ص ${r.page ?? '—'}`;
  };

  // labs for the chosen grade (enrichment labs with no grade are shown apart)
  const gradePool = useMemo(() => (gradeDef ? labs.filter((l) => gradeDef.match(l.grades)) : labs), [labs, gradeDef]);
  const enrichment = useMemo(
    () => (gradeDef ? labs.filter((l) => l.grades.length === 0 && passes(l, type) && (!subject || l.subject === subject)) : []),
    [labs, gradeDef, type, subject],
  );
  const subjectCounts = useMemo(() => {
    const c = new Map<LabSubject, number>();
    for (const l of gradePool) if (passes(l, type)) c.set(l.subject, (c.get(l.subject) ?? 0) + 1);
    return c;
  }, [gradePool, type]);
  const shown = useMemo(
    () => gradePool.filter((l) => passes(l, type) && (!subject || l.subject === subject)).sort(bySubject),
    [gradePool, type, subject],
  );
  const shownBySubject = useMemo(
    () => SUBJECT_ORDER.map((s) => ({ s, labs: shown.filter((l) => l.subject === s) })).filter((g) => g.labs.length),
    [shown],
  );

  const stats = useMemo(() => ({
    total: labs.length,
    threeD: labs.filter(is3D).length,
    book: cxs.length,
  }), [labs, cxs]);

  // ── search: flat results across everything ──
  const searchResults = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return null;
    const hit = (s: string | null | undefined) => !!s && norm(s).includes(n);
    return {
      labs: labs.filter((l) => passes(l, type) && (hit(l.title) || hit(l.description) || hit(l.concept) || l.aliases.some(hit))),
      cxs: cxs.filter((c) => hit(c.title) || hit(c.aim) || hit(c.unit_title) || hit(c.lesson_title)),
    };
  }, [q, labs, cxs, type]);

  // ── textbook view: grade → subject → unit ──
  const bookGrade = gradeDef?.book ?? null;
  const hasBook = bookGrade !== null && cxs.some((c) => c.grade === bookGrade);
  const book = useMemo(() => {
    if (!bookView || bookGrade === null) return null;
    const gradeCx = cxs.filter((c) => c.grade === bookGrade);
    const subjects = SUBJECT_ORDER.filter((s) => gradeCx.some((c) => c.subject === s));
    const subj = subject && subjects.includes(subject) ? subject : subjects[0] ?? null;
    if (!subj) return { subjects, subj: null, units: [] };
    const units = new Map<string, { key: string; semester: number | null; unit_no: number | null; unit_title: string | null; items: { cx: CurriculumExperiment; labs: LabExperiment[] }[] }>();
    for (const cx of gradeCx.filter((c) => c.subject === subj)) {
      const sims = (links.get(cx.id) ?? []).map((id) => labById.get(id)).filter((l): l is LabExperiment => !!l && passes(l, type));
      const key = `${cx.semester ?? 0}-${cx.unit_no ?? 0}-${cx.unit_no ? '' : cx.unit_title ?? ''}`;
      const u = units.get(key) ?? { key, semester: cx.semester, unit_no: cx.unit_no, unit_title: cx.unit_title, items: [] };
      u.items.push({ cx, labs: sims });
      units.set(key, u);
    }
    const sorted = [...units.values()].sort((a, b) => (a.semester ?? 9) - (b.semester ?? 9) || (a.unit_no ?? 99) - (b.unit_no ?? 99));
    for (const u of sorted) u.items.sort((a, b) => (a.cx.page ?? 0) - (b.cx.page ?? 0));
    return { subjects, subj, units: sorted };
  }, [bookView, bookGrade, cxs, subject, links, labById, type]);

  const anyOffline = labs.some((l) => l.offline);

  return (
    <PageShell>
      <SEO
        title="التجارب العلمية: كل المختبرات والمحاكاة حسب الصف | آفاق العلم"
        description="كل التجارب العلمية التفاعلية في مكان واحد: محاكاة ثلاثية الأبعاد في الفيزياء والكيمياء والأحياء والرياضيات، الدوال ثلاثية الأبعاد، وتجارب كتابك المدرسي مرتبة حسب الصف."
        keywords="تجارب علمية, مختبر افتراضي, محاكاة ثلاثية الأبعاد, الدوال ثلاثية الأبعاد, تجارب فيزياء, تجارب كيمياء, المنهاج الأردني"
      />

      {/* ── hero + grade picker ── */}
      <section className="relative mb-10 overflow-hidden rounded-[2.5rem] bg-gradient-to-l from-brand-from to-brand-to px-5 py-8 text-white sm:px-10 sm:py-12">
        <span aria-hidden className="afaq-mosaic-light pointer-events-none absolute inset-0 opacity-20" />
        <FlaskConical aria-hidden className="pointer-events-none absolute -left-6 -top-6 h-48 w-48 rotate-12 text-white/10 sm:h-64 sm:w-64" />
        <div className="relative">
          <nav aria-label="مسار الصفحة" className="mb-4 flex items-center gap-1.5 text-xs text-white/75">
            <Link to="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3 w-3" aria-hidden />
            <span className="text-white">التجارب العلمية</span>
          </nav>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">التجارب العلمية</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            كل مختبرات المنصة بمكان واحد: محاكاة ثلاثية الأبعاد، مختبرات تفاعلية، الدوال ثلاثية الأبعاد، وتجارب كتابك المدرسي. اختر صفك وابدأ.
          </p>
          {!loading && !error && (
            <dl className="mt-5 flex flex-wrap gap-2.5 text-sm">
              {[
                { v: stats.total, l: 'تجربة تفاعلية' },
                { v: stats.threeD, l: 'ثلاثية الأبعاد' },
                ...(stats.book ? [{ v: stats.book, l: 'تجربة من الكتب' }] : []),
              ].map((s) => (
                <div key={s.l} className="flex items-baseline gap-1.5 rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-sm">
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="text-xl font-black tabular-nums">{s.v}</dd>
                  <span className="text-white/85">{s.l}</span>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-7">
            <p className="mb-2.5 text-sm font-bold text-white/90">اختر صفك</p>
            <div role="radiogroup" aria-label="الصف" className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap">
              {[{ key: null as GradeKey | null, num: 'الكل', label: 'كل الصفوف' }, ...GRADES].map((g) => {
                const on = grade === g.key;
                return (
                  <button
                    key={g.key ?? 'all'}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={g.label}
                    onClick={() => pickGrade(g.key)}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl border px-2 py-2.5 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:min-w-[5.5rem] sm:px-4',
                      on ? 'border-white bg-white text-foreground shadow-lg' : 'border-white/30 bg-white/10 text-white hover:bg-white/20',
                    )}
                  >
                    <span dir="ltr" className={cn('whitespace-nowrap font-black tabular-nums', g.key === 'lower' ? 'text-base sm:text-2xl' : g.key ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg')}>{g.num}</span>
                    <span className={cn('hidden text-[11px] sm:block', on ? 'text-muted-foreground' : 'text-white/75')}>{g.key ? 'الصف' : 'كل الصفوف'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── featured interactive tools ── */}
      {!q && !bookView && (
        <PageSection title="مختبرات تفاعلية مميزة">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FEATURED.map((f) => <FeaturedCard key={f.to} {...f} />)}
          </div>
        </PageSection>
      )}

      {/* ── toolbar ── */}
      <div className="sticky top-16 z-20 -mx-1 mb-6 rounded-3xl border border-border bg-background/90 p-3 shadow-sm backdrop-blur-md">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="ابحث عن تجربة أو مفهوم: الانكسار، الزخم، المعايرة…"
              className="h-11 rounded-2xl bg-card pr-9"
              aria-label="بحث في التجارب"
            />
            {q && (
              <button type="button" onClick={() => set({ q: null })} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="مسح البحث">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
            <Chip active={!type} onClick={() => set({ type: null })} icon={Sparkles}>الكل</Chip>
            <Chip active={type === '3d'} onClick={() => set({ type: type === '3d' ? null : '3d' })} icon={Box}>ثلاثية الأبعاد</Chip>
            <Chip active={type === 'light'} onClick={() => set({ type: type === 'light' ? null : 'light' })} icon={Zap}>خفيفة</Chip>
            {anyOffline && <Chip active={type === 'offline'} onClick={() => set({ type: type === 'offline' ? null : 'offline' })} icon={WifiOff}>بدون نت</Chip>}
          </div>
        </div>
        {!q && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {hasBook && (
              <div className="flex shrink-0 rounded-full border border-border bg-card p-0.5" role="tablist" aria-label="طريقة العرض">
                <button type="button" role="tab" aria-selected={!bookView} onClick={() => set({ view: null })}
                  className={cn('rounded-full px-3 py-1 text-sm font-semibold transition-colors', !bookView ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                  كل التجارب
                </button>
                <button type="button" role="tab" aria-selected={bookView} onClick={() => set({ view: 'book' })}
                  className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold transition-colors', bookView ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />تجارب كتابي
                </button>
              </div>
            )}
            {hasBook && <span className="mx-1 h-6 w-px shrink-0 bg-border" aria-hidden />}
            {bookView && book ? (
              book.subjects.map((s) => (
                <Chip key={s} active={book.subj === s} onClick={() => set({ subject: s })} icon={SUBJECT_ICON[s]}>{SUBJECT_LABEL[s]}</Chip>
              ))
            ) : (
              <>
                <Chip active={!subject} onClick={() => set({ subject: null })} count={[...subjectCounts.values()].reduce((a, b) => a + b, 0)}>كل المواد</Chip>
                {SUBJECT_ORDER.filter((s) => subjectCounts.get(s)).map((s) => (
                  <Chip key={s} active={subject === s} onClick={() => set({ subject: subject === s ? null : s })} icon={SUBJECT_ICON[s]} count={subjectCounts.get(s)}>
                    {SUBJECT_LABEL[s]}
                  </Chip>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* ── content ── */}
      {loading ? (
        <div className={grid}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}</div>
      ) : error ? (
        <div className="rounded-3xl border border-border bg-card p-6 text-center">
          <p className="font-semibold">ما قدرنا نحمّل قائمة التجارب هلأ.</p>
          <p className="mt-1 text-sm text-muted-foreground">تأكد من الاتصال وحدّث الصفحة.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">تحديث الصفحة</button>
        </div>
      ) : searchResults ? (
        <PageSection title={`نتائج «${q}»`}>
          {searchResults.labs.length === 0 && searchResults.cxs.length === 0 && (
            <p className="text-sm text-muted-foreground">ما في نتائج. جرّب كلمة ثانية.</p>
          )}
          {searchResults.labs.length > 0 && (
            <div className={cn(grid, 'mb-8')}>{searchResults.labs.map((l) => <LabCard key={l.id} lab={l} bookTag={bookTagFor(l)} />)}</div>
          )}
          {searchResults.cxs.length > 0 && (
            <>
              <h3 className="mb-3 text-sm font-bold text-muted-foreground">من كتبك المدرسية</h3>
              <div className={grid}>
                {searchResults.cxs.slice(0, 30).map((cx) => (
                  <div key={cx.id}>
                    <p className="mb-1 text-xs text-muted-foreground">{gradeLabel(cx.grade)} · {SUBJECT_LABEL[cx.subject]}</p>
                    <BookExperimentCard cx={cx} labs={(links.get(cx.id) ?? []).map((id) => labById.get(id)).filter((l): l is LabExperiment => !!l)} />
                  </div>
                ))}
              </div>
            </>
          )}
        </PageSection>
      ) : bookView && book ? (
        <>
          {!book.subj && <p className="text-sm text-muted-foreground">خريطة تجارب كتب هذا الصف قيد التجهيز.</p>}
          {book.units.map((u) => (
            <PageSection
              key={u.key}
              title={`${u.semester ? `الفصل ${u.semester === 1 ? 'الأول' : 'الثاني'} · ` : ''}${u.unit_no ? `الوحدة ${u.unit_no}` : 'الوحدة'}${u.unit_title ? `: ${u.unit_title}` : ''}`}
            >
              <div className={grid}>{u.items.map(({ cx, labs: l }) => <BookExperimentCard key={cx.id} cx={cx} labs={l} />)}</div>
            </PageSection>
          ))}
        </>
      ) : (
        <>
          {gradeDef && (
            <p className="mb-6 text-sm text-muted-foreground">
              <span className="font-bold text-foreground">{gradeDef.label}</span>: {countExperiments(shown.length)}
              {hasBook && <> · <button type="button" onClick={() => set({ view: 'book' })} className="font-semibold text-primary hover:underline">شوف تجارب كتابك حسب الوحدة</button></>}
            </p>
          )}
          {shownBySubject.length === 0 && <p className="text-sm text-muted-foreground">ما في تجارب تطابق اختيارك. جرّب مادة أو نوع ثاني.</p>}
          {shownBySubject.map(({ s, labs: list }) => {
            const Icon = SUBJECT_ICON[s];
            return (
              <section key={s} className="mb-10" aria-labelledby={`labs-${s}`}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="afaq-on-color grid h-9 w-9 place-items-center rounded-xl text-white" style={{ background: `hsl(var(${SUBJECT_ACCENT[s]}))` }}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <h2 id={`labs-${s}`} className="text-xl font-black text-foreground">{SUBJECT_LABEL[s]}</h2>
                  <span className="text-sm text-muted-foreground">{countExperiments(list.length)}</span>
                  <span aria-hidden className="h-px flex-1 bg-border" />
                </div>
                <div className={grid}>
                  {list.map((l) => <LabCard key={l.id} lab={l} bookTag={bookTagFor(l)} />)}
                </div>
              </section>
            );
          })}
          {enrichment.length > 0 && (
            <PageSection title={`تجارب إثرائية لكل الصفوف · ${countExperiments(enrichment.length)}`}>
              <div className={grid}>{enrichment.filter((l) => !FEATURED_ROUTES.has(l.route ?? '')).map((l) => <LabCard key={l.id} lab={l} />)}</div>
            </PageSection>
          )}
        </>
      )}
    </PageShell>
  );
};

export default LabsPage;
