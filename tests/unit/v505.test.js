// v5.0.5 (16 Dec 2026, owner: "there are certain things which are not working"): found by using the app against the real rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phrase } from '../../src/ui4/alerts.js';
import { changeEvent, evOf } from '../../src/ui4/kclub.js';
import { closeFriendsPage } from '../../src/ui4/feed.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('Inbox rows for group invites and plans say what happened, not only a name', () => {
  assert.equal(phrase({ kind: 'group_invite', text: 'Run squad' }), 'invited you to join Run squad');
  assert.equal(phrase({ kind: 'group_invite' }), 'invited you to a group');
  assert.equal(phrase({ kind: 'plan_new', text: 'Morning run' }), 'made a plan: Morning run');
  assert.equal(phrase({ kind: 'plan_change', text: 'Morning run' }), 'changed a plan: Morning run');
  assert.equal(phrase({ kind: 'plan_cancel', text: 'Morning run' }), 'cancelled a plan: Morning run');
  assert.equal(phrase({ kind: 'plan_cancel' }), 'cancelled a plan');
});

test('a community event list follows an edited or cancelled event', () => {
  const t = Date.UTC(2026, 11, 17, 1, 30), H = 36e5;
  const list = [evOf({ id: 'a', title: 'Sunday jog', when: t }), evOf({ id: 'b', title: 'Hike', when: t + 5 * H })];
  const named = changeEvent(list, 'a', { title: 'Sunday easy jog', when: t });
  assert.deepEqual(named.map(e => e.title), ['Sunday easy jog', 'Hike']);
  assert.deepEqual(Object.keys(named[0]).sort(), ['id', 'title', 'when'], 'only the three fields the rules accept');
  assert.ok(named[0].when instanceof Date);
  assert.deepEqual(changeEvent(list, 'a', { title: 'Sunday jog', when: t + 9 * H }).map(e => e.id), ['b', 'a'], 'a later time moves it down');
  assert.deepEqual(changeEvent(list, 'a', null).map(e => e.id), ['b'], 'cancelled: off the list');
  assert.equal(changeEvent(list, 'a', { title: 'Sunday jog', when: t }), null, 'nothing changed: no write');
  assert.equal(changeEvent(list, 'zzz', null), null, 'not on this list');
  assert.equal(changeEvent(undefined, 'a', null), null);
  const p5x = read('ui4/p5x.js');
  assert.ok(p5x.includes('await REG.syncKClubEvent(h.id, Object.assign({}, h, cs.byId[h.id]))'), 'called after an edit');
  assert.ok(p5x.includes('await REG.syncKClubEvent(h.id, null)'), 'called after a cancel');
});

test('Back on Close friends returns to where it was opened', () => {
  const html = closeFriendsPage({ face: () => '', friends: [], close: [], muted: [], offline: false });
  assert.match(html, /data-k2="closeback" aria-label="Back"/);
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("case 'closeback': view().sheet=(sh&&sh.from)||null;"));
  assert.ok(p2.includes("if(sh&&sh.type==='achieve') A.readWinForm(); view().sheet={type:'k2close'"), 'a post being written is kept');
});

test('a new caption also updates the Discover copy, and deleting a post that was never on Discover shows no error', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes('await syncDiscoverText(sh.id,text)'));
  assert.ok(p2.includes('patchEv(sh.uid,sh.id,{text});')&&p2.includes('patchEv(sh.uid,sh.id,{aud:sh.aud});'), 'every copy of the post on screen changes');
  assert.ok(p2.includes("await A.fb.update('discover/'+pid,{text})"));
  assert.ok(p2.includes('if(!isDenied(e)) /* v5.0.5: refused = there was no copy */ A.toast('));
});

test('commenting again too soon on a stranger\'s post says to wait, and deleting a comment lowers the count on Discover posts', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes('You can comment here again in about 30 seconds. Your text is kept.'));
  assert.ok(p2.includes('if(stranger){ strangerAt[key]=Date.now();')); // v6.2.0 (SP-P2): the same stamp, now also remembered for account deletion
  assert.ok(p2.includes('if(ev&&n&&ev.nc===n){ ev.nc=n-1;'));
  assert.ok(p2.includes('commit:go}'), 'also when the delete is finished early');
});

test('no event read asks for more than the rules allow (50), and the data download includes events', () => {
  const rules = read('firestore.rules'), app = read('app.js');
  assert.ok(rules.includes('request.query.limit <= 50 && me() in resource.data.going'));
  for (const f of ['app.js', 'ui4/p5x.js', 'ui4/p5.js', 'ui4/p8.js']) {
    for (const m of read(f).matchAll(/list\('huddles',[^\n]*?limit: ?(\d+)/g)) assert.ok(+m[1] <= 50, f + ' asks for ' + m[1]);
  }
  assert.ok(app.includes('myHuddles=await P5.exportEvents()'));
});

test('my challenge score is saved before the leaderboard opens, and a group of one is "1 member"', () => {
  const p6x = read('ui4/p6x.js');
  assert.ok(p6x.includes('await syncScores().catch(() => {}); return id;'));
  assert.ok(read('ui4/p6.js').includes('if (!id) return; X.loadScores(id, true);'));
  assert.ok(read('ui4/p4m.js').includes("(c.members.length === 1 ? ' member' : ' members')"));
});

test('the join date in my stats is never "NaN-NaN-NaN" when the account record was made a moment ago', () => {
  assert.ok(read('app.js').includes('joined:+u.createdAt>0?dayKey(+u.createdAt):today()'), 'a server time that is not known yet counts as today');
});

test('People you may know also has people from my communities and groups, private accounts included, never someone I know or hid', async () => {
  const { sharedPeople, suggestRowHTML } = await import('../../src/ui4/discover.js');
  const clubs = [{ name: 'Joggers', members: [{ id: 'me', name: 'Me' }, { id: 'a', name: 'Asha' }, { id: 'b', name: 'Bilal' }, { id: 'f', name: 'Friend' }, { id: 'x', name: 'Hidden' }] }];
  const groups = [{ name: 'Run squad', members: ['me', 'b', 'c', 'p', 'noname'], names: { b: 'Bilal', c: 'Chen', p: 'Pending' } }];
  const l = sharedPeople(clubs, groups, { me: 'me', friends: ['f'], pending: ['p'], dismissed: ['x'] });
  assert.deepEqual(l.map(p => p.uid), ['b', 'a', 'c'], 'two shared places come first');
  const h = suggestRowHTML([], { people: l, cards: {}, pubs: {}, face: () => '', online: true });
  assert.match(h, /People you may know/); assert.match(h, /In Joggers/); assert.match(h, /In Run squad/);
});
test('suggestions show on Kin when I have friends, with no limit on how many friends, and read the card first', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(!p2.includes("(so.friends||[]).length>=5"), 'people with 5 friends or more get suggestions too');
  assert.match(p2, /cardsH\.slice\(0,2\)\.join\(''\)\}<\/div>\$\{sug\}/);
  assert.ok(p2.includes('card(p.uid).away!==true'), 'away or blocked-me people are left out');
});

test('the test gate runs every unit test file', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('./', import.meta.url), pkg = readFileSync(new URL('../../package.json', import.meta.url), 'utf8');
  assert.deepEqual(readdirSync(dir).filter(f => f.endsWith('.test.js') && !pkg.includes('tests/unit/' + f)), []);
});
