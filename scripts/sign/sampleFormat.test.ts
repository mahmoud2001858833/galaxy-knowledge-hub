/**
 * Round-trips the SGN1 recording format and writes a fixture that the Python reader checks
 * (cd ml/sign && python3 -m tests.test_sample_format).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { encodeSample, decodeSample, gzip, gunzip, type Sample } from '../../src/features/sign-language/recorder/sampleFormat.ts';

function makeSample(): Sample {
  const frameDim = 240, n = 5;
  const frames = Array.from({ length: n }, (_, f) =>
    Float32Array.from({ length: frameDim }, (_, i) => (i % 37 === 0 ? NaN : Math.sin(f * 7 + i) * 1.5)));
  return { specVersion: 1, frameDim, aspect: 4 / 3, timestamps: Float32Array.from([0, 33.3, 66.7, 100, 133.4]), frames };
}

test('SGN1 round trip through gzip keeps every value, including NaN', async () => {
  const s = makeSample();
  const back = decodeSample(await gunzip(await gzip(encodeSample(s))));
  assert.equal(back.specVersion, 1);
  assert.equal(back.frameDim, 240);
  assert.equal(back.frames.length, 5);
  assert.ok(Math.abs(back.aspect - 4 / 3) < 1e-6);
  assert.deepEqual(Array.from(back.timestamps), Array.from(s.timestamps));
  back.frames.forEach((f, i) => assert.deepEqual(Array.from(f), Array.from(s.frames[i])));
});

test('rejects foreign and truncated files', () => {
  assert.throws(() => decodeSample(new Uint8Array(20)), /not a sign sample/);
  const bytes = encodeSample(makeSample());
  assert.throws(() => decodeSample(bytes.subarray(0, bytes.length - 4)), /truncated/);
});

test('writes the cross-language fixture', async () => {
  const s = makeSample();
  const dir = new URL('../../ml/sign/tests/', import.meta.url);
  writeFileSync(new URL('sample_fixture.sgn.gz', dir), await gzip(encodeSample(s)));
  writeFileSync(new URL('sample_fixture.json', dir), JSON.stringify({
    specVersion: s.specVersion, frameDim: s.frameDim, aspect: s.aspect,
    timestamps: Array.from(s.timestamps),
    frames: s.frames.map((f) => Array.from(f, (v) => (Number.isNaN(v) ? null : v))),
  }));
});
