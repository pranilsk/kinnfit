// v4.4.1: one tap on the bottom bar always switches tab. The tab button must not shrink while pressed (a shrinking
// button moves its edges away from the finger, and the tap then lands on the empty bar), and its tap area must cover the
// whole bar height. Checked against the real numbers in style.css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const px = (re) => { const m = re.exec(css); assert.ok(m, 'missing: ' + re); return Number(m[1]); };

test('bottom bar: a pressed tab keeps its size; only the icon and label inside shrink', () => {
  assert.ok(css.includes('.kf-tabbar .is-tap,.kf-tab.is-tap{box-shadow:none!important;transform:none!important}'));
  assert.ok(css.includes('.kf-tabbar .kf-press:active{transform:none}'));
  assert.ok(css.includes('.kf-tabbar .is-tap>*,.kf-tabbar .kf-press:active>*{transform:scale(.88)'));
  // no rule anywhere scales the tab button itself any more
  assert.ok(!/\.kf-tab\.is-tap\{[^}]*scale\(/.test(css));
  assert.ok(!/\.kf-tabbar \.is-tap\{[^}]*scale\(/.test(css));
});

test('bottom bar: the tap area of every tab reaches the top and bottom of the bar', () => {
  const bar = px(/\.kf-tabbar\{[^}]*?height:(\d+)px/);
  const tab = px(/\.kf-tab\{[^}]*?height:(\d+)px/);
  const plus = px(/\.kf-tab-plus\{[^}]*?height:(\d+)px/);
  const m = /\.kf-tab::after,\.kf-tab-plus::after\{content:"";position:absolute;inset:-(\d+)px -(\d+)px\}/.exec(css);
  assert.ok(m, 'tap-area rule missing');
  const reach = Number(m[1]);
  assert.ok(reach >= (bar - tab) / 2, `tab area ${tab}+2*${reach} must cover bar ${bar}`);
  assert.ok(reach >= (bar - plus) / 2, `plus area ${plus}+2*${reach} must cover bar ${bar}`);
  assert.ok(/\.kf-tab\{position:relative\}/.test(css) && css.includes('.kf-tab-plus{position:relative}'), 'the area is anchored to its own button');
});
