// KinnFit D-15: reads that say whether they worked. A read that fails must never be drawn as "none" or "caught up".
// readRows(promise) -> { ok: true, rows } | { ok: false, rows: [], err }      (a list read: fb.list / fb.query)
// readDoc(promise)  -> { ok: true, doc } | { ok: false, doc: null, err }      (a single document read: doc is null when it does not exist)
// Pass the promise (or a function that returns one). Only the helper decides how a failure looks, so every screen answers the same way.
const run = p => { try { return Promise.resolve(typeof p === 'function' ? p() : p); } catch (e) { return Promise.reject(e); } };
export const readRows = p => run(p).then(r => ({ ok: true, rows: Array.isArray(r) ? r : [] }), err => ({ ok: false, rows: [], err }));
export const readDoc = p => run(p).then(d => ({ ok: true, doc: d == null ? null : d }), err => ({ ok: false, doc: null, err }));
