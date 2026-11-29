# KinnFit project profile (read this first when working on KinnFit)

KinnFit (kinnfit.com) is a social fitness tracker for adults (18+) in India: log Indian dishes, gym sets and weight, see when your crew is active, chat, and join free local meetups called Clubs. It is a **no-build vanilla JavaScript PWA** on Firebase, hosted on Cloudflare Pages, and is being prepared for Google Play (Trusted Web Activity) and the App Store (Capacitor).

## Stack facts (use these instead of detecting)
- Files: `src/index.html`, `src/app.js` (~500 KB, never read it whole; grep for `render*`, `open*`, `sheetHTML`, `data-act`), `src/style.css`, `src/sw.js`.
- **No framework, no Tailwind, no build step.** Do not add React, Tailwind, npm UI kits or GSAP. Use `--stack html-tailwind` only to read generic HTML/CSS guidance, then write plain CSS using KinnFit's custom properties.
- Screens are template strings in `app.js`; sheets render into `#layer`; actions are `data-act="..."` attributes handled in one click handler; toasts via `toast()`.
- Mobile-first at 360-375 px; bottom tab bar with 5 tabs (Home, People, Track, Chats, Me) plus an Alerts bell.

## Brand and tokens (keep them; the design system is already decided)
- Font: **Manrope** (`--font`). Do not switch fonts.
- Light theme: `--bg #F6F4EF` (warm off-white), `--card #FFFFFF`, `--ink #16161D`, `--muted #4F4F59`, `--faint #6B6B75`, `--line #E6E2D9`, `--chipb #DCD8CE`, `--accent #5759F5` (indigo), `--accent-ink #4648E0`, `--lime #CDF56A`, `--peach #FFC6B4`, `--lav #DCD6FF`, `--orange #FF6A3D`, `--coral #E8573A` (danger), `--good #2F7D22`, `--warn #B4541A`, `--cta-bg #16161D`.
- Dark theme exists (`--bg #0F0F14` and matching overrides). Every change must be checked in light **and** dark.
- Components: cards, chips (`.chip`), switches (`.switch`, role=switch), sheets, toasts, `.cta` buttons, avatar rings, stories bar.
- Use the skill's `--design-system` only to **audit or extend** this system (for example `"fitness social tracker mobile" --design-system --density 5`). Never replace KinnFit's palette or font with a generated one, and never `--persist --force`. If you persist, use `--output-dir` = the repo root so files land in `design-system/kinnfit/` (outside `src/`, so they are never deployed).

## Hard rules for KinnFit (from the App Store / Play readiness review)
- Touch targets at least **44x44 px** (expand hit areas with padding or `::after`, as v3.13.0 does for `.seenline` and `.splus`).
- Pinch-zoom stays enabled; every input is **16 px** on touch screens (prevents iOS auto-zoom).
- Contrast WCAG 2.2 AA (4.5:1 text, 3:1 large text and UI) in both themes.
- Every icon-only button has `aria-label`; inputs have visible `<label>`s.
- Emoji are part of KinnFit's voice in content (reactions, food, achievements), but **navigation and actions use the SVG `ICON` set** in `app.js`, not emoji.
- Safe areas (`viewport-fit=cover`, `env(safe-area-inset-*)`) for the notch and home indicator; the app will run inside native shells.
- No dark patterns: privacy defaults stay private, consent stays explicit, no fake urgency.
- Respect `prefers-reduced-motion`; keep motion short (150-250 ms) and meaningful.

## Privacy rules for design work
- Never put real user names, photos, messages or emails into search queries, Figma or design docs. Use placeholder people (Asha, Rohan, Meera) and redact screenshots.
- The KinnFit Figma file is `ALiYZbg9Yjd6hafaP8i7kB` (45 screens in light and dark, redacted).

## On this Windows PC
Run the search tool with `py -3 scripts/search.py ...` (the plain `python` command is a Microsoft Store stub here).
