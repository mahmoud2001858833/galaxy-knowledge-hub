/**
 * Browser features (features.ts) must give the same numbers as training (features.py).
 * Regenerate the fixture after changing either side:
 *   cd ml/sign && python3 -m tests.make_parity_fixture
 * Run: npm run test:sign
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FEATURE_SPEC_VERSION, FRAME_DIM, packFrame, sequenceAnchor, normalizeSequence,
  mirrorFrame, normalizeHandShape, type RawFrame,
} from '../../src/features/sign-language/landmarks/features.ts';

type Num = number | null;
interface Case {
  name: string;
  aspect: number;
  raws: RawFrame[];
  expected: {
    packed: Num[][]; anchor: number[]; normalized: Num[][]; mirrored: Num[][];
    handLeft: (Num[] | null)[]; handRight: (Num[] | null)[];
  };
}
const fixture = JSON.parse(readFileSync(new URL('../../ml/sign/tests/parity_fixture.json', import.meta.url), 'utf8')) as {
  specVersion: number; frameDim: number; cases: Case[];
};

const TOL = 1e-6;
function same(actual: Float32Array | null, expected: Num[] | null, label: string) {
  if (expected === null) { assert.equal(actual, null, `${label}: expected null`); return; }
  assert.ok(actual, `${label}: got null`);
  assert.equal(actual.length, expected.length, `${label}: length`);
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i], a = actual[i];
    if (e === null) assert.ok(Number.isNaN(a), `${label}[${i}]: expected NaN, got ${a}`);
    else assert.ok(Math.abs(a - e) <= TOL * Math.max(1, Math.abs(e)), `${label}[${i}]: ${a} != ${e}`);
  }
}

test('spec matches', () => {
  assert.equal(fixture.specVersion, FEATURE_SPEC_VERSION);
  assert.equal(fixture.frameDim, FRAME_DIM);
});

for (const c of fixture.cases) {
  test(`parity: ${c.name}`, () => {
    const packed = c.raws.map((r) => packFrame(r, c.aspect));
    packed.forEach((f, i) => same(f, c.expected.packed[i], `packed[${i}]`));

    const anchor = sequenceAnchor(packed);
    const [cx, cy, scale] = c.expected.anchor;
    for (const [k, a, e] of [['cx', anchor.cx, cx], ['cy', anchor.cy, cy], ['scale', anchor.scale, scale]] as const) {
      assert.ok(Math.abs(a - e) < 1e-9, `anchor.${k}: ${a} != ${e}`);
    }

    const norm = normalizeSequence(packed);
    norm.forEach((f, i) => same(f, c.expected.normalized[i], `normalized[${i}]`));
    norm.forEach((f, i) => same(mirrorFrame(f), c.expected.mirrored[i], `mirrored[${i}]`));
    packed.forEach((f, i) => {
      same(normalizeHandShape(f, 'left'), c.expected.handLeft[i], `handLeft[${i}]`);
      same(normalizeHandShape(f, 'right'), c.expected.handRight[i], `handRight[${i}]`);
    });
  });
}

test('mirror twice is identity', () => {
  const norm = normalizeSequence(fixture.cases[0].raws.map((r) => packFrame(r, 4 / 3)));
  const back = mirrorFrame(mirrorFrame(norm[0]));
  same(back, Array.from(norm[0]), 'mirror∘mirror');
});
