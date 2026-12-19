// v5.7.0 (19 Dec 2026): Club phase 3 and the Bangalore seed findings (docs/audits/BLR-SEED-2026-12-19.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as KC from '../../src/ui4/kclub.js';
import * as B from '../../src/ui4/banner.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const form = name => ({ name, kind: 'sport', mode: 'open', areaName: 'Near Whitefield, Bengaluru', lat: 12.97, lng: 77.75, place: 'Main gate', rules: 'Be kind' });

test('S1: reserved words match whole words only, so Badminton and Supporters are fine', () => {
  for (const ok of ['Whitefield Badminton League', 'Supporters Run Club', 'Sadmin Park Walkers']) assert.equal(KC.checkForm(form(ok)).name, undefined, ok);
  for (const no of ['Admin Runners', 'Club Admins', 'KinnFit Runners', 'Official Walkers', 'Moderators Hub', 'Support Squad']) assert.ok(KC.checkForm(form(no)).name, no);
  assert.match(KC.checkForm(form('Club Admins')).name, /can’t use “Admin”/);
  const W = '(kinnfit|kinn ?team|(^|[^a-z])(official|admin|moderator|support)s?([^a-z]|$))';
  assert.ok(read('app.js').includes('/' + W + '/.test(l)'), 'app.js badName');
  assert.ok(read('firestore.rules').includes(".*" + W + ".*"), 'rules okName');
});

test('C10, S6: money and UPI asks are refused in posts, chat, About and rules; normal words are not', () => {
  for (const t of ['Pay 500 on GPay to join', 'send money to ravi@ybl', '₹300 per session', 'registration fee is 200', 'pay me first', 'UPI only', 'PhonePe me']) assert.equal(KC.textProblem(t, { links: true }), KC.MONEY_MSG, t);
  for (const t of ['meet at the entry gate', 'it costs nothing', 'Great run today!', 'Payback time on the hill']) assert.equal(KC.textProblem(t, { links: true }), '', t);
  assert.equal(KC.checkForm({ ...form('Whitefield Shuttlers'), about: 'Courts booked, split the cost on the day.' }).about, KC.MONEY_MSG);
  assert.ok(read('ui4/p8c.js').includes('KC.hasMoney(f.rules + \' \' + f.about) ? KC.MONEY_MSG'));
  assert.ok(read('ui4/p5.js').includes("KC.hasMoney(text) ? KC.MONEY_MSG : ''"), 'event chat');
});

test('C11: the host line shows a track record from past events, or says it is a new host', () => {
  const p5x = read('ui4/p5x.js');
  assert.ok(p5x.includes("['by', '==', uid], ['when', '<', new Date()]") && p5x.includes("h.status !== 'off'"));
  assert.ok(read('ui4/p5.js').includes("esc(X.recordText(X.recOf(h.by)) || 'Tap for options')"));
  const idx = JSON.parse(read('../firestore.indexes.json')).indexes.map(i => i.fields.map(f => f.fieldPath + ':' + f.order).join(','));
  assert.ok(idx.includes('by:ASCENDING,v:ASCENDING,cell:ASCENDING,when:DESCENDING'));
  assert.ok(read('ui4/p5.js').includes('a UPI PIN or an OTP'));
});

test('S2-S5, S7: empty Club note, event takes the community banner, wording, owner limit text, parallel slot check', () => {
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes('kc-allmine') && p8.includes("small('Your clubs', 'clseg', { d: { v: 'mine' } })"));
  assert.ok(p8.includes("cover: c.cover || '' }; };") && read('ui4/p5h.js').includes("f.cover = k.cover;"));
  assert.ok(read('ui4/p5.js').includes('Exact spot · only for people going') && !read('ui4/p5.js').includes('Exact spot · members only'));
  assert.ok(read('ui4/p5h.js').includes('Exact spot (only people who join see it)'));
  assert.ok(p8.includes('You can own up to ${ownMax()}.') && p8.includes('await Promise.all(ids.map('));
});

test('banner maker: 24 backgrounds, 24 icons, name and area written on it, every cover button opens it', () => {
  assert.equal(B.PALETTES.length, 24); assert.equal(B.ICONS.length, 24);
  assert.equal(new Set(B.PALETTES.map(p => p[0])).size, 24);
  for (const [id] of B.ICONS) assert.ok(B.iconSVG(id).includes('<svg') && B.iconOf(id) === id, id);
  assert.equal(B.areaTag('Near Koramangala, Bengaluru'), 'KORAMANGALA · BENGALURU');
  assert.deepEqual(B.wrap('Koramangala Pickleball Club', t => t.length * 40, 600), ['Koramangala', 'Pickleball Club']);
  assert.deepEqual(B.defaults('Cubbon Sunrise Yoga', 'yoga'), B.defaults('Cubbon Sunrise Yoga', 'yoga'));
  assert.equal(B.defaults('x', 'gym').icon, 'kettle');
  for (const [f, k] of [['ui4/p8.js', 'kccoverpick'], ['ui4/p8.js', 'kccoveredit'], ['ui4/p5h.js', 'clhcover'], ['ui4/p5.js', 'clcoveredit']]) {
    const line = read(f).split('\n').find(l => l.startsWith('REG.clicks.' + k + ' ='));
    assert.ok(line && line.includes('BU.openBanner('), k);
  }
  const ui = read('ui4/bannerui.js'); assert.ok(ui.includes("ghost('Choose a photo instead', 'kbphoto'") && ui.includes('CV.COVER_MAX'));
  assert.ok(read('sw.js').includes("'ui4/banner.js', 'ui4/bannerui.js'") && read('index.html').includes('"./ui4/bannerui.js":"./ui4/bannerui.js?v='));
});

test('owner: no distance slider on the Club page; Filters is a list of Distance, Activity, When that open on tap', () => {
  const p5 = read('ui4/p5.js');
  const empty = p5.slice(p5.indexOf('function emptyNear('), p5.indexOf('function discoverBody()'));
  assert.ok(!empty.includes('type="range"') && !p5.includes('REG.inputs.cldistr'), 'no slider in the empty state');
  const sh = p5.slice(p5.indexOf('REG.sheets.clfilters'), p5.indexOf('REG.clicks.clfreset'));
  assert.ok(sh.includes("fRow('dist', 'Distance'") && sh.includes("fRow('kind', 'Activity'") && sh.includes("fRow('when', 'When'"));
  assert.ok(!sh.includes('kl-fh'), 'no loose headings');
  assert.ok(p5.includes('aria-expanded="${open}"') && p5.includes("REG.clicks.clfopen = b => { cs.fopen = cs.fopen === b.dataset.v ? '' : b.dataset.v;"));
  assert.ok(p5.includes("distSlider(f.maxKm, 'clfdist')") && p5.includes('REG.inputs.clfdist'), 'Distance opens to the slider');
});

test('owner: replies sit in a closed thread under their comment; tapping opens it', async () => {
  const F = await import('../../src/ui4/feed.js');
  const o = { myUid: 'me', blocked: [], hidden: new Set(), show: new Set(), face: () => '', when: () => '1m', mask: t => t, online: true, threads: new Set() };
  const c = [{ id: 'a', from: 'x', name: 'Ravi', text: 'Great run' }, { id: 'b', from: 'me', name: 'Me', text: 'Thanks', re: 'a' }, { id: 'c', from: 'y', name: 'Asha', text: 'Same!', re: 'a' }, { id: 'd', from: 'y', name: 'Asha', text: 'Lost', re: 'gone' }];
  let h = F.threadHTML(c, o);
  assert.ok(h.includes('View 2 replies') && h.includes('aria-expanded="false"') && !h.includes('Thanks'), 'closed by default');
  assert.ok(h.includes('Lost'), 'a reply whose comment is gone still shows');
  o.threads.add('a'); h = F.threadHTML(c, o);
  assert.ok(h.includes('Hide replies') && h.includes('Thanks') && h.includes('Same!') && h.includes('k-cmtreplies'));
  assert.ok(h.includes('data-re="a"'), 'replying to a reply stays in the same thread');
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("const top=d.re||d.cid; k.reTo={id:top,name:d.name||''}") && p2.includes('re?{re}:{})}'));
});

test('owner: the map opens full screen with glass controls and a bottom panel that slides up', () => {
  const p5 = read('ui4/p5.js'), css = read('mono.css');
  assert.ok(p5.includes("else if (cs.mode === 'map' && !cs.mapFail) return fullMapHTML(list);"), 'map mode is the full-screen view; a failed map still falls back');
  assert.ok(p5.includes("const SHEET = ['peek', 'half', 'full'];") && p5.includes('REG.clicks.clmsheet') && p5.includes('function wireSheetDrag()'));
  assert.ok(p5.includes("act('clmode', { v: 'list' })") && p5.includes("glass('target', 'Go to the search area', 'clrecenter')"));
  assert.ok(p5.includes("REG.clicks.clkpick") && p5.includes("P8.searchBoxHTML()}<button type=\"button\" class=\"kfm-gbtn kfm-gbtn--sm"));
  assert.ok(css.includes('.kfm{position:fixed;inset:0;') && css.includes('backdrop-filter:blur(22px)') && css.includes('body.kfm-on #tabs'));
  assert.ok(css.includes('@media (prefers-reduced-motion:reduce){.kfm,.kfm-body{animation:none}'));
  assert.ok(read('ui4/p8.js').includes('export const searchBodyHTML'));
});

test('owner: invite to a community from its page by link, join code or a direct invite', () => {
  for (let i = 0; i < 200; i++) { const c = KC.makeCode(); assert.match(c, KC.CODE_RE); assert.ok(!/[01OI]/.test(c)); }
  assert.equal(KC.makeCode(() => 0), 'AAAAAA'); assert.equal(KC.makeCode(() => 0.9999), '999999');
  assert.equal(KC.codeOf(' kf7q2m '), 'KF7Q2M'); assert.equal(KC.codeOf('KF7-Q2M'), 'KF7Q2M'); assert.equal(KC.codeOf('Run club'), ''); assert.equal(KC.codeOf('KF0Q2M'), '');
  assert.equal(KC.inviteLink('https://kinnfit.com', 'abc_3'), 'https://kinnfit.com/?go=club:abc_3');
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes("pill('share', 'Invite', 'kcinvite', 'kf-btn-text')"), 'Invite on the community page');
  assert.ok(p8.includes("small('Copy link', 'kcinvcopy'") && p8.includes("small('Copy code', 'kccodecopy'") && p8.includes('Invite friends directly'));
  assert.ok(p8.includes("await fb().set('kcodes/' + t, { cid: c.id, by: me(), at: fb().now() });"));
  assert.ok(p8.includes("const code = KC.codeOf(ks.q);") && p8.includes("await fb().get('kcodes/' + code)"), 'a code typed in search finds the community');
  assert.ok(read('app.js').includes("else if(k==='club'&&ok(p[1])){ P5.openKClub(p[1]); }"), 'the link opens the community');
});
