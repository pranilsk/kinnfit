// KinnFit persistent clubs, screens (v2 E5, spec 27, 29, 37, 38, 40, 75, 76; docs/adr/0002-persistent-clubs.md).
// Lasting clubs with members, join by mode (anyone / approval / invite only), a members-only meeting point and chat, the club's
// upcoming events, and an owner dashboard. Pure logic is in kclub.js; one-off events stay in p5.js / p5h.js / p5x.js.
// Pages use the same stack as Crew and events (p4x.js) and are opened with data-act="kc".
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import * as K from './clubs.js';
import * as KC from './kclub.js';
import {searchAreas, nearestArea} from './areas.js';
import {i3d} from './art.js';
import {REG, st, U, S, online, first, face, blocked, lsJson, act, btn, ghost, small, ibtn, banner, empty, navRow, page, sheet,
  push, pop, popIf, draw, top, openSheet, closeSheet, copyText, openReport} from './p4x.js';
import * as X from './p5x.js';
import {cs, A, me, toast} from './p5x.js';
import * as H from './p5h.js';
import * as CO from './p8c.js';
import * as CV from './cover.js'; // v5.0.2 (owner): cover photos // v4.6.0: the community feed, settings and Discover row
import * as BU from './bannerui.js'; // v5.7.0 (owner): make a banner from the seed backgrounds
import * as BLR from '../ui6/blr.js'; // v6 nav: community card badges
import {joinRing} from '../ui6/lap.js';
import * as NP from '../ui6/newp.js'; // v6.1.0: which notices ring a phone
import * as CH6 from '../ui6/chal.js'; // v5.1.0: monthly community challenges

const fb = () => A().fb;
const P = id => 'clubs/' + id;
export const ks = { near: [], nearAt: 0, nearKey: '', loading: false, err: '', byId: {}, det: {}, my: {}, mems: {}, asks: {}, posts: {}, f: null, fshow: false, scope: 'city', kind: '' };
export function reset() { Object.assign(ks, { near: [], nearAt: 0, nearKey: '', loading: false, err: '', byId: {}, det: {}, my: {}, mems: {}, asks: {}, posts: {}, f: null, pf: null, sf: null, scope: 'city', kind: '' }); }
const denied = e => e && (e.code === 'permission-denied' || /permission/i.test(String(e.message || '')));
const areaOf = c => String(c.area || 'Nearby');
const kindBlock = c => 'k-block--' + K.kindOf(c.kind)[3];
const evOff = id => ((X.cs.byId || {})[id] || {}).status === 'off'; // D-28: a cancelled event (from the events already read)
// My clubs (member or owner) and my requests, kept on my own user document so they load on any phone.
const listAdd = (key, id) => { const l = (S()[key] || []).filter(x => x !== id); l.push(id); S()[key] = l.slice(-30); A().saveUser({ [key]: fb().arrAdd(id) }); };
const listDel = (key, id) => { if (!(S()[key] || []).includes(id)) return; S()[key] = S()[key].filter(x => x !== id); A().saveUser({ [key]: fb().arrDel(id) }); };
const redraw = () => X.redraw();
// v6.1.0 (BUG-048, 063): community notices. The id is kind_community_sender, so a second one about the same thing can't pile up.
const kcNid = (kind, cid, from) => kind + '_' + cid + '_' + from;
function tellOne(uid, kind, c, text) {
  if (!uid || uid === me() || blocked().includes(uid)) return; const id = kcNid(kind, c.id, me());
  A().sendNotifStrict(uid, id, { kind, text: text.slice(0, 140), ref: 'kclub:' + c.id }).then(() => NP.ring([[uid, id]])).catch(e => console.warn('community notice', e && e.code));
}
const notes = () => (A().getSocial().notifs || []);
const dropNote = id => { const s = A().getSocial(); if (!(s.notifs || []).some(n => n.id === id)) return; s.notifs = s.notifs.filter(n => n.id !== id); fb().del(`notifs/${me()}/items/${id}`).catch(() => {}); };
const approvedNote = id => notes().some(n => n.kind === 'club_kcok' && n.ref === 'kclub:' + id);
REG.kcName = id => (ks.byId[id] || {}).name || ''; // the Inbox names the community itself, not from the asker's words
const askState = id => (approvedNote(id) ? 'approved' : 'asked');

// ---------------- reading ----------------
const keep = (id, c) => { if (!c) { ks.byId[id] = null; return null; } ks.byId[id] = Object.assign(c, { id }); return ks.byId[id]; };
export async function getK(id) { return keep(id, await fb().get(P(id))); }
export async function loadNear(force) {
  if (!U() || !online()) return;
  if (ks.loading) { ks.again = true; return; } // v5.2.2: the area changed while loading: load again when this one ends
  const c = cs.center || X.defaultCenter(), key = c.lat + ',' + c.lng;
  if (!force && ks.nearKey === key && Date.now() - ks.nearAt < 300000) return;
  ks.loading = true; ks.err = '';
  try {
    const cells = K.cellsAround(c.lat, c.lng);
    // v4.6.0: my own square first (30), then the ones around it (30), so a busy city never pushes out the nearest ones.
    const here = K.cellOf(c.lat, c.lng), around = cells.filter(x => x !== here);
    const a = await X.listInCells(cells, 'clubs', { where: [['cell', 'in', [here]]], limit: 30 }), b = await X.listInCells(cells, 'clubs', { where: [['cell', 'in', around]], limit: 30 });
    const rows = a.concat(b);
    ks.near = rows.filter(r => r.status === 'on').map(r => keep(r.id, Object.assign(r, { km: K.kmBetween(c.lat, c.lng, r.lat, r.lng) })));
    ks.nearAt = Date.now(); ks.nearKey = key;
  } catch (e) { console.warn('kclubs', e); ks.err = X.loadErr('communities'); }
  ks.loading = false; redraw();
  if (ks.again) { ks.again = false; const n = cs.center || X.defaultCenter(); if (n.lat + ',' + n.lng !== key) loadNear(true); }
}
const outSeen = new Set();
export async function loadMine() {
  if (!U() || !online()) return;
  // v6.1.0 (BUG-056): told I was removed: check once, and take the community off my lists (loadMy does it).
  notes().filter(n => n.kind === 'club_kcout' && !outSeen.has(n.id + n.at)).forEach(n => { outSeen.add(n.id + n.at); const id = String(n.ref || '').slice(6); if ((S().kclubs || []).includes(id)) loadMy(id).then(redraw).catch(() => {}); });
  const ids = [...new Set([...(S().kclubs || []), ...(S().kasks || [])])].filter(id => ks.byId[id] === undefined);
  if (!ids.length) return;
  await Promise.all(ids.map(id => getK(id).catch(() => null))); redraw();
}
// Where I stand: my member document, my request and my invite (each readable by me only).
async function loadMy(id) {
  const g = p => fb().get(p).catch(() => null);
  let [member, ask, invite] = await Promise.all([g(`${P(id)}/members/${me()}`), g(`${P(id)}/asks/${me()}`), g(`${P(id)}/invites/${me()}`)]);
  // A membership left from an older club in the same slot does not count: clear it so joining works.
  const fresh = member ? await fb().get(P(id)).catch(() => undefined) : undefined; // undefined: couldn't read, so judge nothing
  if (fresh !== undefined && KC.staleMember(member, fresh)) { await fb().del(`${P(id)}/members/${me()}`).catch(() => {}); member = null; }
  ks.my[id] = { member: !!member, mem: member, ask, invite };
  const c = ks.byId[id], inside = !!member || (c && c.by === me());
  if (inside) { if (!(S().kclubs || []).includes(id)) listAdd('kclubs', id); } else listDel('kclubs', id);
  if (!ask) listDel('kasks', id);
  return ks.my[id];
}
async function loadInside(c) {
  ks.det[c.id] = await fb().get(`${P(c.id)}/private/detail`).catch(() => null);
  if (c.by === me()) ks.asks[c.id] = await fb().list(`${P(c.id)}/asks`, { limit: 100 }).catch(() => []);
}
// v4.6.0: the members list (up to 200 reads) loads only where it is shown: Members, the dashboard and Invite friends.
async function loadMems(c) { ks.mems[c.id] = await fb().list(`${P(c.id)}/members`, { orderBy: ['at', 'asc'], limit: KC.MAX_MEMBERS }).catch(() => ks.mems[c.id] || []); }
const stateOf = c => KC.joinState(c, me(), ks.my[c.id] || {});
const inside = c => ['owner', 'member'].includes(stateOf(c));
const nameOf = (c, uid) => { const m = (ks.mems[c.id] || []).find(x => x.id === uid); return m ? m.name : uid === c.by ? c.byName : ks.mems[c.id] ? 'Former member' : 'Member'; };

// ---------------- the Clubs tab: Discover and Mine sections ----------------
const visible = c => c && c.status === 'on' && !blocked().includes(c.by) && !X.away(c.by);
// v4.2 (owner, Figma 27): one compact row per club. 3D tile by kind, "Running · 1.2 km · 248 members", one tag on the right.
const myState = c => ks.my[c.id] ? (stateOf(c) === 'asked' ? askState(c.id) : stateOf(c)) : (S().kclubs || []).includes(c.id) ? (c.by === me() ? 'owner' : 'member') : (S().kasks || []).includes(c.id) ? askState(c.id) : '';
function nextEv(c) { const now = Date.now(); return (c.evs || []).map(e => ({ e, t: e.when && e.when.toMillis ? e.when.toMillis() : +new Date(e.when) })).filter(x => x.t > now).sort((a, b) => a.t - b.t)[0] || null; }
export function clubRowHTML(c) {
  const k = K.kindOf(c.kind), s = myState(c), nx = nextEv(c);
  const said = s === 'owner' ? 'Yours' : s === 'member' ? 'Joined' : s === 'asked' ? 'Requested' : c.mode === 'invite' && s !== 'approved' ? 'Invite only' : '';
  const meta = [k[1], c.km != null ? K.kmAbout(c.km) : areaOf(c), c.n + ' ' + (c.n === 1 ? 'member' : 'members')].filter(Boolean).join(' · ');
  // v5.9.0: the banner runs edge to edge; under it the name, the facts, what is next, and Join. ⋯ sits on the picture.
  const pic = CV.bannerHTML(c.cover, c.name, k[0], 'kx-club-pic');
  const end = said ? `<span class="kx-state kx-club-end${s === 'member' ? ' is-in' : ''}">${s === 'member' ? joinRing(true) : ''}${said}</span>` : `<button type="button" class="kx-join kx-club-end kf-press" ${act(c.mode === 'ask' && s !== 'approved' ? 'kcask' : 'kcjoin', { id: c.id })}${online() ? '' : ' disabled'} aria-label="${c.mode === 'ask' && s !== 'approved' ? 'Ask to join' : 'Join'} ${esc(c.name)}">${joinRing()}${c.mode === 'ask' && s !== 'approved' ? 'Ask' : 'Join'}</button>`;
  return `<article class="kx-club"><button type="button" class="kx-club-open kf-press" ${act('kcopen', { id: c.id })}>${pic}
    <span class="kx-club-txt"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${nx ? `<small class="is-next">Next: ${esc(K.shortWhen(nx.t))}</small>` : ''}${BLR.clubBadgesHTML(c) /* v6 nav: CORE-02 badges (empty while off) */}</span></button>
    <button type="button" class="kx-club-more kf-press" ${act('kcmore', { id: c.id })} aria-label="More options for ${esc(c.name)}"><span>${icon('more', 20)}</span></button>${end}</article>`;
}
// v5.0.2 (owner): the card under the map when a community's pin is tapped: cover, details, about, Open and Join.
export function mapCardHTML(c) {
  if (!visible(c)) return '';
  const k = K.kindOf(c.kind), s = myState(c), isIn = s === 'owner' || s === 'member';
  const meta = [k[1], c.km != null ? K.kmAbout(c.km) : areaOf(c), c.n + ' ' + (c.n === 1 ? 'member' : 'members')].join(' · ');
  const pic = CV.bannerHTML(c.cover, c.name, k[0], 'kf-kmap-pic');
  const join = !isIn && c.mode !== 'invite' && !['asked', 'approved'].includes(s) ? small(c.mode === 'ask' ? 'Ask to join' : 'Join', 'kcjoin', { icon: 'plus', d: { id: c.id }, dis: !online() }) : '';
  return `<div class="kf-kmap" role="dialog" aria-label="${esc(c.name)}">${pic}<div class="kf-kmap-txt"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${c.about ? `<p>${esc(c.about)}</p>` : ''}
    <div class="k4-actions">${small(isIn ? 'Open' : 'See community', 'kcopen', { d: { id: c.id } })}${join}</div></div>
    <button type="button" class="kf-kmap-x kf-press" ${act('clkselx')} aria-label="Close">${icon('close', 18)}</button></div>`;
}
export const nearClubs = () => ks.near.filter(visible).sort((a, b) => a.km - b.km);
export const nearErr = () => (ks.loading ? '' : ks.err); // v5.8.0: a failed load is not "No communities"
export const nearLoading = () => ks.loading && !ks.near.length;
// v5.0.2 (owner): search communities by name, anywhere (the name index), plus the ones nearby.
ks.q = ks.q || ''; ks.qres = ks.qres || [];
async function runSearch() {
  const q = ks.q.trim().toLowerCase(), key = KC.nameKey(q), w = KC.nameWords(q).pop() || '';
  if (q.length < 2) { ks.qres = []; ks.qbusy = false; X.redraw(); return; }
  ks.qbusy = true; X.redraw();
  const [a, b] = await Promise.all([fb().list(KC.NAMES, { idFrom: key, idTo: key + '\uf8ff', limit: 20 }).catch(() => []),
    w.length >= 2 ? fb().list(KC.NAMES, { where: [['w', 'array-contains', w]], limit: 20 }).catch(() => []) : []]);
  if (ks.q.trim().toLowerCase() !== q) return; // the person kept typing
  let ids = KC.searchMerge(q, a.concat(b), nearClubs());
  const code = KC.codeOf(ks.q); // v5.7.0 (owner): a join code typed in search finds its community first
  if (code) { try { const k = await fb().get('kcodes/' + code); if (k && k.cid && ks.q.trim().toLowerCase() === q) ids = [k.cid].concat(ids.filter(x => x !== k.cid)); } catch (e) { /* no such code */ } }
  await Promise.all(ids.filter(id => ks.byId[id] === undefined).map(id => fb().get(P(id)).then(c => keep(id, c), () => null)));
  ks.qres = ids.filter(id => visible(ks.byId[id])); ks.qbusy = false; X.redraw();
}
REG.inputs.kcq = v => { ks.q = v; clearTimeout(ks.qt); ks.qt = setTimeout(runSearch, 300); const el = document.getElementById('kcq'); X.redraw(); const n = document.getElementById('kcq'); if (n && el !== n) { n.focus(); n.setSelectionRange(v.length, v.length); } };
REG.clicks.kcqx = () => { ks.q = ''; ks.qres = []; ks.sopen = false; const el = document.getElementById('kcq'); if (el) el.value = ''; X.redraw(); }; // v5.5.1: the box stays, so empty it too
export const searchOpen = () => !!(ks.sopen || ks.q);
REG.clicks.kcsearch = () => { if (searchOpen()) { REG.clicks.kcqx(); return; } ks.sopen = true; X.redraw(); const el = document.getElementById('kcq'); if (el) el.focus(); };
function searchHTML() {
  const box = `<div class="kf-csearch" role="search">${icon('search', 18)}<label class="k-sr" for="kcq">Search communities</label><input class="k-input" id="kcq" type="search" data-kcin="kcq" value="${esc(ks.q)}" placeholder="Search communities" autocomplete="off" enterkeyhint="search" maxlength="40">${ks.q ? `<button type="button" class="kf-csearch-x" ${act('kcqx')} aria-label="Clear search">${icon('close', 18)}</button>` : ''}</div>`; // v5.5.1: the box stays; × only clears typed words
  if (ks.q.trim().length < 2) return { box, body: '' };
  const l = ks.qres.map(id => ks.byId[id]).filter(visible);
  const body = `<section class="kl-sec" aria-labelledby="kcqh" aria-live="polite"><div class="kl-head"><h2 id="kcqh">Communities</h2><span>${l.length}</span></div>${l.length ? `<div class="kl-list">${l.map(clubRowHTML).join('')}</div>` : ks.qbusy ? '<div class="k-skel k-skel--block"></div>' : `<p class="k-help">No community called “${esc(ks.q.trim())}” yet. Start one with that name.</p>`}</section>`;
  return { box, body };
}
// v5.0.2 (owner): the search box sits in the Club tab's top bar (p5.js), so the top stays small.
export const searchBoxHTML = () => searchHTML().box;
export const searchBodyHTML = () => searchHTML().body; // v5.7.0: results inside the full-screen map's panel
export function discoverHTML() {
  const sr = searchHTML(); if (sr.body) return sr.body;
  return discoverListHTML();
}
function discoverListHTML() {
  // v5.2.2 (owner: one object, one place): communities I'm in show once, in the Yours row above, not again here.
  const mineIds = new Set(S().kclubs || []), inAll = nearClubs(), near = inAll.filter(c => !mineIds.has(c.id));
  // v5.7.0 (seed bug S2): when every community nearby is one you're in, say so instead of an empty Club page.
  if (!near.length) return nearLoading() ? '<div class="k-skel k-skel--block"></div>' : inAll.length ? `<div class="k-card kc-allmine" role="note">${icon('users', 20)}<p class="k-help">You’re in all ${inAll.length === 1 ? 'the community' : inAll.length + ' communities'} near here. Find them in Your clubs, or widen the distance.</p>${small('Your clubs', 'clseg', { d: { v: 'mine' } })}</div>` : '';
  const ce = cs.center || X.defaultCenter(), ar = nearestArea(ce.lat, ce.lng), kinds = KC.kindsIn(near);
  const pill = (label, k, on, v) => `<button type="button" class="k-chip" ${act(k, { v })} aria-pressed="${on}">${esc(label)}</button>`;
  const chips = `<div class="kc-chips kc-scroll" role="group" aria-label="Filter communities">${ar ? pill('All ' + ar.area[1], 'kcscope', ks.scope === 'city', 'city') + pill('Only ' + ar.area[0], 'kcscope', ks.scope === 'area', 'area') : ''}${kinds.length > 1 ? kinds.map(k => pill(k[1], 'kckind', ks.kind === k[0], k[0])).join('') : ''}</div>`;
  // v5.0.2 (owner): no chip row here; the Filters sheet (area, distance, activity) narrows communities as well as events.
  const fk = (cs.f && cs.f.kinds) || [], fkm = (cs.f && cs.f.maxKm) || 99;
  const all = KC.filterNear(near, ks).filter(c => (!fk.length || fk.includes(c.kind)) && (c.km == null || c.km <= fkm)), l = all.slice(0, ks.all ? 60 : 6);
  const more = !ks.all && all.length > l.length ? `<button type="button" class="kl-seeall" ${act('kcall')}>See all ${all.length} communities</button>` : '';
  return `<section class="kl-sec" aria-labelledby="kcnearh"><div class="kl-head"><h2 id="kcnearh">Communities near you</h2><span>${all.length}</span></div>${l.length ? `<div class="kl-list">${l.map(clubRowHTML).join('')}</div>` : '<p class="k-help">None match these filters. Change them in Filters.</p>'}${more}</section>`;
}
// v5.8.0 (owner): the communities you host, for the Communities side of your profile: covers two in a row.
export const mineIds = () => [...new Set([...(S().kclubs || []), ...(S().kasks || [])])].filter(id => ks.byId[id] === undefined || visible(ks.byId[id]));
export function hostedHTML() {
  const ids = S().kclubs || [], l = ids.map(id => ks.byId[id]).filter(c => visible(c) && c.by === me()), wait = online() && ids.some(id => ks.byId[id] === undefined);
  if (!l.length) return wait ? '<div class="k-skel k-skel--block"></div>' : `<div class="kf-empty-posts"><p>${online() ? 'Communities you host show here.' : 'Connect to see the communities you host.'}</p>${online() ? btn('Start a community', 'kcnew', { icon: 'plus' }) : ''}</div>`;
  return `<h2 class="k-sr">${l.length} ${l.length === 1 ? 'community' : 'communities'} you host</h2><ul class="kf-hosted" role="list">${l.map(c => { const k = K.kindOf(c.kind); return `<li><button type="button" class="kf-hostcard kf-press" ${act('kcopen', { id: c.id })} aria-label="Open ${esc(c.name)}">${CV.bannerHTML(c.cover, c.name, k[0], 'kf-hostpic')}<span class="kf-hosttxt"><b>${esc(c.name)}</b><small>${esc(k[1])} · ${c.n || 0} ${c.n === 1 ? 'member' : 'members'}</small></span></button></li>`; }).join('')}</ul>`;
}
export function mineHTML() {
  const ids = [...new Set([...(S().kclubs || []), ...(S().kasks || [])])], l = ids.map(id => ks.byId[id]).filter(visible);
  if (!ids.length) return '';
  // v5.5.1 (owner): Your clubs as full picture cards (cover or art, name, kind, area, members), one under another.
  const card = c => { const k = K.kindOf(c.kind), asked = !(S().kclubs || []).includes(c.id);
    const meta = [k[1], c.area ? String(c.area) : '', (c.n || 0) + ' ' + (c.n === 1 ? 'member' : 'members')].filter(Boolean).join(' · ');
    return `<li class="kf-ccard kc-mycard"><button type="button" class="kf-ccard-btn kf-press" ${act('kcopen', { id: c.id })} aria-label="Open ${esc(c.name)}">${CV.bannerHTML(c.cover, c.name, k[0], 'kf-ccard-art has-cover')}<span class="kf-ccard-txt"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${asked ? `<small class="kc-mycard-ask">${askState(c.id) === 'approved' ? 'You’re approved. Tap to join.' : 'Request sent'}</small>` : ''}${c.about ? `<small class="kc-mycard-about">${esc(String(c.about).slice(0, 120))}</small>` : ''}</span></button></li>`; };
  return `<section class="kl-sec" aria-labelledby="kcmineh"><div class="kl-head"><h2 id="kcmineh">Your clubs</h2><span>${l.length}</span></div>${l.length ? `<ul class="kc-mycards" role="list">${l.map(card).join('')}</ul>` : '<div class="k-skel k-skel--block"></div>'}</section>`;
}
REG.clicks.kcall = () => { ks.all = true; redraw(); };
REG.clicks.kcscope = b => { ks.scope = b.dataset.v; redraw(); };
REG.clicks.kckind = b => { ks.kind = ks.kind === b.dataset.v ? '' : b.dataset.v; redraw(); };
// Your communities, as a side-scrolling row of icons at the top of the tab.
// v5.0 (Figma 6.3): "Yours" with See all (your communities and events), square tiles under it.
export function ringsHTML(nMine) {
  const l = (S().kclubs || []).map(id => ks.byId[id]).filter(visible);
  if (!l.length) return nMine ? `<section class="kl-sec" aria-labelledby="kcrings"><div class="kcr-sechead"><h2 id="kcrings">Yours</h2><button type="button" class="kcr-seeall" ${act('clseg', { v: 'mine' })}>See all ${nMine}</button></div></section>` : '';
  return `<section class="kl-sec" aria-labelledby="kcrings"><div class="kcr-sechead"><h2 id="kcrings">Yours</h2><button type="button" class="kcr-seeall" ${act('clseg', { v: 'mine' })}>See all</button></div><div class="kc-rings">${l.map(c => { const a = K.kindArt(K.kindOf(c.kind)[0]); return `<button type="button" class="kc-ringbtn kf-press" ${act('kcopen', { id: c.id })}><span class="kc-ring kf-tint--${a[1]}" aria-hidden="true">${i3d(a[0], 34)}</span><span>${esc(c.name)}</span></button>`; }).join('')}</div></section>`;
}

// ---------------- the club page (spec 29) ----------------
export async function openKClub(id) {
  if (!U() || !id) return;
  const t = { p: 'kclub', id, load: true, tab: 'feed' }; delete ks.posts[id]; push(t);
  try {
    const c = await getK(id);
    if (c) { await loadMy(id); if (inside(c)) await loadInside(c); A().ensurePubs([c.by]).catch(() => {}); }
  } catch (e) { t.fail = true; }
  t.load = false; if (top() === t) draw();
}
REG.clicks.kcopen = b => { if (st.sheet) st.sheet = null; openKClub(b.dataset.id); }; // v5.0.2: also from the card's ⋯ sheet
REG.views.kclub = t => {
  const c = ks.byId[t.id];
  if (t.load && !c) return page('Community', '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>');
  if (!c || !visible(c)) return page('Community', empty('users', 'This community isn’t available', t.fail ? 'Check your connection and try again.' : 'It may have closed, or be hidden because you blocked the owner.', `<div class="k4-stack">${ghost('Back', 'back')}</div>`));
  const s = stateOf(c), k = K.kindOf(c.kind), own = s === 'owner', isIn = inside(c), det = ks.det[c.id], now = Date.now(), up = KC.upcoming(c, now, evOff);
  const role = CO.roleOf(c), mod = KC.isMod(role), tag = own ? 'Yours' : isIn ? KC.roleLabel(role) || 'Member' : '';
  // v5.0 Monochrome (Figma 7.1 / 7.2): a full-width picture band, a big title, then kind · area · members.
  const hero = `${CV.heroHTML(c.cover, k[2], own && online() ? act('kccoveredit', { id: c.id }) : '', 'Cover photo of ' + c.name, act('kccoverdel', { id: c.id }), { name: c.name, kind: k[0] })}<div class="kf-chead"><h2 class="kf-ctitle">${esc(c.name)}</h2><p class="kf-csub">${esc(k[1])} · ${esc(areaOf(c))} · ${c.n.toLocaleString('en-IN')} ${c.n === 1 ? 'member' : 'members'}${tag && !isIn ? ' · ' + esc(tag) : ''}</p></div>`;
  const about = c.about ? `<p class="kc-about">${esc(c.about)}</p>` : '';
  const modeLine = { open: 'Anyone can join', ask: 'The owner approves each person', invite: 'Invite only' }[c.mode];
  const facts = `<div class="k-list">
    <div class="k-row k-row--static">${icon('map-pin', 22)}<span class="k-row-main">${esc(areaOf(c))}<small>${c.km != null ? esc(K.kmAbout(c.km)) + ' · ' : ''}${isIn ? 'Meeting point below' : 'Meeting point shared with members'}</small></span></div>
    <div class="k-row k-row--static">${icon(c.mode === 'open' ? 'check' : 'shield', 22)}<span class="k-row-main">${esc(modeLine)}<small>Always free. Up to ${KC.MAX_MEMBERS} people.</small></span></div></div>`;
  const spot = isIn && det ? `<div class="k-card k5-spot"><h3 class="k-group-title">${icon('lock', 16)} Meeting point · members only</h3><p class="k5-place"><b>${esc(det.place)}</b></p>
    <div class="k4-actions"><a class="k-btn k-btn--ghost k-btn--small is-auto" href="${esc(K.mapsUrl(det.plat, det.plng))}" target="_blank" rel="noopener noreferrer">${icon('map-pin', 18)}Open in Maps</a>${small('Copy', 'kccopy', { icon: 'copy', d: { id: c.id } })}</div></div>` : '';
  const evs = `<section aria-labelledby="kcevh"><h3 class="k-group-title" id="kcevh">Coming next</h3>${up.length ? `<div class="k-list">${up.map(e => `<button type="button" class="k-row is-link" ${act('clopen', { id: e.id })}>${icon('calendar', 22)}<span class="k-row-main">${esc(e.title)}<small>${esc(A().planTime(KC.ms_(e.when)))}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`).join('')}</div>` : `<p class="k-help">${mod ? 'No events yet. Add one and your members see it here.' : 'No events planned yet.'}</p>`}</section>`;
  const asks = (ks.asks[c.id] || []).filter(a => !a.ok).length;
  const ownerBar = own ? `${asks ? banner('', 'users', `<b>${asks} ${asks === 1 ? 'person wants' : 'people want'}</b> to join.`, small('See requests', 'kcreqs', { d: { id: c.id } })) : ''}
    <div class="k4-actions">${small('New event', 'kcevent', { icon: 'plus', d: { id: c.id }, dis: !online() })}${small('Dashboard', 'kcdash', { icon: 'pulse', d: { id: c.id } })}${c.mode === 'ask' ? small('Requests' + (asks ? ' (' + asks + ')' : ''), 'kcreqs', { d: { id: c.id } }) : ''}${small('Invite friends', 'kcinvite', { icon: 'share', d: { id: c.id } })}</div>` : '';
  const inner = isIn ? `<div class="k-list">${navRow('users', 'Members', c.n + (c.n === 1 ? ' member' : ' members'), 'kcmembers', { id: c.id })}</div>${!own ? `<div class="k4-stack">${ghost('Leave community', 'kcleave', { d: { id: c.id }, dis: !online() })}</div>` : ''}` : '';
  const owner = !isIn ? `<div class="k-list"><button type="button" class="k-row is-link" ${act('kcownercard', { id: c.id })}>${face(c.by, 44, c.byName)}<span class="k-row-main">Started by ${esc(first(c.byName))}<small>Tap for options</small></span><span class="k-row-end">${icon('more', 22)}</span></button></div>` : '';
  const safe = !isIn ? `<button type="button" class="k-row is-link k5-safe" ${act('clsafe', { id: '' })}>${icon('shield', 22)}<span class="k-row-main">Meet in public places, tell a friend<small>Read the safety tips before you go</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>` : '';
  const rules = CO.rulesHTML(c), head = { right: ibtn('more', 'More options', 'kcmore', { id: c.id }), cls: 'k5-page' };
  if (isIn) { // v4.6.0: a community you are in opens on its feed
    const tab = t.tab || 'feed', seg = `<div class="k-seg" role="tablist" aria-label="Community">${[['feed', 'Feed'], ['events', up.length ? 'Events · ' + up.length : 'Events'], ['about', 'About']].map(x => `<button type="button" role="tab" aria-selected="${tab === x[0]}" ${act('kctab', { v: x[0] })}>${x[1]}</button>`).join('')}</div>`;
    const pill = (ic, l, k, cls) => `<button type="button" class="kf-pill ${cls} kf-press" ${act(k, { id: c.id })}>${icon(ic, 16)}<span>${l}</span></button>`;
    const quick = `<div class="kf-profact kf-cact">${pill('check', own ? 'Yours' : 'Joined', 'kcmore', 'kf-pill--soft')}${canHost(c) ? pill('calendar', 'Event', 'kcevent', 'kf-btn-text') : ''}${pill('chat', 'Chat', 'kcchat', 'kf-btn-text')}${pill('users', 'Members', 'kcmembers', 'kf-btn-text')}${pill('share', 'Invite', 'kcinvite', 'kf-btn-text')}</div>`; // v5.7.0 (owner): Invite on the page itself; v5.6.0 (owner): hosts (owner too) add an event from any tab
    const nextUp = up[0] ? `<button type="button" class="k-card kc-next kf-press" ${act('clopen', { id: up[0].id })}>${icon('calendar', 22)}<span class="kc-next-txt"><small>Next up</small><b>${esc(up[0].title)}</b><small>${esc(A().planTime(KC.ms_(up[0].when)))}</small></span>${icon('chevron', 20)}</button>` : ''; // v5.6.1: the next event leads the feed
    const body = tab === 'feed' ? nextUp + CH6.clubHTML(c, mod) + CO.feedHTML(c) : tab === 'events' ? evs : `${about}${rules}${spot}${facts}${ownerBar}${inner}`;
    const waiting = own && asks && tab !== 'about' ? banner('', 'users', `<b>${asks} ${asks === 1 ? 'person wants' : 'people want'}</b> to join.`, small('See requests', 'kcreqs', { d: { id: c.id } })) : '';
    return page(c.name, `${hero}${waiting}${quick}${seg}${body}`, head);
  }
  return page(c.name, `${hero}${actionBlock(c, s)}${about}${evs}${rules}${facts}${owner}${safe}`, head);
};
REG.clicks.kctab = b => { const t = top(); if (t && t.p === 'kclub') { t.tab = b.dataset.v; draw(); } };
function actionBlock(c, s) {
  const a = KC.ACTION[s]; if (!a) return '';
  const note = s === 'asked' ? banner('', 'clock', `Request sent. ${esc(first(c.byName))} will look at it.`) : s === 'approved' ? banner('', 'check', 'You’re approved. Join when you’re ready.') : s === 'invited' ? banner('', 'users', `<b>${esc(first((ks.my[c.id].invite || {}).byName || c.byName))}</b> invited you.`) : s === 'removed' ? banner('warn', 'ban', 'You can’t join this community.') : '';
  if (a.off) return note || `<p class="k-help">${esc(a.label)}.${s === 'full' || s === 'closed' ? '' : ' Ask the owner for an invite.'}</p>`;
  return note + `<div class="k4-stack">${btn(a.label, a.key, { d: { id: c.id }, dis: !online(), cls: a.ghost ? 'k-btn--ghost' : 'k-btn--primary' })}${!online() ? '<p class="k-help">Needs internet.</p>' : ''}<p class="k-help">Members see your first name, photo and what you post. Never your phone number, email or weight.</p></div>`;
}
REG.clicks.kccopy = async b => { const d = ks.det[b.dataset.id]; if (d) toast(await copyText(d.place + ' (' + d.plat + ', ' + d.plng + ')') ? 'Copied the meeting point.' : 'Couldn’t copy.'); };

// ---------------- joining and leaving ----------------
// v4.6.0: what members will and won't see, the house rules and the safety points, before every join.
REG.clicks.kcjoin = b => { if (ks.byId[b.dataset.id]) openSheet({ t: 'kcjoin', id: b.dataset.id }); };
REG.sheets.kcjoin = s => {
  const c = ks.byId[s.id]; if (!c) return '';
  return sheet('Join ' + c.name, `<div class="kc-see"><div><b>${icon('eye', 18)} Members see</b><p>Your first name, photo, posts, cheers and when you joined</p></div><div><b>${icon('lock', 18)} Never shown</b><p>Your phone number, email, weight, meals or location</p></div></div>
    ${CO.rulesHTML(c)}<p class="k-help">Meet in public places, tell a friend where you’re going, and never pay anyone. By joining you agree to the house rules and the <a class="k-link" href="guidelines.html" target="_blank" rel="noopener">community guidelines</a>, and confirm you are 18 or older.</p>
    ${btn(s.busy ? 'Joining…' : 'Agree and join', 'kcjoingo', { d: { id: c.id }, dis: s.busy || !online() })}`);
};
REG.clicks.kcjoingo = async b => {
  const c = ks.byId[b.dataset.id]; if (!c || (st.sheet && st.sheet.busy)) return; const my = ks.my[c.id] || {}; if (st.sheet) st.sheet.busy = true; draw(); X.markSafety();
  try { await fb().batch(KC.joinOps(c.id, me(), A().myName(), fb(), { kg: c.at, ask: !!my.ask, invite: !!my.invite })); }
  catch (e) { st.sheet = null; await getK(c.id).catch(() => {}); toast(denied(e) ? ((ks.byId[c.id] || c).n >= KC.MAX_MEMBERS ? 'This community is full.' : 'You can’t join this community.') : 'Couldn’t join. Check your connection and try again.'); draw(); return; }
  dropNote(kcNid('club_kcok', c.id, c.by)); // used: asking again later starts fresh
  st.sheet = null; listAdd('kclubs', c.id); listDel('kasks', c.id); await getK(c.id).catch(() => {}); await loadMy(c.id); await loadInside(c);
  toast('You joined ' + c.name + '.'); A().announce('You joined the community.'); draw(); redraw(); // v5.9.0: the card on Discover behind the sheet changes too
};
REG.clicks.kcask = async b => {
  const c = ks.byId[b.dataset.id]; if (!c) return;
  try { await fb().set(`${P(c.id)}/asks/${me()}`, { name: first(A().myName()), at: fb().now() }); }
  catch (e) { toast(denied(e) ? 'You can’t ask to join this community.' : 'Couldn’t send the request. Try again.'); return; }
  dropNote(kcNid('club_kcok', c.id, c.by)); tellOne(c.by, 'club_kcask', c, 'asked to join ' + c.name);
  listAdd('kasks', c.id); await loadMy(c.id); toast('Request sent.'); if (top() && top().p === 'repbase') st.sheet = null; draw(); redraw();
};
REG.clicks.kcunask = async b => {
  const c = ks.byId[b.dataset.id]; if (!c) return;
  try { await fb().del(`${P(c.id)}/asks/${me()}`); } catch (e) { toast('Couldn’t cancel the request.'); return; }
  fb().del(`notifs/${c.by}/items/${kcNid('club_kcask', c.id, me())}`).catch(() => {}); dropNote(kcNid('club_kcok', c.id, c.by));
  listDel('kasks', c.id); await loadMy(c.id); toast('Request cancelled.'); draw();
};
REG.clicks.kcleave = async b => {
  const c = ks.byId[b.dataset.id]; if (!c) return; if (!online()) { toast('Needs internet.'); return; } /* SP-C4: never delete your posts and then fail to leave */ st.sheet = null;
  let unchecked = false;
  { const mine = await fb().list('huddles', { where: [['by', '==', me()]], limit: 20 }).catch(e => { console.warn('kcleave events check', e); return null; }); // D-04
    if (!mine) unchecked = true; // review: a failed check must not block Leave for good; the person is told below
    else { const live = KC.liveHosted(mine, c.id, me(), Date.now()); if (live.length) { toast('Cancel your event first: ' + (live[0].title || 'your event') + '. Then you can leave.'); draw(); return; } } }
  if (!(await confirmDialog({ title: 'Leave ' + c.name + '?', body: (c.mode === 'open' ? 'You can join again later.' : 'To come back you’ll need to ask or be invited again.') + (unchecked ? ' We couldn’t check your events here, so if you host one, cancel it from its page.' : ''), confirmLabel: 'Leave', cancelLabel: 'Stay', danger: true }))) { draw(); return; }
  const wipe = await confirmDialog({ title: 'Delete what you wrote too?', body: 'Your posts and chat messages can stay or go. Deleting them can’t be undone.', confirmLabel: 'Delete them', cancelLabel: 'Keep them' });
  if (!online()) { toast('Needs internet.'); draw(); return; } // SP-C4: the connection went while you chose
  if (wipe) await deleteMyStuff(c.id); // before leaving: only members can read what they wrote
  await CH6.dropScores(c.id, me()); // v5.1.0: my challenge totals go too, before leaving (only members can find them)
  try { await fb().batch(KC.leaveOps(c.id, me(), fb())); } catch (e) { toast('Couldn’t leave. Try again.'); return; }
  await fb().del(`${P(c.id)}/last/${me()}`).catch(() => {});
  listDel('kclubs', c.id); delete ks.det[c.id]; delete ks.mems[c.id]; await getK(c.id).catch(() => {}); await loadMy(c.id); toast('You left ' + c.name + '.'); draw();
};
async function deleteMyStuff(id) { // returns how many reads or deletes failed (account deletion counts them; Leave ignores it)
  let bad = 0;
  const all = async (sub, where, fn) => { for (let i = 0; i < 100; i++) {
    const l = await fb().list(`${P(id)}/${sub}`, { where: [where], limit: 30 }).catch(() => { bad++; return []; });
    let ok = 0; for (const d of l) await fn(`${P(id)}/${sub}/${d.id}`).then(() => { ok++; }, () => { bad++; });
    if (l.length < 30 || !ok) break;
  } };
  await CH6.dropScores(id, me());
  await all('messages', ['from', '==', me()], p => fb().del(p)); await all('posts', ['from', '==', me()], p => fb().del(p));
  await all('posts', ['up', 'array-contains', me()], p => fb().update(p, { up: fb().arrDel(me()) })); // my claps
  return bad;
}

// ---------------- more: report, block, delete ----------------
REG.clicks.kcmore = b => openSheet({ t: 'kcmore', id: b.dataset.id });
REG.sheets.kcmore = s => {
  const c = ks.byId[s.id]; if (!c) return ''; const own = c.by === me();
  // v5.0.2 (owner): from the card's ⋯, someone outside can join (or ask) straight away, or open the page.
  const s0 = myState(c), joinRow = !own && !inside(c) && c.mode !== 'invite' && !['asked', 'approved'].includes(s0) ? `<button type="button" class="k-row is-link" ${act(c.mode === 'ask' ? 'kcask' : 'kcjoin', { id: c.id })}${online() ? '' : ' disabled'}>${icon('plus', 22)}<span class="k-row-main">${c.mode === 'ask' ? 'Ask to join' : 'Join community'}<small>${c.n} ${c.n === 1 ? 'member' : 'members'} · always free</small></span></button>` : '';
  const openRow = top() && top().p === 'kclub' && top().id === c.id ? '' : navRow('users', 'Open community', '', 'kcopen', { id: c.id });
  return sheet(c.name, `<div class="k-list">${joinRow}${openRow}${own ? navRow('settings', 'Community settings', 'Who can post, photos, house rules', 'kcset', { id: c.id }) + `<button type="button" class="k-row k-row--danger is-link" ${act('kcdelete', { id: c.id })}>${icon('trash', 22)}<span class="k-row-main">Delete community<small>Removes it for every member</small></span></button>`
    : (inside(c) ? `<button type="button" class="k-row is-link" ${act('kcleave', { id: c.id })}${online() ? '' : ' disabled'}>${icon('logout', 22)}<span class="k-row-main">Leave community</span></button>` : '') + navRow('flag', 'Report community', '', 'kcreport', { id: c.id }) + `<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: c.by })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(c.byName))}</span></button>`}</div>`);
};
REG.clicks.kcownercard = b => { const c = ks.byId[b.dataset.id]; if (c) openSheet({ t: 'kcmore', id: c.id }); };
REG.clicks.kcreport = b => { const c = ks.byId[b.dataset.id]; if (c) { st.sheet = null; openReport({ title: 'Report community', chat: 'kclub', msg: c.id, about: c.by, text: 'Community: ' + c.name + ' (' + areaOf(c) + '). ' + (c.about || '') + ' ' + (c.rules || '') }); } };
REG.clicks.kcmode = b => { const c = ks.byId[b.dataset.id]; if (c) openSheet({ t: 'kcmodes', id: c.id }); };
REG.sheets.kcmodes = s => { const c = ks.byId[s.id]; if (!c) return ''; return sheet('Who can join', `<div class="k-list">${KC.MODES.map(m => `<button type="button" class="k-row is-link" ${act('kcsetmode', { id: c.id, v: m[0] })} aria-pressed="${c.mode === m[0]}">${icon(c.mode === m[0] ? 'check' : 'users', 22)}<span class="k-row-main">${esc(m[1])}<small>${esc(m[2])}</small></span></button>`).join('')}</div>`); };
REG.clicks.kcsetmode = async b => { const c = ks.byId[b.dataset.id], v = b.dataset.v; if (!c || c.mode === v) { closeSheet(); return; } try { await fb().update(P(c.id), { mode: v }); c.mode = v; closeSheet(); toast('Saved.'); } catch (e) { toast('Couldn’t save. Try again.'); } };
REG.clicks.kcdelete = async b => {
  const c = ks.byId[b.dataset.id]; if (!c || c.by !== me()) return; st.sheet = null;
  if (!(await confirmDialog({ title: 'Delete ' + c.name + '?', body: 'The community, its posts, chat, members list and meeting point are deleted for everyone. Events you already planned stay on.', confirmLabel: 'Delete community', cancelLabel: 'Keep', danger: true }))) { draw(); return; }
  if (await deleteClub(c.id)) { toast('Community deleted.'); popIf('kclub', c.id); redraw(); } else toast('Couldn’t delete the community. Try again.');
};
// Everything under the club goes first, page by page; the club itself only when all of that worked, so a retry can finish the job.
async function deleteClub(id) { const c = ks.byId[id];
  try {
    const name = (c && c.name) || ((await fb().get(P(id)).catch(() => null)) || {}).name || ''; // D-50
    await CH6.wipe(id); // v5.1.0: challenges and their leaderboards
    for (const sub of KC.SUBS) {
      for (let round = 0; round < 200; round++) {
        const l = (await fb().list(`${P(id)}/${sub}`, { limit: sub === 'posts' ? 30 : 200 })).filter(d => !(sub === 'members' && d.id === me()));
        if (!l.length) break;
        for (const d of l) await fb().del(`${P(id)}/${sub}/${d.id}`);
      }
    }
    await fb().del(`${P(id)}/private/detail`);
    // D-50: the name is free again in the same batch as the community document (a failure returns false; a retry finishes it)
    const held = name ? await fb().get(KC.NAMES + '/' + KC.nameKey(name)) : null; // a name already gone (or another's) must not block the delete
    if (held && held.cid === id) await fb().batch([{ op: 'delete', path: KC.NAMES + '/' + KC.nameKey(name) }, { op: 'delete', path: P(id) }]); else await fb().del(P(id));
    await fb().del(`${P(id)}/members/${me()}`).catch(() => {});
  } catch (e) { console.warn('kclub delete', e); return false; }
  listDel('kclubs', id); ks.byId[id] = null; ks.near = ks.near.filter(x => x.id !== id); return true;
}
// Account deletion: delete the clubs I own, leave the ones I joined, withdraw my requests.
export async function purgeMine() {
  // My own club ids are fixed ({me}_1 to _3), so they are always checked, even if my list missed one.
  const own = Array.from({ length: ownMax() }, (_, i) => me() + '_' + (i + 1)); // v5.6.2: the owner account may have up to 30
  const ids = [...new Set([...(S().kclubs || []), ...(S().kasks || []), ...own])];
  let bad = 0; const miss = () => { bad++; }; // swarm (fix-sec): failures are counted and returned, so account deletion can see them
  for (const id of ids) {
    try {
      const c = await getK(id); if (!c) continue;
      if (c.by === me()) { if (!(await deleteClub(id)) && !(await deleteClub(id))) bad++; continue; }
      await fb().del(`${P(id)}/asks/${me()}`).catch(miss); await fb().del(`${P(id)}/invites/${me()}`).catch(miss);
      bad += (await deleteMyStuff(id)) || 0;
      const m = await fb().get(`${P(id)}/members/${me()}`).catch(() => { bad++; return null; });
      if (KC.staleMember(m, c)) await fb().del(`${P(id)}/members/${me()}`).catch(miss);
      else if (m) await fb().batch(KC.leaveOps(id, me(), fb())).catch(miss);
      await fb().del(`${P(id)}/last/${me()}`).catch(miss);
    } catch (e) { bad++; /* keep going */ }
  }
  return bad;
}

// Data export: the clubs I own or joined, my requests, and the messages I sent in each club chat.
export async function exportLines() {
  const L = [], ids = [...new Set([...(S().kclubs || []), ...(S().kasks || [])])], d = v => { const t = KC.ms_(v); return t ? new Date(t).toLocaleString('en-IN') : ''; };
  for (const id of ids) {
    const c = await fb().get(P(id)).catch(() => null); if (!c) continue;
    const m = await fb().get(`${P(id)}/members/${me()}`).catch(() => null), a = m ? null : await fb().get(`${P(id)}/asks/${me()}`).catch(() => null);
    L.push('• ' + c.name + '  [' + (c.by === me() ? 'owner' : m ? 'member' : a ? 'requested' : 'not a member') + ']' + (m && m.at ? '  joined ' + d(m.at) : ''));
    if (m || c.by === me()) { const ms = await fb().list(`${P(id)}/messages`, { where: [['from', '==', me()]], limit: 500 }).catch(() => []); ms.forEach(x => L.push('    ' + d(x.at) + ': ' + x.text));
      const ps = await fb().list(`${P(id)}/posts`, { where: [['from', '==', me()]], limit: 30 }).catch(() => []); ps.forEach(x => L.push('    Post ' + d(x.at) + ': ' + x.text + (x.photo ? ' [photo]' : '')));
      (await CH6.exportLines(id)).forEach(x => L.push(x)); }
  }
  return L;
}

// ---------------- start a club (spec 38): basics, meeting point, who can join ----------------
const blank = () => { return { step: 1, name: '', kind: 'run', about: '', mode: 'open', rules: KC.DEFAULT_RULES, lat: null, lng: null, areaName: '', place: '' }; }; // v5.8.0 (owner): no location is filled in for you
REG.clicks.kcnew = async () => {
  if (!online()) { toast('Needs internet to start a community.'); return; }
  ks.f = blank(); ks.fshow = false; push({ p: 'kcnew' });
};
const bad = t => A().hasBadWords(t) || A().badName(t);
function errs() { const f = ks.f, e = KC.checkForm(f); if (!e.name && bad(f.name)) e.name = KC.nameHelp(A().badName(f.name) && /(kinnfit|kinn ?team|(^|[^a-z])(official|admin|moderator|support)s?([^a-z]|$))/i.test(f.name) ? 'official' : 'words', f.name, f.areaName); if (!e.about && f.about && A().hasBadWords(f.about)) e.about = 'Please keep it friendly.'; if (!e.about && KC.hasPhone(f.about)) e.about = 'Please don’t put a phone number here. Everyone nearby can see this.'; if (A().hasBadWords(f.rules) || KC.hasPhone(f.rules)) e.rules = 'Please keep the rules friendly, with no phone numbers.'; if (!e.place && bad(f.place)) e.place = 'Please describe the place differently.'; return e; }
const STEP_KEYS = { 1: ['name', 'kind', 'about'], 2: ['area', 'place'], 3: ['mode', 'rules'] };
const fe = (e, k) => e[k] ? `<span class="k-error" id="kf_${k}-e" role="alert">${icon('alert', 16)}<span>${esc(e[k])}</span></span>` : '';
const inp = (k, label, o = {}) => `<div class="k-field"><label class="k-label" for="kf_${k}">${esc(label)}</label>${o.area ? `<textarea class="k-input" id="kf_${k}" rows="3" maxlength="${o.max}" data-kcin="kf_${k}" placeholder="${esc(o.ph || '')}">${esc(ks.f[k])}</textarea>` : `<input class="k-input" id="kf_${k}" maxlength="${o.max}" value="${esc(ks.f[k])}" data-kcin="kf_${k}" placeholder="${esc(o.ph || '')}" autocomplete="off"${o.e[k] ? ` aria-invalid="true" aria-describedby="kf_${k}-e"` : ''}>`}${o.help && !o.e[k] ? `<span class="k-help">${esc(o.help)}</span>` : ''}${fe(o.e, k)}</div>`;
['name', 'about', 'place', 'rules'].forEach(k => { REG.inputs['kf_' + k] = v => { if (ks.f) ks.f[k] = v; }; });
REG.inputs.kf_kind = v => { if (ks.f) { ks.f.kind = v; draw(); } };
REG.inputs.kf_mode = v => { if (ks.f) { ks.f.mode = v; draw(); } };
REG.views.kcnew = () => {
  const f = ks.f; if (!f) return page('Start a community', '');
  const e = ks.fshow ? errs() : {}, n = f.step;
  let body = '';
  if (n === 1) body = `${inp('name', 'Community name', { max: 40, ph: 'Cubbon Park Runners', e })}
    <fieldset class="k3-fs k5-kinds"><legend class="k-label">What is it about?</legend><div class="k5-tiles">${K.KINDS.map(k => `<label class="k5-tile k-block--${k[3]}${f.kind === k[0] ? ' is-on' : ''}"><input type="radio" name="kfk" value="${k[0]}" data-kcin="kf_kind"${f.kind === k[0] ? ' checked' : ''}><span class="k5-tilei" aria-hidden="true">${icon(k[2], 26)}</span><span>${esc(k[1])}</span></label>`).join('')}</div>${fe(e, 'kind')}</fieldset>
    ${inp('about', 'About (optional)', { max: 200, area: true, ph: 'Easy 5k every Sunday, all paces welcome.', e })}
    ${CV.coverFieldHTML(f.cover, act('kccoverpick'), act('kccoverx'))}`;
  if (n === 2) body = `<div class="k-banner" role="note">${icon('info', 20)}<span class="k-banner-main"><span>Pick a public place like a park gate, gym or cafe. Never a home.</span></span></div>
    <div class="k4-actions">${small('Pick an area', 'kcarea', { icon: 'search' })}${small(ks.locating ? 'Finding you…' : 'Use my location', 'kcloc', { icon: 'map-pin', dis: ks.locating })}</div>
    <p class="k5-chip" role="status">${icon('eye', 16)} ${esc(f.areaName ? 'Others see: ' + f.areaName : 'No location yet. Pick an area or use your location.')}</p>${fe(e, 'area')}
    ${inp('place', 'Where do you meet?', { max: 80, ph: 'Cubbon Park, Bal Bhavan gate', help: 'Only members see this.', e })}`;
  if (n === 3) body = `<fieldset class="k3-fs"><legend class="k-label">Who can join?</legend><div class="k-list">${KC.MODES.map(m => `<label class="k-row kc-radio"><input type="radio" name="kfm" value="${m[0]}" data-kcin="kf_mode"${f.mode === m[0] ? ' checked' : ''}><span class="k-row-main">${esc(m[1])}<small>${esc(m[2])}</small></span></label>`).join('')}</div>${fe(e, 'mode')}</fieldset>
    ${inp('rules', 'House rules', { max: KC.RULES_MAX, area: true, help: 'People read these before they join. One per line.', e })}
    <div class="k-card kc-review"><h3 class="k-group-title">Check your community</h3><p><b>${esc(f.name)}</b> · ${esc(K.kindOf(f.kind)[1])}</p>${f.about ? `<p class="k-help">${esc(f.about)}</p>` : ''}<p class="k-help">${icon('map-pin', 14)} ${esc(f.areaName)} · members see “${esc(f.place)}”</p></div>
    <p class="k-help">Communities are free and hold up to ${KC.MAX_MEMBERS} people. You can own up to ${ownMax()}. You choose who posts in Settings, and you can remove anyone.</p>${ks.ferr ? banner('error', 'alert', esc(ks.ferr)) : ''}`;
  return page(['', 'Name your community', 'Where do you meet?', 'Who can join?'][n], `<p class="k-help k5-step">Step ${n} of 3</p>${!online() ? banner('warn', 'wifi-off', 'Needs internet to start a community.') : ''}${body}
    <div class="k4-stack k5-nav">${btn(n === 3 ? (ks.fbusy ? 'Starting…' : 'Start community') : 'Continue', n === 3 ? 'kcpublish' : 'kcnext', { dis: ks.fbusy })}${ghost(n === 1 ? 'Cancel' : 'Back', 'kcprev')}</div>`, { noBack: true, right: ibtn('close', 'Close', 'kcclose') });
};
const grab = () => ['name', 'about', 'place', 'rules'].forEach(k => { const el = document.getElementById('kf_' + k); if (el && ks.f) ks.f[k] = el.value; });
REG.clicks.kcnext = () => { grab(); const e = errs(), bad1 = STEP_KEYS[ks.f.step].filter(k => e[k]); if (bad1.length) { ks.fshow = true; draw(); const el = document.getElementById('kf_' + bad1[0]); if (el) el.focus(); return; } ks.fshow = false; ks.f.step++; draw(); };
REG.clicks.kcprev = () => { grab(); if (ks.f.step === 1) { REG.clicks.kcclose(); return; } ks.f.step--; ks.fshow = false; draw(); };
REG.clicks.kcclose = async () => { grab(); const f = ks.f; if (f && (f.name || f.about || f.place) && !(await confirmDialog({ title: 'Discard this community?', body: 'What you filled in will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', danger: true }))) return; ks.f = null; ks.ferr = ''; pop(); };
REG.clicks.kccoverpick = () => { grab(); const f = ks.f; if (!f) return; BU.openBanner(A(), { name: f.name, suggest: f.areaName, kind: f.kind }, d => { if (ks.f) { ks.f.cover = d; draw(); } }); }; // v5.7.0: banner or photo
REG.clicks.kccoverx = () => { grab(); if (ks.f) { delete ks.f.cover; draw(); } };
// The owner adds, changes or removes the cover from the community page.
const saveCover = async (id, v) => { const c = ks.byId[id]; if (!c) return; try { await fb().update(P(id), { cover: v === null ? fb().delField() : v }); if (v === null) delete c.cover; else c.cover = v; draw(); toast(v === null ? 'Cover removed.' : 'Cover updated.'); } catch (e) { toast('Couldn’t save the cover. Try again.'); } };
REG.clicks.kccoveredit = b => { const id = b.dataset.id, c = ks.byId[id]; if (!c) return; BU.openBanner(A(), { name: c.name, suggest: c.area, kind: c.kind }, d => saveCover(id, d)); }; // v5.7.0
REG.clicks.kccoverdel = async b => { const id = b.dataset.id; if (await confirmDialog({ title: 'Remove the cover photo?', body: 'The community shows its icon again.', confirmLabel: 'Remove', cancelLabel: 'Keep', danger: true })) saveCover(id, null); };
REG.clicks.kcarea = () => { grab(); cs.areaQ = ''; openSheet({ t: 'kcarea' }); };
REG.sheets.kcarea = () => {
  const list = searchAreas(cs.areaQ);
  return sheet('Pick an area', `<div class="k-field"><label class="k-label" for="clq">Search an area or city</label><input class="k-input" id="clq" type="search" data-kcin="clq" value="${esc(cs.areaQ)}" placeholder="Koramangala, Bandra, Salt Lake" autocomplete="off"></div>
    ${list.length ? `<div class="k-list">${list.map(a => `<button type="button" class="k-row is-link" ${act('kcareago', { lat: a[2], lng: a[3] })}>${icon('map-pin', 20)}<span class="k-row-main">${esc(a[0])}<small>${esc(a[1])}</small></span></button>`).join('')}</div>` : '<p class="k-help">No area matches. Try a nearby city.</p>'}`);
};
REG.clicks.kcareago = b => { const f = ks.f; f.lat = +b.dataset.lat; f.lng = +b.dataset.lng; const a = nearestArea(f.lat, f.lng); if (a) f.areaName = 'Near ' + a.area[0] + ', ' + a.area[1]; closeSheet(); };
REG.clicks.kcloc = async () => {
  grab(); ks.locating = true; draw();
  try { const p = await A().getPos(), f = ks.f; f.lat = p.latitude; f.lng = p.longitude; const a = nearestArea(f.lat, f.lng); if (a) f.areaName = 'Near ' + a.area[0] + ', ' + a.area[1]; }
  catch (e) { toast('Location is blocked for KinnFit. Pick an area instead.'); }
  ks.locating = false; draw();
};
const ownMax = () => (A().isAdminUser && A().isAdminUser() ? 30 : 3); // v5.6.2: the owner account seeds up to 30 (rules allow it)
async function freeClubId() {
  // v5.7.0: check every slot at once (one by one made the owner's 20th community take seconds); the first free one wins.
  const ids = Array.from({ length: ownMax() }, (_, i) => me() + '_' + (i + 1)), got = await Promise.all(ids.map(id => fb().get(P(id)).catch(() => undefined)));
  const i = got.findIndex(c => c === null); return i < 0 ? '' : ids[i];
}
REG.clicks.kcpublish = async () => {
  grab(); const e = errs(); if (Object.keys(e).length) { ks.fshow = true; ks.f.step = [1, 2, 3].find(n => STEP_KEYS[n].some(k => e[k])); draw(); return; }
  ks.fbusy = true; ks.ferr = ''; draw();
  try {
    const id = await freeClubId(); if (!id) { ks.ferr = 'You already own ' + ownMax() + ' communities. Delete one to start another.'; ks.fbusy = false; draw(); return; }
    await fb().del(`${P(id)}/members/${me()}`).catch(() => {}); // a leftover from an earlier club in this slot
    // v5.0.2 (owner): names are unique. Check first so the person gets a clear message (the rules refuse it anyway).
    const held = await fb().get(KC.NAMES + '/' + KC.nameKey(ks.f.name)).catch(() => undefined);
    if (held && held.cid !== id) { ks.f.nameTaken = ks.f.name; ks.fshow = true; ks.fbusy = false; ks.f.step = 1; draw(); const el = document.getElementById('kf_name'); if (el) el.focus(); return; }
    if (held && held.cid === id) await fb().del(KC.NAMES + '/' + KC.nameKey(ks.f.name)).catch(() => {}); // left by an earlier club in this slot
    await fb().batch(KC.createOps(id, KC.build(ks.f, { me: me(), name: A().myName() }), me(), fb()));
    listAdd('kclubs', id); ks.f = null; ks.fbusy = false; pop(); ks.nearAt = 0; loadNear(true);
    toast('Your community is live. People nearby can find it now.'); A().announce('Your community is live.'); openKClub(id);
  } catch (err) { console.warn(err); ks.fbusy = false; ks.ferr = denied(err) ? 'That couldn’t be saved. Check the details and try again.' : 'Couldn’t start the community. Check your connection and try again.'; draw(); }
};

// ---------------- events from a club ----------------
// v5.6.1: owners and admins always; members too when the owner allows it (Settings > Who can add events).
export const canHost = c => !!c && (KC.isMod(CO.roleOf(c)) || ((c.by === me() || (S().kclubs || []).includes(c.id)) && KC.may(KC.settingsOf(c).host, CO.roleOf(c) || 'member')));
REG.clicks.kcevent = async b => { if (st.sheet) closeSheet(); const c = ks.byId[b.dataset.id]; if (!c || !canHost(c)) return;
  if (!ks.det[c.id]) ks.det[c.id] = await fb().get(`${P(c.id)}/private/detail`).catch(() => null); // from + the meeting point isn't loaded yet
  H.startHosting({ forClub: c.id, club: clubSeed(c) }); };
// v5.6.0 (owner): a community event starts from the community: its name, kind, area and members-only meeting point.
const clubSeed = c => { const d = ks.det[c.id] || {}; return { name: c.name, kind: c.kind, lat: c.lat, lng: c.lng, area: c.area ? String(c.area) : '', place: d.place || '', plat: d.plat, plng: d.plng, cover: c.cover || '' }; }; // v5.7.0 (S3): the event starts with the community's banner
// v5.6.0 (owner): every event belongs to a community. "Host an event" (the + sheet, Your events) asks which one.
export async function pickHost() {
  if (!online()) { toast('Needs internet to host an event.'); return; }
  const ids = S().kclubs || [];
  await loadMine().catch(() => null);
  await Promise.all(ids.filter(id => ks.byId[id] && ks.byId[id].by !== me() && !ks.my[id]).map(id => loadMy(id).catch(() => null)));
  const can = ids.map(id => ks.byId[id]).filter(c => visible(c) && canHost(c));
  if (can.length === 1) { REG.clicks.kcevent({ dataset: { id: can[0].id } }); return; }
  openSheet({ t: 'kchostpick' });
}
export const hostable = () => (S().kclubs || []).map(id => ks.byId[id]).filter(c => visible(c) && canHost(c));
REG.sheets.kchostpick = () => {
  const can = hostable(), inAny = (S().kclubs || []).length > 0;
  if (!can.length) return sheet('Host an event', `<p class="k-help">${inAny ? 'Events live inside a community. In your communities only the owner and admins add events (owners can change that in Settings), so start your own to host.' : 'Events live inside a community, so the people you run with see them. Start one first; it takes three short steps.'}</p>
    <div class="k4-stack">${btn('Start a community', 'kchostnew', { icon: 'plus' })}${inAny ? '' : ghost('Find communities', 'kchostfind')}</div>`);
  return sheet('Which community is it for?', `<div class="k-list">${can.map(c => `<button type="button" class="k-row is-link" ${act('kcevent', { id: c.id })}>${icon('users', 22)}<span class="k-row-main">${esc(c.name)}<small>${esc(K.kindOf(c.kind)[1])} · ${c.n} ${c.n === 1 ? 'member' : 'members'}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`).join('')}</div>
    <p class="k-help">Its members see the event first. Want a new group? ${'<button type="button" class="k-linkbtn" ' + act('kchostnew') + '>Start a community</button>'}</p>`);
};
REG.clicks.kchostfind = () => { closeSheet(); cs.seg = 'discover'; const t = document.querySelector('#tabs [data-tab="people"]'); if (t) t.click(); else redraw(); };
REG.clicks.kchostnew = () => { closeSheet(); REG.clicks.kcnew(); };
// v5.6.0: the community an event belongs to (from the communities I can see), for "Part of …" on the event page.
export const kcById = id => (id && visible(ks.byId[id]) ? ks.byId[id] : null);
export const communityOf = eid => { if (!eid) return null; for (const c of Object.values(ks.byId)) if (c && visible(c) && (c.evs || []).some(e => e.id === eid)) return c; return null; };
// Called by p5h.js after an event made from a club is published: it goes on the club's list.
export async function linkEvent(cid, ev) {
  const c = ks.byId[cid] || await getK(cid).catch(() => null); if (!c || !canHost(c)) return;
  const mod = KC.isMod(CO.roleOf(c)), cur = c.evs || [];
  if (!mod && cur.length >= KC.MAX_EVS) toast('The event is live, but the community’s list is full. Ask an admin to clear old events.');
  else {
    const evs = mod ? KC.addEvent(cur, KC.evOf(ev), Date.now()) : cur.concat([KC.evOf(ev)]); // v5.6.1: the rules let a member only add theirs at the end
    try { await fb().update(P(cid), { evs }); c.evs = evs; } catch (e) { toast('The event is live, but couldn’t be added to the community.'); }
  }
  tellMembers(c, ev).catch(e => console.warn('kc notices', e));
}
// v5.6.1: one notice per current member (id kcev_<event>_<me>; the rules allow it for 30 minutes after the event is made).
// Written straight to each inbox: sendNotif would also save every path on my profile (up to 200 writes).
async function tellMembers(c, ev) {
  await loadMems(c);
  const ids = (ks.mems[c.id] || []).map(m => m.id).filter(u => u && u !== me() && !blocked().includes(u));
  if (!ids.length) return;
  const text = `added an event in ${c.name}: ${String(ev.title || '').trim()}, ${A().planTime(KC.ms_(ev.when))}`.slice(0, 140), from = me(), fromName = A().myName().slice(0, 40);
  for (let i = 0; i < ids.length; i += 20) await Promise.allSettled(ids.slice(i, i + 20).map(u => fb().set(`notifs/${u}/items/kcev_${ev.id}_${from}`, { from, fromName, kind: 'club_kcev', text, ref: 'hud:' + ev.id, at: fb().now() })));
  NP.ring(ids.map(u => [u, `kcev_${ev.id}_${from}`])); // v6.1.0
}

REG.linkKClubEvent = linkEvent;
// v5.0.5: after the host edits or cancels an event, the communities that list it follow (they kept the old name and time).
REG.syncKClubEvent = async (id, ev) => {
  for (const cid of (S().kclubs || [])) {
    const c = await getK(cid).catch(() => null); if (!c) continue;
    const evs = KC.changeEvent(c.evs, id, ev); if (!evs) continue;
    if (c.by !== me() && !ks.my[cid]) await loadMy(cid);
    if (!KC.isMod(CO.roleOf(c))) continue;
    try { await fb().update(P(cid), { evs }); c.evs = evs; } catch (e) { console.warn('kclub event', e); }
  }
};

// ---------------- requests (spec 40), members, invites ----------------
REG.clicks.kcreqs = async b => { const c = ks.byId[b.dataset.id]; if (!c) return; push({ p: 'kcreqs', id: c.id, load: true }); let okd = true; ks.asks[c.id] = await fb().list(`${P(c.id)}/asks`, { limit: 100 }).catch(() => { okd = false; return ks.asks[c.id] || []; });
  if (okd) notes().filter(n => n.kind === 'club_kcask' && n.ref === 'kclub:' + c.id && !ks.asks[c.id].some(a => a.id === n.from && !a.ok)).forEach(n => dropNote(n.id)); // answered or withdrawn
  const t = top(); if (t && t.p === 'kcreqs') { t.load = false; draw(); } };
// From the Inbox: the community may not be loaded yet.
REG.clicks.kcreqopen = async b => { const id = b.dataset.id, c = ks.byId[id] || await getK(id).catch(() => undefined); if (c === undefined) { toast('Couldn’t load it. Check your connection and try again.'); return; } if (!c) { toast('That community isn’t available any more.'); notes().filter(n => n.kind === 'club_kcask' && n.ref === 'kclub:' + id).forEach(n => dropNote(n.id)); redraw(); return; } REG.clicks.kcreqs({ dataset: { id } }); };
REG.views.kcreqs = t => {
  const c = ks.byId[t.id]; if (!c) return page('Requests', '');
  const l = (ks.asks[c.id] || []).filter(a => !blocked().includes(a.id));
  const row = a => `<div class="k-row k-row--static k4-req">${face(a.id, 40, a.name)}<span class="k-row-main">${esc(first(a.name))}<small>${a.ok ? 'Approved. They can join now.' : A().getSocial().friends.includes(a.id) ? 'In your crew' : 'Asked to join'}</small></span><span class="k4-reqbtns">${a.ok ? '' : small('Approve', 'kcapprove', { d: { id: c.id, uid: a.id }, dis: !online() })}${small(a.ok ? 'Withdraw' : 'Decline', 'kcdecline', { d: { id: c.id, uid: a.id }, dis: !online() })}<button type="button" class="k-iconbtn" ${act('kcpmore', { id: c.id, uid: a.id, ask: '1' })} aria-label="More for ${esc(first(a.name))}">${icon('more', 22)}</button></span></div>`;
  return page('Join requests', `${t.load ? '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>' : l.length ? `<div class="k-list">${l.map(row).join('')}</div><p class="k-help">We tell people when you approve them. Then they tap Join.</p>` : empty('users', 'No requests', 'When someone asks to join, they show up here.')}`);
};
REG.clicks.kcapprove = async b => { const id = b.dataset.id, a = (ks.asks[id] || []).find(x => x.id === b.dataset.uid); if (!a) return; try { await fb().update(`${P(id)}/asks/${a.id}`, { ok: true }); a.ok = true; tellOne(a.id, 'club_kcok', ks.byId[id], 'approved you to join ' + ks.byId[id].name); dropNote(kcNid('club_kcask', id, a.id)); toast(first(a.name) + ' is approved.'); } catch (e) { toast('Couldn’t approve. Try again.'); } draw(); };
REG.clicks.kcdecline = async b => { const id = b.dataset.id, u = b.dataset.uid; try { await fb().del(`${P(id)}/asks/${u}`); ks.asks[id] = (ks.asks[id] || []).filter(x => x.id !== u); dropNote(kcNid('club_kcask', id, u)); fb().del(`notifs/${u}/items/${kcNid('club_kcok', id, me())}`).catch(() => {}); toast('Request declined. They aren’t told why.'); } catch (e) { toast('Couldn’t decline. Try again.'); } draw(); };
REG.clicks.kcmembers = async b => { const c = ks.byId[b.dataset.id]; if (!c) return; const t = { p: 'kcmembers', id: c.id, load: !ks.mems[c.id] }; push(t); await loadMems(c); t.load = false; if (top() === t) draw(); };
REG.views.kcmembers = t => {
  const c = ks.byId[t.id]; if (!c) return page('Members', ''); const l = ks.mems[c.id] || [];
  if (t.load) return page('Members', '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>');
  return page('Members', `<p class="k-help">${c.n} of ${KC.MAX_MEMBERS} places taken${c.by === me() ? '. Tap someone to make them a mentor or an admin' : ''}.</p><div class="k-list">${l.map(m => `<button type="button" class="k-row is-link" ${act('kcpmore', { id: c.id, uid: m.id })}${m.id === me() ? ' disabled' : ''}>${face(m.id, 40, m.name)}<span class="k-row-main">${esc(m.name)}<small>${KC.roleLabel(m.role) ? KC.roleLabel(m.role) : m.id === me() ? 'You' : 'Joined ' + esc(A().planTime(KC.ms_(m.at)).split(',')[0])}</small></span><span class="k-row-end">${m.id === me() ? '' : icon('more', 22)}</span></button>`).join('')}</div>`);
};
REG.clicks.kcpmore = b => { if (b.dataset.uid !== me()) openSheet({ t: 'kcperson', id: b.dataset.id, uid: b.dataset.uid, ask: b.dataset.ask === '1', n: b.dataset.n || '' }); };
REG.sheets.kcperson = s => {
  const c = ks.byId[s.id]; if (!c) return ''; const a = s.ask ? (ks.asks[c.id] || []).find(x => x.id === s.uid) : null, n = a ? first(a.name) : s.n || nameOf(c, s.uid), own = c.by === me();
  const m = (ks.mems[c.id] || []).find(x => x.id === s.uid), rr = (v, ic, t2, sub) => m && (m.role || 'member') !== v ? navRow(ic, t2, sub, 'kcrole', { id: c.id, uid: s.uid, v }) : '';
  const roles = own && !s.ask && m && m.role !== 'owner' ? rr('admin', 'shield', 'Make admin', 'Can remove posts, pin and add events') + rr('mentor', 'star', 'Make mentor', 'Can post when you limit who posts') + rr('member', 'user', 'Make ordinary member', '') : '';
  return sheet(n, `<div class="k-list">${roles}${navRow('flag', 'Report ' + n, '', 'kcreportp', { id: c.id, uid: s.uid })}<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: s.uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(n)}</span></button>
    ${own && !s.ask && s.uid !== c.by ? `<button type="button" class="k-row k-row--danger is-link" ${act('kcremove', { id: c.id, uid: s.uid })}>${icon('trash', 22)}<span class="k-row-main">Remove from community<small>They can’t join again</small></span></button>` : ''}</div>`);
};
REG.clicks.kcreportp = b => { const c = ks.byId[b.dataset.id]; if (!c) return; st.sheet = null; openReport({ title: 'Report ' + nameOf(c, b.dataset.uid), chat: 'profile', msg: b.dataset.uid, about: b.dataset.uid, text: 'Member of the community ' + c.name }); };
REG.clicks.kcrole = async b => {
  const { id, uid, v } = b.dataset, m = (ks.mems[id] || []).find(x => x.id === uid); if (!m) return; closeSheet();
  // v5.3.0 (audit F2): a role change was one tap from the feed. Ask first.
  const nm = first(m.name || 'them'), what = v === 'admin' ? { t: 'Make ' + nm + ' an admin?', b: 'Admins can remove posts, pin and add events.', l: 'Make admin' } : v === 'mentor' ? { t: 'Make ' + nm + ' a mentor?', b: 'Mentors can post when you limit who posts.', l: 'Make mentor' } : { t: 'Make ' + nm + ' an ordinary member?', b: 'They lose their admin or mentor tools.', l: 'Make member' };
  if (!(await confirmDialog({ title: what.t, body: what.b, confirmLabel: what.l, cancelLabel: 'Cancel' }))) return;
  try { await fb().update(`${P(id)}/members/${uid}`, { role: v }); m.role = v; tellOne(uid, 'club_kcrole', ks.byId[id], (v === 'member' ? 'made you an ordinary member of ' : v === 'admin' ? 'made you an admin of ' : 'made you a mentor in ') + ks.byId[id].name); toast(m.name + (v === 'member' ? ' is an ordinary member now.' : ' is ' + (v === 'admin' ? 'an admin' : 'a mentor') + ' now.')); } catch (e) { toast('Couldn’t save. Try again.'); } draw();
};
REG.clicks.kcremove = async b => {
  const c = ks.byId[b.dataset.id], u = b.dataset.uid; if (!c) return; const n = nameOf(c, u); st.sheet = null; draw();
  if (!(await confirmDialog({ title: 'Remove ' + n + '?', body: 'They lose access to the meeting point and chat, can’t join again, and are told.', confirmLabel: 'Remove', cancelLabel: 'Keep', danger: true }))) return;
  try { await CH6.dropScores(c.id, u); await fb().batch(KC.removeOps(c.id, u, fb())); ks.mems[c.id] = (ks.mems[c.id] || []).filter(m => m.id !== u); c.n = Math.max(1, c.n - 1);
    let evNote = ''; // D-04 review: a failed read or cancel is said, never swallowed
    { const rows = await fb().list('huddles', { where: [['kc', '==', c.id]], limit: 50 }).catch(e => { console.warn('kcremove events read', e); return null; }); // their events here end too
      if (!rows) evNote = ' We couldn’t check their events here. Cancel any they host from the event page.';
      else { const evs = KC.liveHosted(rows, c.id, u, Date.now());
        if (evs.length) { const ok = await fb().batch(KC.hostOffOps(evs, fb())).then(() => true, e => { console.warn('kcremove events cancel', e); return false; });
          if (!ok) evNote = ' Couldn’t cancel their events. Cancel them from the event page.'; else for (const h of evs) if (REG.syncKClubEvent) await REG.syncKClubEvent(h.id, null).catch(() => {}); } } }
    tellOne(u, 'club_kcout', c, 'removed you from ' + c.name); toast(n + ' was removed.' + evNote); } catch (e) { toast('Couldn’t remove. Try again.'); }
  draw();
};
// v6.3.0 (C2): blocking someone takes them out of every community you own, as the block screen says (they can't see your
// posts or join your Clubs). They are not told and get no "can't join again" note: the block itself stops them rejoining.
export const ownedIds = (list, uid) => (list || []).filter(id => typeof id === 'string' && id.startsWith(uid + '_'));
export async function dropBlocked(uid) {
  let n = 0;
  for (const id of ownedIds(S().kclubs, me())) {
    try {
      const c = await fb().get(P(id)); if (!c || c.by !== me()) continue;
      const m = await fb().get(`${P(id)}/members/${uid}`); if (!m || KC.staleMember(m, c)) continue;
      await CH6.dropScores(id, uid).catch(() => {});
      await fb().batch(KC.leaveOps(id, uid, fb()));
      if (ks.mems[id]) ks.mems[id] = ks.mems[id].filter(x => x.id !== uid);
      if (ks.byId[id]) ks.byId[id].n = Math.max(1, (ks.byId[id].n || 1) - 1);
      n++;
    } catch (e) { /* try the next one */ }
  }
  return n;
}
// v5.7.0 (owner): Invite, from the community page. Everyone in it can share a link; the owner also gets a short join code
// (friends type it in Club search) and can invite friends directly (they get a notice).
REG.clicks.kcinvite = async b => {
  const c = ks.byId[b.dataset.id]; if (!c) return; const own = c.by === me();
  openSheet({ t: 'kcinvite', id: c.id, sent: [], code: '', cbusy: own });
  if (own) loadInviteCode(c);
  if (own && !ks.mems[c.id]) { await loadMems(c); draw(); }
};
async function loadInviteCode(c) {
  const s = () => (st.sheet && st.sheet.t === 'kcinvite' && st.sheet.id === c.id ? st.sheet : null);
  let code = '';
  try { const hit = (await fb().list('kcodes', { where: [['by', '==', me()]], limit: 30 })).find(r => r.cid === c.id && KC.CODE_RE.test(r.id)); code = hit ? hit.id : ''; } catch (e) { /* none yet */ }
  if (!code && online()) for (let n = 0; n < 4 && !code; n++) { const t = KC.makeCode(); try { await fb().set('kcodes/' + t, { cid: c.id, by: me(), at: fb().now() }); code = t; } catch (e) { /* taken: try another */ } }
  const sh = s(); if (sh) { sh.code = code; sh.cbusy = false; draw(); }
}
REG.sheets.kcinvite = s => {
  const c = ks.byId[s.id]; if (!c) return ''; const own = c.by === me(), link = KC.inviteLink((window.KNative?window.KNative.origin():location.origin), c.id);
  const share = `<section class="kc-inv" aria-labelledby="kcinvl"><h3 class="k-group-title" id="kcinvl">${icon('link', 16)} Share a link</h3><p class="k-help">Anyone with the link sees ${esc(c.name)} and can ${c.mode === 'open' ? 'join' : c.mode === 'ask' ? 'ask to join' : 'ask you for an invite'}.</p>
    <div class="kc-invlink"><span>${esc(link.replace(/^https?:\/\//, ''))}</span></div>
    <div class="k4-actions">${typeof navigator !== 'undefined' && navigator.share ? small('Share', 'kcinvshare', { icon: 'share', d: { id: c.id } }) : ''}${small('Copy link', 'kcinvcopy', { icon: 'copy', d: { id: c.id } })}</div></section>`;
  if (!own) return sheet('Invite to ' + c.name, share + `<p class="k-help">Only the owner can invite friends directly or make a join code.</p>`);
  const code = `<section class="kc-inv" aria-labelledby="kcinvc"><h3 class="k-group-title" id="kcinvc">${icon('key', 16)} Join code</h3>${s.cbusy ? '<div class="k-skel k-skel--line"></div>' : s.code ? `<p class="kc-code" aria-label="Join code ${esc(s.code.split('').join(' '))}">${esc(s.code)}</p><p class="k-help">Friends type this code in Club search to find ${esc(c.name)}.</p><div class="k4-actions">${small('Copy code', 'kccodecopy', { icon: 'copy', d: { id: c.id } })}</div>` : `<p class="k-help">${online() ? 'Couldn’t make a code. Try again.' : 'Needs internet to make a code.'}</p>`}</section>`;
  const inIds = (ks.mems[c.id] || []).map(m => m.id), fr = A().friendRows().filter(x => !blocked().includes(x.id) && !inIds.includes(x.id)), sent = s.sent || [];
  const friends = `<section class="kc-inv" aria-labelledby="kcinvf"><h3 class="k-group-title" id="kcinvf">${icon('users', 16)} Invite friends directly</h3>${fr.length ? `<div class="k-list">${fr.map(x => `<div class="k-row k-row--static">${face(x.id, 40, x.p.name)}<span class="k-row-main">${esc(x.p.name)}</span>${small(sent.includes(x.id) ? 'Invited' : 'Invite', 'kcinv', { d: { id: c.id, uid: x.id }, dis: sent.includes(x.id) || !online() })}</div>`).join('')}</div><p class="k-help">They get a notice and can join straight away.</p>` : '<p class="k-help">No friends left to invite. Share the link or code instead.</p>'}</section>`;
  return sheet('Invite to ' + c.name, share + code + friends);
};
REG.clicks.kcinvcopy = async b => { const c = ks.byId[b.dataset.id]; if (c) toast(await copyText(KC.inviteLink((window.KNative?window.KNative.origin():location.origin), c.id)) ? 'Link copied.' : 'Couldn’t copy.'); };
REG.clicks.kcinvshare = async b => { const c = ks.byId[b.dataset.id]; if (!c) return; try { await navigator.share({ title: c.name + ' on KinnFit', text: 'Join ' + c.name + ' on KinnFit', url: KC.inviteLink((window.KNative?window.KNative.origin():location.origin), c.id) }); } catch (e) { /* closed */ } };
REG.clicks.kccodecopy = async () => { const s = st.sheet; if (s && s.code) toast(await copyText(s.code) ? 'Code copied.' : 'Couldn’t copy.'); };
REG.clicks.kcinv = async b => {
  const s = st.sheet, c = ks.byId[b.dataset.id], u = b.dataset.uid; if (!s || !c) return;
  try {
    if (c.mode === 'invite') await fb().set(`${P(c.id)}/invites/${u}`, { byName: first(A().myName()), at: fb().now() });
    await A().sendNotifStrict(u, 'kcinv_' + c.id + '_' + me(), { kind: 'kcinvite', text: c.name.slice(0, 80), ref: 'kclub:' + c.id });
    s.sent = (s.sent || []).concat([u]); draw();
  } catch (e) { toast('Couldn’t send the invite.'); }
};

// ---------------- owner dashboard (spec 37) ----------------
REG.clicks.kcdash = async b => {
  const c = ks.byId[b.dataset.id]; if (!c) return; const t = { p: 'kcdash', id: c.id, load: true }; push(t);
  await Promise.all([loadInside(c), loadMems(c)]); const past = KC.pastEvs(c, Date.now());
  await Promise.all(past.map(e => X.getClub(e.id).catch(() => {}))); // D-28: know which ones were cancelled
  t.past = (await Promise.all(past.map(e => X.getDet(e.id)))).map((d, i) => Object.assign(d ? { going: d.going || [], checked: d.checked || [] } : { going: [], checked: [] }, { off: evOff(past[i].id) }));
  t.load = false; if (top() === t) draw();
};
REG.views.kcdash = t => {
  const c = ks.byId[t.id]; if (!c) return page('Dashboard', '');
  if (t.load) return page('Dashboard', '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>');
  const d = KC.dashStats({ members: ks.mems[c.id] || [], past: t.past || [], asks: (ks.asks[c.id] || []).filter(a => !a.ok).length, now: Date.now() });
  const tile = (n, l, sub) => `<div class="k-card kc-stat"><b>${n == null ? '–' : esc(String(n))}</b><span>${esc(l)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  return page('Dashboard', `<h2 class="k-group-title">${esc(c.name)}</h2><div class="kc-stats">${tile(d.members, 'Members', d.newWeek ? '+' + d.newWeek + ' this week' : '')}${tile(d.held, 'Recent events')}${tile(d.avgGoing, 'Going per event')}${tile(d.showRate == null ? null : d.showRate + '%', 'Showed up', d.showRate == null ? 'Use check-in at events' : 'Of people going')}</div>
    ${d.asks ? banner('', 'users', `<b>${d.asks}</b> waiting to join.`, small('See requests', 'kcreqs', { d: { id: c.id } })) : ''}
    <p class="k-help">Worked out on your phone from your community’s members and your last ${KC.MAX_EVS} events. Only you see this.</p>`);
};

// ---------------- club chat (members and owner, text only) ----------------
const MSG_LIMIT = 30; // v4.6.0: 30 at a time, with Show earlier (it was 60 on every open)
REG.clicks.kcchat = b => {
  const c = ks.byId[b.dataset.id]; if (!c || !inside(c)) { toast('Only members can chat.'); return; }
  const t = { p: 'kcchat', id: c.id, msgs: [], loaded: false, out: [] }; push(t);
  t.lim = MSG_LIMIT; listen(t);
};
function listen(t) {
  try { t.un && t.un(); } catch (e) { /* gone */ }
  t.un = fb().watch(`${P(t.id)}/messages`, { orderBy: ['at', 'desc'], limit: t.lim }, rows => { t.more = rows.length >= t.lim; t.msgs = rows.reverse(); t.loaded = true; patch(t); }, () => { t.fail = true; t.loaded = true; patch(t); });
}
REG.clicks.kcearlier = () => { const t = top(); if (t && t.p === 'kcchat') { t.lim = Math.min(300, t.lim + 60); listen(t); } };
// v4.2.4: the Chats tab lists the chats of the clubs I am in (it used to show only event chats). Clubs not read yet
// on this phone are fetched once, then the list draws again.
let mineLoading = false; const tried = new Set(); // a club that could not be read is not read again on every redraw
REG.clubChats = () => {
  const ids = S().kclubs || [];
  if (ids.some(id => ks.byId[id] === undefined && !tried.has(id)) && !mineLoading) { ids.forEach(id => tried.add(id)); mineLoading = true; loadMine().catch(() => {}).then(() => { mineLoading = false; }); }
  return ids.map(id => ks.byId[id]).filter(visible).map(c => ({ id: c.id, name: c.name || 'Community', n: c.n || 1 }));
};
REG.clicks.kcchatopen = async b => {
  const id = b.dataset.id; let c = ks.byId[id];
  if (!c) c = await getK(id).catch(() => null);
  if (!c) { toast('This community isn’t available any more.'); return; }
  if (!ks.my[id]) await loadMy(id).catch(() => null);
  REG.clicks.kcchat({ dataset: { id } });
};
REG.leaves.kcchat = t => { try { t.un && t.un(); } catch (e) { /* gone */ } };
const tclock = v => { try { return new Date(v).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
function chatBody(t) {
  const c = ks.byId[t.id]; if (t.fail && !t.msgs.length) return '<p class="k-help">Couldn’t load the chat. Check your connection.</p>';
  if (!t.loaded) return '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>';
  const fl = CO.flagged(), mod = KC.isMod(CO.roleOf(c));
  const ids = new Set(t.msgs.map(m => m.id)), list = t.msgs.concat(t.out.filter(o => !ids.has(o.id)).map(o => ({ id: o.id, from: me(), text: o.text, at: o.at, out: o })));
  if (!list.length) return '<p class="k-help k4-hi">Say hi 👋 Plan your next run or walk here.</p>';
  return (t.more && t.lim < 300 ? `<button type="button" class="kl-seeall kc-earlier" data-key="m:earlier" ${act('kcearlier')}>Show earlier messages</button>` : '') + list.map(m => {
    if ((m.hide === true && m.from !== me() && !mod) || fl.has(`${P(t.id)}/messages/${m.id}`)) return `<div class="k4-msg" data-key="m:${esc(m.id)}"><span class="k4-collapsed">${m.hide === true ? 'Hidden after reports.' : 'You reported this message.'}</span></div>`;
    if (blocked().includes(m.from)) return `<div class="k4-msg" data-key="m:${esc(m.id)}"><span class="k4-collapsed">Message from someone you blocked.</span></div>`;
    const mine = m.from === me(), who = m.name || nameOf(c, m.from), tag = KC.roleLabel(CO.tagRole(c, m.from, m.role)) || (m.from === c.by ? 'Owner' : ''), fail = m.out && m.out.failed, at = KC.ms_(m.at);
    return `<div class="k4-msg ${mine ? 'mine' : 'theirs'}" data-key="m:${esc(m.id)}">${mine ? '' : `<span class="k4-from">${esc(who)}${tag ? ' · ' + tag : ''}</span>`}<button type="button" class="k4-bub${mine ? ' mine' : ''}" ${act('kcmsg', { id: m.id })} aria-label="${esc((mine ? 'You' : who) + ': ' + String(m.text).slice(0, 80) + '. Message actions')}">${esc(mine ? m.text : A().maskBad(m.text))}<span class="k4-t">${esc(at ? tclock(at) : '')}</span></button>${fail ? `<span class="k4-fail"><button type="button" class="k-linkbtn" ${act('kcretry', { id: m.id })}>${icon('alert', 14)} Not sent. Tap to retry</button></span>` : ''}${mine && !fail && t.out.some(o => o.id === m.id && !o.failed) ? `<span class="k4-state">${icon('clock', 14)} ${online() ? 'Sending' : 'Sends when you’re back online'}</span>` : ''}</div>`;
  }).join('');
}
function patch(t) { const el = document.getElementById('kcmsgs'); if (!el || top() !== t) return; const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 80; morph(el, chatBody(t)); if (stick) el.scrollTop = el.scrollHeight; }
REG.views.kcchat = t => {
  const c = ks.byId[t.id]; if (!c) return page('Chat', '<p class="k-help">This chat isn’t available.</p>');
  return `<div class="k-page k3-page k4-chatpage" role="dialog" aria-modal="true" aria-labelledby="kct">
    <header class="k-page-head">${ibtn('back', 'Back', 'back')}<span class="k4-headbtn"><span class="k-row-main"><h1 id="kct" tabindex="-1">${esc(c.name)}</h1><small>${c.n} ${c.n === 1 ? 'member' : 'members'} · community chat</small></span></span></header>
    ${!online() ? `<div class="k4-offline">${icon('wifi-off', 16)} Offline. Messages send when you’re back online.</div>` : ''}
    <div id="kcmsgs" class="k4-msgs" role="log" aria-label="Community chat messages" tabindex="0">${chatBody(t)}</div>
    ${KC.may(KC.settingsOf(c).talk, CO.roleOf(c)) ? `<div class="k4-foot"><form data-kcform="kcsend" class="k4-composer" novalidate><label class="k-sr" for="kcin">Message</label><textarea id="kcin" rows="1" maxlength="1000" placeholder="Message the community" class="k4-ta"></textarea><button type="submit" class="k-iconbtn k4-send" aria-label="Send">${icon('send', 24)}</button></form><div id="kcerr" class="k-error" role="alert" hidden></div></div>` : `<div class="k4-foot"><p class="k-help">${icon('lock', 14)} ${esc(KC.whoLabel(KC.settingsOf(c).talk))} can write here. You can read along.</p></div>`}</div>`;
};
REG.views.kcchat.after = () => { const m = document.getElementById('kcmsgs'); if (m) m.scrollTop = m.scrollHeight; };
REG.submits.kcsend = async () => {
  const t = top(), ta = document.getElementById('kcin'); if (!t || t.p !== 'kcchat' || !ta) return; const text = ta.value.trim().slice(0, 1000), er = document.getElementById('kcerr'); if (!text) return;
  const c = ks.byId[t.id], s = KC.settingsOf(c), mod = KC.isMod(CO.roleOf(c));
  const wait = s.slow && !mod ? Math.ceil((KC.WAIT_MS - (Date.now() - (t.sentAt || 0))) / 1000) : 0;
  const why = wait > 0 ? 'Slow chat is on. You can send again in ' + wait + ' seconds.' : KC.textProblem(text, { links: s.links || mod, badWords: A().hasBadWords, badMsg: A().BAD_MSG });
  if (why) { if (er) { er.textContent = why; er.hidden = false; } ta.focus(); return; }
  if (er) er.hidden = true; const item = { id: A().rid(), text, at: Date.now(), failed: false }; t.out.push(item); ta.value = ''; await send(t, item); ta.focus();
};
async function send(t, item) {
  item.failed = false; patch(t);
  const c = ks.byId[t.id], slow = KC.settingsOf(c).slow && !KC.isMod(CO.roleOf(c));
  try { await fb().batch(KC.msgOps(t.id, item.id, { uid: me(), text: item.text, mem: (ks.my[t.id] || {}).mem, slow }, fb())); t.sentAt = Date.now(); t.out = t.out.filter(o => o.id !== item.id); }
  catch (e) { item.failed = true; A().announce('Message not sent. Tap to retry.'); }
  patch(t);
}
REG.clicks.kcretry = b => { const t = top(), it = t && t.out.find(o => o.id === b.dataset.id); if (it) send(t, it); };
const msgOf = (t, id) => t.msgs.find(m => m.id === id) || (t.out.find(o => o.id === id) ? Object.assign({ from: me() }, t.out.find(o => o.id === id)) : null);
REG.clicks.kcmsg = b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (m) openSheet({ t: 'kcmsg', id: m.id }); };
REG.sheets.kcmsg = s => {
  const t = top(), m = t && msgOf(t, s.id), c = t && ks.byId[t.id]; if (!m || !c) return ''; const mine = m.from === me(), own = KC.isMod(CO.roleOf(c)), n = m.name || nameOf(c, m.from);
  return sheet('Message', `<div class="k4-quote-prev">${esc(String(m.text).slice(0, 200))}</div><div class="k-list">${navRow('copy', 'Copy', '', 'kcmsgcopy', { id: m.id })}
    ${!mine ? navRow('flag', 'Report', '', 'kcmsgreport', { id: m.id }) : ''}${mine || own ? navRow('trash', own && !mine ? 'Remove message' : 'Delete for everyone', '', 'kcmsgdel', { id: m.id }) : ''}
    ${!mine ? `<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: m.from })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(n))}</span></button>` : ''}</div>`);
};
REG.clicks.kcmsgcopy = async b => { const t = top(), m = t && msgOf(t, b.dataset.id); closeSheet(); toast(m && await copyText(m.text) ? 'Copied.' : 'Couldn’t copy.'); };
REG.clicks.kcmsgreport = b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (!m) return; st.sheet = null; const c = ks.byId[t.id]; openReport({ title: 'Report message', chat: 'kpost', msg: `${P(t.id)}/messages/${m.id}`, about: m.from, text: CO.reportText(c, m.name || nameOf(c, m.from), m) }); };
REG.clicks.kcmsgdel = async b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (!m) return; closeSheet(); try { await fb().del(`${P(t.id)}/messages/${m.id}`); toast('Message removed.'); } catch (e) { toast('Couldn’t remove the message.'); } };

export const PAGES = ['kclub', 'kcnew', 'kcreqs', 'kcmembers', 'kcdash', 'kcchat', 'kcpost', 'kcset'].concat(CH6.PAGES);
