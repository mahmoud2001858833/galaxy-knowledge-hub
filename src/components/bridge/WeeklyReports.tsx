import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpenCheck, CalendarCheck, FileBarChart, Mail, NotebookPen, Target, Timer } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { alertText, type AlertRow } from '@/lib/learning/growth';
import { listReports, setWeeklyEmail } from './api';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { noteKind, type WeeklyReport } from './model';
import type { BridgeAccount } from './useBridgeAccount';

const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('ar-JO', { day: 'numeric', month: 'long' });

function ReportCard({ r }: { r: WeeklyReport }) {
  const d = r.data;
  const delta = d.acc !== null && d.prev_acc !== null ? d.acc - d.prev_acc : null;
  return (
    <article className="rounded-2xl border border-border bg-background p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">أسبوع {day(r.week_start)} – {day(r.week_end)}</h3>
        {r.emailed_at && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5" />أُرسل بالبريد</span>}
      </header>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-xl bg-muted/50 p-2.5"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarCheck className="h-3.5 w-3.5" />أيام نشاط</dt><dd className="mt-0.5 text-lg font-black tabular-nums">{d.active_days}/7</dd></div>
        <div className="rounded-xl bg-muted/50 p-2.5"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><Target className="h-3.5 w-3.5" />الدقة</dt>
          <dd className="mt-0.5 text-lg font-black tabular-nums">{d.acc === null ? '—' : `${d.acc}%`}
            {delta !== null && <span className={cn('ms-1.5 text-xs font-semibold', delta >= 0 ? 'text-success' : 'text-destructive')} dir="ltr">({delta >= 0 ? '+' : ''}{delta})</span>}</dd></div>
        <div className="rounded-xl bg-muted/50 p-2.5"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><Timer className="h-3.5 w-3.5" />وقت التعلم</dt><dd className="mt-0.5 text-lg font-black tabular-nums">{d.minutes} د</dd></div>
        <div className="rounded-xl bg-muted/50 p-2.5"><dt className="flex items-center gap-1 text-xs text-muted-foreground"><BookOpenCheck className="h-3.5 w-3.5" />الواجبات</dt>
          <dd className="mt-0.5 text-lg font-black tabular-nums">{d.assignments && d.assignments.due ? `${d.assignments.done}/${d.assignments.due}` : '—'}</dd></div>
      </dl>

      {d.subjects.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
          {d.subjects.map((s) => (
            <li key={s.subject} className="rounded-full border border-border px-2.5 py-1">{s.subject} · {s.n} نشاط{s.acc !== null ? ` · ${s.acc}%` : ''}</li>
          ))}
        </ul>
      )}
      {d.exams.length > 0 && (
        <p className="mt-3 text-sm"><span className="font-semibold">الامتحانات:</span> {d.exams.map((e) => `${e.title}${e.pct !== null ? ` (${e.pct}%)` : ''}`).join('، ')}</p>
      )}
      {d.notes.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {d.notes.map((n, i) => (
            <li key={i} className="flex gap-2 text-sm"><NotebookPen className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <span><span className={cn('me-1 rounded-full border px-2 py-px text-[11px] font-bold', noteKind(n.kind).tone)}>{noteKind(n.kind).label}</span>أ. {n.teacher}: {n.text}</span></li>
          ))}
        </ul>
      )}
      {d.alerts.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {d.alerts.map((a) => (
            <li key={a.kind} className="flex gap-2 text-sm text-warning"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{alertText({ ...(a as unknown as AlertRow), since: r.week_end }, 'adult')}</span></li>
          ))}
        </ul>
      )}
      {d.activities === 0 && d.notes.length === 0 && <p className="mt-3 text-sm text-muted-foreground">لا نشاط مسجّل على المنصة هذا الأسبوع.</p>}
    </article>
  );
}

export function WeeklyReports({ account, onEmailChange }: { account: BridgeAccount; onEmailChange: () => void }) {
  const child = account.child!;
  const [rows, setRows] = useState<WeeklyReport[] | null>(null);
  const [email, setEmail] = useState(account.parent?.weekly_email !== false);
  useEffect(() => { setRows(null); listReports(child.student_user_id).then(setRows).catch(() => setRows([])); }, [child.student_user_id]);

  async function toggle(on: boolean) {
    setEmail(on);
    try { await setWeeklyEmail(account.userId, on); toast.success(on ? 'سيصلك التقرير بالبريد كل جمعة' : 'أُوقف إرسال التقرير بالبريد'); onEmailChange(); }
    catch (e) { setEmail(!on); toast.error(String((e as Error).message)); }
  }

  return (
    <Panel title={<span className="inline-flex items-center gap-2"><FileBarChart className="h-4 w-4 text-primary" />تقارير {child.name} الأسبوعية</span>}
      action={(
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Mail className="h-3.5 w-3.5" />بالبريد كل جمعة
          <Switch checked={email} onCheckedChange={toggle} aria-label="إرسال التقرير بالبريد" />
        </label>
      )}>
      {rows === null ? <SkeletonRows /> : rows.length === 0 ? (
        <EmptyState icon={FileBarChart} title="أول تقرير يوم الجمعة"
          text="كل جمعة الساعة الثانية ظهراً يُجمع أسبوع ابنك: أيام النشاط، الدقة، الواجبات، الامتحانات، وملاحظات المعلمين." />
      ) : (
        <div className="space-y-3">{rows.map((r) => <ReportCard key={r.id} r={r} />)}</div>
      )}
    </Panel>
  );
}
