// v5.0.2 (owner): communities and events can have a cover photo, a wide banner (2:1) at the top of the page and on the card.
// Saved on the public document as a small JPEG data URL (at most COVER_MAX characters; the rules check the same limit).
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {pic} from './core/photo.js';
import {autoHTML} from './banner.js';

export const COVER_RATIO = 2, COVER_PX = 1080, COVER_MAX = 90000;
export const isCover = v => typeof v === 'string' && v.slice(0, 11) === 'data:image/' && v.length <= COVER_MAX;
// The picker on a create form: a wide preview with Change / Remove, or one "Add a cover photo" button.
export function coverFieldHTML(cur, pickAct, removeAct) {
  if (isCover(cur)) return `<div class="k-field kf-coverfield"><span class="k-label">Cover photo</span><img class="kf-coverprev" src="${pic(cur)}" alt="Cover photo preview">
    <div class="k4-actions"><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${pickAct}>${icon('image', 18)}Change</button><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${removeAct}>${icon('close', 18)}Remove</button></div></div>`;
  return `<div class="k-field kf-coverfield"><span class="k-label">Cover photo (optional)</span><button type="button" class="kf-coveradd kf-press" ${pickAct}>${icon('image', 24)}<span>Add a cover</span><small>Make a banner in one tap, or choose a photo.</small></button></div>`;
}
// The band at the top of a community or event page: the cover, or the kind's icon. The owner gets small glass buttons.
export function heroHTML(cover, iconName, ownAct, alt, removeAct, auto) {
  const btn = ownAct ? `<div class="kf-coverbtns"><button type="button" class="kf-coveredit kf-press" ${ownAct}>${icon('camera', 16)}${isCover(cover) ? 'Change cover' : 'Add cover'}</button>${isCover(cover) && removeAct ? `<button type="button" class="kf-coveredit kf-press" ${removeAct} aria-label="Remove cover">${icon('close', 16)}</button>` : ''}</div>` : '';
  return isCover(cover)
    ? `<div class="kf-chero has-cover"><img class="kf-cheroimg" src="${pic(cover)}" alt="${esc(alt || 'Cover photo')}">${btn}</div>`
    : `<div class="kf-chero has-cover">${autoHTML(auto ? auto.name : '', auto ? auto.kind : '', 'kf-cheroimg')}${btn}</div>`;
}
// On a list card: the cover as a wide strip, or '' when there is none.
export const cardCoverHTML = (cover, cls) => isCover(cover) ? `<span class="${cls || 'kf-cardcover'}" aria-hidden="true"><img src="${pic(cover)}" alt="" loading="lazy" decoding="async"></span>` : '';
export const coverSrc = cover => isCover(cover) ? pic(cover) : '';
// The cover, or the community's own colours when it has none.
export const bannerHTML = (cover, name, kind, cls) => cardCoverHTML(cover, cls) || autoHTML(name, kind, cls);
// Pick a picture and make the cover from it (the middle is kept, 2:1). A = the app's helpers (pickImage, shrinkImage, toast).
export function pickCover(A, done) {
  A.pickImage(f => A.shrinkImage(f, {hq: true, ratio: COVER_RATIO, max: COVER_PX, maxBytes: COVER_MAX}).then(done).catch(e => A.toast((e && e.message) || 'Couldn’t add that photo.')));
}
