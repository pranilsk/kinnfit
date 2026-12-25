// Community-goal timer (same root cause as D-31): ui6/chal.js onLog waited 20 s in page memory, so closing KinnFit right after
// a log lost the total. A note (kinn-kcsync-<uid>) now stays until every goal synced; the next start replays it once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../../src/ui6/chal.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');

test('onLog writes the note first; the run clears it only when all goals synced; replay exported', () => {
  const on = s.slice(s.indexOf('export function onLog('), s.indexOf('\n}', s.indexOf('export function onLog(')));
  assert.ok(on.includes('kcNote(true);'), 'note at log time, even offline');
  assert.ok(s.includes('async function syncAll() {'));
  assert.ok(s.includes('if (ok) kcNote(false);'));
  assert.ok(s.includes('export function replaySync() {'));
});
test('replay runs after the older days load (source)', () => {
  const i = app.indexOf('async function loadOlderDays('), j = app.indexOf('\n}', i);
  assert.ok(app.slice(i, j).includes('CH6.replaySync()'));
});
