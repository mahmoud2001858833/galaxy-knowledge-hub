import { useEffect, useMemo, useState } from 'react';
import { Loader2, NotebookPen, Plus, Trash2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createNote, deleteNote, listNotes, listRoster } from './api';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { useConfirm } from './Confirm';
import {
  classKey, classLabel, classString, fmtDate, NOTE_KINDS, noteKind, parseClass, type BridgeRole, type ClassRef, type Note, type StudentRow,
} from './model';
import type { BridgeAccount } from './useBridgeAccount';

export function NoteCard({ n, showStudent, onDelete }: { n: Note; showStudent?: boolean; onDelete?: () => void }) {
  const k = noteKind(n.kind);
  const cls = parseClass(n.class_section);
  return (
    <article className="rounded-2xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-bold', k.tone)}>{k.label}</span>
        {showStudent && <span className="inline-flex items-center gap-1 text-sm font-bold"><UserRound className="h-3.5 w-3.5 text-muted-foreground" />{n.student_name}</span>}
        {showStudent && cls && <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">{classLabel(cls)}</span>}
        <span className="ms-auto text-xs text-muted-foreground">{fmtDate(n.created_at)}</span>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{n.description}</p>
      <div className="mt-2 flex items-center text-xs text-muted-foreground">
        <span>أ. {n.teacher_name}</span>
        {onDelete && (
          <button type="button" onClick={onDelete} className="ms-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-destructive opacity-70 hover:bg-destructive/10 hover:opacity-100">
            <Trash2 className="h-3.5 w-3.5" /> حذف
          </button>
        )}
      </div>
    </article>
  );
}

function Composer({ account, roster, defaultClass, onDone, onCancel }: {
  account: BridgeAccount; roster: StudentRow[]; defaultClass: ClassRef | null; onDone: () => void; onCancel: () => void;
}) {
  const classes = account.teacher!.classes;
  const [cls, setCls] = useState<string>(defaultClass ? classKey(defaultClass) : classes[0] ? classKey(classes[0]) : '');
  const [studentId, setStudentId] = useState('');
  const [kind, setKind] = useState('general');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const chosen = classes.find((c) => classKey(c) === cls) ?? null;
  const inClass = roster.filter((s) => chosen && classString(s) === classString(chosen));
  const student = inClass.find((s) => s.user_id === studentId) ?? null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!chosen || !student) { toast.message('اختر الطالب'); return; }
    if (!desc.trim()) { toast.message('اكتب الملاحظة'); return; }
    setBusy(true);
    try {
      await createNote(account, { cls: chosen, student_name: student.student_name, student_user_id: student.user_id, parent_name: '', kind, description: desc });
      toast.success('وصلت للطالب ولأولياء أمره المرتبطين');
      onDone();
    } catch (err) {
      toast.error(String((err as Error).message).slice(0, 140));
    } finally {
      setBusy(false);
    }
  }

  const input = 'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary/60';
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {NOTE_KINDS.map((k) => (
          <button key={k.id} type="button" onClick={() => setKind(k.id)}
            className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', kind === k.id ? k.tone : 'border-border text-muted-foreground hover:text-foreground')}>
            {k.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="text-xs font-semibold text-muted-foreground">
          الصف
          <Select value={cls} onValueChange={(v) => { setCls(v); setStudentId(''); }}>
            <SelectTrigger className="mt-1.5 rounded-xl" aria-label="الصف"><SelectValue /></SelectTrigger>
            <SelectContent dir="rtl">{classes.map((c) => <SelectItem key={classKey(c)} value={classKey(c)}>{classLabel(c)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="text-xs font-semibold text-muted-foreground">
          الطالب
          <Select value={studentId} onValueChange={setStudentId} disabled={!inClass.length}>
            <SelectTrigger className="mt-1.5 rounded-xl" aria-label="الطالب"><SelectValue placeholder={inClass.length ? 'اختر الطالب' : 'لا طلاب مسجّلين'} /></SelectTrigger>
            <SelectContent dir="rtl">{inClass.map((s) => <SelectItem key={s.user_id} value={s.user_id}>{s.student_name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {inClass.length
          ? `مسجّل بهذا الصف ${inClass.length} ${inClass.length === 1 ? 'طالب' : 'طلاب'}. الملاحظة تصل للطالب على حسابه، ولكل ولي أمر ربطه الطالب برمزه.`
          : 'لم يسجّل أي طالب من هذا الصف في جسر التواصل بعد. اطلب منهم التسجيل بصفهم وشعبتهم.'}
      </p>
      <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="الملاحظة أو التوجيه…" className={cn(input, 'resize-y leading-relaxed')} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">إلغاء</button>
        <button type="submit" disabled={busy || !student} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2 text-sm font-bold text-primary-foreground shadow disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} أرسل الملاحظة
        </button>
      </div>
    </form>
  );
}

export function NotesBoard({ role, account, activeClass }: { role: BridgeRole; account: BridgeAccount; activeClass: ClassRef | null }) {
  const [rows, setRows] = useState<Note[] | null>(null);
  const [roster, setRoster] = useState<StudentRow[]>([]);
  const [kind, setKind] = useState<string>('all');
  const [composing, setComposing] = useState(() => role === 'teacher' && new URLSearchParams(window.location.search).has('new'));
  const isTeacher = role === 'teacher';
  const confirm = useConfirm();

  const load = () => listNotes(role, account).then(setRows).catch((e) => { toast.error(String(e.message)); setRows([]); });
  useEffect(() => {
    void load();
    if (isTeacher) listRoster(account).then(setRoster).catch(() => setRoster([]));
  }, [role, account]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => (rows ?? []).filter((n) =>
    (kind === 'all' || n.kind === kind) && (!activeClass || n.class_section === classString(activeClass))), [rows, kind, activeClass]);

  async function remove(n: Note) {
    if (!(await confirm({ title: 'حذف الملاحظة؟', text: 'بتنحذف من صفحة الطالب وولي أمره.' }))) return;
    try { await deleteNote(n.id); setRows((rs) => rs?.filter((r) => r.id !== n.id) ?? rs); toast.success('حُذفت'); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  return (
    <div className="space-y-5">
      {isTeacher && (
        composing ? (
          <Panel title="ملاحظة جديدة">
            <Composer account={account} roster={roster} defaultClass={activeClass} onCancel={() => setComposing(false)} onDone={() => { setComposing(false); void load(); }} />
          </Panel>
        ) : (
          <button type="button" onClick={() => setComposing(true)}
            className="flex w-full items-center gap-3 rounded-3xl border border-dashed border-primary/40 bg-primary/5 p-4 text-right transition-colors hover:bg-primary/10">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><Plus className="h-5 w-5" /></span>
            <span><span className="block font-bold">ملاحظة لطالب</span><span className="text-sm text-muted-foreground">إشادة أو توجيه أو تنبيه، تصل للطالب وولي أمره</span></span>
          </button>
        )
      )}

      <Panel
        title={isTeacher ? 'ملاحظاتي' : role === 'parent' ? `ملاحظات المعلمين عن ${account.child?.name ?? ''}` : 'ملاحظات المعلمين لك'}
        action={(
          <div className="flex rounded-full border border-border bg-background p-0.5 text-xs">
            {[{ id: 'all', label: 'الكل' }, ...NOTE_KINDS].map((k) => (
              <button key={k.id} type="button" onClick={() => setKind(k.id)}
                className={cn('rounded-full px-3 py-1 font-semibold', kind === k.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {k.label}
              </button>
            ))}
          </div>
        )}
      >
        {rows === null ? <SkeletonRows /> : shown.length === 0 ? (
          <EmptyState icon={NotebookPen} title="ما في ملاحظات"
            text={isTeacher ? 'اكتب أول ملاحظة لطالب من الزر بالأعلى.' : 'ملاحظات المعلمين وتوجيهاتهم بتظهر هون.'} />
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {shown.map((n) => <NoteCard key={n.id} n={n} showStudent={isTeacher} onDelete={isTeacher ? () => remove(n) : undefined} />)}
          </div>
        )}
      </Panel>
    </div>
  );
}
