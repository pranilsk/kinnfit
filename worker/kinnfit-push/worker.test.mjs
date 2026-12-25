// Offline end-to-end test of the patched Worker (worker.js) with fake KV, D1, Firestore, Google keys and push service.
// Nothing leaves this machine and no real key is used: the keys are generated here. Run: node --test worker/kinnfit-push/worker.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { topicOf, readCapped } from './worker.js';

const subtle = globalThis.crypto.subtle;
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const ORIGIN = 'https://kinnfit.com';

// ---- fake Google token keys: sign real RS256 JWTs the Worker will accept ----
const rsa = await subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const rsaJwk = await subtle.exportKey('jwk', rsa.publicKey);
async function tokenFor(uid) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1' }));
  const p = b64u(JSON.stringify({ aud: 'kinn-d90ff', iss: 'https://securetoken.google.com/kinn-d90ff', sub: uid, iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 3000 }));
  const sig = await subtle.sign('RSASSA-PKCS1-v1_5', rsa.privateKey, new TextEncoder().encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(sig);
}
const uidOf = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub;

// ---- fake VAPID key (generated, never real) and fake phones ----
const vapidPair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const VAPID_JWK = JSON.stringify(await subtle.exportKey('jwk', vapidPair.privateKey));
async function phone(name) {
  const k = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  return { endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, keys: { p256dh: b64u(await subtle.exportKey('raw', k.publicKey)), auth: b64u(crypto.getRandomValues(new Uint8Array(16))) } };
}

// ---- fake KV and D1 ----
const kvMap = new Map();
const SUBS = { get: async (k) => kvMap.get(k) ?? null, put: async (k, v) => { kvMap.set(k, v); }, delete: async (k) => { kvMap.delete(k); } };
const sql = []; let rows = [];
const announced = new Map();   // D-13: the fake `announced` table (key -> time)
const DB = { prepare: (q) => ({ run: async () => { sql.push({ q, a: [] }); return {}; }, bind: (...a) => ({
  run: async () => { sql.push({ q, a }); if (/INSERT OR REPLACE INTO announced/.test(q)) announced.set(a[0], a[1]); if (/DELETE FROM announced WHERE at < \?/.test(q)) for (const [k, t] of announced) if (t < a[0]) announced.delete(k); return {}; },
  all: async () => /FROM announced/.test(q) ? { results: announced.has(a[0]) && announced.get(a[0]) > a[1] ? [{ at: announced.get(a[0]) }] : [] } : { results: rows } }) }) };
// SEND_DETAIL: test-only switch so the older tests can still read how many phones were reached. Production leaves it unset,
// and the v4.4.0 test below checks the plain answer.
const env = { VAPID_JWK, SUBS, DB, SEND_DETAIL: '1', DEV_ORIGIN: 'http://localhost:4173' };

// ---- fake Firestore: the same idea as the rules, a document is readable only by the people named in `canRead` ----
let pushStatus = null;    // test switch: (url) => status the fake push service answers with
const docs = new Map();   // path -> { data, canRead(uid) }
const pushes = [];        // every request the Worker made to a push service: { endpoint, urgency }
const fv = (v) => typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v }
  : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: { values: v.map(fv) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fv(x)])) } };
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes('securetoken@system.gserviceaccount.com')) return Response.json({ keys: [{ kid: 'k1', n: rsaJwk.n, e: rsaJwk.e }] });
  if (url.startsWith('https://firestore.googleapis.com/')) {
    const path = decodeURIComponent(url.split('/documents/')[1]);
    const d = docs.get(path), uid = uidOf(String(init.headers.Authorization).replace('Bearer ', ''));
    if (!d) return new Response('{}', { status: 404 });
    if (!d.canRead(uid)) return new Response('{}', { status: 403 });
    return Response.json({ fields: fv(d.data).mapValue.fields });
  }
  if (url.startsWith('https://fcm.googleapis.com/')) { pushes.push({ endpoint: url, urgency: init.headers.Urgency }); return new Response(null, { status: pushStatus ? pushStatus(url) : 201 }); }
  throw new Error('unexpected fetch ' + url);
};

async function call(path, body, uid, extra = {}) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  const res = await worker.fetch(new Request('https://push.kinnfit.com' + path, { method: 'POST', headers: { Origin: ORIGIN, Authorization: 'Bearer ' + await tokenFor(uid), 'Content-Type': 'application/json', ...extra }, body: raw }), env, {});
  return { status: res.status, json: await res.json() };
}
const rec = (uid) => JSON.parse(kvMap.get('u:' + uid) || 'null');
const reset = () => { announced.clear(); kvMap.clear(); docs.clear(); pushes.length = 0; sql.length = 0; rows = []; };
const future = (ms) => new Date(Date.now() + ms);

test('/sub stores the alerts the app sends (validated), /status adds the time zone, a 3.x /sub without alerts keeps them', async () => {
  reset(); const p = await phone('bob1');
  const alerts = { off: ['chal', 'nonsense'], mute: { alice: 0, carol: Date.now() + 60000, 'bad id!': 0 }, quiet: { from: '22:00', to: '07:00' }, pause: 0, evil: 'x'.repeat(100) };
  const r = await call('/sub', { sub: p, off: ['msg', 'zzz'], alerts }, 'bob');
  assert.equal(r.status, 200);
  const a = rec('bob');
  assert.deepEqual(a.off, ['msg']);
  assert.deepEqual(a.alerts, { off: ['chal'], mute: { alice: 0, carol: alerts.mute.carol }, quiet: { from: '22:00', to: '07:00' }, pause: 0 });
  await call('/status', { day: '2026-12-03', tz: 330, lim: 2, alerts }, 'bob');
  assert.equal(rec('bob').alerts.tz, 330);
  // a 3.x phone re-subscribes without `alerts`: stored alerts stay
  await call('/sub', { sub: await phone('bob2'), off: [] }, 'bob');
  assert.equal(rec('bob').alerts.tz, 330); assert.deepEqual(rec('bob').alerts.off, ['chal']); assert.equal(rec('bob').subs.length, 2);
  // /status with no registered phone does not create a KV entry
  await call('/status', { day: '2026-12-03', tz: 330, alerts }, 'nophone');
  assert.equal(rec('nophone'), null);
});

test('size and shape limits: body over 16 KB is refused, alerts over 8 KB are refused, junk bodies are 400', async () => {
  reset();
  assert.equal((await call('/sub', 'x'.repeat(20000), 'bob')).status, 413);
  assert.equal((await call('/sub', 'null', 'bob')).status, 400);
  assert.equal((await call('/sub', '[1]', 'bob')).status, 400);
  const huge = {}; for (let i = 0; i < 150; i++) huge['x'.repeat(70) + i] = 0;
  assert.equal((await call('/sub', { sub: await phone('b'), alerts: { mute: huge } }, 'bob')).status, 400);
  assert.equal(rec('bob'), null);
});

async function chatMsg(from, to, id) {
  const chat = [from, to].sort().join('_');
  docs.set(`chats/${chat}/messages/${id}`, { data: { from, text: 'hello there', at: new Date() }, canRead: (u) => u === from || u === to });
  docs.set(`chats/${chat}`, { data: { members: [from, to], type: 'dm', names: { [from]: from, [to]: to } }, canRead: (u) => u === from || u === to });
  return { t: 'msg', chat, msg: id };
}

test('a muted sender is not pushed, an unmuted one is; the reply is the same shape; legacy off and group off still block', async () => {
  reset();
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: { alice: 0 }, quiet: null, pause: 0 } }, 'bob');
  const muted = await call('/send', await chatMsg('alice', 'bob', 'm1'), 'alice');
  assert.equal(muted.status, 200); assert.equal(pushes.length, 0);
  const ok = await call('/send', await chatMsg('carol', 'bob', 'm2'), 'carol');
  assert.equal(ok.status, 200); assert.equal(ok.json.sent, 1); assert.equal(pushes.length, 1); assert.equal(pushes[0].urgency, 'high');
  // group "chats" switched off
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: ['chats'], mute: {}, quiet: null, pause: 0 } }, 'bob');
  await call('/send', await chatMsg('carol', 'bob', 'm3'), 'carol'); assert.equal(pushes.length, 1);
  // legacy list only (a 3.x phone)
  await call('/sub', { sub: await phone('bob'), off: ['msg'] }, 'bob');
  await call('/unsub', { all: true }, 'nobody');
  await call('/send', await chatMsg('carol', 'bob', 'm4'), 'carol'); assert.equal(pushes.length, 1);
  // quiet hours in the recipient's zone, paused
  const mnow = Math.floor(Date.now() / 60000), local = (tz) => ((mnow + tz) % 1440 + 1440) % 1440, hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const tz = 330, quiet = { from: hhmm((local(tz) + 1430) % 1440), to: hhmm((local(tz) + 10) % 1440) };   // a window that surrounds "now" and crosses midnight when needed
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: {}, quiet, pause: 0 } }, 'bob');
  await call('/status', { day: '2026-12-03', tz, alerts: { off: [], mute: {}, quiet, pause: 0 } }, 'bob');
  await call('/send', await chatMsg('carol', 'bob', 'm5'), 'carol'); assert.equal(pushes.length, 1, 'quiet hours');
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: Date.now() + 60000 } }, 'bob');
  await call('/send', await chatMsg('carol', 'bob', 'm6'), 'carol'); assert.equal(pushes.length, 1, 'paused');
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'bob');
  await call('/send', await chatMsg('carol', 'bob', 'm7'), 'carol'); assert.equal(pushes.length, 2, 'all clear');
});

function club(over = {}, det = {}) {
  docs.set('huddles/h1', { data: Object.assign({ v: 2, by: 'host', byName: 'Hema', title: 'Sunrise run', status: 'on', when: future(3600e3), n: 2 }, over), canRead: () => true });
  // like the rules: the private detail is readable by the host and the people going only
  const d = Object.assign({ by: 'host', going: ['host', 'joiner'], names: { host: 'Hema', joiner: 'Jo' } }, det);
  docs.set('huddles/h1/private/detail', { data: d, canRead: (u) => u === d.by || d.going.includes(u) });
}
test('Club notices on a v4 Club: recipients come from huddles/{id}/private/detail, read with the sender login; strangers get nothing', async () => {
  reset(); club();
  for (const u of ['host', 'joiner', 'stranger']) await call('/sub', { sub: await phone(u), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, u);
  const join = await call('/send', { t: 'hjoin', h: 'h1' }, 'joiner');
  assert.equal(join.status, 200); assert.equal(join.json.sent, 1); assert.ok(pushes.at(-1).endpoint.endsWith('/host'));
  const ok = await call('/send', { t: 'hok', h: 'h1', to: 'joiner' }, 'host');
  assert.equal(ok.json.sent, 1); assert.ok(pushes.at(-1).endpoint.endsWith('/joiner'));
  const n = pushes.length;
  assert.equal((await call('/send', { t: 'hjoin', h: 'h1' }, 'stranger')).status, 403);           // cannot read the detail: rules say no
  assert.equal((await call('/send', { t: 'hok', h: 'h1', to: 'stranger' }, 'host')).status, 403);   // stranger is not in going
  assert.equal((await call('/send', { t: 'hok', h: 'h1', to: 'host' }, 'joiner')).status, 403);     // only the host lets people in
  assert.equal((await call('/send', { t: 'hok', h: 'h1', to: 'stranger' }, 'stranger')).json.people, 0);   // naming yourself is a no-op
  assert.equal(pushes.length, n);
  // a Club the host cancelled sends nothing
  club({ status: 'off' }); assert.equal((await call('/send', { t: 'hjoin', h: 'h1' }, 'joiner')).status, 403);
});
test('v4.2.10 Club chat (hmsg): everyone going and the host get the message, read with the sender login; strangers and old messages get nothing', async () => {
  reset(); club({}, { going: ['host', 'joiner', 'third'], names: { host: 'Hema', joiner: 'Jo', third: 'Tia' } });
  const going = (u) => ['host', 'joiner', 'third'].includes(u);
  docs.set('huddles/h1/messages/m1', { data: { from: 'joiner', text: 'On my way', at: new Date() }, canRead: going });
  docs.set('huddles/h1/messages/old', { data: { from: 'joiner', text: 'old', at: new Date(Date.now() - 3600e3) }, canRead: going });
  for (const u of ['host', 'joiner', 'third', 'stranger']) await call('/sub', { sub: await phone(u), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, u);
  const r = await call('/send', { t: 'hmsg', h: 'h1', m: 'm1' }, 'joiner');
  assert.equal(r.status, 200); assert.equal(r.json.sent, 2);
  assert.deepEqual(pushes.slice(-2).map((p) => p.endpoint.split('/').pop()).sort(), ['host', 'third']);   // never the sender
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1', m: 'm1' }, 'joiner')).json.sent, 0);          // the same message twice: one ping
  const n = pushes.length;
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1', m: 'm1' }, 'third')).status, 403);   // not their message
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1', m: 'm1' }, 'stranger')).status, 403); // cannot read Club chat: rules say no
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1', m: 'old' }, 'joiner')).status, 403);  // too old
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1' }, 'joiner')).status, 400);            // 4.2.9 app sent no message id
  club({ status: 'off' }, { going: ['host', 'joiner', 'third'] });
  assert.equal((await call('/send', { t: 'hmsg', h: 'h1', m: 'm1' }, 'joiner')).status, 403);  // cancelled Club
  assert.equal(pushes.length, n);
});
test('Club ask on a v4 Club still works (host from the public summary) and honours the host switches', async () => {
  reset(); club(); docs.set('huddles/h1/asks/asker', { data: { name: 'Asha', at: new Date() }, canRead: (u) => u === 'asker' || u === 'host' });
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: ['plans'], mute: {}, quiet: null, pause: 0 } }, 'host');
  assert.equal((await call('/send', { t: 'hask', h: 'h1' }, 'asker')).json.sent, 0);              // plans group off: no ping
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: [], mute: { asker: 0 }, quiet: null, pause: 0 } }, 'host');
  reset(); club(); docs.set('huddles/h1/asks/asker2', { data: { name: 'Ari', at: new Date() }, canRead: (u) => u === 'asker2' || u === 'host' });
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: [], mute: { asker2: 0 }, quiet: null, pause: 0 } }, 'host');
  assert.equal((await call('/send', { t: 'hask', h: 'h1' }, 'asker2')).json.sent, 0);             // muted asker: no ping
});
test('old-shape (3.x) Clubs keep working from the public going list; 3.x clients are unaffected', async () => {
  reset();
  docs.set('huddles/old', { data: { by: 'host', byName: 'Hema', title: 'Old club', status: 'on', when: future(3600e3), going: ['host', 'joiner'], names: { joiner: 'Jo' } }, canRead: () => true });
  await call('/sub', { sub: await phone('host'), off: [] }, 'host');
  assert.equal((await call('/send', { t: 'hjoin', h: 'old' }, 'joiner')).json.sent, 1);
  assert.equal((await call('/send', { t: 'hjoin', h: 'old' }, 'stranger')).status, 403);
});

test('/unsub {all:true} deletes the whole KV entry (alerts included) and the reminder row; one endpoint leaves the rest', async () => {
  reset();
  const a = await phone('d1'), b = await phone('d2');
  const al = { off: ['chal'], mute: { x: 0 }, quiet: { from: '22:00', to: '07:00' }, pause: 0 };
  await call('/sub', { sub: a, off: [], alerts: al }, 'bob'); await call('/sub', { sub: b, off: [], alerts: al }, 'bob');
  await call('/unsub', { endpoint: a.endpoint }, 'bob');
  assert.equal(rec('bob').subs.length, 1); assert.deepEqual(rec('bob').alerts.off, ['chal']);
  const r = await call('/unsub', { all: true }, 'bob');
  assert.equal(r.json.devices, 0); assert.equal(kvMap.has('u:bob'), false);
  assert.ok(sql.some((s) => /DELETE FROM rem WHERE uid = \?/.test(s.q) && s.a[0] === 'bob'));
});

test('reminders (cron) follow pause, Reminders switch and quiet hours; stale reminder rows are purged', async () => {
  reset();
  const now = Date.now(), utcMin = Math.floor(now / 60000) % 1440;
  const tz = (((480 - utcMin) % 1440) + 1440 + 720) % 1440 - 720;   // a zone where the local time is about 08:00 (the morning slot)
  const mk = () => ({ uid: 'bob', name: 'Bob', tz, lim: 2, day: '', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: now - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: now - 3600e3 });
  const run = async () => { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); };
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'bob');
  const set = (al) => kvMap.set('u:bob', JSON.stringify(Object.assign(rec('bob'), { alerts: al })));
  const quiet = { from: '07:00', to: '09:30' };
  for (const [al, expect, why] of [
    [{ off: ['rem'], mute: {}, quiet: null, pause: 0 }, 0, 'Reminders switched off'],
    [{ off: [], mute: {}, quiet: null, pause: now + 600e3 }, 0, 'paused'],
    [{ off: [], mute: {}, quiet, pause: 0 }, 0, 'quiet hours'],
    [{ off: [], mute: {}, quiet: null, pause: 0 }, 1, 'nothing in the way']
  ]) { rows = [mk()]; pushes.length = 0; set(al); await run(); assert.equal(pushes.length, expect, why); }
  assert.ok(sql.some((s) => /DELETE FROM rem WHERE opened < \?/.test(s.q)));
});

test('v4.2.10 time zone: UTC+0 (tz 0) is a real zone, not "missing"; only a missing zone falls back to India', async () => {
  const { tzOf } = await import('./worker.js');
  assert.equal(tzOf({ tz: 0 }), 0);
  assert.equal(tzOf({ tz: -300 }), -300);
  assert.equal(tzOf({ tz: 330 }), 330);
  assert.equal(tzOf({}), 330);
  assert.equal(tzOf({ tz: null }), 330);
  assert.equal(tzOf({ tz: 'x' }), 330);
  const { readFileSync } = await import('node:fs');
  assert.ok(!/tz \|\| 330/.test(readFileSync(new URL('./worker.js', import.meta.url), 'utf8')), 'no `tz || 330` left');
});

test('v4.2.10 Club chat: a person you blocked in the same Club does not reach your phone; a burst of messages pings once per 30 s', async () => {
  // its own Club (h2): the Worker remembers pings per Club for 30 s, and the earlier test already pinged h1
  reset();
  const going = (u) => ['host', 'joiner', 'third'].includes(u);
  docs.set('huddles/h2', { data: { v: 2, by: 'host', byName: 'Hema', title: 'Evening ride', status: 'on', when: future(3600e3), n: 3 }, canRead: () => true });
  docs.set('huddles/h2/private/detail', { data: { by: 'host', going: ['host', 'joiner', 'third'], names: { host: 'Hema', joiner: 'Jo', third: 'Tia' } }, canRead: going });
  for (const id of ['a', 'b']) docs.set('huddles/h2/messages/' + id, { data: { from: 'joiner', text: 'hi ' + id, at: new Date() }, canRead: going });
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: [], mute: { joiner: 0 }, quiet: null, pause: 0 } }, 'host');   // host blocked joiner
  await call('/sub', { sub: await phone('third'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'third');
  const r = await call('/send', { t: 'hmsg', h: 'h2', m: 'a' }, 'joiner');
  assert.equal(r.json.sent, 1); assert.ok(pushes.at(-1).endpoint.endsWith('/third'));
  assert.equal((await call('/send', { t: 'hmsg', h: 'h2', m: 'b' }, 'joiner')).json.sent, 0);   // second message within 30 s: no new ping
});

test('v4.2.10 Club chat: the host can send, old-shape Clubs work, and the Plans and events switch silences it', async () => {
  reset();
  const going = (u) => ['host', 'joiner'].includes(u);
  const mk = (id, extra = {}) => {
    docs.set('huddles/' + id, { data: Object.assign({ v: 2, by: 'host', byName: 'Hema', title: 'Club ' + id, status: 'on', when: future(3600e3), n: 2 }, extra), canRead: () => true });
    if (extra.v !== 1) docs.set(`huddles/${id}/private/detail`, { data: { by: 'host', going: ['host', 'joiner'], names: { joiner: 'Jo' } }, canRead: going });
  };
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'host');
  await call('/sub', { sub: await phone('joiner'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'joiner');
  // host sends: the joiner gets it, with the host's name
  mk('h3'); docs.set('huddles/h3/messages/x', { data: { from: 'host', text: 'Start at 6', at: new Date() }, canRead: going });
  assert.equal((await call('/send', { t: 'hmsg', h: 'h3', m: 'x' }, 'host')).json.sent, 1); assert.ok(pushes.at(-1).endpoint.endsWith('/joiner'));
  // old-shape Club (no private detail): going and names on the Club itself
  docs.set('huddles/h4', { data: { by: 'host', byName: 'Hema', title: 'Old', status: 'on', when: future(3600e3), going: ['host', 'joiner'], names: { joiner: 'Jo' } }, canRead: () => true });
  docs.set('huddles/h4/messages/y', { data: { from: 'joiner', text: 'hi', at: new Date() }, canRead: going });
  assert.equal((await call('/send', { t: 'hmsg', h: 'h4', m: 'y' }, 'joiner')).json.sent, 1); assert.ok(pushes.at(-1).endpoint.endsWith('/host'));
  // host switched off Plans and events: no ping
  await call('/sub', { sub: await phone('host'), off: [], alerts: { off: ['plans'], mute: {}, quiet: null, pause: 0 } }, 'host');
  mk('h5'); docs.set('huddles/h5/messages/z', { data: { from: 'joiner', text: 'hey', at: new Date() }, canRead: going });
  assert.equal((await call('/send', { t: 'hmsg', h: 'h5', m: 'z' }, 'joiner')).json.sent, 0);
});

test('speed 6.1: at most 25 people are handled at once, and every one gets their turn', async () => {
  const { pool, REM_PARALLEL } = await import('./worker.js');
  let live = 0, peak = 0; const done = [];
  await pool(Array.from({ length: 80 }, (_, i) => i), REM_PARALLEL, async (x) => { live++; peak = Math.max(peak, live); await new Promise((r) => setTimeout(r, 1)); live--; done.push(x); });
  assert.equal(REM_PARALLEL, 25); assert.ok(peak <= 25 && peak > 1, 'peak ' + peak); assert.equal(done.length, 80);
});
test('speed 6.1: reminder-row updates go to D1 in one batch (not one write per person)', async () => {
  reset();
  const now = Date.now(), utcMin = Math.floor(now / 60000) % 1440;
  const tz = (((480 - utcMin) % 1440) + 1440 + 720) % 1440 - 720;
  const mk = (uid) => ({ uid, name: uid, tz, lim: 2, day: '', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: now - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: now - 3600e3 });
  for (const u of ['p1', 'p2', 'p3']) await call('/sub', { sub: await phone(u), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, u);
  rows = ['p1', 'p2', 'p3'].map(mk); pushes.length = 0;
  const batches = []; DB.batch = async (st) => { batches.push(st.length); };
  try { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); }
  finally { delete DB.batch; }
  assert.equal(pushes.length, 3, 'all three reminded');
  assert.deepEqual(batches, [3], 'one batch with the three updates');
  assert.ok(!sql.some((s) => /^UPDATE rem SET (sday|cb)/.test(s.q)), 'no single sent-mark writes'); // D-08: the small `last` stamp before each push is a single write by design
});

test('speed 6.1 (review): one person failing does not stop the others or lose their "sent" mark', async () => {
  reset();
  const now = Date.now(), utcMin = Math.floor(now / 60000) % 1440;
  const tz = (((480 - utcMin) % 1440) + 1440 + 720) % 1440 - 720;
  const mk = (uid) => ({ uid, name: uid, tz, lim: 2, day: '', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: now - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: now - 3600e3 });
  for (const u of ['q1', 'q3']) await call('/sub', { sub: await phone(u), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, u);
  rows = ['q1', 'q2', 'q3'].map(mk); pushes.length = 0;
  const get0 = SUBS.get; SUBS.get = async (k) => { if (k === 'u:q2') throw new Error('KV hiccup'); return get0(k); };
  const batches = []; DB.batch = async (st) => { batches.push(st.length); };
  try { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); }
  finally { SUBS.get = get0; delete DB.batch; }
  assert.equal(pushes.length, 2, 'q1 and q3 still reminded');
  assert.deepEqual(batches, [2], 'their two rows are saved');
});

test('speed 6.1 (review): a failing D1 batch falls back to one write per person, so no one is left unmarked', async () => {
  reset();
  const now = Date.now(), utcMin = Math.floor(now / 60000) % 1440;
  const tz = (((480 - utcMin) % 1440) + 1440 + 720) % 1440 - 720;
  const mk = (uid) => ({ uid, name: uid, tz, lim: 2, day: '', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: now - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: now - 3600e3 });
  for (const u of ['b1', 'b2']) await call('/sub', { sub: await phone(u), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, u);
  rows = ['b1', 'b2'].map(mk); pushes.length = 0;
  DB.batch = async () => { throw new Error('D1 busy'); };
  try { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); }
  finally { delete DB.batch; }
  assert.equal(sql.filter((s) => /^UPDATE rem SET sday/.test(s.q)).length, 2, 'both rows written one by one');
});

test('v4.4.0 audit Worker 8: without SEND_DETAIL a muted and an unmuted send get the same answer', async () => {
  reset(); delete env.SEND_DETAIL;
  try {
    await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: { alice: 0 }, quiet: null, pause: 0 } }, 'bob');
    const muted = await call('/send', await chatMsg('alice', 'bob', 'q1'), 'alice');
    const ok = await call('/send', await chatMsg('carol', 'bob', 'q2'), 'carol');
    assert.deepEqual(muted, { status: 200, json: { ok: true } });
    assert.deepEqual(ok, { status: 200, json: { ok: true } });
    assert.equal(pushes.length, 1);
  } finally { env.SEND_DETAIL = '1'; }
});

test('v4.4.0 audit Worker 11: push topics are 32 safe characters and long tags no longer collide', async () => {
  const a = await topicOf('msg-' + 'a'.repeat(40) + '_x'), b = await topicOf('msg-' + 'a'.repeat(40) + '_y');
  assert.equal(a.length, 32); assert.match(a, /^[A-Za-z0-9_-]{32}$/); assert.notEqual(a, b);
  assert.equal(await topicOf(''), await topicOf('kinnfit'));
});

test('v4.4.0 audit Worker 15: an oversized body is refused before reading; unexpected errors are not echoed', async () => {
  reset();
  const big = await call('/sub', { sub: await phone('bob') }, 'bob', { 'Content-Length': '999999' });
  assert.equal(big.status, 413);
  const realGet = SUBS.get; SUBS.get = async () => { throw new Error('secret internal detail'); };
  const orig = console.error; console.error = () => {};
  try { const r = await call('/sub', { sub: await phone('bob') }, 'bob'); assert.equal(r.status, 500); assert.deepEqual(r.json, { error: 'server error' }); }
  finally { SUBS.get = realGet; console.error = orig; }
});

test('v4.4.0 review: send detail needs SEND_DETAIL exactly "1" in a dev setup; "0" or a production setup gets the plain answer', async () => {
  reset();
  await call('/sub', { sub: await phone('bob'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'bob');
  const keep = { d: env.SEND_DETAIL, o: env.DEV_ORIGIN };
  try {
    env.SEND_DETAIL = '0'; assert.deepEqual((await call('/send', await chatMsg('carol', 'bob', 'r1'), 'carol')).json, { ok: true });
    env.SEND_DETAIL = '1'; delete env.DEV_ORIGIN; assert.deepEqual((await call('/send', await chatMsg('carol', 'bob', 'r2'), 'carol')).json, { ok: true });
  } finally { env.SEND_DETAIL = keep.d; env.DEV_ORIGIN = keep.o; }
});

test('v4.4.0 review: a body is cut off past the limit even when sent in chunks with no Content-Length', async () => {
  const chunked = (parts) => new Request('https://x/', { method: 'POST', body: new ReadableStream({ start(c) { parts.forEach((p) => c.enqueue(new TextEncoder().encode(p))); c.close(); } }), duplex: 'half' });
  assert.equal(await readCapped(chunked(['a'.repeat(10), 'b'.repeat(10)]), 15), null);
  assert.equal(await readCapped(chunked(['{"a":', '"é"}']), 100), '{"a":"é"}');
  assert.equal(await readCapped(chunked(['é'.repeat(8)]), 10), null);   // 16 bytes, 8 characters
});

// ---------- v5.1.0 ----------
const put = (path, data, readers) => docs.set(path, { data, canRead: (u) => !readers || readers.includes(u) });
test('v5.1.0 a cheer, a nudge and an invite ping a friend; made-up ones are refused', async () => {
  reset(); await call('/sub', { sub: await phone('bobN'), off: [], alerts: { off: [], mute: {}, quiet: null, pause: 0 } }, 'bob'); pushes.length = 0;
  put('public/al', { name: 'Al Khan' }); put('public/bob', { name: 'Bob' });
  put('public/bob/events/n1', { text: 'Ran 5 km', reactions: { al: '🔥' } }); put('public/bob/events/n2', { text: 'x', reactions: {} });
  const say = async (b, u = 'al') => (await call('/send', b, u)).status;
  assert.equal(await say({ t: 'rx', owner: 'bob', ev: 'n1' }), 200); assert.equal(pushes.length, 1);
  assert.equal(await say({ t: 'rx', owner: 'bob', ev: 'n1' }), 200); assert.equal(pushes.length, 1, 'the same cheer pings once');
  assert.equal(await say({ t: 'rx', owner: 'bob', ev: 'n2' }), 403);
  assert.equal(await say({ t: 'nudge', to: 'bob' }), 404, 'not friends');
  put('friends/al_bob', { members: ['al', 'bob'] }, ['al', 'bob']);
  assert.equal(await say({ t: 'nudge', to: 'bob' }), 200); assert.equal(pushes.length, 2);
  put('clubs/al_1', { by: 'al', status: 'on', name: 'Joggers' }); put('clubs/zed_1', { by: 'zed', status: 'on', name: 'Z' });
  assert.equal(await say({ t: 'inv', to: 'bob', k: 'club', id: 'al_1' }), 200); assert.equal(pushes.length, 3);
  assert.equal(await say({ t: 'inv', to: 'bob', k: 'club', id: 'zed_1' }), 403);
  put('public/bob', { name: 'Bob', noNudge: true });
  put('public/cy', { name: 'Cy' }); put('friends/bob_cy', { members: ['bob', 'cy'] }, ['bob', 'cy']);
  assert.equal(await say({ t: 'nudge', to: 'bob' }, 'cy'), 403, 'nudges switched off');
});
test('v5.1.0 the daily new-people notification: wording, time of day, once a day, switch, mute', async () => {
  const { newPeopleNote, newPeopleDue, runNewPeople } = await import('./worker.js');
  assert.equal(newPeopleNote([]), null); assert.equal(newPeopleNote(['Asha']).title, 'Asha joined KinnFit');
  assert.equal(newPeopleNote(['Asha', 'Ben', 'Cy']).title, 'Asha and 2 others joined KinnFit');
  const at = Date.UTC(2026, 11, 17, 11, 45); // 5:15 pm in India
  assert.ok(newPeopleDue({ tz: 330, np: 0 }, at)); assert.ok(!newPeopleDue({ tz: 0, np: 0 }, at)); assert.ok(!newPeopleDue({ tz: 330, np: at - 3600e3 }, at));
  reset(); const marked = [];
  const db = { prepare: (q) => ({ run: async () => ({}), bind: (...a) => ({ run: async () => { if (q.startsWith('UPDATE rem SET np')) marked.push(a[1]); return {}; },
    all: async () => ({ results: q.includes('FROM newp') ? [{ uid: 'new1', name: 'Asha', at: at - 1000 }] : ['bob', 'off', 'mute', 'new1'].map((uid) => ({ uid, tz: 330, np: 0, opened: at })) }) }) }) };
  const al = (o) => ({ off: [], mute: {}, quiet: null, pause: 0, ...o });
  for (const [u, a] of [['bob', al()], ['off', al({ off: ['people'] })], ['mute', al({ mute: { new1: 0 } })], ['new1', al()]]) kvMap.set('u:' + u, JSON.stringify({ subs: [await phone('np-' + u)], off: [], alerts: a }));
  pushes.length = 0; await runNewPeople({ ...env, DB: db }, at);
  assert.deepEqual(pushes.map((p) => p.endpoint.split('/').pop()), ['np-bob']); assert.deepEqual(marked, ['bob']);
});
test('v5.1.0 a new community challenge reaches the members, only from the person who started it', async () => {
  reset(); const ym = '2026-12', old = globalThis.fetch;
  for (const u of ['m1', 'm2']) kvMap.set('u:' + u, JSON.stringify({ subs: [await phone('cc-' + u)], off: [], alerts: null }));
  put(`clubs/al_1/chal/${ym}`, { title: '50 km', by: 'al', at: new Date() }); put('clubs/al_1', { name: 'Joggers', by: 'al' });
  globalThis.fetch = async (url, init) => String(url).includes('/members?') ? Response.json({ documents: ['al', 'm1', 'm2'].map((u) => ({ name: 'x/clubs/al_1/members/' + u, fields: {} })) }) : old(url, init);
  try {
    assert.equal((await call('/send', { t: 'cchal', c: 'al_1', ym }, 'm1')).status, 403);
    assert.equal((await call('/send', { t: 'cchal', c: 'al_1', ym }, 'al')).status, 200);
    assert.deepEqual(pushes.map((p) => p.endpoint.split('/').pop()).sort(), ['cc-m1', 'cc-m2']);
  } finally { globalThis.fetch = old; }
});

// ---------- v6.1.0 ----------
const AL0 = { off: [], mute: {}, quiet: null, pause: 0 };
test('v6.1.0 BUG-057: a muted chat does not ring, other chats still do', async () => {
  reset(); await call('/sub', { sub: await phone('mc'), off: [], alerts: { ...AL0, chats: ['cm', 'bad id!'] } }, 'bob'); pushes.length = 0;
  assert.deepEqual(rec('bob').alerts.chats, ['cm']);
  for (const c of ['cm', 'co']) { put('chats/' + c, { type: 'dm', members: ['al', 'bob'], names: { al: 'Al' } }); put(`chats/${c}/messages/x${c}`, { from: 'al', text: 'hi', at: new Date() }); }
  await call('/send', { t: 'msg', chat: 'cm', msg: 'xcm' }, 'al'); assert.equal(pushes.length, 0, 'muted');
  await call('/send', { t: 'msg', chat: 'co', msg: 'xco' }, 'al'); assert.equal(pushes.length, 1, 'not muted');
});
test('v6.1.0 BUG-058/048: a saved notice rings the phone only for its sender, only fresh, once, and respects switches', async () => {
  reset(); await call('/sub', { sub: await phone('n1'), off: [], alerts: AL0 }, 'bob'); pushes.length = 0;
  put('public/al', { name: 'Al Khan' }); put('huddles/h9', { by: 'al', title: 'Sunday run', when: new Date(), status: 'off' }); put('clubs/al_1', { by: 'al', name: 'Joggers' });
  const n = (id, o) => put(`notifs/bob/items/${id}`, { from: 'al', kind: 'club_cancel', ref: 'hud:h9', text: 'x', at: new Date(), ...o });
  n('a_al'); n('old_al', { at: new Date(Date.now() - 3600e3) }); n('b_al', { from: 'zed' }); n('c_al', { kind: 'nonsense' }); n('d_al', { kind: 'club_kcok', ref: 'kclub:al_1' });
  const ring = async (id, u = 'al') => { await call('/send', { t: 'note', l: [['bob', id]] }, u); return pushes.length; };
  assert.equal(await ring('a_al'), 1); assert.equal(await ring('a_al'), 1, 'once');
  n('a_al', { at: new Date(Date.now() + 5) }); assert.equal(await ring('a_al'), 1, 'deleted and sent again');
  assert.equal(await ring('old_al'), 1, 'too old'); assert.equal(await ring('b_al'), 1, 'someone else’s'); assert.equal(await ring('c_al'), 1, 'unknown kind');
  assert.equal(await ring('d_al'), 2);
  await call('/sub', { sub: await phone('n1'), off: [], alerts: { ...AL0, off: ['plans'] } }, 'bob'); pushes.length = 0;
  n('e_al'); assert.equal(await ring('e_al'), 0, 'Events and plans switched off');
  assert.equal((await call('/send', { t: 'note', l: 'junk' }, 'al')).status, 200);
});
test('v6.1.0: the words of each notice name the event and the new time in the reader’s time zone', async () => {
  const { noteText } = await import('./worker.js');
  assert.deepEqual(noteText('club_cancel', 'Al', 'Sunday run', 0, 0), { title: 'Sunday run', body: 'Al cancelled this event.' });
  assert.match(noteText('club_time', 'Al', 'Sunday run', Date.UTC(2026, 11, 20, 1, 30), 330).body, /^New time: Sun,? 20 Dec,? (at )?7:00 am\. Still going\?$/);
  assert.equal(noteText('reaction', 'Al', 'x', 0, 0), null);
});
test('v6.1.0 BUG-061: a phone that changes hands stops getting the last person’s notifications', async () => {
  reset(); const p = await phone('shared');
  await call('/sub', { sub: p, off: [] }, 'bob'); await call('/sub', { sub: await phone('bobs2'), off: [] }, 'bob'); await call('/sub', { sub: p, off: [] }, 'carol');
  assert.deepEqual(rec('bob').subs.map((s) => s.endpoint.split('/').pop()), ['bobs2']); assert.equal(rec('carol').subs.length, 1);
  await call('/unsub', { endpoint: p.endpoint }, 'carol'); await call('/sub', { sub: p, off: [] }, 'bob'); assert.equal(rec('bob').subs.length, 2);
});
test('v6.1.0: checking in again with nothing new writes nothing; a sixth phone is reported', async () => {
  reset(); const p = await phone('w1'); await call('/sub', { sub: p, off: [], alerts: AL0 }, 'bob');
  const put0 = SUBS.put; let writes = 0; SUBS.put = async (...a) => { writes++; return put0(...a); };
  try { await call('/sub', { sub: p, off: [], alerts: AL0 }, 'bob'); assert.equal(writes, 0); } finally { SUBS.put = put0; }
  // D-09: a person may add 3 new phones a day, so the other four are seeded straight into the store
  const seeded = rec('bob'); for (let i = 2; i <= 5; i++) seeded.subs.push({ endpoint: (await phone('w' + i)).endpoint, keys: p.keys, at: Date.now() }); kvMap.set('u:bob', JSON.stringify(seeded));
  const six = await call('/sub', { sub: await phone('w6'), off: [] }, 'bob'); assert.equal(six.json.full, true); assert.equal(rec('bob').subs.length, 5);
});
test('v6.1.0 BUG-063: a post by the owner or an admin reaches members; an ordinary member’s post does not', async () => {
  reset(); const old = globalThis.fetch; for (const u of ['m1', 'm2']) kvMap.set('u:' + u, JSON.stringify({ subs: [await phone('kp-' + u)], off: [], alerts: null }));
  put('clubs/al_1', { name: 'Joggers', by: 'al' }); put('clubs/al_1/members/al', { role: 'owner' }); put('clubs/al_1/members/m1', { role: 'member' });
  put('clubs/al_1/posts/p1', { from: 'al', name: 'Al', text: 'See you at 7', at: new Date() }); put('clubs/al_1/posts/p2', { from: 'm1', name: 'M', text: 'hey', at: new Date() });
  globalThis.fetch = async (url, init) => String(url).includes('/members?') ? Response.json({ documents: ['al', 'm1', 'm2'].map((u) => ({ name: 'x/clubs/al_1/members/' + u, fields: {} })) }) : old(url, init);
  try {
    assert.equal((await call('/send', { t: 'kpost', c: 'al_1', p: 'p2' }, 'm1')).status, 403); assert.equal(pushes.length, 0);
    assert.equal((await call('/send', { t: 'kpost', c: 'al_1', p: 'p1' }, 'al')).status, 200); assert.equal(pushes.length, 2);
  } finally { globalThis.fetch = old; }
});
test('v6.1.0: a full request stays under the free plan’s 50 outgoing calls', async () => {
  reset(); let n = 0; const f0 = globalThis.fetch, c0 = globalThis.caches; const un = [];
  globalThis.fetch = async (...a) => { n++; return String(a[0]).includes('/members?') ? Response.json({ documents: un.map((u) => ({ name: 'x/' + u, fields: {} })) }) : f0(...a); }; globalThis.caches = { default: { match: async () => { n++; }, put: async () => { n++; } } };
  try {
    const all = Array.from({ length: 45 }, (_, i) => 'm' + i); un.push(...all); put('public/own', { name: 'Own' }); put('clubs/own_1', { by: 'own', name: 'Joggers' });
    for (const u of all) { await call('/sub', { sub: await phone('ph' + u), off: [], alerts: AL0 }, u); put(`clubs/own_1/members/${u}`, { role: 'member' }); put(`notifs/${u}/items/q_own`, { from: 'own', kind: 'club_kcev', ref: 'kclub:own_1', at: new Date() }); }
    put('clubs/own_1/members/own', { role: 'owner' }); put('clubs/own_1/posts/p1', { from: 'own', name: 'Own', text: 'hi', at: new Date() }); pushes.length = 0;
    n = 0; const r = await call('/send', { t: 'kpost', c: 'own_1', p: 'p1' }, 'own'); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(pushes.length, 40); assert.ok(n <= 49, 'post: ' + n);
    pushes.length = 0; n = 0; await call('/send', { t: 'note', l: all.slice(0, 8).map((u) => [u, 'q_own']) }, 'own'); assert.equal(pushes.length, 8); assert.ok(n <= 49, 'notices: ' + n);
  } finally { globalThis.fetch = f0; if (c0) globalThis.caches = c0; else delete globalThis.caches; }
});

// ---- v6.4.0: forgiving streak (breaks only after 3 missed days in a row) and its last-chance reminder ----
// A fixed clock: 25 Dec 2026, 17:00 in India (tz 330). Made-up person, nothing leaves this machine.
const V64_NOW = Date.UTC(2026, 11, 25, 11, 30), V64_DAY = '2026-12-25';
const v64 = (o) => Object.assign({ uid: 'asha', name: 'Asha', tz: 330, lim: 2, day: '2026-12-24', meals: '', water: 0, moved: 0, streak: 12, prot: 90, opened: V64_NOW - 30 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: V64_NOW - 3600e3, la: '2026-12-22' }, o);
test('v6.4.0 streakNow: alive while at most 2 full days are missed; the third day is the last chance; old rows keep the old rule', async () => {
  const { streakNow } = await import('./worker.js');
  assert.deepEqual(streakNow(v64({ la: '2026-12-25' }), V64_DAY), { streak: 12, last: false });
  assert.deepEqual(streakNow(v64({ la: '2026-12-23' }), V64_DAY), { streak: 12, last: false }); // one day missed
  assert.deepEqual(streakNow(v64({ la: '2026-12-22' }), V64_DAY), { streak: 12, last: true });  // 23rd and 24th missed: today keeps it
  assert.deepEqual(streakNow(v64({ la: '2026-12-21' }), V64_DAY), { streak: 0, last: false });  // 3 missed days: broken
  assert.deepEqual(streakNow(v64({ la: '', day: '2026-12-24' }), V64_DAY), { streak: 12, last: false }); // a row from before 6.4.0
  assert.deepEqual(streakNow(v64({ la: '', day: '2026-12-22' }), V64_DAY), { streak: 0, last: false });
  assert.deepEqual(streakNow(v64({ streak: 0 }), V64_DAY), { streak: 0, last: false });
});
test('v6.4.0 last-chance reminder: sent on the third day from 4 pm, once, warm copy with the streak; never in quiet hours or past the limit', async () => {
  const { pickReminder, COPY } = await import('./worker.js');
  const p = pickReminder(v64({}), V64_NOW);
  assert.equal(p.slot, 'last'); assert.match(p.title + ' ' + p.body, /12/); assert.ok(!/\{|\}/.test(p.title + p.body));
  assert.equal(pickReminder(v64({ sday: V64_DAY, sent: 'last' }), V64_NOW)?.slot === 'last', false, 'once a day');
  assert.equal(pickReminder(v64({ sday: V64_DAY, sent: 'morning,water' }), V64_NOW), null, 'the daily limit still holds');
  assert.equal(pickReminder(v64({}), Date.UTC(2026, 11, 25, 17, 0)), null, '22:30 is quiet hours');
  assert.equal(pickReminder(v64({}), Date.UTC(2026, 11, 25, 5, 0))?.slot === 'last', false, 'not before 4 pm');
  assert.equal(pickReminder(v64({ la: '2026-12-23' }), V64_NOW)?.slot === 'last', false, 'one missed day is not a last chance');
  assert.equal(pickReminder(v64({ la: '2026-12-21' }), V64_NOW)?.slot === 'last', false, 'already broken');
  assert.equal(pickReminder(v64({ opened: V64_NOW - 30 * 60000 }), V64_NOW), null, 'they are in the app already (the app shows its own note)');
  assert.ok(COPY.lastChance.length >= 5, 'several lines rotate');
  const all = COPY.lastChance.flat().join(' ');
  assert.ok(COPY.lastChance.every(([t, b]) => (t + b).includes('{streak}')), 'every line names the streak');
  assert.ok(!/fail|lazy|shame|guilt|lose it all/i.test(all), 'never shaming');
  const seen = new Set(); for (let d = 0; d < 20; d++) seen.add(pickReminder(v64({ uid: 'u' + d }), V64_NOW).title);
  assert.ok(seen.size >= 3, 'different people get different lines');
});
test('v6.4.0: on a last-chance day one of the daily reminders is kept for it; streak lines no longer say a gap breaks it', async () => {
  const { pickReminder, COPY } = await import('./worker.js');
  // 08:00 in India, morning slot, limit 2, nothing sent yet: the morning reminder still goes (one left for later)
  const m = pickReminder(v64({}), Date.UTC(2026, 11, 25, 2, 30)); assert.equal(m && m.slot, 'morning');
  // with one already sent, the morning-type slots wait so the last-chance one can go at 4 pm
  assert.equal(pickReminder(v64({ sday: V64_DAY, sent: 'morning' }), Date.UTC(2026, 11, 25, 6, 0)), null);
  const words = [...COPY.morningStreak, ...COPY.moveStreak, ...COPY.comeback].flat().join(' ');
  assert.ok(!/the gap|break the streak|restarts your streak/i.test(words));
  // a streak from a summary 2 days old is still named in the morning line (it used to drop to 0 after one day)
  const s = pickReminder(v64({ la: '2026-12-23', day: '2026-12-23' }), Date.UTC(2026, 11, 25, 2, 30));
  assert.ok(s && /12/.test(s.title + s.body), JSON.stringify(s));
});
test('v6.4.0 /status stores the last active day (checked), so the cron can tell the third day', async () => {
  reset();
  await call('/status', { day: '2026-12-25', la: '2026-12-22', streak: 12, tz: 330, lim: 2 }, 'asha');
  const ins = sql.find((s) => /INSERT INTO rem/.test(s.q)); assert.ok(ins && /la = \?13/.test(ins.q)); assert.equal(ins.a[12], '2026-12-22');
  sql.length = 0; await call('/status', { day: '2026-12-25', la: '<b>', tz: 330, lim: 2 }, 'asha');
  assert.equal(sql.find((s) => /INSERT INTO rem/.test(s.q)).a[12], '', 'a bad value is dropped');
  sql.length = 0; await call('/status', { day: '2026-12-25', la: '2026-12-30', tz: 330, lim: 2 }, 'asha');
  assert.equal(sql.find((s) => /INSERT INTO rem/.test(s.q)).a[12], '', 'a day after the summary day is dropped');
});

// ---- swarm 2026-12-25 round 4 (D-08): reminders are marked sent only after the push service said yes; a run has a cap ----
const remNow = () => { const now = Date.now(), utcMin = Math.floor(now / 60000) % 1440; return { now, tz: (((480 - utcMin) % 1440) + 1440 + 720) % 1440 - 720 }; };
const remRow = (uid, tz, now) => ({ uid, name: uid, tz, lim: 2, day: '', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: now - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: now - 3600e3 });
const runCron = async () => { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); };
test('D-08: a reminder whose push failed is not marked as sent (only `last` is stamped); a good one is marked', async () => {
  reset(); const { now, tz } = remNow();
  for (const u of ['ok1', 'bad1']) await call('/sub', { sub: await phone(u), off: [], alerts: AL0 }, u);
  rows = [remRow('ok1', tz, now), remRow('bad1', tz, now)]; pushes.length = 0; sql.length = 0;
  pushStatus = (url) => (url.endsWith('/bad1') ? 500 : 201);
  try { await runCron(); } finally { pushStatus = null; }
  const marks = sql.filter((s) => /SET sday/.test(s.q)).map((s) => s.a[s.a.length - 1]);
  assert.deepEqual(marks, ['ok1'], 'only the person whose push was accepted is marked sent');
  assert.ok(sql.some((s) => /SET last = \?/.test(s.q) && s.a[1] === 'bad1'), '`last` is stamped first for everyone attempted');
});
test('D-08: a run reminds at most REM_MAX_PEOPLE people; the rest wait for the next run, unmarked', async () => {
  const { REM_MAX_PEOPLE } = await import('./worker.js');
  reset(); const { now, tz } = remNow(); const ids = Array.from({ length: 200 }, (_, i) => 'c' + i);
  for (const u of ids.slice(0, 120)) kvMap.set('u:' + u, JSON.stringify({ subs: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/' + u, keys: (await phone(u)).keys }], off: [], alerts: AL0 }));
  rows = ids.slice(0, 120).map((u) => remRow(u, tz, now)); pushes.length = 0; sql.length = 0;
  await runCron();
  assert.ok(REM_MAX_PEOPLE <= 50 && REM_MAX_PEOPLE > 0);
  assert.ok(pushes.length <= REM_MAX_PEOPLE, 'pushes ' + pushes.length);
  assert.equal(sql.filter((s) => /SET sday/.test(s.q)).length, pushes.length, 'only the people reached are marked');
});
test('D-08: the reminder table has an index on `opened` and a failure count is logged', async () => {
  reset(); const { now, tz } = remNow(); await call('/sub', { sub: await phone('lg1'), off: [], alerts: AL0 }, 'lg1');
  rows = [remRow('lg1', tz, now)]; const logs = []; const l0 = console.log; console.log = (...a) => { logs.push(a.join(' ')); };
  pushStatus = () => 500;
  const fresh = (await import('./worker.js?fresh-db')).default;   // a new copy of the Worker, so the one-time table setup runs again
  try { const ps = []; await fresh.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); } finally { console.log = l0; pushStatus = null; }
  assert.ok(sql.some((s) => /CREATE INDEX IF NOT EXISTS \w+ ON rem ?\(opened\)/.test(s.q)));
  assert.ok(logs.some((l) => /reminders/.test(l) && /"pushFailed":1/.test(l)), logs.join('|'));
});

// ---- D-09: a person cannot burn the free KV writes with endless new phones, and /unsub is rate limited ----
const eKeys = () => [...kvMap.keys()].filter((k) => k.startsWith('e:'));
test('D-09: 10 /sub with new endpoints from one person -> at most 3 `e:` writes, then 429; the same phones again are fine', async () => {
  reset(); const ps = []; const r = [];
  for (let i = 0; i < 10; i++) { const p = await phone('abuse' + i); ps.push(p); r.push((await call('/sub', { sub: p, off: [] }, 'mal')).status); }
  assert.deepEqual(r, [200, 200, 200, 429, 429, 429, 429, 429, 429, 429]);
  assert.equal(eKeys().length, 3);
  assert.equal((await call('/sub', { sub: ps[0], off: [] }, 'mal')).status, 200, 'a phone already registered still checks in');
});
test('D-09: signing out of everything does not reset the daily count (a tombstone with only the counter is kept once the cap is hit)', async () => {
  reset();
  for (let i = 0; i < 3; i++) await call('/sub', { sub: await phone('tomb' + i), off: [] }, 'mal2');
  await call('/unsub', { all: true }, 'mal2');
  assert.equal(eKeys().length, 0);
  assert.equal((await call('/sub', { sub: await phone('tomb9'), off: [] }, 'mal2')).status, 429);
});
test('D-09: the counter starts again the next day', async () => {
  reset(); const d0 = Date.now; 
  for (let i = 0; i < 3; i++) await call('/sub', { sub: await phone('day' + i), off: [] }, 'dd');
  assert.equal((await call('/sub', { sub: await phone('day9'), off: [] }, 'dd')).status, 429);
  Date.now = () => d0() + 26 * 3600e3;
  try { assert.equal((await call('/sub', { sub: await phone('day10'), off: [] }, 'dd')).status, 200); } finally { Date.now = d0; }
});
test('D-09: /unsub is rate limited like /sub', async () => {
  reset(); let last = 0;
  for (let i = 0; i < 125; i++) last = (await call('/unsub', { endpoint: 'https://fcm.googleapis.com/x' + i }, 'spam')).status;
  assert.equal(last, 429);
});
test('D-09: moving a phone to a person whose old record is empty does not write a delete for a record that was never there', async () => {
  reset(); const p = await phone('hand'); kvMap.set('e:' + await topicOf(p.endpoint), 'ghost');
  const del0 = SUBS.delete; const dels = []; SUBS.delete = async (k) => { dels.push(k); return del0(k); };
  try { await call('/sub', { sub: p, off: [] }, 'new1'); } finally { SUBS.delete = del0; }
  assert.ok(!dels.includes('u:ghost'), dels.join(','));
});

// ---- D-13 (Worker part): a cheer, a Club join, a let-in or an invite is announced once, even when the app asks again hours later ----
test('D-13: the same cheer 2 hours later (a new Worker copy, nothing in memory) sends 0 pushes; a different cheer still sends', async () => {
  reset(); await call('/sub', { sub: await phone('bobR'), off: [], alerts: AL0 }, 'bob'); pushes.length = 0;
  put('public/al', { name: 'Al Khan' }); put('public/bob', { name: 'Bob' }); put('public/bob/events/d13a', { text: 'Ran', reactions: { al: '🔥' } }); put('public/bob/events/d13b', { text: 'Ran', reactions: { al: '🔥' } });
  const ask = async (w, b) => { const res = await w.fetch(new Request('https://push.kinnfit.com/send', { method: 'POST', headers: { Origin: ORIGIN, Authorization: 'Bearer ' + await tokenFor('al'), 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env, {}); return res.status; };
  assert.equal(await ask(worker, { t: 'rx', owner: 'bob', ev: 'd13a' }), 200); assert.equal(pushes.length, 1);
  const w2 = (await import('./worker.js?d13-fresh')).default, d0 = Date.now;
  Date.now = () => d0() + 2 * 3600e3;
  try { assert.equal(await ask(w2, { t: 'rx', owner: 'bob', ev: 'd13a' }), 200); assert.equal(pushes.length, 1, 'same cheer 2 h later: nothing new'); assert.equal(await ask(w2, { t: 'rx', owner: 'bob', ev: 'd13b' }), 200); assert.equal(pushes.length, 2, 'another post still pings'); } finally { Date.now = d0; }
});
test('D-13: a Club join and an invite are announced once too', async () => {
  reset(); await call('/sub', { sub: await phone('hostD'), off: [], alerts: AL0 }, 'host'); await call('/sub', { sub: await phone('bobD'), off: [], alerts: AL0 }, 'bob'); pushes.length = 0;
  put('huddles/h1', { status: 'on', when: Date.now() + 3600e3, by: 'host', title: 'Run', going: ['bob'], names: { bob: 'Bob' } });
  put('public/al', { name: 'Al' }); put('friends/al_bob', { members: ['al', 'bob'] }, ['al', 'bob']); put('clubs/al_d13', { by: 'al', status: 'on', name: 'Joggers' });
  const ask = async (w, b, u) => (await w.fetch(new Request('https://push.kinnfit.com/send', { method: 'POST', headers: { Origin: ORIGIN, Authorization: 'Bearer ' + await tokenFor(u), 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env, {})).status;
  const w2 = (await import('./worker.js?d13-fresh2')).default;
  assert.equal(await ask(worker, { t: 'hjoin', h: 'h1' }, 'bob'), 200); assert.equal(pushes.length, 1);
  assert.equal(await ask(w2, { t: 'hjoin', h: 'h1' }, 'bob'), 200); assert.equal(pushes.length, 1, 'join announced once');
  assert.equal(await ask(worker, { t: 'inv', to: 'bob', k: 'club', id: 'al_d13' }, 'al'), 200); assert.equal(pushes.length, 2);
  assert.equal(await ask(w2, { t: 'inv', to: 'bob', k: 'club', id: 'al_d13' }, 'al'), 200); assert.equal(pushes.length, 2, 'invite announced once');
});

// ---- D-44 (Worker part): dead phones are cleaned by notices and the new-people push; the comeback reminder respects the daily limit and today's logs ----
test('D-44: a notice to a phone that answers 410 removes that phone from the store', async () => {
  reset(); await call('/sub', { sub: await phone('gone1'), off: [], alerts: AL0 }, 'bob'); pushes.length = 0;
  put('public/al', { name: 'Al Khan' }); put('huddles/h9', { by: 'al', title: 'Sunday run', when: new Date(), status: 'off' });
  put('notifs/bob/items/dead_al', { from: 'al', kind: 'club_cancel', ref: 'hud:h9', text: 'x', at: new Date() });
  pushStatus = () => 410;
  try { await call('/send', { t: 'note', l: [['bob', 'dead_al']] }, 'al'); } finally { pushStatus = null; }
  assert.equal(pushes.length, 1); assert.equal(kvMap.has('u:bob'), false, 'the dead phone is gone from u:bob');
  assert.equal(eKeys().length, 0, 'and its e: row');
});
test('D-44: the new-people push removes a phone that answers 410', async () => {
  const { runNewPeople } = await import('./worker.js'); reset();
  const at = Date.UTC(2026, 11, 17, 11, 45);
  const db = { prepare: (q) => ({ run: async () => ({}), bind: () => ({ run: async () => ({}), all: async () => ({ results: q.includes('FROM newp') ? [{ uid: 'new1', name: 'Asha', at: at - 1000 }] : [{ uid: 'bob', tz: 330, np: 0, opened: at }] }) }) }) };
  await call('/sub', { sub: await phone('np-dead'), off: [], alerts: AL0 }, 'bob'); pushes.length = 0;
  pushStatus = () => 410;
  try { await runNewPeople({ ...env, DB: db }, at); } finally { pushStatus = null; }
  assert.equal(pushes.length, 1); assert.equal(kvMap.has('u:bob'), false);
});
const C_NOW = Date.UTC(2026, 11, 25, 19, 30);   // 19:30 UTC, and the person is on UTC
const cb = (o) => Object.assign({ uid: 'cbp', name: 'Cy', tz: 0, lim: 2, day: '2026-12-25', meals: '', water: 0, moved: 0, streak: 0, prot: 90, opened: C_NOW - 3 * 3600e3, sday: '', sent: '', last: 0, cb: 0, cbn: 0, lastwo: C_NOW - 4 * 86400e3, la: '' }, o);
test('D-44: no comeback nudge for someone who logged a meal, water or a walk today; one who logged nothing still gets it', async () => {
  const { pickReminder } = await import('./worker.js');
  assert.equal(pickReminder(cb({ meals: 'Breakfast,Lunch' }), C_NOW), null, 'meals logged today');
  assert.equal(pickReminder(cb({ water: 4 }), C_NOW), null, 'water logged today');
  assert.equal(pickReminder(cb({ moved: 1 }), C_NOW), null, 'moved today');
  assert.equal(pickReminder(cb({}), C_NOW).slot, 'comeback');
});
test('D-44: the comeback nudge counts toward the daily limit', async () => {
  const { pickReminder } = await import('./worker.js');
  assert.equal(pickReminder(cb({ lim: 1, sday: '2026-12-25', sent: 'morning' }), C_NOW), null, 'limit 1 already used');
  assert.equal(pickReminder(cb({ lim: 1 }), C_NOW).slot, 'comeback');
  reset(); const { now, tz } = remNow(); await call('/sub', { sub: await phone('cbm'), off: [], alerts: AL0 }, 'cbm'); sql.length = 0;
  rows = [Object.assign(remRow('cbm', 0, C_NOW), { lastwo: C_NOW - 4 * 86400e3 })];
  const d0 = Date.now; Date.now = () => C_NOW;
  try { await runCron(); } finally { Date.now = d0; }
  const mark = sql.find((x) => /SET cb = \?/.test(x.q)); assert.ok(mark, 'comeback marked');
  assert.match(mark.q, /sent = \?/, 'and saved in the day\'s sent list');
});
test('D-50: the reminder error log carries no person id', async () => {
  reset(); const { now, tz } = remNow(); await call('/sub', { sub: await phone('logid'), off: [], alerts: AL0 }, 'logid');
  rows = [remRow('logid', tz, now)]; const warns = []; const w0 = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  const get0 = SUBS.get; SUBS.get = async (k) => { if (k === 'u:logid') throw new Error('KV hiccup'); return get0(k); };
  try { await runCron(); } finally { console.warn = w0; SUBS.get = get0; }
  assert.ok(warns.some((w) => /reminder/.test(w)), warns.join('|')); assert.ok(!warns.some((w) => /logid/.test(w)), 'no uid in the log');
});

test('D-08 review: people skipped (quiet hours) do not use up the run cap; the people behind them are still reached', async () => {
  reset(); const { now, tz } = remNow(); const ids = Array.from({ length: 45 }, (_, i) => 'qh' + i);
  const quiet = { off: [], mute: {}, quiet: { from: '00:00', to: '23:59' }, pause: 0 };
  for (const [i, u] of ids.entries()) kvMap.set('u:' + u, JSON.stringify({ subs: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/' + u, keys: (await phone(u)).keys }], off: [], alerts: i < 40 ? quiet : AL0 }));
  rows = ids.map((u) => remRow(u, tz, now)); pushes.length = 0;
  await runCron();
  assert.equal(pushes.length, 5, 'the last 5 are reminded in the same run');
});
