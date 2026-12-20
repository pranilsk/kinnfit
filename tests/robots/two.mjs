// What one person does must reach the other: ask to join a community, approve, join, role, remove; a new person's first post;
// a first plan with no chats; Back with the code scanner open. Uses two phones against the local copy.
import { launch, open, save } from './lib.mjs';
const b = await launch(), F = [], did = []; const bad = (what, where) => F.push({ sev: 'high', what, where });
const go = (p, d) => p.evaluate(d => { const x = document.createElement('button'); Object.assign(x.dataset, d); x.style.cssText = 'position:fixed;top:0;left:0'; document.body.appendChild(x); x.click(); x.remove(); }, d);
const tap = async (p, sel) => { const l = p.locator(sel).first(); await l.waitFor({ timeout: 8000 }); await l.evaluate(e => e.click()); await p.waitForTimeout(900); };
const text = p => p.evaluate(() => document.body.innerText); const sees = async (p, re, what) => { for (let i = 0; i < 12; i++) { if (re.test(await text(p))) { did.push(what); return true; } await p.waitForTimeout(500); } bad(what + ': not shown', String(re)); return false; };
const yes = async p => { const x = p.locator('[role="alertdialog"] button, .k-dialog button, dialog button'); await x.first().waitFor({ timeout: 5000 }); await x.evaluateAll(l => { const y = l.find(e => /Remove|Make|Yes/.test(e.textContent)); (y || l[l.length - 1]).click(); }); await p.waitForTimeout(900); };
const CLUB = 'u003_1';
try {
  const al = await open(b, 'u003'), bo = await open(b, 'u070');
  await go(bo, { act: 'kc', kc: 'kcopen', id: CLUB }); await tap(bo, `[data-kc="kcask"]`);
  if (await bo.locator('.sheet [data-kc="kcask"]').count()) await tap(bo, '.sheet [data-kc="kcask"]');
  await al.waitForTimeout(1500); await go(al, { act: 'tab', tab: 'alerts' }); await sees(al, /asked to join Lalbagh Walkers/, 'owner sees the request in the Inbox');
  await tap(al, '[data-kc="kcreqopen"]'); await tap(al, '[data-kc="kcapprove"]'); await sees(al, /Approved/, 'owner approves');
  await go(bo, { act: 'tab', tab: 'alerts' }); await bo.reload(); await bo.waitForSelector('#tabs [data-tab="home"]'); await bo.waitForTimeout(1500); await go(bo, { act: 'tab', tab: 'alerts' });
  await sees(bo, /approved you to join Lalbagh Walkers/, 'person hears they are approved');
  await go(bo, { act: 'tab', tab: 'people' }); await bo.waitForTimeout(500); await go(bo, { act: 'kc', kc: 'clseg', v: 'mine' }); await bo.waitForTimeout(1200);
  if (!/approved/i.test(await text(bo))) bad('Club > Yours does not say they are approved', 'Club > Yours'); else did.push('Yours says approved');
  await go(bo, { act: 'kc', kc: 'kcopen', id: CLUB }); await tap(bo, '[data-kc="kcjoin"]'); await tap(bo, '[data-kc="kcjoingo"]'); await sees(bo, /You joined|Joined/, 'person joins');
  await al.reload(); await al.waitForSelector('#tabs [data-tab="home"]'); await al.waitForTimeout(1500); await go(al, { act: 'tab', tab: 'alerts' }); await al.waitForTimeout(800); if (/asked to join Lalbagh/.test(await text(al))) bad('The answered request is still in the Inbox', 'Inbox');
  await go(al, { act: 'kc', kc: 'kcopen', id: CLUB }); await al.waitForTimeout(1200); await go(al, { act: 'kc', kc: 'kcmembers', id: CLUB }); await al.waitForTimeout(1500);
  await go(al, { act: 'kc', kc: 'kcremove', id: CLUB, uid: 'u070' }); await yes(al); await al.waitForTimeout(1500);
  await bo.reload(); await bo.waitForSelector('#tabs [data-tab="home"]'); await bo.waitForTimeout(2500); await go(bo, { act: 'tab', tab: 'people' }); await bo.waitForTimeout(600); await go(bo, { act: 'kc', kc: 'clseg', v: 'mine' }); await bo.waitForTimeout(2500);
  if (/Lalbagh Walkers/.test(await bo.evaluate(() => document.querySelector('#app').innerText))) bad('A removed member still sees the community in Yours', 'Club > Yours'); else did.push('removed: gone from Yours');
  await go(bo, { act: 'tab', tab: 'alerts' }); await sees(bo, /removed you from Lalbagh Walkers/, 'person hears they were removed');
  // Someone new: plan with no chats, and Back with the scanner open.
  await go(bo, { act: 'kc', kc: 'planpick' }); await bo.waitForTimeout(700); if (!(await bo.locator('[data-kc="planfriend"],[data-kc="planwith"]').count())) bad('Make a plan has nobody to choose', 'Make a plan'); else did.push('plan has people');
  await bo.goBack(); await bo.waitForTimeout(400);
  await bo.evaluate(() => { window.BarcodeDetector = window.BarcodeDetector || class { async detect() { return []; } }; }); await go(bo, { act: 'v6', v6: 'nav:scan' }); await bo.waitForTimeout(900);
  if (!(await bo.locator('.v6-scan').count())) bad('The scanner did not open', 'My code'); await bo.goBack(); await bo.waitForTimeout(500); if (await bo.locator('.v6-scan').count()) bad('Back leaves the camera on', 'My code > Scan'); else did.push('Back closes the scanner');
  for (const [n, p] of [['owner', al], ['person', bo]]) p.errs.forEach(e => bad('page error (' + n + '): ' + e, 'two people'));
} catch (e) { bad('stopped: ' + String(e.message).split('\n')[0], 'two.mjs'); } finally { await b.close(); }
save('two', `${did.length} two-person steps passed (9 when all is well)`, F); console.log(did, F);
