// KinnFit v2 "Ocean" components (docs/ui-spec/02-components.md). Each function returns an HTML string, like the rest of ui4.
// Text values are always escaped. `act` is a ready-made attribute string from the caller (for example kit.act('save') or
// `data-act="tab" data-tab="kin"`): it is code, never user text, and it goes on the element that should be tapped.
// `html` / `*HTML` options take markup the caller has already built and escaped (other components, icons).
// Styles live in style.css under "Reskin B: kf components". Motion classes (.kf-press, .kf-enter) come from section B5.
import { esc } from './core/format.js';
import {pic} from './core/photo.js';
import { icon } from './icons.js';
import { i3d, kinni } from './art.js';

const A = a => (a ? ' ' + a : '');
const cls = (...c) => c.filter(Boolean).join(' ');
const pick = (v, list, d) => (list.includes(v) ? v : d);
let uidN = 0;
const nextId = p => `${p}-${++uidN}`;

// ---------------- A · Actions ----------------

// 1. Button. style: primary | tinted | gray | surface | inverse | danger. size: large (52) | medium (42) | small (36).
// state: default | disabled | loading. icon: line icon name (18 px). href makes it a link.
export function kfBtn(o = {}) {
  const style = pick(o.style, ['primary', 'tinted', 'gray', 'surface', 'inverse', 'danger'], 'primary');
  const size = pick(o.size, ['large', 'medium', 'small'], 'large');
  const loading = o.state === 'loading', disabled = o.state === 'disabled' || loading;
  const inner = `${o.icon ? icon(o.icon, 18) : ''}<span class="kf-btn-label">${esc(o.label)}</span>${loading ? '<span class="kf-spin" aria-hidden="true"></span>' : ''}`;
  const c = cls('kf-btn', 'kf-btn--' + style, 'kf-btn--' + size, o.full === false ? '' : size === 'large' && 'is-full', loading && 'is-loading', 'kf-press', o.className);
  const aria = `${o.ariaLabel ? ` aria-label="${esc(o.ariaLabel)}"` : ''}${loading ? ' aria-busy="true"' : ''}`;
  if (o.href && !disabled) return `<a class="${c}" href="${esc(o.href)}"${aria}${A(o.act)}>${inner}</a>`;
  return `<button type="${o.type === 'submit' ? 'submit' : 'button'}" class="${c}"${aria}${disabled ? ' disabled aria-disabled="true"' : ''}${A(o.act)}>${inner}</button>`;
}

// 2. Pill: 36 px compact action inside cards and rows. Same styles as Button (default surface).
export function kfPill(o = {}) {
  const style = pick(o.style, ['primary', 'tinted', 'gray', 'surface', 'inverse', 'danger'], 'surface');
  const disabled = o.state === 'disabled';
  return `<button type="button" class="${cls('kf-pill', 'kf-btn--' + style, 'kf-press', o.className)}"${o.ariaLabel ? ` aria-label="${esc(o.ariaLabel)}"` : ''}${disabled ? ' disabled aria-disabled="true"' : ''}${A(o.act)}>${o.icon ? icon(o.icon, 16) : ''}<span>${esc(o.label)}</span></button>`;
}

// 3. Icon button: 44 px circle, line icon, always labelled. onPhoto: dark see-through over photos. badge: count.
export function kfIconBtn(o = {}) {
  return `<button type="button" class="${cls('kf-iconbtn', o.onPhoto && 'is-onphoto', 'kf-press', o.className)}" aria-label="${esc(o.label)}"${A(o.act)}>${icon(o.icon, 24)}${o.badge ? kfBadge(o.badge) : ''}</button>`;
}

// 4. Chip: 38 px filter / option. selected = inverse fill. icon: line icon name, art: 3D icon name.
export function kfChip(o = {}) {
  const lead = o.art ? i3d(o.art, 18) : o.icon ? icon(o.icon, 18) : '';
  return `<button type="button" class="${cls('kf-chip', 'kf-press', o.className)}" aria-pressed="${!!o.selected}"${o.disabled ? ' disabled aria-disabled="true"' : ''}${A(o.act)}>${lead}<span>${esc(o.label)}</span></button>`;
}
// A horizontally scrolling row of chips (never wraps).
export const kfChipRow = (chipsHTML, label) => `<div class="kf-chiprow" role="group"${label ? ` aria-label="${esc(label)}"` : ''}>${chipsHTML}</div>`;

// ---------------- B · Inputs ----------------

// 5. Field: visible label, 50 px box (large 56 for numbers), optional unit or icon, hint / error / success line.
export function kfField(o = {}) {
  const id = o.id || nextId('kff');
  const large = o.size === 'large';
  const msg = o.error ? ['err', o.error] : o.success ? ['ok', o.success] : o.hint ? ['hint', o.hint] : null;
  const desc = msg ? ` aria-describedby="${id}-m"` : '';
  const attrs = `${o.name ? ` name="${esc(o.name)}"` : ''}${o.inputmode ? ` inputmode="${esc(o.inputmode)}"` : ''}${o.max ? ` maxlength="${+o.max}"` : ''}${o.placeholder ? ` placeholder="${esc(o.placeholder)}"` : ''}${o.autocomplete ? ` autocomplete="${esc(o.autocomplete)}"` : ''}${o.required ? ' required' : ''}`;
  const trail = o.unit ? `<span class="kf-field-unit" aria-hidden="true">${esc(o.unit)}</span>` : o.icon ? `<span class="kf-field-icon" aria-hidden="true">${icon(o.icon, 20)}</span>` : '';
  const label = o.unit ? `${esc(o.label)}<span class="sr"> (${esc(o.unit)})</span>` : esc(o.label);
  return `<div class="${cls('kf-field', large && 'is-large', o.onCard && 'is-oncard', o.error && 'is-error')}">
  <label class="kf-field-label" for="${id}">${label}</label>
  <div class="kf-field-box"><input class="kf-field-input" id="${id}" type="${esc(o.type || 'text')}" value="${esc(o.value == null ? '' : o.value)}"${attrs}${desc}${o.error ? ' aria-invalid="true"' : ''}${A(o.act)}>${trail}</div>
  ${msg ? `<span class="kf-field-msg is-${msg[0]}" id="${id}-m"${msg[0] === 'err' ? ' role="alert"' : ''}>${esc(msg[1])}</span>` : ''}</div>`;
}

// 6. Search field: pill, filters as you type, no Search button.
export function kfSearch(o = {}) {
  const id = o.id || nextId('kfs');
  return `<div class="kf-search">${icon('search', 20)}<input class="kf-search-input" id="${id}" type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(o.placeholder || 'Search')}" aria-label="${esc(o.label || o.placeholder || 'Search')}" value="${esc(o.value || '')}"${A(o.act)}></div>`;
}

// 7. Toggle: 51 x 31 switch, changes apply at once. label says what ON means.
export const kfToggle = (o = {}) => `<button type="button" class="kf-toggle" role="switch" aria-checked="${!!o.on}" aria-label="${esc(o.label)}"${o.disabled ? ' disabled' : ''}${A(o.act)}><i></i></button>`;

// 8. Segmented control: 2-3 options, role=tablist. options: [[value, label]]. act(value) returns the attribute string.
export function kfSeg(o = {}) {
  const opts = o.options || [];
  return `<div class="kf-seg" role="tablist"${o.label ? ` aria-label="${esc(o.label)}"` : ''} style="--n:${opts.length}">${opts.map(([v, l]) => {
    const on = v === o.selected;
    return `<button type="button" role="tab" class="kf-seg-btn" aria-selected="${on}" tabindex="${on ? 0 : -1}"${A(o.act ? o.act(v) : '')}>${esc(l)}</button>`;
  }).join('')}</div>`;
}

// 9. Composer: chat (camera in 1:1 chats + input + send) or comment (avatar + input + Post). Send turns accent once there is text (CSS only).
export function kfComposer(o = {}) {
  const id = o.id || nextId('kfc');
  const chat = o.type !== 'comment';
  const lead = chat ? (o.camera ? kfIconBtn({ icon: 'camera', label: 'Send a photo', act: o.cameraAct, className: 'kf-composer-cam' }) : '') : (o.avatarHTML || '');
  const send = chat
    ? `<button type="submit" class="kf-composer-send kf-press" aria-label="Send">${icon('send', 22)}</button>`
    : `<button type="submit" class="kf-composer-post">Post</button>`;
  return `<form class="${cls('kf-composer', chat ? 'is-chat' : 'is-comment')}"${A(o.act)}>${lead}<label class="sr" for="${id}">${esc(o.label || o.placeholder || 'Message')}</label><textarea class="kf-composer-input" id="${id}" rows="1" maxlength="${+o.max || 1000}" placeholder="${esc(o.placeholder || (chat ? 'Message' : 'Add a comment'))}"></textarea>${send}</form>`;
}

// ---------------- C · Navigation & structure ----------------

// 10. Nav bar. type: title | back-only | large | group-chat | person-chat. back: back | close.
// actionHTML: one trailing control (icon button, text button or ••• menu).
export function kfNav(o = {}) {
  const type = pick(o.type, ['title', 'back-only', 'large', 'group-chat', 'person-chat'], 'title');
  const backIc = o.back === 'close' ? 'close' : 'back';
  const lead = o.noBack ? '<span class="kf-nav-gap"></span>' : kfIconBtn({ icon: backIc, label: o.backLabel || (backIc === 'close' ? 'Close' : 'Back'), act: o.backAct, className: 'kf-nav-back' });
  const trail = `<span class="kf-nav-trail">${o.actionHTML || ''}</span>`;
  const hid = o.titleId || 'kf-nav-title';
  let mid = '';
  if (type === 'title' || type === 'large') mid = type === 'title' ? `<h1 class="kf-nav-title t-headline" id="${hid}" tabindex="-1">${esc(o.title)}</h1>` : '';
  if (type === 'group-chat' || type === 'person-chat') {
    const lead2 = type === 'group-chat' ? `<span class="kf-tile kf-tile--${pick(o.tone, TONES, 'lavender')}">${i3d(o.art || 'chat', 24)}</span>` : (o.avatarHTML || '');
    mid = `<button type="button" class="kf-nav-who kf-press"${A(o.whoAct)}>${lead2}<span><span class="kf-nav-name" id="${hid}">${esc(o.title)}</span>${o.subtitle ? `<span class="kf-nav-sub">${esc(o.subtitle)}</span>` : ''}</span></button>`;
  }
  const large = type === 'large' ? `<h1 class="kf-nav-large t-large" id="${hid}" tabindex="-1">${esc(o.title)}</h1>` : '';
  return `<header class="${cls('kf-nav', 'kf-nav--' + type)}"><div class="kf-nav-row">${lead}${mid}${trail}</div>${large}</header>`;
}

// 11. Tab bar: floating pill, Kin · Club · (+) · Track · Chats. badges: {club, chats}. act(id) returns the attribute string.
export const TABS = [['kin', 'Kin', 'kin'], ['club', 'Club', 'club'], ['plus', 'Create', 'plus'], ['track', 'Track', 'track'], ['me', 'Profile', 'user']]; // v5.5 (owner): Profile replaces Chats; Chats is the top-left icon
export function kfTabBar(active, o = {}) {
  const b = o.badges || {};
  const act = o.act || (id => `data-act="tab" data-tab="${id}"`);
  return `<nav class="kf-tabbar" aria-label="Main">${TABS.map(([id, label, ic]) => {
    if (id === 'plus') return `<button type="button" class="kf-tab-plus kf-press" aria-label="Create"${A(o.plusAct || 'data-act="quick"')}>${icon('plus', 28)}</button>`;
    const on = id === active;
    const n = b[id] | 0;
    return `<button type="button" class="${cls('kf-tab', 'kf-tab--' + id, 'kf-press')}"${on ? ' aria-current="page"' : ''} aria-label="${esc(label)}${n ? `, ${n > 9 ? 'more than 9' : n} new` : ''}"${A(act(id))}><span class="kf-tab-ic">${icon(ic, 24)}${n ? kfBadge(n, { max: 9 }) : ''}</span><span class="kf-tab-label" aria-hidden="true">${esc(label)}</span></button>`;
  }).join('')}</nav>`;
}

// 12. Section header. type: label | label+meta | title+link.
export function kfSection(o = {}) {
  const type = pick(o.type, ['label', 'label+meta', 'title+link'], 'label');
  const tag = o.level ? 'h' + Math.min(6, Math.max(2, +o.level)) : 'h2';
  if (type === 'title+link') return `<div class="kf-section kf-section--title"><${tag} class="t-title3">${esc(o.title)}</${tag}>${o.link ? `<button type="button" class="kf-link"${A(o.linkAct)}>${esc(o.link)}</button>` : o.meta ? `<span class="kf-section-meta">${esc(o.meta)}</span>` : ''}</div>`;
  return `<div class="kf-section"><${tag} class="t-section">${esc(o.label)}${type === 'label+meta' && o.meta != null ? ` <span class="kf-section-count">${esc(o.meta)}</span>` : ''}</${tag}></div>`;
}

// 13. Progress steps: equal bars, done = accent.
export function kfSteps(o = {}) {
  const n = Math.max(2, Math.min(6, +o.steps || 4)), d = Math.max(0, Math.min(n, +o.done || 0));
  return `<div class="kf-steps" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${d}" aria-label="${esc(o.label || `Step ${Math.min(n, d + 1)} of ${n}`)}">${Array.from({ length: n }, (_, i) => `<i${i < d ? ' class="is-done"' : ''}></i>`).join('')}</div>`;
}

// 14. Grabber: first child of every bottom sheet.
export const kfGrabber = () => '<div class="kf-grabber" aria-hidden="true"></div>';

// 15. Menu item and popover menu (3-5 items, destructive last).
export const kfMenuItem = (o = {}) => `<button type="button" role="menuitem" class="${cls('kf-menuitem', o.tone === 'danger' && 'is-danger')}"${A(o.act)}>${esc(o.label)}</button>`;
export const kfMenu = (items, o = {}) => `<div class="kf-menu" role="menu"${o.label ? ` aria-label="${esc(o.label)}"` : ''}>${(items || []).map(kfMenuItem).join('')}</div>`;

// ---------------- D · Lists ----------------

const TONES = ['peach', 'lavender', 'mint', 'butter', 'sky', 'rose'];
// A 40 px tint tile holding a 24 px 3D icon (list-row leading, group chats).
export const kfTile = (art, tone, size) => `<span class="${cls('kf-tile', 'kf-tile--' + pick(tone, TONES, 'sky'), size === 'l' && 'is-l')}" aria-hidden="true">${i3d(art, size === 'l' ? 32 : 24)}</span>`;

// 16. List row. leading: {avatar: kfAvatar opts} | {dot:true} | {art, tone}. trailing: chevron | value | value+chevron | check | html.
// Rows that do something are buttons (or links with href); static rows are divs.
export function kfRow(o = {}) {
  const L = o.leading || {};
  const lead = L.avatar ? kfAvatar(Object.assign({ size: 'm40' }, L.avatar)) : L.dot ? '<span class="kf-dot" aria-label="Unread"></span>' : L.art ? kfTile(L.art, L.tone) : '';
  const t = o.trailing || (o.act || o.href ? 'chevron' : 'none');
  let trail = '';
  if (t === 'value' || t === 'value+chevron') trail = `<span class="kf-row-value">${esc(o.value)}</span>`;
  if (t === 'chevron' || t === 'value+chevron') trail += `<span class="kf-row-chev" aria-hidden="true">${icon('chevron', 20)}</span>`;
  if (t === 'check') trail = `<span class="kf-row-check">${icon('check', 22)}<span class="sr">Selected</span></span>`;
  if (t === 'html') trail = o.trailingHTML || '';
  const main = `${lead}<span class="kf-row-main"><span class="kf-row-title">${esc(o.title)}</span>${o.subtitle ? `<span class="kf-row-sub">${esc(o.subtitle)}</span>` : ''}</span>${trail}`;
  const c = cls('kf-row', o.subtitle && 'has-sub', o.tone === 'danger' && 'is-danger', o.className);
  if (o.href) return `<a class="${c} kf-press" href="${esc(o.href)}"${A(o.act)}>${main}</a>`;
  if (o.act && t !== 'html') return `<button type="button" class="${c} kf-press"${o.selected != null ? ` aria-pressed="${!!o.selected}"` : ''}${A(o.act)}>${main}</button>`;
  return `<div class="${c}">${main}</div>`;
}
// A card of rows (separators come from CSS).
export const kfList = (rowsHTML, o = {}) => `<div class="kf-list"${o.label ? ` role="group" aria-label="${esc(o.label)}"` : ''}>${rowsHTML}</div>`;

// 17. Person row: 36 px avatar, name + detail, one trailing thing. trailing: html | time | online.
export function kfPersonRow(o = {}) {
  const t = o.trailing === 'time' ? `<span class="kf-prow-time">${esc(o.time)}</span>` : o.trailing === 'online' ? '<span class="kf-online" aria-label="Online"></span>' : (o.trailingHTML || '');
  return `<div class="kf-prow">${kfAvatar(Object.assign({ size: 's' }, o.avatar || { name: o.name }))}<span class="kf-prow-main"><span class="kf-prow-name">${esc(o.name)}</span>${o.detail ? `<span class="kf-prow-detail">${esc(o.detail)}</span>` : ''}</span>${t}</div>`;
}

// 18. Chat row: avatar (person) or 3D tile (group), name, time, one-line preview, unread badge.
export function kfChatRow(o = {}) {
  const lead = o.type === 'group' ? kfTile(o.art || 'chat', o.tone || 'lavender', 'm') : kfAvatar(Object.assign({ size: 'm' }, o.avatar || { name: o.name }));
  const n = o.unread | 0;
  return `<button type="button" class="${cls('kf-chatrow', n && 'is-unread', 'kf-press')}"${A(o.act)}>${lead}<span class="kf-chatrow-main"><span class="kf-chatrow-top"><span class="kf-chatrow-name">${esc(o.name)}</span><span class="kf-chatrow-time">${esc(o.time)}</span></span><span class="kf-chatrow-bot"><span class="kf-chatrow-prev">${esc(o.preview)}</span>${n ? kfBadge(n) : ''}</span></span>${n ? `<span class="sr">, ${n} unread</span>` : ''}</button>`;
}

// 19. Log item: compact line inside a meal or workout card.
export const kfLogItem = (o = {}) => `<div class="kf-logitem"><span class="kf-logitem-main"><span class="kf-logitem-title">${esc(o.title)}</span>${o.meta ? `<span class="kf-logitem-meta">${esc(o.meta)}</span>` : ''}</span>${o.unsynced ? kfTag({ label: 'Not synced', tone: 'butter' }) : ''}<span class="kf-logitem-value">${esc(o.value)}</span></div>`;

// ---------------- E · Identity ----------------

// Same uid always gets the same tint.
export function tintFor(key) { let h = 0; for (const c of String(key || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TONES[h % TONES.length]; }
export const initials = name => { const p = String(name || '').trim().split(/\s+/).filter(Boolean); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const AV = { xs: 24, s: 36, m40: 40, m: 44, l: 88, xl: 96 };

// 20. Avatar: photo or initials on a tint. ring: unseen story. deleted: grey "?".
export function kfAvatar(o = {}) {
  const size = AV[o.size] ? o.size : 'm';
  const px = AV[size];
  const label = o.decorative ? ' aria-hidden="true"' : ` role="img" aria-label="${esc(o.label || o.name || 'Someone')}"`;
  let inner;
  if (o.deleted) inner = '<span class="kf-av-i">?</span>';
  else if (o.photo) inner = `<img src="${pic(o.photo)}" alt="" width="${px}" height="${px}" loading="lazy" decoding="async">`;
  else inner = `<span class="kf-av-i">${esc(initials(o.name))}</span>`;
  const tone = o.deleted ? 'gray' : tintFor(o.uid || o.name);
  return `<span class="${cls('kf-av', 'kf-av--' + size, 'kf-tint--' + tone, o.ring && 'has-ring')}" style="--av:${px}px"${label}>${inner}</span>`;
}

// 21. Story bubble: 64 px avatar with ring + first name. me: shows the + badge.
export function kfStoryBubble(o = {}) {
  const first = o.me ? 'You' : String(o.name || '').trim().split(/\s+/)[0];
  return `<button type="button" class="kf-story kf-press"${A(o.act)} aria-label="${esc(o.me ? 'Your story' : `${first}'s story${o.ring ? ', new' : ''}`)}">${kfAvatar(Object.assign({}, o.avatar || { name: o.name, uid: o.uid, photo: o.photo }, { size: 'story', ring: o.ring, decorative: true }))}${o.me ? `<span class="kf-story-plus" aria-hidden="true">${icon('plus', 14)}</span>` : ''}<span class="kf-story-name" aria-hidden="true">${esc(first)}</span></button>`;
}
AV.story = 64;

// ---------------- F · Data display ----------------

// 22. Stat tile. style: labelled (label above value) | compact (value first, on a tint). tone: surface | peach | lavender | sky | mint.
export function kfStat(o = {}) {
  const tone = pick(o.tone, ['surface', 'peach', 'lavender', 'sky', 'mint'], o.style === 'compact' ? 'mint' : 'surface');
  const v = `<span class="kf-stat-v t-metric-m">${esc(o.value)}${o.unit ? `<small> ${esc(o.unit)}</small>` : ''}</span>`;
  const l = `<span class="kf-stat-l">${esc(o.label)}</span>`;
  return `<div class="${cls('kf-stat', 'kf-stat--' + (o.style === 'compact' ? 'compact' : 'labelled'), 'kf-tint--' + tone)}">${o.style === 'compact' ? v + l : l + v}</div>`;
}

// 23. Week day: weekday, date circle, a dot (peach logged, grey missed, none future). Never red.
export function kfWeekDay(o = {}) {
  const st = pick(o.state, ['logged', 'missed', 'today', 'future'], 'future');
  const words = { logged: 'logged', missed: 'not logged', today: o.logged ? 'today, logged' : 'today', future: '' }[st];
  const tag = o.act ? 'button' : 'span';
  return `<${tag}${tag === 'button' ? ' type="button"' : ''} class="${cls('kf-wd', 'is-' + st, o.logged && 'is-logged', o.selected && 'is-sel', o.act && 'kf-press')}"${A(o.act)}${o.selected ? ' aria-current="date"' : ''}><span class="kf-wd-name" aria-hidden="true">${esc(o.weekday)}</span><span class="kf-wd-date" aria-hidden="true">${esc(o.date)}</span><i aria-hidden="true"></i><span class="sr">${esc(o.label || `${o.weekday} ${o.date}`)}${words ? ', ' + words : ''}</span></${tag}>`;
}

// 24. Streak day: flame + day letter. Active = peach. Broken streaks are never red.
export const kfStreakDay = (o = {}) => `<span class="${cls('kf-sd', o.active && 'is-on')}">${icon('fire', 16)}<span aria-hidden="true">${esc(o.day)}</span><span class="sr">${esc(o.label || o.day)}${o.active ? ', active' : ''}</span></span>`;

// 25. Calendar date: 40 px circle. state: default | selected | today | empty. tone: mint | peach | fill (month views).
export function kfCalDate(o = {}) {
  const st = pick(o.state, ['default', 'selected', 'today', 'empty'], 'default');
  if (st === 'empty') return '<span class="kf-cd is-empty" aria-hidden="true"></span>';
  const c = cls('kf-cd', 'is-' + st, o.tone && 'kf-cd--' + pick(o.tone, ['mint', 'peach', 'fill'], 'fill'), o.dot && 'has-dot', o.act && 'kf-press');
  const inner = `${o.note ? `<small>${esc(o.note)}</small>` : ''}<span>${esc(o.date)}</span>`;
  return o.act ? `<button type="button" class="${c}"${st === 'selected' ? ' aria-pressed="true"' : ''}${o.label ? ` aria-label="${esc(o.label)}"` : ''}${A(o.act)}>${inner}</button>` : `<span class="${c}"${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ''}>${inner}</span>`;
}

// 26. Badge: accent count, hidden at 0, capped (99+ or 9+ in the tab bar).
export function kfBadge(count, o = {}) {
  const n = Math.floor(+count) || 0;
  if (n <= 0) return '';
  const max = o.max || 99;
  return `<span class="kf-badge" aria-hidden="${o.label ? 'false' : 'true'}">${n > max ? max + '+' : n}</span>`;
}

// 27. Tag: read-only label. size s (19) | m (24). tone: mint | rose | neutral | sky | butter.
export const kfTag = (o = {}) => `<span class="${cls('kf-tag', 'kf-tag--' + (o.size === 'm' ? 'm' : 's'), 'kf-tag--' + pick(o.tone, ['mint', 'rose', 'neutral', 'sky', 'butter', 'peach', 'lavender'], 'neutral'))}">${esc(o.label)}</span>`;

// ---------------- G · Social ----------------

// 29. Reaction pill: 3D fire / muscle / clap + count. mine = accent tint.
export const REACTIONS = ['fire', 'muscle', 'clap'];
const R_WORD = { fire: 'Fire', muscle: 'Strong', clap: 'Clap' };
export function kfReaction(o = {}) {
  const ic = pick(o.icon, REACTIONS, 'fire');
  const n = Math.max(0, +o.count || 0);
  const size = o.size === 'm' ? 'm' : 's';
  return `<button type="button" class="${cls('kf-react', 'kf-react--' + size, 'kf-press')}" aria-pressed="${!!o.mine}" aria-label="${esc(R_WORD[ic])}${n ? `, ${n}` : ''}"${A(o.act)}>${i3d(ic, size === 'm' ? 20 : 16)}${n ? `<span>${n}</span>` : ''}</button>`;
}

// 28. Win card: 220 x 297. media photo (src) or a big 3D icon on its tint. reactionsHTML: kfReaction pills.
export function kfWinCard(o = {}) {
  const tone = pick(o.tone, ['mint', 'rose', 'peach', 'sky', 'lavender'], 'mint');
  const media = o.media === 'photo' && o.photo
    ? `<img class="kf-win-photo" src="${pic(o.photo)}" alt="${esc(o.photoAlt || '')}" loading="lazy" decoding="async">`
    : `<span class="kf-win-art">${i3d(o.icon || 'trophy', 64)}</span>`;
  const head = `<span class="kf-win-who">${kfAvatar(Object.assign({ size: 'xs', decorative: true }, o.avatar || { name: o.name, uid: o.uid }))}<span>${esc(o.name)}</span></span>`;
  const body = `${media}${head}${o.tag ? kfTag({ label: o.tag, tone: 'mint' }) : ''}<span class="kf-win-v t-metric-m">${esc(o.value)}${o.unit ? `<small> ${esc(o.unit)}</small>` : ''}</span>${o.caption ? `<span class="kf-win-cap">${esc(o.caption)}</span>` : ''}`;
  return `<article class="${cls('kf-win', 'kf-tint--' + tone)}">${o.act ? `<button type="button" class="kf-win-open"${A(o.act)} aria-label="${esc(`${o.name}: ${o.value}${o.unit ? ' ' + o.unit : ''}`)}"></button>` : ''}${body}${o.reactionsHTML ? `<div class="kf-win-reacts">${o.reactionsHTML}</div>` : ''}</article>`;
}
export const kfRail = (cardsHTML, label) => `<div class="kf-rail" role="list"${label ? ` aria-label="${esc(label)}"` : ''}>${cardsHTML}</div>`;

// 30. Nudge chip: avatar + factual line + small Nudge button. One quiet friend at a time.
export const kfNudgeChip = (o = {}) => `<div class="kf-nudge">${kfAvatar(Object.assign({ size: 's' }, o.avatar || { name: o.name, uid: o.uid }))}<span class="kf-nudge-t">${esc(o.text)}</span>${kfPill({ label: o.button || 'Nudge', style: 'primary', act: o.act, ariaLabel: `Nudge ${o.name || ''}`.trim() })}</div>`;

// 31. Message bubble. type: in | out. sender (groups, first message only), status (out): Sending… | Seen | failed.
export function kfMsg(o = {}) {
  const out = o.type === 'out';
  const failed = o.status === 'failed';
  const status = out && o.status ? `<span class="${cls('kf-msg-status', failed && 'is-failed')}"${failed ? ' role="alert"' : ''}>${failed ? 'Failed to send · Tap to retry' : esc(o.status)}</span>` : '';
  const av = !out && o.avatarHTML ? `<span class="kf-msg-av">${o.avatarHTML}</span>` : (!out && o.group ? '<span class="kf-msg-av"></span>' : '');
  const bubble = `<div class="kf-msg-b">${!out && o.sender ? `<span class="kf-msg-who">${esc(o.sender)}</span>` : ''}${o.html || `<span class="kf-msg-t">${esc(o.text)}</span>`}${o.time ? `<span class="kf-msg-time">${esc(o.time)}</span>` : ''}</div>`;
  const wrap = failed && o.retryAct ? `<button type="button" class="kf-msg-retry"${A(o.retryAct)}>${bubble}${status}</button>` : `${bubble}${status}`;
  return `<div class="${cls('kf-msg', out ? 'is-out' : 'is-in', o.cont && 'is-cont')}">${av}<div class="kf-msg-col">${wrap}${o.reactionsHTML ? `<div class="kf-msg-reacts">${o.reactionsHTML}</div>` : ''}</div></div>`;
}

// 32. System note: centered footnote, optional 3D lock. divider: "Today".
export const kfSysNote = (o = {}) => o.divider
  ? `<div class="kf-sysnote is-divider" role="separator"><span>${esc(o.text)}</span></div>`
  : `<p class="kf-sysnote">${o.icon ? i3d(o.icon === true ? 'lock' : o.icon, 16) : ''}<span>${esc(o.text)}</span></p>`;

// ---------------- H · Guidance ----------------

// 33. Tip card: bulb + one sentence. Not for errors (use kfBanner tone rose).
export const kfTip = text => `<div class="kf-tip">${i3d('bulb', 24)}<p>${esc(text)}</p></div>`;
export const kfBanner = (text, o = {}) => `<div class="${cls('kf-banner', 'kf-tint--' + pick(o.tone, ['rose', 'butter', 'sky', 'mint'], 'rose'))}" role="${o.tone && o.tone !== 'rose' ? 'status' : 'alert'}">${o.art ? i3d(o.art, 24) : ''}<p>${esc(text)}</p>${o.actionHTML || ''}</div>`;

// 34. Kinni on its tile; tap makes it hop (B5). One per screen.
export function kfKinni(o = {}) {
  const k = kinni(o.pose || 'wave', { size: o.size, alt: o.alt, icon: o.icon });
  return o.hop === false ? k : k.replace('class="kinni ', 'class="kinni kf-kinni-tap ');
}

// 35. Icons: line icons (UI chrome) and 3D clay icons (meaning). Never mix both in one row.
export { icon as kfLine, i3d as kfArt };

// ---------------- Recipes (02-components, Layout recipes) ----------------

// Bottom sheet: grabber, Title 2 heading, body, primary action at the bottom. closeAct closes (scrim tap too).
export function kfSheet(title, bodyHTML, o = {}) {
  const id = o.id || nextId('kfsh');
  return `<div class="kf-scrim"${A(o.closeAct)}></div><div class="kf-sheet" role="dialog" aria-modal="true" aria-labelledby="${id}">${kfGrabber()}<div class="kf-sheet-head"><h2 class="t-title2" id="${id}" tabindex="-1">${esc(title)}</h2>${o.noClose ? '' : kfIconBtn({ icon: 'close', label: 'Close', act: o.closeAct })}</div><div class="kf-sheet-body">${bodyHTML}</div>${o.footHTML ? `<div class="kf-sheet-foot">${o.footHTML}</div>` : ''}</div>`;
}
// Confirm sheet for destructive actions: question, one-line consequence, Danger + Keep.
export const kfConfirm = (o = {}) => kfSheet(o.title, `<p class="t-callout kf-muted">${esc(o.text)}</p>`, {
  closeAct: o.keepAct, id: o.id, noClose: true,
  footHTML: kfBtn({ label: o.confirm || 'Delete', style: 'danger', act: o.confirmAct }) + kfBtn({ label: o.keep || 'Keep', style: 'gray', act: o.keepAct }),
});
// Toast: dark pill above the tab bar, optional Undo.
export const kfToast = (text, o = {}) => `<div class="kf-toast" role="status">${esc(text)}${o.action ? kfPill({ label: o.action, style: 'tinted', act: o.act }) : ''}</div>`;
// Skeleton block shaped like the real element. shape: line | row | card | circle.
export const kfSkel = (shape = 'line', o = {}) => `<span class="${cls('kf-skel', 'kf-skel--' + pick(shape, ['line', 'row', 'card', 'circle', 'tile'], 'line'))}"${o.w ? ` style="width:${Math.max(10, Math.min(100, +o.w))}%"` : ''} aria-hidden="true"></span>`;
export const kfSkelList = (n = 3, label = 'Loading') => `<div class="kf-list kf-skel-list" role="status" aria-label="${esc(label)}">${Array.from({ length: n }, () => `<div class="kf-row has-sub">${kfSkel('circle')}<span class="kf-row-main">${kfSkel('line', { w: 60 })}${kfSkel('line', { w: 40 })}</span></div>`).join('')}</div>`;
// Empty state: Kinni Curious (or a 3D icon), Title 2, one sentence, actions.
export const kfEmpty = (o = {}) => `<div class="kf-empty">${o.art ? `<span class="kf-empty-art">${i3d(o.art, 64)}</span>` : kfKinni({ pose: o.pose || 'curious', size: 120, hop: false })}<h2 class="t-title2">${esc(o.title)}</h2>${o.text ? `<p class="t-callout kf-muted">${esc(o.text)}</p>` : ''}${o.actionsHTML ? `<div class="kf-empty-act">${o.actionsHTML}</div>` : ''}</div>`;
// Error state: same shape; says the data is safe; Try again + Report a problem; small code.
export const kfErrorState = (o = {}) => `<div class="kf-empty is-error" role="alert">${kfKinni({ pose: 'rest', size: 120, hop: false })}<h2 class="t-title2">${esc(o.title || 'Something went wrong')}</h2><p class="t-callout kf-muted">${esc(o.text || 'Your data is safe. Try again in a moment.')}</p><div class="kf-empty-act">${kfBtn({ label: 'Try again', act: o.retryAct })}${o.reportAct ? kfBtn({ label: 'Report a problem', style: 'surface', act: o.reportAct }) : ''}</div>${o.code ? `<span class="t-cap kf-muted">Code ${esc(o.code)}</span>` : ''}</div>`;
// Tab root header: eyebrow in the page colour + Large Title, bell (Inbox) and avatar (Profile) on the right.
export function kfTabHeader(o = {}) {
  return `<header class="kf-tabhead" data-page="${esc(pick(o.page, ['kin', 'club', 'track', 'chats', 'profile'], 'kin'))}"><div class="kf-tabhead-text"><p class="kf-eyebrow">${esc(o.eyebrow)}</p><h1 class="t-large" tabindex="-1">${esc(o.title)}</h1></div><div class="kf-tabhead-act">${kfIconBtn({ icon: 'bell', label: o.inbox ? `Inbox, ${o.inbox} new` : 'Inbox', act: o.inboxAct, badge: o.inbox })}<button type="button" class="kf-tabhead-me kf-press" aria-label="Profile"${A(o.profileAct)}>${kfAvatar(Object.assign({ size: 's', decorative: true }, o.avatar || {}))}</button></div></header>`;
}
