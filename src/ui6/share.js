// KinnFit v5.1.0 · Share card (MOM-03): after a run, a workout or an activity, one square picture with up to three numbers.
// You see the exact picture first; nothing is posted or sent until you tap Post or Share picture.
// Privacy: the caller passes the trimmed route only (TS-14), weight lifted stays off until you switch it on, calories are never shown.
// The picture is drawn on a canvas, so the preview, the post and the file you send are the same image.
import {X, register} from './core.js';
import {esc, fmt} from '../ui4/core/format.js';
import {icon} from '../ui4/icons.js';
import * as K from '../ui4/kit.js';
import * as L from '../ui4/log.js';
import * as KC from '../ui4/kclub.js';
import * as P2 from '../ui4/p2.js';
import {ks} from '../ui4/p8.js';

const A = () => X.A, S = () => A().getS(), U = () => A().getU(), online = () => A().online();
export const SIZE = 1080, MAX_BYTES = 200000; // a post may carry 220 000 characters (firestore.rules)
const cap = t => { const s = String(t || ''); return s.charAt(0).toUpperCase() + s.slice(1); };

// ---------------- what goes on the card (pure, tested) ----------------
// raw = the saved activity; spts = the shared copy of the route (ends already hidden), never the full one.
export function activityModel(raw, spts, name) {
  const dist = +raw.dist || 0, sec = +raw.dur || Math.round((+raw.min || 0) * 60), title = cap(name || raw.kind);
  const stats = dist > 0 ? [[L.kmStr(dist), 'Distance'], [L.mmss(sec), 'Time'], [L.paceStr(sec, dist), 'Pace /km']] : [[raw.dur ? L.mmss(sec) : (raw.min || 0) + ' min', 'Time']];
  const what = title.toLowerCase();
  return { id: 'run-' + raw.id, kind: 'activity', title, stats, route: dist > 0 && spts && spts.length > 1 ? spts : null, text: dist > 0 ? `${L.kmStr(dist)} ${what} 🏃` : `${raw.min || Math.round(sec / 60)} min of ${what} 💪`, hasRoute: dist > 0 };
}
// Weight lifted is the only number that stays off until the person switches it on.
export function workoutModel(wk, sum, sec, showWeight) {
  const stats = [[L.mmss(sec), 'Time'], [String(sum.exercises), sum.exercises === 1 ? 'Exercise' : 'Exercises'], [String(sum.sets), sum.sets === 1 ? 'Set' : 'Sets']];
  if (showWeight) stats.splice(1, 1, [fmt(sum.volume) + ' kg', 'Lifted']);
  return { id: 'gym-' + wk.id, kind: 'workout', title: wk.name, stats, route: null, text: `Finished ${wk.name}`.slice(0, 110) + ' 💪' };
}
// Communities you can post a photo to. Who may post depends on your role, checked again when you post.
export const canSharePhoto = (c, role) => { if (!c) return false; const s = KC.settingsOf(c); return KC.may(s.post, role) && (s.photos || KC.isMod(role)); };

// ---------------- the picture ----------------
const FONT = '"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif';
const font = (w, px) => `${w} ${px}px ${FONT}`;
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = src; });
function fit(x, text, w, px, max, min) { let p = px; x.font = font(w, p); while (p > min && x.measureText(text).width > max) { p -= 2; x.font = font(w, p); } if (x.measureText(text).width <= max) return text; let t = text; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trim() + '…'; }
export async function drawCard(m, photo) {
  try { if (document.fonts) await Promise.all([document.fonts.load(font(800, 60)), document.fonts.load(font(600, 34))]); } catch (e) { /* the system font is fine */ }
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'), P = 72;
  x.fillStyle = '#08080A'; x.fillRect(0, 0, SIZE, SIZE);
  if (photo) {
    const i = await loadImg(photo), k = Math.max(SIZE / i.naturalWidth, SIZE / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k;
    x.imageSmoothingQuality = 'high'; x.drawImage(i, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
    let g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, 'rgba(8,8,10,.62)'); g.addColorStop(1, 'rgba(8,8,10,0)'); x.fillStyle = g; x.fillRect(0, 0, SIZE, 260);
    g = x.createLinearGradient(0, 520, 0, SIZE); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(.55, 'rgba(8,8,10,.72)'); g.addColorStop(1, 'rgba(8,8,10,.9)'); x.fillStyle = g; x.fillRect(0, 520, SIZE, SIZE - 520);
  }
  x.textBaseline = 'alphabetic'; x.fillStyle = '#EDEEEF'; x.font = font(800, 44); x.fillText('kinnfit', P, 110);
  x.textAlign = 'right'; x.font = font(600, 32); x.fillStyle = photo ? '#EDEEEF' : '#8E9198'; x.fillText(new Date(m.at || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), SIZE - P, 108); x.textAlign = 'left';
  if (m.route) { // the shared copy of the route only
    const bw = SIZE - P * 2, bh = photo ? 250 : 470, by = photo ? 470 : 180, pts = String(L.routePath(m.route, bw, bh, 20) || '').trim().split(/\s+/).map(p => p.split(',').map(Number)).filter(p => p.length === 2 && p.every(isFinite));
    if (pts.length > 1) { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](P + p[0], by + p[1])); x.lineWidth = 12; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#EDEEEF'; x.stroke(); }
  }
  const ty = m.route || photo ? 790 : 560;
  x.fillStyle = '#EDEEEF'; const t = fit(x, m.title, 800, m.route || photo ? 76 : 112, SIZE - P * 2, 48); x.fillText(t, P, ty);
  const n = m.stats.length, cw = (SIZE - P * 2) / Math.max(n, 2), sy = 930;
  x.fillStyle = photo ? 'rgba(237,238,239,.35)' : '#34363B'; x.fillRect(P, 838, SIZE - P * 2, 2);
  m.stats.forEach((s, i) => { x.fillStyle = '#EDEEEF'; const v = fit(x, s[0], 800, 66, cw - 24, 34); x.fillText(v, P + i * cw, sy); x.fillStyle = photo ? '#D6D8DB' : '#8E9198'; x.font = font(600, 30); x.fillText(s[1], P + i * cw, sy + 50); });
  return c;
}
export function jpeg(c) {
  for (const px of [SIZE, 900, 720]) {
    let cv = c; if (px !== SIZE) { cv = document.createElement('canvas'); cv.width = cv.height = px; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, px, px); }
    for (let q = 92; q >= 62; q -= 6) { const d = cv.toDataURL('image/jpeg', q / 100); if (d.length <= MAX_BYTES) return d; }
  }
  throw new Error('too large');
}

// ---------------- the sheet (shown by the run and the workout screens) ----------------
let s = null;
const redraw = () => { if (s && s.host) s.host(); };
// model(showWeight) gives the card; redrawHost draws the screen that shows the sheet.
export function open(model, redrawHost, o = {}) {
  s = { model, host: redrawHost, weight: false, hasWeight: !!o.weight, note: o.note || '', at: o.at || 0, photo: null, img: '', busy: '', err: '', posted: false, clubs: null, to: [], n: 0 };
  paint(); loadClubs();
}
export const isShared = () => !!(s && s.posted);
export function close() { s = null; }
async function paint() {
  const me = s; if (!me) return; const n = ++me.n;
  try { const m = Object.assign(me.model(me.weight), { at: me.at }), d = jpeg(await drawCard(m, me.photo)); if (s !== me || n !== me.n) return; me.img = d; me.err = ''; }
  catch (e) { console.warn('share card', e); if (s !== me || n !== me.n) return; me.err = 'Couldn’t make the picture. Close this and try again.'; }
  redraw();
}
// The communities you are in where you may post a photo (at most 6; one small read each, only when this sheet opens).
async function loadClubs() {
  const me = s, ids = (S().kclubs || []).slice(0, 6); if (!ids.length || !online()) return;
  const rows = await Promise.all(ids.map(async id => {
    try {
      const c = ks.byId[id] || Object.assign(await A().fb.get('clubs/' + id) || {}, { id }); if (c.status !== 'on' || (S().blocked || []).includes(c.by)) return null;
      const mem = await A().fb.get(`clubs/${id}/members/${U().uid}`); if (!mem || KC.staleMember(mem, c)) return null;
      return canSharePhoto(c, mem.role) ? { c, mem } : null;
    } catch (e) { return null; }
  }));
  if (s !== me) return; me.clubs = rows.filter(Boolean); redraw();
}
const v6 = (a, d) => `data-act="v6" data-v6="share:${a}"${K.attrs(d)}`;
const btn = (label, a, o = {}) => `<button type="button" class="k-btn ${o.cls || 'k-btn--primary'}" ${v6(a)}${o.dis ? ' disabled' : ''}>${o.icon ? icon(o.icon, 20) : ''}${esc(label)}</button>`;
export function sheetHTML() {
  if (!s) return '';
  const m = s.model(s.weight), off = !online(), busy = !!s.busy, alt = `Share card: ${m.title}. ${m.stats.map(x => x[1] + ' ' + x[0]).join(', ')}.${m.route ? ' With a map of your route, ends hidden.' : ''}`;
  const pic = s.img ? `<img class="v6-sharepic" src="${s.img}" alt="${esc(alt)}" width="600" height="600">` : s.err ? '' : '<span class="v6-sharepic k-skel" role="status" aria-label="Making your card"></span>';
  const clubs = (s.clubs || []).length ? `<div class="v6-shareto" role="group" aria-labelledby="v6sto"><span class="k-label" id="v6sto">Also post to</span><div class="kc-chips">${s.clubs.map(x => `<button type="button" class="k-chip" ${v6('club', { id: x.c.id })} aria-pressed="${s.to.includes(x.c.id)}"${s.posted || busy ? ' disabled' : ''}>${esc(x.c.name)}</button>`).join('')}</div></div>` : '';
  return K.sheet(m.kind === 'workout' ? 'Share workout' : 'Share activity', `<div class="k-stack v6-share">${pic}
    <div class="v6-pills"><button type="button" class="kf-pill kf-pill--soft kf-press" ${v6(s.photo ? 'nophoto' : 'photo')}${s.posted || busy ? ' disabled' : ''}>${icon(s.photo ? 'trash' : 'camera', 16)}<span>${s.photo ? 'Remove photo' : 'Add a photo'}</span></button>${s.hasWeight ? `<button type="button" class="kf-pill kf-pill--soft kf-press" ${v6('weight')} aria-pressed="${s.weight}"${s.posted || busy ? ' disabled' : ''}>${icon(s.weight ? 'check' : 'plus', 16)}<span>Weight lifted</span></button>` : ''}</div>
    ${s.note ? `<p class="k-help">${esc(s.note)}</p>` : ''}${clubs}
    ${s.err ? K.err(s.err) : ''}
    ${btn(s.posted ? 'Posted' : s.busy === 'post' ? 'Posting…' : s.err && s.img ? 'Try again' : 'Post', 'post', { dis: off || s.posted || busy || !s.img })}
    ${btn('Share picture', 'send', { cls: 'k-btn--ghost', icon: 'share', dis: !s.img || busy })}
    <p class="k-help">${off ? 'Needs internet to post. You can still share the picture.' : `Post is visible to: ${esc(P2.audLabel(P2.defaultAud()))}${s.to.length ? ', and everyone in ' + esc(s.clubs.filter(x => s.to.includes(x.c.id)).map(x => x.c.name).join(', ')) : ''}.`}</p></div>`);
}
async function post() {
  const me = s; if (!me || me.posted || me.busy || !me.img) return;
  if (!online()) { me.err = 'Needs internet to post.'; redraw(); return; }
  const m = me.model(me.weight); me.busy = 'post'; me.err = ''; redraw();
  // A workout can carry any name, so the same word check as every other post applies.
  if (A().hasBadWords(m.title)) { me.busy = ''; me.err = A().BAD_MSG; redraw(); return; }
  const aud = P2.defaultAud(), r = await P2.publishEvent(m.id, P2.photoEvent(m.text, me.img, aud));
  if (!r.ok) { me.busy = ''; me.err = r.msg; if (s === me) redraw(); return; }
  const failed = [];
  for (const x of me.clubs || []) {
    if (!me.to.includes(x.c.id)) continue;
    const pid = A().rid();
    try { if (KC.textProblem(m.text, { links: x.c.links !== false || KC.isMod(x.mem.role), badWords: A().hasBadWords, badMsg: 'words' })) throw new Error('words');
      await A().fb.batch(KC.postOps(x.c.id, pid, { uid: U().uid, mem: x.mem, kind: 'win', text: m.text, photo: me.img }, A().fb)); delete ks.posts[x.c.id]; }
    catch (e) { console.warn('share to community', e); failed.push(x.c.name); }
  }
  me.busy = ''; me.posted = true; if (s === me) redraw();
  P2.afterPost(m.id, aud, false);
  A().announce('Posted.');
  if (failed.length) A().toast(`Posted to your crew, but not to ${failed.join(', ')}. Wait 30 seconds and post there from the community page.`);
}
async function send() {
  const me = s; if (!me || !me.img) return; const name = 'kinnfit-' + me.model(me.weight).kind + '.jpg';
  try {
    const blob = await fetchBlob(me.img), file = new File([blob], name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    A().toast('Picture saved to your downloads.');
  } catch (e) { if (!e || e.name !== 'AbortError') A().toast('Couldn’t share the picture. Try again.'); }
}
// data: addresses can't be fetched under the site's security policy (connect-src), so the bytes are decoded here.
function fetchBlob(d) { const b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }

register('share', async (a, b) => {
  if (!s) return;
  if (a === 'post') return post();
  if (a === 'send') return send();
  if (a === 'photo') { const me = s; A().pickImage(f => A().shrinkImage(f, { hq: true }).then(d => { if (s === me) { me.photo = d; paint(); } }).catch(e => A().toast((e && e.message) || 'Couldn’t read that image.'))); return; }
  if (a === 'nophoto') { s.photo = null; return paint(); }
  if (a === 'weight') { s.weight = !s.weight; redraw(); return paint(); }
  if (a === 'club') { const id = b.dataset.id; s.to = s.to.includes(id) ? s.to.filter(x => x !== id) : s.to.concat([id]); redraw(); }
});
