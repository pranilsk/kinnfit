// KinnFit Communities, screens (v4.6.0, docs/adr/0007-communities.md): the community feed, writing a post, the community's
// settings (who can post and chat, photos, links, slow mode, house rules), and the Communities row in Kin > Discover.
// The community page, joining, members and chat are in p8.js; pure logic is in kclub.js. Reading a feed costs 20 reads.
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {pic} from './core/photo.js';
import {sayHTML} from './feed.js';
import {confirmDialog} from './core/dialog.js';
import * as K from './clubs.js';
import * as KC from './kclub.js';
import {i3d} from './art.js';
import * as CV from './cover.js'; // v5.0.2 (owner): cover photos
import {REG, X as PX, S, act, btn, ghost, small, ibtn, banner, navRow, page, sheet, swRow, chip, push, pop, popIf, draw, top, openSheet, closeSheet, openReport,
  face, first, blocked, online, lsJson} from './p4x.js';
import {cs, A, me, toast} from './p5x.js';
import * as PX5 from './p5x.js';
import {ks, loadNear, nearClubs} from './p8.js';

const fb = () => A().fb, P = id => 'clubs/' + id;
export const flagged = () => new Set(lsJson('kinn-flagged-' + me(), []));
export const roleOf = c => (!c ? '' : c.by === me() ? 'owner' : ((ks.my[c.id] || {}).mem || {}).role || '');
const memOf = c => (ks.my[c.id] || {}).mem || null;
// v6.3.0 (W7): a removed admin's old messages and posts no longer say Admin. Only senders whose saved role is admin or
// mentor are checked, one member read each per community, once per app session.
const roleNow = {}, roleAsk = new Set();
export function curRole(cid, uid) {
  const l = ks.mems[cid]; if (l) { const m = l.find(x => x.id === uid); return m ? (m.role || 'member') : ''; }
  return (roleNow[cid] || {})[uid];
}
export function tagRole(c, from, stamped) {
  const cur = curRole(c.id, from);
  if (cur === undefined && (stamped === 'admin' || stamped === 'mentor') && from !== c.by && !roleAsk.has(c.id + '/' + from)) {
    roleAsk.add(c.id + '/' + from);
    fb().get(`${P(c.id)}/members/${from}`).then(m => { (roleNow[c.id] = roleNow[c.id] || {})[from] = m && !KC.staleMember(m, c) ? (m.role || 'member') : ''; PX5.redraw(); }).catch(() => {}); // the app and any open page; a bare draw() closed open sheets
  }
  return KC.shownRole(stamped, from, c, cur);
}
const when = v => { const t = KC.ms_(v) || Date.now(); try { return PX.A.timeLabel(t); } catch (e) { return ''; } };

// ---------------- the feed ----------------
export async function loadPosts(id, older) {
  const f = ks.posts[id] || (ks.posts[id] = { list: [], more: false, loading: false, err: false, loaded: false });
  if (f.loading || !online()) return;
  f.loading = true; f.err = false;
  try {
    const last = older && f.list[f.list.length - 1], o = { orderBy: ['at', 'desc'], limit: KC.FEED_PAGE };
    if (last) o.where = [['at', '<', new Date(KC.ms_(last.at))]];
    const rows = await fb().list(P(id) + '/posts', o);
    f.list = last ? f.list.concat(rows) : rows; f.more = rows.length === KC.FEED_PAGE; f.loaded = true;
    const pin = (ks.byId[id] || {}).pin;
    if (pin && !f.list.some(p => p.id === pin) && (!f.pin || f.pin.id !== pin)) { const d = await fb().get(`${P(id)}/posts/${pin}`).catch(() => null); f.pin = d ? Object.assign(d, { id: pin }) : null; }
  } catch (e) { console.warn('community posts', e); f.err = true; }
  f.loading = false; const t = top(); if (t && t.p === 'kclub' && t.id === id) draw();
}
const find = (id, pid) => { const f = ks.posts[id]; return f ? f.list.find(p => p.id === pid) || (f.pin && f.pin.id === pid ? f.pin : null) : null; };
export const roleTag = r => KC.roleLabel(r) ? `<span class="k-tag kc-role kc-role--${esc(r)}">${esc(KC.roleLabel(r))}</span>` : '';
export function postHTML(c, p, o = {}) {
  const mine = p.from === me(), k = KC.postKind(p.kind), up = p.up || [], did = up.includes(me());
  const say = !p.photo && p.text && p.kind !== 'news' && String(p.text).length <= 140; // The Lap: words alone stand on the writer's colour
  const kind = p.kind === 'post' ? '' : `<span class="k-tag kc-kind kf-tint--${{ win: 'butter', plan: 'sky', news: 'lavender' }[p.kind] || 'gray'}">${icon(k[2], 14)}${esc(k[1])}</span>`;
  return `<article class="k-card k-post kc-post${p.kind === 'news' ? ' is-news' : ''}" data-key="kp:${esc(p.id)}${o.pin ? ':pin' : ''}" aria-label="${esc(mine ? 'Your' : p.name + '’s')} post">
    <header class="k-posthead">${mine ? face(p.from, 40, p.name) : `<button type="button" class="k-facebtn" ${act('kcpmore', { id: c.id, uid: p.from, n: p.name })} aria-label="Options for ${esc(p.name)}">${face(p.from, 40, p.name)}</button>`}
      <span class="k-postwho"><b>${esc(mine ? 'You' : p.name)} ${roleTag(tagRole(c, p.from, p.role))}</b><span class="k-postmeta">${o.pin ? icon('pin', 12) + ' Pinned · ' : ''}${esc(when(p.at))}</span></span>
      ${ibtn('more', 'More options for this post', 'kcpostmore', { id: c.id, pid: p.id })}</header>
    ${p.hide === true ? banner('warn', 'flag', 'Hidden after 3 reports while KinnFit reviews it.' + (mine ? ' Only you and the admins can see it.' : '')) : ''}
    ${p.photo ? `<img class="k-postphoto" src="${pic(p.photo)}" alt="Photo shared by ${esc(p.name)}" loading="lazy" decoding="async" width="600" height="600" draggable="false">` : ''}
    ${kind}${say ? sayHTML(p.from, p.name, mine ? p.text : A().maskBad(p.text)) : p.text ? `<p class="k-posttext kc-text">${esc(mine ? p.text : A().maskBad(p.text))}</p>` : ''}
    <div class="k-postfoot"><button type="button" class="k-react" ${act('kcclap', { id: c.id, pid: p.id })} aria-pressed="${did}" aria-label="${did ? 'Take back your cheer' : 'Cheer'}${up.length ? ', ' + up.length : ''}"${online() && p.hide !== true ? '' : ' disabled'}>${icon('cheer', 18)}${up.length ? `<b>${up.length}</b>` : ''}</button></div></article>`;
}
export function feedHTML(c) {
  const f = ks.posts[c.id]; if (!f) { loadPosts(c.id); return '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>'; }
  const role = roleOf(c), s = KC.settingsOf(c), can = KC.may(s.post, role);
  const o = { me: me(), mod: KC.isMod(role), blocked: blocked(), flagged: flagged(), cid: c.id };
  const list = KC.feedOf(f.list, o), pin = c.pin ? KC.feedOf([f.pin && f.pin.id === c.pin ? f.pin : f.list.find(p => p.id === c.pin)].filter(Boolean), o)[0] : null;
  const comp = can ? `<button type="button" class="kc-composer kf-press" ${act('kcpostnew', { id: c.id })}${online() ? '' : ' disabled'}>${face(me(), 40)}<span class="kc-ctext">Share with the community…</span>${icon('edit', 22)}</button>`
    : `<p class="k-help">${icon('lock', 14)} ${esc(KC.whoLabel(s.post))} can post here. You can read and cheer.</p>`;
  let body;
  if (!f.loaded && !online()) body = '<p class="k-help">Needs internet to load the posts.</p>';
  else if (f.err && !f.list.length) body = banner('error', 'alert', 'Couldn’t load the posts.', small('Try again', 'kcfeedretry', { d: { id: c.id } }));
  else if (!f.loaded && f.loading) body = '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  else if (!list.length && !pin) body = `<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('users', 32)}</span><h2>Nothing here yet</h2><p>${can ? 'Share a win, a plan or a photo to get it started.' : 'Posts from the admins show here.'}</p></section>`;
  else body = `<div class="k-feed">${pin ? postHTML(c, pin, { pin: true }) : ''}${list.filter(p => !pin || p.id !== pin.id).map(p => postHTML(c, p)).join('')}</div>${f.more ? ghost(f.loading ? 'Loading…' : 'Show older posts', 'kcfeedmore', { d: { id: c.id }, dis: f.loading || !online() }) : ''}`;
  return comp + body;
}
REG.clicks.kcfeedretry = b => { loadPosts(b.dataset.id); draw(); };
REG.clicks.kcfeedmore = b => { loadPosts(b.dataset.id, true); draw(); };
REG.clicks.kcclap = async b => {
  const p = find(b.dataset.id, b.dataset.pid); if (!p || p.busy) return; const was = p.up || [], did = was.includes(me());
  p.busy = true; p.up = did ? was.filter(u => u !== me()) : was.concat([me()]); draw();
  try { await fb().update(`${P(b.dataset.id)}/posts/${p.id}`, { up: did ? fb().arrDel(me()) : fb().arrAdd(me()) }); }
  catch (e) { p.up = was; toast('Couldn’t save that. Try again.'); draw(); }
  p.busy = false;
};
REG.clicks.kcpostmore = b => openSheet({ t: 'kcpostmore', id: b.dataset.id, pid: b.dataset.pid });
REG.sheets.kcpostmore = s => {
  const c = ks.byId[s.id], p = find(s.id, s.pid); if (!c || !p) return ''; const mine = p.from === me(), mod = KC.isMod(roleOf(c)), d = { id: c.id, pid: p.id };
  return sheet(mine ? 'Your post' : p.name + '’s post', `<div class="k-list">${mod && p.hide !== true ? navRow('pin', c.pin === p.id ? 'Unpin' : 'Pin to the top', '', 'kcpin', d) : ''}${!mine ? navRow('flag', 'Report', 'After 3 reports it is hidden until KinnFit reviews it', 'kcpostreport', d) : ''}
    ${mine || mod ? `<button type="button" class="k-row k-row--danger is-link" ${act('kcpostdel', d)}>${icon('trash', 22)}<span class="k-row-main">${mine ? 'Delete post' : 'Remove post'}</span></button>` : ''}
    ${!mine ? `<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: p.from })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(p.name))}</span></button>` : ''}</div>`);
};
REG.clicks.kcpin = async b => {
  const c = ks.byId[b.dataset.id], v = c.pin === b.dataset.pid ? '' : b.dataset.pid; closeSheet();
  try { await fb().update(P(c.id), { pin: v }); c.pin = v; toast(v ? 'Pinned.' : 'Unpinned.'); } catch (e) { toast('Couldn’t save. Try again.'); } draw();
};
REG.clicks.kcpostdel = async b => {
  const { id, pid } = b.dataset, f = ks.posts[id], p = find(id, pid); if (!p) return; closeSheet();
  if (!(await confirmDialog({ title: 'Delete this post?', body: p.from === me() ? 'It goes for everyone and can’t be undone.' : 'You’re removing it as an admin. It goes for everyone and can’t be undone.', confirmLabel: 'Delete post', cancelLabel: 'Keep post', danger: true }))) return;
  try { await fb().del(`${P(id)}/posts/${pid}`); f.list = f.list.filter(x => x.id !== pid); if (f.pin && f.pin.id === pid) f.pin = null; toast('Post deleted.'); } catch (e) { toast('Couldn’t delete it. Try again.'); } draw();
};
// The report carries the words, so what was said is kept even if the author deletes the post (TS-09).
export const reportText = (c, name, x) => `${c.name}, ${name}: “${String(x.text || '').slice(0, 800)}”${x.photo ? ' [with a photo]' : ''}`;
REG.clicks.kcpostreport = b => { const c = ks.byId[b.dataset.id], p = find(b.dataset.id, b.dataset.pid); if (!c || !p) return; openReport({ title: 'Report post', chat: 'kpost', msg: `${P(c.id)}/posts/${p.id}`, about: p.from, text: reportText(c, p.name, p) }); };

// ---------------- writing a post ----------------
REG.clicks.kcpostnew = b => { ks.pf = { id: b.dataset.id, kind: 'post', text: '', photo: null, err: '', busy: false }; push({ p: 'kcpost', id: b.dataset.id }); };
REG.inputs.kp_text = v => { if (ks.pf) ks.pf.text = v; };
REG.clicks.kcpkind = b => { if (ks.pf) { ks.pf.kind = b.dataset.v; draw(); } };
REG.clicks.kcpphoto = () => PX.A.pickImage(f => PX.A.shrinkImage(f, { hq: true }).then(d => { if (ks.pf) { ks.pf.photo = d; ks.pf.err = ''; draw(); } }).catch(e => toast((e && e.message) || 'Couldn’t read that image.')));
REG.clicks.kcpphotox = () => { if (ks.pf) { ks.pf.photo = null; draw(); } };
REG.views.kcpost = t => {
  const c = ks.byId[t.id], f = ks.pf; if (!c || !f) return page('New post', ''); const role = roleOf(c), s = KC.settingsOf(c), mod = KC.isMod(role);
  const kinds = KC.POST_KINDS.filter(k => k[0] !== 'news' || mod), ph = { post: 'What’s happening?', win: 'What did you achieve?', plan: 'What’s the plan? Say what, when and the area.', news: 'What should everyone know?' }[f.kind];
  return page('New post', `<div class="kc-chips" role="group" aria-label="Kind of post">${kinds.map(k => chip(k[1], 'kcpkind', f.kind === k[0], { v: k[0] })).join('')}</div>
    <div class="k-field"><label class="k-label" for="kptext">To ${esc(c.name)}</label><textarea class="k-input" id="kptext" rows="6" maxlength="${KC.POST_MAX}" data-kcin="kp_text" placeholder="${esc(ph)}">${esc(f.text)}</textarea></div>
    ${f.photo ? `<div class="kc-photo"><img src="${pic(f.photo)}" alt="Your photo" width="600" height="600">${small('Remove photo', 'kcpphotox', { icon: 'trash' })}</div>` : s.photos || mod ? small('Add a photo', 'kcpphoto', { icon: 'camera' }) : `<p class="k-help">Photos are turned off in this community.</p>`}
    ${f.err ? banner('error', 'alert', esc(f.err)) : ''}
    <div class="k4-stack">${btn(f.busy ? 'Posting…' : 'Post', 'kcpostgo', { dis: f.busy || !online() })}</div>
    <p class="k-help">All ${c.n} ${c.n === 1 ? 'member' : 'members'} can see this. Don’t share phone numbers or home addresses. Say so if a photo was made or changed with AI.</p>`, { cls: 'k5-page' });
};
REG.clicks.kcpostgo = async () => {
  const f = ks.pf, c = f && ks.byId[f.id], mem = c && memOf(c); if (!f || f.busy) return;
  const el = document.getElementById('kptext'); if (el) f.text = el.value; const text = f.text.trim();
  const s = KC.settingsOf(c); f.err = !mem ? 'Open the community again, then post.' : !text && !f.photo ? 'Write something or add a photo.' : KC.textProblem(text, { links: s.links || KC.isMod(roleOf(c)), badWords: A().hasBadWords, badMsg: A().BAD_MSG });
  if (f.err) { draw(); return; }
  f.busy = true; draw(); const pid = A().rid();
  try {
    await fb().batch(KC.postOps(c.id, pid, { uid: me(), mem, kind: f.kind, text, photo: f.photo }, fb()));
    const pf = ks.posts[c.id] || (ks.posts[c.id] = { list: [], loaded: true });
    pf.list = [{ id: pid, from: me(), name: mem.name, role: mem.role, kind: f.kind, text, photo: f.photo, at: Date.now() }].concat(pf.list);
    if (KC.isMod(mem.role) || c.by === me()) A().pushSend({ t: 'kpost', c: c.id, p: pid }); // v6.1.0 (BUG-063): posts by the owner or an admin ring members' phones
    ks.lastPost = Date.now(); ks.pf = null; popIf('kcpost', c.id); toast('Posted.'); A().announce('Posted to the community.');
  } catch (e) {
    console.warn('community post', e); f.busy = false;
    f.err = !(e && e.code === 'permission-denied') ? 'Couldn’t post. Check your connection and try again.' : Date.now() - (ks.lastPost || 0) < KC.WAIT_MS ? 'You just posted. Wait 30 seconds and try again.' : 'You can’t post this here. The admins may have changed who can post.';
    draw();
  }
};

// ---------------- community settings (owner) ----------------
REG.clicks.kcset = b => { const c = ks.byId[b.dataset.id]; if (!c || c.by !== me()) return; ks.sf = Object.assign({ id: c.id, about: c.about || '' }, KC.settingsOf(c)); ks.sf.orig = Object.assign({ about: c.about || '' }, KC.settingsOf(c)); /* SP-W5 */ push({ p: 'kcset', id: c.id }); };
REG.inputs.ks_rules = v => { if (ks.sf) ks.sf.rules = v; };
REG.inputs.ks_about = v => { if (ks.sf) ks.sf.about = v; };
REG.clicks.kcsetw = b => { if (ks.sf) { ks.sf[b.dataset.k] = b.dataset.v; draw(); } };
REG.clicks.kcsett = b => { if (ks.sf) { ks.sf[b.dataset.k] = !ks.sf[b.dataset.k]; draw(); } };
const whoRows = (k, label, cur) => `<h3 class="k-group-title" id="kcw_${k}">${esc(label)}</h3><div class="kc-chips" role="group" aria-labelledby="kcw_${k}">${KC.WHO.map(w => chip(w[1], 'kcsetw', cur === w[0], { k, v: w[0] })).join('')}</div>`;
REG.views.kcset = t => {
  const c = ks.byId[t.id], f = ks.sf; if (!c || !f) return page('Settings', '');
  return page('Community settings', `${whoRows('post', 'Who can post in the feed', f.post)}${whoRows('talk', 'Who can write in the chat', f.talk)}${whoRows('host', 'Who can add events', f.host)}
    <p class="k-help">Make someone a mentor or an admin from the Members list. Admins can also remove posts and messages and pin a post. Admins can always add events.</p>
    <div class="k-list">${swRow(f.photos, 'kcsett', 'Photos in posts', 'Photos are never allowed in the chat', { k: 'photos' })}${swRow(f.links, 'kcsett', 'Links', 'Off stops spam and group links', { k: 'links' })}${swRow(f.slow, 'kcsett', 'Slow chat', 'One message every 30 seconds per member', { k: 'slow' })}</div>
    <div class="k-list">${navRow('shield', 'Who can join', ({ open: 'Anyone', ask: 'You approve each person', invite: 'Invite only' })[c.mode], 'kcmode', { id: c.id })}</div>
    <div class="k-field"><label class="k-label" for="ksabout">About</label><textarea class="k-input" id="ksabout" rows="3" maxlength="200" data-kcin="ks_about">${esc(f.about)}</textarea></div>
    <div class="k-field"><label class="k-label" for="ksrules">House rules</label><textarea class="k-input" id="ksrules" rows="6" maxlength="${KC.RULES_MAX}" data-kcin="ks_rules">${esc(f.rules)}</textarea><span class="k-help">People read these before they join. One per line.</span></div>
    ${f.err ? banner('error', 'alert', esc(f.err)) : ''}<div class="k4-stack">${btn(f.busy ? 'Saving…' : 'Save', 'kcsetsave', { dis: f.busy || !online() })}</div>`, { cls: 'k5-page' });
};
REG.clicks.kcsetsave = async () => {
  const f = ks.sf, c = f && ks.byId[f.id]; if (!f || f.busy) return;
  const g = (id, k) => { const el = document.getElementById(id); if (el) f[k] = el.value.trim(); }; g('ksrules', 'rules'); g('ksabout', 'about');
  f.err = A().hasBadWords(f.rules + ' ' + f.about) ? A().BAD_MSG : KC.hasPhone(f.rules + ' ' + f.about) ? 'Please don’t put phone numbers here. Everyone nearby can see this.' : KC.hasMoney(f.rules + ' ' + f.about) ? KC.MONEY_MSG : ''; if (f.err) { draw(); return; }
  f.busy = true; draw();
  const all = { post: f.post, talk: f.talk, host: f.host, photos: f.photos, links: f.links, slow: f.slow, rules: f.rules, about: f.about }, o = f.orig || {};
  // SP-W5: only what you changed is saved, so an older copy on another phone never undoes changes made elsewhere.
  const d = {}; Object.keys(all).forEach(k => { if (!f.orig || all[k] !== o[k]) d[k] = all[k]; });
  if (!Object.keys(d).length) { ks.sf = null; popIf('kcset', c.id); toast('Nothing changed.'); return; }
  try { await fb().update(P(c.id), d); Object.assign(c, d); ks.sf = null; popIf('kcset', c.id); toast('Saved.'); } catch (e) { f.busy = false; f.err = 'Couldn’t save. Try again.'; draw(); }
};
export const rulesHTML = c => { const l = KC.settingsOf(c).rules.split('\n').map(x => x.trim()).filter(Boolean); return l.length ? `<section class="k-card kc-rules" aria-labelledby="kcrh"><h3 class="k-group-title" id="kcrh">House rules</h3><ol>${l.map(x => `<li>${esc(A().maskBad(x))}</li>`).join('')}</ol></section>` : ''; };

// ---------------- Kin > Discover: communities near me ----------------
// Only once this person has picked an area (in Settings or the Club tab): the list is found by area, and Discover never asks for a location.
let rowAt = 0;
REG.commRow = () => {
  if (!S()) return '';
  const known = !!(cs.center || S().homeArea || lsJson('kinn-hcenter', null));
  if (known && online() && Date.now() - rowAt > 300000) { rowAt = Date.now(); Promise.resolve().then(() => loadNear(false)); }
  const l = known ? nearClubs().slice(0, 8) : [];
  const go = `<button type="button" class="kl-seeall" data-act="tab" data-tab="clubs">${l.length ? 'See all' : 'Find one near you'}</button>`;
  // v5.0.1: while the first list loads, show placeholder cards, not the empty state.
  if (!l.length && known && online() && (ks.loading || !ks.nearAt)) return `<section class="k-sugg kf-csugg" aria-label="Communities near you" aria-busy="true"><div class="kcr-sechead"><h2>Communities near you</h2></div><ul class="k-sugg-row" role="list">${[0, 1, 2].map(() => `<li class="kf-ccard kf-ccard--skel" aria-hidden="true"><span class="k-skel kf-ccard-skelpic"></span><span class="k-skel kf-ccard-skelline"></span></li>`).join('')}</ul><span class="k-sr">Loading communities</span></section>`;
  if (!l.length) return `<section class="k-sugg kf-csugg" aria-label="Communities"><div class="kcr-sechead"><h2>Communities near you</h2></div><p class="k-help">Run clubs, gym groups and walks in your area. No phone numbers needed.</p>${go}</section>`;
  // v5.0 Monochrome (Figma 3.2): "Communities near you · See all", then wide cards with a picture area, the name and members.
  return `<section class="k-sugg kf-csugg" aria-label="Communities near you"><div class="kcr-sechead"><h2>Communities near you</h2>${go}</div><ul class="k-sugg-row" role="list">${l.map(c => { const a = K.kindArt(K.kindOf(c.kind)[0]); return `<li class="kf-ccard"><button type="button" class="kf-ccard-btn kf-press" ${act('kcopen', { id: c.id })} aria-label="Open ${esc(c.name)}">${CV.isCover(c.cover) ? CV.cardCoverHTML(c.cover, 'kf-ccard-art has-cover') : `<span class="kf-ccard-art" aria-hidden="true">${i3d(a[0], 44)}</span>`}<span class="kf-ccard-txt"><b>${esc(c.name)}</b><small>${c.n} ${c.n === 1 ? 'member' : 'members'} · ${esc(K.kmAbout(c.km))}</small></span></button></li>`; }).join('')}</ul></section>`;
};
