// v6.2.0 (owner, 23 Dec 2026): "Posting is slow and cancel does not cancel."
// One post being saved. The composer shows "Posting…" until the server has really saved it, then the person is taken to
// where the post now is. Cancel while it is saving really stops it: the saved copy (or the copy still waiting on this
// phone without internet) is deleted, and nothing that runs after the save (city copy, achievement, "Posted" message) runs.
// Pure: no DOM, no network. app.js and ui4/p2.js call these; tests/unit/v620.test.js checks them.

export const SLOW_MS = 8000; // after this the words say the connection is slow (it keeps waiting; it never says "failed" while the save may still land)

export function newRun(id, now) { return { id, t0: now, cancelled: false, done: false, path: '', marks: {} }; }
// A step's time in ms since the run started ('pick', 'shrink', 'sent', 'saved').
export function mark(run, k, now) { if (run && !(k in run.marks)) run.marks[k] = Math.max(0, now - run.t0); return run; }
// What the loading line says.
export function stageText(run, now, online, story) {
  if (!run) return '';
  if (!online) return story ? 'You’re offline. It goes up when you’re back online, or tap Cancel.' : 'You’re offline. It will post when you’re back online, or tap Cancel.';
  if (story) return now - run.t0 >= SLOW_MS ? 'Still adding it. The connection is slow.' : 'Adding to your story…'; // SP-E9: a story is not a post
  return now - run.t0 >= SLOW_MS ? 'Still posting. The connection is slow.' : 'Saving your post…';
}
// Cancel: mark it, and delete what may already be saved or queued. Firestore sends writes in order, so a delete made after
// the save always wins, also when both wait offline. Returns the paths deleted.
export function cancel(run, del) {
  if (!run || run.done) return [];
  run.cancelled = true; const out = [];
  if (run.path) { out.push(run.path); try { const p = del(run.path); if (p && p.catch) p.catch(() => {}); } catch (e) { /* queued */ } }
  return out;
}
// After the save came back: should the post go ahead (close the composer, show it)? Not when it was cancelled meanwhile.
export function settle(run) { if (!run || run.cancelled) return false; run.done = true; return true; }
// Where the person lands after posting: a story and a crew or close-friends post go to Kin (top), "Only me" to the profile.
export function landing(o) { return o && (o.saveOnly || o.aud === 'me') ? 'me' : 'home'; }
// The new post, shown at once at the top of Kin (the next feed load replaces it with the saved copy).
export function localRow(uid, id, evd, now) { return Object.assign({}, evd, { uid, id, at: now }); }
// Photo upload size: base64 is a third larger than the picture itself. For the report: kB of the photo text.
export const photoKB = d => typeof d === 'string' ? Math.round(d.length / 1000) : 0;
// The best JPEG quality (92, 88 … 60) whose picture fits maxBytes, found by halving: the same answer as trying each in turn,
// with at most 5 encodes instead of up to 9. enc(q) returns the data URL. null when even 60 is too big.
export const QUALITIES = [92, 88, 84, 80, 76, 72, 68, 64, 60];
export function bestQuality(enc, maxBytes, log) {
  let lo = 1, hi = QUALITIES.length - 1, best = null; const seen = {};
  const at = i => { if (!(i in seen)) { seen[i] = enc(QUALITIES[i]); if (log) log.push(QUALITIES[i]); } return seen[i]; };
  if (at(0).length <= maxBytes) return at(0); // a small picture fits at the top quality straight away (one encode, as before)
  while (lo <= hi) { const mid = (lo + hi) >> 1, d = at(mid); if (d.length <= maxBytes) { best = d; hi = mid - 1; } else lo = mid + 1; }
  return best;
}
