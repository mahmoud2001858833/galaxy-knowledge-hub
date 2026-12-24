/** «عين الأعمى»: a change in view is looked at right away, and an opened or closed door is noticed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS_PER_10S, SCENE_H, SCENE_W, SceneWatch, greyOf, shouldLook, type LookState } from '../../src/pages/damij/blind-eye/spatial/sceneWatch.ts';
import { WorldMap, type Observation } from '../../src/pages/damij/blind-eye/spatial/worldMap.ts';
import { LIVE_PHRASES, aheadName, aheadSteps } from '../../src/pages/damij/blind-eye/spatial/phrases.ts';
import { splitForSpeech } from '../../src/pages/damij/blind-eye/speechQueue.ts';

/** A wall with a skirting line and a cupboard, and a door that is `open` 0..1 onto a dark corridor. */
function room({ open = 0, shift = 0, light = 1, noise = 0 } = {}) {
  const px = new Uint8ClampedArray(SCENE_W * SCENE_H * 4);
  let seed = 7;
  for (let y = 0; y < SCENE_H; y++) {
    for (let x = 0; x < SCENE_W; x++) {
      const u = x + shift;
      let g = y > 18 ? 90 : 190;
      if (u >= 2 && u < 8 && y > 6 && y < 20) g = 110;
      if (u >= 13 && u < 21 && y > 3 && y < 20) g = u < 13 + 8 * open ? 30 : 150;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      g = g * light + ((seed >> 16) % 11 - 5) * noise;
      for (let c = 0; c < 3; c++) px[(y * SCENE_W + x) * 4 + c] = g;
    }
  }
  return greyOf(px);
}
function after(first: Parameters<typeof room>[0], next: Parameters<typeof room>[0]) {
  const w = new SceneWatch();
  w.push(room(first)); w.sent(); w.push(room(next)); w.push(room(next));
  return w;
}
const look = (o: Partial<LookState>) => shouldLook({ since: 1000, changed: false, steady: true, moved: 0, turned: 0, recent: 0, searching: false, doubt: false, ...o });

test('a door that opens or closes, or a small turn, is a change; light, noise and a hand that shakes are not', () => {
  assert.equal(after({}, { open: 1 }).changed, true);
  assert.equal(after({}, { open: 0.7 }).changed, true);
  assert.equal(after({ open: 1 }, {}).changed, true);
  assert.equal(after({}, { shift: 4 }).changed, true);
  assert.equal(after({}, { noise: 1 }).changed, false);
  assert.equal(after({}, { light: 0.7 }).changed, false);
  assert.equal(after({}, { shift: 1 }).changed, false);
});

test('a picture sent while the door was still moving is followed by one when it stopped', () => {
  const w = new SceneWatch();
  w.push(room()); w.sent();
  w.push(room({ open: 0.8 }));
  assert.equal(w.steady, false);
  w.sent();
  w.push(room({ open: 0.85 }));
  assert.equal(w.steady && w.changed, true);
  w.sent(); w.push(room({ open: 0.85 }));
  assert.equal(w.changed, false);
});

test('a change is looked at within half a second or so; an unchanged view and the limits hold it back', () => {
  assert.equal(look({ since: 600, changed: true }), true);
  assert.equal(look({ since: 600, changed: true, steady: false }), false);
  assert.equal(look({ since: 1100, changed: true, steady: false }), true);
  assert.equal(look({ since: 5000 }), false);
  assert.equal(look({ since: 7100 }), true);
  assert.equal(look({ since: 9000, changed: true, recent: LOOKS_PER_10S }), false);
  assert.ok(LOOKS_PER_10S * 6 < 90, 'the server allows 90 a minute');
});

const door = (o: Partial<Observation> = {}): Observation => ({ kind: 'door', label: 'باب خشبي', bearing: 0, distance: 2, obstacle: false, fromAI: true, ...o });
function doorMap(first: Partial<Observation> = { open: false }) {
  const map = new WorldMap();
  const see = (o: Partial<Observation>, sure = false) => { map.observe(map.pose(50, 66, null), [door(o)], true, sure); return map.doorChange; };
  see(first);
  return { map, see };
}

test('a door that opened is noticed at once when the view changed, otherwise after two looks', () => {
  const a = doorMap();
  assert.equal(a.see({ open: true }, true)?.open, true);
  assert.equal(a.see({ open: true }, true), null);
  const b = doorMap();
  assert.equal(b.see({ open: true }), null);
  assert.equal(b.map.doorDoubtful, true);
  assert.equal(b.see({ open: true })?.open, true);
  const c = doorMap();
  c.see({ open: true }); c.see({ open: false });
  assert.equal(c.see({ open: true }), null, 'one stray answer in between starts over');
});

test('an opening where the closed door was is that door, open, and keeps its name', () => {
  const { map, see } = doorMap();
  assert.equal(see({ kind: 'doorway', label: 'ممر' }, true)?.open, true);
  assert.equal(map.objects.length, 1);
  assert.equal(map.objects[0].label, 'باب خشبي');
  assert.equal(see({ open: false }, true)?.open, false);
});

test('learning the state of a door for the first time is not a change', () => {
  assert.equal(doorMap({}).see({ open: true }, true), null);
});

test('a door beside an opening stays two things', () => {
  const map = new WorldMap();
  const both = [door({ bearing: -12, open: false }), door({ kind: 'doorway', label: 'ممر', bearing: 12 })];
  for (let i = 0; i < 3; i++) map.observe(map.pose(50, 66, null), both, true, true);
  assert.equal(map.objects.length, 2);
  assert.equal(map.doorChange, null);
});

test('what is ahead is said in parts that are recorded beforehand', () => {
  for (const l of ['ar', 'en'] as const) {
    const parts = splitForSpeech(`${aheadName('كرسي', l)} ${aheadSteps(1.3, l)}`);
    assert.equal(parts.length, 2);
    assert.ok(LIVE_PHRASES[l].includes(parts[1]), parts[1]);
    for (const s of LIVE_PHRASES[l]) assert.doesNotMatch(s, /سالك|خالٍ|آمن|\bsafe\b|clear/i);
  }
});
