// v4.2.8: photos are stored inside posts, profiles and chats as text (data:image/... URLs, often 100-300 KB each).
// Putting that text into the page made the Kin screen about 2.4 MB of HTML, and every redraw (a reaction, a comment,
// a notification) rebuilt and compared all of it: slow on phones. photoSrc turns each photo into a short blob: link
// once and reuses it, so the page carries about 60 characters per photo instead of the whole picture.
// Nothing stored changes. Small or non-data sources (https links, icons) and non-photo types are passed through untouched.
import {esc} from './format.js';

const MIN = 2048, CAP = 150; // shorter data URLs are cheap enough to leave inline; aim to keep links for about 150 photos
// Only plain photo formats. A blob: link belongs to kinnfit.com, so an SVG (which can hold script) opened in its own tab
// could run as the site; SVG and anything else stay as data: links, exactly as before.
const SAFE = {'image/jpeg': 'image/jpeg', 'image/jpg': 'image/jpeg', 'image/png': 'image/png', 'image/webp': 'image/webp', 'image/gif': 'image/gif', 'image/avif': 'image/avif'};
let cache = new Map();       // photo key -> blob: link (insertion order = least recently used first)
let sweepTimer = null;

// The key is the length, the start and end, and two hashes over every 7th character: cheap, and does not keep a copy of
// every 100-300 KB photo text alive. Two different photos would have to match at all of those points to share a key.
function keyOf(u) {
  let h1 = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < u.length; i += 7) { const c = u.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
  return u.length + ':' + (h1 >>> 0).toString(36) + ':' + (h2 >>> 0).toString(36) + ':' + u.slice(0, 64) + u.slice(-64);
}

export function photoSrc(u, env) {
  if (typeof u !== 'string' || u.length < MIN || u.slice(0, 11) !== 'data:image/') return u;
  const comma = u.indexOf(','); if (comma < 0) return u;
  const meta = u.slice(5, comma), type = SAFE[meta.split(';')[0].trim().toLowerCase()];
  if (!type || !/;base64$/i.test(meta)) return u;
  const k = keyOf(u), hit = cache.get(k);
  if (hit) { cache.delete(k); cache.set(k, hit); return hit; }
  const E = env || globalThis;
  if (!E.URL || !E.URL.createObjectURL || !E.Blob || !E.atob) return u;
  let link;
  try {
    const s = E.atob(u.slice(comma + 1)), bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    link = E.URL.createObjectURL(new E.Blob([bytes], {type}));
  } catch (e) { return u; } // a broken photo shows as it did before
  cache.set(k, link);
  if (cache.size > CAP && !sweepTimer) sweepTimer = (E.setTimeout || setTimeout)(() => sweep(E), 1000);
  return link;
}

// Never during a redraw: a second later, release the oldest links that nothing on the page shows any more. Links still
// on screen are kept even past the cap, so a long chat or feed never loses a photo that is showing or still loading.
export function sweep(E) {
  E = E || globalThis; sweepTimer = null;
  if (cache.size <= CAP) return;
  const doc = E.document, used = new Set();
  if (doc && doc.querySelectorAll) {
    doc.querySelectorAll('img[src^="blob:"]').forEach(i => used.add(i.getAttribute('src')));
    doc.querySelectorAll('[style*="blob:"]').forEach(el => { const m = /blob:[^'")\s]+/.exec(el.getAttribute('style') || ''); if (m) used.add(m[0]); });
  }
  for (const [k, link] of [...cache]) {
    if (cache.size <= CAP) break;
    if (used.has(link)) continue;
    cache.delete(k);
    try { E.URL.revokeObjectURL(link); } catch (e) { /* already gone */ }
  }
}
// For templates: the src attribute value, escaped.
export const pic = u => esc(photoSrc(u));
export const _photoCacheSize = () => cache.size;
export const _resetPhotos = () => { cache = new Map(); if (sweepTimer) clearTimeout(sweepTimer); sweepTimer = null; };

// v4.2.9: photos can't be saved through the long-press menu (Android "Download image"), right-click "Save image as"
// or by dragging them out. iPhone's long-press menu is off through CSS (img,video in style.css). Text fields keep their
// menu, so copy and paste still work. This does not stop screenshots: no web app can. Who can see a photo at all is
// decided by the Firestore rules.
const PHOTO = 'img,video,picture,[style*="background-image"]';
function isPhoto(t) { return !!(t && typeof t.closest === 'function' && t.closest(PHOTO)); }
export function guardPhotos(doc) {
  const stop = (e) => { if (isPhoto(e.target)) e.preventDefault(); };
  doc.addEventListener('contextmenu', stop, true);
  doc.addEventListener('dragstart', stop, true);
}

// D-37: the profile photo cropper works without dragging. Arrow keys move the picture (Shift = bigger step), + and - zoom.
// `st` is {scale,min,tx,ty}; `w` is the square's size in canvas pixels. Returns a changed copy, or null when the key is not ours.
// The caller still clamps (cropClamp) so the picture always covers the square.
export function cropKey(st,key,shift,w){
  if(!st) return null;
  const step=(shift?32:8), c=w/2, o={scale:st.scale,min:st.min,tx:st.tx,ty:st.ty};
  if(key==='ArrowLeft') o.tx-=step; else if(key==='ArrowRight') o.tx+=step; else if(key==='ArrowUp') o.ty-=step; else if(key==='ArrowDown') o.ty+=step;
  else if(key==='+'||key==='='||key==='-'||key==='_'){
    const f=(key==='+'||key==='=')?1.1:1/1.1, ns=Math.min(st.min*4,Math.max(st.min,st.scale*f));
    o.tx=c-(c-st.tx)*(ns/st.scale); o.ty=c-(c-st.ty)*(ns/st.scale); o.scale=ns;
  } else return null;
  return o;
}

// D-48: a photo that fails to load (deleted, expired, bad data) shows a quiet grey tile and a name for screen readers,
// not the browser's broken-picture icon. Listens once on the document (the error event does not bubble, so capture).
export function markBrokenPhoto(t) {
  if (!t || t.tagName !== 'IMG' || (t.dataset && t.dataset.broken)) return false;
  if (t.dataset) t.dataset.broken = '1';
  if (t.classList) t.classList.add('is-broken');
  if (t.getAttribute && !t.getAttribute('alt')) t.setAttribute('alt', 'Photo couldn’t load');
  return true;
}
export function brokenPhotos(doc) { doc.addEventListener('error', e => { markBrokenPhoto(e.target); }, true); }
