import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { cleanPath, DWELL_MS, recentTitle, rememberPage } from './recent';

/** The page this tab was opened on: its title is already set by its own HTML file (scripts/seo). */
const ENTRY = typeof window === 'undefined' ? '' : window.location.pathname;

/** Remembers the learning page a signed-in student stays on, for «تابع من حيث توقفت» on the home page. */
export function useRecentTracker(pathname: string) {
  useEffect(() => {
    const before = document.title;
    const first = pathname === ENTRY;
    const timer = window.setTimeout(async () => {
      // A page without a title of its own keeps the previous page's: don't record it under that name.
      const title = recentTitle(pathname, first || document.title !== before ? document.title : '');
      if (!title) return;
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (data.session) rememberPage(data.session.user.id, { path: cleanPath(pathname), title, at: Date.now() });
    }, DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);
}
