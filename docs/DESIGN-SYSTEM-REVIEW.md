# KinnFit design system review (29 Nov 2026, v3.13.0)

Done with the `ui-ux-pro-max` skill (KinnFit profile in `references/kinnfit.md`) against `src/style.css` (1,145 lines, about 1,065 rules) and `src/app.js` markup. Review only: no code changed.

## 1. Verdict

KinnFit has a **clear, fitting visual direction**: warm off-white, colour-block cards (lime, peach, lavender), indigo accent, Manrope, light and dark. The skill's design-system search for a "fitness social tracker mobile app" picked **Vibrant & Block-based** as the top style, which is what KinnFit already is, and its "avoid: no gamification" is already met (streaks, challenges, achievements).

What's weak is the **system underneath**: only colours and the font are tokens. Type, spacing, radius, shadows, z-index and motion are hand-picked per rule, so there are 34 font sizes, 24 spacing values, 23 radii and 171 raw colours outside the tokens. A few colour pairs fail WCAG AA.

Generated suggestions **not adopted** (they would replace the brand): orange-on-slate palette (#F97316 / #1F2937) and Barlow fonts. Kept as reference only, per the KinnFit rules.

## 2. Scorecard

| Area | Status | Evidence |
|---|---|---|
| Brand and style fit | Good | Matches the skill's top style for fitness/social |
| Colour tokens | Good base, gaps | 21 light tokens, 15 overridden for dark; no semantic `--danger`, `--field-line`, `--focus` |
| Text contrast | 3 failures | See section 3 |
| Type scale | Needs work | 34 distinct sizes; 36 uses below 12 px (10, 10.5, 11, 11.5 px) |
| Spacing | Needs work | 24 distinct values; 10, 6 and 14 px dominate, off the 4/8 grid |
| Radius | Needs work | 23 distinct values (2 to 28 px) |
| Elevation | Needs work | 60 box-shadows, only 20 use `--shadow` |
| Layering | Needs work | 15 z-index values (0 to 200) |
| Motion | OK | Durations 120 to 400 ms; reduced-motion handled in 7 places for 13 animations (not global) |
| Focus | Gaps | Ring on button/input/select only; `textarea` and 4 `outline:none` fields have none |
| Touch | Fixed in v3.13.0 | 44 px hit areas, zoom on, 16 px inputs on phones |
| Safe areas | Good | 49 uses of `env(safe-area-*)` |
| Press feedback | Weak | Only 6 `:active` rules |
| Icons | Mixed | SVG `ICON` set (65 uses), but emoji/symbols as action icons on some buttons (📷, ⚑, ⋯, ✏️) |

## 3. Colour contrast (WCAG 2.2)

| Pair | Light | Dark | Need | Result |
|---|---|---|---|---|
| ink on bg / card | 16.4 / 18.0 | 17.1 / 15.3 | 4.5 | Pass |
| muted on bg / card | 7.4 / 8.1 | 9.3 / 8.3 | 4.5 | Pass |
| faint on card | 5.3 | 5.1 | 4.5 | Pass |
| faint on s2 | 4.50 | **4.45** | 4.5 | **Fail in dark** |
| accent on card | 5.1 | 7.0 | 4.5 | Pass |
| **coral (error text, `.formmsg`) on card** | **3.59** | 4.77 | 4.5 | **Fail in light** |
| orange on card | 2.85 | 6.0 | 3 | Not used as text (OK) |
| ink on lime / peach / lavender / orange / coral blocks | 14.5 / 12.0 / 13.0 / 6.3 / 5.0 | same | 4.5 | Pass |
| **input/chip border (`--chipb`) on card** | **1.42** | **1.43** | 3 (fallback rule) | **Fail** |
| divider (`--line`) on card | 1.29 | 1.22 | decorative | OK if not the only cue |

The input-border check uses WCAG 1.4.11 (3:1 for component boundaries) as a fallback: the skill's data had no verified match for "input boundary contrast" after one retry.

## 4. Findings by priority (skill order: accessibility first)

**P1 Accessibility (critical)**
1. Error text in light mode fails (3.59:1). Errors are also colour-only in places (skill: "don't convey information by colour alone").
2. Input and chip borders are almost invisible (1.42:1); fields rely on a white card on a near-white page (1.10:1).
3. No focus ring on `textarea` (chat composer) or on the comment/add-friend/step inputs that set `outline:none`.
4. Dark `--faint` on `--s2` just misses AA.

**P2 Touch and interaction**
5. Weak press feedback (6 `:active` rules); the skill wants visible pressed states on every tappable item.
6. Emoji/symbols as action icons (📷 photo, ⚑ report, ⋯ more, ✏️ edit). Emoji render differently on every phone and screen readers announce them oddly. Keep emoji for content (reactions, food, achievements); use the SVG `ICON` set for actions.

**P3 Typography**
7. 34 font sizes and 36 uses under 12 px. The skill's minimum for mobile body text is 16 px; KinnFit's body is 15 px (Manrope has a large x-height, so 15 px is acceptable for dense UI), but chat messages, comments and policy text should be 16 px, and nothing should go below 12 px.
8. Weights are 800-heavy (108 uses of 800 vs 1 of 400). Fine for the bold brand, but body copy at 500 and labels at 600 read better.

**P4 Consistency (tokens)**
9. No spacing, radius, shadow, z-index or motion tokens; 171 raw hex colours, some as dark-mode one-offs (`.winitem`, `.bdayfriend`).
10. Reduced motion is handled per component, so new animations can miss it.

## 5. Proposed token additions (keep every existing token)

```css
:root{
  /* semantic colour */
  --danger:#B93C22;      /* 5.6:1 on card, 5.1:1 on bg; error text. --coral stays for blocks */
  --field-line:#858074;  /* 3.9:1 on card; input, select, chip borders */
  --focus:var(--accent);
  /* type scale (9 steps instead of 34) */
  --fs-xs:12px; --fs-sm:13px; --fs-md:14px; --fs-body:15px; --fs-read:16px;
  --fs-lg:17px; --fs-xl:20px; --fs-2xl:24px; --fs-3xl:28px; --fs-4xl:34px;
  /* spacing, 4px grid */
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:20px; --sp-6:24px; --sp-8:32px;
  /* radius */
  --r-xs:4px; --r-sm:8px; --r-md:12px; --r-lg:16px; --r-xl:20px; --r-pill:999px;
  /* elevation */
  --shadow-1:0 1px 2px var(--shadow); --shadow-2:0 6px 20px var(--shadow);
  /* layers */
  --z-raised:1; --z-sticky:10; --z-nav:50; --z-sheet:60; --z-toast:80; --z-overlay:100; --z-splash:200;
  /* motion */
  --dur-fast:120ms; --dur:200ms; --dur-slow:300ms; --ease:cubic-bezier(.2,.8,.2,1);
}
/* dark */ --danger:#FF8A6E; --field-line:#77778A; --faint:#9494A0;

/* system rules */
textarea:focus-visible, .cmtform:focus-within, .adduserrow:focus-within, .stepnum:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
button:active,.chip:active,[data-act]:active{transform:scale(.97);transition:transform var(--dur-fast) var(--ease)}
```

Contrast of the new values: `--danger` light 5.63 (card) / 5.12 (bg); dark 7.42. `--field-line` light 3.93 (card); dark 3.90. Dark `--faint` on `--s2` 5.00.

## 6. Rollout (one release, low risk)

1. Add the tokens above; switch `.formmsg` to `--danger` and `.input`, `select`, `.chip` borders to `--field-line`; add the focus, reduced-motion and pressed rules. (Fixes all P1 items.)
2. Replace emoji action icons with `ICON` SVGs (📷, ⚑, ⋯, ✏️, 🗑️); keep emoji in content.
3. Map font sizes to the scale (10-11.5 → 12, 12.5-13.5 → 13, 14-14.5 → 14, chat/comments/policies → 16) and spacing/radius to the nearest token, a section at a time with screenshots in light and dark.
4. Move the raw dark-mode colours (`.winitem`, `.bday*`, `.sstat.hot`) into named tokens.
5. Add a short "Design tokens" section to `docs/ARCHITECTURE.md` so new screens use them.

Pre-delivery checklist items still to verify on real devices: Dynamic Type / largest text, landscape, tablet width, screen-reader order.
