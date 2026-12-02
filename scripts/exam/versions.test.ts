import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVersion } from '../../src/lib/examCreator/versions.ts';

const Q = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  type: i % 2 ? 'true_false' : 'multiple_choice',
  question: `سؤال ${i + 1}`,
  options: i % 2 ? undefined : ['أ1', 'ب1', 'ج1', 'د1'].map((o) => `${o}-${i}`),
  answer: i % 2 ? 'صح' : `ج1-${i}`,
}));

test('version A is the original paper', () => {
  assert.equal(makeVersion(Q, 0, 'امتحان'), Q);
});

test('versions are deterministic and different from A and from each other', () => {
  const b1 = makeVersion(Q, 1, 'امتحان'), b2 = makeVersion(Q, 1, 'امتحان'), c = makeVersion(Q, 2, 'امتحان');
  assert.deepEqual(b1, b2);
  assert.notDeepEqual(b1.map((q) => q.id), Q.map((q) => q.id));
  assert.notDeepEqual(b1.map((q) => q.id), c.map((q) => q.id));
});

test('same questions, answers still among their options', () => {
  const v = makeVersion(Q, 3, 'x');
  assert.deepEqual(v.map((q) => q.id).sort((a, b) => a - b), Q.map((q) => q.id));
  for (const q of v) {
    const orig = Q.find((o) => o.id === q.id)!;
    assert.equal(q.answer, orig.answer);
    if (q.options) {
      assert.deepEqual([...q.options].sort(), [...orig.options!].sort());
      assert.ok(q.options.includes(q.answer));
    }
  }
});

test('MCQ options get reshuffled', () => {
  const v = makeVersion(Q, 1, 'x');
  const moved = v.filter((q) => q.options && q.options.join() !== Q.find((o) => o.id === q.id)!.options!.join());
  assert.equal(moved.length, v.filter((q) => q.options).length);
});

test('single question still works', () => {
  assert.equal(makeVersion([Q[1]], 2, 's').length, 1);
});

test('versions move most questions and every MCQ key', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, type: 'multiple_choice', options: ['a', 'b', 'c', 'd'].map((o) => o + i), answer: 'b' + i }));
  for (const vi of [1, 2, 3]) {
    const v = makeVersion(many, vi, 'امتحان الفيزياء');
    const inPlace = v.filter((q, i) => q.id === many[i].id).length;
    assert.ok(inPlace <= 2, `version ${vi}: ${inPlace} questions kept their position`);
    for (const q of v) assert.notEqual(q.options.indexOf(q.answer), 1, 'the key letter changed');
  }
});
