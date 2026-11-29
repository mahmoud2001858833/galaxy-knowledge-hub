import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, Send, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { GRADES, SECTIONS } from '@/data/schoolsAndGrades';

interface Teacher { id: string; school_name: string; teacher_name: string; classes: { grade: string; section: string }[] }

/** teachers.grades_sections stores "${grade}${section}" (e.g. "العاشرأ"); split it back on the shared
 * lists so the assignment's grade/section match exactly what students and parents registered with. */
function parseClasses(raw: unknown): { grade: string; section: string }[] {
  const grades = [...GRADES].sort((a, b) => b.length - a.length);
  const out: { grade: string; section: string }[] = [];
  for (const s of Array.isArray(raw) ? raw : []) {
    const str = String(s).trim();
    const grade = grades.find((g) => str.startsWith(g) && SECTIONS.includes(str.slice(g.length).trim()));
    if (grade) out.push({ grade, section: str.slice(grade.length).trim() });
  }
  return out;
}

/** Posts the paper to the Communication Bridge as a class assignment (class_assignments), which the
 * class's students (/student/assignments) and parents (/parent/assignments) already see. */
export function SendToClass({ title, kind, questionCount, duration, ensureLink }: {
  title: string;
  kind: 'exam' | 'worksheet';
  questionCount: number;
  duration: number;
  /** returns the online exam link, publishing it first if needed */
  ensureLink: () => Promise<string>;
}) {
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState<Teacher | null | undefined>(undefined);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [due, setDue] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setTeacher(null); return; }
      const { data } = await supabase.from('teachers').select('id, school_name, teacher_name, grades_sections').eq('user_id', user.id).limit(1).maybeSingle();
      setTeacher(data ? { id: data.id, school_name: data.school_name, teacher_name: data.teacher_name, classes: parseClasses(data.grades_sections) } : null);
    })().catch(() => setTeacher(null));
  }, []);

  if (teacher === undefined) return <Loader2 className="mx-auto my-3 h-4 w-4 animate-spin text-muted-foreground" />;
  if (teacher === null) {
    return (
      <div className="rounded-2xl border border-border bg-muted/30 p-3 text-xs text-foreground">
        <p className="mb-2">عشان توصل الورقة لطلاب صفك وأهاليهم، لازم تكون مسجّل كمعلّم بجسر التواصل (المدرسة والصفوف والشعب).</p>
        <button type="button" onClick={() => navigate('/teacher-registration')} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-3 py-1.5 font-semibold text-primary-foreground">
          <UserPlus className="h-3.5 w-3.5" /> سجّل كمعلّم
        </button>
      </div>
    );
  }

  const key = (c: { grade: string; section: string }) => `${c.grade}|${c.section}`;
  const toggle = (k: string) => setPicked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  async function send() {
    const classes = teacher!.classes.filter((c) => picked.has(key(c)));
    if (!classes.length) { toast.message('اختر صفاً واحداً على الأقل'); return; }
    setSending(true);
    try {
      const link = await ensureLink();
      const label = kind === 'worksheet' ? 'ورقة عمل' : 'امتحان';
      const description = [
        note.trim(),
        `📝 ${label} من ${questionCount} سؤالاً${duration ? ` — الزمن ${duration} دقيقة` : ''}.`,
        due ? `⏰ آخر موعد للحل: ${due}` : '',
        `🔗 الحل أونلاين من هنا: ${link}`,
        `المعلم: ${teacher!.teacher_name}`,
      ].filter(Boolean).join('\n');
      const { error } = await supabase.from('class_assignments').insert(classes.map((c) => ({
        teacher_id: teacher!.id, assignment_name: `${label}: ${title}`.slice(0, 200), grade: c.grade, section: c.section,
        school_name: teacher!.school_name, description, image_url: null,
      })));
      if (error) throw new Error(error.message);
      setSentTo(classes.map((c) => `${c.grade} (${c.section})`));
      toast.success('وصلت للصف — بتظهر بواجبات الطلاب وأولياء الأمور');
    } catch (e) {
      toast.error(String((e as Error)?.message ?? e).slice(0, 140));
    } finally {
      setSending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3 text-xs text-foreground">
        <p className="font-semibold"><Check className="ml-1 inline h-3.5 w-3.5 text-primary" />أُرسلت إلى: {sentTo.join('، ')}</p>
        <p className="mt-1 text-muted-foreground">الطلاب يحلّونها من الرابط، وأولياء الأمور يشوفونها بصفحة الواجبات.</p>
        <button type="button" onClick={() => navigate('/teacher/assignments')} className="mt-2 font-semibold text-primary underline">واجباتي بجسر التواصل</button>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-2xl border border-border bg-muted/30 p-3 text-xs">
      <p className="text-muted-foreground">{teacher.school_name} — اختر الصفوف:</p>
      {teacher.classes.length === 0 && <p className="text-destructive">ما في صفوف مسجّلة بملفك بجسر التواصل.</p>}
      <div className="flex flex-wrap gap-1.5">
        {teacher.classes.map((c) => (
          <button
            key={key(c)}
            type="button"
            onClick={() => toggle(key(c))}
            className={cn('rounded-full border px-3 py-1', picked.has(key(c)) ? 'border-primary bg-primary/10 font-semibold text-primary' : 'border-border bg-background text-foreground')}
          >
            {c.grade} ({c.section})
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder="ملاحظة للطلاب وأولياء الأمور (اختياري)…"
        className="w-full resize-none rounded-xl border border-border bg-background p-2 text-xs text-foreground outline-none focus:border-primary/60"
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 text-muted-foreground">
          آخر موعد:
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="rounded-lg border border-border bg-background px-2 py-1 text-foreground" />
        </label>
        <button
          type="button"
          onClick={send}
          disabled={sending || !picked.size}
          className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-4 py-1.5 font-semibold text-primary-foreground disabled:opacity-50"
        >
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} أرسل للصف
        </button>
      </div>
    </div>
  );
}

export default SendToClass;
