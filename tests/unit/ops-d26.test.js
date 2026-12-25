// D-26 (swarm 2026-12-25, fix-ops): a failed Discover read waits (30 s, then 2 min) before it is tried again, instead of reading again on every redraw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/ui4/p2.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, from); return src.slice(i, src.indexOf(to, i)); };
const code = lift('async function loadDiscover(', 'const suggKey=') ;
const cardCode = lift('const readCard=', '\n');

function world() {
  const w = { reads: 0, clock: 1e12, fail: true, redraws: 0 };
  const ctx = { DST: { list: [], loading: false, loaded: false, err: false, at: 0, cards: {}, cardAt: {}, denied: new Set() }, DISC_MS: 600000, CARD_MS: 3600000, DS: { LIMIT: 40 },
    online: () => true, fromKept: async () => {}, checkAuthors() {}, keepDisc() {}, isDenied: () => false,
    A: { fb: { list: async () => { w.reads++; if (w.fail) throw new Error('quota'); return [{ id: 'x' }]; }, get: async () => { w.reads++; throw new Error('flaky'); } }, renderSoon: () => { w.redraws++; } },
    Date: { now: () => w.clock } };
  vm.runInNewContext(code + '\n' + cardCode + '\nthis.loadDiscover = loadDiscover; this.readCard = readCard;', ctx);
  return { w, ctx };
}
test('D-26: after a failed read, 5 redraws make 1 read in total', async () => {
  const { w, ctx } = world();
  for (let i = 0; i < 5; i++) await ctx.loadDiscover(false);
  assert.equal(w.reads, 1);
});
test('D-26: it tries again after 30 s, then waits 2 minutes, and the Retry button (force) always reads', async () => {
  const { w, ctx } = world();
  await ctx.loadDiscover(false); assert.equal(w.reads, 1);
  w.clock += 29e3; await ctx.loadDiscover(false); assert.equal(w.reads, 1, 'still waiting at 29 s');
  w.clock += 2e3; await ctx.loadDiscover(false); assert.equal(w.reads, 2, 'second try after 30 s (it fails again)');
  w.clock += 100e3; await ctx.loadDiscover(false); assert.equal(w.reads, 2, 'now waits 2 minutes');
  w.clock += 21e3; await ctx.loadDiscover(false); assert.equal(w.reads, 3);
  await ctx.loadDiscover(true); assert.equal(w.reads, 4, 'Retry reads at once');
});
test('D-26: a good read clears the wait', async () => {
  const { w, ctx } = world();
  await ctx.loadDiscover(false); w.fail = false; w.clock += 31e3; await ctx.loadDiscover(false);
  assert.equal(ctx.DST.loaded, true); assert.equal(ctx.DST.err, false);
  w.fail = true; w.clock += 11 * 60e3; await ctx.loadDiscover(false); assert.equal(w.reads, 3); w.clock += 31e3; await ctx.loadDiscover(false); assert.equal(w.reads, 4, 'back to a 30 s first wait');
});
test('D-26: a person card that fails to read (not refused) is skipped for 30 s, then tried again', async () => {
  const { w, ctx } = world();
  const due = () => !(ctx.DST.cardAt.u1 > w.clock - ctx.CARD_MS);   // the same test checkAuthors and suggestions() use
  ctx.DST.cardAt.u1 = w.clock; await ctx.readCard('u1');
  assert.equal(due(), false, 'skipped right after the failure');
  w.clock += 31e3; assert.equal(due(), true, 'due again after 30 s');
});
