import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpenCheck, CalendarClock, CheckCircle2, Clock, Flame, FlaskConical, GraduationCap, History, Play, School,
  Sprout, Star, Target, Trophy, type LucideIcon,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { assignmentStates, listAssignments } from '@/components/bridge/api';
import { classLabel, daysUntil, dueText, dueTone, kindLabel, TRACKED_KINDS, type Assignment, type StudentRow } from '@/components/bridge/model';
import { listChallenges, type ChallengeRow } from '@/features/challenges/api';
import { ar, KIND, NOUN, timeLeft } from '@/features/challenges/ui';
import { SUBJECTS } from '@/features/subjects/subjects';
import { fetchGrowth } from '@/lib/learning/events';
import { ammanToday, MIN_UNIT, rankOf, recommendations, streak, unitStats, type GrowthData } from '@/lib/learning/growth';
import { toolPathForUnit } from '@/features/science-lab/toolPath';
import { cn } from '@/lib/utils';
import { isLab, pageFor, readRecent, type RecentPage } from './recent';

const GRADE_NO: Record<string, number> = { 'التاسع': 9, 'العاشر': 10, 'الأول ثانوي': 11, 'الثاني ثانوي': 12 };
const rel = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
function ago(at: number) {
  const min = Math.round((at - Date.now()) / 60_000);
  if (min > -60) return rel.format(min, 'minute');
  if (min > -1440) return rel.format(Math.round(min / 60), 'hour');
  return rel.format(Math.round(min / 1440), 'day');
}

/** One independent request per panel, so a panel that fails never empties the rest of the page. */
type Load<T> = { data?: T; error?: boolean; retry: () => void };
function useLoad<T>(fn: () => Promise<T>): Load<T> {
  const [state, setState] = useState<{ data?: T; error?: boolean }>({});
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setState({});
    fn().then((data) => { if (live) setState({ data }); }, () => { if (live) setState({ error: true }); });
    return () => { live = false; };
  }, [fn, turn]);
  return { ...state, retry: () => setTurn((n) => n + 1) };
}

const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const Panel: React.FC<{ icon: LucideIcon; title: string; more?: { to: string; label: string }; children: React.ReactNode; className?: string }> = ({ icon: Icon, title, more, children, className }) => (
  <section className={cn('min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6', className)}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-black"><Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />{title}</h2>
      {more && <Link to={more.to} className={cn('shrink-0 rounded text-sm font-semibold text-primary hover:underline', focus)}>{more.label}</Link>}
    </div>
    {children}
  </section>
);

function PanelBody<T>({ load, rows = 2, children }: { load: Load<T>; rows?: number; children: (data: T) => React.ReactNode }) {
  if (load.error) {
    return (
      <p role="alert" className="text-sm text-muted-foreground">
        تعذّر التحميل. <button type="button" onClick={load.retry} className={cn('rounded font-bold text-primary hover:underline', focus)}>حاول مجدداً</button>
      </p>
    );
  }
  if (load.data === undefined) return <div className="space-y-3" aria-busy="true">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>;
  return <>{children(load.data)}</>;
}

const Go: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => (
  <Link to={to} className={cn('inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90', focus)}>
    {children}<ArrowLeft className="h-4 w-4" aria-hidden />
  </Link>
);

// ── الترحيب ─────────────────────────────────────────────────────────────────
const HeroStat: React.FC<{ icon: LucideIcon; value?: React.ReactNode; label: string }> = ({ icon: Icon, value, label }) => (
  <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white/15 px-4 py-3">
    <Icon className="h-7 w-7 shrink-0" aria-hidden />
    <div className="min-w-0">
      <div className="text-xl font-black leading-tight">{value ?? <Skeleton className="h-6 w-10 bg-white/25" />}</div>
      <div className="text-xs opacity-90">{label}</div>
    </div>
  </div>
);

const Hero: React.FC<{ student: StudentRow | null; growth: Load<GrowthData>; last?: RecentPage }> = ({ student, growth, last }) => {
  const name = (student?.student_name || growth.data?.profile?.name || '').trim().split(/\s+/)[0];
  const days = growth.data ? streak(growth.data.daily, ammanToday()) : undefined;
  const score = growth.data ? growth.data.profile?.score ?? 0 : undefined;
  const none = growth.error ? '—' : undefined;
  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent_60%)]"><div className="afaq-mosaic afaq-mosaic-light h-full w-full" /></div>
      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="min-w-0 space-y-4">
          <div>
            {student && <p className="text-sm font-semibold opacity-90">{`${classLabel(student)} · ${student.school_name}`}</p>}
            <h1 className="mt-1 break-words text-3xl font-black leading-snug sm:text-4xl">{new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير'}{name ? ` يا ${name}` : ''}</h1>
          </div>
          <Link to={last?.path ?? '/subjects'}
            className="inline-flex max-w-full items-center gap-2.5 rounded-2xl bg-card px-5 py-3 font-bold text-card-foreground shadow-lg transition hover:bg-card/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground">
            <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden />
            <span className="truncate">{last ? `تابع: ${last.title}` : 'ابدأ بأول درس'}</span>
          </Link>
        </div>
        <div className="flex gap-3 lg:w-80">
          <HeroStat icon={Flame} value={days ?? none} label={days === 1 ? 'يوم متتالٍ' : 'أيام متتالية'} />
          <HeroStat icon={Star} value={score ?? none} label={score === undefined ? 'نقاطك' : `نقطة · ${rankOf(score).title}`} />
        </div>
      </div>
    </section>
  );
};

// ── تابع من حيث توقفت ───────────────────────────────────────────────────────
const Continue: React.FC<{ pages: RecentPage[] }> = ({ pages }) => (
  <Panel icon={History} title="تابع من حيث توقفت">
    {pages.length === 0 ? (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted-foreground">افتح درساً أو تجربة، وستجدها هنا في زيارتك القادمة من هذا الجهاز.</p>
        <div className="flex flex-wrap gap-2"><Go to="/subjects">اختر مادتك</Go><Go to="/labs">جرّب تجربة</Go></div>
      </div>
    ) : (
      <ul className="grid gap-3 sm:grid-cols-2">
        {pages.map((p) => {
          const Icon = pageFor(p.path)?.icon ?? (isLab(p.path) ? FlaskConical : GraduationCap);
          return (
            <li key={p.path} className="min-w-0">
              <Link to={p.path} className={cn('group flex h-full items-center gap-3 rounded-2xl border border-border bg-background p-3 transition-colors hover:border-primary/40', focus)}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="h-5 w-5" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold leading-snug">{p.title}</span>
                  <span className="text-xs text-muted-foreground">{ago(p.at)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    )}
  </Panel>
);

// ── الواجبات ────────────────────────────────────────────────────────────────
interface Homework { next: Assignment[]; late: number }

/** What still needs doing: by due date, then undated posts of the last two weeks. Late work is only counted. */
async function loadHomework(userId: string, student: StudentRow): Promise<Homework> {
  const rows = await listAssignments('student', { userId, student, teacher: null, parent: null, children: [], child: null });
  const tracked = rows.filter((r) => TRACKED_KINDS.has(r.kind));
  const done = await assignmentStates(userId, tracked.map((r) => r.id));
  const open = rows.filter((r) => !done.has(r.id));
  const recent = Date.now() - 14 * 86_400_000;
  const left = (r: Assignment) => daysUntil(r.due_date);
  return {
    next: open
      .filter((r) => { const n = left(r); return n === null ? TRACKED_KINDS.has(r.kind) && new Date(r.created_at).getTime() > recent : n >= 0; })
      .sort((a, b) => (left(a) ?? 1e6) - (left(b) ?? 1e6)),
    late: open.filter((r) => { const n = left(r); return TRACKED_KINDS.has(r.kind) && n !== null && n < 0 && n >= -14; }).length,
  };
}

const HomeworkPanel: React.FC<{ userId: string; student: StudentRow }> = ({ userId, student }) => {
  const load = useLoad(useCallback(() => loadHomework(userId, student), [userId, student]));
  return (
    <Panel icon={CalendarClock} title="واجباتك" more={{ to: '/student/assignments', label: 'كل الواجبات' }}>
      <PanelBody load={load}>
        {({ next, late }) => (
          <div className="space-y-3">
            {late > 0 && (
              <Link to="/student/assignments" className={cn('block rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive hover:border-destructive/60', focus)}>
                {`انتهى الموعد: ${ar(late, ['واجب', 'واجبان', 'واجبات', 'واجباً'])} بلا علامة «أنجزته»`}
              </Link>
            )}
            {next.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />لا واجبات قادمة.</p>
            ) : (
              <ul className="space-y-2">
                {next.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link to="/student/assignments" className={cn('flex items-center gap-3 rounded-2xl border border-border bg-background p-3 transition-colors hover:border-primary/40', focus)}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-muted-foreground">{kindLabel(a.kind)}</span>
                        <span className="line-clamp-2 text-sm font-bold leading-snug">{a.assignment_name}</span>
                      </span>
                      <span className={cn('shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold', dueTone(a.due_date))}>{dueText(a.due_date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </PanelBody>
    </Panel>
  );
};

const JoinClass: React.FC = () => (
  <Panel icon={School} title="سجّل صفّك">
    <p className="mb-4 text-sm leading-relaxed text-muted-foreground">سجّل مدرستك وصفّك مرة واحدة، فتظهر لك هنا واجبات معلميك ومواد صفّك.</p>
    <Go to="/student-dashboard">سجّل صفّي</Go>
  </Panel>
);

// ── التحدي ──────────────────────────────────────────────────────────────────
const KIND_ORDER: ChallengeRow['kind'][] = ['class_duel', 'weekly', 'special', 'school_league'];
function pickChallenge(rows: ChallengeRow[]): ChallengeRow | null {
  const now = Date.now();
  const open = rows.filter((c) => new Date(c.starts_at).getTime() <= now && new Date(c.ends_at).getTime() > now && (c.can_play || c.my_status === 'done'));
  return open.sort((a, b) => Number(a.my_status === 'done') - Number(b.my_status === 'done')
    || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
    || a.ends_at.localeCompare(b.ends_at))[0] ?? null;
}

const loadChallenge = () => listChallenges().then(pickChallenge);
const ChallengePanel: React.FC = () => {
  const load = useLoad(loadChallenge);
  return (
    <Panel icon={Trophy} title="تحدّيك الآن" more={{ to: '/challenges', label: 'كل التحديات' }}>
      <PanelBody load={load} rows={1}>
        {(c) => !c ? (
          <p className="text-sm text-muted-foreground">لا تحدّي مفتوح لك الآن. يتجدد تحدّي الأسبوع كل سبت.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">{KIND[c.kind].label}{c.subject ? ` · ${c.subject}` : ''}</p>
              <p className="mt-1 font-black leading-snug">{c.title}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{`المتبقي: ${timeLeft(c.ends_at)}`}</span>
                <span>{ar(c.question_count, NOUN.q)}</span>
              </p>
            </div>
            {c.my_status === 'done' && c.my_total
              ? <p className="text-sm font-semibold text-success">{`أنهيته: ${c.my_correct ?? 0} من ${c.my_total}`}</p>
              : null}
            <Go to={`/challenges/${c.id}`}>{c.my_status === 'done' ? 'شاهد الترتيب' : c.my_status === 'started' ? 'أكمل التحدّي' : 'ابدأ التحدّي'}</Go>
          </div>
        )}
      </PanelBody>
    </Panel>
  );
};

// ── ما يحتاج مراجعة ─────────────────────────────────────────────────────────
const ReviewPanel: React.FC<{ growth: Load<GrowthData>; grade?: number }> = ({ growth, grade }) => (
  <Panel icon={Target} title="راجع هذا أولاً" more={{ to: '/growth', label: 'ملف نموّي' }}>
    <PanelBody load={growth}>
      {(data) => {
        const { weak } = unitStats(data.units);
        if (weak.length) {
          return (
            <ul className="space-y-4">
              {weak.slice(0, 3).map((u) => {
                const subject = SUBJECTS.find((s) => s.title === u.subject);
                const to = toolPathForUnit(u.subject, u.unit) ?? (subject ? `/subjects/${subject.key}${grade && subject.grades.includes(grade) ? `/${grade}` : ''}` : '/growth');
                return (
                  <li key={`${u.subject}-${u.unit}`}>
                    <Link to={to} className={cn('group block rounded-xl', focus)}>
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 text-sm font-bold leading-snug group-hover:text-primary">{u.unit}</span>
                        <span className="shrink-0 text-sm font-black">{u.acc}%</span>
                      </span>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-warning" style={{ width: `${Math.max(4, u.acc)}%` }} /></span>
                      <span className="mt-1 block text-xs text-muted-foreground">{`${u.subject} · من ${ar(u.g, ['إجابة', 'إجابتين', 'إجابات', 'إجابة'])}`}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          );
        }
        const tip = recommendations(data, ammanToday(), toolPathForUnit)[0];
        return (
          <div className="space-y-4">
            <div className="flex gap-3">
              <Sprout className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tip ? <><strong className="block text-foreground">{tip.title}</strong>{tip.why}</>
                  : data.units.some((u) => u.rg >= MIN_UNIT) ? 'لا وحدات ضعيفة في آخر 30 يوماً. أحسنت!'
                    : `أجب عن ${MIN_UNIT} أسئلة أو أكثر في أي وحدة، فنعرف ما الذي يحتاج مراجعة.`}
              </p>
            </div>
            <Go to={tip?.actions[0]?.to ?? '/subject-puzzles'}>{tip?.actions[0]?.label ?? 'حلّ لغزاً'}</Go>
          </div>
        );
      }}
    </PanelBody>
  </Panel>
);

// ── مواد الصف ───────────────────────────────────────────────────────────────
const Subjects: React.FC<{ grade?: number }> = ({ grade }) => (
  <Panel icon={BookOpenCheck} title={grade ? 'مواد صفّك' : 'المواد الدراسية'} more={{ to: '/subjects', label: 'كل المواد' }}>
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {SUBJECTS.filter((s) => !grade || s.grades.includes(grade)).map((s) => (
        <li key={s.key} className="min-w-0">
          <Link to={`/subjects/${s.key}${grade ? `/${grade}` : ''}`} className={cn('flex h-full items-center gap-2.5 rounded-2xl border border-border bg-background p-3 text-sm font-bold leading-snug transition-colors hover:border-primary/40', focus)}>
            <s.icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />{s.title}
          </Link>
        </li>
      ))}
    </ul>
  </Panel>
);

/** The home page of a signed-in student: what to continue, what is due, and what to review. */
const StudentHome: React.FC<{ userId: string; student: StudentRow | null }> = ({ userId, student }) => {
  const growth = useLoad(useCallback(() => fetchGrowth(), []));
  const recent = useMemo(() => readRecent(userId), [userId]);
  const grade = student ? GRADE_NO[student.grade] : undefined;
  return (
    <div className="space-y-6">
      <Hero student={student} growth={growth} last={recent[0]} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-6 lg:col-span-3">
          {student ? <HomeworkPanel userId={userId} student={student} /> : <JoinClass />}
          <Continue pages={recent.slice(0, 4)} />
        </div>
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <ReviewPanel growth={growth} grade={grade} />
          <ChallengePanel />
        </div>
      </div>
      <Subjects grade={grade} />
    </div>
  );
};

export default StudentHome;
