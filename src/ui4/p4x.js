// KinnFit 4.0 P4 shared core: state, helpers, markup and the page stack for Crew (p4.js) and Chats (p4m.js).
// Screens draw into #k3layer through core/pages.js (one page plus one sheet). Every control is data-act="kc" data-kc="name".
// The modules never reach into app.js internals; everything arrives through X.A (see P4.init in app.js).
import * as PG from './core/pages.js';
import {popIfTop as popIfCore} from './core/format.js';
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {kinni, kinniFor, ownIcon} from './art.js';
import * as C from './crew.js';
import * as LAP from '../ui6/lap.js';

export const X = { A: null };
export const U = () => X.A.getU(), S = () => X.A.getS(), SO = () => X.A.getSocial(), online = () => X.A.online();
export const nm = uid => uid === U().uid ? X.A.myName() : ((SO().pubs[uid] || {}).name || 'Someone');
export const first = n => String(n || '').split(' ')[0];
export const face = (uid, size, name) => X.A.av(uid, name || nm(uid), size || 42);
export const blocked = () => S().blocked || [];
export const isFriend = uid => SO().friends.includes(uid);
export const ls = { get: k => { try { return X.A.ls.get(k); } catch (e) { return null; } }, set: (k, v) => { try { X.A.ls.set(k, v); } catch (e) { /* storage full */ } }, del: k => { try { X.A.ls.del(k); } catch (e) { /* ignore */ } } };
export const lsJson = (k, d) => { try { const v = JSON.parse(ls.get(k)); return v == null ? d : v; } catch (e) { return d; } };

// ---- state ----
export const st = {
  seg: 'friends', q: '', cf: 'all', cq: '', all: false, // all: Club · Crew shows every friend instead of the short list
  stack: [], sheet: null, f: {},            // f = typed field values, kept across redraws
  ginv: [],                                 // group invites addressed to me (ginvites where to == me)
  invs: null, invErr: '', lk: { state: 'idle' }, landing: null, ch: null,
  undo: {}, blockedNames: {}
};
export const REG = { views: {}, sheets: {}, clicks: {}, submits: {}, inputs: {}, leaves: {} };   // inputs[k](value, event) and leaves[page](entry) are hooks for later areas (P5 Clubs)

// ---- markup helpers ----
export const attrs = d => Object.keys(d || {}).map(k => ` data-${k}="${esc(d[k])}"`).join('');
export const act = (k, d) => `data-act="kc" data-kc="${esc(k)}"${attrs(d)}`;
export const btn = (label, k, o = {}) => `<button type="button" class="k-btn ${o.cls || 'k-btn--primary'}${o.auto ? ' is-auto' : ''}" ${act(k, o.d)}${o.dis ? ' disabled' : ''}>${o.icon ? icon(o.icon, 20) : ''}${esc(label)}</button>`;
export const ghost = (label, k, o = {}) => btn(label, k, Object.assign({ cls: 'k-btn--ghost' }, o));
export const small = (label, k, o = {}) => btn(label, k, Object.assign({ cls: 'k-btn--ghost k-btn--small', auto: true }, o));
export const ibtn = (ic, label, k, d) => `<button type="button" class="k-iconbtn" ${act(k, d)} aria-label="${esc(label)}">${icon(ic, 24)}</button>`;
export const chip = (label, k, on, d) => `<button type="button" class="k-chip" ${act(k, d)} aria-pressed="${!!on}">${esc(label)}</button>`;
export const err = (m, id) => m ? `<div class="k-error" role="alert"${id ? ` id="${id}"` : ''}>${icon('alert', 16)}<span>${esc(m)}</span></div>` : (id ? `<div class="k-error" role="alert" id="${id}" hidden></div>` : '');
export const banner = (kind, ic, html, actions) => `<div class="k-banner${kind ? ' k-banner--' + kind : ''}" role="${kind === 'error' ? 'alert' : 'status'}">${icon(ic || 'info', 20)}<span class="k-banner-main"><span>${html}</span>${actions ? `<span class="k-banner-actions">${actions}</span>` : ''}</span></div>`;
export const empty = (ic, title, text, actions) => `<div class="k-empty k3-empty">${kinni(kinniFor(ic), { size: 96, icon: ownIcon(ic) })}<h2>${esc(title)}</h2><p>${esc(text)}</p>${actions || ''}</div>`;
export const field = (id, label, o = {}) => `<div class="k-field"><label class="k-label" for="${id}">${esc(label)}</label>
  <input class="k-input" id="${id}" type="${o.type || 'text'}"${o.max ? ` maxlength="${o.max}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''} value="${esc(o.value == null ? '' : o.value)}" data-kcin="${o.k || id}" autocomplete="off"${o.min ? ` min="${o.min}"` : ''}${o.maxv ? ` max="${o.maxv}"` : ''}${o.err ? ` aria-invalid="true" aria-describedby="${id}-e"` : o.help ? ` aria-describedby="${id}-h"` : ''}>
  ${o.help && !o.err ? `<span class="k-help" id="${id}-h">${esc(o.help)}</span>` : ''}${o.err ? `<span class="k-error" id="${id}-e" role="alert">${icon('alert', 16)}<span>${esc(o.err)}</span></span>` : ''}</div>`;
export const sw = (on, k, label, d) => `<button type="button" class="k-switch" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${act(k, d)}><i></i></button>`;
export const swRow = (on, k, title, help, d) => `<div class="k-row k-row--static"><span class="k-row-main">${esc(title)}${help ? `<small>${esc(help)}</small>` : ''}</span>${sw(on, k, title, d)}</div>`;
export const navRow = (ic, label, sub, k, d, val) => `<button type="button" class="k-row is-link" ${act(k, d)}>${ic ? icon(ic, 22) : ''}<span class="k-row-main">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${val ? `<span class="k-row-val">${esc(val)}</span>` : ''}<span class="k-row-end">${icon('chevron', 20)}</span></button>`;
export const check = (id, label, on, k) => `<label class="k-check-item"><input type="checkbox" id="${id}" data-kcin="${k}"${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
export function page(title, body, o = {}) {
  return `<div class="k-page k3-page" role="dialog" aria-modal="true" aria-labelledby="kct">
    <header class="k-page-head">${o.noBack ? '' : ibtn(o.backIcon || 'back', o.backLabel || 'Back', 'back')}<h1 id="kct" tabindex="-1">${esc(title)}</h1><span class="k3-grow"></span>${o.right || ''}</header>
    <div class="k-page-body k3-body${o.cls ? ' ' + o.cls : ''}">${body}</div></div>`;
}
export function sheet(title, inner, sub, right) {
  return `<div class="k-scrim" ${act('sheetclose')}></div>
    <div class="k-sheet k3-sheet" role="dialog" aria-modal="true" aria-labelledby="kcst"><div class="k-grabber" aria-hidden="true"></div>
      <div class="k-sheet-head"><h2 id="kcst" tabindex="-1">${esc(title)}</h2>${right || ibtn('close', 'Close', 'sheetclose')}</div>${sub ? `<p class="k-help k3-sub">${esc(sub)}</p>` : ''}${inner}</div>`;
}
export const offlineNote = () => online() ? '' : banner('warn', 'wifi-off', 'Needs internet. You can read, but changes wait until you are back online.');

// ---- the page stack ----
export const top = () => st.stack[st.stack.length - 1] || null;
export function draw() {
  const t = top();
  if (!t) { if (PG.isOpen()) PG.close(); return; }
  if (t.p === 'repbase' && !st.sheet) { pop(); return; } // v5.9.0: a sheet closed with st.sheet = null left this empty page up, and the tab behind stopped taking taps
  const v = REG.views[t.p]; if (!v) return;
  const ta = document.getElementById('kcin'), keep = ta ? ta.value : null;
  if (ta && st.ch) st.ch.draft = keep;
  PG.show(v(t), st.sheet ? (REG.sheets[st.sheet.t] || (() => ''))(st.sheet) : null, { esc: onEsc });
  const n = document.getElementById('kcin'); if (n && st.ch && st.ch.draft) n.value = st.ch.draft;
  LAP.growBanner(document.querySelector('.k-page .kf-chero.has-cover')); // The Lap: the banner you tapped grows into this page
  if (v.after) v.after(t);
}
export function push(p) { if (st.ch && p.p !== 'chat' && top() && top().p === 'chat') { /* chat stays below */ } st.sheet = null; st.stack.push(p); draw(); }
export function replace(p) { st.stack[st.stack.length - 1] = p; st.sheet = null; draw(); }
export function pop() {
  st.sheet = null; const t = st.stack.pop();
  if (t && t.p === 'chat' && REG.leaveChat) REG.leaveChat();
  if (t && REG.leaves[t.p]) REG.leaves[t.p](t);
  while (top() && top().p === 'repbase') st.stack.pop(); // never land back on the empty page that sat under a closed sheet
  draw(); if (!st.stack.length) A_render();
}
// D-39: pop() only when `page` (and `id`) is still on top. Use it after an await, where Back may already have closed the page.
export const popIf = (page, id) => popIfCore(top, pop, page, id);
// v4.2.4: take every page that matches off the stack, then draw once. pop() draws after each page, and a page that sat
// under a closed form (the event steps) could then be drawn with its form already gone, which froze the screen.
export function popWhile(pred) {
  st.sheet = null; let n = 0;
  while (top() && pred(top())) { const t = st.stack.pop(); n++; if (t.p === "chat" && REG.leaveChat) REG.leaveChat(); if (REG.leaves[t.p]) REG.leaves[t.p](t); }
  while (top() && top().p === "repbase") st.stack.pop();
  draw(); if (!st.stack.length) A_render(); return n;
}
export const A_render = () => { try { X.A.render(); } catch (e) { /* not ready */ } };
export function closeAll() { st.sheet = null; while (st.stack.length) { const t = st.stack.pop(); if (t.p === 'chat' && REG.leaveChat) REG.leaveChat(); if (REG.leaves[t.p]) REG.leaves[t.p](t); } PG.close(); }
// A sheet opened from the Crew tab itself (no page on screen, e.g. the ⋯ on a friend request) needs the see-through "repbase" page
// under it, or draw() has nothing to show it on. Closing the sheet takes that page away again (closeSheet).
export function openSheet(s) { if (!st.stack.length) st.stack.push({ p: 'repbase' }); st.sheet = s; draw(); }
export function closeSheet() { st.sheet = null; const t = top(); if (t && t.p === 'repbase') { pop(); return; } draw(); }
export function onEsc() { if (st.sheet) { closeSheet(); return true; } if (st.stack.length) { pop(); return true; } return false; }
export const isOpen = () => st.stack.length > 0;

// ---- small data helpers ----
export function sentLog() { return lsJson('kinn-reqs-' + U().uid, []).filter(x => typeof x === 'number'); }
export function noteSent() { const l = sentLog().filter(x => Date.now() - x < 864e5 * 2); l.push(Date.now()); ls.set('kinn-reqs-' + U().uid, JSON.stringify(l)); }
export const chatMuted = id => (S().chatMute || []).includes(id);
export function copyText(t) { return navigator.clipboard ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false); }
export function download(name, text, type) {
  try { const b = new Blob([text], { type: type || 'text/plain' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true; } catch (e) { return false; }
}
// The report sheet itself lives in ui4/p7.js (reasons, urgent panel, sending, reference). A report opened with no page on screen (a story, a feed post,
// a comment) gets an empty see-through "repbase" page under the sheet, and closing the sheet takes the page away again.
REG.views.repbase = () => '<div class="k-page k7-repbase" aria-hidden="true"></div>';
export function openReport(o) { st.f.rnote = ''; openSheet(Object.assign({ t: 'report' }, o)); }
