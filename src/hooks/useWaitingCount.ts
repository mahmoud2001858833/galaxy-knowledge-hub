import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as unknown as SupabaseClient;

/**
 * Rows with status 'pending' in these tables (0 for anyone who is not a platform admin: RLS).
 * Counts again every minute, and right away when `changedEvent` is dispatched on window.
 * @param tables comma-separated table names
 */
export function useWaitingCount(tables: string, changedEvent: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      const res = await Promise.all(
        tables.split(',').map((t) => db.from(t).select('id', { count: 'exact', head: true }).eq('status', 'pending')),
      );
      if (alive) setCount(res.reduce((n, r) => n + (r.count ?? 0), 0));
    };
    void load();
    const timer = window.setInterval(load, 60_000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { setTimeout(() => { void load(); }, 0); });
    window.addEventListener(changedEvent, load);
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      subscription.unsubscribe();
      window.removeEventListener(changedEvent, load);
      document.removeEventListener('visibilitychange', load);
    };
  }, [tables, changedEvent]);
  return count;
}
