import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as unknown as SupabaseClient;
const CHANGED = 'khuta-admin-changed';

/** Call after a decision, so the count in the sidebar drops right away. */
export const khutaChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Initiatives + volunteer hours waiting for a decision (0 for anyone who is not a platform admin: RLS). */
export function useKhutaWaiting() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      const pending = (table: string) => db.from(table).select('id', { count: 'exact', head: true }).eq('status', 'pending');
      const [a, b] = await Promise.all([pending('volunteer_initiatives'), pending('volunteer_hours')]);
      if (alive) setCount((a.count ?? 0) + (b.count ?? 0));
    };
    void load();
    const timer = window.setInterval(load, 60_000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { setTimeout(() => { void load(); }, 0); });
    window.addEventListener(CHANGED, load);
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      subscription.unsubscribe();
      window.removeEventListener(CHANGED, load);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);
  return count;
}
