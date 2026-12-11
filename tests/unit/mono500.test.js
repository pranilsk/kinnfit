// v5.0 "Monochrome" redesign (Figma: Kinnfit Monochrome). Behaviour of the new pieces: brand, Track · Today, Cheer, tokens.
// Run with: node --test tests/unit/mono500.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('tokens: mono.css carries the Figma Ink palette and beats every earlier theme block', () => {
  const css = read('mono.css');
  assert.match(css, /html:root:root\{/);
  for (const [k, v] of [['--kf-bg', '#08080A'], ['--kf-surface-1', '#111214'], ['--kf-surface-2', '#18191C'], ['--kf-surface-3', '#1F2024'], ['--kf-line', '#27292D'], ['--kf-text', '#EDEEEF'], ['--kf-text-2', '#8E9198'], ['--kf-text-3', '#6B6E75'], ['--kf-icon', '#B4B7BC'], ['--kf-story-unseen', '#4C9EFF'], ['--kf-danger-mono', '#FF6B6B']]) assert.ok(css.includes(`${k}:${v};`), k);
  const idx = read('index.html');
  assert.ok(idx.indexOf('href="mono.css?v=') > idx.indexOf('href="style.css?v='), 'mono.css loads after style.css');
});

test('brand: lockup is the Lap mark plus the wordmark, decorative, in currentColor', async () => {
  const B = await import('../../src/ui4/brand.js');
  const l = B.kfLockup(22);
  assert.match(l, /^<span class="kf-lockup" aria-hidden="true"><svg class="kf-mark" width="24" height="24" viewBox="0 0 120 120"/);
  assert.ok(l.includes('<svg class="kf-word" height="22" width="79" viewBox="0 0 155 43" fill="currentColor"'));
  assert.ok(B.kfMark(40).includes('stroke="currentColor" stroke-width="14"'));
});

test('Track · Today: week runs Monday to Sunday with today, logged, missed and future days', async () => {
  const T = await import('../../src/ui4/trackday.js');
  const w = T.weekOf('2026-12-12', k => k === '2026-12-08' || k === '2026-12-12'); // a Saturday
  assert.deepEqual(w.map(d => d.date), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
  assert.deepEqual(w.map(d => d.state), ['missed', 'logged', 'missed', 'missed', 'missed', 'today', 'future']);
  assert.equal(w[5].logged, true);
  const h = T.weekDotsHTML(w);
  assert.equal((h.match(/class="kf-wdot is-/g) || []).length, 7);
  assert.ok(h.includes('Saturday, today, logged') && h.includes('Sunday, coming up'));
});

test('Track · Today: ring words and the goals ring count done goals', async () => {
  const T = await import('../../src/ui4/trackday.js');
  assert.equal(T.ringWords(3, 4), 'Nearly there');
  assert.equal(T.ringWords(4, 4), 'All done');
  assert.equal(T.ringWords(0, 4), 'Let’s get going');
  assert.equal(T.ringWords(1, 4), 'Good start');
  const html = T.trackTodayHTML({ week: [], tip: 'Protein is the last one.', goals: [
    { icon: 'dumbbell', label: 'Workout', value: 'Push day · 48 min', done: true },
    { icon: 'run', label: 'Move', value: '160 / 150 min', done: true },
    { icon: 'water', label: 'Water', value: '8 / 8', done: true },
    { icon: 'food', label: 'Protein', value: '82 / 110 g', done: false, pct: 0.75, addLabel: 'Log food', act: 'data-act="k3" data-k3="log" data-q="food"' }] });
  assert.ok(html.includes('<b>3/4</b>') && html.includes('Nearly there') && html.includes('Protein is the last one.'));
  assert.equal((html.match(/kf-goal-check/g) || []).length, 3);
  assert.ok(html.includes('style="width:75%"'), 'the open goal shows its progress');
  assert.ok(html.includes('aria-label="Protein: 82 / 110 g. Log food"') && html.includes('data-q="food"'));
});

test('Track · Today: Up next only when there is an event, and it is escaped', async () => {
  const T = await import('../../src/ui4/trackday.js');
  assert.equal(T.upNextHTML(null), '');
  const h = T.upNextHTML({ title: 'Sat 6 am · <b>5K</b>', sub: 'Cubbon Park · you’re going', act: 'data-act="k3" data-k3="clopen" data-id="h1"' });
  assert.ok(h.includes('Sat 6 am · &lt;b&gt;5K&lt;/b&gt;') && h.includes('data-k3="clopen"'));
});

test('Cheer: one pill, "Cheer · N" or "Cheered · N"; a second tap sends your current reaction so it is taken back', async () => {
  const F = await import('../../src/ui4/feed.js');
  const o = { myUid: 'me', online: true, face: () => '', when: () => 'now', name: id => ({ a: 'Rohan', b: 'Dev Kumar' })[id] || '' };
  const ev = { uid: 'u1', id: 'e1', name: 'Asha', at: 1, nc: 3, text: 'first sub-29 5K', kind: 'win', win: { type: 'run', dist: 5.2, sec: 1721 }, reactions: { a: '🔥', b: '💪' } };
  const h = F.feedCardHTML(ev, o);
  assert.match(h, /class="kf-cheer kf-press" data-act="k2" data-k2="react" data-uid="u1" data-id="e1" data-e="🔥" aria-pressed="false" aria-label="Cheer, 2"/);
  assert.ok(h.includes('>Cheer · 2<'));
  assert.ok(h.includes('Cheered by Rohan, Dev Kumar'));
  assert.ok(h.includes('>5.2 km</b><small>Distance') && h.includes('>28:41</b><small>Time') && h.includes('/km</b><small>Pace'));
  assert.ok(h.indexOf('kf-cheerbar') < h.indexOf('kf-pcap'), 'caption follows the cheer bar');
  const mine = F.feedCardHTML({ ...ev, reactions: { me: '👏', a: '🔥' } }, o);
  assert.match(mine, /data-e="👏" aria-pressed="true" aria-label="Cheered, 2"/);
  assert.ok(mine.includes('Cheered by you, Rohan'));
  const off = F.feedCardHTML(ev, { ...o, online: false });
  assert.ok(off.includes('Needs internet"') && off.includes('aria-disabled="true"'));
});

test('Create sheet tiles and the + use the press scale; reduced motion keeps everything short', () => {
  const css = read('mono.css');
  assert.ok(css.includes('.kf-press:active,') && css.includes('{transform:scale(.97)}'));
  assert.ok(css.includes('html.kf-create-open .kf-tab-plus svg{transform:rotate(45deg)}'));
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation-duration:100ms!important;transition-duration:100ms!important;animation-iteration-count:1!important\}\}/);
});
