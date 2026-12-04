// KinnFit v2 art: clay 3D icons and Kinni the mascot (docs/ui-spec/01-foundations sections 7 and 8).
// i3d(name, size, alt) returns an <img> for a 3D icon. With no alt it is decorative (aria-hidden).
// kinni(pose, opts) returns Kinni on its tint tile. One Kinni per screen at most, never next to body numbers.
import { esc } from './core/format.js';

export const I3D_NAMES = ['alarm', 'bell', 'bike', 'bolt', 'bulb', 'calendar', 'camera', 'chair', 'chat', 'check', 'clap', 'curry', 'drop', 'dumbbell', 'egg', 'eye', 'fire', 'globe', 'grin', 'handshake', 'heart', 'hearthands', 'info', 'laugh', 'lock', 'mail', 'medal', 'muscle', 'noentry', 'notebook', 'pause', 'pencil', 'person', 'phone', 'picture', 'pin', 'ruler', 'run', 'satellite', 'scale', 'signal', 'sleepy', 'smile', 'sparkles', 'star', 'tag', 'target', 'trash', 'tree', 'trophy', 'walk', 'watch', 'wave', 'yoga'];
const KNOWN = new Set(I3D_NAMES);

export function i3d(name, size = 24, alt = '') {
  if (!KNOWN.has(name)) return '';
  const s = Math.round(+size) || 24;
  return `<img class="i3d" src="assets/3d/${name}.webp" width="${s}" height="${s}" alt="${esc(alt)}"${alt ? '' : ' aria-hidden="true"'} loading="lazy" decoding="async">`;
}

// Pose -> tile tint: wave lavender, fuel peach, celebrate mint, rest sky, curious butter, nudge rose.
export const KINNI_POSES = { wave: 'lavender', fuel: 'peach', celebrate: 'mint', rest: 'sky', curious: 'butter', nudge: 'rose' };

// opts.size: tile size in px (160 default; 96 or 120 inside cards). opts.alt: accessible text (decorative when empty).
export function kinni(pose = 'wave', opts = {}) {
  const tint = KINNI_POSES[pose];
  if (!tint) return '';
  const size = Math.round(+opts.size) || 160;
  const alt = opts.alt || '';
  return `<span class="kinni kinni--${tint}" style="--kinni-size:${size}px"><img src="assets/kinni/kinni-${pose}.webp" width="${Math.round(size * 0.85)}" height="${Math.round(size * 0.85)}" alt="${esc(alt)}"${alt ? '' : ' aria-hidden="true"'} decoding="async"></span>`;
}

// v4.2 (owner): Kinni shows on empty screens. Pick a pose from the empty state's line-icon name.
const KINNI_FOR = { food: 'fuel', drop: 'fuel', run: 'nudge', dumbbell: 'nudge', walk: 'nudge', clock: 'rest', moon: 'rest', check: 'celebrate', trophy: 'celebrate', star: 'curious', search: 'curious', users: 'wave', chat: 'wave' };
export const kinniFor = ic => KINNI_FOR[ic] || 'wave';
