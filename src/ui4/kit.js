// KinnFit 4.0 P3: small markup helpers shared by the logging screens (food, workouts, runs).
// Every clickable thing is data-act="k3" data-k3="<name>" (plus data-* values); app.js routes those clicks to p3.js.
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {kinni, kinniFor, ownIcon} from './art.js';

export const attrs = d => Object.keys(d || {}).map(k => ` data-${k}="${esc(d[k])}"`).join('');
export const act = (k, d) => `data-act="k3" data-k3="${esc(k)}"${attrs(d)}`;
export const btn = (label, k, o = {}) => `<button type="button" class="k-btn ${o.cls || 'k-btn--primary'}${o.auto ? ' is-auto' : ''}" ${act(k, o.d)}${o.dis ? ' disabled' : ''}${o.label ? ` aria-label="${esc(o.label)}"` : ''}>${o.icon ? icon(o.icon, 20) : ''}${esc(label)}</button>`;
export const small = (label, k, o = {}) => btn(label, k, Object.assign({ cls: 'k-btn--ghost k-btn--small' }, o, { auto: true }));
export const chip = (label, k, on, d, extra) => `<button type="button" class="k-chip" ${act(k, d)} aria-pressed="${!!on}"${extra || ''}>${esc(label)}</button>`;
export const iconBtn = (ic, label, k, d, cls) => `<button type="button" class="k-iconbtn${cls ? ' ' + cls : ''}" ${act(k, d)} aria-label="${esc(label)}">${icon(ic, 24)}</button>`;
export const banner = (kind, ic, html, actions) => `<div class="k-banner${kind ? ' k-banner--' + kind : ''}" role="${kind === 'error' ? 'alert' : 'status'}">${icon(ic || 'info', 20)}<span class="k-banner-main"><span>${html}</span>${actions ? `<span class="k-banner-actions">${actions}</span>` : ''}</span></div>`;
// A full-screen page. `right` is extra header markup (the sync chip), `foot` a sticky action bar.
export function page(title, body, o = {}) {
  return `<div class="k-page k3-page${o.dark ? ' k3-dark' : ''}" role="dialog" aria-modal="true" aria-labelledby="k3t">
    <header class="k-page-head">${o.noBack ? '' : iconBtn(o.backIcon || 'back', o.backLabel || 'Back', o.back || 'back')}<h1 id="k3t" tabindex="-1">${esc(title)}</h1><span class="k3-grow"></span>${o.right || ''}</header>
    <div class="k-page-body k3-body">${body}</div>${o.foot ? `<div class="k3-foot">${o.foot}</div>` : ''}</div>`;
}
export function sheet(title, inner, o = {}) {
  return `<div class="k-scrim" ${act('sheetclose')}></div>
    <div class="k-sheet k3-sheet" role="dialog" aria-modal="true" aria-labelledby="k3st"><div class="k-grabber" aria-hidden="true"></div>
      <div class="k-sheet-head"><h2 id="k3st" tabindex="-1">${esc(title)}</h2>${o.right || iconBtn('close', 'Close', 'sheetclose')}</div>
      ${o.sub ? `<p class="k-help k3-sub">${o.sub}</p>` : ''}${inner}</div>`;
}
export const field = (id, label, o = {}) => `<div class="k-field"><label class="k-label" for="${id}">${esc(label)}</label>
  <input class="k-input" id="${id}" ${o.name ? `name="${o.name}"` : ''} type="${o.type || 'text'}"${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''} value="${esc(o.value == null ? '' : o.value)}" autocomplete="off"${o.err ? ` aria-invalid="true" aria-describedby="${id}-e"` : o.help ? ` aria-describedby="${id}-h"` : ''}${o.min != null ? ` min="${o.min}"` : ''}${o.maxv != null ? ` max="${o.maxv}"` : ''}${o.step ? ` step="${o.step}"` : ''}>
  ${o.help && !o.err ? `<span class="k-help" id="${id}-h">${esc(o.help)}</span>` : ''}${o.err ? `<span class="k-error" id="${id}-e">${icon('alert', 16)}<span>${esc(o.err)}</span></span>` : ''}</div>`;
export const err = (msg, id) => msg ? `<div class="k-error" role="alert"${id ? ` id="${id}"` : ''}>${icon('alert', 16)}<span>${esc(msg)}</span></div>` : '';
export const seg = (items, cur, k, label) => `<div class="k-seg" role="group" aria-label="${esc(label)}">${items.map(i => `<button type="button" ${act(k, { v: i[0] })} aria-pressed="${cur === i[0]}" class="${cur === i[0] ? 'is-on' : ''}">${esc(i[1])}</button>`).join('')}</div>`;
export const tabs = (items, cur, k, label) => `<div class="k-seg" role="tablist" aria-label="${esc(label)}">${items.map(i => `<button type="button" role="tab" ${act(k, { v: i[0] })} aria-selected="${cur === i[0]}">${esc(i[1])}</button>`).join('')}</div>`;
export const bar = (pct, label) => `<div class="k-progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, Math.max(0, pct)))}"><span style="width:${Math.min(100, Math.max(0, pct))}%"></span></div>`;
export const stepper = (label, value, kMinus, kPlus, d, unit) => `<div class="k3-stepper" role="group" aria-label="${esc(label)}"><button type="button" class="k-iconbtn k3-step" ${act(kMinus, d)} aria-label="Less ${esc(label.toLowerCase())}">${icon('minus', 24)}</button><span class="k3-stepval" aria-live="polite"><b>${esc(value)}</b>${unit ? `<small>${esc(unit)}</small>` : ''}</span><button type="button" class="k-iconbtn k3-step" ${act(kPlus, d)} aria-label="More ${esc(label.toLowerCase())}">${icon('plus', 24)}</button></div>`;
export const empty = (ic, title, text, actions) => `<div class="k-empty k3-empty">${kinni(kinniFor(ic), { size: 96, icon: ownIcon(ic) })}<h2>${esc(title)}</h2><p>${esc(text)}</p>${actions || ''}</div>`;
export const sw = (on, k, label, d) => `<button type="button" class="k-switch" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${act(k, d)}><i></i></button>`;
export const swRow = (on, k, title, help, d) => `<div class="k-row k-row--static"><span class="k-row-main">${esc(title)}${help ? `<small>${esc(help)}</small>` : ''}</span>${sw(on, k, title, d)}</div>`;
