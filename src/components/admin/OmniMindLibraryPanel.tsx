import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AlertTriangle, BookMarked, BookOpen, CheckCircle2, ExternalLink, FileText, HardDrive, Library, Loader2, RefreshCw, Search, X,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { callOmniMind } from '@/components/omniMind/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Every book «ذكاء آفاق العلم» can read (reference_books: the pages its answers, quizzes, cards and
 * exam papers are grounded in) plus the exam-library files, grouped by grade then subject. */

type Source = 'reference' | 'exam';
type Status = 'ready' | 'processing' | 'uploading' | 'failed' | 'published' | 'hidden';

interface BookRow {
  id: string;
  source: Source;
  title: string;
  fileName: string;
  mime: string;
  size: number;
  pages: number | null;
  processedPages: number | null;
  chars: number | null;
  status: Status;
  method: string | null;
  error: string | null;
  createdAt: string;
  grade: string;
  subject: string;
  semester: string | null;
  uploader: string;
}

interface LibraryResponse {
  books?: Record<string, unknown>[];
  files?: Record<string, unknown>[];
  names?: Record<string, string>;
  error?: string;
}

const db = supabase as unknown as SupabaseClient;

const GRADE_ORDER: Record<string, number> = { 'التاسع': 9, 'العاشر': 10, 'الحادي عشر': 11, 'الثاني عشر': 12 };
const NO_GRADE = 'بدون صف';
const NO_SUBJECT = 'بدون مادة';
const normGrade = (g: unknown) => String(g ?? '').replace(/^الصف\s+/, '').trim() || NO_GRADE;
const gradeLabel = (g: string) => (g === NO_GRADE ? g : `الصف ${g}`);
const gradeRank = (g: string) => GRADE_ORDER[g] ?? (g === NO_GRADE ? 99 : 50);

const STATUS_META: Record<Status, { label: string; cls: string }> = {
  ready: { label: 'جاهز للعقل', cls: 'bg-success/10 text-success border-success/30' },
  published: { label: 'منشور', cls: 'bg-success/10 text-success border-success/30' },
  processing: { label: 'قيد المعالجة', cls: 'bg-warning/10 text-warning border-warning/30' },
  uploading: { label: 'لم يكتمل الرفع', cls: 'bg-warning/10 text-warning border-warning/30' },
  failed: { label: 'فشلت المعالجة', cls: 'bg-destructive/10 text-destructive border-destructive/30' },
  hidden: { label: 'غير منشور', cls: 'bg-muted text-muted-foreground border-border' },
};

const METHOD_LABEL: Record<string, string> = { text_layer: 'نص PDF', docx: 'Word', ocr: 'OCR', mixed: 'نص + OCR' };

const fmtSize = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtNum = (n: number) => n.toLocaleString('ar-JO');
const normText = (x: string) => x.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

function toRows(res: LibraryResponse): BookRow[] {
  const names = res.names ?? {};
  const books = (res.books ?? []).map((b): BookRow => ({
    id: String(b.id),
    source: 'reference',
    title: String(b.title ?? b.original_filename ?? 'كتاب'),
    fileName: String(b.original_filename ?? ''),
    mime: String(b.mime_type ?? ''),
    size: Number(b.size_bytes ?? 0),
    pages: b.total_pages == null ? null : Number(b.total_pages),
    processedPages: b.processed_pages == null ? null : Number(b.processed_pages),
    chars: b.extracted_chars == null ? null : Number(b.extracted_chars),
    status: (['ready', 'processing', 'uploading', 'failed'].includes(String(b.status)) ? b.status : 'processing') as Status,
    method: b.extraction_method ? String(b.extraction_method) : null,
    error: b.error_message ? String(b.error_message) : null,
    createdAt: String(b.created_at),
    grade: normGrade(b.grade),
    subject: String(b.subject ?? '').trim() || NO_SUBJECT,
    semester: b.semester ? String(b.semester) : null,
    uploader: names[String(b.uploaded_by ?? '')] ?? '',
  }));
  const files = (res.files ?? []).map((f): BookRow => ({
    id: String(f.id),
    source: 'exam',
    title: String(f.title ?? f.file_name ?? 'ملف'),
    fileName: String(f.file_name ?? ''),
    mime: String(f.mime_type ?? ''),
    size: Number(f.size_bytes ?? 0),
    pages: f.page_count == null ? null : Number(f.page_count),
    processedPages: null,
    chars: null,
    status: f.is_published ? 'published' : 'hidden',
    method: null,
    error: null,
    createdAt: String(f.created_at),
    grade: normGrade(f.grade),
    subject: String(f.subject ?? '').trim() || NO_SUBJECT,
    semester: null,
    uploader: names[String(f.created_by ?? '')] ?? '',
  }));
  return [...books, ...files];
}

/** Fallback when the function is unreachable: read the tables directly (RLS decides what shows). */
async function loadDirect(): Promise<LibraryResponse> {
  const [books, files] = await Promise.all([
    db.from('reference_books').select('id, title, original_filename, mime_type, size_bytes, status, extraction_method, total_pages, processed_pages, extracted_chars, error_message, created_at, grade, subject, semester, uploaded_by').order('created_at', { ascending: false }).limit(1000),
    db.from('exam_library_files').select('id, title, file_name, mime_type, size_bytes, page_count, is_published, created_at, grade, subject, created_by').order('created_at', { ascending: false }).limit(1000),
  ]);
  if (books.error && files.error) throw new Error(books.error.message);
  return { books: books.data ?? [], files: files.data ?? [], names: {} };
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {children}
      {count != null && <span className={cn('rounded-full px-1.5 text-[10px] font-bold', active ? 'bg-primary-foreground/20' : 'bg-muted')}>{fmtNum(count)}</span>}
    </button>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof Library; label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-semibold">{label}</span>
        <Icon className={cn('h-4 w-4', tone)} />
      </div>
      <p className="mt-2 text-2xl font-black tabular-nums text-foreground">{value}</p>
    </div>
  );
}

export default function OmniMindLibraryPanel() {
  const [rows, setRows] = useState<BookRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<'all' | Source>('all');
  const [grade, setGrade] = useState<string>('all');
  const [subject, setSubject] = useState<string>('all');
  const [status, setStatus] = useState<'all' | 'ready' | 'pending' | 'failed'>('all');
  const [opening, setOpening] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      let res: LibraryResponse;
      try {
        res = await callOmniMind({ action: 'library' });
        if (res.error || !Array.isArray(res.books)) throw new Error(res.error || 'no books');
      } catch {
        res = await loadDirect();
      }
      setRows(toRows(res));
    } catch (e) {
      setError(String((e as Error)?.message ?? e));
      setRows((r) => r ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const all = useMemo(() => rows ?? [], [rows]);
  const bySource = useMemo(() => all.filter((r) => source === 'all' || r.source === source), [all, source]);
  const grades = useMemo(() => [...new Set(bySource.map((r) => r.grade))].sort((a, b) => gradeRank(a) - gradeRank(b)), [bySource]);
  const subjects = useMemo(
    () => [...new Set(bySource.filter((r) => grade === 'all' || r.grade === grade).map((r) => r.subject))].sort((a, b) => a.localeCompare(b, 'ar')),
    [bySource, grade],
  );

  const filtered = useMemo(() => {
    const q = normText(query.trim());
    return bySource.filter((r) => {
      if (grade !== 'all' && r.grade !== grade) return false;
      if (subject !== 'all' && r.subject !== subject) return false;
      if (status === 'ready' && !(r.status === 'ready' || r.status === 'published')) return false;
      if (status === 'pending' && !(r.status === 'processing' || r.status === 'uploading' || r.status === 'hidden')) return false;
      if (status === 'failed' && r.status !== 'failed') return false;
      if (q && !normText(`${r.title} ${r.fileName} ${r.subject} ${r.grade} ${r.semester ?? ''} ${r.uploader}`).includes(q)) return false;
      return true;
    });
  }, [bySource, grade, subject, status, query]);

  const groups = useMemo(() => {
    const byGrade = new Map<string, Map<string, BookRow[]>>();
    for (const r of filtered) {
      if (!byGrade.has(r.grade)) byGrade.set(r.grade, new Map());
      const g = byGrade.get(r.grade)!;
      if (!g.has(r.subject)) g.set(r.subject, []);
      g.get(r.subject)!.push(r);
    }
    return [...byGrade.entries()]
      .sort(([a], [b]) => gradeRank(a) - gradeRank(b))
      .map(([g, subs]) => ({
        grade: g,
        count: [...subs.values()].reduce((n, l) => n + l.length, 0),
        subjects: [...subs.entries()]
          .sort(([a], [b]) => a.localeCompare(b, 'ar'))
          .map(([s, list]) => ({ subject: s, books: list.sort((a, b) => (a.semester ?? '').localeCompare(b.semester ?? '', 'ar') || a.title.localeCompare(b.title, 'ar')) })),
      }));
  }, [filtered]);

  const stats = useMemo(() => {
    const ref = all.filter((r) => r.source === 'reference');
    return {
      total: all.length,
      ready: ref.filter((r) => r.status === 'ready').length,
      pending: ref.filter((r) => r.status === 'processing' || r.status === 'uploading').length,
      failed: ref.filter((r) => r.status === 'failed').length,
      pages: ref.filter((r) => r.status === 'ready').reduce((n, r) => n + (r.pages ?? 0), 0),
      size: all.reduce((n, r) => n + r.size, 0),
    };
  }, [all]);

  const statusCounts = useMemo(() => ({
    ready: bySource.filter((r) => r.status === 'ready' || r.status === 'published').length,
    pending: bySource.filter((r) => r.status === 'processing' || r.status === 'uploading' || r.status === 'hidden').length,
    failed: bySource.filter((r) => r.status === 'failed').length,
  }), [bySource]);

  const filtersOn = query || source !== 'all' || grade !== 'all' || subject !== 'all' || status !== 'all';
  const clearFilters = () => { setQuery(''); setSource('all'); setGrade('all'); setSubject('all'); setStatus('all'); };

  async function openBook(r: BookRow) {
    setOpenError(null);
    setOpening(r.id);
    // open the tab synchronously so the browser doesn't block it, then point it at the signed link
    const win = window.open('', '_blank');
    try {
      let url = '';
      if (r.source === 'reference') {
        const { data, error: fnErr } = await supabase.functions.invoke('reference-books', { body: { action: 'view', bookId: r.id } });
        if (fnErr || !data?.url) throw new Error(data?.error || 'هذا الكتاب يُفتح لقيادة الفريق فقط');
        url = data.url;
      } else {
        const { data: f } = await db.from('exam_library_files').select('storage_path').eq('id', r.id).maybeSingle();
        const path = (f as { storage_path?: string } | null)?.storage_path;
        if (!path) throw new Error('مسار الملف غير متوفر');
        const { data: signed, error: sErr } = await db.storage.from('exam-library').createSignedUrl(path, 600);
        if (sErr || !signed?.signedUrl) throw new Error(sErr?.message || 'تعذّر فتح الملف');
        url = signed.signedUrl;
      }
      if (win) win.location.href = url; else window.open(url, '_blank', 'noopener');
    } catch (e) {
      win?.close();
      setOpenError(`«${r.title}»: ${String((e as Error)?.message ?? e)}`);
    } finally {
      setOpening(null);
    }
  }

  return (
    <div className="space-y-6 text-right text-foreground" dir="rtl">
      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground shadow-sm">
              <Library className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-black sm:text-2xl">مكتبة ذكاء آفاق العلم</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                كل الكتب والملفات المرفوعة التي يقرأ منها ذكاء آفاق العلم، مرتّبة حسب الصف والمادة.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="self-start rounded-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="ms-1.5">تحديث</span>
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={BookOpen} label="كل الكتب والملفات" value={rows ? fmtNum(stats.total) : '…'} tone="text-primary" />
        <Stat icon={CheckCircle2} label="جاهزة للعقل" value={rows ? fmtNum(stats.ready) : '…'} tone="text-success" />
        <Stat icon={FileText} label="صفحات مقروءة" value={rows ? fmtNum(stats.pages) : '…'} tone="text-primary" />
        <Stat icon={HardDrive} label="الحجم الكلي" value={rows ? fmtSize(stats.size) : '…'} tone="text-muted-foreground" />
      </div>

      {rows && (stats.pending > 0 || stats.failed > 0) && (
        <div className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning/10 p-3 text-sm text-foreground">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <p>
            {stats.pending > 0 && <>{fmtNum(stats.pending)} كتاب لم تكتمل معالجته بعد (لا يقرأ منه العقل). </>}
            {stats.failed > 0 && <>{fmtNum(stats.failed)} كتاب فشلت معالجته ويحتاج إعادة رفع.</>}
          </p>
        </div>
      )}

      <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute end-auto start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الكتاب أو الملف أو المادة…"
            className="h-11 rounded-2xl bg-background ps-9"
            aria-label="بحث في الكتب"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={source === 'all'} onClick={() => setSource('all')}>كل المصادر</Chip>
          <Chip active={source === 'reference'} onClick={() => setSource('reference')} count={all.filter((r) => r.source === 'reference').length}>كتب المراجع</Chip>
          <Chip active={source === 'exam'} onClick={() => setSource('exam')} count={all.filter((r) => r.source === 'exam').length}>ملفات الامتحانات</Chip>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={grade === 'all'} onClick={() => { setGrade('all'); setSubject('all'); }}>كل الصفوف</Chip>
          {grades.map((g) => (
            <Chip key={g} active={grade === g} onClick={() => { setGrade(g); setSubject('all'); }} count={bySource.filter((r) => r.grade === g).length}>
              {gradeLabel(g)}
            </Chip>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="المادة"
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground sm:w-56"
          >
            <option value="all">كل المواد</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            <Chip active={status === 'all'} onClick={() => setStatus('all')}>كل الحالات</Chip>
            <Chip active={status === 'ready'} onClick={() => setStatus('ready')} count={statusCounts.ready}>جاهزة</Chip>
            <Chip active={status === 'pending'} onClick={() => setStatus('pending')} count={statusCounts.pending}>قيد المعالجة</Chip>
            <Chip active={status === 'failed'} onClick={() => setStatus('failed')} count={statusCounts.failed}>فشلت</Chip>
          </div>
          {filtersOn && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 self-start text-xs font-semibold text-primary hover:underline sm:ms-auto sm:self-center">
              <X className="h-3.5 w-3.5" /> مسح الفلاتر
            </button>
          )}
        </div>
        {rows && <p className="text-xs text-muted-foreground">يظهر {fmtNum(filtered.length)} من {fmtNum(all.length)}</p>}
      </section>

      {error && <p className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">تعذّر تحميل المكتبة: {error}</p>}
      {openError && (
        <p className="flex items-start justify-between gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <span>{openError}</span>
          <button type="button" onClick={() => setOpenError(null)} aria-label="إغلاق"><X className="h-4 w-4" /></button>
        </p>
      )}

      {!rows && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl border border-border bg-card" />)}
        </div>
      )}

      {rows && !groups.length && (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
          <BookMarked className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-bold">{all.length ? 'لا كتب تطابق هذه الفلاتر' : 'لا توجد كتب مرفوعة بعد'}</p>
          {filtersOn && <button type="button" onClick={clearFilters} className="mt-2 text-sm font-semibold text-primary hover:underline">مسح الفلاتر</button>}
        </div>
      )}

      {groups.map((g) => (
        <section key={g.grade} className="space-y-3">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-black">{gradeLabel(g.grade)}</h3>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">{fmtNum(g.count)} {g.count === 1 ? 'كتاب' : 'كتب'}</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {g.subjects.map((s) => (
              <article key={s.subject} className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                <header className="flex items-center justify-between gap-2 border-b border-border bg-accent/40 px-4 py-3">
                  <h4 className="font-bold">{s.subject}</h4>
                  <span className="text-xs font-semibold text-muted-foreground">{fmtNum(s.books.length)}</span>
                </header>
                <ul className="divide-y divide-border">
                  {s.books.map((r) => {
                    const st = STATUS_META[r.status];
                    const partial = r.status !== 'ready' && r.source === 'reference' && r.pages && r.processedPages != null;
                    return (
                      <li key={`${r.source}:${r.id}`} className="space-y-2 px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-bold leading-snug">{r.title}</p>
                            {r.fileName && r.fileName !== r.title && (
                              <p className="mt-0.5 truncate text-[11px] text-muted-foreground" dir="auto" title={r.fileName}>{r.fileName}</p>
                            )}
                          </div>
                          <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold', st.cls)}>{st.label}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                          <span className="rounded-full bg-muted px-2 py-0.5">{r.source === 'reference' ? 'كتاب مرجعي' : 'ملف امتحانات'}</span>
                          {r.semester && <span className="rounded-full bg-muted px-2 py-0.5">{r.semester}</span>}
                          {r.pages != null && <span className="rounded-full bg-muted px-2 py-0.5">{fmtNum(r.pages)} صفحة</span>}
                          {r.size > 0 && <span className="rounded-full bg-muted px-2 py-0.5" dir="ltr">{fmtSize(r.size)}</span>}
                          {r.method && <span className="rounded-full bg-muted px-2 py-0.5">{METHOD_LABEL[r.method] ?? r.method}</span>}
                          <span className="rounded-full bg-muted px-2 py-0.5">{fmtDate(r.createdAt)}</span>
                          {r.uploader && <span className="rounded-full bg-muted px-2 py-0.5">رفعه: {r.uploader}</span>}
                        </div>
                        {partial && (
                          <div className="space-y-1">
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-warning" style={{ width: `${Math.min(100, Math.round(((r.processedPages ?? 0) / (r.pages || 1)) * 100))}%` }} />
                            </div>
                            <p className="text-[10px] text-muted-foreground">عولجت {fmtNum(r.processedPages ?? 0)} من {fmtNum(r.pages ?? 0)} صفحة</p>
                          </div>
                        )}
                        {r.error && <p className="rounded-xl bg-destructive/10 px-2 py-1 text-[11px] text-destructive">{r.error}</p>}
                        {r.status !== 'uploading' && (
                          <button
                            type="button"
                            onClick={() => void openBook(r)}
                            disabled={opening === r.id}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-60"
                          >
                            {opening === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
                            فتح الملف
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
