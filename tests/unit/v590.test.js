// v5.9.0: every page in the profile's style.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageTabsHTML, subTabsHTML, backHeadHTML, logSheetHTML } from '../../src/ui4/shell.js';
import { goalsRingHTML, goalRowsHTML } from '../../src/ui4/trackday.js';
import { weekLineHTML, weekShareText, weekShareHTML } from '../../src/ui4/feed.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('page tabs: one is selected, labels are escaped, counts stop at 99+', () => {
  const h = pageTabsHTML({ options: [['a', 'One'], ['b', '<b>']], selected: 'b', label: 'Pick', act: v => `data-v="${v}"` });
  assert.equal((h.match(/aria-selected="true"/g) || []).length, 1);
  assert.ok(/aria-selected="true" data-v="b"/.test(h) && h.includes('&lt;b&gt;') && !h.includes('<span><b>'));
  assert.ok(subTabsHTML({ options: [['a', 'One', 140]], selected: 'a', act: () => '' }).includes('<small>99+</small>'));
});
test('a page with a way back names where it goes', () => {
  const h = backHeadHTML({ title: 'Requests', backLabel: 'Back to your crew', backAct: 'data-x="1"' });
  assert.ok(h.includes('aria-label="Back to your crew"') && h.includes('data-x="1"') && h.includes('>Requests</h1>'));
});
test('goal ring: one arc per goal, filled by its own progress, never past full', () => {
  const h = goalsRingHTML([{ label: 'A', done: true }, { label: 'B', pct: 0.5, value: '' }, { label: 'C', pct: 0, value: '' }, { label: 'D', pct: 7, value: '' }], '');
  assert.equal((h.match(/class="is-rest"/g) || []).length, 4);
  assert.equal((h.match(/class="is-fill"/g) || []).length, 3, 'nothing is drawn for a goal not started');
  assert.ok(!/NaN|undefined/.test(h + goalsRingHTML([], '')));
  assert.ok(goalRowsHTML([{ icon: 'water', label: 'Water', value: '3 of 8', pct: 3 / 8, addLabel: 'Log water' }]).includes('aria-label="Water: 3 of 8. Log water"'));
});
test('share your week: weight only when it was switched on, and the switch starts off every time', () => {
  const r = { days: 5, mins: 90, sets: 6, weightChange: 0.3 };
  assert.ok(!weekLineHTML(r, [true, false]).includes('0.3') && weekLineHTML(r, [true, false]).includes('5 of 7 days'));
  assert.equal(weekShareText(r, false), 'My week on KinnFit: 5 of 7 days logged, 90 active minutes, 6 gym sets.');
  assert.ok(weekShareText(r, true).endsWith('weight +0.3 kg.'));
  assert.ok(weekShareHTML(r, { hasWeight: true }).includes('aria-checked="false"') && !weekShareHTML(r, { hasWeight: false }).includes('role="switch"'));
  assert.ok(read('ui4/p2.js').includes("case 'recapopen': view().sheet={type:'k2week',weight:false}"));
});
test('Create: the big button is what is likely next; a running workout or run comes before it', () => {
  const next = { icon: 'food', label: 'Log dinner', q: 'food' };
  assert.ok(logSheetHTML({ online: true, next }).includes('Log dinner'));
  const live = logSheetHTML({ online: true, workout: true, next });
  assert.ok(live.includes('Resume') && !live.includes('Log dinner'));
  assert.ok(!logSheetHTML({ online: true }).includes('kx-next-btn'));
});
test('one margin for every page, and no leftover browser margin', () => {
  const css = read('mono.css');
  assert.match(css, /--kx-pad:20px/); assert.match(css, /^body\{margin:0\}$/m);
});
test('90 days and a year are averaged by week, and the sentence says weeks', async () => {
  const G = await import('../../src/ui4/progress.js'), pts = Array.from({ length: 13 }, (_, i) => ({ k: '2026-12-' + String(i + 1).padStart(2, '0'), v: 100 }));
  assert.ok(G.summarize('protein', pts, 90, {}).includes('on 13 logged weeks')); assert.ok(G.summarize('protein', pts, 30, {}).includes('on 13 logged days'));
});
test('the friend requests row opens the requests page; a joined community stops saying Join', () => {
  assert.ok(read('ui4/p4.js').includes("if (!(st.crew && st.seg === 'requests') && st.seg !== 'chats'"));
  assert.ok(read('ui4/p8.js').includes("announce('You joined the community.'); draw(); redraw();"));
});
test('a sheet opened from a tab never leaves its empty page behind when it closes (the tab stopped taking taps after Join)', () => {
  const s = read('ui4/p4x.js'), d = s.slice(s.indexOf('export function draw() {'), s.indexOf('const v = REG.views[t.p]'));
  assert.ok(d.includes("if (t.p === 'repbase' && !st.sheet) { pop(); return; }"));
});
test('Ask on an ask-to-join community sends a request; it used to open the Join sheet, which the rules refuse', () => {
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes("act(c.mode === 'ask' && s !== 'approved' ? 'kcask' : 'kcjoin'") && p8.includes("act(c.mode === 'ask' ? 'kcask' : 'kcjoin'"));
});
test('the weight switch can be reached in Share your week without an old saved setting', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("case 'k2week': { const r=recapData(true);") && p2.includes('weekShareText(recapData(true),!!(sh&&') && p2.includes('weekLineHTML(recapData(),'));
});
