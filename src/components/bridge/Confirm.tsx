import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Ask { title: string; text?: string; confirm?: string; destructive?: boolean }
type ConfirmFn = (ask: Ask) => Promise<boolean>;

const Ctx = createContext<ConfirmFn | null>(null);

/** `const confirm = useConfirm(); if (!(await confirm({ title: 'حذف؟' }))) return;` — the system dialog instead of window.confirm. */
export function useConfirm(): ConfirmFn {
  const fn = useContext(Ctx);
  // Outside the provider fall back to the browser dialog rather than silently doing nothing.
  return fn ?? (async (a) => window.confirm(a.title));
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((a) => new Promise((resolve) => { resolver.current = resolve; setAsk(a); }), []);
  const close = (v: boolean) => { resolver.current?.(v); resolver.current = null; setAsk(null); };

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <AlertDialog open={!!ask} onOpenChange={(o) => { if (!o) close(false); }}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>{ask?.title}</AlertDialogTitle>
            {ask?.text && <AlertDialogDescription>{ask.text}</AlertDialogDescription>}
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel onClick={() => close(false)}>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={() => close(true)} className={cn(ask?.destructive !== false && buttonVariants({ variant: 'destructive' }))}>
              {ask?.confirm ?? 'حذف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Ctx.Provider>
  );
}
