// Load-test stand-in for src/fb.js (same exports). Served by tests/load/serve.mjs in place of the real Firebase bundle,
// so the real app runs against an in-memory database filled with a big, made-up community. Nothing leaves the browser.
// URL options: ?users=20000&friends=300&events=20&lat=60 (query latency ms). Counters: window.__kf.
const Q = new URLSearchParams(location.search);
const N_USERS = +Q.get('users') || 20000, N_FRIENDS = +Q.get('friends') || 300, N_EV = +Q.get('events') || 20, LAT = Q.has('lat') ? +Q.get('lat') : 60;
const ME = 'meLoadTest01';
const K = window.__kf = {queries: 0, gets: 0, docsRead: 0, writes: 0, listens: 0, byColl: {}, seedMs: 0, docs: 0, long: []};
try { new PerformanceObserver(l => l.getEntries().forEach(e => K.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({type: 'longtask', buffered: true}); } catch (e) { /* no long-task API */ }

// ---------- store ----------
const colls = new Map(); // collection path -> Map(id -> data)
const split = p => { const i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
const coll = c => { let m = colls.get(c); if (!m) colls.set(c, m = new Map()); return m; };
const put = (p, d) => { const [c, id] = split(p); coll(c).set(id, d); };
const read = p => { const [c, id] = split(p); const m = colls.get(c); return m ? m.get(id) : undefined; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const ms = v => v instanceof Date ? v.getTime() : v;
const out = d => { if (!d) return d; const o = {}; for (const k in d) o[k] = ms(d[k]); return o; };
const count = (c, n) => { const key = c.replace(/\/[^/]+\//g, '/*/'); K.byColl[key] = (K.byColl[key] || 0) + n; K.docsRead += n; };

// ---------- seed ----------
const FIRST = ['Aarav', 'Priya', 'Rohan', 'Ananya', 'Vikram', 'Sneha', 'Arjun', 'Kavya', 'Rahul', 'Isha', 'Nithish', 'Meera', 'Karan', 'Divya', 'Aditya', 'Pooja', 'Siddharth', 'Neha', 'Varun', 'Riya'];
const LAST = ['Sharma', 'Iyer', 'Khan', 'Reddy', 'Patel', 'Nair', 'Gupta', 'Singh', 'Das', 'Menon'];
let seedRand = 7; const rnd = () => (seedRand = (seedRand * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const uid = i => 'u' + String(i).padStart(9, '0');
const nameOf = i => FIRST[i % FIRST.length] + ' ' + LAST[Math.floor(i / FIRST.length) % LAST.length];
const DAY = 864e5, now0 = Date.now();
const dayKey = t => new Date(t).toISOString().slice(0, 10);
let PHOTO = '';
function makePhoto() { // one ~90 KB JPEG, shared by every photo post (like real 1440 px photos at ~200 KB, but cheaper to hold)
  try { const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const g = c.getContext('2d');
    for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${(i * 37) % 360},70%,${30 + (i % 5) * 10}%)`; g.fillRect(rnd() * 1080, rnd() * 1080, 60 + rnd() * 200, 60 + rnd() * 200); }
    PHOTO = c.toDataURL('image/jpeg', 0.6); } catch (e) { PHOTO = ''; }
}
function seed() {
  const t0 = performance.now(); makePhoto();
  const friends = []; for (let i = 1; i <= N_FRIENDS; i++) friends.push(uid(i));
  const kinds = ['win', 'gym', 'run', 'win'];
  for (let i = 1; i <= N_USERS; i++) {
    const id = uid(i), pub = i % 10 < 7;
    const card = {name: nameOf(i), code: 'C' + String(i).padStart(7, '0'), username: 'user' + i, lastActive: dayKey(now0 - (i % 9) * DAY), streak: i % 40, weekMin: (i * 7) % 400, private: !pub};
    if (pub) { const pals = []; for (let k = 0; k < 20; k++) pals.push(uid(1 + Math.floor(rnd() * N_USERS))); card.pals = pals; }
    put('public/' + id, card);
  }
  friends.forEach((f, i) => {
    put('friends/' + [ME, f].sort().join('_'), {members: [ME, f].sort(), at: now0 - i * DAY});
    for (let e = 0; e < N_EV; e++) {
      const at = now0 - (e * 3 + (i % 5)) * 3600e3 * 6, rx = {}; for (let r = 0; r < (e % 7) * 4; r++) rx[uid(1 + ((i + r) % N_FRIENDS))] = pick(['🔥', '👏', '💪', '❤️']);
      const ev = {kind: pick(kinds), text: pick(['New 5k PR', 'Leg day done', 'Hit my protein goal', '10,000 steps', 'Morning run by the lake', 'Deadlift 140 kg']) + ' #' + e, aud: 'crew', at, reactions: rx, nc: e % 4};
      if (e % 4 === 0 && PHOTO) ev.photo = PHOTO;
      if (e === 0 && (i % 6 === 0 || i === 1)) { ev.kind = 'story'; ev.at = now0 - (i % 20) * 3600e3; }
      put(`public/${f}/events/e${e}`, ev);
      for (let c = 0; c < ev.nc; c++) put(`public/${f}/events/e${e}/comments/c${c}`, {from: friends[(i + c + 1) % friends.length], name: nameOf(i + c + 1), text: 'Nice one! 💪 ' + c, at: at + c * 6e4});
    }
  });
  // v5.0.3: always seed your own story and one unseen friend story, so the preview shows both story rings (a cropped ring once shipped unseen).
  put(`public/${ME}/events/mystory`, {kind: 'story', text: 'My story', aud: 'crew', at: now0 - 2 * 3600e3, reactions: {}, nc: 0, ...(PHOTO ? {photo: PHOTO} : {})});
  for (let e = 0; e < 60; e++) put(`public/${ME}/events/m${e}`, {kind: pick(kinds), text: 'My post ' + e, aud: 'crew', at: now0 - e * DAY / 2, reactions: {}, nc: 0, ...(e % 5 === 0 && PHOTO ? {photo: PHOTO} : {})});
  put('public/' + ME, {name: 'Load Tester', code: 'LOADTEST', username: 'loadtester', lastActive: dayKey(now0), streak: 12, weekMin: 240, private: false});
  for (let d = 0; d < 2000; d++) { const a = N_FRIENDS + 1 + Math.floor(rnd() * (N_USERS - N_FRIENDS - 1)); put(`discover/${uid(a)}_d${d}`, {by: uid(a), name: nameOf(a), kind: pick(['win', 'run', 'workout', 'photo']), text: 'Discover post ' + d, at: now0 - d * 6e5, exp: now0 + 20 * DAY, hide: false, ...(d % 3 === 0 && PHOTO ? {photo: PHOTO} : {})});
    // v5.0.4: the author's real post behind the newest copies, so Discover shows cheers and comments.
    if (d < 60) put(`public/${uid(a)}/events/d${d}`, {kind: 'win', text: 'Discover post ' + d, aud: 'crew', at: now0 - d * 6e5, reactions: d % 4 ? {[uid(a + 1)]: '🔥'} : {}, nc: 0}); }
  for (let n = 0; n < 300; n++) put(`notifs/${ME}/items/n${n}`, {kind: pick(['reaction', 'comment', 'accepted']), from: friends[n % friends.length], name: nameOf(1 + n % N_FRIENDS), emoji: '🔥', text: 'Leg day done', ref: 'e1', at: now0 - n * 36e5, read: n > 20});
  for (let r = 0; r < 40; r++) { const f = uid(N_FRIENDS + 1 + r); put(`requests/${f}_${ME}`, {from: f, to: ME, fromName: nameOf(N_FRIENDS + 1 + r), toName: "Load Tester", at: now0 - r * 36e5}); }
  for (let c = 0; c < 60; c++) {
    const f = friends[c], id = c < 50 ? [ME, f].sort().join('_') : 'g' + c, members = c < 50 ? [ME, f].sort() : [ME].concat(friends.slice(c, c + 8));
    put('chats/' + id, {type: c < 50 ? 'dm' : 'group', name: c < 50 ? '' : 'Group ' + c, members, admins: c < 50 ? [] : [ME], lastText: 'See you at 6?', lastAt: now0 - c * 36e5, lastBy: f, names: {[f]: nameOf(c + 1)}});
    const n = c < 5 ? 400 : 25; for (let m = 0; m < n; m++) put(`chats/${id}/messages/m${String(m).padStart(4, '0')}`, {from: m % 2 ? ME : f, text: 'Message ' + m + ' — on for tomorrow?', at: now0 - (n - m) * 6e4});
  }
  const days = {}; for (let d = 0; d < 365; d++) { const k = dayKey(now0 - d * DAY);
    days[k] = {food: [{food: 'Roti / chapati', qty: 2, meal: 'lunch'}, {food: 'Dal tadka', qty: 1, meal: 'lunch'}, {food: 'Boiled egg', qty: 3, meal: 'breakfast'}, {food: 'Plain rice', qty: 1, meal: 'dinner'}, {food: 'Banana', qty: 1, meal: 'snack'}, {food: 'Whey protein', qty: 1, meal: 'snack'}],
      weight: 78 - d * 0.01, water: 8, sleep: 7, acts: d % 2 ? [{kind: 'Walk', min: 30, id: 'a' + d}] : [], sets: d % 3 === 0 ? [{ex: 'bench', w: 60, r: 8}, {ex: 'squat', w: 80, r: 5}] : []}; }
  Object.entries(days).forEach(([k, v]) => put(`users/${ME}/days/${k}`, v));
  put('users/' + ME, {termsVersion: '2099-01-01', termsAcceptedAt: now0, adult: true, createdAt: now0 - 400 * DAY, dob: '1995-04-12', username: 'loadtester', code: 'LOADTEST', codeV: 2,
    profile: {name: 'Load Tester', dob: '1995-04-12', sex: 'm', height: 175, weight: 78, activity: 2, goal: 'lose', targetWeight: 72, pace: null}, closeFriends: friends.slice(0, 20), blocked: [], private: false, challenge: {v: 2, hidden: true}});
  put('usernames/loadtester', {uid: ME}); put('codes/LOADTEST', {uid: ME});
  put('stats/' + ME, {joined: dayKey(now0 - 400 * DAY)});
  friends.slice(0, 20).forEach(f => put(`public/${f}/close/${ME}`, {at: now0}));
  // v4.6.0: communities: one I own, one I joined, one whose chat is for admins, two more to find.
  const KND = ['run', 'gym', 'walk', 'yoga', 'cycle'];
  for (let k = 0; k < 8; k++) {
    const by = k === 0 ? ME : uid(N_FRIENDS + 50 + k), id = by + '_1', lat = 12.93 + (k % 4) * 0.02, lng = 77.59 + (k % 3) * 0.02, at = now0 - (k + 5) * DAY;
    put('clubs/' + id, {by, byName: k === 0 ? 'Load' : nameOf(N_FRIENDS + 50 + k).split(' ')[0], name: ['Jayanagar Runners', 'Iron Temple Crew', 'Lalbagh Walkers', 'Sunrise Yoga', 'Namma Cyclists', 'HSR Lifters', 'Cubbon 5k', 'Evening Walks'][k], kind: KND[k % 5], about: 'Easy sessions, all levels welcome.', area: 'Near Jayanagar, Bengaluru', lat, lng, cell: Math.floor(lat * 4) + '_' + Math.floor(lng * 4), mode: k === 4 ? 'ask' : 'open', n: 40 + k, at, status: 'on',
      rules: 'Be kind.\nNo selling, no phone numbers.\nMeet in public places.', post: k === 2 ? 'admins' : 'all', talk: k === 2 ? 'admins' : 'all', photos: true, links: false, slow: k === 1, pin: k === 1 ? 'p0' : '', evs: [{id: 'zz' + k, title: 'Sunday session', when: now0 + 3 * DAY}]});
    put('clubs/' + id + '/private/detail', {place: 'West gate', plat: lat, plng: lng});
    put('huddles/zz' + k, {v: 2, by, byName: 'Asha', title: 'Sunday session', kind: KND[k % 5], when: now0 + 3 * DAY, dur: 60, area: 'Near Jayanagar, Bengaluru', lat, lng, cell: Math.floor(lat * 4) + '_' + Math.floor(lng * 4), mode: 'open', cap: 20, n: 4, wn: 0, status: 'on', at, edited: false, club: id});
    if (k < 3) put('clubs/' + id + '/members/' + ME, {name: 'Load', role: k === 0 ? 'owner' : 'member', at, kg: at});
    for (let m = 0; m < 40; m++) put('clubs/' + id + '/members/' + uid(m + 1), {name: nameOf(m + 1).split(' ')[0], role: m === 0 ? 'admin' : m === 1 ? 'mentor' : 'member', at: at + m, kg: at});
    for (let p = 0; p < 45; p++) put('clubs/' + id + '/posts/p' + p, {from: uid(p % 40 + 1), name: nameOf(p % 40 + 1).split(' ')[0], role: p % 40 === 0 ? 'admin' : p % 40 === 1 ? 'mentor' : 'member', kind: p === 0 ? 'news' : ['post', 'win', 'plan'][p % 3], text: p === 0 ? 'Sunday run starts 6 am at the west gate.' : 'Community post ' + p, at: now0 - p * 36e5, up: p % 4 ? [uid(5), uid(6)] : [], ...(p % 7 === 3 && PHOTO ? {photo: PHOTO} : {})});
    for (let m = 0; m < 80; m++) put('clubs/' + id + '/messages/m' + String(m).padStart(3, '0'), {from: uid(m % 6 + 1), name: nameOf(m % 6 + 1).split(' ')[0], role: m % 6 === 0 ? 'admin' : 'member', text: 'Chat message ' + m, at: now0 - (80 - m) * 6e4});
    // v5.1.0: a live challenge in a community I joined (k 1); none yet in the one I own (k 0).
    if (k === 1) { const ym = new Date(now0).toISOString().slice(0, 7), cp = 'clubs/' + id + '/chal/' + ym; put(cp, {title: '50 km this month', metric: 'distance', target: 50, by, at: now0 - DAY});
      for (let m = 0; m < 12; m++) put(cp + '/scores/' + uid(m + 1), {name: nameOf(m + 1).split(' ')[0], total: 61000 - m * 4700, at: now0}); }
    if (k < 3) { const u = read('users/' + ME); u.kclubs = (u.kclubs || []).concat([id]); }
  }
  for (let i = 0; i < 6; i++) { const id = uid(N_FRIENDS + 300 + i); put('findme/' + id, {name: nameOf(N_FRIENDS + 300 + i).split(' ')[0], at: now0 - i * DAY, r: (i + 0.5) / 6}); if (!read('public/' + id)) put('public/' + id, {name: nameOf(N_FRIENDS + 300 + i), private: true, streak: 0, weekMin: 0, code: 'F' + i, lastActive: ''}); } // v5.2.0: people who said yes to being suggested (private accounts)
  for (let i = 0; i < 4; i++) put('newcomers/' + uid(N_FRIENDS + 200 + i), {name: nameOf(N_FRIENDS + 200 + i).split(' ')[0], at: now0 - i * DAY - 36e5}); // v5.1.0
  let n = 0; colls.forEach(m => { n += m.size; }); K.docs = n; K.seedMs = Math.round(performance.now() - t0);
  console.info('[load] seeded', n, 'documents in', K.seedMs, 'ms');
}

// ---------- queries ----------
const cmp = (a, op, b) => { a = ms(a); b = Array.isArray(b) ? b.map(ms) : ms(b);
  switch (op) { case '==': return a === b; case '!=': return a !== b; case '<': return a < b; case '<=': return a <= b; case '>': return a > b; case '>=': return a >= b;
    case 'array-contains': return Array.isArray(a) && a.includes(b); case 'in': return b.includes(a); case 'array-contains-any': return Array.isArray(a) && a.some(x => b.includes(x)); default: return false; } };
function run(c, o = {}) {
  const m = colls.get(c); if (!m) return [];
  let rows = [];
  for (const [id, d] of m) {
    if (o.idFrom && id < o.idFrom) continue; if (o.idTo && id >= o.idTo) continue;
    if ((o.where || []).every(([f, op, v]) => cmp(d[f], op, v))) rows.push(Object.assign({id}, out(d)));
  }
  if (o.orderBy) { const [f, dir] = o.orderBy, s = dir === 'desc' ? -1 : 1; rows.sort((a, b) => (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * s); }
  else rows.sort((a, b) => (a.id > b.id ? 1 : -1));
  if (o.limit) rows = rows.slice(0, o.limit);
  return rows;
}

// ---------- sentinels and writes ----------
const S = k => ({__s: k});
function apply(cur, data, merge) {
  const d = merge ? Object.assign({}, cur || {}) : {};
  for (const [k, v] of Object.entries(data)) {
    const path = k.split('.'); let o = d; for (let i = 0; i < path.length - 1; i++) { o[path[i]] = Object.assign({}, o[path[i]] || {}); o = o[path[i]]; }
    const last = path[path.length - 1], old = o[last];
    if (v && v.__s === 'now') o[last] = Date.now();
    else if (v && v.__s === 'del') delete o[last];
    else if (v && v.__s === 'inc') o[last] = (+old || 0) + v.n;
    else if (v && v.__s === 'add') o[last] = Array.from(new Set((old || []).concat(v.v)));
    else if (v && v.__s === 'rm') o[last] = (old || []).filter(x => !v.v.includes(x));
    else o[last] = v;
  }
  return d;
}
const watchers = new Set();
function changed(p) { const [c] = split(p); watchers.forEach(w => { if (w.coll === c || w.path === p) w.fire(); }); }
function write(p, data, mode) { K.writes++; const cur = read(p); if (mode === 'update' && !cur) { const e = new Error('No document to update'); e.code = 'not-found'; throw e; }
  put(p, apply(cur, mode === 'merge' ? deep(cur, data) : data, mode !== 'set')); changed(p); }
// set(..., merge) merges maps field by field, as Firestore does (a shallow merge here once wiped profile fields).
function deep(cur, d) { const o = Object.assign({}, d); for (const k in o) { const v = o[k], c = cur && cur[k]; if (plain(v) && plain(c)) o[k] = apply(c, deep(c, v), true); } return o; }
function plain(v) { return !!v && Object.getPrototypeOf(v) === Object.prototype && !v.__s; }

// ---------- exports (same names as src/fb.js) ----------
export const isMock = true;
let user = null; const userCbs = new Set();
export function init() { if (!colls.size) seed(); user = {uid: ME, email: 'load@example.test', emailVerified: true, name: 'Load Tester'}; setTimeout(() => userCbs.forEach(cb => cb(user)), 0); }
export function onUser(cb) { userCbs.add(cb); if (user) setTimeout(() => cb(user), 0); return () => userCbs.delete(cb); }
export async function signIn() { return user; } export async function signUp() { return user; } export async function resendVerify() {} export async function refreshUser() { return user; }
export async function resetPw() {} export async function logOut() { user = null; userCbs.forEach(cb => cb(null)); } export async function reauth() {} export async function deleteAuthUser() {}
export async function idToken() { return 'load-test'; } export async function clearCache() {}
export function onPending(cb) { cb(0); }
export const now = () => S('now'), delField = () => S('del'), inc = n => ({__s: 'inc', n}), arrAdd = (...v) => ({__s: 'add', v}), arrDel = (...v) => ({__s: 'rm', v});
export async function get(p) { K.gets++; count(split(p)[0], 1); await wait(LAT * 0.7); const d = read(p); return d ? out(d) : null; }
const shape = (c, o) => c.replace(/\/[^/]+\//g, '/*/') + ' ' + JSON.stringify(o || {}).replace(/u0\d+|meLoadTest01|\d{10,}/g, '#');
// ?flaky=fail|hang|empty&until=15000: a bad connection. Until that many ms after opening, reading anyone else's posts fails,
// never answers, or comes back empty from this phone's saved copy (which is what Firestore does when it thinks it is offline).
const FLAKY = Q.get('flaky'), UNTIL = +Q.get('until') || 15000;
export async function list(c, o) { if (FLAKY && performance.now() < UNTIL && c.startsWith('public/') && c.endsWith('/events') && c !== `public/${ME}/events`) { await wait(LAT); if (FLAKY === 'fail') throw new Error('unavailable'); if (FLAKY === 'hang') return new Promise(() => {}); const none = []; none.fromCache = true; return none; } K.queries++; const key = shape(c, o); (K.qlog || (K.qlog = {}))[key] = (K.qlog[key] || 0) + 1; (K.qt || (K.qt = [])).push([Math.round(performance.now()), key.slice(0, 40)]); await wait(LAT); const r = run(c, o); count(c, Math.max(1, r.length)); return r; }
export async function set(p, d, merge) { await wait(LAT * 0.5); write(p, d, merge ? 'merge' : 'set'); }
export async function update(p, d) { await wait(LAT * 0.5); write(p, d, 'update'); }
export async function del(p) { await wait(LAT * 0.5); const [c, id] = split(p); const m = colls.get(c); if (m) m.delete(id); K.writes++; changed(p); }
export async function add(c, d) { const id = 'x' + Math.random().toString(36).slice(2, 12); await set(c + '/' + id, d); return id; }
export async function batch(ops) { await wait(LAT * 0.5); ops.forEach(o => { if (o.op === 'set') write(o.path, o.data, o.merge ? 'merge' : 'set'); else if (o.op === 'update') write(o.path, o.data, 'update'); else if (o.op === 'delete') { const [c, id] = split(o.path); const m = colls.get(c); if (m) m.delete(id); changed(o.path); } }); }
export function watch(c, o, cb) {
  K.listens++; let t = null, live = true;
  const w = {coll: c, fire() { if (t || !live) return; t = setTimeout(() => { t = null; if (!live) return; const r = run(c, o); count(c, Math.max(1, r.length)); cb(r); }, LAT / 2); }};
  watchers.add(w); w.fire(); return () => { live = false; watchers.delete(w); };
}
export function watchDoc(p, cb) {
  K.listens++; let t = null, live = true;
  const w = {path: p, fire() { if (t || !live) return; t = setTimeout(() => { t = null; if (!live) return; count(split(p)[0], 1); const d = read(p); cb(d ? out(d) : null); }, LAT / 2); }};
  watchers.add(w); w.fire(); return () => { live = false; watchers.delete(w); };
}
