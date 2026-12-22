/**
 * محرك برمجة الروبوت (Robot Engine):
 * - الأوامر: تقدم، يسار، يمين، التقط، ضع، تكرار، طالما، إذا، استدعاء F1/F2
 * - الحسّاسات: path_ahead، wall_ahead، on_item، at_goal (مع خيار النفي negate)
 * - محاكاة خطوة بخطوة مع كشف الاصطدام والحلقات اللانهائية وحساب النجوم
 * - تحويل البرنامج إلى بايثون، والتحقق من صحة الخرائط وأكواد المشاركة
 */

export type Dir = 'N' | 'E' | 'S' | 'W';
export type Sensor = 'path_ahead' | 'wall_ahead' | 'on_item' | 'at_goal';
export type LevelGroup = 'تسلسل' | 'تكرار' | 'دوال' | 'شروط' | 'تحديات';

export type Command =
  | { id: string; kind: 'forward' }
  | { id: string; kind: 'left' }
  | { id: string; kind: 'right' }
  | { id: string; kind: 'pick' }
  | { id: string; kind: 'drop' }
  | { id: string; kind: 'repeat'; times: number; body: Command[] }
  | { id: string; kind: 'while'; sensor: Sensor; negate?: boolean; body: Command[] }
  | { id: string; kind: 'if'; sensor: Sensor; negate?: boolean; body: Command[]; elseBody?: Command[] }
  | { id: string; kind: 'call'; fn: 'F1' | 'F2' };

export interface RobotProgram {
  main: Command[];
  f1?: Command[];
  f2?: Command[];
}

export interface RobotLevel {
  id: string;
  group: LevelGroup;
  title: string;
  goalText: string;
  width: number;
  height: number;
  walls: [number, number][];
  start: { x: number; y: number; dir: Dir };
  goal: { x: number; y: number };
  items?: [number, number][];
  dropZones?: [number, number][];
  par: number;
  solution?: RobotProgram;
}

export interface RobotFrame {
  x: number;
  y: number;
  dir: Dir;
  holding: number;
  collected: number;
  commandId: string;
  note: string;
  items: [number, number][];
  dropped: [number, number][];
}

export interface RobotRunResult {
  ok: boolean;
  reason?: string;
  frames: RobotFrame[];
  commands: number;
  stars: 0 | 1 | 2 | 3;
}

const DIR_ORDER: Dir[] = ['N', 'E', 'S', 'W'];
const DIR_DELTA: Record<Dir, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

export const SENSOR_LABELS: Record<Sensor, { ar: string; negAr: string; py: string }> = {
  path_ahead: { ar: 'الطريق مفتوح أمامي', negAr: 'الطريق ليس مفتوحا أمامي', py: 'path_ahead()' },
  wall_ahead: { ar: 'جدار أمامي', negAr: 'لا يوجد جدار أمامي', py: 'wall_ahead()' },
  on_item: { ar: 'فوق عنصر', negAr: 'لست فوق عنصر', py: 'on_item()' },
  at_goal: { ar: 'عند الهدف', negAr: 'لم أصل للهدف بعد', py: 'at_goal()' },
};

function normalizeProgram(program: RobotProgram | Command[]): RobotProgram {
  if (Array.isArray(program)) return { main: program, f1: [], f2: [] };
  return {
    main: program.main ?? [],
    f1: program.f1 ?? [],
    f2: program.f2 ?? [],
  };
}

function countList(cmds: Command[]): number {
  let total = 0;
  for (const c of cmds) {
    total += 1;
    if (c.kind === 'repeat' || c.kind === 'while') {
      total += countList(c.body);
    } else if (c.kind === 'if') {
      total += countList(c.body);
      if (c.elseBody) total += countList(c.elseBody);
    }
  }
  return total;
}

export function countCommands(program: RobotProgram | Command[]): number {
  const p = normalizeProgram(program);
  return countList(p.main) + countList(p.f1 ?? []) + countList(p.f2 ?? []);
}

export function run(
  level: RobotLevel,
  program: RobotProgram | Command[],
  maxSteps = 1000,
): RobotRunResult {
  const prog = normalizeProgram(program);
  const commands = countCommands(prog);

  const wallSet = new Set(level.walls.map(([wx, wy]) => `${wx},${wy}`));
  const itemsList: [number, number][] = (level.items ?? []).map(([ix, iy]) => [ix, iy]);
  const droppedList: [number, number][] = [];
  const totalInitialItems = itemsList.length;

  let x = level.start.x;
  let y = level.start.y;
  let dir: Dir = level.start.dir;
  let holding = 0;
  let collected = 0;
  let steps = 0;
  let failure: string | undefined;

  const frames: RobotFrame[] = [
    {
      x,
      y,
      dir,
      holding,
      collected,
      commandId: '__start__',
      note: 'موقع البداية.',
      items: itemsList.map(([a, b]) => [a, b]),
      dropped: [],
    },
  ];

  const inBounds = (nx: number, ny: number) =>
    nx >= 0 && nx < level.width && ny >= 0 && ny < level.height;

  const isBlocked = (nx: number, ny: number) => !inBounds(nx, ny) || wallSet.has(`${nx},${ny}`);

  const findItemIndex = (cx: number, cy: number) =>
    itemsList.findIndex(([ix, iy]) => ix === cx && iy === cy);

  const checkSensor = (sensor: Sensor, negate?: boolean): boolean => {
    let raw = false;
    if (sensor === 'path_ahead') {
      const [dx, dy] = DIR_DELTA[dir];
      raw = !isBlocked(x + dx, y + dy);
    } else if (sensor === 'wall_ahead') {
      const [dx, dy] = DIR_DELTA[dir];
      raw = isBlocked(x + dx, y + dy);
    } else if (sensor === 'on_item') {
      raw = findItemIndex(x, y) !== -1;
    } else if (sensor === 'at_goal') {
      raw = x === level.goal.x && y === level.goal.y;
    }
    return negate ? !raw : raw;
  };

  const pushFrame = (commandId: string, note: string): boolean => {
    steps += 1;
    if (steps > maxSteps) {
      failure = 'تجاوز البرنامج الحد الأقصى للخطوات (قد توجد حلقة لا نهائية).';
      return false;
    }
    frames.push({
      x,
      y,
      dir,
      holding,
      collected,
      commandId,
      note,
      items: itemsList.map(([a, b]) => [a, b]),
      dropped: droppedList.map(([a, b]) => [a, b]),
    });
    return true;
  };

  function execList(list: Command[], depth: number): boolean {
    if (depth > 32) {
      failure = 'تجاوز عمق استدعاء الدوال الحد المسموح (تكرار عودي لا نهائي).';
      return false;
    }
    for (const cmd of list) {
      if (failure) return false;

      if (cmd.kind === 'forward') {
        const [dx, dy] = DIR_DELTA[dir];
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(nx, ny)) {
          failure = 'حاول الروبوت الخروج عن حدود الخريطة! أضف انعطافا قبل الحافة.';
          return false;
        }
        if (wallSet.has(`${nx},${ny}`)) {
          failure = 'اصطدم الروبوت بجدار أمامه! راجع اتجاهه أو استخدم حسّاس الجدار.';
          return false;
        }
        x = nx;
        y = ny;
        if (!pushFrame(cmd.id, `تقدّم إلى (${x}، ${y}).`)) return false;
      } else if (cmd.kind === 'left') {
        const idx = DIR_ORDER.indexOf(dir);
        dir = DIR_ORDER[(idx + 3) % 4];
        if (!pushFrame(cmd.id, 'انعطف يسارا.')) return false;
      } else if (cmd.kind === 'right') {
        const idx = DIR_ORDER.indexOf(dir);
        dir = DIR_ORDER[(idx + 1) % 4];
        if (!pushFrame(cmd.id, 'انعطف يمينا.')) return false;
      } else if (cmd.kind === 'pick') {
        const idx = findItemIndex(x, y);
        if (idx === -1) {
          failure = 'لا يوجد عنصر في هذه الخلية لالتقاطه.';
          return false;
        }
        itemsList.splice(idx, 1);
        holding += 1;
        collected += 1;
        if (!pushFrame(cmd.id, 'التقط عنصرا.')) return false;
      } else if (cmd.kind === 'drop') {
        if (holding <= 0) {
          failure = 'الروبوت لا يحمل أي عنصر لوضعه هنا.';
          return false;
        }
        holding -= 1;
        droppedList.push([x, y]);
        if (!pushFrame(cmd.id, `وضع عنصرا عند (${x}، ${y}).`)) return false;
      } else if (cmd.kind === 'repeat') {
        const times = Math.max(0, Math.min(50, Math.floor(cmd.times)));
        for (let i = 0; i < times; i++) {
          if (!execList(cmd.body, depth + 1)) return false;
        }
      } else if (cmd.kind === 'while') {
        while (checkSensor(cmd.sensor, cmd.negate)) {
          steps += 1;
          if (steps > maxSteps) {
            failure = 'تجاوز البرنامج الحد الأقصى للخطوات (قد توجد حلقة «طالما» لا نهائية).';
            return false;
          }
          if (cmd.body.length === 0) {
            failure = 'جسم حلقة «طالما» فارغ فيتكرر الشرط دون توقف.';
            return false;
          }
          if (!execList(cmd.body, depth + 1)) return false;
        }
      } else if (cmd.kind === 'if') {
        const res = checkSensor(cmd.sensor, cmd.negate);
        if (res) {
          if (!execList(cmd.body, depth + 1)) return false;
        } else if (cmd.elseBody && cmd.elseBody.length > 0) {
          if (!execList(cmd.elseBody, depth + 1)) return false;
        }
      } else if (cmd.kind === 'call') {
        const body = cmd.fn === 'F1' ? prog.f1 ?? [] : prog.f2 ?? [];
        if (!execList(body, depth + 1)) return false;
      }
    }
    return true;
  }

  execList(prog.main, 0);

  if (failure) {
    return { ok: false, reason: failure, frames, commands, stars: 0 };
  }

  // Evaluate goal completion
  const atGoal = x === level.goal.x && y === level.goal.y;
  if (!atGoal) {
    return {
      ok: false,
      reason: 'انتهى البرنامج قبل أن يصل الروبوت إلى علم الهدف.',
      frames,
      commands,
      stars: 0,
    };
  }

  if (level.dropZones && level.dropZones.length > 0) {
    const allZonesFilled = level.dropZones.every(([zx, zy]) =>
      droppedList.some(([dx, dy]) => dx === zx && dy === zy),
    );
    if (!allZonesFilled) {
      return {
        ok: false,
        reason: 'وصل الروبوت إلى الهدف، لكنه لم يضع العناصر في جميع مواقع التسليم المطلوبة.',
        frames,
        commands,
        stars: 0,
      };
    }
  } else if (totalInitialItems > 0 && itemsList.length > 0) {
    return {
      ok: false,
      reason: `وصل الروبوت إلى الهدف، لكن ما زال هناك ${itemsList.length} من العناصر لم تُلتقط.`,
      frames,
      commands,
      stars: 0,
    };
  }

  const stars: 1 | 2 | 3 =
    commands <= level.par ? 3 : commands <= level.par + 2 ? 2 : 1;

  return { ok: true, frames, commands, stars };
}

/* =========================
 * Python Exporter
 * ========================= */

function condToPy(sensor: Sensor, negate?: boolean): string {
  const base = SENSOR_LABELS[sensor].py;
  return negate ? `not ${base}` : base;
}

function listToPy(cmds: Command[], depth: number): string[] {
  const pad = '    '.repeat(depth);
  if (cmds.length === 0) return [`${pad}pass`];
  const lines: string[] = [];
  for (const c of cmds) {
    if (c.kind === 'forward') lines.push(`${pad}forward()`);
    else if (c.kind === 'left') lines.push(`${pad}turn_left()`);
    else if (c.kind === 'right') lines.push(`${pad}turn_right()`);
    else if (c.kind === 'pick') lines.push(`${pad}pick()`);
    else if (c.kind === 'drop') lines.push(`${pad}drop()`);
    else if (c.kind === 'call') lines.push(`${pad}${c.fn.toLowerCase()}()`);
    else if (c.kind === 'repeat') {
      lines.push(`${pad}for _ in range(${Math.max(1, Math.floor(c.times))}):`);
      lines.push(...listToPy(c.body, depth + 1));
    } else if (c.kind === 'while') {
      lines.push(`${pad}while ${condToPy(c.sensor, c.negate)}:`);
      lines.push(...listToPy(c.body, depth + 1));
    } else if (c.kind === 'if') {
      lines.push(`${pad}if ${condToPy(c.sensor, c.negate)}:`);
      lines.push(...listToPy(c.body, depth + 1));
      if (c.elseBody && c.elseBody.length > 0) {
        lines.push(`${pad}else:`);
        lines.push(...listToPy(c.elseBody, depth + 1));
      }
    }
  }
  return lines;
}

export function toPython(program: RobotProgram | Command[]): string {
  const p = normalizeProgram(program);
  const out: string[] = [];
  if (p.f1 && p.f1.length > 0) {
    out.push('def f1():');
    out.push(...listToPy(p.f1, 1));
    out.push('');
  }
  if (p.f2 && p.f2.length > 0) {
    out.push('def f2():');
    out.push(...listToPy(p.f2, 1));
    out.push('');
  }
  out.push('# البرنامج الرئيسي');
  out.push(...listToPy(p.main, 0));
  return out.join('\n');
}

/* =========================
 * Level Validation & Share Code
 * ========================= */

const VALID_DIRS = new Set<string>(['N', 'E', 'S', 'W']);

function isCoordPair(v: unknown, w: number, h: number): v is [number, number] {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    Number.isInteger(v[0]) &&
    Number.isInteger(v[1]) &&
    (v[0] as number) >= 0 &&
    (v[0] as number) < w &&
    (v[1] as number) >= 0 &&
    (v[1] as number) < h
  );
}

export type LevelValidationResult =
  | { ok: true; level: RobotLevel; error?: undefined }
  | { ok: false; error: string; level?: undefined };

export function validateLevel(raw: unknown): LevelValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'بيانات المستوى غير صالحة.' };
  }
  const o = raw as Record<string, unknown>;
  const width = o.width;
  const height = o.height;
  if (typeof width !== 'number' || !Number.isInteger(width) || width < 3 || width > 12) {
    return { ok: false, error: 'عرض الخريطة يجب أن يكون عددا صحيحا بين 3 و 12.' };
  }
  if (typeof height !== 'number' || !Number.isInteger(height) || height < 3 || height > 12) {
    return { ok: false, error: 'ارتفاع الخريطة يجب أن يكون عددا صحيحا بين 3 و 12.' };
  }

  const start = o.start as Record<string, unknown> | undefined;
  if (
    !start ||
    typeof start !== 'object' ||
    !Number.isInteger(start.x) ||
    !Number.isInteger(start.y) ||
    (start.x as number) < 0 ||
    (start.x as number) >= width ||
    (start.y as number) < 0 ||
    (start.y as number) >= height ||
    typeof start.dir !== 'string' ||
    !VALID_DIRS.has(start.dir)
  ) {
    return { ok: false, error: 'نقطة البداية أو اتجاه الروبوت غير صالح.' };
  }

  const goal = o.goal as Record<string, unknown> | undefined;
  if (
    !goal ||
    typeof goal !== 'object' ||
    !Number.isInteger(goal.x) ||
    !Number.isInteger(goal.y) ||
    (goal.x as number) < 0 ||
    (goal.x as number) >= width ||
    (goal.y as number) < 0 ||
    (goal.y as number) >= height
  ) {
    return { ok: false, error: 'موقع الهدف غير صالح أو خارج حدود الخريطة.' };
  }

  if (!Array.isArray(o.walls) || !o.walls.every((w) => isCoordPair(w, width, height))) {
    return { ok: false, error: 'قائمة الجدران تحتوي على إحداثيات غير صالحة.' };
  }
  const walls = o.walls as [number, number][];
  const wallSet = new Set(walls.map(([wx, wy]) => `${wx},${wy}`));
  if (wallSet.has(`${start.x},${start.y}`)) {
    return { ok: false, error: 'لا يمكن وضع نقطة البداية فوق جدار.' };
  }
  if (wallSet.has(`${goal.x},${goal.y}`)) {
    return { ok: false, error: 'لا يمكن وضع الهدف فوق جدار.' };
  }

  let items: [number, number][] = [];
  if (o.items !== undefined) {
    if (!Array.isArray(o.items) || !o.items.every((c) => isCoordPair(c, width, height))) {
      return { ok: false, error: 'إحداثيات العناصر غير صالحة.' };
    }
    items = o.items as [number, number][];
    if (items.some(([ix, iy]) => wallSet.has(`${ix},${iy}`))) {
      return { ok: false, error: 'يوجد عنصر موضوع فوق جدار.' };
    }
  }

  let dropZones: [number, number][] = [];
  if (o.dropZones !== undefined) {
    if (!Array.isArray(o.dropZones) || !o.dropZones.every((c) => isCoordPair(c, width, height))) {
      return { ok: false, error: 'إحداثيات مواقع التسليم غير صالحة.' };
    }
    dropZones = o.dropZones as [number, number][];
    if (dropZones.some(([dx, dy]) => wallSet.has(`${dx},${dy}`))) {
      return { ok: false, error: 'يوجد موقع تسليم موضوع فوق جدار.' };
    }
    if (dropZones.length > items.length) {
      return { ok: false, error: 'عدد مواقع التسليم أكبر من عدد العناصر المتاحة.' };
    }
  }

  const par = typeof o.par === 'number' && Number.isInteger(o.par) && o.par >= 1 && o.par <= 60 ? o.par : 8;
  const title = typeof o.title === 'string' && o.title.trim().length > 0 ? o.title.trim().slice(0, 60) : 'مستوى مخصص';
  const goalText =
    typeof o.goalText === 'string' && o.goalText.trim().length > 0
      ? o.goalText.trim().slice(0, 140)
      : 'أوصل الروبوت إلى علم الهدف.';

  const level: RobotLevel = {
    id: typeof o.id === 'string' && o.id.trim() ? o.id.trim().slice(0, 40) : 'custom-level',
    group: 'تحديات',
    title,
    goalText,
    width,
    height,
    walls,
    start: { x: start.x as number, y: start.y as number, dir: start.dir as Dir },
    goal: { x: goal.x as number, y: goal.y as number },
    items: items.length > 0 ? items : undefined,
    dropZones: dropZones.length > 0 ? dropZones : undefined,
    par,
  };

  return { ok: true, level };
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeShareCode(level: RobotLevel): string {
  const payload = {
    id: level.id,
    title: level.title,
    goalText: level.goalText,
    width: level.width,
    height: level.height,
    walls: level.walls,
    start: level.start,
    goal: level.goal,
    items: level.items ?? [],
    dropZones: level.dropZones ?? [],
    par: level.par,
  };
  return utf8ToBase64(JSON.stringify(payload));
}

export function decodeShareCode(code: string): LevelValidationResult {
  const clean = code.trim();
  if (!clean) return { ok: false, error: 'أدخل رمز المشاركة أولا.' };
  try {
    const json = base64ToUtf8(clean);
    const parsed = JSON.parse(json);
    return validateLevel(parsed);
  } catch {
    return { ok: false, error: 'رمز المشاركة تالف أو غير مكتمل. تأكد من نسخه بالكامل.' };
  }
}
