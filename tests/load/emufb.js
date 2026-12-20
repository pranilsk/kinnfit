// Emulator stand-in for src/fb.js (same exports). Served by tests/load/emu.mjs: the real app and the real security rules,
// on the local Firestore emulator with made-up people. Nothing reaches the live project.
// URL option: ?as=alice|bob|cara|dave. Every operation is logged in window.__ops; refused ones have .err.
import {initializeApp} from '/sdk/firebase-app.js';
import * as F from '/sdk/firebase-firestore.js';
const asked = new URLSearchParams(location.search).get('as'); if (asked) sessionStorage.setItem('emu-as', asked);
const ME = sessionStorage.getItem('emu-as') || 'alice';
const ops = window.__ops = [];
const show = d => { try { return JSON.stringify(d, (k, v) => typeof v === 'string' && v.length > 120 ? v.slice(0, 60) + '…' + v.length : v); } catch (e) { return String(d); } };
const track = (op, path, data, p) => { const o = {op, path, data: data === undefined ? '' : show(data)}; ops.push(o); return p.then(r => { o.ok = true; if (r && r.docs) o.n = r.docs.length || 1; // n = documents read, as Firebase counts them
  return r; }, e => { o.err = e.code || e.message; o.msg = String(e.message).slice(0, 300); throw e; }); };
export const isMock = false;
let db, user = null; const cbs = new Set();
export function init() {
  const app = initializeApp({projectId: 'demo-kinnfit', apiKey: 'demo'});
  db = F.initializeFirestore(app, {localCache: F.memoryLocalCache()});
  F.connectFirestoreEmulator(db, '127.0.0.1', 8080, {mockUserToken: {sub: ME, email: ME + '@example.test', email_verified: true}});
  user = {uid: ME, email: ME + '@example.test', emailVerified: true, name: ME[0].toUpperCase() + ME.slice(1)};
  setTimeout(() => cbs.forEach(cb => cb(user)), 0);
}
export function onUser(cb) { cbs.add(cb); if (user) setTimeout(() => cb(user), 0); return () => cbs.delete(cb); }
export async function signIn() { return user; } export async function signUp() { return user; } export async function resendVerify() {} export async function refreshUser() { return user; }
export async function resetPw() {} export async function logOut() { user = null; cbs.forEach(cb => cb(null)); } export async function reauth() {} export async function deleteAuthUser() {}
export async function idToken() { return 'emu'; } export async function clearCache() {}
export function onPending(cb) { cb(0); }
export const now = () => F.serverTimestamp(), delField = () => F.deleteField(), inc = n => F.increment(n), arrAdd = (...v) => F.arrayUnion(...v), arrDel = (...v) => F.arrayRemove(...v);
const plain = n => { if (!n) return n; const e = {}; for (const t in n) { const r = n[t]; e[t] = r && typeof r.toMillis === 'function' ? r.toMillis() : r; } return e; };
const val = n => plain(n.data({serverTimestamps: 'estimate'})), ref = p => F.doc(db, p), row = s => Object.assign({id: s.id}, val(s));
function q(c, e = {}) { const t = (e.where || []).map(r => F.where(r[0], r[1], r[2]));
  if (e.idFrom) t.push(F.where(F.documentId(), '>=', e.idFrom)); if (e.idTo) t.push(F.where(F.documentId(), '<', e.idTo));
  if (e.orderBy) t.push(F.orderBy(e.orderBy[0], e.orderBy[1] || 'asc')); if (e.limit) t.push(F.limit(e.limit)); return F.query(F.collection(db, c), ...t); }
const safe = f => { try { return Promise.resolve(f()); } catch (e) { return Promise.reject(e); } }; // a field set to undefined throws here, as it does live
export async function get(p) { const s = await track('get', p, undefined, safe(() => F.getDoc(ref(p)))); return s.exists() ? val(s) : null; }
export function set(p, d, merge) { return track(merge ? 'merge' : 'set', p, d, safe(() => F.setDoc(ref(p), d, merge ? {merge: true} : {}))); }
export function update(p, d) { return track('update', p, d, safe(() => F.updateDoc(ref(p), d))); }
export function del(p) { return track('delete', p, undefined, safe(() => F.deleteDoc(ref(p)))); }
export async function add(c, d) { return (await track('add', c, d, safe(() => F.addDoc(F.collection(db, c), d)))).id; }
export async function list(c, o) { const s = await track('list', c, o, safe(() => F.getDocs(q(c, o)))); const r = s.docs.map(row); r.fromCache = s.metadata.fromCache; return r; }
export function batch(list) { return track('batch', list.map(o => o.op + ' ' + o.path).join(' + '), list.map(o => o.data), safe(() => { const b = F.writeBatch(db); list.forEach(t => { if (t.op === 'set') b.set(ref(t.path), t.data, t.merge ? {merge: true} : {}); else if (t.op === 'update') b.update(ref(t.path), t.data); else if (t.op === 'delete') b.delete(ref(t.path)); }); return b.commit(); })); }
const listen = (op, path, o, target, cb, err) => { const rec = {op, path, data: o ? show(o) : ''}; ops.push(rec); return F.onSnapshot(target, s => { rec.ok = true; rec.n = (rec.n || 0) + (s.docChanges ? s.docChanges().length : 1); cb(s); }, e => { rec.err = e.code; rec.msg = String(e.message).slice(0, 300); if (err) err(e); }); };
export function watch(c, o, cb, err) { return listen('watch', c, o, q(c, o), s => cb(s.docs.map(row)), err); }
export function watchDoc(p, cb, err) { return listen('watchDoc', p, null, ref(p), s => cb(s.exists() ? val(s) : null), err); }
