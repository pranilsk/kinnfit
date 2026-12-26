// v4.2 (owner, 4 Dec 2026): the story camera. Tapping the story + opens a full-screen camera straight away; swipe up
// (or the gallery button) opens the phone's photo picker. The picture stays on the phone until the person posts it.
// If the browser has no camera API, or the person said no to camera access, the screen says so and offers the gallery
// and the phone's own camera app instead. app.js passes in pick(cb, {camera}) and onFile(file).
import {icon} from './icons.js';

const SWIPE_PX = 50;
let st = null; // {el, stream, facing, o, y0}

// Pure helpers (tested): is the gesture a swipe up, and the size to capture at (longest side at most max).
export const isSwipeUp = (y0, y1) => y0 != null && y1 != null && y0 - y1 >= SWIPE_PX;
export function fitSize(w, h, max) {
  if (!w || !h) return { w: 0, h: 0 };
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

// v4.5.0 (owner): zoom like the phone's own camera. Hardware zoom where the browser offers it (most Android phones; 0.5x
// only when the phone exposes its ultra-wide lens that way); elsewhere (iPhone) 1x and 2x as a sharp digital crop.
export function zoomStops(caps) {
  const z = caps && caps.zoom;
  if (!z || !(z.max > z.min)) return { hw: false, stops: [1, 2] };
  const stops = [0.5, 1, 2, 3, 5].filter(s => s >= z.min - 0.01 && s <= z.max + 0.01);
  if (!stops.includes(1)) stops.unshift(Math.max(1, z.min));
  return { hw: true, stops: stops.slice(0, 4) };
}
export const zoomLabel = s => (s < 1 ? '.' + String(Math.round(s * 10)) : String(s)) + '×';
// The centre crop a digital zoom keeps: a z-times zoom keeps 1/z of each side.
export function cropFor(w, h, z) { z = Math.max(1, z || 1); const cw = Math.round(w / z), ch = Math.round(h / z); return { x: Math.round((w - cw) / 2), y: Math.round((h - ch) / 2), w: cw, h: ch }; }
const zoomRow = (o) => !o.stops || o.stops.length < 2 ? '' : `<div class="k-cam-zoom" role="group" aria-label="Zoom">${o.stops.map(s => `<button type="button" class="k-cam-z${s === o.zoom ? ' is-on' : ''}" data-cam="zoom" data-z="${s}" aria-pressed="${s === o.zoom}" aria-label="Zoom ${s} times">${zoomLabel(s)}</button>`).join('')}</div>`;

// v5.0.2 (owner): Create > Post opens this camera too. A Post / Story switch above the shutter, small glass buttons down the
// right side (switch camera, and for a post "Write" for words only), and a square guide when taking a post photo.
export const CAM_MODES = ['post', 'story'];
export const camMode = m => (CAM_MODES.includes(m) ? m : 'story');
export function camHTML(o = {}) {
  const b = (k, ic, label, cls) => `<button type="button" class="k-cam-btn${cls ? ' ' + cls : ''}" data-cam="${k}" aria-label="${label}">${icon(ic, 24)}</button>`;
  const mode = camMode(o.mode), r = (k, ic, label) => `<span class="k-cam-ritem"><button type="button" class="k-cam-btn k-cam-rbtn" data-cam="${k}" aria-label="${label}">${icon(ic, 20)}</button><small aria-hidden="true">${label.split(' ')[0]}</small></span>`;
  const rail = `<div class="k-cam-rail">${o.err ? '' : r('flip', 'refresh', 'Flip camera')}${mode === 'post' ? r('write', 'edit', 'Write words only') : ''}</div>`;
  const modes = `<div class="k-cam-modes" role="group" aria-label="What to share">${CAM_MODES.map(m => `<button type="button" class="k-cam-mode${m === mode ? ' is-on' : ''}" data-cam="mode" data-m="${m}" aria-pressed="${m === mode}">${m === 'post' ? 'Post' : 'Story'}</button>`).join('')}</div>`;
  return `<div class="k-cam is-${mode}" role="dialog" aria-modal="true" aria-label="${mode === 'post' ? 'Post camera' : 'Story camera'}">${mode === 'post' ? '<span class="k-cam-square" aria-hidden="true"></span>' : ''}
    <video class="k-cam-video${o.front ? ' is-front' : ''}" playsinline autoplay muted aria-hidden="true"></video>
    ${o.err ? `<div class="k-cam-off" role="alert"><b>Camera is off</b><span>${o.err}</span>
      <button type="button" class="k-cam-pill" data-cam="native">${icon('camera', 20)}Use phone camera</button></div>` : ''}
    <div class="k-cam-top">${b('close', 'close', 'Close camera')}</div>${rail}
    <div class="k-cam-bottom">
      <button type="button" class="k-cam-hint" data-cam="gallery">${icon('chevron-up', 18)}<span>Swipe up for gallery</span></button>
      ${o.err ? '' : zoomRow(o)}${o.fixed ? '' : modes}
      <div class="k-cam-row">${b('gallery', 'image', 'Open gallery', 'is-gallery')}
        <button type="button" class="k-cam-shutter" data-cam="shoot" aria-label="Take photo"${o.err ? ' disabled' : ''}><i></i></button>
        <span class="k-cam-btn is-spacer" aria-hidden="true"></span></div>
    </div></div>`;
}

function stopStream() { if (st && st.stream) { st.stream.getTracks().forEach(t => t.stop()); st.stream = null; } }

// v4.5.0 (owner): the camera asks for permission once. Some phones (iPhone home-screen apps especially) ask again every time
// a new camera stream starts, so a closed camera keeps its stream ready for WARM_MS and the next open reuses it. Leaving
// the app, or the time running out, turns it off (the camera light goes off then).
export const WARM_MS = 60000;
let warm = null; // {stream, facing, t}
export function dropWarm() { if (warm) { clearTimeout(warm.t); try { warm.stream.getTracks().forEach(x => x.stop()); } catch (e) { /* gone */ } warm = null; } }
const live = s => !!s && s.getVideoTracks().some(x => x.readyState === 'live');
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (st) closeCam(); dropWarm(); } });
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (st) closeCam(); dropWarm(); });

export function closeCam(keep = true) {
  if (keep && st && live(st.stream)) { dropWarm(); const s = st.stream; warm = { stream: s, facing: st.facing, t: setTimeout(dropWarm, WARM_MS) }; try { const tr = s.getVideoTracks()[0]; if (st.hw && tr.applyConstraints) tr.applyConstraints({ advanced: [{ zoom: 1 }] }).catch(() => {}); } catch (e) { /* ignore */ } st.stream = null; }
  stopStream();
  if (st && st.el) st.el.remove();
  if (st) document.removeEventListener('keydown', st.onKey, true);
  st = null;
}

// v4.4.0 (audit client 3): a camera that finishes starting after you closed it, or after a second "Switch camera", is turned
// off at once. Only the newest start may keep its stream.
let camGen = 0;
async function start() {
  const md = navigator.mediaDevices;
  if (!md || !md.getUserMedia) return paint('This browser can’t open the camera here. Pick a photo from your gallery instead.');
  const gen = ++camGen, me = st;
  try {
    stopStream();
    let stream = null;
    if (warm && warm.facing === me.facing && live(warm.stream)) { stream = warm.stream; clearTimeout(warm.t); warm = null; }
    else { dropWarm(); stream = await md.getUserMedia({ video: { facingMode: me.facing, width: { ideal: 4096 }, height: { ideal: 4096 } }, audio: false }); } // the camera's full resolution
    if (!st || st !== me || gen !== camGen) { stream.getTracks().forEach(t => t.stop()); return; }
    st.stream = stream;
    const v = st.el.querySelector('video'); v.srcObject = st.stream; v.classList.toggle('is-front', st.facing === 'user');
    try { await v.play(); } catch (e) { /* autoplay muted normally works */ }
    // Zoom buttons for this camera.
    let caps = null; try { const tr = stream.getVideoTracks()[0]; caps = tr.getCapabilities ? tr.getCapabilities() : null; } catch (e) { caps = null; }
    const z = zoomStops(caps); st.hw = z.hw; st.stops = z.stops; st.zoom = 1; repaintZoom();
  } catch (e) {
    if (!st || st !== me || gen !== camGen) return; // an older start failing must not cover the newer one
    paint(e && e.name === 'NotAllowedError' ? 'You said no to camera access. Allow it in your browser settings, or pick from your gallery.' : 'The camera could not start. Pick a photo from your gallery instead.');
  }
}

function repaintZoom() {
  if (!st || !st.el) return;
  const old = st.el.querySelector('.k-cam-zoom'), w = document.createElement('div'); w.innerHTML = zoomRow(st);
  const nw = w.firstElementChild;
  if (old && nw) old.replaceWith(nw); else if (old) old.remove(); else if (nw) { const row = st.el.querySelector('.k-cam-row'); if (row) row.before(nw); }
  const v = st.el.querySelector('video'); if (v) v.style.transform = !st.hw && st.zoom > 1 ? 'scale(' + st.zoom + ')' + (st.facing === 'user' ? ' scaleX(-1)' : '') : '';
}
async function setZoom(z) {
  if (!st || !st.stream) return; st.zoom = z;
  if (st.hw) { try { await st.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ zoom: z }] }); } catch (e) { /* stays where it was */ } }
  repaintZoom();
}
function paint(err) {
  if (!st) return; st.err = err; // SP-S3: kept, so the Post/Story switch draws it again
  const wrap = document.createElement('div'); wrap.innerHTML = camHTML({ err, front: st.facing === 'user', mode: st.mode, fixed: st.o.fixed });
  const el = wrap.firstElementChild; st.el.replaceWith(el); st.el = el; bind();
}

async function shoot() {
  const v = st && st.el.querySelector('video'); if (!v || !v.videoWidth) return;
  const o = st.o, front = st.facing === 'user', dz = st.hw ? 1 : st.zoom;
  // A real still photo at the sensor's full size, where the browser offers it (Android Chrome). Selfies and digital zoom use the frame.
  if (!front && dz === 1 && typeof ImageCapture === 'function') {
    const me = st;
    try { const blob = await new ImageCapture(st.stream.getVideoTracks()[0]).takePhoto(); if (st !== me) return; /* closed meanwhile */ if (blob && blob.size) { closeCam(false); o.onFile(new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' }), me.mode); return; } } catch (e) { /* use the frame */ }
  }
  const cr = cropFor(v.videoWidth, v.videoHeight, dz);
  const c = document.createElement('canvas'); c.width = cr.w; c.height = cr.h;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  if (front) { g.translate(cr.w, 0); g.scale(-1, 1); } // selfies look the way the person saw them
  g.drawImage(v, cr.x, cr.y, cr.w, cr.h, 0, 0, cr.w, cr.h);
  const me2 = st;
  c.toBlob(b => { if (!b || st !== me2) return; closeCam(false); o.onFile(new File([b], 'photo.jpg', { type: 'image/jpeg' }), me2.mode); }, 'image/jpeg', 0.95); // a photo was taken: the camera turns off now
}

function gallery() { const o = st.o, m = st.mode; o.pick(f => { closeCam(false); o.onFile(f, m); }, {}); } // SP-S4: a picked photo turns the camera off now
function native() { const o = st.o, m = st.mode; o.pick(f => { closeCam(); o.onFile(f, m); }, { camera: true }); }
// Switch Post / Story without restarting the camera: only the labels, the square guide and the rail change.
function setMode(m) {
  if (!st) return; st.mode = camMode(m);
  if (st.err) { paint(st.err); return; } // SP-S3: no camera: keep "Camera is off" and the gallery, never a dead shutter
  const wrap = document.createElement('div'); wrap.innerHTML = camHTML({ mode: st.mode, front: st.facing === 'user', fixed: st.o.fixed, stops: st.stops, zoom: st.zoom });
  const fresh = wrap.firstElementChild, v = st.el.querySelector('video');
  fresh.querySelector('video').replaceWith(v); st.el.replaceWith(fresh); st.el = fresh; bind(); if (v.play) v.play().catch(() => {}); // moving the video can pause it
}

// D-45 (STC-8): a swipe up opens the gallery only when it starts on the picture or the gallery pill, not on another button.
export function swipeFrom(t) { const b = t && t.closest && t.closest('button'); return !b || (b.dataset && b.dataset.cam === 'gallery'); }
// D-45 (STC-8): the shutter waits for the first frame (a tap before it did nothing, silently).
export function holdShutter(el) {
  const sh = el.querySelector('.k-cam-shutter'), v = el.querySelector('video');
  if (!sh || !v || sh.disabled || v.videoWidth) return false;
  sh.disabled = true; sh.setAttribute('aria-disabled', 'true');
  const on = () => { sh.disabled = false; sh.removeAttribute('aria-disabled'); };
  v.addEventListener('loadeddata', on, { once: true }); v.addEventListener('playing', on, { once: true });
  return true;
}
function bind() {
  const el = st.el;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-cam]'); if (!b || b.disabled) return;
    const k = b.dataset.cam;
    if (k === 'close') closeCam();
    else if (k === 'shoot') shoot();
    else if (k === 'gallery') gallery();
    else if (k === 'native') native();
    else if (k === 'mode') setMode(b.dataset.m);
    else if (k === 'write') { const o = st.o; closeCam(); if (o.onWrite) o.onWrite(); }
    else if (k === 'flip') { st.facing = st.facing === 'user' ? 'environment' : 'user'; start(); }
    else if (k === 'zoom') setZoom(Number(b.dataset.z) || 1);
  });
  el.addEventListener('pointerdown', e => { st.y0 = swipeFrom(e.target) ? e.clientY : null; }); // D-45 (STC-8): sliding off a button (shutter, zoom) is not a swipe to the gallery
  // pointerup on a touch screen counts as a tap for the browser, so the photo picker is allowed to open here.
  el.addEventListener('pointerup', e => { const y0 = st && st.y0; if (st) st.y0 = null; if (isSwipeUp(y0, e.clientY)) gallery(); });
  holdShutter(el);
  const f = el.querySelector('.k-cam-shutter:not([disabled]),.k-cam-pill'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

// o: {pick(cb, {camera}), onFile(file)}
export function openCam(o) {
  closeCam();
  const mode = camMode(o.mode);
  const wrap = document.createElement('div'); wrap.innerHTML = camHTML({ mode, fixed: o.fixed });
  st = { el: wrap.firstElementChild, stream: null, facing: warm ? warm.facing : 'environment', o, y0: null, hw: false, stops: null, zoom: 1, mode };
  st.onKey = e => { if (e.key === 'Escape' && st) { e.stopPropagation(); closeCam(); } };
  document.addEventListener('keydown', st.onKey, true);
  document.body.appendChild(st.el); bind(); start();
}
export const camOpen = () => !!st;
