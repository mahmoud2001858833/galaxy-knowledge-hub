import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenCheck, CalendarClock, ExternalLink, ImagePlus, Link2, Loader2, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { assignmentCounts, assignmentStates, createAssignment, deleteAssignments, listAssignments } from './api';
import { EmptyState, Panel, SkeletonRows } from './BridgeLayout';
import { useConfirm } from './Confirm';
import { ParentStatusBadge, StudentDoneButton, TeacherProgress } from './HomeworkStatus';
import {
  ASSIGNMENT_KINDS, classKey, classLabel, daysUntil, dueText, dueTone, fmtDate, groupAssignments, kindLabel, splitLinks,
  TRACKED_KINDS, type Assignment, type AssignmentCounts, type AssignmentGroup, type AssignmentState, type BridgeRole, type ClassRef,
} from './model';
import type { BridgeAccount } from './useBridgeAccount';

type Filter = 'current' | 'past' | 'all';

export function AssignmentCard({ g, canDelete, onDelete, extra }: { g: AssignmentGroup; canDelete?: boolean; onDelete?: () => void; extra?: React.ReactNode }) {
  const a = g.head;
  return (
    <article className="group rounded-2xl border border-border bg-background p-4 transition-colors hover:border-primary/40">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">{kindLabel(a.kind)}</span>
        {g.classes.map((c) => <span key={classKey(c)} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">{classLabel(c)}</span>)}
        <span className={cn('ms-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', dueTone(a.due_date))}>
          <CalendarClock className="h-3 w-3" /> {dueText(a.due_date)}
        </span>
      </div>
      <h3 className="mt-2 font-bold leading-relaxed">{a.assignment_name}</h3>
      {a.description && (
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
          {splitLinks(a.description).map((p, i) => p.href
            ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2" dir="ltr">{p.href.length > 48 ? `${p.href.slice(0, 48)}…` : p.href}</a>
            : <span key={i}>{p.text}</span>)}
        </p>
      )}
      {a.image_url && (
        <a href={a.image_url} target="_blank" rel="noopener noreferrer" className="mt-3 block w-fit overflow-hidden rounded-xl border border-border">
          <img src={a.image_url} alt="" loading="lazy" className="max-h-56 object-contain" />
        </a>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{fmtDate(a.created_at)}{a.due_date ? ` · التسليم ${fmtDate(a.due_date)}` : ''}</span>
        {extra}
        {a.link_url && (
          <a href={a.link_url} target="_blank" rel="noopener noreferrer" className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
            <ExternalLink className="h-3.5 w-3.5" /> افتح الرابط
          </a>
        )}
        {canDelete && (
          <button type="button" onClick={onDelete} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-destructive opacity-70 hover:bg-destructive/10 hover:opacity-100', !a.link_url && 'ms-auto')}>
            <Trash2 className="h-3.5 w-3.5" /> حذف
          </button>
        )}
      </div>
    </article>
  );
}

function Composer({ account, defaultClass, onDone, onCancel }: { account: BridgeAccount; defaultClass: ClassRef | null; onDone: () => void; onCancel: () => void }) {
  const classes = account.teacher!.classes;
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<string>('homework');
  const [picked, setPicked] = useState<Set<string>>(new Set(defaultClass ? [classKey(defaultClass)] : classes.length === 1 ? [classKey(classes[0])] : []));
  const [due, setDue] = useState('');
  const [desc, setDesc] = useState('');
  const [link, setLink] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const toggle = (k: string) => setPicked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { toast.message('اكتب عنوان الواجب'); return; }
    const chosen = classes.filter((c) => picked.has(classKey(c)));
    if (!chosen.length) { toast.message('اختر صفاً واحداً على الأقل'); return; }
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) { toast.message('الرابط لازم يبدأ بـ https://'); return; }
    setBusy(true);
    try {
      await createAssignment(account, { title, kind, description: desc, due_date: due || null, link_url: link || null, image, classes: chosen });
      toast.success(chosen.length > 1 ? `نُشر لـ ${chosen.length} صفوف` : 'نُشر للصف');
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
        {ASSIGNMENT_KINDS.map((k) => (
          <button key={k.id} type="button" onClick={() => setKind(k.id)}
            className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', kind === k.id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground')}>
            {k.label}
          </button>
        ))}
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="العنوان، مثلاً: حل أسئلة الدرس الثالث ص 45" className={cn(input, 'text-base font-semibold')} />
      <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="التفاصيل والتعليمات للطلاب وأولياء الأمور…" className={cn(input, 'resize-y leading-relaxed')} />

      <div>
        <p className="mb-2 text-xs font-semibold text-muted-foreground">الصفوف</p>
        <div className="flex flex-wrap gap-1.5">
          {classes.map((c) => (
            <button key={classKey(c)} type="button" onClick={() => toggle(classKey(c))}
              className={cn('rounded-full border px-3 py-1.5 text-xs', picked.has(classKey(c)) ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/40')}>
              {classLabel(c)}
            </button>
          ))}
          {classes.length > 1 && (
            <button type="button" onClick={() => setPicked(picked.size === classes.length ? new Set() : new Set(classes.map(classKey)))} className="px-2 text-xs font-semibold text-primary">
              {picked.size === classes.length ? 'إلغاء الكل' : 'كل صفوفي'}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-muted-foreground">
          آخر موعد للتسليم
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={cn(input, 'mt-1.5')} />
        </label>
        <label className="block text-xs font-semibold text-muted-foreground">
          رابط (امتحان إلكتروني، فيديو، ملف)
          <div className="relative mt-1.5">
            <Link2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={link} onChange={(e) => setLink(e.target.value)} dir="ltr" placeholder="https://" className={cn(input, 'pr-9 text-left')} />
          </div>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
        {preview ? (
          <div className="relative">
            <img src={preview} alt="" className="h-16 w-16 rounded-xl border border-border object-cover" />
            <button type="button" onClick={() => setImage(null)} className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-foreground text-background" aria-label="إزالة الصورة"><X className="h-3.5 w-3.5" /></button>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <ImagePlus className="h-4 w-4" /> أرفق صورة
          </button>
        )}
        <div className="ms-auto flex gap-2">
          <button type="button" onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">إلغاء</button>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2 text-sm font-bold text-primary-foreground shadow disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} انشر
          </button>
        </div>
      </div>
    </form>
  );
}

export function AssignmentsBoard({ role, account, activeClass }: { role: BridgeRole; account: BridgeAccount; activeClass: ClassRef | null }) {
  const [rows, setRows] = useState<Assignment[] | null>(null);
  const [filter, setFilter] = useState<Filter>('current');
  const [composing, setComposing] = useState(() => role === 'teacher' && new URLSearchParams(window.location.search).has('new'));
  const isTeacher = role === 'teacher';
  const confirm = useConfirm();

  const [states, setStates] = useState<Map<string, AssignmentState>>(new Map());
  const [counts, setCounts] = useState<Map<string, AssignmentCounts>>(new Map());
  // whose homework: the student themself, or the child a parent is looking at
  const studentId = role === 'student' ? account.userId : role === 'parent' ? account.child?.student_user_id ?? null : null;

  const load = () => listAssignments(role, account).then(setRows).catch((e) => { toast.error(String(e.message)); setRows([]); });
  useEffect(() => { void load(); }, [role, account]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadStatus = () => {
    const ids = (rows ?? []).filter((r) => TRACKED_KINDS.has(r.kind)).map((r) => r.id);
    if (isTeacher) assignmentCounts(ids).then(setCounts).catch(() => {});
    else if (studentId) assignmentStates(studentId, ids).then(setStates).catch(() => {});
  };
  useEffect(loadStatus, [rows, studentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const statusFor = (g: AssignmentGroup) => {
    if (!TRACKED_KINDS.has(g.head.kind)) return null;
    if (isTeacher) return <TeacherProgress group={g} counts={counts} onChanged={loadStatus} />;
    const id = g.head.id;
    if (role === 'student') return <StudentDoneButton assignmentId={id} studentId={account.userId} state={states.get(id)}
      onChange={(st) => setStates((m) => { const n = new Map(m); if (st) n.set(id, st); else n.delete(id); return n; })} />;
    return <ParentStatusBadge state={states.get(id)} due={g.head.due_date} />;
  };

  const groups = useMemo(() => {
    let gs = groupAssignments(rows ?? []);
    if (activeClass) gs = gs.filter((g) => g.classes.some((c) => classKey(c) === classKey(activeClass)));
    const n = (g: AssignmentGroup) => daysUntil(g.head.due_date);
    if (filter === 'current') gs = gs.filter((g) => { const d = n(g); return d === null || d >= 0; });
    if (filter === 'past') gs = gs.filter((g) => { const d = n(g); return d !== null && d < 0; });
    // upcoming deadlines first, then undated newest first
    return gs.sort((x, y) => {
      const a = n(x), b = n(y);
      if (filter !== 'past' && a !== null && b !== null) return a - b;
      if (a === null && b !== null) return 1;
      if (b === null && a !== null) return -1;
      return y.head.created_at.localeCompare(x.head.created_at);
    });
  }, [rows, filter, activeClass]);

  async function remove(g: AssignmentGroup) {
    if (!(await confirm({ title: `حذف «${g.head.assignment_name}»؟`, text: g.rows.length > 1 ? `بينحذف من ${g.rows.length} صفوف، ومعه حالة التسليم لكل طالب.` : 'بينحذف من صفحات الطلاب وأولياء الأمور.' }))) return;
    try { await deleteAssignments(g.rows.map((r) => r.id)); setRows((rs) => rs?.filter((r) => !g.rows.includes(r)) ?? rs); toast.success('حُذف'); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  return (
    <div className="space-y-5">
      {isTeacher && (
        composing ? (
          <Panel title="منشور جديد للصف">
            <Composer account={account} defaultClass={activeClass} onCancel={() => setComposing(false)} onDone={() => { setComposing(false); void load(); }} />
          </Panel>
        ) : (
          <button type="button" onClick={() => setComposing(true)}
            className="flex w-full items-center gap-3 rounded-3xl border border-dashed border-primary/40 bg-primary/5 p-4 text-right transition-colors hover:bg-primary/10">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><Plus className="h-5 w-5" /></span>
            <span><span className="block font-bold">واجب أو إعلان جديد</span><span className="text-sm text-muted-foreground">يصل للطلاب وأولياء أمورهم في الصفوف اللي بتختارها</span></span>
          </button>
        )
      )}

      <Panel
        title={isTeacher ? 'منشوراتي' : 'الواجبات'}
        action={(
          <div className="flex rounded-full border border-border bg-background p-0.5 text-xs">
            {([['current', 'الحالية'], ['past', 'المنتهية'], ['all', 'الكل']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setFilter(id)}
                className={cn('rounded-full px-3 py-1 font-semibold', filter === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {label}
              </button>
            ))}
          </div>
        )}
      >
        {rows === null ? <SkeletonRows /> : groups.length === 0 ? (
          <EmptyState icon={BookOpenCheck}
            title={filter === 'past' ? 'ما في واجبات منتهية' : 'ما في واجبات حالياً'}
            text={isTeacher ? 'انشر أول واجب أو إعلان لصفوفك من الزر بالأعلى.' : 'أول ما ينشر المعلم واجباً بيظهر هون مع موعد التسليم.'} />
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {groups.map((g) => <AssignmentCard key={g.key} g={g} canDelete={isTeacher} onDelete={() => remove(g)} extra={statusFor(g)} />)}
          </div>
        )}
      </Panel>
    </div>
  );
}
