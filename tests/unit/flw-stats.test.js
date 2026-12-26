// D-38: the owner dashboard read every stats document at once (one read per member, every visit). Now 200 at a time, by id,
// with "Load 200 more"; the numbers say how many members they cover.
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
test('stats are read with a limit, and Load more continues after the last id', async () => {
  const all = Array.from({ length: 450 }, (_, i) => ({ id: 'u' + String(i).padStart(4, '0') }));
  const calls = [];
  const fb = { list: async (p, o) => { calls.push([p, o]); if (p !== 'stats') return []; let l = all; if (o.idFrom) l = l.filter(r => r.id >= o.idFrom); return l.slice(0, o.limit); } };
  const c = { fb, social: {}, render() {}, P7: { readQueue: async () => [] }, Date };
  vm.createContext(c); vm.runInContext(lift('async function loadAdmin(') + '\n' + lift('async function moreAdminStats(') + '\nthis.load=loadAdmin;this.more=moreAdminStats;', c);
  await c.load();
  const sc = calls.find(x => x[0] === 'stats');
  assert.equal(sc[1].limit, 200);
  assert.equal(c.social.admin.st.length, 200); assert.equal(c.social.admin.stMore, true);
  await c.more(); assert.equal(c.social.admin.st.length, 400);
  await c.more(); assert.equal(c.social.admin.st.length, 450); assert.equal(c.social.admin.stMore, false);
  assert.equal(new Set(c.social.admin.st.map(r => r.id)).size, 450, 'no member twice');
});
test('the button is drawn and wired (source)', () => {
  assert.ok(app.includes("a==='adminstatsmore'"));
  assert.ok(lift('function vAdmin(').includes('data-act="adminstatsmore"'));
});
