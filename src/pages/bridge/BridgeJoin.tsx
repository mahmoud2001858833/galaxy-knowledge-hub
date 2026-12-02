import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, GraduationCap, Link2, Loader2, Plus, Trash2, UserRound, Users, X, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { GRADES, SECTIONS } from '@/data/schoolsAndGrades';
import { unlink } from '@/components/bridge/api';
import { ConfirmProvider, useConfirm } from '@/components/bridge/Confirm';
import { RedeemCodeForm } from '@/components/bridge/ParentLink';
import { SchoolPicker } from '@/components/bridge/SchoolPicker';
import { classKey, classLabel, classString, parseClass, ROLE_HOME, ROLE_JOIN, ROLE_LABEL, type BridgeRole, type ClassRef } from '@/components/bridge/model';
import { useBridgeAccount, type BridgeAccount } from '@/components/bridge/useBridgeAccount';

const SUBJECTS = ['الرياضيات', 'العلوم', 'الفيزياء', 'الكيمياء', 'الأحياء', 'علوم الأرض', 'اللغة العربية', 'اللغة الإنجليزية', 'التربية الإسلامية',
  'الدراسات الاجتماعية', 'التاريخ', 'الجغرافيا', 'الحاسوب', 'التربية الفنية', 'التربية الرياضية', 'التربية المهنية', 'معلم صف'];

const ROLES: { id: BridgeRole; icon: LucideIcon; blurb: string }[] = [
  { id: 'teacher', icon: GraduationCap, blurb: 'انشر الواجبات والملاحظات وتواصل مع صفوفك' },
  { id: 'parent', icon: Users, blurb: 'اربط حساب ابنك برمزه وتابع أسبوعه' },
  { id: 'student', icon: UserRound, blurb: 'واجباتك ومواعيدها ودردشة صفك' },
];

const field = 'mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary/60';

function Label({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold">
      {text}{hint && <span className="font-normal text-muted-foreground"> · {hint}</span>}
      {children}
    </label>
  );
}

function ClassPicker({ grade, section, onGrade, onSection }: { grade: string; section: string; onGrade: (v: string) => void; onSection: (v: string) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Label text="الصف">
        <select value={grade} onChange={(e) => onGrade(e.target.value)} className={field}>
          <option value="">اختر الصف</option>
          {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </Label>
      <div className="text-sm font-semibold">
        الشعبة
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button key={s} type="button" onClick={() => onSection(s)}
              className={cn('h-10 min-w-10 rounded-xl border px-3 text-sm font-bold', section === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/40')}>
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ParentJoin({ account, reload }: { account: BridgeAccount; reload: () => Promise<void> }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const existing = account.parent;
  const [name, setName] = useState(existing?.parent_name ?? '');
  const [saving, setSaving] = useState(false);

  async function saveName() {
    if (!name.trim()) { toast.message('اكتب اسمك'); return; }
    setSaving(true);
    const { error } = await supabase.from('parents').update({ parent_name: name.trim() }).eq('user_id', account.userId);
    setSaving(false);
    if (error) toast.error(error.message); else { toast.success('حُفظ الاسم'); void reload(); }
  }

  async function remove(id: string, childName: string) {
    if (!(await confirm({ title: `إلغاء ربط ${childName}؟`, text: 'لن تصلك واجباته وملاحظاته وتقاريره. يمكنك الربط من جديد برمز جديد من حسابه.', confirm: 'إلغاء الربط' }))) return;
    try { await unlink(account.userId, id); toast.success('أُلغي الربط'); void reload(); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <Label text="اسم ولي الأمر" hint="يظهر للمعلمين في الرسائل">
          <input value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
        </Label>
        {existing && (
          <div className="flex justify-end">
            <button type="button" onClick={saveName} disabled={saving || name.trim() === existing.parent_name}
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2 text-sm font-semibold hover:border-primary/40 disabled:opacity-50">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} احفظ الاسم
            </button>
          </div>
        )}
      </section>

      {account.children.length > 0 && (
        <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
          <h2 className="mb-3 font-bold">أبنائي</h2>
          <ul className="space-y-2">
            {account.children.map((c) => (
              <li key={c.student_user_id} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-accent-foreground"><UserRound className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{c.grade ? `${c.grade} (${c.section}) · ${c.school_name}` : 'لم يسجّل صفه بعد'}</span>
                </span>
                <Link to={`/parent-dashboard?child=${c.student_user_id}`} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary/40">افتح</Link>
                <button type="button" onClick={() => remove(c.student_user_id, c.name)} className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`إلغاء ربط ${c.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <h2 className="mb-1 flex items-center gap-2 font-bold"><Link2 className="h-4 w-4 text-primary" />{account.children.length ? 'أضف ابناً آخر' : 'اربط حساب ابنك'}</h2>
        <p className="mb-4 text-sm text-muted-foreground">لكل ابن رمز من حسابه. بعد الربط تتابع أسبوعه وواجباته وملاحظات معلميه وتراسلهم.</p>
        <div className="mx-auto max-w-sm">
          <RedeemCodeForm parentName={existing ? undefined : name}
            onLinked={async (res) => { await reload(); navigate(`/parent-dashboard?child=${res.student_user_id}`); }} />
        </div>
      </section>
    </div>
  );
}

export default function BridgeJoin({ role }: { role: BridgeRole }) {
  const navigate = useNavigate();
  const { account, reload } = useBridgeAccount();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [section, setSection] = useState('');
  const [classes, setClasses] = useState<ClassRef[]>([]);
  const [homeroom, setHomeroom] = useState('');
  const [draftGrade, setDraftGrade] = useState('');
  const [draftSection, setDraftSection] = useState('');

  const existing = account ? account[role] : null;

  useEffect(() => {
    if (!account) return;
    if (role === 'teacher' && account.teacher) {
      const t = account.teacher;
      setName(t.teacher_name); setSchool(t.school_name); setSubject(t.subject_taught); setClasses(t.classes);
      const h = parseClass(t.homeroom_class);
      setHomeroom(h ? classKey(h) : '');
    } else if (role === 'student' && account.student) {
      const s = account.student;
      setName(s.student_name); setSchool(s.school_name); setGrade(s.grade); setSection(s.section);
    }
  }, [account, role]);

  if (account === undefined) return <PageShell><div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div></PageShell>;
  if (account === null) return <Navigate to="/auth" replace />;

  const addClass = () => {
    if (!draftGrade || !draftSection) { toast.message('اختر الصف والشعبة'); return; }
    const c = { grade: draftGrade, section: draftSection };
    if (classes.some((x) => classKey(x) === classKey(c))) { toast.message('الصف مضاف'); return; }
    setClasses((cs) => [...cs, c]); setDraftSection('');
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !school.trim()) { toast.message('اكتب الاسم والمدرسة'); return; }
    setBusy(true);
    try {
      const uid = account!.userId;
      if (role === 'teacher') {
        if (!subject.trim()) throw new Error('اكتب المادة اللي بتدرّسها');
        if (!classes.length) throw new Error('أضف صفاً واحداً على الأقل');
        const h = classes.find((c) => classKey(c) === homeroom);
        const row = { teacher_name: name.trim(), school_name: school.trim(), subject_taught: subject.trim(), grades_sections: classes.map(classString), homeroom_class: h ? classString(h) : '' };
        const { error } = existing
          ? await supabase.from('teachers').update(row).eq('user_id', uid)
          : await supabase.from('teachers').insert({ ...row, user_id: uid });
        if (error) throw new Error(error.message);
      } else {
        if (!grade || !section) throw new Error('اختر الصف والشعبة');
        const { error } = await supabase.from('students').upsert(
          { user_id: uid, student_name: name.trim(), school_name: school.trim(), grade, section, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' },
        );
        if (error) throw new Error(error.message);
      }
      await reload();
      toast.success(existing ? 'حُفظت التعديلات' : 'أهلاً بك بجسر التواصل');
      navigate(ROLE_HOME[role]);
    } catch (err) {
      toast.error(String((err as Error).message).slice(0, 160));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell className="max-w-3xl">
      <PageHeader
        title={existing ? 'بياناتي بجسر التواصل' : 'انضم لجسر التواصل'}
        description={role === 'parent'
          ? 'ولي الأمر يرتبط بحساب ابنه برمز من 6 أرقام يولّده الابن من حسابه، فلا يرى أحد إلا ابنه.'
          : existing ? 'عدّل بياناتك وصفوفك، وبتنعكس فوراً على الواجبات والدردشة.' : 'سجّل مرة وحدة بالمدرسة والصف والشعبة الصحيحة، عشان توصلك الواجبات والملاحظات ودردشة صفك.'}
        icon={Users}
        crumbs={[{ label: 'الرئيسية', to: '/' }, { label: 'المجتمع المدرسي', to: '/school' }, { label: 'جسر التواصل', to: '/communication-bridge' }, { label: existing ? 'بياناتي' : 'التسجيل' }]}
      />

      <div className="mb-6 grid gap-2 sm:grid-cols-3" role="tablist" aria-label="نوع الحساب">
        {ROLES.map(({ id, icon: Icon, blurb }) => {
          const has = !!account[id];
          return (
            <Link key={id} to={ROLE_JOIN[id]} replace
              className={cn('flex items-start gap-3 rounded-2xl border p-3.5 transition-colors',
                id === role ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-border bg-card hover:border-primary/40')}>
              <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', id === role ? 'bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground' : 'bg-accent text-accent-foreground')}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-bold">{ROLE_LABEL[id]}{has && <Check className="h-3.5 w-3.5 text-success" />}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{blurb}</span>
              </span>
            </Link>
          );
        })}
      </div>

      {role === 'parent' ? <ConfirmProvider><ParentJoin account={account} reload={reload} /></ConfirmProvider> : (
      <form onSubmit={save} className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text={role === 'teacher' ? 'اسم المعلم' : 'اسم الطالب'} hint={role === 'student' ? 'كما يعرفه معلمك' : undefined}>
            <input value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
          </Label>
          <div className="text-sm font-semibold">
            المدرسة<span className="font-normal text-muted-foreground"> · نفس الاسم عند المعلم وطلابه</span>
            <SchoolPicker value={school} onChange={setSchool} />
          </div>
        </div>

        {role === 'teacher' && (
          <>
            <Label text="المادة">
              <input list="bridge-subjects" value={subject} onChange={(e) => setSubject(e.target.value)} className={field} placeholder="مثلاً: العلوم" />
              <datalist id="bridge-subjects">{SUBJECTS.map((s) => <option key={s} value={s} />)}</datalist>
            </Label>

            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="mb-3 text-sm font-bold">الصفوف والشعب اللي بتدرّسها</p>
              <ClassPicker grade={draftGrade} section={draftSection} onGrade={setDraftGrade} onSection={setDraftSection} />
              <button type="button" onClick={addClass} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10">
                <Plus className="h-4 w-4" /> أضف الصف
              </button>
              {classes.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {classes.map((c) => (
                    <span key={classKey(c)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                      {classLabel(c)}
                      <button type="button" onClick={() => setClasses((cs) => cs.filter((x) => classKey(x) !== classKey(c)))} aria-label={`إزالة ${classLabel(c)}`} className="rounded-full p-0.5 hover:bg-primary-foreground/20"><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {classes.length > 0 && (
              <Label text="مربّي صف" hint="اختياري">
                <select value={homeroom} onChange={(e) => setHomeroom(e.target.value)} className={field}>
                  <option value="">لست مربّي صف</option>
                  {classes.map((c) => <option key={classKey(c)} value={classKey(c)}>{classLabel(c)}</option>)}
                </select>
              </Label>
            )}
          </>
        )}

        {role !== 'teacher' && <ClassPicker grade={grade} section={section} onGrade={setGrade} onSection={setSection} />}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">بياناتك بتظهر بس لأعضاء صفك ومعلميه.</p>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-md disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}{existing ? 'احفظ التعديلات' : 'سجّل وادخل'}
          </button>
        </div>
      </form>
      )}
    </PageShell>
  );
}
