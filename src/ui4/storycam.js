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

export function camHTML(o = {}) {
  const b = (k, ic, label, cls) => `<button type="button" class="k-cam-btn${cls ? ' ' + cls : ''}" data-cam="${k}" aria-label="${label}">${icon(ic, 24)}</button>`;
  return `<div class="k-cam" role="dialog" aria-modal="true" aria-label="Story camera">
    <video class="k-cam-video${o.front ? ' is-front' : ''}" playsinline autoplay muted aria-hidden="true"></video>
    ${o.err ? `<div class="k-cam-off" role="alert"><b>Camera is off</b><span>${o.err}</span>
      <button type="button" class="k-cam-pill" data-cam="native">${icon('camera', 20)}Use phone camera</button></div>` : ''}
    <div class="k-cam-top">${b('close', 'close', 'Close camera')}${o.err ? '' : b('flip', 'refresh', 'Switch camera')}</div>
    <div class="k-cam-bottom">
      <button type="button" class="k-cam-hint" data-cam="gallery">${icon('chevron-up', 18)}<span>Swipe up for gallery</span></button>
      <div class="k-cam-row">${b('gallery', 'image', 'Open gallery', 'is-gallery')}
        <button type="button" class="k-cam-shutter" data-cam="shoot" aria-label="Take photo"${o.err ? ' disabled' : ''}><i></i></button>
        <span class="k-cam-btn is-spacer" aria-hidden="true"></span></div>
    </div></div>`;
}

function stopStream() { if (st && st.stream) { st.stream.getTracks().forEach(t => t.stop()); st.stream = null; } }

export function closeCam() {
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
    const stream = await md.getUserMedia({ video: { facingMode: me.facing, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false });
    if (!st || st !== me || gen !== camGen) { stream.getTracks().forEach(t => t.stop()); return; }
    st.stream = stream;
    const v = st.el.querySelector('video'); v.srcObject = st.stream; v.classList.toggle('is-front', st.facing === 'user');
    try { await v.play(); } catch (e) { /* autoplay muted normally works */ }
  } catch (e) {
    if (!st || st !== me || gen !== camGen) return; // an older start failing must not cover the newer one
    paint(e && e.name === 'NotAllowedError' ? 'You said no to camera access. Allow it in your browser settings, or pick from your gallery.' : 'The camera could not start. Pick a photo from your gallery instead.');
  }
}

function paint(err) {
  if (!st) return;
  const wrap = document.createElement('div'); wrap.innerHTML = camHTML({ err, front: st.facing === 'user' });
  const el = wrap.firstElementChild; st.el.replaceWith(el); st.el = el; bind();
}

function shoot() {
  const v = st && st.el.querySelector('video'); if (!v || !v.videoWidth) return;
  const { w, h } = fitSize(v.videoWidth, v.videoHeight, 1440);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (st.facing === 'user') { g.translate(w, 0); g.scale(-1, 1); } // selfies look the way the person saw them
  g.drawImage(v, 0, 0, w, h);
  const o = st.o;
  c.toBlob(b => { if (!b) return; closeCam(); o.onFile(new File([b], 'story.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.9);
}

function gallery() { const o = st.o; o.pick(f => { closeCam(); o.onFile(f); }, {}); }
function native() { const o = st.o; o.pick(f => { closeCam(); o.onFile(f); }, { camera: true }); }

function bind() {
  const el = st.el;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-cam]'); if (!b || b.disabled) return;
    const k = b.dataset.cam;
    if (k === 'close') closeCam();
    else if (k === 'shoot') shoot();
    else if (k === 'gallery') gallery();
    else if (k === 'native') native();
    else if (k === 'flip') { st.facing = st.facing === 'user' ? 'environment' : 'user'; start(); }
  });
  el.addEventListener('pointerdown', e => { st.y0 = e.clientY; });
  // pointerup on a touch screen counts as a tap for the browser, so the photo picker is allowed to open here.
  el.addEventListener('pointerup', e => { const y0 = st && st.y0; if (st) st.y0 = null; if (isSwipeUp(y0, e.clientY)) gallery(); });
  const f = el.querySelector('.k-cam-shutter:not([disabled]),.k-cam-pill'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

// o: {pick(cb, {camera}), onFile(file)}
export function openCam(o) {
  closeCam();
  const wrap = document.createElement('div'); wrap.innerHTML = camHTML({});
  st = { el: wrap.firstElementChild, stream: null, facing: 'environment', o, y0: null };
  st.onKey = e => { if (e.key === 'Escape' && st) { e.stopPropagation(); closeCam(); } };
  document.addEventListener('keydown', st.onKey, true);
  document.body.appendChild(st.el); bind(); start();
}
export const camOpen = () => !!st;
