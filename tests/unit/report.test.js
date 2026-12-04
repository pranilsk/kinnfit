// Unit tests for the monthly report (Phase E3, spec 67): src/ui4/report.js.
// Run with: node --test tests/unit/report.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/ui4/report.js';

test('month keys and labels: whole months, leap years, the month before', () => {
  assert.equal(R.monthKeys('2026-11').length, 30);
  assert.equal(R.monthKeys('2028-02').length, 29);
  assert.equal(R.monthKeys('2026-12')[0], '2026-12-01');
  assert.equal(R.prevMonth('2026-12-04'), '2026-11'); assert.equal(R.prevMonth('2027-01-10'), '2026-12');
  assert.equal(R.monthTitle('2026-11'), 'November 2026');
});

test('summary: logged days, weight change, food averages on food days only, workouts and runs', () => {
  const keys = R.monthKeys('2026-11');
  const food = { '2026-11-02': 1, '2026-11-03': 1 }, tot = { '2026-11-02': { kcal: 1800, p: 90 }, '2026-11-03': { kcal: 2000, p: 110 } };
  const s = R.monthSummary({
    keys, weights: { '2026-11-01': 78, '2026-11-15': 77.4, '2026-11-29': 76.9, '2026-10-30': 80 },
    hasFood: k => !!food[k], totalsOf: k => tot[k] || { kcal: 0, p: 0 }, T: { kLo: 1700, kHi: 1900 },
    sessions: [{ date: '2026-11-05', sets: [1] }, { date: '2026-11-06', sets: [] }, { date: '2026-10-05', sets: [1] }],
    acts: [{ date: '2026-11-07', kind: 'run', _raw: { dist: 5200 } }, { date: '2026-11-09', kind: 'yoga', _raw: {} }, { date: '2026-12-01', kind: 'run', _raw: { dist: 9000 } }],
    logged: k => ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05'].includes(k)
  });
  assert.equal(s.days, 30); assert.equal(s.logged, 4);
  assert.deepEqual([s.wStart, s.wEnd, s.wChange], [78, 76.9, -1.1]);
  assert.deepEqual([s.foodDays, s.kcalAvg, s.protAvg, s.inRange], [2, 1900, 100, 1]);
  assert.deepEqual([s.workouts, s.runs, s.runKm, s.longestKm], [3, 1, 5.2, 5.2]);
  const empty = R.monthSummary({ keys, weights: {}, hasFood: () => false, totalsOf: () => ({}), sessions: [], acts: [], logged: () => false });
  assert.equal(empty.wStart, null); assert.equal(empty.kcalAvg, null); assert.equal(empty.logged, 0);
});

test('report lines say what is missing instead of showing zeros, and stay plain ASCII', () => {
  const s = { days: 30, logged: 0, wStart: null, wEnd: null, wChange: null, foodDays: 0, kcalAvg: null, protAvg: null, inRange: 0, workouts: 0, runs: 0, runKm: 0, longestKm: 0 };
  const l = R.reportLines('2026-11', s, { name: 'Asha’s report' }).join('\n');
  assert.match(l, /November 2026/); assert.match(l, /No weight logged this month/); assert.match(l, /No food logged this month/);
  assert.ok(/^[\x20-\x7e\n]*$/.test(l), 'ASCII only');
});

test('pdf: a valid single-page PDF with Helvetica, escaped text and correct xref offsets', () => {
  const doc = R.pdf(['KinnFit monthly report', 'Weight (kg) went down', 'Back' + String.fromCharCode(92) + 'slash']);
  assert.ok(doc.startsWith('%PDF-1.4')); assert.ok(doc.trimEnd().endsWith('%%EOF'));
  assert.match(doc, /\/BaseFont \/Helvetica/);
  assert.ok(doc.includes(String.raw`(Weight \(kg\) went down) Tj`), 'brackets are escaped');
  assert.ok(doc.includes(String.raw`(Back\\slash) Tj`), 'backslashes are escaped');
  const xref = +doc.match(/startxref\s+(\d+)/)[1]; assert.equal(doc.slice(xref, xref + 4), 'xref');
  const offs = [...doc.slice(xref).matchAll(/^(\d{10}) 00000 n/mg)].map(m => +m[1]);
  offs.forEach((o, i) => assert.equal(doc.slice(o, o + String(i + 1).length + 6), `${i + 1} 0 obj`));
  assert.ok(/^[\x00-\x7f]*$/.test(doc), 'bytes are ASCII so the Blob length matches the offsets');
});
