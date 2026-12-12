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
  assert.match(html, /<span class="k-dname"><b>Asha<\/b><button type="button" class="k-dadd kf-press" data-act="kc" data-kc="sendreq"/, 'Add sits beside the name');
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
  assert.ok(p2.includes("if((so.friends||[]).length>=5) return [];"), 'only for people with few friends');
  assert.ok(p2.includes('+peopleHTML(8); // v5.0.2: new people see random public profiles to add'));
});

test('People you may know and Say hi are small cards you swipe left and right', async () => {
  const D = await import('../../src/ui4/discover.js');
  const h = D.suggestRowHTML([{ uid: 'b', via: ['a'] }, { uid: 'c', via: ['a'] }], { cards: { b: { name: 'Meera' }, c: { name: 'Dev' } }, pubs: { a: { name: 'Asha K' } }, face: () => '<i></i>', online: true });
  assert.match(h, /<ul class="kf-scards" role="list">/); assert.equal((h.match(/<li class="kf-scard">/g) || []).length, 2);
  assert.match(h, /data-k2="suggx"/); assert.match(h, /data-kc="sendreq" data-uid="b"/);
  const css = read('mono.css');
  assert.ok(css.includes('.kf-scards{list-style:none;display:flex;gap:10px;margin:0 -16px;padding:2px 16px 6px;overflow-x:auto;scroll-snap-type:x mandatory;'));
  assert.match(D.peopleRowHTML([{ uid: 'x', name: 'Sara', city: 'Pune' }], { face: () => '', online: true }), /<li class="kf-scard">/);
});
