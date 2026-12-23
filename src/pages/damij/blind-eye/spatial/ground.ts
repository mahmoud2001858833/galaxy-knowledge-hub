// Is the floor ahead really a floor? Works on the depth picture of the on-device model, without names:
// stairs going down and holes lie below the floor, anything in the way stands above it.
//
// The model gives closeness without a scale: value = a · (1 / distance) + b, a and b unknown. A flat
// floor seen by a camera with a known tilt has a known 1 / distance at every point, so the floor at the
// user's feet gives a and b, and with them the height of every other point above or below that floor.

export type DepthPicture = { data: ArrayLike<number>; w: number; h: number };
export type GroundPose = { pitchDown: number | null; hfov: number; vfov: number };
export type GroundReading =
  /** `aim`: the camera does not see the floor near the feet. `unsure`: what is there is not a flat floor. */
  | { state: 'aim' | 'unsure' }
  /** Distances along the floor in metres; null = none found, which never means that the way is clear. */
  | {
      state: 'ok';
      /** The floor falls away: stairs going down, a hole, an edge. */
      drop: number | null;
      /** The floor ends at something upright. Usually a wall; a deep edge with a wall behind it looks the same. */
      end: number | null;
      obstacle: { dist: number; height: number } | null;
    };

const RAD = Math.PI / 180;
/** Phone held at chest height. */
export const CAMERA_HEIGHT = 1.3;
export const MIN_PITCH = 14;
const MAX_PITCH = 70;
/** Half the width that a walking person needs, metres. */
const HALF_PATH = 0.32;
/** Further than this the model's error is as large as a step. */
const RANGE = 3.2;
const ROWS = 110;
const COLS = 17;

type Fit = { a: number; b: number; c: number };
/** One sampled point: expected closeness `g` on a flat floor, sideways `x`, value `d` of the picture. */
type P = { g: number; x: number; d: number };

/** Least squares for d = a·g + b + c·x (c takes up a phone held slightly crooked). */
function solve(ps: P[]): Fit | null {
  const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const p of ps) {
    const v = [p.g, 1, p.x];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) m[i][j] += v[i] * v[j];
      m[i][3] += v[i] * p.d;
    }
  }
  for (let i = 0; i < 3; i++) {
    let best = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[best][i])) best = r;
    [m[i], m[best]] = [m[best], m[i]];
    if (Math.abs(m[i][i]) < 1e-9) return null;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const k = m[r][i] / m[i][i];
      for (let j = i; j < 4; j++) m[r][j] -= k * m[i][j];
    }
  }
  return { a: m[0][3] / m[0][0], b: m[1][3] / m[1][1], c: m[2][3] / m[2][2] };
}

/**
 * How far below zero b / a goes on real floors (0.30 at most in the test scenes). Stairs going down that
 * begin close by give more: the model smooths the edge, so the floor in front of it seems to slope too.
 */
const FLOOR_OFFSET = 0.28;

/**
 * Hold b / a to what a floor can give, keeping the points next to the feet where they are. Above zero is
 * impossible (something further away than infinity): the edge of a rug near the feet bends the fit so.
 */
function asFloor(fit: Fit, ps: P[]): Fit {
  const offset = Math.max(-FLOOR_OFFSET, Math.min(0, fit.b / fit.a));
  if (offset === fit.b / fit.a) return fit;
  const top = Math.max(...ps.map((p) => p.g));
  const a = (fit.a * top + fit.b) / (top + offset);
  return { a, b: offset * a, c: fit.c };
}

const errorOf = (f: Fit, p: P) => Math.abs(p.d - (f.a * p.g + f.b + f.c * p.x));

/** The floor through most of the points: a cane, a shoe or a cable among them must not bend it. */
function robustFit(ps: P[]): { fit: Fit; share: number } | null {
  if (ps.length < 24) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of ps) { lo = Math.min(lo, p.d); hi = Math.max(hi, p.d); }
  const tol = Math.max(1e-6, (hi - lo) * 0.04);
  let best: Fit | null = null;
  let bestN = 0;
  let seed = 11;
  const pick = () => ps[(seed = (seed * 16807) % 2147483647) % ps.length];
  for (let i = 0; i < 80; i++) {
    const f = solve([pick(), pick(), pick()]);
    if (!f || f.a <= 0) continue;
    let n = 0;
    for (const p of ps) if (errorOf(f, p) < tol) n++;
    if (n > bestN) { bestN = n; best = f; }
  }
  for (let i = 0; i < 2 && best; i++) best = solve(ps.filter((p) => errorOf(best as Fit, p) < tol));
  return best ? { fit: best, share: ps.filter((p) => errorOf(best as Fit, p) < tol).length / ps.length } : null;
}

const median = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];

/**
 * Where the floor ends at something upright, or null. Up the middle of the picture, closeness falls in
 * proportion to `g` for as long as there is floor. At a wall that stops at once and stays level up to the
 * top of the picture; on stairs the slope changes at the edge and then dies away little by little.
 */
function floorEnd(pic: DepthPicture, gOf: (v: number) => number): number | null {
  const { w, h, data } = pic;
  const line: { g: number; d: number }[] = [];
  const step = h / 112;
  for (let i = 0; i < 112; i++) {
    const v = Math.round(h - 1 - i * step);
    const a: number[] = [];
    for (let u = Math.round(w * 0.38); u < w * 0.62; u += 3) a.push(Number(data[v * w + u]));
    line.push({ g: gOf(v), d: median(a) });
  }
  const top = line[0].d;
  if (!(top > 0)) return null;
  for (const q of line) q.d /= top;

  // `rest[i]`: the least closeness anywhere above row i
  const rest: number[] = new Array(line.length).fill(Infinity);
  for (let i = line.length - 2; i >= 0; i--) rest[i] = Math.min(rest[i + 1], line[i + 1].d);

  // a cliff high up on the scale: nothing but a close wall (or a deep edge) does this
  for (let i = 0; i + 10 < line.length; i++) {
    const before = line[i].d;
    const after = line[i + 4].d;
    if (before >= 0.25 && after <= before * 0.75 && rest[i + 4] >= after * 0.85 - 0.005) return line[i + 2].g;
  }

  // further away: the row from which nothing gets further, with straight floor all the way up to it
  const foot = line.findIndex((q, i) => i > 16 && i < line.length - 8 && rest[i] >= q.d - 0.012);
  if (foot < 0) return null;
  const floor = line.slice(0, foot - 3); // without the blurred corner
  const n = floor.length;
  const mg = floor.reduce((t, q) => t + q.g, 0) / n;
  const md = floor.reduce((t, q) => t + q.d, 0) / n;
  const slope = floor.reduce((t, q) => t + (q.g - mg) * (q.d - md), 0) / floor.reduce((t, q) => t + (q.g - mg) ** 2, 0);
  if (!(slope > 0) || floor.some((q) => Math.abs(q.d - (md + slope * (q.g - mg))) > 0.035)) return null;
  const last = floor.slice(-10);
  const tail = (last[0].d - last[last.length - 1].d) / (last[0].g - last[last.length - 1].g);
  return tail >= slope * 0.8 ? line[foot].g : null;
}

export function readGround(pic: DepthPicture, pose: GroundPose, camera = CAMERA_HEIGHT): GroundReading {
  const { w, h, data } = pic;
  if (pose.pitchDown == null || pose.pitchDown < MIN_PITCH || pose.pitchDown > MAX_PITCH) return { state: 'aim' };
  const p = pose.pitchDown * RAD;
  const fy = h / 2 / Math.tan((pose.vfov / 2) * RAD);
  const fx = w / 2 / Math.tan((pose.hfov / 2) * RAD);

  // rows of the walking path from the feet outwards
  const rows: { dist: number; forward: number; pts: P[] }[] = [];
  for (let i = 0; i < ROWS; i++) {
    const v = Math.round(h - 1 - (i * (h - 1)) / (ROWS - 1));
    const y = (v + 0.5 - h / 2) / fy;
    const g = Math.sin(p) + y * Math.cos(p); // camera height / distance along the view axis
    if (g <= 0.05) break;
    const forward = Math.cos(p) - y * Math.sin(p);
    const dist = (camera / g) * forward;
    if (dist > RANGE) break;
    if (dist < 0.2) continue;
    const pts: P[] = [];
    for (let k = 0; k < COLS; k++) {
      const x = ((k / (COLS - 1)) * 2 - 1) * HALF_PATH * (g / camera);
      const u = Math.round(x * fx + w / 2 - 0.5);
      if (u < 0 || u >= w) continue;
      pts.push({ g, x, d: Number(data[v * w + u]) });
    }
    if (pts.length >= 5) rows.push({ dist, forward, pts });
  }
  if (rows.length < 12 || rows[0].dist > 1.9) return { state: 'aim' };

  const gOf = (v: number) => Math.sin(p) + ((v + 0.5 - h / 2) / fy) * Math.cos(p);
  const endG = floorEnd(pic, gOf);
  let end: number | null = null;
  if (endG != null && endG > 0.05) {
    const dist = (camera / endG) * (Math.cos(p) - ((endG - Math.sin(p)) / Math.cos(p)) * Math.sin(p));
    if (dist <= RANGE) end = dist;
  }

  const start = rows[0].dist;
  const seedEnd = Math.max(0.95, start + 0.4);
  const seed = rows.filter((r) => r.dist <= seedEnd).flatMap((r) => r.pts);
  const first = robustFit(seed);
  // b / a says where the model puts "infinitely far"; on a real floor it stays close to 0
  const plausible = (f: Fit) => f.a > 0 && f.b / f.a > (endG != null ? -1.4 : -0.75) && f.b / f.a < 0.3;
  if (!first || first.share < 0.6 || !plausible(first.fit)) return { state: 'unsure' };

  const heightOf = (f: Fit, q: P) => {
    const seen = (q.d - f.b - f.c * q.x) / f.a;
    return camera * (1 - q.g / Math.max(0.03, seen));
  };
  // follow the floor outwards while it stays flat: a longer stretch gives a steadier fit
  // a wall close by is the furthest thing in view and pulls b down by itself: then the fit is right as it is
  const hold = (f: Fit) => (endG != null ? f : asFloor(f, seed));
  let fit = hold(first.fit);
  const used = [...seed];
  for (const r of rows) {
    if (r.dist <= seedEnd) continue;
    if (r.dist > 2 || Math.abs(median(r.pts.map((q) => heightOf(fit, q)))) > 0.035) break;
    used.push(...r.pts);
  }
  if (used.length > seed.length) {
    const grown = robustFit(used);
    if (grown && grown.share > 0.8 && plausible(grown.fit)) fit = hold(grown.fit);
  }

  const height = rows.map((r) => r.pts.map((q) => heightOf(fit, q)));

  // below the floor across half the path, and over a stretch: stairs going down, a hole, an edge
  let drop: number | null = null;
  const low = (i: number) => height[i].filter((z) => z < -(0.1 + 0.045 * rows[i].dist)).length >= height[i].length * 0.5;
  for (let i = 0; i < rows.length && drop == null && end == null; i++) {
    if (!low(i)) continue;
    let j = i;
    while (j + 1 < rows.length && low(j + 1)) j++;
    const deepest = Math.min(...height.slice(i, j + 1).map((z) => median([...z])));
    if (j - i >= 3 && rows[j].dist - rows[i].dist >= 0.12 && deepest < -(0.15 + 0.07 * rows[i].dist)) {
      // the picture blurs the edge: go back to where the floor started to fall away
      let e = i;
      while (e > 0 && median([...height[e - 1]]) < -0.03) e--;
      drop = rows[e].dist;
    }
    i = j;
  }

  // above the floor over several rows in a few neighbouring columns: anything that stands in the way
  let obstacle: { dist: number; height: number } | null = null;
  const hits: ({ dist: number; height: number } | null)[] = [];
  // what grows out of the bottom of the picture is the user's own cane, hand or foot, also where it
  // slants across the path: everything joined to it is left out
  const raised = rows.map((r, i) => height[i].map((z) => height[i].length === COLS && z > 0.1 + 0.035 * r.dist));
  const own = raised.map((r) => r.map(() => false));
  const todo: [number, number][] = [];
  const visit = (i: number, k: number) => { if (raised[i]?.[k] && !own[i][k]) { own[i][k] = true; todo.push([i, k]); } };
  for (let i = 0; i < 3; i++) for (let k = 0; k < COLS; k++) visit(i, k);
  for (let c = todo.pop(); c; c = todo.pop()) {
    // a cane is thinner than the gap between two sampled columns, so it drops out of a few rows
    for (let di = -6; di <= 6; di++) for (let dk = -1; dk <= 1; dk++) visit(c[0] + di, c[1] + dk);
  }
  for (let k = 0; k < COLS; k++) {
    let run = 0;
    let hit: { dist: number; height: number } | null = null;
    for (let i = 0; i < rows.length; i++) {
      if (!raised[i][k] || own[i][k]) { run = 0; continue; }
      run++;
      const from = i - run + 1;
      if (run >= 5) {
        let top = 0;
        let near = Infinity;
        for (let r = from; r <= i; r++) {
          top = Math.max(top, height[r][k]);
          const q = rows[r].pts[k];
          near = Math.min(near, (camera / Math.max(0.03, (q.d - fit.b - fit.c * q.x) / fit.a)) * rows[r].forward);
        }
        if (top > 0.16) { hit = { dist: Math.min(rows[from].dist, near), height: top }; break; }
      }
    }
    hits.push(hit);
  }
  for (let k = 0; k + 1 < COLS; k++) {
    const a = hits[k];
    const b = hits[k + 1];
    if (!a || !b || Math.abs(a.dist - b.dist) > 0.4) continue;
    const dist = Math.min(a.dist, b.dist);
    if (!obstacle || dist < obstacle.dist) obstacle = { dist, height: Math.max(a.height, b.height) };
  }
  // the upright thing itself is not a second obstacle
  if (end != null && obstacle && obstacle.dist > end - 0.3) obstacle = null;
  return { state: 'ok', drop, end, obstacle };
}

type Seen = { drop: number | null; end: number | null; obstacle: number | null };
/** `lost`: no flat floor made out three times in a row. An edge right at the feet looks like this, so it is spoken. */
export type GroundAhead = Seen & { lost: boolean };
const NOTHING: Seen = { drop: null, end: null, obstacle: null };

/**
 * One picture can be wrong, so a warning needs the same thing at about the same distance in two of the
 * last three. The nearer of the two is reported.
 */
export class GroundWatch {
  private last: Seen[] = [];
  private unsure = 0;

  push(r: GroundReading): GroundAhead {
    this.unsure = r.state === 'unsure' ? this.unsure + 1 : 0;
    this.last.push(r.state === 'ok' ? { drop: r.drop, end: r.end, obstacle: r.obstacle?.dist ?? null } : NOTHING);
    if (this.last.length > 3) this.last.shift();
    const agreed = (key: keyof Seen) => {
      const now = this.last[this.last.length - 1][key];
      if (now == null) return null;
      const before = this.last.slice(0, -1).map((x) => x[key]).filter((d): d is number => d != null && Math.abs(d - now) < 0.8);
      return before.length ? Math.min(now, ...before) : null;
    };
    return { drop: agreed('drop'), end: agreed('end'), obstacle: agreed('obstacle'), lost: this.unsure >= 3 };
  }

  reset() { this.last = []; this.unsure = 0; }
}
