// v5.3.1: everything still open from the experience audit of 18 Dec 2026 (docs/audits/EXPERIENCE-AUDIT-2026-12-18.md),
// re-measured on the v5.3.0 build, plus the three follow-ups from the v5.3.0 reviews.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('F13-F16 re-measured: every small control has a 44 px ring each way, and nothing clips it', () => {
  const css = read('mono.css');
  const ring = css.match(/:is\(([^)]*)\)::after\{content:'';position:absolute;top:min\(-2px,calc\(50% - 22px\)\)!important;bottom:min\(-2px,calc\(50% - 22px\)\)!important;left:min\(-2px,calc\(50% - 22px\)\)!important;right:min\(-2px,calc\(50% - 22px\)\)!important\}/);
  assert.ok(ring, 'one ring rule, exactly 44 px whatever the control size');
  for (const c of ['.kf-seg-btn', '.k-chip', '.kf-pill', '.kf-btn-text', '.k-btn--small', '.kf-iconbtn', '.kl-area', '.kc-ringbtn', '.kf-cheer', '.kf-cmtpill', '.kf-psugg-x', '.v6-kpost-from', '.kf-link'])
    assert.ok(ring[1].split(',').includes(c), c + ' has the ring');
  assert.ok(css.includes('.kf-seg-btn{overflow:visible}'), 'the switch buttons clipped their own ring');
  assert.ok(css.includes('.k-chips{padding-block:7px;margin-block:-7px;row-gap:12px}'), 'chip rails clipped the ring; wrapped rows are 44 px apart');
  assert.ok(css.includes('.kc-rings{padding-block:6px!important;margin-block:-6px!important}'));
  assert.ok(css.includes('.kl-bar .kf-iconbtn+.kf-iconbtn{margin-left:2px}'), 'Filters and Map icons were 42 px apart');
  assert.ok(css.includes('.k-story-plus::after{inset:-13px!important}') && css.includes('.k-story-plus{z-index:2}'), 'Add to your story was under the avatar');
  assert.ok(css.includes('.stepper button::after{content:\'\';position:absolute;inset:-5px}'), 'Activity minutes − / + buttons');
  assert.ok(css.lastIndexOf(':is(.kf-iconbtn') > css.lastIndexOf('.k-btn--small::after{content:\'\';position:absolute;inset:-5px -2px}'), 'comes after the older rings so it wins');
});

test('F19 re-measured: an email link on its own line is a full 44 px row', () => {
  assert.ok(read('mono.css').includes('a.k-link.k-link--row{display:flex;align-items:center;min-height:44px;padding:0!important'));
  assert.ok(read('ui4/settings.js').includes('<a class="k-link k-link--row" href="mailto:${esc(gr.email)}">'), 'Help › Grievance Officer');
  assert.ok(read('ui4/p7.js').includes('<a class="k-link k-link--row" href="mailto:${esc(g.email)}'), 'Safety centre');
});

test('F9: map style comparisons on a missing number fail quietly instead of warning', () => {
  const a = read('app.js'), i = a.indexOf('const NUL='), line = a.slice(i, a.indexOf(';\n', i) + 1);
  const quiet = new Function(line + '\nreturn quiet;')();
  assert.deepEqual(quiet(['all', ['<=', ['get', 'ref_length'], 6], ['==', ['get', 'class'], 'city']]),
    ['all', ['<=', ['number', ['get', 'ref_length'], 1e9], 6], ['==', ['get', 'class'], 'city']]);
  assert.deepEqual(quiet(['>=', ['get', 'rank'], 3]), ['>=', ['number', ['get', 'rank'], -1e9], 3]);
  assert.deepEqual(quiet(['==', 'class', 'city']), ['==', 'class', 'city'], 'legacy filters are left alone');
  assert.ok(a.includes('if(Array.isArray(l.filter)) l.filter=quiet(l.filter);'));
});

test('F27: community and event chats mark a message that has not reached the server', () => {
  for (const f of ['ui4/p8.js', 'ui4/p5.js']) {
    const s = read(f);
    assert.ok(s.includes("${mine && !fail && t.out.some(o => o.id === m.id && !o.failed) ? `<span class=\"k4-state\">${icon('clock', 14)} ${online() ? 'Sending' : 'Sends when you’re back online'}</span>` : ''}"), f);
  }
});

test('the birthday saved during sign-up belongs to that account only', () => {
  const files = ['app.js', 'ui4/p1.js', 'ui6/start.js'];
  for (const f of files) assert.ok(!/'kinn-dob'/.test(read(f)), f + ' no longer uses one key for every account');
  assert.ok(read('ui6/start.js').includes("A.ls.set('kinn-dob-' + u.uid, r.dob);"));
  assert.ok(read('ui4/p1.js').includes("A.ls.set('kinn-dob-'+u.uid,dob);"));
  assert.ok(read('app.js').includes("const d0=ls.get('kinn-dob-'+U.uid);"), 'boot recovery reads this account’s key');
});

test('workout summary compares with the last time of the same routine, by id', () => {
  const w = read('ui4/p3w.js'), i = w.indexOf('  let prev = null; try {'), line = w.slice(i, w.indexOf('\n', i));
  const run = (wm, cur) => new Function('S', 'w', line + '\nreturn prev;')(() => ({ wmeta: wm }), cur);
  const wm = { '2026-12-10': [{ name: 'Push', t: 'r1', v: 100 }, { name: 'Push', t: 'r2', v: 999 }], '2026-12-12': [{ name: 'Upper A', t: 'r1', v: 200 }] };
  assert.equal(run(wm, { name: 'Push', tplId: 'r1', day: '2026-12-18' }).v, 200, 'renamed routine still found by id');
  assert.equal(run(wm, { name: 'Push', day: '2026-12-18' }).v, 999, 'no routine: last workout with the same name');
  assert.equal(run(wm, { name: 'Legs', tplId: 'r9', day: '2026-12-18' }), null);
});

test('a closing sheet fades out in 150 ms, can’t be tapped and keeps no ids', () => {
  const a = read('app.js'), css = read('mono.css');
  assert.ok(a.includes("const leaving=had&&!html?L.firstElementChild:null;") && a.includes('  if(leaving) fadeOut(leaving);'));
  const f = a.slice(a.indexOf('function fadeOut(node){'), a.indexOf('function renderLayer(){'));
  assert.ok(f.includes("querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'))") && f.includes('g.inert=true') && f.includes('duration:150') && f.includes('setTimeout(done,400)'));
  assert.ok(css.includes('.kf-ghost{position:relative;z-index:96;pointer-events:none}') && css.includes('.kf-ghost *{pointer-events:none!important}'));
});

test('scrim is the spec 50% over 300 ms', () => {
  assert.ok(read('mono.css').includes('.sheet-back:not(.is-story),.k-scrim,.kf-scrim{background:rgba(0,0,0,.5)!important;animation-duration:300ms}'));
});

test('the first cheer you ever give says so, once', () => {
  const p = read('ui4/p2.js');
  assert.ok(p.includes("let firstCheer=false; try{firstCheer=!!nv&&uid!==u.uid&&!((A.getS().stats||{}).reacts>0);}catch(x){}"), 'only your first cheer on someone else’s post, and it can never undo the cheer');
  assert.ok(p.indexOf('let firstCheer') < p.indexOf("A.bumpStat('reacts')", p.indexOf('let firstCheer') - 200), 'read before the count goes up');
  assert.ok(p.includes("if(firstCheer) A.toast('First cheer sent. Small cheers keep friends moving.');"));
});

test('owner decisions from the audit are kept as they are', () => {
  assert.ok(read('ui4/shell.js').includes("const opts=[['clubs','Communities']].concat(pods?[['pods','Pods']]:[],[['crew','Crew']]);"), 'F6: Club stays Communities first (owner)');
  assert.ok(read('app.js').includes('/* v5.0 Monochrome: one dark theme */'), 'one dark theme by design');
});
