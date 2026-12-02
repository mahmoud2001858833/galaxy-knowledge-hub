import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpenCheck, CalendarClock, FilePlus2, MessageCircle, NotebookPen, Sparkles, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { listAssignments, listNotes, listRoster, ownClass } from './api';
import { AssignmentCard } from './AssignmentsBoard';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { NoteCard } from './NotesBoard';
import { StudentParentLinkCard } from './ParentLink';
import {
  classKey, classLabel, classString, daysUntil, groupAssignments, relTime, type Assignment, type BridgeRole, type ChatMessage, type ClassRef, type Note,
} from './model';
import type { BridgeAccount } from './useBridgeAccount';

const BASE: Record<BridgeRole, string> = { teacher: '/teacher', parent: '/parent', student: '/student' };

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Users; label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{label}</div>
      <p className="mt-2 text-3xl font-black tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SeeAll({ to }: { to: string }) {
  return <Link to={to} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">الكل <ArrowLeft className="h-3.5 w-3.5" /></Link>;
}

async function latestMessages(school: string, classes: ClassRef[]): Promise<(ChatMessage & { cls: ClassRef })[]> {
  const { data } = await supabase.from('class_chat_messages').select('*').eq('school_name', school).order('created_at', { ascending: false }).limit(60);
  const keys = new Map(classes.map((c) => [classString(c), c]));
  const seen = new Set<string>();
  const out: (ChatMessage & { cls: ClassRef })[] = [];
  for (const m of (data ?? []) as ChatMessage[]) {
    const k = `${m.grade}${m.section}`;
    const cls = keys.get(k);
    if (!cls || (classes.length > 1 && seen.has(k))) continue;
    seen.add(k);
    out.push({ ...m, cls });
    if (out.length >= 4) break;
  }
  return out;
}

export function Overview({ role, account, activeClass }: { role: BridgeRole; account: BridgeAccount; activeClass: ClassRef | null }) {
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [chat, setChat] = useState<(ChatMessage & { cls: ClassRef })[] | null>(null);
  const [rosterCount, setRosterCount] = useState<number | null>(null);
  const isTeacher = role === 'teacher';
  const base = BASE[role];

  const school = isTeacher ? account.teacher!.school_name : ownClass(role, account)!.school;
  const classes: ClassRef[] = isTeacher ? account.teacher!.classes : [ownClass(role, account)!];

  useEffect(() => {
    listAssignments(role, account).then(setAssignments).catch(() => setAssignments([]));
    listNotes(role, account).then(setNotes).catch(() => setNotes([]));
    latestMessages(school, classes).then(setChat).catch(() => setChat([]));
    if (isTeacher) listRoster(account).then((r) => setRosterCount(r.length)).catch(() => setRosterCount(0));
  }, [role, account]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    let gs = groupAssignments(assignments ?? []);
    if (activeClass) gs = gs.filter((g) => g.classes.some((c) => classKey(c) === classKey(activeClass)));
    return gs;
  }, [assignments, activeClass]);
  const upcoming = useMemo(() => groups
    .filter((g) => { const d = daysUntil(g.head.due_date); return d !== null && d >= 0; })
    .sort((a, b) => (daysUntil(a.head.due_date)! - daysUntil(b.head.due_date)!)), [groups]);
  const dueSoon = upcoming.filter((g) => daysUntil(g.head.due_date)! <= 2).length;
  const recentNotes = (notes ?? []).filter((n) => !activeClass || n.class_section === classString(activeClass)).slice(0, 3);
  const name = isTeacher ? account.teacher!.teacher_name : role === 'parent' ? account.parent!.parent_name : account.student!.student_name;
  const firstName = name.trim().split(/\s+/)[0] || name;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm opacity-85">أهلاً بك</p>
            <h2 className="mt-1 text-2xl font-black">{isTeacher ? `أهلاً أ. ${firstName}` : `أهلاً ${firstName}`}</h2>
            <p className="mt-1 text-sm opacity-90">
              {assignments === null ? '…' : upcoming.length
                ? `${upcoming.length} ${upcoming.length === 1 ? 'واجب قادم' : 'واجبات قادمة'}${dueSoon ? `، منها ${dueSoon} خلال يومين` : ''}`
                : 'ما في واجبات قادمة حالياً'}
            </p>
          </div>
          {isTeacher ? (
            <div className="flex flex-wrap gap-2">
              <Link to={`${base}/assignments?new=1`} className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground px-4 py-2 text-sm font-bold text-primary shadow hover:bg-primary-foreground/90"><FilePlus2 className="h-4 w-4" /> واجب جديد</Link>
              <Link to={`${base}/notes?new=1`} className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold ring-1 ring-primary-foreground/30 hover:bg-primary-foreground/25"><NotebookPen className="h-4 w-4" /> ملاحظة</Link>
              <Link to="/exam-creator" className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold ring-1 ring-primary-foreground/30 hover:bg-primary-foreground/25"><Sparkles className="h-4 w-4" /> أنشئ امتحاناً</Link>
            </div>
          ) : (
            <Link to={`${base}/chat`} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-foreground px-4 py-2 text-sm font-bold text-primary shadow hover:bg-primary-foreground/90"><MessageCircle className="h-4 w-4" /> دردشة الصف</Link>
          )}
        </div>
      </section>

      {isTeacher && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Users} label="صفوفي" value={classes.length} hint={classes.map(classLabel).slice(0, 3).join('، ') + (classes.length > 3 ? '…' : '')} />
          <Stat icon={Users} label="طلاب مسجّلون" value={rosterCount ?? '…'} hint="بحسابات على المنصة" />
          <Stat icon={BookOpenCheck} label="واجبات قادمة" value={assignments === null ? '…' : upcoming.length} hint={dueSoon ? `${dueSoon} خلال يومين` : undefined} />
          <Stat icon={NotebookPen} label="ملاحظات" value={notes === null ? '…' : notes.length} hint="أرسلتها لطلابك" />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel className="min-w-0 lg:col-span-3" title={<span className="inline-flex items-center gap-2"><CalendarClock className="h-4 w-4 text-primary" />الواجبات القادمة</span>} action={<SeeAll to={`${base}/assignments`} />}>
          {assignments === null ? <SkeletonRows n={2} /> : upcoming.length === 0 ? (
            <EmptyState icon={BookOpenCheck} title="ما في مواعيد قادمة" text={isTeacher ? 'الواجبات اللي إلها موعد تسليم بتظهر هون مرتبة حسب الأقرب.' : 'استمتع بوقتك، أو راجع دروسك على المنصة.'} />
          ) : (
            <div className="space-y-3">{upcoming.slice(0, 4).map((g) => <AssignmentCard key={g.key} g={g} />)}</div>
          )}
        </Panel>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          {role === 'student' && <StudentParentLinkCard userId={account.userId} />}
          <Panel title={<span className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4 text-primary" />آخر الرسائل</span>} action={<SeeAll to={`${base}/chat`} />}>
            {chat === null ? <SkeletonRows n={2} /> : chat.length === 0 ? (
              <p className="text-sm text-muted-foreground">ما في رسائل بعد.</p>
            ) : (
              <ul className="space-y-3">
                {chat.map((m) => (
                  <li key={m.id}>
                    <Link to={`${base}/chat${isTeacher ? `?class=${encodeURIComponent(classKey(m.cls))}` : ''}`} className="block rounded-2xl border border-border bg-background p-3 hover:border-primary/40">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold">{m.username}{isTeacher && <span className="font-normal text-muted-foreground"> · {classLabel(m.cls)}</span>}</span>
                        <span className="text-muted-foreground">{relTime(m.created_at)}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.message_text || '📷 صورة'}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={<span className="inline-flex items-center gap-2"><NotebookPen className="h-4 w-4 text-primary" />{isTeacher ? 'آخر ملاحظاتي' : 'آخر الملاحظات'}</span>} action={<SeeAll to={`${base}/notes`} />}>
            {notes === null ? <SkeletonRows n={2} /> : recentNotes.length === 0 ? (
              <p className="text-sm text-muted-foreground">ما في ملاحظات بعد.</p>
            ) : (
              <div className={cn('space-y-3')}>{recentNotes.map((n) => <NoteCard key={n.id} n={n} showStudent={isTeacher} />)}</div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
