// D-23 (swarm 2026-12-25, fix-ops): photos never use a canvas bigger than 4096 px a side, a failed encode (`data:,`) is refused,
// and a transparent picture is saved on white. The real app.js functions are lifted and run against a pretend canvas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as POST from '../../src/ui6/post.js';

const read = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf(to, i)); };
const src = read('app.js');
const code = lift(src, 'const PHOTO_HQ=', '// A stored photo made smaller') + lift(src, 'const POST_RATIO=1', '// ---- profile photo cropper');
const cropCode = lift(src, 'const jpegOk=', '\n') + lift(src, 'function cropResult()', '// Estimated 1-rep max');

// WebKit gives up (returns "data:,") on a canvas over 16,777,216 pixels; the pretend canvas does the same and remembers its biggest side.
function world(imgW, imgH, { alwaysFail = false } = {}) {
  const w = { maxSide: 0, fills: [], draws: [], canvases: [] };
  const canvas = () => {
    const cv = { width: 300, height: 150, ctx: null, getContext() { return this.ctx = { fillStyle: '', imageSmoothingQuality: '', fillRect: (...a) => w.fills.push({ style: cv.ctx.fillStyle, a, at: w.draws.length }), drawImage: (...a) => w.draws.push(a) }; },
      toDataURL() { w.maxSide = Math.max(w.maxSide, this.width, this.height); return alwaysFail || this.width * this.height > 16777216 ? 'data:,' : 'data:image/jpeg;base64,' + 'A'.repeat(1000); } };
    w.canvases.push(cv); return cv;
  };
  const ctx = { POST, document: { createElement: () => canvas(), getElementById: () => null }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    Image: class { set src(v) { this.naturalWidth = imgW; this.naturalHeight = imgH; setTimeout(() => this.onload()); } }, Math, Error, Promise, setTimeout, w };
  vm.runInNewContext(code + '\nthis.shrinkImage = shrinkImage; this.bestFit = bestFit;', ctx);
  return { w, ctx };
}
const file = { type: 'image/png' };

test('D-23: a 24 MP (6000x6000) photo cropped to a square never makes a canvas over 4096 px and comes out as a JPEG', async () => {
  const { w, ctx } = world(6000, 6000);
  const d = await ctx.shrinkImage(file, { hq: true, ratio: 1 });
  assert.match(d, /^data:image\/jpeg/);
  assert.ok(w.maxSide <= 4096, 'biggest canvas side ' + w.maxSide);
  for (const cv of w.canvases) assert.ok(cv.width <= 4096 && cv.height <= 4096, cv.width + 'x' + cv.height);
});
test('D-23: an enormous picture (12000x9000) with no crop is stepped down inside the 4096 limit too', async () => {
  const { w, ctx } = world(12000, 9000);
  await ctx.shrinkImage(file, { hq: true, full: true });
  for (const cv of w.canvases) assert.ok(cv.width <= 4096 && cv.height <= 4096, cv.width + 'x' + cv.height);
});
test('D-23: when the encoder answers "data:," the photo is refused with an error, not saved', async () => {
  const { ctx } = world(1000, 1000, { alwaysFail: true });
  await assert.rejects(ctx.shrinkImage(file, { hq: true }), /image/i);
  await assert.rejects(ctx.shrinkImage(file, { max: 256, square: true }), /image/i);
});
test('D-23: the picture is painted on white before the JPEG is made (transparent PNGs are not black)', async () => {
  const { w, ctx } = world(800, 600);
  await ctx.shrinkImage(file, { hq: true });
  const last = w.canvases[w.canvases.length - 1];
  assert.ok(w.fills.some((f) => f.style === '#fff' && f.at === 0), 'white fill happens before the first draw');
  assert.ok(last.width > 0);
});
test('D-23: cropResult refuses "data:," and anything that is not a JPEG', () => {
  const mk = (out) => { const ctx = { document: { getElementById: () => ({ toDataURL: () => out }) } }; vm.runInNewContext(cropCode + '\nthis.cropResult = cropResult;', ctx); return ctx.cropResult(); };
  assert.equal(mk('data:,'), null);
  assert.equal(mk('data:image/png;base64,AAAA'), null);
  assert.match(mk('data:image/jpeg;base64,AAAA'), /^data:image\/jpeg/);
});
