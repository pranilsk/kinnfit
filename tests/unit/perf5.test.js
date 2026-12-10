// Speed programme phase 5: tab switches use the short caches; friends' public cards are re-read only after 5 minutes,
// at most 6 at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const block = (start) => { const a = SRC.indexOf(start); assert.ok(a >= 0, start); let d = 0, i = SRC.indexOf('{', a); for (; i < SRC.length; i++) { if (SRC[i] === '{') d++; else if (SRC[i] === '}' && !--d) break; } return SRC.slice(a, i + 1); };

test('5.1: entering Profile, Progress or Couple does not force a reload', () => {
  const b = block('function onTabEnter(){');
  assert.ok(b.includes("loadPartner(false)") && b.includes("loadMyEvents(false)"));
  assert.ok(!/load(MyEvents|Partner)\(true\)/.test(b));
});
async function run(friends, pubs, pubAt, now) {
  const reads = []; let live = 0, peak = 0;
  const ctx = {
    Date: { now: () => now }, Array, Set, Promise, Math,
    social: { pubsAt: 0, friends, reqOut: [], pubs }, renderSoon() {},
    fb: { get: async (p) => { live++; peak = Math.max(peak, live); reads.push(p); await new Promise((r) => setTimeout(r, 1)); live--; return { name: p }; } },
  };
  vm.runInNewContext([SRC.slice(SRC.indexOf('const pubAt={}, PUB_MS=300000;'), SRC.indexOf('\n', SRC.indexOf('const pubAt={}, PUB_MS=300000;'))), block('async function pool('), block('async function refreshPubs(')].join('\n') + '\nObject.assign(pubAt, seed); globalThis.go=refreshPubs;', Object.assign(ctx, { seed: pubAt }));
  await ctx.go(true);
  return { reads, peak };
}
test('5.3: a card read in the last 5 minutes is not read again; a new or old one is', async () => {
  const now = 10_000_000;
  const r = await run(['a', 'b', 'c'], { a: {}, b: {} }, { a: now - 60_000, b: now - 400_000 }, now);
  assert.deepEqual(r.reads.sort(), ['public/b', 'public/c']);
});
test('5.3: at most 6 cards are read at the same time', async () => {
  const ids = Array.from({ length: 20 }, (_, i) => 'f' + i);
  const r = await run(ids, {}, {}, 1);
  assert.equal(r.reads.length, 20); assert.ok(r.peak <= 6, 'peak ' + r.peak);
});
