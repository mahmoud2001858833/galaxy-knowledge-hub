import React, { useCallback, useEffect, useState } from 'react';
import { Award, Crown, School, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { BADGES } from '../ui';
import type { BadgeId } from '../api';
import { type AdminBadge, type AdminSeason, awardBadge, findUsers, fmtDate, getSeason, listBadges, revokeBadge } from './api';
import { Chip, Confirm, Empty, Spinner, errText } from './common';

const monthName = (s: string) => {
  const [y, m] = s.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('ar-JO', { month: 'long', year: 'numeric' });
};

// ── season ───────────────────────────────────────────────────────────────────
export function SeasonAdmin({ reloadKey }: { reloadKey: number }) {
  const [season, setSeason] = useState<string | null>(null);
  const [d, setD] = useState<AdminSeason | null>(null);
  useEffect(() => {
    setD(null);
    getSeason(season).then(setD).catch((e) => toast.error(errText(e)));
  }, [season, reloadKey]);

  if (!d) return <Spinner />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {d.seasons.map((s) => <Chip key={s} active={d.season === s} onClick={() => setSeason(s)}>{monthName(s)}</Chip>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h3 className="mb-2 flex items-center gap-1.5 font-black"><Crown className="h-4 w-4 text-primary" /> ترتيب الطلاب ({d.students.length})</h3>
          {d.students.length === 0 ? <Empty>ما في مشاركات بهالشهر.</Empty> : (
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr className="text-right"><th className="p-2">#</th><th className="p-2">الطالب</th><th className="p-2">المدرسة</th><th className="p-2">النقاط</th><th className="p-2">تحديات</th><th className="p-2">دقة</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {d.students.map((s) => (
                    <tr key={s.user_id} className={cn(s.rank <= 3 && 'bg-primary/5')}>
                      <td className="p-2 font-black tabular-nums">{s.rank}</td>
                      <td className="p-2"><p className="font-bold">{s.name}</p><p className="text-[11px] text-muted-foreground">يظهر: {s.public_name}</p></td>
                      <td className="p-2 text-xs">{s.school ?? '—'}</td>
                      <td className="p-2 font-black tabular-nums">{s.score}</td>
                      <td className="p-2 tabular-nums">{s.played}</td>
                      <td className="p-2 tabular-nums">{s.accuracy ?? '—'}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 font-black"><School className="h-4 w-4 text-primary" /> ترتيب المدارس</h3>
          {d.schools.length === 0 ? (
            <Empty>فاضي لحد ما الطلاب يسجّلوا مدرستهم بملف الطالب.</Empty>
          ) : (
            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {d.schools.map((s, i) => (
                <div key={s.name} className="flex items-center justify-between gap-2 p-3 text-sm">
                  <span><span className="ml-2 font-black text-primary">{i + 1}</span>{s.name}</span>
                  <span className="text-xs text-muted-foreground"><b className="text-foreground">{s.score}</b> · {s.players} طالب</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground">نقاط المدرسة = متوسط مجموع أفضل 5 طلاب فيها بالشهر.</p>
        </div>
      </div>
    </div>
  );
}

// ── badges ───────────────────────────────────────────────────────────────────
export function BadgesAdmin({ reloadKey }: { reloadKey: number }) {
  const [badge, setBadge] = useState<BadgeId | null>(null);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<AdminBadge[] | null>(null);

  const load = useCallback(() => {
    listBadges(badge, q.trim()).then(setRows).catch((e) => { toast.error(errText(e)); setRows([]); });
  }, [badge, q]);
  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q, reloadKey]);

  return (
    <div className="space-y-4">
      <AwardBadge onDone={load} />
      <div className="flex flex-wrap gap-1.5">
        <Chip active={badge === null} onClick={() => setBadge(null)}>كل الشارات</Chip>
        {(Object.keys(BADGES) as BadgeId[]).map((b) => <Chip key={b} active={badge === b} onClick={() => setBadge(b)}>{BADGES[b].label}</Chip>)}
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم الطالب أو التحدي…" className="h-10 rounded-xl pr-9" />
      </div>
      {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>ما في شارات.</Empty> : (
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((b) => {
            const B = BADGES[b.badge];
            return (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div className="flex items-center gap-2">
                  <B.icon className="h-5 w-5 text-primary" />
                  <div><p className="font-bold">{b.name}</p><p className="text-xs text-muted-foreground">{B.label}{b.challenge ? ` · ${b.challenge}` : ''} · {fmtDate(b.at)}</p></div>
                </div>
                <Confirm title="سحب الشارة؟" text={`بتنسحب شارة «${B.label}» من ${b.name}.`} action="اسحبها" destructive
                  onConfirm={async () => {
                    try { await revokeBadge(b.id); toast.success('انسحبت الشارة'); load(); } catch (e) { toast.error(errText(e)); }
                  }}>
                  <Button size="sm" variant="ghost" className="h-8 gap-1 text-destructive"><Trash2 className="h-3.5 w-3.5" /> سحب</Button>
                </Confirm>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AwardBadge({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<{ id: string; name: string; username: string | null; played: number }[]>([]);
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);
  const [badge, setBadge] = useState<BadgeId>('champion');
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user || q.trim().length < 2) { setUsers([]); return; }
    const t = setTimeout(() => findUsers(q.trim()).then(setUsers).catch(() => setUsers([])), 300);
    return () => clearTimeout(t);
  }, [q, user]);

  const give = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const r = await awardBadge(user.id, badge, notify);
      if (!r.ok) toast.info('عنده هالشارة من قبل');
      else { toast.success(`انعطت شارة «${BADGES[badge].label}» لـ ${user.name}`); setUser(null); setQ(''); onDone(); }
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-1.5 font-black"><Award className="h-4 w-4 text-primary" /> اعطِ شارة لطالب</h3>
      {user ? (
        <div className="flex items-center justify-between rounded-xl bg-muted/50 p-2 text-sm">
          <span className="font-bold">{user.name}</span>
          <Button size="sm" variant="ghost" onClick={() => setUser(null)}>غيّر</Button>
        </div>
      ) : (
        <div className="relative">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن الطالب بالاسم أو اسم المستخدم…" className="h-10" />
          {users.length > 0 && (
            <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-popover shadow-lg">
              {users.map((u) => (
                <button key={u.id} type="button" onClick={() => setUser(u)} className="flex w-full justify-between gap-2 p-2 text-right text-sm hover:bg-muted">
                  <span className="font-bold">{u.name}{u.username && <span className="mr-1 text-xs font-normal text-muted-foreground">@{u.username}</span>}</span>
                  <span className="text-xs text-muted-foreground">{u.played} تحدي</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(BADGES) as BadgeId[]).map((b) => <Chip key={b} active={badge === b} onClick={() => setBadge(b)}>{BADGES[b].label}</Chip>)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><Switch id="bnotify" checked={notify} onCheckedChange={setNotify} /><Label htmlFor="bnotify">ابعثله إشعار</Label></div>
        <Button disabled={!user || busy} onClick={give}>اعطِ الشارة</Button>
      </div>
    </div>
  );
}
