// D-16: saves that said "done" when the server refused. saveUser now returns true/false; a refused break is not shown as
// started (the local flag goes back); a refused photo says so instead of "Photo updated."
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
const refuse = () => Promise.reject(Object.assign(new Error('denied'), { code: 'permission-denied' }));
function ctx(set) {
  const c = { U: { uid: 'me' }, deleting: false, S: { away: false }, fb: { set }, lastPub: 'x', publish() {}, pushStatusSoon() {}, setTimeout };
  vm.createContext(c); vm.runInContext(lift('function saveUser(') + '\n' + lift('async function setAway(') + '\nthis.save=saveUser;this.away=setAway;', c); return c;
}

test('saveUser: true when saved, false when refused', async () => {
  assert.equal(await ctx(() => Promise.resolve()).save({ a: 1 }), true);
  assert.equal(await ctx(refuse).save({ a: 1 }), false);
});
test('setAway: a refused break throws and the break is not shown as started', async () => {
  const c = ctx(refuse);
  await assert.rejects(c.away(true));
  assert.equal(c.S.away, false, 'state kept as it was');
  const ok = ctx(() => Promise.resolve()); await ok.away(true); assert.equal(ok.S.away, true);
});
test('photo save waits for the answer before saying "Photo updated." (source)', () => {
  const line = app.slice(app.indexOf("if(a==='avcropsave')"), app.indexOf('\n', app.indexOf("if(a==='avcropsave')")));
  assert.ok(line.includes("const ok=await saveUser({photo:data});"));
  assert.ok(line.includes('Couldn’t save your photo. Check your connection and try again.'));
});
