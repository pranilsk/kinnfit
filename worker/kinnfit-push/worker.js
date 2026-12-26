// KinnFit phone notifications (Cloudflare Worker, free plan).
// The app calls this after it saves a message, comment, friend request or Huddle request.
// The worker checks the saved item in Firestore *with the sender's own login*, so the database rules decide
// what is real. It never trusts text sent by the app: the notification is built from what's in the database.
//
// Needs (Worker > Settings):
//   Variable  VAPID_JWK  (secret)  the private key from push-keys.txt
//   KV namespace binding  SUBS     a KV namespace (any name) that stores which phones to notify
//   D1 database binding   DB       a D1 database (any name) for daily reminders (tables are made automatically)
//   Cron trigger          */15 * * * *   checks every 15 minutes who should get a reminder

// v4.0.0 patch (docs/worker-alerts-patch.md): stores the app's `alerts` preferences next to the subscription and applies them before every push
// (paused, switched-off group, muted sender, quiet hours); /unsub {all:true} deletes the whole entry; Club notices read the private Club detail.
import { shouldPush, sanitizeAlerts, alertsTooBig, clampTz } from './filter.mjs';

const PROJECT = 'kinn-d90ff';
// capacitor://kinnfit.com = the iPhone app (docs/adr/0011-store-apps-capacitor.md); the Android app uses https://kinnfit.com.
const ORIGINS = ['https://kinnfit.com', 'https://www.kinnfit.com', 'https://kinnfit.pages.dev', 'capacitor://kinnfit.com'];
const CONTACT = 'mailto:pranilkhandelwal@gmail.com';
const FRESH_MS = 3 * 60 * 1000;   // the item must have been saved in the last 3 minutes
const MAX_DEVICES = 5;
const MAX_NEW_PHONES_DAY = 3;     // D-09: new phones one person may add in a day (each costs 2-3 KV writes on a plan that allows 1,000 a day)
const MAX_PHONES = 40;            // v5.1.0: outgoing pushes in one run
const MAX_BODY = 16384;           // v4: no request body over 16 KB (a subscription, a status or an alerts record is far smaller)
const STALE_ROW_MS = 30 * 86400e3; // v4: reminder rows of people who have not opened the app for 30 days are removed (reminders look back 22 days)
const KINDS = ['msg', 'cmt', 'req', 'hud', 'rem'];   // what a person can switch off

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil((async () => { try { await runReminders(env, Date.now()); } finally { await runNewPeople(env, Date.now()); } })()); },
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const okOrigin = ORIGINS.includes(origin) || (env.DEV_ORIGIN && origin === env.DEV_ORIGIN);
    const cors = okOrigin ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : {};
    const out = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return out({ ok: true, app: 'kinnfit-push', ready: !!(env.VAPID_JWK && env.SUBS), reminders: !!env.DB });
    if (req.method !== 'POST') return out({ error: 'not found' }, 404);
    if (!okOrigin) return out({ error: 'origin' }, 403);
    if (!env.VAPID_JWK || !env.SUBS) return out({ error: 'not set up' }, 503);
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    const uid = await verifyToken(token);
    if (!uid) return out({ error: 'login' }, 401);
    let body;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return out({ error: 'too big' }, 413); // v4.4.0 (audit Worker 15): checked before reading
    let raw; try { raw = await readCapped(req, MAX_BODY); } catch (e) { return out({ error: 'bad json' }, 400); }
    if (raw === null) return out({ error: 'too big' }, 413);
    try { body = JSON.parse(raw); } catch (e) { return out({ error: 'bad json' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return out({ error: 'bad json' }, 400);
    try {
      if (url.pathname === '/sub' && !rateOk(uid)) return out({ error: 'slow down' }, 429);
      if (url.pathname === '/sub') return out(await subscribe(env, token, uid, body));
      if (url.pathname === '/unsub' && !rateOk(uid)) return out({ error: 'slow down' }, 429);
      if (url.pathname === '/unsub') return out(await unsubscribe(env, token, uid, body));
      if (url.pathname === '/status') { if (!rateOk(uid)) return out({ error: 'slow down' }, 429); return out(await saveStatus(env, uid, body)); }
      if (url.pathname === '/send') {
        if (!rateOk(uid)) return out({ error: 'slow down' }, 429);
        const r = await send(env, token, uid, body);
        // v4.4.0 (audit Worker 8): the sender learns nothing about the people it was for (muted, no phone, how many phones).
        return out(env.SEND_DETAIL === '1' && !!env.DEV_ORIGIN ? r : { ok: true }); // detail only in a dev setup (tests)
      }
      return out({ error: 'not found' }, 404);
    } catch (e) {
      // v4.4.0 (audit Worker 15): our own refusals keep their short reason; anything unexpected is logged, not sent back.
      if (e && e.status) return out({ error: String(e.message || '').slice(0, 200) }, e.status);
      console.error('fetch', url.pathname, e && e.message);
      return out({ error: 'server error' }, 500);
    }
  }
};

// v4.4.0 (audit Worker 11): a push topic may be 32 characters. Tags such as msg-<chat id> are longer, so cutting them made
// different chats replace each other's waiting notification. The topic is now a hash of the whole tag.
// v4.4.0 (security review): the body is read in chunks and dropped past `max` bytes, even with no Content-Length.
// null = too big.
export async function readCapped(req, max) {
  if (!req.body) return '';
  const rd = req.body.getReader(), parts = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    n += value.byteLength; if (n > max) { try { await rd.cancel(); } catch (e) { /* gone */ } return null; }
    parts.push(value);
  }
  const all = new Uint8Array(n); let o = 0; for (const x of parts) { all.set(x, o); o += x.byteLength; }
  return new TextDecoder().decode(all);
}

export async function topicOf(tag) {
  const t = String(tag || 'kinnfit');
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)));
  return btoa(String.fromCharCode(...d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
}

// ---------- people's phones ----------
async function subscribe(env, token, uid, b) {
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000 || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') throw httpErr(400, 'bad subscription');
  if (!okPushHost(s.endpoint)) throw httpErr(400, 'unknown push service');
  const rec = await getRec(env, uid), before = JSON.stringify([rec.subs.map((x) => [x.endpoint, x.keys]), rec.off, rec.alerts, rec.ne]);
  // D-09: a phone this person has not registered yet counts against a daily limit, checked before any `e:` write. The counter lives in the `u:` record.
  const isNew = !rec.subs.some((x) => x.endpoint === s.endpoint), today = new Date(Date.now()).toISOString().slice(0, 10);
  if (isNew) {
    const n = rec.ne && rec.ne.d === today ? rec.ne.n : 0;
    if (n >= MAX_NEW_PHONES_DAY) throw httpErr(429, 'busy');
    rec.ne = { d: today, n: n + 1 };
  }
  // v6.1.0 (BUG-061): a phone belongs to the last person who signed in on it. 'e:<hash>' remembers who that is.
  const ek = 'e:' + await topicOf(s.endpoint), was = await env.SUBS.get(ek);
  if (was && was !== uid) {
    const old = await getRec(env, was), had0 = old.subs.length; old.subs = old.subs.filter((x) => x.endpoint !== s.endpoint);
    if (old.subs.length) await env.SUBS.put('u:' + was, JSON.stringify(old)); else if (had0) await env.SUBS.delete('u:' + was); // D-09: no write for a record that is not there
  }
  if (was !== uid) await env.SUBS.put(ek, uid);
  const had = rec.subs.findIndex((x) => x.endpoint === s.endpoint), full = had < 0 && rec.subs.length >= MAX_DEVICES;
  if (had >= 0) rec.subs[had] = { ...rec.subs[had], keys: { p256dh: s.keys.p256dh.slice(0, 200), auth: s.keys.auth.slice(0, 50) } };
  else rec.subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh.slice(0, 200), auth: s.keys.auth.slice(0, 50) }, at: Date.now() });
  for (const x of rec.subs.slice(0, -MAX_DEVICES)) await env.SUBS.delete('e:' + await topicOf(x.endpoint));
  rec.subs = rec.subs.slice(-MAX_DEVICES);
  if (Array.isArray(b.off)) rec.off = b.off.filter((k) => KINDS.includes(k));
  mergeAlerts(rec, b.alerts, undefined);   // v4 apps send `alerts`; /sub has no time zone, so the one from /status is kept
  // v6.1.0: the app checks in once a day. Nothing changed = nothing written (the free plan allows 1,000 writes a day).
  if (JSON.stringify([rec.subs.map((x) => [x.endpoint, x.keys]), rec.off, rec.alerts, rec.ne]) !== before) await env.SUBS.put('u:' + uid, JSON.stringify(rec));
  return { ok: true, devices: rec.subs.length, full };
}
// v4: validate the app's `alerts` and keep them in the same KV record as the subscription. Absent field (3.x apps) leaves the stored alerts alone.
// Returns true when the stored record changed.
function mergeAlerts(rec, input, tz) {
  const before = JSON.stringify(rec.alerts || null);
  if (input !== undefined && input !== null) {
    if (alertsTooBig(input)) throw httpErr(400, 'alerts too large');
    const clean = sanitizeAlerts(input, Date.now());
    if (clean) rec.alerts = Object.assign(clean, rec.alerts && Number.isFinite(rec.alerts.tz) ? { tz: rec.alerts.tz } : {});
  }
  const z = clampTz(tz);
  if (z !== null && rec.alerts) rec.alerts.tz = z;
  return JSON.stringify(rec.alerts || null) !== before;
}
async function unsubscribe(env, token, uid, b) {
  const rec = await getRec(env, uid);
  for (const x of rec.subs) if ((b && b.all) || x.endpoint === (b && b.endpoint)) await env.SUBS.delete('e:' + await topicOf(x.endpoint));
  if (b && b.all) rec.subs = [];
  else rec.subs = rec.subs.filter((x) => x.endpoint !== (b && b.endpoint));
  // {all:true}, or the last phone going: the whole entry goes, alert settings included, and the reminder row with it.
  const capHit = rec.ne && rec.ne.d === new Date(Date.now()).toISOString().slice(0, 10) && rec.ne.n >= MAX_NEW_PHONES_DAY;
  if (rec.subs.length) await env.SUBS.put('u:' + uid, JSON.stringify(rec));
  else if (capHit) await env.SUBS.put('u:' + uid, JSON.stringify({ subs: [], off: [], alerts: null, ne: rec.ne }), { expirationTtl: 172800 }); // D-09: only the day's counter stays, so sign-out cannot reset it
  else { await env.SUBS.delete('u:' + uid); if (env.DB) { await ensureDb(env); await env.DB.prepare('DELETE FROM rem WHERE uid = ?').bind(uid).run(); } }
  // v5.1.0: {all:true} is sent when an account is deleted: they are no longer announced as new.
  if (b && b.all && env.DB) { await ensureDb(env); await env.DB.prepare('DELETE FROM newp WHERE uid = ?').bind(uid).run(); }
  return { ok: true, devices: rec.subs.length };
}
async function getRec(env, uid) {
  const raw = await env.SUBS.get('u:' + uid);
  try {
    const r = JSON.parse(raw || 'null');
    if (r && Array.isArray(r.subs)) return { subs: r.subs, off: Array.isArray(r.off) ? r.off : [], alerts: r.alerts && typeof r.alerts === 'object' ? r.alerts : null, ne: r.ne && typeof r.ne.d === 'string' && Number.isFinite(r.ne.n) ? { d: r.ne.d.slice(0, 10), n: r.ne.n } : null };
  } catch (e) {}
  return { subs: [], off: [], alerts: null, ne: null };
}
// v4: one place for "may this person get a phone notification right now". `kind` is the legacy push kind (msg, cmt, req, hud, rem).
const mayPush = (rec, kind, from, now, chat) => shouldPush({ alerts: rec.alerts, legacyOff: rec.off, kind, from, chat, nowMs: now }).push;
function okPushHost(ep) {
  const h = new URL(ep).hostname;
  return /(^|\.)fcm\.googleapis\.com$|(^|\.)android\.googleapis\.com$|(^|\.)push\.services\.mozilla\.com$|(^|\.)push\.apple\.com$|(^|\.)notify\.windows\.com$/.test(h);
}

// ---------- what happened ----------
const ID = /^[A-Za-z0-9_-]{1,80}$/;
// v4.2.10: a person's UTC offset in minutes. 0 (UK in winter, Ghana, Iceland...) is a real zone; the old falsy-means-missing fallback turned it into India time.
export const tzOf = (r) => { const t = r && r.tz != null && r.tz !== '' ? Number(r.tz) : NaN; return Number.isFinite(t) ? t : 330; };
function need(...v) { for (const x of v) if (typeof x !== 'string' || !ID.test(x)) throw httpErr(400, 'bad id'); }
const fresh = (t) => t && Date.now() - t < FRESH_MS && t - Date.now() < 60000;
const first = (n) => String(n || 'A friend').trim().split(/\s+/)[0].slice(0, 20) || 'A friend';
const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

async function send(env, token, me, b) {
  const t = b && b.t;
  if (t === 'note') return sendNotes(env, token, me, b);
  let to = [], note = null, kind = '', key = '';
  // Save database reads: if we already know who it's for and none of them has notifications on, stop here.
  const known = t === 'msg' && typeof b.chat === 'string' && b.chat.split('_').length === 2 && b.chat.split('_').includes(me) ? [b.chat.split('_').find((u) => u !== me)]
    : t === 'cmt' && b.owner !== me ? [b.owner] : t === 'cmt' ? (Array.isArray(b.to) ? b.to : [])
    : ['req', 'acc', 'hok', 'nudge', 'shout', 'inv'].includes(t) ? [b.to] : t === 'rx' ? [b.owner] : null;
  const kindOf = { msg: 'msg', cmt: 'cmt', req: 'req', acc: 'req', hok: 'hud', rx: 'reaction', nudge: 'nudge', shout: 'shoutout', inv: { hud: 'hudinvite', club: 'kcinvite', chal: 'chal_invite' }[b && b.k] }[t];
  if (known) {
    const live = await Promise.all(known.filter((u) => typeof u === 'string' && ID.test(u) && u !== me).slice(0, 10).map(async (u) => { const r = await getRec(env, u); return r.subs.length && mayPush(r, kindOf, me, Date.now(), t === 'msg' ? b.chat : ''); }));
    if (!live.some(Boolean)) return { ok: true, people: 0, sent: 0, skipped: true };
  }
  if (t === 'msg') {
    need(b.chat, b.msg);
    const m = await fsGet(token, `chats/${b.chat}/messages/${b.msg}`);
    if (m.from !== me || !fresh(m.at)) throw httpErr(403, 'not yours or too old');
    const c = await fsGet(token, 'chats/' + b.chat);
    to = (c.members || []).filter((u) => u !== me).slice(0, 30);
    const who = first((c.names || {})[me]), said = m.text || (m.photo ? 'Sent a photo' : 'New message'); // v6.1.0 (BUG-065)
    note = c.type === 'group'
      ? { title: cut(c.name || 'Group', 40), body: who + ': ' + cut(said, 120), tag: 'chat-' + b.chat, url: '/?go=chat:' + b.chat }
      : { title: who, body: cut(said, 140), tag: 'chat-' + b.chat, url: '/?go=chat:' + b.chat };
    kind = 'msg'; key = 'm/' + b.chat + '/' + b.msg;
  } else if (t === 'cmt') {
    need(b.owner, b.ev, b.c);
    const c = await fsGet(token, `public/${b.owner}/events/${b.ev}/comments/${b.c}`);
    if (c.from !== me || !fresh(c.at)) throw httpErr(403, 'not yours or too old');
    if (b.owner !== me) {
      to = [b.owner];
      note = { title: first(c.name) + ' commented', body: cut(c.text, 140), tag: 'cmt-' + b.ev, url: `/?go=post:${b.owner}:${b.ev}` };
    } else {
      // Your reply on your own post goes to the friends who commented on it.
      const list = await fsList(token, `public/${b.owner}/events/${b.ev}/comments`, 100);
      const asked = Array.isArray(b.to) ? b.to.filter((u) => typeof u === 'string') : [];
      const commenters = new Set(list.map((x) => x.from).filter((u) => u && u !== me));
      to = asked.filter((u) => commenters.has(u)).slice(0, 10);
      note = { title: first(c.name) + ' replied', body: cut(c.text, 140), tag: 'cmt-' + b.ev, url: `/?go=post:${b.owner}:${b.ev}` };
    }
    kind = 'cmt'; key = 'c/' + b.c;
  } else if (t === 'req') {
    need(b.to);
    const r = await fsGet(token, `requests/${me}_${b.to}`);
    if (r.from !== me || r.to !== b.to || !fresh(r.at)) throw httpErr(403, 'no request');
    to = [b.to];
    note = { title: 'New friend request', body: first(r.fromName) + ' wants to be friends on KinnFit', tag: 'req-' + me, url: '/?go=people' };
    kind = 'req'; key = 'r/' + me + '/' + b.to;
  } else if (t === 'acc') {
    need(b.to);
    const f = await fsGet(token, 'friends/' + (me < b.to ? me + '_' + b.to : b.to + '_' + me));
    if (!(f.members || []).includes(me) || !(f.members || []).includes(b.to) || !fresh(f.at)) throw httpErr(403, 'not friends');
    const p = await fsGet(token, 'public/' + me).catch(() => ({}));
    to = [b.to];
    note = { title: 'Friend request accepted', body: first(p.name) + ' and you are now friends', tag: 'acc-' + me, url: '/?go=people' };
    kind = 'req'; key = 'a/' + me + '/' + b.to;
  } else if (t === 'hask') {
    need(b.h);
    const a = await fsGet(token, `huddles/${b.h}/asks/${me}`);
    if (!fresh(a.at)) throw httpErr(403, 'too old');
    const h = await fsGet(token, 'huddles/' + b.h);
    to = [h.by];
    note = { title: 'Request to join ' + cut(h.title, 40), body: first(a.name) + ' wants to join. Tap to say yes or no.', tag: 'hask-' + b.h + '-' + me, url: '/?go=hud:' + b.h };
    kind = 'hud'; key = 'ha/' + b.h + '/' + me;
  } else if (t === 'hmsg') {
    // v4.2.10: a Club chat message (the app sent this type since v4.0 but nothing handled it, so Club chat never pinged phones).
    // Reading the message with the sender's own login is the membership proof: the rules let only people going read Club chat.
    need(b.h, b.m);
    const m = await fsGet(token, `huddles/${b.h}/messages/${b.m}`);
    if (m.from !== me || !fresh(m.at)) throw httpErr(403, 'not yours or too old');
    const h = await fsGet(token, 'huddles/' + b.h);
    if (h.status !== 'on') throw httpErr(403, 'huddle closed');
    const det = h.v === 2 ? await fsGet(token, `huddles/${b.h}/private/detail`) : h;
    if (h.v === 2 && det.by !== h.by) throw httpErr(403, 'club mismatch');
    to = [...new Set([h.by, ...(det.going || [])])].slice(0, 51);   // a Club holds at most 50 going (rules: cap <= 50) plus the host
    const who = me === h.by ? first(h.byName) : first((det.names || {})[me]);
    note = { title: cut(h.title, 40), body: who + ': ' + cut(m.text, 120), tag: 'hchat-' + b.h, url: '/?go=hud:' + b.h };
    // One ping per Club per person every 30 s: a burst of messages (or a spammer) stacks into one notification. The first message still pings.
    kind = 'hmsg'; key = 'hm/' + b.h + '/' + Math.floor(Date.now() / 30000);   // 'hmsg' = the Plans and events switch, like other Club notices
  } else if (t === 'hok' || t === 'hjoin') {
    need(b.h);
    const h = await fsGet(token, 'huddles/' + b.h);
    if (h.status !== 'on' || !(h.when > Date.now())) throw httpErr(403, 'huddle closed');
    // v4 Clubs (v: 2) keep who is going in huddles/{id}/private/detail, not on the public summary. This Worker reads Firestore with the
    // SENDER's own login (never as an admin), and the rules let only the host and people going read that detail, so reading it is also the
    // proof of membership: a stranger gets 'database said no'. Old-shape Clubs (no v) still carry `going` and `names` on the public document.
    const det = h.v === 2 ? await fsGet(token, `huddles/${b.h}/private/detail`) : h;
    if (h.v === 2 && det.by !== h.by) throw httpErr(403, 'club mismatch');
    if (t === 'hok') {
      need(b.to);
      if (h.by !== me || !(det.going || []).includes(b.to)) throw httpErr(403, 'not let in');
      to = [b.to];
      note = { title: 'You’re in! 🤝', body: first(h.byName) + ' let you into ' + cut(h.title, 50), tag: 'hud-' + b.h, url: '/?go=hud:' + b.h };
      key = 'hk/' + b.h + '/' + b.to;
    } else {
      if (h.by === me || !(det.going || []).includes(me)) throw httpErr(403, 'not joined');
      to = [h.by];
      note = { title: cut(h.title, 40), body: first((det.names || {})[me]) + ' joined your event', tag: 'hjoin-' + b.h + '-' + me, url: '/?go=hud:' + b.h };
      key = 'hj/' + b.h + '/' + me;
    }
    kind = 'hud';
  } else if (t === 'join') {
    // v5.1.0: someone new. Kept for the once-a-day "new people" notification (runNewPeople); nothing is sent now.
    const n = await fsGet(token, 'newcomers/' + me);
    if (!fresh(n.at)) throw httpErr(403, 'too old');
    if (env.DB) { await ensureDb(env); await env.DB.prepare('INSERT OR IGNORE INTO newp (uid, name, at) VALUES (?, ?, ?)').bind(me, first(n.name), Date.now()).run(); }
    return { ok: true, people: 0, sent: 0 };
  } else if (t === 'rx') {
    need(b.owner, b.ev);
    const ev = await fsGet(token, `public/${b.owner}/events/${b.ev}`);
    if (!(ev.reactions || {})[me]) throw httpErr(403, 'no cheer');
    to = [b.owner];
    note = { title: first(await nameOf(token, me)) + ' cheered your post', body: cut(ev.text || 'Tap to see it', 100), tag: 'rx-' + b.ev, url: `/?go=post:${b.owner}:${b.ev}` };
    kind = 'reaction'; key = 'rx/' + b.ev + '/' + me;
  } else if (t === 'nudge' || t === 'shout') {
    need(b.to); await friendsOnly(token, me, b.to);
    const who = first(await nameOf(token, me)), nudge = t === 'nudge';
    if (nudge && (await fsGet(token, 'public/' + b.to)).noNudge === true) throw httpErr(403, 'no nudges');
    to = [b.to];
    note = nudge ? { title: who + ' nudged you', body: 'Time to move? Log something and nudge back.', tag: 'nudge-' + me, url: '/?go=inbox' }
      : { title: who + ' gave you a shout-out', body: 'Tap to read it.', tag: 'shout-' + me, url: '/?go=inbox' };
    kind = nudge ? 'nudge' : 'shoutout'; key = t + '/' + me;   // at most one an hour from the same person
  } else if (t === 'inv') {
    need(b.to, b.id); await friendsOnly(token, me, b.to);
    let what, url;
    if (b.k === 'hud') { const h = await fsGet(token, 'huddles/' + b.id); if (h.status !== 'on' || !(h.when > Date.now())) throw httpErr(403, 'huddle closed'); what = h.title; url = 'hud:' + b.id; kind = 'hudinvite'; }
    else if (b.k === 'club') { const c = await fsGet(token, 'clubs/' + b.id); if (c.by !== me || c.status !== 'on') throw httpErr(403, 'not yours'); what = c.name; url = 'club:' + b.id; kind = 'kcinvite'; }
    else if (b.k === 'chal') { const c = await fsGet(token, 'challenges/' + b.id); if (!(c.invited || []).includes(b.to) || (c.invby || {})[b.to] !== me) throw httpErr(403, 'not invited'); what = c.title; url = 'inbox'; kind = 'chal_invite'; }
    else throw httpErr(400, 'unknown invite');
    to = [b.to];
    note = { title: first(await nameOf(token, me)) + ' invited you', body: (b.k === 'hud' ? 'Event: ' : b.k === 'club' ? 'Community: ' : 'Challenge: ') + cut(what, 80), tag: 'inv-' + b.id, url: '/?go=' + url };
    key = 'inv/' + b.id + '/' + me;
  } else if (t === 'cchal') {
    need(b.c);
    if (typeof b.ym !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(b.ym)) throw httpErr(400, 'bad month');
    const c = await fsGet(token, `clubs/${b.c}/chal/${b.ym}`);
    if (c.by !== me || !fresh(c.at)) throw httpErr(403, 'not yours or too old');
    const club = await fsGet(token, 'clubs/' + b.c);
    to = await fsIds(token, `clubs/${b.c}/members`, 200);
    note = { title: 'New challenge in ' + cut(club.name, 40), body: cut(c.title, 60) + '. Tap to join.', tag: 'cchal-' + b.c, url: '/?go=club:' + b.c };
    kind = 'chal_new'; key = 'cc/' + b.c + '/' + b.ym;
  } else if (t === 'kpost') {
    // v6.1.0 (BUG-063): a post by the owner or an admin of a community reaches its members. Ordinary posts and the chat stay in the app.
    need(b.c, b.p);
    const p = await fsGet(token, `clubs/${b.c}/posts/${b.p}`);
    if (p.from !== me || !fresh(p.at)) throw httpErr(403, 'not yours or too old');
    const club = await fsGet(token, 'clubs/' + b.c), mem = await fsGet(token, `clubs/${b.c}/members/${me}`);
    if (club.by !== me && mem.role !== 'admin') throw httpErr(403, 'not an admin');
    to = await fsIds(token, `clubs/${b.c}/members`, 200);
    note = { title: cut(club.name, 40), body: first(p.name) + ': ' + cut(p.text || 'Shared a photo', 120), tag: 'kpost-' + b.c, url: '/?go=club:' + b.c };
    kind = 'club_post'; key = 'kp/' + b.c + '/' + b.p;
  } else throw httpErr(400, 'unknown type');

  to = [...new Set(to)].filter((u) => u && u !== me && ID.test(u));
  // D-13: these four are announced once for good, not just for an hour (the in-memory and cache marks below forget): a person could undo and redo
  // a cheer, a join or an invite and ring the same phone again and again. D1 keeps a row per thing for 30 days.
  if (['rx', 'hjoin', 'hok', 'inv'].includes(t) && await announcedBefore(env, key, Date.now())) return { ok: true, people: to.length, sent: 0, gone: 0 };
  const wide = t === 'cchal' || t === 'kpost', many = to.length > 1;
  if (many && await seen(key)) return { ok: true, people: to.length, sent: 0, gone: 0 }; // once for everyone: a check per person would pass 50 calls
  let sent = 0, gone = 0, phones = 0;
  await Promise.all(to.map(async (u) => {
    if (!many && await seen(key + '>' + u)) return;
    const rec = await getRec(env, u);
    if (!rec.subs.length) return;
    // v4: legacy pushOff list, then the alerts record (paused, group switched off, sender muted, recipient's quiet hours). The notice is
    // still in their inbox; only the phone ping is skipped. The reply to the app is the same either way, so a sender cannot tell if they are muted.
    if (!mayPush(rec, kind, me, Date.now(), t === 'msg' ? b.chat : '')) return;
    // v5.1.0: the free plan allows 50 outgoing calls a request, so a big community's news reaches 40 phones; the rest see it in the app.
    if (wide && (phones += rec.subs.length) > MAX_PHONES) return;
    const dead = [];
    await Promise.all(rec.subs.map(async (s) => {
      const st = await pushTo(env, s, note, kind === 'msg' ? 'high' : 'normal');
      if (st === 404 || st === 410) dead.push(s.endpoint); else if (st >= 200 && st < 300) sent++;
    }));
    if (dead.length) { gone += dead.length; for (const x of dead) await env.SUBS.delete('e:' + await topicOf(x)); rec.subs = rec.subs.filter((s) => !dead.includes(s.endpoint)); if (rec.subs.length) await env.SUBS.put('u:' + u, JSON.stringify(rec)); else await env.SUBS.delete('u:' + u); }
  }));
  console.log('send', JSON.stringify({ t, people: to.length, sent, gone }));
  return { ok: true, people: to.length, sent, gone };
}

// ---------- saved notices that also ring the phone (v6.1.0, BUG-048, BUG-058, BUG-063) ----------
// The app saves a notice in someone's inbox; the rules decide who may tell whom. Reading that notice back with the sender's own login
// (allowed for 3 minutes) is the proof. The words come from here and from the event or community itself, never from the app.
export const MAX_NOTES = 8, NOTE_PHONES = 15; // a notice read, two cache calls and a push per person: at most 50 calls out a request
const clockIn = (ms, tz) => new Date(ms + tz * 60000).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' });
export function noteText(kind, who, name, when, tz) {
  const N = cut(name || 'your event', 50);
  return { club_cancel: { title: N, body: who + ' cancelled this event.' }, club_time: { title: N, body: 'New time: ' + (when ? clockIn(when, tz) : 'tap to see it') + '. Still going?' },
    club_promo: { title: 'You’re in!', body: 'A spot opened in ' + N + '.' }, club_in: { title: 'You’re in!', body: 'A spot opened in ' + N + '.' }, club_removed: { title: N, body: 'The host removed you from this event.' }, club_declined: { title: N, body: 'The host couldn’t let you in this time.' },
    club_kcev: { title: N, body: who + ' added a new event. Tap to see it.' }, club_kcask: { title: N, body: who + ' asked to join. Tap to say yes or no.' }, club_kcok: { title: 'You’re approved!', body: 'Tap to join ' + N + '.' },
    club_kcrole: { title: N, body: 'Your role changed. Tap to see it.' }, club_kcout: { title: N, body: 'You’re no longer a member.' } }[kind] || null;
}
async function sendNotes(env, token, me, b) {
  const l = (Array.isArray(b.l) ? b.l : []).slice(0, MAX_NOTES).filter((x) => Array.isArray(x) && x.length === 2 && ID.test(x[0]) && typeof x[1] === 'string' && /^[A-Za-z0-9_-]{1,200}$/.test(x[1]) && x[0] !== me);
  const things = new Map(); let who = null, sent = 0, phones = 0;
  const thing = (p) => { if (!things.has(p)) things.set(p, fsGet(token, p)); return things.get(p); };
  await Promise.all(l.map(async ([to, id]) => {
    try {
      const rec = await getRec(env, to); if (!rec.subs.length) return;
      const n = await fsGet(token, `notifs/${to}/items/${id}`);
      if (n.from !== me || !fresh(n.at)) return;
      const m = /^(hud|kclub):([A-Za-z0-9_-]{1,80})$/.exec(String(n.ref || '')); if (!m || !noteText(n.kind, '', '', 0, 0)) return;
      if (!mayPush(rec, n.kind, me, Date.now())) return;
      if ((phones += rec.subs.length) > NOTE_PHONES || await seen('n/' + to + '/' + id + (n.kind === 'club_time' || n.kind === 'club_kcrole' ? '/' + Math.floor(Date.now() / 600e3) : ''))) return; // deleting a notice and sending it again rings once an hour; a new time or role, once in 10 minutes
      const d = await thing((m[1] === 'hud' ? 'huddles/' : 'clubs/') + m[2]);
      who = who || nameOf(token, me); const nm = first(await who);
      const tx = noteText(n.kind, nm, d.title || d.name, d.when, tzOf(rec.alerts || {}));
      const note = { ...tx, tag: n.kind === 'club_kcask' ? 'kcask-' + m[2] + '-' + me : (m[1] === 'hud' ? 'hud-' : 'kc-') + m[2], url: '/?go=' + (m[1] === 'hud' ? 'hud:' : 'club:') + m[2] };
      const dead = [];
      for (const s of rec.subs) { const st = await pushTo(env, s, note, 'normal'); if (st >= 200 && st < 300) sent++; else if (st === 404 || st === 410) dead.push(s.endpoint); }
      await dropDead(env, to, rec, dead);
    } catch (e) { if (!(e && e.status)) console.warn('note', e && e.message); }
  }));
  return { ok: true, people: l.length, sent };
}

// D-44: a phone whose push service said 404/410 is gone for good: forget it (its e: row too), and the whole entry when it was the last one.
async function dropDead(env, uid, rec, dead) {
  if (!dead.length) return;
  for (const x of dead) await env.SUBS.delete('e:' + await topicOf(x));
  rec.subs = rec.subs.filter((s) => !dead.includes(s.endpoint));
  if (rec.subs.length) await env.SUBS.put('u:' + uid, JSON.stringify(rec)); else await env.SUBS.delete('u:' + uid);
}
const nameOf = async (token, u) => (await fsGet(token, 'public/' + u).catch(() => ({}))).name;
async function friendsOnly(token, me, to) {
  const f = await fsGet(token, 'friends/' + (me < to ? me + '_' + to : to + '_' + me));
  if (!(f.members || []).includes(me) || !(f.members || []).includes(to)) throw httpErr(403, 'not friends');
}

// ---------- new people (v5.1.0) ----------
// Once a day, between 5 and 6 pm the person's own time: who joined since the last time, in one notification.
export function newPeopleNote(names) {
  const n = names.length; if (!n) return null;
  return { title: n === 1 ? names[0] + ' joined KinnFit' : n === 2 ? `${names[0]} and ${names[1]} joined KinnFit` : `${names[0]} and ${n - 1} others joined KinnFit`, body: n === 1 ? 'Say hi and add them as a friend.' : 'Say hi and add them as friends.', tag: 'newp', url: '/?go=inbox' };
}
export const newPeopleDue = (r, now) => { const m = localOf(now, tzOf(r)).min; return m >= 17 * 60 && m < 18 * 60 && now - Number(r.np || 0) > 20 * 3600e3; };
export async function runNewPeople(env, now) {
  if (!env.DB || !env.SUBS || !env.VAPID_JWK) return { sent: 0 };
  await ensureDb(env);
  await env.DB.prepare('DELETE FROM newp WHERE at < ?').bind(now - 30 * DAY).run();
  const joined = ((await env.DB.prepare('SELECT * FROM newp WHERE at > ? ORDER BY at DESC LIMIT 50').bind(now - 3 * DAY).all()).results || []);
  if (!joined.length) return { sent: 0 };
  const rows = ((await env.DB.prepare('SELECT * FROM rem WHERE opened > ? ORDER BY np').bind(now - 22 * DAY).all()).results || []).filter((r) => newPeopleDue(r, now));
  let sent = 0, phones = 0;
  for (const r of rows) {
    if (phones >= MAX_PHONES - MAX_DEVICES) break; // the next run, 15 minutes later, takes the rest
    try {
      const rec = await getRec(env, r.uid), mute = (rec.alerts && rec.alerts.mute) || {};
      const names = joined.filter((j) => j.uid !== r.uid && j.at > Number(r.np || 0) && !(mute[j.uid] === 0 || mute[j.uid] > now)).map((j) => first(j.name));
      const note = newPeopleNote(names); if (!note || !rec.subs.length) continue;
      if (!shouldPush({ alerts: rec.alerts, legacyOff: rec.off, kind: 'joined', from: '', nowMs: now, tzMin: tzOf(r) }).push) continue;
      await env.DB.prepare('UPDATE rem SET np = ? WHERE uid = ?').bind(now, r.uid).run(); // marked first, so a cut-short run never sends twice
      phones += rec.subs.length;
      const dead = [];
      for (const s of rec.subs) { const st = await pushTo(env, s, note, 'low'); if (st >= 200 && st < 300) sent++; else if (st === 404 || st === 410) dead.push(s.endpoint); }
      await dropDead(env, r.uid, rec, dead);
    } catch (e) { console.warn('new people', e && e.message); }
  }
  return { sent };
}

const ANNOUNCE_MS = 30 * 86400e3;
// true when this thing was announced before (and records it now when not). Without D1 the caller falls back to the short-lived marks.
async function announcedBefore(env, key, now) {
  if (!env.DB) return false;
  await ensureDb(env);
  const r = await env.DB.prepare('SELECT at FROM announced WHERE k = ? AND at > ?').bind(key, now - ANNOUNCE_MS).all();
  if ((r.results || []).length) return true;
  await env.DB.prepare('INSERT OR REPLACE INTO announced (k, at) VALUES (?, ?)').bind(key, now).run();
  return false;
}
// One notification per thing per person, even if the app asks twice.
const memo = new Map();
async function seen(k) {
  const now = Date.now();
  if (memo.size > 5000) for (const [a, t] of memo) if (now - t > 3600e3) memo.delete(a);
  if (memo.has(k)) return true; memo.set(k, now);
  try {
    const cache = caches.default, u = 'https://push-dedupe.kinnfit.invalid/' + encodeURIComponent(k);
    if (await cache.match(u)) return true;
    await cache.put(u, new Response('1', { headers: { 'Cache-Control': 'max-age=3600' } }));
  } catch (e) {}
  return false;
}
const rate = new Map();
function rateOk(uid) {
  const now = Date.now(), r = (rate.get(uid) || []).filter((t) => now - t < 600e3);
  if (r.length >= 120) return false;
  r.push(now); rate.set(uid, r); if (rate.size > 5000) rate.clear();
  return true;
}

// ---------- Firestore (read with the sender's login) ----------
// Checks the Firebase login token's signature with Google's public keys (no database read needed).
let jwks = null, jwksAt = 0, jwksTry = 0;
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
async function verifyToken(tok) {
  try {
    const parts = String(tok || '').split('.'); if (parts.length !== 3) return null;
    const dec = (s) => JSON.parse(new TextDecoder().decode(b64d(s)));
    const h = dec(parts[0]), p = dec(parts[1]), now = Date.now();
    if (h.alg !== 'RS256' || typeof h.kid !== 'string') return null;
    if (p.aud !== PROJECT || p.iss !== 'https://securetoken.google.com/' + PROJECT) return null;
    if (!p.exp || p.exp * 1000 < now || (p.iat && p.iat * 1000 > now + 300000)) return null;
    if (typeof p.sub !== 'string' || !ID.test(p.sub)) return null;
    if ((!jwks || now - jwksAt > 3600e3 || (!jwks[h.kid] && now - jwksAt > 60e3)) && now - jwksTry > 5e3) { jwksTry = now; // failed fetches are throttled too // v4.4.0 (audit Worker 10): a made-up key id can't make us re-fetch Google's keys more than once a minute
      const r = await fetch(JWKS_URL); if (!r.ok) return null;
      const j = await r.json(); jwks = {}; for (const k of j.keys || []) jwks[k.kid] = k; jwksAt = now;
    }
    const k = jwks[h.kid]; if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64d(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
    return ok ? p.sub : null;
  } catch (e) { return null; }
}

// ---------- daily reminders ----------
// The app sends a tiny summary of *today* (which meals are logged, glasses of water, moved or not, streak).
// Every 15 minutes the cron picks at most one reminder per person, and never more than their daily limit.
let dbReady = false;
async function ensureDb(env) {
  if (dbReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS rem (uid TEXT PRIMARY KEY, name TEXT, tz INTEGER, lim INTEGER, day TEXT, meals TEXT, water INTEGER, moved INTEGER, streak INTEGER, prot INTEGER, opened INTEGER, sday TEXT, sent TEXT, last INTEGER, cb INTEGER, cbn INTEGER)').run();
  try { await env.DB.prepare('ALTER TABLE rem ADD COLUMN lastwo INTEGER DEFAULT 0').run(); } catch (e) {} // v3.7: track last workout for the 3-day comeback nudge
  try { await env.DB.prepare('ALTER TABLE rem ADD COLUMN np INTEGER DEFAULT 0').run(); } catch (e) {} // v5.1.0: when they last heard about new people
  try { await env.DB.prepare(`ALTER TABLE rem ADD COLUMN la TEXT DEFAULT ''`).run(); } catch (e) {} // v6.4.0: their last active day, for the streak's last-chance reminder
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS newp (uid TEXT PRIMARY KEY, name TEXT, at INTEGER)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS announced (k TEXT PRIMARY KEY, at INTEGER)').run(); // D-13
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS rem_opened ON rem (opened)').run(); // D-08: the cron reads and purges by `opened`
  dbReady = true;
}
const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
async function saveStatus(env, uid, b) {
  // v4: keep the alerts preferences (and the time zone quiet hours need) in the KV record. Only for people who have a phone registered,
  // and only written when something changed (KV free plan: 1,000 writes a day).
  const rec = await getRec(env, uid);
  if (rec.subs.length && b.alerts !== undefined && mergeAlerts(rec, b.alerts, b.tz)) await env.SUBS.put('u:' + uid, JSON.stringify(rec));
  if (!env.DB) return { ok: false, reminders: false };
  await ensureDb(env);
  const day = typeof b.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : '';
  const meals = Array.isArray(b.meals) ? b.meals.filter((m) => MEALS.includes(m)).join(',') : '';
  const n = (v, lo, hi) => { v = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, v)); };
  const name = String(b.name || '').replace(/[<>]/g, '').trim().split(/\s+/)[0].slice(0, 20);
  const now = Date.now();
  const woAt = Number(b.woAt) > 0 ? Math.min(now, Math.round(Number(b.woAt))) : 0;
  const la = typeof b.la === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.la) && (!day || b.la <= day) ? b.la : '';
  await env.DB.prepare(`INSERT INTO rem (uid, name, tz, lim, day, meals, water, moved, streak, prot, opened, sday, sent, last, cb, cbn, lastwo, la)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, '', '', 0, 0, 0, ?12, ?13)
    ON CONFLICT(uid) DO UPDATE SET name = ?2, tz = ?3, lim = ?4, day = ?5, meals = ?6, water = ?7, moved = ?8, streak = ?9, prot = ?10, opened = ?11, la = ?13,
      cbn = CASE WHEN ?12 > lastwo THEN 0 ELSE cbn END,
      lastwo = CASE WHEN ?12 > lastwo THEN ?12 ELSE lastwo END`)
    .bind(uid, name, b.tz == null || b.tz === '' ? null : n(b.tz, -720, 840), n(b.lim, 0, 2), day, meals, n(b.water, 0, 30), b.moved ? 1 : 0, n(b.streak, 0, 3650), n(b.p, 0, 400), now, woAt, la).run();
  return { ok: true };
}

// What each reminder says. {name} {w} {p3} {streak} are filled in. Rotates by day so it doesn't repeat.
export const COPY = {
  morning: [
    ['Morning, {name} ☀️', 'Breakfast + a 10-min stretch = a win before 9. Log it in two taps.'],
    ['Fuel first, then flex 💪', 'Eggs, poha, idli or oats — eat something real, then move.'],
    ['New day, clean slate', 'Start with breakfast and a little movement. Small wins stack up.'],
    ['Up and at it, {name}', 'A good breakfast now = fewer 4 pm cravings. Log what you eat.']
  ],
  morningStreak: [
    ['{streak}-day streak 🔥', 'Keep it rolling today: breakfast, then get moving.'],
    ['{streak} active days, {name}', 'Breakfast and a little movement today adds one more.']
  ],
  brunch: [
    ['Skipped breakfast? 👀', 'No stress — make lunch count: protein + carbs, like dal-rice, paneer or chicken with roti.'],
    ['Running on chai? ☕', 'Your body needs real fuel. Aim for about {p3} g protein at lunch.'],
    ['Lunch is your comeback', 'Missed breakfast — go for a full plate: roti or rice, dal or egg, and some veggies.'],
    ['Don’t skip lunch too 🙏', 'Two skipped meals = low energy and late-night snacking. Grab a proper lunch.']
  ],
  water: [
    ['Sip check 💧', 'Only {w} glasses so far. Grab a bottle — 8 is the goal.'],
    ['Hydration > caffeination', '{w}/8 glasses today. Two more before 6?'],
    ['Headache? Could be water', 'You’re at {w} glasses. Top up and tap + glass.']
  ],
  move: [
    ['Still time to move 🚶', 'A 20-min walk counts. So does a quick home workout.'],
    ['Golden hour walk?', 'Step out for 20 minutes, log it, and today’s done.'],
    ['Your body called 📞', 'It wants 15 minutes of movement. Stretch, walk, dance — anything counts.']
  ],
  moveStreak: [
    ['{streak} days strong 🔥', '15 minutes of movement today adds another day to your streak.'],
    ['{streak} days and counting', 'A short walk is enough to make today count.']
  ],
  // v6.4.0: the streak breaks only after 3 missed days in a row. On the third day (two quiet days behind them) one of these goes out.
  lastChance: [
    ['Your {streak}-day streak needs you today 🔥', 'Two quiet days are fine. Log one meal or take a 10-minute walk today and it keeps going.'],
    ['Still time today, {name} 🌇', 'You started this to feel stronger. One small log today keeps all {streak} days.'],
    ['Future you says thanks 💪', 'Energy, sleep, mood: it all adds up. Log anything today to keep your {streak}-day streak.'],
    ['Small step, big streak', 'Fitness is about showing up, not being perfect. A meal or a short walk today keeps your {streak} days.'],
    ['Keep your {streak} days, {name}', 'No pressure, just one thing today: a meal, your weight or a walk round the block.'],
    ['Today keeps it alive ✨', 'Every active day so far still counts. Log one thing before bed and your {streak}-day streak carries on.']
  ],
  dinner: [
    ['Close your day ✅', 'Log dinner so your numbers are complete.'],
    ['What’s for dinner? 🍽️', 'Quick log before you forget — keeps your day honest.'],
    ['Last log of the day', 'Add dinner and see how close you got to your targets.']
  ],
  comeback: [
    ['We saved your spot 👋', 'A few days off? Happens. Log one thing today and you’re back.'],
    ['Your crew misses you', 'Pop in and log a glass of water. That’s it — that’s the comeback.'],
    ['Fresh start, {name}?', 'No guilt. One meal or one walk today and you’re back on track.']
  ]
};
// Time windows (local time, minutes after midnight). Each fires once a day at most.
const SLOTS = [
  { id: 'morning', at: 7 * 60 + 45, minLim: 2 },
  { id: 'brunch', at: 11 * 60 + 30, minLim: 1 },
  { id: 'water', at: 15 * 60 + 30, minLim: 2 },
  { id: 'move', at: 18 * 60 + 30, minLim: 1 },
  { id: 'dinner', at: 21 * 60, minLim: 2 }
];
const DAY = 86400e3;
function localOf(now, tz) { const d = new Date(now + tz * 60000); return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
function hashN(s, n) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % n; }
function addDay(k, n) { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
// v6.4.0: is the streak still alive today (at most 2 full days missed since the last active day), and is today its last chance?
// Rows saved before 6.4.0 have no last active day: then the streak counts only if the summary is from today or yesterday, as before.
export function streakNow(r, day) {
  const s = Number(r.streak || 0); if (!s) return { streak: 0, last: false };
  const la = typeof r.la === 'string' && r.la ? r.la : '';
  if (!la) return { streak: r.day === day || r.day === addDay(day, -1) ? s : 0, last: false };
  if (la > day || la < addDay(day, -3)) return { streak: 0, last: false };
  return { streak: s, last: la === addDay(day, -3) };
}
function fill(t, r) { return t.replace(/\{name\}/g, r.name || 'you').replace(/\{w\}/g, String(r.water || 0)).replace(/\{p3\}/g, String(Math.max(20, Math.round((r.prot || 90) / 3)))).replace(/\{streak\}/g, String(r.streak || 0)); }
// Decide whether this person gets a reminder right now. Returns { slot, title, body, url } or null.
export function pickReminder(r, now) {
  const lim = Number(r.lim || 0); if (!lim) return null;
  const L = localOf(now, tzOf(r));
  if (L.min < 7 * 60 + 30 || L.min >= 22 * 60) return null;            // quiet hours
  const sent = r.sday === L.day ? String(r.sent || '').split(',').filter(Boolean) : [];
  if (r.last && now - r.last < 3 * 3600e3) return null;                // at least 3 hours apart
  if (r.opened && now - r.opened < 90 * 60000) return null;             // they're using the app already
  const away = r.opened ? (now - r.opened) / DAY : 99;
  const woGap = Number(r.lastwo) ? (now - Number(r.lastwo)) / DAY : away;  // days since last WORKOUT (falls back to last-open)
  const pick = (list, key) => list[hashN(String(r.uid) + L.day + key, list.length)];
  const sk = streakNow(r, L.day), R = Object.assign({}, r, { streak: sk.streak });
  // v6.4.0: last chance for the streak (two days missed in a row, today still open): one warm reminder from 4 pm, inside their daily limit.
  if (sk.last && !sent.includes('last') && sent.length < lim && L.min >= 16 * 60 && L.min < 21 * 60) {
    const c = pick(COPY.lastChance, 'last');
    return { slot: 'last', title: fill(c[0], R), body: fill(c[1], R), url: '/?go=today' };
  }
  // No workout for 3+ days: one gentle comeback nudge in the evening, at most once per 3 days, 3 times per spell.
  // D-44: not when today's summary shows a meal, water or movement (they are using the app: "a few days off" would be wrong), and it counts toward the daily limit.
  const logged = r.day === L.day && (String(r.meals || '').split(',').some(Boolean) || Number(r.water || 0) > 0 || !!r.moved);
  if (woGap >= 3 && L.min >= 19 * 60 && L.min < 20 * 60 && !logged && sent.length < lim) {
    if (woGap <= 30 && Number(r.cbn || 0) < 3 && !(r.cb && now - r.cb < 3 * DAY)) {
      const c = COPY.comeback[(hashN(String(r.uid), 3) + Number(r.cbn || 0)) % COPY.comeback.length];
      return { slot: 'comeback', title: fill(c[0], r), body: fill(c[1], r), url: '/?go=today' };
    }
  }
  if (away >= 3) return null;  // fully gone (not even opening) — skip the daily nudges below
  if (sent.length >= lim) return null;
  if (sk.last && !sent.includes('last') && sent.length >= lim - 1) return null; // keep one of today's reminders for the last-chance one
  const today = r.day === L.day;
  const meals = today ? String(r.meals || '').split(',').filter(Boolean) : [];
  const moved = today && !!r.moved, water = today ? Number(r.water || 0) : 0;
  const streak = sk.streak; R.water = water;
  for (const s of SLOTS) {
    if (lim < s.minLim || sent.includes(s.id) || L.min < s.at || L.min >= s.at + 60) continue;
    let list = null;
    if (s.id === 'morning' && !meals.includes('Breakfast') && !moved) list = streak >= 2 ? COPY.morningStreak : COPY.morning;
    if (s.id === 'brunch' && !meals.includes('Breakfast') && !meals.includes('Lunch')) list = COPY.brunch;
    if (s.id === 'water' && water < 3) list = COPY.water;
    if (s.id === 'move' && !moved) list = streak >= 2 ? COPY.moveStreak : COPY.move;
    if (s.id === 'dinner' && meals.length && !meals.includes('Dinner')) list = COPY.dinner;
    if (!list) continue;
    const c = pick(list, s.id);
    return { slot: s.id, title: fill(c[0], R), body: fill(c[1], R), url: '/?go=today' };
  }
  return null;
}
async function runReminders(env, now) {
  if (!env.DB || !env.SUBS || !env.VAPID_JWK) return { sent: 0 };
  await ensureDb(env);
  // v4: forget reminder rows of people who stopped opening the app (they were already ignored after 22 days); the app re-sends on its next open.
  await env.DB.prepare('DELETE FROM rem WHERE opened < ?').bind(now - STALE_ROW_MS).run();
  await env.DB.prepare('DELETE FROM announced WHERE at < ?').bind(now - ANNOUNCE_MS).run(); // D-13
  const { results } = await env.DB.prepare('SELECT * FROM rem WHERE lim > 0 AND opened > ?').bind(now - 22 * DAY).all();
  // Speed 6.1: only people due in this 15-minute slot do any work (pickReminder needs no I/O); they are handled 25 at a
  // time instead of one after another (Cloudflare itself allows about 6 outgoing connections at once), and the reminder-row
  // updates go to D1 in batches of up to 25.
  const due = [];
  for (const r of results || []) { const p = pickReminder(r, now); if (p) due.push([r, p]); }
  // D-08 (swarm 2026-12-25): a run reminds at most REM_MAX_PEOPLE people and REM_MAX_PHONES phones (the free plan allows 50 outgoing calls a
  // run); the others are not touched and are taken by the next run, 15 minutes later. "Sent" is saved only after a push service said 2xx.
  let tried = 0;
  let sent = 0, failed = 0, pushFailed = 0, phones = 0; const stmts = [];
  // Sent-marks are saved as the run goes (every 25), so a run that is cut short loses at most the last few, never all.
  const flush = async () => { const part = stmts.splice(0); if (!part.length) return; try { if (env.DB.batch) await env.DB.batch(part); else for (const st of part) await st.run(); } catch (e) { for (const st of part) { try { await st.run(); } catch (e2) { console.warn('reminder row', e2 && e2.message); } } } };
  // One person's failure (a KV hiccup) must not lose the others: each is caught, and the rows already marked as sent are
  // saved in finally, so nobody gets the same reminder again on the next run.
  try { await pool(due, REM_PARALLEL, async ([r, p]) => { try {
    const rec = await getRec(env, r.uid);
    if (!rec.subs.length) { stmts.push(env.DB.prepare('DELETE FROM rem WHERE uid = ?').bind(r.uid)); return; }
    // v4: reminders follow the same rules as pushes (pause, Reminders switched off, quiet hours in the person's own time zone); no sender, so no mute.
    if (!shouldPush({ alerts: rec.alerts, legacyOff: rec.off, kind: 'rem', from: '', nowMs: now, tzMin: tzOf(r) }).push) return;
    if (tried >= REM_MAX_PEOPLE || (phones += rec.subs.length) > REM_MAX_PHONES) return; // the cap counts only people really reminded; skipped ones (quiet hours, paused) never use it up
    tried++; // out of calls for this run: not marked, the next run takes them
    const L = localOf(now, tzOf(r));
    const prev = r.sday === L.day ? String(r.sent || '').split(',').filter(Boolean) : [];
    // `last` is saved first (at least 3 hours between two reminders, even if this run is cut short); "sent" only after a 2xx below.
    await env.DB.prepare('UPDATE rem SET last = ? WHERE uid = ?').bind(now, r.uid).run();
    const note = { title: p.title, body: p.body, tag: 'rem', url: p.url };
    const dead = []; let ok = 0;
    for (const s of rec.subs) { const st = await pushTo(env, s, note, 'normal'); if (st === 404 || st === 410) dead.push(s.endpoint); else if (st >= 200 && st < 300) { sent++; ok++; } else pushFailed++; }
    if (ok) {
      if (p.slot === 'comeback') stmts.push(env.DB.prepare('UPDATE rem SET cb = ?, cbn = cbn + 1, sday = ?, sent = ?, last = ? WHERE uid = ?').bind(now, L.day, prev.concat(['comeback']).join(','), now, r.uid));
      else stmts.push(env.DB.prepare('UPDATE rem SET sday = ?, sent = ?, last = ? WHERE uid = ?').bind(L.day, prev.concat([p.slot]).join(','), now, r.uid));
      if (stmts.length >= 25) await flush();
    }
    if (dead.length) { rec.subs = rec.subs.filter((s) => !dead.includes(s.endpoint)); if (rec.subs.length) await env.SUBS.put('u:' + r.uid, JSON.stringify(rec)); else await env.SUBS.delete('u:' + r.uid); }
  } catch (e) { failed++; console.warn('reminder', e && e.message); } });
  } finally { await flush(); }
  console.log('reminders', JSON.stringify({ due: due.length, tried, sent, failed, pushFailed }));
  return { sent, due: due.length, failed, pushFailed };
}
export const REM_MAX_PEOPLE = 40, REM_MAX_PHONES = 40;
export const REM_PARALLEL = 25;
// Runs fn over items with at most n running at once.
export async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const x = items[i++]; await fn(x); } }));
}

const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/`;
async function fsGet(token, path) {
  const r = await fetch(FS + path, { headers: { Authorization: 'Bearer ' + token } });
  if (r.status === 404) throw httpErr(404, 'not found');
  if (!r.ok) throw httpErr(r.status === 401 ? 401 : 403, 'database said no');
  return fields((await r.json()).fields || {});
}
async function fsList(token, path, n) {
  const r = await fetch(FS + path + '?pageSize=' + n, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw httpErr(403, 'database said no');
  return ((await r.json()).documents || []).map((d) => fields(d.fields || {}));
}
async function fsIds(token, path, n) {
  const r = await fetch(FS + path + '?pageSize=' + n + '&mask.fieldPaths=role', { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw httpErr(403, 'database said no');
  return ((await r.json()).documents || []).map((d) => String(d.name || '').split('/').pop());
}
function val(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return fields(v.mapValue.fields || {});
  return null;
}
function fields(f) { const o = {}; for (const k in f) o[k] = val(f[k]); return o; }
function httpErr(status, msg) { const e = new Error(msg); e.status = status; return e; }

// ---------- Web Push (RFC 8291 encryption + RFC 8292 VAPID) ----------
const enc = new TextEncoder();
function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function b64e(u) { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function cat(...a) { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; }
async function hkdf(salt, ikm, info, bits) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bits));
}
export async function encrypt(sub, payload) {
  const uaPub = b64d(sub.keys.p256dh), auth = b64d(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 256);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 128);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 96);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(payload), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
let vapidKey = null;
async function vapid(env, endpoint) {
  const jwk = JSON.parse(env.VAPID_JWK);
  if (!vapidKey) vapidKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: jwk.d, x: jwk.x, y: jwk.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const pub = b64e(cat(new Uint8Array([4]), b64d(jwk.x), b64d(jwk.y)));
  const head = b64e(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64e(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTACT })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapidKey, enc.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64e(sig)}, k=${pub}`;
}
async function pushTo(env, sub, note, urgency) {
  try {
    const bodyBytes = await encrypt(sub, JSON.stringify(note));
    const r = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: await vapid(env, sub.endpoint), TTL: '86400', Urgency: urgency, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Topic: await topicOf(note.tag) },
      body: bodyBytes
    });
    console.log('push', new URL(sub.endpoint).hostname, r.status);
    return r.status;
  } catch (e) { return 0; }
}
