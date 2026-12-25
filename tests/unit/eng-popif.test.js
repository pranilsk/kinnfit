// D-39: popIf(page, id) closes a page only while it is still on top (Back during Posting keeps the community page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { popIfTop as core } from '../../src/ui4/core/format.js';
import { popIf, push, st, top, closeAll } from '../../src/ui4/p4x.js';

test('core popIf: pops only the named page (and id)', () => {
  const stack = [{ p: 'kclub', id: 'c1' }, { p: 'kcpost', id: 'c1' }];
  const T = () => stack[stack.length - 1] || null, P = () => stack.pop();
  assert.equal(core(T, P, 'kcpost', 'c2'), false); assert.equal(stack.length, 2);
  assert.equal(core(T, P, 'kcset', 'c1'), false); assert.equal(stack.length, 2);
  assert.equal(core(T, P, 'kcpost', 'c1'), true); assert.equal(stack.length, 1);
  assert.equal(core(T, P, 'kcpost', 'c1'), false, 'second call: the community page stays');
  assert.equal(stack.length, 1);
  assert.equal(core(T, P, 'kclub'), true, 'no id given: page name only');
  assert.equal(core(T, P, 'kclub'), false, 'empty stack');
});
test('p4x popIf: Back during Posting leaves the community page', () => {
  st.stack.length = 0; st.stack.push({ p: 'kclub', id: 'c1' }, { p: 'kcpost', id: 'c1' });
  st.stack.pop(); // the person pressed Back while the post was saving
  assert.equal(popIf('kcpost', 'c1'), false);
  assert.equal(top().p, 'kclub');
  st.stack.length = 0;
});
test('the post-await pops use popIf (source)', () => {
  const r = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
  const c = r('ui4/p8c.js');
  assert.match(c, /ks\.pf = null; popIf\('kcpost', c\.id\)/);
  assert.match(c, /Object\.assign\(c, d\); ks\.sf = null; popIf\('kcset', c\.id\)/);
  assert.match(r('ui6/chal.js'), /form = null; popIf\(/);
  assert.match(r('ui4/p8.js'), /Community deleted\.'\); popIf\('kclub', c\.id\)/);
});
