// v4.2.7: height in feet and inches as well as centimetres (not everyone knows their height in cm).
// Height is still saved in cm. The cm box stays in the form (hidden while feet and inches are shown) and is kept in step,
// so the setup and Edit profile code that reads it does not change. The choice of unit is remembered on this phone.
import {esc} from './format.js';

const KEY = 'kinn-hunit';
export const ftInToCm = (ft, inch) => {
  const fs = String(ft == null ? '' : ft).trim(), is = String(inch == null ? '' : inch).trim(), f = parseFloat(fs), i = parseFloat(is);
  // Inches must be 0 to 11 and nothing negative: 5 ft 14 in is a typo, not 6 ft 2 in, so it is left empty and the form asks again.
  if ((fs && !(f >= 0)) || (is && !(i >= 0 && i < 12))) return '';
  if (!fs && !is) return '';
  const total = (fs ? f : 0) * 12 + (is ? i : 0);
  return total > 0 ? Math.round(total * 2.54) : '';
};
export const cmToFtIn = cm => {
  const c = parseFloat(cm); if (!(c > 0)) return {ft: '', in: ''};
  let ft = Math.floor(c / 30.48), inch = Math.round((c - ft * 30.48) / 2.54);
  if (inch === 12) { ft++; inch = 0; }
  return {ft, in: inch};
};
const unitNow = ls => { try { return (ls && ls.getItem(KEY)) === 'cm' ? 'cm' : 'ft'; } catch (e) { return 'ft'; } };

// o: {id, value (cm), k4in?, error?: html, inputCls, labelCls, ls?: localStorage}
export function heightField(o) {
  const unit = unitNow(o.ls === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : o.ls);
  const id = o.id, fi = cmToFtIn(o.value), ic = o.inputCls || 'k-input', lc = o.labelCls || 'k-label', eid = id + '-e';
  const segBtn = (u, label) => `<button type="button" data-hunit="${u}" data-for="${id}" aria-pressed="${unit === u}" class="${unit === u ? 'is-on' : ''}">${label}</button>`;
  const ft = unit === 'ft';
  return `<div class="k-field k-hfield" data-hwrap="${id}"><div class="k-hhead"><span class="${lc}" id="${id}-l">Height</span><div class="k-seg k-hseg" role="group" aria-label="Height unit">${segBtn('ft', 'ft, in')}${segBtn('cm', 'cm')}</div></div>
    <div class="k-hcm"${ft ? ' hidden' : ''}><label class="k-sr" for="${id}">Height in centimetres</label><input class="${ic}" id="${id}" name="${esc(id)}" inputmode="numeric" maxlength="3" value="${esc(o.value == null ? '' : o.value)}" placeholder="cm"${o.k4in ? ` data-k4in="${esc(o.k4in)}"` : ''}${o.error && !ft ? ` aria-invalid="true" aria-describedby="${eid}"` : ''}></div>
    <div class="k-hft"${ft ? '' : ' hidden'}><label class="k-hpart"><input class="${ic}" id="${id}-ft" data-hft="${id}" inputmode="numeric" maxlength="1" value="${esc(fi.ft)}" aria-label="Height, feet"${o.error && ft ? ` aria-invalid="true" aria-describedby="${eid}"` : ''}><span aria-hidden="true">ft</span></label><label class="k-hpart"><input class="${ic}" id="${id}-in" data-hft="${id}" inputmode="numeric" maxlength="2" value="${esc(fi.in)}" aria-label="Height, inches"><span aria-hidden="true">in</span></label></div>
    ${o.error != null ? `<span class="k-error" id="${eid}" role="alert"${o.error ? '' : ' hidden'}>${o.error || ''}</span>` : ''}</div>`;
}

// Typing feet or inches fills the cm box (and tells the form it changed); the switch shows one or the other.
export function wireHeight(doc, ls) {
  doc.addEventListener('input', e => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.hft) return;
    const id = t.dataset.hft, cm = doc.getElementById(id), f = doc.getElementById(id + '-ft'), i = doc.getElementById(id + '-in');
    if (!cm || !f || !i) return;
    cm.value = String(ftInToCm(f.value, i.value));
    f.removeAttribute('aria-invalid'); i.removeAttribute('aria-invalid');
    cm.dispatchEvent(new Event('input', {bubbles: true}));
  });
  doc.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-hunit]'); if (!b) return;
    const u = b.dataset.hunit, id = b.dataset.for, w = doc.querySelector('[data-hwrap="' + id + '"]'); if (!w) return;
    try { if (ls) ls.setItem(KEY, u); } catch (er) { /* private mode */ }
    const cm = doc.getElementById(id), f = doc.getElementById(id + '-ft'), i = doc.getElementById(id + '-in');
    if (u === 'ft' && cm && f && i) { const v = cmToFtIn(cm.value); f.value = v.ft; i.value = v.in; }
    w.querySelector('.k-hcm').hidden = u !== 'cm'; w.querySelector('.k-hft').hidden = u !== 'ft';
    w.querySelectorAll('[data-hunit]').forEach(x => { const on = x.dataset.hunit === u; x.setAttribute('aria-pressed', String(on)); x.classList.toggle('is-on', on); });
    const first = u === 'cm' ? cm : f; if (first) { try { first.focus({preventScroll: true}); } catch (er) { first.focus(); } }
  });
}
