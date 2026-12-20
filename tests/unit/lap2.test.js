// The Lap, parts 2 to 4 (owner, 20 Dec 2026): opening, login, rings, banners without a cover, word posts, the streak celebration.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as LAP from '../../src/ui6/lap.js';
import * as B from '../../src/ui4/banner.js';
import * as CV from '../../src/ui4/cover.js';
import * as F from '../../src/ui4/feed.js';
import * as AUTH from '../../src/ui4/auth.js';
import * as ST from '../../src/ui6/start.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('lap.css');

test('a ring keeps its gap until it is done, then closes', () => {
  assert.equal(LAP.arc(0), 0); assert.equal(LAP.arc(.5), 155); assert.equal(LAP.arc(.999) <= 310, true); assert.equal(LAP.arc(1), 360); assert.equal(LAP.arc(7), 360); assert.equal(LAP.arc('x'), 0);
  assert.ok(LAP.ringHTML(100, 1).includes('is-shut') && !LAP.ringHTML(100, .9).includes('is-shut'));
  assert.ok(LAP.ringHTML(100, .5, { label: '"<b>' }).includes('aria-label="&quot;&lt;b&gt;"'), 'labels are escaped');
});
test('the corner ring counts only answers that could be right', () => {
  assert.equal(LAP.fieldDone({ type: 'email', value: 'a@b' }), false); assert.equal(LAP.fieldDone({ type: 'email', value: 'a@b.in' }), true);
  assert.equal(LAP.fieldDone({ type: 'password', autocomplete: 'new-password', value: 'short' }), false); assert.equal(LAP.fieldDone({ type: 'checkbox', value: 'on', checked: false }), false);
  assert.equal(LAP.formProgress([{ value: 'a' }, { value: ' ' }]), .5); assert.equal(LAP.formProgress([]), 0);
});
test('login, reset and verify keep every action and say nothing about whether an account exists', () => {
  const l = AUTH.loginHTML({ email: 'a@b.in', pw: '' }, false);
  assert.ok(l.includes('lap-corner-v" cx="170" cy="170" r="168" pathLength="360" style="stroke-dasharray:155 720"'));
  for (const k of ['towelcome', 'toforgot', 'tosignup', 'pwtoggle']) assert.ok(l.includes(`data-k4="${k}"`), k);
  const s = AUTH.resetHTML({ email: 'a@b.in', sent: true, cool: 30 }, false);
  assert.ok(s.includes('If an account exists') && s.includes('id="rsbtn" disabled') && s.includes('data-k4form="reset"') && s.includes('value="a@b.in"'));
  const v = AUTH.verifyHTML('<x>@b.in', { cool: 0 });
  for (const k of ['verified', 'resend', 'changeemail']) assert.ok(v.includes(`data-k4="${k}"`), k);
  assert.ok(v.includes('data-act="signout"') && v.includes('&lt;x&gt;@b.in') && !v.includes('<x>'));
  assert.match(read('ui4/p1.js'), /case 'towelcome': v\.showWelcome=true; return A\.render\(\);/);
});
test('welcome has its moving colours and they are decoration only', () => {
  const h = ST.welcomeHTML({}); assert.ok(h.includes('<div class="lap-hero" aria-hidden="true">')); assert.equal((h.match(/class="lap-duo /g) || []).length, 3);
});
test('a community without a cover gets its own colours; the same name always gets the same ones', () => {
  const a = CV.bannerHTML('', 'Jayanagar Runners', 'run', 'x'); assert.equal(a, CV.bannerHTML(undefined, 'Jayanagar Runners', 'run', 'x'));
  assert.ok(a.startsWith('<span class="lap-auto x"') && a.includes('aria-hidden="true"')); assert.ok(!B.autoHTML('<img onerror=1>', 'run').includes('onerror'), 'the name is never written into it');
  assert.ok(CV.bannerHTML('data:image/jpeg;base64,AA', 'n', 'run', 'x').includes('<img'));
});
test('short word-only posts stand on a colour, long ones and photos do not', () => {
  const o = { myUid: 'me', face: () => '', when: () => 'now', online: true, name: () => '' }, ev = t => ({ id: 'e', uid: 'u', name: 'Asha', kind: 'win', text: t, at: 1 });
  const s = F.feedCardHTML(ev('Deadlift <b>140</b>'), o); assert.ok(/class="lap-say lap-tint--\w+"/.test(s) && s.includes('&lt;b&gt;140') && !s.includes('kf-pcap'));
  const l = F.feedCardHTML(ev('x'.repeat(200)), o); assert.ok(!l.includes('lap-say') && l.includes('kf-pcap'));
});
test('the streak celebration plays on 7, 30, 100 and 365, once that day, only after logging', () => {
  assert.equal(LAP.bigDay(7, true, '', '2026-12-20'), 7); assert.equal(LAP.bigDay(7, true, '2026-12-20', '2026-12-20'), 0); assert.equal(LAP.bigDay(7, true, '2026-01-01', '2026-12-20'), 7);
  assert.equal(LAP.bigDay(8, true, '', 'd'), 0); assert.equal(LAP.bigDay(100, false, '', 'd'), 0);
  const h = LAP.partyHTML(100); assert.ok(h.includes('role="dialog"') && h.includes('aria-modal="true"') && h.includes('data-lap="close"') && h.includes('data-lap="share"'));
});
test('sleep hours come from the box first, then the two times, across midnight', async () => {
  const P = await import('../../src/ui4/p3f.js');
  assert.equal(P.sleepHours({ bed: '23:00', wake: '06:30', hours: '' }), 7.5); assert.equal(P.sleepHours({ bed: '23:00', wake: '06:30', hours: '6' }), 6); assert.equal(P.sleepHours({}), 0);
});
test('the new module is kept for offline use, and less motion switches its movements off', () => {
  assert.ok(read('sw.js').includes("'ui6/lap.js'") && /"\.\/ui6\/lap\.js":"\.\/ui6\/lap\.js\?v=/.test(read('index.html')));
  const calm = css.split('@media (prefers-reduced-motion:reduce){').slice(1).join('');
  for (const c of ['.kf-splash-mark', '.lap-duo', '.lap-dot', '.lap-party', '.lap-ring circle', '.lap-party-n']) assert.ok(calm.includes(c), c);
  assert.ok((read('ui6/lap.js').match(/reduced\(\)/g) || []).length >= 3);
});
test('the corner ring on login runs to the edge of the screen, not to the text margin', () => {
  assert.match(css, /\.lap-auth,html:root:root \.st-screen\{position:relative;overflow:visible;clip-path:inset\(0 -20px\)\}/);
});
