import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check, ChevronDown, Copy, ExternalLink, FileDown, FileText, Globe, Loader2, Printer, Send, Settings2, Share2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import QuestionPreview from '@/components/exam-creator/QuestionPreview';
import { downloadExamPdf, openPrintWindow, type PdfMode } from '@/lib/examCreator/pdfExport';
import { downloadExamDocx, type WordMode } from '@/lib/examCreator/wordExport';
import { publishOnlineExam } from '@/lib/examCreator/api';
import { loadHistoryExam, updateHistory } from '@/lib/examCreator/history';
import { saveProfile } from '@/lib/examCreator/teacherProfile';
import type { GeneratedExam } from '@/lib/examCreator/types';
import type { PaperBook, PaperKind } from './examPaper';
import SendToClass from './SendToClass';

interface Props {
  kind: PaperKind;
  exam?: GeneratedExam;
  historyId: string | null;
  books: PaperBook[];
  topic: string;
}

/** A ready-to-print exam/worksheet from the chat, using the Exam Creator's own question editor,
 * official PDF/print layout and Word export; edits stay synced to «امتحاناتي» in the Exam Creator. */
export function ExamPaperCard({ kind, exam: given, historyId, books, topic }: Props) {
  const navigate = useNavigate();
  const [exam, setExam] = useState<GeneratedExam | null>(given ?? null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const [classOpen, setClassOpen] = useState(false);
  const syncTimer = useRef<number>();

  useEffect(() => {
    if (given || !historyId) return;
    loadHistoryExam(historyId).then((e) => e && setExam(e));
  }, [given, historyId]);

  useEffect(() => () => window.clearTimeout(syncTimer.current), []);

  if (!exam) return <div className="grid place-items-center rounded-3xl border border-border bg-card p-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  const update = (next: GeneratedExam) => {
    const numbered = { ...next, questions: next.questions.map((q, i) => ({ ...q, id: i + 1 })) };
    setExam(numbered);
    window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => void updateHistory(historyId, numbered), 1200);
  };
  const setMeta = (patch: Partial<GeneratedExam['meta']>) => update({ ...exam, meta: { ...exam.meta, ...patch } });
  const setHeader = (patch: Partial<NonNullable<GeneratedExam['meta']['header']>>) =>
    setMeta({ header: { ...exam.meta.header!, ...patch } });

  async function rememberTeacher() {
    const { data } = await supabase.auth.getSession();
    const m = exam!.meta;
    saveProfile(data.session?.user.id, { schoolName: m.schoolName, teacherName: m.teacherName, subject: m.subject, grade: m.grade, durationMinutes: m.durationMinutes, header: m.header! });
    toast.success('حُفظت بياناتك — بتنعبّى تلقائياً بكل امتحان جديد');
  }

  async function run(id: string, fn: () => Promise<unknown>) {
    setBusy(id);
    try { await fn(); } catch (e) { toast.error(String((e as Error)?.message ?? e).slice(0, 120)); } finally { setBusy(null); setProgress(''); }
  }

  const pdf = (mode: PdfMode) => run(`pdf-${mode}`, () => downloadExamPdf(exam, mode, (d, t) => setProgress(`صفحة ${d} من ${t}`)));
  const word = (mode: WordMode) => run(`word-${mode}`, () => downloadExamDocx(exam, mode));
  const print = (mode: PdfMode) => { if (!openPrintWindow(exam, mode)) toast.error('اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة'); };
  /** one online copy per paper: the chat link and the class assignment share it, so results land in one place */
  const ensureLink = async (forClass = false) => {
    if (link) return link;
    const r = await publishOnlineExam(exam, {
      durationMinutes: exam.meta.durationMinutes || 45, showResult: 'score', shuffleQuestions: true, shuffleOptions: true,
      requireClass: forClass, allowRetake: false, instructions: '',
    });
    await updateHistory(historyId, exam, r.id);
    setLink(r.link);
    return r.link;
  };
  const publish = () => run('online', () => ensureLink());
  const share = async () => {
    if (!link) return;
    const text = `${kind === 'worksheet' ? 'ورقة عمل' : 'امتحان'}: ${exam.title}\n${link}`;
    if (navigator.share) { try { await navigator.share({ title: exam.title, text, url: link }); return; } catch { /* cancelled */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };
  const openInCreator = () => navigate('/exam-creator', {
    state: { omniPreset: { bookIds: books.map((b) => b.id), subject: exam.meta.subject, grade: exam.meta.grade, request: `الموضوع: ${topic}` } },
  });

  const btn = 'inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50 disabled:opacity-50';
  const field = (label: string, value: string | number, onChange: (v: string) => void, type = 'text') => (
    <label className="block text-[11px] text-muted-foreground">
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary/60"
      />
    </label>
  );
  const h = exam.meta.header!;
  const single = books.length === 1 ? { bookId: books[0].id, title: books[0].title } : null;

  return (
    <div className="rounded-3xl border border-border bg-card p-4 shadow-sm" dir="rtl">
      <div className="mb-3 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow">
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-primary">{kind === 'worksheet' ? 'ورقة عمل' : 'امتحان'} · {exam.questions.length} سؤالاً · من منشئ الامتحانات</p>
          <input
            value={exam.title}
            onChange={(e) => update({ ...exam, title: e.target.value })}
            className="w-full rounded-lg border border-transparent bg-transparent text-base font-bold text-foreground outline-none hover:border-border focus:border-primary/60"
            aria-label="عنوان الورقة"
          />
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            المصدر: {books.map((b) => `${b.title}${b.pageStart ? ` (ص${b.pageStart}–${b.pageEnd})` : ''}`).join('، ')}
          </p>
        </div>
      </div>

      <button type="button" onClick={() => setSettingsOpen((o) => !o)} className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Settings2 className="h-3.5 w-3.5" /> بيانات الترويسة (المدرسة، المعلم، التاريخ…)
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', settingsOpen && 'rotate-180')} />
      </button>
      {settingsOpen && (
        <div className="mb-3 rounded-2xl border border-border bg-muted/30 p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {field('المدرسة', exam.meta.schoolName, (v) => setMeta({ schoolName: v }))}
            {field('المعلم', exam.meta.teacherName, (v) => setMeta({ teacherName: v }))}
            {field('المديرية', h.directorate, (v) => setHeader({ directorate: v }))}
            {field('المادة', exam.meta.subject, (v) => setMeta({ subject: v }))}
            {field('الصف', exam.meta.grade, (v) => setMeta({ grade: v }))}
            {field('الشعبة', h.section, (v) => setHeader({ section: v }))}
            {field('اسم الامتحان', h.examName, (v) => setHeader({ examName: v }))}
            {field('التاريخ', h.examDate, (v) => setHeader({ examDate: v }))}
            {field('الزمن (دقيقة)', exam.meta.durationMinutes, (v) => setMeta({ durationMinutes: Number(v) || 0 }), 'number')}
            {field('العلامة الكلية', h.totalMarks || '', (v) => setHeader({ totalMarks: Number(v) || 0 }), 'number')}
          </div>
          <button type="button" onClick={rememberTeacher} className={cn(btn, 'mt-2')}><Check className="h-3.5 w-3.5" /> احفظها كبياناتي الافتراضية</button>
        </div>
      )}

      <div className="mb-3 flex flex-wrap gap-1.5">
        <button type="button" className={btn} disabled={!!busy} onClick={() => pdf('student')}>{busy === 'pdf-student' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />} PDF الطالب</button>
        <button type="button" className={btn} disabled={!!busy} onClick={() => pdf('key')}>{busy === 'pdf-key' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />} نموذج الإجابة</button>
        <button type="button" className={btn} disabled={!!busy} onClick={() => word('student')}>{busy === 'word-student' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} Word</button>
        <button type="button" className={btn} disabled={!!busy} onClick={() => word('both')}>{busy === 'word-both' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} Word + الإجابة</button>
        <button type="button" className={btn} onClick={() => print('both')}><Printer className="h-3.5 w-3.5" /> طباعة بأعلى جودة</button>
        {kind === 'exam' && !link && (
          <button type="button" className={btn} disabled={!!busy} onClick={publish}>{busy === 'online' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />} رابط امتحان إلكتروني</button>
        )}
        <button type="button" className={cn(btn, classOpen && 'border-primary/50 text-primary')} onClick={() => setClassOpen((o) => !o)}><Send className="h-3.5 w-3.5" /> أرسل للصف (جسر التواصل)</button>
        <button type="button" className={cn(btn, 'text-primary')} onClick={openInCreator}><ExternalLink className="h-3.5 w-3.5" /> افتح بمنشئ الامتحانات</button>
        {progress && <span className="self-center text-xs text-muted-foreground">{progress}</span>}
      </div>

      {classOpen && (
        <div className="mb-3">
          <SendToClass title={exam.title} kind={kind} questionCount={exam.questions.length} duration={exam.meta.durationMinutes} ensureLink={() => ensureLink(true)} />
        </div>
      )}

      {link && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-2.5 text-xs">
          <Globe className="h-4 w-4 text-primary" />
          <span className="min-w-0 flex-1 truncate font-mono text-foreground" dir="ltr">{link}</span>
          <button type="button" className={btn} onClick={() => { void navigator.clipboard.writeText(link); toast.success('نُسخ الرابط'); }}><Copy className="h-3.5 w-3.5" /> نسخ</button>
          <button type="button" className={btn} onClick={share}><Share2 className="h-3.5 w-3.5" /> مشاركة</button>
        </div>
      )}

      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground">الأسئلة — عدّل أو احذف قبل الطباعة</p>
        <label className="inline-flex items-center gap-1.5 text-xs text-foreground">
          <input type="checkbox" checked={showAnswer} onChange={(e) => setShowAnswer(e.target.checked)} /> أظهر الإجابات
        </label>
      </div>
      <div className="max-h-[60vh] space-y-2 overflow-y-auto">
        {exam.questions.map((q, i) => (
          <QuestionPreview
            key={`${q.id}-${i}`}
            q={q}
            index={i}
            showAnswer={showAnswer}
            reference={single}
            onChange={(nq) => update({ ...exam, questions: exam.questions.map((x, j) => (j === i ? nq : x)) })}
            onDelete={() => update({ ...exam, questions: exam.questions.filter((_, j) => j !== i) })}
          />
        ))}
      </div>
    </div>
  );
}

export default ExamPaperCard;
