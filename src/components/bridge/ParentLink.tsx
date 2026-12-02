import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Link2, Loader2, RefreshCw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { createLinkCode, myParents, redeemLinkCode, unlink, type RedeemResult } from './api';
import { Panel } from './BridgeLayout';
import { useConfirm } from './Confirm';
import { fmtDate, LINK_ERRORS, type LinkCode, type LinkedParent } from './model';

function hoursLeft(iso: string): string {
  const h = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3_600_000));
  return h >= 1 ? `صالح ${h} ${h <= 10 ? 'ساعات' : 'ساعة'}` : 'ينتهي خلال دقائق';
}

/** Student side: make a one-time code for a parent, see and remove linked parents. */
export function StudentParentLinkCard({ userId }: { userId: string }) {
  const confirm = useConfirm();
  const [parents, setParents] = useState<LinkedParent[] | null>(null);
  const [code, setCode] = useState<LinkCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => myParents().then((r) => { setParents(r.parents); setCode(r.code); }).catch(() => setParents([])), []);
  useEffect(() => { void load(); }, [load]);

  async function make() {
    setBusy(true);
    try { setCode(await createLinkCode()); setCopied(false); }
    catch (e) { toast.error(/too many/.test(String((e as Error).message)) ? 'مرتبط بحسابك 4 أولياء أمور، وهذا الحد الأعلى.' : 'تعذّر إنشاء الرمز. أعد المحاولة.'); }
    finally { setBusy(false); }
  }

  async function remove(p: LinkedParent) {
    if (!(await confirm({ title: `إلغاء ربط ${p.name}؟`, text: 'لن يرى واجباتك وملاحظاتك وملف نموّك بعد الآن. يمكنك ربطه من جديد برمز جديد.', confirm: 'إلغاء الربط' }))) return;
    try { await unlink(p.parent_user_id, userId); setParents((ps) => ps?.filter((x) => x.parent_user_id !== p.parent_user_id) ?? ps); toast.success('أُلغي الربط'); }
    catch (e) { toast.error(String((e as Error).message)); }
  }

  const copy = async () => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code.code); setCopied(true); } catch { /* clipboard blocked: the code is on screen */ }
  };

  return (
    <Panel title={<span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-primary" />ولي أمري</span>}>
      <p className="text-sm text-muted-foreground">
        أعطِ ولي أمرك رمزاً من 6 أرقام يدخله من حسابه، فيتابع واجباتك وملاحظات معلميك وملف نموّك ويراسل معلميك.
      </p>

      {code ? (
        <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-center">
          <p className="text-xs font-semibold text-muted-foreground">رمز الربط</p>
          <p className="mt-1 font-mono text-4xl font-black tracking-[0.3em] text-primary tabular-nums" dir="ltr">{code.code}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hoursLeft(code.expires_at)} · يُستخدم مرة واحدة</p>
          <div className="mt-3 flex justify-center gap-2">
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-primary/40">
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}{copied ? 'نُسخ' : 'انسخ'}
            </button>
            <button type="button" onClick={make} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-primary/40 disabled:opacity-60">
              <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />رمز جديد
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={make} disabled={busy}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-5 py-2.5 text-sm font-bold text-primary-foreground shadow disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} أنشئ رمز ربط
        </button>
      )}

      {parents && parents.length > 0 && (
        <ul className="mt-4 space-y-2">
          {parents.map((p) => (
            <li key={p.parent_user_id} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-success/10 text-success"><ShieldCheck className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{p.name}</span>
                <span className="text-xs text-muted-foreground">مرتبط منذ {fmtDate(p.linked_at)}</span>
              </span>
              <button type="button" onClick={() => remove(p)} className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`إلغاء ربط ${p.name}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Parent side: enter the child's code. */
export function RedeemCodeForm({ parentName, onLinked, compact }: { parentName?: string; onLinked: (r: Extract<RedeemResult, { ok: true }>) => void; compact?: boolean }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const digits = code.replace(/[^0-9٠-٩]/g, '').slice(0, 6);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (digits.length !== 6) { setError('الرمز 6 أرقام.'); return; }
    if (parentName !== undefined && !parentName.trim()) { setError('اكتب اسمك أولاً.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await redeemLinkCode(digits, parentName?.trim() || undefined);
      if (r.ok) { toast.success(`رُبط حسابك بـ${r.name}`); setCode(''); onLinked(r); }
      else setError(LINK_ERRORS[(r as { reason: string }).reason] ?? 'تعذّر الربط.');
    } catch (err) {
      setError(String((err as Error).message).slice(0, 160));
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className={cn('space-y-3', !compact && 'text-center')}>
      <label className="block text-sm font-semibold">
        رمز الربط من حساب ابنك
        <input
          value={digits}
          onChange={(e) => { setCode(e.target.value); setError(null); }}
          inputMode="numeric"
          autoComplete="one-time-code"
          dir="ltr"
          placeholder="••••••"
          aria-invalid={!!error}
          className={cn('mt-2 w-full rounded-2xl border bg-background px-4 py-3 text-center font-mono text-3xl font-black tracking-[0.4em] tabular-nums outline-none transition-colors focus:border-primary/60',
            error ? 'border-destructive/60' : 'border-border')}
        />
      </label>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <button type="submit" disabled={busy || digits.length !== 6}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-brand-from to-brand-to px-6 py-2.5 text-sm font-bold text-primary-foreground shadow disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} اربط
      </button>
      {!compact && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          يفتح ابنك جسر التواصل من حسابه ← «ولي أمري» ← «أنشئ رمز ربط». الرمز صالح 48 ساعة ولمرة واحدة.
        </p>
      )}
    </form>
  );
}
