// KinnFit D-39: close a page only if it is still the one on top. After an await the person may have pressed Back, and a plain
// pop() would then close the page they went back to. popIf(top, pop, page, id) pops and returns true only when top().p === page
// (and top().id === id when an id is given); otherwise it does nothing and returns false. p4x.js exports it bound as popIf(page, id).
export function popIf(top, pop, page, id) {
  const t = top();
  if (!t || t.p !== page) return false;
  if (id !== undefined && id !== null && t.id !== id) return false;
  pop(); return true;
}
