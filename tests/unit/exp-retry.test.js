// D-15 (drawing): a failed read draws the Retry banner, never "No requests", "all caught up" or "nobody".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { retryBanner } from '../../src/ui4/states.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('retryBanner is an alert with the message and the caller button, and escapes text', () => {
  const h = retryBanner('Couldn’t load <b>x</b>', '<button>Try again</button>');
  assert.match(h, /role="alert"/); assert.match(h, /k-banner--error/); assert.match(h, /<button>Try again<\/button>/); assert.doesNotMatch(h, /<b>x<\/b>/);
  assert.doesNotMatch(retryBanner('m'), /k-banner-actions/);
});
test('Join requests: a failed read shows Retry and not the "No requests" empty state', () => {
  const s = read('ui4/p5h.js'); const v = s.slice(s.indexOf('REG.views.clreqs'));
  assert.match(v, /cs\.asksOk\[h\.id\] === false && !t\.load \? retryBanner/);
  assert.match(v, /cs\.asksOk\[h\.id\] === false \? '' : empty\('users', 'No requests'/);
  assert.match(s, /REG\.clicks\.clreqsretry/);
});
test('Alerts: a failed listener shows Retry and not "all caught up" or "No requests waiting"', () => {
  const s = read('ui4/p6a.js');
  assert.match(s, /const readErr = !!so\.notifsErr/); assert.match(s, /retryBanner\('Couldn’t load your alerts\.'/);
  assert.match(s, /nothing && readErr/); assert.match(s, /!needs\.length && !readErr\) body \+= '<p class="k-help" role="status">No requests waiting/);
  assert.match(s, /REG\.clicks\.alretry/); assert.match(read('app.js'), /retryNotifs:\(\)=>watchNotifs\(\)/);
});
test('Event page: a failed detail read shows Retry', () => {
  const s = read('ui4/p5.js'); assert.match(s, /cs\.detOk\[h\.id\] === false\) tchg = retryBanner/); assert.match(s, /REG\.clicks\.cldetretry/);
});
test('Crew: a failed friends read (social.friendsErr) shows Retry, guarded when the flag is undefined', () => {
  const s = read('ui4/p4.js');
  assert.match(s, /SO\(\)\.friendsErr \? retryBanner\('Couldn’t load your crew\.'/); assert.match(s, /!all\.length && SO\(\)\.friendsErr/);
  assert.match(s, /REG\.clicks\.crewretry/);
});
