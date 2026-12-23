/** «عين الأعمى»: what it may say, and that stairs are never missed on the map. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WorldMap, type Kind, type Observation } from '../../src/pages/damij/blind-eye/spatial/worldMap.ts';
import { Guide, GUIDE_PHRASES } from '../../src/pages/damij/blind-eye/spatial/guide.ts';
import { COMMON_PHRASES, HAZARD_PHRASES, SAFETY_PHRASES } from '../../src/pages/damij/blind-eye/spatial/phrases.ts';
import { DROP_FAR, DROP_NEAR, dropWarning, hazardRange, sideToTry } from '../../src/pages/damij/blind-eye/spatial/safety.ts';
import { FrameWatch, judgeFrame } from '../../src/pages/damij/blind-eye/spatial/frameCheck.ts';
import { fallAnswer } from '../../src/pages/damij/blind-eye/navigation/fallDetection.ts';
import { summarizeScene, type DetectedObject } from '../../src/pages/damij/blind-eye/localDetector.ts';
import { aiToObservations } from '../../src/pages/damij/blind-eye/spatial/perception.ts';

const see = (kind: Kind, bearing: number, distance: number, label = kind as string): Observation =>
  ({ kind, label, bearing, distance, obstacle: true, fromAI: true });
function mapWith(...obs: Observation[]) {
  const map = new WorldMap();
  map.observe(map.pose(50, 66, null), obs, true);
  return map;
}
const box = (label: string, x: number, w: number): DetectedObject => ({ label, score: 0.9, x, y: 0.3, w, h: 0.5 });

test('no prepared sentence promises that the way is clear or safe', () => {
  const all = (['ar', 'en'] as const).flatMap((l) => [...SAFETY_PHRASES[l], ...COMMON_PHRASES[l], ...HAZARD_PHRASES[l], ...GUIDE_PHRASES(l)]);
  for (const s of all) {
    // the one sentence that names it does so to deny it
    if (/لا يعني أن الطريق خالٍ|doesn't mean the way is clear/.test(s)) continue;
    assert.doesNotMatch(s, /سالك|خالٍ|آمن|بأمان|لا شيء أمامك|لا يوجد شيء|\bsafe\b|way is clear|nothing ahead/i, s);
  }
});

test('stairs ahead are found, though they are not ordinary obstacles', () => {
  const map = mapWith(see('stairs', 0, 2.4, 'درج نازل'));
  assert.equal(map.blockers(null).length, 0);
  assert.equal(map.drops(DROP_FAR)[0].m.kind, 'stairs');
});

test('a step to the side or far away does not warn; walking up to it does', () => {
  assert.equal(mapWith(see('step', 90, 2)).drops(DROP_FAR).length, 0);
  const map = mapWith(see('step', 0, 4.5, 'عتبة'));
  assert.equal(map.drops(DROP_FAR).length, 0);
  for (let i = 0; i < 3; i++) map.step();
  assert.equal(map.drops(DROP_FAR).length, 1);
  assert.ok(map.drops(DROP_FAR)[0].dist > DROP_NEAR);
});

test('the warning says stop when close, and names the direction of the stairs', () => {
  const m = { kind: 'stairs' as Kind, label: 'درج نازل' };
  assert.match(dropWarning(m, 1.2, 'ar'), /^قف! درج نازل/);
  assert.match(dropWarning(m, 2.6, 'ar'), /^انتبه! درج نازل/);
  assert.match(dropWarning({ kind: 'stairs', label: 'stairs down' }, 1, 'en'), /^Stop! There are stairs going down/);
  assert.match(dropWarning({ kind: 'step', label: 'kerb' }, 1, 'en'), /There is a step ahead/);
});

test('guiding to stairs stops before the edge and never says to reach forward', () => {
  const map = mapWith(see('stairs', 0, 1.5, 'الدرج'));
  const guide = new Guide(map.objects[0], 'ar');
  const u = guide.tick(map);
  assert.equal(u.arrived, true);
  assert.equal(u.urgent, true);
  assert.match(u.say.join(' '), /قف/);
  assert.doesNotMatch(u.say.join(' '), /مدّ يدك/);
});

test('guiding to a door still ends within reach', () => {
  const map = mapWith(see('door', 0, 1.5, 'الباب'));
  assert.notEqual(new Guide(map.objects[0], 'ar').tick(map).arrived, true);
  map.step();
  assert.equal(new Guide(map.objects[0], 'ar').tick(map).arrived, true);
});

test('stairs reported by the AI reach the map as stairs, whatever kind it gave them', () => {
  const map = new WorldMap();
  const { obs } = aiToObservations({ objects: [{ kind: 'other', label: 'درج نازل', x0: 0.4, x1: 0.6, y1: 0.8, distance_m: 2, obstacle: false }] }, map.pose(50, 66, null), 'ar');
  assert.equal(obs[0].kind, 'stairs');
});

test('vehicles and fast walkers are warned earlier', () => {
  assert.ok(hazardRange('car', true) >= 3);
  assert.ok(hazardRange('chair', true, 'fast') > hazardRange('chair', true, 'slow'));
  assert.ok(hazardRange('chair', false) < hazardRange('chair', true));
});

test('a side is suggested only when nothing recognised is there', () => {
  const chair = box('chair', 0.3, 0.3);
  assert.equal(sideToTry(chair, [chair], () => 1), 'right');
  assert.equal(sideToTry(chair, [chair, box('person', 0.6, 0.3)], () => 1), null);
  assert.equal(sideToTry(chair, [chair, box('person', 0.6, 0.3)], (o) => (o.label === 'person' ? 6 : 1)), 'right');
  const wide = box('couch', 0.02, 0.95);
  assert.equal(sideToTry(wide, [wide], () => 1), null);
});

test('recognising nothing is not a description of an empty way', () => {
  assert.equal(summarizeScene([], 'ar'), null);
  assert.match(summarizeScene([box('chair', 0.3, 0.2)], 'ar')!, /كرسي/);
  assert.match(summarizeScene([box('chair', 0.3, 0.2)], 'en')!, /chair/);
});

const picture = (f: (i: number) => number) => Array.from({ length: 32 * 24 * 4 }, (_, i) => f(Math.floor(i / 4)));
test('dark and covered pictures are told apart from a normal one', () => {
  assert.equal(judgeFrame(picture(() => 8)), 'dark');
  assert.equal(judgeFrame(picture(() => 120)), 'covered');
  assert.equal(judgeFrame(picture((i) => (i % 32) * 7)), 'ok');
});

test('a bad picture is announced after 3 checks, then every 20 s', () => {
  const w = new FrameWatch();
  assert.deepEqual([0, 1000, 2000, 3000].map((t) => w.push('dark', t)), [null, null, 'dark', null]);
  assert.equal(w.push('dark', 22_000), 'dark');
  assert.equal(w.push('ok', 23_000), null);
  assert.equal(w.push('dark', 60_000), null);
});

test('answers after a fall: help wins, "not OK" is not "OK"', () => {
  for (const s of ['أنا بخير', 'الحمد لله منيح', "I'm OK", 'لا تتصل', 'إلغاء']) assert.equal(fallAnswer(s), 'cancel', s);
  for (const s of ['اتصل', 'ساعدوني', 'مش منيح', 'أنا مش بخير', 'لست بخير', "I'm not okay", 'help']) assert.equal(fallAnswer(s), 'call', s);
  assert.equal(fallAnswer('وين الباب'), null);
});
