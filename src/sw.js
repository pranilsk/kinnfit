// Offline support for the app shell. Firebase handles offline saving of your logs on its own.
// Bump VERSION whenever you upload new files.
// v4.0: a new version WAITS until the page asks for it ({type:'SKIP_WAITING'} from the Reload banner) or every tab is closed,
// so a page never runs old JS against a new cache in the middle of a run or workout. The first install activates at once.
const VERSION = 'kinnfit-v4.2.0';
const SHELL = ['./', 'index.html', 'style.css?v=4.2.0', 'app.js?v=4.2.0', 'fb.js', 'config.js?v=4.2.0',
  'ui4/icons.js', 'ui4/shell.js', 'ui4/states.js', 'ui4/core/format.js', 'ui4/core/dom.js', 'ui4/core/toast.js', 'ui4/core/dialog.js', 'ui4/core/forms.js',
  'ui4/p1.js', 'ui4/p2.js', 'ui4/storycam.js', 'ui4/p4.js', 'ui4/p4x.js', 'ui4/p4m.js', 'ui4/p5.js', 'ui4/p5x.js', 'ui4/p5h.js', 'ui4/clubs.js', 'ui4/kclub.js', 'ui4/p8.js', 'ui4/city.js', 'ui4/areas.js', 'ui4/p6.js', 'ui4/report.js', 'ui4/p6x.js', 'ui4/p6a.js', 'ui4/p6c.js', 'ui4/safety.js', 'ui4/p7.js', 'ui4/p7x.js', 'ui4/p7o.js', 'ui4/progress.js', 'ui4/challenges.js', 'ui4/couples.js', 'ui4/alerts.js', 'ui4/crew.js', 'ui4/qr.js', 'ui4/p3.js', 'ui4/p3f.js', 'ui4/p3w.js', 'ui4/p3r.js', 'ui4/log.js', 'ui4/kit.js', 'ui4/core/pages.js', 'ui4/core/ctx.js', 'ui4/feed.js', 'ui4/story.js', 'ui4/auth.js', 'ui4/setup.js', 'ui4/settings.js', 'ui4/account.js', 'ui4/identity.js', 'ui4/legal.js',
  'ui4/art.js', 'ui4/kf.js', 'ui4/motion.js', 'assets/kinni/kinni-wave.webp', 'assets/kinni/kinni-curious.webp',
  'assets/3d/fire.webp', 'assets/3d/muscle.webp', 'assets/3d/clap.webp', 'assets/3d/run.webp', 'assets/3d/walk.webp', 'assets/3d/dumbbell.webp', 'assets/3d/curry.webp', 'assets/3d/drop.webp', 'assets/3d/scale.webp', 'assets/3d/bell.webp', 'assets/3d/trophy.webp', 'assets/3d/calendar.webp', 'assets/3d/pin.webp', 'assets/3d/sleepy.webp', 'assets/3d/check.webp',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'terms.html', 'privacy.html', 'guidelines.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL))); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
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
