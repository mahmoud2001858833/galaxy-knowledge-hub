/** Hands-free sign detection used by «معلّم الذكاء الاصطناعي» (recorder/signSegmenter.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SignSegmenter, isRest, takeDistance, type SegmentEvent } from '../../src/features/sign-language/recorder/signSegmenter.ts';
import { FRAME_DIM } from '../../src/features/sign-language/landmarks/features.ts';
import spec from '../../src/features/sign-language/landmarks/featureSpec.json' with { type: 'json' };

const POSE_AT = 42;
const DT = 33;

/** Shoulders at y=0.5 (width 0.2) → rest line at 0.72. `right` = right wrist y, or null for no hand. */
function frame(right: number | null, left: number | null = null): Float32Array {
  const f = new Float32Array(FRAME_DIM).fill(NaN);
  const set = (p: number, x: number, y: number) => { f[p * 3] = x; f[p * 3 + 1] = y; f[p * 3 + 2] = 0; };
  set(POSE_AT + spec.pose.indexOf(11), 0.6, 0.5);
  set(POSE_AT + spec.pose.indexOf(12), 0.4, 0.5);
  if (right !== null) for (let i = 0; i < 21; i++) set(21 + i, 0.4 + i * 0.002, right - i * 0.003);
  if (left !== null) for (let i = 0; i < 21; i++) set(i, 0.6 + i * 0.002, left - i * 0.003);
  return f;
}

function run(seg: SignSegmenter, parts: [count: number, f: () => Float32Array][], t0 = 0) {
  const events: (SegmentEvent & { at: number })[] = [];
  let t = t0;
  for (const [count, make] of parts) {
    for (let i = 0; i < count; i++, t += DT) {
      const e = seg.push(make(), t);
      if (e) events.push({ ...e, at: t });
    }
  }
  return events;
}

const REST = () => frame(null);
const LOW = () => frame(0.9);        // hand visible but resting low (lap / desk)
const UP = () => frame(0.45);        // hand raised to sign
const BOTH = () => frame(0.45, 0.5);

test('rest = no hands, or wrists below the rest line', () => {
  assert.equal(isRest(REST()), true);
  assert.equal(isRest(LOW()), true);
  assert.equal(isRest(UP()), false);
});

test('rest → sign → rest gives one take with pre/post roll', () => {
  const seg = new SignSegmenter();
  const ev = run(seg, [[15, REST], [30, UP], [20, REST]]);
  assert.deepEqual(ev.map((e) => e.type), ['armed', 'start', 'take']);
  const take = ev[2];
  assert.equal(take.type, 'take');
  if (take.type !== 'take') return;
  assert.equal(take.tooLong, false);
  assert.deepEqual(take.hands, { left: false, right: true });
  assert.equal(take.timestamps[0], 0);
  const raised = take.frames.filter((f) => !isRest(f)).length;
  assert.equal(raised, 30, 'every raised frame is kept');
  assert.ok(take.frames.length >= 30 + 5 && take.frames.length <= 30 + 7 + 6, `pre/post roll, got ${take.frames.length}`);
  assert.equal(seg.current, 'armed', 'ready for the next sign without another wait');
});

test('hands resting visibly on the desk also count as rest', () => {
  const ev = run(new SignSegmenter(), [[15, LOW], [30, BOTH], [20, LOW]]);
  assert.deepEqual(ev.map((e) => e.type), ['armed', 'start', 'take']);
  const take = ev[2];
  if (take.type === 'take') assert.deepEqual(take.hands, { left: true, right: true });
});

test('a short twitch is discarded', () => {
  const ev = run(new SignSegmenter(), [[15, REST], [6, UP], [20, REST]]);
  assert.deepEqual(ev.map((e) => e.type), ['armed', 'start', 'discard']);
});

test('a tracking dropout mid-sign does not split the take', () => {
  const ev = run(new SignSegmenter(), [[15, REST], [15, UP], [6, REST], [15, UP], [20, REST]]);
  assert.deepEqual(ev.map((e) => e.type), ['armed', 'start', 'take']);
});

test('nothing starts until the signer has been at rest', () => {
  const ev = run(new SignSegmenter(), [[40, UP]]);
  assert.deepEqual(ev, []);
});

test('very long activity is cut at maxMs and flagged', () => {
  const ev = run(new SignSegmenter(), [[15, REST], [200, UP]]);
  const take = ev.find((e) => e.type === 'take');
  assert.ok(take && take.type === 'take' && take.tooLong);
});

test('two signs in a row give two takes', () => {
  const ev = run(new SignSegmenter(), [[15, REST], [30, UP], [20, REST], [30, BOTH], [20, REST]]);
  assert.deepEqual(ev.map((e) => e.type), ['armed', 'start', 'take', 'start', 'take']);
});

test('takeDistance: identical is 0, shifted by 0.1 is about 0.1', () => {
  const a = Array.from({ length: 20 }, () => frame(0.45));
  const b = a.map((f) => { const g = f.slice(); for (let p = 0; p < 42; p++) g[p * 3 + 1] += 0.1; return g; });
  assert.equal(takeDistance(a, a), 0);
  assert.ok(Math.abs(takeDistance(a, b) - 0.1) < 1e-6);
});
