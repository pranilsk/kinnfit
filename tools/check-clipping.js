// KinnFit visual check: finds rings, outlines and shadows that a scrolling or clipping container crops.
// Run in the preview (390x844) on every tab before a release: the kinnfit-verify skill does this.
// Added in v5.0.3 after a story ring shipped cut off at the top of the Kin story row.
// Usage in the browser: const {findClipped} = await import('/tools/check-clipping.js'); findClipped()
// Returns [] when nothing is cropped, else one line per problem.
export function findClipped(root = document.body) {
  const out = [];
  const spread = cs => { // how far the box-shadow rings and outline reach outside the border box
    let n = 0;
    for (const m of (cs.boxShadow || '').matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g)) {
      if (!/inset/.test(cs.boxShadow)) n = Math.max(n, Number(m[4]) + Math.max(Math.abs(Number(m[1])), Math.abs(Number(m[2]))));
    }
    if (cs.outlineStyle !== 'none') n = Math.max(n, parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset || 0));
    return n;
  };
  for (const el of root.querySelectorAll('*')) {
    const cs = getComputedStyle(el), s = spread(cs);
    if (s < 1 || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const pc = getComputedStyle(p);
      if (pc.overflowX === 'visible' && pc.overflowY === 'visible') continue;
      const b = p.getBoundingClientRect();
      const cut = { top: b.top - (r.top - s), bottom: (r.bottom + s) - b.bottom, left: b.left - (r.left - s), right: (r.right + s) - b.right };
      // A sideways-scrolling row crops top and bottom; left and right only matter when the row cannot scroll there.
      const sides = Object.entries(cut).filter(([k, v]) => v >= 0.5 && (k === 'top' || k === 'bottom' || pc.overflowX === 'hidden' || pc.overflowX === 'clip'));
      if (sides.length) {
        const name = e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
        out.push(`${name(el)} is cut ${sides.map(([k, v]) => k + ' ' + Math.round(v) + 'px').join(', ')} by ${name(p)}`);
      }
      break; // only the nearest clipping container matters
    }
  }
  return out;
}
