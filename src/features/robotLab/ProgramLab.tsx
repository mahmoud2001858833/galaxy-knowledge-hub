import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, BatteryCharging, CheckCircle2, ChevronLeft, CornerUpLeft, CornerUpRight, Flag, Lightbulb, MoveUp, Play,
  Radar, Repeat, RotateCcw, Square, Star, Trash2, XCircle, type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  BLOCK_INFO, MISSIONS, allCollected, applyStep, atGoal, countBlocks, key, newBlock, parseMission, run, stars,
  type Block, type BlockKind, type RobotState, type Step,
} from './program';

/**
 * «برمج الروبوت»: six missions, a block editor (with nested repeat / until-goal / if-wall), and an animated
 * grid where the running block is highlighted. Progress (stars) is kept in localStorage.
 */

const ICON: Record<BlockKind, LucideIcon> = {
  forward: MoveUp, left: CornerUpLeft, right: CornerUpRight, repeat: Repeat, untilGoal: Flag, ifWall: Radar,
};
const TONE: Record<BlockKind, string> = {
  forward: '--brand-to', left: '--chart-4', right: '--chart-4', repeat: '--gold', untilGoal: '--brand-from', ifWall: '--chart-5',
};
const PROGRESS_KEY = 'robotLab:stars';
const CELL = 44;

/** Where new blocks go: the program root, or a container's body / else branch. */
type Target = { id: string; branch: 'body' | 'orElse' } | null;

/* ── immutable tree helpers ── */
function mapTree(list: Block[], fn: (b: Block) => Block | null): Block[] {
  const out: Block[] = [];
  for (const b of list) {
    const r = fn(b);
    if (!r) continue;
    out.push({ ...r, ...(r.body ? { body: mapTree(r.body, fn) } : {}), ...(r.orElse ? { orElse: mapTree(r.orElse, fn) } : {}) });
  }
  return out;
}
function moveIn(list: Block[], id: string, by: -1 | 1): Block[] {
  const i = list.findIndex((b) => b.id === id);
  if (i >= 0) {
    const j = i + by;
    if (j < 0 || j >= list.length) return list;
    const copy = [...list];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  }
  return list.map((b) => ({ ...b, ...(b.body ? { body: moveIn(b.body, id, by) } : {}), ...(b.orElse ? { orElse: moveIn(b.orElse, id, by) } : {}) }));
}
function insert(list: Block[], target: Target, block: Block): Block[] {
  if (!target) return [...list, block];
  return list.map((b) => {
    if (b.id === target.id) return { ...b, [target.branch]: [...(b[target.branch] ?? []), block] };
    return { ...b, ...(b.body ? { body: insert(b.body, target, block) } : {}), ...(b.orElse ? { orElse: insert(b.orElse, target, block) } : {}) };
  });
}
const exists = (list: Block[], id: string): boolean => list.some((b) => b.id === id || exists(b.body ?? [], id) || exists(b.orElse ?? [], id));

type Status = { kind: 'idle' | 'running' | 'success' | 'crash' | 'incomplete' | 'missing'; text?: string };

export const ProgramLab: React.FC = () => {
  const [missionIdx, setMissionIdx] = useState(0);
  const mission = MISSIONS[missionIdx];
  const { world, start } = useMemo(() => parseMission(mission), [mission]);
  const [program, setProgram] = useState<Block[]>([]);
  const [target, setTarget] = useState<Target>(null);
  const [robot, setRobot] = useState<RobotState>(start);
  const [active, setActive] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [speed, setSpeed] = useState(2);
  const [showHint, setShowHint] = useState(false);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); } catch { return {}; }
  });
  const timer = useRef<number | null>(null);
  const robotRef = useRef(robot);
  robotRef.current = robot;

  const stop = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const reset = useCallback(() => {
    stop();
    setRobot(start);
    setActive(null);
    setStatus({ kind: 'idle' });
  }, [start, stop]);

  useEffect(() => {
    stop();
    setProgram([]);
    setTarget(null);
    setRobot(start);
    setActive(null);
    setStatus({ kind: 'idle' });
    setShowHint(false);
  }, [start, stop]);
  useEffect(() => stop, [stop]);

  const used = countBlocks(program);

  const runProgram = () => {
    if (!program.length) return;
    stop();
    let r = start;
    setRobot(start);
    robotRef.current = start;
    setStatus({ kind: 'running' });
    const gen = run(program, world, () => r);
    const delay = [700, 420, 220, 90][speed];
    const tick = () => {
      const next = gen.next();
      if (next.done) {
        setActive(null);
        if (atGoal(world, r) && allCollected(world, r)) {
          const s = stars(mission, used);
          setStatus({ kind: 'success', text: s === 3 ? 'ممتاز! أقصر برنامج ممكن.' : `نجحت! جرّب تختصر لـ ${mission.best} مكعبات لثلاث نجوم.` });
          setProgress((p) => {
            const n = { ...p, [mission.id]: Math.max(p[mission.id] ?? 0, s) };
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(n));
            return n;
          });
        } else if (atGoal(world, r)) {
          setStatus({ kind: 'missing', text: 'وصلت العلم بس في بطاريات ما جمعتها.' });
        } else {
          setStatus({ kind: 'incomplete', text: 'البرنامج خلص والروبوت لسا ما وصل. زيد أوامر.' });
        }
        return;
      }
      const step = next.value as Step;
      setActive(step.blockId);
      const o = applyStep(world, r, step);
      if (o.crash) {
        setStatus({ kind: 'crash', text: 'خبط بالحاجز! الحساس الأمامي كان رح يحميك.' });
        return;
      }
      r = o.robot;
      setRobot(r);
      timer.current = window.setTimeout(tick, delay);
    };
    timer.current = window.setTimeout(tick, 150);
  };

  const add = (kind: BlockKind) => {
    if (status.kind === 'running') return;
    reset();
    const b = newBlock(kind);
    setProgram((p) => insert(p, target && exists(p, target.id) ? target : null, b));
    if (BLOCK_INFO[kind].container) setTarget({ id: b.id, branch: 'body' });
  };
  const remove = (id: string) => {
    reset();
    setProgram((p) => mapTree(p, (b) => (b.id === id ? null : b)));
    if (target?.id === id) setTarget(null);
  };
  const setN = (id: string, n: number) => setProgram((p) => mapTree(p, (b) => (b.id === id ? { ...b, n } : b)));
  const move = (id: string, by: -1 | 1) => setProgram((p) => moveIn(p, id, by));

  const renderList = (list: Block[], depth: number): React.ReactNode => (
    <ol className={cn('space-y-1.5', depth > 0 && 'mt-1.5')}>
      {list.map((b) => {
        const Icon = ICON[b.kind];
        const tone = TONE[b.kind];
        const isActive = active === b.id;
        return (
          <li key={b.id}>
            <div
              className={cn(
                'afaq-on-color group flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-bold text-white shadow-sm transition',
                isActive && 'ring-2 ring-offset-2 ring-offset-card ring-foreground scale-[1.02]',
              )}
              style={{ background: `hsl(var(${tone}))` }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{BLOCK_INFO[b.kind].label}</span>
              {b.kind === 'repeat' && (
                <label className="flex items-center gap-1 text-xs">
                  <input
                    type="number" min={1} max={12} value={b.n}
                    onChange={(e) => setN(b.id, Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                    className="w-11 rounded-md bg-white/25 px-1 py-0.5 text-center text-white outline-none ring-1 ring-white/40 focus:ring-white"
                    aria-label="عدد مرات التكرار" dir="ltr"
                  />
                  مرات
                </label>
              )}
              <span className="flex opacity-70 transition group-hover:opacity-100">
                <button type="button" onClick={() => move(b.id, -1)} className="rounded p-0.5 hover:bg-white/20" aria-label="لفوق"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => move(b.id, 1)} className="rounded p-0.5 hover:bg-white/20" aria-label="لتحت"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => remove(b.id)} className="rounded p-0.5 hover:bg-white/20" aria-label="احذف"><Trash2 className="h-3.5 w-3.5" /></button>
              </span>
            </div>
            {BLOCK_INFO[b.kind].container && (
              <div className="ms-4 border-s-2 ps-2.5" style={{ borderColor: `hsl(var(${tone}) / 0.5)` }}>
                {(['body', ...(b.kind === 'ifWall' ? ['orElse'] as const : [])] as const).map((branch) => {
                  const selected = target?.id === b.id && target.branch === branch;
                  const items = b[branch] ?? [];
                  return (
                    <div key={branch} className="py-1">
                      {b.kind === 'ifWall' && <p className="text-xs font-bold text-muted-foreground">{branch === 'body' ? 'إذا في حاجز:' : 'وإلا:'}</p>}
                      {renderList(items, depth + 1)}
                      <button
                        type="button"
                        onClick={() => setTarget(selected ? null : { id: b.id, branch })}
                        className={cn(
                          'mt-1.5 w-full rounded-lg border border-dashed px-2 py-1 text-xs font-semibold transition',
                          selected ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/50',
                        )}
                      >
                        {selected ? 'المكعبات الجديدة بتنضاف هون ✓' : '+ أضف هون'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );

  const W = world.w * CELL;
  const H = world.h * CELL;
  const earned = progress[mission.id] ?? 0;

  return (
    <div className="space-y-5">
      {/* mission picker */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="المهمات">
        {MISSIONS.map((m, i) => {
          const s = progress[m.id] ?? 0;
          const locked = i > 0 && !(progress[MISSIONS[i - 1].id] ?? 0) && !s;
          return (
            <button
              key={m.id} type="button" role="tab" aria-selected={i === missionIdx} disabled={locked}
              onClick={() => setMissionIdx(i)}
              className={cn(
                'flex min-w-[8.5rem] shrink-0 flex-col items-start gap-1 rounded-2xl border px-3 py-2 text-start transition',
                i === missionIdx ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/40',
                locked && 'cursor-not-allowed opacity-50',
              )}
            >
              <span className="text-xs font-bold text-muted-foreground">المهمة {i + 1}</span>
              <span className="text-sm font-black text-foreground">{m.title}</span>
              <span className="flex gap-0.5" aria-label={`${s} من 3 نجوم`}>
                {[1, 2, 3].map((k) => <Star key={k} className={cn('h-3.5 w-3.5', k <= s ? 'fill-gold text-gold' : 'text-border')} aria-hidden />)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* world */}
        <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-black text-card-foreground">{mission.title}</h3>
              <p className="text-sm text-muted-foreground">{mission.goal}</p>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">
              {[1, 2, 3].map((k) => <Star key={k} className={cn('h-3.5 w-3.5', k <= earned ? 'fill-gold text-gold' : 'text-border')} aria-hidden />)}
              <span className="ms-1">٣ نجوم بـ {mission.best} مكعبات</span>
            </span>
          </div>
          <div className="overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[34rem]" role="img" aria-label={`عالم المهمة: الروبوت عند ${robot.x},${robot.y}`}>
              {Array.from({ length: world.h }, (_, y) =>
                Array.from({ length: world.w }, (_, x) => {
                  const wall = world.walls.has(key(x, y));
                  return (
                    <rect
                      key={`${x}-${y}`} x={x * CELL + 1.5} y={y * CELL + 1.5} width={CELL - 3} height={CELL - 3} rx={wall ? 9 : 7}
                      fill={wall ? 'hsl(var(--foreground) / 0.78)' : 'hsl(var(--secondary))'}
                    />
                  );
                }),
              )}
              {/* trail */}
              <polyline
                points={robot.trail.map((p) => `${p.x * CELL + CELL / 2},${p.y * CELL + CELL / 2}`).join(' ')}
                fill="none" stroke="hsl(var(--brand-to) / 0.55)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 9"
              />
              {/* batteries */}
              {[...world.batteries].map((k) => {
                const [x, y] = k.split(',').map(Number);
                const got = robot.collected.has(k);
                return (
                  <g key={k} transform={`translate(${x * CELL + CELL / 2} ${y * CELL + CELL / 2})`} opacity={got ? 0.18 : 1}>
                    <rect x={-8} y={-12} width={16} height={24} rx={4} fill="hsl(var(--gold))" />
                    <rect x={-4} y={-15} width={8} height={4} rx={1.5} fill="hsl(var(--gold))" />
                    <path d="M1 -7 L-4 1 H0 L-1 7 L4 -1 H0 Z" fill="hsl(var(--gold-foreground))" />
                  </g>
                );
              })}
              {/* goal */}
              <g transform={`translate(${world.goal.x * CELL + CELL / 2} ${world.goal.y * CELL + CELL / 2})`}>
                <circle r={16} fill="hsl(var(--brand-from) / 0.18)" />
                <path d="M-6 12 V-13" stroke="hsl(var(--brand-from))" strokeWidth={3} strokeLinecap="round" />
                <path d="M-6 -13 L10 -8 L-6 -2 Z" fill="hsl(var(--brand-from))" />
              </g>
              {/* robot */}
              <g style={{ transform: `translate(${robot.x * CELL + CELL / 2}px, ${robot.y * CELL + CELL / 2}px)`, transition: 'transform 0.22s ease-out' }}>
                <g style={{ transform: `rotate(${robot.turns * 90}deg)`, transition: 'transform 0.22s ease-out' }}>
                  {status.kind === 'running' && active && <path d={`M0 -16 L-10 -${CELL} L10 -${CELL} Z`} fill="hsl(var(--chart-5) / 0.22)" />}
                  <rect x={-15} y={-14} width={30} height={30} rx={9} fill="hsl(var(--primary))" />
                  <rect x={-19} y={-10} width={5} height={20} rx={2} fill="hsl(var(--foreground) / 0.7)" />
                  <rect x={14} y={-10} width={5} height={20} rx={2} fill="hsl(var(--foreground) / 0.7)" />
                  <circle cx={-6} cy={-5} r={3.5} fill="hsl(var(--primary-foreground))" />
                  <circle cx={6} cy={-5} r={3.5} fill="hsl(var(--primary-foreground))" />
                  <path d="M0 -14 L-5 -20 H5 Z" fill="hsl(var(--chart-5))" />
                </g>
              </g>
              {status.kind === 'crash' && (
                <g transform={`translate(${robot.x * CELL + CELL / 2} ${robot.y * CELL + CELL / 2})`}>
                  <circle r={20} fill="none" stroke="hsl(var(--destructive))" strokeWidth={3} strokeDasharray="4 4" />
                </g>
              )}
            </svg>
          </div>

          {/* status */}
          <div aria-live="polite" className="mt-3 min-h-[2.75rem]">
            {status.kind === 'success' && (
              <p className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-2.5 text-sm font-bold text-success">
                <CheckCircle2 className="h-5 w-5 shrink-0" />{status.text}
                {missionIdx < MISSIONS.length - 1 && (
                  <button type="button" onClick={() => setMissionIdx(missionIdx + 1)} className="ms-auto inline-flex items-center gap-1 rounded-full bg-success px-3 py-1 text-xs text-primary-foreground">
                    المهمة التالية <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                )}
              </p>
            )}
            {(status.kind === 'crash' || status.kind === 'incomplete' || status.kind === 'missing') && (
              <p className="flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-2.5 text-sm font-bold text-destructive">
                <XCircle className="h-5 w-5 shrink-0" />{status.text}
              </p>
            )}
            {status.kind === 'idle' && (
              <p className="text-sm text-muted-foreground">
                ركّب البرنامج من المكعبات، بعدين اضغط «شغّل». البطاريات: {robot.collected.size}/{world.batteries.size}
                <BatteryCharging className="ms-1 inline h-4 w-4 text-gold" aria-hidden />
              </p>
            )}
          </div>
        </div>

        {/* editor */}
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div>
            <p className="mb-2 text-sm font-black text-card-foreground">المكعبات</p>
            <div className="flex flex-wrap gap-1.5">
              {mission.allow.map((k) => {
                const Icon = ICON[k];
                return (
                  <button
                    key={k} type="button" onClick={() => add(k)} title={BLOCK_INFO[k].hint}
                    className="afaq-on-color inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5"
                    style={{ background: `hsl(var(${TONE[k]}))` }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden />{BLOCK_INFO[k].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-[10rem] flex-1 rounded-2xl bg-secondary/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-black text-foreground">برنامجك</p>
              <span className="text-xs font-bold text-muted-foreground">{used} مكعب</span>
            </div>
            {program.length ? renderList(program, 0) : <p className="py-6 text-center text-sm text-muted-foreground">اضغط على مكعب ليضاف هون</p>}
            {target && (
              <button type="button" onClick={() => setTarget(null)} className="mt-2 w-full rounded-lg border border-dashed border-border px-2 py-1 text-xs font-semibold text-muted-foreground hover:border-primary/50">
                رجّع الإضافة لآخر البرنامج
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {status.kind === 'running' ? (
              <button type="button" onClick={reset} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-destructive px-4 py-2.5 text-sm font-bold text-destructive-foreground">
                <Square className="h-4 w-4" /> أوقف
              </button>
            ) : (
              <button type="button" onClick={runProgram} disabled={!program.length} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50">
                <Play className="h-4 w-4" /> شغّل
              </button>
            )}
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-2xl border border-border px-3 py-2.5 text-sm font-bold hover:border-primary/40" aria-label="رجّع الروبوت لمكانه">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => { reset(); setProgram([]); setTarget(null); }} className="inline-flex items-center gap-1.5 rounded-2xl border border-border px-3 py-2.5 text-sm font-bold hover:border-destructive/40" aria-label="امسح البرنامج">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs font-bold text-muted-foreground">
            السرعة
            <input type="range" min={0} max={3} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="flex-1 accent-primary" />
          </label>
          <button type="button" onClick={() => setShowHint((v) => !v)} className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-primary">
            <Lightbulb className="h-4 w-4" /> {showHint ? 'خبّي التلميح' : 'بدك تلميح؟'}
          </button>
          {showHint && <p className="rounded-2xl bg-gold/15 px-3 py-2 text-sm leading-relaxed text-foreground">{mission.hint}</p>}
        </div>
      </div>
    </div>
  );
};
