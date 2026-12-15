// KinnFit v6 core: the one handle every v6 module shares (the api app.js passes in) and the click router.
// Buttons use data-act="v6" data-v6="<module>:<action>"; each module registers a handler for its own name.
export const X = { A: null };
const handlers = new Map();
export function init(api){ X.A = api; }
export function register(name, fn){ handlers.set(name, fn); }
export async function dispatch(b, e){
  const [mod, act] = String(b.dataset.v6||'').split(':');
  const h = handlers.get(mod);
  if(!h){ console.warn('v6: no handler for', mod); return; }
  return h(act, b, e);
}
