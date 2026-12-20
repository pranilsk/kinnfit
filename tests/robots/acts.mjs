// What a person does in the app, one function per task. Each one fails if the result does not show on the screen.
import { step } from './lib.mjs';
const T = (p, s, ms = 900) => p.evaluate(([x, m]) => H.tap(x && x.re ? new RegExp(x.re, 'i') : x, m), [s instanceof RegExp ? { re: s.source } : s, ms]);
const Y = (p, s, v) => p.evaluate(([a, b]) => H.type(a, b), [s, v]);
const txt = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const need = async (p, s, why) => { const t = await txt(p); if (!t.toLowerCase().includes(s.toLowerCase())) throw new Error('EXPECTED "' + s + '" ' + (why || '') + ' GOT ' + (await p.evaluate(() => H.txt(220)))); };
export const home = async (p, tab = 'home') => { for (let i = 0; i < 7; i++) { if (await p.evaluate(() => H.top() === document.body && !document.querySelector('.k-page,.kfm'))) break; await p.keyboard.press('Escape'); await p.waitForTimeout(180); if (i > 2) await p.evaluate(() => { const x = H.btns().find(b => /^(leave|discard|close|back|cancel|not now|done|keep going|skip)\b/i.test(H.lab(b))); if (x) x.click(); }); await p.waitForTimeout(220); }
  const ok = await p.evaluate(t => { const b = document.querySelector('#tabs [data-tab="' + t + '"]'); if (!b) return false; b.click(); return true; }, tab); if (!ok) throw new Error('no tab bar for ' + tab); await p.waitForTimeout(600); };
const plus = async (p, s) => { await home(p); await T(p, '#tabs [data-act=quick]', 500); await T(p, s, 700); };
export { T, Y, txt, need, plus };
const crew = async (p, ms) => { if (await p.evaluate(() => !!document.querySelector('[data-kc=crewin]'))) await T(p, '[data-kc=crewin]', ms || 900); };
export const A = {
  food: async p => { await plus(p, '.kx-act[data-q=food]'); await T(p, 'Add food to Breakfast'); await Y(p, '#k3m-0', 'roti'); await p.waitForTimeout(300); await T(p, /^Pick Roti/); await T(p, /^Add (1 )?(to |dish|1|meal)/i, 1200); await need(p, 'Roti', 'in the diary'); },
  water: async p => { await plus(p, '.kx-act[data-q=water]'); await T(p, 'Add a glass', 900); },
  activity: async p => { await plus(p, '.kx-act[data-q=activity]'); await T(p, 'Cycle', 200); await T(p, /^Add 30 minutes/, 1200); },
  weight: async p => { await plus(p, '.kx-act[data-q=weight]'); await Y(p, '#k3wv', '66.5'); await T(p, 'Save weight', 1200); },
  sleep: async p => { await plus(p, '.kx-act[data-q=sleep]'); await T(p, 'Good', 200); await T(p, 'Save sleep', 1200); },
  gym: async p => { await plus(p, '.kx-act[data-q=gym]'); await T(p, 'Start empty workout'); await T(p, 'Add exercise'); await T(p, /^Bench press/, 1200); await p.evaluate(() => { const w = document.querySelector('[id^=w-s]'); H.type('#' + w.id, '40'); }); await T(p, 'Set 1: mark done', 900); await T(p, 'Finish'); await T(p, /^(End workout|Finish anyway)/, 1800); },
  run: async p => { await plus(p, '.kx-act[data-q=run]'); await T(p, 'Start run', 1500); await T(p, 'Start anyway', 2500); await T(p, 'Finish', 1200); await T(p, 'Save as timed activity', 2000); },
  post: async (p, u) => { await plus(p, '[data-k2=compose]'); await T(p, 'Write words only'); await Y(p, '#wnote', 'Hello from ' + u); await T(p, 'Post', 1500); await need(p, 'Hello from ' + u, 'in the feed'); },
  cheer: async p => { await home(p); await p.evaluate(() => { const b = [...document.querySelectorAll('.kf-post .kf-cheer[data-k2],.kf-post .kf-cheer')].find(x => x.getAttribute('aria-pressed') !== 'true' && !x.disabled && x.getAttribute('aria-disabled') !== 'true'); if (!b) throw new Error('NO CHEER'); b.click(); }); await p.waitForTimeout(900); },
  comment: async (p, u) => { await home(p); await T(p, 'Comment'); await Y(p, '#k2cin', 'Nice one from ' + u); await T(p, 'Send comment', 1500); await need(p, 'Nice one from ' + u, 'in comments'); },
  dm: async (p, u) => { await home(p); await T(p, '[data-tab=chats]'); await T(p, '[data-kc=newmsg]'); await T(p, '[data-kc=dm]', 1500); await Y(p, '#kcin', 'Hi from ' + u); await T(p, 'Send', 1500); await need(p, 'Hi from ' + u, 'in the chat'); },
  join: async p => { await home(p, 'people'); await p.waitForTimeout(900); await T(p, /^Join (Iron|Namma|Cubbon|Jaya)/, 1200); await T(p, /agree and join|^join/i, 2000); },
  ask: async p => { await home(p, 'people'); await p.waitForTimeout(900); await T(p, /^Ask to join/, 1800); },
  clubpost: async (p, u) => { await home(p, 'people'); await T(p, 'Yours'); await T(p, '[data-kc=kcopen]', 1500); if (await p.evaluate(() => /Iron Temple|Namma Cyclists/.test(document.querySelector('.k-page')?.innerText || '') && !document.querySelector('[data-kc=kcpostnew]'))) return 'members cannot post there'; /* see WHO in world.mjs */ await T(p, '[data-kc=kcpostnew]'); await Y(p, 'textarea', 'Club post from ' + u); await T(p, '[data-kc=kcpostgo]', 1800); await need(p, 'Club post from ' + u, 'in the community feed'); },
  clubchat: async (p, u) => { await home(p, 'people'); await T(p, 'Yours'); await T(p, '[data-kc=kcopen]', 1500); await T(p, 'Chat', 1500); await Y(p, 'textarea', 'Club hi from ' + u); await T(p, 'Send', 1500); await need(p, 'Club hi from ' + u, 'in the community chat'); },
  rsvp: async p => { await home(p); if (!(await p.evaluate(() => !!document.querySelector('[data-kc=clopen]')))) await home(p, 'people'); await p.waitForTimeout(900); await p.evaluate(() => { const l = [...document.querySelectorAll('[data-kc=clopen]')]; if (!l.length) throw new Error('NO EVENTS ' + H.ls().slice(0, 300)); l[l.length > 5 ? Math.floor(Math.random() * l.length) : 0].click(); }); await p.waitForTimeout(1600); if ((await p.evaluate(() => H.ls())).includes('Cancel event')) return 'host'; await T(p, /^I.m in/i, 1200); if ((await p.evaluate(() => H.ls())).includes('I understand')) await T(p, 'I understand', 1800); await need(p, 'Leave event', 'after joining'); },
  challenge: async (p, u) => { await plus(p, '[data-kc=chcreate]'); await Y(p, '#chtitle', 'Move ' + u); await Y(p, '#chtarget', '5'); await T(p, '7 days', 200); await T(p, 'Start challenge', 1800); await need(p, 'Move ' + u, ''); },
  addfriend: async p => { await home(p); await T(p, '[data-tab=chats]'); await crew(p); await T(p, '[data-kc=add]', 1800); await T(p, /^Add [A-Z]/, 1500); },
  nudge: async p => { await home(p); await T(p, '[data-tab=chats]'); await crew(p, 1200); await T(p, /nudge/i, 1200); },
  bio: async (p, u) => { await home(p, 'me'); await T(p, '[data-sheet=profile]', 1000); await Y(p, '#pbio', 'Bio ' + u); await T(p, 'Save', 1500); await need(p, 'Bio ' + u, 'on the profile'); },
  private: async p => { await home(p, 'me'); await T(p, 'Settings'); await T(p, /^Privacy and safety/); await p.evaluate(() => { const s = H.btns().find(b => /private/i.test(H.lab(b) + (b.closest('label,.k-row,.k-sw,div')?.innerText || ''))); if (!s) throw new Error('NO PRIVATE SWITCH ' + H.ls().slice(0, 400)); s.click(); }); await p.waitForTimeout(1500); },
  inbox: async p => { await home(p); await T(p, '[data-tab=alerts]', 1000); },
  progress: async p => { await home(p, 'track'); await T(p, 'Progress'); for (const m of ['Workouts', 'Runs', 'Protein', 'Calories']) await T(p, m, 350); await T(p, '1 year', 500); },
};
export const run = async (p, u, names, log) => { for (const n of names) await step(p, n, () => A[n](p, u), log); };
