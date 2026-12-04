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
test('tokens: theme-color metas and the manifest use the new canvas colours', () => {
  const idx = read('index.html');
  assert.match(idx, /theme-color" content="#F3F6FB" media="\(prefers-color-scheme: light\)"/);
  assert.match(idx, /theme-color" content="#0D111B" media="\(prefers-color-scheme: dark\)"/);
  assert.equal(JSON.parse(read('manifest.webmanifest')).theme_color, '#F3F6FB');
});

// ---------------- fonts (A2) ----------------
test('fonts: Bricolage Grotesque and Figtree are loaded and Manrope is gone from the app', () => {
  for (const f of ['index.html', 'privacy.html', 'terms.html', 'guidelines.html']) {
    const s = read(f);
    assert.ok(s.includes('family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Figtree:wght@400;500;600;700'), f);
    assert.ok(!/Manrope/.test(s), f + ' still names Manrope');
  }
  for (const f of ['style.css', 'app.js', 'ui4/p3r.js']) assert.ok(!/Manrope/.test(read(f)), f + ' still names Manrope');
  assert.match(css, /--font:var\(--kf-font-body\)/);
});

// ---------------- art helpers (A4) ----------------
test('i3d: every listed icon has a file, and every file is listed', () => {
  const files = readdirSync(new URL('assets/3d/', SRC)).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
  assert.deepEqual([...A.I3D_NAMES].sort(), files);
  assert.equal(files.length, 54);
});
test('i3d: decorative by default, labelled when given alt text, escaped, sized and lazy', () => {
  const d = A.i3d('fire', 32);
  assert.match(d, /src="assets\/3d\/fire\.webp" width="32" height="32" alt="" aria-hidden="true" loading="lazy"/);
  const l = A.i3d('trophy', 24, 'New "best" <PR>');
  assert.ok(l.includes('alt="New &quot;best&quot; &lt;PR&gt;"'));
  assert.ok(!l.includes('aria-hidden'));
  assert.equal(A.i3d('nope'), '');
  assert.equal(A.i3d('../fire'), '');
});
test('kinni: six poses, each on its own tint, file present; unknown poses render nothing', () => {
  assert.deepEqual(A.KINNI_POSES, { wave: 'lavender', fuel: 'peach', celebrate: 'mint', rest: 'sky', curious: 'butter', nudge: 'rose' });
  for (const p of Object.keys(A.KINNI_POSES)) assert.ok(existsSync(new URL(`assets/kinni/kinni-${p}.webp`, SRC)), p);
  const k = A.kinni('celebrate', { size: 120 });
  assert.match(k, /class="kinni kinni--mint" style="--kinni-size:120px"/);
  assert.match(k, /src="assets\/kinni\/kinni-celebrate\.webp" width="102" height="102" alt="" aria-hidden="true"/);
  assert.equal(A.kinni('angry'), '');
});
test('art: the service worker caches the helper and the above-the-fold art', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes("'ui4/art.js'"));
  for (const f of ['assets/kinni/kinni-wave.webp', 'assets/3d/fire.webp']) assert.ok(sw.includes(`'${f}'`), f);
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
