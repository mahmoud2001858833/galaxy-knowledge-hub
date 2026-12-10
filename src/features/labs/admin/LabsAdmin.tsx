import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BookOpen, Check, ExternalLink, Loader2, Play, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  decideLink, expLabel, extractApi, fetchCurriculumExperiments, fetchLabExperiments, fetchLinks, gradeLabel, KIND_LABEL,
  saveLabExperiment, SUBJECT_LABEL, SUBJECT_ORDER, updateCurriculumExperiment,
  type CurriculumExperiment, type ExperimentLink, type ExtractBook, type ExtractResult, type LabExperiment, type LabKind, type LabSubject,
} from '../api';
import { UnitsTab } from './UnitsTab';

/**
 * Admin → «المختبرات وتجارب المنهاج»: extract the experiments from the science books, review them,
 * confirm the AI's simulation links, see the gap report (book experiments we have no simulation for),
 * and edit the lab registry. Every write is checked by is_platform_admin in the database.
 */

const box = 'rounded-3xl border border-border bg-card p-4 shadow-sm';
const select = 'h-9 rounded-xl border border-border bg-background px-2 text-sm';

function useAdminData() {
  const [labs, setLabs] = useState<LabExperiment[]>([]);
  const [cxs, setCxs] = useState<CurriculumExperiment[]>([]);
  const [links, setLinks] = useState<ExperimentLink[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [l, c, k] = await Promise.all([fetchLabExperiments(), fetchCurriculumExperiments({ includeRejected: true }), fetchLinks()]);
      setLabs(l); setCxs(c); setLinks(k); setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { labs, cxs, links, error, loading, reload };
}

// ── 1. extraction ───────────────────────────────────────────────────────────
const ExtractTab: React.FC<{ onChanged: () => void }> = ({ onChanged }) => {
  const [books, setBooks] = useState<ExtractBook[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [preview, setPreview] = useState<ExtractResult | null>(null);
  const [stop, setStop] = useState(false);
  const stopRef = useRef(false);

  const load = useCallback(() => extractApi.books().then(setBooks).catch((e) => toast.error(e.message)), []);
  useEffect(() => { void load(); }, [load]);

  const say = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString('ar-JO')} · ${s}`, ...l].slice(0, 80));

  const runBook = async (b: ExtractBook, fromStart: boolean) => {
    let from: number | undefined = fromStart ? 0 : undefined;
    for (let guard = 0; guard < 40; guard++) {
      const r = await extractApi.extract(b.id, { fromPage: from });
      say(`${b.title}: صفحات ${r.read_pages.join('، ') || '—'} → ${r.experiments.length} تجربة`);
      if (r.done || r.next_page == null) return;
      from = r.next_page;
    }
  };

  const runOne = async (b: ExtractBook, fromStart = false) => {
    setBusy(b.id); setStop(false);
    try {
      await runBook(b, fromStart);
      toast.success(`انتهى استخراج «${b.title}»`);
    } catch (e) {
      toast.error((e as Error).message);
      say(`خطأ: ${(e as Error).message}`);
    } finally {
      setBusy(null); void load(); onChanged();
    }
  };

  const runAll = async () => {
    setBusy('all'); setStop(false); stopRef.current = false;
    for (const b of books ?? []) {
      if (stopRef.current) break;
      if (b.progress?.status === 'done') continue;
      try { await runBook(b, false); } catch (e) { say(`خطأ في «${b.title}»: ${(e as Error).message}`); }
    }
    setBusy(null); void load(); onChanged();
  };

  const dryRun = async (b: ExtractBook) => {
    setBusy(b.id);
    try {
      const r = await extractApi.extract(b.id, { dryRun: true, fromPage: 0 });
      setPreview(r);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <p className="text-sm text-muted-foreground max-w-2xl">
          الدالة تقرأ صفحات التجارب في كتب العلوم (الصفوف المصنّفة في «كتب ذكاء آفاق العلم») وتحفظ كل تجربة بصفحتها.
          «تجربة بلا حفظ» تقرأ أول 3 صفحات تجارب وتعرض النتيجة فقط، للمقارنة مع الكتاب قبل الاعتماد.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="h-4 w-4 ml-1" />تحديث</Button>
          {busy === 'all'
            ? <Button size="sm" variant="destructive" onClick={() => { stopRef.current = true; setStop(true); }}>إيقاف بعد الكتاب الحالي</Button>
            : <Button size="sm" disabled={!!busy || !books?.length} onClick={() => void runAll()}><Play className="h-4 w-4 ml-1" />استخراج كل الكتب</Button>}
        </div>
      </div>
      {stop && busy === 'all' && <p className="text-xs text-muted-foreground">سيتوقف بعد الكتاب الحالي…</p>}

      <div className="overflow-x-auto rounded-3xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-muted-foreground">
            <tr><th className="p-3 text-right">الكتاب</th><th className="p-3">الصف</th><th className="p-3">المادة</th><th className="p-3">الحالة</th><th className="p-3">التجارب</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {!books && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin" /></td></tr>}
            {books?.map((b) => (
              <tr key={b.id} className="border-t border-border">
                <td className="p-3 max-w-xs truncate" title={b.title}>{b.title}</td>
                <td className="p-3 text-center">{b.grade ?? '—'}{b.semester ? ` / ف${b.semester}` : ''}</td>
                <td className="p-3 text-center">{SUBJECT_LABEL[b.subject] ?? '—'}</td>
                <td className="p-3 text-center text-xs">
                  {b.progress ? (
                    <span className={cn(b.progress.status === 'failed' && 'text-destructive', b.progress.status === 'done' && 'text-success')}>
                      {{ pending: 'لم يبدأ', running: `جارٍ (من ص ${b.progress.next_page})`, done: 'اكتمل', failed: 'فشل' }[b.progress.status] ?? b.progress.status}
                    </span>
                  ) : 'لم يبدأ'}
                  {b.progress?.error && <span className="block text-destructive">{b.progress.error}</span>}
                </td>
                <td className="p-3 text-center">{b.experiments}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void dryRun(b)}>تجربة بلا حفظ</Button>
                    <Button size="sm" disabled={!!busy} onClick={() => void runOne(b, b.progress?.status === 'done')}>
                      {busy === b.id ? <Loader2 className="h-4 w-4 animate-spin" /> : b.progress?.status === 'done' ? 'إعادة' : 'استخراج'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {preview && (
        <div className={box}>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-bold">معاينة بلا حفظ: {preview.book.title} — صفحات {preview.read_pages.join('، ')}</h4>
            <Button size="icon" variant="ghost" onClick={() => setPreview(null)} aria-label="إغلاق"><X className="h-4 w-4" /></Button>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">صفحات التجارب المرشحة بالكتاب: {preview.candidate_pages.join('، ')}</p>
          {preview.experiments.length === 0 && <p className="text-sm text-muted-foreground">ما طلعت تجارب من هذه الصفحات.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {preview.experiments.map((e, i) => (
              <div key={i} className="rounded-2xl border border-border p-3 text-sm">
                <p className="text-xs text-muted-foreground">{expLabel(e)} · ص {e.page} · الوحدة {e.unit_no ?? '?'} {e.unit_title ?? ''} · ثقة {e.confidence ?? '—'}</p>
                <p className="font-semibold">{e.title}</p>
                {e.aim && <p className="text-muted-foreground">{e.aim}</p>}
                {e.tools.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{e.tools.join('، ')}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {log.length > 0 && (
        <div className={cn(box, 'max-h-56 overflow-y-auto font-mono text-xs text-muted-foreground')}>
          {log.map((l, i) => <p key={i}>{l}</p>)}
        </div>
      )}
    </div>
  );
};

// ── 2. review ───────────────────────────────────────────────────────────────
const ReviewTab: React.FC<{ cxs: CurriculumExperiment[]; reload: () => void }> = ({ cxs, reload }) => {
  const [grade, setGrade] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [status, setStatus] = useState<string>('extracted');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<CurriculumExperiment>>({});
  const list = cxs.filter((c) => (!grade || c.grade === Number(grade)) && (!subject || c.subject === subject) && (!status || c.status === status));

  const save = async (id: string, patch: Partial<CurriculumExperiment>) => {
    try {
      await updateCurriculumExperiment(id, patch);
      setEditing(null); reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const mark = (id: string, s: CurriculumExperiment['status']) => save(id, { status: s, reviewed_at: new Date().toISOString() } as Partial<CurriculumExperiment>);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select className={select} value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="الصف">
          <option value="">كل الصفوف</option>{[9, 10, 11, 12].map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}
        </select>
        <select className={select} value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="المادة">
          <option value="">كل المواد</option>{(['physics', 'chemistry', 'biology', 'earth'] as const).map((s) => <option key={s} value={s}>{SUBJECT_LABEL[s]}</option>)}
        </select>
        <select className={select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="الحالة">
          <option value="">كل الحالات</option><option value="extracted">بانتظار المراجعة</option><option value="reviewed">مراجَعة</option><option value="rejected">مرفوضة</option>
        </select>
        <span className="self-center text-xs text-muted-foreground">{list.length} تجربة</span>
      </div>
      {list.slice(0, 200).map((c) => (
        <div key={c.id} className={cn(box, 'p-3')}>
          {editing === c.id ? (
            <div className="grid gap-2 sm:grid-cols-6">
              <Input className="sm:col-span-3" value={draft.title ?? ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="العنوان" />
              <Input type="number" value={draft.page ?? ''} onChange={(e) => setDraft({ ...draft, page: Number(e.target.value) || null })} placeholder="الصفحة" />
              <Input type="number" value={draft.unit_no ?? ''} onChange={(e) => setDraft({ ...draft, unit_no: Number(e.target.value) || null })} placeholder="رقم الوحدة" />
              <Input type="number" value={draft.exp_no ?? ''} onChange={(e) => setDraft({ ...draft, exp_no: Number(e.target.value) || null })} placeholder="رقم التجربة" />
              <Input className="sm:col-span-3" value={draft.unit_title ?? ''} onChange={(e) => setDraft({ ...draft, unit_title: e.target.value })} placeholder="عنوان الوحدة" />
              <Input className="sm:col-span-3" value={draft.lesson_title ?? ''} onChange={(e) => setDraft({ ...draft, lesson_title: e.target.value })} placeholder="عنوان الدرس" />
              <Input className="sm:col-span-6" value={(draft.tools ?? []).join('، ')} onChange={(e) => setDraft({ ...draft, tools: e.target.value.split(/[،,]/).map((t) => t.trim()).filter(Boolean) })} placeholder="الأدوات مفصولة بفاصلة" />
              <div className="sm:col-span-6 flex gap-2">
                <Button size="sm" onClick={() => void save(c.id, { ...draft, status: 'reviewed' })}>حفظ واعتماد</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>إلغاء</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {gradeLabel(c.grade)} · {SUBJECT_LABEL[c.subject]}{c.semester ? ` · ف${c.semester}` : ''} · الوحدة {c.unit_no ?? '?'} {c.unit_title ?? ''} · {expLabel(c)} · ص {c.page ?? '?'}
                  {c.confidence != null && ` · ثقة ${Math.round(c.confidence * 100)}%`}
                </p>
                <p className="font-semibold">{c.title}</p>
                {c.tools.length > 0 && <p className="text-xs text-muted-foreground">{c.tools.join('، ')}</p>}
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => { setEditing(c.id); setDraft(c); }}>تعديل</Button>
                {c.status !== 'reviewed' && <Button size="sm" onClick={() => void mark(c.id, 'reviewed')}><Check className="h-4 w-4" /></Button>}
                {c.status !== 'rejected' && <Button size="sm" variant="ghost" onClick={() => void mark(c.id, 'rejected')} aria-label="رفض"><X className="h-4 w-4" /></Button>}
              </div>
            </div>
          )}
        </div>
      ))}
      {list.length > 200 && <p className="text-xs text-muted-foreground">يظهر أول 200؛ ضيّق الفلاتر.</p>}
    </div>
  );
};

// ── 3. links ────────────────────────────────────────────────────────────────
const LinksTab: React.FC<{ cxs: CurriculumExperiment[]; labs: LabExperiment[]; links: ExperimentLink[]; reload: () => void }> = ({ cxs, labs, links, reload }) => {
  const [running, setRunning] = useState(false);
  const [manual, setManual] = useState<Record<string, string>>({});
  const cxById = useMemo(() => new Map(cxs.map((c) => [c.id, c])), [cxs]);
  const labById = useMemo(() => new Map(labs.map((l) => [l.id, l])), [labs]);
  const pending = links.filter((l) => l.status === 'suggested').sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const confirmed = links.filter((l) => l.status === 'confirmed');

  const suggest = async () => {
    setRunning(true);
    try {
      let total = 0;
      for (let i = 0; i < 60; i++) {
        const r = await extractApi.suggestLinks();
        total += r.suggested;
        if (r.remaining === 0 || r.checked === 0) break;
      }
      toast.success(`اقتراحات جديدة: ${total}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRunning(false); reload();
    }
  };
  const decide = async (cxId: string, labId: string, s: ExperimentLink['status'], source: ExperimentLink['source'] = 'ai') => {
    try { await decideLink(cxId, labId, s, source); reload(); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-4">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <p className="text-sm text-muted-foreground max-w-2xl">
          الذكاء يقترح محاكاة لكل تجربة كتاب، والاقتراح لا يظهر للطلاب إلا بعد تأكيدك. التأكيد يضيف صف التجربة ووحدتها لسجل المحاكاة.
        </p>
        <Button size="sm" disabled={running} onClick={() => void suggest()}>
          {running ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Sparkles className="h-4 w-4 ml-1" />}اقتراح روابط للتجارب الجديدة
        </Button>
      </div>
      <h4 className="font-bold">بانتظار تأكيدك ({pending.length})</h4>
      {pending.map((l) => {
        const c = cxById.get(l.curriculum_experiment_id), lab = labById.get(l.lab_experiment_id);
        if (!c || !lab) return null;
        return (
          <div key={`${l.curriculum_experiment_id}-${l.lab_experiment_id}`} className={cn(box, 'p-3 flex flex-wrap items-center justify-between gap-3')}>
            <div className="min-w-0 text-sm">
              <p className="text-xs text-muted-foreground">{gradeLabel(c.grade)} · {SUBJECT_LABEL[c.subject]} · ص {c.page} · تطابق {Math.round((l.score ?? 0) * 100)}%</p>
              <p><span className="font-semibold">{c.title}</span> ← <a href={lab.route ?? '#'} target="_blank" rel="noreferrer" className="text-primary hover:underline">{lab.title}<ExternalLink className="inline h-3 w-3 mr-1" /></a></p>
              {l.reason && <p className="text-xs text-muted-foreground">{l.reason}</p>}
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" onClick={() => void decide(c.id, lab.id, 'confirmed')}><Check className="h-4 w-4 ml-1" />تأكيد</Button>
              <Button size="sm" variant="ghost" onClick={() => void decide(c.id, lab.id, 'rejected')}>رفض</Button>
            </div>
          </div>
        );
      })}
      <h4 className="font-bold pt-2">ربط يدوي</h4>
      <div className={cn(box, 'p-3 space-y-2')}>
        <p className="text-xs text-muted-foreground">تجارب بلا رابط مؤكد (أول 40، الأحدث صفاً أولاً):</p>
        {cxs.filter((c) => c.status !== 'rejected' && !confirmed.some((l) => l.curriculum_experiment_id === c.id)).sort((a, b) => b.grade - a.grade).slice(0, 40).map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{gradeLabel(c.grade)} · {c.title}</span>
            <select className={select} value={manual[c.id] ?? ''} onChange={(e) => setManual({ ...manual, [c.id]: e.target.value })} aria-label="المحاكاة">
              <option value="">اختر محاكاة…</option>
              {labs.filter((l) => l.subject === c.subject || (c.subject === 'physics' && l.subject === 'engineering')).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
            <Button size="sm" variant="outline" disabled={!manual[c.id]} onClick={() => void decide(c.id, manual[c.id], 'confirmed', 'admin')}>ربط</Button>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">روابط مؤكدة: {confirmed.length}</p>
    </div>
  );
};

// ── 4. gaps ─────────────────────────────────────────────────────────────────
const GapsTab: React.FC<{ cxs: CurriculumExperiment[]; links: ExperimentLink[] }> = ({ cxs, links }) => {
  const confirmed = new Set(links.filter((l) => l.status === 'confirmed').map((l) => l.curriculum_experiment_id));
  const suggested = new Set(links.filter((l) => l.status === 'suggested').map((l) => l.curriculum_experiment_id));
  const gaps = cxs.filter((c) => c.status !== 'rejected' && !confirmed.has(c.id));
  const covered = cxs.filter((c) => c.status !== 'rejected').length - gaps.length;
  // Tawjihi first, then 11, 10, 9; inside a grade: subject → semester → unit → page
  const groups = new Map<string, { grade: number; subject: LabSubject; items: CurriculumExperiment[] }>();
  for (const g of [...gaps].sort((a, b) => b.grade - a.grade || SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject)
    || (a.semester ?? 0) - (b.semester ?? 0) || (a.unit_no ?? 0) - (b.unit_no ?? 0) || (a.page ?? 0) - (b.page ?? 0))) {
    const k = `${g.grade}-${g.subject}`;
    const grp = groups.get(k) ?? { grade: g.grade, subject: g.subject, items: [] };
    grp.items.push(g);
    groups.set(k, grp);
  }
  const csv = () => {
    const rows = [['الأولوية', 'الصف', 'المادة', 'الفصل', 'الوحدة', 'التجربة', 'العنوان', 'الصفحة', 'اقتراح AI'], ...[...groups.values()].flatMap((g) =>
      g.items.map((c) => [String(13 - c.grade), String(c.grade), SUBJECT_LABEL[c.subject], String(c.semester ?? ''), `${c.unit_no ?? ''} ${c.unit_title ?? ''}`.trim(), expLabel(c), c.title, String(c.page ?? ''), suggested.has(c.id) ? 'نعم' : '']))];
    const blob = new Blob(['﻿' + rows.map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'labs-gap-report.csv'; a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="space-y-4">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <p className="text-sm">
          <span className="font-bold">{gaps.length}</span> تجربة بالمنهاج ما إلها محاكاة عنا،
          و<span className="font-bold">{covered}</span> مغطاة. الترتيب حسب أولوية البناء: التوجيهي أولاً.
        </p>
        <Button size="sm" variant="outline" disabled={!gaps.length} onClick={csv}>تنزيل CSV</Button>
      </div>
      {[...groups.values()].map((g) => (
        <details key={`${g.grade}-${g.subject}`} className={box} open={g.grade === 12}>
          <summary className="cursor-pointer font-bold">{gradeLabel(g.grade)} · {SUBJECT_LABEL[g.subject]} ({g.items.length})</summary>
          <ul className="mt-3 space-y-1.5 text-sm">
            {g.items.map((c) => (
              <li key={c.id} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">ف{c.semester ?? '?'} · الوحدة {c.unit_no ?? '?'}{c.unit_title ? ` ${c.unit_title}` : ''} · {expLabel(c)} · ص {c.page ?? '?'}:</span>
                <span className="font-semibold">{c.title}</span>
                {suggested.has(c.id) && <span className="text-xs text-primary">(في اقتراح بانتظار التأكيد)</span>}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
};

// ── 5. registry ─────────────────────────────────────────────────────────────
const EMPTY: Partial<LabExperiment> = { slug: '', title: '', subject: 'physics', kind: '2d', route: '/simulation/', grades: [], perf_weight: 1, is_published: true, offline: false };

const RegistryTab: React.FC<{ labs: LabExperiment[]; reload: () => void }> = ({ labs, reload }) => {
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState<Partial<LabExperiment> | null>(null);
  const list = labs.filter((l) => !q || l.title.includes(q) || l.slug.includes(q) || (l.route ?? '').includes(q));
  const save = async () => {
    if (!draft?.slug || !draft.title) return toast.error('slug والعنوان مطلوبين');
    try {
      await saveLabExperiment(draft as LabExperiment);
      toast.success('انحفظت'); setDraft(null); reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input className="max-w-xs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في السجل" />
        <Button size="sm" onClick={() => setDraft({ ...EMPTY })}><Plus className="h-4 w-4 ml-1" />تجربة جديدة</Button>
        <span className="self-center text-xs text-muted-foreground">{labs.length} تجربة في السجل</span>
      </div>
      {draft && (
        <div className={cn(box, 'grid gap-2 sm:grid-cols-4')}>
          <Input value={draft.slug ?? ''} onChange={(e) => setDraft({ ...draft, slug: e.target.value.toLowerCase() })} placeholder="slug (إنجليزي)" disabled={!!draft.id} />
          <Input className="sm:col-span-3" value={draft.title ?? ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="العنوان" />
          <Input className="sm:col-span-4" value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="الوصف" />
          <select className={select} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value as LabSubject })} aria-label="المادة">
            {SUBJECT_ORDER.map((s) => <option key={s} value={s}>{SUBJECT_LABEL[s]}</option>)}
          </select>
          <select className={select} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as LabKind })} aria-label="النوع">
            {(Object.keys(KIND_LABEL) as LabKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
          <Input value={draft.route ?? ''} onChange={(e) => setDraft({ ...draft, route: e.target.value || null })} placeholder="/simulation/..." dir="ltr" />
          <Input value={draft.video_url ?? ''} onChange={(e) => setDraft({ ...draft, video_url: e.target.value || null })} placeholder="رابط فيديو (للتجربة العملية)" dir="ltr" />
          <Input value={(draft.grades ?? []).join(',')} onChange={(e) => setDraft({ ...draft, grades: e.target.value.split(/[,،\s]+/).map(Number).filter((n) => n >= 1 && n <= 12) })} placeholder="الصفوف: 9,10" />
          <select className={select} value={draft.perf_weight} onChange={(e) => setDraft({ ...draft, perf_weight: Number(e.target.value) })} aria-label="الوزن على الجهاز">
            <option value={1}>خفيفة</option><option value={2}>متوسطة</option><option value={3}>ثقيلة (3D)</option>
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!draft.offline} onChange={(e) => setDraft({ ...draft, offline: e.target.checked })} />تعمل بدون نت</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_published !== false} onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })} />منشورة</label>
          <div className="sm:col-span-4 flex gap-2">
            <Button size="sm" onClick={() => void save()}>حفظ</Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>إلغاء</Button>
          </div>
        </div>
      )}
      <div className="overflow-x-auto rounded-3xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-muted-foreground">
            <tr><th className="p-2 text-right">العنوان</th><th className="p-2">المادة</th><th className="p-2">الصفوف</th><th className="p-2">النوع</th><th className="p-2">الوحدات</th><th className="p-2" /></tr>
          </thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id} className={cn('border-t border-border', !l.is_published && 'opacity-60')}>
                <td className="p-2"><a href={l.route ?? '#'} target="_blank" rel="noreferrer" className="hover:text-primary">{l.title}</a><span className="block text-xs text-muted-foreground" dir="ltr">{l.route}</span></td>
                <td className="p-2 text-center">{SUBJECT_LABEL[l.subject]}</td>
                <td className="p-2 text-center">{l.grades.join('، ') || 'إثرائية'}</td>
                <td className="p-2 text-center">{KIND_LABEL[l.kind]}</td>
                <td className="p-2 text-center text-xs" dir="ltr">{l.units.join(' ')}</td>
                <td className="p-2"><Button size="sm" variant="outline" onClick={() => setDraft(l)}>تعديل</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const LabsAdmin: React.FC = () => {
  const { labs, cxs, links, error, loading, reload } = useAdminData();
  const gaps = cxs.filter((c) => c.status !== 'rejected' && !links.some((l) => l.status === 'confirmed' && l.curriculum_experiment_id === c.id)).length;
  const toReview = cxs.filter((c) => c.status === 'extracted').length;
  const toConfirm = links.filter((l) => l.status === 'suggested').length;
  return (
    <div dir="rtl" className="space-y-4 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black flex items-center gap-2"><BookOpen className="h-5 w-5" />المختبرات وتجارب المنهاج</h2>
          <p className="text-sm text-muted-foreground">سجل التجارب، تجارب الكتب، الربط، وتقرير الفجوات. الصفحة العامة: <a href="/labs" target="_blank" rel="noreferrer" className="text-primary hover:underline">/labs</a></p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void reload()} disabled={loading}><RefreshCw className={cn('h-4 w-4 ml-1', loading && 'animate-spin')} />تحديث</Button>
      </div>
      {error && (
        <p className="rounded-2xl border border-destructive/40 bg-card p-3 text-sm text-destructive">
          {error}{/does not exist|schema cache/i.test(error) ? ' — جداول المختبرات غير موجودة بعد (الهجرة 20261208090000 لم تُطبَّق).' : ''}
        </p>
      )}
      <Tabs defaultValue="extract">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="extract">استخراج من الكتب</TabsTrigger>
          <TabsTrigger value="review">مراجعة التجارب {toReview ? `(${toReview})` : ''}</TabsTrigger>
          <TabsTrigger value="links">الربط بالمحاكاة {toConfirm ? `(${toConfirm})` : ''}</TabsTrigger>
          <TabsTrigger value="gaps">تقرير الفجوات {gaps ? `(${gaps})` : ''}</TabsTrigger>
          <TabsTrigger value="registry">سجل التجارب ({labs.length})</TabsTrigger>
          <TabsTrigger value="units">فهرس الوحدات</TabsTrigger>
        </TabsList>
        <TabsContent value="extract"><ExtractTab onChanged={() => void reload()} /></TabsContent>
        <TabsContent value="review"><ReviewTab cxs={cxs} reload={() => void reload()} /></TabsContent>
        <TabsContent value="links"><LinksTab cxs={cxs} labs={labs} links={links} reload={() => void reload()} /></TabsContent>
        <TabsContent value="gaps"><GapsTab cxs={cxs} links={links} /></TabsContent>
        <TabsContent value="registry"><RegistryTab labs={labs} reload={() => void reload()} /></TabsContent>
        <TabsContent value="units"><UnitsTab /></TabsContent>
      </Tabs>
    </div>
  );
};

export default LabsAdmin;
