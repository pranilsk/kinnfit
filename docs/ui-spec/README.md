# KinnFit v2 UI — handoff spec for an AI coding agent

**Reader:** a coding agent (Claude Code) that will apply the KinnFit v2 redesign to this repo.
**Source of truth:** Figma file `RoHv869QQEh9vO0v9PbgAI` ("KinnFit v2"), page **App · Final flow** (`145:9470`) for screens and page **Design System** (`164:2`) + **Components** (`2:104`) for components. Every value in this spec was read from that file on 3 Dec 2026. If the Figma MCP is connected, `get_design_context` on a node ID listed here gives pixel detail; this spec is enough on its own if it is not.

## Files

| File | What it holds |
|---|---|
| [01-foundations.md](01-foundations.md) | Tokens as a drop-in CSS block (color light/dark, type, spacing, radius, elevation), background, line icons, 3D icons, Kinni mascot, motion |
| [02-components.md](02-components.md) | All 35 components: anatomy, sizes, variants/states, usage rules, suggested CSS class |
| [03-screens.md](03-screens.md) | All 172 screens (12 flows), each mapped to the existing code (view function / sheet type / layer), with layout, components, copy and states |
| [04-implementation-order.md](04-implementation-order.md) | The order to build it in, with what "done" means per step |
| `assets/kinni/*.png`, `assets/3d/*.png` | Source PNGs (1024 px mascots, 54 clay 3D icons) |
| `assets/web/kinni/*.webp`, `assets/web/3d/*.webp` | Ready-to-ship WebP (mascots 320 px ≈13 KB, icons 96 px ≈5 KB). Copy to `src/assets/` |

## The app you are changing (read before coding)

- **No build step.** Vanilla JS ES module PWA. `src/app.js` (~500 KB, one file — **never read it whole; grep for the function**), `src/style.css`, `src/index.html`, `src/sw.js`. Firebase Auth + Firestore, rules in `src/firestore.rules`. Hosted on Cloudflare Pages; headers/CSP in `src/_headers`.
- Rendering: each tab is a `v*()` function returning an HTML string (`vHome`, `vClub`, `vToday`, `vFood`, `vGym`, `vProgress`, `vChats`, `vAlerts`, `vMe`, `vAdmin`, `vWelcome`, `vAuth`, `vVerify`, `vSetup`, `vCouple`). Bottom sheets are `sheet={type:'…'}` rendered by `sheetHTML()` (line ~1163) into `#layer`. Full-screen layers: `#chatlayer` (`openChat`), `#runlayer` (`openRun`/`startRun`), `#hudlayer` (club events = "huddles"), `#storylayer` (`renderStory`, `openStoryCompose`). Clicks are delegated via `data-act="…"`.
- Tabs in code: `home` (Kin), `people` (Club; `view.clubSeg` = `crew` | `clubs`), `track` (sub-views `today`/`food`/`gym`/`progress`), `chats`, plus `alerts` (Inbox) and `me` (Profile) reached from the header.
- Today the CSS tokens are `--bg --card --ink --accent …` with Manrope. This redesign replaces them (see 01-foundations).
- Gates (must pass before a PR): `powershell -File loops/run-gates.ps1` (lint = `tools/check-kinnfit.ps1`: version, cache, CSP, rules checks). One version string in `app.js`, `sw.js`, every `?v=` in `index.html`, and `project.config.json`. New static files must be added to the `SHELL` list in `src/sw.js`.
- Repo rules (from `CLAUDE.md`): work on a branch, PR to `pranilsk/kinnfit`, never deploy, never publish rules, never touch secrets. Any `firestore.rules` change must say **"Rules publish needed: yes"** in the PR.

## The same spec inside Figma

The Figma file carries this spec next to the designs (added 4 Dec 2026):
- **Dev Mode annotations** on every screen of **App · Final flow** (172 light frames: layout, code mapping, copy, states; their dark twins point back to the light frame; the 15 QA frames carry their test case) and on all 35 components (Design System + Components pages). Annotation category = status: green **Spec · RESKIN**, yellow **Spec · EXTEND**, red **Spec · NEW**, violet **Spec · Component**, blue **Spec · Dark twin**, orange **Spec · QA test**. Open Dev Mode (Shift+D) and select a frame, or View > Annotations.
- A **Spec · Handoff** page with cards: Start here, Read me · decisions, Foundations, Motion · final, Layout recipes, Build order, QA rules.

**This markdown stays the source of truth.** If the two ever disagree, the markdown wins. When a screen changes, edit `03-screens.md` first, then re-push the annotations: `cd figma-sync && python3 parse.py && python3 gen.py` builds `chunk*.js` scripts (frame ID → annotation) to run with the Figma MCP `use_figma` tool.

## Status tags used in 03-screens

- **RESKIN** — the feature exists in code; change markup/CSS only. Keep every `data-act`, id, Firestore call and behaviour.
- **EXTEND** — exists, but the design adds a state, field or control the code lacks. Small logic change.
- **NEW** — design-only feature. Needs data model and/or rules work. Build only after all RESKIN work ships, and only if the owner confirms (see the "design-only" list in 04).

## Product decisions that override anything else (do not re-ask)

1. **Sign-in = email + password**, then verify by emailed link (Firebase built-in). No Google sign-in, no magic link, no phone/OTP.
2. **18+ only.** Screen 80a's line "You need to be 13 or older" is a design typo: use 18+ everywhere (matches 73/73b and the rules' 18+ check).
3. **Strangers see city only.** Never show a non-crew person's area, distance, exact location or photo-on-map.
4. **People nearby = city/area totals only** (screen 86a). No list of individual strangers. The current code's individual "People nearby" list is replaced by area totals; the toggle on 58 controls whether *you* count in totals.
5. **Couples: keep, minimal** (87a, 96d). Sharing is opt-in per data type; weight never shared.
6. **Screen 30c "Event moved by host" is removed.** Meeting point locks once anyone joins (94d, 90c).
7. **Clubs have no member cap.** Events have spots (and a waitlist, design-only for now).
8. **No fitness integrations** (no Strava / Google Fit / Health Connect UI).
9. **Fonts:** Bricolage Grotesque (titles, numbers) + Figtree (body). Manrope and SF Pro are gone.
10. **No shaming:** missed days are gray, never red; broken streaks never red; Kinni never next to body numbers (weight, kcal).
11. **Privacy copy is part of the UI:** "Only you see your weight", "Only totals, never people" etc. must ship verbatim.
12. **Emoji → 3D icons** in UI chrome (reactions, empty states, list tiles). Emoji typed by users (chat, captions) stay real emoji.
13. Numbers: tabular figures, `en-IN` formatting (1,920), units after a thin gap (`5.2 km`, `30:12`, `6′02″ /km`).

## Known copy conflicts in Figma (use the resolution)

| Where | Conflict | Use |
|---|---|---|
| 03 vs 53 | Link "works for 24 hours" vs "expires in 15 minutes" | Don't state a duration unless you read it from Firebase config; say "The link expires after a while" or omit |
| 53 | "Open Gmail" | "Open email app" (as 03) |
| 80a | "13 or older" | "KinnFit is for people 18 and over." |
| 35 | "v3.11.0" | Render the real `VERSION` constant |
| 08b | Suggestions `pranil.runs27` | Generate from the typed name; check `usernames/{name}` |

## Demo data seen in screens

Pranil Kulkarni @pranil.runs, Bengaluru/Indiranagar; 77.4 kg → 72 kg by 22 Feb; 1,920 kcal / 153 g protein; crew of 12 (Priya, Rohan, Aditi, Kabir, Arjun…); club Cubbon Park Runners, Sunday 5K 6 Dec 6 am at Bal Bhavan gate. Use it only for fixtures/tests, never hard-code it.
