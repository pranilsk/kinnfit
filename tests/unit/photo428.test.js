// v4.2.8: photos go into the page as short blob: links, not as 100-300 KB of text, so redraws stay fast on phones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { photoSrc, pic, _resetPhotos, _photoCacheSize } from '../../src/ui4/core/photo.js';
import * as F from '../../src/ui4/feed.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');
// A real-size photo: 200 KB of bytes as a base64 JPEG data URL (about 267 KB of text).
const bytes = Buffer.alloc(200 * 1024, 0).map((_, i) => (i * 31) & 255);
const big = 'data:image/jpeg;base64,' + bytes.toString('base64');

test('PH1 (behaviour): a big photo becomes a short link with the same picture, made once and reused', async () => {
  const a = photoSrc(big);
  assert.match(a, /^blob:/);
  assert.ok(a.length < 100, 'short link, not the photo text: ' + a.length);
  assert.equal(photoSrc(big), a, 'same photo, same link, so a redraw changes nothing on screen');
  const blob = await (await import('node:buffer')).resolveObjectURL(a);
  assert.equal(blob.type, 'image/jpeg');
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), bytes, 'the link shows exactly the stored photo');
});
test('PH1 (behaviour): small, web and broken sources are left as they were', () => {
  const tiny = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal(photoSrc(tiny), tiny);
  assert.equal(photoSrc('https://kinnfit.com/icon-192.png'), 'https://kinnfit.com/icon-192.png');
  assert.equal(photoSrc(null), null);
  assert.equal(photoSrc(undefined), undefined);
  const notImage = 'data:text/html;base64,' + 'A'.repeat(4000);
  assert.equal(photoSrc(notImage), notImage, 'only images become links');
  const svg = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script>' + '<g/>'.repeat(600) + '</svg>');
  assert.ok(svg.length >= 2048);
  assert.equal(photoSrc(svg), svg, 'SVG (can hold script) is never turned into a kinnfit.com link');
  assert.equal(photoSrc('data:image/SVG+XML;base64,' + 'A'.repeat(4000)), 'data:image/SVG+XML;base64,' + 'A'.repeat(4000), 'not by changing the case either');
  const broken = 'data:image/jpeg;base64,' + '%%%%'.repeat(1000);
  assert.equal(photoSrc(broken), broken, 'a broken photo shows as before instead of failing the screen');
  assert.equal(pic('a"b<'), 'a&quot;b&lt;', 'still escaped for the attribute');
});
// A pretend browser: counts links made and released, runs the delayed release by hand, and says which links are on screen.
const fakeEnv = (onScreen) => {
  const env = { made: [], revoked: [], timers: [], Blob, atob,
    URL: { createObjectURL: () => { env.made.push('blob:x' + env.made.length); return env.made[env.made.length - 1]; }, revokeObjectURL: u => env.revoked.push(u) },
    setTimeout: f => { env.timers.push(f); return env.timers.length; },
    document: { querySelectorAll: s => s.startsWith('img') ? onScreen().map(src => ({ getAttribute: () => src })) : [] } };
  return env;
};
const photo = i => { const b = Buffer.alloc(3000, 9); b.writeUInt16BE(i, 0); return 'data:image/jpeg;base64,' + b.toString('base64'); }; // all different
test('PH1 (behaviour): links are never released during a redraw, and never while a photo is on screen', () => {
  _resetPhotos();
  let screen = [];
  const env = fakeEnv(() => screen);
  const links = []; for (let i = 0; i < 200; i++) links.push(photoSrc(photo(i), env)); // one redraw showing 200 photos
  assert.equal(env.revoked.length, 0, 'nothing released while the page is being drawn');
  assert.equal(new Set(links).size, 200);
  screen = links.slice(); env.timers.splice(0).forEach(f => f());
  assert.equal(env.revoked.length, 0, 'all 200 are on screen, so all are kept even past the limit');
  for (let i = 0; i < 200; i++) assert.equal(photoSrc(photo(i), env), links[i], 'the next redraw reuses every link');
  assert.equal(env.made.length, 200, 'no photo is decoded twice');
});
test('PH1 (behaviour): once off screen, the least recently used links are released down to 150', () => {
  _resetPhotos();
  const env = fakeEnv(() => []);
  const first = photoSrc(photo(0), env), second = photoSrc(photo(1), env);
  for (let i = 2; i < 151; i++) photoSrc(photo(i), env);
  assert.equal(photoSrc(photo(0), env), first, 'seen again: now the most recent');
  photoSrc(photo(151), env); photoSrc(photo(152), env); // 153 links
  env.timers.splice(0).forEach(f => f());
  assert.equal(env.revoked.length, 3, 'exactly the 3 over the limit');
  assert.ok(env.revoked.includes(second), 'the oldest unused link goes');
  assert.ok(!env.revoked.includes(first), 'a recently used one stays');
  assert.equal(_photoCacheSize(), 150);
  _resetPhotos();
});

const ctx = { myUid: 'me', online: true, face: (id, n) => `<i>${n}</i>`, when: () => '5m' };
test('PH2 (behaviour): a photo post card is a few KB, not the size of the photo', () => {
  const html = F.feedCardHTML({ uid: 'u1', id: 'e1', name: 'Asha', kind: 'win', text: 'morning run', at: 1, aud: 'crew', photo: big }, ctx);
  assert.ok(!html.includes('base64'), 'photo text is not in the page');
  assert.ok(html.length < 10000, 'card is ' + html.length + ' characters');
  assert.match(html, /<img class="k-postphoto" src="blob:/);
});
test('PH3: every place that shows a stored photo uses the short link', () => {
  const files = { 'app.js': 5, 'ui4/feed.js': 1, 'ui4/kf.js': 2, 'ui4/p2.js': 1, 'ui4/p4m.js': 2, 'ui4/story.js': 1 };
  for (const [f, n] of Object.entries(files)) {
    const s = src(f);
    assert.ok((s.match(/(?:src="|url\(')\$\{(?:pic|photoPic)\(/g) || []).length >= n, f); // at least these; p2.js names it photoPic (its post grid has a local "pic")
    assert.ok(!/src="\$\{esc\((?:[a-zA-Z]+\.)?(?:photo|ph|data)\)\}"/.test(s), f + ' has no photo left as text');
    assert.ok(!/url('${(?:photo|[a-z]+.photo)}')/.test(s), f + ' has no background photo left as text');
  }
  assert.ok(src('sw.js').includes("'ui4/core/photo.js'"), 'works offline');
  // syntax-checked: "npm run check" runs tools/check-syntax.js, which checks every .js under src/ui4 (photo.js included)
  assert.ok(readFileSync(new URL('../../package.json', import.meta.url), 'utf8').includes('"check": "node tools/check-syntax.js"'));
  const syn = execFileSync(process.execPath, ['tools/check-syntax.js'], { cwd: new URL('../../', import.meta.url), encoding: 'utf8' });
  assert.match(syn, /syntax check: (\d+)\/\1 files OK/);
  assert.match(src('_headers'), /img-src[^;]*blob:/, 'the security policy allows blob: images');
});
