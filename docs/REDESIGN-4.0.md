# KinnFit 4.0 redesign: review guide

**Figma file:** [KinnFit 4.0 - Redesign (all lifecycles)](https://www.figma.com/design/NtgG3zuZpdxX31Ox9TdyBa)
**Size:** 232 phone screens (390 × 844) + 14 lifecycle flow boards + 5 design-system boards = 251 frames on 15 pages.
**Companion spec:** `docs/UX-LIFECYCLES.md` (written by the ux-designer agent: gaps with code evidence, lifecycles, Mermaid flows).

This is a design proposal only. No app code has changed.

## How to review

1. Open page **01 · Lifecycle flows**. Each board shows one area: the main path (volt = start, lavender = end), branches and edge cases, and the loopholes fixed, all by screen ID.
2. Open the area's page (F1 … F15) and follow the IDs. Screens read left to right, top to bottom.
3. Every area has at least one dark-mode screen (marked "(dark)").

## Pages

| Page | Screens | What's in it |
|---|---|---|
| 00 · Design system | 5 boards | Colour tokens (light/dark), type scale, spacing, radius, components in both themes, avatars, icons, empty/loading/error patterns |
| 01 · Lifecycle flows | 14 boards | One per area |
| F1 · Sign-up & onboarding | 20 | Splash, 3-step welcome, sign up (account, full-date age check, consent), under-18 block, verify email, login with lockout, reset, goal, body, targets, find crew, notification primer, starter challenge, install, offline error |
| F2 · Home, feed & stories | 20 | Feed light/dark, first run, loading, offline, comments, reactions + seen-by, stories, share a win (audience picker), word-filter error, undo, post menus, delete confirm, shout-out, nudge, weekly recap, story compose, end of feed |
| F3 · Food, water, sleep & weight | 20 | Log menu, diary, search, no result, portion, undo, quick add, copy meal, custom food with validation, empty day, edit/remove, targets hit, water, sleep, weight, big-jump check, offline queue, calendar, nutrition |
| F4 · Gym workouts | 20 | Hub, template, live workout, rest timer, add/detail/custom exercise, warm-up, interval timer, finish check, summary + PRs, discard, template builder/delete, resume after app close, PR, history, edit, offline |
| F5 · Runs & activities | 16 | Start, location primer, blocked, finding GPS, live, paused, GPS lost, too short, summary with hidden start/end, route privacy, photo card, history, detail, manual activity, saved |
| F6 · Progress, goals & challenges | 16 | You tab, progress, calendar, goals, challenges, leaderboard, create (invites), invite, complete, achievements, unlocked, streak passes, pass used, new user, birthday goal |
| F7 · Crew | 18 | Friends light/dark, add, not found, request sent (cancel), inbox, profile, private profile, menu, remove, block (explains effects), blocked list, invite, QR, empty, birthdays, close friends, accepted |
| F8 · Chats & plans | 20 | List light/dark, empty, 1-to-1, actions, photo (1-to-1 only), filter, failed send, new message, new group (invites), invite received, group + plan, info, remove member, leave (hand over admin), create plan, plan changed, blocked chat, report |
| F9 · Clubs | 20 | Discover light/dark (area only), map (areas), none nearby, Club page, safety card, joined (exact spot), pending, joined page, host steps 1-3, review, requests, edit (venue locked), cancel, cancelled notice, Club chat, after-Club check, waitlist |
| F10-F11 · Couples & alerts | 16 | Ask, pending, received, choose what to share, couple page light/dark, end, partner not logged; alerts light/dark, empty, options, settings, reminders, lock screen, report status |
| F12 · Profile & settings | 16 | Settings light/dark, edit profile, reserved username, photo crop, privacy, security (devices), change email, change password, appearance/units, download data, delete steps 1-2, deleting, deleted, log out |
| F13-F14 · Safety, moderation & support | 14 | Safety centre, report reason, details, sent, my reports, privacy checkup, owner dashboard, queue (child-safety first), report detail, suspend steps, feedback, help, send feedback, suspended screen |
| F15 · System states | 12 | Offline first open, update, error, rate limit, logged out, busy/read-only, verify email, not found, toasts, confirm pattern, slow network, error (dark) |

## New design language

- **Style:** Vibrant & Block-based (the ui-ux-pro-max top match for fitness/social), evolved from the current brand.
- **Colours:** warm off-white `#F4F2ED` / near-black `#0D0D12`; **volt lime `#C8F53C`** for energy (active tab, streaks, "start"); indigo primary `#5B5CF6`; peach (food), lavender (crew), sky (water/sleep) blocks; danger `#B93C22`; field borders `#858074` (3:1). Every text pair ≥ 4.5:1.
- **Type:** Manrope, 9-step scale (12-44), 16 px inputs, labels always visible.
- **Navigation:** Home · Crew · ⊕ Log · Clubs · You. Chats open from Home and Crew; Alerts from the Home bell.
- **Icons:** SVG line icons for all actions; emoji only in content.
- **Targets:** 44 px minimum; destructive actions confirm and offer undo where possible.

## Loopholes fixed (highlights)

- Group chats: invite + accept, last admin must hand over (SEC-17).
- Blocking explains its effects and is enforced everywhere; reports track status for the reporter.
- Clubs: area only until you join, venue locked after joins, safety card, waitlist, cancellation notices, after-Club no-show/report check; no fees or women-only.
- Couples: share only what you pick; weight off by default; either side ends instantly.
- Runs: start/end hidden on shared maps; location only while recording.
- Challenges: invite + accept; streak passes explain missed days.
- Account: change email/password in-app, log out other devices, export before delete.
- Owner tools: child-safety reports first, stored content (not reporter copy), suspend steps on the free plan.
- Every list has empty, loading, error and offline states; every form keeps input on error.

## Cross-check with the lifecycle spec

`docs/UX-LIFECYCLES.md` (ux-designer agent, Opus at max effort) found extra loopholes. These were added to Figma afterwards:
- **F7-19 / F7-20:** invite links that expire and can be revoked; joining via a link creates a request, never an automatic friendship. Today anyone can force a friendship with an `inv: true` request (LC-05, confirmed in `app.js:453-457`).
- **F1-21:** re-consent when the terms change (LC-10).
- **F12-17:** "Take a break" (pause account) as an alternative to deleting.
- **F2-09:** stories get a pause control (LC-12, WCAG 2.2.2).
- **F4-11:** workout sharing is off by default (no silent auto-posting).
- **F5-08:** short runs can be saved anyway.
- **F8-19, F13-02:** report reasons add intimate images without consent, hate, and self-harm (LC-11).

The spec's 22 code bugs are logged in `bugs/BUGS.md` as LC-01 to LC-22. Most important:
- **LC-05 (high):** forced friendship via `inv: true`.
- **LC-06 (high):** a partner can read the whole private profile.
- **LC-01:** pinch-zoom is still blocked by script, so BUG-001 is only partly fixed.
- **LC-03 / LC-04:** food added or removed on another day goes to today.

Open owner decisions (spec section 8): no deletion grace period on the free plan; reminders via calendar files and in-app notices rather than scheduled push; `docs/PRD.md` still needs user stories.

## Not covered yet

- Real-device testing, motion specs and prototype links between frames.
- Tablet/landscape layouts.
- Native-only screens for the App Store / Play builds (Health Connect/HealthKit permission sheets).
