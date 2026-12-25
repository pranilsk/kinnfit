// D-30: only 180 days are loaded at start and the streak needs older days. The reminder status (streak) was sent before the
// older days arrived, and the monthly PDF could be made from part of the data. Now the status waits for the older days and is
// sent once they are in; the Download PDF button is off until then.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const body = head => app.slice(app.indexOf(head), app.indexOf('\n}', app.indexOf(head)));

test('the status is not sent before the older days load, and is sent right after', () => {
  assert.match(body('async function pushStatus('), /if\(!pushReady\(\)\|\|!pushOn\(\)\|\|!U\|\|!S\.profile\|\|!S\.olderDone\|\|deleting\) return;/);
  assert.ok(body('async function loadOlderDays(').includes('pushStatusSoon(500); // D-30'));
});
test('Download PDF is off until the older days are in', () => {
  const p6 = readFileSync(new URL('../../src/ui4/p6.js', import.meta.url), 'utf8');
  assert.ok(p6.includes("btn('Download PDF', 'repdl', { icon: 'download', d: { v: ym }, dis: !S().olderDone })"));
  assert.ok(p6.includes("REG.clicks.repdl = b => {\n  if (!S().olderDone) return;") || p6.includes("REG.clicks.repdl = b => {\r\n  if (!S().olderDone) return;"));
});
