// 100 made-up people (u001-u100), 6 communities and 6 events on the LOCAL Firestore emulator, with the real app and the real rules.
// Started by run.mjs. GET /__seed puts everything back to the start. Open http://localhost:5182/?as=u001 to look around by hand.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc, setDoc, Timestamp} from 'firebase/firestore';

const top = fileURLToPath(new URL('../../', import.meta.url)), here = join(top, 'tests', 'load'), root = join(top, 'src'), port = +process.argv[2] || 5182;
const env = await initializeTestEnvironment({projectId: 'demo-kinnfit', firestore: {host: '127.0.0.1', port: 8080, rules: readFileSync(join(root, 'firestore.rules'), 'utf8')}});
const DAY = 864e5, t = ms => Timestamp.fromMillis(ms), key = ms => new Date(ms).toISOString().slice(0, 10);
async function seed() {
  await env.clearFirestore();
  const now = Date.now();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore(), jobs = [], put = (p, d) => { jobs.push(() => setDoc(doc(db, p), d)); };
    const N = 100, uid = i => 'u' + String(i).padStart(3, '0'), pair = (x, y) => x < y ? x + '_' + y : y + '_' + x;
    const FIRST = ['Aarav','Priya','Rohan','Ananya','Vikram','Sneha','Arjun','Kavya','Rahul','Isha','Nithish','Meera','Karan','Divya','Aditya','Pooja','Siddharth','Neha','Varun','Riya'], LAST = ['Sharma','Iyer','Khan','Reddy','Patel'];
    const name = i => FIRST[(i - 1) % 20] + ' ' + LAST[Math.floor((i - 1) / 20)], first = i => name(i).split(' ')[0];
    const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ', code = i => 'KF' + AL[Math.floor(i / 24)] + AL[i % 24] + '2345';
    // u001-u090: circle of friends (3 each side). u091-u100: brand new, no friends, no logs. Every 5th is private. u010 blocked u011.
    const friends = i => { if (i > 90) return []; const o = []; for (const d of [-3, -2, -1, 1, 2, 3]) { const j = ((i - 1 + d + 90) % 90) + 1; if (!((i === 10 && j === 11) || (i === 11 && j === 10))) o.push(j); } return o; };
    const KND = ['run', 'gym', 'walk', 'yoga', 'cycle', 'run'], MODES = ['open', 'open', 'ask', 'invite', 'open', 'open'], WHO = ['all', 'admins', 'all', 'all', 'mentors', 'all'];
    const clubs = KND.map((kind, k) => ({id: uid(k + 1) + '_1', own: k + 1, kind, k, at: t(now - (k + 5) * DAY), members: Array.from({length: k === 5 ? 1 : 12}, (_, m) => m === 0 ? k + 1 : 20 + k * 11 + m)}));
    const inClub = {}; clubs.forEach(q => q.members.forEach(m => (inClub[m] = inClub[m] || []).push(q.id)));
    for (let i = 1; i <= N; i++) { const id = uid(i), priv = i % 5 === 0, fresh = i > 90;
      put('users/' + id, {termsVersion: '2099-01-01', termsAcceptedAt: t(now), adult: true, createdAt: t(now - (fresh ? 0 : 60) * DAY), dob: '1995-04-12', username: 'user' + i, code: code(i), codeV: 2, closeFriends: i % 10 === 1 ? friends(i).slice(0, 1).map(uid) : [], blocked: i === 10 ? ['u011'] : [], private: priv, hcells: ['51_310'], kclubs: inClub[i] || [],
        profile: {name: name(i), dob: '1995-04-12', sex: i % 2 ? 'm' : 'f', height: 160 + i % 30, weight: 55 + i % 40, activity: i % 4, goal: ['lose', 'keep', 'gain'][i % 3], targetWeight: 60 + i % 20, pace: null}});
      put('public/' + id, {name: name(i), code: code(i), username: 'user' + i, lastActive: key(now - (i % 4) * DAY), streak: i % 40, weekMin: (i * 7) % 300, private: priv});
      put('usernames/user' + i, {uid: id}); put('codes/' + code(i), {uid: id});
      if (!fresh) { put(`public/${id}/events/e1`, {kind: 'win', text: first(i) + ' ran 5k', aud: 'crew', at: t(now - i * 6e5), reactions: {}, nc: 0});
        put(`public/${id}/events/e2`, {kind: 'win', text: first(i) + ' close post', aud: 'close', at: t(now - i * 7e5), reactions: {}, nc: 0});
        if (!priv) put(`discover/${id}_e1`, {by: id, name: first(i), kind: 'win', text: first(i) + ' ran 5k', at: t(now - i * 6e5), exp: t(now + 20 * DAY), hide: false});
        for (let d = 1; d < 5; d++) put(`users/${id}/days/${key(now - d * DAY)}`, {water: 4, weight: 55 + i % 40, sleep: 7, food: [{n: 'Dal', q: 1, kcal: 200, p: 12, c: 30, f: 4, s: 'lunch'}]}); }
      for (const j of friends(i)) if (i < j) put('friends/' + pair(id, uid(j)), {members: [id, uid(j)].sort(), at: t(now - DAY)});
      if (i % 10 === 1) friends(i).slice(0, 1).forEach(j => put(`public/${id}/close/${uid(j)}`, {at: t(now)}));
    }
    for (const q of clubs) { const lat = 12.93 + q.k * 0.01, lng = 77.59 + q.k * 0.01, nm = ['Jayanagar Runners', 'Iron Temple Crew', 'Lalbagh Walkers', 'Sunrise Yoga', 'Namma Cyclists', 'Cubbon Five'][q.k], by = uid(q.own), cell = Math.floor(lat * 4) + '_' + Math.floor(lng * 4), ev = 'ev' + q.k;
      put('clubs/' + q.id, {by, byName: first(q.own), name: nm, kind: q.kind, about: 'Easy sessions, all levels welcome.', area: 'Near Jayanagar, Bengaluru', lat, lng, cell, mode: MODES[q.k], n: q.members.length, at: q.at, status: 'on', rules: 'Be kind.', post: WHO[q.k], talk: 'all', host: 'admins', photos: true, links: false, slow: false, pin: '', evs: [{id: ev, title: 'Sunday session', when: t(now + 3 * DAY)}]});
      put('kcnames/' + nm.toLowerCase().replace(/ /g, '-'), {cid: q.id, by, name: nm, w: nm.toLowerCase().split(' ')});
      put(`clubs/${q.id}/private/detail`, {place: 'West gate', plat: lat, plng: lng});
      q.members.forEach((m, x) => put(`clubs/${q.id}/members/${uid(m)}`, {name: first(m), role: x === 0 ? 'owner' : x === 1 ? 'admin' : x === 2 ? 'mentor' : 'member', at: q.at, kg: q.at}));
      for (let p = 0; p < 4; p++) { const m = q.members[p % q.members.length]; put(`clubs/${q.id}/posts/p${p}`, {from: uid(m), name: first(m), role: ['owner', 'admin', 'mentor', 'member'][p % Math.min(4, q.members.length)], kind: 'post', text: 'Community post ' + p, at: t(now - p * 36e5), up: []}); }
      put('huddles/' + ev, {v: 2, by, byName: first(q.own), title: 'Sunday session', kind: q.kind, when: t(now + 3 * DAY), dur: 60, area: 'Near Jayanagar, Bengaluru', lat, lng, cell, mode: 'open', cap: 20, n: 1, wn: 0, status: 'on', at: t(now - DAY), edited: false, kc: q.id});
      put(`huddles/${ev}/private/detail`, {by, place: 'West gate', plat: lat, plng: lng, going: [by], waitlist: [], names: {[by]: first(q.own)}, wnames: {}, nope: [], note: ''});
    }
    while (jobs.length) await Promise.all(jobs.splice(0, 60).map(f => f()));
  });
}
await seed();
const CSP = (/Content-Security-Policy:\s*(.+)/.exec(readFileSync(join(root, '_headers'), 'utf8')) || [])[1].trim().replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:8080");
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    if (p === '/__seed') { await seed(); res.end('seeded'); return; }
    const sdk = /^\/sdk\/(firebase-[a-z-]+\.js)$/.exec(p);
    const file = p === '/fb.js' ? join(here, 'emufb.js') : p === '/__walk.js' ? join(here, 'walk.js') : sdk ? join(top, 'node_modules', 'firebase', sdk[1]) : normalize(join(root, p));
    if (p !== '/fb.js' && p !== '/__walk.js' && !sdk && !file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    if (p === '/sw.js') { res.writeHead(404); res.end(); return; } // no offline copy here: always the current files
    let body = await readFile(file); if (sdk) body = String(body).replace(/https:\/\/www\.gstatic\.com\/firebasejs\/[0-9.]+\//g, '/sdk/');
    res.writeHead(200, {'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP}); res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log('emulator app on http://localhost:' + port + '/?as=alice'));
