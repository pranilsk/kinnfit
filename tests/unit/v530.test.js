// v5.3.0: fixes from the experience audit of 18 Dec 2026 (docs/audits/EXPERIENCE-AUDIT-2026-12-18.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('F1: a first open with no profile and no date of birth does not claim a code (the rules refuse it); it waits for setup', () => {
  const a = read('app.js');
  assert.ok(a.includes("social.myCode=(u.code&&u.codeV===2)?u.code:(saved?await claimCode(u.code):'');"), 'no claim unless the account record exists');
  assert.ok(a.includes("try{await fb.set(`users/${U.uid}`,u,true);saved=true;}catch(e){}"), 'a failed recovery write does not count as saved (no stray codes)');
  assert.match(a, /fb\.watchDoc\(`users\/\$\{U\.uid\}`,u=>\{if\(!u\|\|deleting\)return;\n?\s*(if\(u\.deleting===true\)\{[^\n]*\n\s*)?laterCode\(u\);/, 'the code is claimed once the profile exists'); // QA swarm D-01: a deleting:true record stops first, then the code claim
  assert.ok(a.includes('function laterCode(u){if(social.myCode||codeBusy||!u||!u.dob)return;'), 'only with a dob, once at a time');
});

test('F1: two auth events in a row run one load, not two; another account gets its own load', async () => {
  const a = read('app.js'), i = a.indexOf('let loadP=null'), line = a.slice(i, a.indexOf('\n', a.indexOf('function loadAll(){', i)));
  let runs = 0, release; const env = { U: { uid: 'a' } };
  const make = new Function('loadAllNow', 'env', 'setTimeout', 'with (env) {' + line + '\nreturn loadAll; }');
  const loadAll = make(() => { runs++; return new Promise(r => { release = r; }); }, env, () => 0);
  const p1 = loadAll(), p2 = loadAll();
  assert.equal(runs, 1, 'second call joins the first');
  assert.equal(p1, p2);
  env.U = { uid: 'b' }; loadAll(); assert.equal(runs, 2, 'a different account never reuses the first load');
  release(); await new Promise(r => setImmediate(r));
  loadAll(); assert.equal(runs, 3, 'a later load (Try again) runs again');
  release();
});

test('F2: changing a member role asks first', () => {
  const p8 = read('ui4/p8.js'), at = p8.indexOf('REG.clicks.kcrole'), body = p8.slice(at, p8.indexOf('REG.clicks.kcremove', at));
  assert.ok(body.indexOf('confirmDialog(') > 0 && body.indexOf('confirmDialog(') < body.indexOf('fb().update('), 'confirm comes before the write');
  assert.ok(body.includes("'Admins can remove posts, pin and add events.'"));
});

test('F3: popups stay glass but are .84 opaque, and solid when the phone asks for less transparency', () => {
  const css = read('mono.css');
  assert.ok(css.includes('html:root:root{--kf-pop-glass:rgba(22,22,21,.84);'));
  assert.ok(!css.includes('--kf-pop-glass:rgba(22,22,21,.62);'));
  assert.match(css, /@media \(prefers-reduced-transparency:reduce\)\{\.kf-sheet,\.k-sheet,\.sheet:not\(\.sheet--story\),\.k-dialog,\.kf-menu,\.k-menu\{background:var\(--kf-surface/);
});

test('F4 and F22: reduced motion is near zero; tab switches fade 150 ms only when motion is allowed', () => {
  const css = read('mono.css'), a = read('app.js');
  assert.ok(!css.includes('*{animation-duration:100ms!important;transition-duration:100ms!important'));
  assert.ok(css.includes('transition-duration:.01ms!important'));
  assert.ok(a.includes("applyTheme(); normTab(); queueMicrotask(tabFade);"));
  const f = a.slice(a.indexOf('function tabFade(){'), a.indexOf('\n', a.indexOf('function tabFade(){')));
  assert.ok(f.includes("matchMedia('(prefers-reduced-motion: reduce)').matches)return;") && f.includes('{duration:150,') && f.includes('{opacity:.4},{opacity:1}'));
});

test('F5: community posts say Cheer, not Clap', () => {
  const s = read('ui4/p8c.js');
  assert.ok(!/Clap for this|Take back your clap|read and clap/.test(s));
  assert.ok(s.includes("'Take back your cheer' : 'Cheer'") && s.includes('You can read and cheer.'));
});

test('F7 and F8: Create › Challenge starts a new one; Create › Plan asks who it is with, then opens the plan form', async () => {
  const SH = await import('../../src/ui4/shell.js'), s = SH.logSheetHTML({ online: true });
  assert.ok(s.includes('data-act="kc" data-kc="chcreate"') && !s.includes('data-act="openchallenges"'));
  assert.ok(s.includes('data-act="kc" data-kc="planpick"') && !s.includes('data-tab="chats"'));
  const p6 = read('ui4/p6.js'), m = read('ui4/p4m.js');
  assert.ok(p6.includes("push({p: 'chlist'}); REG.clicks.chnew(); };"), 'back from the form lands on Challenges');
  assert.ok(m.includes("REG.views.planpick") && m.includes("REG.clicks.planwith = b => { const id = b.dataset.id; if (!id) return; openChat(id); if (st.ch && st.ch.id === id) REG.clicks.plannew({ dataset: { id } }); };"));
});

test('F9: leaving the map does not log the expected download cancel as an error', () => {
  const a = read('app.js'), p5 = read('ui4/p5.js');
  assert.ok(a.includes("window.addEventListener('unhandledrejection',e=>{const r=e&&e.reason;if(r&&r.name==='AbortError')e.preventDefault();});"));
  assert.ok(p5.includes('if (cs.mapEl !== inner) { try { m.remove(); } catch (e) { /* gone */ } return; }'));
});

test('F10: requests live in the Inbox; Crew shows one row that opens them', () => {
  const p4 = read('ui4/p4.js');
  assert.ok(!p4.includes('function reqRowMono('), 'no second set of Accept/Decline in Crew');
  assert.ok(p4.includes("inn.length === 1 ? '1 friend request' : inn.length + ' friend requests'") && p4.includes("'seg', { v: 'requests' })"));
});

test('F11: Report and Block on a stranger’s profile are in the ⋯ menu', () => {
  const p4 = read('ui4/p4.js');
  assert.ok(!p4.includes(`<div class="k4-linkrow">\${small('Report', 'reportperson'`));
  assert.ok(p4.includes("ibtn('more', 'Options', 'personmore', { uid })") && p4.includes('{ right: strangerMenu(t.uid) }') && p4.includes('REG.sheets.personmore'));
});

test('F12: the workout summary celebrates, compares with last time and shows the streak', () => {
  const w = read('ui4/p3w.js'), a = read('app.js');
  assert.ok(w.includes('function moreHTML(s, wk, prev)') && w.includes('more volume than last time') && w.includes('-day streak'));
  assert.ok(w.includes('A().confetti && A().confetti()'), 'one-time celebration (confetti skips itself under reduced motion)');
  assert.ok(w.includes('const past = !!w.past; clearActive(); draw();'), 'reads the workout before clearActive empties it (it threw before)');
  assert.ok(a.includes('countArea,confetti,activity,hasBadWords'), 'Track can read the streak');
});

test('F13-F19, F24-F26: tap areas, Send, links, checkboxes, landscape, tile labels', () => {
  const css = read('mono.css');
  assert.ok(css.includes(".kf-seg-btn::after,.k-seg>button::after,.kf-btn-text::after,.k-chip::after{content:'';position:absolute;inset:-6px -2px}"));
  assert.ok(css.includes('.k4-composer:has(.k4-ta:placeholder-shown) .k4-send{opacity:.38;pointer-events:none}'));
  assert.ok(css.includes('a.k-link,.k5-tips a,.k-help a,.k-banner a{padding:8px 0}'), 'inline links get a taller tap band and still wrap');
  assert.ok(css.includes('@media (orientation:landscape) and (max-height:430px){.k-stories{display:none!important}'));
  assert.ok(css.includes('.kf-ccirc-l{white-space:normal!important'));
});

test('F17: Share falls back to copying the link when the share sheet is not available', () => {
  const p4 = read('ui4/p4.js');
  assert.ok(p4.includes("if (navigator.share) { try { await navigator.share({ title: 'KinnFit', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }"));
  assert.ok(p4.includes("REG.clicks.sharecode = () => shareOrCopy(") && p4.includes("REG.clicks.invshare = b => shareOrCopy("));
});

test('F20: one wording for deleting a post', () => {
  const s = read('ui4/p8c.js');
  assert.ok(!s.includes("'Remove this post?'") && s.includes("confirmLabel: 'Delete post', cancelLabel: 'Keep post'"));
});

test('F21: focus goes back to the opener when a sheet closes', () => {
  const a = read('app.js');
  assert.ok(a.includes('(function sheetFocus(){') && a.includes('el.focus({preventScroll:true})'));
});

test('F23: your own avatar uses your name, not "You"', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(!p2.includes('face:(id,n)=>A.av(id,n,40)') && p2.includes('face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40)'));
});

test('Site: HSTS header and a real 404 page', () => {
  const h = read('_headers'), nf = read('404.html');
  assert.match(h, /\n  Strict-Transport-Security: max-age=31536000\n/);
  assert.ok(nf.includes('<title>Page not found · KinnFit</title>') && nf.includes('<a href="/">Open KinnFit</a>') && !nf.includes('<script'));
});

test('F1: About you asks for the birthday when the sign-up record never saved, with the same 18+ check', async () => {
  const ST = await import('../../src/ui6/start.js'), st = read('ui6/start.js');
  const h = ST.aboutHTML({ err: {}, act: '', needDob: true }, null);
  assert.ok(h.includes('id="st-dob"') && h.includes('type="date"') && h.includes('data-stin="sdob"') && h.includes('adults 18 and over'));
  assert.ok(!ST.aboutHTML({ err: {}, act: '' }, null).includes('id="st-dob"'), 'not asked when it is known');
  assert.ok(st.includes("s.needDob = !(S.pendingDob || A.ls.get('kinn-dob-' + A.getU().uid));"), 'v5.3.1: the saved birthday is per account');
  assert.ok(st.includes("if (b.minor || AUTH.underageLocked(A.ls)) {"), 'under 18 (or locked) is refused');
  assert.ok(st.includes("await f.set('users/' + uid, S.hasUserDoc ? {dob, adult: true} : {termsVersion: A.TERMS_VERSION, termsAcceptedAt: f.now(), adult: true, dob, createdAt: f.now()}, true);"), 'missing record written whole; an existing one keeps its terms acceptance and join date');
});

test('code review: loads are per account and time-limited; a failed recovery write still gets the record written in setup; every stranger card keeps Report/Block', () => {
  const a = read('app.js'), st = read('ui6/start.js'), p4 = read('ui4/p4.js');
  assert.ok(a.includes('if(loadP&&loadUid===id)return loadP;'), 'a load is reused only for the same account');
  assert.ok(a.includes('new Promise(r=>setTimeout(r,60000))'), 'a stuck load stops blocking new ones after 60 s');
  assert.ok(a.includes("if(gone())return;\n    S=emptyState();"), 'no state from another account');
  assert.ok(a.includes("if(gone())return; // code review: never start one account"), 'no listeners for another account');
  assert.ok(st.includes('if (s.needDob || !S.hasUserDoc) {'), 'setup writes the record when boot could not');
  assert.ok(p4.includes("{ right: lk.state === 'found' ? strangerMenu(lk.uid) : '' }"), 'Add friends result has the menu');
  assert.ok(p4.includes("{ right: body ? '' : strangerMenu(L.uid) }"), 'invite page has the menu');
  assert.ok(p4.includes('{ right: strangerMenu(t.uid) }'), 'profile has the menu');
});
