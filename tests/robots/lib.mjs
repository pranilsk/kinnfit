// Opens the app as one made-up person in headless Chrome. Everything except this computer is refused, and the camera is fake.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
export const OUT = process.env.QA_OUT || '.qa-runs/adhoc';
export const save = (step, did, findings, raw) => { writeFileSync(join(OUT, step + '.json'), JSON.stringify({ step, did, findings }, null, 1)); if (raw) writeFileSync(join(OUT, step + '.raw.json'), JSON.stringify(raw)); console.log(step, did, 'findings', findings.length); };
export const day = (back = 0) => { const d = new Date(Date.now() - back * 864e5); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
export const PORT = 5182;
export const launch = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] }); // a fake camera: the real one is never opened
export const pad = i => 'u' + String(i).padStart(3, '0');
export async function open(browser, as, { w = 390, h = 844, offline = false, reduced = false, wait = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, geolocation: { latitude: 12.95, longitude: 77.6 }, permissions: ['geolocation', 'camera', 'notifications', 'clipboard-write'], reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: true, isMobile: w < 700 });
  // only this computer: anything else (map tiles, push worker, analytics) is refused
  await ctx.route(u => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && u.protocol.startsWith('http'), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = [];
  p.on('pageerror', e => p.errs.push('PAGEERR ' + String(e.stack || e).slice(0, 400)));
  p.on('crash', () => p.errs.push('CRASH'));
  const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/?as=${as}`, { timeout: 60000 });
  if (wait) { await p.waitForSelector('#tabs [data-tab="home"]', { timeout: 45000 }); p.loadMs = Date.now() - t0; await p.addScriptTag({ url: '/__walk.js' }); await p.waitForTimeout(800); }
  return p;
}
export const diff = p => p.evaluate(() => H.diff()); export const mark = p => p.evaluate(() => H.mark());
export async function step(p, name, fn, log) { await mark(p).catch(() => {}); const n = p.errs.length; let r = null, fail = null; const t = Date.now(); try { r = await fn(); } catch (e) { fail = String(e.message).split('\n')[0].slice(0, 260); } const d = await diff(p).catch(() => ({ saved: [], refusedReads: [], errs: ['no page'], toasts: [] })); const o = { name, ms: Date.now() - t, r, fail, ...d, page: p.errs.slice(n) }; if (log) log.push(o); return o; }
