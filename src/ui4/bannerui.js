// v5.7.0 (owner): the "Make a banner" page. Every Add cover / Change cover opens it: pick one of the 24 backgrounds and a sport
// icon, the name (and a location, only if you add one) is written on it, or choose your own photo instead. The banner itself is drawn in banner.js.
import {esc} from './core/format.js';
import {REG, act, btn, ghost, small, page, push, pop, draw, top} from './p4x.js';
import * as B from './banner.js';
import * as CV from './cover.js';

const bs = { o: null, pal: '', icon: '', prev: '', busy: false, err: '', seq: 0, done: null, A: null, area: '' };
export const cleanArea = v => String(v || '').replace(/\s+/g, ' ').trim().replace(/^near /i, '').slice(0, 40);
// o = {name, suggest, kind, tagline}; suggest = an area offered as one tap, never written by itself (v5.8.0, owner); A = the app's helpers (pickImage, shrinkImage, toast); done(dataUrl) gets the cover.
export function openBanner(A, o, done) {
  const d = B.defaults(o.name, o.kind);
  Object.assign(bs, { o, A, done, pal: d.pal, icon: d.icon, prev: '', err: '', area: '' });
  push({ p: 'kbanner' }); redo();
}
async function redo() {
  const n = ++bs.seq; bs.busy = true; bs.err = ''; draw();
  try { const d = await B.render({ name: bs.o.name || 'Your community', area: cleanArea(bs.area), pal: bs.pal, icon: bs.icon, tagline: bs.o.tagline }, CV.COVER_MAX); if (n === bs.seq) bs.prev = d; }
  catch (e) { if (n === bs.seq) bs.err = (e && e.message) || 'Couldn’t draw the banner.'; }
  if (n === bs.seq) { bs.busy = false; draw(); }
}
const svgSrc = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(B.iconSVG(id, '#111', 48));
REG.views.kbanner = () => {
  if (!bs.o) return page('Make a banner', '');
  const prev = bs.prev ? `<img class="kb-prev" src="${bs.prev}" alt="Banner preview: ${esc(bs.o.name || '')}">` : '<div class="kb-prev kb-prev--wait" aria-hidden="true"></div>';
  const sug = cleanArea(bs.o.suggest);
  const pals = B.PALETTES.map(([id, name, c0, c1]) => `<button type="button" class="kb-pal kf-press" ${act('kbpal', { v: id })} aria-pressed="${bs.pal === id}" aria-label="${esc(name)}" style="background:linear-gradient(135deg,${c0},${c1})"></button>`).join('');
  const icons = B.ICONS.map(([id, name]) => `<button type="button" class="kb-ic kf-press" ${act('kbicon', { v: id })} aria-pressed="${bs.icon === id}" aria-label="${esc(name)}"><img src="${svgSrc(id)}" alt=""></button>`).join('');
  return page('Make a banner', `<div class="kb-wrap">${prev}<p class="k-help" role="status">${bs.err ? esc(bs.err) : bs.busy ? 'Drawing…' : bs.area ? 'Your name and location are written on it.' : 'Your name is written on it.'}</p></div>
    <div class="k-field"><label class="k-label" for="kb_area">Location on the banner (optional)</label><input class="k-input" id="kb_area" maxlength="40" value="${esc(bs.area)}" data-kcin="kb_area" placeholder="Anywhere you like, or leave it empty" autocomplete="off">${sug && sug !== bs.area ? `<div class="k4-actions">${small('Use ' + sug, 'kbarea', { icon: 'map-pin' })}</div>` : ''}</div>
    <h3 class="k-group-title" id="kbpalh">Background</h3><div class="kb-pals" role="group" aria-labelledby="kbpalh">${pals}</div>
    <h3 class="k-group-title" id="kbich">Sport icon</h3><div class="kb-icons" role="group" aria-labelledby="kbich">${icons}</div>
    <div class="k4-stack">${btn('Use this banner', 'kbuse', { dis: bs.busy || !bs.prev })}${ghost('Choose a photo instead', 'kbphoto', { icon: 'image' })}</div>`);
};
let areaT = null;
REG.inputs.kb_area = v => { bs.area = v; clearTimeout(areaT); areaT = setTimeout(() => { if (top() && top().p === 'kbanner') redo(); }, 400); };
REG.clicks.kbarea = () => { bs.area = cleanArea(bs.o && bs.o.suggest); redo(); };
REG.clicks.kbpal = b => { bs.pal = b.dataset.v; redo(); };
REG.clicks.kbicon = b => { bs.icon = b.dataset.v; redo(); };
REG.clicks.kbuse = async () => { if (!bs.prev || bs.busy) return; if (bs.area && bs.A && bs.A.hasBadWords && bs.A.hasBadWords(bs.area)) { bs.err = bs.A.BAD_MSG || 'Pick different words for the location.'; draw(); return; } clearTimeout(areaT); await redo(); if (!bs.prev || bs.err) return; const d = bs.prev, done = bs.done; bs.done = null; if (top() && top().p === 'kbanner') pop(); if (done) done(d); };
REG.clicks.kbphoto = () => { const A = bs.A, done = bs.done; bs.done = null; if (top() && top().p === 'kbanner') pop(); CV.pickCover(A, done); };
