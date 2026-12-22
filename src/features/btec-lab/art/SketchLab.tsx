import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { useStored } from '../shared/useStored';
import {
  POSES,
  STILL_OBJECTS,
  type PoseDef,
  type StillObjectDef,
  type VariantOpts,
  type WarmupKind,
} from './poses';
import { SketchCanvas, type SketchCanvasHandle } from './SketchCanvas';
import { MannequinSvg, StillObjectSvg } from './SketchReference';
import { SketchWarmups } from './SketchWarmups';

type Tab = 'session' | 'warmups' | 'streak';
type SubjectPool = 'poses' | 'objects' | 'mixed';
type DurationPreset = '30' | '60' | '120' | '300' | 'mix';
type DrawSurface = 'canvas' | 'paper';

interface SessionItem {
  kind: 'pose' | 'object';
  pose?: PoseDef;
  obj?: StillObjectDef;
  variant: VariantOpts;
  seconds: number;
  thumb?: string;
}

interface StoredSketchStats {
  /** Map of YYYY-MM-DD -> count of poses + warmups completed that day. */
  days: Record<string, number>;
  totalPoses: number;
  totalWarmups: number;
  totalMinutes: number;
}

const DEFAULT_STATS: StoredSketchStats = {
  days: {},
  totalPoses: 0,
  totalWarmups: 0,
  totalMinutes: 0,
};

function parseStoredSketch(raw: unknown): StoredSketchStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const days: Record<string, number> = {};
  if (o.days && typeof o.days === 'object') {
    for (const [k, v] of Object.entries(o.days as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        days[k] = Math.min(200, Math.round(v));
      }
    }
  }
  return {
    days,
    totalPoses: typeof o.totalPoses === 'number' && Number.isFinite(o.totalPoses) ? Math.max(0, Math.round(o.totalPoses)) : 0,
    totalWarmups: typeof o.totalWarmups === 'number' && Number.isFinite(o.totalWarmups) ? Math.max(0, Math.round(o.totalWarmups)) : 0,
    totalMinutes: typeof o.totalMinutes === 'number' && Number.isFinite(o.totalMinutes) ? Math.max(0, Math.round(o.totalMinutes)) : 0,
  };
}

function isoDayOffset(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate.getTime() + deltaDays * 86_400_000);
  return d.toLocaleDateString('en-CA');
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

const MIX_SCHEDULE = [30, 30, 60, 60, 120, 120, 300, 300, 300, 300];

const REFLECTION_PROMPTS = [
  { id: 'loa', label: 'التقطت خط الحركة العام قبل التفاصيل' },
  { id: 'prop', label: 'راعيت النِسَب وتوازن الوقفة أو الشكل' },
  { id: 'loose', label: 'حرّكت يدي بخطوط مرنة دون تردد' },
] as const;

const SketchLab: React.FC = () => {
  const { selfRated } = useToolPractice();
  const [stats, setStats] = useStored('sketch', DEFAULT_STATS, parseStoredSketch);
  const [tab, setTab] = useState<Tab>('session');
  const [confirmReset, setConfirmReset] = useState(false);

  // Session config
  const [pool, setPool] = useState<SubjectPool>('poses');
  const [duration, setDuration] = useState<DurationPreset>('60');
  const [poseCount, setPoseCount] = useState<number>(6);
  const [surface, setSurface] = useState<DrawSurface>('canvas');
  const [showLoa, setShowLoa] = useState<boolean>(true);
  const [useVariants, setUseVariants] = useState<boolean>(true);
  const [onionOpacity, setOnionOpacity] = useState<number>(0);

  // Active session state
  const [queue, setQueue] = useState<SessionItem[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [remaining, setRemaining] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [reviewing, setReviewing] = useState<boolean>(false);
  const [reflections, setReflections] = useState<Record<string, boolean>>({});
  const [todayDate] = useState<Date>(() => new Date());

  const canvasRef = useRef<SketchCanvasHandle | null>(null);
  const activeItem = activeIdx >= 0 && activeIdx < queue.length ? queue[activeIdx] : null;

  const recordDayActivity = useCallback(
    (posesAdded: number, warmupsAdded: number, secondsAdded: number) => {
      const key = new Date().toLocaleDateString('en-CA');
      setStats((prev) => ({
        days: {
          ...prev.days,
          [key]: (prev.days[key] ?? 0) + posesAdded + warmupsAdded,
        },
        totalPoses: prev.totalPoses + posesAdded,
        totalWarmups: prev.totalWarmups + warmupsAdded,
        totalMinutes: prev.totalMinutes + Math.max(1, Math.round(secondsAdded / 60)),
      }));
    },
    [setStats],
  );

  const startSession = () => {
    const items: SessionItem[] = [];
    // Shuffle poses & objects cleanly inside handler
    const shuffledPoses = [...POSES].sort(() => Math.random() - 0.5);
    const shuffledObjs = [...STILL_OBJECTS].sort(() => Math.random() - 0.5);

    for (let i = 0; i < poseCount; i++) {
      const secs =
        duration === 'mix'
          ? MIX_SCHEDULE[Math.min(i, MIX_SCHEDULE.length - 1)]
          : Number(duration);
      const mirror = useVariants ? Math.random() < 0.5 : false;
      const rotate = useVariants ? Math.round((Math.random() - 0.5) * 12) : 0;

      const pickObject =
        pool === 'objects' || (pool === 'mixed' && i % 3 === 2);

      if (pickObject) {
        items.push({
          kind: 'object',
          obj: shuffledObjs[i % shuffledObjs.length],
          variant: { mirror },
          seconds: secs,
        });
      } else {
        items.push({
          kind: 'pose',
          pose: shuffledPoses[i % shuffledPoses.length],
          variant: { mirror, rotate },
          seconds: secs,
        });
      }
    }

    setQueue(items);
    setActiveIdx(0);
    setRemaining(items[0].seconds);
    setPaused(false);
    setReviewing(false);
    setReflections({});
    canvasRef.current?.clear();
  };

  const advanceItem = useCallback(() => {
    // Capture current sketch thumbnail before moving on
    const thumb = surface === 'canvas' ? canvasRef.current?.toThumbnail() : undefined;
    setQueue((prev) =>
      prev.map((it, idx) => (idx === activeIdx ? { ...it, thumb } : it)),
    );

    const next = activeIdx + 1;
    if (next >= queue.length) {
      const totalSecs = queue.reduce((s, it) => s + it.seconds, 0);
      recordDayActivity(queue.length, 0, totalSecs);
      setActiveIdx(-1);
      setReviewing(true);
      return;
    }

    setActiveIdx(next);
    setRemaining(queue[next].seconds);
    setPaused(false);
    canvasRef.current?.clear();
  }, [activeIdx, queue, recordDayActivity, surface]);

  // Countdown timer with clean unmount cleanup
  useEffect(() => {
    if (!activeItem || paused) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeItem, paused]);

  useEffect(() => {
    if (activeItem && remaining === 0) {
      advanceItem();
    }
  }, [activeItem, remaining, advanceItem]);

  // Streak & 28-day calendar computation
  const { calendarDays, currentStreak } = useMemo(() => {
    const daysArr = Array.from({ length: 28 }, (_, i) => {
      const key = isoDayOffset(todayDate, -(27 - i));
      return { key, count: stats.days[key] ?? 0 };
    });
    let streak = 0;
    for (let d = 0; d < 60; d++) {
      const key = isoDayOffset(todayDate, -d);
      if ((stats.days[key] ?? 0) > 0) streak++;
      else if (d > 0) break;
    }
    return { calendarDays: daysArr, currentStreak: streak };
  }, [stats.days, todayDate]);

  const handleWarmupComplete = (_kind: WarmupKind, _score: number) => {
    recordDayActivity(0, 1, 60);
  };

  const resetAllStats = () => {
    setStats(DEFAULT_STATS);
    setQueue([]);
    setActiveIdx(-1);
    setReviewing(false);
    setConfirmReset(false);
  };

  const ringProgress = activeItem
    ? Math.max(0, Math.min(1, remaining / Math.max(1, activeItem.seconds)))
    : 0;
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;

  const renderReference = (item: SessionItem) =>
    item.kind === 'pose' && item.pose ? (
      <MannequinSvg pose={item.pose} variant={item.variant} showLineOfAction={showLoa} />
    ) : item.obj ? (
      <StillObjectSvg objectId={item.obj.id} mirror={item.variant.mirror} showGuide={showLoa} />
    ) : null;

  return (
    <div className="space-y-4">
      {/* Top mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm">
        <LabChoice
          label="أقسام الرسم السريع"
          value={tab}
          onChange={(v) => setTab(v as Tab)}
          options={[
            { id: 'session', label: 'جلسة الرسم السريع' },
            { id: 'warmups', label: 'تمارين الإحماء (5)' },
            { id: 'streak', label: 'سجل المداومة' },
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
              <span className="font-bold text-foreground">مسح سجل المداومة؟</span>
              <Button type="button" size="sm" variant="destructive" onClick={resetAllStats}>تأكيد</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmReset(false)}>إلغاء</Button>
            </div>
          )}
        </div>
      </div>

      {/* Warmups Tab */}
      {tab === 'warmups' && <SketchWarmups onCompleteWarmup={handleWarmupComplete} />}

      {/* Streak Calendar Tab */}
      {tab === 'streak' && (
        <div className="space-y-4">
          <LabReadouts
            items={[
              { label: 'أيام متتالية', value: String(currentStreak), tone: 'gold' },
              { label: 'وضعيات مرسومة', value: String(stats.totalPoses), tone: 'primary' },
              { label: 'تمارين إحماء', value: String(stats.totalWarmups), tone: 'success' },
              { label: 'دقائق التدريب', value: String(stats.totalMinutes), unit: 'د', tone: 'warning' },
            ]}
          />
          <LabPanel title="تقويم المداومة (آخر 28 يوما)">
            <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Flame className="h-4 w-4 text-gold" />
              <span>التدريب اليومي القصير (5–10 دقائق) يبني ذاكرة بصرية وحركية أسرع من الجلسات الطويلة المتباعدة.</span>
            </div>
            <div className="grid grid-cols-7 gap-2" dir="ltr">
              {calendarDays.map((d) => (
                <div
                  key={d.key}
                  title={`${d.key}: ${d.count}`}
                  className={
                    d.count >= 8
                      ? 'flex flex-col items-center justify-center rounded-xl border border-transparent bg-primary py-2 text-primary-foreground'
                      : d.count > 0
                        ? 'flex flex-col items-center justify-center rounded-xl border border-primary/40 bg-primary/20 py-2 text-foreground'
                        : 'flex flex-col items-center justify-center rounded-xl border border-border bg-background py-2 text-muted-foreground'
                  }
                >
                  <span className="font-mono text-[10px]">{d.key.slice(8)}</span>
                  <span className="font-mono text-xs font-black">{d.count > 0 ? d.count : '·'}</span>
                </div>
              ))}
            </div>
          </LabPanel>
        </div>
      )}

      {/* Session Tab: Setup, Active Session, or End Review */}
      {tab === 'session' && !activeItem && !reviewing && (
        <LabLayout
          controls={
            <LabPanel title="إعداد جلسة الرسم السريع (Gesture Session)">
              <div className="space-y-4">
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-foreground">الموضوع</span>
                  <LabChoice
                    label="موضوع الجلسة"
                    value={pool}
                    onChange={(v) => setPool(v as SubjectPool)}
                    options={[
                      { id: 'poses', label: `وضعيات الإنسان (${POSES.length})` },
                      { id: 'objects', label: `أجسام ومجسمات (${STILL_OBJECTS.length})` },
                      { id: 'mixed', label: 'مختلط' },
                    ]}
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-bold text-foreground">مدة كل وضعية</span>
                  <LabChoice
                    label="مدة الوضعية"
                    value={duration}
                    onChange={(v) => setDuration(v as DurationPreset)}
                    options={[
                      { id: '30', label: '30 ثانية' },
                      { id: '60', label: 'دقيقة' },
                      { id: '120', label: 'دقيقتان' },
                      { id: '300', label: '5 دقائق' },
                      { id: 'mix', label: 'جلسة متدرجة' },
                    ]}
                  />
                </div>

                <LabSlider
                  label="عدد الوضعيات في الجلسة"
                  value={poseCount}
                  min={3}
                  max={10}
                  step={1}
                  onChange={setPoseCount}
                />

                <div>
                  <span className="mb-1.5 block text-xs font-bold text-foreground">أين سترسم؟</span>
                  <LabChoice
                    label="سطح الرسم"
                    value={surface}
                    onChange={(v) => setSurface(v as DrawSurface)}
                    options={[
                      { id: 'canvas', label: 'على اللوحة هنا (مع دعم القلم)' },
                      { id: 'paper', label: 'على دفتري الورقي' },
                    ]}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={showLoa ? 'default' : 'outline'}
                    onClick={() => setShowLoa((s) => !s)}
                  >
                    إظهار خط الحركة (Line of Action)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={useVariants ? 'default' : 'outline'}
                    onClick={() => setUseVariants((v) => !v)}
                  >
                    تنويع بالقلب والميلان
                  </Button>
                </div>

                <Button type="button" onClick={startSession} className="w-full gap-2">
                  <Play className="h-4 w-4" />
                  ابدأ الجلسة الآن
                </Button>
              </div>
            </LabPanel>
          }
          stage={
            <div className="flex flex-col items-center justify-center gap-4 p-6">
              <div className="h-64 w-52">
                {pool === 'objects' ? (
                  <StillObjectSvg objectId="jug" showGuide={showLoa} />
                ) : (
                  <MannequinSvg pose={POSES[15]} showLineOfAction={showLoa} />
                )}
              </div>
              <p className="max-w-md text-center text-xs leading-relaxed text-muted-foreground">
                في الرسم السريع لا تلاحق التفاصيل: التقط خط الحركة العام والكتل الكبرى خلال الثواني الأولى.
              </p>
            </div>
          }
        />
      )}

      {/* Active Timed Session */}
      {tab === 'session' && activeItem && (
        <div className="space-y-4">
          {/* Timer bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card px-4 py-3 shadow-sm">
            <div className="flex items-center gap-3">
              <svg width={64} height={64} viewBox="0 0 64 64" role="img" aria-label={`الوقت المتبقي ${formatTimer(remaining)}`}>
                <circle cx={32} cy={32} r={ringR} fill="none" className="stroke-muted" strokeWidth={5} />
                <circle
                  cx={32}
                  cy={32}
                  r={ringR}
                  fill="none"
                  className={remaining <= 10 ? 'stroke-destructive' : 'stroke-primary'}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC * (1 - ringProgress)}
                  transform="rotate(-90 32 32)"
                />
                <text x={32} y={36} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-black">
                  {formatTimer(remaining)}
                </text>
              </svg>
              <div>
                <div className="text-sm font-black text-foreground">
                  {activeItem.kind === 'pose' ? activeItem.pose?.name : activeItem.obj?.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  الوضعية {activeIdx + 1} من {queue.length}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setPaused((p) => !p)} className="gap-1.5">
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {paused ? 'استئناف' : 'إيقاف مؤقت'}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setRemaining((r) => r + 30)} className="gap-1">
                <Plus className="h-3.5 w-3.5" />
                30 ث
              </Button>
              <Button type="button" size="sm" onClick={advanceItem} className="gap-1.5">
                <SkipForward className="h-3.5 w-3.5" />
                التالي
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setActiveIdx(-1);
                  setReviewing(true);
                }}
              >
                إنهاء ومراجعة
              </Button>
            </div>
          </div>

          <div className={surface === 'canvas' ? 'grid grid-cols-1 gap-4 lg:grid-cols-2' : 'mx-auto max-w-lg'}>
            {/* Reference Pose / Object */}
            <LabPanel title="المرجع">
              <div className="mx-auto aspect-[4/5] max-h-[440px] rounded-2xl border border-border bg-background p-3">
                {renderReference(activeItem)}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={showLoa ? 'default' : 'outline'}
                  onClick={() => setShowLoa((s) => !s)}
                  className="gap-1.5"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showLoa ? 'إخفاء خط الحركة' : 'إظهار خط الحركة'}
                </Button>
                {activeItem.kind === 'object' && activeItem.obj && (
                  <p className="text-xs text-muted-foreground">{activeItem.obj.tip}</p>
                )}
              </div>
            </LabPanel>

            {/* Built-in Canvas */}
            {surface === 'canvas' && (
              <LabPanel title="لوحة رسمك">
                <div className="space-y-3">
                  <LabSlider
                    label="شفافية المرجع خلف الرسم (Onion Skin)"
                    value={Math.round(onionOpacity * 100)}
                    min={0}
                    max={45}
                    step={5}
                    unit="%"
                    onChange={(v) => setOnionOpacity(v / 100)}
                  />
                  <SketchCanvas
                    ref={canvasRef}
                    width={460}
                    height={560}
                    underlay={renderReference(activeItem)}
                    underlayOpacity={onionOpacity}
                    ariaLabel="لوحة الرسم السريع للوضعية الحالية"
                  />
                </div>
              </LabPanel>
            )}
          </div>
        </div>
      )}

      {/* End-of-session Review + Self-Reflection */}
      {tab === 'session' && !activeItem && reviewing && (
        <div className="space-y-4">
          <LabPanel title="مراجعة الجلسة والتأمل الذاتي">
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                قارن رسوماتك بالوضعيات المرجعية وقيّم أداءك الذاتي في الجلسة:
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {queue.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-border bg-background p-3"
                  >
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-foreground">
                      <span>{idx + 1}. {item.kind === 'pose' ? item.pose?.name : item.obj?.name}</span>
                      <span className="font-mono text-muted-foreground" dir="ltr">{item.seconds}s</span>
                    </div>
                    <div className={item.thumb ? 'grid grid-cols-2 gap-2' : 'mx-auto w-32'}>
                      <div className="aspect-[4/5] rounded-xl border border-border bg-card p-1">
                        {renderReference(item)}
                      </div>
                      {item.thumb && (
                        <img
                          src={item.thumb}
                          alt={`رسمتك للوضعية ${idx + 1}`}
                          className="aspect-[4/5] w-full rounded-xl border border-border bg-card object-contain"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <h4 className="text-xs font-black text-foreground">تقييم ذاتي سريع:</h4>
                <div className="flex flex-wrap gap-2">
                  {REFLECTION_PROMPTS.map((p) => {
                    const checked = Boolean(reflections[p.id]);
                    return (
                      <Button
                        key={p.id}
                        type="button"
                        size="sm"
                        variant={checked ? 'default' : 'outline'}
                        className="gap-1.5"
                        onClick={() => {
                          const next = !checked;
                          setReflections((prev) => ({ ...prev, [p.id]: next }));
                          selfRated(`sketch:reflect:${p.id}`, next);
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {p.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={startSession} className="gap-1.5">
                  <Play className="h-4 w-4" />
                  جلسة جديدة
                </Button>
                <Button type="button" variant="outline" onClick={() => setReviewing(false)}>
                  تعديل الإعدادات
                </Button>
                <Button type="button" variant="outline" onClick={() => setTab('streak')} className="gap-1.5">
                  <Calendar className="h-4 w-4" />
                  عرض سجل المداومة
                </Button>
              </div>
            </div>
          </LabPanel>
        </div>
      )}
    </div>
  );
};

export default SketchLab;
