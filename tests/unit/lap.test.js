// The Lap, part 1 (owner, 20 Dec 2026): shared look of buttons, tabs, chips, fields, switches and initials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('lap.css'), mono = read('mono.css');
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test('lap.css loads after mono.css and is kept for offline use', () => {
  const idx = read('index.html');
  assert.ok(idx.indexOf('href="lap.css?v=') > idx.indexOf('href="mono.css?v='));
  assert.match(read('sw.js'), /'lap\.css\?v=[\d.]+'/);
});
test('every person colour pair reads at 7:1 or better', () => {
  const pairs = [...css.matchAll(/kf-av\.kf-tint--(\w+)\{background:(#\w{6})!important;color:(#\w{6})!important\}/g)];
  assert.equal(pairs.length, 6);
  for (const [, n, bg, ink] of pairs) assert.ok(ratio(bg, ink) >= 7, `${n} ${ratio(bg, ink).toFixed(2)}`);
});
test('text colours pass AA on every ground they sit on; the field line passes 3:1', () => {
  const t = n => mono.match(new RegExp(`${n}:(#\\w{6});`))[1];
  for (const ink of ['--kf-text', '--kf-text-2', '--kf-text-3']) for (const bg of ['--kf-bg', '--kf-surface-1', '--kf-surface-3']) assert.ok(ratio(t(ink), t(bg)) >= 4.5, `${ink} on ${bg} ${ratio(t(ink), t(bg)).toFixed(2)}`);
  assert.ok(ratio('#716E68', t('--kf-bg')) >= 3);
});
test('tabs get a dot and no line; only value pickers fill in', () => {
  assert.match(css, /:is\(\.kx-tab,\.kx-subtab,\.kf-proftab\)>span::after\{[^}]*width:5px;height:5px/);
  assert.match(css, />\[aria-pressed="true"\]\{background:var\(--kf-text\)!important;color:var\(--kf-ink\)!important\}/);
});
test('text fields keep 16 px or more, so phones do not zoom in', () => {
  assert.match(css, /\.kf-field-box\)\{min-height:48px;[^}]*font:400 18px\/24px/);
  assert.match(css, /\.kf-searchbtn\)\{[^}]*font-size:16px!important/);
});
