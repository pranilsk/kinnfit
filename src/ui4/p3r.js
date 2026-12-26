// KinnFit 4.0 P3: Runs and activities (F5). Start screen, location primer, blocked screen with manual log, finding GPS, live run,
// GPS-lost banner, finish confirm (short runs: Save anyway / timed activity / discard), summary with splits and a map,
// route privacy (TS-14), run card share, history and detail, manual activity log, saved moment.
// TS-14: the raw route is saved to users/{uid}/routes/{id} (owner only). The shareable copy is trimmed BEFORE it is saved, and every
// shared picture is drawn from the trimmed copy only. Nothing is posted unless the person taps Post on the share card.
import * as K from './kit.js';
import * as PG from './core/pages.js';
import * as L from './log.js';
import * as SH from '../ui6/share.js'; // v5.1.0: the share card
import {icon} from './icons.js';
import {plural, esc, today, addDays, fmt, r1, num, MON} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {X, S, U, online, dayShort, dayLbl, syncChip, lsGet, lsSet, lsDel, uk, reduceMotion, time12} from './core/ctx.js';

const A = () => X.A;
let r = null;          // screen state {page, sheet, kind, ...}
let run = null;        // the live run {kind, status, pts, dist, startedAt, pausedMs, pausedAt, watchId, timer, gps, ...}
let pendingDel = {};   // deletes waiting out their Undo window
let wake = null;
export const isOpen = () => !!r;
// v4.4.0 (audit client 14): app.js holds the update back while a run is going (live, paused or counting in).
export const isLive = () => !!(active() || (run && run.status === 'pre'));
export const active = () => (run && (run.status === 'live' || run.status === 'paused' || run.status === 'finding')) ? run : null;
const KEY = () => uk('kinn-run');
// v4.4.0 (audit client 21): a very long route is thinned evenly to 6,000 points (first and last kept) instead of losing its end.
export function thinRoute(pts, max = 6000) {
  if (!Array.isArray(pts) || pts.length <= max) return pts;
  const out = [], step = (pts.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(pts[Math.round(i * step)]);
  return out;
}
const KINDS = [['run', 'Run', 'run'], ['walk', 'Walk', 'run'], ['cycle', 'Cycle', 'run'], ['skip', 'Skipping', 'timer'] /* SP-E12: "Skip" read like "skip this step" */];
const kindName = k => (KINDS.find(x => x[0] === k) || [k, String(k).charAt(0).toUpperCase() + String(k).slice(1)])[1];
const MET = { walk: 3.8, run: 9.8, cycle: 7.5, skip: 12.3 };
const priv = () => (L.ROUTE_PRIVACY.includes(S().routePriv) ? S().routePriv : L.ROUTE_DEFAULT);
const bodyKg = () => { try { const w = S().weights[today()] || (S().profile && S().profile.weight); return w > 0 && w < 400 ? w : 70; } catch (e) { return 70; } };
function kcalRun(kind, sec, m) {
  if (!sec || sec < 3) return 0; let met = MET[kind] || 6;
  if (m && sec) { const kmh = (m / 1000) / (sec / 3600); if (kind === 'run') met = kmh < 8 ? 8.3 : kmh < 11 ? 10 : kmh < 13 ? 11.8 : 14; else if (kind === 'walk') met = kmh < 4 ? 3 : kmh < 5.5 ? 3.8 : 5; else if (kind === 'cycle') met = kmh < 16 ? 6 : kmh < 20 ? 8 : 10; }
  return Math.round(met * bodyKg() * (sec / 3600));
}
const elapsedS = () => { if (!run || !run.startedAt) return 0; const now = run.status === 'paused' ? run.pausedAt : Date.now(); return Math.max(0, (now - run.startedAt - run.pausedMs) / 1000); };

// ---------------- entry points ----------------
export function open(opts) {
  if (run && active()) { r = { page: run.status === 'finding' ? 'finding' : 'live', sheet: null }; A().armBack(); draw(); return; }
  r = Object.assign({ page: 'start', sheet: null, kind: lsGet(uk('kinn-runkind')) || 'run', voice: lsGet('kinn-run-voice') === '1', keepOn: lsGet('kinn-run-keepon') !== '0', hide: true, perm: 'unknown' }, opts || {});
  A().armBack(); draw(); refreshPerm();
}
export function close() { r = null; PG.close(); }
export function back() {
  if (!r) return false;
  if (r.sheet) { r.sheet = null; draw(); return true; }
  if (r.page === 'live' || r.page === 'finding') { A().toast('Your run is still going. Tap Finish to end it.'); return true; }
  if (r.page === 'summary') { close(); return true; }
  if (r.page === 'detail') { r.page = 'history'; draw(); return true; }
  if (r.page === 'history' || r.page === 'manual' || r.page === 'blocked' || r.page === 'privacy' || r.page === 'saved') { r.page = r.from === 'live' ? 'live' : 'start'; if (r.page === 'start') { draw(); refreshPerm(); } else draw(); return true; }
  close(); return true;
}
export function closeSheet() { if (r && r.sheet) { r.sheet = null; draw(); } }
export function draw() {
  if (!r) return;
  let pg = '', sh = null;
  switch (r.page) {
    case 'start': pg = startPage(); break; case 'blocked': pg = blockedPage(); break; case 'finding': pg = findingPage(); break; case 'live': pg = livePage(); break;
    case 'summary': pg = summaryPage(); break; case 'history': pg = historyPage(); break; case 'detail': pg = detailPage(); break; case 'privacy': pg = privacyPage(); break;
    case 'manual': pg = manualPage(); break; case 'saved': pg = savedPage(); break;
  }
  if (r.sheet) sh = sheetHTML(r.sheet);
  PG.show(pg, sh, { esc: back });
}
export function refreshSync() { if (r) PG.patch('k3sync-w', syncChip()); }
async function refreshPerm() {
  let st = 'unknown';
  try { if (navigator.permissions && navigator.permissions.query) st = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch (e) { st = 'unknown'; }
  if (!navigator.geolocation) st = 'none';
  if (r && r.perm !== st) { r.perm = st; if (r.page === 'start') draw(); }
}

// ---------------- Home banner and resume ----------------
export function banner() {
  const a = active();
  if (a) return `<div class="k-banner k-banner--ok" role="status">${icon('run', 20)}<span class="k-banner-main"><span><b>${kindName(a.kind)} in progress</b> · ${L.mmss(elapsedS())}</span><span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" ${K.act('r.resume')}>Back to your run</button></span></span></div>`;
  const s = saved(); if (s) return `<div class="k-banner k-banner--warn" role="status">${icon('alert', 20)}<span class="k-banner-main"><span><b>A ${kindName(s.kind).toLowerCase()} was interrupted</b> when the app closed. You can save what was recorded.</span><span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" ${K.act('r.recover')}>Save it</button><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${K.act('r.dropsaved')}>Discard</button></span></span></div>`;
  return '';
}
function saved() { try { const v = JSON.parse(lsGet(KEY()) || 'null'); return v && v.startedAt && Date.now() - v.savedAt < 8 * 3600e3 ? v : null; } catch (e) { return null; } }
function persist() { if (!run || !run.startedAt) return; try { lsSet(KEY(), JSON.stringify({ kind: run.kind, startedAt: run.startedAt, pausedMs: run.pausedMs + (run.status === 'paused' ? 0 : 0), pts: run.pts.length > 4000 ? run.pts.filter((_, i) => i % 2 === 0) : run.pts, dist: run.dist, hide: run.hide, src: run.src, savedAt: Date.now() })); } catch (e) { /* quota */ } }
export function restore() { return saved(); }
function recoverSaved() {
  const s = saved(); if (!s) return;
  run = { kind: s.kind, status: 'paused', pts: s.pts || [], dist: s.dist || 0, startedAt: s.startedAt, pausedMs: s.pausedMs || 0, pausedAt: s.savedAt, gps: { state: 'none' }, hide: s.hide !== false, src: s.src || 'gps', voice: false, nextKm: Math.floor((s.dist || 0) / 1000) + 1 };
  lsDel(KEY()); r = { page: 'live', sheet: null, kind: run.kind }; A().armBack(); startClock(); draw();
  A().toast('Run restored and paused. Tap Finish to save it, or Resume.');
}

// ---------------- start (F5-02) ----------------
function gpsState() {
  const p = r.perm;
  if (r.kind === 'skip') return { ic: 'timer', t: 'No GPS needed', sub: 'Skipping is timed, with calories estimated.', tag: '' };
  if (p === 'granted') return { ic: 'signal', t: 'Location is on', sub: 'GPS will start when you tap Start.', tag: 'Ready' };
  if (p === 'denied') return { ic: 'ban', t: 'Location is blocked', sub: 'You can still track time only, or fix it in your settings.', tag: 'Blocked' };
  if (p === 'none') return { ic: 'ban', t: 'No GPS on this device', sub: 'You can track time only.', tag: 'Unavailable' };
  return { ic: 'signal', t: 'Location will be asked', sub: 'We explain why before your phone asks.', tag: 'Not yet allowed' };
}
// v5.0 Monochrome (Figma 5.2): a dark map with your dot, kind chips, one GPS line and a round Start button.
// Voice, keep-on, route hiding, Log an activity, History and Route privacy sit behind the settings icon.
function startPage() {
  const gs = gpsState(), ok = gs.tag === 'Ready' || r.kind === 'skip';
  const chips = KINDS.map(k => `<button type="button" class="k-chip kf-press" ${K.act('r.kind', { v: k[0] })} aria-pressed="${r.kind === k[0]}">${k[1]}</button>`).join('');
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>
    <div class="kf-runmap" aria-hidden="true"><span class="kf-runmap-acc"></span><span class="kf-runmap-dot"></span></div>
    <div class="k-chips kch-chips kf-runkinds" role="group" aria-label="What are you tracking?">${chips}</div>
    <p class="kf-gpsline${ok ? ' is-ok' : ''}"><span class="kf-gpsdot" aria-hidden="true"></span><span><b>${esc(gs.t)}</b>${ok ? '' : `<small>${esc(gs.sub)}</small>`}</span></p>
    <div class="kf-startwrap"><button type="button" class="kf-startbtn kf-press" ${K.act('r.start')} aria-label="Start ${esc(kindName(r.kind).toLowerCase())}">Start</button></div>
    <button type="button" class="kf-btn-text kf-press kf-runhist" ${K.act('r.history')}>${icon('clock', 18)}Past walks and runs</button>`;
  return K.page(kindName(r.kind), body, { back: 'close', backIcon: 'close', backLabel: 'Close tracker', right: K.iconBtn('settings', 'Tracking settings', 'r.opts') });
}
function optsSheet() {
  const c = priv();
  return K.sheet('Tracking settings', `<div class="k-list">${K.swRow(r.voice, 'r.voice', 'Voice updates', 'Says your distance and time every kilometre')}${K.swRow(r.keepOn, 'r.keepon', 'Keep screen on', 'Stops the screen sleeping while you track')}${K.swRow(r.hide, 'r.hide', 'Hide start and end of shared map', `Hides the first and last ${c} m when you share this run`)}</div>
    <div class="k-list"><button type="button" class="k-row is-link" ${K.act('r.manual')}>${icon('edit', 22)}<span class="k-row-main">Log an activity instead<small>A walk, class or sport you already did</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>
      <button type="button" class="k-row is-link" ${K.act('r.history')}>${icon('clock', 22)}<span class="k-row-main">History<small>Past runs and activities</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>
      <button type="button" class="k-row is-link" ${K.act('r.privacy')}>${icon('lock', 22)}<span class="k-row-main">Route privacy<small>Shared maps hide ${c} m at each end</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button></div>`);
}
async function pressStart() {
  if (run && active()) return;
  lsSet(uk('kinn-runkind'), r.kind);
  if (r.kind === 'skip') { beginRun('timer'); return; }
  await refreshPerm();
  if (r.perm === 'none') { beginRun('timer'); A().toast('This phone can’t share location, so only time is tracked.'); return; }
  if (r.perm === 'denied') { r.page = 'blocked'; draw(); return; }
  if (r.perm !== 'granted' && lsGet('kinn-loc-primed') !== '1') { r.sheet = { type: 'primer' }; draw(); return; }
  beginRun('gps');
}
// src: 'gps' = track the route, 'timer' = time only
function beginRun(src) {
  r.sheet = null;
  run = { kind: r.kind, status: src === 'gps' ? 'finding' : 'live', src, pts: [], dist: 0, startedAt: src === 'gps' ? 0 : Date.now(), pausedMs: 0, pausedAt: 0, watchId: null, timer: null, gps: { state: src === 'gps' ? 'finding' : 'none', acc: null, at: 0, best: 999 }, hide: r.hide, voice: r.voice, nextKm: 1, findStart: Date.now(), locked: false };
  lsSet('kinn-run-voice', r.voice ? '1' : '0'); lsSet('kinn-run-keepon', r.keepOn ? '1' : '0');
  if (r.keepOn) requestWake();
  if (src === 'gps') watch();
  startClock(); r.page = src === 'gps' ? 'finding' : 'live'; draw();
}
function watch() {
  if (!navigator.geolocation) return;
  lsSet('kinn-loc-primed', '1');
  run.watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
}
function onErr(e) {
  if (!run) return;
  if (e && e.code === 1) { // permission denied or revoked
    if (run.status === 'finding') { stopWatch(); run = null; if (r) { r.perm = 'denied'; r.page = 'blocked'; draw(); } return; }
    run.gps = Object.assign(run.gps, { state: 'lost' }); updateGps(); return;
  }
  run.gps.state = run.status === 'finding' ? 'finding' : 'lost'; updateGps();
}
function onPos(pos) {
  if (!run) return;
  const c = pos.coords, p = { lat: c.latitude, lng: c.longitude, t: pos.timestamp || Date.now(), acc: c.accuracy || 99 };
  run.gps.acc = Math.round(p.acc); run.gps.at = Date.now(); if (p.acc < run.gps.best) run.gps.best = p.acc;
  if (run.status === 'finding') {
    if (p.acc <= 25) { startTiming(p); } else { run.gps.state = 'weak'; updateGps(); updateFinding(); }
    return;
  }
  run.gps.state = p.acc > 40 ? 'weak' : 'ok';
  if (run.status === 'live') {
    const last = run.pts[run.pts.length - 1], fix = run.gap ? L.acceptFix(null, p, run.kind) : L.acceptFix(last, p, run.kind);
    if (fix.ok) { if (run.gap) p.g = 1; run.gap = false; run.dist += fix.d || 0; run.pts.push(p); voiceCheck(); if (run.pts.length % 10 === 0) persist(); }
  }
  updateGps(); updateStats();
}
function startTiming(p) { run.status = 'live'; run.startedAt = Date.now(); run.gps.state = 'ok'; if (p) run.pts = [p]; r.page = 'live'; announce('GPS ready. Tracking started.'); draw(); }
const announce = t => { try { A().announce(t); } catch (e) { /* optional */ } };
function stopWatch() { if (run && run.watchId != null) { try { navigator.geolocation.clearWatch(run.watchId); } catch (e) { /* ignore */ } run.watchId = null; } }
function startClock() { stopClock(); run.timer = setInterval(onSec, 1000); }
function stopClock() { if (run && run.timer) { clearInterval(run.timer); run.timer = null; } }
function onSec() {
  if (!run) return;
  // v5.2.2: no question about weak GPS: after 5 seconds the run starts by itself and keeps improving the signal as it goes.
  if (run.status === 'finding') { if (Date.now() - run.findStart > 5000) { startTiming(null); return; } updateFinding(); return; }
  if (run.src === 'gps' && run.status === 'live' && run.gps.at && Date.now() - run.gps.at > 20000 && run.gps.state !== 'lost') { run.gps.state = 'lost'; updateGps(); announce('GPS signal lost. Still timing.'); }
  updateStats(); if (Math.round(elapsedS()) % 15 === 0) persist();
}
let wakeAsk = false; // v4.2.10: one request at a time; a lock that arrives after the run stopped is let go at once
function requestWake() {
  if (wakeAsk) return;
  try {
    if (!navigator.wakeLock) return;
    wakeAsk = true;
    navigator.wakeLock.request('screen').then(l => {
      wakeAsk = false;
      if (!run) { l.release().catch(() => {}); return; }
      wake = l; l.addEventListener('release', () => { if (wake === l) wake = null; });
    }).catch(() => { wakeAsk = false; /* needs a visible page */ });
  } catch (e) { wakeAsk = false; /* unsupported */ }
}
function releaseWake() { try { if (wake) wake.release(); } catch (e) { /* ignore */ } wake = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && run && active() && r && r.keepOn !== false && (!wake || wake.released)) requestWake(); }); // v4.2.10: the browser drops the lock when the app is hidden; ask again on return
function voiceCheck() {
  if (!run.voice || run.dist < run.nextKm * 1000) return;
  const km = run.nextKm++; try { if (window.speechSynthesis) { const t = L.mmss(elapsedS()); const u = new SpeechSynthesisUtterance(`${km} ${km === 1 ? 'kilometre' : 'kilometres'}. Time ${t}.`); window.speechSynthesis.speak(u); } } catch (e) { /* no voice */ }
}

// ---------------- finding GPS (F5-03) and live (F5-04) ----------------
const gpsText = () => { const s = run.gps.state, a = run.gps.acc; return s === 'ok' ? `GPS good${a ? ', about ' + a + ' m' : ''}` : s === 'weak' ? 'Weak GPS. Wait a moment or start anyway.' : s === 'lost' ? 'GPS signal lost. Still timing.' : 'Finding GPS' + (a ? ', about ' + a + ' m' : '…'); };
function findingPage() {
  const body = `<div class="k-stack k3-center k3-find"><span class="k3-pulse${reduceMotion() ? ' is-still' : ''}" aria-hidden="true">${icon('signal', 40)}</span><h2 class="k-h2">Finding your GPS signal</h2>
    <p class="k3-chip" id="k3gps" role="status">${esc(gpsText())}</p><p class="k-help">Stand somewhere with a clear view of the sky. We start the clock when the signal is strong.</p>
    ${K.btn('Start anyway', 'r.startnow', { cls: 'k-btn--volt' })}${K.btn('Track time only', 'r.timeonly', { cls: 'k-btn--ghost' })}${K.btn('Cancel', 'r.cancel', { cls: 'k-btn--ghost' })}</div>`;
  return K.page(kindName(run.kind), body, { back: 'back' });
}
function updateFinding() { PG.setText('k3gps', gpsText()); }
function updateGps() {
  if (!run) return;
  PG.setText('k3gps', gpsText());
  const ban = document.getElementById('k3gpslost'); if (ban) ban.hidden = run.gps.state !== 'lost';
  const ch = document.getElementById('k3gpschip'); if (ch && run.src === 'gps') ch.textContent = gpsText();
}
function paceNow() { const s = elapsedS(); return run.dist > 30 ? L.paceStr(s, run.dist) : '--'; }
function updateStats() {
  if (!run || !r || r.page !== 'live') return;
  const s = elapsedS(); PG.setText('k3rt', L.mmss(s)); PG.setText('k3rd', run.src === 'gps' ? (run.dist < 950 ? Math.round(run.dist) : (run.dist / 1000).toFixed(2)) : L.mmss(s)); if (run.src === 'gps') PG.setText('k3rdu', run.dist < 950 ? 'metres' : 'kilometres'); PG.setText('k3rp', run.src === 'gps' ? paceNow() : '--'); PG.setText('k3rk', String(kcalRun(run.kind, s, run.dist)));
  const svg = document.getElementById('k3rsvg'); if (svg && run.pts.length > 1 && run.pts.length % 3 === 0) svg.innerHTML = routeInner(run.pts, true);
}
function routeInner(pts, live) {
  const d = L.routePath(pts, 320, 200, 18); if (!d) return `<text x="160" y="104" text-anchor="middle" class="k3-rtxt">Your route appears as you move</text>`;
  const a = d.split(' ')[0].split(','), b = d.split(' ').pop().split(',');
  return `<polyline points="${d}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${a[0]}" cy="${a[1]}" r="5" class="k3-dot-a"/><circle cx="${b[0]}" cy="${b[1]}" r="6" class="k3-dot-b"/>`;
}
// v5.0 Monochrome (Figma 5.3): a status line with lock, one huge distance, three numbers, the map, then a round Pause.
// Paused shows a round Resume beside a round hold-to-finish button.
function livePage() {
  const s = elapsedS(), paused = run.status === 'paused', gps = run.src === 'gps';
  const offline = !online() && gps;
  const big = gps ? (run.dist < 950 ? Math.round(run.dist) : (run.dist / 1000).toFixed(2)) : L.mmss(s);
  const top = `<div class="kf-livetop"><p class="kf-livestat${paused ? ' is-paused' : ''}" role="status"><span class="kf-livedot" aria-hidden="true"></span>${paused ? 'Paused' : 'Live'} · <span id="k3gpschip">${gps ? esc(gpsText()) : 'Time only'}</span></p>
      <button type="button" class="kf-iconbtn kf-press" ${K.act('r.voicelive')} aria-pressed="${!!run.voice}" aria-label="Voice updates ${run.voice ? 'on' : 'off'}">${icon('volume', 20)}</button><button type="button" class="kf-iconbtn kf-press" ${K.act('r.lock')} aria-label="Lock screen">${icon('lock', 20)}</button></div>`;
  const body = `<div class="k3-live kf-live">${top}
    <div class="kf-livebig"><span id="k3rd" class="num">${big}</span><small id="k3rdu">${gps ? (run.dist < 950 ? 'metres' : 'kilometres') : 'time only, no route saved'}</small></div>
    <div class="kf-liverow"><div><b id="k3rt" class="num">${L.mmss(s)}</b><small>time</small></div><div><b id="k3rp" class="num">${gps ? paceNow() : '--'}</b><small>pace /km</small></div><div><b id="k3rk" class="num">${kcalRun(run.kind, s, run.dist)}</b><small>kcal</small></div></div>
    <div class="k-banner k-banner--warn" id="k3gpslost" role="alert"${run.gps.state === 'lost' ? '' : ' hidden'}>${icon('alert', 20)}<span class="k-banner-main"><span><b>GPS signal lost.</b> Still timing.</span></span></div>
    ${gps ? `<div class="kf-runmap kf-livemap"><svg id="k3rsvg" viewBox="0 0 320 200" role="img" aria-label="Your route so far">${routeInner(run.pts, true)}</svg>${offline ? '<span class="k3-mapnote">Map unavailable offline. Your route is still recorded.</span>' : ''}</div>` : ''}
    <div class="kf-livectl">${paused ? `<button type="button" class="kf-roundbtn kf-press" ${K.act('r.resume2')} aria-label="Resume">${icon('play', 28)}</button>` : `<button type="button" class="kf-roundbtn kf-press" ${K.act('r.pause')} aria-label="Pause">${icon('pause', 28)}</button>`}
      <button type="button" class="kf-roundbtn kf-roundbtn--dark k3-hold k3-finish" id="k3finish" data-act="k3" data-k3="r.finish" aria-describedby="k3finhelp" aria-label="Finish">${icon('stop', 24)}</button></div>
    <p class="k-help k3-finhelp" id="k3finhelp">Hold to save it now, or tap to check first.</p>
    ${run.locked ? lockOverlay() : ''}</div>`;
  return K.page(kindName(run.kind), body, { back: 'back', backLabel: 'Back. Tap Finish first to end your run' /* SP-T11: Back does not leave a live run */, dark: true });
}
function lockOverlay() { return `<div class="k3-lock" role="dialog" aria-modal="true" aria-label="Screen locked"><p>Screen locked</p><button type="button" class="k-btn k-btn--volt k3-hold" id="k3hold" data-hold="1"><span>Hold to unlock</span></button><p class="k-help">Taps are ignored until you hold the button.</p></div>`; }
let holdT = null, finHeld = false;
export const FINISH_HOLD_MS = 1200;
export function onPointer(e) {
  // Phase D2: hold Finish to save the run at once; a plain tap (or the keyboard) still asks first (finishTap).
  const f = e.target.closest && e.target.closest('#k3finish');
  if (f) {
    if (e.type === 'pointerdown') { finHeld = false; f.classList.add('is-held'); clearTimeout(holdT); holdT = setTimeout(() => { f.classList.remove('is-held'); finHeld = true; setTimeout(() => { finHeld = false; }, 1500); finishNow(); }, FINISH_HOLD_MS); }
    else { f.classList.remove('is-held'); clearTimeout(holdT); }
    return true;
  }
  const b = e.target.closest && e.target.closest('#k3hold'); if (!b) return false;
  if (e.type === 'pointerdown') { b.classList.add('is-held'); holdT = setTimeout(() => { if (run) { run.locked = false; draw(); } }, 1100); }
  else { b.classList.remove('is-held'); clearTimeout(holdT); }
  return true;
}
function pause() { if (!run || run.status !== 'live') return; run.status = 'paused'; run.pausedAt = Date.now(); persist(); draw(); announce('Paused'); }
// v6.2.0 (BUG-092): a run restored after the app closed has no GPS watch: start it again, and the first fix adds no distance
// (the time the app was closed is not counted, so neither is the way walked meanwhile).
function resume2() { if (!run || run.status !== 'paused') return; run.pausedMs += Date.now() - run.pausedAt; run.status = 'live'; run.gap = true; /* D-20: never join the points across a pause */ if (run.src === 'gps' && run.watchId == null) { run.gps = { state: 'finding', acc: null, at: 0, best: 999 }; watch(); } draw(); announce('Resumed'); }

// ---------------- finish ----------------
// Held to the end: same short-run check as a tap, then save without the extra question.
function finishNow() {
  if (!run) return;
  const sec = elapsedS(), gps = run.src === 'gps', short = gps ? run.dist < L.SHORT_RUN_M : sec < L.SHORT_RUN_SEC;
  if (short) { r.sheet = { type: 'short' }; draw(); return; }
  try { navigator.vibrate && navigator.userActivation && navigator.userActivation.isActive && navigator.vibrate(20); } catch (e) { /* no haptics */ }
  saveRun(false);
}
async function finishTap() {
  if (!run) return;
  if (finHeld) { finHeld = false; return; } // the click that ends a completed hold
  const sec = elapsedS(), gps = run.src === 'gps', short = gps ? run.dist < L.SHORT_RUN_M : sec < L.SHORT_RUN_SEC;
  if (short) { r.sheet = { type: 'short' }; draw(); return; }
  const ok = await confirmDialog({ title: `Finish your ${kindName(run.kind).toLowerCase()}?`, body: gps ? `${L.kmStr(run.dist)} in ${L.mmss(sec)}` : L.mmss(sec) + ' of activity', confirmLabel: 'Finish', cancelLabel: 'Keep going' });
  if (ok && run && run.status !== 'saved') saveRun(false); // SP-T7: a second Finish (or the hold) may have saved it meanwhile
}
async function discardRun() {
  if (!run) return;
  const ok = await confirmDialog({ title: `Discard this ${kindName(run.kind).toLowerCase()}?`, body: 'Nothing will be saved. This cannot be undone.', confirmLabel: 'Discard', cancelLabel: 'Keep it', danger: true });
  if (!ok) return;
  stopRun(); r.sheet = null; r.page = 'start'; draw(); refreshPerm(); A().toast('Run discarded.');
}
function stopRun() { stopWatch(); stopClock(); releaseWake(); lsDel(KEY()); const was = run; run = null; return was; }
function saveRun(asTimed) {
  const sec = Math.round(elapsedS()), pts = run.pts.slice(), gps = run.src === 'gps' && !asTimed, dist = gps ? Math.round(run.dist) : 0, kind = run.kind, hide = run.hide, startedAt = run.startedAt || Date.now();
  const endedAt = Date.now(), id = 'r' + endedAt, day = today(), sp = gps ? L.splits(pts) : [];
  const m = hide ? priv() : 0, spts = gps ? (hide ? L.trimRoute(pts, m) : pts.slice()) : [];
  const before = A().chLevel ? A().chLevel(kind) : 0;
  const raw = { id, kind, min: Math.max(1, Math.round(sec / 60)), dist, dur: sec, kcal: kcalRun(kind, sec, dist), at: endedAt, start: startedAt, src: gps ? 'gps' : 'timer' };
  if (sp.length) raw.sp = sp.map(x => x.sec).slice(0, 100);
  if (gps) raw.rp = m;
  if (gps && spts.length > 1) raw.o = L.flatRoute(L.outline(spts)); // v6.2.0: a small outline for History (owner-only day log, never shared); it follows "Hide start and end" (SP-P4)
  S().acts.push({ date: day, kind, min: raw.min, id, _raw: raw });
  A().dayWrite(day, { acts: A().fb.arrAdd(raw) });
  if (gps && pts.length > 1) A().fb.set(`users/${U().uid}/routes/${id}`, { path: L.flatRoute(thinRoute(pts)).slice(0, 12000), spath: L.flatRoute(thinRoute(spts)).slice(0, 12000), at: endedAt, kind }, false).catch(() => { /* queued offline by Firestore, or A().toast on real failure */ });
  routeMem[id] = { pts, spts };
  try { A().countArea(raw.min); } catch (e) { /* optional */ }
  try { if (A().chLevel && A().chLevel(kind) > before) A().toast('Challenge level ' + A().chLevel(kind) + ' cleared. Open Challenges to see it.'); } catch (e) { /* optional */ }
  stopRun();
  r.page = 'summary'; r.sheet = null; r.sum = { raw, pts, spts, sp, m, view: 'mine', day }; draw();
  if (!reduceMotion()) { try { A().confetti(); } catch (e) { /* decorative */ } }
  A().announce('Saved. ' + kindName(kind) + ' ' + (gps ? L.kmStr(dist) : L.mmss(sec)) + '.');
}
const routeMem = {};

// ---------------- summary (F5-05 to F5-08) ----------------
function statCells(raw) {
  const gps = raw.dist > 0, cell = (n, l) => `<div class="k3-stat"><b class="num">${n}</b><small>${l}</small></div>`;
  return gps ? cell(L.kmStr(raw.dist), 'Distance') + cell(L.mmss(raw.dur), 'Time') + cell(L.paceStr(raw.dur, raw.dist), 'Pace /km') + cell(raw.kcal, 'kcal')
    : cell(L.mmss(raw.dur || raw.min * 60), 'Time') + cell(raw.kcal != null ? raw.kcal : '--', 'kcal (est.)') + cell(raw.int ? raw.int : kindName(raw.kind), raw.int ? 'Effort' : 'Type');
}
function splitsHTML(raw, sp) {
  const rows = sp && sp.length ? sp : (raw.sp || []).map((s, i) => ({ km: i + 1, sec: s, m: 1000 }));
  if (!rows.length) return '';
  const best = Math.min(...rows.filter(x => x.m === 1000).map(x => x.sec));
  return `<section class="k-card" aria-labelledby="k3spl"><h2 class="k-h2" id="k3spl">Splits</h2><div class="k-list">${rows.map(x => `<div class="k-row k-row--static"><span class="k-row-main">${x.partial ? 'Last ' + L.kmStr(x.m) : 'Km ' + x.km}</span><span class="k-row-val num${x.sec === best && x.m === 1000 ? ' k3-best' : ''}">${x.partial ? L.mmss(x.sec) : L.mmss(x.sec)}${x.sec === best && x.m === 1000 ? ' fastest' : ''}</span></div>`).join('')}</div></section>`;
}
function mapHTML(pts, spts, view, m) {
  const shown = view === 'shared' ? spts : pts;
  const empty = !shown || shown.length < 2;
  const note = view === 'shared' ? (empty ? 'Too short to hide the ends, so no route is shared.' : `Shared copy. The first and last ${m} m are hidden.`) : 'Your route. Only you can see all of it.';
  return `<section class="k-card k3-routecard" aria-label="Route">
    <div class="k-seg" role="group" aria-label="Which route">${[['mine', 'Your route'], ['shared', 'Shared copy']].map(i => `<button type="button" ${K.act('r.mapview', { v: i[0] })} aria-pressed="${view === i[0]}" class="${view === i[0] ? 'is-on' : ''}">${i[1]}</button>`).join('')}</div>
    <div class="k3-map" id="k3mapbox">${empty ? `<p class="k-help k3-mapnote2">${esc(pts && pts.length > 1 ? note : 'No route saved for this one.')}</p>` : `<svg viewBox="0 0 320 200" role="img" aria-label="${esc(note)}">${routeInner(shown)}</svg>${online() ? '' : '<span class="k3-mapnote">Map unavailable offline. Showing your route only.</span>'}`}</div>
    <p class="k-help" role="status">${esc(note)}</p></section>`;
}
function summaryPage() {
  const s = r.sum, raw = s.raw, gps = raw.dist > 0;
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>
    <section class="k-block k-block--hero k3-saved"><span class="k3-check" aria-hidden="true">${icon('check', 36)}</span><h2 class="k3-sumname">${esc(kindName(raw.kind))} saved</h2><div class="k3-stats">${statCells(raw)}</div></section>
    ${gps ? mapHTML(s.pts, s.spts, s.view, s.m) : ''}${gps ? splitsHTML(raw, s.sp) : ''}
    <div class="k-stack">${K.btn('Share', 'r.share', { cls: 'k-btn--primary', icon: 'share' })}${K.btn('Done', 'r.done', { cls: 'k-btn--ghost' })}
      ${K.btn('Delete this activity', 'r.del', { cls: 'k-btn--ghost k3-danger', d: { id: raw.id } })}</div>`;
  return K.page('Summary', body, { back: 'close', backLabel: 'Close summary' });
}

// ---------------- sheets ----------------
function sheetHTML(s) {
  switch (s.type) {
    case 'opts': return optsSheet();
    case 'primer': return K.sheet('Use your location while you track', `<div class="k-stack"><p>KinnFit uses your location <b>only while you track</b> a run, walk or ride, to measure distance and draw your route. It stops when you finish.</p>
      <ul class="k-changes"><li>Your full route is private to you.</li><li>Shared maps hide the first and last ${priv()} m, so your home stays private.</li><li>You can track time only if you prefer.</li></ul>
      ${K.btn('Continue', 'r.primerok')}${K.btn('Track time only', 'r.timeonly', { cls: 'k-btn--ghost' })}</div>`);
    case 'short': {
      const gps = run && run.src === 'gps';
      return K.sheet('That was a short one', `<div class="k-stack"><p>${gps ? `You covered ${esc(L.kmStr(run.dist))}.` : `Only ${Math.round(elapsedS())} seconds.`} Nothing is dropped without asking.</p>
        ${K.btn('Save anyway', 'r.saveanyway')}${gps ? K.btn('Save as timed activity', 'r.savetimed', { cls: 'k-btn--ghost' }) : ''}${K.btn('Keep going', 'sheetclose', { cls: 'k-btn--ghost' })}${K.btn('Discard', 'r.discard', { cls: 'k-btn--ghost k3-danger' })}</div>`);
    }
    case 'share': return SH.sheetHTML();
    case 'sync': return K.sheet('Sync', `<div class="k-stack"><p>${esc(syncChip().replace(/<[^>]+>/g, ''))}</p>${K.btn('Close', 'sheetclose', { cls: 'k-btn--ghost' })}</div>`);
  }
  return '';
}
function blockedPage() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const steps = ios ? ['Open the Settings app.', 'Tap Privacy & Security, then Location Services.', 'Find Safari Websites (or KinnFit) and choose While Using the App.', 'Come back here and tap Try again.']
    : ['Tap the lock or tune icon next to the address (or open the app’s site settings).', 'Tap Permissions, then Location.', 'Choose Allow.', 'Come back here and tap Try again.'];
  const body = `<div class="k-stack"><div class="k-banner k-banner--warn" role="status">${icon('ban', 20)}<span class="k-banner-main"><span><b>Location is blocked.</b> KinnFit can’t draw your route without it. You can still track time or log an activity yourself.</span></span></div>
    <h2 class="k-h2">Turn it back on</h2><ol class="k-howto">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    ${K.btn('Try again', 'r.retry', { cls: 'k-btn--primary' })}${K.btn('Track time only', 'r.timeonly', { cls: 'k-btn--ghost' })}${K.btn('Log it manually', 'r.manual', { cls: 'k-btn--ghost' })}</div>`;
  return K.page('Location is blocked', body, { back: 'back' });
}
function privacyPage() {
  const cur = priv();
  const body = `<div class="k-stack"><p>When you share a run, the map hides this far from where you started and finished. We trim the route <b>before</b> saving the shareable copy, so your home address is not in it.</p>
    <fieldset class="k-radios"><legend class="k-label">Hide at each end</legend>${L.ROUTE_PRIVACY.map(m => `<label class="k-opt"><input type="radio" name="rp" value="${m}" ${K.act('r.rp', { v: m })} ${cur === m ? 'checked' : ''}><span class="k-opt-main">${m} m${m === L.ROUTE_DEFAULT ? '<small>Recommended</small>' : m === 1000 ? '<small>Most private. Short runs may share no route.</small>' : ''}</span></label>`).join('')}</fieldset>
    <p class="k-help">Your own copy of every route is never changed, and only you can open it. Runs you already saved keep the setting they were saved with.</p></div>`;
  return K.page('Route privacy', body, { back: 'back' });
}

// ---------------- history and detail ----------------
function allActs() { return S().acts.filter(a => a && a._raw).map(a => Object.assign({ date: a.date }, a._raw)).sort((x, y) => (y.at || y.start || 0) - (x.at || x.start || 0) || (y.date > x.date ? 1 : -1)); }
function actTitle(a) { return a.dist > 0 ? `${L.kmStr(a.dist)} ${kindName(String(a.kind).toLowerCase()).toLowerCase()}` : `${String(a.kind).charAt(0).toUpperCase() + String(a.kind).slice(1).toLowerCase()}, ${a.min} min`; }
// v6.2.0 (owner): "there is no history of walks and runs". History is now on the start page too, and each walk, run or ride shows
// its route as an outline. New ones carry a small outline in the day log (raw.o, at most 40 points). Older ones get theirs from
// the saved route once (10 at a time, kept on this phone); a timed or hand-logged activity has no route.
const OUT_KEY = () => uk('kinn-rto2'), outMem = {}; // v6.2.2: was kinn-rto, whose outlines were drawn from the untrimmed route
function outlineOf(a) {
  if (Array.isArray(a.o) && a.o.length >= 4) return L.unflatRoute(a.o);
  if (outMem[a.id]) return outMem[a.id];
  try { const m = JSON.parse(lsGet(OUT_KEY()) || '{}'); if (m && Array.isArray(m[a.id])) return (outMem[a.id] = m[a.id].length >= 4 ? L.unflatRoute(m[a.id]) : null); } catch (e) { /* none kept */ } // [] = known: no route
  return null;
}
export const outlineSVG = (pts, size = 56) => { const d = L.routePath(pts, size, size, 6); return d ? `<svg class="k3-hout" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><polyline points="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''; };
let outBusy = false;
async function fetchOutlines(list) {
  if (outBusy || !online()) return; const need = list.filter(a => a.dist > 0 && !outlineOf(a) && !(a.id in outMem)).slice(0, 10); if (!need.length) return;
  outBusy = true; let got = 0; lsDel(uk('kinn-rto')); // the old untrimmed outlines go
  try {
    for (const a of need) {
      let pts = null; try { const d = await A().fb.get(`users/${U().uid}/routes/${a.id}`); pts = d ? L.unflatRoute(Array.isArray(d.spath) ? d.spath : d.path) : (Array.isArray(a.path) ? L.unflatRoute(a.path) : null); /* v6.2.2 (recheck, SP-P4): older runs too follow "Hide start and end" (spath is the shared, trimmed copy) */ } catch (e) { if (!online()) break; outMem[a.id] = null; continue; } // refused or missing: tried, no route
      const o = pts && pts.length > 1 ? L.outline(pts) : null; outMem[a.id] = o; if (o) got++;
      try { const m = JSON.parse(lsGet(OUT_KEY()) || '{}'); m[a.id] = o ? L.flatRoute(o) : []; /* no route: remembered, so it is not read again */ const ks = Object.keys(m); ks.slice(0, Math.max(0, ks.length - 150)).forEach(k => delete m[k]); lsSet(OUT_KEY(), JSON.stringify(m)); } catch (e) { /* full */ }
    }
  } finally { outBusy = false; }
  if (r && r.page === 'history') draw(); // also when none had a route, so "Route loading" turns into "No route saved"
}
export function historyRowHTML(a, o) {
  const pts = o.outline, route = a.dist > 0;
  const art = pts && pts.length > 1 ? outlineSVG(pts) : `<span class="k3-hout k3-hout--none" aria-hidden="true">${icon(route ? 'pin' : 'timer', 22)}</span>`;
  const bits = [o.day, a.dur ? L.mmss(a.dur) : a.min + ' min'];
  if (a.dist > 0) bits.push(L.paceStr(a.dur, a.dist) + ' /km');
  const note = route ? (pts ? '' : o.loading ? ' · Route loading' : o.offline ? ' · Route needs internet' : ' · No route saved') : ' · No route (timed)';
  return `<button type="button" class="k-row is-link k3-hrow" ${o.act}>${art}<span class="k-row-main">${esc(o.title)}<small>${esc(bits.join(' · ') + note)}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`;
}
// BUG-081: older days arrive after opening; until then (at most 30 s) say "Loading", not "none". 80 rows at a time.
function historyPage() {
  const all = allActs(), list = all.slice(0, r.histN || 80), waiting = !S().olderDone && (r.histWait || 0) < 20;
  if (waiting) { r.histWait = (r.histWait || 0) + 1; setTimeout(() => { if (r && r.page === 'history') draw(); }, 1500); }
  const rows = list.map(a => historyRowHTML(a, { outline: outlineOf(a), loading: a.dist > 0 && online() && !(a.id in outMem), offline: a.dist > 0 && !online() && !(a.id in outMem), title: actTitle(a), day: dayLbl(a.date), act: K.act('r.open', { id: a.id }) })).join('');
  if (list.length) setTimeout(() => fetchOutlines(list), 0);
  const more = all.length > list.length ? `<button type="button" class="k-btn k-btn--ghost kf-press" ${K.act('r.histmore')}>Show more</button>` : '';
  const wait = waiting ? `<p class="k-help" role="status">Loading your walks and runs…</p>` : '';
  return K.page('Walks and runs', list.length ? `<div class="k-list">${rows}</div>${more}${wait}<p class="k-help">The last 6 months. Routes are drawn for walks, runs and rides tracked with location.</p>` : waiting ? wait : K.empty('run', 'No walks or runs yet', 'Track a walk or run and it will show here, with its route.', K.btn('Start tracking', 'r.tostart')), { back: 'back' });
}
async function openDetail(id) {
  const a = allActs().find(x => x.id === id); if (!a) { A().toast('That activity is gone.'); return; }
  r.page = 'detail'; r.det = { raw: a, pts: null, spts: null, view: 'mine', loading: a.dist > 0 }; draw();
  if (a.dist > 0) {
    let mem = routeMem[id];
    if (!mem) { try { const d = await A().fb.get(`users/${U().uid}/routes/${id}`); mem = d ? { pts: L.unflatRoute(d.path), spts: L.unflatRoute(d.spath) } : null; } catch (e) { mem = null; } }
    if (!mem && Array.isArray(a.path)) mem = { pts: L.unflatRoute(a.path), spts: [] };   // routes saved before v4 are in the day log
    if (r && r.det && r.det.raw.id === id) { r.det.loading = false; if (mem) { r.det.pts = mem.pts; r.det.spts = mem.spts; routeMem[id] = mem; } else r.det.fail = true; draw(); }
  }
}
function detailPage() {
  const d = r.det, a = d.raw, gps = a.dist > 0;
  const map = !gps ? '' : d.loading ? '<div class="k-card"><span class="k-skel k-skel--block"></span></div>' : d.fail || !d.pts ? `<section class="k-card"><p class="k-help" role="status">${online() ? 'The route could not be loaded.' : 'Route unavailable offline.'} The stats are below.</p></section>` : mapHTML(d.pts, d.spts, d.view, a.rp != null ? a.rp : priv());
  const body = `<section class="k-block k-block--hero k3-saved"><h2 class="k3-sumname">${esc(actTitle(a))}</h2><span class="k-help k3-ondark">${esc(dayShort(a.date))}${a.start ? ', ' + esc(time12(a.start)) : ''}</span><div class="k3-stats">${statCells(a)}</div></section>
    ${map}${gps ? splitsHTML(a, null) : ''}
    <div class="k-stack">${!gps || !d.loading ? K.btn('Share', 'r.sharedet', { cls: 'k-btn--primary', icon: 'share' }) : ''}${gps ? K.btn('Route privacy', 'r.privacy', { cls: 'k-btn--ghost' }) : ''}${K.btn('Delete this activity', 'r.del', { cls: 'k-btn--ghost k3-danger', d: { id: a.id } })}</div>`;
  return K.page('Details', body, { back: 'back' });
}
function deleteAct(id) {
  const a = S().acts.find(x => x._raw && x._raw.id === id); if (!a) return;
  const raw = a._raw, day = a.date;
  S().acts = S().acts.filter(x => x !== a); A().dayWrite(day, { acts: A().fb.arrDel(raw) });
  const t = setTimeout(() => { delete pendingDel[id]; if (raw.dist > 0) A().fb.del(`users/${U().uid}/routes/${id}`).catch(() => {}); }, 8000); pendingDel[id] = { t, commit: () => { clearTimeout(t); delete pendingDel[id]; if (raw.dist > 0) A().fb.del(`users/${U().uid}/routes/${id}`).catch(() => {}); } };
  if (r) { r.page = r.page === 'summary' ? 'start' : 'history'; r.det = null; draw(); }
  A().toastAction('Activity deleted.', 'Undo', () => { clearTimeout(t); delete pendingDel[id]; S().acts.push({ date: day, kind: raw.kind, min: raw.min, id: raw.id, _raw: raw }); A().dayWrite(day, { acts: A().fb.arrAdd(raw) }); if (r) draw(); }, 8000);
}
try { window.addEventListener('pagehide', () => Object.keys(pendingDel).forEach(k => { try { pendingDel[k].commit(); } catch (e) { /* closing */ } })); } catch (e) { /* no window */ }

// ---------------- share (F5-09; v5.1.0: the share card in ui6/share.js) ----------------
// Only the shared copy of the route is handed over, never the full one (TS-14).
function openShare(a, spts) {
  const hid = a.rp != null ? a.rp : priv(), gps = a.dist > 0, none = !spts || spts.length < 2;
  SH.open(() => SH.activityModel(a, spts, kindName(String(a.kind).toLowerCase())), () => { if (r) draw(); }, { at: a.at || a.start,
    note: !gps ? '' : none ? 'There is no map on this card, because the run was too short to hide the ends or its route isn’t on this phone.' : hid ? `The first and last ${hid} m of your route are hidden.` : 'Your whole route is on this card, because hiding the ends is off for this run.' });
  r.sheet = { type: 'share' }; draw();
}

// ---------------- manual activity (F5-01) and saved moment ----------------
function nowHM() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function manualPage() {
  const m = r.man || (r.man = { kind: 'Walk', min: 30, custom: false, day: today(), time: nowHM(), int: 'moderate', err: '' });
  const kc = L.estKcal(m.kind, m.int, m.min, bodyKg());
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>
    <form data-k3form="r.manual" class="k-stack" novalidate>
      <fieldset class="k3-fs"><legend class="k-label">What did you do?</legend><div class="k-chips">${L.ACT_KINDS.map(k => K.chip(k, 'r.mkind', m.kind === k, { v: k })).join('')}</div>
        ${m.kind === 'Other' ? K.field('k3mo', 'What was it?', { name: 'oname', value: m.oname || '', ph: 'Badminton, pilates, gardening…', err: m.oerr, help: 'Up to 40 letters.' }) : ''}</fieldset>
      <fieldset class="k3-fs"><legend class="k-label">How long?</legend><div class="k-chips">${[15, 30, 45, 60].map(n => K.chip(n + ' min', 'r.mmin', m.min === n && !m.custom, { v: n })).join('')}</div>
        ${K.field('k3mm', 'Or type minutes', { name: 'min', inputmode: 'numeric', value: m.min, err: m.err, help: L.MIN_ACT + ' to ' + L.MAX_ACT + ' minutes.' })}</fieldset>
      <div class="k3-grid2">${K.field('k3md', 'Date', { type: 'date', name: 'day', value: m.day, min: addDays(today(), -30), maxv: today() })}${K.field('k3mt', 'Start time', { type: 'time', name: 'time', value: m.time })}</div>
      <fieldset class="k3-fs"><legend class="k-label">How hard was it?</legend><div class="k-chips">${L.INTENSITY.map(i => K.chip(i[1], 'r.mint', m.int === i[0], { v: i[0] })).join('')}</div></fieldset>
      <p class="k-card k3-est" role="status">About <b>${kc} kcal</b> burned. This is an estimate from the activity, effort and your weight.</p>
      <button class="k-btn k-btn--primary" type="submit">Add ${plural(m.min, 'minute')}</button></form>`;
  return K.page('Log an activity', body, { back: 'back' });
}
// v5.0.2 (owner): Other asks what the activity was; the name is saved as the activity (calories use the Other estimate).
export const otherName = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40);
function readMan(form) { const m = r.man; if (!form) return m; if (form.elements.oname) m.oname = form.elements.oname.value; m.day = form.elements.day.value || m.day; m.time = form.elements.time.value || m.time; const v = num(form.elements.min.value); if (v !== m.min) { m.min = isNaN(v) ? 0 : v; m.custom = ![15, 30, 45, 60].includes(m.min); } return m; }
function addManual(form) {
  const m = readMan(form), startMs = (() => { const [h, mi] = String(m.time || '00:00').split(':').map(Number), d = new Date(m.day + 'T00:00'); d.setHours(h || 0, mi || 0, 0, 0); return d.getTime(); })();
  let p = L.actProblem(m.min, startMs, Date.now()); if (!p && (m.day > today() || m.day < addDays(today(), -30))) p = 'Pick a date from the last 30 days.';
  if (p) { m.err = p; draw(); const i = document.getElementById('k3mm'); if (i) i.focus(); return; }
  m.err = '';
  const oname = m.kind === 'Other' ? otherName(m.oname) : '';
  if (m.kind === 'Other' && !oname) { m.oerr = 'Say what the activity was.'; draw(); const i = document.getElementById('k3mo'); if (i) i.focus(); return; }
  m.oerr = ''; const kind = oname || m.kind;
  const id = 'a' + Date.now(), raw = { id, kind, min: Math.round(m.min), kcal: L.estKcal(m.kind, m.int, m.min, bodyKg()), int: m.int, start: startMs, src: 'manual' };
  S().acts.push({ date: m.day, kind, min: raw.min, id, _raw: raw }); A().dayWrite(m.day, { acts: A().fb.arrAdd(raw) });
  try { A().countArea(raw.min); } catch (e) { /* optional */ }
  r.man = null; r.page = 'saved'; r.savedAct = { raw, day: m.day }; draw();
  A().announce('Saved. ' + kind + ', ' + raw.min + ' minutes.');
}
function savedPage() {
  const s = r.savedAct, a = s.raw;
  const body = `<div class="k-empty k3-empty"><span class="k-empty-ic k3-okic" aria-hidden="true">${icon('check', 36)}</span><h2>Saved</h2><p>${esc(a.kind)}, ${a.min} minutes on ${esc(dayLbl(s.day).toLowerCase())}. About ${a.kcal} kcal.${online() ? '' : ' It is saved on this phone and will sync later.'}</p>
    ${K.btn('Share', 'r.shareman', { icon: 'share' })}${K.btn('Undo', 'r.undoman', { cls: 'k-btn--ghost' })}${K.btn('Add another', 'r.manual', { cls: 'k-btn--ghost' })}${K.btn('Done', 'close', { cls: 'k-btn--ghost' })}</div>`;
  return K.page('Activity added', body, { back: 'close' });
}
function undoManual() {
  const s = r.savedAct; if (!s) return; const a = S().acts.find(x => x._raw && x._raw.id === s.raw.id); if (!a) return;
  S().acts = S().acts.filter(x => x !== a); A().dayWrite(s.day, { acts: A().fb.arrDel(s.raw) }); r.savedAct = null; r.page = 'manual'; draw(); A().toast('Removed.');
}

// ---------------- router ----------------
export function click(name, b) {
  const d = b.dataset;
  if (name === 'r.resume') { if (run) { open(); } return; }
  if (name === 'r.recover') { if (!r) r = { page: 'start', sheet: null }; recoverSaved(); return; }
  if (name === 'r.dropsaved') { lsDel(KEY()); A().render(); return; }
  if (!r) return;
  switch (name) {
    case 'r.sync': r.sheet = { type: 'sync' }; draw(); return;
    case 'r.kind': r.kind = d.v; draw(); return;
    case 'r.opts': r.sheet = { type: 'opts' }; draw(); return;
    case 'r.voice': r.voice = !r.voice; draw(); return;
    case 'r.keepon': r.keepOn = !r.keepOn; draw(); return;
    case 'r.hide': r.hide = !r.hide; draw(); return;
    case 'r.start': pressStart(); return;
    case 'r.primerok': r.sheet = null; draw(); beginRun('gps'); return;
    case 'r.timeonly': stopRun(); r.sheet = null; beginRun('timer'); return;
    case 'r.retry': r.page = 'start'; draw(); refreshPerm().then(() => { if (r && r.perm !== 'denied') pressStart(); }); return;
    case 'r.cancel': stopRun(); r.page = 'start'; draw(); refreshPerm(); return;
    case 'r.startnow': if (run && run.status === 'finding') startTiming(null); return;
    case 'r.pause': pause(); return;
    case 'r.resume2': resume2(); return;
    case 'r.finish': finishTap(); return;
    case 'r.saveanyway': saveRun(false); return;
    case 'r.savetimed': saveRun(true); return;
    case 'r.discard': discardRun(); return;
    case 'r.lock': run.locked = true; draw(); return;
    case 'r.voicelive': run.voice = !run.voice; draw(); return;
    case 'r.mapview': if (r.sum && r.page === 'summary') { r.sum.view = d.v; draw(); } else if (r.det) { r.det.view = d.v; draw(); } return;
    case 'r.share': openShare(r.sum.raw, r.sum.spts); return;
    case 'r.sharedet': openShare(r.det.raw, r.det.spts); return;
    case 'r.shareman': openShare(r.savedAct.raw, []); return;
    case 'r.done': close(); return;
    case 'r.del': deleteAct(d.id); return;
    case 'r.history': r.page = 'history'; r.sheet = null; r.histN = 80; r.histWait = 0; draw(); return;
    case 'r.histmore': r.histN = (r.histN || 80) + 80; draw(); return;
    case 'r.open': openDetail(d.id); return;
    case 'r.tostart': r.page = 'start'; draw(); refreshPerm(); return;
    case 'r.privacy': r.from = r.page === 'live' ? 'live' : ''; r.page = 'privacy'; r.sheet = null; draw(); return;
    case 'r.rp': S().routePriv = +d.v; A().saveUser({ routePriv: +d.v }); draw(); A().toast('Shared maps will hide ' + d.v + ' m at each end.'); return;
    case 'r.manual': r.man = r.man || null; r.page = 'manual'; r.sheet = null; draw(); return;
    case 'r.mkind': readMan(document.querySelector('[data-k3form="r.manual"]')).kind = d.v; draw(); return;
    case 'r.mmin': { const m = readMan(document.querySelector('[data-k3form="r.manual"]')); m.min = +d.v; m.custom = false; draw(); return; }
    case 'r.mint': readMan(document.querySelector('[data-k3form="r.manual"]')).int = d.v; draw(); return;
    case 'r.undoman': undoManual(); return;
  }
}
export function submit(name, form) { if (r && name === 'r.manual') addManual(form); }
export function onInput(e) { if (r && r.page === 'manual' && e.target.id === 'k3mm') { const m = r.man; const v = num(e.target.value); m.min = isNaN(v) ? 0 : v; m.custom = ![15, 30, 45, 60].includes(m.min); const est = document.querySelector('.k3-est b'); if (est) est.textContent = L.estKcal(m.kind, m.int, m.min, bodyKg()) + ' kcal'; return true; } return false; }
