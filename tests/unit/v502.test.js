// v5.0.2 (12 Dec 2026, owner): camera-first Post, the glass photo editor, no borders, the city on public posts and random
// public profiles for new people.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { camHTML, camMode } from '../../src/ui4/storycam.js';
import { mirrorDoc, randomPeople, peopleRowHTML, postHTML } from '../../src/ui4/discover.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('Create > Post opens the camera with a Post / Story switch, not the old form', () => {
  assert.ok(read('ui4/p2.js').includes("case 'compose': A.openPostCam?A.openPostCam('post'):A.openCompose(); return;"));
  const post = camHTML({ mode: 'post' }), story = camHTML({ mode: 'story' });
  assert.match(post, /aria-label="Post camera"/); assert.match(story, /aria-label="Story camera"/);
  assert.match(post, /class="k-cam-square"/, 'a square guide when taking a post photo');
  assert.doesNotMatch(story, /k-cam-square/);
  assert.match(post, /data-cam="mode" data-m="post" aria-pressed="true"/);
  assert.match(post, /data-cam="write"/, 'a post can still be words only');
  assert.doesNotMatch(story, /data-cam="write"/);
  assert.match(post, /k-cam-btn is-gallery" data-cam="gallery"/, 'the glass gallery button at the bottom');
  assert.match(post, /class="k-cam-rail"/, 'small buttons down the right side');
  assert.equal(camMode('nope'), 'story');
});

test('a photo opens the full-screen editor with glass buttons on the right; a post photo is square', () => {
  const app = read('app.js');
  assert.ok(app.includes("const isStoryEditor=s=>!!(s&&s.type==='achieve'&&!s.editId&&typeof s.photo==='string'"), 'posts and stories both get the editor');
  assert.ok(app.includes('if(isStoryEditor(s)) return photoEditor(s);'));
  assert.ok(app.includes('<div class="ed-rail">'));
  assert.ok(app.includes("class=\"storyed-bg${story?'':' is-square'}\""));
  assert.ok(app.includes('<span>Your story</span>') && app.includes('<span>Close friends</span>'), 'story shares like the design');
  assert.doesNotMatch(app, /<details class="storyed-more"/, 'no long More options form any more');
  const css = read('mono.css');
  assert.ok(css.includes('.storyed-bg.is-square{position:absolute;inset:0 0 auto 0;height:auto;aspect-ratio:1/1;'));
});

test('the audience button goes Crew, Close friends (when the list has people), Only me', async () => {
  const p2 = read('ui4/p2.js');
  const src = p2.match(/export function nextAud\(cur,closeN\)\{[^\n]*\}/)[0].replace('export ', '');
  const nextAud = new Function('return ' + src)();
  assert.equal(nextAud('crew', 2), 'close'); assert.equal(nextAud('close', 2), 'me'); assert.equal(nextAud('me', 2), 'crew');
  assert.equal(nextAud('crew', 0), 'me', 'skips Close friends when the list is empty');
});

test('no borders: feed and Discover posts are flat, the photo is edge to edge on a phone, community cards have no outline', () => {
  const css = read('mono.css');
  assert.ok(css.includes('@media (max-width:500px){.kf-post .k-postphoto{width:100vw;margin-left:calc(50% - 50vw);margin-right:0}}'));
  assert.ok(css.includes('.kf-ccard-btn{border:0!important;'));
  const html = postHTML({ id: 'a_1', by: 'a', name: 'Asha', kind: 'win', text: 'Easy 5K', at: 1, city: 'Bengaluru' },
    { me: 'me', face: () => '', when: () => 'now', isFriend: () => false, pending: () => false, online: true });
  assert.match(html, /class="k-post kf-post k-dpost"/); assert.doesNotMatch(html, /k-card/);
  assert.match(html, /Bengaluru · now<\/span>/, 'the city shows on the post, with no Public label (owner, 12 Dec)');
  assert.doesNotMatch(html, /data-kc="sendreq"/, 'no Add on a Discover post (owner): you add from the profile');
  assert.match(html, /<button type="button" class="k-dname" data-act="kc" data-kc="person" data-uid="a"><b>Asha<\/b><\/button>/, 'the name opens the profile');
  assert.doesNotMatch(html, /k-postfoot/);
});

test('public posts carry the city (never the area); no city when hidden or for private accounts and stories', () => {
  const ev = { kind: 'win', text: 'Run', aud: 'crew' }, base = { id: 'w1', uid: 'u', name: 'Asha', now: 1, exp: 2 };
  assert.equal(mirrorDoc(ev, { ...base, city: 'London' }).city, 'London');
  assert.equal('city' in mirrorDoc(ev, { ...base, city: '' }), false);
  assert.equal(mirrorDoc(ev, { ...base, city: 'London', private: true }), null);
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("can=S().private===false&&!!name&&!(s&&s.story); return {can,name,on:can&&S().hideCity!==true&&!(s&&s.noCity)};"));
  assert.doesNotMatch(read('ui4/feed.js'), /data-k2="pubcity"/, 'the Public in city switch is gone');
  const rules = read('firestore.rules');
  assert.ok(rules.includes("'at', 'exp', 'hide', 'nf', 'city'])"));
  assert.ok(rules.includes("(!('city' in newData()) || (str(newData().city, 40) && newData().city.size() > 0))"));
  assert.ok(read('ui4/settings.js').includes("switchRow('swcity','Show my city on posts',c.showCity,"));
  assert.match(read('privacy.html'), /your city \(worked out from the area you picked in Settings, never your exact area or location\)\. You can hide your city/);
});

test('new people see random public profiles: not friends, not asked, not blocked, shuffled, at most 8', () => {
  const list = [];
  for (let i = 0; i < 30; i++) list.push({ by: 'u' + (i % 12), name: 'P' + (i % 12), city: i % 2 ? 'Pune' : '' });
  list.push({ by: 'bad', name: 'Hidden', hide: true });
  const o = { me: 'u0', friends: ['u1'], pending: ['u2'], blocked: ['u3'], dismissed: ['u4'], seed: 7 };
  const a = randomPeople(list, o), b = randomPeople(list, { ...o, seed: 99 });
  assert.equal(a.length, 7); assert.ok(a.every(p => !['u0', 'u1', 'u2', 'u3', 'u4', 'bad'].includes(p.uid)));
  assert.equal(new Set(a.map(p => p.uid)).size, 7, 'each person once');
  assert.notDeepEqual(a.map(p => p.uid), b.map(p => p.uid), 'a new order with a new seed');
  assert.equal(randomPeople(list, { ...o, max: 3 }).length, 3);
  const html = peopleRowHTML(a.slice(0, 2), { face: () => '', online: true });
  assert.match(html, /Say hi to people on KinnFit/); assert.match(html, /data-kc="sendreq"/);
  const p2 = read('ui4/p2.js');
  assert.ok(!p2.includes("if((so.friends||[]).length>=5) return [];"), 'v5.0.5 (owner: users cannot see suggestions): for everyone, the old under-5-friends limit is gone');
  assert.ok(p2.includes('if(!hasCrew) body=A.nav.soloKinHTML({day:dayModel(),people:REG.pymk?REG.pymk():\'\'});'), 'v6 KIN-03: the solo Kin shows People you may know (with random public profiles)');
});

test('People you may know and Say hi are small cards you swipe left and right', async () => {
  const D = await import('../../src/ui4/discover.js');
  const h = D.suggestRowHTML([{ uid: 'b', via: ['a'] }, { uid: 'c', via: ['a'] }], { cards: { b: { name: 'Meera' }, c: { name: 'Dev' } }, pubs: { a: { name: 'Asha K' } }, face: () => '<i></i>', online: true });
  assert.match(h, /<ul class="kf-scards" role="list">/); assert.equal((h.match(/<li class="kf-scard">/g) || []).length, 2);
  assert.match(h, /data-k2="suggx"/); assert.match(h, /data-kc="sendreq" data-uid="b"/);
  const css = read('mono.css');
  assert.ok(css.includes('.kf-scards{list-style:none;display:flex;gap:10px;margin:0 -16px;padding:2px 16px 6px;overflow-x:auto;scroll-snap-type:x mandatory;'));
  assert.match(D.peopleRowHTML([{ uid: 'x', name: 'Sara', city: 'Pune' }], { face: () => '', online: true }), /<li class="kf-scard">/);
  // One row, not two (owner): public accounts join the end of People you may know, each person once.
  const one = D.suggestRowHTML([{ uid: 'b', via: ['a'] }], { cards: { b: { name: 'Meera' } }, pubs: { a: { name: 'Asha K' } }, face: () => '', online: true, people: [{ uid: 'b', name: 'Meera' }, { uid: 'x', name: 'Sara', city: 'Pune' }] });
  assert.equal((one.match(/<li class="kf-scard">/g) || []).length, 2); assert.match(one, /<small>Pune<\/small>/);
  assert.equal((one.match(/<section/g) || []).length, 1);
  assert.doesNotMatch(read('ui4/discover.js'), /suggestRowHTML\(o\.suggest, o\) \+ \(o\.people/, 'Discover shows one row');
});

test('Club is communities only (Crew moved to Chats, owner 19 Dec); every popup is liquid glass (owner)', () => {
  assert.ok(read('ui4/shell.js').includes("const opts=[['clubs','Communities'],['pods','Pods']];") && read('ui4/shell.js').includes("if(!pods) return '';"), 'v5.4: no Crew on Club, no switch while Pods is off');
  const css = read('mono.css');
  assert.ok(css.includes('.kf-sheet,.k-sheet,.sheet:not(.sheet--story),.sheet:has(.kf-nphead),.k-dialog,.kf-menu,.k-menu{background:var(--kf-pop-glass)!important;-webkit-backdrop-filter:blur(36px) saturate(1.7);backdrop-filter:blur(36px) saturate(1.7);'));
  assert.ok(css.lastIndexOf('--kf-pop-glass') > css.lastIndexOf('.kf-sheet,.k-sheet,.sheet{background:var(--kf-surface-1)!important'), 'the glass comes after the old solid sheet rule');
  assert.match(css, /@supports not \(\(backdrop-filter:blur\(1px\)\) or \(-webkit-backdrop-filter:blur\(1px\)\)\)\{\.kf-sheet,\.k-sheet,\.sheet:not\(\.sheet--story\),\.k-dialog/, 'solid where blur is missing');
});

test('Activity: Other asks what it was and saves that name (owner)', () => {
  const p3r = read('ui4/p3r.js');
  assert.ok(p3r.includes("${m.kind === 'Other' ? K.field('k3mo', 'What was it?'"));
  assert.ok(p3r.includes("if (m.kind === 'Other' && !oname) { m.oerr = 'Say what the activity was.';"));
  assert.ok(p3r.includes('const id = \'a\' + Date.now(), raw = { id, kind,'), 'the typed name is saved as the activity');
  const src = p3r.match(/export const otherName = v => [^\n]*/)[0].replace('export ', '');
  const otherName = new Function(src + '; return otherName;')();
  assert.equal(otherName('  Bad   minton '), 'Bad minton'); assert.equal(otherName('x'.repeat(50)).length, 40); assert.equal(otherName(''), '');
});

test('a refused community name says why and gives examples from its area (owner)', async () => {
  const KC = await import('../../src/ui4/kclub.js');
  const short = KC.checkForm({ name: 'ab', areaName: 'Indiranagar, Bengaluru' }).name;
  assert.match(short, /^Use 3 to 40 characters\. A good name says what you do and where, like “Indiranagar Morning Runners” or “Indiranagar Weekend Cyclists”\.$/);
  const off = KC.checkForm({ name: 'KinnFit Runners', areaName: 'HSR Layout, Bengaluru' }).name;
  assert.match(off, /Names can’t use “KinnFit”\./); assert.match(off, /so no community looks like it’s run by us/); assert.match(off, /“HSR Layout Morning Runners”/);
  assert.match(KC.nameHelp('words', 'x', ''), /Keep it friendly[\s\S]*“Koramangala Morning Runners”/, 'a default area when none is picked');
  assert.ok(read('ui4/p8.js').includes("e.name = KC.nameHelp("), 'the bad-word check explains too');
});

test('the kinnfit lockup is centred in the Kin header (owner)', () => {
  assert.ok(read('mono.css').includes('.kf-tabhead--bare .kf-wordmark{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);'));
});

test('communities: unique name key, search merge, post-like cards with ⋯, covers (owner)', async () => {
  const KC = await import('../../src/ui4/kclub.js');
  assert.equal(KC.nameKey('  Sunrise   SWIMMERS '), 'sunrise-swimmers');
  assert.deepEqual(KC.nameWords('Namma  Cyclists'), ['namma', 'cyclists']);
  assert.deepEqual(KC.searchMerge('cy', [{ cid: 'a_1' }, { cid: 'a_1' }], [{ id: 'b_1', name: 'Namma Cyclists' }, { id: 'c_1', name: 'Runners' }]), ['a_1', 'b_1']);
  assert.deepEqual(KC.searchMerge('c', [{ cid: 'a_1' }], []), [], 'two letters at least');
  assert.match(KC.checkForm({ name: 'Run/Club', areaName: 'Near HSR Layout, Bengaluru' }).name, /can’t use “\/”[\s\S]*“HSR Layout Morning Runners”/);
  assert.match(KC.checkForm({ name: 'Sunrise Swimmers', nameTaken: 'sunrise swimmers' }).name, /^Another community already has this name\./);
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes('<article class="kf-cpost">') && p8.includes("act('kcmore', { id: c.id })} aria-label=\"More options for"), 'card with ⋯');
  assert.ok(p8.includes("${c.mode === 'ask' ? 'Ask to join' : 'Join community'}"), '⋯ offers Join');
  assert.ok(p8.includes('placeholder="Search"') && p8.includes('for="kcq">Search communities</label>'), 'v5.5.1: short placeholder; the label still says what it searches');
  assert.ok(p8.includes("if (held && held.cid !== id) { ks.f.nameTaken = ks.f.name;"), 'taken names are refused before writing');
  const CV = await import('../../src/ui4/cover.js');
  assert.ok(CV.isCover('data:image/jpeg;base64,AAAA')); assert.ok(!CV.isCover('https://x/y.jpg')); assert.ok(!CV.isCover('data:image/jpeg;base64,' + 'A'.repeat(90000)));
  assert.equal(CV.COVER_RATIO, 2);
  assert.ok(read('ui4/p5h.js').includes("CV.coverFieldHTML(f.cover, act('clhcover'), act('clhcoverx'))"), 'events get a cover too');
  assert.ok(read('ui4/clubs.js').includes('{ cover: f.cover }') && read('ui4/kclub.js').includes('{ cover: f.cover }'));
  assert.ok(read('mono.css').includes('.kl-list .kf-cpost{width:100vw;margin-left:calc(50% - 50vw)'), 'cards to the screen edges');
});

test('photos: full quality first, the everyday size after 24 hours; rules allow big photos only on young posts (owner)', async () => {
  const app = read('app.js'), p2 = read('ui4/p2.js'), rules = read('firestore.rules');
  assert.ok(app.includes('const PHOTO_FULL={max:1920,maxBytes:680000};') && app.includes('const PQ=opt.full?PHOTO_FULL:PHOTO_HQ;'));
  assert.ok(app.includes('function downsizePhoto(d,o)') && app.includes('P2.init({downsizePhoto,'));
  assert.ok(p2.includes('bigPhotos(l=>l.filter(x=>x.id!==id).concat([{id,t:Date.now()}]))'), 'a big photo is remembered when posted');
  // v5.2.2: no Discover copies are made any more, so the "Discover gets the everyday size" check went with them
  assert.ok(p2.includes('await A.fb.update(path,{photo:small})'));
  const m = p2.match(/export const BIG_PHOTO=215000, SHRINK_AFTER=24\*3600e3;\nconst bigKey[^\n]*\nfunction bigPhotos[^\n]*\nexport const dueToShrink=([^\n]*)/) || p2.replace(/\r\n/g, '\n').match(/export const dueToShrink=([^\n]*)/);
  const SHRINK_AFTER = 24 * 3600e3, due = new Function('SHRINK_AFTER', 'return ' + m[1].replace(/;$/, ''))(SHRINK_AFTER);
  const now = 10 * SHRINK_AFTER;
  assert.deepEqual(due([{ id: 'a', t: now - SHRINK_AFTER - 1 }, { id: 'b', t: now - 1000 }], now).map(x => x.id), ['a'], 'only posts older than a day');
  assert.equal(due(Array.from({ length: 9 }, (_, i) => ({ id: 'x' + i, t: 0 })), now).length, 5, 'five at a time');
  assert.ok(rules.includes("|| (okPhoto(newData().photo, 700000) && ((newData().at is timestamp && newData().at > request.time - duration.value(26, 'h'))"));
  assert.ok(!read('ui4/p8.js').includes("small('Settings', 'kcset'"), 'community settings moved to ⋯');
});

test('Club top is small: Club title, slim switch, one bar with search and icons, no chip row; profile circle only on Kin (owner)', () => {
  const p5 = read('ui4/p5.js'), p8 = read('ui4/p8.js'), css = read('mono.css'), app = read('app.js');
  assert.ok(p5.includes('${P8.searchBoxHTML()}${areaI}${filtI}${view}') && !p5.includes('aria-label="Search communities"'), 'v5.5.1 (owner): one search, the box in the bar; no header search icon');
  assert.ok(p8.includes('REG.clicks.kcsearch = () =>') && p8.includes('ks.sopen = true; X.redraw();'), 'the Club tab itself redraws');
  assert.ok(css.slice(css.indexOf('/* ===== v6 · nav ===== */')).includes('[data-tab="alerts"]{display:inline-flex!important;order:2}'), 'v6: the bell on every tab root');
  assert.ok(app.includes("function clubHead(extra){return tabHead('Club',clubEyebrow(),extra)+K.clubSegHTML("), 'Club stays the title; the switch is the row below');
  assert.ok(!p8.includes('</span></div>${chips}${l.length ?'), 'no chip row above the communities');
  assert.ok(p8.includes('fk.includes(c.kind)') && p8.includes('c.km <= fkm'), 'Filters narrow communities too');
  assert.ok(css.slice(css.indexOf('/* ===== v6 · nav ===== */')).includes('.kf-tabhead-me{display:inline-flex!important;order:-1;'), 'v6: your photo on every tab root');
  assert.ok(p5.includes('function drawClubPins()') && p5.includes("el.className = 'k5-kpin'") && p8.includes('export function mapCardHTML(c)'), 'community pins with photos and a card');
});

test('no injection through the new boxes: names, covers and search are escaped or refused (owner)', async () => {
  const CV = await import('../../src/ui4/cover.js'), KC = await import('../../src/ui4/kclub.js');
  const h = CV.heroHTML('data:image/jpeg;base64,AAAA', 'run', '', '<img src=x onerror=alert(1)>');
  assert.ok(!h.includes('<img src=x') && h.includes('&lt;img src=x onerror=alert(1)&gt;'), 'the alt text is escaped');
  assert.equal(CV.heroHTML('javascript:alert(1)', 'run', '', 'x').includes('javascript:'), false, 'only data:image covers are shown');
  assert.equal(CV.cardCoverHTML('"><script>alert(1)</script>'), '');
  assert.match(KC.checkForm({ name: '../../users/bob', areaName: '' }).name, /can’t use “\/”/, 'no path tricks in the name index');
  assert.equal(KC.nameKey('a  b'), 'a-b');
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes('value="${esc(ks.q)}"') && p8.includes('No community called “${esc(ks.q.trim())}” yet.'), 'the search text is escaped where it is shown');
});

test('slim switches and Club bar, profile hairline, no visible posts heading (owner)', () => {
  const css = read('mono.css');
  assert.ok(css.includes('.kf-prof{border-bottom:1px solid rgba(255,255,255,.1)!important;'));
  assert.ok(css.includes('min-height:28px!important;height:28px!important;font-size:13px!important'));
  assert.ok(css.includes('.kl-bar--slim .kf-csearch .k-input{min-height:34px!important;height:34px!important;'));
  assert.ok(!read('ui4/p2.js').includes('Photo or text · newest first'));
});

test('v5.0.3: the story row leaves room above the bubbles so a story ring is not cropped (owner)', () => {
  const css = read('mono.css');
  const last = css.lastIndexOf('.kf-tabhead--bare + .k-stories{');
  assert.ok(css.slice(last).startsWith('.kf-tabhead--bare + .k-stories{padding-top:4px!important;'), 'the last rule for the row keeps 4 px for the 2 px ring');
});

test('v5.0.3: Discover has one even gap between blocks and no explainer under Near you (owner)', () => {
  const css = read('mono.css');
  assert.ok(css.includes('.k-home{gap:14px!important}') && css.includes('.k-home>.kf-csugg,.k-home>.kf-psugg,.k-home>.k-dtitle,.k-home>.k-group-title{margin-top:0!important}'));
  assert.ok(!read('ui4/feed.js').includes('chose to share with the city. Only their first name'));
});

// v6 nav (KIN-02): Discover left Kin (spec decision "Community-first"); the Kin switch is Crew | Communities.
test("v6: Kin has no Discover; your communities' posts are mixed into the one Kin feed (v5.4)", () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes('mix.items.map(x=>({at:x.at,html:()=>x.html}))') && !p2.includes('${discoverHTML()}'), 'no Discover posts on Kin');
  assert.ok(!p2.includes("if(k.seg==='discover') return"));
});

test('v5.0.3: People you may know shows at most 6 a session, in a new mix each session (owner)', async () => {
  const DS = await import('../../src/ui4/discover.js');
  const all = Array.from({ length: 20 }, (_, i) => ({ uid: 'u' + i, via: [] }));
  const people = Array.from({ length: 10 }, (_, i) => ({ uid: 'p' + i, name: 'P' + i }));
  const o = { cards: {}, pubs: {}, face: () => '', online: true, people };
  const count = h => (h.match(/class="kf-scard"/g) || []).length;
  assert.equal(count(DS.suggestRowHTML(all, { ...o, seed: 1 })), 6);
  assert.equal(count(DS.suggestRowHTML(all.slice(0, 2), { ...o, seed: 1 })), 6, 'public accounts fill the rest up to 6');
  const ids = s => (DS.suggestRowHTML(all, { ...o, seed: s }).match(/data-uid="(u\d+)"/g) || []).join();
  assert.notEqual(ids(1), ids(987654), 'another session shows another mix');
  assert.equal(ids(5), ids(5), 'the same session keeps its mix while you scroll');
});

test('v5.0.3: 6 people a day per user: × does not refill, all 6 gone hides the row, the next day brings different people (owner)', async () => {
  const DS = await import('../../src/ui4/discover.js');
  const o = { cards: {}, pubs: {}, face: () => '', online: true, people: [] };
  const uids = h => [...new Set((h.match(/data-uid="(u\d+)"/g) || []).map(x => x.slice(10, -1)))];
  let all = Array.from({ length: 20 }, (_, i) => ({ uid: 'u' + i, via: [] }));
  const day1 = { ids: [] };
  const first = uids(DS.suggestRowHTML(all, { ...o, seed: 3, session: day1 }));
  assert.equal(first.length, 6); assert.equal(day1.ids.length, 6);
  all = all.filter(s => s.uid !== first[0]); // × on one person
  assert.equal(uids(DS.suggestRowHTML(all, { ...o, seed: 3, session: day1 })).length, 5, 'no one new comes in');
  all = all.filter(s => !first.includes(s.uid)); // × on all 6
  assert.equal(DS.suggestRowHTML(all, { ...o, seed: 3, session: day1 }), '', 'the row goes away for the day');
  const day2 = { ids: [], prev: first };
  const next = uids(DS.suggestRowHTML(Array.from({ length: 20 }, (_, i) => ({ uid: 'u' + i, via: [] })), { ...o, seed: 9, session: day2 }));
  assert.equal(next.length, 6); assert.ok(next.every(u => !first.includes(u)), 'a different 6 the next day');
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("const pymkKey=()=>'kinn-pymk-'+U().uid;") && p2.includes('st.day!==today()'), 'kept per user, per day');
});

test('v5.0.4: Discover posts carry a cheer bar and comments that live on the real post; strangers stamp the 30-second wait (owner)', async () => {
  const DS = await import('../../src/ui4/discover.js');
  const p = { id: 'bob_e1', by: 'bob', name: 'Bob', kind: 'win', text: 'Ran 10k', at: 1 };
  const o = { me: 'me', face: () => '', when: () => 'now', cheer: q => `<div class="kf-cheerbar" data-for="${q.id}"></div>` };
  assert.match(DS.postHTML(p, o), /<div class="kf-cheerbar" data-for="bob_e1"><\/div>/);
  assert.ok(!DS.postHTML(p, { ...o, cheer: undefined }).includes('kf-cheerbar'), 'no bar without the callback');
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("const evIdOf=p=>String(p.id||'').slice(String(p.by||'').length+1);") && p2.includes('A.fb.get(`public/${p.by}/events/${id}`)'), 'the real post behind the copy');
  assert.ok(p2.includes("(DST.orig[uid+'/'+id]||null)"), 'cheer and comment find the real post');
  assert.ok(p2.includes('path:`public/${uid}/events/${id}/clast/${u.uid}`,data:{p:A.fb.now()}'), 'someone who is not a friend stamps clast with the comment');
  assert.ok(read('privacy.html').includes('Since version 5.0.4 any signed-in member can also cheer and comment on those posts'));
});

test('v5.0.5: Plan in the Create sheet closes the sheet before it opens Chats (button check)', () => {
  const app = read('app.js');
  assert.ok(app.includes("if(a==='tab'){if(b.closest('.kf-create')){view.sheet=null;renderLayer();}"), 'a tab tile inside Create closes the sheet');
});

test('v5.0.5: the Club map does not say "No communities" when communities are nearby (button check)', () => {
  const p5 = read('ui4/p5.js');
  assert.ok(p5.includes("body = mapBody(list) + (list.length ? '' : clubs.length ? P8.discoverHTML() : emptyNear(f.maxKm));"), 'communities under the map, the empty state only when there are none');
});
