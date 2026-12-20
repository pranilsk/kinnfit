'use strict';
// Makes the mock-up behave like an app: moving between screens, buttons and the opening. The style guide is in guide.js.
{
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const ph = $('#ph'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TABS = ['kin', 'club', 'plus', 'track', 'profile'], HOME = { kin: 'kin', club: 'club', track: 'today', profile: 'profile' };
const RUN = 'cubic-bezier(.6,0,.2,1)';
let stack = [], timers = [], tst;

const bar = (tab, plus) => `<nav class="bar glass" aria-label="Main"><i style="left:${10 + 20 * TABS.indexOf(tab)}%"></i>${[['kin', 'home', 'Kin'], ['club', 'users', 'Club'], 0, ['track', 'pulse', 'Track'], ['profile', 'user', 'Profile']].map(x => x ? `<button ${x[0] === tab ? 'aria-current="page"' : ''} data-home="${x[0]}">${ic(x[1], 24)}${x[2]}</button>` : `<button class="plus ${plus ? 'on' : ''}" data-go="plus" aria-label="Add">${ic('plus')}</button>`).join('')}</nav>`;
const draw = (k, under) => {
  const s = S[k], o = s.over && S[under || s.over];
  if (!o) return `<div class="scr">${s.h()}${s.tab ? bar(s.tab) : ''}</div>`;
  return `<div class="scr">${o.h()}${o.tab ? bar(o.tab, k === 'plus') : ''}</div><div class="scrim" data-back></div>${s.dlg ? `<div class="dlg" role="alertdialog" aria-label="${s.t}">${s.h()}</div>` : `<div class="sh" role="dialog" aria-label="${s.t}">${s.h()}</div>`}`;
};
const note = s => { $('#note').innerHTML = `<p class="s14">${s.g}</p><h2 class="t28">${s.t}</h2>${s.n ? `<p class="c2">${s.n}</p>` : ''}<p class="s14">Sample people and numbers. Nothing here changes the real app.</p>`; };

function show(k, anim = '', under) {
  timers.forEach(clearInterval); timers = [];
  const s = S[k], old = $('.scr .bd', ph), keep = s.over && old ? old.scrollTop : 0, from = $('.bar i', ph)?.style.left;
  ph.innerHTML = draw(k, under);
  const scr = $('.scr', ph);
  if (s.over) { const b0 = $('.bd', scr); if (b0) b0.scrollTop = keep; scr.inert = true; } else if (anim && !calm) scr.classList.add('a-' + anim);
  const d = $('.bar i', ph);
  if (from && d && anim === 'tab') { const to = d.style.left; d.style.left = from; d.offsetWidth; d.style.left = to; }
  const log = $('[data-log]', ph); if (log) log.scrollTop = 1e5;
  form(); run(); note(s);
  $$('#list button').forEach(b => b.toggleAttribute('aria-current', b.dataset.k === k));
  try { history.replaceState(null, '', '#s-' + k); } catch (e) { /* sandboxed */ }
}
const base = () => { for (let i = stack.length - 1; i >= 0; i--) if (!S[stack[i]].over) return stack[i]; };
function go(k, anim = 'push') {
  if (k === 'opening') return opening('kin');
  if (S[stack.at(-1)]?.over) stack.pop();
  const u = S[k].over ? base() : null;
  if (stack.at(-1) !== k) stack.push(k);
  show(k, anim, u);
}
function jump(k) {
  stack = S[k].over ? [S[k].over] : S[k].tab || S[k].g === 'Opening and login' ? [] : ['kin'];
  go(k, ''); view('app'); $('#list').classList.remove('on');
}
function back() {
  const was = stack.pop(), k = stack.at(-1) || 'kin';
  if (!stack.length) stack = [k];
  const sh = $('.sh,.dlg', ph), sc = $('.scrim', ph);
  if (S[was]?.over && !calm && sh) {
    sh.animate(S[was].dlg ? { opacity: 0, transform: 'scale(.97)' } : { transform: 'translateY(100%)' }, { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    sc.style.pointerEvents = 'none';
    $('.plus', ph)?.classList.remove('on');
    sc.animate({ opacity: 0 }, { duration: 200, fill: 'forwards' }).onfinish = () => { if (stack.at(-1) !== k || !sh.isConnected) return; $('.scr', ph).inert = false; sh.remove(); sc.remove(); note(S[k]); };
    return;
  }
  show(k, 'back');
}
function toast(t, undo) {
  tst?.remove(); const me = tst = document.createElement('div'), ms = undo ? 2000 : 1800;
  me.className = 'tst glass'; me.setAttribute('role', 'status');
  me.innerHTML = `${undo ? ring(20, 1, { w: 2.5, st: 'margin-left:-4px' }) : ''}<span>${t}</span>${undo ? '<button class="b t" data-undone>Undo</button>' : ''}`;
  ph.append(me);
  if (undo) $('.v', me).animate([{ strokeDasharray: '360 360' }, { strokeDasharray: '0 360' }], { duration: ms, fill: 'forwards' });
  setTimeout(() => me.remove(), ms);
}
const dash = p => `${p >= 1 ? 360 : p * 310} 360`;
function form() {
  const need = $$('.scr [data-need]', ph); if (!need.length) return;
  const p = need.filter(e => e.matches('input') ? e.value.trim() : e.getAttribute('aria-checked') === 'true').length / need.length;
  const sub = $('[data-sub]', ph), r = $('[data-ring]', ph);
  if (r) r.style.strokeDasharray = dash(p);
  if (sub) sub.disabled = p < 1;
}
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function run() {
  $$('[data-clock]', ph).forEach(e => { let s = +e.dataset.clock; timers.push(setInterval(() => { e.textContent = mmss(++s); }, 1000)); });
  const c = $('[data-count]', ph);
  if (c && !calm) { const to = +c.dataset.count, t0 = performance.now(), f = t => { const p = Math.min(1, Math.max(0, (t - t0) / 500)); c.textContent = Math.round(to * (1 - (1 - p) ** 3)).toLocaleString('en-IN'); if (p < 1 && c.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
let tl0 = 60, tleft = 60, tint0;
const timer = () => { const e = $('[data-timer]', ph), v = $('#tr .v', ph); if (!e) return clearInterval(tint0); e.textContent = mmss(tleft); if (v) v.style.strokeDasharray = dash(tleft / tl0); };
const roll = n => { n.classList.remove('roll'); n.offsetWidth; n.classList.add('roll'); };
const flip = b => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); return on; };
const goals = () => { ST.done = 2 + (ST.water === 8) + (ST.food ? 1 : 0); };
const pk = { pal: 'sunrise', bi: 'run' };
const cover = (b, k, v) => { pk[k] = v; $('[data-ban-out]', ph).innerHTML = ban(pk.pal, pk.bi); $$(`[data-${k}]`, ph).forEach(x => x.setAttribute('aria-pressed', x === b)); };
const SAGE = 'background:var(--sage);color:var(--ink)';

const ACT = {
  go: (b, v) => go(v, b.dataset.a || 'push'), back,
  home: (b, v) => { stack = []; go(HOME[v], 'tab'); },
  toast: (b, v) => { if ('close' in b.dataset) { back(); setTimeout(() => toast(v), 220); } else toast(v); },
  undo: () => { back(); setTimeout(() => { const p = $('article', ph); if (p) p.hidden = true; toast('Post deleted', 1); }, 230); },
  undone: () => { const p = $('article[hidden]', ph); if (p) p.hidden = false; toast('Post is back'); },
  tab: b => $$('[role=tab]', b.parentNode).forEach(x => x.setAttribute('aria-selected', x === b)),
  seg: b => { const a = $$('button', b.parentNode); a.forEach(x => x.setAttribute('aria-pressed', x === b)); $('i', b.parentNode).style.transform = `translateX(${a.indexOf(b) * 100}%)`; },
  one: b => $$('.ch', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)),
  tg: flip,
  join: b => { $('span', b).textContent = flip(b) ? b.dataset.join : b.dataset.l; },
  add: (b, v) => { b.className = 'b t sm c2'; b.innerHTML = ic('check', 18) + (v || 'Requested'); b.disabled = true; b.style.background = 'none'; },
  gone: b => { const r = b.closest('.r'); r.animate({ opacity: 0, transform: 'translateX(-24px)' }, { duration: calm ? 1 : 180, fill: 'forwards' }).onfinish = () => r.remove(); },
  cheer: b => { const on = flip(b), n = b.lastElementChild; b.classList.toggle('go', on); n.textContent = +n.textContent + (on ? 1 : -1); roll(n); },
  busy: (b, v) => { const t = b.textContent; b.classList.add('busy'); setTimeout(() => { if (!b.isConnected) return; b.classList.replace('busy', 'done'); b.innerHTML = ic('check', 20) + t; setTimeout(() => { if (b.isConnected) go(v); }, 420); }, 950); },
  pw: b => { const i = $('input', b.parentNode), h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.setAttribute('aria-label', h ? 'Hide password' : 'Show password'); },
  pal: (b, v) => cover(b, 'pal', v), bi: (b, v) => cover(b, 'bi', v),
  d: (b, v) => { const o = $('output', b.parentNode); o.textContent = Math.max(1, +o.textContent + +v); roll(o); },
  water: (b, v) => {
    const was = ST.water; ST.water = Math.max(0, Math.min(8, was + +v)); if (was === ST.water) return;
    const n = $('[data-wn]', ph), r = $('.bd .rg .v', ph);
    if (!r || !ST.water) $('.bd .rg', ph).outerHTML = G.water(); else { n.textContent = ST.water; roll(n); r.style.strokeDasharray = dash(ST.water / 8); }
    goals(); if (ST.water === 8) toast('Water done for today');
  },
  food: () => { ST.food = 1; goals(); go('today'); setTimeout(() => toast('Dinner added'), 250); },
  set: b => { const on = flip(b); b.style.cssText = on ? SAGE : ''; if (on) toast('Rest 1:30'); },
  pick: b => { const on = flip(b); b.style.cssText = on ? SAGE : ''; b.innerHTML = ic(on ? 'check' : 'plus', 20); },
  going: b => { const on = flip(b); b.className = on ? 'b big done' : 'b p big'; b.style.pointerEvents = 'auto'; b.innerHTML = on ? ic('check', 20) + 'You’re going' : 'I’m going'; },
  setmin: (b, v) => { const n = $('[data-min]', ph); n.textContent = v; roll(n); },
  tset: (b, v) => { const [m, s] = v.split(':'); tl0 = tleft = m * 60 + +s; clearInterval(tint0); $('[data-tgo]', ph).textContent = 'Start'; timer(); },
  treset: () => { tleft = tl0; clearInterval(tint0); $('[data-tgo]', ph).textContent = 'Start'; timer(); },
  tgo: b => {
    clearInterval(tint0); if (b.textContent === 'Pause') { b.textContent = 'Start'; return; }
    if (!tleft) tleft = tl0; b.textContent = 'Pause';
    tint0 = setInterval(() => { tleft--; timer(); if (tleft <= 0) { clearInterval(tint0); b.textContent = 'Start'; toast('Time’s up'); } }, 1000);
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-back]');
  if (!b || b.disabled || b.closest('.mini')) return;
  if (b.closest('#sty') && ('go' in b.dataset || 'back' in b.dataset)) return;
  if (['switch', 'checkbox'].includes(b.getAttribute('role'))) { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); form(); return; }
  if ('ban' in b.dataset && b.dataset.go && !calm) return grow(b, b.dataset.go);
  if ('undo' in b.dataset) return ACT.undo();
  for (const k of Object.keys(b.dataset)) ACT[k]?.(b, b.dataset[k]);
});
document.addEventListener('input', e => { if (ph.contains(e.target)) form(); });
document.addEventListener('submit', e => {
  e.preventDefault(); const i = $('input', e.target), log = $('[data-log]', ph);
  if (!log || !i.value.trim()) return;
  const d = document.createElement('div'), s = document.createElement('small');
  d.className = 'bub me'; d.textContent = i.value; s.textContent = 'Now'; d.append(s); log.append(d);
  if (!calm) d.animate([{ transform: 'translateY(12px)', opacity: 0 }, {}], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  i.value = ''; log.scrollTop = 1e5;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S[stack.at(-1)]?.over) back(); });

// A community banner grows into its page.
function grow(b, k) {
  const a = $('.ban', b).getBoundingClientRect(), p = ph.getBoundingClientRect(), c = $('.ban', b).cloneNode(true);
  c.style.cssText += `;position:absolute;z-index:7;left:${a.left - p.left}px;top:${a.top - p.top}px;width:${a.width}px;height:${a.height}px;aspect-ratio:auto;transform-origin:50% 0`;
  go(k, 'tab'); ph.append(c);
  c.animate([{ transform: 'none' }, { transform: `translateY(${p.top - a.top}px) scaleY(${a.width * 250 / 390 / a.height})` }], { duration: 340, easing: RUN, fill: 'forwards' })
    .onfinish = () => { c.animate({ opacity: 0 }, { duration: 100, fill: 'forwards' }).onfinish = () => c.remove(); };
}
// The opening: a dot runs one lap and draws the ring, the name slides out, then the logo flies to its place on the next screen.
let opId = 0;
function opening(k) {
  stack = []; go(k, ''); if (calm) return;
  const id = ++opId, o = document.createElement('div'); note(S.opening); o.className = 'open';
  o.innerHTML = `<div class="mk" style="width:104px;height:104px;margin:-52px;transform-origin:50% 50%"><svg width="104" height="104" viewBox="0 0 120 120" fill="none"><circle class="rr" cx="60" cy="60" r="46" stroke="currentColor" stroke-width="14" stroke-linecap="round" pathLength="360" stroke-dasharray="0 360" transform="rotate(-20 60 60)" opacity="0"/><g class="dd" style="transform-origin:60px 60px"><circle cx="92.5" cy="27.5" r="8" fill="currentColor"/></g></svg></div><div class="wd" style="position:absolute;left:50%;top:50%;opacity:0;transform-origin:0 50%">${word(40)}</div>`;
  ph.append(o);
  const mk = $('.mk', o), wd = $('.wd', o), dd = $('.dd', o), f = { fill: 'both', easing: RUN };
  $('.rr', o).animate([{ opacity: 0, strokeDasharray: '0 360' }, { opacity: 1, strokeDasharray: '4 360', offset: .04 }, { opacity: 1, strokeDasharray: '310 360' }], { ...f, delay: 80, duration: 600 });
  dd.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { ...f, delay: 80, duration: 600 });
  $('circle', dd).animate([{ r: '8px' }, { r: '12px' }, { r: '8px' }], { delay: 680, duration: 130 });
  mk.animate([{ transform: 'none' }, { transform: 'translateX(-72px) scale(.54)' }], { ...f, delay: 800, duration: 240 });
  wd.animate([{ opacity: 0, transform: 'translate(-36px,-50%) scaleX(.7)' }, { opacity: 1, transform: 'translate(-36px,-50%)' }], { ...f, delay: 820, duration: 220 });
  setTimeout(() => {
    if (id !== opId || !o.isConnected) return;
    const t = $('#wm svg, .hd .logo svg', ph), w = $('.hd .logo svg:last-child', ph); if (!t) return o.remove();
    const p = ph.getBoundingClientRect(), r = t.getBoundingClientRect(), cx = p.left + p.width / 2, cy = p.top + p.height / 2, e = { fill: 'both', duration: 320, easing: RUN }, home = t.parentNode;
    home.style.opacity = 0; o.style.background = 'none';
    o.animate([{ backgroundColor: '#08080A' }, { backgroundColor: 'rgba(8,8,10,0)' }], { duration: 320 });
    mk.animate([{ transform: 'translateX(-72px) scale(.54)' }, { transform: `translate(${r.left + r.width / 2 - cx}px,${r.top + r.height / 2 - cy}px) scale(${r.width / 104})` }], e);
    if (w) { const q = w.getBoundingClientRect(); wd.animate([{ transform: 'translate(-36px,-50%)' }, { transform: `translate(${q.left - cx}px,${q.top + q.height / 2 - cy}px) translateY(-50%) scale(${q.height / 40})` }], e); } else wd.animate({ opacity: 0 }, { duration: 160, fill: 'forwards' });
    setTimeout(() => { home.style.opacity = 1; o.remove(); setTimeout(() => { if (id === opId && stack.at(-1) === k) note(S[k]); }, 4000); }, 330);
  }, 1120);
}

/* ---- the page around the phone ---- */
$('#toplogo').innerHTML = logo(20);
const groups = [...new Set(Object.values(S).map(s => s.g))], of = g => Object.values(S).filter(s => s.g === g);
$('#list').innerHTML = groups.map(g => `<h2>${g}</h2>` + of(g).map(s => `<button data-k="${s.k}">${s.t}</button>`).join('')).join('');
const replay = () => { view('app'); $('#list').classList.remove('on'); opening('kin'); };
$('#list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.dataset.k === 'opening' ? replay() : jump(b.dataset.k); });
$('#pick').onclick = () => { view('app'); $('#list').classList.toggle('on'); };
$('#replay').onclick = replay;
$('#font').onclick = () => { $('#font').textContent = 'Font: ' + (document.documentElement.classList.toggle('jakarta') ? 'Jakarta' : 'Anek'); };
const made = {};
function view(v) {
  for (const x of ['app', 'all', 'style']) { $('#v-' + x).hidden = x !== v; $(`.top a[href="#${x}"]`).toggleAttribute('aria-current', x === v); }
  if (made[v]) return; made[v] = 1;
  if (v === 'style') $('#sty').innerHTML = guide();
  if (v === 'all') {
    $('#grid').innerHTML = groups.map(g => `<h2 class="t28">${g}</h2>` + of(g).filter(s => s.k !== 'opening').map(s => `<div class="mini" role="link" tabindex="0" data-m="${s.k}"><div class="box"><div class="ph" inert>${draw(s.k)}</div></div><span class="s14 c1">${s.t}</span></div>`).join('')).join('');
    const pick = e => { const b = e.target.closest('[data-m]'); if (b) { jump(b.dataset.m); scrollTo(0, 0); } };
    $('#grid').addEventListener('click', pick); $('#grid').addEventListener('keydown', e => { if (e.key === 'Enter') pick(e); });
  }
}
$$('.top a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#list').classList.remove('on'); view(a.hash.slice(1)); scrollTo(0, 0); }));
view('app');
const h0 = location.hash.slice(1), k0 = h0.slice(2);
if (h0 === 'all' || h0 === 'style') { jump('welcome'); view(h0); } else if (h0.startsWith('s-') && S[k0] && k0 !== 'opening' && k0 !== 'welcome') jump(k0); else opening('welcome');
window.MOCK = { jump, go, back, opening, view, S, stack: () => stack };
}
