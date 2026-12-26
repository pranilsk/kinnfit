// D-41 (strings): one plural(), no raw codes shown to people, no bare "Needs internet.", comment box says what it is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('counts that can be 1 use plural()', () => {
  const a = read('app.js');
  assert.match(a, /plural\(nb,'day'\)\+' to go'/); assert.match(a, /\$\{plural\(left,'day'\)\} to go/);
  assert.match(a, /plural\(daysUntil\(due\),'day'\)\+' to go!'/); assert.match(a, /Add \$\{plural\(s\.min,'minute'\)\}/);
  assert.match(read('ui4/p3r.js'), /Add \$\{plural\(m\.min, 'minute'\)\}/);
  assert.doesNotMatch(read('ui4/p6.js'), /\$\{s\.workouts\} workouts and activities\$/m);
  assert.match(read('ui4/p6.js'), /s\.workouts === 1 \? 'workout or activity'/); assert.match(read('ui4/report.js'), /s\.workouts === 1 \? 'workout or activity'/);
});
test('people never see a raw error code', () => {
  for (const f of ['app.js', 'ui4/p1.js', 'ui6/start.js']) assert.doesNotMatch(read(f), /Something went wrong \('/, f);
  assert.match(read('app.js'), /Something went wrong\. Check your connection and try again\./);
});
test('"Needs internet." is a sentence with a next step', () => {
  for (const f of ['ui4/p1.js', 'ui4/auth.js', 'ui6/start.js']) assert.doesNotMatch(read(f), /Needs internet\./, f);
});
test('an upcoming challenge does not say Join; the couple page counts days; the dashboard has one suspend recipe', () => {
  const c = read('ui6/chal.js'); assert.match(c, /day < c\.start \? leftText\(c, day\) : 'Join to count/); assert.match(c, /day < c\.start \? 'Nobody has joined yet\.'/);
  assert.match(read('ui4/p6c.js'), /plural\(Math\.floor\(m \/ 1440\), 'day'\) \+ ' ago'/);
  assert.match(read('app.js'), /tap Mark as suspended on the report, then disable the account in the Firebase console/); assert.doesNotMatch(read('app.js'), /version 2\.2 or later/);
});
