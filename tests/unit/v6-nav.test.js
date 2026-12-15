// v6 · nav workstream: shell header, + Create (CORE-03), Kin Crew | Communities (CORE-01, KIN-02, KIN-03),
// Club Communities | Pods | Crew (CORE-02), Crew (CREW-01), Scan a code (CREW-03).
// Run with: node --test tests/unit/v6-nav.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SH from '../../src/ui4/shell.js';
import * as NAV from '../../src/ui6/nav.js';
import { X } from '../../src/ui6/core.js';
import { X as PX } from '../../src/ui4/p4x.js';
import { X5 } from '../../src/ui4/p5x.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// A small stand-in for the app api the module reads (user, settings, online).
const S0 = { kclubs: [], blocked: ['bad'] };
X.A = { getS: () => S0, getU: () => ({ uid: 'me' }), getSocial: () => ({ friends: [], pubs: {} }), online: () => true, view: { tab: 'home' }, render() {}, toast() {}, av: () => '<i></i>', myName: () => 'Asha', maskBad: t => t, timeLabel: () => 'now' };
PX.A = X.A; X5.A = X.A; // the community post card reads the shared app api

test('header: your photo first, then the bell; both 44 px circles on every tab root (navigation rule)', () => {
  const h = SH.headerIconsHTML({ tab: 'home' }, 3, { uid: 'me', name: 'Asha' });
  assert.ok(h.indexOf('kf-tabhead-me') < h.indexOf('data-tab="alerts"'), 'photo left, bell right');
  assert.ok(h.includes('Inbox, 3 new'));
  const css = read('mono.css'), v6 = css.slice(css.indexOf('/* ===== v6 · nav ===== */'));
  assert.ok(v6.length > 30 && css.lastIndexOf('/* ===== v6 · nav ===== */') === css.indexOf('/* ===== v6 · nav ===== */'));
  for (const p of ['kin', 'club', 'track', 'chats']) assert.ok(v6.includes(`[data-page="${p}"]`), p);
  assert.ok(v6.includes('.kf-tabhead-me{display:inline-flex!important;order:-1;flex:none;width:44px!important;height:44px!important'));
  assert.ok(v6.includes('[data-tab="alerts"]{display:inline-flex!important;order:2}'));
});

test('tabs: tapping the active tab in the bar scrolls to top without a redraw; other taps remember the scroll', () => {
  const calls = []; let y = 640;
  globalThis.window = { scrollY: y, scrollTo: (a, b) => { calls.push(a && typeof a === 'object' ? a.top : b); y = a && typeof a === 'object' ? a.top : b; window.scrollY = y; }, matchMedia: () => ({ matches: true }) };
  const bar = { dataset: { tab: 'home' }, closest: s => s === '#tabs' ? {} : null };
  assert.equal(NAV.tabTap(bar, { tab: 'home' }, 'kin', false), true, 'Kin while on Kin: handled');
  assert.deepEqual(calls, [0]);
  assert.equal(NAV.tabTap(bar, { tab: 'home', sheet: { type: 'quick' } }, 'kin', false), false, 'not while a sheet is open');
  assert.equal(NAV.tabTap(bar, { tab: 'home' }, 'kin', true), false, 'not while a page covers the tab');
  window.scrollY = 500;
  const club = { dataset: { tab: 'people' }, closest: s => s === '#tabs' ? {} : null };
  assert.equal(NAV.tabTap(club, { tab: 'home' }, 'kin', false), false, 'switching tabs is the app’s job');
  NAV.restoreScroll('kin', 'club'); assert.equal(window.scrollY, 0, 'a tab never opened starts at the top');
  NAV.restoreScroll('club', 'kin'); assert.equal(window.scrollY, 500, 'Kin opens where you left it');
  const seg = { dataset: { tab: 'friends' }, closest: () => null };
  assert.equal(NAV.tabTap(seg, { tab: 'people' }, 'club', false), false, 'a segment switch is not a tab-bar tap');
  NAV.restoreScroll('club', 'club'); assert.equal(window.scrollY, 0);
  delete globalThis.window;
});

test('Club remembers Communities | Crew (and never lands on Pods while Pods is off)', () => {
  const store = {}, ls = { get: k => store[k] ?? null, set: (k, v) => { store[k] = v; } };
  const v = { tab: 'people' }; NAV.rememberClubSeg(v, ls); assert.equal(v.clubSeg, 'clubs');
  v.clubSeg = 'crew'; NAV.rememberClubSeg(v, ls); assert.equal(store['kinn-clubseg'], 'crew');
  const fresh = { tab: 'people' }; NAV.rememberClubSeg(fresh, ls); assert.equal(fresh.clubSeg, 'crew', 'opens on the last choice');
  const p = { tab: 'people', clubSeg: 'pods' }; NAV.rememberClubSeg(p, ls); assert.equal(p.clubSeg, 'clubs', 'Pods is off by default');
  const other = { tab: 'home' }; NAV.rememberClubSeg(other, ls); assert.equal(other.clubSeg, undefined);
});

test('CORE-02: Club switch is Communities | Crew, with Pods in the middle only when on', () => {
  const off = SH.clubSegHTML('crew', false), on = SH.clubSegHTML('pods', true);
  assert.ok(!off.includes('Pods') && off.includes('data-tab="friends"') && off.includes('data-tab="clubs"'));
  assert.ok(on.indexOf('Communities') < on.indexOf('Pods') && on.indexOf('Pods') < on.indexOf('Crew') && on.includes('data-tab="pods"'));
  assert.ok(/aria-selected="true"[^>]*data-tab="clubs"/.test(SH.clubSegHTML('pods', false)), 'Pods asked while off shows Communities');
  const app = read('app.js');
  assert.ok(app.includes("if(view.clubSeg==='pods'&&BLR.hasPodsTab()) return clubHead('')") && app.includes('BLR.podsTabHTML('));
  assert.ok(read('ui4/p8.js').includes('${BLR.clubBadgesHTML(c)'), 'community cards carry the Bengaluru badges (empty while off)');
});

test('CORE-03: + Create is Share · Log · Together circles; logging keeps the P3 routes; Together appends extra tiles', () => {
  const s = SH.logSheetHTML({ online: true });
  const order = ['Share', 'Log', 'Together'].map(g => s.indexOf(`>${g}</h3>`));
  assert.ok(order.every(i => i > 0) && order[0] < order[1] && order[1] < order[2]);
  const labels = [...s.matchAll(/class="kf-ccirc-l">([^<]+)</g)].map(m => m[1]);
  assert.deepEqual(labels, ['Post', 'Story', 'Water', 'Food', 'Workout', 'Run', 'Sleep', 'Activity', 'Weight', 'Timer', 'Plan', 'Event', 'Challenge', 'Community']);
  for (const q of ['water', 'food', 'gym', 'run', 'sleep', 'activity', 'weight']) assert.ok(s.includes(`data-act="k3" data-k3="log" data-q="${q}"`), q);
  assert.ok(s.includes('data-k2="compose"') && s.includes('data-k2="storycam"') && s.includes('data-kc="kcnew"') && s.includes('data-kc="clhost"'));
  const off = SH.logSheetHTML({ online: false });
  assert.equal((off.match(/class="kf-ccirc kf-press" disabled/g) || []).length, 2, 'Post and Story need internet; logging works offline');
  assert.ok(SH.logSheetHTML({ workout: true }).includes('>Resume<'), 'live Resume line kept');
  const more = SH.logSheetHTML({ online: true }, [{ icon: 'shield', label: 'Safe Run', act: 'data-act="v6" data-v6="blr:saferun"' }, { label: '' }]);
  assert.ok(more.indexOf('Safe Run') > more.indexOf('>Community<'), 'appended after Community');
  assert.equal((more.match(/class="kf-ccirc /g) || []).length, 15, 'empty tiles are skipped');
  assert.ok(read('app.js').includes('K.logSheetHTML(P3.logState(),BLR.createTiles())'));
});

test('Kin switch is Crew | Communities (no Discover) and is remembered per person', () => {
  const h = NAV.kinSegHTML('communities');
  assert.ok(h.includes('>Crew<') && h.includes('>Communities<') && !h.includes('Discover'));
  assert.ok(/aria-selected="true"[^>]*data-v="communities"/.test(h));
  assert.equal(NAV.kinSegOf('discover'), 'crew', 'an old saved Discover falls back to Crew');
  const store = {}, ls = { get: k => store[k] ?? null, set: (k, v) => { store[k] = v; } };
  assert.equal(NAV.savedKinSeg(ls, 'me'), 'crew');
  NAV.saveKinSeg(ls, 'me', 'communities'); assert.equal(NAV.savedKinSeg(ls, 'me'), 'communities');
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("case 'kinseg': k.seg=A.nav.kinSegOf(d.v); A.nav.saveKinSeg(A.ls,U().uid,k.seg);"));
  assert.ok(p2.includes('cards=A.blr.kinCardsHTML(') && p2.includes('${seg}${cards}${recap}${body}'), 'Bengaluru Kin cards sit under the switch');
});

test('KIN-02: events in the next 7 days (max 2, soonest first); posts newest first, blocked never, busy posts float', () => {
  const now = Date.UTC(2026, 11, 15, 6), D = 864e5;
  const a = { id: 'a', name: 'Cubbon', evs: [{ id: 'e1', title: 'Long run', when: now + 2 * D }, { id: 'e2', title: 'Far', when: now + 9 * D }, { id: 'e0', title: 'Past', when: now - D }] };
  const b = { id: 'b', name: 'C25K', evs: [{ id: 'e3', title: 'Week 3', when: now + D }, { id: 'e4', title: 'Week 4', when: now + 6 * D }] };
  assert.deepEqual(NAV.weekEvents([a, b], now).map(x => x.e.id), ['e3', 'e1']);
  const posts = { a: { list: [{ id: 'p1', from: 'x', at: now - 5 * 3600e3, up: [] }, { id: 'p2', from: 'bad', at: now - 60e3 }] }, b: { list: [{ id: 'p3', from: 'y', at: now - 7 * 3600e3, up: ['1', '2', '3', '4'] }] } };
  const l = NAV.communityPosts([a, b], posts, { me: 'me', blocked: ['bad'], flagged: new Set() });
  assert.deepEqual(l.map(x => x.p.id), ['p3', 'p1'], 'p3 has 4 claps, so it beats a 2-hour newer post; the blocked author is gone');
  assert.equal(l[0].c.name, 'C25K', 'each post knows its community');
  const card = NAV.eventCardHTML(NAV.weekEvents([a], now)[0]);
  assert.ok(card.includes('Going?') && card.includes('data-kc="clopen" data-id="e1"') && card.includes('Cubbon'));
});

test('KIN-02: never empty: with no communities it lists ones to join, plus Find and Start', () => {
  S0.kclubs = []; X.A.online = () => false; // offline here: the nearby list is not fetched in a unit test
  const h = NAV.communitiesFeedHTML();
  assert.ok(h.includes('Needs internet to find communities.'));
  assert.ok(h.includes('Communities to join') && h.includes('data-tab="clubs"') && h.includes('data-kc="kcnew"'));
  const c = NAV.joinCardHTML({ id: 'c9', name: 'Women Run BLR', kind: 'run', n: 120, km: 3, mode: 'open' }, { online: true });
  assert.ok(c.includes('data-kc="kcjoin" data-id="c9"') && c.includes('data-kc="kcopen" data-id="c9"') && c.includes('120 members'));
  assert.ok(!NAV.joinCardHTML({ id: 'c8', name: 'Invite', kind: 'run', n: 3, mode: 'invite' }).includes('kcjoin'), 'invite-only has no Join');
  const post = NAV.postOnKinHTML({ id: 'c1', name: 'Cubbon' }, { id: 'p', from: 'x', name: 'Rohan', text: 'hi', at: Date.now(), kind: 'post', up: [] });
  assert.ok(post.includes('data-kc="kcopen" data-id="c1"') && post.includes('data-v6="nav:clap"') && !post.includes('data-kc="kcclap"'), 'claps redraw Kin');
});

test('KIN-03: solo Kin is your day first, then fill your crew, then people and communities', () => {
  const day = { done: 1, total: 4, items: [{ q: 'water', label: 'Water', icon: 'water', done: true }, { q: 'food', label: 'Food', icon: 'food', done: false }] };
  const h = NAV.soloKinHTML({ day, people: '<section id="pymk"></section>' });
  const i = ['Your day', 'Fill your crew', 'id="pymk"', 'Communities to join'].map(t => h.indexOf(t));
  assert.ok(i.every(x => x >= 0) && i[0] < i[1] && i[1] < i[2] && i[2] < i[3], i.join());
  assert.ok(h.includes('1 of 4 done today') && h.includes('data-q="water" aria-label="Log water, done today"'));
  assert.ok(h.includes('data-v6="nav:findpeople"') && h.includes('data-kc="mycode"'));
  assert.ok(read('ui4/p2.js').includes('if(!hasCrew) body=A.nav.soloKinHTML('));
});

test('CREW-01: search first, rows with a ring when moved today and Chat or Nudge; Add more; My code in the top bar', () => {
  const s = NAV.crewSearchHTML('@rohan');
  assert.ok(s.includes('placeholder="Name or @username"') && s.includes('data-v6="nav:findall" data-q="@rohan"') && s.includes('“rohan”'));
  assert.ok(!NAV.crewSearchHTML('r').includes('findall'), 'two letters before searching everyone');
  const moved = NAV.crewRowHTML({ id: 'a' }, { moved: true, canNudge: true, first: 'Rohan', name: 'Rohan M', face: '<i></i>', line: 'Ran 5 km' });
  assert.ok(moved.includes('is-moved') && moved.includes('data-kc="dm"') && !moved.includes('nudgeopen'));
  const quiet = NAV.crewRowHTML({ id: 'b' }, { moved: false, canNudge: true, first: 'Dev', name: 'Dev', face: '', line: '' });
  assert.ok(quiet.includes('data-k2="nudgeopen" data-uid="b"') && quiet.includes('aria-label="Nudge Dev"') && !quiet.includes('is-moved'));
  assert.ok(!NAV.crewRowHTML({ id: 'c' }, { moved: false, canNudge: false, first: 'K', name: 'K', face: '', line: '' }).includes('nudgeopen'), 'no nudge if they turned nudges off');
  assert.ok(!/<button[^>]*>[^]*<button[^>]*>[^]*<\/button>[^]*<\/button>/.test(moved.replace(/<\/button><button/g, '')), 'no button inside a button');
  const p4 = read('ui4/p4.js'), body = p4.slice(p4.indexOf('function crewBody() {'), p4.indexOf('// Crew ⋯ menu:'));
  assert.ok(body.indexOf('return search + reqs + active + list') > 0 && body.includes("REG.pymk ? REG.pymk() : ''"), 'search first, people you may know last');
});

test('CREW-03: My code has Scan a code; a scanned link only counts if it is this app’s friend link', () => {
  assert.ok(read('ui4/p4.js').includes('${NAV.scanButtonHTML()') && NAV.scanButtonHTML().includes('Scan a code'));
  const o = 'https://kinnfit.com', p = '/';
  assert.equal(NAV.addCodeFrom('https://kinnfit.com/?add=C59KSK8T', o, p), 'C59KSK8T');
  assert.equal(NAV.addCodeFrom('https://evil.example/?add=C59KSK8T', o, p), '', 'other sites are ignored');
  assert.equal(NAV.addCodeFrom('https://kinnfit.com/?add=<x>', o, p), '');
  assert.equal(NAV.addCodeFrom('not a url', o, p), '');
});
