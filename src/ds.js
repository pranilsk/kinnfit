// Component showcase for visual QA (ds.html). Renders every kf component with made-up sample data, in light or dark.
import * as K from './ui4/kf.js';
import { i3d, I3D_NAMES, KINNI_POSES } from './ui4/art.js';
import { icon } from './ui4/icons.js';
import * as M from './ui4/motion.js';

const sec = (title, html) => `<section class="ds-sec"><h2 class="t-title3">${title}</h2>${html}</section>`;
const row = html => `<div class="ds-row">${html}</div>`;
const card = html => `<div class="kf-list">${html}</div>`;
const theme = () => document.documentElement.getAttribute('data-theme') || 'auto';
const reacts = K.kfReaction({ icon: 'fire', count: 12, mine: true }) + K.kfReaction({ icon: 'muscle', count: 4 }) + K.kfReaction({ icon: 'clap', count: 2 });

function render() {
  const t = theme();
  document.getElementById('ds').innerHTML = [
    K.kfTabHeader({ page: 'track', eyebrow: 'Friday, 4 Dec', title: 'Components', inbox: 3, avatar: { name: 'Asha Rao', uid: 'demo-1' } }),
    row(['auto', 'light', 'dark'].map(v => K.kfChip({ label: v === 'auto' ? 'System' : v === 'light' ? 'Light' : 'Dark', selected: t === v, act: `data-theme-pick="${v}"` })).join('')),
    sec('1 Button', ['primary', 'tinted', 'gray', 'surface', 'inverse', 'danger'].map(s => K.kfBtn({ label: s[0].toUpperCase() + s.slice(1), style: s })).join('')
      + row(K.kfBtn({ label: 'Medium', size: 'medium' }) + K.kfBtn({ label: 'Small', size: 'small', style: 'tinted' }) + K.kfBtn({ label: 'Add', size: 'small', icon: 'plus', style: 'gray' }))
      + K.kfBtn({ label: 'Disabled', state: 'disabled' }) + K.kfBtn({ label: 'Saving', state: 'loading' })),
    sec('2 Pill · 3 Icon button', row(K.kfPill({ label: 'Join', style: 'primary' }) + K.kfPill({ label: 'Going' }) + K.kfPill({ label: 'Report', style: 'danger' }))
      + row(K.kfIconBtn({ icon: 'back', label: 'Back' }) + K.kfIconBtn({ icon: 'close', label: 'Close' }) + K.kfIconBtn({ icon: 'more', label: 'More' }) + K.kfIconBtn({ icon: 'bell', label: 'Inbox', badge: 2 }))),
    sec('4 Chip', K.kfChipRow(['All', 'Breakfast', 'Lunch', 'Snacks', 'Dinner', 'Late night'].map((l, i) => K.kfChip({ label: l, selected: i === 1 })).join('') + K.kfChip({ label: 'Run', art: 'run' }) + K.kfChip({ label: 'Off', disabled: true }), 'Meals')),
    sec('5 Field · 6 Search', K.kfField({ label: 'Name', value: 'Asha', hint: 'Your crew sees this' }) + K.kfField({ label: 'Weight', unit: 'kg', size: 'large', value: '61.5', inputmode: 'decimal' })
      + K.kfField({ label: 'Username', value: 'asha', success: 'Available' }) + K.kfField({ label: 'Height', unit: 'cm', value: '1000', error: 'Enter a height between 100 and 250 cm' })
      + K.kfSearch({ placeholder: 'Search clubs' })),
    sec('7 Toggle · 8 Segmented', card(K.kfRow({ title: 'Show my birthday to my crew', trailing: 'html', trailingHTML: K.kfToggle({ on: true, label: 'Show my birthday to my crew' }) }) + K.kfRow({ title: 'Quiet hours', subtitle: '10 pm – 7 am', trailing: 'html', trailingHTML: K.kfToggle({ on: false, label: 'Quiet hours' }) }))
      + K.kfSeg({ options: [['crew', 'Crew'], ['clubs', 'Clubs']], selected: 'crew', label: 'Club view' }) + K.kfSeg({ options: [['a', 'Anyone'], ['b', 'Approval'], ['c', 'Invite only']], selected: 'b', label: 'Who can join' })),
    sec('9 Composer', K.kfComposer({ camera: true, placeholder: 'Message' }) + K.kfComposer({ type: 'comment', avatarHTML: K.kfAvatar({ name: 'Asha Rao', uid: 'demo-1', size: 'xs', decorative: true }) })),
    sec('10 Nav bar', K.kfNav({ title: 'Edit profile', actionHTML: `<button type="button" class="kf-link">Save</button>` }) + K.kfNav({ type: 'large', title: 'Inbox', back: 'close', actionHTML: '<button type="button" class="kf-link">Mark all read</button>' })
      + K.kfNav({ type: 'group-chat', title: 'Sunday 5K', subtitle: '38 going · Club chat', art: 'run', tone: 'sky' }) + K.kfNav({ type: 'person-chat', title: 'Rohan', subtitle: 'Active now', avatarHTML: K.kfAvatar({ name: 'Rohan M', uid: 'demo-2', size: 's', decorative: true }) })),
    sec('12 Section · 13 Steps · 14 Grabber · 15 Menu', K.kfSection({ label: 'For you' }) + K.kfSection({ type: 'label+meta', label: 'Requests', meta: 2 }) + K.kfSection({ type: 'title+link', title: 'Crew wins', link: 'See all' })
      + K.kfSteps({ steps: 4, done: 2 }) + K.kfGrabber() + `<div style="position:relative;height:200px">${K.kfMenu([{ label: 'Mute' }, { label: 'Report' }, { label: 'Block Vikram', tone: 'danger' }]).replace('class="kf-menu"', 'class="kf-menu" style="right:0"')}</div>`),
    sec('16 List row', card(K.kfRow({ title: 'Food', subtitle: '1,240 of 1,910 kcal', leading: { art: 'curry', tone: 'peach' }, act: 'data-x' }) + K.kfRow({ title: 'Water', value: '5 of 8', trailing: 'value+chevron', leading: { art: 'drop', tone: 'sky' }, act: 'data-x' })
      + K.kfRow({ title: 'Units', value: 'Metric', trailing: 'value' }) + K.kfRow({ title: 'Metric', trailing: 'check' }) + K.kfRow({ title: 'Rohan liked your run', subtitle: '2 h ago', leading: { dot: true }, act: 'data-x' }) + K.kfRow({ title: 'Log out', tone: 'danger', act: 'data-x', trailing: 'none' }))),
    sec('17 Person · 18 Chat · 19 Log item', card(`<div style="padding:8px 16px">${K.kfPersonRow({ name: 'Arjun', detail: 'Going', trailingHTML: K.kfBtn({ label: 'Add', size: 'small', style: 'tinted' }) })}${K.kfPersonRow({ name: 'Meera', detail: 'Seen', trailing: 'time', time: '7:42 am' })}${K.kfPersonRow({ name: 'Kabir', trailing: 'online' })}</div>`)
      + `<div>${K.kfChatRow({ name: 'Rohan', time: '9:41', preview: 'See you at the gate at 6', unread: 2 })}${K.kfChatRow({ type: 'group', art: 'run', tone: 'sky', name: 'Sunday 5K', time: 'Mon', preview: 'Sid: Bal Bhavan gate, 6 am' })}</div>`
      + card(`<div style="padding:4px 16px">${K.kfLogItem({ title: 'Dal', meta: '1 katori · 150 g', value: '180 kcal · 9 g P' })}${K.kfLogItem({ title: 'Roti', meta: '2 pieces', value: '240 kcal', unsynced: true })}</div>`)),
    sec('20 Avatar · 21 Story bubble', row(['xs', 's', 'm', 'l'].map((s, i) => K.kfAvatar({ name: ['Asha Rao', 'Rohan M', 'Sid K', 'Meera'][i], uid: 'demo-' + i, size: s })).join('') + K.kfAvatar({ deleted: true, size: 'm' }))
      + row(K.kfStoryBubble({ me: true, name: 'Asha' }) + K.kfStoryBubble({ name: 'Rohan M', uid: 'demo-2', ring: true }) + K.kfStoryBubble({ name: 'Meera', uid: 'demo-3' }))),
    sec('22 Stat tile', `<div class="kf-stats">${K.kfStat({ label: 'Distance', value: '5.2', unit: 'km' }) + K.kfStat({ label: 'Pace', value: '5:48', unit: '/km' })}</div><div class="kf-stats">${K.kfStat({ style: 'compact', label: 'Day streak', value: '12', tone: 'peach' }) + K.kfStat({ style: 'compact', label: 'Workouts', value: '4', tone: 'lavender' }) + K.kfStat({ style: 'compact', label: 'PRs', value: '2', tone: 'mint' })}</div>`),
    sec('23 Week · 24 Streak · 25 Calendar', `<div class="kf-week">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => K.kfWeekDay({ weekday: d, date: 30 + i > 30 ? i : 30, state: ['logged', 'missed', 'logged', 'logged', 'today', 'future', 'future'][i] })).join('')}</div>`
      + `<div class="kf-streak">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => K.kfStreakDay({ day: d, active: i < 4 })).join('')}</div>`
      + row(K.kfCalDate({ date: 1 }) + K.kfCalDate({ date: 2, state: 'today' }) + K.kfCalDate({ date: 3, state: 'selected' }) + K.kfCalDate({ date: 4, tone: 'mint' }) + K.kfCalDate({ date: 5, tone: 'peach', dot: true }) + K.kfCalDate({ date: 6, note: 'DEC' }) + K.kfCalDate({ state: 'empty' }))),
    sec('26 Badge · 27 Tag', row(K.kfBadge(3) + K.kfBadge(120) + K.kfBadge(12, { max: 9 })) + row(['mint', 'rose', 'sky', 'butter', 'neutral'].map((t, i) => K.kfTag({ label: ['New PR', 'Waitlist', 'Beginner', 'Sun 6 am', 'Host'][i], tone: t })).join('') + K.kfTag({ label: 'Not synced', size: 'm', tone: 'butter' }))),
    sec('28 Win card · 29 Reactions', K.kfRail(K.kfWinCard({ name: 'Rohan', uid: 'demo-2', value: '5.2', unit: 'km', caption: 'Cubbon Park · 7:42 am', icon: 'run', tone: 'sky', tag: 'New PR', reactionsHTML: reacts })
      + K.kfWinCard({ name: 'Meera', uid: 'demo-3', value: '45 kg × 5', unit: 'reps', caption: 'Deadlift', icon: 'dumbbell', tone: 'rose', reactionsHTML: K.kfReaction({ icon: 'muscle', count: 3 }) })
      + K.kfWinCard({ name: 'Sid', uid: 'demo-4', value: '12', unit: 'days', caption: 'Logged every meal', icon: 'fire', tone: 'peach' }), 'Crew wins') + row(K.kfReaction({ icon: 'fire', count: 5, size: 'm' }) + K.kfReaction({ icon: 'clap', size: 'm' }))),
    sec('30 Nudge chip', `<div class="kf-tint--lavender" style="padding:20px;border-radius:32px">${K.kfNudgeChip({ name: 'Arjun', uid: 'demo-5', text: 'Arjun is quiet · 5 days' })}</div>`),
    sec('31 Message · 32 System note', K.kfSysNote({ text: 'Today', divider: true }) + K.kfSysNote({ text: 'Only the 38 people going can see this chat. It closes a day after the Club ends.', icon: true })
      + K.kfMsg({ type: 'in', sender: 'Sid · host', text: 'Meet at Bal Bhavan gate, 6 am 🏃', time: '9:40', avatarHTML: K.kfAvatar({ name: 'Sid K', uid: 'demo-4', size: 'xs', decorative: true }) })
      + K.kfMsg({ type: 'in', text: 'Bring water, it gets warm by 7.', time: '9:41', cont: true, group: true }) + K.kfMsg({ type: 'out', text: 'See you there!', time: '9:42', status: 'Seen', reactionsHTML: K.kfReaction({ icon: 'fire', count: 2 }) })
      + K.kfMsg({ type: 'out', text: 'Running 5 min late', time: '9:50', status: 'failed', retryAct: 'data-x' })),
    sec('33 Tip · banner', K.kfTip('Log meals as you eat them; it takes a few seconds.') + K.kfBanner('Couldn’t save. Your log is on this phone and will sync when you’re back online.', { art: 'signal' }) + K.kfBanner('Quiet hours are on until 7 am.', { tone: 'butter', art: 'alarm' })),
    sec('34 Kinni', row(Object.keys(KINNI_POSES).map(p => K.kfKinni({ pose: p, size: 96 })).join(''))),
    sec('35 Icons', `<p class="t-foot kf-muted">Line icons (UI chrome)</p>${row(['users', 'pin', 'plus', 'pulse', 'chat', 'bell', 'search', 'back', 'chevron', 'check', 'close', 'fire', 'settings', 'lock', 'camera'].map(n => `<span title="${n}" style="color:var(--kf-label)">${icon(n, 24)}</span>`).join(''))}<p class="t-foot kf-muted">3D clay icons (meaning)</p><div class="ds-icons">${I3D_NAMES.map(n => `<span title="${n}">${i3d(n, 40, n)}</span>`).join('')}</div>`),
    sec('Motion', `<p class="t-foot kf-muted">Tap Kinni to hop. Play a win for the burst. Reduced motion: ${M.reduced() ? 'on' : 'off'}.</p><div class="ds-win" id="ds-win">${K.kfKinni({ pose: 'celebrate', size: 120 })}</div>` + row(K.kfBtn({ label: 'Play a win', size: 'medium', act: 'data-ds="win"' }) + K.kfBtn({ label: 'Replay list', size: 'medium', style: 'tinted', act: 'data-ds="list"' }) + K.kfBtn({ label: 'Open a sheet', size: 'medium', style: 'gray', act: 'data-ds="sheet"' })) + `<div id="ds-list" class="kf-list">${['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map(t => K.kfRow({ title: t, leading: { art: 'curry', tone: 'peach' }, act: 'data-x' })).join('')}</div>`),
    sec('Recipes', K.kfEmpty({ title: 'No chats yet', text: 'Join a Club or add a friend to start a chat.', actionsHTML: K.kfBtn({ label: 'Find a Club' }) + K.kfBtn({ label: 'Add a friend', style: 'surface' }) })
      + K.kfErrorState({ code: 'E-204', reportAct: 'data-x' }) + K.kfSkelList(3) + `<div style="text-align:center">${K.kfToast('Meal deleted', { action: 'Undo' })}</div>`
      + `<div class="ds-sheet">${K.kfConfirm({ title: 'Remove Rohan from your friends?', text: 'They won’t see your logs and you won’t see theirs.', confirm: 'Remove' })}</div>`),
    K.kfTabBar('track', { badges: { chats: 3, club: 1 }, act: id => `data-ds-tab="${id}"`, plusAct: 'data-x' }),
  ].join('');
}

document.addEventListener('click', e => {
  const d = e.target.closest('[data-ds]');
  if (d) {
    const what = d.getAttribute('data-ds');
    if (what === 'win') { const w = document.getElementById('ds-win'); const k = w.querySelector('.kinni'); k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop'); M.winBurst(w); M.haptic(); }
    if (what === 'list') { const l = document.getElementById('ds-list'); l.innerHTML = l.innerHTML; M.stagger(l); }
    if (what === 'sheet') { const h = document.createElement('div'); h.id = 'ds-layer'; h.innerHTML = K.kfSheet('Log something', K.kfList(K.kfRow({ title: 'Food', leading: { art: 'curry', tone: 'peach' }, act: 'data-x' }) + K.kfRow({ title: 'Workout', leading: { art: 'dumbbell', tone: 'rose' }, act: 'data-x' })), { closeAct: 'data-ds="close"' }); document.body.appendChild(h); }
    if (what === 'close') document.getElementById('ds-layer')?.remove();
    return;
  }
  const p = e.target.closest('[data-theme-pick]');
  if (p) { const v = p.getAttribute('data-theme-pick'); if (v === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', v); render(); return; }
  const tab = e.target.closest('[data-ds-tab]');
  if (tab) { const bar = tab.closest('.kf-tabbar'); bar.outerHTML = K.kfTabBar(tab.getAttribute('data-ds-tab'), { badges: { chats: 3, club: 1 }, act: id => `data-ds-tab="${id}"`, plusAct: 'data-x' }); return; }
  const sw = e.target.closest('.kf-toggle');
  if (sw) sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true');
  const ch = e.target.closest('.kf-chiprow .kf-chip');
  if (ch) ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') !== 'true');
});
render();
M.installMotion(document);
M.stagger(document.getElementById('ds-list'));
