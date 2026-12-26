// D-03 gap (review of c73630f): the rules okName refuses more than the app checked, e.g. "K.i.n.n" (flattened to "kinn") and
// bidi marks or line breaks anywhere in a name. The save then failed on the server with no reason given. okNameRules (setup.js)
// mirrors okName exactly; badName uses it, and the name boxes say what is wrong with nameHint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as SETUP from '../../src/ui4/setup.js';

const rules = readFileSync(new URL('../../src/firestore.rules', import.meta.url), 'utf8');
const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const REFUSED = ['K.i.n.n', 'kinn', 'K I N N', 'k-i_n.n', 'Asha\u202E', '\u2066Asha', 'As\u202Aha', 'Ra\nvi', 'Ravi\t', 'Kinn Fit', 'K1nnFit', 'Kinn\u200bFit',
  'kinnteam', 'Kinn Team', 'Admin', 'the.official', 'x'.repeat(41), '', '. _-'];
const OK = ['Asha', 'Ravi Kumar', 'Kinnera', 'क्\u200Dष', 'Supporter', 'Kinnu', "O'Neil"];

test('okNameRules mirrors firestore.rules okName', () => {
  assert.equal(typeof SETUP.okNameRules, 'function');
  for (const n of REFUSED) assert.equal(SETUP.okNameRules(n), false, JSON.stringify(n));
  for (const n of OK) assert.equal(SETUP.okNameRules(n), true, n);
});

test('the mirror uses the same patterns as the rules text', () => {
  assert.ok(rules.includes("matches('^kinn$')") && rules.includes("'.*(k[i1l]nnf[i1l]t|kinnteam).*'"));
  assert.ok(rules.includes('\\\\x{202A}-\\\\x{202E}\\\\x{2066}-\\\\x{2069}'), 'bidi class in rules');
  const s = readFileSync(new URL('../../src/ui4/setup.js', import.meta.url), 'utf8');
  assert.ok(s.includes('k[i1l]nnf[i1l]t|kinnteam') && s.includes('\\u202A-\\u202E\\u2066-\\u2069'));
});

test('badName refuses what the rules refuse (run)', () => {
  const line = h => app.slice(app.indexOf(h), app.indexOf('\n', app.indexOf(h)));
  const c = vm.createContext({ squash: SETUP.squash, IMPOSTER: SETUP.IMPOSTER, okNameRules: SETUP.okNameRules, hasBadWords: () => false });
  vm.runInContext(line('function badName(') + '\nthis.f=badName;', c);
  for (const n of ['K.i.n.n', 'Asha\u202E', '\u2066Ravi', 'Ra\nvi']) assert.equal(c.f(n), true, JSON.stringify(n));
  for (const n of OK) assert.equal(c.f(n), false, n);
});

test('nameHint explains hidden characters and length; the name boxes use it', () => {
  assert.match(SETUP.nameHint('Asha\u202E'), /hidden/i);
  assert.match(SETUP.nameHint('Ra\nvi'), /line break|hidden/i);
  assert.match(SETUP.nameHint('x'.repeat(41)), /40/);
  assert.equal(SETUP.nameHint('Asha'), '');
  const p1 = readFileSync(new URL('../../src/ui4/p1.js', import.meta.url), 'utf8');
  const st = readFileSync(new URL('../../src/ui6/start.js', import.meta.url), 'utf8');
  assert.equal((p1.match(/SETUP\.nameHint\(/g) || []).length, 2, 'both p1 name checks');
  assert.ok(st.includes('nameHint(name)||'), 'signup name check');
  assert.ok(app.includes("badName(p.name)?(nameHint(p.name)||'Please use your own first name.')"), 'profile save');
});
