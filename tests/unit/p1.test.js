// Unit tests for the pure P1 helpers (sign-up checks, username rules, password strength, REST error mapping). No browser, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDob, pwStrength, validEmail, lockUnderage, underageLocked, mmss, TERMS_CHANGES } from '../../src/ui4/auth.js';
import { usernameProblem, checkBody, slug, stepsFor } from '../../src/ui4/setup.js';
import { updatePasswordREST, mapIdentityError } from '../../src/ui4/identity.js';

const iso = (d) => d.toISOString().slice(0, 10);
const parts = (d) => ({ d: String(d.getUTCDate()), m: String(d.getUTCMonth() + 1), y: String(d.getUTCFullYear()) });

test('checkDob: 18 today passes, 18 tomorrow is a minor (full-date compare)', () => {
  const ref = '2026-11-30';
  assert.equal(checkDob('30', '11', '2008', ref).ok, true);
  assert.equal(checkDob('1', '12', '2008', ref).minor, true);
  assert.equal(checkDob('14', '3', '1995', ref).ok, true);
});
test('checkDob: refuses impossible, partial and non-numeric dates', () => {
  assert.ok(checkDob('31', '2', '1995').err);
  assert.ok(checkDob('', '2', '1995').err);
  assert.ok(checkDob('ab', '2', '1995').err);
  assert.ok(checkDob('1', '1', '1850').err);
  assert.ok(checkDob('1', '1', '1900', '2026-11-30').err, 'over 100 is refused');
});
test('under-18 lock lasts 24 hours and clears itself', () => {
  const mem = {}; const ls = { get: (k) => mem[k] ?? null, set: (k, v) => { mem[k] = v; }, del: (k) => { delete mem[k]; } };
  assert.equal(underageLocked(ls), false);
  lockUnderage(ls); assert.equal(underageLocked(ls), true);
  mem['kinn-u18-until'] = String(Date.now() - 1); assert.equal(underageLocked(ls), false);
  assert.equal(mem['kinn-u18-until'], undefined);
});
test('pwStrength: needs 8 characters; long phrases are strong', () => {
  assert.equal(pwStrength('abc').level, 0);
  assert.equal(pwStrength('').level, 0);
  assert.match(pwStrength('password').label, /Easy to guess/);
  assert.equal(pwStrength('abcdefgh').level, 1);
  assert.equal(pwStrength('correct horse battery').level, 3);
});
test('validEmail and mmss', () => {
  assert.equal(validEmail('asha@example.com'), true);
  assert.equal(validEmail('asha@example'), false);
  assert.equal(validEmail('a b@example.com'), false);
  assert.equal(mmss(60), '1:00'); assert.equal(mmss(42), '0:42');
});
test('usernameProblem mirrors the rules: length, characters, reserved names', () => {
  assert.equal(usernameProblem('asha_runs'), '');
  assert.match(usernameProblem('ab'), /3/);
  assert.match(usernameProblem('a'.repeat(21)), /20/);
  assert.match(usernameProblem('Asha!'), /lowercase/);
  for (const n of ['admin', 'support', 'kinnfit_help', 'theofficial', 'moderator1']) assert.match(usernameProblem(n), /reserved/, n);
  assert.equal(slug('Asha K!'), 'ashak');
});
const bmiOf = (w, h) => w / ((h / 100) ** 2), minKg = (h) => Math.ceil(18.5 * (h / 100) ** 2 * 10) / 10;
test('checkBody: nothing is defaulted; ranges and goal safety are enforced', () => {
  assert.deepEqual(Object.keys(checkBody({ goal: 'keep', sex: '', h: '', w: '', act: '', tw: '' }, bmiOf, minKg)).sort(), ['act', 'h', 'sex', 'w']);
  assert.ok(checkBody({ goal: 'keep', sex: 'x', h: '119', w: '60', act: '1' }, bmiOf, minKg).h);
  assert.ok(checkBody({ goal: 'keep', sex: 'x', h: '170', w: '301', act: '1' }, bmiOf, minKg).w);
  assert.deepEqual(checkBody({ goal: 'keep', sex: 'x', h: '170', w: '70', act: '2' }, bmiOf, minKg), {});
  assert.ok(checkBody({ goal: 'lose', sex: 'f', h: '170', w: '50', act: '1' }, bmiOf, minKg).goal, 'underweight cannot lose fat');
  assert.ok(checkBody({ goal: 'lose', sex: 'f', h: '170', w: '80', act: '1', tw: '85' }, bmiOf, minKg).tw);
});
test('stepsFor drops the install step when already on the home screen', () => {
  assert.equal(stepsFor(false).length, 7); assert.equal(stepsFor(true).length, 6);
});
test('mapIdentityError maps Identity Toolkit messages to auth codes', () => {
  assert.equal(mapIdentityError('WEAK_PASSWORD : Password should be at least 6 characters'), 'auth/weak-password');
  assert.equal(mapIdentityError('CREDENTIAL_TOO_OLD_LOGIN_AGAIN'), 'auth/requires-recent-login');
  assert.equal(mapIdentityError('TOO_MANY_ATTEMPTS_TRY_LATER'), 'auth/too-many-requests');
  assert.equal(mapIdentityError('SOMETHING_NEW'), 'auth/internal-error');
});
test('updatePasswordREST sends the id token and password, and turns failures into codes', async () => {
  let seen;
  const okFetch = async (url, init) => { seen = { url, body: JSON.parse(init.body) }; return { ok: true, json: async () => ({ idToken: 'n' }) }; };
  await updatePasswordREST('KEY', 'tok', 'new password', okFetch);
  assert.match(seen.url, /^https:\/\/identitytoolkit\.googleapis\.com\/v1\/accounts:update\?key=KEY$/);
  assert.deepEqual(seen.body, { idToken: 'tok', password: 'new password', returnSecureToken: true });
  const bad = async () => ({ ok: false, json: async () => ({ error: { message: 'WEAK_PASSWORD' } }) });
  await assert.rejects(updatePasswordREST('K', 't', 'x', bad), { code: 'auth/weak-password' });
  const down = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(updatePasswordREST('K', 't', 'x', down), { code: 'auth/network-request-failed' });
});

test('v4.1.0: the updated-terms screen lists the new uses of data (clubs, Discover, levels, monthly report)', () => {
  const t = TERMS_CHANGES.join(' ');
  for (const w of ['club', 'Discover', 'XP', 'monthly report']) assert.ok(t.includes(w), 'mentions ' + w);
  assert.ok(TERMS_CHANGES.length <= 4, 'kept short');
});
