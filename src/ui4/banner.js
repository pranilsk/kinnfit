// v5.7.0 (owner): the banner maker. The 24 backgrounds and sport icons from the Bangalore seed banners (docs/audits/BLR-SEED-2026-12-19.md).
// Pick a background and an icon; the community's name and area are written on it. Drawn on a canvas into a 2:1 JPEG cover
// (at most COVER_MAX characters, the same limit as a photo cover).
export const PALETTES = [
  ['lime', 'Lime court', '#0f766e', '#a3e635'], ['night', 'Night run', '#1e1b4b', '#f43f5e'], ['ember', 'Ember', '#7f1d1d', '#f97316'],
  ['sky', 'Morning sky', '#0c4a6e', '#38bdf8'], ['steel', 'Steel', '#3f3f46', '#facc15'], ['turf', 'Turf', '#14532d', '#4ade80'],
  ['sunrise', 'Sunrise', '#9a3412', '#fcd34d'], ['park', 'Park', '#166534', '#bef264'], ['violet', 'Violet', '#4c1d95', '#c084fc'],
  ['trail', 'Trail', '#713f12', '#84cc16'], ['pool', 'Pool', '#075985', '#22d3ee'], ['rose', 'Rose', '#991b1b', '#fb7185'],
  ['party', 'Party', '#be185d', '#fde047'], ['heritage', 'Heritage', '#78350f', '#fbbf24'], ['lagoon', 'Lagoon', '#134e4a', '#2dd4bf'],
  ['fire', 'Fire', '#9a3412', '#ef4444'], ['pitch', 'Pitch', '#065f46', '#d9f99d'], ['iron', 'Iron', '#18181b', '#f59e0b'],
  ['neon', 'Neon', '#312e81', '#f472b6'], ['clay', 'Clay', '#7c2d12', '#fb923c'], ['grass', 'Grass', '#3f6212', '#d9f99d'],
  ['ocean', 'Ocean', '#1e3a8a', '#a5f3fc'], ['beach', 'Beach', '#0e7490', '#fde68a'], ['salsa', 'Salsa', '#4a044e', '#f43f5e'],
];
const w = n => `stroke="#fff" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round" fill="none"`, W = w(14);
// Each icon is drawn in a 400 x 400 box. "currentColor" is the background's first colour (holes, seams).
const G = {
  run: `${[0, 1, 2, 3].map(i => `<path d="M${20 + i * 40} 400 C ${60 + i * 40} 220, ${200 + i * 20} ${120 - i * 10}, 400 ${110 + i * 40}" ${w(8)} opacity="${1 - i * 0.18}"/>`).join('')}<circle cx="250" cy="70" r="26" fill="#fff"/><path d="M240 105 l-30 70 l50 40 l-20 80 M210 175 l-55 20 M245 120 l55 40 l40 -20 M260 215 l60 30" ${w(18)}/>`,
  walk: `${[[90, 340, -15], [150, 280, 15], [150, 200, -15], [220, 150, 15], [240, 70, -15]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r + 20})"><ellipse cx="0" cy="0" rx="22" ry="36" fill="#fff" opacity="${0.55 + i * 0.1}"/><circle cx="-10" cy="-48" r="7" fill="#fff"/><circle cx="4" cy="-52" r="7" fill="#fff"/><circle cx="16" cy="-46" r="6" fill="#fff"/></g>`).join('')}<path d="M40 390 C 160 300, 120 160, 330 40" ${w(6)} stroke-dasharray="4 22" opacity=".7"/>`,
  cycle: `<circle cx="100" cy="270" r="85" ${W}/><circle cx="310" cy="270" r="85" ${W}/><path d="M100 270 l70 -120 h110 l30 120 M170 150 l40 120 h-110 M210 270 l70 -120 M150 120 h50 M280 150 l-10 -40 h40" ${w(12)}/>`,
  yoga: `<circle cx="200" cy="130" r="70" fill="#fff" opacity=".9"/>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${(200 + Math.cos(a) * 95).toFixed(0)} ${(130 + Math.sin(a) * 95).toFixed(0)} L${(200 + Math.cos(a) * 130).toFixed(0)} ${(130 + Math.sin(a) * 130).toFixed(0)}" ${w(10)}/>`; }).join('')}<path d="M200 380 q-40 -60 0 -130 q40 70 0 130 M200 380 q-90 -20 -110 -100 q80 10 110 100 M200 380 q90 -20 110 -100 q-80 10 -110 100" ${w(10)}/>`,
  kettle: `<path d="M140 140 q0 -90 60 -90 q60 0 60 90" ${w(26)}/><path d="M110 250 q0 -120 90 -120 q90 0 90 120 q0 110 -90 110 q-90 0 -90 -110 z" fill="#fff"/><path d="M10 60 h80 M310 60 h80 M30 30 v60 M370 30 v60" ${w(16)} opacity=".7"/>`,
  bars: `<path d="M60 380 v-320 M340 380 v-320 M40 70 h320" ${W}/><path d="M150 70 v70 M250 70 v70" ${w(8)}/><circle cx="150" cy="165" r="26" ${w(10)}/><circle cx="250" cy="165" r="26" ${w(10)}/><circle cx="200" cy="215" r="22" fill="#fff"/><path d="M200 240 v80 M200 320 l-30 60 M200 320 l30 60 M150 165 l50 80 l50 -80" ${w(14)}/>`,
  box: `<path d="M110 120 q0 -70 80 -70 h70 q70 0 70 80 v90 q0 60 -60 60 h-100 q-60 0 -60 -60 z" ${W}/><path d="M110 190 q-40 0 -40 -40 q0 -40 40 -40" ${W}/><rect x="140" y="280" width="140" height="70" rx="14" ${W}/><path d="M160 120 h120" ${w(10)} opacity=".6"/>`,
  football: `<circle cx="200" cy="210" r="150" ${W}/><path d="M200 140 l60 45 l-23 70 h-74 l-23 -70 z" fill="#fff"/><path d="M200 140 v-80 M260 185 l75 -25 M237 255 l45 65 M163 255 l-45 65 M140 185 l-75 -25" ${w(10)}/>`,
  cricket: `<path d="M130 380 v-260 M190 380 v-260 M250 380 v-260" ${W}/><path d="M125 115 h60 M195 115 h60" ${w(12)}/><circle cx="320" cy="270" r="46" fill="#fff"/><path d="M290 240 q30 30 60 60" stroke="currentColor" stroke-width="6" fill="none" stroke-dasharray="4 8"/>`,
  shuttle: `<g transform="rotate(30 200 200)"><path d="M150 80 l50 190 l50 -190" ${W}/><path d="M150 80 q50 -30 100 0 M165 140 h70 M180 200 h40" ${w(8)}/><circle cx="200" cy="295" r="34" fill="#fff"/></g><g transform="rotate(-35 120 300)"><ellipse cx="120" cy="230" rx="55" ry="75" ${w(10)}/><path d="M120 305 v90" ${w(18)}/></g>`,
  tennis: `<circle cx="140" cy="140" r="100" fill="#fff" opacity=".92"/><path d="M60 80 q80 60 0 140 M220 60 q-80 80 0 160" stroke="currentColor" stroke-width="10" fill="none"/><path d="M200 260 h190 v140 h-190 z M295 260 v140 M200 330 h190" ${w(8)}/>`,
  pickle: `<g transform="rotate(-25 200 200)"><rect x="120" y="40" width="160" height="200" rx="70" ${W}/><path d="M200 240 v110" ${w(30)}/></g><circle cx="315" cy="300" r="48" fill="#fff"/>${[[300, 285], [330, 290], [312, 318], [295, 312], [333, 316]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="currentColor"/>`).join('')}`,
  tt: `<circle cx="170" cy="190" r="120" fill="#fff" opacity=".92"/><path d="M250 280 l70 70" ${w(40)}/><circle cx="320" cy="90" r="30" fill="#fff"/><path d="M300 130 q-30 60 -10 120" ${w(4)} stroke-dasharray="2 14" opacity=".8"/>`,
  basket: `<circle cx="170" cy="230" r="140" ${W}/><path d="M30 230 h280 M170 90 v280 M70 130 q70 100 0 200 M270 130 q-70 100 0 200" ${w(10)}/><path d="M290 50 h100 M300 50 l15 60 h50 l15 -60" ${w(10)}/>`,
  volley: `<circle cx="200" cy="170" r="140" ${W}/><path d="M200 30 q-60 140 40 240 M68 130 q130 20 250 -40 M90 260 q100 -80 210 60" ${w(10)}/><path d="M0 345 h400 M0 395 h400" ${w(6)}/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${25 + i * 50} 345 v50" ${w(4)}/>`).join('')}`,
  kabaddi: `<rect x="20" y="60" width="360" height="300" rx="12" ${w(10)}/><path d="M200 60 v300" ${w(14)}/><path d="M110 60 v300 M290 60 v300" ${w(6)} stroke-dasharray="10 16"/><circle cx="140" cy="150" r="24" fill="#fff"/><path d="M140 180 v70 l-30 60 M140 250 l35 55 M140 200 l55 -20 M140 200 l-50 25" ${w(14)}/><path d="M215 170 h70 l-20 -20 M285 170 l-20 20" ${w(8)}/>`,
  frisbee: `<ellipse cx="230" cy="170" rx="150" ry="55" fill="#fff" opacity=".92"/><ellipse cx="230" cy="160" rx="100" ry="30" stroke="currentColor" stroke-width="8" fill="none"/><path d="M20 260 q90 -30 160 -40 M40 320 q100 -40 190 -60 M70 380 q110 -50 220 -80" ${w(10)} opacity=".75"/>`,
  swim: `${[0, 1, 2].map(i => `<path d="M10 ${250 + i * 50} q35 -30 70 0 t70 0 t70 0 t70 0 t70 0 t70 0" ${w(12)} opacity="${1 - i * 0.25}"/>`).join('')}<circle cx="250" cy="120" r="28" fill="#fff"/><path d="M110 210 q60 -90 150 -60 l70 -50" ${w(16)}/>`,
  hike: `<path d="M10 380 L130 150 L200 260 L280 90 L395 380 Z" ${W}/><path d="M250 150 l30 -60 l30 60 l-15 -10 l-15 15 l-15 -15 z" fill="#fff"/><path d="M60 380 q60 -60 120 -40 t130 -90" ${w(6)} stroke-dasharray="4 20"/><circle cx="330" cy="70" r="26" fill="#fff" opacity=".85"/>`,
  skate: `<path d="M90 90 v170 h200 q50 0 50 40 v20 h-250 z" ${W}/><path d="M90 150 h70 M90 200 h90" ${w(8)}/>${[110, 180, 250, 320].map(x => `<circle cx="${x}" cy="355" r="30" fill="#fff"/>`).join('')}`,
  dance: `${[60, 120, 180, 240, 300, 360].map((x, i) => { const h = [120, 220, 160, 280, 190, 110][i]; return `<rect x="${x - 16}" y="${380 - h}" width="32" height="${h}" rx="16" fill="#fff" opacity="${0.5 + (i % 3) * 0.2}"/>`; }).join('')}<path d="M90 90 v-60 l70 -15 v60" ${w(10)}/><circle cx="78" cy="92" r="16" fill="#fff"/><circle cx="148" cy="77" r="16" fill="#fff"/>`,
  salsa: `<path d="M200 0 l-80 400 h160 z" fill="#fff" opacity=".12"/><circle cx="160" cy="130" r="24" fill="#fff"/><circle cx="250" cy="120" r="24" fill="#fff"/><path d="M160 160 v90 l-30 80 M160 250 l20 80 M160 180 l45 -10 l45 10 M250 150 v90 q30 40 40 90 M250 240 l-20 90" ${w(14)}/>`,
  heritage: `<path d="M40 380 v-170 q70 -110 140 0 v170 M220 380 v-170 q70 -110 140 0 v170" ${W}/><path d="M20 380 h360 M110 160 v-60 M290 160 v-60 M95 100 h30 M275 100 h30" ${w(10)}/>`,
  lake: `<circle cx="110" cy="190" r="80" ${W}/><circle cx="300" cy="190" r="80" ${W}/><path d="M110 190 l60 -100 h100 l30 100 M170 90 l40 100 h-100" ${w(12)}/>${[0, 1].map(i => `<path d="M10 ${320 + i * 45} q40 -25 80 0 t80 0 t80 0 t80 0 t80 0" ${w(10)} opacity="${0.9 - i * 0.3}"/>`).join('')}`,
};
export const ICONS = [['run', 'Running'], ['walk', 'Walking'], ['cycle', 'Cycling'], ['yoga', 'Yoga'], ['kettle', 'CrossFit'], ['bars', 'Calisthenics'],
  ['box', 'Boxing'], ['football', 'Football'], ['cricket', 'Cricket'], ['shuttle', 'Badminton'], ['tennis', 'Tennis'], ['pickle', 'Pickleball'],
  ['tt', 'Table tennis'], ['basket', 'Basketball'], ['volley', 'Volleyball'], ['kabaddi', 'Kabaddi'], ['frisbee', 'Frisbee'], ['swim', 'Swimming'],
  ['hike', 'Hiking'], ['skate', 'Skating'], ['dance', 'Dance'], ['salsa', 'Salsa'], ['heritage', 'Heritage walk'], ['lake', 'Lake ride']];
const KIND_ICON = { run: 'run', walk: 'walk', gym: 'kettle', yoga: 'yoga', cycle: 'cycle', sport: 'football', hike: 'hike', dance: 'dance', other: 'run' };
export const palOf = id => PALETTES.find(p => p[0] === id) || PALETTES[0];
export const iconOf = id => (G[id] ? id : 'run');
// A starting choice for a community: its kind's icon and a background picked from its name, so new banners differ.
export function defaults(name, kind) {
  let h = 0; for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { pal: PALETTES[h % PALETTES.length][0], icon: KIND_ICON[kind] || 'run' };
}
// "Near Koramangala, Bengaluru" -> "KORAMANGALA · BENGALURU"
export const areaTag = area => String(area || '').replace(/^near\s+/i, '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 2).join(' · ').toUpperCase().slice(0, 34);
// Split a name into at most 3 lines that fit maxW (measure = text width in px).
export function wrap(name, measure, maxW) {
  const out = []; let cur = '';
  for (const word of String(name || '').trim().split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + word : word; if (cur && measure(t) > maxW) { out.push(cur); cur = word; } else cur = t; }
  if (cur) out.push(cur); return out.slice(0, 3);
}
// The icon alone as an SVG picture (the swatch list uses it too).
export const iconSVG = (id, color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size || 400}" height="${size || 400}" viewBox="0 0 400 400" color="${color || '#000'}">${G[iconOf(id)]}</svg>`;
// The Lap: a community without a cover gets a banner too: its own colours, rings and sport icon (no words: the name is beside it).
export function autoHTML(name, kind, cls) {
  const d = defaults(name, kind), [, , c0, c1] = palOf(d.pal);
  const rings = [60, 95, 130, 165].map(r => `<circle cx="300" cy="100" r="${r}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="5"/>`).join('');
  return `<span class="lap-auto${cls ? ' ' + cls : ''}" style="background:linear-gradient(120deg,${c0},${c1})" aria-hidden="true"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" focusable="false" color="${c0}">${rings}<svg x="225" y="25" width="150" height="150" viewBox="0 0 400 400">${G[iconOf(d.icon)]}</svg></svg></span>`;
}
// The same colours as a background, for a small round pin.
export const autoColour = (name, kind) => { const [, , c0, c1] = palOf(defaults(name, kind).pal); return `linear-gradient(135deg,${c0},${c1})`; };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// Draw the banner and return a JPEG data URL under maxLen characters. o = {name, area, pal, icon, tagline}.
export async function render(o, maxLen) {
  const [, , c0, c1] = palOf(o.pal), cv = document.createElement('canvas'); cv.width = 1080; cv.height = 540; const x = cv.getContext('2d');
  let g = x.createLinearGradient(0, 0, 1080, 540); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, 1080, 540);
  g = x.createRadialGradient(842, 243, 0, 842, 243, 600); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 540);
  x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 40; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(-200 + k * 160, 540); x.lineTo(100 + k * 160, 0); x.stroke(); }
  g = x.createLinearGradient(0, 0, 1080, 0); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 540);
  x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.arc(872, 270, 210, 0, Math.PI * 2); x.fill();
  try { const im = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSVG(o.icon, c0))); x.drawImage(im, 712, 105, 320, 320); } catch (e) { /* no icon */ }
  const font = '"Anek Latin", system-ui, sans-serif';
  try { await document.fonts.load('800 72px "Anek Latin"'); } catch (e) { /* system font */ }
  x.font = `800 72px ${font}`; let L = wrap(o.name, t => x.measureText(t).width, 600); let fs = 72;
  if (L.length > 2) { fs = 62; x.font = `800 62px ${font}`; L = wrap(o.name, t => x.measureText(t).width, 600); }
  const y0 = L.length > 2 ? 232 : 250, tag = areaTag(o.area);
  if (tag) { x.font = `700 22px ${font}`; const tw = x.measureText(tag).width; x.fillStyle = 'rgba(0,0,0,.28)'; roundRect(x, 64, y0 - 130, tw + 70, 44, 22); x.fill();
    x.fillStyle = c1; x.beginPath(); x.arc(90, y0 - 108, 7, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.fillText(tag, 108, y0 - 100); }
  x.fillStyle = '#fff'; x.font = `800 ${fs}px ${font}`; L.forEach((t, k) => x.fillText(t, 62, y0 + k * (fs + 4)));
  if (o.tagline) { x.font = `600 28px ${font}`; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText(String(o.tagline).slice(0, 44), 66, y0 + L.length * (fs + 4) + 26); }
  x.font = `800 20px ${font}`; x.fillStyle = 'rgba(255,255,255,.55)'; x.textAlign = 'right'; x.fillText('KINNFIT', 1040, 510);
  for (const q of [0.82, 0.72, 0.6, 0.5, 0.4]) { const d = cv.toDataURL('image/jpeg', q); if (d.length <= maxLen) return d; }
  throw new Error('Couldn’t make the banner small enough. Try another background.');
}
function roundRect(x, l, t, wd, ht, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + wd, t, l + wd, t + ht, r); x.arcTo(l + wd, t + ht, l, t + ht, r); x.arcTo(l, t + ht, l, t, r); x.arcTo(l, t, l + wd, t, r); x.closePath(); }
