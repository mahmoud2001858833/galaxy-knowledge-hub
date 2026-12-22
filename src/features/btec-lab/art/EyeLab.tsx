import React, { useMemo, useState } from 'react';
import { Award, Check, Eye, HelpCircle, Play, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { useStored } from '../shared/useStored';
import {
  EYE_GAMES,
  EYE_GAME_LIST,
  REST_REMINDER_ROUNDS,
  ROUNDS_PER_SESSION,
  adaptLevel,
  dailySet,
  type AnglePairTarget,
  type ColorMatchTarget,
  type EyeGameId,
  type EyeLevel,
  type EyeScore,
  type HueOrderTarget,
  type LengthRatioTarget,
  type NegativeSpaceTarget,
  type ValueOrderTarget,
  type VerticalLineTarget,
} from './eye-games';
import { EyeProgress, type EyeSkillStat } from './EyeProgress';
import { EyeStage, type AnyAnswer, type AnyTarget } from './EyeStage';

type Tab = 'daily' | 'all' | 'progress';

interface StoredEyeData {
  stats: Partial<Record<EyeGameId, EyeSkillStat>>;
  totalRounds: number;
  dailyCompleted: Record<string, EyeGameId[]>;
}

const DEFAULT_EYE: StoredEyeData = {
  stats: {},
  totalRounds: 0,
  dailyCompleted: {},
};

const VALID_IDS = new Set<string>(EYE_GAME_LIST.map((g) => g.id));

function parseStoredEye(raw: unknown): StoredEyeData | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const stats: Partial<Record<EyeGameId, EyeSkillStat>> = {};
  if (o.stats && typeof o.stats === 'object') {
    for (const [k, v] of Object.entries(o.stats as Record<string, unknown>)) {
      if (!VALID_IDS.has(k) || !v || typeof v !== 'object') continue;
      const sv = v as Record<string, unknown>;
      const lvl = sv.level === 2 ? 2 : sv.level === 3 ? 3 : 1;
      const scores = Array.isArray(sv.scores)
        ? sv.scores.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(-12)
        : [];
      const best = typeof sv.best === 'number' && Number.isFinite(sv.best) ? sv.best : 0;
      const sessions = typeof sv.sessions === 'number' && Number.isFinite(sv.sessions) ? sv.sessions : scores.length;
      stats[k as EyeGameId] = { level: lvl, scores, best, sessions };
    }
  }
  const dailyCompleted: Record<string, EyeGameId[]> = {};
  if (o.dailyCompleted && typeof o.dailyCompleted === 'object') {
    for (const [dk, arr] of Object.entries(o.dailyCompleted as Record<string, unknown>)) {
      if (Array.isArray(arr)) {
        dailyCompleted[dk] = arr.filter((x): x is EyeGameId => typeof x === 'string' && VALID_IDS.has(x));
      }
    }
  }
  return {
    stats,
    totalRounds: typeof o.totalRounds === 'number' && Number.isFinite(o.totalRounds) ? o.totalRounds : 0,
    dailyCompleted,
  };
}

function initialAnswerFor(gameId: EyeGameId, target: AnyTarget): AnyAnswer {
  if (gameId === 'colorMatch') {
    const t = target as ColorMatchTarget;
    return { h: t.startH, s: t.startS, l: t.startL };
  }
  if (gameId === 'anglePair') return (target as AnglePairTarget).startDeg;
  if (gameId === 'midpoint') return { x: 200, y: 130 };
  if (gameId === 'valueOrder') return (target as ValueOrderTarget).tiles.map((x) => x.id);
  if (gameId === 'lengthRatio') return (target as LengthRatioTarget).startPx;
  if (gameId === 'verticalLine') return (target as VerticalLineTarget).startTiltDeg;
  if (gameId === 'circleCentre') return { x: 200, y: 130 };
  if (gameId === 'copyShape') return [];
  if (gameId === 'negativeSpace') {
    const t = target as NegativeSpaceTarget;
    return { gapW: t.startGapW, offsetY: t.startOffsetY };
  }
  return (target as HueOrderTarget).tiles.map((x) => x.id);
}

function scoreRound(gameId: EyeGameId, answer: AnyAnswer, target: AnyTarget): EyeScore {
  const game = EYE_GAMES[gameId] as { score: (a: AnyAnswer, t: AnyTarget) => EyeScore };
  return game.score(answer, target);
}

function makeTarget(gameId: EyeGameId, seed: number, level: EyeLevel): AnyTarget {
  const game = EYE_GAMES[gameId] as { make: (s: number, l: EyeLevel) => AnyTarget };
  return game.make(seed, level);
}

const EyeLab: React.FC = () => {
  const { attempt, skip } = useToolPractice();
  const [data, setData] = useStored('eye', DEFAULT_EYE, parseStoredEye);
  const [tab, setTab] = useState<Tab>('daily');
  const [confirmReset, setConfirmReset] = useState(false);

  // Stable date key initialized once outside render
  const [todayKey] = useState<string>(() => new Date().toLocaleDateString('en-CA'));
  const [seedCounter, setSeedCounter] = useState<number>(() => (Date.now() % 10000) + 17);

  // Active 5-round session state
  const [activeGameId, setActiveGameId] = useState<EyeGameId | null>(null);
  const [sessionLevel, setSessionLevel] = useState<EyeLevel>(1);
  const [roundIdx, setRoundIdx] = useState(0);
  const [target, setTarget] = useState<AnyTarget | null>(null);
  const [answer, setAnswer] = useState<AnyAnswer | null>(null);
  const [roundResult, setRoundResult] = useState<EyeScore | null>(null);
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [sessionSummary, setSessionSummary] = useState<{
    gameId: EyeGameId;
    avg: number;
    prevLevel: EyeLevel;
    nextLevel: EyeLevel;
  } | null>(null);
  const [roundsSinceRest, setRoundsSinceRest] = useState(0);
  const [showRestNotice, setShowRestNotice] = useState(false);

  const skillAvgs = useMemo(() => {
    const out: Partial<Record<EyeGameId, number>> = {};
    for (const g of EYE_GAME_LIST) {
      const sc = data.stats[g.id]?.scores;
      if (sc && sc.length > 0) {
        out[g.id] = sc.reduce((a, b) => a + b, 0) / sc.length;
      }
    }
    return out;
  }, [data.stats]);

  const todaySet = useMemo(() => dailySet(skillAvgs, todayKey), [skillAvgs, todayKey]);
  const todayDone = data.dailyCompleted[todayKey] ?? [];

  const startSession = (gameId: EyeGameId) => {
    const lvl: EyeLevel = data.stats[gameId]?.level ?? 1;
    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    const t = makeTarget(gameId, nextSeed, lvl);
    setActiveGameId(gameId);
    setSessionLevel(lvl);
    setRoundIdx(0);
    setTarget(t);
    setAnswer(initialAnswerFor(gameId, t));
    setRoundResult(null);
    setRoundScores([]);
    setSessionSummary(null);
  };

  const handleSubmit = () => {
    if (!activeGameId || !target || answer === null || roundResult) return;
    const res = scoreRound(activeGameId, answer, target);
    setRoundResult(res);
    setRoundScores((prev) => [...prev, res.points]);
    attempt(`eye:${activeGameId}:l${sessionLevel}:r${roundIdx + 1}`, res.points >= 80);

    const nextRest = roundsSinceRest + 1;
    setRoundsSinceRest(nextRest);
    if (nextRest >= REST_REMINDER_ROUNDS) {
      setShowRestNotice(true);
    }
  };

  const handleRevealSolution = () => {
    if (!activeGameId || !target || answer === null || roundResult) return;
    skip(`eye:${activeGameId}:l${sessionLevel}:r${roundIdx + 1}`);
    const res = scoreRound(activeGameId, answer, target);
    setRoundResult({
      ...res,
      text: `تم إظهار الحل للمقارنة (${res.points} من 100 دون احتساب).`,
    });
    setRoundScores((prev) => [...prev, 0]);
  };

  const handleNextRound = () => {
    if (!activeGameId) return;
    const nextIdx = roundIdx + 1;
    if (nextIdx >= ROUNDS_PER_SESSION) {
      const avg = Math.round(
        roundScores.reduce((a, b) => a + b, 0) / Math.max(1, roundScores.length),
      );
      const nextLvl = adaptLevel(sessionLevel, avg);
      setData((prev) => {
        const old = prev.stats[activeGameId] ?? { level: 1, scores: [], best: 0, sessions: 0 };
        const updatedScores = [...old.scores, avg].slice(-12);
        const doneToday = prev.dailyCompleted[todayKey] ?? [];
        const nextDaily =
          todaySet.includes(activeGameId) && !doneToday.includes(activeGameId)
            ? [...doneToday, activeGameId]
            : doneToday;
        return {
          stats: {
            ...prev.stats,
            [activeGameId]: {
              level: nextLvl,
              scores: updatedScores,
              best: Math.max(old.best, avg),
              sessions: old.sessions + 1,
            },
          },
          totalRounds: prev.totalRounds + ROUNDS_PER_SESSION,
          dailyCompleted: {
            ...prev.dailyCompleted,
            [todayKey]: nextDaily,
          },
        };
      });
      setSessionSummary({
        gameId: activeGameId,
        avg,
        prevLevel: sessionLevel,
        nextLevel: nextLvl,
      });
      setActiveGameId(null);
      return;
    }

    const nextSeed = seedCounter + 1;
    setSeedCounter(nextSeed);
    const t = makeTarget(activeGameId, nextSeed, sessionLevel);
    setRoundIdx(nextIdx);
    setTarget(t);
    setAnswer(initialAnswerFor(activeGameId, t));
    setRoundResult(null);
  };

  const resetHistory = () => {
    setData(DEFAULT_EYE);
    setActiveGameId(null);
    setSessionSummary(null);
    setConfirmReset(false);
  };

  const activeSpec = activeGameId ? EYE_GAMES[activeGameId] : null;

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm">
        <LabChoice
          label="أقسام تدريب العين"
          value={tab}
          onChange={(v) => {
            setTab(v as Tab);
            setActiveGameId(null);
            setSessionSummary(null);
          }}
          options={[
            { id: 'daily', label: 'المجموعة اليومية (3)' },
            { id: 'all', label: 'كل المهارات (10)' },
            { id: 'progress', label: 'سجل التقدّم' },
          ]}
        />
        <div className="flex items-center gap-2">
          {!confirmReset ? (
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(true)} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              ابدأ من جديد
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-xs">
              <span className="font-bold text-foreground">مسح سجل التدريب؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={resetHistory}>تأكيد</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>إلغاء</Button>
            </div>
          )}
        </div>
      </div>

      {/* Gentle rest reminder after 15 rounds */}
      {showRestNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-accent/50 px-4 py-3 text-xs text-accent-foreground"
        >
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 shrink-0" />
            <span>
              <strong>استراحة قصيرة لعينيك:</strong> أكملت {roundsSinceRest} جولة. انظر إلى نقطة بعيدة لمدة 20 ثانية قبل المتابعة.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setShowRestNotice(false);
              setRoundsSinceRest(0);
            }}
          >
            أرحت عينيّ، متابعة
          </Button>
        </div>
      )}

      {/* Active Game Session */}
      {activeSpec && target && answer !== null && (
        <LabLayout
          controls={
            <>
              <LabPanel title={`${activeSpec.name}`}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono" dir="ltr">{activeSpec.en}</span>
                    <span className="rounded-full bg-accent px-2.5 py-0.5 font-bold text-accent-foreground">
                      المستوى {sessionLevel} من 3
                    </span>
                  </div>
                  <p className="text-sm font-bold leading-relaxed text-foreground">
                    {activeSpec.instruction}
                  </p>
                  <div className="flex items-center gap-1.5" aria-label={`الجولة ${roundIdx + 1} من ${ROUNDS_PER_SESSION}`}>
                    {Array.from({ length: ROUNDS_PER_SESSION }, (_, i) => (
                      <div
                        key={i}
                        className={
                          i < roundScores.length
                            ? roundScores[i] >= 80
                              ? 'h-2 flex-1 rounded-full bg-success'
                              : 'h-2 flex-1 rounded-full bg-warning'
                            : i === roundIdx
                              ? 'h-2 flex-1 rounded-full bg-primary'
                              : 'h-2 flex-1 rounded-full bg-muted'
                        }
                      />
                    ))}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    الجولة {roundIdx + 1} من {ROUNDS_PER_SESSION}
                  </div>
                </div>
              </LabPanel>

              <LabPanel title="التحقق والنتيجة">
                <div className="space-y-3">
                  {!roundResult ? (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" onClick={handleSubmit} className="gap-1.5">
                        <Check className="h-4 w-4" />
                        تحقّق من إجابتي
                      </Button>
                      <Button type="button" variant="outline" onClick={handleRevealSolution} className="gap-1.5">
                        <HelpCircle className="h-4 w-4" />
                        أظهر الحل
                      </Button>
                    </div>
                  ) : (
                    <div aria-live="polite" className="space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-bold text-muted-foreground">نتيجة الجولة</span>
                        <span
                          className={
                            roundResult.points >= 80
                              ? 'font-mono text-2xl font-black text-success'
                              : roundResult.points >= 60
                                ? 'font-mono text-2xl font-black text-warning'
                                : 'font-mono text-2xl font-black text-destructive'
                          }
                          dir="ltr"
                        >
                          {roundResult.points}/100
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-foreground">{roundResult.text}</p>
                      <Button type="button" onClick={handleNextRound} className="w-full gap-1.5">
                        {roundIdx + 1 >= ROUNDS_PER_SESSION ? 'عرض ملخص الجلسة' : 'الجولة التالية'}
                      </Button>
                    </div>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setActiveGameId(null)}
                    className="w-full"
                  >
                    العودة لقائمة الألعاب
                  </Button>
                </div>
              </LabPanel>
            </>
          }
          stage={
            <EyeStage
              gameId={activeSpec.id}
              target={target}
              answer={answer}
              revealed={roundResult !== null}
              onChange={setAnswer}
            />
          }
        />
      )}

      {/* Session Summary */}
      {!activeSpec && sessionSummary && (
        <LabPanel title="ملخص الجلسة">
          <div aria-live="polite" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Award className="h-8 w-8 text-gold" />
              <div>
                <h4 className="text-base font-black text-foreground">
                  {EYE_GAMES[sessionSummary.gameId].name}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {sessionSummary.nextLevel > sessionSummary.prevLevel
                    ? `أحسنت! ارتفع مستواك تلقائيا إلى المستوى ${sessionSummary.nextLevel}.`
                    : sessionSummary.nextLevel < sessionSummary.prevLevel
                      ? `خُفّض المستوى إلى ${sessionSummary.nextLevel} لتثبيت الأساس بهدوء.`
                      : `مستواك الحالي في هذه المهارة: المستوى ${sessionSummary.nextLevel}.`}
                </p>
              </div>
            </div>
            <LabReadouts
              items={[
                { label: 'متوسط الجلسة', value: `${sessionSummary.avg}%`, tone: sessionSummary.avg >= 80 ? 'success' : 'primary' },
                { label: 'الجولات المتقنة', value: `${roundScores.filter((s) => s >= 80).length}/${ROUNDS_PER_SESSION}`, tone: 'gold' },
                { label: 'المستوى الجديد', value: String(sessionSummary.nextLevel), tone: 'primary' },
                { label: 'أعلى جولة', value: `${Math.max(0, ...roundScores)}`, tone: 'success' },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => startSession(sessionSummary.gameId)} className="gap-1.5">
                <Play className="h-4 w-4" />
                جلسة جديدة
              </Button>
              <Button type="button" variant="outline" onClick={() => setSessionSummary(null)}>
                العودة للمهارات
              </Button>
            </div>
          </div>
        </LabPanel>
      )}

      {/* Daily Set Tab */}
      {!activeSpec && !sessionSummary && tab === 'daily' && (
        <div className="space-y-4">
          <LabPanel title="مجموعتك اليومية (3 مهارات مختارة)">
            <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
              تُختار هذه الألعاب الثلاث تلقائيا من أضعف مهاراتك أو المهارات التي لم تتدرّب عليها بعد، بواقع 5 جولات لكل مهارة.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {todaySet.map((id) => {
                const g = EYE_GAMES[id];
                const st = data.stats[id];
                const done = todayDone.includes(id);
                return (
                  <article
                    key={id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-foreground">{g.name}</span>
                        {done ? (
                          <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
                            مكتملة اليوم
                          </span>
                        ) : (
                          <Sparkles className="h-4 w-4 text-gold" />
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                        {g.en}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">{g.instruction}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="text-[11px] text-muted-foreground">
                        المستوى {st?.level ?? 1} · الأفضل <span className="font-mono" dir="ltr">{st?.best ?? 0}%</span>
                      </span>
                      <Button type="button" size="sm" onClick={() => startSession(id)} className="gap-1.5">
                        <Play className="h-3.5 w-3.5" />
                        ابدأ
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </LabPanel>
        </div>
      )}

      {/* All 10 Skills Tab */}
      {!activeSpec && !sessionSummary && tab === 'all' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EYE_GAME_LIST.map((g, idx) => {
            const st = data.stats[g.id];
            const avg = st?.scores.length
              ? Math.round(st.scores.reduce((a, b) => a + b, 0) / st.scores.length)
              : null;
            return (
              <article
                key={g.id}
                className="flex flex-col justify-between gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-sm font-black text-card-foreground">
                      {idx + 1}. {g.name}
                    </h4>
                    <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {g.en}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{g.instruction}</p>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[11px] text-muted-foreground">
                    المستوى {st?.level ?? 1}
                    {avg !== null && (
                      <>
                        {' · '}المتوسط <strong className="font-mono text-foreground" dir="ltr">{avg}%</strong>
                      </>
                    )}
                  </span>
                  <Button type="button" size="sm" onClick={() => startSession(g.id)} className="gap-1.5">
                    <Play className="h-3.5 w-3.5" />
                    5 جولات
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Progress Tab */}
      {!activeSpec && !sessionSummary && tab === 'progress' && (
        <EyeProgress
          stats={data.stats}
          totalRounds={data.totalRounds}
          onStartGame={startSession}
        />
      )}
    </div>
  );
};

export default EyeLab;
