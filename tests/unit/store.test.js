// Store apps (Capacitor Android/iOS shell, docs/STORE-LAUNCH.md, docs/adr/0011-store-apps-capacitor.md).
// Each test failed before the change: src/native.js, the app.js native checks, capacitor.config.json and tools/cap-web.mjs did not exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';

const file = f => new URL('../../' + f, import.meta.url);
const read = f => readFileSync(file(f), 'utf8').replace(/\r\n/g, '\n');

// Runs src/native.js in a fake page. cap = null is the website; otherwise a fake window.Capacitor.
function boot({ cap = null, href = 'https://kinnfit.com/', siteUrl } = {}) {
  const u = new URL(href), listeners = {}, classes = [], opened = [], exits = [];
  const win = {
    location: { href, origin: u.origin, protocol: u.protocol },
    KINN_CONFIG: siteUrl ? { siteUrl } : {},
    open: (url, t) => opened.push(['window', url, t]),
  };
  if (cap) {
    win.Capacitor = {
      isNativePlatform: () => true, getPlatform: () => cap,
      Plugins: {
        App: { exitApp: () => exits.push(1) },
        Browser: { open: ({ url }) => { opened.push(['browser', url]); return Promise.resolve(); } },
      },
    };
  }
  const doc = { documentElement: { classList: { add: (...c) => classes.push(...c) } }, addEventListener: (t, fn) => { listeners[t] = fn; } };
  vm.runInNewContext(read('src/native.js'), { window: win, document: doc, URL, String });
  const click = (href2, target) => {
    let prevented = false;
    const a = { getAttribute: n => (n === 'href' ? href2 : n === 'target' ? target || null : null), hasAttribute: () => false };
    listeners.click({ defaultPrevented: false, button: 0, target: { closest: () => a }, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  return { K: win.KNative, listeners, classes, opened, exits, click };
}

test('website: native.js is inert (no click handler, no classes, links keep the site origin, Back never closes anything)', () => {
  const b = boot({ href: 'https://kinnfit.com/' });
  assert.equal(b.K.on, false);
  assert.equal(b.K.platform, 'web');
  assert.equal(b.K.origin(), 'https://kinnfit.com');
  assert.equal(b.K.exit(), false);
  assert.equal(b.listeners.click, undefined, 'the website gets no extra click handling');
  assert.deepEqual(b.classes, []);
  assert.equal(boot({ href: 'http://127.0.0.1:5173/' }).K.origin(), 'http://127.0.0.1:5173', 'a local copy still shares its own address');
});

test('app: shared links point at the live site, not at the app address (capacitor://kinnfit.com on iPhone)', () => {
  const ios = boot({ cap: 'ios', href: 'capacitor://kinnfit.com/' });
  assert.equal(ios.K.on, true);
  assert.equal(ios.K.origin(), 'https://kinnfit.com');
  assert.ok(ios.classes.includes('is-native') && ios.classes.includes('is-native-ios'));
  assert.equal(boot({ cap: 'android', href: 'https://kinnfit.com/', siteUrl: 'https://kinnfit.com/' }).K.origin(), 'https://kinnfit.com', 'a trailing slash in siteUrl is dropped');
});

test('app: Back closes the Android app; iPhone never closes itself', () => {
  const and = boot({ cap: 'android' });
  assert.equal(and.K.exit(), true); assert.equal(and.exits.length, 1);
  const ios = boot({ cap: 'ios', href: 'capacitor://kinnfit.com/' });
  assert.equal(ios.K.exit(), false); assert.equal(ios.exits.length, 0);
});

test('app: other websites and "new tab" KinnFit pages open outside the app; in-app links, mail and phone links do not', () => {
  const b = boot({ cap: 'ios', href: 'capacitor://kinnfit.com/' });
  assert.equal(b.click('https://www.google.com/maps/search/?api=1&query=x', '_blank'), true);
  assert.deepEqual(b.opened.pop(), ['browser', 'https://www.google.com/maps/search/?api=1&query=x']);
  assert.equal(b.click('guidelines.html', '_blank'), true, 'a KinnFit page meant for a new tab');
  assert.deepEqual(b.opened.pop(), ['browser', 'https://kinnfit.com/guidelines.html']);
  assert.equal(b.click('https://cybercrime.gov.in'), true, 'another site without target');
  assert.equal(b.click('#top'), false, 'a link inside the app stays in the app');
  assert.equal(b.click('mailto:someone@example.com'), false);
  assert.equal(b.click('tel:112'), false);
  assert.equal(b.opened.length, 1, 'only the third link opened (cybercrime.gov.in)');
});

test('app.js: no service worker, no web push and no "add to home screen" inside the app; the website keeps all three', () => {
  const app = read('src/app.js');
  assert.ok(app.includes('const NATIVE=()=>!!(window.KNative&&window.KNative.on);'));
  assert.ok(app.includes("const isStandalone=()=>NATIVE()||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;"));
  assert.ok(app.includes("if('serviceWorker' in navigator && !fb.isMock && !NATIVE()){"));
  assert.ok(app.includes("const pushOK=()=>pushReady()&&!NATIVE()&&'serviceWorker' in navigator"));
  assert.match(app, /async function enablePush\(\)\{\n {2}if\(NATIVE\(\)\)\{toast\(/);
  assert.ok(app.includes('if(backArmed&&window.KNative&&window.KNative.exit()) return;'));
  // On the website KNative.on is false, so every one of these checks is a no-op there.
  const NATIVE = new Function('window', 'return !!(window.KNative&&window.KNative.on);');
  assert.equal(NATIVE({}), false); assert.equal(NATIVE({ KNative: { on: false } }), false); assert.equal(NATIVE({ KNative: { on: true } }), true);
});

test('share and invite links use KNative.origin() everywhere (no bare location.origin left in those modules)', () => {
  const R = '(window.KNative?window.KNative.origin():location.origin)';
  for (const f of ['src/app.js', 'src/ui4/p1.js', 'src/ui4/p4.js', 'src/ui4/p8.js', 'src/ui6/nav.js', 'src/ui6/start.js']) {
    const s = read(f);
    assert.equal(s.split(R).join('').includes('location.origin'), false, f + ' still has a bare location.origin');
    assert.ok(s.includes(R), f);
  }
  const ex = new Function('window', 'location', 'return ' + R + "+'/?add=ABC';");
  assert.equal(ex({}, { origin: 'https://kinnfit.com' }), 'https://kinnfit.com/?add=ABC', 'website unchanged');
  assert.equal(ex({ KNative: { origin: () => 'https://kinnfit.com' } }, { origin: 'capacitor://kinnfit.com' }), 'https://kinnfit.com/?add=ABC');
});

test('native.js loads before the app and is cached for offline use', () => {
  const idx = read('src/index.html');
  const cfg = idx.indexOf('<script src="config.js?v='), nat = idx.indexOf('<script src="native.js?v='), app = idx.indexOf('<script type="module" src="app.js?v=');
  assert.ok(cfg > 0 && nat > cfg && app > nat, 'config.js, then native.js, then app.js');
  const sw = read('src/sw.js'), v = (sw.match(/const VERSION = 'kinnfit-v([0-9.]+)'/) || [])[1];
  assert.ok(v && sw.includes("'native.js?v=" + v + "'"), 'native.js is cached at the current version');
  assert.match(read('src/config.js'), /siteUrl: "https:\/\/kinnfit\.com"/);
});

test('Capacitor config: permanent app id, files from native-web/, and an https origin on Android', () => {
  const c = JSON.parse(read('capacitor.config.json'));
  assert.equal(c.appId, 'com.kinnfit.app');
  assert.equal(c.appName, 'KinnFit');
  assert.equal(c.webDir, 'native-web');
  assert.equal(c.server.hostname, 'kinnfit.com');
  assert.equal(c.server.androidScheme, 'https');
  assert.equal(c.android.webContentsDebuggingEnabled, false);
  assert.equal(c.android.allowMixedContent, false);
  assert.ok(!c.server.url, 'the app ships its own files; it must not load the live site');
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /applicationId "com\.kinnfit\.app"/);
});

test('cap-web: owner notes and the rules file never ship inside the app', async () => {
  const { LEAVE_OUT } = await import('../../tools/cap-web.mjs');
  for (const f of ['SETUP.txt', 'firestore.rules', '_headers']) assert.ok(LEAVE_OUT.includes(f), f);
  for (const f of ['index.html', 'app.js', 'config.js', 'native.js', 'privacy.html']) assert.ok(!LEAVE_OUT.includes(f), f);
  assert.ok(existsSync(file('src/native.js')));
});

test('Android manifest: foreground location and camera only, no backup, no storage or background location', () => {
  const m = read('android/app/src/main/AndroidManifest.xml');
  assert.ok(m.includes('android:allowBackup="false"'));
  for (const p of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'CAMERA']) assert.ok(m.includes('android.permission.' + p), p);
  for (const p of ['ACCESS_BACKGROUND_LOCATION', 'READ_MEDIA_IMAGES', 'READ_EXTERNAL_STORAGE', 'RECORD_AUDIO']) assert.ok(!m.includes(p), p + ' must not be asked for');
  const plist = read('ios/App/App/Info.plist');
  for (const k of ['NSCameraUsageDescription', 'NSLocationWhenInUseUsageDescription', 'NSPhotoLibraryUsageDescription']) assert.ok(plist.includes(k), k);
  assert.ok(!plist.includes('NSLocationAlwaysAndWhenInUseUsageDescription'));
});

test('push Worker accepts calls from the iPhone app origin, and still refuses other origins', async () => {
  const { default: worker } = await import('../../worker/kinnfit-push/worker.js');
  const pre = o => worker.fetch(new Request('https://push.kinnfit.com/send', { method: 'OPTIONS', headers: { Origin: o } }), {}, {});
  const ios = await pre('capacitor://kinnfit.com');
  assert.equal(ios.status, 204);
  assert.equal(ios.headers.get('Access-Control-Allow-Origin'), 'capacitor://kinnfit.com');
  assert.equal((await pre('https://kinnfit.com')).status, 204, 'website and Android app unchanged');
  assert.equal((await pre('capacitor://localhost')).status, 403);
  assert.equal((await pre('https://evil.example')).status, 403);
});

test('signing keys and Firebase native files are never committed', () => {
  const g = read('.gitignore');
  for (const p of ['*.jks', '*.keystore', 'keystore.properties', 'google-services.json', 'GoogleService-Info.plist', 'native-web/', '*.p8']) assert.ok(g.split('\n').includes(p), p);
});
