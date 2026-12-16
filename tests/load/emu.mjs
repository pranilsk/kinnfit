// Real app + real rules on the local Firestore emulator, with four made-up people. Nothing reaches the live project.
// 1) npx firebase emulators:start --only firestore --project demo-kinnfit   2) node tests/load/emu.mjs [port]
// Then open http://localhost:5182/?as=alice (or bob, cara, dave). alice and bob are friends; cara is public; dave is private.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc, setDoc, Timestamp} from 'firebase/firestore';

const here = fileURLToPath(new URL('.', import.meta.url)), top = join(here, '..', '..'), root = join(top, 'src'), port = +process.argv[2] || 5182;
const env = await initializeTestEnvironment({projectId: 'demo-kinnfit', firestore: {host: '127.0.0.1', port: 8080, rules: readFileSync(join(root, 'firestore.rules'), 'utf8')}});
const DAY = 864e5, t = ms => Timestamp.fromMillis(ms), key = ms => new Date(ms).toISOString().slice(0, 10);
async function seed() {
  await env.clearFirestore();
  const now = Date.now();
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore(), put = (p, d) => setDoc(doc(db, p), d);
    for (const [uid, name, priv] of [['alice', 'Alice', false], ['bob', 'Bob', false], ['cara', 'Cara', false], ['dave', 'Dave', true]]) {
      const code = (uid.toUpperCase() + 'ABCDEFGH').slice(0, 8).replace(/[IO01]/g, 'X');
      await put('users/' + uid, {termsVersion: '2099-01-01', termsAcceptedAt: t(now), adult: true, createdAt: t(now - 60 * DAY), dob: '1995-04-12', username: uid, code, codeV: 2, closeFriends: [], blocked: [], private: priv,
        profile: {name, dob: '1995-04-12', sex: 'm', height: 175, weight: 78, activity: 2, goal: 'lose', targetWeight: 72, pace: null}});
      await put('public/' + uid, {name, code, username: uid, lastActive: key(now), streak: 3, weekMin: 60, private: priv});
      await put('usernames/' + uid, {uid}); await put('codes/' + code, {uid});
      await put(`public/${uid}/events/e1`, {kind: 'win', text: name + ' ran 5k', aud: 'crew', at: t(now - 36e5), reactions: {}, nc: 0});
      await put(`discover/${uid}_e1`, {by: uid, name, kind: 'win', text: name + ' ran 5k', at: t(now - 36e5), exp: t(now + 20 * DAY), hide: priv});
    }
    await put('friends/alice_bob', {members: ['alice', 'bob'], at: t(now - DAY)});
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
