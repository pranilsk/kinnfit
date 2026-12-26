// KinnFit 4.0 P5 controller, part 2: hosting a Club (F9-08 to F9-15, F9-19): rules, three steps and a review, requests, edit with the spot locked
// once people join, and cancel with a reason that everyone is told. Pages are pushed on the same stack as the rest of Clubs (p4x.js).
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {retryBanner} from './states.js';
import * as C from './crew.js';
import * as K from './clubs.js';
import {AREAS, searchAreas, nearestArea} from './areas.js';
import {REG, st, U, S, online, first, face, ls, act, btn, ghost, small, ibtn, err, banner, empty, page, sheet, push, pop, popWhile, replace, draw, top, openSheet, closeSheet, closeAll, openReport} from './p4x.js';
import * as X from './p5x.js';
import * as CV from './cover.js'; // v5.0.2 (owner): cover photos
import * as BU from './bannerui.js'; // v5.7.0 (owner): banner maker
import {cs, A, me, detPath, stateOf, redraw, toast} from './p5x.js';

export function setup() { /* views register below at import time */ }
const bad = t => A().hasBadWords(t) || A().badName(t);
const DAYS60 = 60 * K.DAY;
const pad = n => String(n).padStart(2, '0');
function blankForm(o) {
  const c = cs.center || X.defaultCenter(), now = Date.now(), t = new Date(now + K.DAY); t.setHours(7, 0, 0, 0);
  const f = { title: '', kind: 'run', dur: 60, lat: c.lat, lng: c.lng, areaName: '', place: '', day: C.dayInput(t.getTime()), time: C.timeInput(t.getTime()), mode: 'open', cap: 10, note: '', publicOk: false, nearMe: false, gps: null };
  // v5.6.0 (owner): an event started inside a community starts from that community's kind.
  // v5.8.0 (owner): not from its location. Events can be anywhere, so the host picks; the community's usual spot is one tap away.
  if (o && o.forClub) { f.kc = o.forClub; f.mo = true; } // v5.6.1: a community event, members-only unless the host opens it up
  if (o && o.club) { const k = o.club; if (K.KINDS.some(x => x[0] === k.kind)) f.kind = k.kind; f.spot = { lat: k.plat != null ? k.plat : k.lat, lng: k.plng != null ? k.plng : k.lng, areaName: k.area || '', place: k.place || '' }; if (typeof k.cover === 'string' && k.cover.slice(0, 11) === 'data:image/') f.cover = k.cover; } // v5.7.0 (S3): the community's banner, changeable
  if (o && o.copyOf) { const { h, d } = o.copyOf; Object.assign(f, { title: h.title, kind: h.kind, dur: h.dur, lat: d.plat, lng: d.plng, areaName: h.area, place: d.place, mode: h.mode, cap: h.cap, note: d.note || '' }); }
  return f;
}
const whenOf = f => C.whenOf(f.day, f.time);
const asForm = f => Object.assign({}, f, { when: whenOf(f) });
function errorsOf(f, extra) { return K.validateHost(asForm(f), Object.assign({ now: Date.now(), bad }, extra || {})); }

// ---------------- start: host rules (first time), then step 1 ----------------
export async function startHosting(o) {
  if (!online()) { toast('Needs internet to host an event.'); return; }
  const lim = await X.hostLimit().catch(() => ({ key: 'a', live: 0 }));
  if (!lim.key) { toast('You can host up to ' + K.MAX_HOST + ' upcoming events. Cancel or finish one to host another.'); return; }
  cs.forClub = (o && o.forClub) || ''; // v2 E5: an event started from a club goes on the club's list
  cs.forClubName = cs.forClub && o.club ? o.club.name || '' : '';
  cs.hf = blankForm(o); cs.hedit = null; cs.herr = {}; cs.hshow = false; cs.hdirty = !!(o && o.copyOf);
  if (!X.rulesSeen()) push({ p: 'clrules', first: true }); else push({ p: 'clh1' });
}
REG.clicks.clrules = () => push({ p: 'clrules', first: false });
REG.views.clrules = t => {
  const rules = ['No charging, collecting money or selling anything.', 'Meet at a public place such as a park gate, gym or cafe. Never at a home.', 'Be respectful. Everyone is here to move.', 'You can remove someone from your event. They’re told and can’t rejoin.', 'People can report you or your event. We review reports and remove events that break these rules.'];
  return page('Before you host', `<div class="k-block k-block--lav"><h2 class="k5-title">Events are free, public meetups</h2><span>Asking for money, selling or meeting at a home isn’t allowed.</span></div>
    <ul class="k4-list k5-tips">${rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${t.first ? `<label class="k-check-item"><input type="checkbox" id="clrulesok" data-kcin="clrulesok"${t.ok ? ' checked' : ''}><span>I’ll follow these rules.</span></label>${t.err && !t.ok ? `<p class="k-error" role="alert" id="clrules-e">Tick the box to agree to the rules first.</p>` : ''}<div class="k4-stack">${btn('Continue', 'clrulesgo')}</div>` : `<div class="k4-stack">${ghost('Close', 'back')}</div>`}`);
};
REG.inputs.clrulesok = v => { const t = top(); if (t && t.p === 'clrules') { t.ok = !!v; draw(); } };
REG.clicks.clrulesgo = () => { const t = top(); if (!t) return; if (!t.ok) { t.err = true; draw(); return; } // v4.2.2 (U5): say why Continue did nothing
  X.markRules(); replace({ p: 'clh1' }); };

// ---------------- common step frame ----------------
const stepTop = (n, title) => `<p class="k-help k5-step" id="k5step">Step ${n} of 3${cs.forClubName ? ' · For <b>' + esc(cs.forClubName) + '</b>' : ''}</p>`; // v5.6.0: say which community
const frame = (n, title, body, nextLabel, nextKey) => page(title, `${stepTop(n)}${!online() ? banner('warn', 'wifi-off', 'Needs internet. You can fill this in, but publishing needs a connection.') : ''}${body}
  <div class="k4-stack k5-nav">${btn(nextLabel, nextKey)}${ghost(n === 1 ? 'Cancel' : 'Back', 'clhback')}</div>`, { noBack: true, right: ibtn('close', 'Close', 'clhclose') });
const val = id => { const e = document.getElementById(id); return e ? e.value : undefined; };
const fieldErr = (e, k, id) => e && e[k] ? `<span class="k-error" id="${id}-e" role="alert">${icon('alert', 16)}<span>${esc(e[k])}</span></span>` : '';
const inp = (id, label, v, o = {}) => `<div class="k-field"><label class="k-label" for="${id}">${esc(label)}</label>${o.area ? `<textarea class="k-input" id="${id}" rows="3" maxlength="${o.max}" data-kcin="${id}" placeholder="${esc(o.ph || '')}"${o.err ? ' aria-invalid="true"' : ''}>${esc(v)}</textarea>` : `<input class="k-input" id="${id}" type="${o.type || 'text'}" ${o.max ? `maxlength="${o.max}"` : ''} value="${esc(v)}" data-kcin="${id}" placeholder="${esc(o.ph || '')}" autocomplete="off"${o.min ? ` min="${o.min}"` : ''}${o.maxv ? ` max="${o.maxv}"` : ''}${o.err ? ` aria-invalid="true" aria-describedby="${id}-e"` : ''}>`}${o.help && !o.err ? `<span class="k-help">${esc(o.help)}</span>` : ''}${fieldErr(o.errs, o.errKey, id)}</div>`;
const fld = (k, id) => (v) => { if (cs.hf) { cs.hf[k] = v; cs.hdirty = true; } };
['title', 'place', 'note', 'day', 'time'].forEach(k => { REG.inputs['hf_' + k] = v => { if (cs.hf) { cs.hf[k] = v; cs.hdirty = true; } }; });
REG.inputs.hf_cap = v => { if (cs.hf) { cs.hf.cap = Math.max(0, Math.min(99, parseInt(v, 10) || 0)); cs.hdirty = true; } };
REG.inputs.hf_kind = v => { if (cs.hf) { cs.hf.kind = v; cs.hdirty = true; draw(); } };
REG.inputs.hf_dur = v => { if (cs.hf) { cs.hf.dur = +v; cs.hdirty = true; draw(); } };
REG.inputs.hf_mo = v => { if (cs.hf) { cs.hf.mo = v === 'mo'; cs.hdirty = true; draw(); } };
REG.inputs.hf_mode = v => { if (cs.hf) { cs.hf.mode = v; cs.hdirty = true; draw(); } };
REG.inputs.hf_pub = v => { if (cs.hf) { cs.hf.publicOk = !!v; if (cs.herr) delete cs.herr.publicOk; } };
const grab = () => { ['title', 'place', 'note', 'day', 'time'].forEach(k => { const v = val('hf_' + k); if (v !== undefined && cs.hf) cs.hf[k] = v; }); const c = val('hf_cap'); if (c !== undefined && cs.hf) cs.hf.cap = parseInt(c, 10) || 0; };
REG.clicks.clhback = async () => {
  const t = top(); if (!t) return;
  if (t.p === 'clh1' || t.p === 'cledit') { if (cs.hdirty && t.p === 'clh1' && !(await confirmDialog({ title: 'Discard this event?', body: 'What you filled in will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', danger: true }))) return; leaveHost(); return; }
  grab(); pop();
};
REG.clicks.clhclose = async () => { const t = top(); grab(); if (cs.hdirty && !(await confirmDialog({ title: 'Discard this event?', body: 'What you filled in will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', danger: true }))) return; leaveHost(); };
const HOST_PAGES = ['clh1', 'clh2', 'clh3', 'clreview', 'cledit', 'clrules'];
// v4.2.4: all the event pages come off together and the page below is drawn once. Popping them one by one redrew each
// step page after its form was cleared, which threw and left the screen stuck on "Publishing…".
function leaveHost() { destroyPin(); cs.hf = null; cs.hedit = null; cs.hdirty = false; popWhile(t => HOST_PAGES.includes(t.p)); }

// ---------------- step 1: what ----------------
REG.views.clh1 = () => {
  const f = cs.hf, e = cs.hshow ? errorsOf(f) : {};
  return frame(1, 'What are you hosting?', `${inp('hf_title', 'Name of your event', f.title, { max: 60, ph: 'Sunday 5k', err: e.title, errs: e, errKey: 'title' })}
    <fieldset class="k3-fs k5-kinds"><legend class="k-label">What will you do?</legend><div class="k5-tiles">${K.KINDS.map(k => `<label class="k5-tile k-block--${k[3]}${f.kind === k[0] ? ' is-on' : ''}"><input type="radio" name="hfk" value="${k[0]}" data-kcin="hf_kind"${f.kind === k[0] ? ' checked' : ''}><span class="k5-tilei" aria-hidden="true">${icon(k[2], 26)}</span><span>${esc(k[1])}</span></label>`).join('')}</div></fieldset>
    <fieldset class="k3-fs"><legend class="k-label">How long?</legend><div class="k-chips">${K.DURS.map(d => `<label class="k-chip${f.dur === d[0] ? ' is-on' : ''}"><input type="radio" name="hfd" value="${d[0]}" data-kcin="hf_dur" class="k-sr"${f.dur === d[0] ? ' checked' : ''}>${esc(d[1])}</label>`).join('')}</div></fieldset>
    ${CV.coverFieldHTML(f.cover, act('clhcover'), act('clhcoverx'))}`, 'Continue', 'clh1go');
};
REG.clicks.clhcover = () => { grab(); const f = cs.hf; if (!f) return; BU.openBanner(A(), { name: f.title || cs.forClubName, suggest: f.areaName || (f.spot && f.spot.areaName) || '', kind: f.kind, tagline: cs.forClubName && f.title ? cs.forClubName : '' }, d => { if (cs.hf) { cs.hf.cover = d; draw(); } }); }; // v5.0.2 (owner); v5.7.0: banner or photo
REG.clicks.clhcoverx = () => { grab(); if (cs.hf) { delete cs.hf.cover; draw(); } };
REG.clicks.clh1go = () => { grab(); cs.hshow = true; const e = errorsOf(cs.hf); if (e.title || e.kind || e.dur) { draw(); const el = document.getElementById('hf_title'); if (el && e.title) el.focus(); return; } cs.hshow = false; push({ p: 'clh2' }); };

// ---------------- step 2: where and when (F9-09) ----------------
// v6.3.0 (TS4): "Use my location" saves the pin to about 100 m (3 decimal places); a spot the host picks or moves to stays exact.
const round3 = v => Math.round(v * 1000) / 1000;
const gpsNear = f => f.gps && K.meters(f.gps.lat, f.gps.lng, f.lat, f.lng) < 150;
function previewText(f) { return f.areaName ? K.previewChip(f) : 'No location yet. Pick an area, or drag the map to the spot.'; }
const hasSpot = f => !!(f && f.spot && f.spot.areaName && Number.isFinite(f.spot.lat) && Number.isFinite(f.spot.lng));
REG.clicks.clhspot = () => { grab(); const f = cs.hf; if (!hasSpot(f)) return; Object.assign(f, f.spot, { nearMe: false, gps: null, publicOk: false }); cs.hdirty = true; if (cs.hmap) { try { cs.hmap.jumpTo({ center: [f.lng, f.lat], zoom: 15.5 }); } catch (e) { /* ignore */ } } draw(); };
REG.views.clh2 = () => {
  const f = cs.hf, e = cs.hshow ? errorsOf(f) : {}, near = !!gpsNear(f), now = Date.now();
  const min = C.dayInput(now), max = C.dayInput(now + DAYS60);
  return frame(2, 'Where and when?', `<div class="k-banner" role="note">${icon('info', 20)}<span class="k-banner-main"><span>Pick a public place like a park gate, gym or cafe. Never a home.</span></span></div>
    <div class="k4-actions">${small('Pick an area', 'clharea', { icon: 'search' })}${small(cs.hlocating ? 'Finding you…' : 'Use my location', 'clhloc', { icon: 'map-pin', dis: cs.hlocating })}${hasSpot(f) && !(f.lat === f.spot.lat && f.lng === f.spot.lng && f.areaName) ? small('Community’s usual spot', 'clhspot', { icon: 'users' }) : ''}</div>${cs.hdenied ? banner('warn', 'map-pin', 'Location is blocked for KinnFit. Pick an area or move the pin instead.') : ''}
    ${cs.hpinFail ? banner('warn', 'alert', 'The map didn’t load. Pick an area and say where exactly below.') : `<div class="k5-pinwrap"><div class="k5-hpin" id="k5hpin" data-own="1" tabindex="0" role="application" aria-label="Meeting point map. The pin is at the centre. Use arrow keys, or the buttons below, to move the map under the pin."><span class="k-help k5-maploading">Loading the map…</span></div><span class="k5-cross" aria-hidden="true">${icon('map-pin', 36)}</span>
      <div class="k5-mapctl">${ibtn('plus', 'Zoom in', 'clhzoom', { v: 1 })}${ibtn('minus', 'Zoom out', 'clhzoom', { v: -1 })}</div></div>
      <div class="k5-dpad" role="group" aria-label="Move the pin">${ibtn('chevron', 'Move pin north', 'clhpan', { x: 0, y: 1 })}<span><button type="button" class="k-iconbtn k5-w" ${act('clhpan', { x: -1, y: 0 })} aria-label="Move pin west">${icon('back', 24)}</button><button type="button" class="k-iconbtn" ${act('clhpan', { x: 0, y: -1 })} aria-label="Move pin south">${icon('chevron', 24)}</button><button type="button" class="k-iconbtn" ${act('clhpan', { x: 1, y: 0 })} aria-label="Move pin east">${icon('chevron', 24)}</button></span></div>`}
    <p class="k5-chip" id="k5chip" role="status">${icon('eye', 16)} ${esc(previewText(f))}</p>${fieldErr(e, 'area', 'k5chip')}${fieldErr(e, 'pin', 'k5chip')}
    ${near ? `<label class="k-check-item"><input type="checkbox" id="hf_pub" data-kcin="hf_pub"${f.publicOk ? ' checked' : ''}><span><b>Is this a public place?</b> Your pin is at your current location. Tick if it’s a park, gym or cafe, not a home.</span></label>${fieldErr(e, 'publicOk', 'hf_pub')}` : ''}
    ${inp('hf_place', 'Where exactly?', f.place, { max: 80, ph: 'Cubbon Park, main gate', err: e.place, errs: e, errKey: 'place', help: 'Only people who join see this.' })}
    <div class="k5-two">${inp('hf_day', 'Day', f.day, { type: 'date', min, maxv: max, err: e.when, errs: e, errKey: 'when' })}${inp('hf_time', 'Start time', f.time, { type: 'time' })}</div>`, 'Continue', 'clh2go');
};
REG.views.clh2.after = () => pinAfter();
REG.clicks.clh2go = () => { grab(); cs.hshow = true; const e = errorsOf(cs.hf); if (e.when || e.area || e.pin || e.place || e.publicOk) { draw(); const id = e.place ? 'hf_place' : e.when ? 'hf_day' : null; const el = id && document.getElementById(id); if (el) el.focus(); return; } cs.hshow = false; push({ p: 'clh3' }); };
REG.clicks.clharea = () => { grab(); cs.areaQ = ''; openSheet({ t: 'clharea' }); };
REG.sheets.clharea = () => {
  const list = searchAreas(cs.areaQ);
  return sheet('Pick an area', `<div class="k-field"><label class="k-label" for="clq">Search an area or city</label><input class="k-input" id="clq" type="search" data-kcin="clq" value="${esc(cs.areaQ)}" placeholder="Koramangala, Bandra, Salt Lake" autocomplete="off"></div>
    ${list.length ? `<div class="k-list">${list.map(a => `<button type="button" class="k-row is-link" ${act('clhareago', { lat: a[2], lng: a[3] })}>${icon('map-pin', 20)}<span class="k-row-main">${esc(a[0])}<small>${esc(a[1])}</small></span></button>`).join('')}</div>` : '<p class="k-help">No area matches. Try a nearby city.</p>'}<p class="k-help">After picking, move the pin to the exact meeting point.</p>`);
};
REG.clicks.clhareago = b => { const f = cs.hf; f.lat = +b.dataset.lat; f.lng = +b.dataset.lng; const a = nearestArea(f.lat, f.lng); f.areaName = a ? 'Near ' + a.area[0] + ', ' + a.area[1] : f.areaName; f.nearMe = false; f.gps = null; f.publicOk = false; cs.hdirty = true; closeSheet(); if (cs.hmap) { try { cs.hmap.jumpTo({ center: [f.lng, f.lat], zoom: 15 }); } catch (e) { /* ignore */ } } draw(); };
REG.clicks.clhloc = async () => {
  grab(); cs.hlocating = true; cs.hdenied = false; draw();
  try { const c = await A().getPos(); const f = cs.hf; f.lat = round3(c.latitude); f.lng = round3(c.longitude); f.gps = { lat: f.lat, lng: f.lng }; f.nearMe = true; f.publicOk = false; const a = nearestArea(f.lat, f.lng); if (a) f.areaName = 'Near ' + a.area[0] + ', ' + a.area[1]; cs.hdirty = true; if (cs.hmap) { try { cs.hmap.jumpTo({ center: [f.lng, f.lat], zoom: 16 }); } catch (e) { /* ignore */ } } }
  catch (e) { cs.hdenied = true; }
  cs.hlocating = false; draw();
};
// The pin map: the pin is the centre of the map; buttons move the map under it (no dragging needed).
export function destroyPin() { try { if (cs.hmap) cs.hmap.remove(); } catch (e) { /* gone */ } cs.hmap = null; cs.hmapEl = null; }
REG.leaves.clh2 = () => destroyPin(); REG.leaves.cledit = () => destroyPin();
function pinAfter() {
  const box = document.getElementById('k5hpin'), f = cs.hf; if (!box || !f || cs.hpinFail) return;
  if (cs.hmap && cs.hmapEl) { if (box.firstChild !== cs.hmapEl || box.childNodes.length !== 1) { box.innerHTML = ''; box.appendChild(cs.hmapEl); } try { cs.hmap.resize(); } catch (e) { /* ignore */ } return; }
  if (cs.hmapEl) return;
  const inner = document.createElement('div'); inner.className = 'k5-mapinner'; box.innerHTML = ''; box.appendChild(inner); cs.hmapEl = inner;
  A().makeMap(inner, { lat: f.lat, lng: f.lng }, 15.5).then(m => {
    if (cs.hmapEl !== inner) { m.remove(); return; } cs.hmap = m; try { m.touchZoomRotate.disableRotation(); } catch (e) { /* ignore */ }
    m.on('moveend', ev => { const c = m.getCenter(), g = cs.hf; if (!g) return; if (!g.areaName && !(ev && (ev.originalEvent || ev.kfPan))) return; /* v5.8.0: the map settling by itself never picks a place */ g.lat = c.lat; g.lng = c.lng; const a = nearestArea(g.lat, g.lng); g.areaName = a ? 'Near ' + a.area[0] + ', ' + a.area[1] : g.areaName; const chip = document.getElementById('k5chip'); if (chip && chip.lastChild) chip.lastChild.textContent = ' ' + previewText(g); if (!!gpsNear(g) !== !!document.getElementById('hf_pub')) { grab(); draw(); } });
    m.on('error', e => { if (/style|Failed to fetch/i.test(String(e && e.error && e.error.message || ''))) { cs.hpinFail = true; destroyPin(); draw(); } });
  }).catch(() => { cs.hpinFail = true; destroyPin(); draw(); });
}
REG.clicks.clhzoom = b => { if (cs.hmap) { try { b.dataset.v > 0 ? cs.hmap.zoomIn() : cs.hmap.zoomOut(); } catch (e) { /* ignore */ } } };
REG.clicks.clhpan = b => { const m = cs.hmap; if (!m) return; const c = m.getCenter(), z = m.getZoom(), step = 0.0005 * Math.pow(2, 16 - Math.min(16, z)); try { m.setCenter([c.lng + (+b.dataset.x) * step, c.lat + (+b.dataset.y) * step], { kfPan: true }); } catch (e) { /* ignore */ } };

// ---------------- step 3: who can join (F9-10) ----------------
REG.views.clh3 = () => {
  const f = cs.hf, e = cs.hshow ? errorsOf(f) : {}, opt = (v, label, help) => `<label class="k-opt"><input type="radio" name="hfm" value="${v}" data-kcin="hf_mode"${f.mode === v ? ' checked' : ''}><span class="k-opt-main"><b>${esc(label)}</b><small>${esc(help)}</small></span></label>`;
  const mo = (v, label, help) => `<label class="k-opt"><input type="radio" name="hfmo" value="${v}" data-kcin="hf_mo"${(f.mo !== false) === (v === 'mo') ? ' checked' : ''}><span class="k-opt-main"><b>${esc(label)}</b><small>${esc(help)}</small></span></label>`;
  const who = f.kc ? `<fieldset class="k3-fs"><legend class="k-label">Who is it for?</legend>${mo('mo', 'Members of ' + (cs.forClubName || 'the community') + ' only', 'Only members can see it in their list and join.')}${mo('all', 'Members and people nearby', 'It also shows to people near the area, who can join without joining the community.')}</fieldset>` : ''; // v5.6.1
  return frame(3, 'Who can join?', `${who}<fieldset class="k3-fs"><legend class="k-label">How do people join?</legend>${opt('open', 'Anyone, instantly', 'People are in as soon as they tap I’m in.')}${opt('ask', 'I approve each person', 'People ask, and you let them in.')}</fieldset>
    <div class="k-field"><label class="k-label" for="hf_cap">Max people (2 to 50)</label><div class="k5-step-in"><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('clhcap', { v: -1 })} aria-label="Fewer people">${icon('minus', 20)}</button><input class="k-input k5-capin" id="hf_cap" type="number" inputmode="numeric" min="2" max="50" value="${f.cap}" data-kcin="hf_cap"${e.cap ? ' aria-invalid="true" aria-describedby="hf_cap-e"' : ''}><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('clhcap', { v: 1 })} aria-label="More people">${icon('plus', 20)}</button></div>${fieldErr(e, 'cap', 'hf_cap')}</div>
    ${K.hasPaces(f.kind) ? pacePicker(f) : ''}
    ${inp('hf_note', 'Note for people who join (optional)', f.note, { area: true, max: 200, ph: 'Bring water. We start at the east gate.', err: e.note, errs: e, errKey: 'note', help: 'Only people who join see this note. Don’t ask for payments.' })}`, 'Review', 'clh3go');
};
// Pace groups (v2 E2, spec 39): optional, runs and walks only, up to 4.
function pacePicker(f) {
  const on = f.paces || [];
  return `<fieldset class="k3-fs"><legend class="k-label">Pace groups, min/km (optional)</legend><div class="kf-chiprow kf-pacechips" role="group" aria-label="Pace groups">${K.PACES.map(p => `<button type="button" class="kf-chip kf-press${on.includes(p) ? ' is-selected' : ''}" aria-pressed="${on.includes(p)}" ${act('clhpace', { v: p })}${!on.includes(p) && on.length >= K.MAX_PACES ? ' disabled' : ''}>${esc(p)}</button>`).join('')}</div><p class="k-help">Pick up to ${K.MAX_PACES}. People choose one when they join.</p></fieldset>`;
}
REG.clicks.clhpace = b => { grab(); cs.hf.paces = K.togglePace(cs.hf.paces, b.dataset.v); cs.hdirty = true; draw(); };
REG.clicks.clhcap = b => { grab(); cs.hf.cap = Math.max(2, Math.min(50, (cs.hf.cap || 2) + (+b.dataset.v))); cs.hdirty = true; draw(); };
REG.clicks.clh3go = () => { grab(); cs.hshow = true; const e = errorsOf(cs.hf); if (e.cap || e.note) { draw(); return; } cs.hshow = false; push({ p: 'clreview' }); };

// ---------------- review and publish (F9-11) ----------------
REG.views.clreview = t => {
  const f = cs.hf, k = K.kindOf(f.kind), when = whenOf(f), off = !online(), card = (title, step, rows) => `<div class="k-card"><div class="k5-cardhead"><h3 class="k-group-title">${esc(title)}</h3>${small('Edit', 'clhedit', { d: { step } })}</div>${rows}</div>`;
  return page('Review your event', `<p class="k-help k5-step">Step 3 of 3 · Check everything${cs.forClubName ? ' · For <b>' + esc(cs.forClubName) + '</b>' : ''}</p>${off ? banner('warn', 'wifi-off', 'Needs internet to publish.') : ''}${t.full ? banner('warn', 'alert', 'You can host up to ' + K.MAX_HOST + ' upcoming events. Cancel or finish one first.') : ''}${t.err ? err(t.err) : ''}
    ${card('What', 1, `<p><b>${esc(f.title)}</b><br>${esc(k[1])} · ${esc(String(f.dur))} min</p>`)}
    ${card('Where and when', 2, `<p>${esc(A().planTime(when))}<br>${esc(f.areaName)}</p><p class="k-help">Exact spot (only people who join see it): ${esc(f.place)}</p>`)}
    ${card('Who can join', 3, `${f.kc ? `<p>${f.mo !== false ? 'Members of ' + esc(cs.forClubName || 'the community') + ' only' : 'Members and people nearby'}</p>` : ''}<p>${f.mode === 'ask' ? 'You approve each person' : 'Anyone, instantly'} · up to ${f.cap} people</p>${K.hasPaces(f.kind) && (f.paces || []).length ? `<p class="k-help">Pace groups: ${esc(K.togglePace(f.paces, '').join(' · '))} min/km</p>` : ''}${f.note ? `<p class="k-help">Note (members only): ${esc(f.note)}</p>` : ''}`)}
    <div class="k-card"><h3 class="k-group-title">${icon('eye', 16)} What people see before they join</h3><ul class="k4-list"><li>Name, kind, day and time, length</li><li>${esc(f.areaName)} (a rough area, not a pin)</li><li>How many are going and spots left</li><li>Your first name: <b>${esc(K.first(A().myName()))}</b></li></ul>
      <h3 class="k-group-title">${icon('lock', 16)} Only people who join see</h3><ul class="k4-list"><li>The exact spot and your note</li><li>Who else is going</li></ul></div>
    <p class="k-help">You’re promising to host a free, public event. <button type="button" class="k-linkbtn" ${act('clrules')}>Read the host rules</button></p>
    <div class="k4-stack">${btn(t.busy ? 'Publishing…' : 'Publish event', 'clpublish', { dis: off || t.busy || t.full })}${ghost('Back', 'back')}</div>`, { right: ibtn('close', 'Close', 'clhclose') });
};
REG.clicks.clhedit = b => { const n = +b.dataset.step; grab(); const name = 'clh' + n, i = st.stack.map(x => x.p).lastIndexOf(name); if (i < 0) { push({ p: name }); return; } while (top() && top().p !== name) pop(); draw(); };
REG.clicks.clpublish = async () => {
  const t = top(); if (!t || t.busy) return; grab(); const e = errorsOf(cs.hf);
  if (Object.keys(e).length) { cs.hshow = true; const s = K.stepOfError(e); toast('Fix the highlighted fields first.'); REG.clicks.clhedit({ dataset: { step: s } }); return; }
  t.busy = true; t.err = ''; t.full = false; draw();
  const r = await X.createClub(asForm(cs.hf)); t.busy = false;
  if (r.error === 'limit') { t.full = true; draw(); return; }
  if (r.error) { t.err = r.error === 'denied' ? 'That couldn’t be published. Check the details and try again. Your event is kept here.' : 'Couldn’t publish. Check your connection and try again. Your event is kept here.'; draw(); return; }
  const fc = cs.forClub, fcName = cs.forClubName || '', made = asForm(cs.hf); cs.forClub = ''; cs.forClubName = ''; if (fc && REG.linkKClubEvent) await REG.linkKClubEvent(fc, { id: r.id, title: made.title, when: made.when });
  cs.hdirty = false; const id = r.id; leaveHost(); toast(fcName ? 'Your event is live in ' + fcName + '.' : 'Your event is live. People nearby can find it now.'); A().announce('Your event is live.'); cs.sel = ''; X.loadNearby(true); const P5 = REG.clicks.clopen; P5({ dataset: { id } });
};

// ---------------- edit (F9-14) ----------------
REG.clicks.cledit = async b => {
  const h = cs.byId[b.dataset.id]; if (!h || !online()) { toast('Needs internet.'); return; } const d = await X.getDet(h.id); if (!d) { toast('Couldn’t open the event. Try again.'); return; }
  const f = K.formOf(h, d); Object.assign(f, { day: C.dayInput(h.when), time: C.timeInput(h.when), publicOk: true, nearMe: false, gps: null });
  cs.hf = f; cs.hedit = { id: h.id, h, d }; cs.hshow = false; cs.hdirty = false; push({ p: 'cledit', id: h.id });
};
REG.views.cledit = t => {
  const f = cs.hf, ed = cs.hedit; if (!f || !ed) return page('Edit event', '<p class="k-help">Nothing to edit.</p>');
  const h = cs.byId[ed.id] || ed.h, locked = (ed.d.going || []).length > 1, e = cs.hshow ? errorsOf(f, { editing: true, minGoing: (ed.d.going || []).length }) : {}, off = !online();
  return page('Edit event', `${off ? banner('warn', 'wifi-off', 'Needs internet to save changes.') : ''}${t.err ? err(t.err) : ''}
    ${inp('hf_title', 'Name of your event', f.title, { max: 60, err: e.title, errs: e, errKey: 'title' })}
    <fieldset class="k3-fs"><legend class="k-label">What will you do?</legend><div class="k-chips">${K.KINDS.map(k => `<label class="k-chip${f.kind === k[0] ? ' is-on' : ''}"><input type="radio" name="hfk" value="${k[0]}" data-kcin="hf_kind" class="k-sr"${f.kind === k[0] ? ' checked' : ''}>${esc(k[1])}</label>`).join('')}</div></fieldset>
    <fieldset class="k3-fs"><legend class="k-label">How long?</legend><div class="k-chips">${K.DURS.map(d => `<label class="k-chip${f.dur === d[0] ? ' is-on' : ''}"><input type="radio" name="hfd" value="${d[0]}" data-kcin="hf_dur" class="k-sr"${f.dur === d[0] ? ' checked' : ''}>${esc(d[1])}</label>`).join('')}</div></fieldset>
    <div class="k5-two">${inp('hf_day', 'Day', f.day, { type: 'date', min: C.dayInput(Date.now()), maxv: C.dayInput(Date.now() + DAYS60), err: e.when, errs: e, errKey: 'when' })}${inp('hf_time', 'Start time', f.time, { type: 'time' })}</div>
    ${locked ? `<div class="k-card k5-locked">${icon('lock', 20)}<div><b>Meeting point is locked</b><p>${esc(f.place)} · ${esc(f.areaName)}</p><p class="k-help">The meeting point can’t change once people have joined. Cancel and create a new event instead.</p></div></div>`
      : `<div class="k4-actions">${small('Pick an area', 'clharea', { icon: 'search' })}</div>${cs.hpinFail ? '' : `<div class="k5-pinwrap"><div class="k5-hpin" id="k5hpin" data-own="1" tabindex="0" role="application" aria-label="Meeting point map. The pin is at the centre."><span class="k-help k5-maploading">Loading the map…</span></div><span class="k5-cross" aria-hidden="true">${icon('map-pin', 36)}</span><div class="k5-mapctl">${ibtn('plus', 'Zoom in', 'clhzoom', { v: 1 })}${ibtn('minus', 'Zoom out', 'clhzoom', { v: -1 })}</div></div>
      <div class="k5-dpad" role="group" aria-label="Move the pin">${ibtn('chevron', 'Move pin north', 'clhpan', { x: 0, y: 1 })}<span><button type="button" class="k-iconbtn k5-w" ${act('clhpan', { x: -1, y: 0 })} aria-label="Move pin west">${icon('back', 24)}</button><button type="button" class="k-iconbtn" ${act('clhpan', { x: 0, y: -1 })} aria-label="Move pin south">${icon('chevron', 24)}</button><button type="button" class="k-iconbtn" ${act('clhpan', { x: 1, y: 0 })} aria-label="Move pin east">${icon('chevron', 24)}</button></span></div>`}<p class="k5-chip" id="k5chip">${icon('eye', 16)} ${esc(previewText(f))}</p>${inp('hf_place', 'Where exactly?', f.place, { max: 80, err: e.place, errs: e, errKey: 'place' })}`}
    <fieldset class="k3-fs"><legend class="k-label">How do people join?</legend>${[['open', 'Anyone, instantly'], ['ask', 'I approve each person']].map(m => `<label class="k-opt"><input type="radio" name="hfm" value="${m[0]}" data-kcin="hf_mode"${f.mode === m[0] ? ' checked' : ''}><span class="k-opt-main"><b>${esc(m[1])}</b></span></label>`).join('')}</fieldset>
    <div class="k-field"><label class="k-label" for="hf_cap">Max people (2 to 50)</label><div class="k5-step-in"><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('clhcap', { v: -1 })} aria-label="Fewer people">${icon('minus', 20)}</button><input class="k-input k5-capin" id="hf_cap" type="number" inputmode="numeric" min="2" max="50" value="${f.cap}" data-kcin="hf_cap"><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('clhcap', { v: 1 })} aria-label="More people">${icon('plus', 20)}</button></div>${fieldErr(e, 'cap', 'hf_cap')}</div>
    ${inp('hf_note', 'Note for people who join', f.note, { area: true, max: 200, err: e.note, errs: e, errKey: 'note', help: 'Only people who join see this note.' })}
    <div class="k4-stack">${btn('Save changes', 'clsave', { dis: off })}${ghost('Cancel', 'clhback')}</div>
    ${h && h.status !== 'off' ? `<div class="k4-stack k5-cxzone">${btn('Cancel event', 'clcancel', { cls: 'k-btn--danger', d: { id: ed.id }, dis: off })}<p class="k-help">Everyone going is told. You choose a reason first.</p></div>` : ''}`, { noBack: true, right: ibtn('close', 'Close', 'clhclose') }); // v6.3.0 (E10, owner): Cancel event lives at the bottom of Edit
};
REG.views.cledit.after = () => pinAfter();
REG.clicks.clsave = () => {
  grab(); const ed = cs.hedit; if (!ed) return; cs.hshow = true; const f = cs.hf, e = errorsOf(f, { editing: true, minGoing: (ed.d.going || []).length });
  if (Object.keys(e).length) { draw(); return; }
  const h = cs.byId[ed.id] || ed.h, plan = K.planEdit(h, ed.d, asForm(f), Date.now());
  if (plan.error) { top().err = plan.error; draw(); return; }
  if (!plan.any) { toast('Nothing changed.'); leaveHost(); return; }
  openSheet({ t: 'clsum', plan });
};
const FIELD_LABEL = { title: 'Name', kind: 'Kind', dur: 'Length', mode: 'Who can join', cap: 'Max people', when: 'Day and time', area: 'Area', place: 'Meeting point', note: 'Note' };
REG.sheets.clsum = s => {
  const p = s.plan, keys = [...Object.keys(p.pub).filter(k => !['edited', 'lat', 'lng', 'cell'].includes(k)), ...Object.keys(p.det).filter(k => k === 'note' || k === 'place')], labels = [...new Set(keys.map(k => FIELD_LABEL[k]).filter(Boolean))];
  return sheet('Save these changes?', `<ul class="k4-list">${labels.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${p.timeChanged ? banner('warn', 'clock', p.count ? `<b>${p.count} ${p.count === 1 ? 'person' : 'people'} will be asked to confirm the new time.</b>` : 'The new time will show on your event.') : ''}
    ${s.err ? err(s.err) : ''}<div class="k4-stack">${btn(s.busy ? 'Saving…' : 'Save changes', 'clsavego', { dis: s.busy || !online() })}${ghost('Keep editing', 'sheetclose')}</div>`);
};
REG.clicks.clsavego = async () => {
  const s = st.sheet, ed = cs.hedit; if (!s || s.busy || !ed) return; s.busy = true; s.err = ''; draw();
  const h = cs.byId[ed.id] || ed.h, r = await X.saveEdit(h, ed.d, asForm(cs.hf)); s.busy = false;
  if (r.error) { s.err = r.error; draw(); return; }
  closeSheet(); leaveHost(); toast((r.told ? 'Event updated. ' + r.told + (r.told === 1 ? ' person was' : ' people were') + ' asked to confirm the new time.' : 'Event updated.') + (r.moved ? ' ' + r.moved + ' from the waiting list ' + (r.moved === 1 ? 'is' : 'are') + ' now going.' : '')); redraw();
};

// ---------------- cancel with a reason (F9-15) ----------------
REG.clicks.clcancel = async b => {
  const h = cs.byId[b.dataset.id]; if (!h) return; if (!online()) { toast('Needs internet.'); return; }
  const d = await X.getDet(h.id) || {}, asks = await X.loadAsks(h);
  if (cs.detOk[h.id] === false || cs.asksOk[h.id] === false) { toast('Couldn’t load who’s going. Try again.'); return; } // D-15: never tell "no one else has joined" after a failed read
  push({ p: 'clcancel', id: h.id, cause: '', msg: '', told: new Set([...(d.going || []), ...(d.waitlist || []), ...asks.map(a => a.id)].filter(u => u !== me())).size });
};
REG.views.clcancel = t => {
  const h = cs.byId[t.id]; if (!h) return page('Cancel event', '<p class="k-help">This event isn’t available.</p>');
  return page('Cancel ' + h.title, `<p>Everyone going and everyone who asked will get a notification.</p>
    <p class="k-help" role="status">${t.told ? t.told + (t.told === 1 ? ' person will be told.' : ' people will be told.') : 'No one else has joined yet.'}</p>
    <fieldset class="k3-fs"><legend class="k-label">Why are you cancelling?</legend>${K.CAUSES.map(c => `<label class="k-opt"><input type="radio" name="clcx" value="${c[0]}" data-kcin="clcx"${t.cause === c[0] ? ' checked' : ''}><span class="k-opt-main"><b>${esc(c[1])}</b></span></label>`).join('')}</fieldset>
    <div class="k-field"><label class="k-label" for="clcxm">Add a message (optional)</label><textarea class="k-input" id="clcxm" rows="3" maxlength="140" data-kcin="clcxm">${esc(t.msg)}</textarea><span class="k-help" id="clcxn">${t.msg.length} of 140</span></div>
    ${t.err ? err(t.err) : ''}<div class="k4-stack">${btn(t.busy ? 'Cancelling…' : 'Cancel event', 'clcancelgo', { cls: 'k-btn--danger', dis: !t.cause || t.busy || !online() })}${ghost('Keep event', 'back')}</div>${!online() ? '<p class="k-help">Needs internet.</p>' : ''}`);
};
REG.inputs.clcx = v => { const t = top(); if (t && t.p === 'clcancel') { t.cause = v; draw(); } };
REG.inputs.clcxm = v => { const t = top(); if (t && t.p === 'clcancel') { t.msg = v.slice(0, 140); const n = document.getElementById('clcxn'); if (n) n.textContent = t.msg.length + ' of 140'; } };
REG.clicks.clcancelgo = async () => {
  const t = top(), h = t && cs.byId[t.id]; if (!h || t.busy || !t.cause) return;
  const ok = await confirmDialog({ title: 'Cancel ' + h.title + '?', body: 'Everyone going and everyone who asked will get a notification. This can’t be undone.', confirmLabel: 'Cancel event', cancelLabel: 'Keep event', danger: true }); if (!ok) return;
  t.busy = true; t.err = ''; draw(); const r = await X.once('cancel:' + h.id, () => X.cancelClub(h, t.cause, t.msg.trim())); t.busy = false; if (r === undefined) return;
  if (r.error) { t.err = r.error; draw(); return; }
  pop(); if (top() && top().p === 'cledit') leaveHost(); // v6.3.0 (E10): cancelled from the Edit screen: back to the event
  toast('Event cancelled. ' + (r.told ? r.told + (r.told === 1 ? ' person was told.' : ' people were told.') : '')); redraw();
};

// ---------------- join requests (F9-13) ----------------
REG.clicks.clreqs = async b => { const h = cs.byId[b.dataset.id]; if (!h) return; push({ p: 'clreqs', id: h.id, load: true }); await X.loadAsks(h); const t = top(); if (t && t.p === 'clreqs') { t.load = false; draw(); } };
REG.views.clreqs = t => {
  const h = cs.byId[t.id]; if (!h) return page('Requests', '<p class="k-help">This event isn’t available.</p>'); const l = cs.asks[h.id] || [], d = cs.det[h.id], full = d ? (d.going || []).length >= h.cap : K.isFull(h);
  const row = a => `<div class="k-row k-row--static k4-req">${face(a.id, 40, a.name)}<span class="k-row-main">${esc(K.first(a.name))}<small>${A().getSocial().friends.includes(a.id) ? 'In your crew' : 'Asked to join'}</small></span><span class="k4-reqbtns">${small('Let in', 'clletin', { d: { id: h.id, uid: a.id }, dis: !online() || full })}${small('Decline', 'cldecline', { d: { id: h.id, uid: a.id }, dis: !online() })}<button type="button" class="k-iconbtn" ${act('clreqmore', { id: h.id, uid: a.id })} aria-label="More for ${esc(K.first(a.name))}">${icon('more', 22)}</button></span></div>`;
  return page('Join requests', `${cs.asksOk[h.id] === false && !t.load ? retryBanner('Couldn’t load the requests.', small('Try again', 'clreqsretry', { d: { id: h.id } })) : ''}${full ? banner('warn', 'users', 'It’s full. Raise max people to let more in.') : ''}${t.load ? '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>' : l.length ? `<div class="k-list">${l.map(row).join('')}</div>` : cs.asksOk[h.id] === false ? '' : empty('users', 'No requests', 'When someone asks to join, they show up here.')}`);
};
REG.clicks.clreqsretry = async b => { const h = cs.byId[b.dataset.id]; if (!h) return; const t = top(); if (t && t.p === 'clreqs') { t.load = true; draw(); } await X.loadAsks(h); const t2 = top(); if (t2 && t2.p === 'clreqs') { t2.load = false; draw(); } };
REG.clicks.clletin = async b => { const h = cs.byId[b.dataset.id], a = (cs.asks[b.dataset.id] || []).find(x => x.id === b.dataset.uid); if (!h || !a) return; const r = await X.once('letin:' + h.id, () => X.letIn(h, a)); if (r === undefined) return; toast(r === 'ok' ? K.first(a.name) + ' is in.' : r === 'full' ? 'It’s full. Raise max people to let more in.' : 'Couldn’t let them in. Try again.'); draw(); };
REG.clicks.cldecline = async b => { const h = cs.byId[b.dataset.id], a = (cs.asks[b.dataset.id] || []).find(x => x.id === b.dataset.uid); if (!h || !a) return; toast(await X.declineAsk(h, a) ? 'Request declined. They were told.' : 'Couldn’t decline. Try again.'); draw(); };
REG.clicks.clreqmore = b => openSheet({ t: 'clreqmore', id: b.dataset.id, uid: b.dataset.uid });
REG.sheets.clreqmore = s => { const a = (cs.asks[s.id] || []).find(x => x.id === s.uid), n = a ? K.first(a.name) : 'this person'; return sheet(n, `<div class="k-list">${`<button type="button" class="k-row is-link" ${act('clreqreport', { uid: s.uid, id: s.id })}>${icon('flag', 22)}<span class="k-row-main">Report ${esc(n)}</span></button>`}<button type="button" class="k-row k-row--danger is-link" ${act('clblockreq', { uid: s.uid })}>${icon('ban', 22)}<span class="k-row-main">Block ${esc(n)}</span></button></div>`); };
REG.clicks.clreqreport = b => { const h = cs.byId[b.dataset.id]; st.sheet = null; openReport({ title: 'Report this person', chat: 'club', msg: b.dataset.id, about: b.dataset.uid, text: 'Join request for ' + (h ? h.title : 'an event') }); };
REG.clicks.clblockreq = b => { st.sheet = null; REG.clicks.block({ dataset: { uid: b.dataset.uid } }); };
