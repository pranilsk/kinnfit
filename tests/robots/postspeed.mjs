// v6.2.0: how long a photo post takes, as on a mid-range phone on mobile data (CPU 4x slower, 10 Mbit/s down, 2 Mbit/s up,
// 60 ms). Picks a 12-megapixel camera photo, then times: photo ready in the editor (shrinking), and Post until the post is saved
// and shown. Also tries Cancel: a post cancelled while saving must not exist afterwards. Local copy only (made-up u001).
//   node tests/robots/postspeed.mjs [runs=3]   (needs run.mjs's emulator and world on 8080 / 5182, e.g. inside "npm run qa")
import { launch, open, OUT, save } from './lib.mjs';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { home, plus, T } from './acts.mjs';
import { list } from './db.mjs';
const runs = +process.argv[2] || 3, findings = [], rows = [];
mkdirSync(OUT, { recursive: true });
const img = join(OUT, 'camera-12mp.jpg');
const b = await launch();
try {
  const p = await open(b, 'u001');
  if (!existsSync(img)) { // a noisy 4032 x 3024 picture, like a phone camera's (about 4 to 6 MB)
    const b64 = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 4032; c.height = 3024; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 4032, 3024); g.addColorStop(0, '#2a6'); g.addColorStop(1, '#c84'); x.fillStyle = g; x.fillRect(0, 0, 4032, 3024);
      const d = x.getImageData(0, 0, 4032, 3024); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() * 70) | 0; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0);
      const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); });
    writeFileSync(img, Buffer.from(b64, 'base64'));
  }
  await p.evaluate(() => { const o = URL.createObjectURL; window.__kfBlobs = {}; URL.createObjectURL = x => { const u = o.call(URL, x); window.__kfBlobs[u] = x.size; return u; }; }); // the page's CSP blocks fetch(blob:), so note sizes as links are made
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 10e6 / 8, uploadThroughput: 2e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const pick = async () => { await plus(p, '[data-k2=compose]'); await p.waitForTimeout(400);
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }), p.evaluate(() => { const x = document.querySelector('[data-cam=gallery]') || document.querySelector('[data-act=winphoto]'); if (!x) throw new Error('no gallery button'); x.click(); })]);
    const t0 = Date.now(); await fc.setFiles(img); await p.waitForSelector('.storyed-bg', { timeout: 60000 }); return Date.now() - t0; };
  for (let i = 0; i < runs; i++) {
    const shrink = await pick(); const kb = await p.evaluate(async () => { const u = document.querySelector('.storyed-bg').src; const n = u.startsWith('data:') ? Math.round((u.length - u.indexOf(',') - 1) * 3 / 4) : (window.__kfBlobs || {})[u] || 0; return Math.round(n / 1000); }); // the saved photo's real size (the editor shows it through a blob: link)
    const note = 'speed ' + Date.now(); await p.fill('#wnote', note);
    const t0 = Date.now(); await p.click('.ed-post');
    let shown = null; try { await p.waitForFunction(() => !document.querySelector('#winform'), null, { timeout: 60000 }); shown = Date.now() - t0; } catch (e) { findings.push({ what: 'Photo post did not finish within 60 s', where: 'composer' }); }
    const loading = await p.evaluate(() => !!document.querySelector('.kf-posting'));
    await p.waitForTimeout(2000); const stuck = await p.evaluate(() => { const o = document.querySelector('.kf-posting'); return !!(o && o.getClientRects().length && getComputedStyle(o).visibility !== 'hidden' && +getComputedStyle(o).opacity > 0.1); });
    if (stuck) findings.push({ what: '"Posting…" still on screen 2 s after the post was saved', where: 'composer' });
    rows.push({ shrinkMs: shrink, photoKB: kb, postMs: shown, onKin: await p.evaluate(n => document.body.innerText.includes(n.slice(0, 12)) || !!document.querySelector('.kf-post'), note), overlayLeft: loading, overlayStuck: stuck });
    await home(p);
  }
  // Cancel while saving: the post must not exist afterwards (also not after a reload).
  await pick(); const note = 'cancel ' + Date.now(); await p.fill('#wnote', note); await p.click('.ed-post'); await p.waitForTimeout(300);
  const hasCancel = await p.evaluate(() => !!document.querySelector('[data-act=postcancel]'));
  if (hasCancel) { await p.click('[data-act=postcancel]'); await T(p, /^Stop and discard/, 600); }
  else { await p.evaluate(() => { const x = document.querySelector('[data-act=closesheet]'); if (x) x.click(); }); await p.waitForTimeout(300); await T(p, /^Discard/, 600); }
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await p.waitForTimeout(15000); await p.reload(); await p.waitForSelector('#tabs [data-tab="home"]', { timeout: 45000 }); await p.waitForTimeout(6000); await p.addScriptTag({ url: '/__walk.js' }); // the page helpers go with a reload
  const came = await p.evaluate(n => document.body.innerText.includes(n), note);
  if (came) findings.push({ what: 'A post cancelled while saving appeared anyway', where: 'composer Cancel' });
  rows.push({ cancelButtonWhileSaving: hasCancel, cancelledPostAppeared: came });
  // Cancel after the connection dropped: the post waits in the phone's queue; Stop must also remove it, so after coming back online it never
  // reaches the database (checked in the database itself, not only on screen).
  // (A post cannot be started without internet: Post is off then. So the connection drops right after Post is tapped.)
  await pick(); const off = 'offline ' + Date.now(); await p.fill('#wnote', off); await p.click('.ed-post'); await p.context().setOffline(true); await p.waitForTimeout(1500);
  const offWords = await p.evaluate(() => (document.querySelector('#kfpostline') || {}).textContent || ''), offCancel = await p.evaluate(() => !!document.querySelector('[data-act=postcancel]'));
  if (offCancel) { await p.click('[data-act=postcancel]'); await T(p, /^Stop and discard/, 600); }
  else { await p.evaluate(() => { const x = document.querySelector('[data-act=closesheet]'); if (x) x.click(); }); await p.waitForTimeout(300); await T(p, /^Discard/, 600).catch(() => {}); }
  await p.context().setOffline(false); await p.waitForTimeout(15000);
  const saved = (await list('public/u001/events')).some(e => e.text === off);
  if (saved) findings.push({ what: 'A post cancelled while offline reached the database after coming back online', where: 'composer Cancel offline' });
  rows.push({ offlineWords: offWords, offlineCancel: offCancel, offlineCancelledPostSaved: saved });
} finally { await b.close(); }
const med = k => { const v = rows.filter(r => r[k] != null).map(r => r[k]).sort((a, c) => a - c); return v.length ? v[v.length >> 1] : null; };
save('postspeed', `photo post x${runs}: shrink ${med('shrinkMs')} ms, ${med('photoKB')} kB, save ${med('postMs')} ms (median, phone-like)`, findings, rows);
console.log(JSON.stringify(rows));
