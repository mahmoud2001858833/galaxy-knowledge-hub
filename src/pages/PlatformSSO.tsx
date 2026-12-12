import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';

const PLATFORM_NAMES: Record<string, string> = {
  future: 'مستقبل الطلاب',
  mudam: 'مُدام',
  khuta: 'خطى التطوع',
  bayan: 'بيان',
};

function platformName(to: string): string {
  try {
    const u = new URL(to);
    if (u.pathname.startsWith('/khuta')) return PLATFORM_NAMES.khuta; // www.afaqalilm.com/khuta/
    if (u.pathname.startsWith('/bayan')) return PLATFORM_NAMES.bayan; // www.afaqalilm.com/bayan/
    return PLATFORM_NAMES[u.hostname.split('.')[0]] ?? u.hostname;
  } catch {
    return '';
  }
}

/** بيان is served from this very site (/bayan/) and reads the same session, so no one-time token is needed. */
function sameSiteTarget(to: string): string | null {
  try {
    const u = new URL(to);
    return u.origin === window.location.origin && /^\/bayan(\/|$)/.test(u.pathname) ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}

/**
 * /sso?to=<platform url> — one login for the connected platforms.
 * Not signed in → /auth, which returns here. Signed in → the platform-ai/sso route issues a
 * one-time token for that platform (only for our own domains) and we send the visitor back.
 */
const PlatformSSO = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const to = params.get('to') ?? '';
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate(`/auth?returnUrl=${encodeURIComponent(`/sso?to=${encodeURIComponent(to)}`)}`, { replace: true });
        return;
      }
      const local = sameSiteTarget(to);
      if (local) {
        if (!cancelled) window.location.replace(local);
        return;
      }
      const { data: res, error: fnError } = await supabase.functions.invoke('platform-ai/sso', { body: { to } });
      if (cancelled) return;
      if (fnError || !res?.url) {
        setError(res?.error ?? 'ما قدرنا نكمّل الدخول. ارجع للمنصة وجرّب مرة ثانية.');
        return;
      }
      window.location.replace(res.url);
    })();
    return () => {
      cancelled = true;
    };
  }, [to, navigate]);

  const name = platformName(to);
  return (
    <PageShell>
      <PageHeader
        title={name ? `الدخول إلى ${name}` : 'الدخول إلى منصاتنا'}
        description="حساب واحد لآفاق العلم وكل منصاتها."
        icon={ShieldCheck}
      />
      {error ? (
        <div className="max-w-md rounded-xl border border-border bg-card p-6 text-sm">
          <p className="mb-4 text-foreground">{error}</p>
          <Button variant="outline" onClick={() => navigate('/')}>الرجوع للرئيسية</Button>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          جارٍ تحويلك…
        </p>
      )}
    </PageShell>
  );
};

export default PlatformSSO;
