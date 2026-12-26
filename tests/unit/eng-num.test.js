// D-14: num() reads "1,200" as 1200, "72,4" as 72.4, and refuses anything with extra text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { num, int } from '../../src/ui4/core/format.js';

test('num: comma as thousands separator', () => {
  assert.equal(num('1,200'), 1200);
  assert.equal(num('1,200,000'), 1200000);
  assert.equal(num('1,200.5'), 1200.5);
});
test('num: decimal comma and plain numbers', () => {
  assert.equal(num('72,4'), 72.4);
  assert.equal(num('72.4'), 72.4);
  assert.equal(num(' 85 '), 85);
  assert.equal(num(7), 7);
  assert.equal(num('-3'), -3);
  assert.equal(num('.5'), 0.5);
});
test('num: trailing text, times and exponents are NaN', () => {
  for (const v of ['12abc', '7:30', '1e3', '', null, undefined, 'abc', '1,2,3', '12 kg'])
    assert.ok(Number.isNaN(num(v)), String(v));
});
test('int: whole numbers only', () => {
  assert.equal(int('1,200'), 1200);
  assert.equal(int('5'), 5);
  assert.ok(Number.isNaN(int('5.5')));
  assert.ok(Number.isNaN(int('1e3')));
  assert.ok(Number.isNaN(int('72,4')));
  assert.ok(Number.isNaN(int('x')));
});
