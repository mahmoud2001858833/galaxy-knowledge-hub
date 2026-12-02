import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apportion, buildSpecTable, DEFAULT_MIX, levelCounts } from '../../src/lib/examCreator/specTable.ts';

test('apportion sums exactly and follows the weights', () => {
  assert.deepEqual(apportion(10, [30, 35, 25, 10]), [3, 4, 2, 1]);
  for (const n of [1, 3, 7, 12, 100]) assert.equal(apportion(n, [30, 35, 25, 10]).reduce((a, b) => a + b, 0), n);
  assert.deepEqual(apportion(5, [0, 0]), [0, 0]);
  assert.deepEqual(apportion(0, [1, 2]), [0, 0]);
});

test('levelCounts for a batch', () => {
  const c = levelCounts(12, DEFAULT_MIX);
  assert.equal(c.remember + c.understand + c.apply + c.higher, 12);
  assert.ok(c.understand >= c.remember && c.remember >= c.higher);
});

test('spec table: units × levels, untagged questions counted apart', () => {
  const t = buildSpecTable([
    { unit: 'الوحدة 1', level: 'remember' },
    { unit: 'الوحدة 1', level: 'apply', marks: 2 },
    { unit: 'الوحدة 2', level: 'remember' },
    { unit: '', level: 'bogus' },
  ], DEFAULT_MIX);
  assert.equal(t.total, 4);
  assert.equal(t.marks, 5);
  assert.deepEqual(t.rows.map((r) => [r.unit, r.total]), [['الوحدة 1', 2], ['الوحدة 2', 1], ['غير محدّدة', 1]]);
  assert.equal(t.totals.remember, 2);
  assert.equal(t.totals.none, 1);
  assert.ok(t.hasUnclassified);
  assert.equal(t.levelShare.remember.actual, 0.5);
  assert.equal(t.levelShare.remember.planned, 0.3);
});

test('empty exam', () => {
  const t = buildSpecTable([]);
  assert.equal(t.total, 0);
  assert.equal(t.levelShare.apply.planned, null);
});
