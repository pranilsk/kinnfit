// Unit tests for the v2 "Ocean" reskin foundations (docs/ui-spec/01-foundations): tokens, fonts and the art helpers.
// Run with: node --test tests/unit/ui2.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import * as A from '../../src/ui4/art.js';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');
const css = read('style.css');

// ---------------- tokens (A1) ----------------
test('tokens: the Ocean light values are defined on :root', () => {
  for (const [k, v] of [['--kf-bg', '#F3F6FB'], ['--kf-accent', '#3160EA'], ['--kf-label', '#151B2B'], ['--kf-accent-text', '#2C57D6'], ['--kf-tint-mint', '#DDF2E3']]) assert.ok(css.includes(k + ':' + v + ';'), k);
});
test('tokens: the dark block is the same for the system setting and for a forced dark theme', () => {
  const media = css.match(/@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{\n(  --kf-bg:#0D111B[\s\S]*?)\}\}/);
  const attr = css.match(/:root\[data-theme="dark"\]\{\n(  --kf-bg:#0D111B[\s\S]*?)\}/);
  assert.ok(media && attr, 'both dark blocks exist');
  assert.equal(media[1], attr[1]);
});
test('tokens: the old names and v4 --k-* colours point at the Ocean tokens', () => {
  for (const a of ['--bg:var(--kf-bg)', '--ink:var(--kf-label)', '--accent:var(--kf-accent)', '--k-bg:var(--kf-bg)', '--k-ink:var(--kf-label)', '--k-primary:var(--kf-accent)']) assert.ok(css.includes(a), a);
  assert.ok(!/--k-bg:#0D0D12/.test(css), 'the old v4 dark colours are gone');
});
test('tokens: theme-color metas and the manifest use the Monochrome ink (v5.0, one dark theme)', () => {
  const idx = read('index.html');
  assert.match(idx, /theme-color" content="#08080A" media="\(prefers-color-scheme: light\)"/);
  assert.match(idx, /theme-color" content="#08080A" media="\(prefers-color-scheme: dark\)"/);
  const man = JSON.parse(read('manifest.webmanifest'));
  assert.equal(man.theme_color, '#08080A');
  assert.equal(man.background_color, '#08080A');
});

// ---------------- fonts (A2) ----------------
test('fonts (v5.0): Plus Jakarta Sans is self-hosted; no page loads Google Fonts, and Manrope is gone', () => {
  assert.ok(existsSync(new URL('fonts/plus-jakarta-sans-latin.woff2', SRC)) && existsSync(new URL('fonts/OFL.txt', SRC)), 'font file and its licence');
  for (const f of ['index.html', 'privacy.html', 'terms.html', 'guidelines.html']) {
    const s = read(f);
    assert.ok(!/fonts\.googleapis\.com/.test(s), f + ' still loads Google Fonts');
    assert.ok(!/Manrope/.test(s), f + ' still names Manrope');
  }
  for (const f of ['privacy.html', 'terms.html', 'guidelines.html']) assert.ok(read(f).includes("src:url(fonts/plus-jakarta-sans-latin.woff2)"), f);
  assert.match(read('mono.css'), /@font-face\{font-family:'Plus Jakarta Sans';[^}]*src:url\(fonts\/plus-jakarta-sans-latin\.woff2\)/);
  assert.match(read('_headers'), /font-src 'self'/);
  for (const f of ['style.css', 'app.js', 'ui4/p3r.js']) assert.ok(!/Manrope/.test(read(f)), f + ' still names Manrope');
  assert.match(css, /--font:var\(--kf-font-body\)/);
});

// ---------------- art helpers (A4) ----------------
test('i3d (v5.0): every listed name maps to a real line icon, and the 3D image files are gone', async () => {
  const I = await import('../../src/ui4/icons.js');
  assert.equal(A.I3D_NAMES.length, 54);
  for (const n of A.I3D_NAMES) assert.ok(I.ICON_NAMES.includes(A.I3D_LINE[n]), n + ' -> ' + A.I3D_LINE[n]);
  assert.ok(!existsSync(new URL('assets/3d/', SRC)) && !existsSync(new URL('assets/kinni/', SRC)));
});
test('i3d: decorative by default, labelled when given alt text, escaped and sized', () => {
  const d = A.i3d('fire', 32);
  assert.match(d, /^<svg class="i3d" width="32" height="32" viewBox="0 0 24 24"[^>]*aria-hidden="true"/);
  const l = A.i3d('trophy', 24, 'New "best" <PR>');
  assert.ok(l.startsWith('<span class="i3d-l" role="img" aria-label="New &quot;best&quot; &lt;PR&gt;">'));
  assert.equal(A.i3d('nope'), '');
  assert.equal(A.i3d('../fire'), '');
});
test('kinni (v5.0): six poses, each a line icon in a round well (64 px, never over 88); unknown poses render nothing', async () => {
  const I = await import('../../src/ui4/icons.js');
  assert.deepEqual(Object.keys(A.KINNI_POSES), ['wave', 'fuel', 'celebrate', 'rest', 'curious', 'nudge']);
  for (const p of Object.keys(A.KINNI_POSES)) assert.ok(I.ICON_NAMES.includes(A.KINNI_ICON[p]), p);
  assert.match(A.kinni('wave'), /class="kinni kf-glyph" style="--kinni-size:64px;width:64px;height:64px" aria-hidden="true"><svg width="28"/);
  const k = A.kinni('celebrate', { size: 120 });
  assert.match(k, /--kinni-size:88px/);
  assert.ok(k.includes(I.icon('trophy', 39)));
  assert.equal(A.kinni('angry'), '');
});
test('art: the service worker caches the helpers, the Monochrome layer and the font, and no longer the 3D art', () => {
  const sw = read('sw.js');
  for (const f of ["'ui4/art.js'", "'ui4/brand.js'", "'fonts/plus-jakarta-sans-latin.woff2'"]) assert.ok(sw.includes(f), f);
  assert.match(sw, /'mono\.css\?v=[\d.]+'/);
  assert.ok(!/assets\/(3d|kinni)\//.test(sw), 'no retired art');
});

// ---------------- hard-coded colours (A5) ----------------
test('colours: no per-element dark-theme colour overrides are left; dark comes from the tokens', () => {
  const over = css.match(/:root\[data-theme="dark"\] [^{]+\{/g) || [];
  assert.deepEqual(over, [':root[data-theme="dark"] .kinni::after{'], 'only the Kinni shadow differs by theme');
  for (const old of ['#1E2A36', '#C2341A', '#FF8A6E', '#2A2320', '#A8370C', '#1F9E73', '#7A5CF0', '#D98A2B', '#7B6CFF', '#8B5CF6']) assert.ok(!css.includes(old), old);
});
test('colours: tab page colours and avatar tiles use the Ocean tokens', () => {
  for (const [tab, page] of [['home', 'kin'], ['track', 'track'], ['chats', 'chats'], ['me', 'profile']]) assert.ok(css.includes(`#app[data-tab="${tab}"]{--pa:var(--kf-page-${page})}`), tab);
  assert.ok(read('app.js').includes("const COLORS = ['var(--kf-tint-mint)','var(--kf-tint-peach)','var(--kf-tint-lavender)','var(--kf-tint-butter)','var(--kf-tint-sky)','var(--kf-tint-rose)'];"));
});

// ---------------- motion (B5) ----------------
test('motion: spring and timing tokens, squish, stagger, sheet slide, Kinni breathe', () => {
  for (const t of ['--kf-ease-spring:cubic-bezier(.34,1.56,.64,1)', '--kf-dur-tap:320ms', '--kf-dur-move:360ms', '--kf-stagger:45ms', '--kf-press-scale:.94']) assert.ok(css.includes(t), t);
  assert.ok(css.includes('.kf-press:active{transform:scale(var(--kf-press-scale))'));
  assert.ok(css.includes('animation-delay:calc(var(--i,0) * var(--kf-stagger))'));
  assert.ok(css.includes('@keyframes kf-sheet-in{from{transform:translateY(100%)}}'));
  assert.ok(css.includes('.kinni img{animation:kinni-breathe 3.6s ease-in-out infinite'));
});
test('motion: reduced motion turns off squish, bounce and Kinni, keeping short fades', () => {
  const blocks = css.split('@media (prefers-reduced-motion:reduce){');
  const last = blocks[blocks.length - 1];
  assert.match(last, /\.kf-press,\.kf-press:active[^{]*\{transform:none;transition:none\}/);
  assert.match(last, /\.kinni img,\.kinni\.hop img\{animation:none\}/);
  assert.match(last, /\.kf-enter[^{]*\{animation:kf-fade var\(--kf-dur-fast\) ease both\}/);
});
test('motion: only transform and opacity are animated by the new keyframes', () => {
  for (const k of ['kf-in', 'kf-sheet-in', 'kf-rise', 'kinni-breathe', 'kinni-hop', 'kinni-pop', 'kf-vt-in', 'kf-vt-out']) {
    const m = css.match(new RegExp('@keyframes ' + k + '\{([^@]*?)\}\}'));
    assert.ok(m, k);
    const props = [...m[1].matchAll(/([a-z-]+):/g)].map(x => x[1]);
    for (const p of props) assert.ok(['transform', 'opacity'].includes(p), `${k} animates ${p}`);
  }
});
test('motion helpers: no-ops without a page, so they are safe everywhere', async () => {
  const M = await import('../../src/ui4/motion.js');
  let ran = 0;
  assert.equal(M.withTransition(() => { ran++; }), null);
  assert.equal(ran, 1, 'the change still happens');
  assert.equal(M.winBurst(null), 0);
  assert.doesNotThrow(() => { M.stagger(null); M.kinniHop(null); M.haptic(); });
  assert.equal(M.BURST_ICONS.length, 8);
  for (const n of M.BURST_ICONS) assert.ok(A.I3D_NAMES.includes(n), n);
});

test('runs: hold to finish (Phase D2) keeps a tap-to-confirm path and respects reduced motion', () => {
  const src = read('ui4/p3r.js');
  assert.ok(src.includes('id="k3finish"') && src.includes('data-k3="r.finish"'), 'Finish is still a real button with the old action');
  assert.ok(src.includes('aria-describedby="k3finhelp"') && src.includes('Hold to save it now, or tap to check first.'), 'the hold is explained in text');
  assert.ok(/export const FINISH_HOLD_MS = 1200;/.test(src));
  assert.ok(/async function finishTap\(\) \{\s*if \(!run\) return;\s*if \(finHeld\)/.test(src), 'the click that ends a hold does not ask again');
  assert.ok(/function finishNow\(\)[\s\S]*SHORT_RUN_M[\s\S]*saveRun\(false\)/.test(src), 'a held finish still checks for a too-short run');
  const blocks = css.split('@media (prefers-reduced-motion:reduce){');
  assert.ok(blocks[blocks.length - 1].includes('.k3-hold.k3-finish.is-held::after{transition:none}'));
  assert.ok(css.includes('.k3-dark{--kf-fill-3:rgba(255,255,255,.12);--kf-surface:var(--kf-imm-surface)'), 'live screens keep dark tokens');
});

// ---------------- v4.2 owner polish (4 Dec 2026) ----------------
// Last value a property gets for an exact selector in the file (later rules win at equal specificity).
const cssNC = css.replace(/\/\*[\s\S]*?\*\//g, ''); // comments out, so they never stick to a selector
const lastVal = (sel, prop) => { let v = null; const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(cssNC))) { if (m[1].split(',').map(s => s.trim()).includes(sel)) { const p = m[2].match(new RegExp('(?:^|;)\s*' + prop + ':([^;]+)')); if (p) v = p[1].trim(); } } return v; };
test('polish: sheets and menus sit above full-screen pages, so a ⋯ inside a page is never hidden', () => {
  const page = +lastVal('.k-page', 'z-index');
  for (const s of ['.sheet-back', '.kf-scrim', '.kf-sheet', '.kf-menu']) assert.ok(+lastVal(s, 'z-index') > page, s + ' above .k-page');
  assert.ok(+lastVal('.toast', 'z-index') > +lastVal('.kf-sheet', 'z-index'), 'toasts stay above sheets');
  assert.equal(lastVal('.k-page.k7-repbase', 'background'), 'transparent');
});
test('polish: a sheet opened with no page on screen gets the see-through base page (dead ⋯ on friend requests)', () => {
  const p4x = read('ui4/p4x.js');
  assert.match(p4x, /export function openSheet\(s\) \{ if \(!st\.stack\.length\) st\.stack\.push\(\{ p: 'repbase' \}\);/);
  assert.match(p4x, /while \(top\(\) && top\(\)\.p === 'repbase'\) st\.stack\.pop\(\);/);
});
test('polish: one size smaller, but text fields stay 16 px so iPhone does not zoom', () => {
  assert.equal(lastVal('html', 'font-size'), '14.4px');
  assert.match(css, /input:not\(\[type=checkbox\]\):not\(\[type=radio\]\):not\(\[type=range\]\),textarea,select\{font-size:16px!important\}/);
  // v4.2.4 (owner, 5 Dec 2026): icon buttons went back up to 44 px for the App Store / Play tap-target rule.
  assert.equal(lastVal('.kf-iconbtn', 'width'), '44px');
});
test('polish: no borders on cards, chips, fields, reactions or rows; photos run edge to edge', () => {
  const block = css.slice(css.indexOf('/* No borders anywhere (owner)'));
  for (const s of ['.k-card', '.k-chip', '.k-input', '.k-react', '.k-list', '.k-row', '.k-postfoot']) assert.ok(new RegExp('[,\n]' + s.replace(/\./g, '\.') + '[,{]').test(block.slice(0, block.indexOf('{border-color:transparent}') + 1)), s + ' has no border');
  assert.match(css, /\.k-row\+\.k-row::before\{content:none\}/);
  assert.equal(lastVal('.k-postphoto', 'width'), '100%'); // desktop media rule is last; the phone rule is checked next
  assert.match(css, /\.k-postphoto\{width:100vw;max-width:none;margin-left:calc\(50% - 50vw\);border-radius:0\}/);
  assert.equal(lastVal('.app', 'overflow-x'), 'visible');
});

test('polish: iPhone date fields stay inside their column, and the page never scrolls sideways', () => {
  assert.match(cssNC, /input\[type="date"\][^{]*\{[^}]*-webkit-appearance:none[^}]*min-width:0[^}]*\}/);
  assert.match(cssNC, /\.grid2>\*[^{]*\{min-width:0\}/);
  assert.match(cssNC, /html,body\{overflow-x:hidden;overflow-x:clip;overscroll-behavior-x:none\}/);
});

test('zoom off (ADR 0003): viewport blocks zoom, iPhone pinch is cancelled except on the map and canvases', () => {
  const html = readFileSync(new URL('../../src/index.html', import.meta.url), 'utf8');
  assert.match(html, /name="viewport"[^>]*maximum-scale=1, user-scalable=no/);
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /'gesturestart','gesturechange'/);
  assert.match(app, /ZOOM_OK='\.maplibregl-map,canvas,#cropcv,\[data-pinch\]'/);
  assert.match(cssNC, /html\{touch-action:pan-y\}/);
});

test('profile (v5.0 Figma 10.1): wins saved without posting still show, as private tiles at the end of the one grid', async () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /priv=\(S\.wins\|\|\[\]\)\.filter\(w=>!myEv\['win-'\+w\.id\]\)/);
  const P = await import('../../src/ui4/p2.js');
  const h = P.myPostsHTML([], [], 'me', [{ val: '100 kg', sub: 'Only you', label: 'Deadlift 100 kg' }]);
  assert.ok(h.includes('<h2 class="k-sr">1 post</h2>') && h.includes('aria-label="Private win, only you see it: Deadlift 100 kg"') && h.includes('<b>100 kg</b>'));
  assert.ok(!h.includes('data-k2="post"'), 'a private win opens nothing');
});

test('profile: partner link and close friends live in Edit profile, not on the profile page', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  const vMe = app.slice(app.indexOf('function vMe(){'), app.indexOf('function achReelCard'));
  assert.ok(!vMe.includes('coupleCard') && !vMe.includes('closeRow'));
  assert.match(app, /s\.type==='profile'\?`<h3 class="sechead k-edpeople">People<\/h3>\$\{P6\.coupleCard\(\)\}\$\{P2\.closeRow\(\)\}`/);
});

test('crew (v5.0 Figma 6.1/6.2): the Crew page stays clean; My code and Invite link live on Add friends, Close friends on the story audience, Blocked in Settings', () => {
  const p4 = readFileSync(new URL('../../src/ui4/p4.js', import.meta.url), 'utf8');
  const body = p4.slice(p4.indexOf('function crewBody()'), p4.indexOf('// Crew ⋯ menu'));
  assert.ok(!/Blocked people|'mycode'|'Invite link'|closeopen/.test(body));
  const add = p4.slice(p4.indexOf('REG.views.add = '), p4.indexOf('REG.views.add.after'));
  assert.ok(add.includes("'My code'") && add.includes("'mycode'") && add.includes("'Invite link'") && add.includes("'invites'"));
  const feed = readFileSync(new URL('../../src/ui4/feed.js', import.meta.url), 'utf8');
  assert.ok(feed.includes('data-k2="closeopen">Edit Close friends'));
  const set = readFileSync(new URL('../../src/ui4/settings.js', import.meta.url), 'utf8');
  assert.ok(set.includes("'Blocked people'") && set.includes('data-sheet="blocked"'));
});
