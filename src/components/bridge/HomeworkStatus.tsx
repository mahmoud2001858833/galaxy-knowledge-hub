import { useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, Circle, ClipboardCheck, Loader2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { assignmentRoster, confirmAssignment, markDone } from './api';
import { classLabel, daysUntil, type AssignmentCounts, type AssignmentGroup, type AssignmentState, type RosterRow } from './model';

/** Student: "I did it" toggle (a confirmed one can no longer be taken back). */
export function StudentDoneButton({ assignmentId, studentId, state, onChange }: {
  assignmentId: string; studentId: string; state: AssignmentState | undefined; onChange: (s: AssignmentState | undefined) => void;
}) {
  const [busy, setBusy] = useState(false);
  if (state?.confirmed_at) {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-bold text-success"><BadgeCheck className="h-4 w-4" />أكّده المعلم</span>;
  }
  async function toggle() {
    setBusy(true);
    try {
      await markDone(assignmentId, studentId, !state);
      onChange(state ? undefined : { done_at: new Date().toISOString(), confirmed_at: null });
    } catch (e) { toast.error(String((e as Error).message).slice(0, 140)); }
    finally { setBusy(false); }
  }
  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={!!state}
      className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-60',
        state ? 'border-success/40 bg-success/10 text-success' : 'border-border hover:border-success/40 hover:text-success')}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : state ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
      {state ? 'أنجزته' : 'علّم كمُنجز'}
    </button>
  );
}

/** Parent: the child's state for one assignment. */
export function ParentStatusBadge({ state, due }: { state: AssignmentState | undefined; due: string | null }) {
  if (state?.confirmed_at) return <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success"><BadgeCheck className="h-3.5 w-3.5" />سلّمه وأكّده المعلم</span>;
  if (state) return <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success"><CheckCircle2 className="h-3.5 w-3.5" />علّمه ابنك كمُنجز</span>;
  const late = (daysUntil(due) ?? 1) < 0;
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', late ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground')}>
    <Circle className="h-3.5 w-3.5" />{late ? 'لم يُعلَّم كمُنجز' : 'لم يُنجز بعد'}
  </span>;
}

/** Teacher: done / confirmed over the class size, opening the class list. */
export function TeacherProgress({ group, counts, onChanged }: { group: AssignmentGroup; counts: Map<string, AssignmentCounts>; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const rows = group.rows.map((r) => counts.get(r.id)).filter(Boolean) as AssignmentCounts[];
  const size = rows.reduce((s, r) => s + r.class_size, 0);
  const done = rows.reduce((s, r) => s + r.done, 0);
  const confirmed = rows.reduce((s, r) => s + r.confirmed, 0);
  const pct = size ? Math.round((100 * done) / size) : 0;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
        <ClipboardCheck className="h-3.5 w-3.5 text-primary" />
        <span className="tabular-nums">{size ? `أنجزه ${done} من ${size}` : 'لا طلاب مسجّلين'}</span>
        {confirmed > 0 && <span className="text-success tabular-nums">· أكّدت {confirmed}</span>}
        {size > 0 && <span className="h-1.5 w-12 overflow-hidden rounded-full bg-muted" aria-hidden><span className="block h-full bg-success" style={{ width: `${pct}%` }} /></span>}
      </button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) onChanged(); }}>
        <DialogContent dir="rtl" className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{group.head.assignment_name}</DialogTitle>
            <DialogDescription>علّم من سلّم الواجب. الطالب يعلّمه من حسابه، وتأكيدك يظهر له ولولي أمره.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            {group.rows.map((r) => <RosterSection key={r.id} assignmentId={r.id} title={group.rows.length > 1 ? classLabel(r) : null} />)}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RosterSection({ assignmentId, title }: { assignmentId: string; title: string | null }) {
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { assignmentRoster(assignmentId).then(setRows).catch(() => setRows([])); }, [assignmentId]);

  async function toggle(r: RosterRow) {
    setBusy(r.student_user_id);
    const on = !r.confirmed_at;
    try {
      await confirmAssignment(assignmentId, r.student_user_id, on);
      const now = new Date().toISOString();
      setRows((rs) => rs?.map((x) => x.student_user_id === r.student_user_id ? { ...x, confirmed_at: on ? now : null, done_at: on ? (x.done_at ?? now) : null } : x) ?? rs);
    } catch (e) { toast.error(String((e as Error).message).slice(0, 140)); }
    finally { setBusy(null); }
  }

  return (
    <section>
      {title && <h4 className="mb-2 text-sm font-bold">{title}</h4>}
      {rows === null ? <div className="grid h-16 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        : rows.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />لا طلاب مسجّلين بهذا الصف على جسر التواصل بعد.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {rows.map((r) => (
              <li key={r.student_user_id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.student_name}</span>
                  <span className="text-xs text-muted-foreground">{r.confirmed_at ? 'مؤكَّد' : r.done_at ? 'علّمه الطالب كمُنجز' : 'لم يُعلَّم'}</span>
                </span>
                <button type="button" onClick={() => toggle(r)} disabled={busy === r.student_user_id} aria-pressed={!!r.confirmed_at}
                  className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold disabled:opacity-60',
                    r.confirmed_at ? 'border-success/40 bg-success/10 text-success' : 'border-border hover:border-success/40')}>
                  {busy === r.student_user_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : r.confirmed_at ? <BadgeCheck className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                  {r.confirmed_at ? 'مؤكَّد' : 'أكّد'}
                </button>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
