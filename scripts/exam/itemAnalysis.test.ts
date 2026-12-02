import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeItems, credit, summarize, totalScore, type AQuestion, type ASubmission, type Grade } from '../../src/lib/examCreator/itemAnalysis.ts';

const Q: AQuestion[] = [
  { id: 1, type: 'multiple_choice', answer: 'ب', options: ['أ', 'ب', 'ج', 'د'], unit: 'الوحدة 1' },
  { id: 2, type: 'true_false', answer: 'صح', unit: 'الوحدة 1' },
  { id: 3, type: 'multiple_choice', answer: 'ج', options: ['أ', 'ب', 'ج', 'د'], unit: 'الوحدة 2' },
  { id: 4, type: 'essay', answer: '', unit: 'الوحدة 2' },
];

/** Builds a submission from per-question grades; MCQ answers use `picks`. */
function sub(id: string, grades: Grade[], picks: Record<number, string> = {}, manual: Record<string, number> = {}, cls = 'العاشر أ'): ASubmission {
  const results: Record<string, Grade> = {};
  grades.forEach((g, i) => { results[String(i + 1)] = g; });
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(picks)) answers[k] = v;
  return { id, results, answers, manual_scores: manual, cls };
}

test('credit: correct 1, wrong/blank 0, manual from the teacher or null', () => {
  const s = sub('a', ['correct', 'wrong', 'blank', 'manual'], {}, { 4: 0.5 });
  assert.deepEqual([1, 2, 3, 4].map((q) => credit(s, q)), [1, 0, 0, 0.5]);
  assert.equal(credit(sub('b', ['correct', 'correct', 'correct', 'manual']), 4), null);
  assert.equal(totalScore(s, Q), 1.5);
});

// 10 students: the strong ones get Q1 right, the weak ones get Q3 right (a bad item), everyone gets Q2.
function cohort(): ASubmission[] {
  const out: ASubmission[] = [];
  for (let i = 0; i < 10; i++) {
    const strong = i < 5;
    out.push(sub(`s${i}`,
      [strong ? 'correct' : 'wrong', 'correct', strong ? 'wrong' : 'correct', 'manual'],
      { 1: strong ? 'ب' : 'أ', 3: strong ? 'ب' : 'ج' },
      { 4: strong ? 1 : 0 }, i % 2 ? 'العاشر ب' : 'العاشر أ'));
  }
  return out;
}

test('difficulty and discrimination', () => {
  const items = analyzeItems(Q, cohort());
  const byId = Object.fromEntries(items.map((x) => [x.id, x]));
  assert.equal(byId[1].p, 0.5);
  assert.equal(byId[1].d, 1);
  assert.equal(byId[2].p, 1);
  assert.ok(byId[2].flags.includes('too_easy'));
  assert.equal(byId[2].d, 0);
  assert.ok(byId[2].flags.includes('weak_discrimination'));
  assert.equal(byId[3].d, -1);
  assert.ok(byId[3].flags.includes('negative_discrimination'), 'weak students beat strong ones: likely a wrong key');
});

test('distractors: counts per option, key marked, unused ones flagged', () => {
  const q1 = analyzeItems(Q, cohort()).find((x) => x.id === 1)!;
  assert.deepEqual(q1.options!.map((o) => [o.option, o.count, o.isKey]), [['أ', 5, false], ['ب', 5, true], ['ج', 0, false], ['د', 0, false]]);
  assert.ok(q1.flags.includes('unused_distractor'));
});

test('ungraded essays are excluded from p and flagged', () => {
  const subs = [sub('a', ['correct', 'correct', 'correct', 'manual']), sub('b', ['wrong', 'correct', 'correct', 'manual'], {}, { 4: 1 })];
  const q4 = analyzeItems(Q, subs).find((x) => x.id === 4)!;
  assert.equal(q4.n, 1);
  assert.equal(q4.p, 1);
  assert.ok(q4.flags.includes('ungraded'));
});

test('too few students: no discrimination', () => {
  const items = analyzeItems(Q, cohort().slice(0, 4));
  assert.ok(items.every((x) => x.d === null));
});

test('summary: mean, median, bands, classes, units, reliability', () => {
  const s = summarize(Q, cohort());
  assert.equal(s.n, 10);
  assert.equal(s.max, 4);
  // strong: Q1 + Q2 + essay 1 = 3; weak: Q2 + Q3 = 2
  assert.equal(s.mean, 2.5);
  assert.equal(s.median, 2.5);
  assert.equal(s.min, 2);
  assert.equal(s.max_score, 3);
  assert.equal(s.bands.reduce((a, b) => a + b, 0), 10);
  assert.equal(s.bands[5], 5); // 2/4 = 50%
  assert.equal(s.bands[7], 5); // 3/4 = 75%
  assert.deepEqual(s.byClass.map((c) => c.n), [5, 5]);
  assert.deepEqual(s.byUnit.map((u) => [u.unit, u.questions]), [['الوحدة 1', 2], ['الوحدة 2', 2]]);
  assert.equal(typeof s.reliability, 'number');
});

test('empty exam results do not crash', () => {
  const s = summarize(Q, []);
  assert.equal(s.n, 0);
  assert.equal(s.mean, 0);
  assert.equal(s.reliability, null);
  assert.ok(analyzeItems(Q, []).every((x) => x.p === null));
});
