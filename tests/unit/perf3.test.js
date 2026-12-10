// Speed programme phase 3: the always-on bars have no background blur; the tab bar keeps one light blur; post and chat
// photos decode off the main thread.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('3: page header, top bar, composer and reaction picker drop the blur; reduced transparency drops the tab bar blur', () => {
  const css = read('style.css'), tail = css.slice(css.lastIndexOf('Speed programme phase 3'));
  assert.ok(tail.includes('.k-page-head::before{-webkit-backdrop-filter:none;backdrop-filter:none;-webkit-mask-image:none;mask-image:none}'));
  assert.ok(tail.includes('.kf-nav,.kf-composer,.k-reactpick>.k-reacts{-webkit-backdrop-filter:none;backdrop-filter:none;background:color-mix(in srgb,var(--kf-bg) 94%,transparent)}'));
  assert.ok(tail.includes('@media (prefers-reduced-transparency:reduce){.kf-tabbar{-webkit-backdrop-filter:none;backdrop-filter:none'));
  const last = css.slice(css.lastIndexOf('.kf-tabbar{background:color-mix'));
  const blur = Number((last.match(/backdrop-filter:blur\((\d+)px\)/) || [])[1]);
  assert.ok(blur > 0 && blur <= 12, 'the tab bar blur is at most 12px');
});
test('3: feed and chat photos use decoding="async"', () => {
  assert.ok(read('ui4/feed.js').includes('loading="lazy" decoding="async" width="600" height="600"'));
  assert.ok(read('ui4/p4m.js').includes('alt="Photo" decoding="async" draggable="false"'));
});
