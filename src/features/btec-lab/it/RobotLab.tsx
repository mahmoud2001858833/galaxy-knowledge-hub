import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabLaw, LabLayout, LabPanel, LabReadouts, LabSlider } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { cn } from '@/lib/utils';
import { downloadText } from '../shared/download';
import { useStored } from '../shared/useStored';
import {
  countCommands,
  run,
  toPython,
  type Command,
  type LevelGroup,
  type RobotLevel,
  type RobotProgram,
  type RobotRunResult,
} from './robot-engine';
import { LEVEL_GROUPS, ROBOT_LEVELS } from './robot-levels';
import { RobotCommandList } from './RobotEditor';
import { RobotMaker } from './RobotMaker';
import { RobotStage } from './RobotStage';

interface StoredRobotState {
  levelId: string;
  programs: Record<string, RobotProgram>;
  stars: Record<string, number>;
}

function isRobotProgram(v: unknown): v is RobotProgram {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return Array.isArray(o.main);
}

function parseStoredRobot(raw: unknown): StoredRobotState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const levelId = typeof o.levelId === 'string' && ROBOT_LEVELS.some((l) => l.id === o.levelId) ? o.levelId : ROBOT_LEVELS[0].id;
  const programs: Record<string, RobotProgram> = {};
  if (o.programs && typeof o.programs === 'object') {
    for (const [k, v] of Object.entries(o.programs as Record<string, unknown>)) {
      if (isRobotProgram(v)) programs[k] = v;
    }
  }
  const stars: Record<string, number> = {};
  if (o.stars && typeof o.stars === 'object') {
    for (const [k, v] of Object.entries(o.stars as Record<string, unknown>)) {
      if (typeof v === 'number' && v >= 0 && v <= 3) stars[k] = Math.round(v);
    }
  }
  return { levelId, programs, stars };
}

type TopMode = 'play' | 'python' | 'maker';
type EditorSlot = 'main' | 'f1' | 'f2';

const EMPTY_PROG: RobotProgram = { main: [], f1: [], f2: [] };

const RobotLab: React.FC = () => {
  const { attempt, skip } = useToolPractice();

  const [stored, setStored] = useStored<StoredRobotState>(
    'robot',
    () => ({ levelId: ROBOT_LEVELS[0].id, programs: {}, stars: {} }),
    parseStoredRobot,
  );

  const [customLevel, setCustomLevel] = useState<RobotLevel | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<LevelGroup>(() => {
    const found = ROBOT_LEVELS.find((l) => l.id === stored.levelId);
    return found?.group ?? 'تسلسل';
  });
  const [topMode, setTopMode] = useState<TopMode>('play');
  const [editorSlot, setEditorSlot] = useState<EditorSlot>('main');
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedPy, setCopiedPy] = useState(false);

  // Playback
  const [runRes, setRunRes] = useState<RobotRunResult | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(320);
  const timerRef = useRef<number | null>(null);

  const activeLevel: RobotLevel = useMemo(() => {
    if (customLevel) return customLevel;
    return ROBOT_LEVELS.find((l) => l.id === stored.levelId) ?? ROBOT_LEVELS[0];
  }, [customLevel, stored.levelId]);

  const currentProgram: RobotProgram = useMemo(() => {
    const saved = stored.programs[activeLevel.id];
    return saved ? { main: saved.main ?? [], f1: saved.f1 ?? [], f2: saved.f2 ?? [] } : EMPTY_PROG;
  }, [stored.programs, activeLevel.id]);

  const cmdCount = useMemo(() => countCommands(currentProgram), [currentProgram]);
  const pythonCode = useMemo(() => toPython(currentProgram), [currentProgram]);

  const setProgram = (next: RobotProgram) => {
    setStored((prev) => ({
      ...prev,
      programs: { ...prev.programs, [activeLevel.id]: next },
    }));
    setRunRes(null);
    setFrameIdx(0);
    setPlaying(false);
  };

  const setSlotCommands = (slot: EditorSlot, cmds: Command[]) => {
    setProgram({
      ...currentProgram,
      [slot]: cmds,
    });
  };

  const selectBuiltInLevel = (lv: RobotLevel) => {
    setCustomLevel(null);
    setSelectedGroup(lv.group);
    setStored((prev) => ({ ...prev, levelId: lv.id }));
    setRunRes(null);
    setFrameIdx(0);
    setPlaying(false);
    setEditorSlot('main');
    if (topMode === 'maker') setTopMode('play');
  };

  const triggerRun = (autoPlay: boolean) => {
    const res = run(activeLevel, currentProgram);
    setRunRes(res);
    setFrameIdx(0);
    setPlaying(autoPlay && res.frames.length > 1);

    if (!customLevel) {
      attempt(`robot-${activeLevel.id}`, res.ok);
      if (res.ok) {
        setStored((prev) => ({
          ...prev,
          stars: {
            ...prev.stars,
            [activeLevel.id]: Math.max(prev.stars[activeLevel.id] ?? 0, res.stars),
          },
        }));
      }
    }
  };

  useEffect(() => {
    if (!playing || !runRes) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? Math.max(speedMs, 650) : speedMs;

    timerRef.current = window.setTimeout(() => {
      setFrameIdx((idx) => {
        if (idx + 1 >= runRes.frames.length - 1) {
          setPlaying(false);
          return runRes.frames.length - 1;
        }
        return idx + 1;
      });
    }, delay);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playing, frameIdx, runRes, speedMs]);

  const initialFrame = useMemo(
    () => ({
      x: activeLevel.start.x,
      y: activeLevel.start.y,
      dir: activeLevel.start.dir,
      holding: 0,
      collected: 0,
      commandId: '__start__',
      note: 'اضغط «شغّل» لتحريك الروبوت.',
      items: (activeLevel.items ?? []).map(([a, b]) => [a, b] as [number, number]),
      dropped: [] as [number, number][],
    }),
    [activeLevel],
  );

  const visibleFrame = runRes ? runRes.frames[Math.min(frameIdx, runRes.frames.length - 1)] : initialFrame;
  const atEnd = runRes !== null && frameIdx >= runRes.frames.length - 1;
  const crashed = Boolean(atEnd && runRes && !runRes.ok && runRes.reason?.includes('اصطدم'));

  const totalStars = Object.values(stored.stars).reduce((acc, s) => acc + s, 0);
  const groupInfo = LEVEL_GROUPS.find((g) => g.group === selectedGroup)!;
  const levelsInGroup = ROBOT_LEVELS.filter((l) => l.group === selectedGroup);

  const handleShowSolution = () => {
    if (!activeLevel.solution) return;
    skip(`robot-${activeLevel.id}`);
    setProgram({
      main: activeLevel.solution.main ?? [],
      f1: activeLevel.solution.f1 ?? [],
      f2: activeLevel.solution.f2 ?? [],
    });
  };

  const handleClearProgram = () => {
    setProgram(EMPTY_PROG);
    setConfirmReset(false);
  };

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(pythonCode);
      setCopiedPy(true);
      window.setTimeout(() => setCopiedPy(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const currentIdxInAll = ROBOT_LEVELS.findIndex((l) => l.id === activeLevel.id);
  const nextBuiltIn = !customLevel && currentIdxInAll >= 0 && currentIdxInAll < ROBOT_LEVELS.length - 1
    ? ROBOT_LEVELS[currentIdxInAll + 1]
    : null;

  return (
    <div className="space-y-5">
      {/* Top mode bar + star counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-3.5 shadow-sm">
        <LabChoice
          label="وضع مختبر الروبوت"
          value={topMode}
          onChange={(v) => setTopMode(v as TopMode)}
          options={[
            { id: 'play', label: 'المستويات والملعب' },
            { id: 'python', label: 'شيفرة بايثون (Python)' },
            { id: 'maker', label: 'صانع المستويات والمشاركة' },
          ]}
        />

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
            <Trophy className="h-3.5 w-3.5 text-gold" />
            النجوم: {totalStars} / {ROBOT_LEVELS.length * 3}
          </span>
        </div>
      </div>

      {/* Level selector strip */}
      {topMode !== 'maker' && (
        <LabPanel title="المجموعات والمستويات (20 مستوى)">
          <div className="space-y-3">
            <LabChoice
              label="اختر مجموعة المستويات"
              value={selectedGroup}
              onChange={(v) => {
                const g = v as LevelGroup;
                setSelectedGroup(g);
                const first = ROBOT_LEVELS.find((l) => l.group === g);
                if (first) selectBuiltInLevel(first);
              }}
              options={LEVEL_GROUPS.map((g) => ({ id: g.group, label: `${g.group} (${g.en})` }))}
            />
            <p className="rounded-xl border border-gold/30 bg-accent/40 px-3 py-2 text-xs font-bold text-accent-foreground">
              <strong>فكرة المجموعة:</strong> {groupInfo.idea}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {levelsInGroup.map((lv) => {
                const earned = stored.stars[lv.id] ?? 0;
                const active = !customLevel && activeLevel.id === lv.id;
                return (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => selectBuiltInLevel(lv)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-right text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-primary bg-primary/10 font-black text-foreground'
                        : 'border-border bg-background hover:border-primary/50',
                    )}
                  >
                    <span className="truncate">{lv.title}</span>
                    <span className="flex shrink-0 items-center gap-0.5" aria-label={`${earned} من 3 نجوم`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={cn('h-3.5 w-3.5', n <= earned ? 'fill-gold text-gold' : 'text-border')}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            {customLevel && (
              <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-foreground">
                <span>أنت تلعب الآن مستوى مخصصا: «{customLevel.title}»</span>
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setCustomLevel(null)}>
                  العودة للمستويات الأساسية
                </Button>
              </div>
            )}
          </div>
        </LabPanel>
      )}

      {topMode === 'maker' ? (
        <RobotMaker
          currentProgram={currentProgram}
          onPlayCustomLevel={(lv) => {
            setCustomLevel(lv);
            setRunRes(null);
            setFrameIdx(0);
            setPlaying(false);
            setTopMode('play');
          }}
        />
      ) : (
        <LabLayout
          controls={
            <LabPanel title="محرر برنامج الروبوت (Blocks)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <LabChoice
                    label="اختر قسم البرنامج"
                    value={editorSlot}
                    onChange={(v) => setEditorSlot(v as EditorSlot)}
                    options={[
                      { id: 'main', label: `الرئيسي (${currentProgram.main.length})` },
                      { id: 'f1', label: `دالة F1 (${currentProgram.f1?.length ?? 0})` },
                      { id: 'f2', label: `دالة F2 (${currentProgram.f2?.length ?? 0})` },
                    ]}
                  />

                  {!confirmReset ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmReset(true)}
                      className="h-8 gap-1 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      ابدأ من جديد
                    </Button>
                  ) : (
                    <div className="flex items-center gap-1 rounded-xl border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs">
                      <span className="font-bold text-destructive">مسح الأوامر؟</span>
                      <Button type="button" size="sm" variant="destructive" className="h-6 px-2 text-[11px]" onClick={handleClearProgram}>
                        نعم
                      </Button>
                      <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-[11px]" onClick={() => setConfirmReset(false)}>
                        لا
                      </Button>
                    </div>
                  )}
                </div>

                <RobotCommandList
                  commands={
                    editorSlot === 'main'
                      ? currentProgram.main
                      : editorSlot === 'f1'
                        ? currentProgram.f1 ?? []
                        : currentProgram.f2 ?? []
                  }
                  onChange={(cmds) => setSlotCommands(editorSlot, cmds)}
                  activeCmdId={runRes ? visibleFrame.commandId : null}
                />

                {activeLevel.solution && (
                  <div className="pt-1">
                    <Button type="button" size="sm" variant="outline" onClick={handleShowSolution} className="gap-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      عرض الحل المثالي (≤ {activeLevel.par} أوامر)
                    </Button>
                  </div>
                )}
              </div>
            </LabPanel>
          }
          stage={
            topMode === 'python' ? (
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-foreground">شيفرة بايثون للبرنامج نفسه</div>
                    <p className="text-xs text-muted-foreground">كل كتلة تبنيها في المحرر تتحول مباشرة إلى شيفرة Python واضحة.</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={handleCopyPython} className="h-8 gap-1.5 text-xs">
                      {copiedPy ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      نسخ
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => downloadText(pythonCode, `robot-${activeLevel.id}.py`)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل .py
                    </Button>
                  </div>
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto rounded-2xl border border-border bg-card p-4 text-left font-mono text-sm leading-relaxed text-foreground"
                >
                  {pythonCode}
                </pre>
              </div>
            ) : (
              <div>
                {/* Mission header */}
                <div className="border-b border-border bg-card px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-foreground">{activeLevel.title}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">{activeLevel.goalText}</p>
                    </div>
                    <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-bold text-foreground">
                      الهدف لـ 3 نجوم: ≤ {activeLevel.par} أوامر
                    </span>
                  </div>
                </div>

                {/* SVG Map */}
                <RobotStage level={activeLevel} frame={visibleFrame} crashed={crashed} />

                {/* Playback bar & Live Feedback */}
                <div className="space-y-3 border-t border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (playing) {
                          setPlaying(false);
                        } else if (runRes && frameIdx < runRes.frames.length - 1) {
                          setPlaying(true);
                        } else {
                          triggerRun(true);
                        }
                      }}
                      className="gap-1.5"
                    >
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {playing ? 'إيقاف مؤقت' : 'شغّل'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!runRes || frameIdx <= 0}
                      onClick={() => {
                        setPlaying(false);
                        setFrameIdx((i) => Math.max(0, i - 1));
                      }}
                      aria-label="خطوة للخلف"
                      className="gap-1"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      رجوع
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(runRes && frameIdx >= runRes.frames.length - 1)}
                      onClick={() => {
                        setPlaying(false);
                        if (!runRes) {
                          const res = run(activeLevel, currentProgram);
                          setRunRes(res);
                          setFrameIdx(res.frames.length > 1 ? 1 : 0);
                        } else {
                          setFrameIdx((i) => Math.min(runRes.frames.length - 1, i + 1));
                        }
                      }}
                      aria-label="خطوة للأمام"
                      className="gap-1"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                      خطوة
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPlaying(false);
                        setRunRes(null);
                        setFrameIdx(0);
                      }}
                      className="gap-1"
                    >
                      <Square className="h-3.5 w-3.5" />
                      إيقاف وإعادة
                    </Button>
                    <div className="min-w-[160px] flex-1">
                      <LabSlider label="السرعة" value={speedMs} min={80} max={800} step={40} unit="مللي ثانية" onChange={setSpeedMs} />
                    </div>
                  </div>

                  {/* Live status & win/error banner */}
                  <div aria-live="polite" className="space-y-2">
                    <div className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground">
                      <span className="text-primary">الحالة:</span> {visibleFrame.note}
                    </div>

                    {atEnd && runRes && (
                      <div
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold',
                          runRes.ok
                            ? 'border-success/40 bg-success/10 text-success'
                            : 'border-destructive/40 bg-destructive/10 text-destructive',
                        )}
                      >
                        <div className="flex items-center gap-2">
                          {runRes.ok ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>
                                أحسنت! وصل الروبوت بنجاح باستخدام {runRes.commands} أمرا ({runRes.stars} من 3 نجوم).
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 shrink-0" />
                              <span>{runRes.reason}</span>
                            </>
                          )}
                        </div>
                        {runRes.ok && nextBuiltIn && (
                          <Button type="button" size="sm" onClick={() => selectBuiltInLevel(nextBuiltIn)} className="h-7 text-xs">
                            المستوى التالي ←
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          }
          footer={
            <>
              <LabReadouts
                items={[
                  { label: 'عدد الأوامر', value: String(cmdCount), tone: cmdCount <= activeLevel.par ? 'success' : 'warning' },
                  { label: 'الحد لـ 3 نجوم', value: String(activeLevel.par), tone: 'gold' },
                  { label: 'عناصر محمولة', value: String(visibleFrame.holding) },
                  { label: 'عناصر مجمّعة', value: String(visibleFrame.collected), tone: 'success' },
                ]}
              />
              <LabLaw
                title="دوال وحسّاسات الروبوت في بايثون"
                formulas={[
                  'forward() · turn_left() · turn_right() · pick() · drop()',
                  'path_ahead() · wall_ahead() · on_item() · at_goal()',
                ]}
                note="يمكنك سحب الأوامر لترتيبها أو استخدام أزرار الأسهم بلوحة المفاتيح، كما يمكنك تبديل النفي (يتحقق / ليس) على أي حسّاس."
              />
            </>
          }
        />
      )}
    </div>
  );
};

export default RobotLab;
