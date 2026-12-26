// D-20: after a pause, the first GPS fix on resume was measured from the last point before the pause when the GPS watch was
// still running (gap set only on a restored run), so walking 3 km while paused added 3 km; splits also counted paused time.
// Now every resume starts a new segment (gap), the first point after it is marked g:1, and splits skip that hop and its time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splits } from '../../src/ui4/log.js';

const lat = m => 12.9 + m / 111320; // metres north of a start point
const P = (m, s, g) => Object.assign({ lat: lat(m), lng: 77.6, t: s * 1000 }, g ? { g: 1 } : {});

test('splits: the hop across a pause adds no distance and no time', () => {
  // 0.5 km in 150 s, pause 600 s while moved 3 km, then 0.7 km in 210 s
  const pts = [P(0, 0), P(500, 150), P(3500, 750, true), P(4200, 960)];
  const sp = splits(pts);
  assert.equal(sp.length, 2, '1 km + a partial');
  assert.equal(sp[0].sec, 300, 'first km = 150 s + 150 s, no pause');
  assert.ok(Math.abs(sp[1].m - 200) <= 1);
});
test('resume always starts a new segment and marks the first point (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p3r.js', import.meta.url), 'utf8');
  const r = s.slice(s.indexOf('function resume2('), s.indexOf('\n', s.indexOf('function resume2(')));
  assert.ok(r.includes("run.status = 'live'; run.gap = true;"), 'gap on every resume');
  assert.ok(s.includes('if (fix.ok) { if (run.gap) p.g = 1; run.gap = false;'));
});
