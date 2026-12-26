// KinnFit 4.0 P5 core: state and data for Clubs (F9). Views live in p5.js (find, join, club page, chat) and p5h.js (hosting).
// Public summaries come from huddles/{id}; only people going and the host can read huddles/{id}/private/detail (SEC-04).
// Every write that changes who is going also changes the public counts in the same batch; the rules check both documents together.
import {X as X4, st, REG, U, S, SO, online, ls, lsJson, push, pop, draw, top, closeAll} from './p4x.js';
import * as K from './clubs.js';
import {AREAS} from './areas.js';
import {confirmDialog} from './core/dialog.js';
import {readRows, readDoc} from './core/format.js'; // D-15: a failed read is not "none"
import * as NP from '../ui6/newp.js'; // v6.1.0: which notices ring a phone

export const X5 = { A: null };
export const A = () => X5.A;
const fb = () => A().fb;
export const me = () => U().uid;
export const myFirst = () => K.first(A().myName());
export const toast = m => A().toast(m);
export const detPath = id => `huddles/${id}/private/detail`;

export const cs = {
  seg: 'discover', mode: 'list', mseg: 'going', f: { kinds: [], when: 'week', maxKm: 10 },
  center: null, rows: [], loading: false, err: '', loadedAt: 0, loadedKey: '', cellsKey: '', cellsWant: '',
  byId: {}, det: {}, detOk: {}, askDoc: {}, asks: {}, asksOk: {}, slots: undefined, mineAt: 0, mineLoading: false, answered: {}, joinedAt: {}, sel: '',
  map: null, mapEl: null, mapFail: false, sim: [],
  hf: null, hstep: 1, hedit: null, hsaving: false, hdirty: false, locState: 'idle', areaQ: ''
};
export const ctx = () => ({ me: me(), now: Date.now(), mine: S().hMine || [], asked: S().hAsks || [], wait: S().hWait || [], nope: S().hNope || [] });
export const stateOf = h => K.stateOf(h, ctx());
export const redraw = () => { try { A().render(); } catch (e) { /* not ready */ } if (st.stack.length) draw(); };

// ---------------- my lists on my own user document ----------------
// hMine: Clubs I host or go to. hAsks: Clubs I asked to join. hWait: waiting lists I am on. hNope: Clubs that removed me (this phone's memory).
const listAdd = (key, id) => { const l = (S()[key] || []).filter(x => x !== id); l.push(id); S()[key] = l.slice(-60); if (key !== 'hNope') A().saveUser({ [key]: fb().arrAdd(id) }); else ls.set('kinn-hnope-' + me(), JSON.stringify(S()[key])); };
const listDel = (key, id) => { if (!(S()[key] || []).includes(id)) return; S()[key] = S()[key].filter(x => x !== id); if (key !== 'hNope') A().saveUser({ [key]: fb().arrDel(id) }); };
export function bootLists() { if (!S().hNope) S().hNope = lsJson('kinn-hnope-' + me(), []); }
export const safetySeen = () => S().hsafe === true || ls.get('kinn-hsafe') === '1';
export function markSafety() { S().hsafe = true; ls.set('kinn-hsafe', '1'); A().saveUser({ hsafe: true }); }
export const rulesSeen = () => S().hrules === true;
export function markRules() { S().hrules = true; A().saveUser({ hrules: true }); }

// ---------------- the search area ----------------
export function defaultCenter() {
  try { const c = JSON.parse(ls.get('kinn-hcenter')); if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) return c; } catch (e) { /* none saved */ }
  const a = AREAS.find(x => x[0] === S().homeArea) || AREAS[0]; return { lat: a[2], lng: a[3], label: a[0] + ', ' + a[1], gps: false };
}
export function setCenter(c) {
  cs.center = c; ls.set('kinn-hcenter', JSON.stringify({ lat: c.lat, lng: c.lng, label: c.label, gps: !!c.gps }));
  if (!c.gps) { const r = lsJson('kinn-hrecent', []).filter(x => x.label !== c.label); r.unshift({ lat: c.lat, lng: c.lng, label: c.label }); ls.set('kinn-hrecent', JSON.stringify(r.slice(0, 5))); }
  cs.loadedAt = 0; cs.sel = '';
}
// Ask for the phone's location only when the person taps "Near me".
export async function useMyLocation() {
  cs.locState = 'locating'; redraw();
  try { const c = await A().getPos(); setCenter({ lat: c.latitude, lng: c.longitude, label: 'Near me', gps: true }); cs.locState = 'idle'; return true; }
  catch (e) { cs.locState = e && e.code === 1 ? 'denied' : 'failed'; redraw(); return false; }
}

// v5.2.2: with no area picked yet, start where the phone is if the person already allowed location (no new prompt),
// instead of the first area in the list. New communities and events then start there too.
function autoLocate() {
  try { const P = navigator.permissions; if (!P || !P.query) return; P.query({ name: 'geolocation' }).then(p => { if (p && p.state === 'granted' && !ls.get('kinn-hcenter')) useMyLocation().then(ok => { if (ok) { loadNearby(true); redraw(); } }); }).catch(() => {}); } catch (e) { /* no permissions API */ }
}
// ---------------- reading Clubs ----------------
const keep = h => { cs.byId[h.id] = h; return h; };
// v5.2.2: saves of the area queue in order and the same area is saved once, so a search never runs before its own area is
// saved (picking an area used to show "Couldn't load", and opening Club saved the cells twice).
let cellsQ = Promise.resolve();
export function registerCells(cells) {
  const key = cells.join(','); if (cs.cellsWant === key) return cellsQ;
  cs.cellsWant = key;
  cellsQ = cellsQ.catch(() => {}).then(() => fb().set('users/' + me(), { hcells: cells }, true)).then(() => { cs.cellsKey = key; }, e => { if (cs.cellsWant === key) cs.cellsWant = ''; throw e; });
  return cellsQ; // the rules only list Clubs in cells I registered (at most 9)
}
// A list the rules refused because another area was saved in between: save this one again and ask once more.
export async function listInCells(cells, path, q) {
  await registerCells(cells);
  try { return await fb().list(path, q); }
  catch (e) { if (!/permission/i.test(String(e && (e.code || e.message)))) throw e; cs.cellsKey = ''; cs.cellsWant = ''; await registerCells(cells); return fb().list(path, q); }
}
// v5.7.0 (phase 3, C11): a host's track record near here, from their past events (written under the event rules, so it can't
// be made up): events that went ahead and how many people went. Needs the by+v+cell+when index; until it's built, nothing shows.
cs.rec = cs.rec || {};
export const recOf = uid => cs.rec[uid];
export async function loadHostRecord(uid) {
  if (!uid || cs.rec[uid] || !online()) return; cs.rec[uid] = { loading: true };
  try {
    const c = cs.center || defaultCenter(), cells = K.cellsAround(c.lat, c.lng);
    const rows = await listInCells(cells, 'huddles', { where: [['cell', 'in', cells], ['v', '==', 2], ['by', '==', uid], ['when', '<', new Date()]], orderBy: ['when', 'desc'], limit: 30 });
    const ran = rows.filter(h => h.status !== 'off');
    cs.rec[uid] = { past: ran.length, went: ran.reduce((n, h) => n + Math.max(0, (+h.n || 1) - 1), 0), more: rows.length >= 30 };
  } catch (e) { cs.rec[uid] = { err: true }; }
  redraw();
}
export const recordText = r => !r || r.loading || r.err ? '' : r.past ? 'Hosted ' + r.past + (r.more ? '+' : '') + ' event' + (r.past === 1 ? '' : 's') + ' near here · ' + r.went + ' went' : 'New host · first event near here';
export const loadErr = what => online() ? 'Couldn’t load ' + what + '. Try again.' : 'Couldn’t load ' + what + '. Check your connection and try again.';
export async function loadNearby(force) {
  if (!U()) return;
  if (!cs.center) { cs.center = defaultCenter(); if (!ls.get('kinn-hcenter')) autoLocate(); }
  const c = cs.center, key = c.lat + ',' + c.lng;
  if (!online()) return;
  if (cs.loading) { cs.again = true; return; } // v5.2.2: the area changed while loading: load again when this one ends
  if (!force && cs.loadedAt && cs.loadedKey === key && Date.now() - cs.loadedAt < 60000) return;
  cs.loading = true; cs.again = false; cs.err = ''; redraw();
  try {
    const cells = K.cellsAround(c.lat, c.lng);
    const rows = await listInCells(cells, 'huddles', { where: [['cell', 'in', cells], ['v', '==', 2], ['when', '>=', new Date(Date.now() - 36e5)]], orderBy: ['when', 'asc'], limit: 30 });
    cs.rows = rows.map(h => keep(Object.assign(h, { km: K.kmBetween(c.lat, c.lng, h.lat, h.lng) })));
    cs.loadedAt = Date.now(); cs.loadedKey = key;
    A().ensurePubs(cs.rows.map(h => h.by)).then(() => { if (cs.seg === 'discover') redraw(); }).catch(() => {});
  } catch (e) { console.warn('clubs', e); cs.err = loadErr('events'); }
  cs.loading = false; redraw();
  const now = cs.center || c; if (cs.again || now.lat + ',' + now.lng !== key) { cs.again = false; if (now.lat + ',' + now.lng !== key) loadNearby(); }
}
export const hiddenBy = uid => (S().blocked || []).includes(uid);
export const away = uid => { const p = SO().pubs[uid]; return !!p && p.away === true; };
// v5.6.1: a members-only event shows only to members of its community (and its host).
export const seesEvent = h => !h || h.mo !== true || h.by === me() || (S().kclubs || []).includes(h.kc);
export const discoverRows = () => K.filterClubs(cs.rows.filter(seesEvent), cs.f, { me: me(), now: Date.now(), blocked: S().blocked || [], away });
// All Clubs I know about (mine, asked, waiting) for My Clubs, Chats and Home.
export async function loadMine(force) {
  if (!U() || cs.mineLoading || !online()) return; if (!force && cs.mineAt && Date.now() - cs.mineAt < 45000) return;
  cs.mineLoading = true; bootLists();
  try {
    const ids = [...new Set([...(S().hMine || []), ...(S().hAsks || []), ...(S().hWait || [])])].slice(-40);
    const docs = await Promise.all(ids.map(id => fb().get('huddles/' + id).then(d => d ? keep(Object.assign(d, { id })) : (cs.byId[id] = null), () => undefined)));
    let old = []; try { old = await fb().list('huddles', { where: [['going', 'array-contains', me()]], limit: 30 }); } catch (e) { /* none */ }
    old.forEach(h => { if (h.v !== 2) keep(h); });
    // Prune what is gone or older than 90 days; notice approvals and promotions that happened while I was away.
    const now = Date.now();
    for (const id of ids) {
      const h = cs.byId[id];
      if (h === null || (h && now - Math.max(K.endsAt(h), h.cxat || 0) > K.KEEP_DAYS * K.DAY && h.by !== me())) { ['hMine', 'hAsks', 'hWait'].forEach(k => listDel(k, id)); continue; }
      if (h && h.v === 2 && h.by !== me() && ((S().hAsks || []).includes(id) || (S().hWait || []).includes(id)) && h.status !== 'off') {
        const d = await fb().get(detPath(id)).catch(() => null);
        if (d && (d.going || []).includes(me())) { cs.det[id] = d; listAdd('hMine', id); listDel('hAsks', id); listDel('hWait', id); toast('You’re in ' + h.title + '.'); }
        else if ((S().hAsks || []).includes(id)) { const a = await fb().get(`huddles/${id}/asks/${me()}`).catch(() => undefined); cs.askDoc[id] = a === undefined ? cs.askDoc[id] : a; }
      }
      if (h && (S().hAsks || []).includes(id) && (h.status === 'off' || K.endsAt(h) < now)) listDel('hAsks', id);
    }
    void docs; cs.mineAt = Date.now();
  } catch (e) { console.warn('mine', e); }
  cs.mineLoading = false; redraw();
}
export async function getClub(id) { const d = await fb().get('huddles/' + id); if (!d) { cs.byId[id] = null; return null; } return keep(Object.assign(d, { id })); }
// Pace groups (E2): a member sets or clears only their own pace.
export async function setPace(h, p) { try { await fb().update(detPath(h.id), { ['pace.' + me()]: p || fb().delField() }); return true; } catch (e) { return false; } }
// Check-in (E1): the host writes the whole "checked" list (rules: host only, people going, inside the check-in window).
export async function setChecked(h, list) { try { await fb().update(detPath(h.id), { checked: list }); return true; } catch (e) { return false; } }
// D-15: cs.detOk[id] is false when the read failed (the screen draws Retry), true when it worked (a missing detail is then really missing).
export async function getDet(id) { const r = await readDoc(() => fb().get(detPath(id))); cs.detOk[id] = r.ok; if (r.ok) cs.det[id] = r.doc; return r.doc; }
export const clubsMine = () => Object.values(cs.byId).filter(h => h && (stateOf(h) === 'host' || stateOf(h) === 'in')).sort((a, b) => a.when - b.when);
// The shape the old Chats list and "Coming up" read: id, title, when, place, going (only its length is used).
export function myClubsForChats() {
  return clubsMine().map(h => ({ id: h.id, title: h.title, when: h.when, by: h.by, status: h.status, place: (cs.det[h.id] && cs.det[h.id].place) || h.place || K.areaOf(h), going: K.shape(h) === 2 ? new Array(K.countOf(h)).fill(0) : (h.going || []), dur: h.dur }));
}

// ---------------- watching one Club while its page is open ----------------
export function watchClub(t) {
  unwatchClub(t); const id = t.id; t.un = []; t.live = true;
  t.un.push(fb().watchDoc('huddles/' + id, d => {
    if (!t.live) return; if (!d) { cs.byId[id] = null; } else keep(Object.assign(d, { id }));
    if (d && d.v === 2 && !t.detOn && (d.by === me() || (S().hMine || []).includes(id) || (S().hAsks || []).includes(id) || (S().hWait || []).includes(id))) watchDet(t);
    if (top() && top().id === id) draw();
  }, () => {}));
}
function watchDet(t) {
  const id = t.id; t.detOn = true;
  t.un.push(fb().watchDoc(detPath(id), d => {
    if (!t.live) return; cs.det[id] = d; const h = cs.byId[id];
    if (d && h) {
      const inn = (d.going || []).includes(me());
      if (inn && !(S().hMine || []).includes(id)) { listAdd('hMine', id); listDel('hAsks', id); listDel('hWait', id); if (h.by !== me()) { toast('You’re in ' + h.title + '.'); A().announce('You’re in ' + h.title); } } /* SP-E6: not to the host */
      if (!inn && (S().hMine || []).includes(id) && h.by !== me() && Date.now() - (cs.joinedAt[id] || 0) > 5000) { listDel('hMine', id); listAdd('hNope', id); toast('You were removed from ' + h.title + '.'); }
    }
    if (top() && top().id === id) draw();
  }, () => { cs.det[id] = null; if (top() && top().id === id) draw(); }));
}
export function unwatchClub(t) { t.live = false; (t.un || []).forEach(u => { try { u(); } catch (e) { /* gone */ } }); t.un = []; t.detOn = false; }

// ---------------- notices ----------------
export const notify = (uid, kind, h, text) => A().sendNotif(uid, K.noteId(kind, h.id, me()), { kind, text, ref: 'hud:' + h.id });
async function notifyAll(uids, kind, h, text) {
  const to = uids.filter(u => u !== me() && !hiddenBy(u)); await Promise.allSettled(to.map(u => notify(u, kind, h, text)));
  ringFor(to, kind, h);
}
const ringFor = (uids, kind, h) => NP.ring(uids.map(u => [u, K.noteId(kind, h.id, me())])); // v6.1.0 (BUG-058): the phone rings too
const opsNote = (uid, kind, h, text) => ({ op: 'set', path: `notifs/${uid}/items/${K.noteId(kind, h.id, me())}`, data: { from: me(), fromName: A().myName().slice(0, 40), kind, text, ref: 'hud:' + h.id, at: fb().now() } });
const denied = e => e && (e.code === 'permission-denied' || /permission/i.test(String(e.message || '')));

// ---------------- joining, asking, waiting, leaving ----------------
export const askJoin = async h => {
  if (!online()) { toast('Needs internet.'); return false; }
  try { await fb().set(`huddles/${h.id}/asks/${me()}`, { name: myFirst(), at: fb().now() }); cs.askDoc[h.id] = { name: myFirst() }; listAdd('hAsks', h.id); A().pushSend({ t: 'hask', h: h.id }); toast('Request sent. You’ll hear back from ' + K.hostFirst(h) + '.'); return true; }
  catch (e) { toast(denied(e) ? 'You can’t ask to join this event.' : 'Couldn’t send the request. Try again.'); return false; }
};
export const cancelAsk = async h => { try { await fb().del(`huddles/${h.id}/asks/${me()}`); } catch (e) { toast('Couldn’t cancel. Try again.'); return false; } listDel('hAsks', h.id); cs.askDoc[h.id] = null; toast('Request cancelled.'); return true; };
// D-29: one write at a time per key (an event); extra taps while it runs are ignored (resolve undefined).
const inflight = new Set();
export async function once(key, fn) { if (inflight.has(key)) return undefined; inflight.add(key); try { return await fn(); } finally { inflight.delete(key); } }
export async function joinOpen(h) {
  if (!online()) { toast('Needs internet.'); return false; }
  try {
    if (K.shape(h) === 2) await fb().batch([{ op: 'update', path: detPath(h.id), data: { going: fb().arrAdd(me()), ['names.' + me()]: myFirst() } }, { op: 'update', path: 'huddles/' + h.id, data: { n: fb().inc(1) } }]);
    else await fb().update('huddles/' + h.id, { going: fb().arrAdd(me()), ['names.' + me()]: myFirst() });
  } catch (e) {
    const f = await getClub(h.id).catch(() => null);
    toast(!f || f.status === 'off' ? 'This event was cancelled.' : (f.when || 0) <= Date.now() ? 'This event has already started, so joining is closed.' : K.isFull(f) ? 'Sorry, it just filled up.' : denied(e) ? 'You can’t join this event.' : 'Couldn’t join. Check your connection and try again.');
    if (denied(e) && f && !K.isFull(f) && f.status !== 'off') listAdd('hNope', h.id);
    return false;
  }
  cs.joinedAt[h.id] = Date.now(); listAdd('hMine', h.id); listDel('hAsks', h.id); listDel('hWait', h.id); if ((S().hNope || []).includes(h.id)) { listDel('hNope', h.id); ls.set('kinn-hnope-' + me(), JSON.stringify(S().hNope)); } A().bumpC && A().bumpC('plan'); A().pushSend({ t: 'hjoin', h: h.id }); // D-27: a successful join clears hNope
  await getClub(h.id).catch(() => {}); await getDet(h.id); return true;
}
export async function joinWait(h) {
  if (!online()) { toast('Needs internet.'); return false; }
  try { await fb().batch([{ op: 'update', path: detPath(h.id), data: { waitlist: fb().arrAdd(me()), ['wnames.' + me()]: myFirst() } }, { op: 'update', path: 'huddles/' + h.id, data: { wn: fb().inc(1) } }]); }
  catch (e) { toast(denied(e) ? 'There’s room now, or the list is closed. Try joining.' : 'Couldn’t join the list. Try again.'); await getClub(h.id).catch(() => {}); return false; }
  try { ls.set('kinn-hwpos-' + me() + '-' + h.id, String(K.waitOf(h) + 1)); } catch (e) { /* storage full */ }
  listAdd('hWait', h.id); toast('You’re on the waiting list. We’ll tell you if a spot opens.'); await getClub(h.id).catch(() => {}); return true;
}
export async function leaveWait(h) {
  try { await fb().batch([{ op: 'update', path: detPath(h.id), data: { waitlist: fb().arrDel(me()), ['wnames.' + me()]: fb().delField() } }, { op: 'update', path: 'huddles/' + h.id, data: { wn: fb().inc(-1) } }]); }
  catch (e) { toast('Couldn’t leave the list. Try again.'); return false; }
  listDel('hWait', h.id); toast('You left the waiting list.'); await getClub(h.id).catch(() => {}); return true;
}
// The first person in line is also told that a spot opened (a notice written in the same batch).
export async function leaveClub(h, quiet) {
  if (!online()) { toast('Needs internet.'); return false; }
  let promoted = null;
  try {
    if (K.shape(h) === 2) {
      for (let tries = 0; tries < 2; tries++) {
        try {
          const det = await fb().get(detPath(h.id)); if (!det) throw new Error('gone');
          const plan = K.planLeave(det, me()), ops = [{ op: 'update', path: detPath(h.id), data: { going: plan.going, names: plan.names, waitlist: plan.waitlist, wnames: plan.wnames } },
            { op: 'update', path: 'huddles/' + h.id, data: { n: plan.going.length, wn: plan.waitlist.length } }];
          if (plan.promoted) ops.push(opsNote(plan.promoted, 'club_promo', h, K.NOTE.promo(h)));
          await fb().batch(ops); promoted = plan.promoted; if (promoted) ringFor([promoted], 'club_promo', h); break;
        } catch (e) { if (tries) throw e; }
      }
    } else await fb().update('huddles/' + h.id, { going: fb().arrDel(me()), ['names.' + me()]: fb().delField() });
  } catch (e) { if (!quiet) toast('Couldn’t leave. Check your connection and try again.'); return false; }
  listDel('hMine', h.id); delete cs.det[h.id]; await getClub(h.id).catch(() => {}); if (A().clubLeftHook) A().clubLeftHook(h.id);
  return { promoted };
}
// Leaving shows a confirm first, then an Undo for 8 seconds while the spot is still free.
export async function leaveFlow(h, done) {
  const ok = await confirmDialog({ title: 'Leave ' + h.title + '?', body: 'Spots may fill up.', confirmLabel: 'Leave event', cancelLabel: 'Stay', danger: true }); if (!ok) return;
  const r = await leaveClub(h); if (!r) return;
  if (done) done();
  if (r.promoted || K.isFull(cs.byId[h.id] || h)) toast('You left ' + h.title + '.');
  else A().toastAction('You left ' + h.title + '.', 'Undo', async () => { const f = await getClub(h.id); if (f && !K.isFull(f) && f.status !== 'off') { if (await joinOpen(f)) { toast('You’re back in.'); redraw(); } } else toast('The spot was taken.'); }, K.UNDO_MS);
}
// The first in line takes a spot that is free without having been promoted.
export async function claimSpot(h) {
  const nm = myFirst();
  try { await fb().batch([{ op: 'update', path: detPath(h.id), data: { going: fb().arrAdd(me()), ['names.' + me()]: nm, waitlist: fb().arrDel(me()), ['wnames.' + me()]: fb().delField() } }, { op: 'update', path: 'huddles/' + h.id, data: { n: fb().inc(1), wn: fb().inc(-1) } }]); }
  catch (e) { return false; }
  cs.joinedAt[h.id] = Date.now(); listAdd('hMine', h.id); listDel('hWait', h.id); return true;
}

// ---------------- hosting: create, edit, cancel, requests, remove ----------------
export async function loadSlots() {
  const s = await fb().get('hostslots/' + me()).catch(() => null); cs.slots = s;
  const held = K.slotKeys.map(k => s && s[k]).filter(Boolean);
  await Promise.all(held.map(async id => { const d = await fb().get('huddles/' + id).catch(() => undefined); if (d) keep(Object.assign(d, { id })); else if (d === null) cs.byId[id] = null; }));
  return s;
}
// v5.6.2: the KinnFit owner account has no 3-event cap (rules: isAdmin), so it can seed a city's communities.
export const isOwnerAcct = () => !!(A().isAdminUser && A().isAdminUser());
export async function hostLimit() { if (isOwnerAcct()) return { key: 'owner', live: 0 }; const s = await loadSlots(); const key = K.slotToClaim(s, cs.byId, Date.now()); return { key, live: K.liveSlotIds(s, cs.byId, Date.now()).length }; }
export async function createClub(f) {
  const own = isOwnerAcct(), { key } = own ? { key: '' } : await hostLimit(); if (!own && !key) return { error: 'limit' };
  const id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), o = { me: me(), name: A().myName() };
  try {
    await fb().batch([...(own ? [] : [{ op: 'set', path: 'hostslots/' + me(), data: { [key]: id }, merge: true }]), { op: 'set', path: 'huddles/' + id, data: Object.assign(K.buildPub(f, o), { at: fb().now() }) }, { op: 'set', path: detPath(id), data: K.buildDet(f, o) }]);
  } catch (e) { console.warn(e); return { error: denied(e) ? 'denied' : 'net' }; }
  listAdd('hMine', id); cs.joinedAt[id] = Date.now(); if (key) cs.slots = Object.assign({}, cs.slots, { [key]: id }); await getClub(id).catch(() => {}); await getDet(id); A().bumpC && A().bumpC('plan'); cs.mineAt = 0;
  return { id };
}
export async function saveEdit(h, det, f) {
  const plan = K.planEdit(h, det, f, Date.now()); if (plan.error) return { error: plan.error };
  if (!plan.any) return { same: true };
  const ops = [];
  if (Object.keys(plan.det).length) ops.push({ op: 'update', path: detPath(h.id), data: plan.det });
  const pub = Object.assign({}, plan.pub); if (plan.timeChanged) pub.tchg = fb().now();
  ops.push({ op: 'update', path: 'huddles/' + h.id, data: pub });
  try { await fb().batch(ops); } catch (e) { console.warn(e); return { error: denied(e) ? 'That couldn’t be saved. Check the details and try again.' : 'Couldn’t save. Check your connection and try again.' }; }
  await getClub(h.id).catch(() => {}); const d2 = await getDet(h.id); let moved = 0;
  { const up = K.toPromote(cs.byId[h.id] || h, d2); if (up.length) moved = await promoteFromLine(cs.byId[h.id] || h, d2, up); } // D-27: a bigger cap lets waiting people in (they are told)
  if (REG.syncKClubEvent && (pub.title || pub.when)) await REG.syncKClubEvent(h.id, Object.assign({}, h, cs.byId[h.id])).catch(() => {});
  if (plan.timeChanged) await notifyAll(plan.notify, 'club_time', cs.byId[h.id] || h, K.NOTE.time(h, f.when));
  return { ok: true, told: plan.timeChanged ? plan.count : 0, moved };
}
export async function cancelClub(h, cause, msg) {
  const det = await getDet(h.id) || {};
  const asksR = await readRows(() => fb().list(`huddles/${h.id}/asks`, { limit: 50 })), asksN = asksR.rows;
  const data = { status: 'off', cx: cause, cxat: fb().now() }; if (msg) data.cxm = msg.slice(0, 140);
  try { await fb().update('huddles/' + h.id, data); } catch (e) { console.warn(e); return { error: 'Couldn’t cancel. Check your connection and try again.' }; }
  const who = [...new Set([...(det.going || []), ...(det.waitlist || []), ...asksN.map(a => a.id)])].filter(u => u !== me());
  if (REG.syncKClubEvent) await REG.syncKClubEvent(h.id, null).catch(() => {});
  await getClub(h.id).catch(() => {}); await notifyAll(who, 'club_cancel', h, K.NOTE.cancel(h, cause, msg));
  return { ok: true, told: who.length, partial: !asksR.ok };
}
// D-15: cs.asksOk[id] is false when the read failed: keep the last list and let the screen say so instead of "No requests".
export async function loadAsks(h) { const r = await readRows(() => fb().list(`huddles/${h.id}/asks`, { limit: 50 })); cs.asksOk[h.id] = r.ok; cs.asks[h.id] = r.ok ? r.rows : (cs.asks[h.id] || []); return cs.asks[h.id]; }
export async function letIn(h, a) {
  const det = await getDet(h.id); if (!det) return 'error';
  if ((det.going || []).length >= h.cap) return 'full';
  const plan = K.planApprove(det, a.id, a.name);
  try { await fb().batch([{ op: 'update', path: detPath(h.id), data: { going: plan.going, names: plan.names } }, { op: 'update', path: 'huddles/' + h.id, data: { n: plan.going.length } }, { op: 'delete', path: `huddles/${h.id}/asks/${a.id}` }, opsNote(a.id, 'club_in', h, K.NOTE.letin(h))]); }
  catch (e) { return 'error'; }
  cs.asks[h.id] = (cs.asks[h.id] || []).filter(x => x.id !== a.id); A().pushSend({ t: 'hok', h: h.id, to: a.id }); await getClub(h.id).catch(() => {}); await getDet(h.id); return 'ok';
}
export async function declineAsk(h, a) {
  try { await fb().batch([{ op: 'update', path: detPath(h.id), data: { nope: fb().arrAdd(a.id) } }, { op: 'delete', path: `huddles/${h.id}/asks/${a.id}` }, opsNote(a.id, 'club_declined', h, K.NOTE.declined(h))]); }
  catch (e) { return false; }
  ringFor([a.id], 'club_declined', h);
  cs.asks[h.id] = (cs.asks[h.id] || []).filter(x => x.id !== a.id); await getDet(h.id); return true;
}
export async function removePerson(h, uid) {
  const det = await getDet(h.id); if (!det) return false;
  const plan = K.planRemove(det, uid), ops = [{ op: 'update', path: detPath(h.id), data: plan }, { op: 'update', path: 'huddles/' + h.id, data: { n: plan.going.length } }, opsNote(uid, 'club_removed', h, K.NOTE.removed(h))];
  const promoted = K.planFill(Object.assign({}, det, { going: plan.going }), h.cap);
  try { await fb().batch(ops); } catch (e) { return false; }
  ringFor([uid], 'club_removed', h);
  await getClub(h.id).catch(() => {}); const d2 = await getDet(h.id);
  if (promoted.length && d2) await promoteFromLine(cs.byId[h.id] || h, d2, promoted);
  return true;
}
// Blocking (review fix): take a blocked person out of an upcoming Club I host, from the spot or the waiting line, through the same host path as removePerson
// (private detail, counts and the removed list), so they lose the exact spot and the chat. No notice is sent: the block screen promises they are not told, and the
// notice rule refuses a notice to someone you have just blocked anyway.
export async function removeBlocked(h, uid) {
  if (!h || h.by !== me() || stateOf(h) !== 'host') return false;
  try {
    if (K.shape(h) !== 2) { await fb().update('huddles/' + h.id, { going: fb().arrDel(uid), ['names.' + uid]: fb().delField(), nope: fb().arrAdd(uid) }); return true; }
    const det = await getDet(h.id); if (!det) return false;
    const inGo = (det.going || []).includes(uid), inWait = (det.waitlist || []).includes(uid);
    if (!inGo && !inWait) return true;
    const plan = K.planRemove(det, uid), wl = (det.waitlist || []).filter(x => x !== uid), wn = Object.assign({}, det.wnames); delete wn[uid];
    await fb().batch([{ op: 'update', path: detPath(h.id), data: { going: plan.going, names: plan.names, nope: plan.nope, waitlist: wl, wnames: wn } }, { op: 'update', path: 'huddles/' + h.id, data: { n: plan.going.length, wn: wl.length } }]);
  } catch (e) { return false; }
  await getClub(h.id).catch(() => {}); const d2 = await getDet(h.id).catch(() => null);
  const promoted = d2 ? K.planFill(d2, h.cap) : [];
  if (promoted.length && d2) await promoteFromLine(cs.byId[h.id] || h, d2, promoted);
  return true;
}
// When room appears (a person is removed or the host raises the limit) the first in line are let in.
export async function promoteFromLine(h, det, uids) {
  if (!uids.length) return 0; const plan = K.planPromote(det, uids);
  try {
    await fb().batch([{ op: 'update', path: detPath(h.id), data: plan }, { op: 'update', path: 'huddles/' + h.id, data: { n: plan.going.length, wn: plan.waitlist.length } }, ...uids.slice(0, 5).map(u => opsNote(u, 'club_in', h, K.NOTE.letin(h)))]);
  } catch (e) { return 0; }
  ringFor(uids.slice(0, 5), 'club_in', h);
  await getClub(h.id).catch(() => {}); await getDet(h.id); return uids.length;
}

// ---------------- the after-Club check ----------------
export async function answered(id) {
  if (cs.answered[id] !== undefined) return cs.answered[id];
  if (ls.get('kinn-hafter-' + me() + '-' + id)) return (cs.answered[id] = true);
  try { const d = await fb().get(`huddles/${id}/after/${me()}`); cs.answered[id] = !!d; if (d) ls.set('kinn-hafter-' + me() + '-' + id, '1'); } catch (e) { cs.answered[id] = false; }
  return cs.answered[id];
}
export async function sendAfter(h, how, host, rep) {
  try { await fb().set(`huddles/${h.id}/after/${me()}`, Object.assign(K.feedback(how, host, rep), { at: fb().now() })); }
  catch (e) { return denied(e) ? 'done' : 'error'; }
  cs.answered[h.id] = true; ls.set('kinn-hafter-' + me() + '-' + h.id, '1'); return 'ok';
}
export const afterList = () => Object.values(cs.byId).filter(h => h && (stateOf(h) === 'ended') && (S().hMine || []).includes(h.id) && K.afterDue(h, Date.now(), cs.answered[h.id] === true || !!ls.get('kinn-hafter-' + me() + '-' + h.id))).sort((a, b) => b.when - a.when);

// ---------------- leaving Clubs because of a block, and account deletion ----------------
// v5.0.5: data download: the events I host or go to, and what I wrote in their chats.
export async function exportEvents() {
  await loadMine(true); const out = [];
  for (const h of clubsMine()) {
    const det = K.shape(h) === 2 ? await getDet(h.id).catch(() => null) : null;
    const msgs = await fb().list(`huddles/${h.id}/messages`, { where: [['from', '==', me()]], limit: 200 }).catch(() => []);
    out.push({ title: h.title, role: h.by === me() ? 'host' : 'joined', when: h.when, place: (det && det.place) || h.place || K.areaOf(h), status: h.status, msgs: msgs.map(m => ({ text: m.text, at: m.at })) });
  }
  return out;
}
export async function clubsForBlock() {
  await loadMine(true); const out = [];
  for (const h of clubsMine()) { const det = K.shape(h) === 2 ? await getDet(h.id) : null; out.push({ h, going: det ? det.going || [] : h.going || [], wait: det ? det.waitlist || [] : [] }); }
  return out;
}
export async function purgeMine() {
  const uid = me();
  const ids = [...new Set([...(S().hMine || []), ...(S().hAsks || []), ...(S().hWait || [])])];
  for (const id of ids) {
    try {
      const h = await fb().get('huddles/' + id); if (!h) continue;
      const mine = h.by === uid;
      const ms = await fb().list(`huddles/${id}/messages`, mine ? {} : { where: [['from', '==', uid]] }).catch(() => []);
      for (const m of ms) await fb().del(`huddles/${id}/messages/${m.id}`).catch(() => {});
      await fb().del(`huddles/${id}/after/${uid}`).catch(() => {}); await fb().del(`huddles/${id}/asks/${uid}`).catch(() => {});
      if (mine) { const as = await fb().list(`huddles/${id}/asks`, { limit: 50 }).catch(() => []); for (const a of as) await fb().del(`huddles/${id}/asks/${a.id}`).catch(() => {}); await fb().del(detPath(id)).catch(() => {}); await fb().del('huddles/' + id).catch(() => {}); }
      else if (h.v === 2) { const hh = Object.assign(h, { id }); await leaveClub(hh, true).catch(() => {}); await leaveWait(hh).catch(() => {}); }
    } catch (e) { /* keep going */ }
  }
  await fb().del('hostslots/' + uid).catch(() => {});
}
