// KinnFit 4.0 P6 alerts (F11): the Alerts inbox (F11-01), per-alert actions (F11-02) and notification settings (F11-03).
// Mute per type and per person, quiet hours and pause are stored on the user's own document (users/{uid}.alerts) and sent to the push Worker with the
// subscription (see docs/worker-alerts-patch.md). Everything still lands in this inbox. Club notices (club_*) and challenge notices (chal_*) carry a phrase in text.
import {icon} from './icons.js';
import {esc, today, short} from './core/format.js';
import * as AL from './alerts.js';
import {retryBanner} from './states.js';
import * as K2 from './kf.js';
import * as CH from './challenges.js';
import {cs} from './p5x.js';
import {REG, st, U, S, SO, online, ls, push, pop, draw, closeAll, act, btn, ghost, small, ibtn, chip, banner, empty, swRow, page, sheet, offlineNote, face, openReport} from './p4x.js';
import * as X from './p6x.js';
import {A, ps, me, toast, redraw} from './p6x.js';
import * as NP from '../ui6/newp.js'; // v5.1.0: new people on KinnFit

export function startAlerts() { window.addEventListener('pagehide', X.flushDeletes); }
export function stopAlerts() { window.removeEventListener('pagehide', X.flushDeletes); }
const first = n => String(n || '').split(' ')[0];
const fmt12 = t => { const h = +t.slice(0, 2), m = t.slice(3); return ((h + 11) % 12 + 1) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' am' : ' pm'); };
const fmtTime = t => { const [h, m] = t.split(':').map(Number); return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const senderName = n => { if (String(n.kind || '').startsWith('report')) return 'KinnFit'; const p = SO().pubs[n.from]; return (p && p.name) || n.fromName || 'Someone'; };
const kindIcon = n => { const k = String(n.kind || ''); return k.startsWith('club_') || k === 'hudinvite' ? 'map-pin' : k.startsWith('chal_') ? 'trophy' : k.startsWith('partner') ? 'heart' : k.startsWith('report') ? 'shield' : k.startsWith('plan') || k === 'group_invite' ? 'calendar' : ''; };
export const isToday = ms => { if (!ms) return false; const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') === today(); };
const when = ms => { if (!ms) return ''; const d = new Date(ms), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return k === today() ? d.toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit'}) : short(k); };

// ---------------- the inbox (F11-01) ----------------
function needsYou() {
  const so = SO(), items = [], now = Date.now();
  so.reqIn.forEach(r => items.push(`<div class="k-row k-row--static k6-need">${face(r.from, 40, r.fromName)}<span class="k-row-main">${esc(r.fromName || 'Someone')}<small>Wants to be friends${so.pubs[r.from] && so.pubs[r.from].username ? ' · @' + esc(so.pubs[r.from].username) : ''}</small></span><span class="kcr-reqbtns"><button type="button" class="kf-btn-text kf-press" data-act="decline" data-uid="${esc(r.from)}" aria-label="Decline ${esc(r.fromName || 'request')}">Decline</button><button type="button" class="kf-pill kf-btn--primary kf-press" data-act="accept" data-uid="${esc(r.from)}" aria-label="Accept ${esc(r.fromName || 'request')}">Accept</button></span></div>`));
  if (so.partnerReq) items.push(`<div class="k-row k-row--static k6-need">${icon('heart', 24)}<span class="k-row-main">${esc(first(A().personName(so.partnerReq.from)))} wants to link as your partner<small>You choose what you share.</small></span><span class="k6-needbtns">${small('Review', 'cpin', {auto: true})}</span></div>`);
  (st.ginv || []).slice(0, 5).forEach(g => items.push(`<div class="k-row k-row--static k6-need">${icon('users', 24)}<span class="k-row-main">${esc(g.byName || 'Someone')} invited you to ${esc(g.gname || 'a group')}<small>Group invite</small></span><span class="k6-needbtns">${small('Review', 'algroups')}</span></div>`));
  CH.invitesFor(ps.inv, me(), now).forEach(c => items.push(`<div class="k-row k-row--static k6-need">${icon('trophy', 24)}<span class="k-row-main">${esc(c.title)}<small>${esc(first(A().personName(c.invby && c.invby[me()] || c.by)))} invited you · ${esc(CH.metricOf(c).label)}, ${c.target} ${esc(CH.metricOf(c).unit)}</small></span><span class="k6-needbtns">${btn('Accept', 'chaccept', {cls: 'k-btn--primary k-btn--small', auto: true, d: {id: c.id}, dis: !online() || ps.busy === 'acc' + c.id})}${small('Decline', 'chdecline', {d: {id: c.id}, dis: !online()})}</span></div>`));
  Object.keys(cs.asks || {}).forEach(id => { const n = (cs.asks[id] || []).length, h = cs.byId && cs.byId[id]; if (n && h && h.by === me()) items.push(`<div class="k-row k-row--static k6-need">${icon('map-pin', 24)}<span class="k-row-main">${n} ${n === 1 ? 'person' : 'people'} asked to join ${esc(h.title)}<small>Event request</small></span><span class="k6-needbtns">${small('Review', 'alclub', {d: {id}})}</span></div>`); });
  // v6.1.0 (BUG-048): people asking to join my communities, one row per community. The notice goes away once each is answered.
  const asks = {}; X.notifs().filter(n => n.kind === 'club_kcask' && !(S().blocked || []).includes(n.from) && String(n.ref || '').startsWith('kclub:')).forEach(n => { (asks[n.ref.slice(6)] = asks[n.ref.slice(6)] || []).push(n); });
  Object.keys(asks).forEach(id => { const l = asks[id], nm = (REG.kcName && REG.kcName(id)) || 'your community'; items.push(`<div class="k-row k-row--static k6-need">${icon('users', 24)}<span class="k-row-main">${esc(l.length === 1 ? first(l[0].fromName || 'Someone') : l.length + ' people')} asked to join ${esc(nm)}<small>Community request</small></span><span class="k6-needbtns">${small('Review', 'kcreqopen', {d: {id}})}</span></div>`); });
  return items;
}
REG.clicks.algroups = () => { closeAll(); st.seg = 'groups'; A().view.tab = 'chats'; A().render(); window.scrollTo(0, 0); };
REG.clicks.alclub = b => { A().openClub(b.dataset.id); };
function row(n, seen) {
  const unread = AL.isUnread(n, seen), p = AL.phrase(n), nm = senderName(n), ic = kindIcon(n), muted = AL.mutedNow(X.prefs(), n.from, Date.now());
  const lead = ic ? `<span class="k6-ic" aria-hidden="true">${icon(ic, 22)}</span>` : face(n.from, 40, nm);
  const quote = (n.kind === 'shoutout' || n.kind === 'nudge') && n.text ? `<small class="k6-quote">“${esc(String(n.text).slice(0, 90))}”</small>` : '';
  return `<div class="k6-alrow${unread ? ' is-unread' : ''}${muted ? ' is-muted' : ''}"><button type="button" class="k6-alopen" data-act="notifopen" data-id="${esc(n.id)}">${lead}
    <span class="k-row-main"><span class="k6-altext">${unread ? '<span class="k6-sr">Unread. </span>' : ''}<b>${esc(nm)}</b> ${esc(p)}</span>${quote}<small>${esc(when(n.at))}${muted ? ' · muted' : ''}</small></span>${unread ? '<span class="k6-udot" aria-hidden="true"></span>' : ''}</button>
    <button type="button" class="k-iconbtn" ${act('almore', {id: n.id})} aria-label="More for this alert from ${esc(nm)}" aria-haspopup="dialog">${icon('more', 24)}</button></div>`;
}
// v4.2.2 (U2): the Inbox has a Back button to the tab you opened it from.
const TABS = { home: 'Kin', people: 'Club', track: 'Track', chats: 'Chats', me: 'Profile' };
function backBtn() { const t = TABS[A().view.alertsFrom] ? A().view.alertsFrom : 'home'; return `<button type="button" class="kcr-backlink kf-inboxback" data-act="tab" data-tab="${t}" aria-label="Back to ${TABS[t]}">${icon('back', 18)}<span>${TABS[t]}</span></button>`; }
export function alertsPage() {
  const so = SO(), seen = S().notifSeenAt || 0, list = X.notifs().filter(n => n.kind !== 'club_kcask'), sec = AL.sections(list, {seenAt: seen, blocked: S().blocked || []}), needs = needsYou(), newp = NP.inboxHTML();
  const info = A().pushInfo(), nothing = !newp && !needs.length && !sec.forYou.length && !sec.updates.length;
  // v2 reskin (C5, spec 25): Inbox, Large Title with a Mark all read link. Same actions (almarkall, alsettings).
  // v5.0 Monochrome (Figma 4.3): back, Inbox centred, Mark read; chips All / Requests · N / Mentions; Requests, Today, Earlier.
  const t = TABS[A().view.alertsFrom] ? A().view.alertsFrom : 'home', fl = ps.alf || 'all';
  const head = `<header class="kf-tabhead kf-profhead kf-inboxhead" data-page="profile"><button type="button" class="kf-iconbtn kf-press" data-act="tab" data-tab="${t}" aria-label="Back to ${TABS[t]}">${icon('back', 24)}</button><h1 class="kf-profhandle" tabindex="-1">Inbox</h1><button type="button" class="kf-link kf-markread" ${act('almarkall')}>Mark read</button></header>
    <div class="k-chips kch-chips kf-inboxchips" role="group" aria-label="Show">${[['all', 'All'], ['req', 'Requests' + (needs.length ? ' · ' + needs.length : '')], ['men', 'Mentions']].map(c => `<button type="button" class="k-chip kf-press" ${act('alfilter', { v: c[0] })} aria-pressed="${fl === c[0]}">${esc(c[1])}</button>`).join('')}</div>`;
  let body = offlineNote();
  if (info.state === 'off' && !ls.get('kinn-alpush-dismiss')) body += banner('', 'bell', 'Phone notifications are off. Turn them on to hear about messages and plans.', `<button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="push">Turn on</button>${small('Not now', 'alpushno')}`);
  else if (info.state === 'install' && !ls.get('kinn-alpush-dismiss')) body += banner('', 'bell', 'On iPhone, add KinnFit to your Home Screen to get phone notifications.', `<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="sheet" data-sheet="install">Show me</button>${small('Not now', 'alpushno')}`);
  try { body += A().bdayCard() || ''; } catch (e) { /* optional */ }
  // v2 grouped Inbox (D6, spec 25/25b/44): Requests (pinned, actionable), For you, Updates. Unread rows keep the dot and get a tint.
  const sect = (label, n, inner) => `<h2 class="k-group-title kf-inboxsec">${esc(label)}${n ? ` <span class="kf-inboxsec-n">${n}</span>` : ''}</h2>${inner}`;
  const readErr = !!so.notifsErr; // D-15: the list could not be read: say so, never "all caught up"
  if (readErr) body += retryBanner('Couldn’t load your alerts.', small('Try again', 'alretry'));
  if (needs.length && fl !== 'men') body += sect('Requests', 0, `<div class="kcr-list">${needs.join('')}</div>`);
  if (fl === 'all') body += newp;
  if (fl !== 'req') {
    const all = (fl === 'men' ? sec.forYou : sec.forYou.concat(sec.updates)).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    const tday = all.filter(n => isToday(n.at)), older = all.filter(n => !isToday(n.at));
    if (tday.length) body += sect('Today', 0, `<div class="kcr-list k6-allist">${tday.map(n => row(n, seen)).join('')}</div>`);
    if (older.length) body += sect('Earlier', 0, `<div class="kcr-list k6-allist">${older.map(n => row(n, seen)).join('')}</div>`);
    if (fl === 'men' && !all.length) body += '<p class="k-help" role="status">No mentions or comments yet.</p>';
  } else if (!needs.length && !readErr) body += '<p class="k-help" role="status">No requests waiting.</p>';
  if (!nothing && list.length >= 60) body += `<div class="k4-stack">${ghost('Show older alerts', 'almoreold')}</div>`;
  if (nothing && readErr) { /* the banner above is the whole message */ }
  else if (nothing) body += !so.friends.length ? empty('bell', 'Alerts show up here', 'When friends react, comment or invite you, you will see it here.', `<div class="k4-stack">${btn('Find friends', 'alfind', {icon: 'search'})}</div>`)
    : `<div class="kf-empty kf-caughtup" role="status">${K2.kfKinni({ pose: 'celebrate', icon: 'check', size: 120, alt: '' })}<h2 class="t-title2">You’re all caught up</h2><p class="t-callout">No requests or new activity. We’ll let you know when your crew moves.</p><div class="k4-stack">${ghost('Notification settings', 'alsettings')}</div></div>`;
  else if (!sec.unread && !needs.length && !readErr) body = body.replace('<h2 class="k-group-title kf-inboxsec">', `<p class="k-help k6-caught" role="status">${icon('check', 14)} You’re all caught up.</p><h2 class="k-group-title kf-inboxsec">`);
  return head + `<div class="k4-body">${body}</div>`;
}
REG.clicks.alfilter = b => { ps.alf = b.dataset.v; A().render(); };
REG.clicks.alfind = () => { A().view.tab = 'friends'; A().render(); window.scrollTo(0, 0); };
REG.clicks.alpushno = () => { ls.set('kinn-alpush-dismiss', '1'); A().render(); };
REG.clicks.alretry = () => { A().retryNotifs(); toast('Trying again…'); };
REG.clicks.almoreold = () => A().moreNotifs();
REG.clicks.alsettings = () => openSettings();
// v5.0.1: Settings > Notifications opens this page straight away; Back returns to Settings.
REG.clicks.alsetfromset = () => { openSettings(); const t = st.stack[st.stack.length - 1]; if (t && t.p === 'alset') t.fromSet = 1; };
REG.leaves.alset = t => { if (t && t.fromSet) setTimeout(() => { const v = A().view; v.sheet = {type: 'settings4', sec: 'home', st: {}, stack: []}; try { A().renderLayer(); } catch (e) { /* none */ } }, 0); };
REG.clicks.almarkall = async () => { const ok = await X.markAllRead(); A().render(); const n = needsYou().length; /* SP-F6, SP-F8 */ toast(!ok ? 'Couldn’t mark them read. Try again.' : n ? 'Marked read. ' + n + (n === 1 ? ' request still needs' : ' requests still need') + ' your answer.' : 'All caught up.'); };
// Called when an alert row is tapped (app.js notifopen): mark it read, then open the right place for the new kinds. Returns true when handled here.
export function openNotice(n) {
  if (n.rd !== true && AL.isUnread(n, S().notifSeenAt || 0)) X.markRead(n, true);
  const k = String(n.kind || ''), ref = String(n.ref || '');
  if (k.startsWith('chal_')) { if (!ref.startsWith('chal:')) return false; REG.clicks.chlist(); return true; }
  if (k.startsWith('club_kc') && ref.startsWith('kclub:')) { A().openKClub(ref.slice(6)); return true; } // v6.1.0
  if (k.startsWith('club_')) { const id = ref.startsWith('hud:') ? ref.slice(4) : ''; if (id) A().openClub(id); else toast('That event isn’t available any more.'); return true; }
  if (k === 'kcinvite') { const id = ref.startsWith('kclub:') ? ref.slice(6) : ''; if (id) A().openKClub(id); else toast('That club isn’t available any more.'); return true; }
  if (k === 'partner_end') { A().view.tab = 'couple'; A().render(); return true; }
  if (k === 'group_invite') { REG.clicks.algroups(); return true; }
  if (k.startsWith('report')) { const rid = ref.startsWith('rep:') ? ref.slice(4) : ''; if (rid && REG.clicks.myrep) REG.clicks.myrep({dataset: {id: rid}}); else toast('That report is no longer available.'); return true; } // v6.2.0 (BUG-078): never a tap that does nothing // v4.0.0-alpha.8: open the report's status page
  return false;
}

// ---------------- one alert's actions (F11-02) ----------------
// Opened from the Alerts tab (no page open yet), so this is a page, not a sheet.
REG.clicks.almore = b => push({p: 'almore', id: b.dataset.id});
REG.views.almore = s => {
  const n = (SO().notifs || []).find(x => x.id === s.id); if (!n) return page('This alert', '<div class="k4-body"></div>');
  const nm = senderName(n), g = AL.groupOf(n.kind), unread = AL.isUnread(n, S().notifSeenAt || 0), person = n.from && n.from !== me() && !String(n.kind).startsWith('report'), muted = AL.mutedNow(X.prefs(), n.from, Date.now());
  const r = (ic, label, k, d, cls) => `<button type="button" class="k-row is-link ${cls || ''}" ${act(k, Object.assign({id: n.id}, d))}>${icon(ic, 22)}<span class="k-row-main">${esc(label)}</span></button>`;
  return page('This alert', `<div class="k4-body"><div class="k-list">
    ${r(unread ? 'check' : 'eye', unread ? 'Mark as read' : 'Mark as unread', 'almark')}${r('trash', 'Delete', 'aldel')}
    ${r('bell', 'Turn off ' + AL.groupLabel(g).toLowerCase() + ' notifications', 'algroup', {g})}
    ${person ? (muted ? r('bell', 'Unmute ' + first(nm), 'alunmute', {uid: n.from}) : r('ban', 'Mute ' + first(nm) + ' for 24 hours', 'almute', {uid: n.from, h: 24}) + r('ban', 'Mute ' + first(nm) + ' always', 'almute', {uid: n.from, h: 0})) : ''}
    ${person ? r('flag', 'Report', 'alreport', {uid: n.from}) : ''}</div>
    <p class="k-help">Turning a type off stops phone notifications for it. The alerts still show here.</p></div>`);
};
const itemOf = id => (SO().notifs || []).find(x => x.id === id);
REG.clicks.almark = b => { const n = itemOf(b.dataset.id); if (!n) return; X.markRead(n, !AL.isUnread(n, S().notifSeenAt || 0)); pop(); A().render(); };
REG.clicks.aldel = b => { const n = itemOf(b.dataset.id); if (!n) return; pop(); X.hideWithUndo(n); };
REG.clicks.algroup = b => { X.setGroupOff(b.dataset.g, true); pop(); toast(AL.groupLabel(b.dataset.g) + ' notifications are off. You can turn them back on in settings.'); A().render(); };
REG.clicks.almute = b => { X.mutePerson(b.dataset.uid, +b.dataset.h); pop(); toast(+b.dataset.h ? 'Muted for 24 hours.' : 'Muted. You can unmute in notification settings.'); A().render(); };
REG.clicks.alunmute = b => { X.unmutePerson(b.dataset.uid); pop(); A().render(); toast('Unmuted.'); };
REG.clicks.alreport = b => { const n = itemOf(b.dataset.id); if (!n) return; openReport({title: 'Report this alert', chat: '', msg: '', about: n.from, text: senderName(n) + ' ' + AL.phrase(n)}); };

// ---------------- notification settings (F11-03) ----------------
export function openSettings() {
  const v = A().view; if (v.sheet) { v.sheet = null; try { A().renderLayer(); } catch (e) { /* none */ } }
  push({p: 'alset'});
}
function pauseText(p) {
  if (!(p.pause > Date.now())) return '';
  const d = new Date(p.pause); return 'Paused until ' + d.toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit'}) + (d.toDateString() === new Date().toDateString() ? '' : ' tomorrow') + '.';
}
const INFO = {on: ['On for this phone', 'check'], off: ['Off for this phone', 'bell'], blocked: ['Blocked in your phone or browser settings. Allow notifications for KinnFit there, then come back.', 'alert'], install: ['On iPhone, add KinnFit to your Home Screen (Share, then Add to Home Screen), open it from the icon, then turn notifications on.', 'info'], unsupported: ['This browser can’t show notifications. Try Chrome on Android, or Safari on iPhone after adding KinnFit to the Home Screen.', 'info'], none: ['Phone notifications are not set up on this version.', 'info']};
REG.views.alset = () => {
  const p = X.prefs(), info = A().pushInfo(), dev = INFO[info.state] || INFO.none, muted = Object.keys(p.mutedP).filter(u => AL.mutedNow(p, u, Date.now()));
  const device = `<div class="k-card k6-device">${icon(dev[1], 22)}<span class="k-row-main"><b>Phone notifications</b><small>${esc(dev[0])}</small></span>${info.state === 'on' ? `<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="push">Turn off</button>` : info.state === 'off' ? `<button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="push">Turn on</button>` : ''}</div>`;
  const pz = pauseText(p), remN = p.remN;
  const body = `${device}
    <h3 class="k-group-title">Pause all</h3>
    ${pz ? banner('warn', 'pause', esc(pz), small('Resume now', 'alpause', {d: {m: 'off'}})) : ''}
    <div class="k-chips" role="group" aria-label="Pause all phone notifications">${chip('1 hour', 'alpause', false, {m: '1h'})}${chip('Until tomorrow', 'alpause', false, {m: 'tomorrow'})}</div>
    <h3 class="k-group-title">Phone notifications by type</h3>
    <div class="k-list">${AL.GROUPS.map(g => swRow(!p.off.includes(g.id), 'algrp', g.label, g.help, {g: g.id})).join('')}</div>
    <h3 class="k-group-title">Reminders each day</h3>
    <div class="k-chips" role="group" aria-label="Reminders each day">${[0, 1, 2].map(n => chip(n === 0 ? 'None' : n === 1 ? 'One' : 'Two', 'alremn', remN === n, {n})).join('')}</div>
    ${remN ? `<div class="k4-inline k6-times">${remN === 2 ? `<div class="k-field"><label class="k-label" for="alrt0">First reminder</label><input class="k-input" id="alrt0" type="time" value="${esc(p.remT[0])}" data-kcin="alrt0"></div>` : ''}<div class="k-field"><label class="k-label" for="alrt1">${remN === 2 ? 'Second reminder' : 'Reminder time'}</label><input class="k-input" id="alrt1" type="time" value="${esc(p.remT[1])}" data-kcin="alrt1"></div></div>
      <p class="k-help">A reminder only shows if you haven’t logged yet, and never in quiet hours. These show on Home when KinnFit is open.${p.off.includes('rem') ? ' Reminders are switched off above.' : ''}</p>` : '<p class="k-help">No reminders.</p>'}
    <h3 class="k-group-title">Quiet hours</h3>
    <div class="k-list">${swRow(p.quiet.on, 'alquiet', 'Quiet hours', 'No phone notifications or reminders in this window')}</div>
    ${p.quiet.on ? `<div class="k4-inline k6-times"><div class="k-field"><label class="k-label" for="alqf">From</label><input class="k-input" id="alqf" type="time" value="${esc(p.quiet.from)}" data-kcin="alqf"></div><div class="k-field"><label class="k-label" for="alqt">To</label><input class="k-input" id="alqt" type="time" value="${esc(p.quiet.to)}" data-kcin="alqt"></div></div>
      <p class="k-help" role="status">Quiet hours: ${esc(fmtTime(p.quiet.from))} to ${esc(fmtTime(p.quiet.to))}. We don’t send phone notifications then. You’ll still see them in Alerts.</p>` : '<p class="k-help">Phone notifications can arrive at any hour.</p>'}
    <h3 class="k-group-title">Muted people</h3>
    ${muted.length ? `<div class="k-list">${muted.map(u => `<div class="k-row k-row--static">${face(u, 36, A().personName(u))}<span class="k-row-main">${esc(A().personName(u))}<small>${p.mutedP[u] === 0 ? 'Muted always' : 'Muted until ' + esc(new Date(p.mutedP[u]).toLocaleString('en-IN', {hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short'}))}</small></span>${small('Unmute', 'alunmute2', {d: {uid: u}})}</div>`).join('')}</div>` : '<p class="k-help">Nobody. Mute someone from the ⋯ menu on one of their alerts.</p>'}`;
  return page('Notification settings', `<div class="k4-body">${body}</div>`);
};
REG.clicks.algrp = b => { X.setGroupOff(b.dataset.g, !X.prefs().off.includes(b.dataset.g)); draw(); };
REG.clicks.alremn = b => { const p = X.prefs(); p.remN = +b.dataset.n; X.savePrefs(p); draw(); };
REG.clicks.alquiet = () => { const p = X.prefs(); p.quiet = Object.assign({}, p.quiet, {on: !p.quiet.on}); X.savePrefs(p); draw(); };
REG.clicks.alunmute2 = b => { X.unmutePerson(b.dataset.uid); draw(); };
REG.clicks.alpause = b => {
  const p = X.prefs(), m = b.dataset.m, d = new Date();
  if (m === 'off') p.pause = 0; else if (m === '1h') p.pause = Date.now() + 3600e3; else { d.setDate(d.getDate() + 1); d.setHours(7, 0, 0, 0); p.pause = d.getTime(); }
  X.savePrefs(p); draw(); toast(m === 'off' ? 'Notifications resumed.' : 'Paused. You’ll still see alerts here.');
};
const okTime = t => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t);
const setTime = (key, field) => (v, e) => { if (e && e.type !== 'change' || !okTime(v)) return; const p = X.prefs(); if (key === 'remT') { p.remT = p.remT.slice(); p.remT[field] = v; } else p.quiet = Object.assign({}, p.quiet, {[field]: v}); X.savePrefs(p); draw(); };
REG.inputs.alrt0 = setTime('remT', 0); REG.inputs.alrt1 = setTime('remT', 1); REG.inputs.alqf = setTime('quiet', 'from'); REG.inputs.alqt = setTime('quiet', 'to');
