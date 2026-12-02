import { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { listAssignments, listNotes, listRoster } from './api';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { StudentAlertsPanel } from './StudentAlertsPanel';
import { classKey, classLabel, classString, daysUntil, groupAssignments, NOTE_KINDS, relTime, type Assignment, type Note, type StudentRow } from './model';
import type { BridgeAccount } from './useBridgeAccount';

interface Msg { grade: string; section: string; created_at: string; user_type: string }

/** Per-class follow-up for the teacher: who registered, what's open, how the class talks. */
export function TeacherInsights({ account }: { account: BridgeAccount }) {
  const t = account.teacher!;
  const [data, setData] = useState<{ a: Assignment[]; n: Note[]; r: StudentRow[]; m: Msg[] } | null>(null);

  useEffect(() => {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    Promise.all([
      listAssignments('teacher', account),
      listNotes('teacher', account),
      listRoster(account),
      supabase.from('class_chat_messages').select('grade, section, created_at, user_type').eq('school_name', t.school_name).gte('created_at', since).limit(2000)
        .then(({ data: d }) => (d ?? []) as Msg[]),
    ]).then(([a, n, r, m]) => setData({ a, n, r, m })).catch(() => setData({ a: [], n: [], r: [], m: [] }));
  }, [account]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    if (!data) return [];
    const week = Date.now() - 7 * 86_400_000;
    return t.classes.map((c) => {
      const k = classString(c);
      const as = data.a.filter((x) => x.grade === c.grade && x.section === c.section);
      const open = as.filter((x) => { const d = daysUntil(x.due_date); return d !== null && d >= 0; }).length;
      const ns = data.n.filter((x) => x.class_section === k);
      const ms = data.m.filter((x) => x.grade === c.grade && x.section === c.section);
      const last = ms.reduce<string | null>((acc, x) => (!acc || x.created_at > acc ? x.created_at : acc), null);
      return {
        c, students: data.r.filter((s) => classString(s) === k).length, posts: as.length, open,
        positive: ns.filter((x) => x.kind === 'positive').length, concern: ns.filter((x) => x.kind === 'concern').length,
        week: ms.filter((x) => new Date(x.created_at).getTime() > week).length, last,
      };
    });
  }, [data, t.classes]);

  const kinds = useMemo(() => NOTE_KINDS.map((k) => ({ ...k, n: data?.n.filter((x) => x.kind === k.id).length ?? 0 })), [data]);
  const totalNotes = kinds.reduce((s, k) => s + k.n, 0);
  const posts = data ? groupAssignments(data.a).length : 0;
  const byRole = useMemo(() => {
    const m = data?.m ?? [];
    return [['teacher', 'المعلمون'], ['student', 'الطلاب'], ['parent', 'أولياء الأمور']].map(([id, label]) => ({ label, n: m.filter((x) => x.user_type === id).length }));
  }, [data]);
  const maxRole = Math.max(1, ...byRole.map((r) => r.n));

  if (!data) return <SkeletonRows n={4} />;
  if (!t.classes.length) return <EmptyState icon={BarChart3} title="ما في صفوف بملفك" text="أضف صفوفك وشعبك من صفحة تعديل بياناتك بجسر التواصل." />;

  return (
    <div className="space-y-5">
      <StudentAlertsPanel />
      <Panel title="صفوفي">
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                {['الصف', 'طلاب مسجّلون', 'المنشورات', 'واجبات مفتوحة', 'إشادات', 'تنبيهات', 'رسائل هذا الأسبوع', 'آخر نشاط'].map((h) => <th key={h} className="px-2 py-2.5 text-right font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={classKey(r.c)} className="border-b border-border/60 last:border-0">
                  <td className="px-2 py-3 font-bold">{classLabel(r.c)}</td>
                  <td className="px-2 py-3 tabular-nums">{r.students}</td>
                  <td className="px-2 py-3 tabular-nums">{r.posts}</td>
                  <td className="px-2 py-3 tabular-nums">{r.open}</td>
                  <td className="px-2 py-3 tabular-nums text-success">{r.positive}</td>
                  <td className="px-2 py-3 tabular-nums text-warning">{r.concern}</td>
                  <td className="px-2 py-3 tabular-nums">{r.week}</td>
                  <td className="px-2 py-3 text-xs text-muted-foreground">{r.last ? relTime(r.last) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">«طلاب مسجّلون» = الطلاب اللي سجّلوا بجسر التواصل بنفس المدرسة والصف والشعبة.</p>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`الملاحظات حسب النوع (${totalNotes})`}>
          <div className="space-y-3">
            {kinds.map((k) => (
              <div key={k.id}>
                <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{k.label}</span><span className="tabular-nums text-muted-foreground">{k.n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className={`h-full rounded-full ${k.id === 'positive' ? 'bg-success' : k.id === 'concern' ? 'bg-warning' : 'bg-primary'}`} style={{ width: `${totalNotes ? (k.n / totalNotes) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="المشاركة بالدردشة (آخر 30 يوماً)">
          <div className="space-y-3">
            {byRole.map((r) => (
              <div key={r.label}>
                <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{r.label}</span><span className="tabular-nums text-muted-foreground">{r.n}</span></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(r.n / maxRole) * 100}%` }} /></div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">نشرت {posts} {posts === 1 ? 'منشوراً' : 'منشورات'} لصفوفك حتى الآن.</p>
        </Panel>
      </div>
    </div>
  );
}
