// v6.2.2 (24 Dec 2026): the recheck of every 6.2.0 and 6.2.1 fix (docs/test-reports/2026-12-24-recheck.md).
// Each test failed before its fix. Rules parts are in tests/rules/core.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, to); return s.slice(i, j); };

// SP-F3 was only half fixed: the Remove screen takes the friend off the list before the save, so removeFriend never threw.
test('SP-F3 (recheck): a remove that could not be saved throws even though the friend was already hidden from the list', async () => {
  const code = lift(read('app.js'), 'async function removeFriend(uid){', '\n// ---------------- account');
  const run = async (err) => {
    const ctx = { U: { uid: 'me' }, pairId: (a, b) => [a, b].sort().join('_'), social: { friends: [], partner: null }, // already hidden, as ui4/p4.js does
      P2: { onUnfriend: () => {} }, render: () => {}, fb: { del: p => p.startsWith('friends/') ? Promise.reject(err) : Promise.resolve() } };
    vm.runInNewContext(code + '\nthis.rm = removeFriend;', ctx);
    return ctx.rm('ann');
  };
  await assert.rejects(run(Object.assign(new Error('unavailable'), { code: 'unavailable' })));      // a real failure: "Couldn't remove", friend back
  await run(Object.assign(new Error('denied'), { code: 'permission-denied' }));                      // already gone (they removed you): no error
});

// SP-P4 was only half fixed: runs saved before 6.2.0 drew their History outline from the untrimmed route.
test('SP-P4 (recheck): older runs draw their History outline from the trimmed route when "Hide start and end" was on', async () => {
  const s = read('ui4/p3r.js');
  const code = lift(s, 'const OUT_KEY = ', '\nexport function historyRowHTML');
  const store = {}, full = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], trimmed = [[2, 2], [3, 3], [4, 4]];
  const ctx = { uk: k => k + '-me', lsGet: k => store[k] || null, lsSet: (k, v) => { store[k] = v; }, lsDel: k => { delete store[k]; }, online: () => true, r: null, draw: () => {},
    U: () => ({ uid: 'me' }), A: () => ({ fb: { get: async () => ({ path: full, spath: trimmed }) } }),
    L: { unflatRoute: a => a, outline: p => p, flatRoute: p => p, routePath: () => '' } };
  store['kinn-rto-me'] = JSON.stringify({ r1: full }); // an outline kept by 6.2.0/6.2.1 from the untrimmed route
  vm.runInNewContext(code.replace('export const outlineSVG', 'const outlineSVG') + '\nthis.go = fetchOutlines; this.of = outlineOf;', ctx);
  assert.equal(ctx.of({ id: 'r1' }), null, 'the old untrimmed copy is not used');
  await ctx.go([{ id: 'r1', dist: 3000 }]);
  assert.deepEqual(ctx.of({ id: 'r1' }), trimmed);
  assert.equal(store['kinn-rto-me'], undefined, 'the old copy is removed from the phone');
});

test('SP-G8 (recheck): the interval timer\'s Custom keeps the numbers you typed', () => {
  const c = lift(read('ui4/p3w.js'), "case 'w.ivpreset':", 'return; }');
  const els = { k3iw: { value: '45' }, k3ir: { value: '20' }, k3in: { value: '6' } };
  const ctx = { b: { dataset: { p: 'custom' } }, g: { sheet: { type: 'interval', v: { work: 30, rest: 15, rounds: 8 } } }, draw: () => {}, L: { presetValues: () => null },
    document: { getElementById: id => els[id] ? Object.assign({ focus() {} }, els[id]) : null } };
  vm.runInNewContext('(function(){ switch (1) { case 1: { ' + c.replace("case 'w.ivpreset':", '') + ' } } } })()', ctx);
  assert.deepEqual({ ...ctx.g.sheet.v }, { work: '45', rest: '20', rounds: '6' });
});

test('SP-X3 (recheck): a group name that sounds like KinnFit is explained on screen (the rules refuse it)', () => {
  const s = read('ui4/p4m.js');
  assert.match(lift(s, 'REG.submits.mkgroup = async () => {', '\n};'), /A\(\)\.badName\(name\) \? 'Pick another name\./);
  assert.match(lift(s, 'REG.clicks.renamego = async b => {', '\n'), /n !== c\.name && A\(\)\.badName\(n\)/);
});

// SP-T5 was only half fixed: the open sheet (amount, weight, past workout) is redrawn too and lost what you typed.
test('SP-T5 (recheck): a connection change also keeps what you typed in an open sheet', () => {
  const code = lift(read('ui4/p3.js'), 'export function keepTyped(draw) {', '\nexport function onNet').replace('export function', 'function');
  const page = { id: 'q', type: 'search', value: 'dal' }, sheetIn = { id: 'k3amt', type: 'number', value: '150' };
  let asked = '';
  const document = { activeElement: null, querySelectorAll: sel => { asked = sel; return [page].concat(sel.includes('#k3sheet') ? [sheetIn] : []); }, getElementById: id => ({ q: page, k3amt: sheetIn })[id] };
  const ctx = { document }; vm.runInNewContext(code + '\nthis.keep = keepTyped;', ctx);
  ctx.keep(() => { page.value = ''; sheetIn.value = ''; });
  assert.equal(page.value, 'dal'); assert.equal(sheetIn.value, '150', 'the sheet field is put back'); assert.match(asked, /#k3sheet input\[id\]/);
});

// SP-E4 was only partly fixed: seen live on the local copy, the sheet's own "Cancel" (and x, Post) still showed, dimmed, under "Posting…".
test('SP-E4 (recheck): while posting, nothing of the sheet but the overlay shows (one Cancel)', () => {
  const css = read('style.css');
  assert.match(css, /\.sheet:has\(> \.kf-posting\) > :not\(\.kf-posting\)\{visibility:hidden\}/);
  assert.match(read('app.js'), /<\/form>\$\{postingHTML\(s\)\}`;/, 'the overlay is a direct part of the sheet');
});
