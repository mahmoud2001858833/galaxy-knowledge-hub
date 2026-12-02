import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowLeft, BookOpenCheck, CalendarCheck, CalendarClock, FileBarChart, Mail, NotebookPen, Sprout, Target, Timer, UserRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchGrowth } from '@/lib/learning/events';
import { alertText, ammanToday, weekSummary, type GrowthData } from '@/lib/learning/growth';
import { assignmentStates, childTeachers, listAssignments, listNotes } from './api';
import { AssignmentCard } from './AssignmentsBoard';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { ParentStatusBadge } from './HomeworkStatus';
import { NoteCard } from './NotesBoard';
import {
  daysUntil, groupAssignments, TRACKED_KINDS, type Assignment, type AssignmentState, type ChildTeacher, type Note,
} from './model';
import type { BridgeAccount } from './useBridgeAccount';

function Tile({ icon: Icon, label, value, hint, tone }: { icon: typeof Activity; label: string; value: string | number; hint?: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-3.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Icon className="h-3.5 w-3.5 text-primary" />{label}</div>
      <p className="mt-1.5 text-2xl font-black tabular-nums">{value}</p>
      {hint && <p className={cn('text-xs text-muted-foreground', tone)}>{hint}</p>}
    </div>
  );
}

function SeeAll({ to, label = 'الكل' }: { to: string; label?: string }) {
  return <Link to={to} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">{label} <ArrowLeft className="h-3.5 w-3.5" /></Link>;
}

/** The parent's home for the child chosen at the top. */
export function ParentOverview({ account }: { account: BridgeAccount }) {
  const child = account.child!;
  const kid = child.student_user_id;
  const q = `?child=${kid}`;
  const [growth, setGrowth] = useState<GrowthData | null | undefined>(undefined);
  const [rows, setRows] = useState<Assignment[] | null>(null);
  const [states, setStates] = useState<Map<string, AssignmentState>>(new Map());
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [teachers, setTeachers] = useState<ChildTeacher[] | null>(null);

  useEffect(() => {
    setGrowth(undefined); setRows(null); setNotes(null); setTeachers(null);
    fetchGrowth(kid).then(setGrowth).catch(() => setGrowth(null));
    listAssignments('parent', account).then((r) => {
      setRows(r);
      return assignmentStates(kid, r.filter((a) => TRACKED_KINDS.has(a.kind)).map((a) => a.id)).then(setStates);
    }).catch(() => setRows([]));
    listNotes('parent', account).then(setNotes).catch(() => setNotes([]));
    childTeachers(kid).then(setTeachers).catch(() => setTeachers([]));
  }, [kid]); // eslint-disable-line react-hooks/exhaustive-deps

  const today = useMemo(() => ammanToday(), []);
  const week = growth ? weekSummary(growth.daily, today) : null;
  const teacherById = useMemo(() => new Map((teachers ?? []).map((t) => [t.teacher_id, t])), [teachers]);
  const upcoming = useMemo(() => groupAssignments(rows ?? [])
    .filter((g) => { const d = daysUntil(g.head.due_date); return d !== null && d >= -3; })
    .sort((a, b) => daysUntil(a.head.due_date)! - daysUntil(b.head.due_date)!), [rows]);
  const firstName = child.name.trim().split(/\s+/)[0] || child.name;
  const accDelta = week && week.acc !== null && week.prevAcc !== null ? week.acc - week.prevAcc : null;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm opacity-85">متابعة</p>
            <h2 className="mt-1 text-2xl font-black">{child.name}</h2>
            <p className="mt-1 text-sm opacity-90">{child.grade ? `${child.grade} (${child.section}) · ${child.school_name}` : 'لم يسجّل صفه في جسر التواصل بعد'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/growth?student=${kid}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground px-4 py-2 text-sm font-bold text-primary shadow hover:bg-primary-foreground/90"><Sprout className="h-4 w-4" /> ملف النمو</Link>
            <Link to={`/parent/messages${q}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold ring-1 ring-primary-foreground/30 hover:bg-primary-foreground/25"><Mail className="h-4 w-4" /> راسل معلماً</Link>
            <Link to={`/parent/reports${q}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold ring-1 ring-primary-foreground/30 hover:bg-primary-foreground/25"><FileBarChart className="h-4 w-4" /> التقارير</Link>
          </div>
        </div>
      </section>

      <Panel title={<span className="inline-flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-primary" />أسبوع {firstName}</span>} action={<SeeAll to={`/growth?student=${kid}`} label="التفاصيل" />}>
        {growth === undefined ? <SkeletonRows n={1} /> : !week ? (
          <p className="text-sm text-muted-foreground">تعذّر تحميل النشاط الآن.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile icon={CalendarCheck} label="أيام نشاط" value={`${week.activeDays}/7`} />
              <Tile icon={Activity} label="أنشطة" value={week.activities}
                hint={week.prevActivities ? `${week.activities >= week.prevActivities ? '▲' : '▼'} الأسبوع الماضي ${week.prevActivities}` : undefined} />
              <Tile icon={Target} label="الدقة" value={week.acc === null ? '—' : `${week.acc}%`}
                hint={accDelta !== null ? `${accDelta >= 0 ? '▲' : '▼'} ${Math.abs(accDelta)} نقطة عن الأسبوع الماضي` : week.g ? `${week.g} إجابة مصحّحة` : 'لا إجابات مصحّحة'}
                tone={accDelta !== null ? (accDelta >= 0 ? 'text-success' : 'text-destructive') : undefined} />
              <Tile icon={Timer} label="وقت التعلم" value={`${week.minutes} د`} />
            </div>
            {growth && growth.alerts.length > 0 && (
              <ul className="mt-4 space-y-2">
                {growth.alerts.map((a) => (
                  <li key={a.kind} className={cn('flex items-start gap-2 rounded-2xl border p-3 text-sm',
                    a.severity === 'high' ? 'border-destructive/30 bg-destructive/10' : 'border-warning/30 bg-warning/10')}>
                    <AlertTriangle className={cn('mt-0.5 h-4 w-4 shrink-0', a.severity === 'high' ? 'text-destructive' : 'text-warning')} />
                    <span>{alertText(a, 'adult')}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel className="min-w-0 lg:col-span-3" title={<span className="inline-flex items-center gap-2"><CalendarClock className="h-4 w-4 text-primary" />الواجبات القريبة</span>} action={<SeeAll to={`/parent/assignments${q}`} />}>
          {rows === null ? <SkeletonRows n={2} /> : upcoming.length === 0 ? (
            <EmptyState icon={BookOpenCheck} title="لا واجبات قريبة" text={child.grade ? 'الواجبات بمواعيدها تظهر هنا مع حالة تسليمها.' : 'حين يسجّل ابنك صفه وشعبته تظهر واجبات صفه هنا.'} />
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 4).map((g) => {
                const t = teacherById.get(g.head.teacher_id);
                return (
                  <div key={g.key}>
                    {t && <p className="mb-1 text-xs font-semibold text-muted-foreground">أ. {t.teacher_name} · {t.subject}</p>}
                    <AssignmentCard g={g} extra={TRACKED_KINDS.has(g.head.kind) ? <ParentStatusBadge state={states.get(g.head.id)} due={g.head.due_date} /> : null} />
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Panel title={<span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" />معلمو {firstName}</span>}>
            {teachers === null ? <SkeletonRows n={2} /> : teachers.length === 0 ? (
              <p className="text-sm text-muted-foreground">{child.grade ? 'لم يسجّل أي معلم هذا الصف على المنصة بعد.' : 'تظهر هنا قائمة المعلمين بعد أن يسجّل ابنك صفه.'}</p>
            ) : (
              <ul className="space-y-2">
                {teachers.map((t) => (
                  <li key={t.teacher_user_id} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">أ. {t.teacher_name}</span>
                      <span className="text-xs text-muted-foreground">{t.subject}{t.homeroom ? ' · مربّي الصف' : ''}</span>
                    </span>
                    <Link to={`/parent/messages?child=${kid}&to=${t.teacher_user_id}`} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
                      <Mail className="h-3.5 w-3.5" /> راسل
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={<span className="inline-flex items-center gap-2"><NotebookPen className="h-4 w-4 text-primary" />آخر الملاحظات</span>} action={<SeeAll to={`/parent/notes${q}`} />}>
            {notes === null ? <SkeletonRows n={2} /> : notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا ملاحظات من المعلمين بعد.</p>
            ) : (
              <div className="space-y-3">{notes.slice(0, 3).map((n) => <NoteCard key={n.id} n={n} />)}</div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
