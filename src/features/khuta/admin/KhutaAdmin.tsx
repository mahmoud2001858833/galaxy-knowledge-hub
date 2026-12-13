import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Ban, Building2, CalendarDays, Check, ChevronDown, Clock, ExternalLink, Loader2, Mail, MapPin, Phone, RefreshCw, Users, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { khutaChanged } from './useKhutaWaiting';

/**
 * Admin → «خطى التطوع»: every request sent from /khuta/ in one place: initiatives (approve / reject /
 * cancel with a note), volunteer hours (approve / reject), and everyone who joined. Reads go straight to the tables (RLS: platform admins only);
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
type HoursStatus = 'pending' | 'approved' | 'rejected';
interface HoursEntry {
  id: string; code: string; initiative_id: string | null; activity: string; worked_on: string; hours: number;
  name: string; phone: string; note: string | null; status: HoursStatus; decision_note: string | null; created_at: string;
}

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

async function decideApi(
  id: string, decision: 'approve' | 'reject' | 'cancel', note: string, action: 'admin_decide' | 'admin_decide_hours' = 'admin_decide',
) {
  const { data, error } = await supabase.functions.invoke('volunteer-initiatives', {
    body: { action, id, decision, note: note.trim() || undefined },
  });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const msg = ctx && typeof ctx.json === 'function' ? await ctx.json().then((j: { error?: string }) => j?.error).catch(() => null) : null;
    throw new Error(msg || error.message);
  }
  if (!data?.ok) throw new Error(data?.error || 'تعذّر حفظ القرار.');
  return data as { ok: true; status: Status; emailed?: boolean };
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

const HOURS_LABEL: Record<HoursStatus, string> = { pending: 'بانتظار الاعتماد', approved: 'معتمدة', rejected: 'مرفوضة' };
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('ar-JO', { dateStyle: 'medium' });

const HoursRow: React.FC<{ h: HoursEntry; initiative?: Initiative; onChanged: () => void }> = ({ h, initiative, onChanged }) => {
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(h.status === 'pending');
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (decision: 'approve' | 'reject') => {
    setBusy(decision);
    try {
      const r = await decideApi(h.id, decision, note, 'admin_decide_hours');
      toast.success(r.status === 'approved' ? 'اعتُمدت الساعات، وصار بإمكانه يطبع الشهادة' : 'رُفضت الساعات');
      setOpen(false);
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-foreground">{h.name} <span className="font-normal text-muted-foreground">· {h.activity}</span></p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Clock className="h-4 w-4" />{Number(h.hours)} ساعة</span>
            <span>{day(h.worked_on)}</span>
            <a className="inline-flex items-center gap-1 hover:text-foreground" href={`tel:${h.phone}`} dir="ltr"><Phone className="h-4 w-4" />{h.phone}</a>
            <span>رقم الشهادة <span dir="ltr">{h.code}</span></span>
          </p>
        </div>
        <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', STATUS[h.status].cls)}>{HOURS_LABEL[h.status]}</span>
      </div>
      <p className={cn('text-sm', initiative ? 'text-success' : 'text-muted-foreground')}>
        {initiative ? `مسجّل فعلاً بمبادرة «${initiative.title}»` : 'نشاط كتبه المتطوع بنفسه، مش مرتبط بمبادرة على المنصة.'}
      </p>
      {h.note && <p className="rounded-2xl bg-muted px-3 py-2 text-sm text-foreground">كتب المتطوع: {h.note}</p>}
      {h.decision_note && <p className="text-sm text-muted-foreground">ملاحظة القرار: {h.decision_note}</p>}
      {open ? (
        <div className="flex flex-wrap items-center gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} placeholder="ملاحظة للمتطوع (اختياري)" aria-label="ملاحظة للمتطوع"
            className="h-9 min-w-48 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground" />
          {h.status !== 'approved' && (
            <Button size="sm" onClick={() => act('approve')} disabled={!!busy}>
              {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} اعتماد
            </Button>
          )}
          {h.status !== 'rejected' && (
            <Button size="sm" variant="outline" onClick={() => act('reject')} disabled={!!busy}>
              {busy === 'reject' ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} رفض
            </Button>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="text-sm text-primary underline-offset-4 hover:underline">غيّر القرار</button>
      )}
    </li>
  );
};

type Section = 'initiatives' | 'hours' | 'people';

const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className={cn('rounded-full border px-3 py-1.5 text-sm',
      on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted')}>
    {children}
  </button>
);

const KhutaAdmin: React.FC = () => {
  const [items, setItems] = useState<Initiative[]>([]);
  const [people, setPeople] = useState<Participant[]>([]);
  const [hours, setHours] = useState<HoursEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>('initiatives');
  const [filter, setFilter] = useState<Status | 'all'>('pending');
  const [hoursFilter, setHoursFilter] = useState<HoursStatus | 'all'>('pending');

  const reload = useCallback(async () => {
    setLoading(true);
    const [a, b, c] = await Promise.all([
      db.from('volunteer_initiatives').select('*').order('created_at', { ascending: false }),
      db.from('volunteer_initiative_participants').select('*').order('created_at', { ascending: false }),
      db.from('volunteer_hours').select('*').order('created_at', { ascending: false }),
    ]);
    if (!a.error) setItems(a.data as Initiative[]);
    if (!b.error) setPeople(b.data as Participant[]);
    if (!c.error) setHours(c.data as HoursEntry[]);
    setError((a.error ?? b.error ?? c.error)?.message ?? null);
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  const changed = () => { void reload(); khutaChanged(); };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const it of items) c[it.status] = (c[it.status] ?? 0) + 1;
    return c;
  }, [items]);
  const hoursCounts = useMemo(() => {
    const c: Record<string, number> = { all: hours.length };
    for (const h of hours) c[h.status] = (c[h.status] ?? 0) + 1;
    return c;
  }, [hours]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const byInitiative = useMemo(() => {
    const m = new Map<string, Participant[]>();
    for (const p of people) m.set(p.initiative_id, [...(m.get(p.initiative_id) ?? []), p]);
    return m;
  }, [people]);

  const shown = filter === 'all' ? items : items.filter((i) => i.status === filter);
  const shownHours = hoursFilter === 'all' ? hours : hours.filter((h) => h.status === hoursFilter);
  const approvedTotal = hours.filter((h) => h.status === 'approved').reduce((n, h) => n + Number(h.hours), 0);

  const sections: { id: Section; label: string; icon: typeof Users; waiting?: number; total: number }[] = [
    { id: 'initiatives', label: 'المبادرات', icon: CalendarDays, waiting: counts.pending, total: items.length },
    { id: 'hours', label: 'ساعات التطوع', icon: Clock, waiting: hoursCounts.pending, total: hours.length },
    { id: 'people', label: 'المسجّلين', icon: Users, total: people.length },
  ];

  return (
    <div className="space-y-4" dir="rtl">
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <div>
          <h2 className="text-lg font-bold text-foreground">خطى التطوع</h2>
          <p className="text-sm text-muted-foreground">كل طلب بينبعت من المنصة بيوصل هون: مبادرات جديدة، ساعات للاعتماد، وناس سجّلت بفرص.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={changed} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> تحديث
          </Button>
          <Button size="sm" variant="outline" asChild>
            <a href="/khuta/" target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> افتح المنصة</a>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {sections.map(({ id, label, icon: Icon, waiting, total }) => (
          <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}
            className={cn('flex items-center gap-3 rounded-2xl border bg-card p-4 text-start transition-colors hover:bg-muted',
              section === id ? 'border-primary ring-1 ring-primary' : 'border-border')}>
            <Icon className="h-5 w-5 shrink-0 text-primary" />
            <span className="flex-1">
              <span className="block font-bold text-foreground">{label}</span>
              <span className={cn('block text-sm', waiting ? 'font-semibold text-warning' : 'text-muted-foreground')}>
                {waiting ? `${waiting} بانتظارك` : `المجموع ${total}`}
              </span>
            </span>
          </button>
        ))}
      </div>

      {error && <p className={cn(box, 'text-sm text-destructive')}>تعذّر التحميل: {error}</p>}
      {loading && !items.length && !hours.length ? (
        <p className="p-8 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></p>
      ) : section === 'initiatives' ? (
        <>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => <Chip key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)}>{f.label} ({counts[f.id] ?? 0})</Chip>)}
          </div>
          {shown.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {shown.map((it) => <InitiativeCard key={it.id} it={it} people={byInitiative.get(it.id) ?? []} onChanged={changed} />)}
            </div>
          ) : !error && <p className={cn(box, 'text-center text-sm text-muted-foreground')}>ما في مبادرات بهالقسم.</p>}
        </>
      ) : section === 'hours' ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
              <Chip key={f} on={hoursFilter === f} onClick={() => setHoursFilter(f)}>{f === 'all' ? 'الكل' : HOURS_LABEL[f]} ({hoursCounts[f] ?? 0})</Chip>
            ))}
            <span className="ms-auto text-sm text-muted-foreground">مجموع الساعات المعتمدة: {approvedTotal}</span>
          </div>
          {shownHours.length ? (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {shownHours.map((h) => <HoursRow key={`${h.id}-${h.status}`} h={h} initiative={h.initiative_id ? byId.get(h.initiative_id) : undefined} onChanged={changed} />)}
            </ul>
          ) : !error && <p className={cn(box, 'text-center text-sm text-muted-foreground')}>ما في ساعات بهالقسم.</p>}
        </>
      ) : people.length ? (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span><span className="font-bold text-foreground">{p.name}</span>
                <span className="text-muted-foreground"> · {byId.get(p.initiative_id)?.title ?? 'مبادرة محذوفة'}</span></span>
              <span className="flex items-center gap-4 text-muted-foreground">
                <a className="hover:text-foreground" href={`tel:${p.phone}`} dir="ltr">{p.phone}</a><span>{when(p.created_at)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : !error && <p className={cn(box, 'text-center text-sm text-muted-foreground')}>ما حدا سجّل بمبادرة لهلأ.</p>}
    </div>
  );
};

export default KhutaAdmin;
