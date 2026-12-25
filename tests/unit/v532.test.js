// v5.3.2: bugs from the second experience audit (docs/audits/EXPERIENCE-AUDIT-2026-12-19.md) that the redesign won't touch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('streak: counted over two years, so 181 days is not cut to 180', async () => {
  const { streakInfo } = await import('../../src/ui4/progress.js');
  const d = k => { const x = new Date(Date.UTC(2026, 11, 19)); x.setUTCDate(x.getUTCDate() - k); return x.toISOString().slice(0, 10); };
  const logged = new Set(Array.from({ length: 300 }, (_, i) => d(i)));
  assert.equal(streakInfo(logged, d(0)).streak, 300, 'every one of 300 days counts');
  assert.ok(read('ui4/p6x.js').includes('for (let i = 0; i < 730; i++)'), 'the logged days are read two years back');
});

test('streak: Profile and your public card use the same streak as Track', () => {
  const a = read('app.js');
  assert.ok(a.includes("try{const ps=P6.passInfo();if(ps&&typeof ps.streak==='number')streak=ps.streak;}catch(e){} // v6.4.0"), 'activity() takes the Track streak (v6.4.0: the forgiving one)');
  assert.ok(a.includes('streak=activity().streak||0') && a.includes('P2.streakRingHTML(av(U.uid,myName(),88),streak)'), 'Profile reads activity().streak (v5.8.1: shown on the photo)');
});

test('sign-up: nothing to join means no "pick at least one" and an active Continue; Find your crew is marked optional', () => {
  const s = read('ui6/start.js');
  assert.ok(s.includes('const none = !j.loading && !j.nearLoading && !anyw.length && !near.length && !more.length;'));
  assert.ok(s.includes("act: none ? act('skip') : act('joingo'), state: j.busy ? 'loading' : none || (n && online2(H)) ? '' : 'disabled'"));
  assert.ok(s.includes("There are no communities to join yet. You can carry on and join one later."));
  assert.ok(s.includes('<p class="st-step">Optional · after step 3 of 3</p>'));
});

test('food: copy counts only copyable foods; future days cannot be picked', () => {
  const f = read('ui4/p3f.js');
  assert.ok(f.includes('const c = entriesOf(d).filter(e => foodOf(e.food)).length;'));
  assert.ok(f.includes(`day > t ? 'disabled aria-disabled="true"'`));
});

test('story viewer shows the day once; settings icon is a gear; "cheers" not "claps"', () => {
  const a = read('app.js');
  assert.ok(a.includes("return (rel||d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear())+', '+d.toLocaleTimeString("));
  const ic = read('ui4/icons.js'); assert.ok(ic.includes('settings: \'<path d="M12.22 2h-.44') && ic.includes('"settings":"<path d=\\"M12.22 2h-.44') && !ic.includes('M12 2.5V5.5M12 18.5V21.5'), 'both icon sets draw a gear, no sun left');
  assert.ok(read('ui4/p8.js').includes('Your first name, photo, posts, cheers and when you joined'));
});
