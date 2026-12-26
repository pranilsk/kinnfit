// D-03 (client mirror): names were compared as typed, so "Kinn\u200bFit Support", "K1nnFit", "Kinn Fit" or a right-to-left
// override passed. squash() drops separators and invisible format characters (keeps U+200C/U+200D for Indian scripts) before
// the check; the name box, the @handle box and the bio use it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { squash, IMPOSTER, usernameProblem, okNameRules } from '../../src/ui4/setup.js';

test('squash: separators and format characters go, joiners stay', () => {
  assert.equal(squash('Kinn\u200bFit Supp\u200bort'), 'kinnfitsupport');
  assert.equal(squash('K.i-n_n F\u00adit'), 'kinnfit');
  assert.equal(squash('\u202Etroppus tiFnniK'), 'troppustifnnik');
  assert.equal(squash('क्\u200Dष'), 'क्\u200Dष');
});
test('IMPOSTER catches lookalikes after squash', () => {
  for (const n of ['Kinn\u200bFit', 'Kinn Fit', 'K1nnFit', 'kiNNf1t', 'KLNN FIT']) assert.ok(IMPOSTER.test(squash(n)), n);
  for (const n of ['Kinnera', 'Asha', 'Fit Kinnu']) assert.ok(!IMPOSTER.test(squash(n)), n);
});
test('handle box: k1nnfit is reserved', () => { assert.equal(usernameProblem('k1nnfit_run'), 'That name is reserved.'); assert.equal(usernameProblem('asha_run'), ''); });
test('app badName uses squash; the bio is checked (source + run)', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  const line = h => app.slice(app.indexOf(h), app.indexOf('\n', app.indexOf(h)));
  const c = vm.createContext({ squash, IMPOSTER, okNameRules, hasBadWords: () => false });
  vm.runInContext(line('function badName(') + '\nthis.f=badName;', c);
  for (const n of ['Kinn\u200bFit Supp\u200bort', 'K1nnFit', 'Kinn Fit', '\u202Etroppus tiFnniK', 'Adm\u200bin']) assert.equal(c.f(n), true, n);
  for (const n of ['Asha', 'Ravi Kumar', 'Kinnera', 'Supporter']) assert.equal(c.f(n), false, n);
  assert.ok(app.includes("const bio=$('#pbio')?cleanBio($('#pbio').value):'';"));
  assert.ok(app.includes("if(!err&&bio&&badBio(bio)){$('#perr').textContent='Your bio can’t sound like KinnFit or its team.';return;}"));
});
