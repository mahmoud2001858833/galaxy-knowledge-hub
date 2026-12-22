import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Mountain, Pause, Play, RotateCcw, Square, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { cn } from '@/lib/utils';
import { CELL_HEAVY, CELL_OPEN, CELL_WALL, gridSearch, type GridKind } from './algorithms';

const ROWS = 10;
const COLS = 14;

type Brush = 'wall' | 'heavy' | 'open' | 'start' | 'goal';

function makeEmptyGrid(): number[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => CELL_OPEN));
}

function makePresetGrid(preset: 'maze' | 'weights' | 'empty'): number[][] {
  const g = makeEmptyGrid();
  if (preset === 'maze') {
    const walls: [number, number][] = [
      [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3],
      [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6],
      [1, 9], [2, 9], [3, 9], [4, 9], [5, 9], [6, 9],
      [6, 10], [6, 11],
    ];
    walls.forEach(([r, c]) => {
      g[r][c] = CELL_WALL;
    });
  } else if (preset === 'weights') {
    for (let r = 1; r <= 8; r++) {
      for (let c = 5; c <= 8; c++) {
        g[r][c] = CELL_HEAVY;
      }
    }
    g[2][3] = CELL_WALL;
    g[3][3] = CELL_WALL;
    g[4][3] = CELL_WALL;
  }
  return g;
}

const GRID_ALGOS: { id: GridKind; label: string; desc: string }[] = [
  { id: 'bfs', label: 'BFS (بالعرض أولا)', desc: 'يجد أقل عدد خطوات، لكنه يتجاهل أوزان الخلايا الثقيلة.' },
  { id: 'dfs', label: 'DFS (بالعمق أولا)', desc: 'يتعمق في مسار واحد أولا؛ لا يضمن أقصر مسار.' },
  { id: 'dijkstra', label: 'ديكسترا (Dijkstra)', desc: 'يضمن أقل تكلفة إجمالية مع مراعاة الخلايا الثقيلة.' },
  { id: 'astar', label: 'A* (نجمة)', desc: 'يستخدم مسافة مانهاتن نحو الهدف ليصل لأقل تكلفة بزيارات أقل.' },
];

export const AlgorithmsPathfinder: React.FC = () => {
  const [grid, setGrid] = useState<number[][]>(() => makePresetGrid('weights'));
  const [start, setStart] = useState<[number, number]>([4, 1]);
  const [goal, setGoal] = useState<[number, number]>([4, 12]);
  const [algo, setAlgo] = useState<GridKind>('astar');
  const [brush, setBrush] = useState<Brush>('wall');
  const [focusCell, setFocusCell] = useState<[number, number]>([0, 0]);
  const [painting, setPainting] = useState(false);

  const [animStep, setAnimStep] = useState<number>(-1);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const result = useMemo(() => gridSearch(algo, grid, start, goal), [algo, grid, start, goal]);

  useEffect(() => {
    setPlaying(false);
    setAnimStep(result.visited.length);
  }, [result]);

  useEffect(() => {
    if (!playing) return;
    timerRef.current = window.setTimeout(() => {
      setAnimStep((s) => {
        if (s + 1 >= result.visited.length) {
          setPlaying(false);
          return result.visited.length;
        }
        return s + 1;
      });
    }, 35);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playing, animStep, result.visited.length]);

  const applyBrush = (r: number, c: number) => {
    const isStart = r === start[0] && c === start[1];
    const isGoal = r === goal[0] && c === goal[1];

    if (brush === 'start') {
      if (isGoal) return;
      setStart([r, c]);
      setGrid((prev) => {
        const next = prev.map((row) => [...row]);
        if (next[r][c] === CELL_WALL) next[r][c] = CELL_OPEN;
        return next;
      });
      return;
    }
    if (brush === 'goal') {
      if (isStart) return;
      setGoal([r, c]);
      setGrid((prev) => {
        const next = prev.map((row) => [...row]);
        if (next[r][c] === CELL_WALL) next[r][c] = CELL_OPEN;
        return next;
      });
      return;
    }
    if (isStart || isGoal) return;

    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = brush === 'wall' ? CELL_WALL : brush === 'heavy' ? CELL_HEAVY : CELL_OPEN;
      return next;
    });
  };

  const visitedSet = useMemo(() => {
    const set = new Set<string>();
    const limit = animStep < 0 ? 0 : Math.min(animStep, result.visited.length);
    for (let i = 0; i < limit; i++) {
      const [r, c] = result.visited[i];
      set.add(`${r},${c}`);
    }
    return set;
  }, [result.visited, animStep]);

  const pathSet = useMemo(() => {
    const set = new Set<string>();
    if (animStep >= result.visited.length) {
      result.path.forEach(([r, c]) => set.add(`${r},${c}`));
    }
    return set;
  }, [result.path, result.visited.length, animStep]);

  const handleGridKeyDown = (e: React.KeyboardEvent, r: number, c: number) => {
    if (e.key === 'ArrowUp' && r > 0) {
      e.preventDefault();
      setFocusCell([r - 1, c]);
    } else if (e.key === 'ArrowDown' && r < ROWS - 1) {
      e.preventDefault();
      setFocusCell([r + 1, c]);
    } else if (e.key === 'ArrowLeft' && c > 0) {
      e.preventDefault();
      setFocusCell([r, c - 1]);
    } else if (e.key === 'ArrowRight' && c < COLS - 1) {
      e.preventDefault();
      setFocusCell([r, c + 1]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      applyBrush(r, c);
    }
  };

  const activeMeta = GRID_ALGOS.find((a) => a.id === algo)!;

  return (
    <div className="space-y-4">
      <LabPanel title="إيجاد المسار على الشبكة (Path-Finding)">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="اختر خوارزمية إيجاد المسار"
              value={algo}
              onChange={(v) => setAlgo(v as GridKind)}
              options={GRID_ALGOS.map((a) => ({ id: a.id, label: a.label }))}
            />
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={() => setGrid(makePresetGrid('weights'))}>
                مثال خلايا ثقيلة
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setGrid(makePresetGrid('maze'))}>
                متاهة
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setGrid(makePresetGrid('empty'))}>
                مسح الشبكة
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">{activeMeta.desc}</p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <LabChoice
              label="أداة الرسم على الشبكة"
              value={brush}
              onChange={(v) => setBrush(v as Brush)}
              options={[
                { id: 'wall', label: 'جدار' },
                { id: 'heavy', label: 'خلية ثقيلة (×5)' },
                { id: 'open', label: 'ممر مفتوح' },
                { id: 'start', label: 'نقطة البداية' },
                { id: 'goal', label: 'نقطة الهدف' },
              ]}
            />

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (playing) {
                    setPlaying(false);
                  } else {
                    setAnimStep(0);
                    setPlaying(true);
                  }
                }}
                className="gap-1.5"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'إيقاف' : 'عرض الاستكشاف'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setPlaying(false);
                  setAnimStep(result.visited.length);
                }}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                النتيجة الكاملة
              </Button>
            </div>
          </div>

          {/* Paintable & keyboard-accessible grid */}
          <div className="overflow-x-auto pb-1">
            <div
              dir="ltr"
              className="mx-auto grid w-fit gap-1 rounded-2xl border border-border bg-background p-2.5 select-none"
              style={{ gridTemplateColumns: `repeat(${COLS}, minmax(22px, 34px))`, touchAction: 'none' }}
              onPointerUp={() => setPainting(false)}
              onPointerLeave={() => setPainting(false)}
              role="grid"
              aria-label="شبكة إيجاد المسار؛ استخدم الفأرة أو مفاتيح الأسهم ومفتاح المسافة للرسم"
            >
              {grid.map((row, r) =>
                row.map((val, c) => {
                  const k = `${r},${c}`;
                  const isStart = r === start[0] && c === start[1];
                  const isGoal = r === goal[0] && c === goal[1];
                  const isWall = val === CELL_WALL;
                  const isHeavy = val === CELL_HEAVY;
                  const isPath = pathSet.has(k);
                  const isVisited = visitedSet.has(k);
                  const isFocused = focusCell[0] === r && focusCell[1] === c;

                  const cellDesc = isStart
                    ? 'البداية'
                    : isGoal
                      ? 'الهدف'
                      : isWall
                        ? 'جدار'
                        : isHeavy
                          ? 'خلية ثقيلة بتكلفة 5'
                          : isPath
                            ? 'ضمن المسار الأمثل'
                            : isVisited
                              ? 'خلية مستكشفة'
                              : 'ممر مفتوح';

                  return (
                    <button
                      key={k}
                      type="button"
                      aria-label={`صف ${r + 1} عمود ${c + 1}: ${cellDesc}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setPainting(true);
                        setFocusCell([r, c]);
                        applyBrush(r, c);
                      }}
                      onPointerEnter={() => {
                        if (painting) applyBrush(r, c);
                      }}
                      onKeyDown={(e) => handleGridKeyDown(e, r, c)}
                      onFocus={() => setFocusCell([r, c])}
                      className={cn(
                        'flex aspect-square items-center justify-center rounded-md border text-[10px] font-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isStart
                          ? 'border-primary bg-primary text-primary-foreground'
                          : isGoal
                            ? 'border-success bg-success text-primary-foreground'
                            : isWall
                              ? 'border-foreground/30 bg-foreground/80 text-background'
                              : isPath
                                ? 'border-gold bg-gold text-gold-foreground'
                                : isHeavy && isVisited
                                  ? 'border-warning bg-warning/35 text-foreground'
                                  : isHeavy
                                    ? 'border-warning/60 bg-warning/20 text-warning'
                                    : isVisited
                                      ? 'border-primary/30 bg-primary/20 text-primary'
                                      : 'border-border bg-card text-muted-foreground hover:border-primary/40',
                        isFocused && 'ring-2 ring-ring',
                      )}
                    >
                      {isStart ? (
                        <Navigation className="h-3.5 w-3.5" aria-hidden />
                      ) : isGoal ? (
                        <Flag className="h-3.5 w-3.5" aria-hidden />
                      ) : isWall ? (
                        <Square className="h-3 w-3 fill-current" aria-hidden />
                      ) : isHeavy ? (
                        <Mountain className="h-3.5 w-3.5" aria-hidden />
                      ) : isPath ? (
                        '•'
                      ) : null}
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          <div aria-live="polite" className="text-xs font-bold text-muted-foreground">
            {result.found
              ? `تم إيجاد المسار بطول ${Math.max(0, result.path.length - 1)} خطوة وتكلفة إجمالية ${result.cost} بعد استكشاف ${result.visited.length} خلية.`
              : 'لا يوجد مسار مفتوح بين البداية والهدف (الجدران تغلق الطريق).'}
          </div>
        </div>
      </LabPanel>

      <LabReadouts
        items={[
          { label: 'خلايا مستكشفة', value: String(result.visited.length) },
          { label: 'طول المسار', value: result.found ? String(Math.max(0, result.path.length - 1)) : '—', tone: 'gold' },
          { label: 'التكلفة الإجمالية', value: result.found ? String(result.cost) : '—', tone: 'success' },
          { label: 'الحالة', value: result.found ? 'وُجد' : 'مسدود', tone: result.found ? 'success' : 'destructive' },
        ]}
      />
    </div>
  );
};
