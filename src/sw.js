// Offline support for the app shell. Firebase handles offline saving of your logs on its own.
// Bump VERSION whenever you upload new files.
// v4.0: a new version WAITS until the page asks for it ({type:'SKIP_WAITING'} from the Reload banner) or every tab is closed,
// so a page never runs old JS against a new cache in the middle of a run or workout. The first install activates at once.
const VERSION = 'kinnfit-v6.5.0';
// v4.2.9: modules are loaded as <name>?v=<version> (the import map in index.html), so a stale copy held by the
// browser or by Cloudflare can never be mixed into a new version (BUG-005). They are saved here under those same addresses.
const MODS = [
  'fb.js', 'ui4/icons.js', 'ui4/shell.js', 'ui4/states.js', 'ui4/core/format.js', 'ui4/core/morph.js', 'ui4/core/keep.js', 'ui4/core/keyboard.js', 'ui4/core/height.js',
  'ui4/core/photo.js', 'ui4/core/dom.js', 'ui4/core/toast.js', 'ui4/core/dialog.js', 'ui4/core/forms.js', 'ui4/p1.js', 'ui4/p2.js', 'ui4/storycam.js',
  'ui4/p4.js', 'ui4/p4x.js', 'ui4/p4m.js', 'ui4/p5.js', 'ui4/p5x.js', 'ui4/p5h.js', 'ui4/clubs.js', 'ui4/cover.js', 'ui4/banner.js', 'ui4/bannerui.js', 'ui4/kclub.js',
  'ui4/p8.js', 'ui4/p8c.js', 'ui4/city.js', 'ui4/areas.js', 'ui4/p6.js', 'ui4/report.js', 'ui4/p6x.js', 'ui4/p6a.js', 'ui4/p6c.js',
  'ui4/safety.js', 'ui4/p7.js', 'ui4/p7x.js', 'ui4/p7o.js', 'ui4/progress.js', 'ui4/challenges.js', 'ui4/couples.js', 'ui4/alerts.js',
  'ui4/crew.js', 'ui4/qr.js', 'ui4/p3.js', 'ui4/p3f.js', 'ui4/p3w.js', 'ui4/p3r.js', 'ui4/log.js', 'ui4/kit.js',
  'ui4/core/pages.js', 'ui4/core/scrolllock.js', 'ui4/core/tap.js', 'ui4/core/ctx.js', 'ui4/feed.js', 'ui4/discover.js', 'ui4/story.js', 'ui4/pinch.js', 'ui4/auth.js', 'ui4/setup.js', 'ui4/settings.js', 'ui4/account.js',
  'ui4/identity.js', 'ui4/legal.js', 'ui4/art.js', 'ui4/kf.js', 'ui4/motion.js', 'ui4/brand.js', 'ui4/trackday.js',
  'ui6/blr.js', 'ui6/chal.js', 'ui6/core.js', 'ui6/flags.js', 'ui6/lap.js', 'ui6/nav.js', 'ui6/newp.js', 'ui6/org.js', 'ui6/share.js', 'ui6/start.js', 'ui6/post.js'];
const SHELL = [
  './', 'index.html', 'style.css?v=6.5.0', 'mono.css?v=6.5.0', 'lap.css?v=6.5.0', 'app.js?v=6.5.0', 'config.js?v=6.5.0', 'native.js?v=6.5.0', 'splash.js?v=6.5.0', 'legal.js',
  'fonts/anek-latin.woff2', 'img/welcome-hero.jpg', 'manifest.webmanifest', 'icon-192.png',
  'icon-512.png', 'terms.html', 'privacy.html', 'guidelines.html'].concat(MODS.map((f) => f + '?v=' + VERSION.slice('kinnfit-v'.length)));
// cache:'reload' = always take a fresh copy from the server at install, never one from the browser's own cache.
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'kinnfit-keep').map((k) => caches.delete(k))))); self.clients.claim(); });
// v4.2.1 (speed): the saved copy first. Every file of this version is saved at install, so the app opens from the phone
// without waiting for the network. New versions still arrive: the browser checks sw.js on every open (no-cache), installs the
// new version in the background, and the page shows the Reload banner. So: bump VERSION with every upload, or phones keep the old files.
// Anything not saved yet comes from the network (checked with the server, never the browser's 4-hour cache) and is saved for next time.
function fromNetwork(req) {
  const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
  return fetch(fresh).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return r; });
}
// A page open (navigation) ignores ?as=, ?add= and other query text and opens the saved page; the app reads the query itself.
async function savedCopy(req, url) {
  const c = await caches.open(VERSION);
  if (req.mode !== 'navigate') return c.match(req);
  return (await c.match(req, { ignoreSearch: true })) || (url.pathname === '/' ? (await c.match('index.html')) : undefined);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const same = url.origin === location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !font) return; // never touch Firebase traffic
  if (same) {
    e.respondWith(savedCopy(e.request, url).then((hit) => hit || fromNetwork(e.request).catch(async () => {
      const page = e.request.mode === 'navigate' ? await caches.match('index.html') : null;
      return page || Response.error();
    })));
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
