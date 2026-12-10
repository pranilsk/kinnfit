// R10-06: "Keep screen on" behaviour, run for real against a stubbed navigator.wakeLock and document (was a source check).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const SRC = readFileSync(new URL('../../src/ui4/p3r.js', import.meta.url), 'utf8');
const from = (s) => { const a = SRC.indexOf(s); assert.ok(a >= 0, s); return a; };
const piece = SRC.slice(from('let wakeAsk = false;'), SRC.indexOf('\n', from("document.addEventListener('visibilitychange'")));

function setup() {
  const locks = [];
  const ctx = {
    run: { id: 'r1' }, r: { keepOn: true }, wake: null, active: () => true, hidden: false, onVis: null,
    navigator: { wakeLock: { request: () => { const l = { released: false, ls: [], addEventListener(t, f) { this.ls.push(f); }, release() { this.released = true; this.ls.forEach((f) => f()); return Promise.resolve(); } }; locks.push(l); ctx.asks++; return Promise.resolve(l); } } },
    asks: 0,
  };
  ctx.document = { get hidden() { return ctx.hidden; }, addEventListener: (t, f) => { if (t === 'visibilitychange') ctx.onVis = f; } };
  vm.runInNewContext(piece + '\nthis.requestWake = requestWake; this.releaseWake = releaseWake; this.getWake = () => wake; this.setRun = (v) => { run = v; };', Object.assign(ctx, {}));
  return { ctx, locks };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('R10-06: the screen lock is asked for once at a time and kept', async () => {
  const { ctx } = setup();
  ctx.requestWake(); ctx.requestWake();
  await tick();
  assert.equal(ctx.asks, 1, 'a second ask while one is pending does nothing');
  assert.ok(ctx.getWake());
});
test('R10-06: when the browser drops the lock (app hidden), coming back asks again', async () => {
  const { ctx, locks } = setup();
  ctx.requestWake(); await tick();
  locks[0].release(); assert.equal(ctx.getWake(), null, 'a released lock is forgotten');
  ctx.hidden = true; ctx.onVis(); assert.equal(ctx.asks, 1, 'not while hidden');
  ctx.hidden = false; ctx.onVis(); await tick();
  assert.equal(ctx.asks, 2); assert.ok(ctx.getWake() && !ctx.getWake().released);
});
test('R10-06: a lock that arrives after the run stopped is let go at once; Keep screen on off asks for nothing', async () => {
  const { ctx, locks } = setup();
  ctx.requestWake(); ctx.setRun(null); await tick();
  assert.equal(locks[0].released, true); assert.equal(ctx.getWake(), null);
  const b = setup(); b.ctx.r.keepOn = false; b.ctx.onVis(); await tick();
  assert.equal(b.ctx.asks, 0);
});
