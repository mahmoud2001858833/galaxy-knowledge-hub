import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CalendarClock, Check, ExternalLink, Pencil, Plus, RotateCcw, Save, Search, Trash2, Undo2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { BADGES, KIND, fmtClock } from '../ui';
import type { ChallengeKind } from '../api';
import {
  type AdminChallenge, type AdminQuestion, type Detail, type NewSpecial, type Status,
  STATUS_LABEL, createSpecial, deleteChallenge, deleteQuestion, entryAction, fmtDate, fromLocalInput, getDetail, listAll,
  saveQuestion, toLocalInput, updateChallenge,
} from './api';
import { Chip, Confirm, Empty, Spinner, errText } from './common';

// ── list ─────────────────────────────────────────────────────────────────────
export function ChallengeManager({ subjects, reloadKey, onChanged }: { subjects: string[]; reloadKey: number; onChanged: () => void }) {
  const [rows, setRows] = useState<AdminChallenge[] | null>(null);
  const [kind, setKind] = useState<ChallengeKind | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await listAll(kind, status, q.trim()));
    } catch (e) {
      toast.error(errText(e));
      setRows([]);
    }
  }, [kind, status, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q, reloadKey]);

  const changed = () => { void load(); onChanged(); };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        <Chip active={kind === null} onClick={() => setKind(null)}>كل الأنواع</Chip>
        {(Object.keys(KIND) as ChallengeKind[]).map((k) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{KIND[k].label}</Chip>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالعنوان، المادة، المدرسة…" className="h-10 rounded-xl pr-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={status === null} onClick={() => setStatus(null)}>الكل</Chip>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
            <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{STATUS_LABEL[s].label}</Chip>
          ))}
        </div>
      </div>

      {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>ما في تحديات بهالفلتر.</Empty> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => {
            const K = KIND[c.kind];
            return (
              <button key={c.id} type="button" onClick={() => setOpen(c.id)}
                className="rounded-2xl border border-border bg-card p-4 text-right shadow-sm transition hover:border-primary/50">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary"><K.icon className="h-3.5 w-3.5" />{K.label}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_LABEL[c.status].cls)}>
                    {STATUS_LABEL[c.status].label}{c.status === 'ended' && !c.finalized_at ? ' · بانتظار الإنهاء' : ''}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 font-black">{c.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[c.subject, c.school_name, c.grade && `الصف ${c.grade}`, c.sections?.length ? `شعب ${c.sections.join('، ')}` : null].filter(Boolean).join(' · ') || 'كل المواد'}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-muted/50 p-2"><p className="font-black tabular-nums">{c.entries_count}</p><p className="text-muted-foreground">مشارك</p></div>
                  <div className="rounded-xl bg-muted/50 p-2"><p className="font-black tabular-nums">{c.accuracy ?? '—'}{c.accuracy !== null && '%'}</p><p className="text-muted-foreground">دقة</p></div>
                  <div className="rounded-xl bg-muted/50 p-2"><p className="font-black tabular-nums">{c.question_count}</p><p className="text-muted-foreground">سؤال</p></div>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {fmtDate(c.starts_at)} ← {fmtDate(c.ends_at)} · حل خلال {Math.round(c.time_limit_s / 60)} دقيقة
                  {c.created_by_name && ` · أنشأه ${c.created_by_name}`}
                  {c.disqualified > 0 && ` · ${c.disqualified} مستبعد`}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <ChallengeDetail id={open} subjects={subjects} onClose={() => setOpen(null)} onChanged={changed} />
    </div>
  );
}

// ── one challenge ────────────────────────────────────────────────────────────
function ChallengeDetail({ id, subjects, onClose, onChanged }: { id: string | null; subjects: string[]; onClose: () => void; onChanged: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const load = useCallback(async () => {
    if (!id) return;
    try {
      setD(await getDetail(id));
    } catch (e) {
      toast.error(errText(e));
    }
  }, [id]);
  useEffect(() => { setD(null); void load(); }, [load]);
  const refresh = () => { void load(); onChanged(); };

  const c = d?.challenge;
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader className="text-right">
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {c ? c.title : 'تحميل…'}
            {c && <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', STATUS_LABEL[c.status].cls)}>{STATUS_LABEL[c.status].label}</span>}
          </DialogTitle>
          <DialogDescription>
            {c ? `${KIND[c.kind].label} · ${c.entries_count} مشارك · ${c.question_count} سؤال${c.finalized_at ? ` · أُنهي ${fmtDate(c.finalized_at)}` : ''}` : ' '}
          </DialogDescription>
        </DialogHeader>
        {!d || !c ? <Spinner /> : (
          <Tabs defaultValue="entries" dir="rtl">
            <TabsList className="flex h-auto flex-wrap justify-start">
              <TabsTrigger value="entries">المشاركون ({d.entries.length})</TabsTrigger>
              <TabsTrigger value="questions">الأسئلة والإجابات ({d.questions.length})</TabsTrigger>
              <TabsTrigger value="settings">الإعدادات والوقت</TabsTrigger>
              <TabsTrigger value="badges">الشارات ({d.badges.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="entries"><Entries d={d} onChanged={refresh} /></TabsContent>
            <TabsContent value="questions"><Questions d={d} onChanged={refresh} /></TabsContent>
            <TabsContent value="settings"><EditChallenge d={d} subjects={subjects} onChanged={refresh} onDeleted={() => { onClose(); onChanged(); }} /></TabsContent>
            <TabsContent value="badges">
              {d.badges.length === 0 ? <Empty>ما انوزعت شارات على هالتحدي لسا. بتنوزع لما ينتهي (إذا شارك اثنين على الأقل).</Empty> : (
                <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {d.badges.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-3 text-sm">
                      <span className="font-bold">{b.name}</span>
                      <span className="text-muted-foreground">{BADGES[b.badge].label} · {fmtDate(b.at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Entries({ d, onChanged }: { d: Detail; onChanged: () => void }) {
  const [q, setQ] = useState('');
  const list = d.entries.filter((e) => !q || `${e.name} ${e.school_name ?? ''} ${e.section ?? ''}`.includes(q));
  const act = async (id: string, a: 'disqualify' | 'restore' | 'reset', ok: string) => {
    try {
      await entryAction(id, a);
      toast.success(ok);
      onChanged();
    } catch (e) {
      toast.error(errText(e));
    }
  };
  if (d.entries.length === 0) return <Empty>ما حدا شارك لسا.</Empty>;
  return (
    <div className="space-y-2">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم الطالب أو المدرسة أو الشعبة…" className="h-9 rounded-xl" />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr className="text-right">
              <th className="p-2">#</th><th className="p-2">الطالب</th><th className="p-2">المدرسة / الصف</th>
              <th className="p-2">النقاط</th><th className="p-2">الصحيح</th><th className="p-2">الوقت</th><th className="p-2">الحالة</th><th className="p-2">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((e) => (
              <tr key={e.id} className={cn(e.disqualified && 'bg-destructive/5 text-muted-foreground')}>
                <td className="p-2 font-black tabular-nums">{e.rank ?? '—'}</td>
                <td className="p-2">
                  <p className="font-bold">{e.name}</p>
                  <p className="text-[11px] text-muted-foreground">يظهر للطلاب: {e.public_name}</p>
                </td>
                <td className="p-2 text-xs">{[e.school_name, e.grade && `الصف ${e.grade}`, e.section && `شعبة ${e.section}`].filter(Boolean).join(' · ') || '—'}</td>
                <td className="p-2 font-black tabular-nums">{e.submitted ? e.score : '—'}</td>
                <td className="p-2 tabular-nums">{e.submitted ? `${e.correct}/${e.total}` : '—'}</td>
                <td className="p-2 tabular-nums">{e.time_used_s !== null ? fmtClock(e.time_used_s) : '—'}</td>
                <td className="p-2 text-xs">
                  {e.disqualified ? <span className="font-bold text-destructive">مستبعد</span>
                    : !e.submitted ? <span className="text-warning">بدأ ولم يسلّم</span>
                    : e.late ? <span className="text-warning">متأخر (صفر)</span>
                    : <span className="text-success">سلّم {fmtDate(e.submitted_at)}</span>}
                </td>
                <td className="p-2">
                  <div className="flex gap-1">
                    {e.disqualified ? (
                      <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" onClick={() => act(e.id, 'restore', 'رجعت المشاركة للوحة')}>
                        <Undo2 className="h-3 w-3" /> إرجاع
                      </Button>
                    ) : (
                      <Confirm title={`استبعاد ${e.name}؟`} text="بتختفي مشاركته من لوحة الصدارة والموسم، وبتنحذف شاراته من هالتحدي. بتقدر ترجعها بعدين." action="استبعاد" destructive
                        onConfirm={() => act(e.id, 'disqualify', 'تم الاستبعاد')}>
                        <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs text-destructive"><Ban className="h-3 w-3" /> استبعاد</Button>
                      </Confirm>
                    )}
                    <Confirm title={`إعادة المحاولة لـ ${e.name}؟`} text="بتنحذف مشاركته بالكامل، وبيقدر يلعب التحدي من جديد إذا لسا مفتوح. ما بترجع." action="احذف وخليه يعيد" destructive
                      onConfirm={() => act(e.id, 'reset', 'انحذفت المشاركة، بيقدر يعيد')}>
                      <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs"><RotateCcw className="h-3 w-3" /> إعادة</Button>
                    </Confirm>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Questions({ d, onChanged }: { d: Detail; onChanged: () => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const cid = d.challenge.id;
  const submitted = d.entries.some((e) => e.submitted);
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
        هون بتشوف الإجابة الصحيحة لكل سؤال، وكم طالب اختار كل خيار. أي تعديل على سؤال أو إجابته بيعيد تصحيح كل المشاركات تلقائياً.
        {submitted && ' في طلاب سلّموا: إضافة سؤال جديد بتنحسب عليهم غلط لأنهم ما شافوه.'}
      </p>
      {d.questions.map((q) => editing === q.idx ? (
        <QuestionForm key={q.idx} initial={q} onCancel={() => setEditing(null)}
          onSave={async (v) => { await saveQuestion(cid, q.idx, v); setEditing(null); onChanged(); toast.success('انحفظ السؤال وانعاد التصحيح'); }} />
      ) : (
        <QuestionCard key={q.idx} q={q} onEdit={() => setEditing(q.idx)}
          onDelete={async () => { await deleteQuestion(cid, q.idx); onChanged(); toast.success('انحذف السؤال وانعاد التصحيح'); }} />
      ))}
      {editing === -1 ? (
        <QuestionForm initial={null} onCancel={() => setEditing(null)}
          onSave={async (v) => { await saveQuestion(cid, d.questions.length, v); setEditing(null); onChanged(); toast.success('انضاف السؤال'); }} />
      ) : (
        <Button variant="outline" className="gap-1.5" onClick={() => setEditing(-1)}><Plus className="h-4 w-4" /> أضف سؤال</Button>
      )}
    </div>
  );
}

function QuestionCard({ q, onEdit, onDelete }: { q: AdminQuestion; onEdit: () => void; onDelete: () => Promise<void> }) {
  const pct = q.answered ? Math.round((100 * q.right) / q.answered) : null;
  const max = Math.max(1, ...q.picks);
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-bold leading-7"><span className="ml-1 text-primary">{q.idx + 1}.</span>{q.question}</p>
        <div className="flex shrink-0 gap-1">
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onEdit} aria-label="تعديل"><Pencil className="h-4 w-4" /></Button>
          <Confirm title="حذف السؤال؟" text="بينحذف من التحدي وبتنعاد علامات كل اللي سلّموا بدونه." action="احذف" destructive
            onConfirm={() => onDelete().catch((e) => toast.error(errText(e)))}>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label="حذف"><Trash2 className="h-4 w-4" /></Button>
          </Confirm>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {q.options.map((o, i) => (
          <div key={i} className={cn('relative overflow-hidden rounded-xl border px-3 py-2 text-sm', i === q.correct_index ? 'border-success bg-success/10 font-bold' : 'border-border')}>
            <div className={cn('absolute inset-y-0 right-0', i === q.correct_index ? 'bg-success/15' : 'bg-muted')} style={{ width: `${(100 * (q.picks[i] ?? 0)) / max}%` }} />
            <div className="relative flex justify-between gap-2">
              <span>{i === q.correct_index && <Check className="ml-1 inline h-4 w-4 text-success" />}{o}</span>
              <span className="tabular-nums text-muted-foreground">{q.picks[i] ?? 0}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {q.answered ? `جاوب ${q.answered} · صح ${q.right} (${pct}%)` : 'ما حدا جاوبه لسا'}
        {pct !== null && q.answered >= 5 && pct < 20 && ' · صعب جداً أو الإجابة المعتمدة غلط، راجعه'}
        {q.explanation && ` · الشرح: ${q.explanation}`}
      </p>
    </div>
  );
}

type QDraft = { question: string; options: string[]; correct_index: number; explanation: string | null };
function QuestionForm({ initial, onSave, onCancel }: { initial: AdminQuestion | null; onSave: (v: QDraft) => Promise<void>; onCancel: () => void }) {
  const [question, setQuestion] = useState(initial?.question ?? '');
  const [options, setOptions] = useState<string[]>(initial?.options ?? ['', '', '', '']);
  const [correct, setCorrect] = useState(initial?.correct_index ?? 0);
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const opts = options.map((o) => o.trim());
    const kept = opts.filter(Boolean);
    const idx = opts[correct]?.trim() ? kept.indexOf(opts[correct]) : -1;
    if (question.trim().length < 3 || kept.length < 2 || idx < 0) return toast.error('اكتب السؤال، وخيارين على الأقل، واختر الإجابة الصحيحة.');
    setBusy(true);
    try {
      await onSave({ question: question.trim(), options: kept, correct_index: idx, explanation: explanation.trim() || null });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 rounded-2xl border border-primary/40 bg-card p-4">
      <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="نص السؤال" rows={2} />
      <div className="space-y-2">
        {options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <button type="button" onClick={() => setCorrect(i)} aria-label="الإجابة الصحيحة"
              className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border', correct === i ? 'border-success bg-success text-primary-foreground' : 'border-border')}>
              {correct === i && <Check className="h-4 w-4" />}
            </button>
            <Input value={o} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`الخيار ${i + 1}`} className="h-9" />
            {options.length > 2 && (
              <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="حذف الخيار"
                onClick={() => { setOptions(options.filter((_, j) => j !== i)); if (correct >= i && correct > 0) setCorrect(correct - 1); }}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
        {options.length < 6 && <Button size="sm" variant="ghost" onClick={() => setOptions([...options, ''])}><Plus className="ml-1 h-3.5 w-3.5" /> خيار</Button>}
      </div>
      <Input value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="شرح الإجابة (اختياري، بيظهر بعد ما ينتهي التحدي)" className="h-9" />
      <div className="flex gap-2">
        <Button onClick={save} disabled={busy} className="gap-1.5"><Save className="h-4 w-4" /> حفظ</Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>إلغاء</Button>
      </div>
    </div>
  );
}

function EditChallenge({ d, subjects, onChanged, onDeleted }: { d: Detail; subjects: string[]; onChanged: () => void; onDeleted: () => void }) {
  const c = d.challenge;
  const [title, setTitle] = useState(c.title);
  const [subject, setSubject] = useState(c.subject ?? '');
  const [starts, setStarts] = useState(toLocalInput(c.starts_at));
  const [ends, setEnds] = useState(toLocalInput(c.ends_at));
  const [minutes, setMinutes] = useState(Math.round(c.time_limit_s / 60));
  const [topN, setTopN] = useState(c.top_n);
  const [busy, setBusy] = useState(false);

  const save = async (p: Parameters<typeof updateChallenge>[1], ok: string) => {
    setBusy(true);
    try {
      await updateChallenge(c.id, p);
      toast.success(ok);
      onChanged();
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };
  const extend = (days: number) => {
    const base = Math.max(Date.now(), new Date(c.ends_at).getTime());
    void save({ ends_at: new Date(base + days * 86_400_000).toISOString() }, `انمدّ التحدي ${days === 1 ? 'يوم' : `${days} أيام`}`);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2"><Label>العنوان</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="space-y-1.5">
          <Label>المادة</Label>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">كل المواد / بلا مادة</option>
            {[...new Set([...subjects, ...(c.subject ? [c.subject] : [])])].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="space-y-1.5"><Label>مدة الحل (دقائق)</Label><Input type="number" min={1} max={60} value={minutes} onChange={(e) => setMinutes(+e.target.value)} /></div>
        <div className="space-y-1.5"><Label>يبدأ</Label><Input type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>ينتهي</Label><Input type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} /></div>
        <div className="space-y-1.5">
          <Label>ترتيب المجموعات بمتوسط أفضل</Label>
          <Input type="number" min={1} max={50} value={topN} onChange={(e) => setTopN(+e.target.value)} />
          <p className="text-[11px] text-muted-foreground">عدد الطلاب اللي بينحسب متوسطهم لكل مدرسة أو شعبة.</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">تغيير مدة الحل بيعيد حساب نقاط السرعة لكل اللي سلّموا. تمديد تحدي منتهي بيرجع يفتحه.</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} className="gap-1.5" onClick={() => save({ title, subject: subject || null, starts_at: fromLocalInput(starts), ends_at: fromLocalInput(ends), minutes, top_n: topN }, 'انحفظت التعديلات')}>
          <Save className="h-4 w-4" /> حفظ
        </Button>
        <Button variant="outline" disabled={busy} className="gap-1.5" onClick={() => extend(1)}><CalendarClock className="h-4 w-4" /> مدّد يوم</Button>
        <Button variant="outline" disabled={busy} className="gap-1.5" onClick={() => extend(7)}><CalendarClock className="h-4 w-4" /> مدّد أسبوع</Button>
        {c.status !== 'ended' && (
          <Confirm title="إنهاء التحدي الآن؟" text="ما حدا بيقدر يبدأ بعدها، والإجابات الصحيحة بتصير ظاهرة للطلاب. الشارات بتنوزع خلال ساعة." action="أنهِه الآن"
            onConfirm={() => save({ ends_at: new Date().toISOString(), ...(new Date(c.starts_at) > new Date() ? { starts_at: new Date(Date.now() - 60_000).toISOString() } : {}) }, 'انتهى التحدي')}>
            <Button variant="outline" disabled={busy}>أنهِه الآن</Button>
          </Confirm>
        )}
        <a href={`/challenges/${c.id}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted">
          <ExternalLink className="h-4 w-4" /> صفحة التحدي
        </a>
        <Confirm title="حذف التحدي نهائياً؟" text={`بينحذف «${c.title}» مع أسئلته و${c.entries_count} مشاركة وشاراته. ما بيرجع.`} action="احذف نهائياً" destructive
          onConfirm={async () => {
            try {
              await deleteChallenge(c.id);
              toast.success('انحذف التحدي');
              onDeleted();
            } catch (e) {
              toast.error(errText(e));
            }
          }}>
          <Button variant="outline" className="mr-auto gap-1.5 text-destructive"><Trash2 className="h-4 w-4" /> حذف التحدي</Button>
        </Confirm>
      </div>
    </div>
  );
}

// ── new special challenge ────────────────────────────────────────────────────
export function CreateSpecialDialog({ open, onOpenChange, subjects, onCreated }: {
  open: boolean; onOpenChange: (o: boolean) => void; subjects: string[]; onCreated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState<'puzzles' | 'written'>('puzzles');
  const [count, setCount] = useState(10);
  const [minutes, setMinutes] = useState(10);
  const [days, setDays] = useState(3);
  const [later, setLater] = useState(false);
  const [starts, setStarts] = useState(toLocalInput(new Date(Date.now() + 86_400_000).toISOString()));
  const [topN, setTopN] = useState(5);
  const [notify, setNotify] = useState(true);
  const [qs, setQs] = useState<QDraft[]>([]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (title.trim().length < 3) return toast.error('اكتب عنوان للتحدي.');
    if (mode === 'written' && qs.length === 0) return toast.error('أضف سؤال واحد على الأقل.');
    const st = later ? new Date(fromLocalInput(starts)) : new Date();
    const p: NewSpecial = {
      title: title.trim(), subject: subject || null, starts_at: later ? st.toISOString() : null,
      ends_at: new Date(st.getTime() + days * 86_400_000).toISOString(), minutes, top_n: topN, notify,
      ...(mode === 'puzzles' ? { count } : { questions: qs.map((q) => ({ ...q, explanation: q.explanation ?? undefined })) }),
    };
    setBusy(true);
    try {
      await createSpecial(p);
      toast.success('انعمل التحدي');
      onOpenChange(false);
      setTitle(''); setQs([]);
      onCreated();
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader className="text-right">
          <DialogTitle>تحدٍّ خاص جديد</DialogTitle>
          <DialogDescription>مفتوح لكل الطلاب على المنصة، وبيظهر بصفحة التحديات.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label>العنوان</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً: تحدي يوم العلوم" /></div>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={mode === 'puzzles'} onClick={() => setMode('puzzles')}>أسئلة عشوائية من بنك الألغاز</Chip>
            <Chip active={mode === 'written'} onClick={() => setMode('written')}>أكتب الأسئلة بنفسي</Chip>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>المادة</Label>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">{mode === 'puzzles' ? 'كل المواد (مخلوطة)' : 'بلا مادة'}</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {mode === 'puzzles' && <div className="space-y-1.5"><Label>عدد الأسئلة</Label><Input type="number" min={3} max={40} value={count} onChange={(e) => setCount(+e.target.value)} /></div>}
            <div className="space-y-1.5"><Label>مدة الحل (دقائق)</Label><Input type="number" min={1} max={60} value={minutes} onChange={(e) => setMinutes(+e.target.value)} /></div>
            <div className="space-y-1.5"><Label>بيضل مفتوح (أيام)</Label><Input type="number" min={1} max={60} value={days} onChange={(e) => setDays(+e.target.value)} /></div>
            <div className="space-y-1.5"><Label>ترتيب المدارس بمتوسط أفضل</Label><Input type="number" min={1} max={50} value={topN} onChange={(e) => setTopN(+e.target.value)} /></div>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <Label htmlFor="later">يبدأ بوقت لاحق بدل هلأ</Label>
            <Switch id="later" checked={later} onCheckedChange={setLater} />
          </div>
          {later && <Input type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} />}
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <Label htmlFor="notify" className="flex items-center gap-1.5"><Users className="h-4 w-4" /> ابعث إشعار للطلاب</Label>
            <Switch id="notify" checked={notify} onCheckedChange={setNotify} />
          </div>

          {mode === 'written' && (
            <div className="space-y-2">
              {qs.map((q, i) => (
                <div key={i} className="flex items-start justify-between gap-2 rounded-xl border border-border p-3 text-sm">
                  <div><p className="font-bold">{i + 1}. {q.question}</p><p className="text-xs text-success">✓ {q.options[q.correct_index]}</p></div>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="حذف" onClick={() => setQs(qs.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              {adding ? (
                <QuestionForm initial={null} onCancel={() => setAdding(false)} onSave={async (v) => { setQs([...qs, v]); setAdding(false); }} />
              ) : (
                <Button variant="outline" className="gap-1.5" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> أضف سؤال</Button>
              )}
            </div>
          )}

          <Button className="w-full" disabled={busy} onClick={create}>إنشاء التحدي</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
