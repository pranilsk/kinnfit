// v4.2.4: fixes from the 5 Dec 2026 live test and UI/UX review (docs/test-reports/2026-12-05-live-test-v4.2.3.md,
// docs/test-reports/2026-12-05-ui-ux-review.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../../src/ui4/p4x.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');

test('B1: leaving the event steps takes every step page off without drawing the ones in between', () => {
  const drawn = [], left = [];
  const boom = name => () => { drawn.push(name); throw new TypeError("Cannot read properties of null (reading 'mode')"); };
  P.REG.views.clh1 = boom('clh1'); P.REG.views.clh2 = boom('clh2'); P.REG.views.clh3 = boom('clh3'); P.REG.views.clreview = boom('clreview');
  P.REG.leaves.clh3 = t => left.push(t.p);
  P.st.stack.length = 0;
  P.st.stack.push({ p: 'clh1' }, { p: 'clh2' }, { p: 'clh3' }, { p: 'clreview' });
  const n = P.popWhile(t => ['clh1', 'clh2', 'clh3', 'clreview'].includes(t.p));
  assert.equal(n, 4);
  assert.equal(P.st.stack.length, 0);
  assert.deepEqual(drawn, [], 'no step page is drawn after its form is gone');
  assert.deepEqual(left, ['clh3'], 'leave hooks still run');
});
test('B1: popWhile stops at the first page that does not match', () => {
  P.st.stack.length = 0;
  P.st.stack.push({ p: 'kclub' }, { p: 'clh1' }, { p: 'clh2' });
  try { P.popWhile(t => t.p.startsWith('clh')); } catch (e) { /* no DOM in tests: drawing the club page needs the page */ }
  assert.deepEqual(P.st.stack.map(x => x.p), ['kclub']);
  P.st.stack.length = 0;
});
test('B1: leaveHost uses popWhile, not pop() in a loop', () => {
  const h = src('ui4/p5h.js');
  assert.match(h, /function leaveHost\(\) \{[^\n]*popWhile\(t => HOST_PAGES\.includes\(t\.p\)\)/);
  assert.ok(!/function leaveHost\(\) \{[^\n]*\) pop\(\);/.test(h));
});

// ---- the other bugs ----
test('B2: a post opened over a full-screen page goes on top of it', () => {
  const app = src('app.js'), css = src('style.css'), pg = src('ui4/core/pages.js');
  assert.match(app, /L\.classList\.toggle\('over-k3',over\);if\(over\)L\.inert=false;if\(kl\)kl\.inert=over;/);
  assert.match(css, /#layer\.over-k3\{position:relative;z-index:96\}/);
  assert.match(pg, /id === 'layer' && n\.classList\.contains\('over-k3'\)/, 'redrawing the page does not make the post inert');
  assert.match(pg, /if \(L && L\.classList\.contains\('over-k3'\)\) return;/, 'Esc closes the post first');
});
test('B3: chat top bars are full width', () => {
  assert.match(src('style.css'), /\.k4-chatpage \.k-page-head\{width:100%;box-sizing:border-box;margin:0\}/);
});
test('B4: club chats are listed under All and Clubs in Chats, and open from there', () => {
  const m = src('ui4/p4m.js'), k = src('ui4/p8.js');
  assert.match(m, /const kc = \(st\.cf === 'all' \|\| st\.cf === 'clubs'\) && REG\.clubChats \?/);
  assert.match(m, /<h2 class="k-group-title">Community chats<\/h2>/);
  assert.match(m, /<h2 class="k-group-title">Event chats<\/h2>/);
  assert.match(k, /REG\.clubChats = \(\) => \{/);
  assert.match(k, /REG\.clicks\.kcchatopen = async b => \{/);
});

// ---- sizing pass ----
const sizeOf = v => { const x = v.match(/^([\d.]+)(px|rem)$/); return x ? (x[2] === 'rem' ? +x[1] * 14.4 : +x[1]) : null; };
test('S1: no text under 12 px, apart from chart labels, badges, map credit and calendar day letters', () => {
  const css = src('style.css'), keep = /maplibregl-ctrl-attrib|\.k-tab \.k-badge|^\.badge$|\.kf-cd small|\.kf-av--xs \.kf-av-i|\.chart text|\.k6-axis/;
  const bad = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ');
    for (const mm of m[2].matchAll(/(?:font-size:\s*|(?:^|[\s;])font:\s*(?:italic\s+)?\d{3}\s+)([\d.]+(?:px|rem))/g)) {
      const px = sizeOf(mm[1]); if (px !== null && px < 12 && !keep.test(sel)) bad.push(sel + ' ' + mm[1]);
    }
  }
  assert.deepEqual(bad, []);
  assert.match(css, /--k-fs-12:12px;[^\n]*--k-fs-13:12px/);
});
test('S2: buttons, chips, switches and icon buttons are at least 44 px', () => {
  const css = src('style.css'), tail = css.slice(css.indexOf('v4.2.4 (5 Dec 2026)'));
  assert.match(tail, /\.k-btn--small,\.kf-btn--medium,\.kf-btn--small\{min-height:44px\}/);
  assert.match(tail, /\.k-chip,\.kf-chip\{min-height:44px\}/);
  assert.match(tail, /\.k-seg button,\.kf-seg\{min-height:44px\}/);
  assert.match(tail, /\.kf-iconbtn,\.k-iconbtn,\.kf-tabhead-me\{width:44px;height:44px\}/);
  assert.match(tail, /\.kf-seg-btn\{min-height:44px\}/);
  assert.match(tail, /\.k-story-plus::after\{content:"";position:absolute;inset:-11px/);
});
test('S3: Trends range chips wrap instead of running off the screen', () => {
  assert.ok(src('ui4/p6.js').includes('<div class="kx-range">${subTabsHTML('));
  assert.match(src('mono.css'), /\.kx-range \.kx-sub\{[^}]*flex-wrap:wrap[^}]*overflow:visible/); // v5.9.0: text choices, still wrapping
});
test('B2: the phone back gesture closes a post on top of a page before the page under it', () => {
  const app = src('app.js'), i = app.indexOf('function onPopBack(){'), body = app.slice(i, app.indexOf('\n}', i)); // v6.2.1: the whole function (a line added before it, SP-G4, pushed it past 900 characters)
  const over = body.indexOf("classList.contains('over-k3')"), p4 = body.indexOf('if(P4.isOpen())');
  assert.ok(over > 0 && p4 > over, 'over-k3 is checked before the page stack');
  assert.match(app, /full=!!L\.querySelector\('\.k-page'\)\|\|!!\(kp&&kp\.firstElementChild\)/, 'the screen behind stays inert while a page is open');
  assert.match(src('ui4/core/pages.js'), /host\.inert = false; const L = document\.getElementById\('layer'\); if \(L\) L\.classList\.remove\('over-k3'\);/);
});
test('B4: a club that could not be read is not fetched again on every redraw', () => {
  assert.match(src('ui4/p8.js'), /ks\.byId\[id\] === undefined && !tried\.has\(id\)/);
});
