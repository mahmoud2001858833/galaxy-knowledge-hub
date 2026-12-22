import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, BookOpenCheck, CalendarDays, CheckCircle2, ClipboardCheck,
  Flame, Lightbulb, Loader2, Minus, Sprout, Target, Timer, TrendingUp,
} from 'lucide-react';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { fetchGrowth } from '@/lib/learning/events';
import {
  alertText, ammanToday, heatmap, KIND_AR, rankOf, recommendations, streak, subjectStats, unitStats, weeklySeries,
  type GrowthData, type SubjectStat,
} from '@/lib/learning/growth';
import { toolPathForUnit } from '@/features/science-lab/toolPath';

const chartConfig = {
  activities: { label: 'نشاط', color: 'hsl(var(--chart-1))' },
  acc: { label: 'الدقة %', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

const rel = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
function ago(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(s);
  if (abs < 3600) return rel.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rel.format(Math.round(s / 3600), 'hour');
  if (abs < 86400 * 30) return rel.format(Math.round(s / 86400), 'day');
  return rel.format(Math.round(s / (86400 * 30)), 'month');
}
const shortDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('ar-JO', { day: 'numeric', month: 'short' });

/** /growth — the student's growth profile; ?student=<id> lets their teacher or an admin open it. */
const Growth: React.FC = () => {
  const [params] = useSearchParams();
  const studentId = params.get('student') ?? undefined;
  const [data, setData] = useState<GrowthData | null>(null);
  const [err, setErr] = useState('');
  const today = useMemo(() => ammanToday(), []);

  useEffect(() => {
    let live = true;
    setData(null); setErr('');
    fetchGrowth(studentId)
      .then((d) => { if (live) setData(d); })
      .catch((e: Error) => { if (live) setErr(/not allowed/.test(e.message) ? 'لا تملك صلاحية عرض ملف هذا الطالب.' : 'تعذّر تحميل ملف النمو. حاول مجدداً.'); });
    return () => { live = false; };
  }, [studentId]);

  const view = useMemo(() => {
    if (!data) return null;
    const subjects = subjectStats(data.daily, today);
    const g30 = subjects.reduce((a, s) => a + s.g, 0);
    const c30 = subjects.reduce((a, s) => a + s.c, 0);
    return {
      streak: streak(data.daily, today),
      subjects,
      units: unitStats(data.units),
      weeks: weeklySeries(data.daily, today, 8).map((w) => ({ ...w, label: shortDate(w.start) })),
      cal: heatmap(data.daily, today, 84),
      recs: recommendations(data, today, toolPathForUnit),
      rank: rankOf(data.profile?.score ?? 0),
      activities30: subjects.reduce((a, s) => a + s.activities, 0),
      minutes30: subjects.reduce((a, s) => a + s.minutes, 0),
      acc30: g30 ? Math.round((100 * c30) / g30) : null,
      g30,
    };
  }, [data, today]);

  const self = !studentId;
  const name = data?.profile?.name || 'الطالب';

  return (
    <PageShell>
      <PageHeader icon={Sprout} title={self ? 'ملف نموّي' : `ملف نموّ ${name}`}
        description={self ? 'تقدّمك الحقيقي من امتحاناتك وألغازك وتجاربك ومراجعاتك، وما الذي تراجعه بعد ذلك.' : 'من نشاط الطالب الفعلي على المنصة.'}
        crumbs={[{ label: 'أدوات الطالب', to: '/tools' }, { label: 'ملف النمو' }]} />

      {err && <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-destructive">{err}</p>}
      {!data && !err && <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="جارٍ التحميل" /></div>}

      {data && view && (
        <div className="space-y-6">
          {/* Hero */}
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg sm:p-8">
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <div className="relative grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="space-y-3">
                <p className="text-sm font-semibold opacity-90">{data.student ? `${data.student.grade} ${data.student.section} · ${data.student.school}` : 'ملف النمو'}</p>
                <h2 className="text-2xl font-black sm:text-3xl">{view.rank.title}</h2>
                <div className="max-w-md space-y-1">
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
                    <motion.div className="h-full rounded-full bg-white" initial={{ width: 0 }} animate={{ width: `${view.rank.progress}%` }} transition={{ duration: 0.9, ease: 'easeOut' }} />
                  </div>
                  <p className="text-xs opacity-90">
                    {data.profile?.score ?? 0} نقطة{view.rank.next !== null ? ` · ${view.rank.next - (data.profile?.score ?? 0)} للمستوى ${view.rank.level + 1}` : ' · أعلى مستوى'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-5 py-4 backdrop-blur">
                <motion.div animate={view.streak ? { scale: [1, 1.15, 1] } : {}} transition={{ repeat: Infinity, duration: 1.8 }}>
                  <Flame className="h-10 w-10" aria-hidden />
                </motion.div>
                <div>
                  <div className="text-3xl font-black leading-none">{view.streak}</div>
                  <div className="text-xs opacity-90">{view.streak === 1 ? 'يوم متتالٍ' : 'أيام متتالية'}</div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Alerts */}
          {data.alerts.length > 0 && (
            <div className="space-y-2">
              {data.alerts.map((a) => (
                <div key={a.kind} role="status"
                  className={`flex items-start gap-3 rounded-2xl border p-4 ${a.severity === 'high' ? 'border-destructive/30 bg-destructive/5' : 'border-warning/40 bg-warning/10'}`}>
                  <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${a.severity === 'high' ? 'text-destructive' : 'text-warning'}`} />
                  <p className="text-sm leading-relaxed">{alertText(a, self ? 'student' : 'adult')}</p>
                </div>
              ))}
            </div>
          )}

          {!data.daily.length && !data.recent.length ? (
            <EmptyState self={self} />
          ) : (
            <>
              {/* Stat tiles */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Tile icon={Activity} label="نشاط آخر 30 يوماً" value={view.activities30} />
                <Tile icon={Target} label="دقة الإجابات" value={view.acc30 !== null ? `${view.acc30}%` : '—'} hint={view.g30 ? `من ${view.g30} إجابة مصحّحة` : 'لا إجابات مصحّحة بعد'} />
                <Tile icon={Timer} label="وقت التعلّم المسجّل" value={view.minutes30 ? `${view.minutes30} د` : '—'} />
                <Tile icon={BookOpenCheck} label="امتحانات أدّيتها" value={data.counts?.exams ?? 0} hint={`${data.counts?.puzzles_correct ?? 0} لغزاً محلولاً`} />
              </div>

              <div className="grid gap-6 lg:grid-cols-5">
                <Card className="lg:col-span-3" icon={TrendingUp} title="آخر 8 أسابيع">
                  <ChartContainer config={chartConfig} className="h-56 w-full">
                    <ComposedChart data={view.weeks} margin={{ left: 4, right: 4, top: 8 }}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} reversed />
                      <YAxis yAxisId="n" orientation="right" tickLine={false} axisLine={false} width={28} fontSize={11} allowDecimals={false} />
                      <YAxis yAxisId="p" orientation="left" domain={[0, 100]} tickLine={false} axisLine={false} width={32} fontSize={11} unit="%" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar yAxisId="n" dataKey="activities" fill="var(--color-activities)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                      <Line yAxisId="p" dataKey="acc" stroke="var(--color-acc)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls type="monotone" />
                    </ComposedChart>
                  </ChartContainer>
                </Card>
                <Card className="lg:col-span-2" icon={CalendarDays} title="آخر 12 أسبوعاً">
                  <Calendar cells={view.cal} />
                </Card>
              </div>

              {view.recs.length > 0 && (
                <Card icon={Lightbulb} title="ماذا أراجع الآن؟">
                  <div className="grid gap-3 md:grid-cols-2">
                    {view.recs.map((r) => (
                      <div key={r.title} className="space-y-2 rounded-2xl border border-border bg-muted/30 p-4">
                        <p className="font-bold">{r.title}</p>
                        <p className="text-sm text-muted-foreground">{r.why}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {r.actions.map((a) => <Button key={a.to + a.label} asChild size="sm" variant="outline"><Link to={a.to}>{a.label}</Link></Button>)}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {view.subjects.length > 0 && (
                <Card icon={Target} title="المواد">
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {view.subjects.map((s) => <SubjectCard key={s.subject} s={s} />)}
                  </div>
                </Card>
              )}

              {(view.units.weak.length > 0 || view.units.strong.length > 0) && (
                <div className="grid gap-6 md:grid-cols-2">
                  <Card icon={AlertTriangle} title="وحدات تحتاج مراجعة">
                    <UnitList units={view.units.weak} empty="لا وحدات ضعيفة في آخر 30 يوماً. أحسنت!" tone="weak" />
                  </Card>
                  <Card icon={CheckCircle2} title="وحدات أتقنتها">
                    <UnitList units={view.units.strong} empty="أجب عن 4 أسئلة أو أكثر في وحدة لنقيس إتقانك." tone="strong" />
                  </Card>
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-2">
                <Card icon={ClipboardCheck} title="آخر الامتحانات">
                  {data.exams.length ? (
                    <ul className="divide-y divide-border">
                      {data.exams.map((e, i) => {
                        const p = e.total ? Math.round((100 * e.score) / e.total) : null;
                        return (
                          <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{e.title}</p>
                              <p className="text-xs text-muted-foreground">{e.subject ?? ''} · {ago(e.at)}{e.pending ? ` · ${e.pending} بانتظار تصحيح المعلم` : ''}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${p === null ? 'bg-muted' : p >= 75 ? 'bg-success/15 text-success' : p >= 50 ? 'bg-warning/15 text-warning' : 'bg-destructive/10 text-destructive'}`}>
                              {e.score}/{e.total}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground">لم تؤدِّ امتحاناً إلكترونياً وأنت مسجّل الدخول بعد. <Link to="/join" className="font-semibold text-primary hover:underline">ادخل امتحاناً برمز</Link></p>}
                </Card>
                <Card icon={Activity} title="آخر نشاط">
                  <ul className="divide-y divide-border">
                    {data.recent.map((r, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          {r.correct === true ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : r.correct === false ? <Minus className="h-4 w-4 shrink-0 text-destructive" /> : <Activity className="h-4 w-4 shrink-0 text-muted-foreground" />}
                          <span className="truncate">{KIND_AR[r.kind]}{r.subject ? ` · ${r.subject}` : ''}{r.unit ? ` · ${r.unit}` : ''}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{ago(r.at)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                تُحسب الأرقام من نشاطك المسجَّل فقط{data.first_activity ? ` منذ ${new Date(data.first_activity).toLocaleDateString('ar-JO', { month: 'long', year: 'numeric' })}` : ''}. التدريب الذاتي (المحاكاة والمراجعة) لا يمنح نقاطاً.
              </p>
            </>
          )}
        </div>
      )}
    </PageShell>
  );
};

function Card({ icon: Icon, title, className = '', children }: { icon: React.ElementType; title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm ${className}`}>
      <h3 className="mb-4 flex items-center gap-2 font-bold"><Icon className="h-4 w-4 text-primary" />{title}</h3>
      {children}
    </section>
  );
}

function Tile({ icon: Icon, label, value, hint }: { icon: React.ElementType; label: string; value: React.ReactNode; hint?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{label}</div>
      <div className="mt-2 text-2xl font-black tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-muted-foreground">{hint}</div>}
    </motion.div>
  );
}

const LEVELS = ['bg-muted', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary'];
const level = (n: number) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : 4);

function Calendar({ cells }: { cells: { d: string; n: number }[] }) {
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const active = cells.filter((c) => c.n > 0).length;
  return (
    <div className="space-y-3">
      <div className="flex justify-between gap-1" dir="ltr" role="img" aria-label={`نشطت ${active} يوماً من آخر ${cells.length} يوماً`}>
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-1 flex-col gap-1">
            {w.map((c) => <div key={c.d} title={`${shortDate(c.d)}: ${c.n}`} className={`aspect-square w-full rounded-[4px] ${LEVELS[level(c.n)]}`} />)}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{active} يوماً نشطاً</span>
        <span className="flex items-center gap-1">أقل {LEVELS.map((l) => <span key={l} className={`h-3 w-3 rounded-[3px] ${l}`} />)} أكثر</span>
      </div>
    </div>
  );
}

function SubjectCard({ s }: { s: SubjectStat }) {
  const TrendIcon = s.trend === null ? null : s.trend > 2 ? ArrowUpRight : s.trend < -2 ? ArrowDownRight : Minus;
  const tone = s.trend === null ? '' : s.trend > 2 ? 'text-success' : s.trend < -2 ? 'text-destructive' : 'text-muted-foreground';
  return (
    <div className="rounded-2xl border border-border bg-muted/20 p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-bold">{s.subject}</span>
        <span className="text-xl font-black tabular-nums">{s.acc !== null ? `${s.acc}%` : '—'}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${s.acc ?? 0}%` }} />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{s.activities} نشاط · {s.g} إجابة مصحّحة</span>
        {TrendIcon && <span className={`flex items-center gap-0.5 font-semibold ${tone}`}><TrendIcon className="h-3.5 w-3.5" /><span dir="ltr">{s.trend! > 0 ? '+' : ''}{s.trend}</span></span>}
      </div>
    </div>
  );
}

function UnitList({ units, empty, tone }: { units: ReturnType<typeof unitStats>['weak']; empty: string; tone: 'weak' | 'strong' }) {
  if (!units.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {units.slice(0, 6).map((u) => (
        <li key={`${u.subject}|${u.unit}`} className="flex items-center justify-between gap-3 rounded-xl bg-muted/30 px-3 py-2">
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{u.unit}</span><span className="text-xs text-muted-foreground">{u.subject} · {u.g} إجابة</span></span>
          <span className={`shrink-0 text-sm font-bold tabular-nums ${tone === 'weak' ? 'text-destructive' : 'text-success'}`}>{u.acc}%</span>
        </li>
      ))}
    </ul>
  );
}

function EmptyState({ self }: { self: boolean }) {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
      <Sprout className="mx-auto h-12 w-12 text-primary" />
      <h3 className="mt-4 text-lg font-bold">{self ? 'ملفك ينتظر أول خطوة' : 'لا نشاط مسجّل لهذا الطالب بعد'}</h3>
      {self && (
        <>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">كل لغز تحله وامتحان تؤديه وتجربة تكملها يظهر هنا، مع نقاط قوتك وما تحتاج مراجعته.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild><Link to="/subject-puzzles">حلّ لغزاً</Link></Button>
            <Button asChild variant="outline"><Link to="/join">ادخل امتحاناً</Link></Button>
            <Button asChild variant="outline"><Link to="/labs">جرّب محاكاة</Link></Button>
          </div>
        </>
      )}
    </div>
  );
}

export default Growth;
