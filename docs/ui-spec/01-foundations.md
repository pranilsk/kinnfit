# 01 · Foundations

Brand: **"Ocean"** accent on cool neutrals, plus six soft pastel tints for meaning, rounded everything, clay 3D icons, one mascot (Kinni). Light and dark are both first-class. Design frame = 375 × 812 (iPhone), must work down to 320 px.

## 1. Tokens — drop-in CSS

Put this at the top of `src/style.css`, replacing the current `:root` blocks (lines 3–20). The current code supports `prefers-color-scheme` **and** a manual `:root[data-theme="dark"]` override (Settings → Appearance, screen 84b); keep both, plus `data-theme="light"` forcing light.

```css
:root{
  /* surfaces */
  --kf-bg:#F3F6FB;            /* bg/primary, bg/grouped: page canvas */
  --kf-surface:#FFFFFF;       /* surface/primary: cards, list groups */
  --kf-surface-2:#EAEFF7;     /* surface/secondary: inset areas, input boxes on cards */
  --kf-elevated:#FFFFFF;      /* surface/elevated: menus, popovers */
  --kf-fill-3:#E6EBF3;        /* fill/tertiary: gray buttons, grabber, track of bars */
  --kf-fill-4:#EEF2F8;        /* fill/quaternary: skeletons, subtle chips */
  --kf-bar:rgba(249,249,249,.78);   /* material/bar: tab bar, sticky headers (with blur 30) */
  --kf-scrim:rgba(0,0,0,.32);       /* overlay/scrim behind sheets */
  /* text */
  --kf-label:#151B2B;         /* label/primary */
  --kf-label-2:#4A5365;       /* label/secondary (meta, subtitles) */
  --kf-label-3:#626C7F;       /* label/tertiary (placeholders, timestamps) */
  --kf-on-accent:#FFFFFF;     /* text on accent fills */
  --kf-separator:#E1E7F0;
  /* accent */
  --kf-accent:#3160EA;        /* accent/default: primary buttons, links, today, selected */
  --kf-accent-pressed:#2C57D6;
  --kf-accent-tint:#E3EBFF;   /* tinted buttons, selected rows */
  --kf-accent-text:#2C57D6;   /* small accent text (AA on white) */
  /* page colors (active tab + page eyebrow) */
  --kf-page-kin:#5B4BC4; --kf-page-club:#2A7247; --kf-page-track:#A3471B;
  --kf-page-chats:#24619E; --kf-page-profile:#8A6410;
  /* status: fills vs text-safe */
  --kf-success:#34C759; --kf-warning:#FF9500; --kf-danger:#FF3B30;
  --kf-success-text:#1A7536; --kf-warning-text:#A84B00; --kf-danger-text:#C4211A;
  /* mood tints (backgrounds) + their inks (text/icons on them) */
  --kf-tint-peach:#FBE3D6;    --kf-ink-peach:#A3471B;     /* food, energy, kcal */
  --kf-tint-lavender:#E6E1FB; --kf-ink-lavender:#5B4BC4;  /* crew, social */
  --kf-tint-mint:#DDF2E3;     --kf-ink-mint:#2A7247;      /* wins, PRs, good/new */
  --kf-tint-butter:#FCF0C8;   --kf-ink-butter:#8A6410;    /* time, schedule, curious */
  --kf-tint-sky:#DCEBFB;      --kf-ink-sky:#24619E;       /* movement, cardio, info, rest */
  --kf-tint-rose:#F8DCE2;     --kf-ink-rose:#9E2F4B;      /* strength, attention, nudges */
  /* glow behind every screen (see §5) */
  --kf-glow:#3160EA; --kf-glow-opacity:.16;
  /* spacing (only these) */
  --kf-s2:2px; --kf-s4:4px; --kf-s8:8px; --kf-s12:12px; --kf-s16:16px; --kf-s20:20px;
  --kf-s24:24px; --kf-s32:32px; --kf-s40:40px; --kf-s48:48px;
  /* radius */
  --kf-r-xs:6px; --kf-r-sm:10px; --kf-r-md:16px; --kf-r-lg:24px; --kf-r-xl:32px; --kf-r-full:999px;
  --kf-r-menu:18px; /* popover menus only */
  /* elevation */
  --kf-shadow-card:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.06);
  --kf-shadow-float:0 2px 6px rgba(0,0,0,.06),0 12px 32px rgba(0,0,0,.12);
  --kf-shadow-sheet:0 -2px 24px rgba(0,0,0,.12);
  /* type families */
  --kf-font-display:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif;
  --kf-font-body:'Figtree',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;
  --kf-font-hindi:'Noto Sans Devanagari',var(--kf-font-body);
  color-scheme:light;
}
/* dark: system, unless user forced light */
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){ /* same block as below */ }}
:root[data-theme="dark"]{
  --kf-bg:#0D111B; --kf-surface:#182030; --kf-surface-2:#1F2939; --kf-elevated:#1F2939;
  --kf-fill-3:#222C3D; --kf-fill-4:#1A2232; --kf-bar:rgba(29,29,29,.78); --kf-scrim:rgba(0,0,0,.56);
  --kf-label:#EEF2FA; --kf-label-2:#9AA4B8; --kf-label-3:#8A93A6; --kf-on-accent:#0E1530; --kf-separator:#2A3446;
  --kf-accent:#7A9BFF; --kf-accent-pressed:#3160EA; --kf-accent-tint:#1A2440; --kf-accent-text:#7A9BFF;
  --kf-page-kin:#B7ACFF; --kf-page-club:#8EDCAB; --kf-page-track:#FFB08A; --kf-page-chats:#9CC8F5; --kf-page-profile:#F2CF72;
  --kf-success:#30D158; --kf-warning:#FF9F0A; --kf-danger:#FF453A;
  --kf-success-text:#30D158; --kf-warning-text:#FF9F0A; --kf-danger-text:#FF453A;
  --kf-tint-peach:#3A2A22;    --kf-ink-peach:#FFB08A;
  --kf-tint-lavender:#2B2840; --kf-ink-lavender:#B7ACFF;
  --kf-tint-mint:#1E3328;     --kf-ink-mint:#8EDCAB;
  --kf-tint-butter:#3A3220;   --kf-ink-butter:#F2CF72;
  --kf-tint-sky:#1E2D3D;      --kf-ink-sky:#9CC8F5;
  --kf-tint-rose:#3A2329;     --kf-ink-rose:#F5A3B6;
  --kf-glow-opacity:.32;
  color-scheme:dark;
}
```

CSS custom properties can't be shared between the media query and the attribute selector without duplication: paste the dark block into both (or generate it once in JS). Also update `<meta name="theme-color">` in `index.html` to `#F3F6FB` (light) / `#0D111B` (dark).

**Migration map (old → new)** so existing rules keep working while you reskin: `--bg→--kf-bg`, `--card→--kf-surface`, `--s2→--kf-surface-2`, `--line→--kf-separator`, `--chipb→--kf-fill-3`, `--ink→--kf-label`, `--muted→--kf-label-2`, `--faint→--kf-label-3`, `--cta-bg→--kf-accent`, `--cta-ink→--kf-on-accent`, `--accent→--kf-accent`, `--accent-ink→--kf-accent-text`, `--nav-on→--kf-accent-tint`, `--good→--kf-success-text`, `--warn→--kf-warning-text`, `--coral/--orange→--kf-danger`, `--lime/--peach/--lav→` the matching `--kf-tint-*`. Easiest path: first alias the old names to the new ones (`--bg:var(--kf-bg)` …), ship, then remove hard-coded hex values in `style.css` (there are many `:root[data-theme="dark"] .x{background:#…}` overrides — each should become a token).

**Rules**
- Status *fills* (`--kf-success` etc.) are for dots/icons/bars only. Status *text* on light backgrounds must use `--kf-*-text` (contrast).
- Never put raw `--kf-accent` on small text in light mode; use `--kf-accent-text`.
- Tint by meaning, never decoration: Peach = food/energy, Sky = movement/cardio/info, Lavender = crew/social, Mint = wins/PR/new/good, Rose = strength/attention, Butter = time/schedule.
- Each tab has a page color (`--kf-page-*`) used for the active tab-bar item and the tab's small eyebrow label. Only one accent (`--kf-accent`) for actions.

## 2. Typography

Load in `index.html` (replaces the Manrope link; CSP already allows Google Fonts):

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap">
```
Load Noto Sans Devanagari only if/when Hindi ships.

| Style | Family / weight | Size / line-height | Letter-spacing | Use |
|---|---|---|---|---|
| Display/Metric XL | Bricolage 800 | 64/64 | -2% | Hero number (run km live, timer) |
| Display/Metric L | Bricolage 800 | 44/48 | -2% | Card hero number (calories left, weight) |
| Display/Metric M | Bricolage 700 | 28/32 | -2% | Stat tiles, win card value |
| Title/Large Title | Bricolage 800 | 34/41 | -2% | One per screen: tab roots ("Track", "Chats"), big headers |
| Title/Title 1 | Bricolage 800 | 28/34 | -2% | Onboarding / celebration titles |
| Title/Title 2 | Bricolage 800 | 22/28 | -2% | Sheet titles, hero card titles |
| Title/Title 3 | Bricolage 800 | 20/25 | -2% | Card titles |
| Body/Headline | Bricolage 700 | 17/22 | -2% | Row titles that lead, first line of a card |
| Body/Headline S | Bricolage 700 | 15/auto | 0 | Small card titles |
| Body/Body | Figtree 400 | 17/22 | -0.43px | Default reading text |
| Body/Callout | Figtree 400 | 16/21 | -0.31px | Helper paragraphs |
| Body/Subheadline | Figtree 400 | 15/20 | -0.23px | Row subtitles, descriptions |
| Body/Subheadline Emphasized | Figtree 600 | 15/20 | -0.23px | Buttons, chips, pills |
| Detail/Footnote | Figtree 400 | 13/18 | -0.08px | Meta, privacy notes, field labels |
| Detail/Footnote Emphasized | Figtree 600 | 13/auto | 0 | Section header labels (UPPERCASE) |
| Detail/Caption 1 | Figtree 400 | 12/16 | 0 | Timestamps |
| Detail/Caption 1 Emphasized | Figtree 600 | 12/16 | 0 | Tags |
| Detail/Caption 2 | Figtree 500 | 11/13 | +0.06px | Never for anything people must read to act |
| Label/Tab | Figtree 600 | 10/120% | 0 | Tab bar labels |
| Label/Initials XXS…XXL | Figtree 600 | 11 / 13 / 14 / 17 / 23 / 30 / 35 | 0 (XXS +2%) | Avatar initials by avatar size (min 11) |

Rules: `font-variant-numeric: tabular-nums` on every number. Section labels are UPPERCASE Footnote Emphasized in `--kf-label-2` with `letter-spacing:.04em`. Never mix two title sizes in one card. Don't bold whole paragraphs. Respect Dynamic Type: use `rem` from a 16 px root (17 px body = 1.0625rem).

Suggested utility classes: `.t-metric-xl .t-metric-l .t-metric-m .t-large .t-title1 .t-title2 .t-title3 .t-headline .t-body .t-callout .t-sub .t-sub-em .t-foot .t-foot-em .t-cap .t-cap-em .t-cap2`.

## 3. Spacing, radius, layout

- **Screen:** 20 px side gutters (16 px at ≤340 px width). Content max-width 480 px, centered on desktop.
- **Cards:** `--kf-surface`, radius 24, padding 16, **no shadow** on cards sitting on the page (use surface color contrast). 12 px between rows inside a card; rows separated by a 1 px `--kf-separator` line inset 16 px from the left. 16 px gap between cards; 24 px before a Section header.
- **Hero cards:** mood tint background, radius 32, padding 20, Kinni or one large 3D icon on its own tile. White 1.5 px inner edge in light mode (`box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.6)`).
- **Inputs:** radius 16, height 50 (Large 56). **Buttons/chips/pills:** radius 999. **Sheet top corners:** 32. **Menus:** 18.
- Only spacing values from the scale (2,4,8,12,16,20,24,32,40,48). No 13/22 px gaps. No square corners anywhere.
- Figma used squircle smoothing (0.6). On web use plain `border-radius`; optional progressive enhancement: `corner-shape: squircle` where supported.
- Footer actions: Large buttons (52 px) pinned at bottom inside a footer with 20 px gutters and `padding-bottom: max(34px, env(safe-area-inset-bottom))`. Two stacked buttons: 12 px gap, primary on top.
- Min tap target 44 × 44 everywhere.

## 4. Elevation & materials

| Token | Value | Use |
|---|---|---|
| `--kf-shadow-card` | 0 1 2 /4%, 0 4 16 /6% | Only floating cards over imagery (map preview card) |
| `--kf-shadow-float` | 0 2 6 /6%, 0 12 32 /12% | Tab bar, popover menus, toasts |
| `--kf-shadow-sheet` | 0 -2 24 /12% | Bottom sheets |
| Bar blur | `backdrop-filter: blur(30px) saturate(1.4)` + `--kf-bar` | Tab bar, sheets, sticky selection bars. Nothing else gets glass |

Glass is used **only** on the tab bar, bottom sheets and selection bars. Icon buttons are solid. Provide a solid fallback (`@supports not (backdrop-filter:blur(1px))` → `--kf-surface`).

## 5. Background ("soft top glow")

Every screen sits on `--kf-bg` with one blurred accent ellipse at the top:

```css
.app::before{content:"";position:fixed;left:-40px;top:-260px;width:455px;height:420px;border-radius:50%;
  background:var(--kf-glow);opacity:var(--kf-glow-opacity);filter:blur(110px);pointer-events:none;z-index:-1}
```
(16% light, 32% dark.) Not on photo/map/story screens. Full aurora and plain flat were rejected.

## 6. Line icons (UI chrome)

16 stroke icons, 24 px box, 1.75–2 px stroke, round caps: `kin, club, plus, track, chats, bell, search, chevron-right, chevron-left, check, close, flame, gear, lock, location, camera`. The repo already has an inline-SVG `ICON` map in `app.js` (`ICON.kin`, `ICON.track`…); restyle those (stroke `currentColor`) instead of adding a library.
- Use for: tab bar, back/close, chevrons, search, settings, form adornments.
- Not for feelings, achievements, food, activity types (use 3D icons).
- 18–24 px, color `--kf-label` or `--kf-label-2`. Tappable icons go inside **Icon button** (44 px). Never mix line and 3D icons in the same row.

## 7. 3D clay icons

54 PNGs: `alarm bell bike bolt bulb calendar camera chair chat check clap curry drop dumbbell egg eye fire globe grin handshake heart hearthands info laugh lock mail medal muscle noentry notebook pause pencil person phone picture pin ruler run satellite scale signal sleepy smile sparkles star tag target trash tree trophy walk watch wave yoga`.
Ship `assets/web/3d/<name>.webp` → `src/assets/3d/<name>.webp` (add to `sw.js` SHELL only the ~15 used above the fold; the rest cache on first use).

Helper:
```js
const i3d=(n,s=24,alt='')=>`<img class="i3d" src="assets/3d/${n}.webp" width="${s}" height="${s}" alt="${alt}" ${alt?'':'aria-hidden="true"'} loading="lazy" decoding="async">`;
```
- Use for: activity types, food, moods, achievements, empty states, reaction pills, list-row leading tiles.
- Sizes: 16–24 inline, 32–48 in tiles, 56+ only in empty states/celebrations.
- As a row leading icon, sit it on a tint tile: 40 px tile, radius 31% of size (≈12 px), icon 24 px centered.
- Max one large 3D icon per card. Don't stretch or recolor. Not for navigation/system controls.

**Emoji → 3D mapping used in designs:** 🔥 fire, 💪 muscle, 👏 clap, 🏃 run, 🚶 walk, 🧘 yoga, 🚴 bike, 🏋️ dumbbell, ⚡ bolt, 🏆 trophy, 🥇 medal, 🎯 target, 📅 calendar, 📍 pin, 💧 drop, 🍛 curry, 🥚 egg, ⚖️ scale, 🔔 bell, 🔒 lock, ⛔ noentry, ✉️ mail, 💡 bulb, 📡 satellite/signal, ⏸ pause, ✨ sparkles, 😴 sleepy, 🤝 handshake, 🫶 hearthands, 👋 wave, ⏰ alarm, 🪑 chair, 📓 notebook, ✏️ pencil, 🖼 picture, 👁 eye, 🗑 trash, ⭐ star, 🏷 tag, 🌍 globe, 💬 chat, ℹ️ info, 👤 person, 📏 ruler.
Reactions (fixed set): fire, muscle, clap (+ count). Shout-outs: fire, muscle, clap, bolt, trophy, hearthands.

## 8. Kinni (mascot)

Six poses, each on its own tint tile:

| Pose | File | Tile tint | Use |
|---|---|---|---|
| Wave | `kinni-wave` | lavender | Welcome, onboarding heroes, comeback |
| Fuel | `kinni-fuel` | peach | Food moments (not next to kcal numbers) |
| Celebrate | `kinni-celebrate` | mint | Wins, PRs, streak milestones — once per event |
| Rest | `kinni-rest` | sky | Rest day, recovery, offline/paused |
| Curious | `kinni-curious` | butter | Empty states |
| Nudge | `kinni-nudge` | rose | Gentle reminders and nudges |

Component: 160 × 160 tile (radius 36; scale down to 96/120 in cards), image centered at ~85%, soft shadow ellipse under the feet (`radial-gradient(closest-side, rgba(0,0,0,.18), transparent)`, 45% black in dark).
Rules: **max one Kinni per screen**; never in feeds, chats, settings, or next to body numbers (weight, kcal, BMI); never shaming or warnings; never straight on a white card or the dark canvas (always on its tile). In dark mode the tile uses the dark tint (`--kf-tint-*` dark values).
Where Kinni appears in the designs: 01 Welcome (Wave), onboarding heroes, 42 no crew (Curious), 43/44/64/93c empty states (Curious), 11 First win / 19 PR / 50 Streak / 51 Level / 52 Challenge / 81c / 80d (Celebrate), 50b missed day & 46 offline (Rest), 92a comeback (Wave), 82b nudges (Nudge).

## 9. Motion

**All motion is decided (owner approved 4 Dec 2026).** Kinni = static art + CSS life (option B):
```css
@keyframes kinni-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.015)}}
.kinni img{animation:kinni-breathe 3.6s ease-in-out infinite;transform-origin:50% 90%}
.kinni.hop img{animation:kinni-hop .5s cubic-bezier(.34,1.56,.64,1)}  /* on tap */
@keyframes kinni-hop{0%{transform:translateY(0)}40%{transform:translateY(-14px) scale(1.04)}100%{transform:none}}
/* pose swap: fade+scale old out (120ms), new in with .pop (scale .85→1, 320ms spring) */
@media (prefers-reduced-motion:reduce){.kinni img{animation:none}}
```

**Tap feel = A "Soft squish"** and **app motion = B "Soft spring"** (final). Put them in tokens so every component shares them:
```css
:root{
  --kf-ease-spring:cubic-bezier(.34,1.56,.64,1);  /* gentle overshoot */
  --kf-ease-out:cubic-bezier(.22,1,.36,1);
  --kf-dur-tap:320ms; --kf-dur-move:360ms; --kf-dur-fast:150ms; --kf-stagger:45ms;
  --kf-press-scale:.94;
}
.kf-press{transition:transform var(--kf-dur-tap) var(--kf-ease-spring)}
.kf-press:active{transform:scale(var(--kf-press-scale));transition-duration:90ms}
.sheet{transition:transform var(--kf-dur-move) var(--kf-ease-spring)}   /* slide up from 100% */
.kf-enter{animation:kf-in var(--kf-dur-move) var(--kf-ease-spring) both;animation-delay:calc(var(--i,0)*var(--kf-stagger))}
@keyframes kf-in{from{opacity:0;transform:translateY(12px) scale(.98)}}
@media (prefers-reduced-motion:reduce){
  .kf-press,.kf-press:active{transform:none;transition:none}
  .kf-enter{animation:kf-fade var(--kf-dur-fast) ease both}
  @keyframes kf-fade{from{opacity:0}}
}
```
- **Tap (A):** add `.kf-press` to buttons, pills, chips, icon buttons, tappable cards and rows (rows use scale .98 instead of .94: `--kf-press-scale:.98` on the row).
- **App motion (B):** 320–380 ms springs; list/grid entrances stagger 45 ms per item (set `style="--i:N"`, cap at 8 items); sheets slide up 360 ms, scrim fades 200 ms; screen/tab changes use View Transitions (cross-fade + 12 px slide) where supported, instant elsewhere; toasts rise 12 px + fade.
- **Wins:** Kinni Celebrate pops in (scale .85→1, spring) + a burst of 6–8 small 3D icons (fire, sparkles, medal…) flying out 60–120 px and fading over 700 ms, transform/opacity only. Once per event. Reduced motion: no burst, Kinni just fades in.
- No animation library. Use CSS + WAAPI + View Transitions API (`document.startViewTransition`) for tab/screen changes where supported. Animate only `transform` and `opacity`. `prefers-reduced-motion` → simple 150 ms fades, no bounce. `navigator.vibrate(10)` on Android for success taps only (iOS has no web haptics).

## 10. Accessibility & platform

- Contrast: body text AA (4.5:1). Tokens above already pass; don't invent new grays.
- Every Icon button needs `aria-label`. Toggles are `<button role="switch" aria-checked>`. Segmented = `role="tablist"`. Sheets = `role="dialog" aria-modal="true"` with focus trap and Esc/drag-down to close.
- 320 px: chips/segments scroll horizontally, never wrap; tab bar labels may hide below 340 px (icons stay); Display numbers step down one size.
- iOS PWA: push only after Add to Home Screen (screen 10a before 74); GPS stops when screen locks (Track me keeps screen on via Wake Lock API).
- Hindi: copy runs ~30% longer; nothing may truncate mid-word (see QA frame 57h).
