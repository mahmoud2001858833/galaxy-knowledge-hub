import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity, AlertTriangle, Atom, Award, BookOpen, CalendarClock, CheckCircle2, ExternalLink, HelpCircle, Pause, Play, Plus,
  RefreshCw, Save, Terminal, Timer, Trophy, Users, XCircle, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { BADGES, KIND } from '../ui';
import type { BadgeId, ChallengeKind } from '../api';
import { JOB_LABEL, type Overview, type Settings, fmtDate, fmtDay, getOverview, runJob, saveSettings } from './api';
import { Confirm, Spinner, Stat, errText } from './common';
import { ChallengeManager, CreateSpecialDialog } from './ChallengeManager';
import { BadgesAdmin, SeasonAdmin } from './SeasonBadges';

/** /admin → «التحديات والمسابقات»: everything about challenges in one place. onOpenTab switches the admin
 * hub to another of its tabs (bridge, puzzles, simulations). */
export default function ChallengesAdmin({ onOpenTab }: { onOpenTab?: (tab: string) => void }) {
  const [o, setO] = useState<Overview | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState('overview');

  const load = useCallback(() => {
    getOverview().then(setO).catch((e) => toast.error(errText(e)));
  }, []);
  useEffect(load, [load]);
  const changed = () => { load(); setReloadKey((k) => k + 1); };
  const subjects = o?.puzzles.map((p) => p.subject).filter((s) => s !== 'بلا مادة') ?? [];

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-l from-brand-from to-brand-to p-5 text-primary-foreground">
        <div className="flex items-center gap-3">
          <Trophy className="h-7 w-7" />
          <div>
            <h2 className="text-xl font-black">التحديات والمسابقات</h2>
            <p className="text-xs opacity-90">تحكّم كامل: التحديات، الأسئلة والإجابات، المشاركين، الشارات، الموسم، والتشغيل التلقائي</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/challenges" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-foreground/15 px-3 text-xs font-bold">
            <ExternalLink className="h-3.5 w-3.5" /> صفحة الطلاب
          </a>
          <Button size="sm" variant="secondary" onClick={changed} className="h-9 gap-1.5 rounded-xl"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
          <Button size="sm" variant="secondary" onClick={() => setCreating(true)} className="h-9 gap-1.5 rounded-xl"><Plus className="h-3.5 w-3.5" /> تحدٍّ خاص</Button>
        </div>
      </div>

      {o?.settings.paused && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/50 bg-warning/10 p-3 text-sm">
          <span className="flex items-center gap-2 font-bold"><Pause className="h-4 w-4 text-warning" /> التحديات متوقفة: ما حدا بيقدر يبدأ تحدي، والتلقائي واقف.</span>
          <Button size="sm" onClick={() => saveSettings({ paused: false }).then(() => { toast.success('رجعت التحديات تشتغل'); changed(); }).catch((e) => toast.error(errText(e)))}>
            <Play className="ml-1 h-3.5 w-3.5" /> شغّلها
          </Button>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} dir="rtl">
        <TabsList className="flex h-auto flex-wrap justify-start">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="challenges">كل التحديات</TabsTrigger>
          <TabsTrigger value="season">الموسم والترتيب</TabsTrigger>
          <TabsTrigger value="badges">الشارات</TabsTrigger>
          <TabsTrigger value="settings">الإعدادات والتشغيل</TabsTrigger>
          <TabsTrigger value="more">باقي التحكم</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">{o ? <OverviewTab o={o} onChanged={changed} onGo={setTab} /> : <Spinner />}</TabsContent>
        <TabsContent value="challenges"><ChallengeManager subjects={subjects} reloadKey={reloadKey} onChanged={load} /></TabsContent>
        <TabsContent value="season"><SeasonAdmin reloadKey={reloadKey} /></TabsContent>
        <TabsContent value="badges"><BadgesAdmin reloadKey={reloadKey} /></TabsContent>
        <TabsContent value="settings">{o ? <SettingsTab o={o} onChanged={changed} /> : <Spinner />}</TabsContent>
        <TabsContent value="more"><MoreTab onOpenTab={onOpenTab} /></TabsContent>
      </Tabs>

      <CreateSpecialDialog open={creating} onOpenChange={setCreating} subjects={subjects} onCreated={() => { changed(); setTab('challenges'); }} />
    </div>
  );
}

// ── overview ─────────────────────────────────────────────────────────────────
function OverviewTab({ o, onChanged, onGo }: { o: Overview; onChanged: () => void; onGo: (t: string) => void }) {
  const max = Math.max(1, ...o.daily.map((d) => d.n));
  const pctComplete = o.students_total ? Math.round((100 * o.students_complete) / o.students_total) : 0;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={Play} label="تحديات مفتوحة" value={o.open} hint={`${o.upcoming} لم تبدأ · ${o.ended_30d} انتهت آخر 30 يوم`} />
        <Stat icon={Activity} label="تسليمات اليوم" value={o.entries_today} hint={`${o.entries_week} آخر 7 أيام · ${o.entries_total} الكل`} />
        <Stat icon={Users} label="طلاب شاركوا" value={o.players_total} hint={`${o.players_month} هالشهر · ${o.in_progress} بيحلّوا هلأ`} />
        <Stat icon={CheckCircle2} label="دقة الإجابات" value={o.accuracy === null ? '—' : `${o.accuracy}%`} hint={`${o.late} متأخر · ${o.disqualified} مستبعد`} />
      </div>

      {o.awaiting_finalize > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3 text-sm">
          <span>{o.awaiting_finalize} تحدي انتهى وبانتظار توزيع الشارات (بيصير تلقائياً كل ساعة).</span>
          <RunButton what="finalize" label="وزّعها هلأ" onDone={onChanged} />
        </div>
      )}

      <div className={cn('rounded-2xl border p-4 text-sm', o.students_complete < o.students_total || o.students_total === 0 ? 'border-warning/50 bg-warning/5' : 'border-border bg-card')}>
        <p className="flex items-center gap-2 font-black"><AlertTriangle className="h-4 w-4 text-warning" /> ترتيب الشعب والمدارس</p>
        <p className="mt-1 text-muted-foreground">
          {o.students_total === 0
            ? 'ما في ولا طالب مسجّل بملف الطالب (المدرسة والصف والشعبة). الترتيب الفردي شغّال، بس لوحات الشعب والمدارس رح تضل فاضية لحد ما يسجّلوا.'
            : `${o.students_complete} من ${o.students_total} طالب (${pctComplete}%) مسجّلين المدرسة والصف والشعبة. الباقي بيظهروا بالترتيب الفردي بس.`}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 lg:col-span-2">
          <p className="mb-3 font-black">التسليمات آخر 14 يوم</p>
          <div className="flex h-32 items-end gap-1.5">
            {o.daily.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.n} تسليم`}>
                <span className="text-[10px] tabular-nums text-muted-foreground">{d.n || ''}</span>
                <div className="w-full rounded-t bg-primary/80" style={{ height: `${Math.max(2, (100 * d.n) / max)}%` }} />
                <span className="text-[9px] text-muted-foreground">{fmtDay(d.day)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="font-black">حسب النوع</p>
          {(Object.keys(KIND) as ChallengeKind[]).map((k) => {
            const K = KIND[k];
            return <div key={k} className="flex justify-between text-sm"><span className="flex items-center gap-1.5"><K.icon className="h-4 w-4 text-primary" />{K.label}</span><b className="tabular-nums">{o.by_kind[k] ?? 0}</b></div>;
          })}
          <Button size="sm" variant="outline" className="w-full" onClick={() => onGo('challenges')}>افتح كل التحديات</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="mb-3 font-black">التشغيل التلقائي</p>
          <Jobs o={o} onChanged={onChanged} />
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="mb-2 font-black">الشارات الموزّعة</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(Object.keys(BADGES) as BadgeId[]).map((b) => {
                const B = BADGES[b];
                return <div key={b} className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2"><span className="flex items-center gap-1.5"><B.icon className="h-4 w-4 text-primary" />{B.label}</span><b className="tabular-nums">{o.badges[b] ?? 0}</b></div>;
              })}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="mb-2 font-black">أسئلة بنك الألغاز الصالحة للتحديات</p>
            <div className="space-y-1.5 text-sm">
              {o.puzzles.map((p) => (
                <div key={p.subject} className="flex justify-between">
                  <span>{p.subject}</span>
                  <span className={cn('tabular-nums', p.usable < o.settings.weekly_questions && 'font-bold text-warning')}>
                    {p.usable}{p.usable < o.settings.weekly_questions && ' (أقل من عدد أسئلة تحدي الأسبوع، ما بينعمله تحدي)'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RunButton({ what, label, onDone }: { what: 'weekly' | 'league' | 'finalize'; label: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const n = await runJob(what);
      toast.success(n ? (what === 'finalize' ? `انتهى ${n} تحدي وانوزعت شاراته` : `انعمل ${n} تحدي جديد`)
        : what === 'finalize' ? 'ما في تحديات منتهية بانتظار الإنهاء' : 'موجود من قبل لهالفترة، ما في شي جديد ينعمل');
      onDone();
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return <Button size="sm" variant="outline" disabled={busy} onClick={run} className="h-8 gap-1"><Play className="h-3 w-3" /> {label}</Button>;
}

function Jobs({ o, onChanged }: { o: Overview; onChanged: () => void }) {
  const run: Record<string, { what: 'weekly' | 'league' | 'finalize'; on: boolean }> = {
    'challenges-weekly': { what: 'weekly', on: o.settings.weekly_enabled },
    'challenges-league': { what: 'league', on: o.settings.league_enabled },
    'challenges-finalize': { what: 'finalize', on: true },
  };
  return (
    <div className="space-y-2">
      {o.jobs.map((j) => {
        const r = run[j.name];
        const ok = j.last_status === 'succeeded';
        const on = j.active && r?.on && !o.settings.paused;
        return (
          <div key={j.name} className="rounded-xl border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{JOB_LABEL[j.name] ?? j.name}</span>
              <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', on ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground')}>{on ? 'شغّال' : 'موقوف'}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                {j.last_run ? (ok ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <XCircle className="h-3.5 w-3.5 text-destructive" />) : <Timer className="h-3.5 w-3.5" />}
                {j.last_run ? `آخر تشغيل ${fmtDate(j.last_run)}${ok ? '' : ` · فشل: ${j.last_message ?? ''}`}` : 'ما اشتغل لسا'}
              </span>
              {r && <RunButton what={r.what} label="شغّله هلأ" onDone={onChanged} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── settings ─────────────────────────────────────────────────────────────────
function SettingsTab({ o, onChanged }: { o: Overview; onChanged: () => void }) {
  const [s, setS] = useState<Settings>(o.settings);
  const [busy, setBusy] = useState(false);
  useEffect(() => setS(o.settings), [o.settings]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(o.settings);

  const save = async (p: Partial<Settings> = s) => {
    setBusy(true);
    try {
      await saveSettings(p);
      toast.success('انحفظت الإعدادات');
      onChanged();
    } catch (e) {
      toast.error(errText(e).includes('check constraint') ? 'في رقم برّا الحدود المسموحة.' : errText(e));
    } finally {
      setBusy(false);
    }
  };

  const num = (k: keyof Settings, label: string, min: number, max: number, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`cs-${k}`}>{label}</Label>
      <Input id={`cs-${k}`} type="number" min={min} max={max} value={s[k] as number} onChange={(e) => set(k, +e.target.value as never)} />
      <p className="text-[11px] text-muted-foreground">{hint ?? `من ${min} لـ ${max}`}</p>
    </div>
  );
  const toggle = (k: keyof Settings, label: string, text: string) => (
    <div className="flex items-start justify-between gap-3">
      <div><p className="font-bold">{label}</p><p className="text-xs text-muted-foreground">{text}</p></div>
      <Switch checked={s[k] as boolean} onCheckedChange={(v) => set(k, v as never)} aria-label={label} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4', o.settings.paused ? 'border-warning/50 bg-warning/10' : 'border-border bg-card')}>
        <div>
          <p className="font-black">{o.settings.paused ? 'التحديات متوقفة' : 'التحديات شغّالة'}</p>
          <p className="text-xs text-muted-foreground">الإيقاف: ما حدا بيقدر يبدأ تحدي جديد، والإنشاء التلقائي ومبارزات المعلمين بيوقفوا. اللي بادئ بيقدر يكمّل ويسلّم.</p>
        </div>
        {o.settings.paused ? (
          <Button disabled={busy} onClick={() => save({ paused: false })}><Play className="ml-1 h-4 w-4" /> شغّل التحديات</Button>
        ) : (
          <Confirm title="إيقاف كل التحديات؟" text="الطلاب ما بيقدروا يبدأوا أي تحدي لحد ما ترجع تشغّلها." action="أوقفها" destructive onConfirm={() => save({ paused: true })}>
            <Button variant="outline" className="text-destructive"><Pause className="ml-1 h-4 w-4" /> إيقاف مؤقت</Button>
          </Confirm>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section icon={CalendarClock} title="تحدي الأسبوع">
          {toggle('weekly_enabled', 'إنشاء تلقائي كل سبت', 'تحدي لكل مادة فيها أسئلة كافية ببنك الألغاز.')}
          {num('weekly_questions', 'عدد الأسئلة', 3, 30)}
          {num('weekly_minutes', 'مدة الحل (دقائق)', 1, 60)}
        </Section>
        <Section icon={Trophy} title="دوري المدارس الشهري">
          {toggle('league_enabled', 'إنشاء تلقائي أول كل شهر', 'أسئلة مخلوطة من كل المواد.')}
          {num('league_questions', 'عدد الأسئلة', 3, 40)}
          {num('league_minutes', 'مدة الحل (دقائق)', 1, 60)}
          {num('league_top_n', 'ترتيب المدارس بمتوسط أفضل', 1, 50, 'عدد الطلاب اللي بينحسب متوسطهم لكل مدرسة')}
        </Section>
        <Section icon={Users} title="مبارزات المعلمين">
          {toggle('duels_enabled', 'المعلمين بيقدروا ينشئوا مبارزات', 'زر «مبارزة بين شعبي» بصفحة التحديات.')}
          {num('duel_daily_limit', 'حد المبارزات لكل معلم باليوم', 1, 100)}
        </Section>
      </div>
      <p className="text-xs text-muted-foreground">تغيير عدد الأسئلة أو المدة بينطبق على التحديات الجاية. التحديات الموجودة بتعدّلها من «كل التحديات».</p>
      <div className="flex gap-2">
        <Button disabled={!dirty || busy} onClick={() => save()} className="gap-1.5"><Save className="h-4 w-4" /> حفظ الإعدادات</Button>
        {dirty && <Button variant="ghost" onClick={() => setS(o.settings)}>تراجع</Button>}
      </div>
      {o.settings.updated_at && <p className="text-[11px] text-muted-foreground">آخر تعديل {fmtDate(o.settings.updated_at)}</p>}
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <p className="flex items-center gap-2 font-black"><Icon className="h-4 w-4 text-primary" />{title}</p>
      {children}
    </div>
  );
}

// ── the rest of what was built, where it is controlled ──────────────────────
function MoreTab({ onOpenTab }: { onOpenTab?: (tab: string) => void }) {
  const items: { icon: LucideIcon; title: string; text: string; tab?: string; href?: string; cta: string }[] = [
    { icon: Terminal, title: 'الجسر والطرفية وفريق العمل', text: 'حالة الجسر (متصل/غير متصل)، طلبات الموافقة على تعديلات الفريق، صلاحيات Claude وAntigravity لكل عضو وحدودهم، والمشاريع.', tab: 'terminal', cta: 'افتح الجسر' },
    { icon: HelpCircle, title: 'الألغاز ولوحة صدارتها', text: 'بنك الألغاز اللي منه بتنعمل أسئلة تحدي الأسبوع والدوري: إضافة، تعديل، حذف. أي لغز بتضيفه بيدخل بالتحديات الجاية.', tab: 'puzzles', cta: 'افتح الألغاز' },
    { icon: Atom, title: 'المختبرات والمحاكيات', text: 'فهرس كل المحاكيات وروابطها، ومنها المحاكيات اللي انضافلها بنك أسئلة.', tab: 'simulations', cta: 'افتح المحاكيات' },
    { icon: BookOpen, title: 'الطلاب والمدارس', text: 'بيانات الطلاب (المدرسة والصف والشعبة) اللي بيعتمد عليها ترتيب الشعب والمدارس.', tab: 'school-content', cta: 'افتح محتوى المدرسة' },
    { icon: Award, title: 'صفحة التحديات كما يراها الطالب', text: 'افتحها بحسابك لتجرّب تحدي أو تشوف اللوحة الحية.', href: '/challenges', cta: 'افتح الصفحة' },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((it) => (
        <div key={it.title} className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4">
          <div>
            <p className="flex items-center gap-2 font-black"><it.icon className="h-4 w-4 text-primary" />{it.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{it.text}</p>
          </div>
          {it.href ? (
            <a href={it.href} target="_blank" rel="noreferrer" className="inline-flex h-9 w-fit items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted">
              <ExternalLink className="h-4 w-4" /> {it.cta}
            </a>
          ) : (
            <Button size="sm" variant="outline" className="w-fit" disabled={!onOpenTab} onClick={() => it.tab && onOpenTab?.(it.tab)}>{it.cta}</Button>
          )}
        </div>
      ))}
    </div>
  );
}
