import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeFromCriteria, nextGrade, outcome, qualification, QUALIFICATIONS, unitPoints, type ChosenUnit, type UnitGrade } from '../../src/features/btec/grading.ts';

const u = (n: number, glh: number, grade: UnitGrade | null): ChosenUnit => ({ n, glh, grade });
const run = (id: string, units: ChosenUnit[]) => outcome(qualification(id)!, units);

test('unit grade needs every criterion of the band and those below', () => {
  const codes = ['A.P1', 'A.P2', 'A.M1', 'BC.D1'];
  assert.equal(gradeFromCriteria(codes, new Set(['A.P1', 'A.M1', 'BC.D1'])), 'U', 'one Pass missing');
  assert.equal(gradeFromCriteria(codes, new Set(['A.P1', 'A.P2', 'BC.D1'])), 'P', 'Distinction without Merit is a Pass');
  assert.equal(gradeFromCriteria(codes, new Set(codes.slice(0, 3))), 'M');
  assert.equal(gradeFromCriteria(codes, new Set(codes)), 'D');
  assert.deepEqual(nextGrade(codes, new Set(['A.P1', 'A.M1'])), { grade: 'P', missing: ['A.P2'] });
  assert.equal(nextGrade(codes, new Set(codes)), null);
});

test('points match the published tables', () => {
  assert.equal(unitPoints(2, 30, 'P'), 12, 'Level 2 example: 30 GLH Pass');
  assert.deepEqual([60, 90, 120].map((g) => unitPoints(3, g, 'P')), [6, 9, 12]);
  assert.deepEqual([60, 90, 120].map((g) => unitPoints(3, g, 'M')), [10, 15, 20]);
  assert.deepEqual([60, 90, 120].map((g) => unitPoints(3, g, 'D')), [16, 24, 32]);
});

test("Pearson's worked examples", () => {
  const l2a = run('l2-certificate', [u(1, 60, 'M'), u(2, 60, 'P'), u(3, 60, 'M'), u(4, 60, 'M')]);
  assert.deepEqual([l2a.points, l2a.grade], [132, 'MM']);
  const l2b = run('l2-certificate', [u(1, 60, 'D'), u(2, 60, 'D'), u(3, 60, 'M'), u(4, 60, 'D')]);
  assert.deepEqual([l2b.points, l2b.grade], [180, 'D*D*']);
  const l3a = run('l3-certificate', [u(1, 120, 'P'), u(5, 60, 'P')]);
  assert.deepEqual([l3a.points, l3a.grade], [18, 'P']);
  const l3b = run('l3-certificate', [u(1, 120, 'P'), u(5, 60, 'D')]);
  assert.deepEqual([l3b.points, l3b.grade], [28, 'M']);
});

test('Unclassified units: never a mandatory one, optional ones up to the allowance', () => {
  const base = [u(1, 60, 'D'), u(2, 60, 'D'), u(3, 60, 'D'), u(4, 60, 'D'), u(5, 60, 'D')];
  assert.equal(run('l2-extended-certificate', [...base, u(6, 60, 'U')]).grade, 'DM', '240 points, one optional U allowed');
  assert.equal(run('l2-extended-certificate', [...base.slice(0, 4), u(5, 60, 'U'), u(6, 60, 'U')]).failed, 'too-many-u');
  const m = run('l2-extended-certificate', [u(1, 60, 'U'), ...base.slice(1), u(6, 60, 'D')]);
  assert.deepEqual([m.failed, m.grade], ['mandatory-u', 'U']);
});

test('an incomplete plan has no grade, and says what is missing', () => {
  const o = run('l3-subsidiary-diploma', [u(1, 120, 'D'), u(4, 90, null)]);
  assert.equal(o.grade, null);
  assert.equal(o.low, null);
  assert.deepEqual(o.missingMandatory, [6]);
  assert.equal(o.glhLeft, 150);
  assert.deepEqual(run('l3-certificate', [u(1, 120, 'D'), u(6, 60, 'D')]).notOffered, [6]);
});

test('ungraded units give a range and the distance to the next grade', () => {
  const o = run('l2-certificate', [u(1, 60, 'M'), u(2, 60, 'M'), u(3, 60, null), u(4, 60, null)]);
  assert.deepEqual([o.low, o.high, o.points], ['MP', 'DD', 72]);
  assert.deepEqual(o.next, { grade: 'MM', points: 12 });
});

test('thresholds rise, and all-Pass always reaches the first one', () => {
  for (const q of QUALIFICATIONS) {
    const t = q.thresholds.map(([, p]) => p);
    assert.deepEqual(t, [...t].sort((a, b) => a - b), q.id);
    assert.equal(unitPoints(q.level, q.glh, 'P'), t[0], q.id);
  }
});
