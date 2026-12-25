// D-12 (app parts): the new rule ties usernames/{id} to users/{me}.username in the SAME batch, so the @handle claim and the
// users doc write go together (first claim, auto-claim and change). Stats never send future days. The auto-ban toast says
// the sign-in still works until the owner disables the account in the Firebase console.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(head) {
  const i = app.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = app.indexOf('{', i + head.length - 1), d = 0;
  for (; j < app.length; j++) { if (app[j] === '{') d++; else if (app[j] === '}' && --d === 0) break; }
  return app.slice(i, j + 1);
}
const mk = () => {
  const log = [];
  const c = { log, U: { uid: 'me' }, S: {}, lastPub: 'x', schedulePublish() {}, usernameProblem: () => '', myName: () => 'Asha',
    fb: { get: async () => null, now: () => 'NOW', del: async p => { log.push('del ' + p); }, set: async p => { log.push('set ' + p); }, batch: async ops => { log.push('batch ' + ops.map(o => o.path).join(' + ')); } } };
  vm.createContext(c); vm.runInContext([lift('function slugName('), lift('function okUsername('), lift('function nameOps('), lift('async function claimUsername('), lift('async function claimFirstUsername('), lift('async function changeUsername('), 'this.a=claimUsername;this.f=claimFirstUsername;this.c=changeUsername;'].join('\n'), c);
  return c;
};
test('first claim, auto-claim and change write usernames + users in one batch', async () => {
  let c = mk(); assert.equal((await c.f('asha_run')).ok, true); assert.deepEqual(c.log, ['batch usernames/asha_run + users/me']);
  c = mk(); assert.equal(await c.a(), 'asha'); assert.deepEqual(c.log, ['batch usernames/asha + users/me']);
  c = mk(); c.S.username = 'old_one'; c.S.usernameChangedAt = 0; assert.equal((await c.c('new_one')).ok, true); assert.equal(c.log[0], 'batch usernames/new_one + users/me');
});
test('saveStats drops future days; auto-ban toast names the console step (source)', () => {
  assert.ok(lift('function saveStats(').includes('.filter(d=>d<=today())'));
  const o = readFileSync(new URL('../../src/ui4/p7o.js', import.meta.url), 'utf8');
  assert.ok(o.includes('That was their 2nd strike: the account is marked banned. To stop them signing in, disable the account in the Firebase console (Authentication → Users).'));
});
