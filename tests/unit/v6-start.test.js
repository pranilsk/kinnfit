// v6 · START: sign-up and onboarding (START-01…05). Pure helpers and markup from src/ui6/start.js, plus the hooks in p1.js / app.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ST from '../../src/ui6/start.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const fakeF = { now: () => 'NOW' };
const REF = '2026-12-15';

test('START-01: promise line, two 44 px actions, legal links; invite banner names the inviter; offline disables the buttons', () => {
  const h = ST.welcomeHTML({});
  assert.ok(h.includes('Track your fitness. Do it with your people.'));
  assert.match(h, /data-v6="start:create"[^>]*>.*Create account/s);
  assert.match(h, /data-v6="start:signin"[^>]*>.*I have an account/s);
  assert.ok(h.includes('data-doc="terms"') && h.includes('data-doc="privacy"') && h.includes('data-doc="guidelines"'));
  assert.ok(!h.includes('st-invite'));
  const inv = ST.welcomeHTML({ invite: true, inviter: 'Rohan' });
  assert.ok(inv.includes('<b>Rohan</b> invited you'));
  assert.ok(ST.welcomeHTML({ invite: true }).includes('A friend invited you'));
  const off = ST.welcomeHTML({ off: true });
  assert.ok(off.includes('You’re offline') && (off.match(/disabled aria-disabled="true"/g) || []).length === 2);
});

test('the inviter name from a link is cleaned hard and never impersonates the team', () => {
  assert.equal(ST.cleanInviter('rohan'), 'Rohan');
  assert.equal(ST.cleanInviter('Rohan Kumar'), 'Rohan');
  assert.ok(!/[<>"]/.test(ST.cleanInviter('"><script>')));
  assert.equal(ST.cleanInviter('KinnFit'), '');
  assert.equal(ST.cleanInviter('Admin'), '');
  assert.equal(ST.cleanInviter('Support team'), '');
  assert.equal(ST.cleanInviter(''), '');
  assert.equal(ST.inviteLink('https://kinnfit.com', 'ABC12345', 'Asha'), 'https://kinnfit.com/?add=ABC12345&by=Asha');
  assert.equal(ST.inviteLink('https://kinnfit.com', 'ABC12345', 'Official'), 'https://kinnfit.com/?add=ABC12345');
});

test('START-02: one screen with name, @username, email, password, birthday and one consent row with 18+', () => {
  const h = ST.signupHTML({ name: '', uname: '', email: '', pw: '', dob: '', ok: false, err: {} }, {});
  for (const id of ['su-name', 'su-un', 'su-email', 'su-pw', 'su-dob', 'su-ok']) assert.ok(h.includes(`id="${id}"`), id);
  assert.ok(h.includes('type="date"') && h.includes('autocomplete="bday"'));
  assert.ok(h.includes('and I’m 18 or older.'), 'age statement in the consent row');
  assert.ok(h.includes('data-k4="legal" data-doc="terms"') && h.includes('data-doc="guidelines"'));
  assert.ok(h.includes('Step 1 of 3') && h.includes('data-stform="signup"'));
  assert.ok(!h.includes('data-k4in'), 'its own inputs, so the old 3-step handlers stay out');
});

test('@username: rules, live messages and three suggestions when taken', () => {
  assert.equal(ST.unameMsg('ab', '').bad, true);
  assert.equal(ST.unameMsg('kinnfit_x', '').text, 'That name is reserved.');
  assert.equal(ST.unameMsg('asha', 'taken').bad, true);
  assert.equal(ST.unameMsg('asha', 'free').text, '@asha is free.');
  assert.equal(ST.unameMsg('asha', 'ok').bad, false);
  const s = ST.suggestNames('asha', 'Asha', 7);
  assert.equal(s.length, 3); assert.ok(s.every(n => /^[a-z0-9_]{3,20}$/.test(n) && n !== 'asha'));
  assert.equal(new Set(s).size, 3);
  assert.ok(ST.suggestNames('a_very_long_username', 'X', 3).every(n => n.length <= 20));
  const h = ST.signupHTML({ name: 'Asha', uname: 'asha', unSt: 'taken', seed: 7, email: '', pw: '', dob: '', ok: false, err: {} }, {});
  assert.ok(h.includes('@asha is taken. Try one of these:'));
  assert.equal((h.match(/data-v6="start:sugg"/g) || []).length, 3);
});

test('sign-up checks every field at once; under 18 stops with nothing saved', () => {
  const bad = n => /kinnfit|admin/i.test(n);
  const r = ST.checkSignup({ name: '', uname: 'x', email: 'nope', pw: 'short', dob: '', ok: false }, bad, REF);
  assert.deepEqual(Object.keys(r.err).sort(), ['dob', 'email', 'name', 'ok', 'pw', 'uname']);
  assert.equal(ST.checkSignup({ name: 'Admin', uname: 'asha', email: 'a@b.co', pw: '12345678', dob: '1990-01-01', ok: true }, bad, REF).err.name, 'Please use your own first name.');
  assert.ok(ST.checkSignup({ name: 'Asha', uname: 'asha', unSt: 'taken', email: 'a@b.co', pw: '12345678', dob: '1990-01-01', ok: true }, bad, REF).err.uname);
  const ok = ST.checkSignup({ name: 'Asha', uname: 'asha_runs', email: 'a@b.co', pw: '12345678', dob: '1996-03-12', ok: true }, bad, REF);
  assert.deepEqual(ok.err, {}); assert.equal(ok.dob, '1996-03-12');
  assert.equal(ST.checkSignup({ name: 'Kid', uname: 'kid_x', email: 'a@b.co', pw: '12345678', dob: '2010-03-12', ok: true }, bad, REF).minor, true);
  assert.equal(ST.checkBirthday('2008-12-15', REF).ok, true, 'exactly 18 today');
  assert.equal(ST.checkBirthday('2008-12-16', REF).minor, true);
});

test('the sign-up document keeps the consent record, public with birthday on by default (v5.2.1, owner), with the chosen @username until verify', () => {
  const d = ST.signupDoc(fakeF, '2026-12-12', '1996-03-12', 'asha_runs', 'RHN12345');
  assert.equal(d.termsVersion, '2026-12-12'); assert.equal(d.adult, true); assert.equal(d.dob, '1996-03-12');
  assert.deepEqual(d.consent, { terms: true, version: '2026-12-12', at: 'NOW', adult: true, showBirthday: true, publicProfile: true, productEmail: false });
  assert.equal(d.private, false); assert.equal(d.marketing, false, 'marketing email needs a clear yes'); assert.equal(d.shareBday, true);
  assert.equal(d.wantUsername, 'asha_runs'); assert.equal(d.inviteCode, 'RHN12345');
  assert.ok(!('username' in d) && !('usernameChangedAt' in d), 'the rules guard username; it is claimed after verify');
});

test('START-03: goal pills, 64 px tiles, activity toggle and a live plan card', () => {
  const s = { goal: 'lose', sex: 'f', h: '165', w: '64', act: '2', err: {} };
  const T = { kLo: 1580, kHi: 1710, p: 115, floor: 1350, capped: true };
  const h = ST.aboutHTML(s, T);
  assert.equal((h.match(/data-v6="start:goal"/g) || []).length, 3);
  assert.ok(h.includes('aria-pressed="true"') && h.includes('Lose weight'));
  assert.ok(h.includes('id="st-sex"') && h.includes('id="st-h"') && h.includes('id="st-w"'));
  assert.ok(h.includes('class="kf-seg"') && (h.match(/data-v6="start:act"/g) || []).length === 4);
  assert.ok(h.includes('1,580') && h.includes('115') && h.includes('8 glasses') && h.includes('150 active min a week'));
  assert.ok(!h.includes('Not medical advice'), 'no health note above the floor');
  assert.ok(ST.planCardHTML({ kLo: 1200, kHi: 1300, p: 80, floor: 1200 }, true).includes('Not medical advice'));
  assert.ok(ST.planCardHTML(null, false).includes('Your plan shows up here'));
  const empty = ST.aboutHTML({ err: {}, act: '' }, null);
  assert.match(empty, /Looks good/); assert.ok(empty.includes('disabled aria-disabled="true"'));
  assert.equal(ST.bodyReady({ goal: 'keep', sex: 'm', h: '170', w: '70', act: '0' }), true);
  assert.equal(ST.bodyReady({ goal: 'keep', sex: 'm', h: '170', w: '70', act: '' }), false);
  assert.equal(ST.HEIGHTS[0], 120); assert.equal(ST.HEIGHTS[ST.HEIGHTS.length - 1], 230);
  assert.equal(ST.ftIn(165), '5′5″');
});

test('START-04: Anywhere first, then nearby; the goal pre-selects an Anywhere community; Continue needs one', () => {
  const any = [{ id: 'g', name: 'Gym Club', kind: 'gym', mode: 'open', status: 'on', n: 8, any: true }, { id: 'c', name: 'Couch to 5K', kind: 'run', mode: 'open', status: 'on', n: 12, any: true }];
  assert.equal(ST.preselect(any, 'lose'), 'c'); assert.equal(ST.preselect(any, 'gain'), 'g'); assert.equal(ST.preselect([], 'lose'), '');
  const near = [{ id: 'n', name: 'Cubbon Runners', kind: 'run', mode: 'ask', status: 'on', n: 214, km: 1.2 }];
  const h = ST.joinHTML({ sel: { c: true }, any, near, more: [], hasLoc: true, area: 'Bengaluru' }, { online: true });
  assert.ok(h.indexOf('Anywhere · online') < h.indexOf('Near you · Bengaluru'));
  assert.ok(h.includes('Continue · 1 joined') && !h.includes('Skip for now'));
  assert.ok(h.includes('Ask to join'), 'approval communities ask instead');
  const none = ST.joinHTML({ sel: {}, any, near: [], more: [], hasLoc: false }, { online: true });
  assert.ok(none.includes('Use my location') && none.includes('Skip for now'));
  assert.ok(ST.joinHTML({ sel: {}, loading: true }, {}).includes('kf-skel--card'));
  assert.deepEqual(ST.anywhereIds({ anywhereClubs: ['ok_1', 'bad/id', 3] }), ['ok_1']);
});

test('START-05: search, invite pills, suggestions with Add, Go to Kin', () => {
  const people = [{ uid: 'u1', name: 'Nisha', sub: 'In Couch to 5K' }, { uid: 'u2', name: 'Arjun', sub: 'In Couch to 5K', state: 'ok' }];
  const h = ST.crewHTML({ q: '', people, link: 'https://x/?add=AB', canShare: true });
  assert.ok(h.includes('placeholder="Name or @username"'));
  assert.ok(h.includes('Copy link') && h.includes('Show my code') && h.includes('Share'));
  assert.ok(h.includes('In Couch to 5K') && h.includes('Requested'));
  assert.ok(h.includes('Go to Kin'));
  const q = ST.crewHTML({ q: 'nis', people, link: '' });
  assert.ok(q.includes('Nisha') && !q.includes('Arjun'));
});

test('hooks: p1 routes sign-up, welcome and setup to ui6/start.js; app.js asks P1 when to show Welcome and resumes setup', () => {
  const p1 = read('ui4/p1.js'), app = read('app.js');
  assert.ok(p1.includes("if(m==='signup') return START.signup();"));
  assert.ok(p1.includes('START.prepSetup(s);') && p1.includes('if(START.isStep(view().setup.step)) return START.setupHTML();'));
  assert.ok(app.includes('P1.wantWelcome()?P1.welcomeHTML():P1.authHTML()'));
  assert.ok(app.includes('if(!S.profile||P1.setupPending()) P1.startSetup();'));
  assert.ok(read('config.js').includes('anywhereClubs: []'));
  assert.ok(read('mono.css').includes('/* ===== v6 · START ===== */'));
});
