import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, alertText, ammanToday, heatmap, rankOf, recommendations, streak, subjectStats, unitStats, weekSummary, weeklySeries,
  type DailyRow, type UnitRow,
} from '../../src/lib/learning/growth.ts';

const T = '2026-12-04';
const row = (d: string, subject: string, n: number, g = 0, c = 0, secs = 0): DailyRow => ({ d, kind: 'puzzle', subject, n, g, c, secs });

test('streak counts back from today, or from yesterday', () => {
  const days = [T, addDays(T, -1), addDays(T, -2), addDays(T, -4)].map((d) => row(d, 'الفيزياء', 1));
  assert.equal(streak(days, T), 3);
  assert.equal(streak(days.slice(1), T), 2, 'today not over yet: yesterday still counts');
  assert.equal(streak(days.slice(3), T), 0);
  assert.equal(streak([], T), 0);
});

test('subject accuracy, trend only with enough answers on both sides', () => {
  const daily = [
    row(addDays(T, -2), 'الفيزياء', 10, 10, 5, 600),
    row(addDays(T, -40), 'الفيزياء', 10, 10, 9),
    row(addDays(T, -1), 'الكيمياء', 3, 3, 3),
    row(addDays(T, -45), 'الكيمياء', 2, 2, 0),
    row(addDays(T, -70), 'الأحياء', 5, 5, 5),
  ];
  const s = Object.fromEntries(subjectStats(daily, T).map((x) => [x.subject, x]));
  assert.equal(s['الفيزياء'].acc, 50);
  assert.equal(s['الفيزياء'].prevAcc, 90);
  assert.equal(s['الفيزياء'].trend, -40);
  assert.equal(s['الفيزياء'].minutes, 10);
  assert.equal(s['الكيمياء'].trend, null, 'too few answers for a trend');
  assert.equal(s['الأحياء'], undefined, 'older than 60 days is ignored');
});

test('weak and strong units need enough answers', () => {
  const units: UnitRow[] = [
    { subject: 'الفيزياء', unit: 'الحركة', rg: 10, rc: 4, pg: 5, pc: 4, last: T },
    { subject: 'الفيزياء', unit: 'القوى', rg: 6, rc: 6, pg: 0, pc: 0, last: T },
    { subject: 'الكيمياء', unit: 'الروابط', rg: 2, rc: 0, pg: 0, pc: 0, last: T },
  ];
  const { weak, strong } = unitStats(units);
  assert.deepEqual(weak.map((u) => [u.unit, u.acc, u.prevAcc]), [['الحركة', 40, 80]]);
  assert.deepEqual(strong.map((u) => u.unit), ['القوى']);
});

test('weekly series buckets by 7 days ending today', () => {
  const w = weeklySeries([row(T, 'x', 2, 2, 1), row(addDays(T, -6), 'x', 1, 1, 1), row(addDays(T, -7), 'x', 4)], T, 2);
  assert.equal(w.length, 2);
  assert.deepEqual([w[1].activities, w[1].acc], [3, 67]);
  assert.deepEqual([w[0].activities, w[0].acc], [4, null]);
  assert.equal(w[1].start, addDays(T, -6));
});

test('heatmap covers every day', () => {
  const h = heatmap([row(T, 'x', 2), row(T, 'y', 1)], T, 7);
  assert.equal(h.length, 7);
  assert.deepEqual(h[6], { d: T, n: 3 });
  assert.equal(h[0].d, addDays(T, -6));
});

test('recommendations: weak units first, with links; a nudge when inactive', () => {
  const r = recommendations({
    units: [{ subject: 'الفيزياء', unit: 'الحركة', rg: 10, rc: 3, pg: 0, pc: 0, last: T }],
    daily: [row(addDays(T, -5), 'الفيزياء', 3, 3, 1)], alerts: [],
  }, T);
  assert.equal(r[0].title, 'راجع «الحركة»');
  assert.ok(r[0].actions.some((a) => a.to === '/physics'));
  assert.ok(r.some((x) => x.title.startsWith('ابدأ من جديد')));
});

test('alert wording for the student and for adults', () => {
  const a = { kind: 'accuracy_drop' as const, severity: 'warning' as const, details: { before: 80, recent: 55 }, since: T };
  assert.match(alertText(a, 'student'), /80% إلى 55%/);
  assert.match(alertText({ ...a, kind: 'inactive', details: { days: 9 } }, 'adult'), /9 يوماً/);
});

test('rank from real score', () => {
  assert.deepEqual([rankOf(0).level, rankOf(0).progress], [1, 0]);
  assert.deepEqual([rankOf(850).level, rankOf(850).progress], [2, 50]);
  assert.equal(rankOf(9000).next, null);
});

test('Amman date', () => {
  assert.equal(ammanToday(new Date('2026-12-03T22:30:00Z')), '2026-12-04');
});

test('week summary: this week against the one before', () => {
  const w = weekSummary([row(T, 'x', 3, 2, 1, 120), row(T, 'y', 1), row(addDays(T, -6), 'x', 2, 2, 2), row(addDays(T, -7), 'x', 5, 4, 4), row(addDays(T, -20), 'x', 9)], T);
  assert.deepEqual([w.activities, w.activeDays, w.minutes, w.g, w.acc], [6, 2, 2, 4, 75]);
  assert.deepEqual([w.prevActivities, w.prevAcc], [5, 100]);
});

test('missed homework wording', () => {
  const a = { kind: 'missed_assignments' as const, severity: 'warning' as const, details: { missed: 3 }, since: T };
  assert.match(alertText(a, 'adult'), /^3 واجبات/);
  assert.match(alertText(a, 'student'), /أنجزته/);
});

test('a weak unit that is an interactive tool links back to the tool first', () => {
  const data = { daily: [row(T, 'اللغة الإنجليزية', 5, 5, 1)], alerts: [], units: [{ subject: 'اللغة الإنجليزية', unit: 'مختبر الأزمنة', rg: 5, rc: 1, pg: 0, pc: 0, last: T }] };
  const [withTool] = recommendations(data, T, (s, u) => (s === 'اللغة الإنجليزية' && u === 'مختبر الأزمنة' ? '/english-tools/tenses' : undefined));
  assert.equal(withTool.actions[0].to, '/english-tools/tenses');
  assert.equal(recommendations(data, T)[0].actions[0].to, '/jordanian-assistant');
});
