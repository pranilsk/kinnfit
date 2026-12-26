// Store apps (v6.3.0, docs/STORE-LAUNCH.md): the small bridge between KinnFit and the Android/iOS app shell (Capacitor).
// On the website this file only sets window.KNative = { on: false, ... } and does nothing else.
// Inside the app, Capacitor puts window.Capacitor on the page before any script runs; plugins are reached through
// Capacitor.Plugins (no bundler needed). app.js reads KNative to skip the service worker and web push, which do not
// work inside the app, and to leave the app on the second Back press.
(function (w, d) {
  'use strict';
  var C = w.Capacitor;
  var on = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  var cfg = w.KINN_CONFIG || {};
  var site = String(cfg.siteUrl || 'https://kinnfit.com').replace(/\/+$/, '');
  function plugin(name) { return on && C.Plugins ? C.Plugins[name] : null; }
  // Links shared from the app must point at the real website, never at the app's own address.
  function origin() { return on ? site : w.location.origin; }
  // Android Back on the home screen, pressed twice: close the app. iOS has no Back button and must never close itself.
  function exit() {
    var app = plugin('App');
    if (!on || C.getPlatform() !== 'android' || !app || typeof app.exitApp !== 'function') return false;
    try { app.exitApp(); return true; } catch (e) { return false; }
  }
  // Open a web page outside the app: the in-app browser sheet (Custom Tab / Safari view), else the system browser.
  function open(url) {
    var br = plugin('Browser');
    if (br && typeof br.open === 'function') { br.open({ url: url }).catch(function () { w.open(url, '_system'); }); return true; }
    w.open(url, '_system');
    return true;
  }
  // Which URL a tapped link should open outside the app, or '' to let the app handle it (in-app links, mailto:, tel:).
  function outside(href, target) {
    var u;
    try { u = new URL(href, w.location.href); } catch (e) { return ''; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'capacitor:') return '';
    // Compare scheme and host, not .origin: for capacitor:// some engines report the origin as "null".
    var here = new URL(w.location.href);
    var mine = u.protocol === here.protocol && u.host === here.host;
    if (mine && target !== '_blank') return '';
    // A page of KinnFit opened "in a new tab" (privacy, guidelines, licences): open the live copy, so the app never
    // navigates away from itself with no way back on iPhone.
    return mine ? site + u.pathname + u.search + u.hash : u.href;
  }
  w.KNative = { on: on, platform: on ? C.getPlatform() : 'web', site: site, origin: origin, exit: exit, open: open, outside: outside };
  if (!on) return;
  d.documentElement.classList.add('is-native', 'is-native-' + C.getPlatform());
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download')) return;
    var url = outside(a.getAttribute('href'), a.getAttribute('target'));
    if (!url) return;
    e.preventDefault();
    open(url);
  }, true);
})(window, document);
