// v4.2.10 fixes: reminders "None" really sends none, the push Worker's time zone, the public card for blocked people,
// "Keep screen on" after an app switch, and the deploy workflow input. Run: node --test tests/unit/fixes4210.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as AL from '../../src/ui4/alerts.js';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const prefs = (o = {}) => AL.normPrefs(Object.assign({ off: [], mutedP: {}, quiet: null, pause: 0, remT: ['13:30', '19:00'] }, o), {});

test('F1: the reminder limit sent to the push server follows Reminders each day (None = 0)', () => {
  assert.equal(AL.remLimit(prefs({ remN: 0 })), 0, 'None sends no reminders');
  assert.equal(AL.remLimit(prefs({ remN: 1 })), 1);
  assert.equal(AL.remLimit(prefs({ remN: 2 })), 2);
  assert.equal(AL.remLimit(prefs({ remN: 2, off: ['rem'] })), 0, 'Reminders group switched off');
  assert.equal(AL.remLimit(prefs({ remN: 2 }), true), 0, 'on a break');
  assert.equal(AL.remLimit(null), 0);
  // app.js must use it, not the old `S.remN||2` (which turned None into 2)
  const app = read('src/app.js');
  assert.ok(/lim:P6\.remLimit\(/.test(app), 'pushStatus sends P6.remLimit(...)');
  assert.ok(!/lim:\([^)]*\)\?0:\(S\.remN\|\|2\)/.test(app), 'the old S.remN||2 limit is gone');
});

test('F4: "Keep screen on" is asked for again after an app switch (the browser drops the lock when the page is hidden)', () => {
  const s = read('src/ui4/p3r.js');
  assert.match(s, /addEventListener\('release'/, 'forgets a lock the browser released');
  assert.match(s, /\(!wake \|\| wake\.released\)/, 'coming back asks again when the old lock was released');
});

test('F5: deploy workflow: the typed confirmation is not pasted into the script, and wrangler is pinned', () => {
  const y = read('.github/workflows/deploy.yml');
  assert.ok(!/\$\{\{\s*inputs\.confirm\s*\}\}"?\s*!=/.test(y) && !/if \[ "\$\{\{ inputs\.confirm/.test(y), 'inputs.confirm is not expanded inside run:');
  assert.match(y, /CONFIRM: \$\{\{ inputs\.confirm \}\}/, 'passed as an environment variable instead');
  assert.ok(!/wrangler@4\b(?!\.)/.test(y), 'wrangler has an exact version');
});

test('F6: the GitHub deploy publishes src/ without SETUP.txt and firestore.rules', () => {
  const y = read('.github/workflows/deploy.yml');
  assert.match(y, /rm -f site\/SETUP\.txt site\/firestore\.rules/);
  assert.match(y, /pages deploy site --project-name kinnfit/);
  assert.ok(!/pages deploy src /.test(y));
});
