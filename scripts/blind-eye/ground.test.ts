/** «عين الأعمى»: the floor check. The depth pictures here are computed from simple rooms, not by the model. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAMERA_HEIGHT, GroundWatch, readGround, type GroundReading } from '../../src/pages/damij/blind-eye/spatial/ground.ts';
import { groundWarning } from '../../src/pages/damij/blind-eye/spatial/safety.ts';

const W = 126, H = 224, VFOV = 62;
const RAD = Math.PI / 180;
const HFOV = (2 * Math.atan(Math.tan((VFOV / 2) * RAD) * (W / H))) / RAD;

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
/** Height of the ground (m, 0 = at the feet) at a point ahead. */
type Ground = (x: number, z: number) => number;

/** Closeness picture a·(1/distance)+b of a ground, boxes standing on it, and a wall at `wall` metres. */
function shoot(o: { pitch?: number; ground?: Ground; boxes?: Box[]; wall?: number; a?: number; b?: number; roll?: number; overlay?: (u: number, v: number) => number | null }) {
  const p = (o.pitch ?? 30) * RAD, roll = (o.roll ?? 0) * RAD, wall = o.wall ?? 8;
  const f = H / 2 / Math.tan((VFOV / 2) * RAD);
  const data = new Float32Array(W * H);
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const sx = (u + 0.5 - W / 2) / f, sy = (v + 0.5 - H / 2) / f;
    const x = sx * Math.cos(roll) - sy * Math.sin(roll), y = sx * Math.sin(roll) + sy * Math.cos(roll);
    // direction per metre along the view axis: right, down, forward
    const down = Math.sin(p) + y * Math.cos(p), fwd = Math.cos(p) - y * Math.sin(p);
    let t = 0.2;
    for (; t < 14; t += 0.01) {
      const X = x * t, Y = CAMERA_HEIGHT - down * t, Z = fwd * t;
      if (Z >= wall || Y <= (o.ground?.(X, Z) ?? 0)) break;
      if (o.boxes?.some((b) => X >= b.x0 && X <= b.x1 && Y >= b.y0 && Y <= b.y1 && Z >= b.z0 && Z <= b.z1)) break;
    }
    data[v * W + u] = o.overlay?.(u, v) ?? (o.a ?? 5) / t + (o.b ?? -0.4);
  }
  return readGround({ data, w: W, h: H }, { pitchDown: o.pitch ?? 30, hfov: HFOV, vfov: VFOV });
}
const ok = (r: GroundReading) => { assert.equal(r.state, 'ok'); return r as Extract<GroundReading, { state: 'ok' }>; };
const near = (got: number | null | undefined, want: number, by: number) =>
  assert.ok(got != null && Math.abs(got - want) <= by, `expected about ${want}, got ${got}`);

test('a flat floor gives no warning, whatever the tilt and the scale of the model', () => {
  for (const pitch of [20, 30, 44]) for (const [a, b] of [[5, -0.4], [0.8, 0], [120, -20]]) {
    const r = ok(shoot({ pitch, a, b }));
    assert.deepEqual([r.drop, r.end, r.obstacle], [null, null, null], `pitch ${pitch}, a ${a}`);
  }
});

const stairsAt = (edge: number): Ground => (_x, z) => (z < edge ? 0 : -0.17 * Math.ceil((z - edge) / 0.3));

test('stairs going down are found within 1.6 m; further away at least the end of the floor is', () => {
  for (const pitch of [24, 32, 40]) {
    const feet = CAMERA_HEIGHT / Math.tan((pitch + VFOV / 2) * RAD); // nearest floor in the picture
    for (const edge of [1, 1.2, 1.4, 1.6]) {
      const r = shoot({ pitch, ground: stairsAt(edge) });
      // hardly any floor left in view before the edge: "cannot make it out" is spoken too, silence is not allowed
      if (r.state === 'unsure' && edge - feet < 0.4) continue;
      near(ok(r).drop, edge, 0.35);
    }
    for (const edge of [1.8, 2, 2.2]) {
      const r = ok(shoot({ pitch, ground: stairsAt(edge) }));
      near(r.drop ?? r.end, edge, 0.35);
    }
  }
});

test('a hole in the path is found; one well to the side is not', () => {
  const hole = (cx: number): Ground => (x, z) => (Math.abs(x - cx) < 0.35 && z > 1.4 && z < 2.1 ? -1 : 0);
  near(ok(shoot({ ground: hole(0) })).drop, 1.4, 0.25);
  assert.equal(ok(shoot({ ground: hole(1.1) })).drop, null);
});

test('a box and a thin pole are obstacles, not drops', () => {
  const box = ok(shoot({ boxes: [{ x0: -0.2, x1: 0.2, y0: 0, y1: 0.4, z0: 1.4, z1: 1.8 }] }));
  near(box.obstacle?.dist, 1.4, 0.25);
  assert.equal(box.drop, null);
  const pole = ok(shoot({ boxes: [{ x0: -0.05, x1: 0.05, y0: 0, y1: 2.4, z0: 1.4, z1: 1.5 }] }));
  near(pole.obstacle?.dist, 1.4, 0.25);
});

test('a wall is the end of the floor, never a drop', () => {
  for (const wall of [1.3, 1.9, 2.5]) {
    const r = ok(shoot({ wall, b: -5 / (wall + 0.9) }));
    near(r.end, wall, 0.25);
    assert.equal(r.drop, null);
  }
});

test("the user's own cane does not bend the floor and is not an obstacle", () => {
  const cane = (u: number, v: number) => (Math.abs(u - W / 2 - (H - v) * 0.12) < 2 && v > H * 0.55 ? 5 / 0.7 - 0.4 : null);
  const flat = ok(shoot({ overlay: cane }));
  assert.equal(flat.drop, null);
  assert.equal(flat.obstacle, null);
  const stairs = ok(shoot({ overlay: cane, ground: stairsAt(1.5) }));
  near(stairs.drop, 1.5, 0.4);
});

test('a phone held a little crooked still works', () => {
  const r = ok(shoot({ roll: 8 }));
  assert.deepEqual([r.drop, r.obstacle], [null, null]);
});

test('without the tilt, or held too level, it says that it cannot tell', () => {
  const pic = { data: new Float32Array(W * H).fill(1), w: W, h: H };
  assert.equal(readGround(pic, { pitchDown: null, hfov: HFOV, vfov: VFOV }).state, 'aim');
  assert.equal(readGround(pic, { pitchDown: 5, hfov: HFOV, vfov: VFOV }).state, 'aim');
  assert.equal(readGround(pic, { pitchDown: 30, hfov: HFOV, vfov: VFOV }).state, 'unsure');
});

test('a warning needs two pictures out of three that agree', () => {
  const seen = (drop: number | null): GroundReading => ({ state: 'ok', drop, end: null, obstacle: null });
  const w = new GroundWatch();
  assert.equal(w.push(seen(1.5)).drop, null);
  assert.equal(w.push(seen(null)).drop, null);
  assert.equal(w.push(seen(1.4)).drop, 1.4);
  assert.equal(w.push(seen(3.1)).drop, null, 'a different distance is not the same thing');
  assert.equal(w.push({ state: 'unsure' }).drop, null);
  assert.equal(w.push({ state: 'unsure' }).lost, false);
  assert.equal(w.push({ state: 'unsure' }).lost, true);
  assert.equal(w.push(seen(null)).lost, false);
});

test('the wording: a measured drop is not called stairs for certain, and every warning sends to the cane', () => {
  for (const kind of ['drop', 'end', 'obstacle'] as const) {
    assert.match(groundWarning(kind, 1.3, 'ar'), /بعصاك/);
    assert.match(groundWarning(kind, 1.3, 'en'), /cane/);
  }
  assert.match(groundWarning('drop', 1.2, 'ar'), /^قف!.*قد يكون/);
  assert.match(groundWarning('drop', 2.5, 'ar'), /^انتبه!/);
});
