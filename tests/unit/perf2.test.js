// Speed programme phase 2: history scans run once per redraw (same answers), and drawing never writes to the database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const line = (start) => { const a = SRC.indexOf(start); assert.ok(a >= 0, start); return SRC.slice(a, SRC.indexOf('\n', a)); };

function setup() {
  const FOODS = [{ id: 'rice', kcal: 130, p: 2.7, c: 28, f: 0.3 }, { id: 'dal', kcal: 116, p: 9, c: 20, f: 0.4 }];
  const ctx = {
    FOODS, inRender: 0, rgen: 0, rcGen: -1, rc: null, finds: 0,
    S: { custom: [{ id: 'mine', kcal: 300, p: 10, c: 30, f: 10 }], food: { '2026-12-10': [{ food: 'rice', qty: 2 }, { food: 'mine', qty: 1 }], '2026-12-09': [{ food: 'dal', qty: 1 }] } },
  };
  // count how often the slow path (Array.find over the food list) runs
  const realFind = Array.prototype.find;
  ctx.countFinds = (arr) => new Proxy(arr, { get(t, k) { if (k === 'find') return (...a) => { ctx.finds++; return realFind.apply(t, a); }; return Reflect.get(t, k); } });
  ctx.FOODS = ctx.countFinds(FOODS);
  vm.runInNewContext([line('function rmemo(k,fn){'), line('function foodOf(id){'), line('function dayTotals(k){'), line('function dayTotalsNow(k){')].join('\n'), ctx);
  return ctx;
}

test('2.1: day totals are the same inside and outside a redraw', () => {
  const c = setup();
  const out = c.dayTotals('2026-12-10');
  c.inRender = 1; c.rgen = 1;
  const inside = c.dayTotals('2026-12-10');
  assert.deepEqual(inside, out);
  assert.equal(Math.round(out.kcal), 560);
  inside.kcal = 0; assert.equal(Math.round(c.dayTotals('2026-12-10').kcal), 560, 'a caller changing the result cannot spoil the cache');
});
test('2.1: within one redraw a day is totalled once, and the food list is not searched again', () => {
  const c = setup(); c.inRender = 1; c.rgen = 1;
  for (let i = 0; i < 50; i++) { c.dayTotals('2026-12-10'); c.dayTotals('2026-12-09'); }
  assert.equal(c.finds, 0, 'lookups use the map built once per redraw');
  c.rgen = 2; c.S.food['2026-12-10'].push({ food: 'dal', qty: 1 });
  assert.equal(Math.round(c.dayTotals('2026-12-10').kcal), 676, 'the next redraw sees the new entry');
});
test('2.1: outside a redraw nothing is cached (no stale numbers between redraws)', () => {
  const c = setup();
  c.dayTotals('2026-12-10'); c.S.food['2026-12-10'] = [];
  assert.equal(c.dayTotals('2026-12-10').kcal, 0);
});
test('2.1: the slow scans are wrapped and a redraw starts with empty caches', () => {
  for (const f of ["function exHistory(id){return rmemo('ex'+id,", "function weekMinutes(){return rmemo('wm',", "function lastWorkoutDay(){return rmemo('lwd',"]) assert.ok(SRC.includes(f), f);
  assert.ok(SRC.includes("function renderNow(){\r\n  rgen++;") || SRC.includes('function renderNow(){\n  rgen++;'));
});
test('2.2: no drawing function writes to the database', () => {
  const files = ['app.js', ...readdirSync(new URL('../../src/ui4/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => 'ui4/' + f)];
  const bad = [];
  for (const f of files) {
    const s = readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8'), re = /function\s+([A-Za-z0-9_]*(HTML|Card|Page|page|banners|Head)|myXp)\s*\(/g; let m;
    while ((m = re.exec(s))) {
      const i = s.indexOf('{', m.index); let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && !--d) break; }
      if (/saveUser\(|fb\.(set|update|batch|del)\(|publishEvent\(|postEvent\(/.test(s.slice(i, j))) bad.push(f + ' ' + m[1]);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(SRC.includes('function starterCheck(){') && SRC.includes('try{P6.syncXp();}'), 'the checks run after the redraw instead');
});

test('review blocker: inside a redraw, the partner column gets the partner\'s numbers, not yours', () => {
  const c = setup(); c.actIdx = null;
  vm.runInNewContext(line('function withData(D,fn){'), c);
  c.inRender = 1; c.rgen = 1;
  const mine = c.dayTotals('2026-12-10');
  const theirs = c.withData({ food: { '2026-12-10': [{ food: 'dal', qty: 1 }] }, custom: [] }, () => c.dayTotals('2026-12-10'));
  assert.equal(Math.round(mine.kcal), 560);
  assert.equal(Math.round(theirs.kcal), 116, 'partner total');
  assert.equal(Math.round(c.dayTotals('2026-12-10').kcal), 560, 'yours again after');
  assert.equal(c.inRender, 1, 'redraw state restored');
});
