import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Ban, Building2, CalendarDays, Check, ChevronDown, ExternalLink, Loader2, Mail, MapPin, Phone, RefreshCw, Users, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

/**
 * Admin → «خطى التطوع»: every initiative proposed on /khuta/, approve / reject / cancel with a note,
 * and the volunteers who joined each one. Reads go straight to the tables (RLS: platform admins only);
 * decisions go through the volunteer-initiatives function, which re-checks is_platform_admin and emails
 * the organizer, the same as the signed links in the principal's email.
 */

const db = supabase as unknown as SupabaseClient;
const box = 'rounded-3xl border border-border bg-card p-4 shadow-sm';

type Status = 'pending' | 'approved' | 'rejected' | 'cancelled';
interface Initiative {
  id: string; title: string; summary: string; category: string; governorate: string; location: string;
  starts_at: string; ends_at: string | null; capacity: number; remote: boolean | null; skills: string[] | null;
  organizer_name: string; organizer_phone: string; organizer_email: string | null;
  organizer_type: string | null; organization_name: string | null;
  status: Status; decision_note: string | null; decided_at: string | null; created_at: string;
}
interface Participant { id: string; initiative_id: string; name: string; phone: string; created_at: string }

const STATUS: Record<Status, { label: string; cls: string }> = {
  pending: { label: 'بانتظار القرار', cls: 'bg-warning/15 text-warning' },
  approved: { label: 'منشورة', cls: 'bg-success/15 text-success' },
  rejected: { label: 'مرفوضة', cls: 'bg-destructive/15 text-destructive' },
  cancelled: { label: 'ملغاة', cls: 'bg-muted text-muted-foreground' },
};
const CATEGORIES: Record<string, string> = {
  education: 'تعليم وتدريب', environment: 'بيئة وتشجير', health: 'صحة ورعاية', community: 'مجتمع وأسرة',
  tech: 'تقنية ورقمنة', relief: 'إغاثة وطرود خير', other: 'أخرى',
};
const ORGANIZER_TYPES: Record<string, string> = {
  individual: 'فرد / مبادرة شبابية', company: 'شركة', ngo: 'جمعية أو منظمة', school: 'مدرسة أو جامعة', government: 'جهة حكومية',
};
const GOVERNORATES: Record<string, string> = {
  all: 'كل المحافظات', amman: 'عمّان', irbid: 'إربد', zarqa: 'الزرقاء', balqa: 'البلقاء', mafraq: 'المفرق', jerash: 'جرش',
  ajloun: 'عجلون', madaba: 'مادبا', karak: 'الكرك', tafilah: 'الطفيلة', maan: 'معان', aqaba: 'العقبة',
};
const FILTERS: { id: Status | 'all'; label: string }[] = [
  { id: 'pending', label: 'بانتظار القرار' }, { id: 'approved', label: 'منشورة' },
  { id: 'rejected', label: 'مرفوضة' }, { id: 'cancelled', label: 'ملغاة' }, { id: 'all', label: 'الكل' },
];

const when = (iso: string) =>
  new Date(iso).toLocaleString('ar-JO', { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' });

async function decideApi(id: string, decision: 'approve' | 'reject' | 'cancel', note: string) {
  const { data, error } = await supabase.functions.invoke('volunteer-initiatives', {
    body: { action: 'admin_decide', id, decision, note: note.trim() || undefined },
  });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const msg = ctx && typeof ctx.json === 'function' ? await ctx.json().then((j: { error?: string }) => j?.error).catch(() => null) : null;
    throw new Error(msg || error.message);
  }
  if (!data?.ok) throw new Error(data?.error || 'تعذّر حفظ القرار.');
  return data as { ok: true; status: Status; emailed: boolean };
}

const InitiativeCard: React.FC<{ it: Initiative; people: Participant[]; onChanged: () => void }> = ({ it, people, onChanged }) => {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [showPeople, setShowPeople] = useState(false);

  const act = async (decision: 'approve' | 'reject' | 'cancel') => {
    if (decision === 'cancel' && !window.confirm(`إلغاء نشر «${it.title}»؟ لن تظهر للناس بعدها.`)) return;
    setBusy(decision);
    try {
      const r = await decideApi(it.id, decision, note);
      toast.success(`${STATUS[r.status].label}${r.emailed ? ' · أُرسل بريد لصاحب المبادرة' : ''}`);
      setNote('');
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const seatsLeft = Math.max(0, it.capacity - people.length);
  return (
    <article className={cn(box, 'space-y-3')}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-foreground">{it.title}</h3>
          <p className="text-xs text-muted-foreground">
            {CATEGORIES[it.category] ?? it.category} · أُرسلت {when(it.created_at)}
          </p>
        </div>
        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', STATUS[it.status].cls)}>{STATUS[it.status].label}</span>
      </header>

      <p className="whitespace-pre-line text-sm leading-7 text-foreground">{it.summary}</p>

      <dl className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        <div className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" />
          {it.remote ? 'عن بُعد' : `${GOVERNORATES[it.governorate] ?? it.governorate} · ${it.location}`}</div>
        <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" />
          {when(it.starts_at)}{it.ends_at ? ` ← ${when(it.ends_at)}` : ''}</div>
        <div className="flex items-center gap-2"><Building2 className="h-4 w-4 shrink-0" />
          {it.organizer_name} · {ORGANIZER_TYPES[it.organizer_type ?? ''] ?? 'فرد'}{it.organization_name ? ` · ${it.organization_name}` : ''}</div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a className="inline-flex items-center gap-1 hover:text-foreground" href={`tel:${it.organizer_phone}`} dir="ltr">
            <Phone className="h-4 w-4" />{it.organizer_phone}</a>
          {it.organizer_email && (
            <a className="inline-flex items-center gap-1 hover:text-foreground" href={`mailto:${it.organizer_email}`} dir="ltr">
              <Mail className="h-4 w-4" />{it.organizer_email}</a>
          )}
        </div>
      </dl>

      {!!it.skills?.length && (
        <div className="flex flex-wrap gap-1">
          {it.skills.map((s) => <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s}</span>)}
        </div>
      )}

      {it.decision_note && (
        <p className="rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">ملاحظة القرار: {it.decision_note}</p>
      )}

      <button type="button" onClick={() => setShowPeople((v) => !v)}
        className="flex w-full items-center justify-between rounded-2xl border border-border px-3 py-2 text-sm text-foreground hover:bg-muted">
        <span className="inline-flex items-center gap-2"><Users className="h-4 w-4" />
          المنضمون: {people.length} من {it.capacity} (باقي {seatsLeft})</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', showPeople && 'rotate-180')} />
      </button>
      {showPeople && (
        people.length ? (
          <ul className="divide-y divide-border rounded-2xl border border-border text-sm">
            {people.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="text-foreground">{p.name}</span>
                <span className="text-xs text-muted-foreground" dir="ltr">{p.phone} · {when(p.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">ما حدا انضم لهلأ.</p>
      )}

      {(it.status === 'pending' || it.status === 'approved') && (
        <div className="space-y-2 border-t border-border pt-3">
          <Textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} rows={2}
            placeholder="ملاحظة لصاحب المبادرة (اختياري، تُرسل معه بالبريد)" />
          <div className="flex flex-wrap gap-2">
            {it.status === 'pending' ? (
              <>
                <Button size="sm" onClick={() => act('approve')} disabled={!!busy}>
                  {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} موافقة ونشر
                </Button>
                <Button size="sm" variant="outline" onClick={() => act('reject')} disabled={!!busy}>
                  {busy === 'reject' ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} رفض
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => act('cancel')} disabled={!!busy}>
                {busy === 'cancel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />} إلغاء النشر
              </Button>
            )}
          </div>
        </div>
      )}
    </article>
  );
};

const KhutaAdmin: React.FC = () => {
  const [items, setItems] = useState<Initiative[]>([]);
  const [people, setPeople] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Status | 'all'>('pending');

  const reload = useCallback(async () => {
    setLoading(true);
    const [a, b] = await Promise.all([
      db.from('volunteer_initiatives').select('*').order('created_at', { ascending: false }),
      db.from('volunteer_initiative_participants').select('*').order('created_at'),
    ]);
    if (a.error || b.error) setError((a.error ?? b.error)!.message);
    else { setItems(a.data as Initiative[]); setPeople(b.data as Participant[]); setError(null); }
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const it of items) c[it.status] = (c[it.status] ?? 0) + 1;
    return c;
  }, [items]);
  const byInitiative = useMemo(() => {
    const m = new Map<string, Participant[]>();
    for (const p of people) m.set(p.initiative_id, [...(m.get(p.initiative_id) ?? []), p]);
    return m;
  }, [people]);
  const shown = filter === 'all' ? items : items.filter((i) => i.status === filter);

  return (
    <div className="space-y-4" dir="rtl">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <div>
          <h2 className="text-lg font-bold text-foreground">خطى التطوع</h2>
          <p className="text-sm text-muted-foreground">
            المبادرات المقترحة على المنصة: وافق أو ارفض، ألغِ نشر مبادرة، وشوف مين انضم. صاحب المبادرة بيوصله بريد بالقرار إذا ترك بريده.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void reload()} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> تحديث
          </Button>
          <Button size="sm" variant="outline" asChild>
            <a href="/khuta/" target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> افتح المنصة</a>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)}
            className={cn('rounded-full border px-3 py-1.5 text-sm',
              filter === f.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted')}>
            {f.label} ({counts[f.id] ?? 0})
          </button>
        ))}
        <span className="ms-auto self-center text-sm text-muted-foreground">إجمالي المنضمين: {people.length}</span>
      </div>

      {error && <p className={cn(box, 'text-sm text-destructive')}>تعذّر التحميل: {error}</p>}
      {loading && !items.length ? (
        <p className="p-8 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></p>
      ) : shown.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {shown.map((it) => (
            <InitiativeCard key={it.id} it={it} people={byInitiative.get(it.id) ?? []} onChanged={() => void reload()} />
          ))}
        </div>
      ) : (
        !error && <p className={cn(box, 'text-center text-sm text-muted-foreground')}>ما في مبادرات بهالقسم.</p>
      )}
    </div>
  );
};

export default KhutaAdmin;
