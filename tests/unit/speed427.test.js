// v4.2.7: taps no longer freeze on phones, Log food opens search with the keyboard, height in feet and inches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addDays } from '../../src/ui4/core/format.js';
import { ftInToCm, cmToFtIn, heightField, wireHeight } from '../../src/ui4/core/height.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');

test('P1: a redraw lists active days once instead of scanning every log for each of 180 days', () => {
  const a = src('app.js');
  assert.ok(a.includes('function render(){ inRender++; actIdx=null; try{ renderNow(); } finally { inRender--; actIdx=null; } }'));
  assert.ok(a.includes('(inRender?actDays().has(k):(S.sessions.some(s=>s.date===k&&s.sets.length)||S.acts.some(a=>a.date===k)))'), 'outside a redraw it reads the logs directly');
  assert.ok(a.includes('function actDays(){if(!actIdx){actIdx=new Set();S.sessions.forEach(s=>{if(s.sets.length)actIdx.add(s.date);});S.acts.forEach(a=>actIdx.add(a.date));}return actIdx;}'));
});
test('P1: saves made while drawing wait until the redraw is over (no redraw inside a redraw)', () => {
  assert.ok(src('app.js').includes("setTimeout(()=>saveUser({flags:{c:{['best_'+k]:v}}}),0);"));
  // Speed 2.2 went further: myXp (drawing) never saves; syncXp runs after the redraw and saves a new best.
  const p6 = src('ui4/p6.js'), xp = p6.slice(p6.indexOf('function myXp('), p6.indexOf('export function syncXp('));
  assert.ok(!xp.includes('saveUser'), 'drawing XP does not save');
  assert.ok(p6.includes('if (best > st0.best) { st0.best = best; A().saveUser({ xp: { best, seen: st0.seen } }); }'));
  assert.ok(src('app.js').includes('afterT=setTimeout(afterDraw,0);'));
});
test('P1: remembered dates give the same answers, across months, years and leap days', () => {
  const plain = (k, n) => { const [y, m, d] = k.split('-').map(Number), x = new Date(y, m - 1, d + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  for (const k of ['2026-12-05', '2026-01-01', '2024-02-28', '2024-03-01', '2025-12-31']) for (const n of [-400, -180, -31, -1, 0, 1, 29, 366]) {
    assert.equal(addDays(k, n), plain(k, n), k + ' ' + n);
    assert.equal(addDays(k, n), plain(k, n), 'second (remembered) answer ' + k + ' ' + n);
  }
});

test('F1: search focuses straight away on phones too (v5.0.2 owner: Create > Food opens the Food day first)', () => {
  const p3 = src('ui4/p3.js'), f = src('ui4/p3f.js');
  assert.ok(p3.includes("case 'food': closeOthers('f'); F.open('diary'); return;"));
  assert.ok(f.includes("if (area === 'search') focusSearch();"));
  assert.ok(f.includes("case 'find': f.slot = d.slot; f.page = 'search'; f.q = ''; f.tab = 'all'; draw(); focusSearch(); return;"));
  assert.ok(!f.includes("'ontouchstart' in window"), 'no longer skipped on touch phones');
  assert.ok(!/focusSearch[^\n]*setTimeout/.test(f), 'no timer: iPhone opens the keyboard only inside the tap');
});
test('F2: All shows a hint instead of a list until you type', () => {
  const f = src('ui4/p3f.js');
  assert.ok(f.includes("if (f.tab === 'all' && !q) return `<p class=\"k-help k3-typehint\">Type a food, for example roti, dal or idli.</p>"));
  const body = f.slice(f.indexOf('function resultsHTML'));
  assert.ok(body.indexOf("if (f.tab === 'all' && !q)") < body.indexOf('L.searchFoods('), 'nothing is searched before you type');
});

test('H1: feet and inches to centimetres and back', () => {
  assert.equal(ftInToCm(5, 9), 175);
  assert.equal(ftInToCm('5', '7'), 170);
  assert.equal(ftInToCm('6', ''), 183);
  assert.equal(ftInToCm('', ''), '');
  assert.deepEqual(cmToFtIn(175), { ft: 5, in: 9 });
  assert.deepEqual(cmToFtIn(165), { ft: 5, in: 5 });
  assert.deepEqual(cmToFtIn(182.5), { ft: 6, in: 0 }, '11.9 inches rounds up to the next foot');
  assert.deepEqual(cmToFtIn(''), { ft: '', in: '' });
  assert.equal(ftInToCm(5, 14), '', '14 inches is a typo, not 6 ft 2 in: left empty so the form asks again');
  assert.equal(ftInToCm(5, 12), '');
  assert.equal(ftInToCm(5, -3), '');
  assert.equal(ftInToCm(-5, 2), '');
  assert.equal(ftInToCm(5, 11), 180);
  assert.equal(ftInToCm(4, 0), 122, 'the lowest height the error message names is accepted (120 cm and up)');
  for (let cm = 120; cm <= 230; cm++) { const v = cmToFtIn(cm); assert.ok(Math.abs(ftInToCm(v.ft, v.in) - cm) <= 2, cm + ' round trip'); }
});
const store = v => ({ getItem: () => v, setItem: () => {} });
test('H2: the field shows feet and inches by default, cm if chosen before, and keeps the cm box for saving', () => {
  const h = heightField({ id: 'sb-h', value: 175, k4in: 'set.h', ls: store(null) });
  assert.match(h, /<div class="k-hcm" hidden><label class="k-sr" for="sb-h">Height in centimetres<\/label><input class="k-input" id="sb-h"[^>]*value="175"[^>]*data-k4in="set.h"/);
  assert.match(h, /<div class="k-hft"><label class="k-hpart"><input class="k-input" id="sb-h-ft" data-hft="sb-h"[^>]*value="5"/);
  assert.match(h, /id="sb-h-in" data-hft="sb-h"[^>]*value="9"/);
  assert.match(h, /data-hunit="ft" data-for="sb-h" aria-pressed="true"/);
  const c = heightField({ id: 'ph', value: 170, inputCls: 'input', ls: store('cm') });
  assert.match(c, /<div class="k-hcm"><label class="k-sr" for="ph">/);
  assert.match(c, /<div class="k-hft" hidden>/);
  assert.match(c, /data-hunit="cm" data-for="ph" aria-pressed="true"/);
  assert.ok(src('ui4/setup.js').includes("heightField({id:'sb-h',value:s.h,k4in:'set.h',"));
  assert.ok(src('app.js').includes("heightField({id:'ph',value:p.height,inputCls:'input',labelCls:'label'})"));
  assert.match(src('style.css'), /\.k-hft\[hidden\],\.k-hcm\[hidden\]\{display:none\}/);
});
test('H3 (behaviour): typing feet and inches fills the cm box and tells the form', () => {
  const on = {}, els = {}, fired = [];
  const el = (id, value) => (els[id] = { id, value, dataset: {}, removeAttribute: () => {}, dispatchEvent: e => fired.push([id, e.type]) });
  globalThis.Event = globalThis.Event || class { constructor(t) { this.type = t; } };
  el('ph', '165'); el('ph-ft', '5'); el('ph-in', '5');
  const doc = { addEventListener: (t, f) => { on[t] = f; }, getElementById: id => els[id] || null, querySelector: () => null };
  wireHeight(doc, null);
  els['ph-ft'].value = '6'; els['ph-in'].value = '1';
  on.input({ target: { dataset: { hft: 'ph' } } });
  assert.equal(els.ph.value, '185');
  assert.deepEqual(fired, [['ph', 'input']]);
  on.input({ target: { dataset: {} } });
  assert.equal(fired.length, 1, 'other fields are left alone');
});

test('H4 (behaviour): the unit switch shows cm or feet and inches, fills them from the cm box and remembers the choice', () => {
  const on = {}, els = {}, saved = [];
  const mk = (id, value) => (els[id] = { id, value, dataset: {}, focus: () => { els._focus = id; } });
  mk('ph', '180'); mk('ph-ft', ''); mk('ph-in', '');
  const cmBox = { hidden: true }, ftBox = { hidden: false };
  const btn = u => ({ dataset: { hunit: u }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, classList: { toggle() {} } });
  const bft = btn('ft'), bcm = btn('cm');
  const wrap = { querySelector: s => s === '.k-hcm' ? cmBox : ftBox, querySelectorAll: () => [bft, bcm] };
  const doc = { addEventListener: (t, f) => { on[t] = f; }, getElementById: id => els[id] || null, querySelector: s => s === '[data-hwrap="ph"]' ? wrap : null };
  wireHeight(doc, { setItem: (k, v) => saved.push([k, v]) });
  const click = u => on.click({ target: { closest: () => ({ dataset: { hunit: u, for: 'ph' } }) } });
  click('cm');
  assert.deepEqual([cmBox.hidden, ftBox.hidden, bcm.attrs['aria-pressed'], els._focus], [false, true, 'true', 'ph']);
  click('ft');
  assert.deepEqual([els['ph-ft'].value, els['ph-in'].value], [5, 11], '180 cm shows as 5 ft 11 in');
  assert.deepEqual([cmBox.hidden, ftBox.hidden, els._focus], [true, false, 'ph-ft']);
  assert.deepEqual(saved, [['kinn-hunit', 'cm'], ['kinn-hunit', 'ft']]);
});
test('P2 (behaviour): the redraw wrapper always resets, even when drawing fails', () => {
  const a = src('app.js'), i = a.indexOf('let inRender=0, actIdx=null;'), r = a.indexOf('function render(){ inRender++;');
  const line = at => a.slice(at, a.indexOf('\n', at)).replace(/\r$/, '');
  const run = new Function('renderNow', line(i) + '\n' + line(r) + '\nreturn { render, get: () => [inRender, actIdx] };');
  const ok = run(() => {}); ok.render(); assert.deepEqual(ok.get(), [0, null]);
  const bad = run(() => { throw new Error('draw failed'); });
  assert.throws(() => bad.render(), /draw failed/);
  assert.deepEqual(bad.get(), [0, null], 'not left thinking it is still drawing');
});
