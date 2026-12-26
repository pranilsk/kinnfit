// v6 · START: sign-up and onboarding (spec START-01…05, F-01 sign up, F-02 goals & targets, F-20/F-21 join a community,
// F-30/F-31 find & add people, invite link). One screen each:
//   START-01 Welcome (invite banner with the inviter) → START-02 Create account (name, @username checked as you type, email,
//   password, birthday, one consent row with the 18+ statement) → verify email (unchanged) → START-03 Goal & body with the plan
//   updating live → START-04 Join a community (Anywhere first, then nearby; never empty) → START-05 Find your crew → Kin.
// ui4/p1.js still owns the gates (auth / verify / setup) and calls into this module. The account rules are unchanged:
// verified email, consent record (termsVersion + consent map), 18+ on the full birth date, username 3–20 [a-z0-9_] unique
// via usernames/{name}, own first name only. Joining uses the same writes as the community page (kclub.js joinOps).
import {register} from './core.js';
import {announce as tellJoined, setFindMe} from './newp.js'; // v5.1.0; v5.2.0 setFindMe
import {esc, today, num, ageOn, fmt} from '../ui4/core/format.js';
import {ls} from '../ui4/core/dom.js';
import {icon} from '../ui4/icons.js';
import {i3d} from '../ui4/art.js';
import {kfMark} from '../ui4/brand.js';
import {cornerHTML, formProgress} from './lap.js';
import {kfBtn, kfPill, kfChip, kfSeg, kfAvatar, kfIconBtn} from '../ui4/kf.js';
import * as AUTH from '../ui4/auth.js';
import {usernameProblem, slug, checkBody, nameHint} from '../ui4/setup.js';
import {qrSvg} from '../ui4/qr.js';

let A = null; // the P1 api (app.js → P1.init → here)
export function init(api){ A = api; }
const view = () => A.view;
const online = () => A.online();

// ---------------- pure helpers (unit-tested) ----------------
export const STEPS = ['about', 'join', 'crew'];   // after the account exists; 'uname' only when the chosen @username was taken
export const TOTAL = 3;                            // Create account · About you · Join a community (Find your crew is optional)
// The inviter's first name may ride along in an invite link (?add=CODE&by=Rohan). It is only a hint shown before sign-in,
// so it is cleaned hard: letters and spaces, 20 characters, never a name that pretends to be the app or its team.
export function cleanInviter(n){
  const s = String(n || '').replace(/[^\p{L} '-]/gu, '').replace(/\s+/g, ' ').trim().split(' ')[0].slice(0, 20);
  if (!s || s.length < 2 || /(kinn|admin|official|moderator|support|team)/i.test(s)) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export const inviteLink = (origin, code, name) => origin + '/?add=' + encodeURIComponent(code) + (cleanInviter(name) ? '&by=' + encodeURIComponent(cleanInviter(name)) : '');
// Three free-looking alternatives when a @username is taken. seed makes it testable.
export function suggestNames(name, firstName, seed){
  const base = slug(name).replace(/_+$/, '').slice(0, 15) || slug(firstName).slice(0, 15) || 'kinn_member';
  const fn = slug(firstName).slice(0, 12), n = Math.abs(+seed || 0);
  const two = String(10 + (n % 90)), yr = String(1 + (n % 9));
  const out = [], add = x => { x = x.slice(0, 20); if (x !== name && !usernameProblem(x) && !out.includes(x)) out.push(x); };
  [base + '_' + two, base + '_fit', base + '_runs', base + yr + two, (fn && fn !== base ? fn + '_' + base : base + '_kf'), base + '_' + yr].forEach(add);
  return out.slice(0, 3);
}
// Message under the @username field. st: '' | 'checking' | 'taken' | 'free' | 'ok' (format fine, not checkable yet) | 'offline'
export function unameMsg(name, st, bad){
  if (!name) return {text: '3–20 letters, numbers or _. Friends find you with it.', bad: false};
  const p = usernameProblem(name); if (p) return {text: p, bad: true};
  if (bad) return {text: 'Please choose a different @username.', bad: true};
  if (st === 'checking') return {text: 'Checking…', bad: false};
  if (st === 'taken') return {text: '@' + name + ' is taken. Try one of these:', bad: true};
  if (st === 'free') return {text: '@' + name + ' is free.', ok: true, bad: false};
  return {text: '@' + name + ' looks good.', ok: true, bad: false};
}
// Birthday from an <input type="date"> value (YYYY-MM-DD) through the same 18+ check as before.
export function checkBirthday(v, ref){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ''));
  if (!m) return {err: 'Enter your date of birth.'};
  return AUTH.checkDob(m[3], m[2], m[1], ref);
}
// Every field at once, so the person sees all problems together (spec: field-level messages, never a page error).
export function checkSignup(su, badName, ref){
  const e = {};
  const name = String(su.name || '').trim(), email = String(su.email || '').trim(), un = String(su.uname || '');
  if (!name) e.name = 'Enter your first name.'; else if (badName && badName(name)) e.name = nameHint(name)||'Please use your own first name.'; // D-03
  const up = usernameProblem(un);
  if (!un) e.uname = 'Pick a @username.'; else if (up) e.uname = up; else if (badName && badName(un)) e.uname = 'Please choose a different @username.'; else if (su.unSt === 'taken') e.uname = '@' + un + ' is taken. Try another.';
  if (!AUTH.validEmail(email)) e.email = 'That email address doesn’t look right.';
  if (String(su.pw || '').length < 8) e.pw = 'Use at least 8 characters for your password.';
  const b = checkBirthday(su.dob, ref);
  if (b.minor) return {minor: true, err: e};
  if (!b.ok) e.dob = b.err;
  if (!su.ok) e.ok = 'Tick this to create your account.';
  return {err: e, dob: b.ok ? b.dob : ''};
}
// The sign-up document: the same consent record as before (termsVersion + consent map).
// v5.2.1 (owner, 18 Dec 2026: "by default all permissions should be on for every profile, it should only get off once a user
// decides to"): public profile and birthday on; each can be switched off in Settings, Privacy and safety. Marketing email
// stays off: it needs a clear yes. wantUsername keeps the chosen name until the email is verified (usernames/ is verified-only).
export function signupDoc(f, termsVersion, dob, uname, invite){
  const doc = {termsVersion, termsAcceptedAt: f.now(), adult: true, dob, createdAt: f.now(),
    consent: {terms: true, version: termsVersion, at: f.now(), adult: true, showBirthday: true, publicProfile: true, productEmail: false},
    shareBday: true, private: false, marketing: false};
  if (uname) doc.wantUsername = uname;
  if (invite) doc.inviteCode = String(invite).slice(0, 12);
  return doc;
}
// Goal pills. Values stay the app's three goals (lose / keep / gain) so Goals, targets and challenges keep working.
export const GOALS = [['lose', 'Lose weight'], ['keep', 'Get fitter'], ['gain', 'Build muscle']];
export const ACTS = [['0', 'Sitting'], ['1', 'Light'], ['2', 'Moderate'], ['3', 'Very']];
export const SEXES = [['f', 'Female'], ['m', 'Male'], ['x', 'Prefer not to say']];
export const HEIGHTS = Array.from({length: 111}, (_, i) => 120 + i);   // 120–230 cm, as the profile rules
export const WEIGHTS = Array.from({length: 221}, (_, i) => 30 + i);    // 30–250 kg
export const ftIn = cm => { let ft = Math.floor(cm / 30.48), i = Math.round((cm - ft * 30.48) / 2.54); if (i === 12) { ft++; i = 0; } return ft + '′' + i + '″'; };
export const WATER_GLASSES = 8, MOVE_MIN = 150;
export const bodyReady = s => !!(s.goal && s.sex && s.h && s.w && s.act !== '' && s.act != null);
// The community that fits the goal is pre-selected among the Anywhere ones (never a nearby one).
export const GOAL_KINDS = {lose: ['run', 'walk'], keep: ['run', 'walk', 'yoga', 'cycle', 'sport'], gain: ['gym']};
export function preselect(list, goal){
  const kinds = GOAL_KINDS[goal] || [];
  for (const k of kinds) { const c = (list || []).find(x => x && x.kind === k && x.mode === 'open'); if (c) return c.id; }
  return '';
}
const joinable = c => !!c && c.status === 'on' && (c.mode === 'open' || c.mode === 'ask');

// ---------------- markup ----------------
const act = (a, d) => `data-act="v6" data-v6="start:${a}"${Object.entries(d || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}`;
const legalBtn = (doc, label) => `<button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="${doc}">${label}</button>`;
const legalRow = () => `<p class="k-legalnote st-legal">${legalBtn('terms', 'Terms')}<span aria-hidden="true">·</span>${legalBtn('privacy', 'Privacy')}<span aria-hidden="true">·</span>${legalBtn('guidelines', 'Community guidelines')}</p>`;
export function headHTML(title, o){
  o = o || {};
  const lead = o.back ? kfIconBtn({icon: 'back', label: 'Back', act: o.back}) : o.close ? kfIconBtn({icon: 'close', label: o.closeLabel || 'Close', act: o.close}) : '<span class="st-sp" aria-hidden="true"></span>';
  const n = o.step;
  return `<header class="st-head">${lead}<h1 tabindex="-1" id="st-h1">${esc(title)}</h1><span class="st-sp" aria-hidden="true"></span></header>
    ${n ? `<p class="st-step">Step ${n} of ${TOTAL}</p><div class="k-progress st-prog" role="progressbar" aria-label="Sign-up progress" aria-valuemin="1" aria-valuemax="${TOTAL}" aria-valuenow="${n}" aria-valuetext="Step ${n} of ${TOTAL}"><span style="width:${Math.round(n / TOTAL * 100)}%"></span></div>` : ''}`;
}
const errLine = (id, msg) => `<span class="k-error" id="${id}-e" role="alert"${msg ? '' : ' hidden'}>${msg ? icon('alert', 16) + '<span>' + msg + '</span>' : ''}</span>`;
function input(o){
  const inv = o.err ? ` aria-invalid="true" aria-describedby="${o.id}-e"` : (o.desc ? ` aria-describedby="${o.desc}"` : '');
  const el = `<input class="k-input st-input" id="${o.id}" name="${o.id}" type="${o.type || 'text'}" value="${esc(o.value || '')}" data-stin="${o.key}"${o.ac ? ` autocomplete="${o.ac}"` : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.extra || ''}${inv}>`;
  return el;
}
const fieldBox = (id, label, inner, extra) => `<div class="k-field st-field"><label class="k-label" for="${id}">${label}</label>${inner}${extra || ''}</div>`;

// START-01 Welcome
export function welcomeHTML(o){
  o = o || {};
  const inv = o.invite ? `<div class="st-invite" role="status">${kfAvatar({name: o.inviter || '?', size: 's', decorative: true})}<span>${o.inviter ? '<b>' + esc(o.inviter) + '</b> invited you' : 'A friend invited you'}. Make an account to say hi.</span></div>` : '';
  const off = !!o.off;
  return `<div class="k-auth kf-welcome st-welcome" id="welcome"><div class="lap-hero" aria-hidden="true"><img class="kf-welcome-photo" src="img/welcome-hero.jpg" alt="" width="390" height="540" decoding="async" fetchpriority="high"><i class="lap-duo lap-duo--a"></i><i class="lap-duo lap-duo--b"></i><i class="lap-duo lap-duo--c"></i></div>
    <section class="kf-welcome-body">${kfMark(44)}<h1 tabindex="-1">Track your fitness. Do it with your people.</h1><p>Log in seconds, cheer your crew, join runs near you.</p>
    ${inv}
    <div class="st-welcome-act">${kfBtn({label: 'Create account', style: 'inverse', act: act('create'), state: off ? 'disabled' : ''})}${kfBtn({label: 'Log in', style: 'gray', act: act('signin'), state: off ? 'disabled' : ''})}</div>
    ${off ? '<p class="st-off" role="status">You’re offline. Connect to sign up or log in.</p>' : ''}
    ${legalRow()}</section></div>`;
}

// START-02 Create account (one screen). The corner ring counts these six answers.
const signupFields = su => [{value: su.name}, {value: su.uname}, {type: 'email', value: su.email}, {autocomplete: 'new-password', value: su.pw}, {value: su.dob}, {type: 'checkbox', checked: su.ok}];
export function signupHTML(su, o){
  o = o || {};
  const e = su.err || {}, off = !!o.off, busy = !!su.busy;
  const emailErr = e.email === 'used' ? 'This email already has an account. <button type="button" class="k-linkbtn" data-act="k4" data-k4="useemail">Log in</button> or <button type="button" class="k-linkbtn" data-act="k4" data-k4="useemailreset">reset your password</button>.' : e.email ? esc(e.email) : '';
  const um = unameMsg(su.uname, su.unSt, !!o.unBad), sug = su.unSt === 'taken' ? suggestNames(su.uname, su.name, su.seed) : [];
  const st = AUTH.pwStrength(su.pw);
  const tick = `<label class="st-consent${e.ok ? ' is-err' : ''}"><input type="checkbox" class="st-tick" id="su-ok" data-stin="ok"${su.ok ? ' checked' : ''}${e.ok ? ' aria-invalid="true" aria-describedby="su-ok-e"' : ''}><span class="st-tick-ui" aria-hidden="true">${icon('check', 20)}</span>
    <span class="st-consent-t">I agree to the ${legalBtn('terms', 'Terms')}, ${legalBtn('privacy', 'Privacy Policy')} and ${legalBtn('guidelines', 'Community guidelines')}, and I’m 18 or older.</span></label>`;
  return `<div class="k-auth st-screen" id="st-02">${cornerHTML(formProgress(signupFields(su)))}${headHTML('Create account', {back: act('back'), step: 1})}
    ${su.msg ? `<div class="k-banner k-banner--error st-msg" role="alert">${icon('alert', 20)}<span class="k-banner-main"><span>${esc(su.msg)}</span></span></div>` : ''}
    <form class="st-form" data-stform="signup" novalidate>
    ${fieldBox('su-name', 'First name', input({id: 'su-name', key: 'name', value: su.name, ac: 'given-name', max: 40, err: e.name}), errLine('su-name', e.name ? esc(e.name) : ''))}
    ${fieldBox('su-un', 'Username', `<span class="k-at st-at"><span aria-hidden="true">@</span>${input({id: 'su-un', key: 'uname', value: su.uname, ac: 'off', max: 20, err: e.uname, desc: 'su-un-m', extra: ' autocapitalize="none" spellcheck="false"'})}</span>`,
      `<span class="${e.uname || um.bad ? 'k-error' : um.ok ? 'k-help st-ok' : 'k-help'}" id="su-un-m" role="status">${esc(e.uname || um.text)}</span><div class="st-sugg" id="su-un-s"${sug.length ? '' : ' hidden'}>${sug.map(n => kfPill({label: '@' + n, act: act('sugg', {v: n})})).join('')}</div>`)}
    ${fieldBox('su-email', 'Email', input({id: 'su-email', key: 'email', type: 'email', value: su.email, ac: 'email', im: 'email', err: e.email === 'used' || e.email, extra: ' autocapitalize="none"'}), `<span class="k-error" id="su-email-e" role="alert"${emailErr ? '' : ' hidden'}>${emailErr ? icon('alert', 16) + '<span>' + emailErr + '</span>' : ''}</span>`)}
    ${fieldBox('su-pw', 'Password', `<span class="k-pw">${input({id: 'su-pw', key: 'pw', type: 'password', value: su.pw, ac: 'new-password', err: e.pw})}<button type="button" class="k-iconbtn k-pw-btn" data-act="k4" data-k4="pwtoggle" data-for="su-pw" aria-pressed="false" aria-label="Show password">${icon('eye', 22)}</button></span>`,
      `<div class="k-strength st-strength" data-level="${st.level}" aria-live="polite"><span class="k-strength-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="k-strength-text" id="su-st">${esc(st.label)}</span></div>${errLine('su-pw', e.pw ? esc(e.pw) : '')}`)}
    ${fieldBox('su-dob', 'Birthday', input({id: 'su-dob', key: 'dob', type: 'date', value: su.dob, ac: 'bday', err: e.dob, extra: ` max="${today()}" min="1900-01-01"`}), errLine('su-dob', e.dob ? esc(e.dob) : '') + '<span class="k-help">Used to set your targets. Never shown without your OK.</span>')}
    ${tick}${errLine('su-ok', e.ok ? esc(e.ok) : '')}
    ${off ? '<p class="k-help" role="status">You’re offline. Your details are still here.</p>' : ''}
    <div class="st-foot">${kfBtn({label: busy ? 'Creating account…' : 'Continue', style: 'inverse', type: 'submit', state: busy ? 'loading' : off ? 'disabled' : ''})}
    <p class="st-alt">Already have an account? <button type="button" class="k-linkbtn" data-act="k4" data-k4="toauth">Log in</button></p></div></form></div>`;
}

// The chosen @username was taken by the time the email was verified: the same field, red line and 3 suggestions.
export function unameHTML(s){
  const um = unameMsg(s.uname, s.unSt), sug = s.unSt === 'taken' || s.unSt === '' && s.unTaken ? suggestNames(s.unTaken || s.uname, A ? A.myName() : '', s.seed) : [];
  const bad = um.bad || !!(s.err && s.err.save);
  return `<div class="k-auth st-screen" id="st-un">${headHTML('Pick your @username', {step: 1})}
    <p class="st-lead">${s.unTaken ? '@' + esc(s.unTaken) + ' was taken while you were verifying your email. Pick another one.' : 'Friends find you with it.'}</p>
    <form class="st-form" data-stform="uname" novalidate>
    ${fieldBox('st-un', 'Username', `<span class="k-at st-at"><span aria-hidden="true">@</span>${input({id: 'st-un', key: 'suname', value: s.uname, ac: 'off', max: 20, desc: 'st-un-m', extra: ' autocapitalize="none" spellcheck="false"' + (bad ? ' aria-invalid="true"' : '')})}</span>`,
      `<span class="${bad ? 'k-error' : um.ok ? 'k-help st-ok' : 'k-help'}" id="st-un-m" role="status">${esc((s.err && s.err.save) || um.text)}</span><div class="st-sugg" id="st-un-s"${sug.length ? '' : ' hidden'}>${sug.map(n => kfPill({label: '@' + n, act: act('usugg', {v: n})})).join('')}</div>`)}
    <div class="st-foot">${kfBtn({label: s.busy ? 'Saving…' : 'Continue', style: 'inverse', type: 'submit', state: s.busy ? 'loading' : ''})}</div></form></div>`;
}

// START-03 Goal & body. T = targets for the draft (or null while something is missing).
export function planCardHTML(T, ready){
  if (!ready || !T) return `<section class="st-plan is-empty" id="st-plan" aria-live="polite"><p class="st-plan-eye">Your daily plan</p><p class="st-plan-wait">Pick your goal, body and how active you are. Your plan shows up here.</p></section>`;
  const low = T.under || T.floorBlocks || (T.floor && T.kLo <= Math.round(T.floor / 10) * 10); // at the safe floor (spec: health note for very low targets)
  return `<section class="st-plan" id="st-plan" aria-live="polite"><p class="st-plan-eye">Your daily plan</p>
    <p class="st-plan-kcal"><span data-n="${T.kLo}">${fmt(T.kLo)}</span> – <span data-n="${T.kHi}">${fmt(T.kHi)}</span> kcal</p>
    <p class="st-plan-sub"><span data-n="${T.p}">${fmt(T.p)}</span> g protein · ${WATER_GLASSES} glasses · ${MOVE_MIN} active min a week</p>
    ${low ? `<p class="st-plan-note">${icon('info', 16)}<span>We kept this above a safe minimum. ${legalBtn('terms', 'Not medical advice')}.</span></p>` : ''}
    <p class="st-plan-foot">You can change this any time in Settings › Goals.</p></section>`;
}
const opt = (v, label, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
// A 64 px tile: the label and the short value are shown; the native picker (a wheel on phones) sits invisibly on top.
function tile(id, key, label, opts, cur, shown){
  return `<label class="st-tile${cur ? ' is-set' : ''}" for="${id}"><span class="st-tile-l">${label}</span><span class="st-tile-v" id="${id}-v" aria-hidden="true">${esc(shown || 'Choose')}</span><select class="st-sel" id="${id}" data-stin="${key}" aria-label="${label}"><option value=""${cur ? '' : ' selected'} disabled>Choose</option>${opts}</select><span class="st-tile-ic" aria-hidden="true">${icon('chevron', 16)}</span></label>`;
}
export const tileText = (key, v) => !v ? '' : key === 'sex' ? (v === 'x' ? 'Not said' : (SEXES.find(x => x[0] === v) || [, ''])[1]) : key === 'h' ? v + ' cm' : v + ' kg';
export function aboutHTML(s, T){
  const e = s.err || {};
  const goals = `<div class="st-goals" role="group" aria-label="Main goal">${GOALS.map(g => kfChip({label: g[1], selected: s.goal === g[0], act: act('goal', {v: g[0]})})).join('')}</div>`;
  const body = `<div class="st-tiles">${tile('st-sex', 'sex', 'Sex', SEXES.map(x => opt(x[0], x[1], s.sex)).join(''), s.sex, tileText('sex', s.sex))}
    ${tile('st-h', 'h', 'Height', HEIGHTS.map(h => opt(h, h + ' cm (' + ftIn(h) + ')', s.h)).join(''), s.h, tileText('h', s.h))}
    ${tile('st-w', 'w', 'Weight', WEIGHTS.map(w => opt(w, w + ' kg', s.w)).join(''), s.w, tileText('w', s.w))}</div>`;
  const acts = kfSeg({label: 'How active are you?', options: ACTS, selected: s.act == null ? '' : String(s.act), act: v => act('act', {v})});
  const err = Object.entries(e).filter(x => x[1] && !(s.needDob && x[0] === 'dob')).map(x => x[1]);
  return `<div class="k-auth st-screen" id="st-03">${headHTML('About you', {step: 2})}
    ${s.needDob ? `<h2 class="st-h2">Birthday</h2>${fieldBox('st-dob', 'Date of birth', input({id: 'st-dob', key: 'sdob', type: 'date', value: s.dob, ac: 'bday', err: e.dob, extra: ` max="${today()}" min="1900-01-01"`}), errLine('st-dob', e.dob ? esc(e.dob) : '') + '<span class="k-help">KinnFit is for adults 18 and over. Your sign-up didn’t finish saving, so we need this once more.</span>')}` : ''}
    <h2 class="st-h2" id="st-goal-h">Main goal</h2>${goals}
    <h2 class="st-h2">Body</h2>${body}<p class="st-lock">${icon('lock', 14)}<span>Only you see these. Used to work out your plan.</span></p>
    <h2 class="st-h2">How active are you?</h2>${acts}
    ${planCardHTML(T, bodyReady(s))}
    <p class="st-lock">${icon('eye', 14)}<span>Your profile starts public: people on KinnFit can find you, see your posts and send you a request. Change it any time in Settings, Privacy and safety.</span></p>
    ${err.length ? `<div class="st-errs" role="alert">${err.map(m => `<span class="k-error">${icon('alert', 16)}<span>${esc(m)}</span></span>`).join('')}</div>` : ''}
    <div class="st-foot">${kfBtn({label: s.busy ? 'Saving…' : 'Looks good', style: 'inverse', act: act('save'), state: s.busy ? 'loading' : bodyReady(s) ? '' : 'disabled'})}</div></div>`;
}

// START-04 Join a community
function clubCard(c, j, kindOf, kindArt, coverHTML){
  const k = kindOf(c.kind), art = kindArt(k[0]), on = !!j.sel[c.id], ask = c.mode === 'ask';
  const where = c.any ? 'Anywhere' : c.km != null ? (c.km < 1 ? 'under 1 km' : Math.round(c.km * 10) / 10 + ' km') : (c.area || '');
  const meta = [k[1], where, (c.n || 0) + ' ' + (c.n === 1 ? 'member' : 'members')].filter(Boolean).join(' · ');
  const cover = coverHTML ? coverHTML(c.cover) : '';
  const pill = kfPill({label: on ? (ask ? 'Asked' : 'Joined') : (ask ? 'Ask to join' : 'Join'), style: on ? 'gray' : 'inverse', icon: on ? 'check' : '', act: act('pick', {id: c.id}) + ` aria-pressed="${on}"`, ariaLabel: (on ? 'Selected: ' : (ask ? 'Ask to join ' : 'Join ')) + c.name});
  return `<article class="st-club${on ? ' is-on' : ''}${cover ? ' has-cover' : ''}">${cover}<div class="st-club-row"><span class="st-club-ic kf-tint--${art[1]}" aria-hidden="true">${i3d(art[0], 26)}</span>
    <span class="st-club-t"><b>${esc(c.name)}</b><small>${esc(meta)}</small></span>${pill}</div></article>`;
}
export function joinHTML(j, H){
  H = H || {};
  const kindOf = H.kindOf || (k => [k, k]), kindArt = H.kindArt || (() => ['fire', 'peach']), cv = H.coverHTML;
  const card = c => clubCard(c, j, kindOf, kindArt, cv);
  const skel = '<div class="st-skel" role="status" aria-label="Loading communities"><span class="kf-skel kf-skel--card"></span><span class="kf-skel kf-skel--card"></span><span class="kf-skel kf-skel--card"></span></div>';
  const anyw = j.any || [], near = j.near || [], more = j.more || [];
  const n = Object.keys(j.sel).filter(id => j.sel[id]).length;
  const locBtn = kfPill({label: j.loc === 'locating' ? 'Finding you…' : 'Use my location', icon: 'map-pin', act: act('loc'), state: j.loc === 'locating' ? 'disabled' : ''});
  const nearSec = j.hasLoc
    ? `<h2 class="st-sec">Near you${j.area ? ' · ' + esc(j.area) : ''}</h2>${j.nearLoading ? skel : near.length ? near.map(card).join('') : '<p class="k-help">No communities near you yet. Start one later from Club.</p>'}`
    : `<div class="st-locask"><p class="k-help">See communities near you. We use your location only for this, and never show it.</p>${locBtn}${j.loc === 'denied' ? '<p class="k-help">Location is off for KinnFit. You can turn it on in your phone’s settings.</p>' : j.loc === 'failed' ? '<p class="k-help">Couldn’t find you. Try again.</p>' : ''}</div>`;
  const body = j.loading ? skel
    : `${anyw.length ? `<h2 class="st-sec">Anywhere · online</h2>${anyw.map(card).join('')}` : ''}
       ${nearSec}
       ${more.length ? `<h2 class="st-sec">More communities</h2>${more.map(card).join('')}` : ''}
       ${!anyw.length && !near.length && !more.length && !j.nearLoading ? '<p class="k-help">No communities to show yet. You can find or start one from Club.</p>' : ''}`;
  const none = !j.loading && !j.nearLoading && !anyw.length && !near.length && !more.length; // v5.3.2: nothing to pick → no "pick at least one", and Continue just goes on
  return `<div class="k-auth st-screen" id="st-04">${headHTML('Join a community', {back: act('jback'), step: 3})}
    <p class="st-lead">${none ? 'There are no communities to join yet. You can carry on and join one later.' : 'People who move like you. Pick at least one — you can leave any time.'}</p>
    ${body}
    <p class="k-help st-fine">Members see your first name, photo and posts. Never your phone number, email, weight or location. Joining means you agree to each community’s house rules and the ${legalBtn('guidelines', 'community guidelines')}.</p>
    <div class="st-foot">${kfBtn({label: j.busy ? 'Joining…' : n ? 'Continue · ' + n + ' joined' : 'Continue', style: 'inverse', act: none ? act('skip') : act('joingo'), state: j.busy ? 'loading' : none || (n && online2(H)) ? '' : 'disabled'})}
    ${n || none ? '' : `<button type="button" class="k-linkbtn st-skip" ${act('skip')}>Skip for now</button>`}</div></div>`;
}
const online2 = H => H.online !== false;

// START-05 Find your crew
function personRow(p){
  const st = p.state, lbl = st === 'ok' ? 'Requested' : st === 'accepted' ? 'Friends' : st === 'busy' ? 'Adding…' : 'Add';
  const done = st === 'ok' || st === 'accepted' || st === 'pending' || st === 'friend';
  return `<div class="st-person">${kfAvatar({name: p.name, uid: p.uid, photo: p.photo, size: 'm', decorative: true})}<span class="st-person-t"><b>${esc(p.name)}</b><small>${esc(p.sub || '')}</small></span>
    ${kfPill({label: done ? (st === 'accepted' || st === 'friend' ? 'Friends' : 'Requested') : lbl, icon: done ? 'check' : 'plus', style: done ? 'gray' : 'surface', act: act('add', {uid: p.uid}), state: done || st === 'busy' ? 'disabled' : '', ariaLabel: (done ? 'Request sent to ' : 'Add ') + p.name})}</div>`;
}
export function crewHTML(c){
  const q = String(c.q || '').trim().toLowerCase().replace(/^@/, '');
  const list = (c.people || []).filter(p => !q || p.name.toLowerCase().includes(q) || (p.username || '').includes(q));
  const found = c.found && !list.some(p => p.uid === c.found.uid) ? [c.found] : [];
  const res = q ? (found.concat(list).length ? found.concat(list).map(personRow).join('') : c.searching ? '<p class="k-help">Searching…</p>' : `<p class="k-help">No one called “${esc(q)}” here yet. Try their exact @username.</p>`) : '';
  return `<div class="k-auth st-screen" id="st-05">${headHTML('Find your crew', {close: act('done'), closeLabel: 'Skip and go to Kin'})}<p class="st-step">Optional · after step 3 of 3</p>
    <p class="st-lead">Friends make it stick. Add a few now or later.</p>
    <form class="st-searchf" data-stform="find" role="search" novalidate><span class="kf-search st-search">${icon('search', 20)}<label class="k-sr" for="st-q">Name or @username</label><input class="kf-search-input" id="st-q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" placeholder="Name or @username" data-stin="q" value="${esc(c.q || '')}"></span></form>
    ${q ? `<section class="st-people" aria-live="polite">${res}</section>` : ''}
    <h2 class="st-sec">Share your invite</h2>
    <div class="st-pills">${kfPill({label: 'Copy link', icon: 'link', act: act('copy'), state: c.link ? '' : 'disabled'})}${kfPill({label: c.qr ? 'Hide my code' : 'Show my code', icon: 'qr', act: act('qr'), state: c.link ? '' : 'disabled'})}${c.canShare ? kfPill({label: 'Share', icon: 'share', act: act('share'), state: c.link ? '' : 'disabled'}) : ''}</div>
    ${c.qr && c.link ? `<div class="st-qr">${c.qrSvg || ''}<span class="k-help">Friends scan this to add you. Nobody is added until you accept.</span></div>` : ''}
    ${!q ? `<h2 class="st-sec">People you may know</h2>${c.loading ? '<div class="st-skel"><span class="kf-skel kf-skel--row"></span><span class="kf-skel kf-skel--row"></span></div>' : list.length ? `<div class="st-people">${list.map(personRow).join('')}</div>` : '<p class="k-help">As your communities grow, people show up here. Invite a friend to start your crew.</p>'}` : ''}
    <div class="st-foot">${kfBtn({label: 'Go to Kin', style: 'inverse', act: act('done')})}</div></div>`;
}

// ---------------- what p1.js asks for ----------------
export function invitePending(){ let s = null; try { s = sessionStorage.getItem('kinn-add'); } catch (e) { /* none */ } return !!(s || ls.get('kinn-add') || ls.get('kinn-inv')); }
export const inviterName = () => cleanInviter(ls.get('kinn-inv-by'));
// START-01 shows for signed-out people the first time, after Back from START-02, and whenever an invite link was opened.
export function wantWelcome(){
  const v = view();
  if (v.showWelcome === true) return true;
  if (v.showWelcome === false) return false;
  return !ls.get('kinn-welcomed') || invitePending();
}
export const welcome = () => welcomeHTML({invite: invitePending(), inviter: inviterName(), off: !online()});
function su(){
  const v = view(); let s = v.su;
  if (!s) s = v.su = {name: '', email: ls.get('kinn-prefill-email') || '', pw: '', err: {}, msg: '', busy: false};
  if (s.uname == null) Object.assign(s, {uname: '', dob: '', ok: false, unSt: '', seed: Math.floor(Math.random() * 1e6)});
  return s;
}
export const signup = () => signupHTML(su(), {off: !online(), unBad: !!(su().uname && A.badName(su().uname))});

// ---------------- sign up ----------------
let unT = null, unSeq = 0;
function checkUname(kind){
  clearTimeout(unT);
  const s = kind === 'su' ? su() : view().setup; if (!s) return;
  const name = s.uname, seq = ++unSeq;
  s.unSt = ''; if (s.err) { delete s.err.uname; delete s.err.save; }
  if (!name || usernameProblem(name) || A.badName(name)) { paintUname(kind); return; }
  if (!online()) { s.unSt = 'offline'; paintUname(kind); return; }
  s.unSt = 'checking'; paintUname(kind);
  unT = setTimeout(async () => {
    try {
      const r = await A.fb.get('usernames/' + name); if (seq !== unSeq) return;
      const me = A.getU() && A.getU().uid;
      s.unSt = r && r.uid && r.uid !== me ? 'taken' : 'free';
    } catch (e) { if (seq !== unSeq) return; s.unSt = 'ok'; } // signed out: usernames/ is verified-only, so the name is checked again after verify
    paintUname(kind);
  }, 350);
}
function paintUname(kind){
  const s = kind === 'su' ? su() : view().setup, id = kind === 'su' ? 'su-un' : 'st-un';
  const um = unameMsg(s.uname, s.unSt, !!(s.uname && A.badName(s.uname)));
  const m = document.getElementById(id + '-m'), inp = document.getElementById(id), box = document.getElementById(id + '-s');
  if (m) { m.textContent = um.text; m.className = um.bad ? 'k-error' : um.ok ? 'k-help st-ok' : 'k-help'; }
  if (inp) { if (um.bad) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  if (box) { const sug = s.unSt === 'taken' ? suggestNames(s.uname, kind === 'su' ? s.name : A.myName(), s.seed) : [];
    box.hidden = !sug.length; box.innerHTML = sug.map(n => kfPill({label: '@' + n, act: act(kind === 'su' ? 'sugg' : 'usugg', {v: n})})).join(''); }
}
function paintStrength(pw){
  const s = AUTH.pwStrength(pw), el = document.getElementById('su-st'); if (!el) return;
  el.textContent = s.label; const box = el.closest('.k-strength'); if (box) box.dataset.level = s.level;
}
const focusSoon = sel => setTimeout(() => { const el = document.querySelector(sel); if (el) try { el.focus(); } catch (e) { /* ignore */ } }, 40);
async function submitSignup(){
  const s = su(); if (s.busy) return; s.msg = '';
  s.name = String(s.name || '').trim(); s.email = String(s.email || '').trim();
  const r = checkSignup(s, A.badName);
  if (r.minor) { AUTH.lockUnderage(A.ls); view().su = null; view().authMode = 'u18'; view().focusH1 = true; A.render(); return; } // nothing is saved; sign-up locks on this phone for 24 h
  s.err = r.err;
  if (Object.keys(s.err).length) { A.render(); focusSoon('[aria-invalid="true"]'); return; }
  if (!online()) { s.msg = 'No internet. Your details are still here.'; A.render(); return; }
  if (AUTH.underageLocked(A.ls)) { view().authMode = 'u18'; A.render(); return; }
  s.busy = true; A.render();
  const fb = A.fb;
  try {
    const u = await fb.signUp(s.email, s.pw, s.name);
    let inv = null; try { inv = sessionStorage.getItem('kinn-add') || A.ls.get('kinn-add'); } catch (x) { /* none */ }
    const doc = signupDoc(fb, A.TERMS_VERSION, r.dob, s.uname, inv);
    A.ls.set('kinn-dob-' + u.uid, r.dob); /* v5.3.1: per account, so another account on this phone never gets it */ A.ls.set('kinn-want-uname-' + u.uid, s.uname);
    try { await Promise.race([fb.set('users/' + u.uid, doc, true), new Promise(res => setTimeout(res, 8000))]); } catch (x) { /* boot recreates it from kinn-dob-<uid> */ }
    const v = view(); v.su = null; A.ls.del('kinn-prefill-email'); v.authMsg = ''; v.resendUntil = Date.now() + 60000; v.verifyEmail = s.email; v.showWelcome = undefined;
    if (v.screen === 'verify') A.render();
  } catch (err) {
    s.busy = false; const c = (err && err.code) || '';
    if (c.includes('email-already-in-use')) s.err = {email: 'used'};
    else if (c.includes('invalid-email')) s.err = {email: 'That email address doesn’t look right.'};
    else if (c.includes('weak-password')) s.err = {pw: 'Use at least 8 characters for your password.'};
    else if (c.includes('network')) s.msg = 'No internet. Your details are still here.';
    else if (c.includes('too-many-requests')) s.msg = 'Too many tries. Wait a few minutes and try again. Your details are still here.';
    else s.msg = 'Something went wrong. Your details are still here. Check your connection and try again.';
    A.render(); focusSoon('[aria-invalid="true"]');
  }
}

// ---------------- setup (after the email is verified) ----------------
const SAVE = () => 'kinn-setup-' + A.getU().uid;
export const isStep = step => STEPS.includes(step) || step === 'uname';
// p1.startSetup → here. Old saved steps (goal/body/targets/…) start again at About you; join/crew resume where they were.
export function prepSetup(s){
  const U = A.getU(), S = A.getS();
  if (!isStep(s.step)) s.step = 'about';
  if ((s.step === 'join' || s.step === 'crew') && !S.profile) s.step = 'about';
  if (s.step === 'about' && S.profile && S.username) s.step = 'join';
  if (s.act == null) s.act = '';
  // v5.3.0 (audit F1): the sign-up record never saved and this phone has no birthday: ask for it on About you.
  s.needDob = !(S.pendingDob || A.ls.get('kinn-dob-' + A.getU().uid));
  s.j = null; s.c = null; s.seed = Math.floor(Math.random() * 1e6);
  const want = A.ls.get('kinn-want-uname-' + U.uid);
  if (want && !usernameProblem(want)) s.uname = want;
  if (!S.username) {
    if (!want) A.fb.get('users/' + U.uid).then(u => { const w = u && u.wantUsername; if (w && !usernameProblem(w) && view().setup === s && !S.username) { s.uname = w; A.ls.set('kinn-want-uname-' + U.uid, w); claimSoon(s); } }).catch(() => {});
    else claimSoon(s);
  }
  if (s.step === 'join') setTimeout(() => loadJoin(true), 0);
  if (s.step === 'crew') setTimeout(() => loadCrew(), 0);
}
// Claim the @username picked on START-02 as soon as the account is verified. If someone took it meanwhile, ask again.
let claiming = null;
function claimSoon(s){
  if (claiming || A.getS().username || !s.uname) return claiming;
  claiming = (async () => {
    let r; try { r = await A.claimFirstUsername(s.uname); } catch (e) { r = {err: 'Couldn’t save your @username. Try again.'}; }
    claiming = null;
    if (r && r.ok) { A.ls.del('kinn-want-uname-' + A.getU().uid); return true; }
    if (view().setup !== s) return false;
    if (r && r.taken) { s.unTaken = s.uname; s.unSt = 'taken'; s.back = s.step; s.step = 'uname'; A.render(); return false; }
    return false; // offline or a hiccup: tried again on "Looks good"
  })();
  return claiming;
}
function persist(){
  const s = view().setup; if (!s) return;
  const {goal, sex, h, w, act: a, uname, step, tell} = s;
  A.ls.set(SAVE(), JSON.stringify({goal, sex, h, w, act: a, uname, tell, step: step === 'uname' ? (s.back || 'about') : step}));
}
function setStep(step){
  const s = view().setup; s.step = step; s.err = {}; persist(); view().focusH1 = true; A.render(); window.scrollTo(0, 0);
  A.announce(step === 'join' ? 'Step 3 of 3, join a community' : step === 'crew' ? 'Find your crew, optional' : 'Step 2 of 3');
  if (step === 'join') loadJoin(); if (step === 'crew') loadCrew();
}
// After setup ends this returns false, so p1/app.js stop showing the gate.
export function pendingFor(uid){ try { const s = JSON.parse(A.ls.get('kinn-setup-' + uid) || 'null'); return !!(s && (s.step === 'join' || s.step === 'crew')); } catch (e) { return false; } }

// The draft profile → targets (app.js targets() reads S.profile, so it is swapped in for one call).
function draftTargets(s){
  if (!bodyReady(s)) return null;
  const S = A.getS(), keep = S.profile, dob = S.pendingDob || A.ls.get('kinn-dob-' + A.getU().uid) || '';
  S.profile = {name: A.myName(), dob, age: dob ? ageOn(dob) : 30, sex: s.sex, height: num(s.h), weight: num(s.w), activity: parseInt(s.act, 10), goal: s.goal, targetWeight: null, pace: null};
  try { return A.targets(); } catch (e) { return null; } finally { S.profile = keep; }
}
export function setupHTML(){
  const s = view().setup;
  if (s.step === 'uname') return unameHTML(s);
  if (s.step === 'join') { H.online = online(); return joinHTML(s.j || (s.j = newJoin()), H); }
  if (s.step === 'crew') return crewHTML(s.c || (s.c = newCrew()));
  return aboutHTML(s, draftTargets(s));
}
// Paint just the plan card (the selects keep focus) and count the numbers up over 200 ms.
function paintPlan(){
  const s = view().setup, el = document.getElementById('st-plan'); if (!s || !el) return;
  const old = [...el.querySelectorAll('[data-n]')].map(x => +x.dataset.n);
  const wrap = document.createElement('div'); wrap.innerHTML = planCardHTML(draftTargets(s), bodyReady(s)); const nu = wrap.firstElementChild;
  el.replaceWith(nu);
  const btn = document.querySelector('#st-03 .st-foot button'); if (btn) { const ok = bodyReady(s); btn.disabled = !ok; if (ok) btn.removeAttribute('aria-disabled'); else btn.setAttribute('aria-disabled', 'true'); }
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce || !old.length) return;
  const nums = [...nu.querySelectorAll('[data-n]')], to = nums.map(x => +x.dataset.n), t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 200); nums.forEach((x, i) => { const a = old[i] == null ? to[i] : old[i]; x.textContent = fmt(a + (to[i] - a) * k); }); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
async function saveAbout(){
  const s = view().setup, S = A.getS(); if (s.busy) return;
  s.err = checkBody({goal: s.goal, sex: s.sex, h: s.h, w: s.w, act: s.act, tw: ''}, A.bmiOf, A.minHealthyKg);
  if (!s.goal) s.err.goal = 'Pick your main goal.';
  let dob = S.pendingDob || A.ls.get('kinn-dob-' + A.getU().uid) || '';
  if (!dob && s.needDob) { // v5.3.0 (audit F1): same 18+ check as sign-up
    const b = checkBirthday(s.dob);
    if (b.minor || AUTH.underageLocked(A.ls)) { if (b.minor) AUTH.lockUnderage(A.ls); s.err.dob = 'KinnFit is for adults 18 and over.'; } else if (!b.ok) s.err.dob = b.err; else dob = b.dob;
  } else if (!dob) s.err.dob = 'We need your date of birth. Log out and sign up again, or contact us.';
  if (Object.keys(s.err).length) { A.render(); return; }
  if (!online()) { s.err = {net: 'Needs internet to save. Your answers are still here.'}; A.render(); return; }
  s.busy = true; A.render();
  const me0 = A.getU().uid; // code review: read before the awaits below, in case of a sign-out meanwhile
  if (s.needDob || !S.hasUserDoc) { // the account record the sign-up should have made (or boot's recovery write failed), now with the birthday (same fields as boot's recovery)
    const f = A.fb, uid = A.getU().uid;
    // security review: an existing record keeps its terms acceptance and join date; only a missing one is written whole.
    try { await f.set('users/' + uid, S.hasUserDoc ? {dob, adult: true} : {termsVersion: A.TERMS_VERSION, termsAcceptedAt: f.now(), adult: true, dob, createdAt: f.now()}, true); }
    catch (x) { s.busy = false; s.err = {net: 'Couldn’t save. Check your connection and try again.'}; A.render(); return; }
    S.pendingDob = dob; S.hasUserDoc = true; s.needDob = false; A.ls.set('kinn-dob-' + uid, dob);
  }
  if (!S.username) {
    const ok = s.uname ? await (claiming || claimSoon(s)) : false;
    if (!S.username) { s.busy = false; if (s.step !== 'uname') { s.unTaken = ok === false && s.unSt === 'taken' ? s.uname : ''; s.back = 'about'; s.step = 'uname'; } A.render(); return; }
  }
  const p = {name: A.myName(), dob, age: ageOn(dob), sex: s.sex, height: num(s.h), weight: num(s.w), activity: parseInt(s.act, 10), goal: s.goal, targetWeight: null, pace: null};
  // Same writes as the old setup: the profile, the starter challenge off until chosen, today's weight, then the public card.
  S.profile = p; S.challenge = {v: 2, hidden: true};
  A.saveUser({profile: p, challenge: S.challenge}); S.weights[today()] = p.weight; A.dayWrite(today(), {weight: p.weight}); A.ls.del('kinn-dob-' + me0);
  A.forcePublish(); tellJoined(p.name); setFindMe(true, p.name); s.busy = false; setStep('join'); // v5.2.1 (owner): no tick; everyone is announced and suggested (off in Settings)
}
async function saveUname(){
  const s = view().setup; if (s.busy) return;
  const p = usernameProblem(s.uname); if (p || A.badName(s.uname) || s.unSt === 'taken') { paintUname('set'); return; }
  if (!online()) { s.err = {save: 'Needs internet to save your @username.'}; A.render(); return; }
  s.busy = true; A.render();
  let r; try { r = await A.claimFirstUsername(s.uname); } catch (e) { r = {err: 'Couldn’t save your @username. Try again.'}; }
  s.busy = false;
  if (!r || !r.ok) { s.unSt = r && r.taken ? 'taken' : ''; s.err = {save: (r && r.err) || 'Couldn’t save your @username. Try again.'}; A.render(); return; }
  A.ls.del('kinn-want-uname-' + A.getU().uid); s.unTaken = ''; s.err = {};
  const back = s.back || 'about'; s.back = '';
  if (back === 'about' && bodyReady(s) && !A.getS().profile) { s.step = 'about'; return saveAbout(); }
  setStep(back);
}

// ---- START-04 ----
let P8 = null, KC = null, K = null, CV = null, X = null;
const H = {online: true};
async function mods(){
  if (P8) return;
  [P8, KC, K, CV, X] = await Promise.all([import('../ui4/p8.js'), import('../ui4/kclub.js'), import('../ui4/clubs.js'), import('../ui4/cover.js'), import('../ui4/p5x.js')]);
  H.kindOf = K.kindOf; H.kindArt = K.kindArt; H.coverHTML = c => CV.isCover(c) ? CV.cardCoverHTML(c, 'st-club-cover') : '';
}
const newJoin = () => ({sel: {}, any: [], near: [], more: [], loading: true, nearLoading: false, loc: 'idle', hasLoc: !!ls.get('kinn-hcenter'), area: '', busy: false, auto: false});
export const anywhereIds = cfg => ((cfg && cfg.anywhereClubs) || []).filter(id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(id)).slice(0, 12);
async function loadJoin(force){
  const s = view().setup; if (!s || s.step !== 'join') return;
  const j = s.j || (s.j = newJoin()); if (j.started && !force) return; j.started = true;
  H.online = online();
  try { await mods(); } catch (e) { j.loading = false; A.render(); return; }
  if (!online()) { j.loading = false; A.render(); return; }
  const ids = anywhereIds(A.CFG);
  const any = (await Promise.all(ids.map(id => P8.getK(id).catch(() => null)))).filter(joinable).map(c => Object.assign(c, {any: true}));
  j.any = any;
  if (!j.auto) { j.auto = true; const pre = preselect(any, s.goal || (A.getS().profile || {}).goal); if (pre) j.sel[pre] = true; }
  j.loading = false; A.render();
  await loadNearJoin(j);
}
async function loadNearJoin(j){
  const anyIds = new Set(j.any.map(c => c.id));
  if (j.hasLoc) {
    j.nearLoading = true; A.render();
    try { await P8.loadNear(true); } catch (e) { /* shown as none */ }
    j.near = P8.nearClubs().filter(c => joinable(c) && !anyIds.has(c.id)).slice(0, 5);
    try { const c = X.cs.center || X.defaultCenter(); j.area = c && c.label && c.label !== 'Near me' ? String(c.label).split(',')[0] : ''; } catch (e) { /* none */ }
    j.nearLoading = false;
  }
  // Never empty: with no Anywhere list and nothing near, show communities from the name index (any city).
  if (!j.any.length && !j.near.length) {
    try {
      const rows = await A.fb.list(KC.NAMES, {limit: 20});
      const got = await Promise.all(rows.map(r => r.cid).filter(Boolean).slice(0, 12).map(id => P8.getK(id).catch(() => null)));
      j.more = got.filter(joinable).sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 6);
    } catch (e) { j.more = []; }
  } else j.more = [];
  A.render();
}
async function useLocation(){
  const j = view().setup.j; await mods(); j.loc = 'locating'; A.render();
  const ok = await X.useMyLocation();
  j.loc = ok ? 'idle' : (X.cs.locState || 'failed'); j.hasLoc = ok; A.render();
  if (ok) loadNearJoin(j);
}
async function joinGo(){
  const s = view().setup, j = s.j; if (!j || j.busy) return;
  const ids = Object.keys(j.sel).filter(id => j.sel[id]); if (!ids.length) return;
  if (!online()) { A.toast('You’re offline. Connect, then try again.'); return; }
  j.busy = true; A.render(); await mods();
  const fb = A.fb, me = A.getU().uid, S = A.getS(), joined = [];
  for (const id of ids) {
    const c = P8.ks.byId[id]; if (!c) continue;
    try {
      if (c.mode === 'ask') { await fb.set('clubs/' + id + '/asks/' + me, {name: A.myName().split(' ')[0], at: fb.now()}); S.kasks = (S.kasks || []).filter(x => x !== id).concat([id]).slice(-30); A.saveUser({kasks: fb.arrAdd(id)}); }
      else { await fb.batch(KC.joinOps(id, me, A.myName(), fb, {kg: c.at, ask: false, invite: false})); S.kclubs = (S.kclubs || []).filter(x => x !== id).concat([id]).slice(-30); A.saveUser({kclubs: fb.arrAdd(id)}); joined.push(id); }
    } catch (e) { console.warn('start join', e); A.toast('Couldn’t join ' + c.name + '. You can try again from Club.'); }
  }
  if (joined.length) try { X.markSafety(); } catch (e) { /* the safety points were on this screen */ }
  s.joined = joined; j.busy = false;
  if (joined.length) A.toast(joined.length === 1 ? 'You joined ' + P8.ks.byId[joined[0]].name + '.' : 'You joined ' + joined.length + ' communities.');
  setStep('crew');
}

// ---- START-05 ----
let P4 = null;
const newCrew = () => ({q: '', people: [], loading: true, found: null, searching: false, qr: false, link: '', qrSvg: '', canShare: !!navigator.share});
async function loadCrew(){
  const s = view().setup; if (!s || s.step !== 'crew') return;
  const c = s.c || (s.c = newCrew()); if (c.started) return; c.started = true;
  const code = A.getSocial().myCode; c.link = code ? inviteLink((window.KNative?window.KNative.origin():location.origin), code, A.myName()) : '';
  try { [P4] = await Promise.all([import('../ui4/p4.js'), mods()]); } catch (e) { c.loading = false; A.render(); return; }
  const me = A.getU().uid, social = A.getSocial(), seen = new Set([me].concat(social.friends || []).concat(A.getS().blocked || [])), people = [];
  // 1) whoever invited you (the link is still remembered), 2) people in the communities you just joined.
  try {
    const tok = A.ls.get('kinn-inv'), code0 = A.ls.get('kinn-add'); let uid = '';
    if (tok) { const inv = await A.fb.get('invites/' + tok); if (inv && inv.on === true && inv.by) uid = inv.by; }
    else if (code0) { const r = await A.fb.get('codes/' + String(code0).toUpperCase()); if (r && r.uid) uid = r.uid; }
    if (uid && !seen.has(uid)) { const pub = await A.fb.get('public/' + uid).catch(() => null); if (pub && pub.away !== true) { seen.add(uid); people.push({uid, name: pub.name || 'Your friend', photo: pub.photo || '', username: pub.username || '', sub: 'Invited you', tok: tok || '', inviter: true}); } }
  } catch (e) { /* the invite page still opens after set-up */ }
  for (const id of (s.joined || []).concat(A.getS().kclubs || []).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3)) {
    const club = P8.ks.byId[id];
    try {
      const rows = await A.fb.list('clubs/' + id + '/members', {limit: 30});
      rows.forEach(m => { if (!seen.has(m.id) && m.name) { seen.add(m.id); people.push({uid: m.id, name: m.name, sub: 'In ' + (club ? club.name : 'your community'), username: ''}); } });
    } catch (e) { /* members are readable once you are in */ }
  }
  c.people = people.slice(0, 12); c.loading = false; A.render();
}
let qT = null;
function searchSoon(){
  clearTimeout(qT); const c = view().setup.c; c.found = null;
  const q = String(c.q || '').trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9_]{3,20}$/.test(q)) { c.searching = false; paintCrew(); return; }
  c.searching = true; paintCrew();
  qT = setTimeout(async () => {
    try {
      const r = await A.fb.get('usernames/' + q); const me = A.getU().uid;
      if (r && r.uid && r.uid !== me && !(A.getS().blocked || []).includes(r.uid)) {
        const pub = await A.fb.get('public/' + r.uid).catch(() => null);
        if (pub && pub.away !== true && String(c.q || '').trim().toLowerCase().replace(/^@/, '') === q) c.found = {uid: r.uid, name: pub.name || '@' + q, photo: pub.photo || '', username: q, sub: '@' + q};
      }
    } catch (e) { /* not found */ }
    c.searching = false; paintCrew();
  }, 350);
}
// Re-draw the crew screen but keep the search box (and the keyboard) as it is.
function paintCrew(){ A.render(); }
async function addPerson(uid){
  const c = view().setup.c; const p = c.people.find(x => x.uid === uid) || (c.found && c.found.uid === uid ? c.found : null); if (!p || !P4) return;
  p.state = 'busy'; A.render();
  const res = await P4.sendRequest(uid, p.name, p.tok || null);
  p.state = res === 'ok' || res === 'accepted' || res === 'pending' || res === 'friend' ? res : '';
  if (p.state && p.inviter) { A.ls.del('kinn-inv'); A.ls.del('kinn-add'); A.ls.del('kinn-inv-by'); try { sessionStorage.removeItem('kinn-add'); } catch (e) { /* none */ } }
  const MSG = {ok: 'Request sent. You’ll be friends when ' + p.name.split(' ')[0] + ' accepts.', accepted: 'You are now friends.', pending: 'You already sent a request.', friend: 'You’re already friends.', limit: 'You’ve sent 20 requests today. Try again tomorrow.', offline: 'You’re offline. Connect, then try again.'};
  A.toast(MSG[res] || 'Couldn’t send the request. Try again.'); A.render();
}
function finish(){
  const v = view(); A.ls.del(SAVE()); v.setup = null; v.tab = 'home'; v.showWelcome = undefined; A.render(); A.renderLayer();
  A.toast('You’re all set. Say hi to your crew.'); window.scrollTo(0, 0);
}

// ---------------- events ----------------
function onInput(e){
  const t = e.target; if (!t || !t.dataset || !t.dataset.stin || !A) return;
  const k = t.dataset.stin, val = t.type === 'checkbox' ? t.checked : t.value, v = view();
  if (t.id) { const er = document.getElementById(t.id + '-e'); if (er && k !== 'uname') { er.hidden = true; t.removeAttribute('aria-invalid'); } }
  if (v.screen === 'auth' && v.su && ['name', 'email', 'pw', 'uname', 'dob', 'ok'].includes(k)) {
    const s = su(); s[k] = val; if (s.err) delete s.err[k];
    if (k === 'email' && s.err) delete s.err.email;
    if (k === 'pw') paintStrength(val);
    if (k === 'ok') { const l = t.closest('.st-consent'); if (l) l.classList.remove('is-err'); }
    if (k === 'uname') { const n = slug(val); s.uname = n; if (t.value !== n) t.value = n; if (e.type === 'input' || s.checked !== n) { s.checked = n; checkUname('su'); } }
    if (k === 'name' && s.unSt === 'taken') paintUname('su');
    return;
  }
  const s = v.setup; if (!s) return;
  if (k === 'tell') { s.tell = val; persist(); return; }
  if (k === 'sdob') { s.dob = val; if (s.err) delete s.err.dob; return; } // v5.3.0 (audit F1)
  if (k === 'suname') { const n = slug(val); s.uname = n; if (t.value !== n) t.value = n; if (e.type === 'input') checkUname('set'); return; }
  if (k === 'sex' || k === 'h' || k === 'w') { s[k] = val; const tl = t.closest('.st-tile'); if (tl) tl.classList.toggle('is-set', !!val); const tv = document.getElementById(t.id + '-v'); if (tv) tv.textContent = tileText(k, val) || 'Choose'; if (s.err) { delete s.err[k]; delete s.err.goal; } persist(); paintPlan(); return; }
  if (k === 'q' && s.c && e.type === 'input') { s.c.q = val; searchSoon(); }
}
function onSubmit(e){
  const f = e.target.closest && e.target.closest('[data-stform]'); if (!f || !A) return;
  e.preventDefault();
  const n = f.dataset.stform;
  if (n === 'signup') return submitSignup();
  if (n === 'uname') return saveUname();
  if (n === 'find') { const i = document.getElementById('st-q'); if (i) i.blur(); }
}
if (typeof document !== 'undefined') {
  document.addEventListener('input', onInput); document.addEventListener('change', onInput); document.addEventListener('submit', onSubmit);
}
// Remember the inviter's name from the link before app.js tidies the address bar (?add=CODE&by=Name).
try { const by = new URLSearchParams(location.search).get('by'); if (by && cleanInviter(by)) ls.set('kinn-inv-by', cleanInviter(by)); } catch (e) { /* no window */ }

register('start', async (a, b) => {
  if (!A) return;
  const v = view(), d = b.dataset;
  switch (a) {
    case 'create': ls.set('kinn-welcomed', '1'); v.showWelcome = false; v.authMode = 'signup'; v.authMsg = ''; v.focusH1 = true; return A.render();
    case 'signin': ls.set('kinn-welcomed', '1'); v.showWelcome = false; v.authMode = 'signin'; v.authMsg = ''; v.focusH1 = true; return A.render();
    case 'back': v.showWelcome = true; return A.render();
    case 'sugg': { const s = su(); s.uname = d.v; const i = document.getElementById('su-un'); if (i) i.value = d.v; s.checked = d.v; checkUname('su'); return; }
    case 'usugg': { const s = v.setup; s.uname = d.v; const i = document.getElementById('st-un'); if (i) i.value = d.v; checkUname('set'); return; }
    case 'goal': { const s = v.setup; s.goal = d.v; if (s.err) delete s.err.goal; persist();
      document.querySelectorAll('#st-03 .st-goals .kf-chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); paintPlan(); return; }
    case 'act': { const s = v.setup; s.act = d.v; if (s.err) delete s.err.act; persist();
      document.querySelectorAll('#st-03 .kf-seg-btn').forEach(x => { const on = x === b; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; }); paintPlan(); return; }
    case 'save': return saveAbout();
    case 'jback': return setStep('about');
    case 'pick': { const j = v.setup.j; j.sel[d.id] = !j.sel[d.id]; return A.render(); }
    case 'loc': return useLocation();
    case 'joingo': return joinGo();
    case 'skip': return setStep('crew');
    case 'add': return addPerson(d.uid);
    case 'copy': { const c = v.setup.c; if (!c.link) return; try { await navigator.clipboard.writeText(c.link); A.toast('Link copied.'); } catch (x) { A.toast('Couldn’t copy. Press and hold the link to copy it.'); } return; }
    case 'share': { const c = v.setup.c; if (!c.link) return; try { await navigator.share({title: 'Join me on KinnFit', url: c.link}); } catch (x) { /* closed */ } return; }
    case 'qr': { const c = v.setup.c; c.qr = !c.qr; if (c.qr && !c.qrSvg) { try { c.qrSvg = qrSvg(c.link, 'My KinnFit code'); } catch (x) { c.qrSvg = ''; } } return A.render(); }
    case 'done': return finish();
  }
});
