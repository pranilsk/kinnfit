// KinnFit 4.0 P6 couples (F10): the couple card on You (LC-15), the request and incoming pages with per-category choices, the couple page, sharing settings.
// What is shared is built by couples.js and written by app.js into share/{uid} (the rules refuse a category that is off or paused).
import {icon} from './icons.js';
import {plural, esc, today, fmt, r1, addDays} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import * as CO from './couples.js';
import {REG, st, U, S, SO, online, push, pop, replace, draw, openSheet, closeSheet, closeAll, act, btn, ghost, small, ibtn, banner, empty, swRow, sw, navRow, page, sheet, face, nm, first, isFriend} from './p4x.js';
import {A, me, ps, toast, redraw, myCats, paused} from './p6x.js';

const partnerName = () => first(nm(SO().partner));
const pDoc = () => SO().partnerDoc || SO().partnerOut || SO().partnerReq;

// ---------------- the couple card on You ----------------
export function coupleCard() {
  const so = SO(), state = CO.linkState(so);
  if (state === 'linked') {
    const p = so.pubs[so.partner] || {name: 'Partner'}, n = first(p.name), moved = A().statusOf(p);
    return `<button type="button" class="k-card k6-couplecard" data-act="tab" data-tab="couple" aria-label="Open your couple page with ${esc(n)}">
      <span class="k6-pair">${face(U().uid, 40, A().myName())}<span class="k6-pair2">${face(so.partner, 40, p.name)}</span></span>
      <span class="k-row-main"><b>You and ${esc(n)}</b><small>${esc(moved.on ? n + ' moved today' : moved.checked ? n + ' checked in today' : n + ' hasn’t moved yet today')}</small></span>
      <span class="k-row-end">${icon('chevron', 20)}</span></button>`;
  }
  if (state === 'incoming') {
    const n = first(nm(so.partnerReq.from));
    return `<div class="k-card k6-couplecard is-ask">${icon('heart', 22)}<span class="k-row-main"><b>${esc(n)} wants to link as your partner</b><small>You choose what you share. Nothing is shared until you accept.</small></span>${small('Review', 'cpin')}</div>`;
  }
  if (state === 'pending') {
    const n = first(nm(otherOf(so.partnerOut)));
    return `<div class="k-card k6-couplecard">${icon('heart', 22)}<span class="k-row-main"><b>Waiting for ${esc(n)}</b><small>They need to accept. Nothing is shared yet.</small></span>${small('Cancel request', 'cpcancel')}</div>`;
  }
  if (!so.friends.length) return '';
  return `<button type="button" class="k-card k6-couplecard" ${act('cppick')}>${icon('heart', 22)}<span class="k-row-main"><b>Link with a partner</b><small>Share the logs you choose with one person you trust.</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`;
}
const otherOf = d => d.members.find(m => m !== U().uid);

// ---------------- ask (F10-01, F10-02) ----------------
export function openRequest(uid, swap) {
  const so = SO();
  if (so.partner) { toast('You’re already linked with a partner. Unlink first.'); return; }
  if (!isFriend(uid)) { toast('You can link only with a friend.'); return; }
  if (!online()) { toast('Needs internet.'); return; }
  ps.cp = {cats: CO.noCats(), busy: false, msg: ''};
  (swap ? replace : push)({p: 'cpask', uid});
}
// Opened from You (no page open yet), so this is a page, not a sheet.
REG.clicks.cppick = () => push({p: 'cppick'});
REG.views.cppick = () => {
  const rows = A().friendRows().filter(x => x.p && !(S().blocked || []).includes(x.id));
  return page('Who do you want to link with?', `<div class="k4-body">${rows.length ? `<div class="k-list">${rows.map(x => `<button type="button" class="k-row is-link" ${act('cpask', {uid: x.id})}>${face(x.id, 40, x.p.name)}<span class="k-row-main">${esc(x.p.name)}</span><span class="k-row-end">${icon('chevron', 20)}</span></button>`).join('')}</div>` : '<p class="k-help">Add a friend first. Partner sharing is only between friends.</p>'}<p class="k-help">Only link with someone you trust. You can stop any time.</p></div>`);
};
REG.clicks.cpask = b => openRequest(b.dataset.uid, true);
function catRows(cats, key) { return CO.CATS.map(c => swRow(cats[c.key], key, c.label, c.help, {k: c.key})).join(''); }
REG.views.cpask = t => {
  const so = SO(), n = first(nm(t.uid)), sent = so.partnerOut && so.partnerOut.members.includes(t.uid), none = !CO.onKeys(ps.cp.cats).length;
  const body = sent
    ? `<div class="k-card"><h2>Waiting for ${esc(n)}</h2><p class="k-help">They need to accept. You will see ${esc(n)}’s page here once they do.</p>${btn('Cancel request', 'cpcancel', {cls: 'k-btn--ghost'})}</div>`
    : `<div class="k-block k-block--lav k6-intro">${icon('heart', 28)}<h2>Share your logs with ${esc(n)}</h2><p>You pick what ${esc(n)} can see. ${esc(n)} picks what they share back. Either of you can stop at any time, and ${esc(n)} only sees a neutral notice.</p></div>
      <p class="k-help"><b>${esc(CO.NEVER)}</b></p>
      <h3 class="k-group-title">What will you share?</h3><div class="k-list">${catRows(ps.cp.cats, 'cpswitch')}</div>
      <p class="k-help" role="status" id="cp-prev">${esc(CO.previewText(n, ps.cp.cats))}</p>
      ${ps.cp.msg ? `<div class="k-error" role="alert">${icon('alert', 16)}<span>${esc(ps.cp.msg)}</span></div>` : ''}
      ${btn(ps.cp.busy ? 'Sending…' : 'Send request', 'cpsend', {dis: none || ps.cp.busy, d: {uid: t.uid}})}
      <p class="k-help">${icon('shield', 14)} Only link with someone you trust. You can stop any time.</p>`;
  return page('Partner sharing', `<div class="k4-body">${body}</div>`);
};
REG.clicks.cpswitch = b => { const k = b.dataset.k; ps.cp.cats = Object.assign({}, ps.cp.cats, {[k]: !ps.cp.cats[k]}); ps.cp.msg = ''; draw(); };
REG.clicks.cpsend = async b => {
  const uid = b.dataset.uid, cats = ps.cp.cats; if (ps.cp.busy || !CO.onKeys(cats).length) return;
  ps.cp.busy = true; ps.cp.msg = ''; draw();
  try { S().shareCats = cats; A().saveUser({shareCats: cats, sharePaused: false}); S().sharePaused = false; await A().requestPartner(uid, cats); ps.cp.busy = false; closeAll(); A().render(); }
  catch (e) { ps.cp.busy = false; ps.cp.msg = 'Couldn’t send the request. Try again.'; draw(); }
};
REG.clicks.cpcancel = async () => {
  const d = SO().partnerOut; if (!d) return;
  try { await A().fb.del('partners/' + d.id); SO().partnerOut = null; closeAll(); A().render(); toast('Request cancelled.'); } catch (e) { toast('Couldn’t cancel. Try again.'); }
};

// ---------------- incoming (F10-03) ----------------
REG.clicks.cpin = () => { const r = SO().partnerReq; if (!r) { toast('That request was already answered.'); return; } ps.cp = {cats: CO.noCats(), busy: false, msg: ''}; push({p: 'cpin'}); };
REG.views.cpin = () => {
  const r = SO().partnerReq; if (!r) return page('Partner request', `<div class="k4-body">${empty('heart', 'Already answered', 'That request is no longer waiting.', btn('Done', 'back'))}</div>`);
  const n = first(nm(r.from)), theirs = CO.normCats(r.fcats), linked = SO().partner;
  const body = linked ? empty('heart', 'Unlink your current partner first', 'You can be linked with one partner at a time.', btn('Done', 'back'))
    : `<div class="k-card k4-person">${face(r.from, 56, nm(r.from))}<h2>${esc(nm(r.from))}</h2><p class="k-help">wants to link as your partner</p></div>
      <div class="k-banner">${icon('info', 20)}<span class="k-banner-main"><span><b>${esc(CO.youShareText(n, theirs))}</b></span></span></div>
      <h3 class="k-group-title">What will you share back?</h3><div class="k-list">${catRows(ps.cp.cats, 'cpswitch')}</div>
      <p class="k-help" role="status">${esc(CO.onKeys(ps.cp.cats).length ? CO.previewText(n, ps.cp.cats) : n + ' will see nothing of yours. You can still see what ' + n + ' shares.')}</p>
      <p class="k-help">${esc(CO.NEVER)} You can change or stop this any time. ${esc(n)} will only see a neutral notice.</p>
      ${ps.cp.msg ? `<div class="k-error" role="alert">${icon('alert', 16)}<span>${esc(ps.cp.msg)}</span></div>` : ''}
      <div class="k4-stack">${btn(ps.cp.busy ? 'Linking…' : 'Accept', 'cpaccept', {dis: ps.cp.busy})}${ghost('Decline', 'cpdecline')}${ghost('Block ' + n, 'block', {d: {uid: r.from}})}</div>`;
  return page('Partner request', `<div class="k4-body">${body}</div>`);
};
REG.clicks.cpaccept = async () => {
  const r = SO().partnerReq; if (!r || ps.cp.busy) return; if (!online()) { ps.cp.msg = 'Needs internet.'; draw(); return; }
  ps.cp.busy = true; ps.cp.msg = ''; draw();
  S().shareCats = ps.cp.cats; S().sharePaused = false; A().saveUser({shareCats: ps.cp.cats, sharePaused: false});
  const ok = await A().acceptPartner(r);
  ps.cp.busy = false; if (ok === false) { ps.cp.msg = 'Couldn’t accept. Try again.'; draw(); return; }
  closeAll(); A().view.tab = 'me'; A().view.trackSeg = 'profile'; A().render();
};
REG.clicks.cpdecline = async () => {
  const d = SO().partnerReq; if (!d) return;
  try { await A().fb.del('partners/' + d.id); SO().partnerReq = null; closeAll(); A().render(); toast('Request declined.'); } catch (e) { toast('Couldn’t decline. Try again.'); }
};

// ---------------- the couple page (F10-04) ----------------
const ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 48 * 60 ? Math.floor(m / 60) + ' h ago' : plural(Math.floor(m / 1440), 'day') + ' ago'; }; // D-41: days after 48 h, never "72 h ago"
export function couplePage() {
  const so = SO(), back = `<div class="top"><button type="button" class="k-iconbtn" data-act="tab" data-tab="me" aria-label="Back to You">${icon('back', 24)}</button>`;
  if (!so.partner) {
    const ended = (so.notifs || []).filter(x => x.kind === 'partner_end' && Date.now() - (x.at || 0) < 30 * 864e5).sort((a, b) => b.at - a.at)[0];
    return back + `<h1 class="ptitle">Partner</h1></div><div class="k4-body">${empty('heart', ended ? first(ended.fromName || nm(ended.from)) + ' ended partner sharing.' : 'You’re not linked', ended ? 'Nothing is shared any more. You can link again whenever you both want to.' : 'Open a friend and choose “Ask to be partners”, or pick someone below.', btn('Choose a friend', 'cppick'))}</div>`;
  }
  const n = partnerName(), P = so.partnerData;
  const head = back + `<h1 class="ptitle">You and ${esc(n)}</h1><span class="k-topbtns">${ibtn('settings', 'Sharing settings', 'cpset')}</span></div>`;
  if (!P) return head + (so.partnerErr ? `<div class="k4-body">${banner('error', 'alert', `Couldn’t load ${esc(n)}’s logs. Try again.`, small('Try again', 'cpretry'))}</div>` : `<div class="k4-body"><div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div></div>`);
  const sm = A().coupleSummaries(), mine = myCats(), theirs = P.cats, tPaused = P.paused, myPaused = paused();
  const shows = (cats, pz, k) => !pz && cats[k] === true;
  const val = {
    food: x => `<b class="num">${fmt(x.kcal)}</b><small>${x.T ? 'of ' + fmt(x.T.kLo) + ' to ' + fmt(x.T.kHi) + ' kcal' : 'kcal'}</small>`,
    water: x => `<b class="num">${esc(x.water)}/8</b><small>glasses</small>`,
    sleep: x => `<b class="num">${x.sleep != null ? esc(x.sleep) + ' h' : '–'}</b><small>last night</small>`,
    workouts: x => `<b class="num">${x.sets ? x.sets + (x.sets === 1 ? ' set' : ' sets') : '–'}</b><small>gym today</small>`,
    acts: x => `<b class="num">${fmt(x.mins)} min</b><small>active this week</small>`,
    weight: x => `<b class="num">${x.w7 ? r1(x.w7) + ' kg' : '–'}</b><small>7-day average</small>`
  };
  const rows = CO.CATS.filter(c => shows(mine, myPaused, c.key) || shows(theirs, tPaused, c.key)).map(c => {
    const cell = (cats, pz, x) => shows(cats, pz, c.key) ? val[c.key](x) : '<span class="k-tag">Not shared</span>';
    return `<div class="k6-crow" role="row"><span class="k6-clabel" role="rowheader">${esc(c.label)}</span><span class="k6-ccell" role="cell"><small class="k6-who">You</small>${cell(mine, myPaused, sm.me)}</span><span class="k6-ccell" role="cell"><small class="k6-who">${esc(n)}</small>${cell(theirs, tPaused, sm.them)}</span></div>`;
  }).join('');
  const t = today(), myLog = new Set(), keys = Array.from({length: 30}, (_, i) => addDays(t, -i)); keys.forEach(k => { if (A().activeOn(k)) myLog.add(k); });
  const cs = CO.coupleStreak(myLog, P.logged, t, true), streak = cs.n, more = !!cs.from && cs.from <= addDays(t, -27), week = CO.bothDays(myLog, P.logged, t, 7), both = week.filter(d => d.a && d.b).length;
  const dow = k => 'SMTWTFS'[new Date(k + 'T00:00').getDay()];
  const none = !rows;
  return head + `<div class="k4-body">${!online() ? banner('warn', 'wifi-off', 'You’re offline. This is the last view loaded' + (P.at ? ', ' + ago(P.at) : '') + '.') : ''}
    ${tPaused ? banner('', 'pause', `${esc(n)} paused sharing. You will see their logs again when they turn it back on.`) : ''}
    ${none ? empty('heart', 'Nothing is shared yet', `Choose what you share, and ask ${n} to do the same.`, btn('Sharing settings', 'cpset')) : `<section class="k-card" role="table" aria-label="Today, you and ${esc(n)}">${rows}</section>`}
    <section class="k-card"><h2 class="k6-h2">Days you both logged</h2>
      <p class="k6-streak-num"><b class="num">${streak}</b> ${streak === 1 ? 'day' : 'days'} together${more ? ' or more' : ''}</p>
      <div class="k6-week" role="img" aria-label="${both} of the last 7 days you both logged">${week.map(d => `<span class="k6-wd"><i class="${d.a && d.b ? 'is-both' : d.a || d.b ? 'is-one' : ''}"></i><small>${dow(d.k)}</small></span>`).join('')}</div>
      <p class="k-help">${both} of the last 7 days you both logged something${CO.pausedOrEmpty(P.doc) ? '. Days only count for what is shared.' : '.'} It keeps going unless 3 days in a row pass without you both logging.</p></section>
    <div class="k4-stack"><button type="button" class="k-btn k-btn--primary" data-act="shout" data-uid="${esc(so.partner)}">Cheer ${esc(n)}</button>${ghost('Message ' + n, 'dm', {d: {uid: so.partner}})}</div>
    <p class="k-help" role="status">${P.at ? 'Updated ' + ago(P.at) : ''}</p>`;
}
REG.clicks.cpretry = () => { A().loadPartner(true); };

// ---------------- sharing settings (F10-05) ----------------
REG.clicks.cpset = () => { if (!SO().partner) return; push({p: 'cpset'}); };
REG.views.cpset = () => {
  const so = SO(), n = partnerName(), P = so.partnerData, mine = myCats(), pz = paused(), their = P ? CO.onKeys(P.cats).map(CO.catLabel) : [];
  const body = `<h3 class="k-group-title">What you share with ${esc(n)}</h3>
    ${pz ? banner('warn', 'pause', 'Your sharing is paused. Nothing you log is visible to ' + esc(n) + '.') : ''}
    <div class="k-list">${CO.CATS.map(c => swRow(mine[c.key], 'cpcat', c.label, c.help, {k: c.key})).join('')}</div>
    <p class="k-help" role="status">${esc(pz ? 'Paused.' : CO.previewText(n, mine))} ${esc(CO.NEVER)}</p>
    <h3 class="k-group-title">What ${esc(n)} shares with you</h3>
    <div class="k-card">${P && P.paused ? `<p>${esc(n)} has paused sharing.</p>` : their.length ? `<div class="k-chips">${their.map(l => `<span class="k-tag k-tag--sky">${esc(l)}</span>`).join('')}</div>` : `<p>${esc(n)} isn’t sharing anything yet.</p>`}<p class="k-help">Only ${esc(n)} can change this.</p></div>
    <div class="k4-stack">${ghost(pz ? 'Resume sharing' : 'Pause my sharing', 'cppause', {icon: pz ? 'play' : 'pause'})}${btn('Unlink partner', 'cpunlink', {cls: 'k-btn--danger'})}</div>`;
  return page('Sharing settings', `<div class="k4-body">${body}</div>`);
};
REG.clicks.cpcat = async b => {
  const k = b.dataset.k, next = Object.assign({}, myCats(), {[k]: !myCats()[k]}), before = myCats();
  S().shareCats = next; A().saveUser({shareCats: next}); draw();
  await A().shareApply(CO.purgeKeys(before, next, false), CO.onKeys(next).some(x => !before[x]));
  toast(next[k] ? CO.catLabel(k) + ' is now shared.' : CO.catLabel(k) + ' is no longer shared, and it was cleared from what ' + partnerName() + ' could see.');
};
REG.clicks.cppause = async () => {
  const was = paused(), before = myCats();
  S().sharePaused = !was; A().saveUser({sharePaused: !was}); draw();
  const ok = await A().shareApply(!was ? CO.purgeKeys(before, before, true) : [], was);
  if (ok !== false) toast(was ? 'Sharing resumed.' : 'Sharing paused. What you shared was cleared.'); // QA swarm D-02: on a failure shareApply already said it will try again
};
REG.clicks.cpunlink = async () => {
  const n = partnerName(), ok = await confirmDialog({title: `Stop partner sharing with ${n}?`, body: `You’ll both stop seeing each other’s logs. ${n} will see that sharing ended. You stay friends.`, confirmLabel: 'Stop sharing', cancelLabel: 'Keep sharing', danger: true});
  if (!ok) return;
  const d = SO().partnerDoc, other = SO().partner; if (!d) return;
  try {
    await A().fb.del('partners/' + d.id); const cleared = await A().clearShare(me()); SO().partnerData = null; SO().partner = null; SO().partnerDoc = null;
    S().shareCats = CO.noCats(); S().sharePaused = false; A().saveUser({shareCats: S().shareCats, sharePaused: false});
    A().sendNotif(other, 'pend_' + me(), {kind: 'partner_end', text: ''});
    closeAll(); A().view.tab = 'me'; A().view.trackSeg = 'profile'; A().render(); toast('Partner sharing ended. ' + n + ' will see a neutral notice.' + (cleared === false ? ' Some shared logs couldn’t be removed yet. Email us if this keeps happening.' : '')); // QA swarm D-02: say so when the copy is not gone
  } catch (e) { toast('Couldn’t unlink. Check your connection and try again.'); }
};
// Called by app.js loadPartner with the partner's share document and recent days.
export function partnerExtras(u, rows) {
  return {cats: CO.normCats(u && u.cats), paused: !!(u && u.paused), doc: u || null, logged: new Set(rows.filter(CO.dayHasContent).map(r => r.id)), at: Date.now()};
}
