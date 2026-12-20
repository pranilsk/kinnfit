// v6.1.0 (BUG-072): lists that were read from the database moments ago are kept on this phone, so closing and opening KinnFit
// does not read (and pay for) them again. Public things only: the Discover list, suggested people's public cards, community
// members' first names. Kept in the browser's own cache storage, per account, and wiped when you log out (app.js wipeLocal).
const BOX = 'kinnfit-keep';
const url = (uid, name) => '/__keep/' + encodeURIComponent(uid) + '/' + encodeURIComponent(name);
const box = () => (typeof caches === 'undefined' ? Promise.reject(new Error('no cache')) : caches.open(BOX));
// {at, v} when it is younger than ttl, else null. Never throws.
export async function keepGet(uid, name, ttl, now = Date.now()) {
  try { const r = await (await box()).match(url(uid, name)); if (!r) return null; const d = await r.json(); return d && d.at <= now && now - d.at < ttl ? d : null; } catch (e) { return null; }
}
export async function keepPut(uid, name, v, at = Date.now()) {
  try { await (await box()).put(url(uid, name), new Response(JSON.stringify({ at, v }), { headers: { 'Content-Type': 'application/json' } })); return true; } catch (e) { return false; }
}
export async function keepDrop(uid, name) { try { await (await box()).delete(url(uid, name)); } catch (e) { /* none */ } }
export async function keepWipe() { try { await caches.delete(BOX); } catch (e) { /* none */ } }
