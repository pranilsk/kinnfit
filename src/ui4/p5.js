// KinnFit 4.0 P5 controller, part 1: the Clubs tab (Discover list and map, My Clubs), the Club page, joining, the safety card, Club chat and the
// after-Club check (F9-01 to F9-07, F9-16 to F9-18). Hosting is in p5h.js. Pages and sheets use the same stack as Crew (p4x.js) and are opened with data-act="kc".
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import * as C from './crew.js';
import * as K from './clubs.js';
import {AREAS, searchAreas} from './areas.js';
import {REG, st, U, S, SO, online, nm, first, face, blocked, isFriend, ls, act, btn, ghost, small, ibtn, chip, err, banner, empty, field, navRow, page, sheet, offlineNote,
  push, pop, replace, draw, top, openSheet, closeSheet, closeAll, copyText, download, openReport} from './p4x.js';
import * as X from './p5x.js';
import {cs, A, me, detPath, stateOf, redraw, toast} from './p5x.js';
import * as H from './p5h.js';
import * as P8 from './p8.js'; // v2 E5: persistent clubs
import * as CV from './cover.js'; // v5.0.2 (owner): cover photos
import * as KC from './kclub.js'; // v5.7.0: phone and money checks for event chat
import * as BU from './bannerui.js'; // v5.7.0 (owner): banner maker
import {i3d, kinni} from './art.js';

export function init(api) { X.X5.A = api; H.setup(); }
export const isOpen = () => st.stack.some(t => PAGES.includes(t.p) || P8.PAGES.includes(t.p));
const PAGES = ['club', 'clubchat', 'clsafe', 'clafter', 'clreqs', 'clrules', 'clh1', 'clh2', 'clh3', 'clreview', 'cledit', 'clcancel', 'clcancelled'];
export function start() { try { X.bootLists(); X.loadMine(true); } catch (e) { /* signed out */ } return () => {}; }
export function reset() { Object.assign(cs, { rows: [], byId: {}, det: {}, askDoc: {}, asks: {}, slots: undefined, mineAt: 0, answered: {}, loadedAt: 0, cellsKey: '', cellsWant: '', hf: null, sel: '' }); destroyMap(); P8.reset(); }
export const myClubs = X.myClubsForChats;
export const clubsForBlock = X.clubsForBlock;
export const exportEvents = X.exportEvents;
export const removeBlocked = X.removeBlocked;
export const leaveSilently = h => X.leaveClub(h, true);
export const purgeMine = X.purgeMine;
export const purgeKClubs = P8.purgeMine;
export const openKClub = P8.openKClub;
export const exportKClubs = P8.exportLines;
export const hostNow = () => P8.pickHost(); // v5.6.0 (owner): every event belongs to a community
export const onTab = () => { cs.seg = cs.seg || 'discover'; X.loadNearby(false); X.loadMine(false); P8.loadNear(false); P8.loadMine(); };
const kindBlock = h => 'k-block--' + K.kindOf(h.kind)[3];

// ---------------- the Clubs tab ----------------
// v5.5.1 (owner): top left of Club. Opens Your clubs (big picture cards), tap again to go back.
export const yourClubsBtnHTML = () => `<button type="button" class="kf-iconbtn kf-press kf-tabhead-chats" aria-label="Your clubs"${cs.seg === 'mine' ? ' aria-current="page"' : ''} ${act('clseg', { v: cs.seg === 'mine' ? 'discover' : 'mine' })}>${icon('club', 24)}</button>`;
export function clubsPage() {
  if (!cs.center) cs.center = X.defaultCenter();
  // v4.2 (owner, Figma 27/64): no Discover | Mine switch and no header +. Yours opens from one row; hosting sits at the bottom.
  // v5.0.2 (owner): one search: the header's search icon opens community search in the bar below.
  const head = A().clubHead(''); // v5.5.1 (owner): no search icon up top; the search box on the page does it
  const mine = cs.seg === 'mine';
  const back = mine ? `<button type="button" class="kcr-backlink" ${act('clseg', { v: 'discover' })}>${icon('back', 18)}<span>Communities</span></button>` : '';
  return head + `<div class="k4-body kl-body" role="tabpanel">${offlineNote()}${afterBanner()}${back}${mine ? mineBody() : discoverBody()}</div>`;
}
function afterBanner() {
  const l = X.afterList(); if (!l.length) return '';
  return banner('', 'star', `How was <b>${esc(l[0].title)}</b>?`, small('Tell us', 'clafter', { d: { id: l[0].id } }));
}
function cardHTML(h) {
  const s = stateOf(h), k = K.kindOf(h.kind), left = K.spotsLeft(h), tags = [];
  if (s === 'host') tags.push('<span class="k-tag k-tag--volt">You’re hosting</span>'); else if (s === 'in') tags.push('<span class="k-tag k-tag--volt">You’re in</span>');
  else if (s === 'asked') tags.push('<span class="k-tag">Requested</span>'); else if (s === 'waitlisted') tags.push('<span class="k-tag">Waiting list</span>');
  else if (s === 'cancelled') tags.push('<span class="k-tag k-tag--peach">Cancelled</span>'); else if (s === 'ended') tags.push('<span class="k-tag">Ended</span>');
  else if (s === 'full') tags.push('<span class="k-tag">Full</span>'); else if (s === 'started') tags.push('<span class="k-tag">Happening now</span>');
  const km = h.km != null ? ' · ' + K.kmAbout(h.km) : '';
  return `<button type="button" class="k5-card${CV.isCover(h.cover) ? ' has-cover' : ''}" ${act('clopen', { id: h.id })}>${CV.cardCoverHTML(h.cover)}
    <span class="k5-kind ${kindBlock(h)}" aria-hidden="true">${icon(k[2], 26)}</span>
    <span class="k5-main"><b>${esc(h.title)}</b>
      <span class="k5-line">${esc(A().planTime(h.when))} · ${esc(String(h.dur || 60))} min</span>
      <span class="k5-line">${esc(K.areaOf(h))}${esc(km)}</span>
      <span class="k5-chips"><span class="k-tag">${esc(k[1])}</span><span class="k-tag">${K.countOf(h)} of ${K.capOf(h)} going</span>${left && !['cancelled', 'ended', 'full'].includes(s) ? `<span class="k-tag k-tag--sky">${left} ${left === 1 ? 'spot' : 'spots'} left</span>` : ''}<span class="k-tag">${esc(K.hostFirst(h))}</span>${h.mode === 'ask' ? '<span class="k-tag k-tag--lav">Host approves</span>' : ''}${tags.join('')}</span>
    </span><span class="k-row-end" aria-hidden="true">${icon('chevron', 20)}</span></button>`;
}
const msOf = w => w && w.toMillis ? w.toMillis() : +w;
function eventTag(h) {
  const s = stateOf(h), art = K.kindArt(K.kindOf(h.kind)[0]);
  return ({ host: ['Hosting', 'mint'], in: ['You’re in', 'mint'], asked: ['Requested', 'butter'], waitlisted: ['Waitlist', 'gray'], cancelled: ['Cancelled', 'rose'], ended: ['Ended', 'gray'], full: ['Full', 'gray'], started: ['Now', 'mint'] })[s]
    || [K.shortWhen(msOf(h.when)), art[1]];
}
// One compact row per event, same shape as a club row (Figma 27).
function eventRowHTML(h) {
  const k = K.kindOf(h.kind), art = K.kindArt(k[0]), tag = eventTag(h);
  const meta = [k[1], h.km != null ? K.kmAbout(h.km) : K.areaOf(h), K.countOf(h) + ' going'].join(' · ');
  return `<button type="button" class="kl-row kf-press" ${act('clopen', { id: h.id })}><span class="kl-tile kf-tint--${art[1]}" aria-hidden="true">${i3d(art[0], 32)}</span>
    <span class="kl-main"><b>${esc(h.title)}</b><small>${esc(meta)}</small></span><span class="kl-tag kf-tint--${tag[1]}">${esc(tag[0])}</span></button>`;
}
// The next event on top as a big card (Figma 27 "THIS SUNDAY · 6 DEC, 6:00 AM").
function featuredHTML(h) {
  const k = K.kindOf(h.kind), art = K.kindArt(k[0]);
  return `<button type="button" class="kl-feat kf-press kf-tint--${art[1]}" ${act('clopen', { id: h.id })}><span class="kl-feat-art" aria-hidden="true">${i3d(art[0], 96)}</span>
    <span class="kl-feat-body"><span class="kl-eyebrow">${esc(A().planTime(h.when))}</span><b>${esc(h.title)}</b><small>${K.countOf(h)} going · ${esc(K.areaOf(h))}${h.km != null ? ' · ' + esc(K.kmAbout(h.km)) : ''}</small></span></button>`;
}
function filterSummary(f) {
  return ['Within ' + f.maxKm + ' km', (K.WHENS.find(w => w[0] === f.when) || [])[1], f.kinds.length ? f.kinds.map(x => K.kindOf(x)[1]).join(', ') : 'All kinds'].filter(Boolean).join(' · ');
}
REG.clicks.clfilters = () => openSheet({ t: 'clfilters' });
// v5.0.2 (owner): the host adds, changes or removes the event's cover photo from the event page.
const saveEvCover = async (id, v) => { const h = (cs.byId || {})[id]; try { await A().fb.update('huddles/' + id, { cover: v === null ? A().fb.delField() : v }); if (h) { if (v === null) delete h.cover; else h.cover = v; } redraw(); toast(v === null ? 'Cover removed.' : 'Cover updated.'); } catch (e) { toast('Couldn’t save the cover. Try again.'); } };
REG.clicks.clcoveredit = b => { const id = b.dataset.id, h = cs.byId[id]; if (!h) return; BU.openBanner(A(), { name: h.title, suggest: h.area, kind: h.kind }, d => saveEvCover(id, d)); }; // v5.7.0: banner or photo
REG.clicks.clcoverdel = async b => { const id = b.dataset.id; if (await confirmDialog({ title: 'Remove the cover photo?', body: 'The event shows its icon again.', confirmLabel: 'Remove', cancelLabel: 'Keep', danger: true })) saveEvCover(id, null); };
// v5.7.0 (owner): Filters is a tidy list. Distance, Activity and When are rows showing the current choice; tap one to open its options.
cs.fopen = cs.fopen || '';
const fRow = (k, title, val, inner) => { const open = cs.fopen === k; return `<div class="kl-frow${open ? ' is-open' : ''}"><button type="button" class="kl-fhead kf-press" ${act('clfopen', { v: k })} aria-expanded="${open}" aria-controls="klf-${k}"><span class="kcr-pt"><b>${esc(title)}</b><small>${esc(val)}</small></span><span class="kl-fchev" aria-hidden="true">${icon('chevron', 20)}</span></button>${open ? `<div class="kl-fbody" id="klf-${k}">${inner}</div>` : ''}</div>`; };
const distSlider = (km, k) => { const i = Math.max(0, K.DISTANCES.indexOf(km)); return `<div class="kl-dist"><div class="kl-dist-top"><label for="kldist">Distance</label><b id="kldistv">Within ${km} km</b></div>
    <input id="kldist" type="range" min="0" max="${K.DISTANCES.length - 1}" step="1" value="${i}" data-kcin="${k}" aria-valuetext="Within ${km} km">
    <div class="kl-dist-scale" aria-hidden="true">${K.DISTANCES.map(d => '<span>' + d + ' km</span>').join('')}</div></div>`; };
REG.clicks.clfopen = b => { cs.fopen = cs.fopen === b.dataset.v ? '' : b.dataset.v; redraw(); };
REG.inputs.clfdist = (v, e) => { const km = K.DISTANCES[+v] || K.DISTANCES[0], lab = document.getElementById('kldistv'); if (lab) lab.textContent = 'Within ' + km + ' km'; if (e && e.type === 'change') { cs.f.maxKm = km; redraw(); } };
REG.sheets.clfilters = () => {
  const f = cs.f;
  // v5.0 Monochrome (Figma 6.5): Show on top; Area row, distance, Activity, When, then Reset.
  const c = cs.center || {}, n = X.discoverRows().length + P8.nearClubs().length;
  return sheet('Filters', `<button type="button" class="kcr-row kf-press kl-farea" ${act('clarea')} aria-haspopup="dialog"><span class="kf-well" aria-hidden="true">${icon('map-pin', 20)}</span><span class="kcr-pt"><b>${esc(c.gps ? 'Near me' : String(c.label || 'Pick an area').split(',')[0])}</b><small>Within ${f.maxKm} km</small></span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>
    <div class="kl-flist">${fRow('dist', 'Distance', 'Within ' + f.maxKm + ' km', distSlider(f.maxKm, 'clfdist'))}
    ${fRow('kind', 'Activity', f.kinds.length ? f.kinds.map(x => K.kindOf(x)[1]).join(', ') : 'All activities', `<div class="k-chips kl-wrap" role="group" aria-label="Activity">${chip('All', 'clkind', !f.kinds.length, { v: '' })}${K.KINDS.map(k => chip(k[1], 'clkind', f.kinds.includes(k[0]), { v: k[0] })).join('')}</div>`)}
    ${fRow('when', 'When', (K.WHENS.find(w => w[0] === f.when) || [])[1] || 'Any time', `<div class="k-chips kl-wrap" role="group" aria-label="When">${K.WHENS.map(w => chip(w[1], 'clwhen', f.when === w[0], { v: w[0] })).join('')}</div>`)}</div>
    <button type="button" class="kf-btn-text kl-freset" ${act('clfreset')}>Reset</button>`, '', `<button type="button" class="kf-nppost kf-press" ${act('sheetclose')}>Show ${n}</button>`);
};
REG.clicks.clfreset = () => { cs.f.kinds = []; cs.f.when = 'week'; cs.f.maxKm = 10; cs.fopen = ''; redraw();
};
// Empty state (Figma 64): Kinni, one line, Widen + Start a community. v5.7.0 (owner): the distance slider lives in Filters only.
function emptyNear(km) {
  const w = K.widerKm(km);
  return `<div class="kl-empty">${kinni('curious', { size: 120 })}<h2>No communities within ${km} km</h2><p>${w ? 'Widen the search, or start one. Your crew will follow.' : 'Start one. Your crew will follow.'}</p>
    <div class="kl-empty-btns">${w ? ghost('Widen to ' + w + ' km', 'clwiden') : ''}${btn('Start a community', 'kcnew')}</div>
    </div>`; // v5.6.0 (owner): no stand-alone events; host from inside a community
}
function discoverBody() {
  const c = cs.center, list = X.discoverRows(), f = cs.f, clubs = P8.nearClubs();
  // v5.0 Monochrome (Figma 6.3): area pill, Filters, and a round map button on one line.
  const area = `<button type="button" class="kl-area kf-press" ${act('clarea')} aria-haspopup="dialog">${icon('map-pin', 18)}<span>${esc((c.gps ? 'Near me' : c.label || 'Pick an area') + ' · ' + f.maxKm + ' km')}</span></button>`;
  const view = `<button type="button" class="kf-iconbtn kf-iconbtn--well kf-press kl-mapbtn" ${act('clmode', { v: cs.mode === 'map' ? 'list' : 'map' })} aria-pressed="${cs.mode === 'map'}" aria-label="${cs.mode === 'map' ? 'Show the list' : 'Show the map'}">${icon(cs.mode === 'map' ? 'list' : 'map', 20)}</button>`;
  const filt = `<button type="button" class="kl-filter kf-press" ${act('clfilters')} aria-haspopup="dialog" aria-label="Filters: ${esc(filterSummary(f))}">${icon('filter', 18)}<span>Filters</span></button>`;
  const b = K.myBuckets(Object.values(cs.byId).filter(Boolean), X.ctx()), nMine = (S().kclubs || []).length + b.going.length + b.hosting.length;
  const yours = '';
  let body;
  if (!online() && !cs.rows.length) body = empty('wifi-off', 'Needs internet', 'Connect to look for communities and events. Yours are still saved.');
  else if (cs.loading && !cs.rows.length) body = '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  else if ((cs.err || P8.nearErr()) && !cs.rows.length && !clubs.length && cs.mode !== 'map') body = empty('alert', 'Couldn’t load communities', cs.err || P8.nearErr(), `<div class="k4-stack">${btn('Try again', 'clretry', { icon: 'refresh' })}</div>`);
  else if (cs.mode === 'map' && !cs.mapFail) return fullMapHTML(list); // v5.7.0 (owner): the map opens full screen
  else if (cs.mode === 'map') body = mapBody(list) + (list.length ? '' : clubs.length ? P8.discoverHTML() : emptyNear(f.maxKm)); // v4.2.2 (B4): the area map shows even with no events; v5.0.5: communities show under it, not 'No communities'
  else if (!list.length && !clubs.length && !P8.nearLoading()) body = emptyNear(f.maxKm);
  else {
    const rest = list.slice(1);
    const soon = list[0] && +new Date(list[0].when) - Date.now() < 7 * 864e5;
    body = (P8.nearErr() && !clubs.length ? banner('warn', 'alert', 'Communities didn’t load.', small('Try again', 'clretry')) : '') + (list[0] ? `<h2 class="kl-h">${soon ? 'This week near you' : 'Coming up near you'}</h2>` + featuredHTML(list[0]) : '') + P8.discoverHTML()
      + (rest.length ? `<section class="kl-sec" aria-labelledby="kleh"><div class="kl-head"><h2 id="kleh">More events</h2><span>${rest.length} more</span></div><div class="kl-list">${rest.map(eventRowHTML).join('')}</div></section>` : '')
      + `<div class="kl-actions">${btn('Start a community', 'kcnew', { icon: 'plus' })}</div>`; // v5.6.0 (owner): events are hosted inside a community
  }
  // v5.0.2 (owner): one slim bar: search communities, then the area, Filters and map as round icons (the top used half the screen).
  const areaI = `<button type="button" class="kf-iconbtn kf-iconbtn--well kf-press kl-areabtn" ${act('clarea')} aria-haspopup="dialog" aria-label="Area: ${esc((c.gps ? 'Near me' : c.label || 'Pick an area') + ', ' + f.maxKm + ' km')}">${icon('map-pin', 20)}</button>`;
  const filtI = `<button type="button" class="kf-iconbtn kf-iconbtn--well kf-press kl-filterbtn" ${act('clfilters')} aria-haspopup="dialog" aria-label="Filters: ${esc(filterSummary(f))}">${icon('filter', 20)}</button>`;
  return `<div class="kl-bar kl-bar--mono kl-bar--slim">${P8.searchBoxHTML()}${areaI}${filtI}${view}</div>${yours}${cs.mapMsg ? banner('warn', 'alert', esc(cs.mapMsg)) : ''}${cs.locState === 'denied' ? banner('warn', 'map-pin', 'Location is blocked for KinnFit. Pick an area instead.', small('Pick an area', 'clarea')) : ''}${body}
    <p class="k-help k5-foot">${icon('lock', 14)} Exact spot shared after you join. Always free. No phone numbers.</p>`;
}
// v5.7.0 (owner): the map opens full screen, like a maps app. Glass buttons float over it (back to the list, my area, zoom)
// and a glass panel sits at the bottom: search and filters, then the communities nearby. Tap or drag its handle to show more.
const SHEET = ['peek', 'half', 'full'];
cs.sheetPos = cs.sheetPos || 'peek';
const mapClubs = () => { const f = cs.f; return P8.nearClubs().filter(k => (!f.kinds.length || f.kinds.includes(k.kind)) && (k.km == null || k.km <= f.maxKm)); };
function pinArt(k) { const src = CV.coverSrc(k.cover); return `<span class="kfm-pic" aria-hidden="true">${src ? `<img src="${src}" alt="" decoding="async">` : icon(K.kindOf(k.kind)[2], 20)}</span>`; }
function fullMapHTML(list) {
  const c = cs.center || {}, f = cs.f, clubs = mapClubs(), pos = cs.sheetPos;
  const selC = cs.ksel ? clubs.find(k => k.id === cs.ksel) : null;
  const sel = !selC && cs.sel && cs.byId[cs.sel] && list.includes(cs.byId[cs.sel]) ? cs.byId[cs.sel] : null;
  const area = c.gps ? 'Near me' : String(c.label || 'Pick an area').split(',')[0];
  const found = P8.searchBodyHTML();
  const rows = clubs.length ? `<div class="kfm-list">${clubs.map(k => `<button type="button" class="kfm-row kf-press" ${act('clkpick', { id: k.id })}>${pinArt(k)}<span class="kcr-pt"><b>${esc(k.name)}</b><small>${esc([K.kindOf(k.kind)[1], k.km != null ? K.kmAbout(k.km) : '', k.n ? k.n + (k.n === 1 ? ' member' : ' members') : ''].filter(Boolean).join(' · '))}</small></span><span class="kfm-chev" aria-hidden="true">${icon('chevron', 18)}</span></button>`).join('')}</div>`
    : P8.nearErr() ? `<p class="k-help">Communities didn’t load. Check your connection.</p><div class="k4-stack">${btn('Try again', 'clretry', { icon: 'refresh' })}</div>`
    : `<p class="k-help">No communities within ${f.maxKm} km. ${K.widerKm(f.maxKm) ? 'Widen the distance in Filters, or start one.' : 'Start one.'}</p><div class="k4-stack">${btn('Start a community', 'kcnew', { icon: 'plus' })}</div>`;
  const body = selC ? P8.mapCardHTML(selC) : sel ? cardHTML(sel) : found || `<div class="kfm-head"><h2 id="kfmh">${!clubs.length && P8.nearErr() ? 'Couldn’t load communities' : (clubs.length ? clubs.length + (clubs.length === 1 ? ' community' : ' communities') : 'Communities') + ' within ' + f.maxKm + ' km'}</h2><span>${esc(area)}</span></div><div class="kfm-rows">${rows}</div>`;
  const glass = (ic, label, k, d) => `<button type="button" class="kfm-gbtn kf-press" ${act(k, d)} aria-label="${esc(label)}">${icon(ic, 22)}</button>`;
  return `<div class="kfm" data-pos="${pos}">
    <div class="k5-map kfm-map" id="k5map" data-own="1" tabindex="0" role="application" aria-label="Map of communities and events near ${esc(area)}. Circles show approximate areas, not exact spots. Use arrow keys to move and plus or minus to zoom."><span class="k-help k5-maploading">Loading the map…</span></div>
    <div class="kfm-top"><button type="button" class="kfm-chip kf-press" ${act('clmode', { v: 'list' })} aria-label="Close the map and show the list">${icon('back', 20)}<span>${esc(area)}</span></button></div>
    <div class="kfm-side" role="group" aria-label="Map controls">${glass('list', 'Show the list', 'clmode', { v: 'list' })}${glass('target', 'Go to the search area', 'clrecenter')}<span class="kfm-sep" aria-hidden="true"></span>${glass('plus', 'Zoom in', 'clzoom', { v: 1 })}${glass('minus', 'Zoom out', 'clzoom', { v: -1 })}</div>
    <section class="kfm-sheet" aria-labelledby="kfmh kfmsr">
      <button type="button" class="kfm-grab" ${act('clmsheet')} aria-label="${pos === 'full' ? 'Show less' : 'Show more'}" aria-expanded="${pos !== 'peek'}"><span aria-hidden="true"></span></button>
      <h2 class="k-sr" id="kfmsr">Search the map</h2>
      <div class="kfm-bar">${P8.searchBoxHTML()}<button type="button" class="kfm-gbtn kfm-gbtn--sm kf-press" ${act('clfilters')} aria-haspopup="dialog" aria-label="Filters: ${esc(filterSummary(f))}">${icon('filter', 20)}</button></div>
      <div class="kfm-body">${body}</div>
    </section></div>`;
}
REG.clicks.clmsheet = () => slideSheet(SHEET[(SHEET.indexOf(cs.sheetPos) + 1) % SHEET.length]);
REG.clicks.clkpick = b => { const k = P8.nearClubs().find(x => x.id === b.dataset.id); cs.ksel = b.dataset.id; cs.sel = ''; redraw(); if (cs.sheetPos !== 'peek') slideSheet('peek');
  if (cs.map && k && Number.isFinite(k.lat)) { try { glideTo(k.lng, k.lat); } catch (e) { /* not ready */ } } };
// v5.8.0 (owner: the map wasn't smooth). The panel follows the finger and then glides to the nearest stop. It moves with
// transform only (no height animation), so the glass and the map behind it aren't laid out again on every frame.
const glideTo = (lng, lat, zoom) => { const o = Object.assign({ center: [lng, lat] }, zoom ? { zoom } : {}); if (reduced()) cs.map.jumpTo(o); else cs.map.easeTo(Object.assign(o, { duration: 450, offset: [0, zoom ? 0 : -60] })); };
let warmed = false;
function warmSoon() { // the map library and style load while you look at the list, so the map opens at once
  if (warmed || !online() || !A().warmMap) return; const n = typeof navigator !== 'undefined' ? navigator.connection : null; if (n && n.saveData) return;
  warmed = true; (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => A().warmMap().catch(() => { warmed = false; }));
}
const wiredGrab = new WeakSet(); let skipTapUntil = 0, sliding = 0; // module state: the page is redrawn in place, so data-* marks would be wiped
const sheetEl = () => document.querySelector('.kfm-sheet');
// Open the panel to its full height but keep what is visible where it is. Returns the three stops as visible heights.
function liftSheet(el) {
  const cur = el.getBoundingClientRect(), vis = Math.round(window.innerHeight - cur.top - (window.innerHeight - el.parentElement.getBoundingClientRect().bottom));
  if (cs.sheetPos === 'peek' && !el.classList.contains('is-lift')) cs.peekH = el.offsetHeight;
  el.classList.add('is-lift'); el.style.transition = 'none';
  const full = el.offsetHeight, gap = Math.round(el.parentElement.getBoundingClientRect().bottom - (el.offsetTop + full)), at = Math.min(full, Math.max(0, vis - gap));
  el.style.transform = `translate3d(0,${full - at}px,0)`;
  return { full, at, stops: { peek: Math.min(full, cs.peekH || 190), half: Math.min(full, Math.round(window.innerHeight * 0.52)), full } };
}
function settle(el, L, pos) {
  const token = ++sliding, done = () => { if (token !== sliding) return; cs.sheetPos = pos; el.classList.remove('is-lift'); el.style.transform = ''; el.style.transition = ''; const w = el.parentElement; if (w) w.dataset.pos = pos; redraw(); };
  void el.offsetHeight;
  el.style.transition = 'transform .3s cubic-bezier(.22,.9,.3,1)'; el.style.transform = `translate3d(0,${L.full - L.stops[pos]}px,0)`;
  setTimeout(done, 310);
}
function slideSheet(pos) { const el = sheetEl(); if (!el || reduced()) { cs.sheetPos = pos; redraw(); return; } settle(el, liftSheet(el), pos); }
// Where the panel stops when the finger lifts: a quick flick goes one stop that way, otherwise the nearest stop.
export function sheetStop(stops, h, speed, from) {
  const i = SHEET.indexOf(from); if (Math.abs(speed) > 0.45) return SHEET[Math.max(0, Math.min(2, i + (speed > 0 ? 1 : -1)))];
  return SHEET.reduce((a, k) => Math.abs(stops[k] - h) < Math.abs(stops[a] - h) ? k : a, 'peek');
}
function wireSheetDrag() {
  const g = document.querySelector('.kfm-grab'); if (!g || wiredGrab.has(g)) return; wiredGrab.add(g);
  let d = null;
  g.addEventListener('pointerdown', e => { d = { y0: e.clientY, y: e.clientY, t: e.timeStamp, v: 0, L: null, el: sheetEl() }; try { g.setPointerCapture(e.pointerId); } catch (x) { /* old browser */ } });
  g.addEventListener('pointermove', e => { if (!d || !d.el) return; if (!d.L) { if (Math.abs(e.clientY - d.y0) < 6) return; sliding++; d.L = liftSheet(d.el); d.y0 = e.clientY; }
    const dt = Math.max(1, e.timeStamp - d.t); d.v = 0.6 * d.v + 0.4 * (d.y - e.clientY) / dt; d.y = e.clientY; d.t = e.timeStamp;
    d.h = Math.max(d.L.stops.peek * 0.8, Math.min(d.L.full, d.L.at + d.y0 - e.clientY)); d.el.style.transform = `translate3d(0,${d.L.full - d.h}px,0)`; });
  const up = e => { const x = d; d = null; if (!x || !x.L) return; skipTapUntil = Date.now() + 500; const v = e.timeStamp - x.t > 90 ? 0 : x.v, pos = sheetStop(x.L.stops, x.h || x.L.at, v, cs.sheetPos);
    if (reduced()) { x.el.classList.remove('is-lift'); x.el.style.transform = ''; x.el.style.transition = ''; cs.sheetPos = pos; redraw(); } else settle(x.el, x.L, pos); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  g.addEventListener('click', e => { if (Date.now() < skipTapUntil) { skipTapUntil = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
function mapBody(list) {
  const sel = cs.byId[cs.sel] && list.includes(cs.byId[cs.sel]) ? cs.byId[cs.sel] : list[0], i = list.indexOf(sel);
  if (sel) cs.sel = sel.id;
  return `<div class="k5-mapwrap"><div class="k5-map" id="k5map" data-own="1" tabindex="0" role="application" aria-label="Map of events. Circles show approximate areas, not exact spots. Use arrow keys to move and plus or minus to zoom."><span class="k-help k5-maploading">Loading the map…</span></div>
    <div class="k5-mapctl">${ibtn('plus', 'Zoom in', 'clzoom', { v: 1 })}${ibtn('minus', 'Zoom out', 'clzoom', { v: -1 })}${ibtn('target', 'Centre on the search area', 'clrecenter')}</div></div>
    ${cs.ksel && P8.nearClubs().some(c => c.id === cs.ksel) ? P8.mapCardHTML(P8.nearClubs().find(c => c.id === cs.ksel)) : sel ? `<div class="k5-car" aria-label="Events on the map"><div class="k5-carnav">${ibtn('back', 'Previous event', 'clcar', { v: -1 })}<span class="k-help" role="status" aria-live="polite">Event ${i + 1} of ${list.length}</span>${ibtn('chevron', 'Next event', 'clcar', { v: 1 })}</div>${cardHTML(sel)}</div>` : ''}`;
}
function mineBody() {
  const b = K.myBuckets(Object.values(cs.byId).filter(Boolean), X.ctx()), tabs = [['clubs', 'Clubs'], ['going', 'Going'], ['hosting', 'Hosting'], ['requested', 'Requested'], ['past', 'Past']];
  // v5.8.0 (owner): your communities are the first option, beside your events, so the page is one short list at a time.
  b.clubs = P8.mineIds();
  if (!cs.mpicked && (b.clubs.length || !b[cs.mseg].length)) { const f = tabs.map(x => x[0]).find(k => b[k].length); if (f) cs.mseg = f; } // v5.6.0: a just-hosted event no longer looks gone
  const seg = `<div class="k-seg k4-seg kl-mineseg" role="tablist" aria-label="Yours">${tabs.map(t => `<button type="button" role="tab" aria-selected="${cs.mseg === t[0]}" ${act('clmseg', { v: t[0] })}>${t[1]}${b[t[0]].length ? ` <span class="k-badge" aria-label="${b[t[0]].length}">${b[t[0]].length}</span>` : ''}</button>`).join('')}</div>`;
  if (cs.mseg === 'clubs') return seg + (P8.mineHTML() || empty('users', 'No communities yet', 'Join one near you, or start your own.', `<div class="k4-stack">${btn('Start a community', 'kcnew', { icon: 'plus' })}${ghost('Find communities', 'clseg', { d: { v: 'discover' } })}</div>`));
  const l = b[cs.mseg], msg = { going: 'No events yet. Find one near you or host your own.', hosting: 'You aren’t hosting an event. Host one and people nearby can join.', requested: 'No requests or waiting lists right now.', past: 'Events you went to or hosted show up here for 90 days.' }[cs.mseg];
  const body = cs.mineLoading && !Object.keys(cs.byId).length ? '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>' : l.length ? `<div class="k5-list">${l.map(cardHTML).join('')}</div>` : empty('map-pin', 'Nothing here', msg, `<div class="k4-stack">${cs.mseg === 'hosting' || cs.mseg === 'going' ? btn('Host an event', 'clhost', { icon: 'plus' }) : ''}${cs.mseg === 'going' ? ghost('Find events', 'clseg', { d: { v: 'discover' } }) : ''}</div>`);
  return seg + body;
}
REG.clicks.clseg = b => { cs.seg = b.dataset.v; if (cs.seg === 'discover') { X.loadNearby(false); P8.loadNear(false); } else { X.loadMine(true); P8.loadMine(); } redraw(); A().announce(cs.seg === 'mine' ? 'Mine' : 'Discover'); };
REG.clicks.clmseg = b => { cs.mseg = b.dataset.v; cs.mpicked = true; redraw(); };
REG.clicks.clmode = b => { cs.mode = b.dataset.v; cs.mapMsg = ''; if (cs.mode === 'list') destroyMap(); redraw(); };
REG.clicks.cldist = b => { cs.f.maxKm = +b.dataset.v; redraw(); };
REG.clicks.clwhen = b => { cs.f.when = b.dataset.v; redraw(); };
REG.clicks.clkind = b => { const v = b.dataset.v; if (!v) cs.f.kinds = []; else cs.f.kinds = cs.f.kinds.includes(v) ? cs.f.kinds.filter(x => x !== v) : cs.f.kinds.concat([v]); redraw(); };
REG.clicks.clretry = () => { X.loadNearby(true); P8.loadNear(true); };
REG.clicks.clwiden = () => { const d = K.DISTANCES.find(x => x > cs.f.maxKm); if (d) cs.f.maxKm = d; redraw(); };
REG.clicks.clopen = b => openClub(b.dataset.id);
REG.clicks.clafter = b => openAfter(b.dataset.id);
REG.clicks.clhost = () => P8.pickHost(); // v5.6.0 (owner): asks which community; none yet = start one

// ---------------- the area picker (F9-03) ----------------
REG.clicks.clarea = () => { cs.areaQ = ''; openSheet({ t: 'clarea' }); };
REG.sheets.clarea = () => {
  const q = cs.areaQ, list = searchAreas(q), recent = !q ? ls.get('kinn-hrecent') : null; let rec = []; try { rec = JSON.parse(recent) || []; } catch (e) { rec = []; }
  const denied = cs.locState === 'denied', locating = cs.locState === 'locating';
  return sheet('Where do you want to look?', `<div class="k4-stack">${btn(locating ? 'Finding you…' : 'Near me', 'cluseloc', { icon: 'map-pin', dis: locating })}</div>
    ${denied ? banner('warn', 'map-pin', 'Location is blocked for KinnFit. Pick an area instead.') : ''}${cs.locState === 'failed' ? banner('warn', 'alert', 'Couldn’t find your location. Pick an area instead.') : ''}
    <div class="k-field"><label class="k-label" for="clq">Search an area or city</label><input class="k-input" id="clq" type="search" data-kcin="clq" value="${esc(q)}" placeholder="Koramangala, Bandra, Salt Lake" autocomplete="off"></div>
    ${rec.length ? `<h3 class="k-group-title">Recent</h3><div class="k-list">${rec.map(r => `<button type="button" class="k-row is-link" ${act('clpick', { lat: r.lat, lng: r.lng, label: r.label })}>${icon('clock', 20)}<span class="k-row-main">${esc(r.label)}</span></button>`).join('')}</div>` : ''}
    <h3 class="k-group-title">${q ? 'Results' : 'Areas'}</h3>${list.length ? `<div class="k-list">${list.map(a => `<button type="button" class="k-row is-link" ${act('clpick', { lat: a[2], lng: a[3], label: a[0] + ', ' + a[1] })}>${icon('map-pin', 20)}<span class="k-row-main">${esc(a[0])}<small>${esc(a[1])}</small></span></button>`).join('')}</div>` : '<p class="k-help">No area matches. Try a nearby city.</p>'}`);
};
REG.inputs.clq = v => { cs.areaQ = v; const el = document.getElementById('clq'); draw(); const n = document.getElementById('clq'); if (n && el !== n) { n.focus(); n.setSelectionRange(v.length, v.length); } };
REG.clicks.clpick = b => { X.setCenter({ lat: +b.dataset.lat, lng: +b.dataset.lng, label: b.dataset.label, gps: false }); cs.locState = 'idle'; closeSheet(); X.loadNearby(true); P8.loadNear(true); recenterMap(); redraw(); };
REG.clicks.cluseloc = async () => { if (await X.useMyLocation()) { closeSheet(); X.loadNearby(true); P8.loadNear(true); recenterMap(); redraw(); } };

// ---------------- the map (F9-02): approximate circles only ----------------
const circleGeo = (lat, lng, km) => { const pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * 2 * Math.PI; pts.push([lng + km / (111.32 * Math.cos(lat * Math.PI / 180)) * Math.cos(t), lat + km / 110.57 * Math.sin(t)]); } return pts; };
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export function destroyMap() { try { if (cs.map) cs.map.remove(); } catch (e) { /* gone */ } cs.map = null; cs.mapEl = null; cs.me = null; cs.kpins = {}; }
// v5.0.2 (owner): communities on the map as round pins with their cover photo (or the activity's icon); a tap shows their card.
function drawClubPins() {
  const m = cs.map; if (!m || !window.maplibregl) return; cs.kpins = cs.kpins || {};
  const l = P8.nearClubs().filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lng)), ids = new Set(l.map(c => c.id));
  for (const id of Object.keys(cs.kpins)) if (!ids.has(id)) { try { cs.kpins[id].remove(); } catch (e) { /* gone */ } delete cs.kpins[id]; }
  for (const c of l) {
    let mk = cs.kpins[c.id];
    if (!mk) { const el = document.createElement('button'); el.type = 'button'; el.className = 'k5-kpin';
      el.addEventListener('click', e => { e.stopPropagation(); cs.ksel = c.id; redraw(); });
      mk = cs.kpins[c.id] = new window.maplibregl.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(m); }
    const el = mk.getElement(), src = CV.coverSrc(c.cover), sig = (src ? 'p' + src.length : 'i' + c.kind) + (cs.ksel === c.id ? 's' : '');
    if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.classList.toggle('is-sel', cs.ksel === c.id); el.setAttribute('aria-label', c.name + ', community. Show details');
      el.innerHTML = src ? `<img src="${src}" alt="" decoding="async">` : icon(K.kindOf(c.kind)[2], 22); }
  }
}
REG.clicks.clkselx = () => { cs.ksel = ''; redraw(); };
function mapFailed() { cs.mapFail = true; destroyMap(); cs.mode = 'list'; cs.mapMsg = 'The map didn’t load. Showing the list.'; redraw(); }
function recenterMap() { if (cs.map && cs.center) { try { glideTo(cs.center.lng, cs.center.lat, cs.f.maxKm > 12 ? 10 : 11.3); } catch (e) { /* not ready */ } } }
function circlesData() {
  return { type: 'FeatureCollection', features: X.discoverRows().map(h => ({ type: 'Feature', properties: { id: h.id, kind: h.kind }, geometry: { type: 'Polygon', coordinates: [circleGeo(h.lat, h.lng, 0.5)] } })) };
}
function drawCircles() {
  const m = cs.map; if (!m || !m.isStyleLoaded || !m.isStyleLoaded()) return; const dark = A().isDark();
  const col = dark ? '#9C9EFF' : '#5B5CF6', data = circlesData();
  const sig = data.features.map(f => f.properties.id + f.geometry.coordinates[0][0]).join('|');
  if (m.getSource('k5c')) { if (cs.circSig !== sig) { cs.circSig = sig; m.getSource('k5c').setData(data); } }
  else {
    cs.circSig = sig; m.addSource('k5c', { type: 'geojson', data });
    m.addLayer({ id: 'k5-fill', type: 'fill', source: 'k5c', paint: { 'fill-color': col, 'fill-opacity': 0.22 } });
    m.addLayer({ id: 'k5-line', type: 'line', source: 'k5c', paint: { 'line-color': col, 'line-width': 2, 'line-opacity': 0.8 } });
    m.addLayer({ id: 'k5-sel', type: 'line', source: 'k5c', filter: ['==', ['get', 'id'], cs.sel || ''], paint: { 'line-color': dark ? '#F5F3EF' : '#101014', 'line-width': 4 } });
    m.on('click', 'k5-fill', e => { const f = e.features && e.features[0]; if (f) selectClub(f.properties.id, false); });
    m.on('mouseenter', 'k5-fill', () => { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', 'k5-fill', () => { m.getCanvas().style.cursor = ''; });
  }
  m.setFilter('k5-sel', ['==', ['get', 'id'], cs.sel || '']);
  drawClubPins();
  if (!cs.me && window.maplibregl) { const el = document.createElement('div'); el.className = 'k5-me'; el.setAttribute('aria-hidden', 'true'); cs.me = new window.maplibregl.Marker({ element: el }).setLngLat([cs.center.lng, cs.center.lat]).addTo(m); }
}
function selectClub(id, fly) {
  cs.ksel = ''; cs.sel = id; const h = cs.byId[id]; redraw();
  if (cs.map && h && fly !== false) { try { glideTo(h.lng, h.lat); } catch (e) { /* ignore */ } }
}
export function onRender() {
  const v = A().view, on = v.screen === 'app' && v.tab === 'people' && v.clubSeg !== 'crew' && cs.seg === 'discover' && cs.mode === 'map', box = document.getElementById('k5map');
  document.body.classList.toggle('kfm-on', !!(on && box && box.classList.contains('kfm-map'))); // v5.7.0: full-screen map hides the tab bar
  if (on && box) wireSheetDrag();
  if (v.screen === 'app' && v.tab === 'people' && cs.seg === 'discover') warmSoon();
  if (!on || !box) { if (cs.map && !(on && !box)) destroyMap(); return; }
  if (cs.map && cs.mapEl) { if (box.firstChild !== cs.mapEl || box.childNodes.length !== 1) { box.innerHTML = ''; box.appendChild(cs.mapEl); cs.mapSize = ''; }
    const sz = box.clientWidth + 'x' + box.clientHeight; if (sz !== cs.mapSize) { cs.mapSize = sz; try { cs.map.resize(); } catch (e) { /* ignore */ } } // v5.8.0: only when the size really changed; a resize repaints the whole map
    drawCircles(); return; }
  if (cs.mapEl || cs.mapFail) return;
  const inner = document.createElement('div'); inner.className = 'k5-mapinner'; box.innerHTML = ''; box.appendChild(inner); cs.mapEl = inner;
  A().makeMap(inner, cs.center, cs.f.maxKm > 12 ? 10 : 11.3).then(m => {
    if (cs.mapEl !== inner) { try { m.remove(); } catch (e) { /* gone */ } return; }
    cs.map = m; try { m.touchZoomRotate.disableRotation(); } catch (e) { /* ignore */ }
    m.on('load', drawCircles); m.on('error', e => { if (/style|Failed to fetch/i.test(String(e && e.error && e.error.message || ''))) mapFailed(); });
  }).catch(mapFailed);
}
REG.clicks.clzoom = b => { if (cs.map) { try { const o = { duration: reduced() ? 0 : 260 }; b.dataset.v > 0 ? cs.map.zoomIn(o) : cs.map.zoomOut(o); } catch (e) { /* ignore */ } } };
REG.clicks.clrecenter = () => recenterMap();
REG.clicks.clcar = b => { const l = X.discoverRows(); if (!l.length) return; const i = Math.max(0, l.findIndex(h => h.id === cs.sel)), n = l[(i + +b.dataset.v + l.length) % l.length]; selectClub(n.id); };

// ---------------- opening a Club ----------------
export async function openClub(id) {
  if (!U() || !id) return;
  const t = { p: 'club', id, load: true }; push(t); X.watchClub(t);
  try {
    const h = await X.getClub(id);
    if (!h) { t.load = false; draw(); return; }
    t.load = false; ensureHost(h);
    if (h.v === 2) { if (h.by === me() || (S().hMine || []).includes(id) || (S().hWait || []).includes(id) || (S().hAsks || []).includes(id)) await X.getDet(id); }
    if ((S().hAsks || []).includes(id)) { const a = await A().fb.get(`huddles/${id}/asks/${me()}`).catch(() => undefined); if (a !== undefined) cs.askDoc[id] = a; }
    if (h.by === me() && h.mode === 'ask') X.loadAsks(h);
    const s = stateOf(h); if (s === 'ended' && (S().hMine || []).includes(id)) X.answered(id).then(() => draw());
    // The first in line takes a spot that is free when nobody promoted them (the rules let only the head of the line do this).
    if (s === 'waitlisted' && h.v === 2 && !K.isFull(h) && h.status === 'on' && await X.claimSpot(h)) { toast('A spot opened and you’re in.'); await X.getClub(id); await X.getDet(id); }
  } catch (e) { t.load = false; t.fail = true; }
  if (top() && top().id === id) draw();
}
function ensureHost(h) { try { A().ensurePubs([h.by]).then(() => { if (top() && top().id === h.id) draw(); }); } catch (e) { /* offline */ } }
// An old-shape Club is one document: its place and people are only shown to the host and the people going.
function detOf(h) {
  if (K.shape(h) === 2) return cs.det[h.id] || null;
  const s = stateOf(h); if (s !== 'host' && s !== 'in' && !K.oldGoing(h).includes(me())) return null;
  return { place: h.place, plat: h.lat, plng: h.lng, note: h.note || '', going: h.going || [], names: h.names || {}, nope: h.nope || [], waitlist: [], wnames: {} };
}
const invitedBy = h => { const n = (SO().notifs || []).find(x => x.kind === 'hudinvite' && x.ref === 'hud:' + h.id); return n ? n.fromName || nm(n.from) : ''; };
const closed = s => ['cancelled', 'ended', 'started', 'removed'].includes(s);
REG.views.club = t => {
  if (t.load && !cs.byId[t.id]) return page('Event', '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>');
  const h = cs.byId[t.id];
  if (!h || blocked().includes(h.by) || (h.by !== me() && X.away(h.by))) return page('Event', empty('map-pin', 'This event isn’t available', 'It may have ended, been removed or be hidden because you blocked the host.', `<div class="k4-stack">${ghost('Back to events', 'back')}</div>`));
  const s = stateOf(h), host = h.by === me(), member = s === 'in' || host || (['ended', 'cancelled'].includes(s) && (S().hMine || []).includes(h.id)), det = member ? detOf(h) || cs.det[h.id] || null : detOf(h), k = K.kindOf(h.kind), left = K.spotsLeft(h);
  const inv = !member && s === 'open' || s === 'ask' ? invitedBy(h) : '';
  let tchg = '';
  if (member && !host && h.tchg && h.status !== 'off' && (+ls.get('kinn-hack-' + h.id) || 0) < h.tchg) tchg = banner('warn', 'clock', `<b>Time changed to ${esc(A().planTime(h.when))}.</b> Still going?`, `${small('I’m still in', 'clack', { d: { id: h.id } })}${small('Leave', 'clleave', { d: { id: h.id } })}`);
  const tag = s === 'cancelled' ? 'Cancelled' : s === 'ended' ? 'Ended' : host ? 'You’re hosting' : member ? 'You’re in' : s === 'asked' ? 'Request sent' : s === 'waitlisted' ? 'On the waiting list' : s === 'cancelled' ? 'Cancelled' : s === 'ended' ? 'Ended' : '';
  // v5.0 Monochrome (Figma 7.3): picture band, big title, when · length · kind, then I'm in / Chat / Calendar for members.
  const pill = (ic, l, key, cls) => `<button type="button" class="kf-pill ${cls} kf-press" ${act(key, { id: h.id })}>${icon(ic, 16)}<span>${l}</span></button>`;
  const mact = member && h.status !== 'off' && s !== 'ended' ? `<div class="kf-profact kf-cact">${pill('check', host ? 'Hosting' : 'I’m in', 'clmore', 'kf-pill--soft')}</div>` : ''; // v5.2.2 (owner: one button per action): Event chat and Add to calendar are once each, further down
  const hero = `${CV.heroHTML(h.cover, k[2], h.by === me() && h.status === 'on' && online() ? act('clcoveredit', { id: h.id }) : '', 'Cover photo of ' + h.title, act('clcoverdel', { id: h.id }))}<div class="kf-chead"><h2 class="kf-ctitle">${esc(h.title)}${h.edited ? ' <span class="k-tag">Edited</span>' : ''}</h2><p class="kf-csub">${esc(A().planTime(h.when))} · ${h.dur} min · ${esc(k[1])}${tag && (!member || s === 'cancelled' || s === 'ended') ? ' · ' + esc(tag) : ''}</p></div>${mact}`;
  let notes = '';
  if (h.status === 'off') notes += banner('warn', 'alert', `<b>Cancelled by host.</b>${h.cx ? ' ' + esc(K.causeLabel(h.cx)) + '.' : ''}${h.cxm ? ' “' + esc(h.cxm) + '”' : ''}`);
  else if (s === 'ended') notes += banner('', 'check', 'This event has ended.');
  else if (s === 'started' && !member) notes += banner('', 'clock', 'This event has already started, so joining is closed.');
  if (s === 'removed') notes += banner('warn', 'ban', 'You can’t join this event.');
  if (s === 'asked' && cs.askDoc[h.id] === null && (S().hAsks || []).includes(h.id)) notes += banner('warn', 'alert', `Your request for ${esc(h.title)} wasn’t accepted.`);
  const facts = `<div class="k-list">
    <div class="k-row k-row--static">${icon('calendar', 22)}<span class="k-row-main">${esc(A().planTime(h.when))}<small>${h.dur} minutes${member && h.status !== 'off' ? '' : ''}</small></span></div>
    <div class="k-row k-row--static">${icon('map-pin', 22)}<span class="k-row-main">${esc(K.areaOf(h))}<small>${h.km != null ? esc(K.kmAbout(h.km)) + ' · ' : ''}${member ? 'Your exact spot is below' : 'Exact spot shared after you join'}</small></span></div>
    <div class="k-row k-row--static">${icon('users', 22)}<span class="k-row-main">${K.countOf(h)} of ${K.capOf(h)} going<small>${left ? left + (left === 1 ? ' spot' : ' spots') + ' left' : 'Full'}${K.waitOf(h) ? ' · ' + K.waitOf(h) + ' waiting' : ''}</small></span></div>
    ${(h.paces || []).length ? `<div class="k-row k-row--static">${icon('run', 22)}<span class="k-row-main">Pace groups<small>${esc(h.paces.join(' · '))} min/km. You pick one after you join.</small></span></div>` : ''}
    <div class="k-row k-row--static">${icon(h.mode === 'ask' ? 'shield' : 'check', 22)}<span class="k-row-main">${h.mode === 'ask' ? 'Host approves each person' : 'Anyone can join'}<small>Events are always free.</small></span></div></div>`;
  if (!host && !X.recOf(h.by)) X.loadHostRecord(h.by); // v5.7.0 (C11): fills in the host line when it arrives
  const hostCard = `<div class="k-list"><button type="button" class="k-row is-link" ${act('clhostcard', { id: h.id })}>${face(h.by, 44, h.byName)}<span class="k-row-main">Hosted by ${esc(K.hostFirst(h))}<small>${host ? 'That’s you' : esc(X.recordText(X.recOf(h.by)) || 'Tap for options')}</small></span><span class="k-row-end">${icon('more', 22)}</span></button></div>`;
  const safe = !member && h.status !== 'off' && s !== 'ended' ? `<button type="button" class="k-row is-link k5-safe" ${act('clsafe', { id: h.id })}>${icon('shield', 22)}<span class="k-row-main">Meet in public places, tell a friend<small>Read the safety tips before you go</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>` : '';
  const kc = P8.communityOf(h.id) || P8.kcById(h.kc), lockMo = !member && !['in', 'asked', 'waitlisted', 'removed', 'ended', 'cancelled'].includes(s) && !X.seesEvent(h); // v5.6.1: members-only
  const lockHTML = lockMo ? banner('', 'lock', `Only members of <b>${esc(kc ? kc.name : 'its community')}</b> can join this event.`, h.kc ? small('See the community', 'kcopen', { d: { id: h.kc } }) : '') : '';
  const partOf = kc ? `<div class="k-list"><button type="button" class="k-row is-link kl-partof" ${act('kcopen', { id: kc.id })}>${icon('users', 22)}<span class="k-row-main">Part of ${esc(kc.name)}<small>Open the community</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button></div>` : ''; // v5.6.0
  return page(h.title, `${inv ? banner('', 'users', `<b>${esc(first(inv))}</b> invited you.`) : ''}${notes}${tchg}${hero}${lockMo ? lockHTML : actionBlock(h, s, det)}${partOf}${member && det ? memberBlock(h, det, s) : facts}${!member ? hostCard + safe : ''}${h.status === 'off' ? similarBlock(h) : ''}${s === 'ended' && member ? afterCard(h) : ''}`, { right: ibtn('more', 'More options', 'clmore', { id: h.id }), cls: 'k5-page' });
};
function actionBlock(h, s, det) {
  const off = !online(), a = K.actionFor(s, h), note = K.STATE_NOTE[s];
  if (s === 'host') return h.status === 'off' || K.endsAt(h) < Date.now() ? '' : hostBar(h);
  if (s === 'in') return '';
  const lines = [];
  if (s === 'asked') lines.push(banner('', 'clock', `Request sent. You’ll hear back from <b>${esc(K.hostFirst(h))}</b>.`));
  if (s === 'waitlisted') { const pos = waitPosOf(h); lines.push(banner('', 'users', (pos === 1 ? 'You’re first in line.' : 'You’re number ' + pos + ' in line, or closer.') + ' We’ll tell you if a spot opens.')); }
  if (s === 'full' && h.mode === 'open') lines.push(banner('', 'users', 'Full right now. Join the waiting list and you’ll be told if a spot opens.'));
  else if (note && !['cancelled', 'ended', 'started'].includes(s)) lines.push(`<p class="k-help">${esc(note)}</p>`);
  if (!a.label) return lines.join('');
  const key = s === 'asked' ? 'clunask' : s === 'waitlisted' ? 'clleavewait' : s === 'full' ? 'clwait' : 'cljoin';
  return lines.join('') + `<div class="k4-stack">${btn(a.label, key, { d: { id: h.id }, dis: !a.on || off, cls: s === 'asked' || s === 'waitlisted' ? 'k-btn--ghost' : 'k-btn--primary' })}${off && a.on ? '<p class="k-help">Needs internet.</p>' : ''}</div>`;
}
// A person waiting cannot read the private list, so the place in line is the one seen when joining, or closer: it can only improve as the public count drops.
const waitPosOf = h => { const s = +ls.get('kinn-hwpos-' + me() + '-' + h.id) || 0, wn = K.waitOf(h); return s ? Math.max(1, Math.min(s, wn || s)) : Math.max(1, wn); };
function hostBar(h) {
  const asks = (cs.asks[h.id] || []).length;
  return `${h.mode === 'ask' && asks ? banner('', 'users', `<b>${asks} ${asks === 1 ? 'person is' : 'people are'} waiting</b> to join.`, small('See requests', 'clreqs', { d: { id: h.id } })) : ''}
    <div class="k4-actions">${small('Edit', 'cledit', { icon: 'edit', d: { id: h.id } })}${small('Cancel event', 'clcancel', { icon: 'close', d: { id: h.id }, dis: !online() })}${h.mode === 'ask' ? small('Requests' + (asks ? ' (' + asks + ')' : ''), 'clreqs', { d: { id: h.id } }) : ''}</div>${!online() ? '<p class="k-help">Needs internet to edit or cancel.</p>' : ''}`;
}
function memberBlock(h, det, s) {
  const host = s === 'host', names = det.names || {}, going = det.going || [];
  const spot = `<div class="k-card k5-spot"><h3 class="k-group-title">${icon('lock', 16)} Exact spot · only for people going</h3><p class="k5-place"><b>${esc(det.place)}</b></p>${det.note ? `<p class="k-quote">${esc(det.note)}</p>` : ''}
    <div id="k5pin" class="k5-pin" data-own="1" role="img" aria-label="Map preview of the meeting point"></div>
    <div class="k4-actions"><a class="k-btn k-btn--ghost k-btn--small is-auto" href="${esc(K.mapsUrl(det.plat, det.plng))}" target="_blank" rel="noopener noreferrer">${icon('map-pin', 18)}Open in Maps</a>${small('Copy', 'clcopy', { icon: 'copy', d: { id: h.id } })}</div></div>`;
  const when = `<div class="k-list"><div class="k-row k-row--static">${icon('calendar', 22)}<span class="k-row-main">${esc(A().planTime(h.when))}<small>${h.dur} minutes · ${esc(K.areaOf(h))}</small></span>${h.status !== 'off' ? small('Add to calendar', 'clcal', { d: { id: h.id } }) : ''}</div></div>`;
  const people = `<section aria-label="Who’s going"><h3 class="k-group-title">Who’s going <span class="k-help">${going.length} of ${K.capOf(h)}</span></h3><div class="k-list">${going.map(u => `<button type="button" class="k-row is-link" ${act('clperson', { id: h.id, uid: u })}>${face(u, 40, names[u])}<span class="k-row-main">${esc(names[u] || 'Member')}${(t => t ? `<small>${esc(t)}</small>` : '')([u === h.by ? 'Host' : u === me() ? 'You' : '', K.paceOf(det, u) ? K.paceOf(det, u) + ' group' : ''].filter(Boolean).join(' · '))}</span><span class="k-row-end">${u === me() ? '' : icon('more', 22)}</span></button>`).join('')}</div>${(det.waitlist || []).length && host ? `<p class="k-help">${det.waitlist.length} waiting for a spot.</p>` : ''}</section>`;
  const chat = h.status === 'off' ? '' : `<div class="k4-stack">${btn(K.chatState(h, Date.now()) === 'closed' ? 'Event chat (closed)' : 'Event chat', 'clchat', { icon: 'chat', d: { id: h.id } })}${small('Invite friends', 'clinvite', { icon: 'share', d: { id: h.id } })}</div>`;
  const leave = !host && h.status !== 'off' && K.endsAt(h) > Date.now() ? `<div class="k4-stack">${ghost('Leave event', 'clleave', { d: { id: h.id }, dis: !online() })}</div>` : '';
  return spot + when + paceBlock(h, det) + (host && K.checkinOpen(h, Date.now()) ? checkinCard(h, det) : '') + people + chat + leave;
}
// ---------------- pace groups (v2 E2, spec 30): each member picks one; counts per group ----------------
function paceBlock(h, det) {
  if (!(h.paces || []).length || h.status === 'off') return '';
  const mine = K.paceOf(det, me()), counts = K.paceCounts(h, det), off = !online();
  return `<section class="kf-paceblock" aria-labelledby="k5pace"><h3 class="k-group-title" id="k5pace">Your pace group</h3><div class="kf-chiprow" role="group" aria-label="Your pace group">${counts.map(([p, n]) => `<button type="button" class="kf-chip kf-press${mine === p ? ' is-selected' : ''}" aria-pressed="${mine === p}" ${act('clpace', { id: h.id, v: p })}${off ? ' disabled' : ''}>${esc(p)} <span class="kf-pacen">· ${n}</span></button>`).join('')}</div><p class="k-help">min/km · the number is how many picked it.${mine ? ' Tap yours again to clear it.' : ''}</p></section>`;
}
REG.clicks.clpace = async b => {
  const h = cs.byId[b.dataset.id], det = h && cs.det[h.id]; if (!det || !online()) return;
  const p = K.paceOf(det, me()) === b.dataset.v ? '' : b.dataset.v, before = det.pace;
  det.pace = Object.assign({}, det.pace || {}); if (p) det.pace[me()] = p; else delete det.pace[me()]; draw();
  if (!(await X.setPace(h, p))) { det.pace = before; draw(); toast('Couldn’t save your pace group. Try again.'); }
};
// ---------------- check-in (v2 E1, spec 41): the host marks who turned up ----------------
function checkinCard(h, det) {
  const n = (det.going || []).length, c = K.checkedOf(det).length;
  return `<section class="kf-card kf-tint--peach kf-checkcard" aria-label="Check-in"><p class="kf-card-eyebrow">CHECK-IN OPEN</p><p><b class="t-title2">${c} of ${n}</b> checked in</p>${btn('Check people in', 'clcheckin', { d: { id: h.id } })}</section>`;
}
REG.clicks.clcheckin = b => push({ p: 'clcheckin', id: b.dataset.id });
REG.views.clcheckin = t => {
  const h = cs.byId[t.id], det = h && cs.det[h.id];
  if (!h || !det || h.by !== me()) return page('Check-in', '<p class="k-help">Only the host can check people in.</p>');
  const now = Date.now(), open = K.checkinOpen(h, now), live = now >= h.when && now <= K.endsAt(h), names = det.names || {}, going = det.going || [], done = K.checkedOf(det), off = !online();
  const hero = `<section class="kf-hero kf-tint--peach" aria-label="Checked in"><p class="kf-card-eyebrow">${esc(h.title.toUpperCase())} · ${live ? 'LIVE NOW' : open ? 'CHECK-IN OPEN' : 'CHECK-IN CLOSED'}</p><p><span class="t-metric-l">${done.length}</span> <span class="t-callout">of ${going.length} checked in</span></p></section>`;
  const row = u => { const on = done.includes(u);
    return `<div class="k-row k-row--static kf-checkrow">${face(u, 40, names[u])}<span class="k-row-main">${esc(names[u] || 'Member')}<small>${[u === h.by ? 'Host' : isFriend(u) ? 'In your crew' : 'Going', K.paceOf(det, u) ? K.paceOf(det, u) + ' group' : ''].filter(Boolean).map(esc).join(' · ')}</small></span>${on
      ? `<button type="button" class="kf-checkdone kf-press" ${act('clcheck', { id: h.id, uid: u })} aria-pressed="true" aria-label="${esc(names[u] || 'Member')} is checked in. Tap to undo."${!open || off ? ' disabled' : ''}>${icon('check', 18)}</button>`
      : small('Check in', 'clcheck', { d: { id: h.id, uid: u }, dis: !open || off, cls: 'k-btn--primary k-btn--small' })}</div>`; };
  return page('Check-in', `${hero}${!open ? banner('', 'clock', 'Check-in opens an hour before the start and closes three hours after the end.') : off ? '<p class="k-help">Needs internet to check people in.</p>' : ''}<section aria-label="People going"><h3 class="k-group-title">Who’s going</h3><div class="k-list">${going.map(row).join('')}</div></section><p class="k-help">You and the people going can see who checked in.</p>`);
};
REG.clicks.clcheck = async b => {
  const h = cs.byId[b.dataset.id], det = h && cs.det[h.id]; if (!det || !online()) return;
  const before = det.checked, next = K.toggleChecked(det, b.dataset.uid); det.checked = next; draw();
  if (!(await X.setChecked(h, next))) { det.checked = before; draw(); toast('Couldn’t save the check-in. Try again.'); }
};
REG.views.club.after = t => {
  const h = cs.byId[t.id], det = h && detOf(h), box = document.getElementById('k5pin'); if (!box || !det) return;
  if (box.dataset.k5 === t.id && box.childElementCount) return; box.dataset.k5 = t.id; try { if (cs.pinMap) cs.pinMap.remove(); } catch (e) { /* gone */ } cs.pinMap = null;
  A().makeMap(box, { lat: det.plat, lng: det.plng }, 15).then(m => { if (!box.isConnected) { m.remove(); return; } cs.pinMap = m; ['scrollZoom', 'dragPan', 'keyboard', 'doubleClickZoom', 'touchZoomRotate'].forEach(k => { try { m[k].disable(); } catch (e) { /* ignore */ } }); const el = document.createElement('div'); el.className = 'k5-pinmark'; new window.maplibregl.Marker({ element: el }).setLngLat([det.plng, det.plat]).addTo(m); }).catch(() => { box.hidden = true; });
};REG.leaves.club = t => { X.unwatchClub(t); try { if (cs.pinMap) cs.pinMap.remove(); } catch (e) { /* gone */ } cs.pinMap = null; };
function similarBlock(h) {
  const l = X.discoverRows().filter(x => x.id !== h.id && x.kind === h.kind).slice(0, 3); if (!l.length) return '';
  return `<section aria-label="Similar events"><h3 class="k-group-title">Similar events</h3><div class="k5-list">${l.map(cardHTML).join('')}</div></section>`;
}
function afterCard(h) {
  if (cs.answered[h.id] === true) return banner('ok', 'check', 'Thanks. Your answer is private.');
  return `<div class="k-card"><h3 class="k-group-title">How was ${esc(h.title)}?</h3><p class="k-help">Only you see your answer. The host never does.</p>${btn('Answer in 10 seconds', 'clafter', { d: { id: h.id } })}</div>`;
}
REG.clicks.clack = b => { const h = cs.byId[b.dataset.id]; if (h) { ls.set('kinn-hack-' + h.id, String(h.tchg || Date.now())); draw(); } };
REG.clicks.clcal = b => { const h = cs.byId[b.dataset.id], d = h && detOf(h); if (!h || !d) return; const ev = K.calEvent(h, d); if (download(C.icsName(ev), C.icsText({ id: ev.id, title: ev.title, place: ev.place, when: ev.when }, { reminder: 60, durMin: ev.durMin }), 'text/calendar')) toast('Calendar file saved. Open it to add the event.'); else toast('Couldn’t make the calendar file.'); };
REG.clicks.clcopy = async b => { const h = cs.byId[b.dataset.id], d = h && detOf(h); if (d) toast(await copyText(d.place + ' (' + d.plat + ', ' + d.plng + ')') ? 'Copied the meeting point.' : 'Couldn’t copy.'); };

// ---------------- join, ask, wait, leave ----------------
REG.clicks.cljoin = async b => {
  const h = cs.byId[b.dataset.id]; if (!h) return; if (!online()) { toast('Needs internet.'); return; }
  if (!X.safetySeen()) { push({ p: 'clsafe', id: h.id, first: true }); return; }
  await doJoin(h);
};
async function doJoin(h) {
  const t = top(); if (t) t.busy = true;
  const fresh = await X.getClub(h.id).catch(() => null) || h;
  if (fresh.mode === 'ask') await X.askJoin(fresh); else if (K.isFull(fresh) && fresh.mode === 'open') await X.joinWait(fresh); else if (await X.joinOpen(fresh)) { toast('You’re in! See you there.'); A().announce('You’re in ' + fresh.title + '. The exact spot is shown.'); }
  if (t) t.busy = false; redraw();
}
REG.clicks.clwait = REG.clicks.cljoin;
REG.clicks.clunask = async b => { const h = cs.byId[b.dataset.id]; if (h && await X.cancelAsk(h)) redraw(); };
REG.clicks.clleavewait = async b => { const h = cs.byId[b.dataset.id]; if (h && await X.leaveWait(h)) redraw(); };
REG.clicks.clleave = async b => { const h = cs.byId[b.dataset.id]; if (!h) return; await X.leaveFlow(h, () => { if (top() && top().p === 'club') pop(); redraw(); }); };

// The safety card (F9-05): once per account, before the first join; re-readable from the Club page.
REG.views.clsafe = t => {
  const tips = ['Meet only in busy public places.', 'Tell a friend where you’re going and when.', 'Never pay anyone, share bank details, a UPI PIN or an OTP. Events are free.', 'Leave any time. Report or block anyone from the event page.'];
  return page('Before you meet', `<div class="k-block k-block--lav k5-safehero"><span class="k-empty-ic" aria-hidden="true" style="background:var(--k-surface)">${icon('shield', 32)}</span><h2 class="k5-title">Meet safely</h2></div>
    <ol class="k4-list k5-tips">${tips.map(x => `<li>${esc(x)}</li>`).join('')}<li>In an emergency in India, call <a href="tel:112"><b>112</b></a>.</li></ol>
    <p class="k-help">Read the <a href="guidelines.html" target="_blank" rel="noopener">community guidelines</a>.</p>
    <div class="k4-stack">${t.first ? btn('I understand', 'clsafeok', { d: { id: t.id } }) : ghost('Close', 'back')}${t.first ? ghost('Not now', 'back') : ''}</div>`);
};
REG.clicks.clsafe = b => push({ p: 'clsafe', id: b.dataset.id, first: false });
REG.clicks.clsafeok = async b => { X.markSafety(); pop(); const h = cs.byId[b.dataset.id]; if (h) await doJoin(h); };

// ---------------- the three-dot menus ----------------
REG.clicks.clmore = b => openSheet({ t: 'clmore', id: b.dataset.id });
REG.sheets.clmore = s => {
  const h = cs.byId[s.id]; if (!h) return ''; const st_ = stateOf(h), host = st_ === 'host', member = host || st_ === 'in', d = detOf(h);
  const rows = [];
  if (member && d && h.status !== 'off') rows.push(navRow('calendar', 'Add to calendar', '', 'clcal', { id: h.id }));
  if (member && d) rows.push(`<a class="k-row is-link" href="${esc(K.mapsUrl(d.plat, d.plng))}" target="_blank" rel="noopener noreferrer">${icon('map-pin', 22)}<span class="k-row-main">Open in Maps</span><span class="k-row-end">${icon('chevron', 20)}</span></a>`);
  if (member && h.status !== 'off') rows.push(navRow('share', 'Invite friends', '', 'clinvite', { id: h.id }));
  if (!host) rows.push(navRow('flag', 'Report this event', 'Wrong place, fees, or anything unsafe', 'clreport', { id: h.id }), navRow('flag', 'Report ' + K.hostFirst(h), '', 'clreporthost', { id: h.id }),
    `<button type="button" class="k-row k-row--danger is-link" ${act('clblockhost', { id: h.id })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(K.hostFirst(h))}</span></button>`);
  if (member && !host && h.status !== 'off' && K.endsAt(h) > Date.now()) rows.push(`<button type="button" class="k-row k-row--danger is-link" ${act('clleave', { id: h.id })}>${icon('close', 22)}<span class="k-row-main">Leave event</span></button>`);
  if (host) rows.push(navRow('info', 'About hosting', 'Rules for hosts', 'clrules', {}));
  return sheet('Event options', `<div class="k-list">${rows.join('')}</div>`);
};
REG.clicks.clreport = b => { const h = cs.byId[b.dataset.id]; if (h) { st.sheet = null; openReport({ title: 'Report event', chat: 'club', msg: h.id, about: h.by, text: 'Event: ' + h.title + ' (' + K.areaOf(h) + ')' }); } };
REG.clicks.clreporthost = b => { const h = cs.byId[b.dataset.id]; if (h) { st.sheet = null; openReport({ title: 'Report ' + K.hostFirst(h), chat: 'club', msg: h.id, about: h.by, text: 'Event host of ' + h.title }); } };
REG.clicks.clblockhost = b => { const h = cs.byId[b.dataset.id]; if (h) REG.clicks.block({ dataset: { uid: h.by } }); };
REG.clicks.clhostcard = b => openSheet({ t: 'clhostcard', id: b.dataset.id });
REG.sheets.clhostcard = s => { const h = cs.byId[s.id]; if (!h) return ''; const host = h.by === me(); return sheet('Hosted by ' + K.hostFirst(h), `<div class="k-list">${host ? navRow('info', 'About hosting', 'Rules for hosts', 'clrules', {}) : navRow('flag', 'Report ' + K.hostFirst(h), '', 'clreporthost', { id: h.id }) + `<button type="button" class="k-row k-row--danger is-link" ${act('clblockhost', { id: h.id })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(K.hostFirst(h))}</span></button>`}</div>`); };
REG.clicks.clperson = b => { const h = cs.byId[b.dataset.id], u = b.dataset.uid; if (!h || u === me()) return; openSheet({ t: 'clperson', id: h.id, uid: u }); };
REG.sheets.clperson = s => {
  const h = cs.byId[s.id], d = h && detOf(h); if (!h || !d) return ''; const n = (d.names || {})[s.uid] || 'Member', host = h.by === me();
  return sheet(n, `<div class="k-list">${navRow('flag', 'Report ' + n, '', 'clreportp', { id: h.id, uid: s.uid })}<button type="button" class="k-row k-row--danger is-link" ${act('clblockp', { id: h.id, uid: s.uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(n)}</span></button>
    ${host && s.uid !== h.by ? `<button type="button" class="k-row k-row--danger is-link" ${act('clremove', { id: h.id, uid: s.uid })}>${icon('trash', 22)}<span class="k-row-main">Remove from event</span></button>` : ''}</div>`);
};
REG.clicks.clreportp = b => { const h = cs.byId[b.dataset.id], d = h && detOf(h); if (!d) return; st.sheet = null; openReport({ title: 'Report ' + (d.names || {})[b.dataset.uid], chat: 'club', msg: h.id, about: b.dataset.uid, text: 'Event attendee of ' + h.title }); };
REG.clicks.clblockp = async b => { const h = cs.byId[b.dataset.id], u = b.dataset.uid; if (!h) return; st.sheet = null; REG.clicks.block({ dataset: { uid: u } }); };
REG.clicks.clremove = async b => {
  const h = cs.byId[b.dataset.id], d = h && detOf(h), u = b.dataset.uid; if (!h || !d) return; const n = (d.names || {})[u] || 'This person'; st.sheet = null; draw();
  const ok = await confirmDialog({ title: 'Remove ' + n + '?', body: 'They’ll be told and can’t rejoin this event.', confirmLabel: 'Remove', cancelLabel: 'Keep', danger: true }); if (!ok) return;
  if (await X.removePerson(h, u)) toast(n + ' was removed.'); else toast('Couldn’t remove. Try again.'); draw();
};
REG.clicks.clinvite = b => openSheet({ t: 'clinvite', id: b.dataset.id });
REG.sheets.clinvite = s => {
  const h = cs.byId[s.id]; if (!h) return ''; const fr = A().friendRows().filter(x => !blocked().includes(x.id)), sent = s.sent || [];
  return sheet('Invite friends', fr.length ? `<div class="k-list">${fr.map(x => `<div class="k-row k-row--static">${face(x.id, 40, x.p.name)}<span class="k-row-main">${esc(x.p.name)}</span>${small(sent.includes(x.id) ? 'Invited' : 'Invite', 'clinv', { d: { id: h.id, uid: x.id }, dis: sent.includes(x.id) || !online() })}</div>`).join('')}</div><p class="k-help">They get a notification. The exact spot is only shown after they join.</p>` : empty('users', 'No friends yet', 'Add friends from Crew, then invite them.'));
};
REG.clicks.clinv = async b => { const s = st.sheet, h = cs.byId[b.dataset.id]; if (!s || !h) return; try { await A().sendNotifStrict(b.dataset.uid, 'hinv_' + h.id + '_' + me(), { kind: 'hudinvite', text: String(h.title || '').slice(0, 80), ref: 'hud:' + h.id }); s.sent = (s.sent || []).concat([b.dataset.uid]); draw(); } catch (e) { toast('Couldn’t send the invite.'); } };

// ---------------- Club chat (F9-07): going members only, closes 24 hours after the Club ----------------
export const MSG_LIMIT = 60;
REG.clicks.clchat = b => openChat(b.dataset.id);
export function openChat(id) {
  const h = cs.byId[id]; if (!h) return; const d = detOf(h); if (!d) { toast('Only people going can chat.'); return; }
  const t = { p: 'clubchat', id, msgs: [], loaded: false, limit: MSG_LIMIT, out: [], draft: '' }; push(t);
  t.un = A().fb.watch(`huddles/${id}/messages`, { orderBy: ['at', 'desc'], limit: t.limit }, rows => { t.msgs = rows.reverse(); t.loaded = true; patchChat(t); }, () => { t.fail = true; t.loaded = true; patchChat(t); });
}
REG.leaves.clubchat = t => { try { t.un && t.un(); } catch (e) { /* gone */ } };
const tclock = ms => { try { return new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
function chatBody(t) {
  const h = cs.byId[t.id], d = h && detOf(h) || { names: {} }, meId = me();
  if (t.fail && !t.msgs.length) return err('Couldn’t load the chat. Check your connection.');
  if (!t.loaded && !t.msgs.length) return '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>';
  const ids = new Set(t.msgs.map(m => m.id)), list = t.msgs.concat(t.out.filter(o => !ids.has(o.id)).map(o => ({ id: o.id, from: meId, text: o.text, at: o.at, out: o })));
  if (!list.length) return '<p class="k-help k4-hi">Say hi 👋 Be kind: everyone here came to move.</p>';
  return list.map(m => {
    const mine = m.from === meId; if (blocked().includes(m.from)) return `<div class="k4-msg" data-key="m:${esc(m.id)}"><span class="k4-collapsed">Message from someone you blocked.</span></div>`;
    const who = (d.names || {})[m.from] || 'Former member', fail = m.out && m.out.failed;
    return `<div class="k4-msg ${mine ? 'mine' : 'theirs'}" data-key="m:${esc(m.id)}">${mine ? '' : `<span class="k4-from">${esc(who)}${m.from === (h && h.by) ? ' · Host' : ''}</span>`}<button type="button" class="k4-bub${mine ? ' mine' : ''}" ${act('clmsg', { id: m.id })} aria-label="${esc((mine ? 'You' : who) + ': ' + C.clip(m.text, 80) + '. Message actions')}">${esc(mine ? m.text : A().maskBad(m.text))}<span class="k4-t">${esc(m.at ? tclock(m.at) : '')}</span></button>${fail ? `<span class="k4-fail"><button type="button" class="k-linkbtn" ${act('clretrymsg', { id: m.id })}>${icon('alert', 14)} Not sent. Tap to retry</button></span>` : ''}${mine && !fail && t.out.some(o => o.id === m.id && !o.failed) ? `<span class="k4-state">${icon('clock', 14)} ${online() ? 'Sending' : 'Sends when you’re back online'}</span>` : ''}</div>`;
  }).join('');
}
function patchChat(t) { const el = document.getElementById('kcmsgs'); if (!el || top() !== t) return; const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 80; morph(el, chatBody(t)); if (stick) el.scrollTop = el.scrollHeight; }
REG.views.clubchat = t => {
  const h = cs.byId[t.id]; if (!h) return page('Event chat', '<p class="k-help">This chat isn’t available.</p>');
  const cstate = K.chatState(h, Date.now()), d = detOf(h);
  const foot = cstate !== 'open' ? `<div class="k4-foot">${banner('', 'lock', cstate === 'cancelled' ? 'This event was cancelled, so the chat is closed.' : K.CHAT_CLOSED)}</div>`
    : `<div class="k4-foot"><form data-kcform="clsend" class="k4-composer" novalidate><label class="k-sr" for="kcin">Message</label><textarea id="kcin" rows="1" maxlength="1000" placeholder="Message the event" class="k4-ta" data-kcin="clmsgdraft"></textarea><button type="submit" class="k-iconbtn k4-send" aria-label="Send">${icon('send', 24)}</button></form><div id="kcerr" class="k-error" role="alert" hidden></div></div>`;
  return `<div class="k-page k3-page k4-chatpage" role="dialog" aria-modal="true" aria-labelledby="kct">
    <header class="k-page-head">${ibtn('back', 'Back', 'back')}<span class="k4-headbtn"><span class="k-row-main"><h1 id="kct" tabindex="-1">${esc(h.title)}</h1><small>${d ? (d.going || []).length : K.countOf(h)} going · event chat</small></span></span></header>
    ${!online() ? `<div class="k4-offline">${icon('wifi-off', 16)} Offline. Messages send when you’re back online.</div>` : ''}
    <div id="kcmsgs" class="k4-msgs" role="log" aria-label="Event chat messages" tabindex="0">${chatBody(t)}</div>${foot}</div>`;
};
REG.views.clubchat.after = t => { const m = document.getElementById('kcmsgs'); if (m) m.scrollTop = m.scrollHeight; };
REG.inputs.clmsgdraft = v => { const t = top(); if (t && t.p === 'clubchat') t.draft = v; };
REG.submits.clsend = async () => {
  const t = top(), ta = document.getElementById('kcin'); if (!t || t.p !== 'clubchat' || !ta) return; const text = ta.value.trim().slice(0, 1000), er = document.getElementById('kcerr'); if (!text) return;
  if (A().hasBadWords(text)) { if (er) { er.textContent = A().BAD_MSG; er.hidden = false; } ta.focus(); return; }
  const why = KC.hasPhone(text) ? 'Please don’t share phone numbers here. Use KinnFit chat.' : KC.hasMoney(text) ? KC.MONEY_MSG : ''; // v5.7.0 (C10): event chat too
  if (why) { if (er) { er.textContent = why; er.hidden = false; } ta.focus(); return; }
  if (er) er.hidden = true; const item = { id: A().rid(), text, at: Date.now(), failed: false }; t.out.push(item); ta.value = ''; t.draft = ''; ta.style.height = 'auto'; await sendMsg(t, item); ta.focus();
};
async function sendMsg(t, item) {
  item.failed = false; patchChat(t);
  try { await A().fb.set(`huddles/${t.id}/messages/${item.id}`, { from: me(), text: item.text, at: A().fb.now() }); t.out = t.out.filter(o => o.id !== item.id); A().pushSend({ t: 'hmsg', h: t.id, m: item.id }); }
  catch (e) { item.failed = true; A().announce('Message not sent. Tap to retry.'); }
  patchChat(t);
}
REG.clicks.clretrymsg = b => { const t = top(), it = t && t.out.find(o => o.id === b.dataset.id); if (it) sendMsg(t, it); };
const msgOf = (t, id) => t.msgs.find(m => m.id === id) || (t.out.find(o => o.id === id) ? Object.assign({ from: me() }, t.out.find(o => o.id === id)) : null);
REG.clicks.clmsg = b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (!m) return; openSheet({ t: 'clmsg', id: m.id }); };
REG.sheets.clmsg = s => {
  const t = top(), m = t && msgOf(t, s.id), h = t && cs.byId[t.id]; if (!m || !h) return ''; const mine = m.from === me(), host = h.by === me(), d = detOf(h), n = (d && d.names || {})[m.from] || 'Member';
  return sheet('Message', `<div class="k4-quote-prev">${esc(C.clip(m.text, 200))}</div><div class="k-list">${navRow('copy', 'Copy', '', 'clmsgcopy', { id: m.id })}
    ${!mine ? navRow('flag', 'Report', '', 'clmsgreport', { id: m.id }) : ''}${mine || host ? navRow('trash', host && !mine ? 'Remove message' : 'Delete for everyone', host && !mine ? 'Removes it for all members' : '', 'clmsgdel', { id: m.id }) : ''}
    ${!mine ? `<button type="button" class="k-row k-row--danger is-link" ${act('block', { uid: m.from })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(first(n))}</span></button>` : ''}</div>`);
};
REG.clicks.clmsgcopy = async b => { const t = top(), m = t && msgOf(t, b.dataset.id); closeSheet(); toast(m && await copyText(m.text) ? 'Copied.' : 'Couldn’t copy.'); };
REG.clicks.clmsgreport = b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (!m) return; st.sheet = null; openReport({ title: 'Report message', chat: 'hud:' + t.id, msg: m.id, about: m.from, text: m.text }); };
REG.clicks.clmsgdel = async b => { const t = top(), m = t && msgOf(t, b.dataset.id); if (!m) return; closeSheet(); try { await A().fb.del(`huddles/${t.id}/messages/${m.id}`); toast('Message removed.'); } catch (e) { toast('Couldn’t remove the message.'); } };

// ---------------- after the Club (F9-17): one private answer per person ----------------
export function openAfter(id) { const h = cs.byId[id]; if (!h) return; X.answered(id).then(a => { if (a) { toast('You already answered. Thanks.'); return; } push({ p: 'clafter', id, how: '', host: '', rep: false }); }); }
REG.views.clafter = t => {
  const h = cs.byId[t.id]; if (!h) return page('After the event', '<p class="k-help">This event isn’t available.</p>'); const host = h.by === me();
  const opt = (name, val, label, cur) => `<label class="k-opt"><input type="radio" name="${name}" value="${val}" data-kcin="${name}"${cur === val ? ' checked' : ''}><span class="k-opt-main"><b>${esc(label)}</b></span></label>`;
  return page('After the event', `<div class="k-block k-block--peach"><h2 class="k5-title">How was ${esc(h.title)}?</h2><span>Only you see your answer.</span></div>
    <fieldset class="k3-fs"><legend class="k-label">How did it go?</legend>${K.HOW.map(x => opt('claft', x[0], x[1], t.how)).join('')}</fieldset>
    ${t.how && t.how !== 'skip' && !host ? `<fieldset class="k3-fs"><legend class="k-label">Did ${esc(K.hostFirst(h))} show up?</legend>${opt('clhost', 'yes', 'Yes', t.host)}${opt('clhost', 'no', 'No', t.host)}</fieldset>` : ''}
    <div class="k4-stack">${btn('Send', 'clsendafter', { dis: !t.how || (t.how !== 'skip' && !host && !t.host) || t.busy || !online() })}${!host && isFriend(h.by) && t.how && t.how !== 'skip' ? ghost('Thank ' + K.hostFirst(h), 'clthank', { icon: 'heart', dis: t.thanked }) : ''}${ghost('Report a problem', 'clafterreport', { icon: 'flag' })}${host ? ghost('Host again', 'clagain', { d: { id: h.id }, icon: 'refresh' }) : ''}</div>${t.err ? err(t.err) : ''}${!online() ? '<p class="k-help">Needs internet.</p>' : ''}`);
};
REG.inputs.claft = v => { const t = top(); if (t && t.p === 'clafter') { t.how = v; if (v === 'skip') t.host = ''; draw(); } };
REG.inputs.clhost = v => { const t = top(); if (t && t.p === 'clafter') { t.host = v; draw(); } };
REG.clicks.clsendafter = async () => {
  const t = top(), h = t && cs.byId[t.id]; if (!t || !h || t.busy) return; t.busy = true; t.err = ''; draw();
  const r = await X.sendAfter(h, t.how, h.by === me() ? 'na' : t.host || 'na', t.rep); t.busy = false;
  if (r === 'error') { t.err = 'Couldn’t send. Try again.'; draw(); return; }
  toast(r === 'ok' ? 'Thanks. Your answer is private.' : 'You already answered. Thanks.'); pop(); redraw();
};
REG.clicks.clthank = async () => { const t = top(), h = t && cs.byId[t.id]; if (!h) return; try { await A().sendNotifStrict(h.by, 'shout_' + h.id.slice(0, 20) + '_' + me(), { kind: 'shoutout', text: 'Thanks for hosting ' + h.title + '!' }); t.thanked = true; toast('Thank you sent.'); draw(); } catch (e) { toast('Couldn’t send the thank you.'); } };
REG.clicks.clafterreport = () => { const t = top(), h = t && cs.byId[t.id]; if (!h) return; t.rep = true; openReport({ title: 'Report a problem', chat: 'club', msg: h.id, about: h.by, text: 'After event: ' + h.title }); };
REG.clicks.clagain = b => { const h = cs.byId[b.dataset.id], d = h && detOf(h); if (!h || !d) return; pop(); const kc = P8.communityOf(h.id); H.startHosting(kc && P8.hostable().includes(kc) ? { copyOf: { h, d }, forClub: kc.id, club: { name: kc.name } } : { copyOf: { h, d } }); };
