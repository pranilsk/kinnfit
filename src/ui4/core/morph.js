// v4.2.3 (flicker fix): update the screen in place instead of rebuilding it.
// Rebuilding the Kin screen threw away every photo (16 photos, about 1 MB) and drew them again each time new data
// arrived, five times in the first seconds after opening, so the screen flashed. This walks the live screen next to
// the new markup and changes only what differs: an unchanged photo, card or button stays exactly where it is.
// Cards with an id, data-key or a post id (data-evu + data-evid) are matched by that key, so a new post at the top
// does not reload every photo under it. An element marked data-own keeps its children (a map the app placed there).

export function keyOf(n) {
  if (!n || n.nodeType !== 1) return '';
  const id = n.getAttribute('id'); if (id) return '#' + id;
  const k = n.getAttribute('data-key'); if (k) return 'k:' + k;
  const ev = n.getAttribute('data-evid'); if (ev) return 'ev:' + (n.getAttribute('data-evu') || '') + '/' + ev + ':' + n.nodeName;
  return '';
}

// v4.3.1: the tap highlight and busy mark (ui4/core/tap.js) are not part of the markup; they survive the redraw the tap causes.
const TAP_CLASSES = ['is-tap', 'is-busy'];
function syncAttrs(a, b) {
  const want = b.attributes, cl = a.classList, keep = cl ? TAP_CLASSES.filter(c => cl.contains(c)) : [];
  const busy = a.hasAttribute('data-tap-busy');
  for (let i = a.attributes.length - 1; i >= 0; i--) { const at = a.attributes[i]; if (busy && (at.name === 'data-tap-busy' || at.name === 'aria-busy')) continue; if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); }
  for (let i = 0; i < want.length; i++) { const at = want[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
  for (const c of keep) cl.add(c);
}

// Form fields come out as a fresh field would: the value and ticks from the markup. render() then puts back what the
// person was typing, as it always has.
function syncField(a, b) {
  const tag = a.nodeName;
  if (tag === 'INPUT') {
    if (a.type === 'checkbox' || a.type === 'radio') { const c = b.hasAttribute('checked'); if (a.checked !== c) a.checked = c; }
    else if (a.type !== 'file') { const v = b.getAttribute('value') || ''; if (a.value !== v) a.value = v; }
  } else if (tag === 'TEXTAREA') { const v = b.textContent; if (a.value !== v) a.value = v; }
  else if (tag === 'SELECT') {
    let idx = 0; const o = a.options || [];
    for (let i = 0; i < o.length; i++) if (o[i].hasAttribute('selected')) { idx = i; break; }
    if (a.selectedIndex !== idx) a.selectedIndex = idx;
  }
}

export function morphNode(a, b) {
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (b.hasAttribute('data-own') && a.firstChild) { // the app owns what is inside (a map): add attributes, change nothing else
    for (let i = 0; i < b.attributes.length; i++) { const at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    return;
  }
  syncAttrs(a, b);
  if (a.nodeName === 'TEXTAREA') { syncField(a, b); return; }
  morphChildren(a, b);
  syncField(a, b);
}

const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName;

export function morphChildren(from, to) {
  const old = Array.from(from.childNodes), keyed = new Map(), used = new Set();
  for (const n of old) { const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); }
  let i = 0, pos = 0;
  for (const nw of Array.from(to.childNodes)) {
    const k = keyOf(nw); let node = null;
    if (k) { const c = keyed.get(k); if (c && !used.has(c) && same(c, nw)) node = c; }
    else {
      while (i < old.length && (used.has(old[i]) || keyOf(old[i]))) i++;
      if (i < old.length && same(old[i], nw)) { node = old[i]; i++; }
    }
    if (node) { used.add(node); morphNode(node, nw); } else node = nw;
    const at = from.childNodes[pos];
    if (at !== node) from.insertBefore(node, at || null);
    pos++;
  }
  while (from.childNodes.length > pos) from.removeChild(from.childNodes[pos]);
}

// Browser entry point: parse the markup without loading anything (a template is inert), then update in place.
export function morph(el, html) {
  const t = document.createElement('template'); t.innerHTML = html;
  morphChildren(el, t.content);
}
