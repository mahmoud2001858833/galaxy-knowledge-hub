import React, { useState } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

export function Stat({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: React.ReactNode; hint?: string; tone?: 'warn' | 'ok' }) {
  return (
    <div className={cn('rounded-2xl border border-border bg-card p-4', tone === 'warn' && 'border-warning/50 bg-warning/5')}>
      <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
        <Icon className={cn('h-4 w-4', tone === 'warn' ? 'text-warning' : tone === 'ok' ? 'text-success' : 'text-primary')} />
        {label}
      </div>
      <p className="mt-2 text-2xl font-black tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-bold transition',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/50',
      )}
    >
      {children}
    </button>
  );
}

/** A button that asks before doing something that cannot be undone. */
export function Confirm({ title, text, action, onConfirm, children, destructive }: {
  title: string; text: string; action: string; onConfirm: () => Promise<unknown> | void; children: React.ReactNode; destructive?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={busy}>إلغاء</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className={cn(destructive && 'bg-destructive text-destructive-foreground hover:bg-destructive/90')}
            onClick={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="ml-1 h-4 w-4 animate-spin" />}
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

/** Turns a database error into a short Arabic message. */
export function errText(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/admins only/i.test(m)) return 'هذه العملية للأدمن فقط.';
  if (/end must be after/i.test(m)) return 'وقت النهاية لازم يكون بعد وقت البداية.';
  if (/not enough puzzles/i.test(m)) return 'ما في ألغاز كافية لهالمادة.';
  if (/not a valid multiple-choice|needs text/i.test(m)) return 'في سؤال ناقص: لازم نص، وخياران على الأقل، والإجابة الصحيحة.';
  if (/at least one question/i.test(m)) return 'التحدي لازم يضل فيه سؤال واحد على الأقل.';
  if (/time limit/i.test(m)) return 'مدة الحل من دقيقة لـ 60 دقيقة.';
  return m;
}
