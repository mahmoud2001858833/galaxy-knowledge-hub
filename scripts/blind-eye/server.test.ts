/** «عين الأعمى» server rules: money is only named when it was really read, and limits hold. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digits, moneyAnswer } from '../../supabase/functions/blind-eye-vision/currency.ts';
import { Limits } from '../../supabase/functions/blind-eye-vision/limits.ts';

const note = (o: object) => ({ category: 'currency', currency: 'JOD', value: 10, printed_number: '10', confidence: 'high', count: 1, spoken: 'x', ...o });

test('every Jordanian note is named in words', () => {
  const said = [1, 5, 10, 20, 50].map((v) => moneyAnswer(note({ value: v, printed_number: String(v) }), 'ar')!);
  assert.ok(said.every((s) => !s.needs_retake && /أردني/.test(s.spoken)));
  assert.equal(new Set(said.map((s) => s.spoken)).size, 5);
  assert.equal(said[2].spoken, 'عشرة دنانير أردنية.');
  assert.equal(moneyAnswer(note({}), 'en')!.spoken, '10 Jordanian dinars.');
});

test('Arabic digits count as read', () => {
  assert.equal(digits('٢٠ ديناراً'), 20);
  assert.equal(moneyAnswer(note({ value: 20, printed_number: '٢٠' }), 'ar')!.value, 20);
});

test('any doubt asks for another picture and never says an amount', () => {
  const doubts = [
    { confidence: 'medium' }, { confidence: undefined }, { printed_number: '' }, { printed_number: '50' },
    { value: 15, printed_number: '15' }, { value: 100, printed_number: '100' }, { value: 0, printed_number: '0' },
    { currency: '' }, { value: undefined }, { count: 3 },
  ];
  for (const d of doubts) {
    const a = moneyAnswer(note({ ...d, spoken: 'عشرة دنانير' }), 'ar')!;
    assert.equal(a.needs_retake, true, JSON.stringify(d));
    assert.equal(a.value, null);
    assert.doesNotMatch(a.spoken, /دينار|دنانير|\d/);
  }
});

test('other objects keep the model\'s own answer', () => {
  assert.equal(moneyAnswer({ category: 'food', spoken: 'تفاحة' }, 'ar'), null);
});

test('limits: per minute, per day, and the day turns at midnight in Amman', () => {
  const l = new Limits();
  const t = Date.parse('2026-12-23T20:30:00Z'); // 23:30 in Amman
  assert.deepEqual([1, 2, 3].map(() => l.take('a', 2, 10, t)), [null, null, 'rate_limit']);
  assert.equal(l.take('a', 2, 10, t + 60_000), null);
  assert.equal(l.take('b', 2, 10, t), null);
  l.seed('a', 10, t + 60_000);
  assert.equal(l.take('a', 99, 10, t + 120_000), 'daily_limit');
  assert.equal(l.take('a', 99, 10, t + 31 * 60_000), null);
});
