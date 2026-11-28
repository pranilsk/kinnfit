// Offline support for the app shell. Firebase handles offline saving of your logs on its own.
// Bump VERSION whenever you upload new files.
const VERSION = 'kinnfit-v3.11.1';
const SHELL = ['./', 'index.html', 'style.css?v=3.11.1', 'app.js?v=3.11.1', 'fb.js', 'config.js?v=3.11.1', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'club-empty.jpg', 'terms.html', 'privacy.html', 'guidelines.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))); self.clients.claim(); });
// Network first so updates show straight away, but on a very slow connection fall back to the saved copy after 3 seconds.
// Always check with the server (cache: 'no-cache'), so the browser's own 4-hour cache can never serve an old app.
function fromNetwork(req) {
  const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
  return fetch(fresh).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return r; });
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const same = url.origin === location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !font) return; // never touch Firebase traffic
  if (same) {
    e.respondWith(new Promise((resolve) => {
      let done = false;
      const net = fromNetwork(e.request);
      const fallback = () => caches.match(e.request).then((hit) => hit || caches.match('index.html'));
      const t = setTimeout(() => { fallback().then((hit) => { if (hit && !done) { done = true; resolve(hit); } }); }, 3000);
      net.then((r) => { if (!done) { done = true; clearTimeout(t); resolve(r); } })
        .catch(() => { clearTimeout(t); fallback().then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); return r;
  })));
});

// Phone notifications. The kinnfit-push worker sends {title, body, tag, url}.
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  // Always show it: iPhones turn notifications off for a site that receives a push without showing one,
  // and iOS can report a backgrounded app as "visible", so skipping is not safe.
  e.waitUntil(self.registration.showNotification(d.title || 'KinnFit', {
    body: d.body || '', tag: d.tag || 'kinnfit', renotify: !!d.tag, icon: 'icon-192.png', badge: 'favicon.png',
    data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  const go = url.searchParams.get('go');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const c = list.find((x) => new URL(x.url).origin === self.location.origin);
    if (c) { if (go) c.postMessage({ kinnGo: go }); return c.focus(); }
    return self.clients.openWindow(url.href);
  }));
});
