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

// ---------------- Batch C: section 4 mediums ----------------
test('SP-A1: your comment list is never cut to 300, so account deletion finds every comment', () => {
  assert.doesNotMatch(read('app.js'), /myCmts=\(S\.myCmts\|\|\[\]\)\.concat\(\[path\]\)\.slice\(-300\)/);
  assert.doesNotMatch(read('ui4/p2.js'), /myCmts=\(s\.myCmts\|\|\[\]\)\.concat\(\[path\]\)\.slice\(-300\)/);
});
test('SP-A3: a failed public card write is tried again and says so when you went Private', () => {
  const s = lift(read('app.js'), 'function publish(){', '\nfunction lastMovedDay');
  assert.match(s, /\.catch\(\(\)=>\{ if\(lastPub===key\) lastPub='';/); assert.match(s, /Couldn’t make your public card private yet/);
});
test('SP-D6: the second strike and the ban are saved in one batch', async () => {
  const s = read('ui4/p7x.js'), code = lift(s, 'export async function ', '\n// Lifting a ban');
  assert.match(code, /if \(s\.ban\) ops\.push\(\{op: 'set', path: 'suspended\/' \+ author[\s\S]*await fb\(\)\.batch\(ops\);/); // QA swarm D-47: strike, ban and removal in one batch
  assert.doesNotMatch(code, /if \(s\.ban\) await markSuspended\(author, refId, true\);/);
});
test('SP-P5: data download has your bio and link, who you blocked, stories you viewed and run outlines', () => {
  const s = read('app.js');
  for (const t of ["H('Public profile')", "H('Blocked ('", "H('Stories you viewed ('", 'Run outlines kept with your history']) assert.ok(s.includes(t), t);
});
test('SP-K1: the story viewer keeps focus on the same button after Next, Previous or a cheer', () => {
  const s = lift(read('ui4/p2.js'), 'function paintStory(focus){', '\n// ---------------- v6.2.0 (owner): who viewed');
  assert.match(s, /keep=fa&&fa!==L&&L\.contains\(fa\)/); assert.match(s, /else if\(keep\)\{ let t=null; try\{ t=L\.querySelector\(keep\); \}/);
});
test('SP-T5: a connection change puts back what you were typing', async () => {
  const code = lift(read('ui4/p3.js'), 'export function keepTyped(draw) {', '\nexport function onNet').replace('export function', 'function');
  const els = { w: { id: 'w', type: 'number', value: '72' }, n: { id: 'n', type: 'text', value: 'felt good' } };
  let focused = els.n;
  const document = { get activeElement() { return focused; }, querySelectorAll: () => Object.values(els), getElementById: id => els[id] };
  const ctx = { document }; vm.runInNewContext(code + '\nthis.keep = keepTyped;', ctx);
  {
    ctx.keep(() => { els.w = { id: 'w', type: 'number', value: '' }; els.n = { id: 'n', type: 'text', value: '', focus() { focused = els.n; } }; focused = null; });
    assert.equal(els.w.value, '72'); assert.equal(els.n.value, 'felt good'); assert.equal(focused, els.n);
  }
  assert.match(read('ui4/p3.js'), /if \(F\.isOpen\(\)\) keepTyped\(F\.draw\)/);
});

// ---------------- Batch D: gym, challenges, Inbox, communities ----------------
test('SP-G4: the phone Back closes the streak celebration', () => {
  const lap = read('ui6/lap.js'); assert.match(lap, /export function closeParty\(\) \{ if \(!closeNow\) return false; closeNow\(\); return true; \}/);
  assert.match(lap, /closeNow = close;/); assert.match(lap, /const close = \(\) => \{ closeNow = null;/);
  assert.match(lift(read('app.js'), 'function onPopBack(){', '\n}'), /if\(LAP\.closeParty\(\)\)\{armBack\(\);return;\}/);
});
test('SP-G5: challenge Leave and Delete ignore a second tap and Delete closes only its own page', () => {
  const s = read('ui6/chal.js');
  assert.match(lift(s, 'REG.clicks.kcchalleave', '\n};'), /if \(going\.has\(k\)\) return; going\.add\(k\);/);
  const del = lift(s, 'REG.clicks.kcchaldel', '\n};');
  assert.match(del, /if \(going\.has\(k\)\) return;/); assert.match(del, /if \(t && t\.p === 'kcchal' && t\.id === id\) pop\(\);/); assert.match(del, /loadBoard\(id, ym, true\)/);
});
test('SP-G3: closing Workout ends the interval timer and its screen-awake lock', () => {
  assert.match(read('ui4/p3w.js'), /export function close\(\) \{ if \(iv\) stopIv\(\);/);
});
test('SP-G8 and SP-G9: a past workout keeps what you typed and refuses a time still to come', () => {
  const s = lift(read('ui4/p3w.js'), "if (name === 'w.past') {", "\n  if (name === 'w.interval')");
  assert.match(s, /g\.sheet\.day = day; g\.sheet\.time = tm;/); assert.match(s, /if \(st\.getTime\(\) > Date\.now\(\)\) \{ g\.sheet\.err = 'That time is still to come/);
});
test('SP-F6 and SP-F8: Mark read says when requests still wait, and says when it failed', async () => {
  const code = lift(read('ui4/p6x.js'), 'export async function markAllRead() {', '\n}').replace('export async function', 'async function') + '\n}';
  const n = [{ id: 'a', rd: false }], S = {};
  const ctx = { S: () => S, A: () => ({ saveUser: () => {} }), notifs: () => n, me: () => 'me', fb: () => ({ batch: () => Promise.reject(new Error('off')) }) };
  vm.runInNewContext(code + '\nthis.go = markAllRead;', ctx);
  assert.equal(await ctx.go(), false); assert.equal(n[0].rd, false, 'unread again after a failed save');
  ctx.fb = () => ({ batch: () => Promise.resolve() }); assert.equal(await ctx.go(), true); assert.equal(n[0].rd, true);
  assert.match(read('ui4/p6a.js'), /'Couldn’t mark them read\. Try again\.' : n \? 'Marked read\. '/);
});
test('SP-W5: community settings save only what you changed', () => {
  const s = read('ui4/p8c.js'); assert.match(s, /ks\.sf\.orig = Object\.assign/);
  assert.match(lift(s, 'REG.clicks.kcsetsave', '\n};'), /Object\.keys\(all\)\.forEach\(k => \{ if \(!f\.orig \|\| all\[k\] !== o\[k\]\) d\[k\] = all\[k\]; \}\);/);
});

// ---------------- Batch E: lows ----------------
test('SP-T7: a second Finish after the run was already saved does nothing (no error)', async () => {
  const s = read('ui4/p3r.js'), code = lift(s, 'async function finishTap() {', '\nasync function discardRun');
  let saved = 0; const ctx = { run: { src: 'timer', dist: 0, kind: 'run' }, finHeld: false, elapsedS: () => 600, L: { SHORT_RUN_M: 100, SHORT_RUN_SEC: 60, mmss: () => '10:00', kmStr: () => '' }, r: {}, draw: () => {}, kindName: () => 'Run',
    saveRun: () => { saved++; }, confirmDialog: async () => { ctx.clear(); return true; } }; // the hold saved it while the question was open
  vm.runInNewContext('let run, finHeld;\n' + code + '\nthis.clear = () => { run = null; };\nthis.go = async () => { run = this.run; finHeld = this.finHeld; await finishTap(); };', ctx);
  await ctx.go(); assert.equal(saved, 0);
  assert.match(s, /async function discardRun\(\) \{\n  if \(!run\) return;/);
});
