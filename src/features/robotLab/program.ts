/**
 * Block programming for the robot lab: the program model, the missions, and a step-by-step interpreter.
 * Pure TypeScript (no React) so it is easy to test and reason about.
 */

export type Dir = 0 | 1 | 2 | 3; // 0 up, 1 right, 2 down, 3 left (screen directions)
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export type BlockKind = 'forward' | 'left' | 'right' | 'repeat' | 'untilGoal' | 'ifWall';
export interface Block {
  id: string;
  kind: BlockKind;
  /** repeat count */
  n?: number;
  /** repeat / untilGoal / ifWall (then) */
  body?: Block[];
  /** ifWall (else) */
  orElse?: Block[];
}

export const BLOCK_INFO: Record<BlockKind, { label: string; hint: string; container: boolean }> = {
  forward: { label: 'تقدّم خطوة', hint: 'يمشي خانة لقدّام', container: false },
  left: { label: 'استدر يسار', hint: 'يلف ربع لفة لليسار', container: false },
  right: { label: 'استدر يمين', hint: 'يلف ربع لفة لليمين', container: false },
  repeat: { label: 'كرّر', hint: 'يعيد الأوامر اللي جوّاه عدد مرات', container: true },
  untilGoal: { label: 'كرّر حتى توصل', hint: 'يعيد الأوامر لحد ما يوصل العلم', container: true },
  ifWall: { label: 'إذا في حاجز قدّامك', hint: 'الحساس الأمامي بيقرر: نفّذ هاد وإلا نفّذ هاد', container: true },
};

let seq = 0;
export const newBlock = (kind: BlockKind): Block => ({
  id: `b${Date.now().toString(36)}${(seq++).toString(36)}`,
  kind,
  ...(kind === 'repeat' ? { n: 3, body: [] } : {}),
  ...(kind === 'untilGoal' ? { body: [] } : {}),
  ...(kind === 'ifWall' ? { body: [], orElse: [] } : {}),
});

export const countBlocks = (p: Block[]): number =>
  p.reduce((s, b) => s + 1 + countBlocks(b.body ?? []) + countBlocks(b.orElse ?? []), 0);

/* ───────────────────────── missions ───────────────────────── */

export interface Mission {
  id: string;
  title: string;
  goal: string;
  hint: string;
  /** rows of the map: '#' wall, '.' floor, 'S' start, 'G' goal (flag), 'B' battery */
  map: string[];
  startDir: Dir;
  /** block count for three stars */
  best: number;
  /** blocks the palette offers */
  allow: BlockKind[];
}

export const MISSIONS: Mission[] = [
  {
    id: 'm1', title: 'أول خطوة', goal: 'وصّل الروبوت للعلم.', hint: 'العلم قدّامك مباشرة، كم خطوة بدك؟',
    map: ['#######', '#.....#', '#S...G#', '#.....#', '#######'], startDir: 1, best: 4, allow: ['forward', 'left', 'right'],
  },
  {
    id: 'm2', title: 'المنعطف', goal: 'امشِ ولف مع الممر لحد العلم.', hint: 'امشِ لآخر الممر، بعدين لف لتحت.',
    map: ['#######', '#S...##', '####.##', '####.##', '####G##', '#######'], startDir: 1, best: 7, allow: ['forward', 'left', 'right'],
  },
  {
    id: 'm3', title: 'قوة التكرار', goal: 'ممر طويل: خلّص المهمة بأقل عدد مكعبات.', hint: 'بدل ما تحط «تقدّم» ٨ مرات، حطها جوّا «كرّر».',
    map: ['##########', '#S.......G#', '##########'], startDir: 1, best: 2, allow: ['forward', 'left', 'right', 'repeat'],
  },
  {
    id: 'm4', title: 'الدرج', goal: 'انزل الدرج للعلم.', hint: 'الدرج نمط بيتكرر: تقدّم، يمين، تقدّم، يسار.',
    map: ['########', '#S.#####', '##..####', '###..###', '####..##', '#####.G#', '########'], startDir: 1, best: 6, allow: ['forward', 'left', 'right', 'repeat'],
  },
  {
    id: 'm5', title: 'اشحن البطاريات', goal: 'اجمع البطاريات الثلاث وبعدين روح للعلم.', hint: 'الطريق مربع: كل ضلع ٤ خطوات ولفة يمين. «كرّر» جوّا «كرّر» بتختصر كثير.',
    map: ['#######', '#S.B..#', '#.###.#', '#G###B#', '#.###.#', '#..B..#', '#######'], startDir: 1, best: 4, allow: ['forward', 'left', 'right', 'repeat'],
  },
  {
    id: 'm6', title: 'المتاهة الذكية', goal: 'الروبوت ما بيعرف الطريق! خليه يقرر لحاله بالحساس.', hint: 'جرّب: كرّر حتى توصل { إذا في حاجز قدّامك: استدر يمين، وإلا: تقدّم }',
    map: ['#########', '#S......#', '#######.#', '#....G#.#', '#.#####.#', '#.......#', '#########'], startDir: 1, best: 4, allow: ['forward', 'left', 'right', 'repeat', 'untilGoal', 'ifWall'],
  },
];

/* ───────────────────────── world + interpreter ───────────────────────── */

export interface World {
  w: number;
  h: number;
  walls: Set<string>;
  goal: { x: number; y: number };
  batteries: Set<string>;
}

export interface RobotState {
  x: number;
  y: number;
  dir: Dir;
  /** total quarter turns, so rotation animates the short way */
  turns: number;
  collected: Set<string>;
  trail: { x: number; y: number }[];
}

export const key = (x: number, y: number) => `${x},${y}`;

export function parseMission(m: Mission): { world: World; start: RobotState } {
  const walls = new Set<string>();
  const batteries = new Set<string>();
  let goal = { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  m.map.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '#') walls.add(key(x, y));
      if (c === 'G') goal = { x, y };
      if (c === 'B') batteries.add(key(x, y));
      if (c === 'S') { sx = x; sy = y; }
    }),
  );
  return {
    world: { w: m.map[0].length, h: m.map.length, walls, goal, batteries },
    start: { x: sx, y: sy, dir: m.startDir, turns: m.startDir, collected: new Set(), trail: [{ x: sx, y: sy }] },
  };
}

export const wallAhead = (world: World, r: RobotState) => {
  const nx = r.x + DX[r.dir];
  const ny = r.y + DY[r.dir];
  return nx < 0 || ny < 0 || nx >= world.w || ny >= world.h || world.walls.has(key(nx, ny));
};

export const atGoal = (world: World, r: RobotState) => r.x === world.goal.x && r.y === world.goal.y;
export const allCollected = (world: World, r: RobotState) => r.collected.size === world.batteries.size;

export type Step =
  | { kind: 'move'; blockId: string }
  | { kind: 'turn'; blockId: string; by: 1 | -1 }
  | { kind: 'sense'; blockId: string; wall: boolean };

export type Outcome = 'running' | 'crash' | 'success' | 'goal-missing-batteries' | 'ended' | 'too-long';

/**
 * Runs the program one primitive action at a time. Sensing reads the live robot state, so the generator
 * must be advanced only after the previous step has been applied (applyStep).
 */
export function* run(program: Block[], world: World, getRobot: () => RobotState, maxSteps = 400): Generator<Step, void, void> {
  let steps = 0;
  function* exec(list: Block[]): Generator<Step, void, void> {
    for (const b of list) {
      if (steps > maxSteps) return;
      if (atGoal(world, getRobot()) && allCollected(world, getRobot())) return;
      switch (b.kind) {
        case 'forward': steps++; yield { kind: 'move', blockId: b.id }; break;
        case 'left': steps++; yield { kind: 'turn', blockId: b.id, by: -1 }; break;
        case 'right': steps++; yield { kind: 'turn', blockId: b.id, by: 1 }; break;
        case 'repeat':
          for (let i = 0; i < (b.n ?? 1); i++) yield* exec(b.body ?? []);
          break;
        case 'untilGoal': {
          let guard = 0;
          while (!(atGoal(world, getRobot()) && allCollected(world, getRobot())) && steps <= maxSteps && guard++ < maxSteps) {
            const before = steps;
            yield* exec(b.body ?? []);
            if (steps === before) { steps++; yield { kind: 'sense', blockId: b.id, wall: false }; }
          }
          break;
        }
        case 'ifWall': {
          const wall = wallAhead(world, getRobot());
          steps++;
          yield { kind: 'sense', blockId: b.id, wall };
          yield* exec(wall ? b.body ?? [] : b.orElse ?? []);
          break;
        }
      }
    }
  }
  yield* exec(program);
}

/** Applies one step; returns the new robot (immutable) and whether it crashed. */
export function applyStep(world: World, r: RobotState, s: Step): { robot: RobotState; crash: boolean } {
  if (s.kind === 'turn') {
    const turns = r.turns + s.by;
    return { robot: { ...r, turns, dir: (((turns % 4) + 4) % 4) as Dir }, crash: false };
  }
  if (s.kind === 'sense') return { robot: r, crash: false };
  if (wallAhead(world, r)) return { robot: r, crash: true };
  const x = r.x + DX[r.dir];
  const y = r.y + DY[r.dir];
  const collected = new Set(r.collected);
  if (world.batteries.has(key(x, y))) collected.add(key(x, y));
  return { robot: { ...r, x, y, collected, trail: [...r.trail, { x, y }] }, crash: false };
}

export function stars(m: Mission, used: number): 1 | 2 | 3 {
  if (used <= m.best) return 3;
  if (used <= m.best + 2) return 2;
  return 1;
}
