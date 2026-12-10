import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, BookImage, CalendarDays, Check, ChevronLeft, Copy, GraduationCap, ImagePlus, Images, KeyRound, Loader2, LogIn,
  Plus, School, Trash2, Upload, UserRound, Users, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { vl, type VlClass, type VlImage, type VlLesson } from '@/features/visualLibrary/api';

/**
 * /visual-library: «مكتبة الصور التعليمية». Pick a role first:
 *  - معلم: create classes (each gets a join code) → lessons (حصص) → upload the lesson's images (Cloudflare R2).
 *  - طالب: join a class by its code → see its lessons → view each lesson's images.
 * The public curated gallery stays at /visual-library/explore.
 * State lives in the URL: ?role=teacher|student&class=<id>&lesson=<id>.
 */

type Role = 'teacher' | 'student';
const ROLE_KEY = 'visualLibrary:role';
const field = 'w-full rounded-2xl border border-border bg-secondary px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50';
const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-2xl border border-border px-3 py-2 text-sm font-bold transition hover:border-primary/40';

const Hero: React.FC<{ crumbs: { label: string; to?: string }[]; title: string; text: string }> = ({ crumbs, title, text }) => (
  <section className="afaq-on-color relative mb-8 overflow-hidden rounded-[2.5rem] px-6 py-9 text-white sm:px-12 sm:py-12"
    style={{ background: 'linear-gradient(120deg, hsl(var(--chart-4)), hsl(var(--brand-from)))' }}>
    <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
      <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
    </span>
    <Images aria-hidden className="pointer-events-none absolute -bottom-10 -left-6 h-60 w-60 -rotate-12 text-white/15" />
    <div className="relative max-w-2xl">
      <nav aria-label="مسار الصفحة" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-white/80">
        {crumbs.map((c, i) => (
          <span key={i} className="contents">
            {i > 0 && <ChevronLeft className="h-3 w-3" aria-hidden />}
            {c.to ? <Link to={c.to} className="hover:text-white">{c.label}</Link> : <span className="text-white">{c.label}</span>}
          </span>
        ))}
      </nav>
      <h1 className="text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">{text}</p>
    </div>
  </section>
);

const Empty: React.FC<{ icon: React.ElementType; text: string; children?: React.ReactNode }> = ({ icon: Icon, text, children }) => (
  <div className="grid place-items-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center">
    <Icon className="h-10 w-10 text-muted-foreground" aria-hidden />
    <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    {children}
  </div>
);

/* ─────────────── lesson images ─────────────── */
const LessonImages: React.FC<{ lesson: VlLesson; teacher: boolean }> = ({ lesson, teacher }) => {
  const [images, setImages] = useState<VlImage[] | null>(null);
  const [uploads, setUploads] = useState<{ name: string; p: number }[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { setImages((await vl.images(lesson.id)).images); } catch (e) { toast.error((e as Error).message); setImages([]); }
  }, [lesson.id]);
  useEffect(() => { load(); }, [load]);

  const upload = async (files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return toast.error('اختر صوراً (PNG أو JPG أو WEBP)');
    setUploads(list.map((f) => ({ name: f.name, p: 0 })));
    let ok = 0;
    await Promise.all(list.map(async (f, i) => {
      try {
        await vl.upload(lesson.id, f, '', (p) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, p } : x))));
        ok++;
      } catch (e) { toast.error(`${f.name}: ${(e as Error).message}`); }
    }));
    setUploads([]);
    if (ok) toast.success(`انرفعت ${ok} ${ok === 1 ? 'صورة' : 'صور'}`);
    load();
  };

  const remove = async (id: string) => {
    if (!window.confirm('حذف الصورة نهائياً؟')) return;
    try { await vl.deleteImage(id); setImages((xs) => xs?.filter((x) => x.id !== id) ?? null); } catch (e) { toast.error((e as Error).message); }
  };

  const ready = images?.filter((i) => i.url) ?? [];

  return (
    <div className="space-y-4">
      {teacher && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
          className={cn('grid place-items-center gap-2 rounded-3xl border-2 border-dashed p-6 text-center transition', drag ? 'border-primary bg-primary/10' : 'border-border bg-card')}
        >
          <Upload className="h-8 w-8 text-primary" aria-hidden />
          <p className="text-sm font-bold text-foreground">اسحب صور الحصة لهون أو</p>
          <button type="button" onClick={() => input.current?.click()} className={btn}><ImagePlus className="h-4 w-4" /> اختر صوراً</button>
          <p className="text-xs text-muted-foreground">PNG وJPG وWEBP، حتى 15 ميجابايت للصورة. بتنحفظ على Cloudflare.</p>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
          {uploads.length > 0 && (
            <ul className="mt-2 w-full max-w-md space-y-1.5 text-start">
              {uploads.map((u) => (
                <li key={u.name} className="text-xs">
                  <span className="block truncate text-muted-foreground">{u.name}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-secondary"><span className="block h-full bg-primary transition-all" style={{ width: `${Math.round(u.p * 100)}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {images === null ? (
        <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : images.length === 0 ? (
        <Empty icon={BookImage} text={teacher ? 'لسا ما رفعت صور لهالحصة.' : 'المعلم لسا ما رفع صور لهالحصة.'} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img) => {
            const idx = ready.findIndex((r) => r.id === img.id);
            return (
              <li key={img.id} className="group relative overflow-hidden rounded-2xl border border-border bg-secondary">
                {img.url ? (
                  <button type="button" onClick={() => setOpen(idx)} className="block aspect-[4/3] w-full">
                    <img src={img.url} alt={img.caption || lesson.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  </button>
                ) : (
                  <div className="grid aspect-[4/3] place-items-center text-xs text-muted-foreground">الرفع ما اكتمل</div>
                )}
                {img.caption && <p className="truncate bg-card px-2 py-1.5 text-xs text-foreground">{img.caption}</p>}
                {teacher && (
                  <button type="button" onClick={() => remove(img.id)} aria-label="احذف الصورة"
                    className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-card/90 text-destructive opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-4xl border-border bg-card p-3">
          <DialogHeader className="sr-only"><DialogTitle>{lesson.title}</DialogTitle></DialogHeader>
          {open !== null && ready[open] && (
            <div className="space-y-3">
              <img src={ready[open].url!} alt={ready[open].caption || lesson.title} className="max-h-[75vh] w-full rounded-xl object-contain" />
              <div className="flex items-center justify-between gap-2">
                <button type="button" className={ghost} disabled={open === 0} onClick={() => setOpen((o) => (o ?? 1) - 1)}>السابقة</button>
                <span className="text-sm text-muted-foreground">{open + 1} / {ready.length}{ready[open].caption ? ` · ${ready[open].caption}` : ''}</span>
                <button type="button" className={ghost} disabled={open === ready.length - 1} onClick={() => setOpen((o) => (o ?? 0) + 1)}>التالية</button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ─────────────── class view (lessons) ─────────────── */
const ClassView: React.FC<{ cls: VlClass; teacher: boolean; lessonId: string | null; go: (p: Record<string, string | null>) => void }> = ({ cls, teacher, lessonId, go }) => {
  const [lessons, setLessons] = useState<VlLesson[] | null>(null);
  const [members, setMembers] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', date: new Date().toISOString().slice(0, 10) });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    vl.lessons(cls.id).then(setLessons).catch((e) => { toast.error(e.message); setLessons([]); });
    if (teacher) vl.members(cls.id).then(setMembers).catch(() => setMembers(null));
  }, [cls.id, teacher]);

  const lesson = lessons?.find((l) => l.id === lessonId) ?? null;

  const create = async () => {
    if (!form.title.trim()) return;
    setBusy(true);
    try {
      const l = await vl.createLesson(cls.id, form.title.trim(), form.description.trim(), form.date);
      setLessons((xs) => [l, ...(xs ?? [])]);
      setAdding(false);
      setForm({ title: '', description: '', date: new Date().toISOString().slice(0, 10) });
      go({ lesson: l.id });
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const removeLesson = async (l: VlLesson) => {
    if (!window.confirm(`حذف حصة «${l.title}» مع صورها؟`)) return;
    try { await vl.deleteLesson(l.id); setLessons((xs) => xs?.filter((x) => x.id !== l.id) ?? null); if (lessonId === l.id) go({ lesson: null }); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-bold text-muted-foreground">{[cls.grade, cls.subject].filter(Boolean).join(' · ') || 'صف'}</p>
          <h2 className="text-xl font-black text-card-foreground">{cls.name}</h2>
          {teacher && (
            <>
              <div className="mt-4 rounded-2xl bg-secondary p-3">
                <p className="text-xs font-bold text-muted-foreground">رمز الانضمام للطلاب</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-2xl font-black tracking-[0.3em] text-foreground" dir="ltr">{cls.join_code}</span>
                  <button type="button" className={ghost} onClick={() => { navigator.clipboard.writeText(cls.join_code); toast.success('انتسخ الرمز'); }} aria-label="انسخ الرمز"><Copy className="h-4 w-4" /></button>
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-4 w-4" /> {members ?? '…'} طالب منضم</p>
            </>
          )}
        </div>

        <div className="rounded-3xl border border-border bg-card p-3 shadow-sm">
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="font-black text-foreground">الحصص</p>
            {teacher && <button type="button" className="inline-flex items-center gap-1 text-sm font-bold text-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> حصة</button>}
          </div>
          {lessons === null ? <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" /> : lessons.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted-foreground">{teacher ? 'أنشئ أول حصة لترفع صورها.' : 'ما في حصص لسا.'}</p>
          ) : (
            <ul className="space-y-1">
              {lessons.map((l) => (
                <li key={l.id} className="group flex items-center gap-1">
                  <button type="button" onClick={() => go({ lesson: l.id })}
                    className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-2 text-start transition', l.id === lessonId ? 'bg-primary/10 text-primary' : 'hover:bg-secondary')}>
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{l.title}</span>
                      <span className="block text-[11px] text-muted-foreground">{new Date(l.lesson_date).toLocaleDateString('ar-JO', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    </span>
                  </button>
                  {teacher && <button type="button" onClick={() => removeLesson(l)} className="rounded-full p-1.5 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus:opacity-100" aria-label="احذف الحصة"><Trash2 className="h-3.5 w-3.5" /></button>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <section>
        {lesson ? (
          <div className="space-y-4">
            <div>
              <h3 className="text-2xl font-black text-foreground">{lesson.title}</h3>
              {lesson.description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{lesson.description}</p>}
            </div>
            <LessonImages key={lesson.id} lesson={lesson} teacher={teacher} />
          </div>
        ) : (
          <Empty icon={CalendarDays} text={lessons?.length ? 'اختر حصة من القائمة لتشوف صورها.' : teacher ? 'كل حصة إلها صورها. ابدأ بإنشاء حصة.' : 'لما المعلم يضيف حصص بتظهر هون.'}>
            {teacher && <button type="button" className={btn} onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> حصة جديدة</button>}
          </Empty>
        )}
      </section>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>حصة جديدة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <input className={field} placeholder="عنوان الحصة: مثلاً «الخلية النباتية»" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
            <textarea className={field} placeholder="وصف قصير (اختياري)" rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label className="block text-sm font-bold text-muted-foreground">تاريخ الحصة
              <input type="date" className={cn(field, 'mt-1')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
            <button type="button" className={cn(btn, 'w-full')} disabled={busy || !form.title.trim()} onClick={create}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} أنشئ الحصة</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ─────────────── teacher / student class lists ─────────────── */
const ClassList: React.FC<{ role: Role; uid: string; go: (p: Record<string, string | null>) => void; onClasses: (c: VlClass[]) => void }> = ({ role, uid, go, onClasses }) => {
  const [classes, setClasses] = useState<VlClass[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', grade: '', subject: '' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const xs = role === 'teacher' ? await vl.teachingClasses(uid) : await vl.joinedClasses(uid);
      setClasses(xs);
      onClasses(xs);
    } catch (e) { toast.error((e as Error).message); setClasses([]); }
  }, [role, uid, onClasses]);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setBusy(true);
    try { const c = await vl.createClass(form.name.trim(), form.grade.trim(), form.subject.trim()); setAdding(false); setForm({ name: '', grade: '', subject: '' }); await load(); go({ class: c.id }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const join = async () => {
    setBusy(true);
    try { const c = await vl.joinClass(code); toast.success(`انضميت لـ «${c.name}»`); setCode(''); await load(); go({ class: c.id }); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const removeClass = async (c: VlClass) => {
    if (role === 'teacher' && !window.confirm(`حذف الصف «${c.name}» بكل حصصه وصوره؟`)) return;
    try { if (role === 'teacher') await vl.deleteClass(c.id); else await vl.leaveClass(c.id, uid); load(); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      {role === 'student' && (
        <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-bold text-foreground">رمز الصف من معلمك
            <input className={cn(field, 'mt-1 font-mono text-lg tracking-[0.3em]')} dir="ltr" maxLength={6} placeholder="ABC234" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          </label>
          <button type="button" className={btn} disabled={busy || code.length !== 6} onClick={join}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} انضم</button>
        </div>
      )}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">{role === 'teacher' ? 'صفوفي' : 'صفوفي المنضم لها'}</h2>
        {role === 'teacher' && <button type="button" className={btn} onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> صف جديد</button>}
      </div>
      {classes === null ? <div className="grid h-32 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        : classes.length === 0 ? (
          <Empty icon={School} text={role === 'teacher' ? 'أنشئ صفّك الأول، وبيطلعلك رمز تعطيه لطلابك لينضموا.' : 'اطلب رمز الصف من معلمك واكتبه فوق.'} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((c, i) => (
              <li key={c.id} className="afaq-panel-in group relative" style={{ animationDelay: `${i * 50}ms` }}>
                <button type="button" onClick={() => go({ class: c.id })} className="flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-start shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                  <span className="afaq-on-color flex h-20 items-end p-4 text-white" style={{ background: `linear-gradient(125deg, hsl(var(${['--chart-4', '--brand-from', '--chart-5', '--brand-to', '--gold'][i % 5]})), hsl(var(--primary)))` }}>
                    <School className="h-6 w-6" />
                  </span>
                  <span className="p-4">
                    <span className="block text-lg font-black text-card-foreground">{c.name}</span>
                    <span className="block text-sm text-muted-foreground">{[c.grade, c.subject].filter(Boolean).join(' · ') || '—'}</span>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">افتح الصف <ArrowLeft className="h-4 w-4" /></span>
                  </span>
                </button>
                <button type="button" onClick={() => removeClass(c)} aria-label={role === 'teacher' ? 'احذف الصف' : 'غادر الصف'}
                  className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-card/90 text-destructive opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
                  {role === 'teacher' ? <Trash2 className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </button>
              </li>
            ))}
          </ul>
        )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>صف جديد</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <input className={field} placeholder="اسم الصف: مثلاً «العاشر أ – أحياء»" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            <div className="grid grid-cols-2 gap-3">
              <input className={field} placeholder="الصف (اختياري)" maxLength={40} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
              <input className={field} placeholder="المادة (اختياري)" maxLength={60} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
            <button type="button" className={cn(btn, 'w-full')} disabled={busy || !form.name.trim()} onClick={create}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} أنشئ الصف</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ─────────────── page ─────────────── */
const VisualLibraryHome: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const role = (params.get('role') as Role | null) ?? null;
  const classId = params.get('class');
  const lessonId = params.get('lesson');
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [classes, setClasses] = useState<VlClass[]>([]);

  useEffect(() => { vl.myUserId().then(setUid); }, []);
  // restore the last role once, on first visit (so the «مكتبة الصور» crumb can still go back to the role picker)
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (!params.get('role')) {
      const saved = localStorage.getItem(ROLE_KEY) as Role | null;
      if (saved === 'teacher' || saved === 'student') setParams({ role: saved }, { replace: true });
    }
  }, [params, setParams]);

  const go = useCallback((p: Record<string, string | null>) => {
    setParams((cur) => {
      const n = new URLSearchParams(cur);
      for (const [k, v] of Object.entries(p)) { if (v === null) n.delete(k); else n.set(k, v); }
      if ('class' in p) n.delete('lesson');
      if ('lesson' in p && p.lesson) n.set('lesson', p.lesson);
      return n;
    });
  }, [setParams]);
  const pickRole = (r: Role | null) => {
    if (r) localStorage.setItem(ROLE_KEY, r); else localStorage.removeItem(ROLE_KEY);
    setParams(r ? { role: r } : {});
  };

  const cls = classes.find((c) => c.id === classId) ?? null;
  const roleLabel = role === 'teacher' ? 'المعلم' : 'الطالب';
  const crumbs = [
    { label: 'الرئيسية', to: '/' },
    { label: 'مكتبة الصور التعليمية', to: role ? '/visual-library' : undefined },
    ...(role ? [{ label: roleLabel, to: cls ? `/visual-library?role=${role}` : undefined }] : []),
    ...(cls ? [{ label: cls.name }] : []),
  ];

  return (
    <PageShell>
      <SEO
        title="مكتبة الصور التعليمية: صور الحصص من معلمك | آفاق العلم"
        description="مكتبة الصور التعليمية في آفاق العلم: المعلم ينشئ صفوفاً وحصصاً ويرفع صور كل حصة، والطالب ينضم برمز الصف ويشاهد صور حصصه."
        canonicalUrl="/visual-library"
      />
      <Hero crumbs={crumbs} title={cls ? cls.name : 'مكتبة الصور التعليمية'}
        text={!role ? 'صور كل حصة بمكان واحد: المعلم بيرفعها، والطالب بيلاقيها مرتبة حسب صفّه وحصصه.' : role === 'teacher' ? 'أنشئ صفوفك وحصصك، وارفع صور كل حصة لطلابك.' : 'ادخل صفّك وشوف صور كل حصة.'} />

      {uid === undefined ? (
        <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !role ? (
        <div className="space-y-8">
          <h2 className="text-center text-2xl font-black">مين إنت؟</h2>
          <div className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2">
            {([
              { r: 'teacher' as const, icon: GraduationCap, title: 'أنا معلم', text: 'أنشئ صفوفاً وحصصاً، وارفع صور كل حصة، وأعطِ طلابك رمز الصف.', accent: ['--primary', '--brand-to'] },
              { r: 'student' as const, icon: UserRound, title: 'أنا طالب', text: 'انضم لصفّك برمز من معلمك، وشوف صور كل حصة مرتبة.', accent: ['--chart-4', '--brand-from'] },
            ]).map((o) => (
              <button key={o.r} type="button" onClick={() => pickRole(o.r)} className="group overflow-hidden rounded-[2rem] border border-border bg-card text-start shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <span className="afaq-on-color flex h-32 items-center justify-center text-white" style={{ background: `linear-gradient(125deg, hsl(var(${o.accent[0]})), hsl(var(${o.accent[1]})))` }}>
                  <o.icon className="h-14 w-14 transition-transform duration-500 group-hover:scale-110" />
                </span>
                <span className="block p-6">
                  <span className="block text-2xl font-black text-card-foreground">{o.title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{o.text}</span>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-black text-primary">يلا <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /></span>
                </span>
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            بدك صور علمية عامة؟ <Link to="/visual-library/explore" className="font-bold text-primary hover:underline">تصفّح المكتبة العامة</Link>
          </p>
        </div>
      ) : !uid ? (
        <Empty icon={LogIn} text="سجّل دخولك عشان تدخل صفوفك.">
          <Link to={`/auth?returnUrl=${encodeURIComponent(`/visual-library?role=${role}`)}`} className={btn}><LogIn className="h-4 w-4" /> تسجيل الدخول</Link>
        </Empty>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {cls && <button type="button" className={ghost} onClick={() => go({ class: null })}>‹ كل الصفوف</button>}
            <button type="button" className="ms-auto text-xs font-bold text-muted-foreground hover:text-foreground" onClick={() => pickRole(null)}>
              داخل كـ{roleLabel} · غيّر
            </button>
          </div>
          {/* the list stays mounted (hidden) so the class header has its data */}
          <div className={cn(cls && 'hidden')}>
            <ClassList role={role} uid={uid} go={go} onClasses={setClasses} />
          </div>
          {cls && <ClassView key={cls.id} cls={cls} teacher={role === 'teacher'} lessonId={lessonId} go={go} />}
        </div>
      )}
    </PageShell>
  );
};

export default VisualLibraryHome;
