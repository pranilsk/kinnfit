// D-41 helpers: plural(), cut(), ago(), fmtTime(), cleanBio uses cut().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plural, cut, ago, fmtTime, cleanBio } from '../../src/ui4/core/format.js';

test('plural: 0, 1, 2', () => {
  assert.equal(plural(0, 'day'), '0 days');
  assert.equal(plural(1, 'day'), '1 day');
  assert.equal(plural(2, 'day'), '2 days');
  assert.equal(plural(1, 'person', 'people'), '1 person');
  assert.equal(plural(3, 'person', 'people'), '3 people');
  assert.equal(plural(1200, 'day'), '1,200 days');
});
test('cut: never leaves half an emoji', () => {
  assert.equal(cut('abcdef', 3), 'abc');
  assert.equal(cut('abc', 10), 'abc');
  assert.equal(cut(null, 5), '');
  const s = 'a'.repeat(149) + '😀';
  const c = cut(s, 150);
  assert.equal(c.length, 149);
  assert.ok(!/[\uD800-\uDBFF]$/.test(c));
  assert.equal(cut('a😀', 3), 'a😀');
});
test('cleanBio does not split an emoji at 150', () => {
  const b = cleanBio('a'.repeat(149) + '😀😀');
  assert.ok(!/[\uD800-\uDBFF]$/.test(b));
  assert.equal(b.length, 149);
});
test('ago: minutes, hours, days, bad time', () => {
  const now = Date.now();
  assert.equal(ago(now - 10e3), 'now');
  assert.equal(ago(now - 5 * 60e3), '5m');
  assert.equal(ago(now - 3 * 3600e3), '3h');
  assert.equal(ago(now - 49 * 3600e3), '2d');
  assert.equal(ago(now - 3 * 864e5), '3d');
  assert.equal(ago(undefined), '');
  assert.equal(ago(NaN), '');
  assert.equal(ago(0), '');
});
test('fmtTime: bad number is a dash, not NaN:NaN', () => {
  assert.equal(fmtTime(65), '1:05');
  assert.equal(fmtTime(3661), '1:01:01');
  assert.equal(fmtTime(NaN), '--');
  assert.equal(fmtTime(undefined), '--');
  assert.equal(fmtTime(-5), '0:00');
});
