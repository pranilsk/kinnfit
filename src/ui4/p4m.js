// KinnFit 4.0 P4 Chats (F8): the chat list, 1-to-1 and group conversations, group invites and management, and plans.
// Screens register into p4x.js (REG) and draw through core/pages.js. The conversation page patches only its message list while messages arrive,
// so the text being typed is never lost (LC-21).
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import * as PG from './core/pages.js';
import {icon} from './icons.js';
import {esc, today, short} from './core/format.js';
import {subTabsHTML} from './shell.js';
import {pic} from './core/photo.js';
import {confirmDialog} from './core/dialog.js';
import * as C from './crew.js';
import {X, st, REG, U, S, SO, online, nm, first, face, blocked, isFriend, ls, lsJson, act, btn, ghost, small, ibtn, chip, err, banner, empty, field, swRow, navRow, page, sheet, offlineNote,
  top, draw, push, replace, pop, closeAll, openSheet, closeSheet, copyText, download, openReport, chatMuted} from './p4x.js';

const A = () => X.A, toast = m => A().toast(m);
// v4.4.0 (audit cost 4, client 5): a chat opens with the last 25 messages (was 80); "Load earlier" adds 25 more and keeps marking
// the chat read, so it no longer shows as unread on your other phones.
export const CHAT_PAGE = 25;
const chatDoc = id => SO().chats.find(c => c.id === id);
const colorFor = id => A().colorFor(id);
const titleOf = c => A().chatTitle(c);
const otherOf = c => (c.members || []).find(m => m !== U().uid) || Object.keys(c.names || {}).find(k => k !== U().uid);
const tnow = ms => ms ? new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '';
export function setup() {
  document.addEventListener('scroll', e => { const t = e.target; if (t && t.id === 'kcmsgs' && st.ch) st.ch.stick = t.scrollHeight - t.scrollTop - t.clientHeight < 80; }, true);
  document.addEventListener('keydown', e => { const t = e.target; if (t && t.id === 'kcin' && e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); const f = t.closest('form'); if (f && f.requestSubmit) f.requestSubmit(); } });
}
export function click() { return null; }
export function reset() { leave(); st.ginv = []; }
export const unreadCount = () => { const me = U().uid; return SO().chats.filter(c => !(c.type === 'dm' && c.members.some(m => blocked().includes(m))) && C.unreadOf(c, me, A().readAt(c.id), S().chatMute)).length; };

// ---------------- lists on the Crew tab ----------------
function chatRow(c) {
  const me = U().uid, seen = A().readAt(c.id), unread = C.unreadOf(c, me, seen, S().chatMute), muted = chatMuted(c.id);
  const who = c.lastBy === me ? 'You: ' : (c.type === 'group' && c.lastBy ? (c.members.includes(c.lastBy) ? first(A().memberName(c, c.lastBy)) : 'Former member') + ': ' : '');
  const t = titleOf(c);
  const lead = c.type === 'group' ? `<span class="av grp k4-gtile" style="background:${colorFor(c.id)}">${esc((t[0] || 'G').toUpperCase())}</span>` : face(otherOf(c), 52, t);
  return `<button type="button" class="kx-chat${unread ? ' is-unread' : ''} kf-press" data-key="c:${esc(c.id)}" ${act('openchat', { id: c.id })}>${unread ? '<i class="kx-unread" aria-hidden="true"></i>' : ''}${lead}<span class="kx-chat-t"><b>${esc(t)}${unread ? '<span class="sr">, unread</span>' : ''}</b><small>${c.lastText ? esc(who + C.clip(c.lastText, unread ? 120 : 60)) : 'No messages yet'}</small></span>
    <span class="kx-chat-m"><time>${esc(A().timeLabel(c.lastAt))}</time>${muted ? `<span class="k4-muted" role="img" aria-label="Muted">${icon('volume', 14)}</span>` : ''}</span></button>`;
}
function inviteStrip() {
  const now = Date.now(), list = st.ginv.filter(g => C.ginvState(g, now, blocked()) === 'live');
  if (!list.length) return '';
  return `<section aria-label="Group invites"><h2 class="k-group-title">Group invites</h2><div class="k-list">${list.map(g => `<div class="k-row k-row--static k4-req"><span class="av grp k4-gtile" style="background:${colorFor(g.chat)}">${esc((g.gname || 'G')[0].toUpperCase())}</span><span class="k-row-main"><button type="button" class="k-linkbtn k4-name" ${act('ginvopen', { id: g.chat })}>${esc(g.gname)}</button><small>${esc(first(g.byName))} invited you</small></span><span class="k4-reqbtns">${small('Accept', 'ginvaccept', { d: { id: g.chat }, dis: !online() })}${small('Decline', 'ginvdecline', { d: { id: g.chat }, dis: !online() })}</span></div>`).join('')}</div></section>`;
}
export function chatsBody(topRow) {
  const filters = [['all', 'All'], ['friends', 'Friends'], ['groups', 'Groups'], ['clubs', 'Clubs']], finding = !!(st.cfind || st.cq);
  let list = C.searchChats(C.chatsFor(st.cf, SO().chats, blocked()), st.cq, titleOf);
  // v4.2.4: lasting clubs have a chat too. They show under All and Clubs, next to the chats of events you are going to.
  const kc = (st.cf === 'all' || st.cf === 'clubs') && REG.clubChats ? REG.clubChats().filter(c => !st.cq || String(c.name).toLowerCase().includes(String(st.cq).toLowerCase())) : [];
  const kcRows = kc.length ? `<h2 class="k-group-title">Community chats</h2><div class="k-list">${kc.map(c => `<button type="button" class="kx-chat kf-press" ${act('kcchatopen', { id: c.id })}><span class="kx-disc" aria-hidden="true">${icon('users', 24)}</span><span class="kx-chat-t"><b>${esc(c.name)}</b><small>${c.n} ${c.n === 1 ? 'member' : 'members'}</small></span></button>`).join('')}</div>` : '';
  const clubs = st.cf === 'clubs' ? (A().myClubs ? A().myClubs() : []) : [];
  const evRows = clubs.length ? `<h2 class="k-group-title">Event chats</h2><div class="k-list">${clubs.map(h => `<button type="button" class="kx-chat kf-press" ${act('openclub', { id: h.id })}><span class="kx-disc" aria-hidden="true">${icon('map-pin', 24)}</span><span class="kx-chat-t"><b>${esc(h.title)}</b><small>${esc(A().planTime(h.when))} · ${(h.going || []).length} going</small></span></button>`).join('')}</div>` : '';
  const rows = st.cf === 'clubs' ? (kcRows || evRows ? kcRows + evRows : empty('map-pin', 'No communities yet', 'Communities and events you join show up here, with their chat.'))
    : list.length || kcRows ? `${list.length ? `<div class="k-list">${list.map(chatRow).join('')}</div>` : ''}${kcRows}` : empty('chat', st.cq ? 'No chats match' : 'No chats yet', st.cq ? 'Try another name.' : 'Message a friend or start a group.', st.cq ? '' : `<div class="k4-stack">${btn('New message', 'newmsg', { icon: 'plus' })}</div>`);
  const field = finding ? `<div class="kf-searchfield kx-chatfind">${icon('search', 18)}<label class="k-sr" for="kcsearch2">Search chats</label><input class="k-input" id="kcsearch2" type="search" data-kcin="cq" value="${esc(st.cq)}" placeholder="Search chats" autocomplete="off"></div>` : '';
  return `<div class="kx-filterbar">${subTabsHTML({ options: filters, selected: st.cf, label: 'Filter chats', act: v => act('cfilter', { v }) })}<button type="button" class="kf-iconbtn kf-press" ${act('cfind')} aria-expanded="${finding}" aria-label="${finding ? 'Close search' : 'Search chats'}">${icon(finding ? 'close' : 'search', 22)}</button></div>${field}${topRow && st.cf === 'all' && !st.cq ? topRow : ''}${inviteStrip()}${rows}`;
}
export function groupsBody() {
  const gs = SO().chats.filter(c => c.type === 'group');
  return `${inviteStrip()}<div class="k4-actions">${small('New group', 'newgroup', { icon: 'plus' })}</div>${gs.length ? `<div class="k-list">${gs.map(chatRow).join('')}</div>` : empty('users', 'No groups yet', 'Start a group with friends for a run club, a challenge or just banter. They join when they accept.', `<div class="k4-stack">${btn('New group', 'newgroup', { icon: 'plus' })}</div>`)}`;
}
REG.clicks.cfind = () => { const on = !!(st.cfind || st.cq); st.cfind = !on; st.cq = ''; A().render(); if (!on) { const el = document.getElementById('kcsearch2'); if (el) el.focus(); } };
REG.clicks.cfilter = b => { st.cf = b.dataset.v; A().render(); };
REG.clicks.openclub = b => { closeAll(); A().openClub(b.dataset.id); };
REG.clicks.openchat = b => openChat(b.dataset.id);

// v5.3.0 (audit F8): Create › Plan asks who the plan is with, then opens the plan form in that chat (was: the Chats list, 2 extra taps).
REG.clicks.planpick = () => { if (!online()) { toast('Needs internet to make a plan.'); return; } push({ p: 'planpick' }); };
REG.views.planpick = () => {
  const list = C.chatsFor('all', SO().chats, blocked());
  const rows = list.map(c => { const t = titleOf(c), lead = c.type === 'group' ? `<span class="av grp k4-gtile" style="background:${colorFor(c.id)}">${esc((t[0] || 'G').toUpperCase())}</span>` : face(otherOf(c), 40, t); return `<button type="button" class="k-row is-link" ${act('planwith', { id: c.id })}>${lead}<span class="k-row-main"><b>${esc(t)}</b></span></button>`; }).join('');
  // v6.1.0 (BUG-055): friends without a chat are here too, so a first plan is one tap.
  const has = new Set(list.filter(c => c.type === 'dm').map(otherOf)), more = A().friendRows().filter(x => !has.has(x.id)).map(x => `<button type="button" class="k-row is-link" ${act('planfriend', { uid: x.id })}>${face(x.id, 40, x.p.name)}<span class="k-row-main"><b>${esc(x.p.name || 'Friend')}</b></span></button>`).join('');
  return page('Make a plan', rows || more ? `<p class="k-help">Who is the plan with?</p><div class="k-list">${rows}${more}</div>` : empty('users', 'Add a friend first', 'Plans are made with a friend or a group.', btn('Find friends', 'add')));
};
REG.clicks.planfriend = async b => { const id = await A().openDM(b.dataset.uid); if (id && st.ch && st.ch.id === id) REG.clicks.plannew({ dataset: { id } }); };
REG.clicks.planwith = b => { const id = b.dataset.id; if (!id) return; openChat(id); if (st.ch && st.ch.id === id) REG.clicks.plannew({ dataset: { id } }); };
// ---------------- new message (F8-02) and new group (F8-06) ----------------
export function openNewMessage() { st.f.nmq = ''; push({ p: 'newmsg' }); }
REG.clicks.newmsg = () => openNewMessage();
REG.views.newmsg = () => {
  const q = String(st.f.nmq || '').toLowerCase(), fr = A().friendRows().filter(x => !q || String(x.p.name || '').toLowerCase().includes(q));
  const well = (n, t, sub, k) => `<button type="button" class="kcr-row kf-press" ${act(k)}><span class="kf-well" aria-hidden="true">${icon(n, 20)}</span><span class="kcr-pt"><b>${t}</b><small>${sub}</small></span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>`;
  return page('New message', `<div class="kcr-list">${well('users', 'New group', 'Invite friends; they join when they accept', 'newgroup')}${well('calendar', 'Coming up', 'Plans and events you’re in', 'coming')}</div>
    <div class="k-field"><label class="k-label" for="kcnm">Search friends</label><input class="k-input" id="kcnm" type="search" data-kcin="nmq" value="${esc(st.f.nmq || '')}" autocomplete="off"></div>
    ${fr.length ? `<div class="k-list">${fr.map(x => `<button type="button" class="k-row is-link" ${act('dm', { uid: x.id })}>${face(x.id, 40, x.p.name)}<span class="k-row-main">${esc(x.p.name)}<small>${esc(A().statusOf(x.p).text)}</small></span></button>`).join('')}</div>` : empty('users', A().friendRows().length ? 'No match' : 'Add friends first', A().friendRows().length ? 'No friend matches that name.' : 'Add friends from Crew, then you can message them.')}`);
};
export function openNewGroup() {
  if (!online()) { toast('Needs internet to start a group.'); return; }
  Object.keys(st.f).filter(k => k.startsWith('gm_')).forEach(k => delete st.f[k]); st.f.gname = ''; st.f.gerr = ''; st.f.gbusy = false; push({ p: 'newgroup' });
}
REG.clicks.newgroup = () => openNewGroup();
const pickList = (prefix, ids, max) => ids.length ? `<div class="k-list">${ids.map(id => `<label class="k-row">${face(id, 36)}<span class="k-row-main">${esc(nm(id))}</span><input type="checkbox" class="k4-cb" data-kcin="${prefix}${id}" aria-label="${esc(nm(id))}"${st.f[prefix + id] ? ' checked' : ''}></label>`).join('')}</div>` : '<p class="k-help">No friends to pick. Add friends from Crew first.</p>';
const picked = prefix => Object.keys(st.f).filter(k => k.startsWith(prefix) && st.f[k]).map(k => k.slice(prefix.length));
REG.views.newgroup = () => {
  const fr = A().friendRows().map(x => x.id), n = picked('gm_').length;
  return page('New group', `<form data-kcform="mkgroup" novalidate>${field('kcgn', 'Group name', { k: 'gname', max: 40, ph: 'Koramangala 6am run', value: st.f.gname, err: st.f.gnameErr })}
    <fieldset class="k3-fs"><legend class="k-label">Invite friends <span class="k-help">${n} picked, up to ${C.GINV_MAX}</span></legend>${pickList('gm_', fr)}${st.f.gfriendsErr ? err(st.f.gfriendsErr) : ''}</fieldset>
    <p class="k-help">People join when they accept. They can’t read the chat until then.</p>${st.f.gerr ? err(st.f.gerr) : ''}${offlineNote()}
    <button type="submit" class="k-btn k-btn--primary"${st.f.gbusy || !online() ? ' disabled' : ''}>${st.f.gbusy ? 'Creating…' : 'Create and invite'}</button></form>`);
};
REG.submits.mkgroup = async () => {
  if (st.f.gbusy) return; // v6.2.0 (BUG-075): Enter twice made two groups
  const name = String(st.f.gname || '').trim().slice(0, 40), ids = picked('gm_');
  st.f.gnameErr = !name ? 'Give the group a name.' : A().hasBadWords(name) ? A().BAD_MSG : A().badName(name) ? 'Pick another name. Group names can’t sound like KinnFit or its team.' : ''; /* v6.2.2 (SP-X3): the rules refuse these */ st.f.gfriendsErr = !ids.length ? 'Pick at least one friend.' : ids.length > C.GINV_MAX ? 'You can invite up to 20 people at a time.' : '';
  if (st.f.gnameErr || st.f.gfriendsErr) { draw(); return; }
  if (!online()) { toast('Needs internet.'); return; }
  st.f.gbusy = true; st.f.gerr = ''; draw();
  const fb = A().fb, me = U().uid, id = A().rid();
  try {
    await fb.set('chats/' + id, { type: 'group', name, members: [me], names: { [me]: A().myName() }, admins: [me], createdBy: me, lastText: '', lastAt: fb.now(), lastBy: '', at: fb.now() });
    let ok = 0; for (const u of ids) { try { await inviteOne({ id, name, members: [me], invited: [] }, u); ok++; } catch (e) { console.warn(e); } }
    st.f.gbusy = false; toast(ok === ids.length ? 'Invites sent to ' + ok + (ok === 1 ? ' friend' : ' friends') + '. They’ll join when they accept.' : 'Invited ' + ok + ' of ' + ids.length + '. You can invite the rest from Group info.');
    st.stack.pop(); openChat(id, true);
  } catch (e) { st.f.gbusy = false; st.f.gerr = 'Couldn’t create the group. Check your connection.'; draw(); }
};
// One invite = the invited list, the card the invitee sees, and a note, in one batch (the rules check them together).
async function inviteOne(c, uid) {
  const fb = A().fb, me = U().uid;
  await fb.batch([{ op: 'update', path: 'chats/' + c.id, data: { invited: fb.arrAdd(uid) } },
    { op: 'set', path: 'ginvites/' + c.id + '_' + uid, data: { chat: c.id, to: uid, by: me, byName: A().myName().slice(0, 40), gname: String(c.name || 'Group').slice(0, 40), n: Math.max(1, Math.min(30, (c.members || []).length)), at: fb.now() } }]);
  A().sendNotif(uid, 'ginv_' + c.id + '_' + me, { kind: 'group_invite', text: String(c.name || '').slice(0, 60), ref: 'chat:' + c.id });
  c.invited = (c.invited || []).concat([uid]);
}

// ---------------- group invite card (F8-09) ----------------
const ginvOf = id => st.ginv.find(g => g.chat === id);
REG.clicks.ginvopen = b => push({ p: 'ginvite', id: b.dataset.id });
REG.views.ginvite = t => {
  const g = ginvOf(t.id), s = C.ginvState(g, Date.now(), blocked());
  if (!g || s !== 'live') return page('Group invite', empty('users', 'This invite isn’t available', s === 'expired' ? 'It was sent more than 14 days ago.' : 'It was taken back, or you already answered it.', `<div class="k4-stack">${ghost('Back to chats', 'back')}</div>`));
  return page('Group invite', `<section class="k-card k4-person"><span class="av grp k4-gtile k4-gbig" style="background:${colorFor(g.chat)}">${esc((g.gname || 'G')[0].toUpperCase())}</span><h2>${esc(g.gname)}</h2>
    <p>${esc(first(g.byName))} invited you.</p><p class="k-help">${g.n} ${g.n === 1 ? 'person is' : 'people are'} in. You’ll see messages sent after you join.</p>
    <div class="k4-stack">${btn('Accept', 'ginvaccept', { d: { id: g.chat }, dis: !online() })}${ghost('Decline', 'ginvdecline', { d: { id: g.chat }, dis: !online() })}<div class="k4-linkrow">${small('Block ' + first(g.byName), 'ginvblock', { d: { id: g.chat } })}${small('Report', 'ginvreport', { d: { id: g.chat } })}</div></div>${offlineNote()}</section>`);
};
REG.clicks.ginvaccept = async b => {
  const id = b.dataset.id, fb = A().fb, me = U().uid; if (!online()) { toast('Needs internet.'); return; } b.disabled = true;
  try { await fb.batch([{ op: 'update', path: 'chats/' + id, data: { members: fb.arrAdd(me), invited: fb.arrDel(me) } }, { op: 'delete', path: 'ginvites/' + id + '_' + me }]);
    st.ginv = st.ginv.filter(g => g.chat !== id); toast('You joined the group.'); A().announce('You joined the group.');
    let n = 0; const go = () => { if (chatDoc(id) || ++n > 15) { if (top() && top().p === 'ginvite') st.stack.pop(); openChat(id, true); } else setTimeout(go, 250); }; go(); }
  catch (e) { b.disabled = false; toast('Couldn’t join. The invite may have expired.'); }
};
async function declineInvite(id, quiet) {
  const fb = A().fb, me = U().uid;
  await fb.batch([{ op: 'update', path: 'chats/' + id, data: { invited: fb.arrDel(me) } }, { op: 'delete', path: 'ginvites/' + id + '_' + me }]);
  st.ginv = st.ginv.filter(g => g.chat !== id); if (!quiet) toast('Invite declined.');
}
// v6.2.0 (BUG-075): Decline and Block are off from the first tap until they finish (a double tap ran them twice).
REG.clicks.ginvdecline = async b => { if (b.disabled) return; const id = b.dataset.id; if (!online()) { toast('Needs internet.'); return; } b.disabled = true; try { await declineInvite(id); if (top() && top().p === 'ginvite') pop(); else { A().render(); draw(); } } catch (e) { b.disabled = false; toast('Couldn’t decline. Try again.'); } };
REG.clicks.ginvblock = async b => { if (b.disabled) return; const g = ginvOf(b.dataset.id); if (!g) return; if (!online()) { toast('Needs internet.'); return; } b.disabled = true; try { await declineInvite(g.chat, true); } catch (e) { /* the block still applies */ } try { const { doBlock } = await import('./p4.js'); closeAll(); await doBlock(g.by, {}); } catch (e) { b.disabled = false; toast('Couldn’t block. Try again.'); } };
REG.clicks.ginvreport = b => { const g = ginvOf(b.dataset.id); if (g) openReport({ title: 'Report group invite', chat: 'group', msg: g.chat, about: g.by, text: 'Group invite: ' + g.gname + ' from ' + g.byName }); };
export function onInvites() { if (top() && top().p === 'ginvite') draw(); }

// ---------------- opening a conversation ----------------
export function openChat(id, fresh) {
  if (!U() || !id) return;
  const c = chatDoc(id);
  if (!c) { if (ginvOf(id)) { push({ p: 'ginvite', id }); return; } if (fresh) { setTimeout(() => openChat(id), 400); return; } toast('That chat isn’t available.'); return; }
  if (st.ch && st.ch.id === id && top() && top().p === 'chat') return;
  leave(); st.sheet = null;
  st.ch = { id, msgs: [], more: false, limit: CHAT_PAGE, plans: [], reply: null, out: [], pending: {}, shown: {}, delPending: {}, stick: true, draft: '', loaded: false };
  const ch = st.ch, fb = A().fb;
  ch.unsub = fb.watch('chats/' + id + '/messages', { orderBy: ['at', 'desc'], limit: ch.limit }, rows => { if (st.ch !== ch) return; ch.msgs = rows.reverse(); ch.more = rows.length >= ch.limit; ch.loaded = true; patchMsgs(); A().markReadId(id); }, () => { ch.loadErr = true; patchMsgs(); });
  ch.punsub = fb.watch('chats/' + id + '/plans', { where: [['when', '>=', new Date(Date.now() - 3 * 3600e3)]], orderBy: ['when', 'asc'] }, rows => { if (st.ch !== ch) return; ch.plans = rows; patchPlans(); }, () => {});
  A().ensurePubs(c.members || []).then(() => { if (st.ch === ch) draw(); });
  push({ p: 'chat', id });
  A().markReadId(id);
}
export function leave() { const ch = st.ch; if (!ch) return; try { ch.unsub && ch.unsub(); ch.punsub && ch.punsub(); } catch (e) { /* closed */ } flush(); st.ch = null; }
REG.leaveChat = leave;
export function onChats() {
  const t = top(); if (!t || t.p !== 'chat') return;
  const c = chatDoc(t.id);
  if (!c) { const was = t.name; pop(); if (A().view.leaving !== t.id) toast('You’re no longer in ' + (was || 'that chat') + '.'); return; }
  draw();
}
REG.clicks.chatback = () => pop();

// ---------------- the conversation page ----------------
function dmBanner(c) {
  const s = C.dmState(c, U().uid, SO().friends, blocked()), o = otherOf(c);
  if (s === 'blocked') return `<div class="k4-foot">${banner('warn', 'ban', 'You blocked ' + esc(first(nm(o))) + '.', small('Unblock', 'unblock', { d: { uid: o } }))}</div>`;
  if (s === 'unfriended') return `<div class="k4-foot">${banner('', 'info', 'You’re no longer friends. You can read old messages but can’t send new ones.')}</div>`;
  return '';
}
REG.views.chat = t => {
  const c = chatDoc(t.id); if (!c) return page('Chat', '<p class="k-help">This chat isn’t available.</p>');
  t.name = titleOf(c); const grp = c.type === 'group', o = otherOf(c), on = !grp && A().statusOf(SO().pubs[o]).on, sub = grp ? c.members.length + (c.members.length === 1 ? ' member' : ' members') + ((c.invited || []).length && C.isAdmin(c, U().uid) ? ' · ' + c.invited.length + ' invited' : '') : A().statusOf(SO().pubs[o]).text;
  const lead = grp ? `<span class="av grp k4-gtile" style="background:${colorFor(c.id)}">${esc((t.name[0] || 'G').toUpperCase())}</span>` : face(o, 38, t.name);
  const ban = !grp ? dmBanner(c) : '', ro = !!ban, ch = st.ch || {};
  const reply = ch.reply ? `<div class="k4-replybar"><span>${icon('chat', 16)} Replying to <b>${esc(first(ch.reply.name))}</b>: ${esc(C.clip(ch.reply.text, 50))}</span>${ibtn('close', 'Cancel reply', 'cancelreply')}</div>` : '';
  return `<div class="k-page k3-page k4-chatpage" role="dialog" aria-modal="true" aria-labelledby="kct">
    <header class="k-page-head">${ibtn('back', 'Back', 'back')}<button type="button" class="k4-headbtn" ${act(grp ? 'ginfo' : 'friend', grp ? { id: c.id } : { uid: o })} aria-label="${grp ? 'Group info' : 'Profile'}: ${esc(t.name)}">${lead}<span class="k-row-main"><h1 id="kct" tabindex="-1">${esc(t.name)}</h1><small${on ? ' class="k4-on"' : ''}>${esc(sub)}</small></span></button>
      ${ro ? '' : ibtn('calendar', 'Make a plan', 'plannew', { id: c.id })}${ibtn('more', grp ? 'Group options' : 'Chat options', grp ? 'ginfo' : 'dmmenu', grp ? { id: c.id } : { uid: o })}</header>
    ${!online() ? `<div class="k4-offline">${icon('wifi-off', 16)} Offline. Messages send when you’re back online.</div>` : ''}
    <div id="kcplans" class="k4-plans">${plansHTML()}</div>
    <div id="kcmsgs" class="k4-msgs" role="log" aria-label="Messages" tabindex="0">${msgsHTML()}</div>
    ${ban || `<div class="k4-foot">${reply}<form data-kcform="send" class="k4-composer" novalidate>${grp ? '' : `<button type="button" class="k-iconbtn" ${act('photo')} aria-label="Send a photo">${icon('plus', 24)}</button>`}
      <label class="k-sr" for="kcin">Message</label><textarea id="kcin" rows="1" maxlength="1000" placeholder="Message" class="k4-ta" data-kcin="msgdraft"></textarea>
      <button type="submit" class="k-iconbtn k4-send" aria-label="Send">${icon('send', 24)}</button></form><div id="kcerr" class="k-error" role="alert" hidden></div></div>`}</div>`;
};
REG.views.chat.after = () => { const m = document.getElementById('kcmsgs'); if (m && st.ch && st.ch.stick) m.scrollTop = m.scrollHeight; };
function hiddenIds(id) { return lsJson(C.hiddenKey(id), []); }
function msgsHTML() {
  const ch = st.ch; if (!ch) return ''; const c = chatDoc(ch.id); if (!c) return '';
  const me = U().uid, hid = hiddenIds(ch.id), ids = new Set(ch.msgs.map(m => m.id));
  const list = ch.msgs.filter(m => !hid.includes(m.id) && !ch.delPending[m.id]).concat(ch.out.filter(o => !ids.has(o.id)).map(o => ({ id: o.id, from: me, text: o.text, rt: o.rt, rf: o.rf, at: o.at })));
  if (ch.loadErr && !list.length) return err('Couldn’t load messages. Check your connection.');
  if (!ch.loaded && !list.length) return '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>';
  if (!list.length) return `<p class="k-help k4-hi">Say hi 👋 Be kind: everyone here is working on something.</p>`;
  let out = ch.more ? `<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto k4-more" ${act('moremsgs')}>Load earlier messages</button>` : '', day = '';
  list.forEach((m, i) => {
    const key = m.at ? require_dayKey(m.at) : today();
    if (key !== day) { day = key; out += `<div class="k4-day" data-key="d:${key}">${key === today() ? 'Today' : short(key)}</div>`; }
    const mine = m.from === me, prev = list[i - 1];
    if (C.collapsedMsg(m, me, blocked())) { out += `<div class="k4-msg"><button type="button" class="k4-collapsed" ${act('showblocked', { id: m.id })}>${ch.shown['b' + m.id] ? '' : 'Message from someone you blocked. <u>Show</u>'}</button>${ch.shown['b' + m.id] ? bubble(m, c, false) : ''}</div>`; return; }
    const showName = c.type === 'group' && !mine && (!prev || prev.from !== m.from);
    const nmx = c.members.includes(m.from) ? A().memberName(c, m.from) : 'Former member';
    out += `<div class="k4-msg ${mine ? 'mine' : 'theirs'}" data-key="m:${esc(m.id)}">${showName ? `<span class="k4-from">${esc(nmx)}</span>` : ''}${bubble(m, c, mine)}${reactionsHTML(m)}${statusHTML(m, mine)}</div>`;
  });
  return out;
}
const require_dayKey = ms => { const x = new Date(ms); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
function bubble(m, c, mine) {
  const ch = st.ch, q = m.rt ? `<span class="k4-quote"><b>${esc(first(m.rf === U().uid ? 'You' : (c.members.includes(m.rf) ? A().memberName(c, m.rf) : 'Someone')))}</b> ${esc(m.rt)}</span>` : '';
  let body = '';
  if (m.photo) body = mine || ch.shown[m.id] ? `<img class="k4-img" src="${pic(m.photo)}" alt="Photo" decoding="async" draggable="false">` : `<span class="k4-photo-blur" ${act('reveal', { id: m.id })} role="button" tabindex="0">${icon('eye', 22)}<span>Tap to view</span></span>`;
  else body = esc(mine ? m.text : A().maskBad(m.text));
  return `<button type="button" class="k4-bub${mine ? ' mine' : ''}" ${act('msg', { id: m.id })} aria-label="${esc((mine ? 'You' : A().memberName(c, m.from)) + ': ' + (m.photo ? 'photo' : C.clip(m.text, 80)) + '. Message actions')}">${q}${body}<span class="k4-t">${esc(tnow(m.at))}</span></button>`;
}
function reactionsHTML(m) {
  const rx = m.rx || {}, by = {}; Object.keys(rx).forEach(u => { if (rx[u]) (by[rx[u]] = by[rx[u]] || []).push(u); });
  const keys = Object.keys(by); if (!keys.length) return '';
  return `<span class="k4-rx">${keys.map(e => `<button type="button" class="k4-rxchip${by[e].includes(U().uid) ? ' on' : ''}" ${act('react', { id: m.id, e })} aria-label="${esc(e)} ${by[e].length}. ${by[e].includes(U().uid) ? 'Remove' : 'Add'} reaction">${esc(e)} ${by[e].length}</button>`).join('')}</span>`;
}
function statusHTML(m, mine) {
  if (!mine) return ''; const ch = st.ch, s = C.msgState(m.id, ch.out, ch.pending, online());
  if (s === 'failed') return `<span class="k4-fail"><button type="button" class="k-linkbtn" ${act('retry', { id: m.id })}>${icon('alert', 14)} Not sent. Tap to retry</button><button type="button" class="k-linkbtn" ${act('discard', { id: m.id })}>Delete</button></span>`;
  if (s === 'queued') return `<span class="k4-state">${icon('clock', 14)} Sends when you’re back online</span>`;
  if (s === 'sending') return `<span class="k4-state">${icon('clock', 14)} Sending</span>`;
  return '';
}
function patchMsgs() {
  const el = document.getElementById('kcmsgs'); if (!el || !st.ch) return;
  const stick = st.ch.stick; morph(el, msgsHTML()); if (stick) el.scrollTop = el.scrollHeight;
}
function patchPlans() { const el = document.getElementById('kcplans'); if (el) morph(el, plansHTML()); if (st.sheet || top() && top().p !== 'chat') draw(); }
function plansHTML() {
  const ch = st.ch; if (!ch) return ''; const c = chatDoc(ch.id); if (!c) return '';
  let out = '';
  if (c.type === 'group' && (c.invited || []).length && C.isAdmin(c, U().uid)) out += `<div class="k4-pending">${icon('users', 16)} ${c.invited.length} invite${c.invited.length > 1 ? 's' : ''} pending</div>`;
  ch.plans.slice(0, 2).forEach(p => {
    const going = (p.going || []).includes(U().uid);
    out += `<div class="k4-plan"><button type="button" class="k4-planmain" ${act('plan', { id: p.id })}>${icon('calendar', 20)}<span><b>${esc(p.title)}</b><small>${esc(A().planTime(p.when))}${p.place ? ' · ' + esc(p.place) : ''} · ${(p.going || []).length} going${p.edited ? ' · changed' : ''}</small></span></button>${small(going ? 'Going' : 'I’m in', 'planin', { d: { id: p.id } , dis: !online() })}</div>`;
  });
  if (ch.plans.length > 2) out += `<div class="k4-pending">${small('+' + (ch.plans.length - 2) + ' more plans', 'coming')}</div>`;
  return out;
}

// ---- sending ----
REG.submits.send = async form => {
  const ta = document.getElementById('kcin'), ch = st.ch; if (!ta || !ch) return;
  const text = ta.value.trim().slice(0, 1000), er = document.getElementById('kcerr'); if (!text) return;
  if (A().hasBadWords(text)) { if (er) { er.textContent = A().BAD_MSG; er.hidden = false; } ta.focus(); return; }   // the text stays in the box
  if (er) er.hidden = true;
  const item = { id: A().rid(), text, rt: ch.reply ? C.replyPreview(ch.reply) : '', rf: ch.reply ? ch.reply.from : '', at: Date.now(), failed: false };
  ch.out.push(item); ch.reply = null; ch.draft = ''; ta.value = ''; ta.style.height = 'auto'; ch.stick = true;
  const rb = document.querySelector('.k4-replybar'); if (rb) rb.remove();
  await dispatchMsg(item); ta.focus();
};
async function dispatchMsg(item, photo) {
  const ch = st.ch; if (!ch) return; const id = ch.id, fb = A().fb, me = U().uid;
  const c = chatDoc(id); if (c && c.type === 'dm' && C.dmState(c, me, SO().friends, blocked()) !== 'ok') { item.failed = true; patchMsgs(); return; }
  item.failed = false; ch.pending[item.id] = 1; patchMsgs();
  const data = { from: me, at: fb.now() }; if (photo) data.photo = photo; else data.text = item.text; if (item.rt && !photo) { data.rt = item.rt; data.rf = item.rf; }
  const last = photo ? '📷 Photo' : item.text.slice(0, 90);
  try {
    await fb.batch([{ op: 'set', path: `chats/${id}/messages/${item.id}`, data }, { op: 'update', path: 'chats/' + id, data: { lastText: last, lastAt: fb.now(), lastBy: me } }]);
    ch.out = ch.out.filter(o => o.id !== item.id); delete ch.pending[item.id];
    A().pushSend({ t: 'msg', chat: id, msg: item.id }); A().bumpStat('msgs'); A().bumpC('msg');
  } catch (e) { console.warn(e); delete ch.pending[item.id]; item.failed = true; if (photo) item.photo = photo; A().announce('Message not sent. Tap to retry.'); }
  if (st.ch === ch) patchMsgs();
}
REG.clicks.retry = b => { const it = st.ch && st.ch.out.find(o => o.id === b.dataset.id); if (it) return dispatchMsg(it, it.photo); };
REG.clicks.discard = b => { if (!st.ch) return; st.ch.out = st.ch.out.filter(o => o.id !== b.dataset.id); patchMsgs(); };
REG.clicks.moremsgs = () => { const ch = st.ch; if (!ch) return; ch.limit += CHAT_PAGE; try { ch.unsub(); } catch (e) { /* gone */ } ch.stick = false; ch.unsub = A().fb.watch('chats/' + ch.id + '/messages', { orderBy: ['at', 'desc'], limit: ch.limit }, rows => { if (st.ch !== ch) return; ch.msgs = rows.reverse(); ch.more = rows.length >= ch.limit; patchMsgs(); A().markReadId(ch.id); }, () => { ch.loadErr = true; patchMsgs(); }); };
REG.clicks.cancelreply = () => { if (st.ch) st.ch.reply = null; draw(); };
REG.clicks.reveal = b => { st.ch.shown[b.dataset.id] = 1; patchMsgs(); };
REG.clicks.showblocked = b => { st.ch.shown['b' + b.dataset.id] = 1; patchMsgs(); };

// ---- photos (1-to-1 only) ----
REG.clicks.photo = () => {
  const c = chatDoc(st.ch.id); if (!c || c.type !== 'dm') return; if (!online()) { toast('Needs internet to send a photo.'); return; }
  A().pickImage(f => { toast('Preparing your photo…'); A().shrinkImage(f, { max: 1080, maxBytes: 150000, quality: 0.72 }).then(d => openSheet({ t: 'photo', data: d })).catch(er => toast((er && er.message) || 'Couldn’t use that image.')); });
};
REG.sheets.photo = s => sheet('Send this photo?', `<img class="k4-prev" src="${pic(s.data)}" alt="Preview of your photo"><p class="k-help">Photos can only be sent in 1-to-1 chats.</p><div class="k4-stack">${btn('Send', 'photosend')}${ghost('Choose another', 'photo')}${ghost('Cancel', 'sheetclose')}</div>`);
REG.clicks.photosend = async () => { const s = st.sheet; if (!s || !st.ch) return; const item = { id: A().rid(), text: '', at: Date.now(), failed: false, photo: s.data }; st.ch.out.push(item); st.ch.stick = true; closeSheet(); await dispatchMsg(item, s.data); };

// ---- message actions (F8-04) ----
const msgOf = id => { const ch = st.ch; if (!ch) return null; const r = ch.msgs.find(m => m.id === id); if (r) return r; const o = ch.out.find(x => x.id === id); return o ? Object.assign({ from: U().uid }, o) : null; };
REG.clicks.msg = b => { const m = msgOf(b.dataset.id); if (!m || m.failed) return; openSheet({ t: 'msg', id: m.id }); };
REG.sheets.msg = s => {
  const m = msgOf(s.id), c = chatDoc(st.ch.id); if (!m || !c) return '';
  const mine = m.from === U().uid, canReact = !(c.type === 'dm' && C.dmState(c, U().uid, SO().friends, blocked()) !== 'ok');
  const mineR = (m.rx || {})[U().uid];
  return sheet('Message', `<div class="kf-msgact" hidden></div><div class="k4-quote-prev">${esc(m.photo && !m.text ? 'Photo' : C.clip(m.text, 140))}</div>
    ${canReact ? `<div class="k4-reacts" role="group" aria-label="React">${C.REACTIONS.map(e => `<button type="button" class="k4-rxbtn${mineR === e ? ' on' : ''}" ${act('react', { id: m.id, e })} aria-label="React ${esc(e)}" aria-pressed="${mineR === e}">${e}</button>`).join('')}</div>` : ''}
    <div class="k-list">${canReact ? navRow('chat', 'Reply', '', 'reply', { id: m.id }) : ''}${m.text ? navRow('copy', 'Copy', '', 'copymsg', { id: m.id }) : ''}
    ${!mine ? navRow('flag', 'Report', '', 'reportmsg', { id: m.id }) : ''}${navRow('trash', 'Delete for me', 'Only removes it from this phone', 'delme', { id: m.id })}${mine ? navRow('trash', 'Delete for everyone', '', 'delall', { id: m.id }) : ''}
    ${!mine ? `<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: m.from })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(nm(m.from)))}</span></button>` : ''}</div>`);
};
REG.clicks.react = async b => {
  const ch = st.ch, m = msgOf(b.dataset.id); if (!ch || !m) return; if (!online()) { toast('Needs internet.'); return; }
  const me = U().uid, e = b.dataset.e, fb = A().fb, was = (m.rx || {})[me] === e; closeSheet();
  try { await fb.update(`chats/${ch.id}/messages/${m.id}`, { ['rx.' + me]: was ? fb.delField() : e }); } catch (er) { toast('Couldn’t react. Try again.'); }
};
REG.clicks.reply = b => { const m = msgOf(b.dataset.id), c = chatDoc(st.ch.id); if (!m) return; st.ch.reply = { id: m.id, from: m.from, text: m.text || '', photo: m.photo, name: m.from === U().uid ? 'You' : A().memberName(c, m.from) }; closeSheet(); const t = document.getElementById('kcin'); if (t) t.focus(); };
REG.clicks.copymsg = async b => { const m = msgOf(b.dataset.id); closeSheet(); toast(m && (await copyText(m.text)) ? 'Copied.' : 'Couldn’t copy.'); };
REG.clicks.reportmsg = b => { const m = msgOf(b.dataset.id); if (!m) return; st.sheet = null; openReport({ title: 'Report message', chat: st.ch.id, msg: m.id, about: m.from, text: m.text || '(photo)' }); };
REG.clicks.delme = b => { const id = st.ch.id, l = hiddenIds(id); l.push(b.dataset.id); ls.set(C.hiddenKey(id), JSON.stringify(l.slice(-300))); closeSheet(); patchMsgs(); toast('Deleted for you.'); };
const delTimers = {};
REG.clicks.delall = async b => {
  const ch = st.ch, m = msgOf(b.dataset.id); if (!ch || !m) return; if (!online()) { toast('Needs internet.'); return; }
  const c = chatDoc(ch.id), who = c.type === 'dm' ? first(nm(otherOf(c))) : 'Members';
  const ok = await confirmDialog({ title: 'Delete for everyone?', body: who + (c.type === 'dm' ? ' won’t' : ' won’t') + ' see this message anymore.', confirmLabel: 'Delete message', cancelLabel: 'Keep message', danger: true }); if (!ok) return;
  closeSheet(); const id = ch.id, mid = m.id; ch.delPending[mid] = 1; patchMsgs();
  const commit = async () => { delete delTimers[mid]; try { await A().fb.del(`chats/${id}/messages/${mid}`); const cc = chatDoc(id); if (cc && cc.lastBy === U().uid && cc.lastText === String(m.text || '').slice(0, 90)) A().fb.update('chats/' + id, { lastText: 'Message deleted', lastAt: cc.lastAt || A().fb.now(), lastBy: U().uid }).catch(() => {}); } catch (e) { toast('Couldn’t delete the message.'); } if (st.ch === ch) { delete ch.delPending[mid]; patchMsgs(); } };
  const t = setTimeout(commit, 8000); delTimers[mid] = { t, commit };
  A().toastAction('Message deleted.', 'Undo', () => { clearTimeout(t); delete delTimers[mid]; delete ch.delPending[mid]; patchMsgs(); }, 8000);
};
export function flush() { Object.keys(delTimers).forEach(k => { const d = delTimers[k]; clearTimeout(d.t); d.commit(); }); }
REG.clicks.dmmenu = b => openSheet({ t: 'dmmenu', uid: b.dataset.uid });
REG.sheets.dmmenu = s => { const c = chatDoc(st.ch.id), muted = chatMuted(st.ch.id); return sheet(nm(s.uid), `<div class="k-list">${navRow('user', 'View profile', '', 'friend', { uid: s.uid })}${swRow(muted, 'chatmute', 'Mute chat', 'No phone notifications and no unread count', { id: c.id })}${navRow('flag', 'Report ' + first(nm(s.uid)), '', 'reportperson', { uid: s.uid })}<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: s.uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(nm(s.uid)))}</span></button></div>`); };
REG.clicks.chatmute = async b => { const id = b.dataset.id, on = !chatMuted(id); S().chatMute = on ? (S().chatMute || []).concat([id]) : (S().chatMute || []).filter(x => x !== id); A().saveUser({ chatMute: on ? A().fb.arrAdd(id) : A().fb.arrDel(id) }); try { A().pushRefresh(); } catch (e) { /* push not on */ } draw(); A().render(); toast(on ? 'Chat muted.' : 'Chat unmuted.'); };

// ---------------- group info (F8-08) ----------------
REG.clicks.ginfo = b => { const id = (b.dataset.id) || (st.ch && st.ch.id); st.sheet = null; push({ p: 'ginfo', id }); };
// v5.0 Monochrome (Figma 9.6): faces, name and "N members · made by" on top; Mute, Plans, Members, Add people, Leave as flat rows.
// Edit (top right) shows the group name and nickname fields; Report stays a row.
REG.clicks.gedit = () => { st.f.gedit = !st.f.gedit; draw(); };
REG.views.ginfo = t => {
  const c = chatDoc(t.id); if (!c) return page('Group', '<p class="k-help">This group isn’t available.</p>');
  const me = U().uid, admin = C.isAdmin(c, me), muted = chatMuted(c.id), full = C.groupRoom(c) <= 0, edit = !!st.f.gedit;
  const nPlans = (SO().allPlans || []).filter(p => p.chatId === c.id && p.when > Date.now()).length;
  const mem = c.members.map(m => `<div class="kcr-row">${face(m, 36)}<span class="kcr-pt"><b>${esc(A().memberName(c, m))}</b></span>${C.isAdmin(c, m) ? '<span class="kf-ginfo-tag">Admin</span>' : ''}${admin && m !== me ? `<button type="button" class="k-iconbtn" ${act('gmember', { uid: m, id: c.id })} aria-label="Options for ${esc(nm(m))}">${icon('more', 20)}</button>` : ''}</div>`).join('');
  const inv = (c.invited || []).map(u => `<div class="kcr-row">${face(u, 36)}<span class="kcr-pt"><b>${esc(nm(u))}</b><small>Invited</small></span>${admin ? `<button type="button" class="kf-btn-text kf-press" ${act('ginvrevoke', { uid: u, id: c.id })}>Revoke</button>` : ''}</div>`).join('');
  const by = c.createdBy ? (c.createdBy === me ? 'you' : A().memberName(c, c.createdBy)) : '';
  const hero = `<div class="kf-ginfo-hero"><span class="kf-ginfo-faces" aria-hidden="true">${c.members.slice(0, 3).map(m => face(m, 44)).join('')}</span><h2 class="kf-ginfo-name">${esc(c.name)}</h2><p>${c.members.length} member${c.members.length > 1 ? 's' : ''}${(c.invited || []).length ? ' · ' + c.invited.length + ' invited' : ''}${by ? ' · made by ' + esc(by) : ''}</p></div>`;
  const forms = edit ? `${admin ? `<form data-kcform="rename" class="k4-inline"><div class="k-field"><label class="k-label" for="kcrn">Group name</label><input class="k-input" id="kcrn" maxlength="40" data-kcin="rname" value="${esc(st.f.rname != null ? st.f.rname : c.name)}"></div>${small('Save name', 'renamego', { d: { id: c.id } })}</form>` : ''}
    <form data-kcform="nick" class="k4-inline"><div class="k-field"><label class="k-label" for="kcnk">Your nickname here</label><input class="k-input" id="kcnk" maxlength="20" data-kcin="nick" value="${esc(st.f.nick != null ? st.f.nick : ((c.nicks || {})[me] || ''))}" placeholder="Optional"><span class="k-help">Nicknames always show next to the real name.</span></div>${small('Save', 'nickgo', { d: { id: c.id } })}</form>` : '';
  const addRow = admin ? `<button type="button" class="kcr-row kf-press" ${act('ginvpick', { id: c.id })}${full || !online() || !C.canInviteMore(c) ? ' disabled' : ''}><span class="kf-ginfo-ic" aria-hidden="true">${icon('user-plus', 20)}</span><span class="kcr-pt"><b>${full ? 'Group is full' : 'Add people'}</b><small>${C.groupRoom(c)} places left · they join when they accept</small></span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>` : '';
  return page('Group info', `${hero}${forms}
    <div class="kcr-list kf-ginfo-list">${swRow(muted, 'chatmute', 'Mute notifications', '', { id: c.id })}<button type="button" class="kcr-row kf-press" ${act('coming')}><span class="kf-ginfo-ic" aria-hidden="true">${icon('calendar', 20)}</span><span class="kcr-pt"><b>Plans</b></span><span class="kf-ginfo-tag">${nPlans ? nPlans + ' upcoming' : 'None yet'}</span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button></div>
    <div class="kcr-sechead"><h2>Members</h2></div><div class="kcr-list kf-ginfo-list">${mem}${addRow}</div>
    ${(c.invited || []).length ? `<div class="kcr-sechead"><h2>Invited</h2></div><div class="kcr-list kf-ginfo-list">${inv}</div>` : ''}
    <div class="kcr-list kf-ginfo-list"><button type="button" class="kcr-row kf-press" ${act('groupreport', { id: c.id })}><span class="kf-ginfo-ic" aria-hidden="true">${icon('flag', 20)}</span><span class="kcr-pt"><b>Report group</b></span></button><button type="button" class="kcr-row kf-press kf-danger-row" ${act('gleave', { id: c.id })}><span class="kf-ginfo-ic" aria-hidden="true">${icon('logout', 20)}</span><span class="kcr-pt"><b>Leave group</b></span></button></div>${offlineNote()}`, { right: `<button type="button" class="kf-nppost kf-press" ${act('gedit')} aria-pressed="${edit}">${edit ? 'Done' : 'Edit'}</button>` });
};
REG.clicks.renamego = async b => { const c = chatDoc(b.dataset.id), n = String(st.f.rname != null ? st.f.rname : c.name).trim().slice(0, 40); if (!n) { toast('Give the group a name.'); return; } if (A().hasBadWords(n)) { toast(A().BAD_MSG); return; } if (n !== c.name && A().badName(n)) { toast('Pick another name. Group names can’t sound like KinnFit or its team.'); return; } /* v6.2.2 (SP-X3) */ if (!online()) { toast('Needs internet.'); return; } try { await A().fb.update('chats/' + c.id, { name: n }); toast('Group renamed.'); st.f.rname = null; } catch (e) { toast('Only admins can rename the group.'); } };
REG.clicks.nickgo = async b => { const v = String(st.f.nick || '').trim().slice(0, 20); if (v && A().badName(v)) { toast('Pick a different nickname.'); return; } try { await A().fb.update('chats/' + b.dataset.id, { ['nicks.' + U().uid]: v ? v : A().fb.delField() }); toast(v ? 'Nickname saved.' : 'Nickname removed.'); } catch (e) { toast('Couldn’t save the nickname.'); } };
REG.submits.rename = () => REG.clicks.renamego({ dataset: { id: top().id } });
REG.submits.nick = () => REG.clicks.nickgo({ dataset: { id: top().id } });
REG.clicks.ginvrevoke = async b => {
  const id = b.dataset.id, u = b.dataset.uid, fb = A().fb; if (!online()) { toast('Needs internet.'); return; }
  try { await fb.batch([{ op: 'update', path: 'chats/' + id, data: { invited: fb.arrDel(u) } }, { op: 'delete', path: 'ginvites/' + id + '_' + u }]); toast('Invite taken back.'); } catch (e) { toast('Couldn’t take it back. Try again.'); }
};
REG.clicks.ginvpick = b => { Object.keys(st.f).filter(k => k.startsWith('ip_')).forEach(k => delete st.f[k]); openSheet({ t: 'ginvpick', id: b.dataset.id }); };
REG.sheets.ginvpick = s => { const c = chatDoc(s.id); if (!c) return ''; const ids = A().friendRows().map(x => x.id).filter(id => !c.members.includes(id) && !(c.invited || []).includes(id)), room = Math.min(C.groupRoom(c), C.GINV_MAX - (c.invited || []).length);
  return sheet('Invite friends', `<form data-kcform="ginvsend">${pickList('ip_', ids)}<p class="k-help">${room} more can be invited. They join when they accept.</p>${s.err ? err(s.err) : ''}<button type="submit" class="k-btn k-btn--primary"${s.busy || !ids.length ? ' disabled' : ''}>${s.busy ? 'Inviting…' : 'Send invites'}</button></form>`); };
REG.submits.ginvsend = async () => {
  const s = st.sheet, c = s && chatDoc(s.id), ids = picked('ip_'); if (!c || s.busy) return;
  const room = Math.min(C.groupRoom(c), C.GINV_MAX - (c.invited || []).length);
  if (!ids.length) { s.err = 'Pick at least one friend.'; draw(); return; } if (ids.length > room) { s.err = 'Only ' + room + ' more can be invited. Untick ' + (ids.length - room) + '.'; draw(); return; }
  if (!online()) { s.err = 'Needs internet.'; draw(); return; }
  s.busy = true; s.err = ''; draw(); let ok = 0; for (const u of ids) { try { await inviteOne(c, u); ok++; } catch (e) { console.warn(e); } }
  closeSheet(); toast(ok === ids.length ? 'Invites sent to ' + ok + '.' : 'Invited ' + ok + ' of ' + ids.length + '. You can only invite your own friends.');
};
REG.clicks.gmember = b => openSheet({ t: 'gmember', uid: b.dataset.uid, id: b.dataset.id });
REG.sheets.gmember = s => { const c = chatDoc(s.id); return sheet(nm(s.uid), `<div class="k-list">${!C.isAdmin(c, s.uid) ? navRow('shield', 'Make admin', '', 'makeadmin', { uid: s.uid, id: s.id }) : ''}${navRow('user', 'View profile', '', 'person', { uid: s.uid })}${C.canRemove(c, U().uid, s.uid) ? `<button type="button" class="k-row k-row--danger is-link" ${act('gremove', { uid: s.uid, id: s.id })}>${icon('trash', 22)}<span class="k-row-main">Remove from group</span></button>` : ''}</div>${s.uid === (c && c.createdBy) ? '<p class="k-help">Started this group. They can’t be removed.</p>' : C.isAdmin(c, s.uid) && !C.canRemove(c, U().uid, s.uid) ? '<p class="k-help">Only the person who started the group can remove an admin.</p>' : ''}`); };
REG.clicks.makeadmin = async b => { b = { dataset: { ...b.dataset } }; // a redraw can reuse the button for someone else
  if (!online()) { toast('Needs internet.'); return; } try { await A().fb.update('chats/' + b.dataset.id, { admins: A().fb.arrAdd(b.dataset.uid) }); toast(first(nm(b.dataset.uid)) + ' is now an admin.'); closeSheet(); } catch (e) { toast('Couldn’t change the role.'); } };
REG.clicks.gremove = async b => {
  const id = b.dataset.id, u = b.dataset.uid, c = chatDoc(id); if (!online()) { toast('Needs internet.'); return; }
  const ok = await confirmDialog({ title: 'Remove ' + first(nm(u)) + '?', body: first(nm(u)) + ' will be told they were removed from ' + (c ? c.name : 'the group') + '.', confirmLabel: 'Remove', cancelLabel: 'Keep', danger: true }); if (!ok) return;
  const fb = A().fb, txt = '🚪 ' + first(A().myName()) + ' removed ' + first(nm(u)) + ' from the group';
  try { await fb.batch([{ op: 'update', path: 'chats/' + id, data: { members: fb.arrDel(u), admins: fb.arrDel(u) } }, { op: 'set', path: `chats/${id}/messages/${A().rid()}`, data: { from: U().uid, text: txt, at: fb.now() } }, { op: 'update', path: 'chats/' + id, data: { lastText: txt.slice(0, 90), lastAt: fb.now(), lastBy: U().uid } }]); A().sendNotif(u, 'grem_' + id + '_' + U().uid, { kind: 'group_invite', text: 'You were removed from ' + String(c ? c.name : 'a group').slice(0, 40), ref: '' }); closeSheet(); toast('Removed.'); }
  catch (e) { try { await fb.update('chats/' + id, { members: fb.arrDel(u), admins: fb.arrDel(u) }); closeSheet(); toast('Removed.'); } catch (e2) { toast('Only admins can remove people.'); } }
};
REG.clicks.groupreport = b => { const c = chatDoc(b.dataset.id); openReport({ title: 'Report group', chat: 'group', msg: c.id, about: c.createdBy || '', text: 'Group: ' + c.name }); };
// Leave: confirm; the last admin picks a new admin first (the rules refuse a group left without one)
REG.clicks.gleave = async b => {
  const c = chatDoc(b.dataset.id); if (!c) return; if (!online()) { toast('Needs internet.'); return; }
  const chk = C.leaveCheck(c, U().uid);
  if (!chk.ok) { openSheet({ t: 'handover', id: c.id, choices: chk.choices }); return; }
  const ok = await confirmDialog({ title: 'Leave ' + c.name + '?', body: 'You’ll need a new invite to come back.', confirmLabel: 'Leave group', cancelLabel: 'Stay', danger: true }); if (ok) await doLeave(c);
};
REG.sheets.handover = s => sheet('Choose a new admin', `<p class="k-help">You’re the only admin. Pick someone to take over before you leave.</p><div class="k-list">${s.choices.map(u => `<button type="button" class="k-row is-link" ${act('handgo', { uid: u, id: s.id })}>${face(u, 38)}<span class="k-row-main">${esc(nm(u))}</span></button>`).join('')}</div>`);
REG.clicks.handgo = async b => { b = { dataset: { ...b.dataset } }; // a redraw can reuse the button for someone else
 
  const c = chatDoc(b.dataset.id); if (!c) return;
  try { await A().fb.update('chats/' + c.id, { admins: A().fb.arrAdd(b.dataset.uid) }); c.admins = (c.admins || []).concat([b.dataset.uid]); closeSheet();
    const ok = await confirmDialog({ title: 'Leave ' + c.name + '?', body: first(nm(b.dataset.uid)) + ' is now an admin. You’ll need a new invite to come back.', confirmLabel: 'Leave group', cancelLabel: 'Stay', danger: true }); if (ok) await doLeave(c); }
  catch (e) { toast('Couldn’t hand over. Try again.'); }
};
async function doLeave(c) {
  const fb = A().fb; A().view.leaving = c.id;
  try { await fb.update('chats/' + c.id, { members: fb.arrDel(U().uid), admins: fb.arrDel(U().uid) }); closeAll(); toast('You left ' + c.name + '.'); A().render(); }
  catch (e) { toast('Couldn’t leave. Check your connection.'); }
}

// ---------------- plans (F8-10, F8-11) ----------------
const planOf = id => (st.ch && st.ch.plans.find(p => p.id === id)) || (SO().allPlans || []).find(p => p.id === id);
REG.clicks.plannew = b => { const id = b.dataset.id || (st.ch && st.ch.id); if (!online()) { toast('Needs internet to make a plan.'); return; } const d = new Date(Date.now() + 864e5); d.setMinutes(0, 0, 0);
  Object.assign(st.f, { pt: '', pp: '', pd: C.dayInput(d.getTime()), ptm: '07:00', pr: 60, perr: '', pbusy: false }); push({ p: 'plancomp', chat: id }); };
REG.clicks.planedit = b => { const p = planOf(b.dataset.id); if (!p) return; Object.assign(st.f, { pt: p.title, pp: p.place || '', pd: C.dayInput(p.when), ptm: C.timeInput(p.when), pr: +(ls.get('kinn-prem-' + p.id) || 60), perr: '', pbusy: false }); push({ p: 'plancomp', chat: b.dataset.chat || st.ch.id, id: p.id }); };
REG.views.plancomp = t => {
  const edit = !!t.id, minDay = C.dayInput(Date.now()), maxDay = C.dayInput(Date.now() + C.PLAN_MAX_DAYS * C.DAY);
  // v5.0 Monochrome (Figma 9.3): "Make a plan" with Send top right; kind chips, then Where and When.
  const busy = st.f.pbusy || !online();
  return page(edit ? 'Edit plan' : 'Make a plan', `<form id="kcplanf" class="kf-planf" data-kcform="planpost" novalidate>
    <div class="k-chips" role="group" aria-label="Kind">${['Run', 'Walk', 'Gym', 'Yoga', 'Cycle', 'Sport', 'Hike'].map(k => chip(k, 'plankind', st.f.pt === k, { v: k })).join('')}</div>
    ${field('kcpt', 'What', { k: 'pt', max: 40, ph: 'Saturday long run', value: st.f.pt })}
    <div class="k3-row2">${field('kcpd', 'Day', { k: 'pd', type: 'date', value: st.f.pd, min: minDay, maxv: maxDay })}${field('kcptm', 'Time', { k: 'ptm', type: 'time', value: st.f.ptm })}</div>
    ${field('kcpp', 'Where', { k: 'pp', max: 60, ph: 'Cubbon Park, gate 1', value: st.f.pp, help: 'Public places only. Don’t share a home address.' })}
    <fieldset class="k3-fs"><legend class="k-label">Reminder</legend><div class="k-chips">${C.REMINDERS.map(r => chip(r[1], 'planrem', +st.f.pr === r[0], { v: r[0] })).join('')}</div><span class="k-help">We can’t send a push for this. You get a note in the app when it’s close, and “Add to calendar” gives your phone a real alarm.</span></fieldset>
    ${st.f.perr ? err(st.f.perr) : ''}${offlineNote()}
    </form>`, { right: `<button type="submit" form="kcplanf" class="kf-nppost kf-press"${busy ? ' disabled' : ''}>${st.f.pbusy ? 'Saving…' : edit ? 'Save' : 'Send'}</button>` });
};
REG.clicks.plankind = b => { st.f.pt = b.dataset.v; draw(); };
REG.clicks.planrem = b => { st.f.pr = +b.dataset.v; draw(); };
REG.submits.planpost = async () => {
  const t = top(); if (!t || t.p !== 'plancomp') return; const fb = A().fb, me = U().uid, id = t.chat, edit = t.id;
  const title = String(st.f.pt || '').trim(), place = String(st.f.pp || '').trim(), when = C.whenOf(st.f.pd, st.f.ptm);
  let e = C.planError({ title, place, when }, Date.now()); if (!e && (A().hasBadWords(title) || A().hasBadWords(place))) e = A().BAD_MSG;
  if (e) { st.f.perr = e; draw(); return; }
  if (!online()) { st.f.perr = 'Needs internet.'; draw(); return; }
  st.f.pbusy = true; st.f.perr = ''; draw();
  const mid = A().rid(), pid = edit || A().rid(), txt = (edit ? '✏️ Plan changed: ' : '📅 New plan: ') + title + ' · ' + A().planTime(when) + (place ? ' · ' + place : '');
  const ops = edit ? [{ op: 'update', path: `chats/${id}/plans/${pid}`, data: { title, place, when: new Date(when), edited: true } }]
    : [{ op: 'set', path: `chats/${id}/plans/${pid}`, data: { by: me, title, place, when: new Date(when), going: [me], at: fb.now(), msg: mid } }];
  ops.push({ op: 'set', path: `chats/${id}/messages/${mid}`, data: { from: me, text: txt.slice(0, 1000), at: fb.now() } }, { op: 'update', path: 'chats/' + id, data: { lastText: txt.slice(0, 90), lastAt: fb.now(), lastBy: me } });
  try {
    await fb.batch(ops); ls.set('kinn-prem-' + pid, String(st.f.pr)); st.f.pbusy = false;
    if (!edit) { A().bumpStat('plans'); A().bumpC('plan'); } notifyPlan(id, edit ? 'plan_change' : 'plan_new', title, edit ? (planOf(edit) || {}).going : null);
    pop(); toast(edit ? 'Plan updated. People going were told.' : 'Plan posted.'); A().refreshAllPlans(true);
  } catch (er) { console.warn(er); st.f.pbusy = false; st.f.perr = 'Couldn’t save the plan. Check your connection. Your plan is still here.'; draw(); }
};
function notifyPlan(chatId, kind, title, going) {
  const c = chatDoc(chatId); if (!c) return; const me = U().uid;
  (going || c.members).filter(u => u !== me && isFriend(u) && !blocked().includes(u)).forEach(u => A().sendNotif(u, kind + '_' + chatId.slice(0, 20) + '_' + me, { kind, text: String(title).slice(0, 60), ref: 'chat:' + chatId }));
}
REG.clicks.plan = b => push({ p: 'plan', id: b.dataset.id, chat: st.ch ? st.ch.id : b.dataset.chat });
REG.views.plan = t => {
  const p = planOf(t.id), c = chatDoc(t.chat); if (!p || !c) return page('Plan', empty('calendar', 'This plan was cancelled', 'The creator or an admin cancelled it.', `<div class="k4-stack">${ghost('Back', 'back')}</div>`));
  const me = U().uid, going = (p.going || []).includes(me), canCancel = p.by === me || C.isAdmin(c, me), past = p.when < Date.now() - 36e5, rem = +(ls.get('kinn-prem-' + p.id) || 60);
  return page(p.title, `${p.edited ? banner('', 'info', 'This plan was changed.') : ''}<section class="k-card"><p><b>${esc(A().planTime(p.when))}</b></p>${p.place ? `<p>${icon('map-pin', 16)} ${esc(p.place)} · <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.place)}" target="_blank" rel="noopener">Open in Maps</a></p>` : ''}
    <p class="k-help">Meet at public places only.</p></section>
    <h2 class="k-group-title">Going (${(p.going || []).length})</h2><div class="k-list">${(p.going || []).map(u => `<div class="k-row k-row--static">${face(u, 34)}<span class="k-row-main">${esc(nm(u))}</span></div>`).join('')}</div>
    ${past ? '<p class="k-help">How did it go? Tell the group in the chat.</p>' : `<div class="k4-stack">${btn(going ? 'Can’t make it' : 'I’m in', 'planin', { cls: going ? 'k-btn--ghost' : 'k-btn--primary', d: { id: p.id }, dis: !online() })}${ghost('Add to calendar', 'plancal', { d: { id: p.id }, icon: 'calendar' })}</div>
    <fieldset class="k3-fs"><legend class="k-label">Remind me in the app</legend><div class="k-chips">${C.REMINDERS.map(r => chip(r[1], 'planremset', rem === r[0], { v: r[0], id: p.id })).join('')}</div></fieldset>`}
    ${canCancel ? `<div class="k4-stack">${p.by === me ? ghost('Edit plan', 'planedit', { d: { id: p.id, chat: t.chat } }) : ''}${ghost('Cancel plan', 'plancancel', { cls: 'k-btn--ghost k3-danger', d: { id: p.id, chat: t.chat } })}</div>` : ''}${offlineNote()}`);
};
REG.clicks.planremset = b => { ls.set('kinn-prem-' + b.dataset.id, b.dataset.v); ls.del('kinn-premx-' + b.dataset.id); draw(); toast(+b.dataset.v ? 'We’ll remind you in the app.' : 'No reminder.'); };
REG.clicks.plancal = b => { const p = planOf(b.dataset.id); if (!p) return; const ok = download(C.icsName(p), C.icsText(p, { reminder: +(ls.get('kinn-prem-' + p.id) || 60), now: Date.now() }), 'text/calendar'); toast(ok ? 'Calendar file ready. Open it to add the plan.' : 'Couldn’t make the calendar file.'); };
REG.clicks.planin = async b => {
  const p = planOf(b.dataset.id); if (!p) return; const cid = p.chatId || (st.ch && st.ch.id) || b.dataset.chat, fb = A().fb, me = U().uid, going = (p.going || []).includes(me);
  if (!online()) { toast('Needs internet.'); return; }
  const apply = async on => { try { await fb.update(`chats/${cid}/plans/${p.id}`, { going: on ? fb.arrAdd(me) : fb.arrDel(me) }); p.going = on ? (p.going || []).concat([me]) : (p.going || []).filter(x => x !== me); (SO().allPlans || []).forEach(x => { if (x.id === p.id) x.going = p.going; }); draw(); A().render(); return true; } catch (e) { const gone = e && e.code === 'not-found'; toast(gone ? 'This plan was cancelled.' : 'Couldn’t update the plan. Try again.'); return false; } };
  if (going) { if (await apply(false)) A().toastAction('You’re out.', 'Undo', () => apply(true), 8000); }
  else if (await apply(true)) { if (p.by && p.by !== me) A().sendNotif(p.by, 'plan_' + p.id + '_' + me, { kind: 'plan', text: String(p.title || '').slice(0, 60), ref: 'chat:' + cid }); A().bumpC('plan'); toast('You’re in! See you there.'); }
};
REG.clicks.plancancel = async b => {
  const p = planOf(b.dataset.id), cid = b.dataset.chat; if (!p) return; if (!online()) { toast('Needs internet.'); return; }
  const ok = await confirmDialog({ title: 'Cancel ' + p.title + '?', body: 'Everyone going will be told.', confirmLabel: 'Cancel plan', cancelLabel: 'Keep plan', danger: true }); if (!ok) return;
  const fb = A().fb, me = U().uid, txt = '❌ Plan cancelled: ' + p.title + ' · ' + A().planTime(p.when);
  try { await fb.batch([{ op: 'delete', path: `chats/${cid}/plans/${p.id}` }, { op: 'set', path: `chats/${cid}/messages/${A().rid()}`, data: { from: me, text: txt.slice(0, 1000), at: fb.now() } }, { op: 'update', path: 'chats/' + cid, data: { lastText: txt.slice(0, 90), lastAt: fb.now(), lastBy: me } }]);
    notifyPlan(cid, 'plan_cancel', p.title, p.going); toast('Plan cancelled. Everyone going was told.'); A().refreshAllPlans(true); pop(); }
  catch (e) { toast('Couldn’t cancel the plan.'); }
};

// ---------------- coming up (F8-12) and the in-app reminder ----------------
export function openComing() { A().refreshAllPlans(true); push({ p: 'coming' }); }
REG.clicks.coming = () => openComing();
REG.views.coming = () => {
  const now = Date.now(), plans = (SO().allPlans || []).filter(p => (p.going || []).includes(U().uid)).map(p => ({ id: p.id, title: p.title, place: p.place, when: p.when, going: p.going, chat: p.chatId, kind: 'plan', cname: p.chatName }));
  const clubs = (A().myClubs ? A().myClubs() : []).map(h => ({ id: h.id, title: h.title, place: h.place, when: h.when, going: h.going, kind: 'club' }));
  const b = C.bucketPlans(plans.concat(clubs), now), any = Object.values(b).some(l => l.length);
  return page('Coming up', any ? Object.keys(b).filter(k => b[k].length).map(k => `<section aria-label="${k}"><h2 class="k-group-title">${k}</h2><div class="k-list">${b[k].map(x => `<div class="k-row k-row--static"><span class="k-row-main">${icon(x.kind === 'club' ? 'map-pin' : 'calendar', 16)} ${esc(x.title)}<small>${esc(A().planTime(x.when))}${x.place ? ' · ' + esc(x.place) : ''} · ${(x.going || []).length} going</small></span>${x.kind === 'plan' ? small('Open', 'plan', { d: { id: x.id, chat: x.chat } }) : ''}${small('Add to calendar', 'comingcal', { d: { id: x.id, k: x.kind } })}</div>`).join('')}</div></section>`).join('') : empty('calendar', 'Nothing planned yet', 'Make a plan in a chat or join a Club.'));
};
REG.clicks.comingcal = b => { const p = b.dataset.k === 'club' ? (A().myClubs() || []).find(h => h.id === b.dataset.id) : (SO().allPlans || []).find(x => x.id === b.dataset.id); if (p) download(C.icsName(p), C.icsText({ id: p.id, title: p.title, place: p.place, when: p.when }, { reminder: 60 }), 'text/calendar'); };
// A note on Home when a plan you are going to is about to start (only while the app is open: there is no scheduled push on the free plan).
export function banners() {
  try {
    const me = U() && U().uid; if (!me || !S().profile) return '';
    const plans = SO().allPlans || [], choices = {}, dismissed = {}; plans.forEach(p => { const r = ls.get('kinn-prem-' + p.id); if (r != null) choices[p.id] = +r; if (ls.get('kinn-premx-' + p.id)) dismissed[p.id] = 1; });
    return C.dueReminders(plans, Date.now(), me, choices, dismissed).slice(0, 2).map(p => { const m = Math.max(1, Math.round((p.when - Date.now()) / 60000));
      return banner('', 'calendar', `<b>${esc(p.title)}</b> starts in ${m < 60 ? m + ' min' : Math.round(m / 60) + ' h'}${p.place ? ' · ' + esc(p.place) : ''}.`, `${small('Add to calendar', 'plancal', { d: { id: p.id } })}${small('Dismiss', 'plandismiss', { d: { id: p.id } })}`); }).join('');
  } catch (e) { return ''; }
}
REG.clicks.plandismiss = b => { ls.set('kinn-premx-' + b.dataset.id, '1'); A().render(); };
export function onInput(k) { if (k === 'nmq') { draw(); } }
