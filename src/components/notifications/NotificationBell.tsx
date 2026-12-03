import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, BookOpenCheck, CheckCheck, FileBarChart, Link2, Mail, NotebookPen, Trophy, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const db = supabase as unknown as SupabaseClient;

interface Item { id: number; kind: string; title: string; body: string | null; link: string | null; created_at: string; read_at: string | null }

const ICON: Record<string, LucideIcon> = {
  assignment: BookOpenCheck, note: NotebookPen, message: Mail, alert: AlertTriangle, weekly_report: FileBarChart, parent_link: Link2, challenge: Trophy,
};

function ago(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return 'الآن';
  if (m < 60) return `قبل ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} س`;
  const d = Math.round(h / 24);
  return d < 7 ? `قبل ${d} أيام` : new Date(iso).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short' });
}

/** The signed-in user's inbox (user_notifications): new homework, notes, private messages, alerts, weekly reports. */
export function NotificationBell({ userId, className }: { userId: string; className?: string }) {
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const [list, count] = await Promise.all([
      db.from('user_notifications').select('*').order('created_at', { ascending: false }).limit(20),
      db.from('user_notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
    ]);
    if (!list.error) setItems((list.data ?? []) as Item[]);
    if (!count.error) setUnread(count.count ?? 0);
  }, []);

  useEffect(() => {
    void load();
    const ch = supabase.channel(`inbox-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_notifications', filter: `user_id=eq.${userId}` }, (p) => {
        const n = p.new as Item;
        setItems((xs) => [n, ...xs.filter((x) => x.id !== n.id)].slice(0, 20));
        setUnread((u) => u + 1);
        toast(n.title, { description: n.body ?? undefined, action: n.link ? { label: 'افتح', onClick: () => navigate(n.link!) } : undefined });
        if (n.kind === 'message') new Audio('/message-notification.mp3').play().catch(() => {});
      })
      // A new message in an unread conversation updates its notification instead of adding one.
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'user_notifications', filter: `user_id=eq.${userId}` }, () => { void load(); })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [userId, load, navigate]);

  async function markAll() {
    setItems((xs) => xs.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
    setUnread(0);
    await db.rpc('mark_notifications_read', { p_ids: null });
  }

  async function go(n: Item) {
    setOpen(false);
    if (!n.read_at) {
      setItems((xs) => xs.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      setUnread((u) => Math.max(0, u - 1));
      void db.rpc('mark_notifications_read', { p_ids: [n.id] });
    }
    if (n.link) navigate(n.link);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn('relative rounded-xl p-2 text-foreground transition-colors hover:bg-muted', className)}
          aria-label={unread ? `الإشعارات، ${unread} غير مقروءة` : 'الإشعارات'}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground tabular-nums">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" dir="rtl" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-bold">الإشعارات</p>
          {unread > 0 && (
            <button type="button" onClick={markAll} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              <CheckCheck className="h-3.5 w-3.5" /> علّم الكل كمقروء
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">لا إشعارات بعد.</p>
        ) : (
          <ul className="max-h-[60vh] overflow-y-auto py-1">
            {items.map((n) => {
              const Icon = ICON[n.kind] ?? Bell;
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => go(n)} className={cn('flex w-full gap-3 px-4 py-3 text-start transition-colors hover:bg-muted', !n.read_at && 'bg-primary/5')}>
                    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', n.kind === 'alert' ? 'bg-warning/10 text-warning' : 'bg-accent text-accent-foreground')}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm leading-snug', !n.read_at ? 'font-bold' : 'font-medium')}>{n.title}</span>
                      {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>}
                      <span className="mt-1 block text-[11px] text-muted-foreground">{ago(n.created_at)}</span>
                    </span>
                    {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="غير مقروء" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
