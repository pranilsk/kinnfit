// v5.7.0 (owner): the "Make a banner" page. Every Add cover / Change cover opens it: pick one of the 24 backgrounds and a sport
// icon, the name and area are written on it, or choose your own photo instead. The banner itself is drawn in banner.js.
import {esc} from './core/format.js';
import {REG, act, btn, ghost, page, push, pop, draw, top} from './p4x.js';
import * as B from './banner.js';
import * as CV from './cover.js';

const bs = { o: null, pal: '', icon: '', prev: '', busy: false, err: '', seq: 0, done: null, A: null };
// o = {name, area, kind, tagline}; A = the app's helpers (pickImage, shrinkImage, toast); done(dataUrl) gets the cover.
export function openBanner(A, o, done) {
  const d = B.defaults(o.name, o.kind);
  Object.assign(bs, { o, A, done, pal: d.pal, icon: d.icon, prev: '', err: '' });
  push({ p: 'kbanner' }); redo();
}
async function redo() {
  const n = ++bs.seq; bs.busy = true; bs.err = ''; draw();
  try { const d = await B.render({ name: bs.o.name || 'Your community', area: bs.o.area, pal: bs.pal, icon: bs.icon, tagline: bs.o.tagline }, CV.COVER_MAX); if (n === bs.seq) bs.prev = d; }
  catch (e) { if (n === bs.seq) bs.err = (e && e.message) || 'Couldn’t draw the banner.'; }
  if (n === bs.seq) { bs.busy = false; draw(); }
}
const svgSrc = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(B.iconSVG(id, '#111', 48));
REG.views.kbanner = () => {
  if (!bs.o) return page('Make a banner', '');
  const prev = bs.prev ? `<img class="kb-prev" src="${bs.prev}" alt="Banner preview: ${esc(bs.o.name || '')}">` : '<div class="kb-prev kb-prev--wait" aria-hidden="true"></div>';
  const pals = B.PALETTES.map(([id, name, c0, c1]) => `<button type="button" class="kb-pal kf-press" ${act('kbpal', { v: id })} aria-pressed="${bs.pal === id}" aria-label="${esc(name)}" style="background:linear-gradient(135deg,${c0},${c1})"></button>`).join('');
  const icons = B.ICONS.map(([id, name]) => `<button type="button" class="kb-ic kf-press" ${act('kbicon', { v: id })} aria-pressed="${bs.icon === id}" aria-label="${esc(name)}"><img src="${svgSrc(id)}" alt=""></button>`).join('');
  return page('Make a banner', `<div class="kb-wrap">${prev}<p class="k-help" role="status">${bs.err ? esc(bs.err) : bs.busy ? 'Drawing…' : 'Your name and area are written on it.'}</p></div>
    <h3 class="k-group-title" id="kbpalh">Background</h3><div class="kb-pals" role="group" aria-labelledby="kbpalh">${pals}</div>
    <h3 class="k-group-title" id="kbich">Sport icon</h3><div class="kb-icons" role="group" aria-labelledby="kbich">${icons}</div>
    <div class="k4-stack">${btn('Use this banner', 'kbuse', { dis: bs.busy || !bs.prev })}${ghost('Choose a photo instead', 'kbphoto', { icon: 'image' })}</div>`);
};
REG.clicks.kbpal = b => { bs.pal = b.dataset.v; redo(); };
REG.clicks.kbicon = b => { bs.icon = b.dataset.v; redo(); };
REG.clicks.kbuse = () => { if (!bs.prev || bs.busy) return; const d = bs.prev, done = bs.done; bs.done = null; if (top() && top().p === 'kbanner') pop(); if (done) done(d); };
REG.clicks.kbphoto = () => { const A = bs.A, done = bs.done; bs.done = null; if (top() && top().p === 'kbanner') pop(); CV.pickCover(A, done); };
