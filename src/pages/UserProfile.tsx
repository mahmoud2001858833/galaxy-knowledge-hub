import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, BookOpenCheck, Brain, Calendar, CheckCircle2, ChevronLeft, ClipboardList, Edit3, Flame, FlaskConical,
  GraduationCap, HeartHandshake, Images, Loader2, MessageSquare, PlayCircle, Puzzle, School, Shield, Sparkles, Swords, Target,
  Timer, TrendingDown, TrendingUp, Trophy, UserRound, Users, XCircle, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { PageShell } from '@/components/layout/PageShell';
import { SEO } from '@/components/SEO';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useBridgeAccount } from '@/components/bridge/useBridgeAccount';
import { classLabel } from '@/components/bridge/model';
import { fetchClassAlerts, fetchGrowth } from '@/lib/learning/events';
import {
  ammanToday, heatmap, KIND_AR, rankOf, recommendations, streak, unitStats, weekSummary, type EventKind, type GrowthData,
} from '@/lib/learning/growth';
import { toolPathForUnit } from '@/features/science-lab/toolPath';
import { listChallenges, type ChallengeRow } from '@/features/challenges/api';
import { useTeamRoles } from '@/components/team/teamApi';
import { TeamDashboard, teamTabsFor } from '@/components/team/TeamPortal';
import { DayOffMemberNotice } from '@/components/team/DayOffControls';

/**
 * /profile: the student's and teacher's own profile. Everything here comes from real records
 * (profiles, learning_events via growth_profile(), user_solved_puzzles, challenges, the bridge tables);
 * no sample numbers. Team members also get their role dashboards as extra tabs.
 */

const db = supabase as unknown as SupabaseClient;
const AVATARS = ['🚀', '⚛️', '🧪', '🤖', '🧬', '📐', '🎨', '📚', '🔭', '🌍', '💡', '🦅'];
const EXTRA_KEY = (id: string) => `galaxy_user_extra_${id}`;

interface Me {
  id: string; email: string; name: string; username: string; avatar: string | null; bio: string;
  score: number; solvedPuzzles: number; joinedAt: string | null;
}
interface SolvedPuzzle { id: string; subject: string; solved_at: string; is_correct: boolean | null; title: string; points: number; difficulty: string }

const KIND_ICON: Record<EventKind, LucideIcon> = {
  exam_answer: ClipboardList, puzzle: Puzzle, sim_quiz: FlaskConical, video: PlayCircle, review: Brain,
  challenge: Swords, assignment: BookOpenCheck, lab: FlaskConical,
};
const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `قبل ${Math.max(1, Math.round(s / 60))} د`;
  if (s < 86400) return `قبل ${Math.round(s / 3600)} س`;
  if (s < 86400 * 7) return `قبل ${Math.round(s / 86400)} يوم`;
  return new Date(iso).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short' });
};

/* ───────── small pieces ───────── */
const Stat: React.FC<{ icon: LucideIcon; label: string; value: React.ReactNode; hint?: string; tone?: string }> = ({ icon: Icon, label, value, hint, tone = '--primary' }) => (
  <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `hsl(var(${tone}) / 0.12)`, color: `hsl(var(${tone}))` }}><Icon className="h-4.5 w-4.5" /></span>
    </div>
    <p className="mt-2 font-brand text-3xl font-black tabular-nums text-foreground">{value}</p>
    {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const Card: React.FC<{ title: string; icon: LucideIcon; action?: { label: string; to: string }; children: React.ReactNode; className?: string }> = ({ title, icon: Icon, action, children, className }) => (
  <section className={cn('rounded-3xl border border-border bg-card p-5 shadow-sm', className)}>
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-black text-card-foreground"><Icon className="h-5 w-5 text-primary" />{title}</h2>
      {action && <Link to={action.to} className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">{action.label}<ArrowLeft className="h-3.5 w-3.5" /></Link>}
    </div>
    {children}
  </section>
);

const Empty: React.FC<{ text: string; to?: string; cta?: string }> = ({ text, to, cta }) => (
  <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
    <p>{text}</p>
    {to && cta && <Link to={to} className="mt-3 inline-flex items-center gap-1 rounded-2xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90">{cta}<ArrowLeft className="h-3.5 w-3.5" /></Link>}
  </div>
);

/** 12-week activity heatmap (GitHub-style), RTL: most recent week on the left. */
const Heatmap: React.FC<{ cells: { d: string; n: number }[] }> = ({ cells }) => {
  const max = Math.max(1, ...cells.map((c) => c.n));
  const weeks: { d: string; n: number }[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex w-max gap-1" dir="ltr" role="img" aria-label="خريطة نشاطك آخر ١٢ أسبوع">
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col gap-1">
            {w.map((c) => (
              <span key={c.d} title={`${c.d}: ${c.n} نشاط`} className="h-3.5 w-3.5 rounded-[4px]"
                style={{ background: c.n ? `hsl(var(--primary) / ${0.2 + 0.8 * (c.n / max)})` : 'hsl(var(--secondary))' }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ───────── page ───────── */
type Tab = 'overview' | 'activity' | 'growth' | 'puzzles' | 'challenges' | 'bridge' | `team:${string}`;

const UserProfile: React.FC = () => {
  const { account } = useBridgeAccount();
  const team = useTeamRoles();
  const teamTabs = teamTabsFor(team.roles);
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [growth, setGrowth] = useState<GrowthData | null>(null);
  const [puzzles, setPuzzles] = useState<SolvedPuzzle[] | null>(null);
  const [challenges, setChallenges] = useState<ChallengeRow[] | null>(null);
  const [alerts, setAlerts] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', avatar: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setMe(null); return; }
      const { data: p } = await db.from('profiles').select('full_name, username, avatar_url, score, solved_puzzles').eq('id', user.id).maybeSingle();
      let extra: { bio?: string; avatar_url?: string } = {};
      try { extra = JSON.parse(localStorage.getItem(EXTRA_KEY(user.id)) || '{}'); } catch { /* ignore */ }
      const m: Me = {
        id: user.id, email: user.email ?? '',
        name: p?.full_name || (user.user_metadata?.full_name as string) || (user.email ?? '').split('@')[0],
        username: p?.username || (user.email ?? '').split('@')[0],
        avatar: extra.avatar_url || p?.avatar_url || null,
        bio: extra.bio || '',
        score: p?.score ?? 0, solvedPuzzles: p?.solved_puzzles ?? 0, joinedAt: user.created_at ?? null,
      };
      setMe(m);
      setForm({ name: m.name, bio: m.bio, avatar: m.avatar && !m.avatar.startsWith('http') ? m.avatar : '' });

      fetchGrowth().then(setGrowth).catch(() => setGrowth(null));
      listChallenges().then(setChallenges).catch(() => setChallenges([]));
      const { data: sp } = await db.from('user_solved_puzzles').select('id, puzzle_id, subject, solved_at, is_correct').eq('user_id', user.id).order('solved_at', { ascending: false }).limit(40);
      const ids = [...new Set((sp ?? []).map((r) => r.puzzle_id as string))];
      const { data: pz } = ids.length ? await db.from('subject_puzzles').select('id, title, points, difficulty').in('id', ids) : { data: [] };
      const byId = new Map((pz ?? []).map((x) => [x.id as string, x]));
      setPuzzles((sp ?? []).map((r) => {
        const q = byId.get(r.puzzle_id as string);
        return { id: r.id as string, subject: r.subject as string, solved_at: r.solved_at as string, is_correct: r.is_correct as boolean | null, title: (q?.title as string) ?? 'لغز', points: (q?.points as number) ?? 0, difficulty: (q?.difficulty as string) ?? '' };
      }));
    })().catch(() => setMe(null));
  }, []);

  const isTeacher = !!account?.teacher;
  useEffect(() => { if (isTeacher) fetchClassAlerts().then((a) => setAlerts(a.length)).catch(() => setAlerts(null)); }, [isTeacher]);

  const today = ammanToday();
  const derived = useMemo(() => {
    if (!growth) return null;
    return {
      streak: streak(growth.daily, today),
      week: weekSummary(growth.daily, today),
      heat: heatmap(growth.daily, today, 84),
      units: unitStats(growth.units),
      recs: recommendations(growth, today, toolPathForUnit).slice(0, 3),
    };
  }, [growth, today]);

  const save = async () => {
    if (!me) return;
    setSaving(true);
    try {
      const name = form.name.trim() || me.name;
      const { error } = await db.from('profiles').update({ full_name: name }).eq('id', me.id);
      if (error) throw error;
      localStorage.setItem(EXTRA_KEY(me.id), JSON.stringify({ bio: form.bio.trim(), avatar_url: form.avatar || undefined }));
      setMe({ ...me, name, bio: form.bio.trim(), avatar: form.avatar || me.avatar });
      setEditing(false);
      toast.success('انحفظ ملفك');
    } catch { toast.error('تعذّر الحفظ، جرّب كمان مرة'); } finally { setSaving(false); }
  };

  if (me === undefined) return <PageShell><div className="grid h-96 place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></PageShell>;
  if (me === null) {
    return (
      <PageShell>
        <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-8 text-center">
          <UserRound className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-3 font-bold">سجّل دخولك لتشوف ملفك.</p>
          <Link to="/auth?returnUrl=%2Fprofile" className="mt-4 inline-flex rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">تسجيل الدخول</Link>
        </div>
      </PageShell>
    );
  }

  const rank = rankOf(me.score);
  const roles = [
    account?.student && { label: 'طالب', icon: GraduationCap },
    account?.teacher && { label: 'معلم', icon: School },
    account?.parent && { label: 'ولي أمر', icon: HeartHandshake },
    ...team.roles.slice(0, 2).map(() => ({ label: 'فريق المنصة', icon: Shield })),
  ].filter(Boolean).filter((r, i, a) => a.findIndex((x) => x && r && x.label === r.label) === i) as { label: string; icon: LucideIcon }[];
  const place = account?.teacher
    ? [account.teacher.subject_taught, account.teacher.school_name].filter(Boolean).join(' · ')
    : account?.student ? `${account.student.grade} (${account.student.section}) · ${account.student.school_name}` : '';
  const doneChallenges = (challenges ?? []).filter((c) => c.my_status === 'done');
  const openChallenges = (challenges ?? []).filter((c) => c.can_play && c.my_status !== 'done' && new Date(c.ends_at).getTime() > Date.now());
  const counts = growth?.counts;

  const TABS: { id: Tab; label: string; icon: LucideIcon; show: boolean }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: Sparkles, show: true },
    { id: 'activity', label: 'سجل النشاط', icon: Activity, show: true },
    { id: 'growth', label: 'ملف النمو', icon: TrendingUp, show: true },
    { id: 'puzzles', label: 'الألغاز', icon: Puzzle, show: true },
    { id: 'challenges', label: 'التحديات', icon: Trophy, show: true },
    { id: 'bridge', label: 'جسر التواصل', icon: MessageSquare, show: true },
  ];

  return (
    <PageShell>
      <SEO title="ملفي | آفاق العلم" description="ملفك الشخصي في آفاق العلم: نشاطاتك، ملف النمو، الألغاز، التحديات وجسر التواصل." canonicalUrl="/profile" noindex />

      {/* hero */}
      <section className="afaq-on-color relative mb-6 overflow-hidden rounded-[2.5rem] px-6 py-8 text-white sm:px-10 sm:py-10"
        style={{ background: 'linear-gradient(120deg, hsl(var(--brand-from)), hsl(var(--brand-to)))' }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_80%)]">
          <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
        </span>
        <nav aria-label="مسار الصفحة" className="relative mb-5 flex items-center gap-1.5 text-xs text-white/80">
          <Link to="/" className="hover:text-white">الرئيسية</Link><ChevronLeft className="h-3 w-3" aria-hidden /><span className="text-white">ملفي</span>
        </nav>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <span className="grid h-28 w-28 place-items-center overflow-hidden rounded-[2rem] bg-white/20 text-5xl ring-4 ring-white/30 backdrop-blur">
              {me.avatar?.startsWith('http') ? <img src={me.avatar} alt="" className="h-full w-full object-cover" /> : me.avatar || <span className="font-brand font-black">{me.name.slice(0, 1)}</span>}
            </span>
            <span className="absolute -bottom-2 -left-2 rounded-full bg-gold px-2.5 py-1 text-xs font-black text-gold-foreground shadow">مستوى {rank.level}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              {roles.map((r) => <span key={r.label} className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold"><r.icon className="h-3.5 w-3.5" />{r.label}</span>)}
            </div>
            <h1 className="mt-2 truncate text-3xl font-black sm:text-4xl">{me.name}</h1>
            {place && <p className="mt-1 text-sm text-white/85">{place}</p>}
            {me.bio && <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90">{me.bio}</p>}
            <div className="mt-4 max-w-md">
              <div className="mb-1 flex justify-between text-xs font-bold text-white/90">
                <span>{rank.title}</span>
                <span>{rank.next === null ? 'أعلى رتبة' : `${me.score} / ${rank.next} نقطة`}</span>
              </div>
              <span className="block h-2.5 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-white transition-all duration-700" style={{ width: `${rank.progress}%` }} /></span>
            </div>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 self-start rounded-2xl bg-white/20 px-4 py-2 text-sm font-bold ring-1 ring-white/30 transition hover:bg-white/30">
            <Edit3 className="h-4 w-4" /> عدّل ملفي
          </button>
        </div>
      </section>

      {/* stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Sparkles} label="نقاطي" value={me.score} hint={rank.title} />
        <Stat icon={Flame} label="أيام متتالية" value={derived?.streak ?? '—'} hint={derived?.streak ? 'كمّل لا تكسرها!' : 'ابدأ اليوم سلسلة جديدة'} tone="--gold" />
        <Stat icon={Activity} label="نشاطات هالأسبوع" value={derived?.week.activities ?? '—'} hint={derived ? `${derived.week.activeDays} أيام نشاط · ${derived.week.minutes} دقيقة` : undefined} tone="--chart-4" />
        <Stat icon={Target} label="دقة الإجابات" value={derived?.week.acc != null ? `${derived.week.acc}%` : '—'} hint="آخر ٧ أيام" tone="--success" />
      </div>

      {/* tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {[...teamTabs.map((t) => ({ id: `team:${t.id}` as Tab, label: t.label, icon: Shield, show: true })), ...TABS].filter((t) => t.show).map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn('inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition',
              tab === t.id ? 'bg-primary text-primary-foreground shadow' : 'border border-border bg-card text-muted-foreground hover:text-foreground')}>
            <t.icon className="h-4 w-4" />{t.label}
          </button>
        ))}
      </div>

      {!tab.startsWith('team:') && team.userId && team.roles.length > 0 && <DayOffMemberNotice me={team.userId} roles={team.roles} windowKey="profile" />}
      {tab.startsWith('team:') && team.userId && <TeamDashboard tab={tab.slice(5)} me={team.userId} roles={team.roles} />}

      <div key={tab} className="afaq-panel-in">
        {tab === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="نشاطك آخر ١٢ أسبوع" icon={Calendar} className="lg:col-span-2" action={{ label: 'ملف النمو كامل', to: '/growth' }}>
              {derived ? (
                <>
                  <Heatmap cells={derived.heat} />
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                    {[
                      ['تجارب', counts?.labs], ['أسئلة محاكاة', counts?.sim_quiz], ['مراجعات', counts?.reviews],
                      ['فيديوهات', counts?.videos], ['امتحانات', counts?.exams], ['ألغاز صحيحة', counts?.puzzles_correct],
                    ].map(([l, v]) => (
                      <div key={l as string} className="rounded-2xl bg-secondary/70 p-2">
                        <p className="font-brand text-xl font-black text-foreground">{(v as number | undefined) ?? 0}</p>
                        <p className="text-[11px] text-muted-foreground">{l}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : growth === null ? <Empty text="لسا ما في نشاط مسجّل. جرّب تجربة أو لغز وبيبلش ملفك يتعبّى." to="/labs" cta="افتح المختبر" /> : <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />}
            </Card>

            {isTeacher ? (
              <Card title="صفوفي" icon={School} action={{ label: 'لوحة المعلم', to: '/teacher-dashboard' }}>
                <div className="flex flex-wrap gap-1.5">
                  {account!.teacher!.classes.map((c) => <span key={classLabel(c)} className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{classLabel(c)}</span>)}
                </div>
                <p className="mt-4 text-sm text-muted-foreground">{alerts === null ? '…' : alerts === 0 ? 'ما في تنبيهات على طلابك هلأ.' : `في ${alerts} تنبيه على طلابك بحاجة متابعة.`}</p>
                <div className="mt-4 grid gap-2">
                  {[
                    { to: '/exams', label: 'أنشئ امتحان', icon: ClipboardList },
                    { to: '/challenges', label: 'مبارزة بين شعبك', icon: Swords },
                    { to: '/visual-library?role=teacher', label: 'صور الحصص', icon: Images },
                  ].map((a) => (
                    <Link key={a.to} to={a.to} className="flex items-center gap-2 rounded-2xl border border-border px-3 py-2 text-sm font-bold transition hover:border-primary/40"><a.icon className="h-4 w-4 text-primary" />{a.label}</Link>
                  ))}
                </div>
              </Card>
            ) : (
              <Card title="شو الخطوة الجاية؟" icon={Target}>
                {derived?.recs.length ? (
                  <ul className="space-y-3">
                    {derived.recs.map((r) => (
                      <li key={r.title} className="rounded-2xl bg-secondary/60 p-3">
                        <p className="text-sm font-black text-foreground">{r.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{r.why}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {r.actions.map((a) => <Link key={a.to} to={a.to} className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground">{a.label}</Link>)}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <Empty text={openChallenges.length ? `في ${openChallenges.length} تحدي مفتوح بستناك.` : 'جرّب تحدّي الأسبوع أو لغز اليوم.'} to="/challenges" cta="التحديات" />}
              </Card>
            )}

            <Card title="آخر نشاطاتك" icon={Activity} className="lg:col-span-2" action={{ label: 'ملف النمو', to: '/growth' }}>
              <RecentList growth={growth} limit={6} />
            </Card>
            <Card title="آخر الألغاز" icon={Puzzle} action={{ label: 'كل الألغاز', to: '/subject-puzzles' }}>
              <PuzzleList puzzles={puzzles} limit={4} />
            </Card>
          </div>
        )}

        {tab === 'activity' && <Card title="سجل النشاط" icon={Activity}><RecentList growth={growth} limit={60} /></Card>}

        {tab === 'growth' && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card title="وحدات متقنة" icon={TrendingUp}>
              {derived?.units.strong.length ? (
                <ul className="space-y-2">{derived.units.strong.map((u) => <UnitBar key={u.subject + u.unit} u={u} good />)}</ul>
              ) : <Empty text="لما تجاوب على أسئلة كافية بالوحدة بتظهر هون الوحدات اللي أتقنتها." />}
            </Card>
            <Card title="وحدات بدها مراجعة" icon={TrendingDown}>
              {derived?.units.weak.length ? (
                <ul className="space-y-2">{derived.units.weak.map((u) => <UnitBar key={u.subject + u.unit} u={u} />)}</ul>
              ) : <Empty text="ممتاز، ما في وحدة ضعيفة لحد هلأ." />}
            </Card>
            <Card title="آخر الامتحانات" icon={ClipboardList} className="md:col-span-2" action={{ label: 'ملف النمو كامل', to: '/growth' }}>
              {growth?.exams.length ? (
                <ul className="divide-y divide-border">
                  {growth.exams.slice(0, 8).map((e) => (
                    <li key={e.title + e.at} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="min-w-0"><span className="block truncate font-bold">{e.title}</span><span className="text-xs text-muted-foreground">{e.subject ?? ''} · {ago(e.at)}</span></span>
                      <span className="shrink-0 font-brand text-lg font-black tabular-nums">{e.score}/{e.total}</span>
                    </li>
                  ))}
                </ul>
              ) : <Empty text="ما قدّمت امتحانات على المنصة لسا." />}
            </Card>
          </div>
        )}

        {tab === 'puzzles' && (
          <Card title={`الألغاز (${me.solvedPuzzles} محلول)`} icon={Puzzle} action={{ label: 'حل لغز جديد', to: '/subject-puzzles' }}>
            <PuzzleList puzzles={puzzles} limit={40} />
          </Card>
        )}

        {tab === 'challenges' && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card title="بستناك" icon={Timer} action={{ label: 'كل التحديات', to: '/challenges' }}>
              {openChallenges.length ? (
                <ul className="space-y-2">{openChallenges.slice(0, 6).map((c) => <ChallengeLine key={c.id} c={c} />)}</ul>
              ) : <Empty text="ما في تحديات مفتوحة إلك هلأ." />}
            </Card>
            <Card title="خلّصتها" icon={CheckCircle2}>
              {doneChallenges.length ? (
                <ul className="space-y-2">{doneChallenges.slice(0, 12).map((c) => <ChallengeLine key={c.id} c={c} />)}</ul>
              ) : <Empty text="أول تحدي بتخلصه بيظهر هون مع علامتك." to="/challenges" cta="ابدأ تحدي" />}
            </Card>
          </div>
        )}

        {tab === 'bridge' && (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { on: !!account?.student, title: 'مساحة الطالب', text: account?.student ? `${account.student.grade} (${account.student.section})` : 'سجّل كطالب لتشوف واجباتك وملاحظات معلميك.', to: account?.student ? '/student-dashboard' : '/student-registration', icon: GraduationCap },
              { on: !!account?.teacher, title: 'مساحة المعلم', text: account?.teacher ? `${account.teacher.classes.length} شعبة` : 'سجّل كمعلم لتدير شعبك وواجباتك.', to: account?.teacher ? '/teacher-dashboard' : '/teacher-registration', icon: School },
              { on: !!account?.parent, title: 'مساحة ولي الأمر', text: account?.parent ? `${account.children.length} ${account.children.length === 1 ? 'ابن مربوط' : 'أبناء مربوطين'}` : 'اربط حساب ابنك وتابع تقدّمه.', to: account?.parent ? '/parent-dashboard' : '/parent-registration', icon: Users },
            ].map((s) => (
              <Link key={s.title} to={s.to} className={cn('group rounded-3xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md', s.on ? 'border-primary/40 bg-primary/5' : 'border-dashed border-border bg-card')}>
                <s.icon className={cn('h-8 w-8', s.on ? 'text-primary' : 'text-muted-foreground')} />
                <p className="mt-3 font-black text-foreground">{s.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">{s.on ? 'افتح' : 'سجّل'}<ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /></span>
              </Link>
            ))}
            <Link to="/community" className="flex items-center gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm md:col-span-3">
              <MessageSquare className="h-6 w-6 text-primary" />
              <span className="flex-1"><span className="block font-black">مجتمع الطلبة</span><span className="text-sm text-muted-foreground">اسأل وشارك زملاءك من كل المدارس</span></span>
              <ArrowLeft className="h-4 w-4 text-primary" />
            </Link>
          </div>
        )}
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>عدّل ملفك</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-bold text-muted-foreground">صورتك الرمزية</p>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((a) => (
                  <button key={a} type="button" onClick={() => setForm({ ...form, avatar: a })} aria-pressed={form.avatar === a}
                    className={cn('grid aspect-square place-items-center rounded-2xl text-2xl transition', form.avatar === a ? 'bg-primary/15 ring-2 ring-primary' : 'bg-secondary hover:bg-secondary/70')}>{a}</button>
                ))}
              </div>
            </div>
            <label className="block text-sm font-bold text-muted-foreground">الاسم
              <input className="mt-1 w-full rounded-2xl border border-border bg-secondary px-3 py-2.5 text-foreground outline-none focus:border-primary" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="block text-sm font-bold text-muted-foreground">نبذة قصيرة
              <textarea className="mt-1 w-full rounded-2xl border border-border bg-secondary px-3 py-2.5 text-foreground outline-none focus:border-primary" rows={3} maxLength={200} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="شو بتحب تتعلم؟" />
            </label>
            <button type="button" onClick={save} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} احفظ
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
};

/* ───────── lists ───────── */
function RecentList({ growth, limit }: { growth: GrowthData | null; limit: number }) {
  if (!growth) return <Empty text="لسا ما في نشاط مسجّل." to="/labs" cta="ابدأ بتجربة" />;
  if (!growth.recent.length) return <Empty text="لسا ما في نشاط مسجّل." to="/labs" cta="ابدأ بتجربة" />;
  return (
    <ol className="relative space-y-3 border-s-2 border-border ps-5">
      {growth.recent.slice(0, limit).map((r, i) => {
        const Icon = KIND_ICON[r.kind] ?? Activity;
        return (
          <li key={i} className="relative">
            <span className={cn('absolute -start-[31px] top-0.5 grid h-6 w-6 place-items-center rounded-full ring-4 ring-card',
              r.correct === true ? 'bg-success text-primary-foreground' : r.correct === false ? 'bg-destructive text-primary-foreground' : 'bg-primary text-primary-foreground')}>
              <Icon className="h-3 w-3" />
            </span>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm">
                <span className="font-bold text-foreground">{KIND_AR[r.kind]}</span>
                {r.subject && <span className="text-muted-foreground"> · {r.subject}</span>}
                {r.unit && <span className="text-muted-foreground"> · {r.unit}</span>}
                {r.correct === true && <CheckCircle2 className="ms-1 inline h-3.5 w-3.5 text-success" />}
                {r.correct === false && <XCircle className="ms-1 inline h-3.5 w-3.5 text-destructive" />}
              </p>
              <span className="shrink-0 text-xs text-muted-foreground">{ago(r.at)}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function PuzzleList({ puzzles, limit }: { puzzles: SolvedPuzzle[] | null; limit: number }) {
  if (puzzles === null) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />;
  if (!puzzles.length) return <Empty text="ما حليت ألغاز لسا." to="/subject-puzzles" cta="حل أول لغز" />;
  return (
    <ul className="space-y-2">
      {puzzles.slice(0, limit).map((p) => (
        <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-secondary/60 px-3 py-2">
          {p.is_correct === false ? <XCircle className="h-5 w-5 shrink-0 text-destructive" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-foreground">{p.title}</span>
            <span className="text-xs text-muted-foreground">{p.subject}{p.difficulty ? ` · ${p.difficulty}` : ''} · {ago(p.solved_at)}</span>
          </span>
          {p.is_correct !== false && p.points > 0 && <span className="shrink-0 rounded-full bg-gold/20 px-2 py-0.5 text-xs font-black text-foreground">+{p.points}</span>}
        </li>
      ))}
    </ul>
  );
}

function UnitBar({ u, good }: { u: { subject: string; unit: string; acc: number; g: number }; good?: boolean }) {
  return (
    <li>
      <div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate font-bold">{u.unit}<span className="font-normal text-muted-foreground"> · {u.subject}</span></span><span className="font-black tabular-nums">{u.acc}%</span></div>
      <span className="block h-2 overflow-hidden rounded-full bg-secondary"><span className={cn('block h-full rounded-full', good ? 'bg-success' : 'bg-warning')} style={{ width: `${u.acc}%` }} /></span>
    </li>
  );
}

function ChallengeLine({ c }: { c: ChallengeRow }) {
  return (
    <li>
      <Link to={`/challenges/${c.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary/60 px-3 py-2 text-sm transition hover:bg-secondary">
        <span className="min-w-0 truncate font-bold">{c.title}</span>
        {c.my_status === 'done'
          ? <span className="shrink-0 font-black tabular-nums text-success">{c.my_correct}/{c.my_total} · {c.my_score}</span>
          : <span className="shrink-0 text-xs font-bold text-primary">{c.my_status === 'started' ? 'أكمل' : 'ابدأ'}</span>}
      </Link>
    </li>
  );
}

export { UserProfile };
export default UserProfile;
