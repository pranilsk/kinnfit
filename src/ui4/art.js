// KinnFit art. v5.0 Monochrome (Figma "Kinnfit Monochrome", 03 Icons): the clay 3D icons and Kinni the mascot are retired.
// The same helpers now draw the design's 1.7 px line icons, so every screen that asked for a 3D icon gets the matching line icon.
// i3d(name, size, alt) returns a line icon (class "i3d"). With no alt it is decorative (aria-hidden).
// kinni(pose, opts) returns a line icon in a round surface well (empty states).
import { esc } from './core/format.js';
import { icon } from './icons.js';

export const I3D_NAMES = ['alarm', 'bell', 'bike', 'bolt', 'bulb', 'calendar', 'camera', 'chair', 'chat', 'check', 'clap', 'curry', 'drop', 'dumbbell', 'egg', 'eye', 'fire', 'globe', 'grin', 'handshake', 'heart', 'hearthands', 'info', 'laugh', 'lock', 'mail', 'medal', 'muscle', 'noentry', 'notebook', 'pause', 'pencil', 'person', 'phone', 'picture', 'pin', 'ruler', 'run', 'satellite', 'scale', 'signal', 'sleepy', 'smile', 'sparkles', 'star', 'tag', 'target', 'trash', 'tree', 'trophy', 'walk', 'watch', 'wave', 'yoga'];
const KNOWN = new Set(I3D_NAMES);

// 3D name -> line icon name (Figma 03 Icons).
export const I3D_LINE = { alarm: 'clock', bell: 'bell', bike: 'run', bolt: 'sparkle', bulb: 'info', calendar: 'calendar', camera: 'camera', chair: 'moon', chat: 'chats', check: 'check', clap: 'cheer', curry: 'food', drop: 'water', dumbbell: 'dumbbell', egg: 'food', eye: 'eye', fire: 'flame', globe: 'globe', grin: 'sparkle', handshake: 'users', heart: 'heart', hearthands: 'heart', info: 'info', laugh: 'sparkle', lock: 'lockclosed', mail: 'mail', medal: 'trophy', muscle: 'dumbbell', noentry: 'block', notebook: 'edit', pause: 'pause', pencil: 'edit', person: 'user', phone: 'bell', picture: 'image', pin: 'pin', ruler: 'weight', run: 'run', satellite: 'globe', scale: 'weight', signal: 'signal', sleepy: 'moon', smile: 'smile', sparkles: 'sparkle', star: 'star', tag: 'bookmark', target: 'target', trash: 'trash', tree: 'globe', trophy: 'trophy', walk: 'run', watch: 'timer', wave: 'kin', yoga: 'sparkle' };

export function i3d(name, size = 24, alt = '') {
  if (!KNOWN.has(name)) return '';
  const s = Math.round(+size) || 24;
  const svg = icon(I3D_LINE[name], s, { className: 'i3d' });
  return alt ? `<span class="i3d-l" role="img" aria-label="${esc(alt)}">${svg}</span>` : svg;
}

// Pose -> tone (kept for callers) and the line icon each pose now shows.
export const KINNI_POSES = { wave: 'lavender', fuel: 'peach', celebrate: 'mint', rest: 'sky', curious: 'butter', nudge: 'rose' };
export const KINNI_ICON = { wave: 'kin', fuel: 'food', celebrate: 'trophy', rest: 'moon', curious: 'search', nudge: 'nudge' };

// opts.size: well size in px (64 by default, capped at 88 in the Monochrome design). opts.alt: accessible text (decorative when empty).
export function kinni(pose = 'wave', opts = {}) {
  if (!KINNI_POSES[pose]) return '';
  const size = Math.min(88, Math.round(+opts.size) || 64);
  const alt = opts.alt || '';
  return `<span class="kinni kf-glyph" style="--kinni-size:${size}px;width:${size}px;height:${size}px"${alt ? ` role="img" aria-label="${esc(alt)}"` : ' aria-hidden="true"'}>${icon(opts.icon || KINNI_ICON[pose], Math.round(size * 0.44))}</span>`;
}

// v4.2 (owner): empty screens show a picture. Pick a pose from the empty state's line-icon name.
const KINNI_FOR = { food: 'fuel', drop: 'fuel', run: 'nudge', dumbbell: 'nudge', walk: 'nudge', clock: 'rest', moon: 'rest', check: 'celebrate', trophy: 'celebrate', star: 'curious', search: 'curious', users: 'wave', chat: 'wave' };
export const kinniFor = ic => KINNI_FOR[ic] || 'wave';
// v6.1.0 (BUG-070): an empty screen whose icon has no pose shows its own icon (a scale for weight), not people.
export const ownIcon = ic => (KINNI_FOR[ic] ? '' : ic);
