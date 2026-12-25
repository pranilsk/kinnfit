// v5.0 "Monochrome" redesign (Figma: Kinnfit Monochrome). Behaviour of the new pieces: brand, Track · Today, Cheer, tokens.
// Run with: node --test tests/unit/mono500.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('tokens: mono.css carries the Lap palette (owner, 20 Dec 2026) and beats every earlier theme block', () => {
  const css = read('mono.css');
  assert.match(css, /html:root:root\{/);
  for (const [k, v] of [['--kf-bg', '#08080A'], ['--kf-surface-1', '#161615'], ['--kf-surface-2', '#1C1B19'], ['--kf-surface-3', '#22211F'], ['--kf-line', '#2A2926'], ['--kf-text', '#F2F0EB'], ['--kf-text-2', '#A9A69F'], ['--kf-text-3', '#918E87'], ['--kf-icon', '#C4C1B9'], ['--kf-story-unseen', '#4C9EFF'], ['--kf-danger-mono', '#FF6B6B']]) assert.ok(css.includes(`${k}:${v};`), k);
  const idx = read('index.html');
  assert.ok(idx.indexOf('href="mono.css?v=') > idx.indexOf('href="style.css?v='), 'mono.css loads after style.css');
});

test('brand: lockup is the Lap mark plus the wordmark, decorative, in currentColor', async () => {
  const B = await import('../../src/ui4/brand.js');
  const l = B.kfLockup(22);
  assert.match(l, /^<span class="kf-lockup" aria-hidden="true"><svg class="kf-mark" width="24" height="24" viewBox="0 0 120 120"/);
  assert.ok(l.includes('<svg class="kf-word" height="22" width="79" viewBox="0 0 155 43" fill="currentColor"'));
  assert.ok(B.kfMark(40).includes('stroke="currentColor" stroke-width="14"'));
});

test('Track · Today: week runs Monday to Sunday with today, logged, missed and future days', async () => {
  const T = await import('../../src/ui4/trackday.js');
  const w = T.weekOf('2026-12-12', k => k === '2026-12-08' || k === '2026-12-12'); // a Saturday
  assert.deepEqual(w.map(d => d.date), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
  assert.deepEqual(w.map(d => d.state), ['missed', 'logged', 'missed', 'missed', 'missed', 'today', 'future']);
  assert.equal(w[5].logged, true);
  const h = T.weekDotsHTML(w);
  assert.equal((h.match(/class="kf-wdot is-/g) || []).length, 7);
  assert.ok(h.includes('Saturday, today, logged') && h.includes('Sunday, coming up'));
});

test('Track · Today: ring words and the goals ring count done goals', async () => {
  const T = await import('../../src/ui4/trackday.js');
  // v5.9.0: the words beside the ring name the next goal and how far it is
  const g = (label, done, left) => ({ label, done, left, value: '' });
  assert.deepEqual(T.heroWords([g('Water', true), g('Protein', false, '28 g to go today')], ''), ['Protein is next', '28 g to go today']);
  assert.equal(T.heroWords([g('Water', true)], '')[0], 'All done');
  assert.deepEqual(T.heroWords([g('Water', false)], 'Nothing logged yet today.'), ['Let’s get going', 'Nothing logged yet today.']);
  assert.equal(T.heroWords([], '')[0], 'Set your goals');
  const html = T.trackTodayHTML({ week: [], tip: 'Protein is the last one.', goals: [
    { icon: 'dumbbell', label: 'Workout', value: 'Push day · 48 min', done: true },
    { icon: 'run', label: 'Move', value: '160 / 150 min', done: true },
    { icon: 'water', label: 'Water', value: '8 / 8', done: true },
    { icon: 'food', label: 'Protein', value: '82 / 110 g', done: false, pct: 0.75, addLabel: 'Log food', act: 'data-act="k3" data-k3="log" data-q="food"' }] });
  assert.ok(html.includes('<b>3/4</b>') && html.includes('Protein is next') && html.includes('aria-label="Goals today: 3 of 4 done"'));
  assert.equal((html.match(/kx-goal-end is-done/g) || []).length, 3);
  assert.ok(html.includes('stroke-dasharray="84.8 113.1"'), 'the open goal shows its progress');
  assert.ok(html.includes('aria-label="Protein: 82 / 110 g. Log food"') && html.includes('data-q="food"'));
});

test('Track · Today: Up next only when there is an event, and it is escaped', async () => {
  const T = await import('../../src/ui4/trackday.js');
  assert.equal(T.upNextHTML(null), '');
  const h = T.upNextHTML({ title: 'Sat 6 am · <b>5K</b>', sub: 'Cubbon Park · you’re going', act: 'data-act="k3" data-k3="clopen" data-id="h1"' });
  assert.ok(h.includes('Sat 6 am · &lt;b&gt;5K&lt;/b&gt;') && h.includes('data-k3="clopen"'));
});

test('Cheer: one pill, "Cheer · N" or "Cheered · N"; a second tap sends your current reaction so it is taken back', async () => {
  const F = await import('../../src/ui4/feed.js');
  const o = { myUid: 'me', online: true, face: () => '', when: () => 'now', name: id => ({ a: 'Rohan', b: 'Dev Kumar' })[id] || '' };
  const ev = { uid: 'u1', id: 'e1', name: 'Asha', at: 1, nc: 3, text: 'first sub-29 5K', kind: 'win', win: { type: 'run', dist: 5.2, sec: 1721 }, reactions: { a: '🔥', b: '💪' } };
  const h = F.feedCardHTML(ev, o);
  assert.match(h, /class="kf-cheer kf-press" data-act="k2" data-k2="react" data-uid="u1" data-id="e1" data-e="🔥" aria-pressed="false" aria-label="Cheer, 2"/);
  assert.ok(h.includes('<span aria-hidden="true">2</span></button><button type="button" class="kf-cmtpill')); // v5.9.0: the icon and its count; the words are in the label
  assert.ok(h.includes('Cheered by Rohan, Dev Kumar'));
  assert.ok(h.includes('>5.2 km</b><small>Distance') && h.includes('>28:41</b><small>Time') && h.includes('/km</b><small>Pace'));
  assert.ok(h.indexOf('kf-cheerbar') < h.indexOf('kf-pcap'), 'caption follows the cheer bar');
  const mine = F.feedCardHTML({ ...ev, reactions: { me: '👏', a: '🔥' } }, o);
  assert.match(mine, /data-e="👏" aria-pressed="true" aria-label="Cheered, 2"/);
  assert.ok(mine.includes('Cheered by you, Rohan'));
  const off = F.feedCardHTML(ev, { ...o, online: false });
  assert.ok(off.includes('Needs internet"') && off.includes('aria-disabled="true"'));
});

test('Create sheet tiles and the + use the press scale; reduced motion keeps everything short', () => {
  const css = read('mono.css');
  assert.ok(css.includes('.kf-press:active,') && css.includes('{transform:scale(.97)}'));
  assert.ok(css.includes('html.kf-create-open .kf-tab-plus svg{transform:rotate(45deg)}'));
  // v5.3.0 (audit F4): reduced motion is near-zero motion; only sheets, pages and toasts keep a short opacity fade.
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:\.01ms!important;animation-iteration-count:1!important;transition-duration:\.01ms!important/);
  assert.ok(css.includes('.kf-sheet,.k-sheet,.sheet,.k-page,.toast{animation:kf-rm-fade 150ms') && css.includes('@keyframes kf-rm-fade{from{opacity:0}to{opacity:1}}'));
});

test('Welcome (Figma 1.2): one screen with the hero photo, Lap mark, the line and two small buttons', async () => {
  const A = await import('../../src/ui4/auth.js');
  const h = A.welcomeHTML();
  assert.ok(h.includes('src="img/welcome-hero.jpg" alt=""'), 'hero photo is decorative');
  assert.ok(h.includes('class="kf-mark"') && h.includes('>Move with your people.</h1>') && h.includes('Log runs, lifts and meals. Your crew cheers you on.'));
  assert.match(h, /data-k4="wgo" data-mode="signup">Create account</);
  assert.match(h, /data-k4="wgo" data-mode="signin">Log in</);
  assert.ok(!h.includes('aria-roledescription="slide"'), 'no more three-slide carousel');
  assert.ok(h.includes('data-doc="privacy"'), 'legal links stay reachable');
  const sw = read('sw.js');
  assert.ok(sw.includes("'img/welcome-hero.jpg'"), 'hero is cached for offline start');
});

test('Splash is the Lap lockup animation with a static fallback for reduced motion', () => {
  const idx = read('index.html'), css = read('mono.css');
  assert.ok(idx.includes('<div class="kf-splash" aria-hidden="true"><svg class="kf-splash-mark"') && idx.includes('class="kf-splash-word"'));
  assert.ok(!idx.includes('<span>k</span><span>i</span>'), 'old letter-by-letter splash is gone');
  assert.ok(css.includes('@keyframes kf-lap-turn') && css.includes('@keyframes kf-lap-word'));
  assert.ok(css.includes('.kf-splash-mark,.kf-splash-mark .kf-mark-dot,.kf-splash-word{animation:none!important'));
});

test('Step header reads "1 of 4" like Figma 1.3, with "Step" kept for screen readers', async () => {
  const F = await import('../../src/ui4/core/forms.js');
  const h = F.stepHeader(1, 4, 'Sign up progress', 'toauth');
  assert.ok(h.includes('<span class="k-stepno"><span class="sr">Step </span>1 of 4</span>'));
  assert.ok(h.includes('aria-valuetext="Step 1 of 4"'));
});

test('Club · Crew (Figma 6.1): requests with Decline and Accept, the weekly nudge card, flat rows', async () => {
  const C = await import('../../src/ui4/crew.js');
  const rows = [
    { id: 'a', p: { name: 'Rohan Mehta', on: true, lastActive: '2026-12-04' } },
    { id: 'b', p: { name: 'Arjun Verma', lastActive: '2026-11-26' } },
    { id: 'c', p: { name: 'Kabir Singh', lastActive: '2026-12-02' } },
    { id: 'd', p: { name: 'Dev Shah', lastActive: '2026-11-20' } }];
  const v = C.crewView(rows, p => !!p.on, '2026-12-04');
  assert.deepEqual(v.quietWeek.map(x => x.id), ['d', 'b'], 'quiet 7 to 30 days, longest first; 2 days quiet is not counted');
  assert.equal(v.quiet.id, 'd', 'the single quietest friend is unchanged');
  const src = read('ui4/p4.js');
  // v6 nav (CREW-01): the weekly nudge card left; Nudge sits in each quiet friend's row; the top bar circle is My code.
  assert.ok(!src.includes('A nudge is a friendly ping') && src.includes('NAV.crewRowHTML(x,'));
  // v5.3.0 (audit F10): requests are answered in the Inbox; Crew shows one row that opens them.
  assert.ok(src.includes("inn.length + ' friend requests'") && src.includes("aria-label=\"My code\" ${act('mycode')}"));
  assert.ok(read('ui4/p6a.js').includes('>Decline</button><button'), 'Decline and Accept live in the Inbox');
  assert.ok(!src.includes('Add by @username'), 'the add pills live in ui6/nav.js');
  assert.ok(src.includes("page('Add friends'") && src.includes('placeholder="@username"') && src.includes('Friends scan to add you'));
});

test('Chats (Figma 9.1): pencil starts a message, search box, filter chips, rows with a blue unread mark', () => {
  const p4 = read('ui4/p4.js'), m = read('ui4/p4m.js');
  assert.ok(p4.includes("backHeadHTML({ title: 'Chats', backLabel: 'Back to Kin'") && p4.includes('aria-label="New message"') && p4.includes("icon('edit', 24)"));
  assert.ok(m.includes('placeholder="Search chats"') && m.includes("label: 'Filter chats'") && m.includes("act('cfind')"));
  assert.ok(m.includes('class="kx-unread" aria-hidden="true"') && m.includes('<span class="sr">, unread</span>'));
  assert.ok(!m.includes("small('Coming up', 'coming'"), 'the button row is gone from the list');
  assert.ok(m.includes("'Coming up', 'Plans and events you’re in', 'coming'"), 'Coming up stays reachable from New message');
});

test('Profile (Figma 10.1): three numbers (v5.8.1: the streak is on the photo), "N posts" grid head, and run/lift/text tiles', async () => {
  const P = await import('../../src/ui4/p2.js');
  const F = await import('../../src/ui4/feed.js');
  const h = P.profileStatsHTML(86, 24, 14);
  assert.ok(h.startsWith('<div class="kf-pnums">'));
  assert.ok(h.includes('<b class="num">86</b><small>posts</small>') && h.includes('<small>crew</small>') && h.includes('<b class="num">14</b><small>level</small>'));
  assert.ok(P.profileStatsHTML(1, 2).startsWith('<div class="k-pstats">'), 'the two-number form for other people is unchanged');
  assert.deepEqual(F.tileFacts({ kind: 'win', win: { type: 'run', dist: 8.1, sec: 2650 } }), { icon: 'run', val: '8.1 km', sub: 'Run · 44:10' });
  assert.deepEqual(F.tileFacts({ kind: 'win', win: { type: 'gym', exName: 'Bench press', kg: 60, reps: 5 } }), { icon: 'dumbbell', val: 'Bench press', sub: '60 kg × 5' });
  assert.equal(F.tileFacts({ kind: 'photo', text: 'hi' }), null);
  const g = P.myPostsHTML([{ id: 'a', kind: 'photo', at: 2, text: 'cubbon at 6 is unreal' }, { id: 'b', kind: 'win', at: 1, text: 'ran', win: { type: 'run', dist: 5, sec: 1500 } }], [], 'me');
  assert.ok(g.includes('<h2 class="k-sr">2 posts</h2>') && !g.includes('newest first')); // v5.0.2 (owner): the count stays for screen readers only
  assert.ok(g.includes('class="k-ptile-text">cubbon at 6 is unreal<'));
  assert.ok(g.includes('class="k-ptile-stat">') && g.includes('<b>5 km</b><small>Run · 25:00</small>'));
});

test('Track · Progress (Figma 8.2): compact streak card, Trends chips over a chart card, PR rows, Challenges with See all', () => {
  const p6 = read('ui4/p6.js');
  assert.ok(p6.includes("num(info.streak, info.streak === 1 ? 'active day' : 'active days'") && !p6.includes("'rest ' + (info.passes"), 'v6.4.0: active days, no rest passes');
  assert.ok(p6.includes('<summary>How streaks work</summary>'), 'the streak rules stay one tap away');
  assert.ok(p6.includes('class="kx-trend"') && p6.includes("label: 'What to chart'") && p6.includes("label: 'Range'"));
  assert.ok(p6.includes('<h2>Personal records</h2>') && p6.includes("['Challenges',") && p6.includes("act('chlist')") && p6.includes("act('repopen')"));
  assert.ok(p6.includes('export function myLevel()') && read('app.js').includes('const level=P6.myLevel(),'), 'Profile shows the XP level');
});

test('Settings (Figma 10.3): search box, You / People / App groups, version line; search hides rows that do not match', async () => {
  const s = read('ui4/settings.js');
  for (const w of ["setGroup('You'", "setGroup('People'", "setGroup('App'", "'Account and security'", "'Goals and targets'", "'Privacy and safety'", "'Close friends'", "'Notifications'", "'Units and display'", "'Help, feedback and legal'", 'placeholder="Search settings"', 'class="kf-setver">KinnFit']) assert.ok(s.includes(w), w);
  assert.ok(s.includes("'Your data'"), 'download / break / delete stays one tap from Settings');
  assert.ok(s.includes("navRow('go','flag','About and legal'"), 'About and legal moved inside Help');
  const P1 = await import('../../src/ui4/p1.js');
  const row = f => ({ dataset: { find: f }, hidden: false });
  const g1 = { rows: [row('account and security'), row('goals and targets')], hidden: false, querySelectorAll: function () { return this.rows; } };
  const g2 = { rows: [row('privacy and safety private')], hidden: false, querySelectorAll: function () { return this.rows; } };
  const none = { hidden: true };
  const root = { querySelectorAll: () => [g1, g2], querySelector: () => none };
  assert.equal(P1.filterSettings(root, 'privacy'), true);
  assert.equal(g1.hidden, true); assert.equal(g2.hidden, false); assert.equal(none.hidden, true);
  assert.equal(P1.filterSettings(root, 'zzz'), false); assert.equal(none.hidden, false);
  P1.filterSettings(root, ''); assert.equal(g1.hidden, false); assert.equal(g1.rows[1].hidden, false);
});

test('Communities (Figma 6.3) and chat (Figma 9.2): area pill, Filters, map button, Yours tiles; dark bubbles and a + in the composer', () => {
  const p5 = read('ui4/p5.js'), p8 = read('ui4/p8.js'), m = read('ui4/p4m.js'), css = read('mono.css');
  assert.ok(p5.includes("icon('map-pin', 18)") && p5.includes("act('clfilters')") && p5.includes("aria-label=\"${on ? 'Show the list' : 'Show the map'}\""));
  assert.ok(p5.includes("'This week near you'") && p5.includes('${P8.searchBoxHTML()}${near}') && p5.includes("kx-nearbtn kf-press\" ${act('clarea')}")) // v5.0.2 (owner): the header search finds communities; the area pill picks the area;
  assert.ok(p8.includes('<h2 id="kcmineh">Your clubs</h2>') && read('ui4/p5.js').includes("['mine', 'Yours']"), 'v5.9.0: Yours is a tab beside Discover');
  assert.ok(m.includes("aria-label=\"Send a photo\">${icon('plus', 24)}"));
  assert.match(css, /\.k4-bub,\.k4-bub\.mine\{[^}]*background:var\(--kf-surface-2\)!important/);
});

test('Water (5.9), Food day (5.7) and Run start (5.2) follow Figma', async () => {
  const f = read('ui4/p3f.js'), r = read('ui4/p3r.js'), css = read('mono.css');
  assert.ok(f.includes("cls: 'kf-water-ring'") && f.includes("' glasses'") && f.includes('250 ml each'));
  assert.ok(f.includes('class="kf-fring kf-press"') && f.includes('<span>Search food</span>') && f.includes("backIcon: 'close'"));
  const F = await import('../../src/ui4/p3f.js');
  {
    const w = F.weekStrip('2026-12-12', '2026-12-12');
    assert.equal((w.match(/class="kf-fday/g) || []).length, 7);
    assert.ok(w.includes('aria-current="date" disabled') && w.includes('<small>S</small><b class="num">12</b>'));
    assert.equal(F.ringPct(82, 110).toFixed(2), '0.75'); assert.equal(F.ringPct(200, 110), 1); assert.equal(F.ringPct(5, 0), 0);
  }
  assert.ok(r.includes('class="kf-startbtn kf-press"') && r.includes("'Tracking settings', 'r.opts'") && r.includes("case 'opts': return optsSheet();"));
  assert.ok(r.includes("case 'r.history': r.page = 'history'; r.sheet = null;"), 'the settings sheet closes when a page opens from it');
  assert.ok(css.includes('.k3-syncw:has(.k3-sync.is-ok){display:none}'));
});

test('Inbox (4.3) and comments (3.4) follow Figma', () => {
  const a = read('ui4/p6a.js'), f = read('ui4/feed.js'), p2 = read('ui4/p2.js'), css = read('mono.css');
  assert.ok(a.includes('<h1 class="kf-profhandle" tabindex="-1">Inbox</h1>') && a.includes('>Mark read</button>'));
  assert.ok(a.includes("['req', 'Requests' + (needs.length ? ' · ' + needs.length : '')], ['men', 'Mentions']"));
  assert.ok(a.includes("sect('Today', 0,") && a.includes("sect('Earlier', 0,") && a.includes('REG.clicks.alfilter'));
  assert.ok(a.includes('class="kf-btn-text kf-press" data-act="decline"') && a.includes('class="kf-pill kf-btn--primary kf-press" data-act="accept"'));
  assert.ok(f.includes('data-k2="cmtreply"') && f.includes('placeholder="Message"'));
  assert.ok(p2.includes("case 'cmtreply':"));
  assert.ok(css.includes('.k-cmtcount::before{content:"· "}') && css.includes('.k-cmtsheet{height:auto;'));
});

test('Friend profile (4.4) follows Figma and keeps Cheer in the menu', () => {
  const p4 = read('ui4/p4.js'), p2 = read('ui4/p2.js');
  assert.ok(p4.includes("page(p.username ? '@' + p.username : (p.name || 'Friend')") && p4.includes('class="kf-prof kf-prof--row kf-fprof"'));
  assert.ok(p4.includes("pill('chat', 'Message', 'dm', 'kf-pill--soft')") && p4.includes("pill('check', 'In your crew', 'fmenu', 'kf-btn-text')"));
  assert.ok(p4.includes("navRow('heart', 'Send a cheer'"), 'Cheer moved into the friend menu, not removed');
  assert.ok(p2.includes('<h2 class="k-sr">${n} ${n===1?\'post\':\'posts\'}</h2>')) // v5.0.2 (owner): the count is for screen readers only;
});

test('Kin Communities (v6 KIN-02, was Discover): stories on top, flat suggestion rows, community cards with See all', async () => {
  const p2 = read('ui4/p2.js'), c = read('ui4/p8c.js'), D = await import('../../src/ui4/discover.js');
  assert.ok(p2.includes('const mix=A.nav.communityMix(); body+=mix.head;') && !p2.includes("k.seg==='discover'") && !p2.includes("k.seg==='communities'"), 'v5.4: one Kin feed, no Crew | Communities switch');
  const h = D.suggestRowHTML([{ uid: 'b', via: ['a'] }], { cards: { b: { name: 'Meera Iyer' } }, pubs: { a: { name: 'Asha K' } }, face: () => '<i></i>', online: true });
  assert.ok(h.includes('<h2>People you may know</h2>') && h.includes('class="kf-pill kf-pill--soft kf-press"') && h.includes('<small>Friends with Asha</small>'));
  assert.ok(h.includes('data-k2="suggx"'), 'hiding a suggestion still works');
  assert.ok(c.includes('class="kf-ccard-btn kf-press"') && c.includes('<div class="kcr-sechead"><h2>Communities near you</h2>${go}</div>'));
  assert.ok(read('ui4/discover.js').includes('<h2>From public accounts</h2>'), 'no false "near you" on public posts');
});

test('New post (5.10): × / New post / Post, photo beside the words, Add chips, chip audience, no emoji', () => {
  const app = read('app.js'), css = read('mono.css');
  const s = app.slice(app.indexOf('function achieveSheet(s){'), app.indexOf('function openStoryCompose(){'));
  assert.ok(s.includes('<h2>New post</h2><button type="submit" form="winform" class="kf-nppost kf-press"'));
  assert.ok(s.includes('<span class="kf-nplabel" id="kfnpadd">Add (optional)</span>') && s.includes('data-act="winphoto">${K_ICON(\'image\',16)}Photo</button>'));
  assert.ok(s.includes('class="kf-npnote">${av(U.uid,myName(),40)}'));
  assert.ok(!/[📷🖼🏆]/u.test(s), 'no emoji icons in the compose sheet');
  assert.ok(s.includes("data-act=\"winsaveonly\">Save without posting</button>"), 'Save without posting stays');
  assert.ok(css.includes('.kf-npform .k-aud-group{flex-direction:row!important}'));
});

test('Food search and portion (5.8): Cancel, chips, round +, name and Add on top, toast wide enough', async () => {
  const f = read('ui4/p3f.js'), kit = read('ui4/kit.js'), css = read('mono.css');
  assert.ok(f.includes('class="kf-searchfield kf-fsearch"') && f.includes("K.act('f.qclear')}>Cancel</button>") && f.includes("['mine', 'My foods']"));
  assert.ok(f.includes("case 'qclear':"));
  assert.ok(f.includes("return K.sheet(fd.name, inner,") && f.includes('<button type="submit" form="k3pform" class="kf-nppost kf-press"'));
  assert.ok(kit.includes("${o.right || iconBtn('close', 'Close', 'sheetclose')}"));
  const K = await import('../../src/ui4/kit.js');
  assert.ok(K.sheet('T', '').includes('aria-label="Close"'), 'sheets keep their close button by default');
  assert.ok(css.includes('.k-toast,.toast{width:max-content;max-width:min(92vw,520px)!important}'));
});

test('Workout start (5.5): × Workout +, templates with Start, "Or" rows keep every tool', () => {
  const w = read('ui4/p3w.js');
  assert.ok(w.includes('<h2>Your templates</h2>') && w.includes('<h2>Or</h2>'));
  assert.ok(w.includes("K.act('w.starttpl', { id: t.id })} aria-label=\"Start ${esc(t.name)}\">Start</button>"));
  assert.ok(w.includes("right: full ? '' : K.iconBtn('plus', 'New routine', 'w.newtpl')"));
  for (const k of ['w.startempty', 'w.repeat', 'w.warm', 'w.interval', 'w.restset', 'w.past', 'w.history']) assert.ok(w.includes(`'${k}')`), k);
});

test('Live run (5.3): status line, huge number, round Pause / Resume and hold-to-finish', () => {
  const r = read('ui4/p3r.js'), css = read('mono.css');
  assert.ok(r.includes("${paused ? 'Paused' : 'Live'} · <span id=\"k3gpschip\">"));
  assert.ok(!r.includes('crew can see'), 'never claims the crew can watch the run live');
  assert.ok(r.includes('class="kf-roundbtn kf-press" ${K.act(\'r.pause\')} aria-label="Pause"') && r.includes("K.act('r.resume2')} aria-label=\"Resume\""));
  assert.ok(r.includes('id="k3finish" data-act="k3" data-k3="r.finish" aria-describedby="k3finhelp" aria-label="Finish"'));
  assert.ok(css.includes('@media (prefers-reduced-motion:reduce){.kf-livedot{animation:none}}'));
});

test('Community (7.1) and event (7.3): icon band, title block, Joined / Chat / Members and I’m in / Chat / Calendar', () => {
  const c = read('ui4/p8.js'), e = read('ui4/p5.js'), css = read('mono.css'), cv = read('ui4/cover.js'); // v5.0.2: the band is in cover.js (cover photo or icon)
  assert.ok(cv.includes('kf-chero') && c.includes('CV.heroHTML(c.cover') && c.includes('kf-cact'));
  assert.ok(e.includes('CV.heroHTML(h.cover') && e.includes('clchat') && e.includes('clcal'));
  assert.ok(css.includes('.kf-chero'));
});

test('Club filters (6.5): Area, Distance, Activity, When, Reset, and "Show N" counts events and communities', () => {
  const e = read('ui4/p5.js'), x = read('ui4/p4x.js');
  assert.ok(e.includes('clfreset') && e.includes('kl-farea'));
  assert.ok(e.includes('X.discoverRows().length + P8.nearClubs().length'), 'Show N counts everything the list shows');
  assert.ok(x.includes('export function sheet(title, inner, sub, right)'));
});

test('Live workout (5.6): Finish top right, quiet time line, square ticks, rest pill floats', () => {
  const w = read('ui4/p3w.js'), css = read('mono.css');
  assert.ok(w.includes("right: `<button type=\"button\" class=\"kf-nppost kf-press\" ${K.act('w.finish')}>Finish</button>`"));
  assert.ok(w.includes('class="kf-wlive"') && !w.includes('k3-timerbar'));
  assert.ok(css.includes('.k3-tick.is-on{background:var(--kf-text)!important'));
});

test('History (8.3): Monday-first month with dots, each day once in its heading', async () => {
  const w = read('ui4/p3w.js');
  assert.ok(!w.includes("${s.date !== today() ? ', ' + esc(dayShort(s.date)) : ''}"), 'the date is no longer printed twice');
  const src = w.slice(w.indexOf('export function monthGrid'), w.indexOf('export const histDate'));
  assert.ok(src.includes("['M', 'T', 'W', 'T', 'F', 'S', 'S']") && src.includes('(first.getDay() + 6) % 7'), 'weeks start on Monday');
  assert.ok(src.includes("K.act('w.hday', { day: k })"), 'workout days open that day');
});

test('Challenges (8.4, 8.5): Active / Past, cards with a bar and faces, Ideas prefill the form, big total with rank', () => {
  const p = read('ui4/p6.js'), css = read('mono.css');
  assert.ok(p.includes("[['active', 'Active'], ['past', 'Past']]") && p.includes('class="kf-chcard kf-press"'));
  assert.ok(p.includes("REG.clicks.chidea = b => { const i = CH_IDEAS[+b.dataset.i]; if (!i) return; REG.clicks.chnew();"), 'ideas go through the normal new-challenge checks');
  assert.ok(p.includes('class="kf-chhero"') && p.includes("' · you’re ' + ord(myRow.rank)"));
  assert.ok(css.includes('.kf-mono-hide{display:none!important}'));
});

test('Chats (9.3, 9.4, 9.6): Make a plan with Send, floating message menu, Group info rows and Edit', () => {
  const m = read('ui4/p4m.js'), css = read('mono.css');
  assert.ok(m.includes("page(edit ? 'Edit plan' : 'Make a plan', `<form id=\"kcplanf\"") && m.includes('<button type="submit" form="kcplanf" class="kf-nppost kf-press"'));
  assert.ok(m.includes('<div class="kf-msgact" hidden></div>') && css.includes('.k-sheet:has(.kf-msgact)'));
  assert.ok(m.includes("return page('Group info',") && m.includes("REG.clicks.gedit = () =>"));
  for (const k of ['chatmute', 'ginvpick', 'groupreport', 'gleave', 'renamego', 'nickgo', 'gmember']) assert.ok(m.slice(m.indexOf('REG.views.ginfo'), m.indexOf('REG.clicks.renamego')).includes(k), 'group info keeps ' + k);
});

test('v5.0.1: every Create/Track (k3) button names an action the k3 router handles', () => {
  const fs2 = { readdirSync: d => readdirSync(new URL(d.replace('src/', '') + '/', SRC)) };
  const files = fs2.readdirSync('src/ui4').filter(f => f.endsWith('.js')).map(f => 'ui4/' + f).concat(['app.js']);
  const bad = [];
  for (const f of files) { const s = read(f); for (const m of s.matchAll(/data-act="k3" data-k3="([\w.-]+)"/g)) if (!/^(log|back|close|sheetclose|sync|[fwr]\..+)$/.test(m[1])) bad.push(f + ': ' + m[1]); }
  assert.deepEqual(bad, [], 'k3 only routes log, back, close, sheetclose, sync and f./w./r. actions');
});

test('v5.0.1: fixes from the full app test', () => {
  const css = read('mono.css'), app = read('app.js'), p8 = read('ui4/p8.js'), feed = read('ui4/feed.js');
  assert.ok(css.includes('.k-switch[aria-checked="true"] i{background:var(--kf-ink)!important}'), 'an ON switch shows a dark knob, not white on white');
  assert.ok(css.includes('.switch[aria-checked="true"]{background:var(--kf-text)!important}'), 'old switches are monochrome too');
  assert.ok(app.includes("d.kcal===0&&left.length===goals.length?'Nothing logged yet today."), 'never says nothing logged when a goal is done');
  assert.ok(app.includes("(wname==='Workout'?'':wname+' · ')+wmin+' min'"), 'no "Workout · Workout"');
  assert.ok(app.includes("if(b.closest('.kf-create')&&view.sheet){ view.sheet=null; renderLayer(); }"), 'Create closes before opening a Club page');
  assert.ok(p8.slice(p8.indexOf('REG.sheets.kcmore'), p8.indexOf('REG.clicks.kcownercard')).includes("act('kcleave'"), 'Joined menu can leave');
  assert.ok(!feed.includes('kf-search-btn'), 'v5.0.2 (owner): Kin has no search button');
  assert.ok(feed.includes("if(!parts.length) return '';"), 'no bare "Comment" line under posts');
});

test('v5.0.1: a words-only post is allowed (Figma 4.4: photo optional) and has no photo key', () => {
  const app = read('app.js'), p2 = read('ui4/p2.js'), feed = read('ui4/feed.js');
  assert.ok(!app.includes("if(!hasPhoto&&!ach){ err.textContent='Add a photo, or add an achievement.'"), 'no longer refuses words alone');
  assert.ok(app.includes("if(!hasPhoto&&!ach&&!note){ err.textContent='Write something, or add a photo or an achievement.'"), 'an empty post is still refused');
  assert.ok(app.includes('A story needs a photo.'), 'a story still needs a photo');
  assert.match(p2, /export function textEvent\(note,aud\)\{ return \{kind:'win',text:String\(note\|\|''\)\.slice\(0,116\),aud:/);
  assert.ok(!/export function textEvent[^\n]*photo/.test(p2), 'no photo key, so the rules (photo optional) accept it');
  assert.ok(feed.includes("k!=='photo'&&!(k==='win'&&!ev.win)"), 'a words-only post is not labelled Win');
});

test('v5.0.1: Settings > Notifications opens the full page, and Back returns to Settings', () => {
  const set = read('ui4/settings.js'), p6a = read('ui4/p6a.js');
  assert.ok(set.includes(`setRow('kc','bell','Notifications','',c.pushOn?'On':'Off',' data-kc="alsetfromset"')`));
  assert.ok(p6a.includes('REG.clicks.alsetfromset') && p6a.includes("REG.leaves.alset = t => { if (t && t.fromSet)"));
});

test('v5.0.1: Add friends finds crew by name and shows People you may know; Discover shows loading cards', () => {
  const p4 = read('ui4/p4.js'), p2 = read('ui4/p2.js'), p8c = read('ui4/p8c.js');
  assert.ok(p4.includes('export function friendMatches(q)') && p4.includes('aria-label="In your crew"'));
  assert.ok(p4.includes("${REG.pymk ? REG.pymk() : ''}") && p2.includes('REG.pymk=()=>'));
  assert.ok(p8c.includes('(ks.loading || !ks.nearAt)) return') && p8c.includes('kf-ccard--skel'));
});

test('v5.0.1: Active today says what a friend did; requests show mutual friends', async () => {
  const C = await import('../../src/ui4/crew.js');
  const now = new Date(2026, 11, 12, 18, 0).getTime(), at = new Date(2026, 11, 12, 7, 42).getTime();
  assert.equal(C.todayLine({ at, win: { type: 'run', dist: 5.2 } }, now), 'Ran 5.2 km · 7:42 am');
  assert.equal(C.todayLine({ at: { seconds: at / 1000 }, win: { type: 'gym' } }, now), 'Strength workout · 7:42 am');
  assert.equal(C.todayLine({ at: at - 864e5, win: { type: 'run', dist: 5 } }, now), '', 'yesterday is not today');
  assert.equal(C.todayLine({ at, text: 'hello' }, now), '', 'a words-only post says nothing about moving');
  assert.equal(C.mutualN({ private: false, pals: ['a', 'b', 'c'] }, ['a', 'c', 'x']), 2);
  assert.equal(C.mutualN({ private: true, pals: ['a'] }, ['a']), 0, 'a private card shares no friends');
});

test('v5.0.1: smaller Figma fixes', () => {
  const css = read('mono.css'), feed = read('ui4/feed.js'), p6 = read('ui4/p6.js'), p5 = read('ui4/p5.js'), p8c = read('ui4/p8c.js');
  assert.ok(feed.includes('<span class="k-story-name">Your day</span>'), 'your story is "Your day"');
  assert.ok(p6.includes("page('Monthly report', reportCard())") && css.includes('.kf-replines li::marker{content:none}'));
  assert.ok(p5.includes("'Near ' + String(c.label).split(',')[0]"), 'area chip shows the area only');
  assert.ok(!p8c.includes('👏') && p8c.includes("icon('cheer', 18)"), 'community clap is an icon, not an emoji');
  assert.ok(css.includes('.kf-well{background:var(--kf-surface-3)!important}'));
});

test('v5.0.1 (owner): post photos are saved and shown square; stories are saved 9:16 and fill the screen', () => {
  const app = read('app.js'), css = read('mono.css');
  const m = app.match(/function cropBox\(w,h,ratio\)\{[^\n]*\}/); assert.ok(m, 'cropBox exists');
  const cropBox = new Function('return ' + m[0])();
  assert.deepEqual(cropBox(2000, 1000, 1), { x: 500, y: 0, w: 1000, h: 1000 }, 'a wide photo keeps its middle square');
  assert.deepEqual(cropBox(1000, 2000, 1), { x: 0, y: 500, w: 1000, h: 1000 }, 'a tall photo keeps its middle square');
  assert.deepEqual(cropBox(2000, 1000, 9 / 16), { x: 719, y: 0, w: 563, h: 1000 }, 'a story is phone-shaped');
  assert.ok(app.includes('const story=m!==\'post\';shrinkImage(f,{hq:true,full:true,ratio:story?STORY_RATIO:POST_RATIO})'), 'camera and gallery crop a story 9:16 and a post square (v5.0.2: one camera for both)');
  assert.ok(app.includes('ratio:view.sheet&&view.sheet.story?STORY_RATIO:POST_RATIO'), 'post photo picker crops square');
  assert.ok(css.includes('.kf-post .k-postphoto{width:calc(100% + 32px);max-width:none;margin:0 -16px;border-radius:0;aspect-ratio:1/1;'), 'feed shows posts square');
  assert.ok(!css.includes('aspect-ratio:390/250'), 'no more half-height strip');
  assert.ok(css.includes('.k-sv-photo{width:100%!important;height:100%!important;object-fit:cover!important}'), 'story fills the viewer');
});

test('v5.0.1 (owner): opening the app keeps the skeleton until the feed and its first photos are ready', async () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes('Date.now()-t0<FEED_SHOW_MAX) return;'), 'no half-filled feed after 0.7 s any more');
  assert.ok(p2.includes('saveCache(); if(!so.feedLoaded) await warmPhotos(so.feed);'), 'photos are decoded before the feed shows');
  const P2src = p2.match(/export function warmPhotos\(rows,o=\{\}\)\{[\s\S]*?\n\}/)[0];
  const warmPhotos = new Function('PHOTO_WARM_MAX', 'PHOTO_WARM_N', 'photoSrc', 'return ' + P2src.replace('export ', ''))(2500, 4, s => s);
  let decoded = 0; class Img { decode() { decoded++; return Promise.resolve(); } }
  const ph = 'data:image/jpeg;base64,AAAA';
  await warmPhotos([{ photo: ph }, { text: 'words' }, { photo: ph }, { photo: ph }, { photo: ph }, { photo: ph }], { Image: Img });
  assert.equal(decoded, 4, 'only the first 4 photos are waited for');
  class Slow { decode() { return new Promise(() => {}); } }
  const t = Date.now(); await warmPhotos([{ photo: ph }], { Image: Slow, wait: 50 }); assert.ok(Date.now() - t < 1000, 'a photo that never decodes does not hold the feed');
});
