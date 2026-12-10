import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Compass, HelpCircle, History, Loader2, Lock, Play, Plus, Radio, Swords, Trophy, Users, XCircle } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { parseClasses, type ClassRef } from '@/components/bridge/model';
import {
  getBoard, getReview, getSeason, listChallenges, onChallengeActivity, startChallenge,
  type Board, type ChallengeRow, type Review, type Season, type StartResult, type SubmitResult,
} from '@/features/challenges/api';
import { ar, BADGES, elapsed, fmtClock, KIND, NOUN, ProgressRing, timeLeft } from '@/features/challenges/ui';
import { Leaderboard, Podium } from '@/features/challenges/Leaderboard';
import { ChallengeResult, PlayChallenge } from '@/features/challenges/PlayChallenge';
import { CreateChallengeDialog } from '@/features/challenges/CreateChallengeDialog';
import { ChallengesTour, tourSeen } from '@/features/challenges/ChallengesTour';

const db = supabase as unknown as SupabaseClient;
const CRUMBS = [{ label: 'الامتحانات والتقييم', to: '/exams' }];

interface TeacherInfo { classes: ClassRef[]; subject: string }

function useTeacher(): TeacherInfo | null {
  const [t, setT] = useState<TeacherInfo | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await db.from('teachers').select('grades_sections, subject_taught').eq('user_id', user.id).limit(1).maybeSingle();
      if (live && data) setT({ classes: parseClasses(data.grades_sections), subject: data.subject_taught ?? '' });
    })();
    return () => { live = false; };
  }, []);
  return t;
}

function Loading() {
  return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="جارٍ التحميل" /></div>;
}

// ── list ────────────────────────────────────────────────────────────────────
function ChallengeCard({ c, i }: { c: ChallengeRow; i: number }) {
  const K = KIND[c.kind];
  const open = new Date(c.ends_at).getTime() > Date.now();
  const done = c.my_status === 'done';
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
      <Link to={`/challenges/${c.id}`}
        className="group flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground"><K.icon className="h-3.5 w-3.5" />{K.label}</span>
          <ProgressRing value={1 - elapsed(c.starts_at, c.ends_at)} size={44} stroke={4} className={open ? 'text-primary' : 'text-muted-foreground'} label={`متبقٍ ${timeLeft(c.ends_at)}`}>
            <Clock className="h-3.5 w-3.5" />
          </ProgressRing>
        </div>
        <h3 className="mt-3 text-lg font-black leading-snug">{c.title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {ar(c.question_count, NOUN.q)} · {ar(Math.round(c.time_limit_s / 60), NOUN.min)}{c.kind === 'class_duel' && c.grade ? ` · ${c.grade}${c.sections?.length ? ` (${c.sections.join('، ')})` : ''}` : ''}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-sm">
          <span className="inline-flex items-center gap-1 text-muted-foreground"><Users className="h-4 w-4" />{c.entries_count}</span>
          {done ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-3 py-1 text-xs font-bold text-success"><CheckCircle2 className="h-3.5 w-3.5" />{c.my_correct}/{c.my_total} · {c.my_score}</span>
          ) : !open ? (
            <span className="text-xs font-semibold text-muted-foreground">انتهى · النتائج</span>
          ) : c.can_play ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground transition group-hover:gap-2">
              <Play className="h-3.5 w-3.5" />{c.my_status === 'started' ? 'أكمل' : 'ابدأ'} · {timeLeft(c.ends_at)}
            </span>
          ) : (
            <span className="text-xs font-semibold text-muted-foreground">لوحة الصدارة</span>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

function SeasonPanel({ s }: { s: Season }) {
  const me = s.students.find((x) => x.me);
  const earned = new Set(s.badges.map((b) => b.badge));
  const monthStart = new Date(new Date(s.ends_at).getTime() - 1);
  const start = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1).toISOString();
  const month = new Date(`${s.season}-15`).toLocaleDateString('ar-JO', { month: 'long', year: 'numeric' });
  return (
    <section className="grid gap-6 lg:grid-cols-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-6 text-primary-foreground shadow-lg lg:col-span-2">
        <div className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full bg-primary-foreground/10 blur-2xl" aria-hidden />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold opacity-90">موسم {month}</p>
            <p className="mt-2 text-4xl font-black tabular-nums">{me ? `#${me.rank}` : '—'}</p>
            <p className="text-sm opacity-90">{me ? `${me.score} نقطة من ${ar(me.played, NOUN.ch)}` : 'أنهِ تحدياً لتدخل ترتيب الموسم'}</p>
          </div>
          <ProgressRing value={1 - elapsed(start, s.ends_at)} size={84} stroke={7} className="text-primary-foreground" label={`ينتهي الموسم بعد ${timeLeft(s.ends_at)}`}>
            <div className="text-center"><p className="text-sm font-black leading-none">{timeLeft(s.ends_at)}</p><p className="mt-0.5 text-[10px] opacity-90">للنهاية</p></div>
          </ProgressRing>
        </div>
        <ul className="relative mt-5 grid grid-cols-5 gap-2" aria-label="شاراتي">
          {(Object.keys(BADGES) as (keyof typeof BADGES)[]).map((b) => {
            const B = BADGES[b]; const on = earned.has(b);
            return (
              <li key={b} title={`${B.label}: ${B.text}`} className="flex flex-col items-center gap-1 text-center">
                <motion.span initial={false} animate={on ? { scale: [0.8, 1.1, 1] } : {}}
                  className={cn('grid h-11 w-11 place-items-center rounded-2xl', on ? 'bg-primary-foreground text-primary shadow' : 'bg-primary-foreground/15 opacity-60')}>
                  {on ? <B.icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </motion.span>
                <span className="line-clamp-1 text-[10px] font-semibold opacity-90">{B.label}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-3">
        <h2 className="mb-4 flex items-center gap-2 font-black"><Trophy className="h-5 w-5 text-warning" />أبطال الموسم</h2>
        {s.students.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">لم يبدأ أحد الموسم بعد. أول تحدٍّ تنهيه يضعك في المقدمة.</p>
        ) : (
          <>
            <Podium top={s.students.filter((x) => x.rank <= 3).slice(0, 3).map((x) => ({ name: x.name, score: x.score, sub: ar(x.played, NOUN.ch), me: x.me }))} />
            <ol className="mt-4 space-y-1">
              {s.students.filter((x) => x.rank > 3).map((x) => (
                <li key={`${x.rank}-${x.name}`} className={cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm', x.me ? 'bg-primary/10 ring-1 ring-primary/30' : 'odd:bg-muted/40')}>
                  <span className="w-6 text-center font-black tabular-nums text-muted-foreground">{x.rank}</span>
                  <span className={cn('flex-1 truncate font-semibold', x.me && 'text-primary')}>{x.name}{x.me ? ' (أنت)' : ''}</span>
                  <span className="text-xs text-muted-foreground">{ar(x.played, NOUN.ch)}</span>
                  <span className="w-14 text-end font-black tabular-nums">{x.score}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}

function ChallengeList() {
  const navigate = useNavigate();
  const teacher = useTeacher();
  const [rows, setRows] = useState<ChallengeRow[] | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [err, setErr] = useState('');
  const [creating, setCreating] = useState(false);
  const [tour, setTour] = useState(() => !tourSeen());

  useEffect(() => {
    listChallenges().then(setRows).catch(() => { setErr('تعذّر تحميل التحديات. حاول مجدداً.'); setRows([]); });
    getSeason().then(setSeason).catch(() => setSeason(null));
  }, []);

  const now = Date.now();
  // open: what you can still play first (soonest deadline first), then the ones you finished or only follow
  const rank = (c: ChallengeRow) => (c.can_play && c.my_status !== 'done' ? 0 : 1);
  const open = (rows ?? []).filter((c) => new Date(c.ends_at).getTime() > now)
    .sort((a, b) => rank(a) - rank(b) || new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime());
  const ended = (rows ?? []).filter((c) => new Date(c.ends_at).getTime() <= now)
    .sort((a, b) => new Date(b.ends_at).getTime() - new Date(a.ends_at).getTime());
  const toPlay = open.filter((c) => rank(c) === 0).length;
  const Heading = ({ n, icon: Icon, title, sub }: { n: number; icon: React.ElementType; title: string; sub?: string }) => (
    <div className="mb-4 flex items-end gap-3">
      <span className="font-brand text-3xl font-black leading-none text-primary/30">{String(n).padStart(2, '0')}</span>
      <div>
        <h2 className="flex items-center gap-2 text-xl font-black"><Icon className="h-5 w-5 text-primary" />{title}</h2>
        {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );

  return (
    <PageShell>
      <PageHeader icon={Trophy} title="التحديات" crumbs={[...CRUMBS, { label: 'التحديات' }]}
        description="تحدّي كل أسبوع في كل مادة، مبارزات بين الشعب من معلميك، ودوري شهري بين المدارس. التصحيح على الخادم والترتيب حيّ."
        actions={(
          <div className="flex flex-wrap gap-2">
            {!tour && <Button variant="outline" onClick={() => setTour(true)} className="gap-1.5"><Compass className="h-4 w-4" />جولة تعريفية</Button>}
            {teacher && <Button onClick={() => setCreating(true)} className="gap-1.5"><Plus className="h-4 w-4" />مبارزة بين شعبي</Button>}
          </div>
        )} />

      {tour && <ChallengesTour onClose={() => setTour(false)} />}

      {err && <p role="alert" className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-destructive">{err}</p>}
      {rows === null ? <Loading /> : (
        <div className="space-y-12">
          <section>
            <Heading n={1} icon={Radio} title="مفتوحة الآن" sub={toPlay ? `بانتظارك ${ar(toPlay, NOUN.ch)}، الأقرب انتهاءً أولاً` : 'كل التحديات المفتوحة خلصتها أو بتتابعها'} />
            {open.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">لا تحديات مفتوحة الآن. يبدأ تحدّي الأسبوع الجديد كل سبت.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{open.map((c, i) => <ChallengeCard key={c.id} c={c} i={i} />)}</div>
            )}
          </section>

          {season && (
            <section>
              <Heading n={2} icon={Trophy} title="موسم الشهر" sub="ترتيبك وشاراتك وأبطال الموسم" />
              <SeasonPanel s={season} />
            </section>
          )}

          {ended.length > 0 && (
            <section>
              <Heading n={season ? 3 : 2} icon={History} title="انتهت مؤخراً" sub="شوف نتيجتك والإجابات الصحيحة" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{ended.slice(0, 9).map((c, i) => <ChallengeCard key={c.id} c={c} i={i} />)}</div>
            </section>
          )}

        </div>
      )}

      {teacher && (
        <CreateChallengeDialog open={creating} onOpenChange={setCreating} classes={teacher.classes} subject={teacher.subject}
          onCreated={(id) => navigate(`/challenges/${id}`)} />
      )}
    </PageShell>
  );
}

// ── one challenge ───────────────────────────────────────────────────────────
interface Meta { id: string; kind: ChallengeRow['kind']; title: string; subject: string | null; grade: string | null; sections: string[] | null; starts_at: string; ends_at: string; time_limit_s: number; question_count: number; entries_count: number }

function ReviewList({ review }: { review: Review }) {
  if (!review.ok) return null;
  return (
    <ol className="space-y-3">
      {review.questions.map((q) => (
        <li key={q.idx} className="rounded-2xl border border-border p-4">
          <p className="font-semibold leading-relaxed"><span className="text-muted-foreground">{q.idx + 1}. </span>{q.question}</p>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {q.options.map((o, i) => {
              const right = i === q.correct_index; const mine = q.mine === i;
              return (
                <li key={i} className={cn('flex items-center gap-2 rounded-lg px-3 py-1.5', right ? 'bg-success/10 text-success' : mine ? 'bg-destructive/10 text-destructive' : 'bg-muted/40')}>
                  {right ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : mine ? <XCircle className="h-4 w-4 shrink-0" /> : <span className="w-4" />}
                  <span>{o}{mine ? ' (إجابتك)' : ''}</span>
                </li>
              );
            })}
          </ul>
          {q.explanation && <p className="mt-2 text-xs text-muted-foreground">{q.explanation}</p>}
        </li>
      ))}
    </ol>
  );
}

function ChallengeDetail({ id }: { id: string }) {
  const [meta, setMeta] = useState<Meta | null | undefined>(undefined);
  const [row, setRow] = useState<ChallengeRow | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [game, setGame] = useState<Extract<StartResult, { ok: true }> | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [starting, setStarting] = useState(false);
  const [msg, setMsg] = useState('');

  const refreshBoard = useCallback(() => { getBoard(id).then((b) => b?.ok && setBoard(b)).catch(() => {}); }, [id]);

  useEffect(() => {
    setMeta(undefined); setGame(null); setResult(null); setReview(null); setMsg('');
    db.from('challenges').select('id, kind, title, subject, grade, sections, starts_at, ends_at, time_limit_s, question_count, entries_count').eq('id', id).maybeSingle()
      .then(({ data }) => setMeta((data as Meta) ?? null));
    listChallenges().then((rs) => setRow(rs.find((r) => r.id === id) ?? null)).catch(() => {});
    refreshBoard();
    getReview(id).then(setReview).catch(() => {});
  }, [id, refreshBoard]);

  // live board: someone submitted → reload, at most once every ~6s per open page with random jitter,
  // so a busy challenge (many viewers × many submissions) costs viewers/6 board queries a second,
  // not viewers × submissions, and pages don't all hit the database in the same instant
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    let last = 0;
    const off = onChallengeActivity(id, () => {
      if (t) return; // a reload is already scheduled; it will include this submission
      const wait = Math.max(0, last + 6000 - Date.now()) + 500 + Math.random() * 2500;
      t = setTimeout(() => { t = undefined; last = Date.now(); refreshBoard(); }, wait);
    });
    return () => { clearTimeout(t); off(); };
  }, [id, refreshBoard]);

  async function start() {
    setStarting(true); setMsg('');
    try {
      const r = await startChallenge(id);
      if (r.ok) setGame(r as Extract<StartResult, { ok: true }>);
      else setMsg({ not_allowed: 'هذا التحدي لشعب محددة في مدرستك فقط.', done: 'أنهيت هذا التحدي من قبل.', not_started: 'لم يبدأ التحدي بعد.', ended: 'انتهى وقت التحدي.', paused: 'التحديات متوقفة مؤقتاً من إدارة المنصة. جرّب لاحقاً.' }[(r as Extract<StartResult, { ok: false }>).reason]);
    } catch { setMsg('تعذّر بدء التحدي. حاول مجدداً.'); }
    finally { setStarting(false); }
  }

  const ended = meta ? new Date(meta.ends_at).getTime() <= Date.now() : false;
  const crumbs = [...CRUMBS, { label: 'التحديات', to: '/challenges' }, { label: meta?.title ?? '…' }];
  const K = meta ? KIND[meta.kind] : null;
  const showBoard = useMemo(() => !game || !!result, [game, result]);

  if (meta === undefined) return <PageShell><Loading /></PageShell>;
  if (meta === null) {
    return (
      <PageShell>
        <PageHeader icon={Trophy} title="التحدي غير متاح" crumbs={[...CRUMBS, { label: 'التحديات', to: '/challenges' }]} description="قد يكون لشعب أخرى، أو حُذف." />
        <Button asChild variant="outline"><Link to="/challenges">كل التحديات</Link></Button>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader icon={K?.icon ?? Swords} title={meta.title} crumbs={crumbs}
        description={`${K?.label}${meta.subject ? ` · ${meta.subject}` : ''} · ${ar(meta.question_count, NOUN.q)} في ${ar(Math.round(meta.time_limit_s / 60), NOUN.min)} · ${ended ? 'انتهى' : `ينتهي بعد ${timeLeft(meta.ends_at)}`}`} />

      {game && !result && <PlayChallenge id={id} game={game} onDone={(r) => { setResult(r); refreshBoard(); }} />}
      {result && <div className="mb-10"><ChallengeResult r={result} onBoard={() => document.getElementById('board')?.scrollIntoView({ behavior: 'smooth' })} /></div>}

      {!game && !ended && row?.can_play && row.my_status !== 'done' && (
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="mb-10 flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-6 text-center shadow-sm sm:p-10">
          <ProgressRing value={1} size={96} stroke={8} className="text-primary" label={ar(Math.round(meta.time_limit_s / 60), NOUN.min)}>
            <div><p className="text-2xl font-black tabular-nums">{fmtClock(meta.time_limit_s)}</p></div>
          </ProgressRing>
          <div className="max-w-md space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center justify-center gap-1.5"><HelpCircle className="h-4 w-4" />محاولة واحدة. يبدأ الوقت عند الضغط ولا يتوقف إن خرجت من الصفحة.</p>
            <p>100 نقطة لكل إجابة صحيحة + مكافأة سرعة حتى 50.</p>
          </div>
          <Button size="lg" onClick={start} disabled={starting} className="gap-2 px-10 text-base">
            {starting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}{row.my_status === 'started' ? 'أكمل التحدي' : 'ابدأ التحدي'}
          </Button>
          {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
        </motion.section>
      )}
      {!game && !result && row?.my_status === 'done' && (
        <p className="mb-6 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm">أنهيت هذا التحدي: {row.my_correct}/{row.my_total} · {row.my_score} نقطة.</p>
      )}
      {!game && !ended && row && !row.can_play && (
        <p className="mb-6 rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">تتابع هذا التحدي كمعلم أو مشرف؛ اللعب لطلاب الشعب المحددة.</p>
      )}

      {showBoard && (
        <section id="board" className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 flex items-center justify-between gap-2 font-black">
            <span className="flex items-center gap-2"><Trophy className="h-5 w-5 text-warning" />لوحة الصدارة</span>
            {!ended && <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success"><span className="h-2 w-2 animate-pulse rounded-full bg-success" />حيّة</span>}
          </h2>
          {board ? <Leaderboard board={board} /> : <Loading />}
        </section>
      )}

      {review?.ok && (ended || !row?.can_play) && !game && (
        <section className="mt-8 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 font-black">الإجابات الصحيحة</h2>
          <ReviewList review={review} />
        </section>
      )}
    </PageShell>
  );
}

/** /challenges and /challenges/:id */
const Challenges: React.FC = () => {
  const { id } = useParams();
  return id ? <ChallengeDetail key={id} id={id} /> : <ChallengeList />;
};

export default Challenges;
