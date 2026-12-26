// KinnFit 4.0 P4 controller: Crew (F7) and, through p4m.js, Chats (F8). app.js calls init(api) once and routes data-act="kc" clicks here.
// The Crew tab itself is drawn into the main page (crewPage); everything else is a page or sheet in #k3layer.
import * as PG from './core/pages.js';
import {icon} from './icons.js';
import {esc, today, bioLinkHTML} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {retryBanner} from './states.js';
// D-15: the friends list could not be read (social.friendsErr, set by startListeners): say so instead of "Your crew starts here". Harmless when the flag is undefined.
const friendsRetry = () => (SO().friendsErr ? retryBanner('Couldn’t load your crew.', small('Try again', 'crewretry')) : '');
import * as C from './crew.js';
import {qrSvg} from './qr.js';
import * as P2 from './p2.js';
import * as NAV from '../ui6/nav.js'; // v6 nav: Crew page pieces (CREW-01 search, rows, add more) and Scan a code (CREW-03)
import {backHeadHTML} from './shell.js';
import {X, st, REG, U, S, SO, online, nm, first, face, blocked, isFriend, ls, lsJson, act, btn, ghost, small, ibtn, chip, err, banner, empty, field, sw, swRow, navRow, check, page, sheet, offlineNote,
  top, draw, push, replace, pop, closeAll, openSheet, closeSheet, isOpen, sentLog, noteSent, copyText, download, openReport} from './p4x.js';
import * as M from './p4m.js';

export {isOpen};
export function init(api) {
  X.A = api; M.setup();
  document.addEventListener('input', input);
  document.addEventListener('change', input);
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-kcform]'); if (f) { e.preventDefault(); const h = REG.submits[f.dataset.kcform]; if (h) h(f); } });
  window.addEventListener('pagehide', () => { try { M.flush(); flushRemove(); } catch (e) { /* closing */ } });
}
const A = () => X.A;
const toast = m => A().toast(m);

// ---------------- listeners (group invites addressed to me) ----------------
export function start() {
  const un = A().fb.watch('ginvites', { where: [['to', '==', U().uid]] }, rows => { st.ginv = rows; sigReset(); A().render(); M.onInvites(); }, e => console.warn('ginvites', e));
  return un;
}
export function stop() { st.ginv = []; }
export function reset() { closeAll(); st.stack = []; st.sheet = null; st.f = {}; st.invs = null; st.lk = { state: 'idle' }; st.seg = 'friends'; st.crew = false; st.q = ''; M.reset(); }
let lastSig = '';
const sigReset = () => { lastSig = ''; };
// Called after every app render: redraw an open page only when the data it shows changed.
export function onRender() {
  if (!isOpen() || !U()) return;
  const so = SO(), sig = [so.friends.length, so.reqIn.length, so.reqOut.length, so.chats.map(c => c.id + (c.lastAt || '') + (c.members || []).length + (c.invited || []).length + (c.admins || []).length).join(), st.ginv.length, blocked().length, online()].join('|');
  if (sig === lastSig) return; lastSig = sig;
  const t = top(); if (t && t.p === 'chat') M.onChats(); else draw();
}
export function back() { if (st.sheet) { closeSheet(); return true; } if (isOpen()) { pop(); return true; } if (st.crew && A().view.tab === 'chats') { st.crew = false; A().render(); return true; } return false; }
// v5.4 (owner, 19 Dec): Crew moved from Club to Chats. Chats shows a "Your crew" row; it opens the same Crew list.
export const openCrew = () => { st.crew = true; if (st.seg === 'requests' || st.seg === 'chats' || st.seg === 'groups') st.seg = 'friends'; };
export const crewOpen = () => !!st.crew;
export const closeCrew = () => { st.crew = false; };

// ---------------- the Crew tab (drawn into the main page) ----------------
const SEGS = [['friends', 'Friends'], ['requests', 'Requests'], ['chats', 'Chats'], ['groups', 'Groups']];
const pendingReq = () => SO().reqIn.filter(r => C.reqInVisible(r, Date.now())).length;
const groupInviteCount = () => st.ginv.filter(g => C.ginvState(g, Date.now(), blocked()) === 'live').length;
export const unreadChats = () => M.unreadCount();
export function crewPage(force, club) {
  // v2 reskin (C5): Club · Crew shows Friends | Requests; the Chats tab shows Chats | Groups. Same bodies and routes.
  const onChats = !club && (force === 'chats' || force === 'groups');
  if (onChats) { if (!(st.crew && st.seg === 'requests') && st.seg !== 'chats' && st.seg !== 'groups') st.seg = force; }
  else if (force) st.seg = force;
  else if (club && (st.seg === 'chats' || st.seg === 'groups')) st.seg = 'friends';
  const segs = SEGS.filter(s => (s[0] === 'chats' || s[0] === 'groups') === onChats);
  const n = { requests: pendingReq(), chats: M.unreadCount(), groups: groupInviteCount() };
  const seg = `<div class="k-seg k4-seg" role="tablist" aria-label="${onChats ? 'Chats' : 'Crew'}">${segs.map(s => `<button type="button" role="tab" aria-selected="${st.seg === s[0]}" ${act('seg', { v: s[0] })}>${s[1]}${n[s[0]] ? ` <span class="k-badge" aria-label="${n[s[0]]} new">${n[s[0]] > 9 ? '9+' : n[s[0]]}</span>` : ''}</button>`).join('')}</div>`;
  // v4.2 (owner, Figma 58): on Club · Crew there is no Friends | Requests switch; requests sit inline, "See all" opens the full list.
  if (club) return A().clubHead(`<button type="button" class="kf-iconbtn kf-press" aria-label="My code" ${act('mycode')}>${icon('qr', 24)}</button>`) /* v6 nav: CREW-01 My code circle → CREW-03 */ + `<div class="k4-body kcr-crew">${offlineNote()}${st.seg === 'requests' ? `<button type="button" class="kcr-backlink" ${act('seg', { v: 'friends' })}>${icon('back', 18)}<span>Crew</span></button>` + requestsBody() : crewBody()}</div>`;
  // v5.0 Monochrome (Figma 9.1): Chats has no Chats | Groups switch; Groups is a filter chip and the pencil starts a new message.
  // v5.9.0: back, title, one action; "Your crew" is the first row, shaped like a chat.
  const qr = `<button type="button" class="kf-iconbtn kf-press" aria-label="My code" ${act('mycode')}>${icon('qr', 24)}</button>`;
  if (onChats && st.crew && st.seg === 'requests') return backHeadHTML({ title: 'Requests', backLabel: 'Back to your crew', backAct: act('seg', { v: 'friends' }) }) + `<div class="k4-body kcr-crew">${offlineNote()}${requestsBody()}</div>`;
  if (onChats && st.crew) return backHeadHTML({ title: 'Your crew', backLabel: 'Back to chats', backAct: act('crewout'), right: qr }) + `<div class="k4-body kcr-crew">${offlineNote()}${crewBody()}</div>`;
  if (onChats) { if (st.seg === 'groups') { st.seg = 'chats'; st.cf = 'groups'; } const fr = A().friendRows(), inn = SO().reqIn.filter(r => C.reqInVisible(r, Date.now())).length;
    const crewRow = `<button type="button" class="kx-chat kx-crewrow kf-press" ${act('crewin')}><span class="kx-disc" aria-hidden="true">${icon('users', 24)}</span><span class="kx-chat-t"><b>Your crew</b><small>${fr.length ? fr.length + (fr.length === 1 ? ' person' : ' people') : 'Add friends'}</small></span>${inn ? `<span class="kx-newtext">${inn}${inn === 1 ? ' request' : ' requests'}</span>` : ''}</button>`;
    return backHeadHTML({ title: 'Chats', backLabel: 'Back to Kin', backAct: 'data-act="tab" data-tab="home"', right: `<button type="button" class="kf-iconbtn kf-press" aria-label="New message" ${act('newmsg')}>${icon('edit', 24)}</button>` }) + `<div class="k4-body kch-list kx-chats">${offlineNote()}${M.chatsBody(crewRow)}</div>`; }
  const body = st.seg === 'requests' ? requestsBody() : st.seg === 'chats' ? M.chatsBody() : st.seg === 'groups' ? M.groupsBody() : friendsBody();
  // v2 reskin (C1): Crew sits under the Club tab header; on the Chats tab the header reads Chats.
  const add = ibtn('plus', 'Add a friend', 'add');
  const head = club ? A().clubHead(add) : A().tabHead(onChats ? 'Chats' : 'Crew', '', onChats ? '' : add);
  return head + seg + `<div class="k4-body" role="tabpanel">${offlineNote()}${body}</div>`;
}
function friendRowHTML(x) {
  const st_ = A().statusOf(x.p), fav = (S().favFriends || []).includes(x.id), min = A().liveWeekMin(x.p);
  return `<button type="button" class="k-row is-link" ${act('friend', { uid: x.id })}>${face(x.id, 40, x.p.name)}<span class="k-row-main">${esc(x.p.name)}${fav ? ' <span class="k4-star" aria-label="Favourite">' + icon('star', 14, { filled: true }) + '</span>' : ''}<small>${esc(st_.text)}${min > 0 ? ' · ' + min + ' min this week' : ''}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`;
}
function friendsBody() {
  const all = A().friendRows(), q = st.q.trim().toLowerCase();
  const list = q ? all.filter(x => String((x.p && x.p.name) || '').toLowerCase().includes(q) || String((x.p && x.p.username) || '').toLowerCase().includes(q)) : all;
  const now = list.filter(x => A().statusOf(x.p).on);
  const bd = C.birthdaysSoon(all.map(x => x.id), SO().pubs, today(), 14);
  const sh = `<div class="k4-actions">${small('Add friend', 'add', { icon: 'plus' })}${small('My code', 'mycode', { icon: 'qr' })}${small('Invite link', 'invites', { icon: 'link' })}</div>`;
  if (!all.length && SO().friendsErr) return friendsRetry();
  if (!all.length) return empty('users', 'Your crew starts here', 'No crew yet. Add friends by @username or invite link.', `<div class="k4-stack">${btn('Add friend', 'add', { icon: 'plus' })}${ghost('Share my @username', 'shareuser', { icon: 'share' })}${ghost('Create invite link', 'invites', { icon: 'link' })}</div>`)
    + (pendingReq() ? banner('', 'users', `${pendingReq()} request${pendingReq() > 1 ? 's' : ''} waiting.`, small('See requests', 'seg', { d: { v: 'requests' } })) : '');
  return `${pendingReq() ? banner('', 'users', `${pendingReq()} request${pendingReq() > 1 ? 's are' : ' is'} waiting for you.`, small('See requests', 'seg', { d: { v: 'requests' } })) : ''}
    ${bd.length ? `<button type="button" class="k-row is-link k4-card" ${act('bdays')}>${icon('calendar', 22)}<span class="k-row-main">${bd[0].days === 0 ? 'Birthday today: ' + esc(first(nm(bd[0].id))) : 'Birthdays coming up'}<small>${bd.length} in the next 14 days</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>` : ''}
    ${sh}
    <div class="k-field"><label class="k-label" for="kcsearch">Search your crew</label><input class="k-input" id="kcsearch" type="search" data-kcin="q" value="${esc(st.q)}" placeholder="Name or @username" autocomplete="off" autocapitalize="off"></div>
    ${now.length && !q ? `<section aria-label="Active now"><h2 class="k-group-title">Active now</h2><div class="k4-strip">${now.map(x => `<button type="button" class="k4-face" ${act('friend', { uid: x.id })}>${face(x.id, 52, x.p.name)}<span>${esc(first(x.p.name))}</span></button>`).join('')}</div></section>` : ''}
    ${q ? '' : P2.closeRow()}
    <section aria-label="All friends"><h2 class="k-group-title">${q ? 'Results' : 'All friends'} <span class="k-help">${list.length}</span></h2>
      ${list.length ? `<div class="k-list">${list.map(friendRowHTML).join('')}</div>` : `<p class="k-help" role="status">No one in your crew matches “${esc(st.q.trim())}”.</p>`}</section>
    <div class="k-list k4-more">${navRow('ban', 'Blocked people', '', 'blocked', {}, blocked().length ? String(blocked().length) : '')}</div>`;
}
function reqRow(r) {
  return `<div class="k-row k-row--static k4-req">${face(r.from, 40, r.fromName)}<span class="k-row-main"><button type="button" class="k-linkbtn k4-name" ${act('person', { uid: r.from })}>${esc(r.fromName)}</button><small>${(SO().pubs[r.from] || {}).username ? '@' + esc(SO().pubs[r.from].username) + ' · ' : ''}${r.inv ? 'Sent from your invite link' : 'Wants to be friends'}</small></span>
      <span class="k4-reqbtns">${small('Accept', 'accept', { d: { uid: r.from }, dis: !online() })}${small('Decline', 'decline', { d: { uid: r.from }, dis: !online() })}<button type="button" class="k-iconbtn" ${act('reqmore', { uid: r.from })} aria-label="More for ${esc(r.fromName)}">${icon('more', 22)}</button></span></div>`;
}
// Club · Crew (v5.0 Monochrome, Figma 6.1): Requests · N, the "haven't moved this week" nudge card, Active today, Your crew.
// Rows are flat with a bottom divider; Add friends is the person-plus icon in the top bar.
// v5.0.1 (Figma 6.1): what a friend did today, from a post of theirs already in your feed ("Ran 5.2 km · 7:42 am").
const lastToday = uid => { const now = Date.now(), tsMs = C.tsMs, todayLine = C.todayLine; const evs = (SO().feed || []).filter(e => e.uid === uid).sort((a, b) => tsMs(b.at) - tsMs(a.at)); for (const e of evs) { const t = todayLine(e, now); if (t) return t; } return ''; };
// v5.0.1 (Figma 6.1): "2 mutual" on a request, from the friend list a public card already shows.
const secHead = (title, more) => `<div class="kcr-sechead"><h2>${esc(title)}</h2>${more || ''}</div>`;
function crewBody() {
  // v6 nav (CREW-01): search first, requests, what your crew did today, your crew with Chat / Nudge in each row, add more,
  // then people you may know. The "haven't moved this week" card is gone: Nudge sits in each quiet friend's row.
  const all = A().friendRows(), cv = C.crewView(all, p => A().statusOf(p).on, today());
  const now = Date.now(), inn = SO().reqIn.filter(r => C.reqInVisible(r, now));
  // v5.3.0 (audit F10, owner rule "one object, one place"): requests are answered in one place. Crew shows one row that opens them.
  const reqs = inn.length ? `<section class="kcr-sec" aria-label="Friend requests"><div class="kcr-list kcr-more">${navRow('users', inn.length === 1 ? '1 friend request' : inn.length + ' friend requests', inn.slice(0, 3).map(r => first(r.fromName || 'Someone')).join(', ') + (inn.length > 3 ? ' and ' + (inn.length - 3) + ' more' : ''), 'seg', { v: 'requests' })}</div></section>` : '';
  const search = NAV.crewSearchHTML(st.q), pymk = REG.pymk ? REG.pymk() : '';
  if (!all.length && SO().friendsErr) return search + friendsRetry() + reqs;
  if (!all.length) return search + reqs + empty('users', 'Your crew starts here', 'Add friends by @username, your code or an invite link.', NAV.addMoreHTML()) + pymk;
  const qs = st.q.trim().toLowerCase().replace(/^@/, '');
  const moved = new Set(cv.active.map(x => x.id));
  const row = (x, today_) => NAV.crewRowHTML(x, { moved: moved.has(x.id), canNudge: !x.p.noNudge && x.p.away !== true, first: first(x.p.name), name: x.p.name, face: face(x.id, 40, x.p.name), line: (today_ && lastToday(x.id)) || A().statusOf(x.p).text });
  if (qs) { const hits = all.filter(x => String((x.p && x.p.name) || '').toLowerCase().includes(qs) || String((x.p && x.p.username) || '').toLowerCase().startsWith(qs)); return search + `<section class="kcr-sec" aria-label="Results">${secHead('In your crew · ' + hits.length)}${hits.length ? `<div class="kcr-list">${hits.map(x => row(x, true)).join('')}</div>` : `<p class="k-help" role="status">No one in your crew matches “${esc(st.q.trim())}”.</p>`}</section>`; }
  const active = cv.active.length ? `<section class="kcr-sec" aria-label="Today">${secHead('Today')}<div class="kcr-list">${cv.active.slice(0, 5).map(x => row(x, true)).join('')}</div></section>` : '';
  const rest = st.all ? all : all.filter(x => !moved.has(x.id)), pool = st.all ? rest : rest.slice(0, 8);
  const list = `<section class="kcr-sec" aria-label="Your crew">${secHead('Your crew · ' + all.length, st.all ? `<button type="button" class="kcr-seeall" ${act('crewall', { v: '0' })}>Done</button>` : '')}${pool.length ? `<div class="kcr-list">${pool.map(x => row(x, false)).join('')}</div>` : '<p class="k-help" role="status">Everyone moved today.</p>'}${!st.all && rest.length > pool.length ? `<button type="button" class="kcr-morelink" ${act('crewall', { v: '1' })}>See all ${all.length}</button>` : ''}</section>`;
  const bd = C.birthdaysSoon(all.map(x => x.id), SO().pubs, today(), 14);
  const extra = bd.length ? `<div class="kcr-list kcr-more">${navRow('calendar', bd[0].days === 0 ? 'Birthday today: ' + first(nm(bd[0].id)) : 'Birthdays coming up', bd.length + ' in the next 14 days', 'bdays')}</div>` : '';
  return search + reqs + active + list + `<section class="kcr-sec" aria-label="Add more">${secHead('Add more')}${NAV.addMoreHTML()}</section>` + pymk + extra;
}
// Crew ⋯ menu: the links that used to sit under the list (owner: keep the page clean).
REG.clicks.crewmore = () => openSheet({ t: 'crewmore' });
REG.sheets.crewmore = () => sheet('Crew', `<div class="k-list"><button type="button" class="k-row is-link" ${act('crewclose')}>${icon('star', 22)}<span class="k-row-main">Close friends</span><span class="k-row-end">${icon('chevron', 20)}</span></button>${navRow('qr', 'My code', '', 'mycode')}${navRow('link', 'Invite link', '', 'invites')}${navRow('ban', 'Blocked people', '', 'blocked', {}, blocked().length ? String(blocked().length) : '')}</div>`);
REG.clicks.crewclose = b => { closeSheet(); P2.click('closeopen', b); };
REG.clicks.crewall = b => { st.all = b.dataset.v === '1'; if (!st.all) st.q = ''; A().render(); };
function requestsBody() {
  const now = Date.now(), inn = SO().reqIn.filter(r => C.reqInVisible(r, now)), out = SO().reqOut.filter(r => !isFriend(r.to));
  const rin = inn.map(reqRow).join('');
  const rout = out.map(r => { const s = C.reqOutState(r, now); return `<div class="k-row k-row--static">${face(r.to, 40, r.toName)}<span class="k-row-main">${esc(r.toName || 'A friend')}<small>${s === 'expired' ? 'Expired. You can send it again.' : 'Sent · expires in ' + C.reqDaysLeft(r, now) + ' days'}</small></span>${small(s === 'expired' ? 'Remove' : 'Cancel', 'cancelreq', { d: { uid: r.to } })}</div>`; }).join('');
  return `${!online() ? '' : ''}<section aria-label="Received"><h2 class="k-group-title">Received</h2>${inn.length ? `<div class="k-list">${rin}</div><p class="k-help">Not sure it’s them? Tap the name to preview first. Declining is private: they aren’t told.</p>` : '<p class="k-help">No requests waiting.</p>'}</section>
    <section aria-label="Sent"><h2 class="k-group-title">Sent</h2>${out.length ? `<div class="k-list">${rout}</div>` : '<p class="k-help">You have no requests out.</p>'}</section>`;
}

// ---------------- requests ----------------
const lookupBlocked = uid => blocked().includes(uid);
export async function sendRequest(uid, name, tok) {
  const me = U().uid, now = Date.now(), fb = A().fb;
  if (!online()) return 'offline';
  if (uid === me) return 'self';
  if (isFriend(uid)) return 'friend';
  if (lookupBlocked(uid)) return 'notfound';
  if (SO().reqIn.find(r => r.from === uid && C.reqInVisible(r, now))) return (await A().acceptReq(uid, true)) ? 'accepted' : 'error'; // SP-F1: a failed accept is not "friends"
  if (!C.canSendMore(sentLog(), now)) return 'limit';
  const old = SO().reqOut.find(r => r.to === uid);
  try {
    if (old) { if (C.reqExpired(old, now)) await fb.del('requests/' + me + '_' + uid); else return 'pending'; }
    const req = { from: me, to: uid, fromName: A().myName(), toName: String(name || 'Friend').slice(0, 40), at: fb.now() };
    if (SO().myCode) req.fromCode = SO().myCode;
    const path = 'requests/' + me + '_' + uid;
    if (tok) { req.inv = tok; const inv = await fb.get('invites/' + tok); await fb.batch([{ op: 'set', path, data: req }, { op: 'update', path: 'invites/' + tok, data: { uses: (inv.uses || 0) + 1 } }]); }
    else await fb.set(path, req);
    noteSent(); A().pushSend({ t: 'req', to: uid });
    // v5.2.2: no read of their request to us here: it is refused when there is none (every time), and the live list of
    // requests to me (checked above) already has it when there is one.
    return 'ok';
  } catch (e) { console.warn(e); return e && e.code === 'permission-denied' ? 'denied' : 'error'; }
}
const SEND_MSG = { ok: 'Request sent. You’ll be friends when they accept.', accepted: 'You are now friends.', pending: 'You already sent a request.', friend: 'You’re already friends.', self: 'That’s you.', limit: 'You’ve sent 20 requests today. Try again tomorrow.', offline: 'Needs internet.', denied: 'You can’t send a request to this person right now.', error: 'Couldn’t send the request. Try again.', notfound: 'You can’t send a request to this person right now.' };
REG.clicks.accept = async b => { const u = b.dataset.uid; if (!online()) { toast('Needs internet.'); return; } const r = SO().reqIn.find(x => x.from === u); if (!(await A().acceptReq(u))) return; /* SP-F2 */ A().announce('You and ' + first(r ? r.fromName : nm(u)) + ' are now friends.'); };
REG.clicks.decline = async b => {
  const u = b.dataset.uid; if (!online()) { toast('Needs internet.'); return; }
  try { await A().fb.update('requests/' + u + '_' + U().uid, { declined: true }); SO().reqIn = SO().reqIn.filter(r => r.from !== u); A().render(); toast('Request removed.'); }
  catch (e) { try { await A().fb.del('requests/' + u + '_' + U().uid); SO().reqIn = SO().reqIn.filter(r => r.from !== u); A().render(); toast('Request removed.'); } catch (e2) { toast('Couldn’t decline. Try again.'); } }
};
REG.clicks.cancelreq = async b => {
  const u = b.dataset.uid, r = SO().reqOut.find(x => x.to === u); if (!online()) { toast('Needs internet.'); return; }
  try { await A().fb.del('requests/' + U().uid + '_' + u); SO().reqOut = SO().reqOut.filter(x => x.to !== u); A().render(); draw();
    if (r && !C.reqExpired(r, Date.now())) A().toastAction('Request cancelled.', 'Undo', async () => { const res = await sendRequest(u, r.toName); if (res !== 'ok') toast(SEND_MSG[res]); }, 8000); else toast('Removed.'); }
  catch (e) { toast('Couldn’t cancel. Try again.'); }
};
REG.clicks.reqmore = b => openSheet({ t: 'reqmore', uid: b.dataset.uid });
REG.sheets.reqmore = s => { const r = SO().reqIn.find(x => x.from === s.uid) || {}; return sheet(r.fromName || 'Request', `<div class="k-list">${navRow('user', 'Preview profile', '', 'person', { uid: s.uid })}${navRow('flag', 'Report', '', 'reportperson', { uid: s.uid })}${navRow('ban', 'Block', 'They aren’t told', 'block', { uid: s.uid })}</div>`); };
REG.clicks.crewin = () => { openCrew(); A().render(); window.scrollTo(0, 0); A().announce('Crew'); };
REG.clicks.crewout = () => { st.crew = false; A().render(); window.scrollTo(0, 0); A().announce('Chats'); };
REG.clicks.seg = b => { st.seg = b.dataset.v; const ch = st.seg === 'chats' || st.seg === 'groups'; A().view.tab = 'chats'; st.crew = !ch; A().render(); window.scrollTo(0, 0); A().announce(({ friends: 'Friends', requests: 'Requests', chats: 'Chats', groups: 'Groups' })[st.seg]); };

// ---------------- add a friend (F7-02) and the person preview (F7-03) ----------------
// v5.0.1: a name typed in Add friends also finds people already in your crew (their names are already yours to see).
export function friendMatches(q) {
  q = String(q || '').trim().replace(/^@/, '').toLowerCase(); if (q.length < 2) return [];
  const pubs = SO().pubs || {};
  return (SO().friends || []).filter(u => { const p = pubs[u] || {}; return String(p.name || '').toLowerCase().split(/\s+/).some(w => w.startsWith(q)) || String(p.name || '').toLowerCase().startsWith(q) || String(p.username || '').toLowerCase().startsWith(q); }).slice(0, 8);
}
REG.clicks.crewretry = () => { const a = A(); if (a.retryFriends) a.retryFriends(); else a.render(); };
REG.clicks.add = () => { st.f.uname = ''; st.lk = { state: 'idle' }; push({ p: 'add' }); };
REG.views.add = () => {
  const lk = st.lk, un = S().username;
  const msg = { bad: 'Usernames are 3 to 20 letters, numbers or _.', notfound: 'No one has @' + (lk.name || '') + '.' + ((lk.fm || []).length ? ' Friends with that name are below.' : ' Check the spelling.'), self: 'That’s your own @username.', offline: 'Needs internet to search.', error: 'Couldn’t reach that account. Try again.', limit: SEND_MSG.limit }[lk.state];
  const well = n => `<span class="kf-well" aria-hidden="true">${icon(n, 20)}</span>`;
  const row = (n, t, sub, k, extra) => `<button type="button" class="kcr-row kf-press" ${act(k)}>${well(n)}<span class="kcr-pt"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>`;
  return page('Add friends', `<form data-kcform="lookup" class="k-form kcr-addform" role="search" novalidate>
      <div class="kf-searchfield">${icon('search', 18)}<label class="k-sr" for="kcun">Friend’s @username</label><input class="k-input" id="kcun" type="search" enterkeyhint="search" data-kcin="uname" maxlength="21" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="@username" value="${esc(st.f.uname || '')}" aria-describedby="kcun-h"></div>
      <span class="k-sr" id="kcun-h">Type your friend’s @username, then search.</span>
      ${msg ? ((lk.fm || []).length ? `<p class="k-help" role="status">${esc(msg)}</p>` : err(msg)) : ''}${lk.state === 'searching' ? '<p class="k-help" role="status">Searching…</p>' : ''}<button type="submit" class="k-sr">Find</button></form>
    ${lk.state === 'found' ? personCard(lk.uid, lk.pub) : ''}
    ${(lk.fm || []).length ? `<section class="kcr-sec" aria-label="In your crew"><div class="kcr-sechead"><h2>In your crew</h2></div><div class="kcr-list">${lk.fm.map(u => { const p = (SO().pubs || {})[u] || {}, n = p.name || 'Friend'; return `<button type="button" class="kcr-row kf-press" data-act="friend" data-uid="${esc(u)}">${face(u, 40, n)}<span class="kcr-pt"><b>${esc(n)}</b><small>${p.username ? '@' + esc(p.username) + ' · ' : ''}Friends</small></span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>`; }).join('')}</div></section>` : ''}
    <div class="kcr-list">${un ? row('share', 'Share my @' + esc(un), '', 'shareuser') : ''}${row('qr', 'My code', 'Friends scan to add you', 'mycode')}${row('send', 'Invite link', 'You approve every request', 'invites')}</div>${REG.pymk ? REG.pymk() : ''}`, { right: lk.state === 'found' ? strangerMenu(lk.uid) : '' });
};
REG.views.add.after = () => { if (!st.f.uname && !st.sheet) { const i = document.getElementById('kcun'); if (i && document.activeElement === document.body) i.focus(); } };
REG.submits.lookup = async () => {
  // v4.2.2 (U4): a typed name with other characters, or the wrong length, is explained instead of searched for.
  const raw = String(st.f.uname || '').trim().replace(/^@/, '').toLowerCase();
  const fm = friendMatches(raw);
  if (!/^[a-z0-9_]{3,20}$/.test(raw)) { st.lk = fm.length ? { state: 'friends', name: raw, fm } : { state: 'bad', name: raw }; draw(); return; }
  const name = raw;
  if (name.length < 3) { st.lk = { state: 'notfound', name }; draw(); return; }
  if (!online()) { st.lk = { state: 'offline' }; draw(); return; }
  if (name === S().username) { st.lk = { state: 'self', name }; draw(); return; }
  st.lk = { state: 'searching', name }; draw();
  try {
    const rec = await A().fb.get('usernames/' + name);
    if (!rec || !rec.uid || lookupBlocked(rec.uid)) { st.lk = { state: 'notfound', name, fm }; draw(); return; }
    const pub = await A().fb.get('public/' + rec.uid).catch(() => null);
    if (!pub || pub.away === true) { st.lk = { state: 'notfound', name, fm }; draw(); return; }
    SO().pubs[rec.uid] = pub; st.lk = { state: 'found', uid: rec.uid, pub, name, fm: fm.filter(u => u !== rec.uid) }; draw();
  } catch (e) { st.lk = { state: 'error', name }; draw(); }
};
// One card for a person who is not (yet) a friend. A private account shows only the name and @username.
function personCard(uid, pub, o) {
  o = o || {}; const now = Date.now(), name = (pub && pub.name) || (o.name) || 'Someone', f = isFriend(uid), lim = pub && pub.private === true && !f;
  const rin = SO().reqIn.find(r => r.from === uid && C.reqInVisible(r, now)), rout = SO().reqOut.find(r => r.to === uid);
  let actions = '';
  if (uid === U().uid) actions = '<p class="k-help">This is you.</p>';
  else if (f) actions = `<p class="k-help">You’re already friends.</p>${btn('Open profile', 'friend', { d: { uid } })}`;
  else if (rin) actions = `<div class="k3-row2">${btn('Accept', 'accept', { d: { uid }, dis: !online() })}${ghost('Decline', 'decline', { d: { uid }, dis: !online() })}</div>`;
  else if (rout && !C.reqExpired(rout, now)) actions = `<p class="k-help" role="status">Request sent.</p>${ghost('Cancel request', 'cancelreq', { d: { uid } })}`;
  else actions = `${btn(o.invitedBy ? 'Add ' + first(name) : 'Send request', 'sendreq', { d: { uid, name, tok: o.tok || '' }, dis: !online() })}${!online() ? '<p class="k-help">Needs internet.</p>' : ''}`;
  return `<section class="k-card k4-person" aria-label="${esc(name)}">${face(uid, 72, name)}<h2>${esc(name)}</h2>${pub && pub.username ? `<span class="k-help">@${esc(pub.username)}</span>` : ''}${pub && !lim ? bioLinkHTML(pub.bio, pub.link) : ''}
    ${o.invitedBy ? `<p class="k4-invby">${esc(first(name))} invited you.</p>` : ''}
    ${lim ? `<p class="k-help">${esc(first(name))}’s account is private. You’ll see ${esc(first(name))}’s posts once you’re friends.</p>` : ''}
    ${actions}</section>`; // v5.3.0 (audit F11): Report and Block moved to the ⋯ menu in the header
}
// v6.1.0 (BUG-049): after Add, the row goes away and the next person slides under the finger, so a double tap asked them too.
// A tap on the same spot within a second of that redraw is not meant for the new row.
let lastAdd = null;
export const strayTap = (last, now, p) => !!last && now - last.at < 1000 && Math.abs(last.y - p.y) < 30 && Math.abs(last.x - p.x) < 30;
const tapAt = b => { try { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } catch (e) { return { x: 0, y: 0 }; } };
REG.clicks.sendreq = async b => {
  const p = tapAt(b); if (strayTap(lastAdd, Date.now(), p) && lastAdd.uid !== b.dataset.uid) return;
  const d = { ...b.dataset }; /* a copy: a redraw reuses this button for the next person */ b.disabled = true; lastAdd = { at: Date.now(), ...p, uid: d.uid }; // now as well: the list can move before the request is saved
  const res = await sendRequest(d.uid, d.name, d.tok || null);
  if (st.landing) st.landing.done = res;
  toast(SEND_MSG[res] || SEND_MSG.error);
  if (res === 'denied' && st.lk.state === 'found') st.lk = { state: 'notfound', name: st.lk.name };
  A().render(); draw(); lastAdd = { at: Date.now(), ...p, uid: d.uid };
};
REG.clicks.person = async b => {
  const uid = b.dataset.uid; st.sheet = null;
  if (!SO().pubs[uid]) { try { const p = await A().fb.get('public/' + uid); if (p) SO().pubs[uid] = p; } catch (e) { /* shows the name we have */ } }
  if (isFriend(uid)) { openFriend(uid); return; }
  push({ p: 'person', uid });
};
REG.views.person = t => { const r = SO().reqIn.find(x => x.from === t.uid) || SO().reqOut.find(x => x.to === t.uid) || {}; const pub = SO().pubs[t.uid]; return page('Profile', personCard(t.uid, pub, { name: r.fromName || r.toName }) + (t.uid !== U().uid ? P2.profilePostsHTML(t.uid, pub, isFriend(t.uid)) : ''), { right: strangerMenu(t.uid) }); };
// code review: every screen that shows a stranger's card (profile, Add friends result, invite) keeps Report and Block in this menu
function strangerMenu(uid) { return uid && uid !== U().uid && !isFriend(uid) ? ibtn('more', 'Options', 'personmore', { uid }) : ''; }
REG.clicks.personmore = b => openSheet({ t: 'personmore', uid: b.dataset.uid });
REG.sheets.personmore = s => { const n = (SO().pubs[s.uid] || {}).name || 'this person'; return sheet(n, `<div class="k-list">${navRow('flag', 'Report ' + first(n), '', 'reportperson', { uid: s.uid })}<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: s.uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(n))}</span></button></div>`); };
// v4.2: load the posts a visitor may see, then redraw once they arrive.
const loadPosts = t => { if (t.uid === U().uid) return; const pub = SO().pubs[t.uid]; P2.loadProfilePosts(t.uid, pub, isFriend(t.uid)).then(ch => { if (ch && top() && top().uid === t.uid) draw(); }); };
REG.views.person.after = loadPosts;

// ---------------- friend profile (F7-04) and menu (F7-05) ----------------
export function openFriend(uid) {
  if (!uid) return;
  if (uid === U().uid) return;
  if (!isFriend(uid)) { REG.clicks.person({ dataset: { uid } }); return; }
  if (top() && top().p === 'friend' && top().uid === uid) return;
  push({ p: 'friend', uid });
}
REG.clicks.friend = b => openFriend(b.dataset.uid);
REG.views.friend = t => {
  const uid = t.uid, p = SO().pubs[uid] || { name: 'Friend' }, s = A().statusOf(p), fn = esc(first(p.name)), away = p.away === true, shares = !!p.lastActive;
  const partner = SO().partner === uid ? ' <span aria-label="partner">💑</span>' : '';
  // v5.0 Monochrome (Figma 4.4): @username title, avatar 88, name, bio, three numbers, Message / Nudge / In your crew, then the post grid.
  const pc = P2.profilePostsState(uid), posts = pc && pc.state === 'ok' ? pc.list.filter(e => e.hide !== true).length : '–';
  const streak = A().liveStreak(p) > 1 ? A().liveStreak(p) : 0;
  const col = (v, w) => `<span class="kf-pnum"><b class="num">${esc(String(v))}</b><small>${w}</small></span>`;
  const nums = away ? `<p class="k-help" role="status">${fn} is taking a break.</p>` : shares ? `<div class="kf-pnums">${col(posts, posts === 1 ? 'post' : 'posts')}${col(A().liveWeekMin(p), 'min this week')}</div>` : `<div class="kf-pnums">${col(posts, posts === 1 ? 'post' : 'posts')}</div><p class="k-help">${fn} keeps their activity private.</p>`;
  const pill = (ic, label, k, cls) => `<button type="button" class="kf-pill ${cls} kf-press" ${act(k, { uid })}>${icon(ic, 16)}<span>${label}</span></button>`;
  return page(p.username ? '@' + p.username : (p.name || 'Friend'), `<section class="kf-prof kf-prof--row kf-fprof" aria-label="${esc(p.name || 'Friend')}"><span class="kf-profav">${P2.streakRingHTML(face(uid, 88, p.name), shares && !away ? streak : 0)}${shares && !away && streak ? `<span class="sr">${streak} day streak</span>` : ''}</span>
      <div class="kf-profside"><h2 class="kf-profname${String(p.name || '').length > 20 ? ' is-long' : ''}">${esc(p.name)}${partner}</h2>
      ${nums}</div>
      ${p.bio || p.link ? `<div class="kf-profbio">${bioLinkHTML(p.bio, p.link)}</div>` : ''}
      <div class="kf-profact">${pill('chat', 'Message', 'dm', 'kf-pill--soft')}${!s.on && !p.noNudge && !away ? pill('nudge', 'Nudge', 'nudge', 'kf-pill--soft') : ''}${pill('check', 'In your crew', 'fmenu', 'kf-btn-text')}</div></section>
    ${P2.profilePostsHTML(uid, p, true)}`,
    { right: ibtn('more', 'More options for ' + (p.name || 'friend'), 'fmenu', { uid }) });
};
REG.views.friend.after = loadPosts;
REG.clicks.dm = async b => { const uid = b.dataset.uid; if (!online()) { toast('Needs internet to start a chat.'); return; } closeAll(); await A().openDM(uid); };
REG.clicks.cheer = b => openSheet({ t: 'cheer', uid: b.dataset.uid });
REG.sheets.cheer = s => sheet('Cheer ' + first(nm(s.uid)), `<div class="k-list">${['Great work today!', 'You’re on fire 🔥', 'Proud of you', 'Keep it going 💪'].map(t => `<button type="button" class="k-row is-link" ${act('cheersend', { uid: s.uid, t })}><span class="k-row-main">${esc(t)}</span></button>`).join('')}</div>`);
REG.clicks.cheersend = async b => {
  const uid = b.dataset.uid, lk = 'kinn-shouts-' + uid + '-' + today(), n = +(ls.get(lk) || 0);
  if (!online()) { toast('Needs internet.'); return; }
  if (n >= 3) { toast('You’ve sent 3 cheers today. Save some for tomorrow.'); return; }
  ls.set(lk, String(n + 1)); closeSheet();
  try { await A().sendNotifStrict(uid, 'shout_' + Date.now() + '_' + U().uid, { kind: 'shoutout', text: b.dataset.t.slice(0, 100) }); toast('Cheer sent.'); } catch (e) { toast('Couldn’t send. Try again.'); }
};
REG.clicks.nudge = b => { closeSheet(); A().P2click('nudgeopen', b); };
REG.clicks.fmenu = b => openSheet({ t: 'fmenu', uid: b.dataset.uid });
REG.sheets.fmenu = s => {
  const uid = s.uid, p = SO().pubs[uid] || {}, close = (S().closeFriends || []).includes(uid), muted = P2.isMuted(uid), partner = SO().partner === uid;
  const pOut = SO().partnerOut && SO().partnerOut.members.includes(uid);
  return sheet(p.name || 'Friend', `<div class="k-list">
    ${navRow('heart', 'Send a cheer', 'A quick note to cheer ' + esc(first(p.name)) + ' on', 'cheer', { uid })}
    ${swRow(close, 'closetoggle', 'Close friend', 'They see your Close friends posts', { uid })}
    ${partner ? navRow('heart', 'Open couple page', '', 'couple') : pOut ? `<div class="k-row k-row--static"><span class="k-row-main">Partner request sent</span></div>` : !SO().partner ? navRow('heart', 'Ask to be partners', 'You both see each other’s logs', 'partnerask', { uid }) : ''}
    ${swRow(muted, 'mutetoggle', 'Mute activity', 'Hide their posts and stories', { uid })}
    ${navRow('user', 'Remove friend', '', 'removefriend', { uid })}
    ${navRow('flag', 'Report', '', 'reportperson', { uid })}
    <button type="button" class="k-row k-row--danger is-link" ${act('block', { uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(p.name))}</span></button></div>`);
};
REG.clicks.closetoggle = async b => { if (!online()) { toast('Needs internet.'); return; } await P2.setClose(b.dataset.uid, !(S().closeFriends || []).includes(b.dataset.uid)); draw(); };
REG.clicks.mutetoggle = b => { const u = b.dataset.uid; if (P2.isMuted(u)) P2.unmuteFriend(u); else P2.muteFriend(u); closeSheet(); };
REG.clicks.partnerask = b => { closeSheet(); A().partnerAsk(b.dataset.uid); }; // v4.0.0-alpha.7 (F10): choose what to share on the request page (ui4/p6c.js)
REG.clicks.couple = () => { closeAll(); A().view.tab = 'couple'; A().render(); };
REG.clicks.reportperson = b => { const u = b.dataset.uid, p = SO().pubs[u] || {}; st.sheet = null; openReport({ title: 'Report ' + (p.name || 'this person'), chat: 'profile', msg: u, about: u, text: 'Profile: ' + (p.name || 'Someone') + (p.username ? ' (@' + p.username + ')' : '') }); };

// ---- remove friend: confirm, hide at once, commit after 8 seconds unless Undo ----
const pendingRemove = {};
function flushRemove() { Object.keys(pendingRemove).forEach(u => { const p = pendingRemove[u]; clearTimeout(p.t); p.commit(); }); }
REG.clicks.removefriend = async b => {
  const uid = b.dataset.uid, name = nm(uid);
  const ok = await confirmDialog({ title: 'Remove ' + first(name) + '?', body: first(name) + ' leaves your crew. You can add them again by @username. They aren’t told.', confirmLabel: 'Remove friend', cancelLabel: 'Keep friend', danger: true });
  if (!ok) return;
  st.sheet = null; const hidden = SO().friends.slice();
  SO().friends = SO().friends.filter(x => x !== uid); closeAll(); A().render();
  const commit = async () => { delete pendingRemove[uid]; try { await A().removeFriend(uid); } catch (e) { SO().friends = hidden; A().render(); toast('Couldn’t remove. Try again.'); } };
  const t = setTimeout(commit, 8000); pendingRemove[uid] = { t, commit };
  A().toastAction('Removed ' + first(name) + ' from your crew.', 'Undo', () => { clearTimeout(t); delete pendingRemove[uid]; SO().friends = hidden; A().render(); }, 8000);
};

// ---------------- block (F7-08), blocked list, LC-18 ----------------
REG.clicks.block = b => { const uid = b.dataset.uid; st.f.alsoReport = false; st.f.leaveGroups = true; st.sheet = null; push({ p: 'block', uid }); };
REG.views.block = t => {
  const n = first(nm(t.uid));
  return page('Block ' + n + '?', `<p>${esc(n)} won’t be able to find you, message you, see your posts, send you requests or invites, or join your Clubs. ${esc(n)} isn’t told.</p>
    <ul class="k4-list"><li>You stop being friends, and any couple link ends.</li><li>Their messages in shared groups collapse for you.</li><li>You leave Clubs they host. If you both attend a Club, we ask first.</li><li>You can unblock any time from Crew. That doesn’t make you friends again.</li></ul>
    <div class="k-list">${swRow(st.f.alsoReport, 'blkreport', 'Also report ' + n, 'Opens a report after you block')}${swRow(st.f.leaveGroups, 'blkgroups', 'Remove ' + n + ' from groups I admin', 'On by default')}</div>
    <div class="k4-stack">${btn('Block ' + n, 'blockgo', { cls: 'k-btn--danger', d: { uid: t.uid }, dis: !online() })}${ghost('Cancel', 'back')}</div>${!online() ? '<p class="k-help">Needs internet.</p>' : ''}`);
};
REG.clicks.blkreport = () => { st.f.alsoReport = !st.f.alsoReport; draw(); };
REG.clicks.blkgroups = () => { st.f.leaveGroups = !st.f.leaveGroups; draw(); };
REG.clicks.blockgo = async b => { b.disabled = true; await doBlock(b.dataset.uid, { report: !!st.f.alsoReport, groups: !!st.f.leaveGroups }); };
export async function doBlock(uid, o) {
  o = o || {}; const me = U().uid, fb = A().fb, name = nm(uid), pub = SO().pubs[uid] || {};
  if (!S().blocked.includes(uid)) S().blocked.push(uid);
  try { await fb.set('users/' + me, { blocked: fb.arrAdd(uid) }, true); } catch (e) { S().blocked = S().blocked.filter(x => x !== uid); toast('Couldn’t block. Check your connection.'); return; }
  st.blockedNames[uid] = name;
  try { if (A().removeFriend) await A().removeFriend(uid); } catch (e) { /* the friend doc goes with the block anyway */ }
  fb.del('requests/' + uid + '_' + me).catch(() => {}); fb.del('requests/' + me + '_' + uid).catch(() => {});
  if (o.groups) for (const c of SO().chats.filter(x => x.type === 'group' && C.isAdmin(x, me) && C.isMember(x, uid) && C.canRemove(x, me, uid))) { try { await fb.update('chats/' + c.id, { members: fb.arrDel(uid), admins: fb.arrDel(uid) }); } catch (e) { /* not an admin any more */ } }
  closeAll(); A().render();
  const left = await clubsAfterBlock(uid, first(name));
  try { if (A().kcDropBlocked) await A().kcDropBlocked(uid); } catch (e) { /* v6.3.0 (C2): out of my communities; a failure leaves them in */ }
  A().toastAction('Blocked ' + first(name) + '.' + (left ? ' You left ' + left + ' Club' + (left > 1 ? 's' : '') + ' they host.' : ''), 'Undo', () => unblock(uid, true), 8000);
  if (o.report) openReportLater({ title: 'Report ' + name, chat: 'profile', msg: uid, about: uid, text: 'Profile: ' + name + (pub.username ? ' (@' + pub.username + ')' : '') });
}
function openReportLater(o) { setTimeout(() => { push({ p: 'blocked' }); openReport(o); }, 300); }
// LC-18: blocking a Club host takes you out of their Clubs; a Club you both attend asks first.
async function clubsAfterBlock(uid, n) {
  const me = U().uid;
  let mine = []; try { mine = A().clubsForBlock ? await A().clubsForBlock() : []; } catch (e) { return 0; }   // [{h, going}] (new-shape Clubs read their people from the private detail)
  const leave = async h => { try { if (!(await A().clubLeave(h))) toast('Couldn’t leave ' + h.title + '.'); } catch (e) { toast('Couldn’t leave ' + h.title + '.'); } };
  const hosted = mine.filter(x => x.h.by === uid && x.h.by !== me);
  for (const x of hosted) await leave(x.h);
  // Review fix: they also lose their spot (or place in line) in upcoming Clubs I host, so they cannot see the exact place or read the chat.
  for (const x of mine.filter(x => x.h.by === me && (x.going.includes(uid) || (x.wait || []).includes(uid)))) { try { if (A().clubRemoveBlocked && !(await A().clubRemoveBlocked(x.h, uid))) toast('Couldn’t remove ' + first(n) + ' from ' + x.h.title + '.'); } catch (e) { toast('Couldn’t remove ' + first(n) + ' from ' + x.h.title + '.'); } }
  for (const x of mine.filter(x => x.h.by !== uid && x.h.by !== me && x.going.includes(uid))) {
    const ok = await confirmDialog({ title: 'Leave ' + x.h.title + '?', body: 'You’re both going to ' + x.h.title + '. Leave the Club?', confirmLabel: 'Leave the Club', cancelLabel: 'Stay', danger: true });
    if (ok) await leave(x.h);
  }
  return hosted.length;
}export async function unblock(uid, quiet) {
  S().blocked = S().blocked.filter(x => x !== uid);
  try { await A().fb.set('users/' + U().uid, { blocked: A().fb.arrDel(uid) }, true); } catch (e) { toast('Couldn’t unblock. Try again.'); }
  A().render(); if (isOpen()) draw(); if (!quiet) toast('Unblocked ' + first(nm(uid)) + '.'); else toast('Unblocked. You’re not friends again.');
}
REG.clicks.unblock = b => unblock(b.dataset.uid);
export async function openBlocked() {
  push({ p: 'blocked' });
  for (const id of blocked()) if (!st.blockedNames[id] && !(SO().pubs[id] || {}).name) { try { const p = await A().fb.get('public/' + id); if (p) st.blockedNames[id] = p.name; } catch (e) { /* unknown */ } }
  if (top() && top().p === 'blocked') draw();
}
REG.clicks.blocked = () => openBlocked();
REG.views.blocked = () => page('Blocked people', `<p class="k-help">They can’t message you, find you or see your posts. Unblocking doesn’t make you friends again.</p>${blocked().length ? `<div class="k-list">${blocked().map(id => { const n = (SO().pubs[id] || {}).name || st.blockedNames[id] || 'Someone'; return `<div class="k-row k-row--static">${face(id, 40, n)}<span class="k-row-main">${esc(n)}</span>${small('Unblock', 'unblock', { d: { uid: id } })}</div>`; }).join('')}</div>` : empty('ban', 'No one blocked', 'You haven’t blocked anyone.')}`);

// ---------------- birthdays (F7-09) ----------------
export function openBirthdays() { push({ p: 'bdays' }); }
REG.clicks.bdays = () => openBirthdays();
REG.views.bdays = () => {
  const list = C.birthdaysSoon(SO().friends.filter(id => !blocked().includes(id)), SO().pubs, today(), 14), md = x => { const [m, d] = x.split('-').map(Number); return d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]; };
  const row = x => { const wished = ls.get('kinn-wish-' + x.id + '-' + today()); return `<div class="k-row k-row--static">${face(x.id, 40)}<span class="k-row-main">${esc(nm(x.id))}<small>${x.days === 0 ? 'Today' : x.days === 1 ? 'Tomorrow' : md(x.md)}</small></span>${x.days === 0 ? (wished ? '<span class="k-help">Wished</span>' : small('Wish', 'wish', { d: { uid: x.id }, dis: !online() })) : ''}</div>`; };
  return page('Birthdays', `${list.length ? `<div class="k-list">${list.map(row).join('')}</div>` : empty('calendar', 'No birthdays soon', 'No birthdays in the next two weeks.')}<p class="k-help">Only friends who share their birthday appear here, never the year.</p>`);
};
REG.clicks.wish = async b => {
  const u = b.dataset.uid; if (!online()) { toast('Needs internet.'); return; }
  try { await A().sendDMQuiet(u, '🎂 Happy birthday, ' + first(nm(u)) + '! Have an amazing year'); ls.set('kinn-wish-' + u + '-' + today(), '1'); toast('Birthday wish sent.'); draw(); A().render(); }
  catch (e) { toast('Couldn’t send. Try again.'); }
};

// ---------------- my code (QR) ----------------
REG.clicks.mycode = () => push({ p: 'mycode' });
const myLink = () => (window.KNative?window.KNative.origin():location.origin) + location.pathname + '?add=' + (SO().myCode || '');
REG.views.mycode = () => {
  const code = SO().myCode, un = S().username;
  return page('My code', `<section class="k-card k4-person"><h2>${un ? '@' + esc(un) : 'Your code'}</h2>${code ? `<div class="k4-qr">${qrSvg(myLink(), 'QR code to add you as a friend')}</div><p class="k-help">Friend code <b>${esc(code)}</b></p>` : '<p class="k-help">Your code is getting ready.</p>'}
    <p class="k-help">Scanning opens your profile preview and sends a request. Nothing is added until you accept.</p>
    <div class="k4-stack">${btn('Share my link', 'sharecode', { icon: 'share', dis: !code })}${ghost('Copy link', 'copycode', { icon: 'copy', dis: !code })}${NAV.scanButtonHTML() /* v6 nav: CREW-03 Scan a code */}</div></section>`);
};
REG.clicks.copycode = async () => toast((await copyText(myLink())) ? 'Link copied.' : 'Your code is ' + SO().myCode);
// v5.3.0 (audit F17): if the phone can't open its share sheet, copy the link instead of doing nothing.
async function shareOrCopy(text, url, fallback) {
  if (navigator.share) { try { await navigator.share({ title: 'KinnFit', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  toast((await copyText(url)) ? 'Link copied. Paste it in a message.' : fallback);
}
REG.clicks.sharecode = () => shareOrCopy('Add me on KinnFit.', myLink(), 'Your code is ' + SO().myCode);
REG.clicks.shareuser = async () => { const t = 'Add me on KinnFit: my username is @' + (S().username || '') + '.'; try { if (navigator.share) await navigator.share({ text: t }); else toast((await copyText(t)) ? 'Copied. Paste it in a message.' : t); } catch (e) { /* cancelled */ } };

// ---------------- invite links (F7-07) ----------------
export async function openInvites() { st.invErr = ''; st.f.invExp = st.f.invExp || 7; st.f.invMax = st.f.invMax || 5; push({ p: 'invites' }); await loadInvites(); }
REG.clicks.invites = () => openInvites();
async function loadInvites() {
  if (!online()) { st.invs = st.invs || []; st.invErr = 'offline'; draw(); return; }
  try { st.invs = (await A().fb.list('invites', { where: [['by', '==', U().uid]], limit: 50 })).sort((a, b) => (b.at || 0) - (a.at || 0)); st.invErr = ''; } catch (e) { st.invs = st.invs || []; st.invErr = 'error'; }
  if (top() && top().p === 'invites') draw();
}
const inviteLink = tok => C.inviteUrl((window.KNative?window.KNative.origin():location.origin), location.pathname, tok);
REG.views.invites = () => {
  const now = Date.now(), list = st.invs, live = (list || []).filter(i => C.myInviteState(i, now) === 'live').length;
  return page('Invite link', `<p>Anyone with your link can send you a request until it expires. You still accept each one yourself, so nobody becomes your friend without your OK.</p>
    <fieldset class="k3-fs"><legend class="k-label">Expires after</legend><div class="k-chips">${C.INV_EXPIRY.map(e => chip(e[1], 'invexp', st.f.invExp === e[0], { v: e[0] })).join('')}</div></fieldset>
    <fieldset class="k3-fs"><legend class="k-label">Can be used</legend><div class="k-chips">${C.INV_USES.map(e => chip(e[1], 'invmax', st.f.invMax === e[0], { v: e[0] })).join('')}</div></fieldset>
    ${live >= 5 ? '<p class="k-help">You have 5 active links. Turn one off to make another.</p>' : ''}${st.invErr === 'offline' ? err('Needs internet to make or change links.') : st.invErr === 'error' ? err('Couldn’t load your links. Try again.') : ''}
    ${btn('Create link', 'invcreate', { icon: 'link', dis: !online() || live >= 5 })}
    <h2 class="k-group-title">Your links</h2>
    ${list == null ? '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>' : list.length ? `<div class="k-list">${list.map(i => invRow(i, now)).join('')}</div>` : '<p class="k-help">No links yet.</p>'}`);
};
function invRow(i, now) {
  const s = C.myInviteState(i, now), label = { live: 'Expires in ' + C.expiresIn(i.exp, now), off: 'Turned off', expired: 'Expired', used: 'All uses taken' }[s];
  return `<div class="k-row k-row--static k4-inv"><span class="k-row-main"><b class="k4-tok">…${esc(String(i.id).slice(-6))}</b><small>${esc(label)} · ${i.uses || 0} of ${i.max} used</small></span>
    ${s === 'live' ? `<span class="k4-reqbtns">${small('Copy', 'invcopy', { d: { id: i.id } })}${small('Share', 'invshare', { d: { id: i.id } })}${small('Turn off', 'invoff', { d: { id: i.id } })}</span>` : `${small('Remove', 'invdel', { d: { id: i.id } })}`}</div>`;
}
REG.clicks.invexp = b => { st.f.invExp = +b.dataset.v; draw(); };
REG.clicks.invmax = b => { st.f.invMax = +b.dataset.v; draw(); };
REG.clicks.invcreate = async b => {
  if (!online()) return; b.disabled = true;
  const tok = C.inviteToken(crypto.getRandomValues(new Uint8Array(24))), days = st.f.invExp || 7, max = st.f.invMax || 5;
  try { await A().fb.set('invites/' + tok, { by: U().uid, at: A().fb.now(), exp: new Date(Date.now() + days * C.DAY), on: true, uses: 0, max }); toast('Link created.'); await loadInvites(); }
  catch (e) { toast('Couldn’t create the link. Try again.'); draw(); }
};
const invById = id => (st.invs || []).find(i => i.id === id);
REG.clicks.invcopy = async b => toast((await copyText(inviteLink(b.dataset.id))) ? 'Link copied. Paste it in a message.' : 'Couldn’t copy.');
REG.clicks.invshare = b => shareOrCopy('Join me on KinnFit.', inviteLink(b.dataset.id), 'Couldn’t share. Use Copy instead.');
REG.clicks.invoff = async b => {
  const i = invById(b.dataset.id); if (!i || !online()) return;
  const ok = await confirmDialog({ title: 'Turn off this link?', body: 'People who open it will see “This invite isn’t available.” Requests already sent stay.', confirmLabel: 'Turn off link', cancelLabel: 'Keep it on', danger: true }); if (!ok) return;
  try { await A().fb.update('invites/' + i.id, { on: false }); i.on = false; toast('Link turned off.'); draw(); } catch (e) { toast('Couldn’t turn it off. Try again.'); }
};
REG.clicks.invdel = async b => { b = { dataset: { ...b.dataset } }; // a redraw can reuse the button for someone else
  try { await A().fb.del('invites/' + b.dataset.id); st.invs = (st.invs || []).filter(i => i.id !== b.dataset.id); draw(); } catch (e) { toast('Couldn’t remove it.'); } };

// ---------------- opening a link: who invited you (F7-03) ----------------
// Opening a link never adds anyone. It shows who invited you, and Add sends a normal request that they still have to accept.
export function rememberInvite(inv, add) { if (inv) ls.set('kinn-inv', inv); if (add) ls.set('kinn-add', add); }
export function maybeLanding() {
  if (!U() || !S().profile || A().view.setup || A().view.reconsent || A().view.breakPrompt || st.landing) return;
  const tok = ls.get('kinn-inv'), code = ls.get('kinn-add'); if (!tok && !code) return;
  ls.del('kinn-inv'); ls.del('kinn-add'); try { sessionStorage.removeItem('kinn-add'); } catch (e) { /* none */ }
  openLanding(tok ? { tok } : { code });
}
export async function openLanding(o) {
  st.landing = { state: 'loading', tok: o.tok || '', code: o.code || '' }; push({ p: 'landing' });
  const L = st.landing, now = Date.now();
  try {
    if (!online()) { L.state = 'offline'; draw(); return; }
    if (o.tok) {
      const inv = await A().fb.get('invites/' + o.tok), s = C.inviteState(inv, now, blocked(), U().uid);
      if (s === 'own') { L.state = 'own'; draw(); return; }
      if (s !== 'live') { L.state = 'unavailable'; draw(); return; }
      L.uid = inv.by;
    } else { const c = await A().fb.get('codes/' + o.code); if (!c || !c.uid) { L.state = 'unavailable'; draw(); return; } if (c.uid === U().uid) { L.state = 'own'; draw(); return; } L.uid = c.uid; }
    if (lookupBlocked(L.uid)) { L.state = 'unavailable'; draw(); return; }
    const pub = await A().fb.get('public/' + L.uid).catch(() => null); if (!pub || pub.away === true) { L.state = 'unavailable'; draw(); return; }
    SO().pubs[L.uid] = pub; L.pub = pub; L.state = 'ready'; draw();
  } catch (e) { L.state = 'unavailable'; draw(); }
}
REG.views.landing = () => {
  const L = st.landing || {}, body = {
    loading: '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>',
    offline: empty('wifi-off', 'Needs internet', 'Connect to see who invited you.'),
    own: empty('link', 'This is your own link', 'Share it with a friend. They send a request and you accept.'),
    unavailable: empty('link', 'This invite isn’t available', 'It may have expired, been turned off or used up. Ask your friend for a new one.')
  }[L.state];
  return page('Invite', body || `${personCard(L.uid, L.pub, { invitedBy: !!L.tok, tok: L.tok })}${L.done === 'ok' ? banner('ok', 'check', 'Request sent. You’ll be friends when ' + esc(first(L.pub.name)) + ' accepts.') : ''}${L.code && !L.tok ? '<p class="k-help">Nothing is added until they accept.</p>' : ''}`, { right: body ? '' : strangerMenu(L.uid) });
};

// ---------------- dispatcher ----------------
export function click(name, b, e) {
  const h = REG.clicks[name];
  if (name === 'back') { pop(); return; }
  if (name === 'sheetclose') { closeSheet(); return; }
  if (h) { const r = h(b, e); if (r && r.catch) r.catch(er => console.warn('kc', name, er)); return r; }
  const m = M.click(name, b, e); if (m && m.catch) m.catch(er => console.warn('kc', name, er));
  return m;
}
function input(e) {
  const t = e.target; if (!t || !t.dataset || t.dataset.kcin == null) return;
  const k = t.dataset.kcin, v = t.type === 'checkbox' ? t.checked : t.value;
  if (REG.inputs[k]) { REG.inputs[k](v, e); return; }
  if (k === 'q') { st.q = v; A().render(); return; }
  if (k === 'cq') { st.cq = v; A().render(); return; }
  if (k === 'rreason') { if (st.sheet) st.sheet.reason = v; return; }
  if (e.type === 'change' && (k === 'invexp')) return;
  st.f[k] = v; if (M.onInput) M.onInput(k, v, e);
}
export const { openChat, openNewMessage, openNewGroup, banners, openComing, onChats, chatsBody, groupsBody } = M;
