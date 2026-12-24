// v6.2.1 (24 Dec 2026): owner's "fix remaining bugs" from the second test pass (SP- items in bugs/BUGS.md).
// Each test failed before its fix. Rules parts are in tests/rules/core.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, to); return s.slice(i, j); };

test('SP-T4: editing, deleting or bringing back your own dish is one save (a closed app cannot lose it)', () => {
  const s = read('ui4/p3f.js');
  assert.doesNotMatch(s, /saveUser\(\{ custom: A\(\)\.fb\.arrDel\([^)]*\) \}\)\.then/);
  const del = lift(s, 'function deleteDish(id) {', '\n}');
  const saves = [];
  const S = { custom: [{ id: 'c1', name: 'Dal' }] };
  const ctx = { S: () => S, PG: { patch: () => {} }, resultsHTML: () => '', f: null,
    A: () => ({ saveUser: o => { saves.push(o); return Promise.resolve(); }, fb: { arrDel: () => 'DEL', arrAdd: () => 'ADD' }, toastAction: (m, l, fn) => { ctx.undo = fn; } }) };
  vm.runInNewContext(del + '\n}\nthis.go = deleteDish;', ctx);
  ctx.go('c1'); assert.equal(saves.length, 1); assert.equal(saves[0].custom[0].hidden, true);
  ctx.undo(); assert.equal(saves.length, 2); assert.equal(saves[1].custom[0].hidden, undefined);
});
test('SP-C4: leaving a community without internet stops before anything of yours is deleted', () => {
  const s = lift(read('ui4/p8.js'), 'REG.clicks.kcleave = async b => {', '\n};');
  const first = s.indexOf("if (!online()) { toast('Needs internet.'); return; }"), wipe = s.indexOf('if (wipe) await deleteMyStuff');
  assert.ok(first > 0 && first < wipe); assert.ok(s.lastIndexOf('if (!online())', wipe) > first, 'checked again right before deleting');
});
test('SP-S3: "Camera is off" stays when you switch Post and Story (no dead shutter)', () => {
  const s = read('ui4/storycam.js');
  assert.match(lift(s, 'function paint(err) {', '\n}'), /st\.err = err;/);
  assert.match(lift(s, 'function setMode(m) {', '\n}'), /if \(st\.err\) \{ paint\(st\.err\); return; \}/);
});
test('SP-S4: picking from the gallery turns the camera off now, not 60 s later', () => {
  assert.match(read('ui4/storycam.js'), /function gallery\(\) \{ const o = st\.o, m = st\.mode; o\.pick\(f => \{ closeCam\(false\);/);
});

// ---------------- Batch B: live audit (focus, tap targets, words) ----------------
test('SP-E5: a sheet that replaces another (the story, then "Viewed by") gets the focus; the story buttons are 44 px', () => {
  const app = read('app.js'), rl = lift(app, 'function renderLayer(){', '\n}\n');
  assert.match(rl, /const swapped=had&&!!html&&!!key&&!!lastLayer&&key!==lastLayer;/);
  assert.match(rl, /if\(sh&&\(!had\|\|swapped\)\)\{if\(!had\)layerOpener=document\.activeElement;/);
  assert.ok(rl.indexOf('const swapped') < rl.indexOf("lastLayer=html?key:''"), 'compared before lastLayer changes');
  const css = read('style.css'); assert.match(css, /html:root:root \.k-sv-row \.k-btn--small\{min-height:44px!important\}/); assert.match(css, /\[data-k2="storydel"\]\{margin-left:auto\}/);
});
test('SP-E7: cheer, comment, "Share my week", "Edit goals", Mark read and the story + are at least 44 px (measured on the local copy)', () => {
  const css = read('style.css');
  assert.match(css, /html:root:root :is\(\.k-react,\.kf-cheer,\.kf-cmtpill,\.kx-text\)\{min-width:44px!important/);
  assert.match(css, /html:root:root \.kf-markread\{min-height:44px!important/);
  assert.match(css, /\.k-story-plus::after\{content:'';position:absolute;inset:-11px\}/);
});
test('SP-E2: after posting, focus goes to the new post (or the page), not lost', () => {
  const s = lift(read('app.js'), 'function landOn(t){', '\nfunction readWinForm');
  assert.match(s, /document\.querySelector\('\.k-feed article\.k-post'\)\)\|\|\$\('#app'\)/); assert.match(s, /a\.focus\(\{preventScroll:true\}\)/);
});
test('SP-E12 and SP-T11: the rope chip says "Skipping"; the live run\'s Back says what it does', () => {
  const s = read('ui4/p3r.js'); assert.match(s, /\['skip', 'Skipping', 'timer'\]/); assert.doesNotMatch(s, /Your run keeps going/);
});
