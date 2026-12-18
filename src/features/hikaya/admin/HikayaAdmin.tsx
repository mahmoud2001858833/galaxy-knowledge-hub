import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Check, ExternalLink, HeartHandshake, Landmark, Leaf, Loader2, MessageCircle, RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { hikayaChanged } from './useHikayaWaiting';

/**
 * Admin → «حكاية وطن»: what students add to the site (olives, فزعة register, family memories, museum
 * pieces). Nothing shows on the site before it is approved here. Reads go straight to hikaya_entries
 * (RLS: platform admins only); decisions go through volunteer-initiatives/hikaya, which re-checks the admin.
 */

const db = supabase as unknown as SupabaseClient;
const SITE = 'https://hikayat-watan-f6hi.vercel.app';
const box = 'rounded-3xl border border-border bg-card p-4 shadow-sm';

type Kind = 'stitches' | 'fazaa' | 'memories' | 'museum';
type Status = 'pending' | 'approved' | 'rejected';
type Decision = 'approve' | 'reject';
interface Entry { kind: Kind; id: string; doc: Record<string, string | number | undefined>; status: Status; created_at: string }

const KINDS: { id: Kind; label: string; icon: typeof Leaf }[] = [
  { id: 'stitches', label: 'زيتونة الحكاية', icon: Leaf },
  { id: 'fazaa', label: 'سجل الفزعة', icon: HeartHandshake },
  { id: 'memories', label: 'اسأل الجدة', icon: MessageCircle },
  { id: 'museum', label: 'المتحف المصغّر', icon: Landmark },
];
const STATUS: Record<Status, { label: string; cls: string }> = {
  pending: { label: 'بانتظار القرار', cls: 'bg-warning/15 text-warning' },
  approved: { label: 'ظاهرة بالموقع', cls: 'bg-success/15 text-success' },
  rejected: { label: 'مرفوضة', cls: 'bg-destructive/15 text-destructive' },
};
const GOVERNORATES: Record<string, string> = {
  amman: 'عمّان', irbid: 'إربد', zarqa: 'الزرقاء', balqa: 'البلقاء', mafraq: 'المفرق', jerash: 'جرش',
  ajloun: 'عجلون', madaba: 'مادبا', karak: 'الكرك', tafilah: 'الطفيلة', maan: 'معان', aqaba: 'العقبة',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('ar-JO', { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' });
const grade = (g: unknown) => (g ? `الصف ${g}` : '');
const photoUrl = (path: string) => supabase.storage.from('hikaya').getPublicUrl(path).data.publicUrl;

/** title, text and small line of an entry, whatever its kind */
function describe({ kind, doc }: Entry): { title: string; text: string; meta: string } {
  if (kind === 'stitches') return { title: `${doc.first} ${doc.father}`, text: String(doc.story ?? ''), meta: grade(doc.grade) };
  if (kind === 'fazaa') return { title: String(doc.kind), text: String(doc.text), meta: grade(doc.cls) };
  if (kind === 'memories') {
    return { title: String(doc.q || 'ذكرى'), text: String(doc.text), meta: [doc.who, grade(doc.grade), GOVERNORATES[String(doc.gov)]].filter(Boolean).join(' · ') };
  }
  return { title: String(doc.title), text: String(doc.story), meta: String(doc.by) };
}

async function decideApi(decision: Decision, items: Pick<Entry, 'kind' | 'id'>[]) {
  const { data, error } = await supabase.functions.invoke('volunteer-initiatives/hikaya', { body: { action: 'admin_decide', decision, items } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const msg = ctx && typeof ctx.json === 'function' ? await ctx.json().then((j: { error?: string }) => j?.error).catch(() => null) : null;
    throw new Error(msg || error.message);
  }
  if (!data?.ok) throw new Error(data?.error || 'تعذّر حفظ القرار.');
}

const EntryRow: React.FC<{ entry: Entry; busy: boolean; onDecide: (d: Decision, items: Entry[]) => void }> = ({ entry, busy, onDecide }) => {
  const { title, text, meta } = describe(entry);
  const { label, icon: Icon } = KINDS.find((k) => k.id === entry.kind)!;
  return (
    <li className="flex flex-wrap items-start gap-4 p-4">
      {(entry.doc.photo || entry.doc.restoredPhoto) && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {entry.doc.photo && (
            <a href={photoUrl(String(entry.doc.photo))} target="_blank" rel="noreferrer" title="الصورة الأصلية">
              <img src={photoUrl(String(entry.doc.photo))} alt={`صورة ${title}`} loading="lazy" className="h-28 w-36 rounded-2xl border border-border object-cover" />
            </a>
          )}
          {entry.doc.restoredPhoto && (
            <a href={photoUrl(String(entry.doc.restoredPhoto))} target="_blank" rel="noreferrer" title="الصورة المعالجة بالذكاء الاصطناعي" className="relative">
              <img src={photoUrl(String(entry.doc.restoredPhoto))} alt={`معالجة AI: ${title}`} loading="lazy" className="h-28 w-36 rounded-2xl border-2 border-primary/50 object-cover" />
              <span className="absolute bottom-1.5 right-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                {entry.doc.restoreMode === 'reconstruct' ? 'إعمار AI' : 'ترميم AI'}
              </span>
            </a>
          )}
        </div>
      )}
      <div className="min-w-0 flex-1 basis-60 space-y-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{label} · {when(entry.created_at)}</p>
        <h3 className="break-words font-bold text-foreground">{title}</h3>
        {text && <p className="whitespace-pre-line break-words text-sm leading-7 text-foreground">{text}</p>}
        {entry.doc.restoreSummary && (
          <p className="text-xs text-primary">ملخص المعالجة بالذكاء الاصطناعي: {String(entry.doc.restoreSummary)}</p>
        )}
        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {entry.status !== 'pending' && <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', STATUS[entry.status].cls)}>{STATUS[entry.status].label}</span>}
        {entry.status !== 'approved' && (
          <Button size="sm" disabled={busy} onClick={() => onDecide('approve', [entry])}><Check className="h-4 w-4" /> موافقة</Button>
        )}
        {entry.status !== 'rejected' && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onDecide('reject', [entry])}>
            <X className="h-4 w-4" /> {entry.status === 'approved' ? 'إخفاء من الموقع' : 'رفض'}
          </Button>
        )}
      </div>
    </li>
  );
};

const HikayaAdmin: React.FC = () => {
  const [items, setItems] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [status, setStatus] = useState<Status>('pending');

  const reload = useCallback(async () => {
    setLoading(true);
    const { data, error: e } = await db.from('hikaya_entries').select('kind,id,doc,status,created_at').order('created_at', { ascending: false }).limit(1000);
    if (!e) setItems(data as Entry[]);
    setError(e?.message ?? null);
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const [reindexing, setReindexing] = useState(false);

  const reindexRag = async () => {
    setReindexing(true);
    try {
      const { data, error: e } = await supabase.functions.invoke('volunteer-initiatives/hikaya', { body: { action: 'admin_reindex' } });
      if (e || !data?.ok) throw new Error(data?.error || e?.message || 'تعذّر تحديث الفهرس');
      const idx = data.indexed || {};
      toast.success(`تم تحديث فهرس الـ RAG: ${idx.total ?? 0} سجلاً (${idx.sites ?? 0} معلماً، ${idx.folklore ?? 0} تراثاً، ${idx.entries ?? 0} مشاركة)`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setReindexing(false);
    }
  };

  const decide = async (decision: Decision, entries: Entry[]) => {
    const many = entries.length > 1;
    if (many && !window.confirm(`الموافقة على ${entries.length} مشاركات ظاهرة قدامك؟ رح تطلع كلها بالموقع.`)) return;
    if (decision === 'reject' && (entries[0].doc.photo || entries[0].doc.restoredPhoto) && !window.confirm('رفض القطعة بيحذف صورتها نهائياً. متأكد؟')) return;
    setBusy(true);
    try {
      await decideApi(decision, entries.map(({ kind: k, id }) => ({ kind: k, id })));
      toast.success(decision === 'approve' ? (many ? 'ظهرت المشاركات بالموقع' : 'ظهرت المشاركة بالموقع') : 'المشاركة مش ظاهرة بالموقع');
      hikayaChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      void reload();
    }
  };

  const waiting = useMemo(() => {
    const c: Partial<Record<Kind, number>> = {};
    for (const i of items) if (i.status === 'pending') c[i.kind] = (c[i.kind] ?? 0) + 1;
    return c;
  }, [items]);
  const inKind = kind === 'all' ? items : items.filter((i) => i.kind === kind);
  const shown = inKind.filter((i) => i.status === status);

  return (
    <div className="space-y-4" dir="rtl">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <div>
          <h2 className="text-lg font-bold text-foreground">حكاية وطن</h2>
          <p className="text-sm text-muted-foreground">مشاركات الطلاب بالموقع. ما بيظهر إشي للناس قبل ما توافق عليه من هون.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void reindexRag()} disabled={reindexing || loading}>
            {reindexing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary" />} تحديث فهرس الـ RAG
          </Button>
          <Button size="sm" variant="outline" onClick={() => { void reload(); hikayaChanged(); }} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> تحديث
          </Button>
          <Button size="sm" variant="outline" asChild>
            <a href={SITE} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> افتح الموقع</a>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KINDS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(kind === id ? 'all' : id)}
            className={cn('flex items-center gap-3 rounded-2xl border bg-card p-4 text-start transition-colors hover:bg-muted',
              kind === id ? 'border-primary ring-1 ring-primary' : 'border-border')}>
            <Icon className="h-5 w-5 shrink-0 text-primary" />
            <span className="flex-1">
              <span className="block font-bold text-foreground">{label}</span>
              <span className={cn('block text-sm', waiting[id] ? 'font-semibold text-warning' : 'text-muted-foreground')}>
                {waiting[id] ? `${waiting[id]} بانتظارك` : `المجموع ${items.filter((i) => i.kind === id).length}`}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}
            className={cn('rounded-full border px-3 py-1.5 text-sm',
              status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted')}>
            {STATUS[s].label} ({inKind.filter((i) => i.status === s).length})
          </button>
        ))}
        {status === 'pending' && shown.length > 1 && (
          <Button size="sm" className="ms-auto" disabled={busy} onClick={() => decide('approve', shown.slice(0, 200))}>
            <Check className="h-4 w-4" /> موافقة على الكل ({Math.min(200, shown.length)})
          </Button>
        )}
      </div>

      {error && <p className={cn(box, 'text-sm text-destructive')}>تعذّر التحميل: {error}</p>}
      {loading && !items.length ? (
        <p className="p-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></p>
      ) : shown.length ? (
        <ul className="divide-y divide-border rounded-3xl border border-border bg-card">
          {shown.map((e) => <EntryRow key={`${e.kind}:${e.id}`} entry={e} busy={busy} onDecide={decide} />)}
        </ul>
      ) : !error && <p className={cn(box, 'text-center text-sm text-muted-foreground')}>ما في مشاركات بهالقسم.</p>}
    </div>
  );
};

export default HikayaAdmin;
