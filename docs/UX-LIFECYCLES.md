# KinnFit UX lifecycles: end-to-end redesign spec

_Owner: ux-designer. Status: draft for the Figma build. Date: 29 Nov 2026. Audited against live v3.13.0 (`src/app.js`, `src/firestore.rules`, `src/sw.js`, `src/index.html`, policy pages) plus `docs/FEATURE-INVENTORY.md`, `docs/DESIGN-SYSTEM-REVIEW.md`, `docs/STORE-READINESS.md` and `bugs/BUGS.md`. Grounded with the `ui-ux-pro-max` skill (KinnFit profile)._

**Scope.** Feature areas F1-F15 from the inventory. F16 (People nearby) is retired and left out; its leftover calls are listed under bugs (section 7). This is a spec only: no production code was changed.

**Limits kept on purpose.** Free Firebase Spark plan (no Cloud Functions, no paid services). No women-only Clubs, no Club fees, no photos in group chats (all removed in v3.13.0). Adults 18+ only. Private by default. No dark patterns: no pre-ticked consent, no fake urgency, no shaming.

**Traceability.** `docs/PRD.md` is still the blank template, so there are no `US-NNN` stories yet. Each screen traces to its area (F-number) and to the gap IDs it fixes (`F7-G1` = area F7, gap 1). The PM can turn each "Redesigned lifecycle" block into stories; screen IDs are stable.

**Reading the screen tables.** One row per screen ID (for example `F9-06`). Every screen is drawn in light and dark. "States" lists the variants to draw. Text in quotes is draft UI copy (use typographic apostrophes in the UI). "Confirm" means the shared dialog F15-05; "Undo" means the snackbar F15-04; "Report" means the report flow F13-01..03.

## Contents
1. Design direction
2. Design tokens (light and dark) with measured contrast
3. Information architecture
4. Total screen count
5. Global interaction patterns
6. Feature areas F1-F15 (purpose, current lifecycle, gaps, redesigned lifecycle, screens, flow)
7. Bugs found during the audit
8. PRD gaps and open questions
9. Pre-delivery checklist and skill searches

---

## 1. Design direction (one page)

**Concept: "crew energy".** KinnFit keeps its warm, friendly base (Manrope, warm off-white, colour blocks) and gets bolder: dark hero blocks with volt-lime numbers for what matters today, colour blocks for social moments, clean white cards for lists. The skill's design-system search for "fitness social tracker mobile" returns **Vibrant & Block-based** (bold, energetic, block layout, high colour contrast; needs 4.5:1 text, keyboard support, visible focus and reduced motion). KinnFit already lives there; this redesign pushes the style further and fixes the system underneath it.

What changes, and why:
1. **Volt replaces lime** as the energy colour (`#C8F53C` instead of `#CDF56A`): greener and more saturated, it reads as "active" on ink and on white. It is a fill colour only on light surfaces (1.27:1 as text), with ink text on top (15:1).
2. **Indigo primary brightened** to `#5B5CF6` for buttons and selected states (white text 4.88:1). Because it is only 4.36:1 on the page background, text links on `--bg` use the darker `--primary-ink #4648E0` (5.75:1).
3. **Dark hero cards** (ink in light theme, raised `#1E1E27` with a hairline border in dark) carry volt numerals: Today ring, workout in progress, live run, Club hero. This gives the scoreboard punch of modern fitness apps while staying readable (volt on ink 15:1).
4. **Bigger numbers, fewer sizes.** Tabular numerals at 800 weight; a 10-step type scale; nothing under 12 px; reading text (chat, comments, legal, inputs) at 16 px.
5. **One icon family for actions.** SVG, 24 px grid, 2 px stroke, round caps; outline by default, filled when selected. Emoji stay in content only (reactions, food, achievements, nudge text), never in buttons or navigation.
6. **Feedback everywhere.** Pressed state on every tappable element within 100 ms (scale .97 plus tint, no layout shift); 3 px indigo focus ring with 2 px offset; one global reduced-motion switch.
7. **Safety and consent are visible UI, not footnotes.** An audience chip on every composer ("Crew" or "Public"), "Exact spot shared after you join" on Clubs, a status timeline on reports, an explicit choice before anything is auto-shared.
8. **Celebrate, never shame.** Streaks, challenges and achievements stay (the skill warns against "no gamification"), but sharing is a choice, the "Missing from the crew" broadcast goes, and nudges come only from people you allow.

Not adopted from the skill output: its orange-on-slate palette and Barlow or Outfit fonts (the brand wins: Manrope and the lead's tokens stay), and the "Feature-Rich Showcase" pattern (a landing-page pattern, not app UI).

Layout and comfort rules: design at 360-375 px first; gutters 16 px (20 px from 400 px, 24 px on tablets) with content max-width 560 px centred on wide screens; 4/8 px spacing rhythm; touch targets at least 44x44 px (48 dp in the Android shell) with 8 px gaps; inputs 16 px; pinch-zoom allowed (remove the script blockers, see bug B-01); safe-area insets on every fixed bar; light and dark designed and checked separately.

Motion: 120 ms press, 200 ms sheets and tab changes, 300 ms hero and celebration; easing `cubic-bezier(.2,.8,.2,1)`; exits faster than entries; confetti, story auto-advance and map fly-to animations switch off under `prefers-reduced-motion`.

## 2. Design tokens (light and dark)

Base values come from the lead's decision; additions are marked "new" with the reason. Ratios were measured with the WCAG 2.2 formula.

| Token | Light | Dark | Use | Measured contrast |
|---|---|---|---|---|
| `--bg` | `#F4F2ED` | `#0D0D12` | Page | - |
| `--surface` | `#FFFFFF` | `#18181F` | Cards, sheets, tab bar | - |
| `--surface-2` (new) | `#F0EEE8` | `#22222B` | Inset areas, input fill | Use `--muted` text on it, not `--faint` |
| `--hero` (new) | `#101014` | `#1E1E27` + 1 px `#3A3A46` border | Dark hero blocks | White on hero 19:1; volt on hero 15:1 |
| `--ink` | `#101014` | `#F5F3EF` | Main text | 17.0 bg / 19.0 surface; dark 17.5 / 15.9 |
| `--muted` (kept) | `#4F4F59` | `#B4B4BE` | Secondary text | 7.2 bg / 8.1 surface; dark 8.6 |
| `--faint` (kept, dark from review) | `#6B6B75` | `#9494A0` | Captions 12-13 px | 5.3 surface / 4.7 bg; dark 5.9 surface, 5.3 raised |
| `--line` | `#E6E2D9` | `#2C2C36` | Decorative dividers only | Never the only cue |
| `--field-line` | `#858074` | `#858074` | Input, chip, switch borders | 3.9 surface / 3.5 bg; dark 4.5 (passes 3:1) |
| `--primary` | `#5B5CF6` | `#9C9EFF` | Primary buttons, selected chips, links on surface | 4.9 on surface; dark 7.4 |
| `--on-primary` | `#FFFFFF` | `#101014` | Text on primary | 4.9; dark 7.9 |
| `--primary-ink` (new) | `#4648E0` | `#9C9EFF` | Link text on `--bg`, pressed primary | 5.75 on bg (the primary is only 4.36 there) |
| `--volt` | `#C8F53C` | `#C8F53C` | Energy: active tab pill, Log button, progress fills, highlights | Light: fill only (1.27 as text); ink on volt 15.0. Dark: may be text (13.9) |
| `--coral` | `#FF6B45` | `#FF6B45` | Blocks and badges with ink text | Ink on coral 6.7; never text (2.8) |
| `--peach` / `--lav` / `--sky` | `#FFC6B4` / `#DCD6FF` / `#B8E1FF` | same | Social and achievement blocks with ink text | 12.7 / 13.7 / 13.8 |
| `--danger` | `#B93C22` | `#FF8A6E` | Error text, destructive buttons | 5.6 surface / 5.0 bg; dark 7.7 / 8.4. On-danger: white 5.6 / ink 8.2 |
| `--good` (kept) | `#2F7D22` | `#7FD46A` (new) | Success text, "on target" | 5.2; dark 9.7 |
| `--warn` (kept) | `#B4541A` | `#F0A060` (new) | Warnings | 5.0; dark 8.3 |
| `--focus` | `= --primary` | `= --primary` | 3 px ring, 2 px offset | 4.9 on surface; dark 8.1 on bg |
| `--scrim` (new) | `rgba(16,16,20,.56)` | `rgba(0,0,0,.64)` | Behind sheets and dialogs | Check composed result per screen |

Other scales (from the design-system review, now mandatory): type 12 / 13 / 14 / 15 / 16 / 17 / 20 / 24 / 28 / 34, plus hero numerals 48-64 at 800 weight with -0.04em tracking; weights 800 display, 700 titles, 600 labels, 500 body; spacing 4 / 8 / 12 / 16 / 20 / 24 / 32 / 48; radius 8 controls, 12 inputs, 16 small cards, 20 cards, 28 hero, pill chips; elevation two levels; layers raised 1, sticky 10, nav 50, sheet 60, toast 80, overlay 100, splash 200; motion 120 / 200 / 300 ms.

State colour rules: selected and active states always add a non-colour cue (filled icon, check, bold label, `aria-selected` / `aria-current`). Errors pair `--danger` text with an alert icon. Charts use labels, patterns or line styles, never hue alone.

Icon set (one SVG family, outline default, filled for selected): home, users (crew), plus, clubs (pin with people), user (you), chat, bell, bell-off (mute), search, more (three dots), close, back, check, camera, image, send, flag (report), block (circle-slash), trash, pencil, share, lock (crew only), globe (public), eye, eye-off, calendar, clock, map-pin, locate, filter, gear, info, alert, shield, help, timer, play, pause, stop, flame (streak), trophy, dumbbell, run, walk, bike, yoga, hike, drop (water), moon (sleep), scale (weight), bowl (food), couple, star, undo, refresh, download, wifi-off, link, user-plus, user-minus. Sizes 16 / 20 / 24 / 28 px.

## 3. Information architecture

### 3.1 Bottom tabs (lead decision, 5 items)

| Tab | Root screen | What lives there |
|---|---|---|
| **Home** | F2-01 | Stories, Today ring hero (opens F6-01 Today), "Coming up" strip (plans and Clubs), crew feed (wins and workouts). Header: wordmark, **Chats** icon (opens Crew > Chats, badge = unread), **Alerts** bell (F11-01, badge = new). |
| **Crew** | F7-01 / F8-01 | Segments **Friends** (requests, invites, birthdays, crew list, add friend) and **Chats** (DMs and groups, group invites, plans). |
| **+ Log** (centre) | F3-01 sheet | Food, Workout, Run or activity, Weight, Water, Sleep, Share a win. Not a tab: it opens a sheet over the current tab. |
| **Clubs** | F9-01 | Segments **Discover** (list or map) and **My Clubs** (going, hosting, requests, past). Host button in the header. |
| **You** | F12-01 | Profile header, **Progress** (charts, weight, history), **Goals** (plan and targets, birthday goal, challenges, starter), **Achievements**, couple card, Settings gear. |

Tab bar spec: 64 px plus the bottom safe area; labels always visible; inactive = outline icon and `--muted` label; active = filled icon, bold `--ink` label and a volt pill behind the icon (the shape change is the non-colour cue). The Log button is a 56 px volt circle with an ink plus and the label "Log"; in light theme it has a 2 px ink ring so its edge shows on white. Badges show 1-9 or "9+" and are part of the accessible name ("Crew, 3 new"). The tab bar hides in full-screen flows (chat, story, live run, host flow, onboarding, sheets that take the full height).

### 3.2 Where every function lives

| Area | Functions | Lives in |
|---|---|---|
| F1 | Welcome, sign up, log in, verify, reset, onboarding, install, re-consent | Signed-out stack, then the setup flow before the tabs |
| F2 | Feed, stories, reactions, comments, wins, shout-outs, nudges | Home; shout-out and nudge also on the friend profile (F7-04) |
| F3 | Food day, add food, custom dishes, water, sleep | + Log > Food / Water / Sleep; Today tiles (F6-01) |
| F4 | Workouts, routines, rest timer, timer, warm-up, history | + Log > Workout; history in You > Progress |
| F5 | Quick activity, GPS tracking, history, photo badge | + Log > Run or activity; history in You > Progress |
| F6 | Today, progress, weight, plan and targets, challenges, birthday goal, recap, starter | Home hero > Today; You > Progress and Goals |
| F7 | Friends, requests, invite links, add by @username, profiles, block, birthdays | Crew > Friends |
| F8 | DMs, groups, group invites, plans, "Coming up" | Crew > Chats; Home header Chats icon; Home "Coming up" strip |
| F9 | Discover, Club pages, join, host, manage, Club chat, My Clubs | Clubs tab |
| F10 | Couple link, couple page, sharing choices | You > couple card; friend menu "Link as partner" |
| F11 | Alerts inbox, notification settings, push primer | Home bell; You > Settings > Notifications |
| F12 | Profile, settings, privacy, account, data, take a break, delete | You (gear) |
| F13 | Report, my reports, blocked people, safety centre, owner dashboard | "More" menu on every item; You > Settings > Safety; owner dashboard in Settings (owner only) |
| F14 | Help, feedback, legal pages | You > Settings > Help and feedback |
| F15 | Shell, loading, offline, snackbar, confirm, errors, update, service busy | Everywhere |

### 3.3 Navigation rules
- Back (hardware, swipe or the header back icon) closes the top layer first (menu > dialog > sheet > full-screen flow), then returns to the tab root, then to Home; on Home, "Press back again to leave KinnFit" (kept). A live run or active workout never closes on back: "Your run is still going. Tap Finish to end it."
- Each tab remembers its segment and scroll position. Re-tapping the active tab scrolls to top.
- Deep links (same origin only, fixes SEC-13): `?go=chat:ID`, `post:OWNER:ID`, `club:ID`, `plan:CHAT:PLAN`, `invite:TOKEN`, `group:ID`, `report:ID`, `alerts`, `settings:SECTION`. A link to something gone opens F15-06 "no longer available" with a way back.
- Full-screen flows use a header with back on the left and at most two actions on the right.

## 4. Total screen count

| Area | Screens | IDs |
|---|---|---|
| F1 Auth and onboarding | 18 | F1-01..F1-18 |
| F2 Home feed and stories | 11 | F2-01..F2-11 |
| F3 Food logging | 9 | F3-01..F3-09 |
| F4 Gym workouts | 10 | F4-01..F4-10 |
| F5 Activities and runs | 9 | F5-01..F5-09 |
| F6 Progress and goals | 11 | F6-01..F6-11 |
| F7 Crew | 9 | F7-01..F7-09 |
| F8 Chats and plans | 12 | F8-01..F8-12 |
| F9 Clubs | 19 | F9-01..F9-19 |
| F10 Couples | 6 | F10-01..F10-06 |
| F11 Notifications | 4 | F11-01..F11-04 |
| F12 Profile and settings | 15 | F12-01..F12-15 |
| F13 Safety and moderation | 11 | F13-01..F13-11 |
| F14 Feedback and support | 4 | F14-01..F14-04 |
| F15 System states | 9 | F15-01..F15-09 |
| **Total** | **157** | 314 frames in light and dark, plus the state variants listed per row |

## 5. Global interaction patterns (used by every area)

| ID | Pattern | Rule |
|---|---|---|
| P1 | Bottom sheet | Grabber, title, close icon (44 px, "Close"), scrolling body, sticky action bar above the safe area. Focus moves into the sheet and is trapped; Esc and back close it; focus returns to the control that opened it. Drag-to-dismiss always has the close button as the alternative. |
| P2 | Confirm (F15-05) | Only for actions that can't be undone or that affect other people. Title names the action and object ("Cancel Sunday 5k?"); body states the consequence; buttons are verb + object ("Cancel Club" in danger style, "Keep Club" secondary). Initial focus on the safe button. Never "Are you sure? Yes/No". |
| P3 | Undo (F15-04) | Reversible actions (remove food, delete set, delete post, unfriend, leave plan, mute) apply at once and show "Removed dal tadka. Undo" for 8 s; the timer pauses while the snackbar has focus or is touched. A new action commits the previous one. Announced via `role="status"`. |
| P4 | Forms and errors | Visible labels (no placeholder-only labels), helper text, validation on blur, inline error under the field with an alert icon and `aria-describedby`; multi-field forms also get an error summary at the top that takes focus after a failed submit. Entered values are kept after any error. Paste and password managers always allowed. |
| P5 | Loading | Skeletons for content that takes over 300 ms; buttons show a spinner and "Saving..." and are disabled while busy; full-screen blockers only for sign-out and account deletion. |
| P6 | Offline (F15-03) | Banner "You're offline. Logs save on this phone and sync when you're back." Tracking (food, workouts, runs, water, sleep, weight) works offline. Messages queue with a clock icon ("Sends when you're back online") and a retry. Actions that need the server (friend requests, joins, hosting, reports, account changes) are disabled with the reason "Needs internet". |
| P7 | Empty state (F15-09) | Icon or illustration, one-line headline, one-line help, one primary action. Never blank. |
| P8 | Permission (location, notifications, camera) | In-context primer that says why and what happens next, then the system prompt, then: granted / denied (with a fallback that still works) / blocked (platform steps to re-enable). Never ask on first launch without context. |
| P9 | Blocked people | Removed from feed, stories, suggestions, Club lists, search results and alerts. In shared groups their messages collapse to "Message from someone you blocked" with "Show". Their profile link shows "You blocked this person" and "Unblock". |
| P10 | More menu and report | Every piece of someone else's content (post, story, comment, message, profile, Club, Club chat message, group) has a "More" icon button; its menu always includes Report and Block. Your own content's menu has Edit (where possible), Delete and Share. |
| P11 | Audience chip | Every composer shows who will see it: "Crew" (lock) or "Public" (globe, only when the account is public). Photos are always crew only, even on public accounts (no image moderation on Spark). |
| P12 | Limits | Friendly copy when a cap is reached: "You've sent 20 friend requests today. Try again tomorrow." Caps are also enforced in rules where Spark allows. |
| P13 | Celebration | Confetti once per event and never under reduced motion. Sharing is always offered, never automatic. |

---

## 6. Feature areas

Each area has: purpose; current lifecycle (v3.13.0); gaps and loopholes with evidence (`app.js:NNN`; `rules:NNN` means `src/firestore.rules`); the redesigned lifecycle; the screen table; a Mermaid flow; and short Spark notes for the architect (the data or rules support the UX needs, all possible on the free plan, each needing an ADR before build).

### F1 Auth and onboarding

**Purpose.** Get an adult from first launch to a verified, private, personalised account in about three minutes, with clear and specific consent.

**Current lifecycle.** Splash (9 s fallback) > three welcome slides > one sign-up form (first name, email, password, date of birth, one consent box) > "Check your inbox" (auto-detects verification every 4 s; resend; use a different email) > onboarding sheet "Let's set your targets" (prefilled) > Home. Username and friend code are generated silently, the 21-day starter challenge starts by itself, and an invite code from `?add=` sends a friend request at once. Log in and reset password are modes of the same screen; the push prompt and install banner come later.

**Gaps and loopholes.**
- F1-G1 The age gate tells minors what to enter and lets them retry: "KinnFit is for people aged 18 and over" sits next to the date field (app.js:656), and after the under-18 message the form stays editable, so changing the year passes (app.js:3907). Stores expect a neutral age screen.
- F1-G2 One bundled consent box covers Terms, Privacy, Guidelines and health-data storage (app.js:657; PR-04 open). DPDP consent must be specific per purpose.
- F1-G3 Errors are a single message above the button, not at the field (app.js:644, 3901-3915), in `--coral`, which fails AA in light (3.59:1).
- F1-G4 A suspended account (Firebase console "Disable") sees "Something went wrong (auth/user-disabled). Try again." because `authError` has no case for it (app.js:234-244).
- F1-G5 No re-consent when the terms change: `termsVersion` is written only when the account is created (app.js:6, 320, 3913) and never checked again.
- F1-G6 The @username is generated from the first name and never shown for confirmation (app.js:389-403); `changeUsername` exists but nothing calls it (app.js:405).
- F1-G7 Onboarding prefills sex "Male", age 21, 170 cm and 70 kg (app.js:334, 4086); accepting the defaults gives wrong targets, and the sex default is biased.
- F1-G8 Misleading claims: welcome slide 3 says friends "never [see] the numbers" (app.js:2839), yet rep records auto-post "15 reps at 40 kg" (app.js:4115) and the crew list shows weekly minutes (app.js:935). "Beta for the first 100 members" (app.js:666) is an unverified scarcity line.
- F1-G9 Signing up through an invite link sends a friend request straight away, flagged for auto-accept (app.js:341-343, 1621); see F7-G1.
- F1-G10 The starter challenge starts without asking and posts its completion to the feed (app.js:329, 2017).
- F1-G11 Resend verification has no cooldown or timer; repeated taps hit Firebase throttling with a generic message (app.js:4045).
- F1-G12 Legal links in the consent open new browser tabs and leave the app shell (app.js:657).
- F1-G13 Onboarding asks again for the first name and date of birth already given at sign-up (app.js:1324-1325; WCAG 2.2 "redundant entry").

**Redesigned lifecycle.**
- Entry points: first launch; signed-out launch; after "Log out"; a deep link while signed out (stored, resumed after login); an invite link `?go=invite:TOKEN` (stored, offered after setup).
- Steps:
  1. F1-01 Splash: at most 2 s when cached.
  2. F1-02 Welcome: three honest slides; "Create account" and "I already have an account" on every slide; swipe plus visible Next and Back buttons.
  3. Sign up in three short steps, values kept when going back: F1-03 email and password (show/hide, strength hint, paste allowed) > F1-04 first name and date of birth (no age hint) > F1-05 agreements (separate unticked boxes; "Read" opens F14-04 inside the app).
  4. Under 18: F1-06 neutral stop; sign-up locked on this device for 24 h; the rules refuse an under-18 date anyway; native shells also use Play Age Signals or Apple Declared Age Range where the law requires.
  5. F1-07 Verify: auto-detects; "Resend" with a 60 s countdown; "Change email" returns to F1-03 with the email kept.
  6. Setup (tab bar hidden, "Step 2 of 5", Back always available, resumable): F1-11 goal > F1-12 body and activity (no defaults; "Prefer not to say" uses an average formula; name and date of birth from sign-up are reused, never asked twice, F1-G13) > F1-13 choose @username > F1-14 privacy choices > F1-15 notifications primer > F1-16 targets reveal with an opt-in starter challenge (off by default).
  7. If an invite link was used: F7-03 "Asha invited you. Add Asha?" Nothing is sent until the person taps Add.
  8. Home F2-01 with the first-run empty state.
- Log in F1-08: success > last tab; unverified > F1-07; disabled > F1-10; terms out of date > F1-18.
- Reset F1-09: neutral "If an account exists..." message (no account enumeration); resend after 60 s.
- Success: verified adult account with a chosen @username, explicit privacy and sharing choices, targets set, nothing posted on the person's behalf.
- Cancel/back: every step goes back with values kept; nothing is written before F1-05 succeeds; closing setup resumes at the same step.
- Undo: every setup choice is editable later; each screen says where ("Change it in Settings > Privacy").
- Empty: n/a. Loading: buttons show "Creating account..." or "Checking..."; verify shows "Waiting for you to tap the link".
- Error: inline per field plus an error summary for multi-field failures; network errors keep the form ("No internet. Your details are still here.").
- Offline: sign up, log in and reset disabled with "Needs internet"; the welcome still works.
- Permission denied: notifications denied at F1-15 > continue; the copy changes to "You can turn notifications on later in Settings".
- Blocked user: an invite from someone who is blocked is dropped silently.
- Abuse: neutral age gate with a device lock; rules refuse under-18 dates and reserved names; App Check (owner step) and Firebase throttling on sign-up; suspended accounts get F1-10 with the grievance contact.
- End state: Home, private profile, explicit choices recorded with the terms version.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F1-01 | Splash | Brand moment while the shell loads (F15-G8) | Wordmark, pulse line, status text | none | default; reduced motion (static); slow after 3 s with "Try again" | "Getting your crew ready..." |
| F1-02 | Welcome | Honest value (F1-G8) | Colour block per slide, headline, body, illustration, dots, Back/Next | Create account; I already have an account | slides 1-3; reduced motion | "Track it in seconds" / "Move with your people: see when your crew trains, cheer them on, plan sessions together." / "Private by default: your food and weight stay yours. You choose what your crew sees." |
| F1-03 | Sign up: email and password | Credentials with inline errors (F1-G3) | Back, "Step 1 of 3", email, password with show/hide and strength hint, Continue, Log in link | Continue; Log in | default; inline errors; email already used; loading; offline | "Create your account" / helper "8 or more characters. A short phrase is easiest to remember." / "This email already has an account. Log in or reset your password." |
| F1-04 | Sign up: about you | Name and neutral age gate (F1-G1) | First name, date of birth (day, month, year fields with numeric keypad), helper | Continue; Back | default; missing; invalid date; implausible year | "What should we call you?" / helper "We use your date of birth to confirm you can join and to set your targets." |
| F1-05 | Sign up: agreements | Specific consent (F1-G2, F1-G12) | Three checkbox rows, each with "Read" (opens F14-04), Create account | Create account (enabled when both required boxes are ticked); Back | none ticked; required ticked; creating; error | "I agree to the Terms and Community guidelines, including zero tolerance for abuse, harassment, hate and sexual content." / "I agree that KinnFit stores my food, workout, weight, water and sleep logs to run the app. Only I see them unless I choose to share." / "Email me occasional product news (optional)." |
| F1-06 | Not eligible | Under-18 stop (F1-G1) | Shield icon, headline, body, legal links | Close | default; locked for 24 h | "KinnFit is for adults" / "Sorry, you can't create an account. If you think this is a mistake, contact us." |
| F1-07 | Verify your email | Verification with feedback (F1-G11) | Mail icon, email shown, waiting indicator, Resend with countdown, Change email, Open mail app (native shells) | Resend; Change email; Log out | waiting; resent; cooldown; verified (auto-continue); error; offline | "Check your inbox" / "Tap the link we sent to asha@example.com. Look in Spam or Promotions too." / "Resend in 0:42" |
| F1-08 | Log in | Return access (F1-G4) | Email, password with show/hide, Log in, Forgot password, Create account | Log in; Forgot password?; Create account | default; wrong credentials; too many tries; loading; offline | "Welcome back" / "Email or password is wrong. Try again or reset your password." |
| F1-09 | Reset password | Self-service reset | Email, Send link, sent state with countdown, Back to log in | Send reset link; Back to log in | default; sent; invalid email; offline | "If an account exists for that email, a reset link is on its way. Check Spam too." |
| F1-10 | Account unavailable | Clear suspended or half-deleted state (F1-G4, F12-G3) | Icon, headline, explanation, Grievance Officer contact, Log out | Contact us; Log out | suspended; deletion unfinished ("Finish deleting"); deleted | "This account is suspended" / "It broke our Community guidelines. If you think this is a mistake, email our Grievance Officer at [support email]. We reply within 24 hours and resolve complaints within 15 days." |
| F1-11 | Setup 1: goal | Goal choice | "Step 1 of 5", three option blocks (Lose fat, Stay where I am, Build muscle), Continue | Continue; Back | none selected; selected | "What's your goal?" / "You can change this any time in Goals." |
| F1-12 | Setup 2: body and activity | Accurate targets without defaults (F1-G7) | Sex for the formula (Female, Male, Prefer not to say), height (cm or ft/in), weight (kg), activity (4 options with examples), optional target weight | Continue; Back | empty; errors (height 120-230 cm, weight 30-300 kg); filled | "Used only to work out your calorie and protein targets. Only you can see these." |
| F1-13 | Setup 3: @username | A chosen, visible handle (F1-G6) | @ field with suggestion, live availability, rules helper, preview line | Continue; Back | checking; available; taken; reserved; invalid; offline | "Pick your @username" / "3-20 letters, numbers or _. You can change it later, once every 30 days." / "That name is reserved." |
| F1-14 | Setup 4: privacy | Explicit sharing choices (F1-G8, F2-G1) | Private account switch (on), "Share my workouts with my crew" (Ask each time, Always, Never), "Show my birthday" (off), "Show when I'm active" (on, crew only) | Continue; Back | default; public chosen (note appears) | "You decide what your crew sees" / "Food and weight numbers are always private." / public note "Anyone on KinnFit can see your posts and achievements." |
| F1-15 | Setup 5: notifications | Primer before the system prompt (P8) | Bell illustration, three benefit lines, Turn on, Not now | Turn on notifications; Not now | default; iPhone not installed (explains F1-17); denied; unsupported | "Stay in the loop" / "Messages, friend requests, plan changes and up to 2 gentle reminders a day. Nothing after 10 pm." |
| F1-16 | You're set | Targets and opt-in starter (F1-G10) | Dark hero with volt numbers (kcal range, protein), "How we worked this out" (F6-05), starter challenge switch (off), Go to Home | Go to Home; starter switch | default; invite pending (next is F7-03) | "Your daily target: 1,850-2,050 kcal and 110 g protein" / "Try a 21-day starter challenge? One small step a day. Nothing is posted unless you choose." |
| F1-17 | Add to home screen | Install help | Platform steps with SVG illustrations, Install now (Android), Done | Install now; Done | iPhone; Android; already installed (hidden) | "Add KinnFit to your home screen" / "It opens like an app and can send notifications." |
| F1-18 | Updated terms | Re-consent (F1-G5) | Three-line summary of changes, Read full terms, checkbox, Agree and continue, Log out | Agree and continue; Read full terms; Log out | default; saving; offline ("Needs internet") | "We've updated our Terms" / "Here's what changed:" |

```mermaid
flowchart TD
  A["Open app"] --> B{"Signed in?"}
  B -->|No| C["F1-02 Welcome"]
  C --> D["F1-03 Email and password"] --> E["F1-04 Name and date of birth"]
  E --> F{"18 or over?"}
  F -->|No| G["F1-06 Not eligible, 24 h lock"]
  F -->|Yes| H["F1-05 Agreements"] --> I["F1-07 Verify email"]
  C --> L["F1-08 Log in"]
  L --> V["F1-09 Reset password"] --> L
  L --> M{"Account state"}
  B -->|Yes| M
  M -->|Disabled| N["F1-10 Account unavailable"]
  M -->|Unverified| I
  M -->|OK| O{"Terms current?"}
  O -->|No| R["F1-18 Updated terms"] --> S["F2-01 Home"]
  O -->|Yes| S
  I --> P["F1-11 to F1-15 Setup"] --> Q["F1-16 You're set"]
  Q --> T{"Came from an invite link?"}
  T -->|Yes| U["F7-03 Add the inviter?"] --> S
  T -->|No| S
```

Spark notes: compare the stored `termsVersion` with the app constant at login (client). Catch `auth/user-disabled` and failed token refresh to show F1-10. Write `users/{uid}.deleting = true` before an account deletion starts so F1-10 can offer "Finish deleting". The age lock is a local timestamp.

### F2 Home feed and stories

**Purpose.** Show what your crew is doing and make cheering easy, without posting anything you didn't choose.

**Current lifecycle.** Home ("Kin") shows 24-hour stories of wins and a feed of achievements from the last 7 days. Workouts, PRs, rep records, activities and challenge levels are posted automatically when you log them (sharing is on by default) and appear under Notifications > Friends' activity. The story viewer auto-advances every 6 s; your own story offers Seen by, Comments, Share again and Delete (with a confirm). Feed items have an inline comment box, four emoji reactions and Report. The achievement composer opens the camera first, then a sheet with note, type and stats, and "Post to my crew's feed" pre-ticked. The share picture prints your name and friend code. Shout-outs and nudges start on a friend's profile; "Missing from the crew" suggests nudging friends who haven't moved for 5+ days.

**Gaps and loopholes.**
- F2-G1 Auto-posting by default: the first set of the day posts "did a gym session" (app.js:4111); PRs and rep records post with weights (app.js:4114-4115); activities, challenge levels and starter completion post too (app.js:1821-1822, 3114, 3394, 2017). `shareFeed` defaults to true (app.js:257) and nothing is reviewed before posting.
- F2-G2 Deleting an achievement has no confirm and no undo, and silently deletes its post and comments (app.js:4214-4217).
- F2-G3 Stories auto-advance every 6 s with no pause control (app.js:3647, 3708): fails WCAG 2.2.2 and ignores reduced motion.
- F2-G4 You can't mute a friend's posts or stories; the story menu offers only Report (app.js:3685).
- F2-G5 Photo posts from public accounts are readable by every signed-in member (rules:111, 115), and photos aren't moderated (TS-18 image check open).
- F2-G6 A failed reaction isn't rolled back; the emoji stays on screen (app.js:4266-4267).
- F2-G7 Split feed: Home shows only wins, workouts are buried in Notifications (app.js:3574, 3737), and the empty state still points to the retired "find people nearby" and to "the Club tab" (app.js:3577).
- F2-G8 Deleting a comment has no confirm or undo (app.js:4269 > 1890).
- F2-G9 The share picture prints your friend code and the link `?add=CODE` (app.js:2922, 2926); with the auto-accept loophole (F7-G1), anyone who sees the picture can become your friend.
- F2-G10 "Missing from the crew" broadcasts inactivity ("hasn't moved in 9 days") to every friend (app.js:3592-3596); the only opt-out is turning off nudges.
- F2-G11 Emoji as action icons: flag "Report", eyes "Seen by", speech bubble "Comments" (app.js:1861-1863); the story close button is a text "x".

**Redesigned lifecycle.**
- Entry points: Home tab; push ("Rohan reacted to your win"); deep link `post:OWNER:ID`; story rings; + Log > Share a win.
- Feed: one crew feed, newest first, with filter chips All / Wins / Workouts. Each item shows avatar, name, what happened, time, an audience icon, reactions (four emoji, as content), Comment and More. Weights, reps and pace appear only if the owner chose "Show numbers" for that post.
- Sharing: after a workout, run or PR, the summary screen (F4-06, F5-06) offers "Share with your crew" according to the person's setting (Ask each time / Always / Never). The first time, F2-11 explains and sets the default. Nothing is posted silently, ever.
- Stories: wins with a photo or a stat card, kept 24 h. Viewer: tap right or left, press and hold to pause, a visible Pause button, progress bars; under reduced motion stories don't auto-advance. A friend's story footer has a reply field (sends a DM), reactions and More (Mute Asha's stories, Report, Block). Your own story has Seen by, Comments, Share picture and Delete (Confirm, because comments go too).
- Composer F2-05: optional photo (Camera or Gallery; never opens by itself) with optional alt text, note, achievement type and stats, "Show numbers", the audience chip, and "Include my invite link" (off; creates an expiring token, F7-07). Photos are always crew only.
- Reactions: optimistic, rolled back on failure with "Couldn't react. Try again."
- Comments F2-07: full screen, 16 px text; delete your own with Undo; post owners can delete others' comments with Undo; Report on others.
- Shout-out F2-09 and nudge F2-10 from the friend profile; nudges only to friends who allow them, one per friend per day per account.
- "Missing from the crew" is removed.
- Success: the post reaches the chosen audience; counts update live.
- Cancel/back: closing a composer with content asks "Discard this post?" (Discard / Keep editing).
- Undo: delete post, delete comment, mute.
- Empty: no crew > "Your crew starts here" with Add friends and Share my @username; crew but nothing new > "Quiet day. Share a win or log a workout."
- Loading: skeleton cards and story circles.
- Error: feed card "Couldn't load your feed. Try again."; deleted post via deep link > F15-06.
- Offline: cached feed with "Offline. Showing what was here earlier."; reacting, commenting and posting disabled with "Needs internet".
- Permission denied: camera or photos blocked > "Photos are blocked for KinnFit. You can still post without one." with "How to allow".
- Blocked user: blocked people, and people who blocked you, vanish from feed and stories (P9).
- Abuse: Report on every item; word filter on comments (kept); comment rate limit; photos crew only; story replies become DMs so block and report apply.
- End state: the feed contains only explicit shares; nothing about inactivity is broadcast.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F2-01 | Home | Crew hub (F2-G7, F2-G10) | Header (wordmark, Chats, Alerts), stories row, Today hero (dark; volt rings Eat, Move, Protein, Water with numbers; opens F6-01), "Coming up" strip (F8-12), filter chips, feed items, at most one banner (install or notifications) | Open story; react; comment; More | default; first run (no crew); quiet day; loading; offline cached; feed error | "Your crew starts here" / "Add friends by @username or share yours." |
| F2-02 | Story viewer (friend) | Accessible stories (F2-G3, F2-G4) | Progress bars, header (avatar, name, time, Pause, Close icon), content, tap zones, footer (reply field, reactions, More) | Next/previous; Pause; react; reply; More | playing; paused; reduced motion (manual next); photo loading; removed while viewing; offline | "Reply to Asha" / "Muted Asha's stories. Undo" / "This story was removed." |
| F2-03 | Story viewer (yours) | Manage your story | Same chrome; footer Seen by, Comments, Share picture, Delete | Seen by; Comments; Share picture; Delete (Confirm) | default; no views yet; deleting | Confirm "Delete this story?" / "Its 3 comments will be deleted too." / "Delete story" / "Keep story" |
| F2-04 | Post actions | One menu for every post (F2-G4, F2-G11) | Others' post: Mute Asha, Report post, Block Asha. Own post: Edit (wins), Change audience (public accounts), Share picture, Delete | as listed | others; own; public-account variant | "Mute Asha" helper "You won't see her posts or stories. She isn't told." |
| F2-05 | Share a win | Explicit sharing, private by default (F2-G1, F2-G5, F2-G9) | Close, title, photo slot (Camera, Gallery, optional alt text), note (80), type chips (SVG), stats fields, "Show numbers" switch, audience chip, "Include my invite link" switch (off), Post | Post; Save without posting | empty; filled; with photo; photo blocked; errors; posting; failed (kept, Retry); offline (Save only) | "Who sees this: your crew" / "Photos are only shared with your crew." / "Saved to your achievements. Not posted." |
| F2-06 | Share picture | Export a picture to other apps | Preview, "Show my name" switch, "Add my invite link" switch (off), Share, Save image | Share; Save image | generating; ready; cancelled; error | "Your invite link works for 7 days." |
| F2-07 | Post and comments | Full-screen discussion (F2-G8) | Back, post card, comments (16 px) with More, composer with Send icon | Comment; delete own (Undo); Report | loading; empty; error; offline (composer off); post deleted; comment from blocked person collapsed | "No comments yet. Say something kind." / "Comment deleted. Undo" |
| F2-08 | Reactions and seen by | See who cheered | Two tabs: Reactions, Seen by (own posts only); rows with time | Close | loading; empty; list | "Seen by shows crew who scrolled past your post." |
| F2-09 | Shout-out | Cheer a friend | Recipient header, preset chips, custom text (100), Send | Send shout-out | default; sending; sent; recipient blocked (entry hidden); offline | "Shout-out sent to Asha." |
| F2-10 | Nudge | Gentle nudge with consent (F2-G10) | Recipient, three preset messages, note on limits, Send | Send nudge | default; already nudged today; offline | "Asha allows nudges. You can send one a day." / "You nudged Asha today. Try again tomorrow." |
| F2-11 | Sharing choice | First-time default (F2-G1) | Illustration, explanation, radio (Ask each time, recommended / Always share / Never share), "Show numbers by default" switch (off), Save | Save | default | "Share your workouts with your crew?" / "We never share food, weight, water or sleep. Change this any time in Settings > Sharing." |

```mermaid
flowchart TD
  A["Finish a workout, run or PR"] --> B{"Sharing setting"}
  B -->|Never| C["Saved privately"]
  B -->|Ask each time| D["Summary asks: share with your crew?"]
  B -->|Always| E["Posted to crew, numbers hidden unless chosen"]
  D -->|Share| E
  D -->|Not now| C
  F["+ Log, Share a win"] --> G["F2-05 Composer"]
  G -->|Post| E
  G -->|Save only| C
  E --> H["F2-01 Feed and stories"]
  H --> I["F2-02 Story viewer: pause, reply, react"]
  H --> J["F2-07 Comments"]
  H --> K["F2-04 More menu"]
  K --> L["Mute with Undo"]
  K --> M["F13-01 Report"]
  K --> N["Delete own post with Undo"]
```

Spark notes: posts get optional `showNumbers` and `audience` fields; photo posts keep the image in a crew-only child document (for example `events/{eid}/media/photo`, readable by the owner and friends) so public viewers get the card without the photo. Comment create already checks `at == request.time`; add a per-post client throttle.

### F3 Food logging

**Purpose.** Log Indian meals quickly and correctly for any day, and compare calories and protein with your targets.

**Current lifecycle.** Track > Food: a date bar (365 days back, 60 ahead; "Past day" and "Pre-plan" tags), a totals card (range bar, macros), "Same as yesterday, all meals", a month diet card, and four meal cards. "+ Add food" opens an inline search with favourite and recent chips; picking a dish opens a portion sheet (meal chips, quantity in half steps, favourite star) > Add with a 5 s Undo. "Add yourself" opens the custom dish form. Remove (x) with Undo. Water: + and - on the Home strip (today only). Sleep: a +/- stepper (today only; the first tap assumes 7 h).

**Gaps and loopholes.**
- F3-G1 Adding a dish from search writes to today, not the day on screen (app.js:4073), while quick chips use the viewed day (app.js:2705, 4228). Logging a past or planned day puts food on the wrong date.
- F3-G2 Removing an entry on a past or planned day silently does nothing (app.js:4075 looks in today's list).
- F3-G3 The search field has no visible label, only a placeholder (app.js:793).
- F3-G4 You can't change the portion of a logged item; only remove it and add it again.
- F3-G5 Water and sleep are today-only, and sleep's first tap guesses 7 h (app.js:4247-4248).
- F3-G6 Undo lasts 5 s and only the latest action can be undone; a second action silently drops the first Undo (app.js:2725).
- F3-G7 Deleting a custom dish hides it with no confirm or undo (app.js:4079).
- F3-G8 Remove buttons are a text "x" (app.js:787).

**Redesigned lifecycle.**
- Entry points: + Log > Food (Food day for today, meal preselected by time); Today > Food; Home ring; meal reminder push (opens Add food for that meal).
- Steps: F3-02 Food day (every action applies to the date shown, and every sheet title repeats it: "Lunch, Tue 26 Nov") > F3-03 Add food (labelled search, favourites, recent, Copy meals) > F3-04 portion (meal, quantity with steppers and 0.5 / 1 / 1.5 / 2 chips, live kcal and protein, favourite) > Add > back to the day with Undo. Tapping a logged item opens F3-04 in edit mode (change quantity or meal, delete).
- Custom dish F3-05 > saved to search and offered for the current meal; manage in F3-06 (delete with Undo; past logs keep the dish).
- Copy meals F3-07: pick the source day (yesterday by default) and which meals; preview totals; Copy > Undo.
- Water F3-08: glasses with -/+, glass size, daily goal, date (today or yesterday). Sleep F3-09: hours and minutes or bed and wake times, "Last night" by default, no guessed value.
- Success: the item appears under the right meal and date; totals update; Undo offered.
- Cancel/back: closing search or a sheet keeps the day; an unsaved custom dish asks "Discard this dish?".
- Undo: add, remove, edit and copy all get the 8 s Undo (P3).
- Empty: new day > each meal shows "Nothing yet", "Add food" and, when possible, "Same as yesterday"; no search match > "No match for 'khichdi bowl'. Add it yourself" with the name prefilled.
- Loading: search is local and instant; older days load with a skeleton.
- Error: a failed save stays on the phone ("Saved on this phone. It will sync.").
- Offline: works fully; the header shows the sync state.
- Permission denied, blocked user, abuse: n/a (private data only).
- End state: an accurate log per date, editable for 365 days back.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F3-01 | Log sheet | One place to log anything | Title, seven tiles with SVG icons and last-logged hint: Food, Workout, Run or activity, Weight, Water, Sleep, Share a win | Tile actions; Close | default; workout in progress ("Back to your workout"); run live ("Back to your run"); offline note | "What do you want to log?" |
| F3-02 | Food day | Day log for any date (F3-G1, F3-G2, F3-G8) | Header, date bar (previous, label and tag, next, calendar), totals card (range bar with text, macros), Copy meals, four meal cards (items with quantity, kcal, protein; tap to edit; Add food) | Add food; edit item; Copy meals; change date | today; past day; planned day (totals labelled "Planned"); empty day; over target (text, not colour only); loading; offline | "Nothing yet" / "220 kcal over your range" / "Lunch, Tue 26 Nov" |
| F3-03 | Add food | Labelled, fast search (F3-G3) | Back, "Adding to Lunch, Today" chip (tap to change), search with visible label, favourites, recent, results, "Add it yourself" | Pick a result; add a custom dish | default; typing; results; no match; first time (tip about favourites) | Label "Search dishes" / helper "Try roti, dal, idli or poha" |
| F3-04 | Portion and meal | Add or edit an item (F3-G4) | Dish name, serving, meal chips, quantity stepper and chips, live kcal/protein/carbs/fat, favourite toggle (icon and text), Add or Save, Delete (edit mode) | Add to Lunch; Save; Delete (Undo) | add; edit; favourites full | "Add to Lunch: 2 rotis, 240 kcal" / "You can keep 16 favourites. Remove one first." |
| F3-05 | Custom dish | Create or edit your own dish | Name, serving, kcal (required), protein, carbs, fat (optional), Save; Delete in edit mode | Save dish; Delete (Undo) | new; edit; errors (name required, kcal 1-4,999) | "Only you can see your dishes." |
| F3-06 | My dishes | Manage custom dishes (F3-G7) | Search, list (name, serving, kcal), Edit, Delete, Add dish | Edit; Delete (Undo); Add dish | empty; list | "No dishes yet. Add one from search." / "Removed Mom's poha from search. Past logs keep it. Undo" |
| F3-07 | Copy meals | Repeat a day quickly | Source day (yesterday by default), meal checkboxes with item counts and kcal, target day, Copy | Copy; Cancel | default; nothing to copy | "Nothing logged on Mon 25 Nov." / "Copied 6 items to today. Undo" |
| F3-08 | Water | Water per day (F3-G5) | Date (today or yesterday), glass counter with -/+ (44 px), glass size, goal | -/+; change goal | default; goal reached (check and text); maximum 20 | "6 of 8 glasses" |
| F3-09 | Sleep | Last night's sleep (F3-G5) | Date ("Last night"), hours and minutes steppers or bed/wake time toggle, optional quality chips, Save | Save; Clear | empty (no guess); filled; error (0-14 h) | "How long did you sleep last night?" |

```mermaid
flowchart TD
  A["+ Log, Food"] --> B["F3-02 Food day, date shown"]
  B --> C["F3-03 Add food"]
  C -->|Pick a dish| D["F3-04 Portion"]
  C -->|No match| E["F3-05 Custom dish"] --> D
  D -->|Add| F["Saved to the shown date"] --> G["Undo snackbar, 8 s"]
  B -->|Tap an item| H["F3-04 Edit"] --> G
  B --> I["F3-07 Copy meals"] --> G
  F --> J{"Online?"}
  J -->|No| K["Kept on phone, syncs later"]
  J -->|Yes| L["Synced"]
```

Spark notes: no rules change; the fix is client logic (every write uses the shown date). Optional later: validate `days` fields in the rules (SEC-02 rules part).

### F4 Gym workouts

**Purpose.** Start a workout in one tap, log sets fast with smart suggestions, and finish with a clear summary.

**Current lifecycle.** Track > Gym: a "Today" banner, a Workouts card (Repeat last, routine chips, rest-timer switch and length), and the pinned exercise list. Each exercise expands with weight and reps steppers prefilled from last time and "Log set"; PRs trigger confetti and an automatic post; a rest pill offers -15 / +15 / Skip. "Finish workout" shows a toast. Routines: create (name > muscle groups > exercises), edit, delete. Add-exercise library with groups and custom exercises. Timer and warm-up sheets. "Download report (PDF)".

**Gaps and loopholes.**
- F4-G1 Deleting a routine has no confirm and no undo (app.js:4244).
- F4-G2 Routines are silently capped at 12; saving a 13th drops the oldest (app.js:4149).
- F4-G3 Finishing is just a toast: no summary, duration, volume, PR recap or share choice (app.js:4239); sessions have no start or end time.
- F4-G4 Sets can only be logged for today (app.js:4109); a forgotten workout can't be added later.
- F4-G5 The workout in progress lives only in this browser's storage and only for today (app.js:414, 2746); it is lost at midnight or on another phone.
- F4-G6 The first set and every PR are posted automatically (see F2-G1).
- F4-G7 The rest timer only vibrates; no sound, and nothing tells you when it ends while the app is in the background (app.js:2756-2761).
- F4-G8 Removing an exercise from your list has no undo (app.js:4066).

**Redesigned lifecycle.**
- Entry points: + Log > Workout; Home ring "Move"; routine reminder push; "Workout in progress, 24 min" banner on Home and in the Log sheet.
- Steps: F4-01 Workout home (Start empty workout, routines, Repeat last, Log a past workout) > F4-02 Active workout (dark hero with elapsed time, sets and volume; exercise cards; the inline logger has steppers, "Same as last time", Log set; set rows can be edited or deleted with Undo; the rest timer starts automatically as a pill, expandable to F4-05; Add exercise F4-04) > Finish > F4-06 Summary (duration, exercises, sets, volume, PRs, notes, Save as routine, share choice per setting) > Done.
- Past workout: F4-08 > "Log a past workout" > pick date and start time > F4-02 in past mode (no timers) > Save.
- Routines F4-07: list, create, edit, reorder with Move up / Move down buttons (drag optional), delete with Undo; a clear limit of 30 with a message.
- The active workout is saved to the account, so it survives midnight, reloads and a second phone.
- Success: session saved with start and end time and PRs; optional share from the summary.
- Cancel/back: back keeps the workout running (banner); "Discard workout" in the More menu (Confirm "Discard this workout? 8 sets will be deleted." / "Discard workout" / "Keep workout"); Finish with 0 sets asks "End without saving?".
- Undo: set delete, exercise removal, routine delete.
- Empty: no routines > "Save your routine, like Push day, and start it in one tap."; empty exercise list > library call to action; empty history > "Your workouts will show here."
- Loading: local, instant; older history months load with a skeleton.
- Error: weighted set with 0 kg > inline "Add the weight you lifted"; failed sync > "Saved on this phone".
- Offline: works fully.
- Permission denied: native rest-timer notifications denied > "We'll vibrate instead while KinnFit is open."
- Blocked user, abuse: n/a; sharing follows the audience rules.
- End state: the session is in history with optional post; routines kept.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F4-01 | Workout home | Start fast (F4-G4) | Resume banner, "Start empty workout", Repeat last chip, routines grid (name, exercise count, last done), "Log a past workout", links to History, Timer, Warm-up | Start; start a routine; Repeat last; Log a past workout | default; no routines; workout in progress; offline | "Start empty workout" / "Repeat Mon: 5 exercises" |
| F4-02 | Active workout | Fast logging that survives (F4-G3, F4-G5) | Dark hero (elapsed, sets, volume, Finish), exercise cards (name, target, last time), expanded logger (weight stepper, reps stepper, "Same as last time", Log set), set list with edit and delete, Add exercise, More (Reorder, Discard) | Log set; Finish; Add exercise | first set; in progress; PR moment ("New best" badge); rest running; weight missing; past mode (date shown, no timer); reduced motion (no confetti) | "New best on bench press: 62.5 kg x 8" / "Add the weight you lifted." |
| F4-03 | Exercise detail | Know what to lift next (F4-G8) | Name, muscle map, best set, estimated 1RM line chart (stat card under 4 points), recent sessions, notes, Remove from my list | Add to workout; Remove (Undo) | no history; history | "Next time: try 62.5 kg x 9" |
| F4-04 | Add exercise | Library and custom | Labelled search, muscle-group chips, list with equipment, Create custom exercise (name, group, type) | Add; Create | default; no results ("Create 'Landmine press'"); custom form errors | |
| F4-05 | Rest timer | Control rest (F4-G7) | Countdown ring (volt on hero) with digits, -15 / +15, Skip, default length, sound and vibration switches | Skip; adjust | running; done; background (native local notification); reduced motion (digits only) | "Rest done. Next set." |
| F4-06 | Workout summary | Finish with a recap (F4-G3, F4-G6) | Dark hero (duration, sets, volume), PR list, exercises, notes, Save as routine, share block (Share with crew, Show numbers, audience chip), Done | Done; Save as routine; Share | default; with PRs; ended with no sets; posting; post failed; offline (share disabled) | "Workout done: 48 min, 16 sets, 6,240 kg" |
| F4-07 | Routines | Manage routines (F4-G1, F4-G2) | List with Move up/down buttons, Edit, Delete; editor: name, exercises with target sets and reps, Add exercise, Save | Create; Edit; Delete (Undo) | empty; list; limit reached; errors (name, at least one exercise) | "You can keep 30 routines. Delete one to add another." / "Deleted Push day. Undo" |
| F4-08 | Workout history | Browse and add past workouts (F4-G4) | Month calendar with dots, session list (date, duration, sets), "Log a past workout" | Open session; Log a past workout | empty; loading older months; list | |
| F4-09 | Timer | Stopwatch, countdown, intervals | Mode selector (radio group), large digits, Start / Pause / Reset, interval setup | Start; Pause; Reset | idle; running; paused; done; background warning (web) | "Keep KinnFit open to hear the timer." |
| F4-10 | Warm-up and cool-down | Guided routine | Muscle-group selector, steps with durations, Start (uses the timer), Mark done | Start; Mark done | default; reduced motion (no animated figures) | |

```mermaid
flowchart TD
  A["+ Log, Workout"] --> B["F4-01 Workout home"]
  B -->|Start or routine| C["F4-02 Active workout"]
  B -->|Log a past workout| D["Pick date and time"] --> C
  C --> E["Log set"] --> F["F4-05 Rest timer"] --> C
  C -->|Back| G["Keeps running, banner on Home"]
  C -->|Finish| H{"Any sets?"}
  H -->|No| I["Confirm: end without saving"]
  H -->|Yes| J["F4-06 Summary"]
  J --> K{"Sharing setting"}
  K -->|Share| L["Crew feed post"]
  K -->|Private| M["History only"]
  J --> N["Save as routine, F4-07"]
```

Spark notes: store the active workout on `users/{uid}.activeWorkout` (start time, exercise ids); add `start`, `end` and `date` to sessions so past workouts sit on their own day. No rules change beyond the owner-only rules already in place.

### F5 Activities and runs

**Purpose.** Track a run, walk, ride or skipping session with GPS or a timer, or quickly log any activity, while keeping routes private.

**Current lifecycle.** Today > "Track me" opens a full screen: choose run, walk, cycle or skip > map "Finding you..." > Start > live (distance, time, km/h, Pause, Finish) > Finish (under 60 m: "Too short to save" and reset) > Saved (stats card, "Add to a photo", Done, Delete this activity) > photo badge editor (drag and pinch; Save photo or Post to story). History list and detail map. Quick log sheet: 8 kinds and a minutes stepper (today only). Run challenges ladder.

**Gaps and loopholes.**
- F5-G1 Finish ends the run at once, with no confirm (app.js:4158, 3094).
- F5-G2 Runs under 60 m (or skipping under 15 s) are thrown away with no choice (app.js:3096-3097).
- F5-G3 Deleting an activity has no confirm or undo (app.js:4160, 3199-3203).
- F5-G4 Location denied shows a toast only, with no recovery steps and no timer-only fallback (app.js:3063-3065).
- F5-G5 No screen wake lock and no background warning; browsers pause GPS when the screen locks (no `wakeLock` anywhere in app.js).
- F5-G6 Routes are stored untrimmed (TS-14) and a linked partner can read them through the day logs (rules:59), which can reveal a home address.
- F5-G7 The photo badge can only be placed by dragging and pinching (app.js:3227); WCAG 2.5.7 needs a single-pointer alternative.
- F5-G8 Quick activity is today-only, with no start time or intensity (app.js:4092).

**Redesigned lifecycle.**
- Entry points: + Log > Run or activity > "Track with GPS" or "Log an activity"; Today; Home ring; challenge "Next level" link.
- GPS steps: F5-02 choose and get ready (GPS accuracy chip; "Start and end of your route are hidden" note linking to F12-06; "Keep screen on" switch, on by default, using the Wake Lock API) > if location isn't allowed: F5-03 primer > system prompt > denied: F5-03 blocked state with steps and "Track time only" > Start (3-2-1 countdown, skippable; none under reduced motion) > F5-04 live (big distance, time, pace or speed, map toggle, Lock to prevent pocket taps, Pause / Resume, Finish) > F5-05 finish sheet ("Finish run?" Finish / Keep going; under 60 m: "Too short to map. Save 4 min as a timed walk?") > F5-06 saved (stats, route map with the ends trimmed, share choice, Add to a photo, Delete with Undo).
- Quick log F5-01: kind chips (SVG), duration stepper with 15 / 30 / 45 / 60 chips, date and start time (default: now minus duration), intensity (easy, moderate, hard), kcal estimate, Add > Undo.
- Photo badge F5-09: drag and pinch, plus buttons (move up, down, left, right; smaller; bigger; corner presets); Save photo (local) or Post to story (crew only, with a confirm line).
- Success: activity saved with a private, trimmed route; optional share.
- Cancel/back: during a live run, back shows "Your run is still going. Tap Finish to end it." and keeps tracking.
- Undo: delete activity (8 s).
- Empty: history > "Your tracked activities show here. Start one now."
- Loading: map tiles skeleton; "Finding GPS... plus or minus 35 m".
- Error: GPS lost > banner "GPS signal lost. Still timing."; map failed > stats only.
- Offline: tracking works; "Map unavailable offline. Your route is still recorded."
- Permission denied: F5-03 with "Track time only" fallback.
- Blocked user: n/a. Abuse: routes never shown publicly; shared route images use the trimmed route; partners never see routes (F10).
- End state: saved activity in history; route private and trimmed.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F5-01 | Quick activity | Log any activity at any time (F5-G8) | Kind chips, duration stepper and chips, date and start time, intensity, kcal estimate, Add | Add activity | default; errors (5-600 min, not in the future); added (Undo) | "Walk, 30 min, today 7:10 am, about 120 kcal" |
| F5-02 | Track: ready | Safe start (F5-G5) | Header (Back, Challenges, History), kind tiles, map preview with accuracy chip, Keep screen on switch, route privacy note, Start | Start; change kind | finding GPS; ready; weak GPS; skipping (no map, timer only) | "Start and end of your route are hidden. Change this in Privacy." / "Weak GPS. Wait a moment or start anyway." |
| F5-03 | Location permission | Primer and recovery (F5-G4) | Map-pin illustration, why, Allow, "Track time only"; blocked: platform steps, Open settings (native), Track time only | Allow location; Track time only | primer; denied; blocked; unsupported | "KinnFit uses your location only while you track, to draw your route. It's never shared live." |
| F5-04 | Live tracking | Reliable live view (F5-G1, F5-G5) | Dark full screen: distance (64 px volt), time, pace or speed, GPS chip, map toggle, Lock, Pause, Finish | Pause/Resume; Finish; Lock | live; paused; GPS lost banner; locked ("Hold to unlock" button); background warning (web); reduced motion | "Keep KinnFit open and the screen on for an accurate route." |
| F5-05 | Finish sheet | Confirm and handle short runs (F5-G1, F5-G2) | Summary line, Finish, Keep going; short variant: Save as timed activity, Discard | Finish; Keep going; Save as timed; Discard | normal; too short; skipping too short | "Finish your run? 5.2 km in 31:08" / "Too short to map (40 m). Save 3 min as a timed walk?" |
| F5-06 | Activity saved | Summary and choices (F5-G3, F5-G6) | "Run saved", stats card, trimmed route map, splits (over 1 km), share block per setting, Add to a photo, Done, Delete | Done; Share; Add to a photo; Delete (Undo) | default; challenge level cleared (F6-08); posting; post failed | "Run deleted. Undo" |
| F5-07 | Activity history | Browse | Kind filter chips, month groups, rows (icon, distance or time, pace, date) | Open; filter | empty; loading; list | |
| F5-08 | Activity detail | Review one activity | Map, stats, splits, notes, More (Add to a photo, Delete) | Add to a photo; Delete (Undo) | default; map unavailable | |
| F5-09 | Photo badge | Accessible watermark (F5-G7) | Photo with badge, drag and pinch, buttons (arrows, Smaller, Bigger, corners), badge style chips, Save photo, Post to story | Save photo; Post to story | default; image too large; posting; posted | "Post to your 24-hour story? Only your crew will see it." |

```mermaid
flowchart TD
  A["+ Log, Run or activity"] --> B{"GPS or quick log"}
  B -->|Quick log| C["F5-01 Quick activity"] --> D["Saved with Undo"]
  B -->|GPS| E{"Location allowed?"}
  E -->|Not yet| F["F5-03 Primer"] --> G{"System prompt"}
  G -->|Allow| H["F5-02 Ready"]
  G -->|Deny| I["Blocked help or Track time only"] --> H
  E -->|Yes| H
  H --> J["F5-04 Live"]
  J -->|Finish| K["F5-05 Finish sheet"]
  K -->|Keep going| J
  K -->|Too short| L["Save as timed or discard"]
  K -->|Finish| M["F5-06 Saved, route ends trimmed"]
  L --> M
  M --> N["Share by setting, photo badge F5-09, delete with Undo"]
```

Spark notes: trim the stored route by the chosen privacy distance (default 200 m) before saving; keep the untrimmed path nowhere. Partners stop reading day logs directly (see F10), so routes are never shared.

### F6 Progress and goals

**Purpose.** Show progress honestly over time and keep targets safe and easy to understand.

**Current lifecycle.** Track > Today: weekly movement percentage, today's activities, starter challenge, daily card, food summary, protein tip, next lift and weight average. Track > Progress: birthday goal card, a progress card (Activity, Gym or Food over 14 or 30 days), a 28-day weight chart with a "Today (kg)" form, achievements, an activity calendar and the weekly recap. Plan and targets live inside the Settings sheet; Challenges open from Track me; the birthday goal has its own sheet.

**Gaps and loopholes.**
- F6-G1 Weight can be logged only for today; past weigh-ins can't be added, edited or deleted (app.js:1138, 3896).
- F6-G2 The weight field's placeholder shows your current weight, so it looks filled in (app.js:1138).
- F6-G3 Charts show 14 or 30 days and weight 28 days only (app.js:1102-1126, 1133); there's no 90-day or yearly view.
- F6-G4 Challenge level-ups post to your wall automatically (app.js:3114, 3394).
- F6-G5 The crew leaderboard shows everyone's weekly minutes with no opt-out (app.js:3397-3410).
- F6-G6 Plan and targets are hidden inside the Settings sheet (app.js:1047).
- F6-G7 Starter tasks include engagement chores ("Check notifications on 3 days", "Check Clubs near you", app.js:1981-1982), and completion auto-posts (app.js:2017).
- F6-G8 The same daily summary appears in three places (Home strip, Today, Food) in different formats.

**Redesigned lifecycle.**
- Entry points: Home Today ring > F6-01; You > Progress and Goals; + Log > Weight > F6-04; push "Your weekly recap is ready".
- Today F6-01: day navigation, rings with numbers, sections Food (F3-02), Move (workouts and activities), Water, Sleep, Weight, and one tip card with "Not helpful".
- Progress F6-02: range 7 days / 30 days / 90 days / 1 year; charts for activity minutes (bars), gym volume (line) and calories against the target band (line plus band), plus a streak calendar. Every chart has a one-sentence summary and "Show as table"; under 4 points it shows stat cards instead (skill chart guidance).
- Weight F6-03: chart with daily dots and the 7-day average line, range chips, goal line, list of weigh-ins with Edit and Delete (Undo), Add weigh-in > F6-04 (date, kg, optional note; replacing a day asks first).
- Plan and targets F6-05 under You > Goals; Edit body and goal F6-06 with a live preview of the new target.
- Challenges F6-07 with "Show me on the crew leaderboard" (default follows the person's workout-sharing choice: off if they chose "Never").
- Level-up F6-08: celebration with "Share with crew" and "Not now"; nothing is posted automatically.
- Birthday goal F6-09, weekly recap F6-10 (with kind copy for quiet weeks), starter challenge F6-11 (opt-in, healthy tasks only, stop any time).
- Success: progress visible over any range; targets explained.
- Cancel/back: unsaved edits ask "Discard changes?".
- Undo: delete weigh-in, delete birthday goal, stop starter challenge.
- Empty: "Log a few days to see trends"; weight "Log on a few days to see a trend".
- Loading: chart skeletons. Error: "Couldn't load older logs. Try again." Offline: cached data with the sync indicator.
- Permission denied: n/a. Blocked user: blocked people are left out of leaderboards. Abuse: leaderboard opt-out; no shaming copy.
- End state: an honest picture of progress; every goal editable.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F6-01 | Today | One daily dashboard (F6-G8) | Date bar, dark hero with four rings and numbers, sections Food, Move, Water, Sleep, Weight (each with a quick action), tip card | Log per section; change day | today; past day; nothing logged; loading; offline | "1,240 of 1,850-2,050 kcal" / "Start with breakfast or a walk." |
| F6-02 | Progress | Trends over time (F6-G3) | Range selector, chart switcher (Activity, Gym, Calories), chart with summary sentence, "Show as table", streak calendar with month navigation, stat tiles | Change range; open table | default; fewer than 4 points (stat cards); empty; loading | "Active 9 of 14 days, 412 minutes in total" |
| F6-03 | Weight | History and edits (F6-G1, F6-G2) | Chart (dots, 7-day average line, goal line), range chips, weigh-in list with Edit and Delete, Add weigh-in | Add; Edit; Delete (Undo) | empty; one point; list | "Weigh-in on 24 Nov deleted. Undo" |
| F6-04 | Weigh-in | Log for any date | Date (today by default), kg field (16 px, decimal keypad, empty), optional note, Save | Save | empty; error; replacing a day | "Enter your weight in kg between 30 and 300, for example 72.4." / "Replace 72.8 kg on 24 Nov?" |
| F6-05 | Plan and targets | Understandable, safe targets (F6-G6) | Target range hero, protein, pace chips, goal date, "How this is calculated" (expandable), safety notes, Edit body and goal | Change pace; Edit | lose; keep; gain; under-weight protection; safe-minimum block | "These are estimates, not medical advice." |
| F6-06 | Edit body and goal | Update inputs | Goal, sex for the formula, height, weight, activity, target weight, date of birth (with note), live preview, Save | Save | errors; preview of the new target | "New target: 1,900-2,100 kcal" |
| F6-07 | Challenges | Ladders and leaderboard (F6-G5) | Levels-cleared hero, crew leaderboard (rank, name, minutes) with "Show me here" switch, ladders (expandable, next level) | Toggle visibility; open a ladder | default; no friends; hidden from leaderboard | "Only your crew sees this leaderboard." |
| F6-08 | Level-up | Celebrate without auto-posting (F6-G4) | Volt hero "Level 12 cleared", stats, Share with crew, Not now | Share; Not now | default; reduced motion (no confetti) | "Level 12 cleared: 5 km under 30 minutes" |
| F6-09 | Birthday goal | A goal for your birthday | Type chips, target, progress bar with text, days left, Edit, Delete | Set goal; Edit; Delete (Undo) | none; in progress; reached; missed; no date of birth | "Set a new one" / "Add your date of birth in Edit profile to use this." |
| F6-10 | Weekly recap | Monday summary | Days moved, minutes, workouts, average kcal, best moment, Share picture, "Turn off recaps" | Share; Close | default; quiet week | "A lighter week. Rest counts too." |
| F6-11 | Starter challenge | Opt-in habit builder (F6-G7) | Day x of 21, progress, tasks grouped Track / Crew / Explore (healthy tasks only), Stop challenge | Do a task; Stop (Undo) | not started (opt-in card); in progress; complete (share offer); ended | "Nothing is posted unless you choose." |

```mermaid
flowchart TD
  A["Home Today ring"] --> B["F6-01 Today"]
  B --> C["Log food, move, water, sleep or weight"]
  D["You tab"] --> E["F6-02 Progress"]
  E --> F["F6-03 Weight"] --> G["F6-04 Weigh-in for any date"] --> F
  F -->|Delete| H["Undo snackbar"]
  D --> I["F6-05 Plan and targets"] --> J["F6-06 Edit body and goal"]
  D --> K["F6-07 Challenges"]
  L["Activity clears a level"] --> M["F6-08 Celebration"]
  M -->|Share| N["Crew feed"]
  M -->|Not now| O["Kept private"]
  D --> P["F6-09 Birthday goal"]
  D --> Q["F6-11 Starter challenge, opt-in"]
```

Spark notes: weigh-ins already live in `days/{date}.weight`; editing a past day is an owner write. Leaderboard opt-out needs a `leaderboard` flag on the crew card (see F7 notes on splitting the public card).

### F7 Crew (friends)

**Purpose.** Build a trusted crew: find people by exact @username or invite link, and stay in control of who becomes a friend.

**Current lifecycle.** Club > Crew: "Add a friend" @username field (exact match > request), friend requests (Accept / Decline with "Not sure it's them? Check their username first"), "Missing from the crew", crew search, crew list (status, streak, minutes, favourite star), pending sent requests (Cancel) and the area card. The friend sheet shows streak and minutes, Message, Shout-out, nudges and a menu (favourite, partner, remove with confirm, report, block with confirm). Old invite links `?add=CODE` auto-connect. Birthdays sheet.

**Gaps and loopholes.**
- F7-G1 Forced friendship: a request carrying `inv: true` is auto-accepted by the receiver's app (app.js:453-457). The sender sets that flag (app.js:1621) and the rules accept it from anyone (rules:199). Anyone who knows your @username can look up your account (rules:177) and become your friend without your consent, then read your posts, message you, nudge you and add you to groups.
- F7-G2 Decline deletes the request silently, and the same person can send it again straight away, forever (app.js:4365; rules:193-201).
- F7-G3 No profile preview before accepting; only a name and "Check their username first" (app.js:945).
- F7-G4 "Private" accounts still expose name, photo, streak, weekly minutes, last-active time and birthday to any signed-in member who knows the username: the public card is readable by anyone verified (rules:93) and carries those fields (app.js:288-292).
- F7-G5 Removing a friend has no undo, and the block dialog doesn't offer to report (app.js:1371-1372).
- F7-G6 Blocking ends the friendship but leaves the person in shared groups and Clubs (app.js:4372; TS-06 note).
- F7-G7 There's no way to change your @username (app.js:405 is never called).
- F7-G8 "Your area" lists only Bengaluru neighbourhoods (app.js:2055).
- F7-G9 The nudge limit is per device, not per account (app.js:4375).
- F7-G10 The friend menu button is a text "..." glyph and the favourite star colour is hard-coded (app.js:1361, 935).

**Redesigned lifecycle.**
- Entry points: Crew > Friends; Add friend button; Home empty state; invite link; notification "Asha sent you a friend request"; any avatar (feed, Club, chat) opens the friend profile or, for non-friends, the preview.
- Find: F7-02 exact @username search > F7-03 preview card (avatar, first name, @username, member since, mutual friends count) > "Send request" > sent state. Also "Share my @username" (system share) and "Create invite link" (F7-07).
- Invite links F7-07: you create a link that expires (24 h or 7 days), works once or up to 5 times, and optionally "Accept automatically" (off by default); you can revoke it. The person who opens it sees F7-03 "Asha invited you" > "Add Asha" > friends at once only if Asha chose auto-accept, otherwise a normal request.
- Requests F7-06: Received (Preview, Accept, Decline, More: Block, Report) and Sent (Cancel). Decline is silent; the request disappears for the sender, and the server refuses a new request from them for 30 days ("You can't send a request to this person right now.").
- Privacy (F12-06): "Who can send me requests": Anyone with my @username (default) / Only people with my invite link.
- Friend profile F7-04: avatar, name, @username, couple badge; stats only if the friend shares them; Message, Shout-out, Nudge (if allowed); shared wins; More F7-05 (Favourite, Link as partner or Open couple page, Mute activity, Remove friend with Undo, Report, Block).
- Block F7-08: explains the effects; "Also report Asha" (checkbox, opens F13-02 after) and "Remove Asha from groups I admin" (checkbox, on); Block. Blocking also takes you out of Clubs hosted by that person, and their messages collapse in shared groups (P9).
- Birthdays F7-09: today and the next 14 days, Wish (sends a DM).
- Success: friendships form only with consent from both sides (an accepted request, or an auto-accept link the inviter made on purpose).
- Cancel/back: preview back; cancel a sent request (Undo).
- Undo: remove friend is applied after the 8 s Undo window (the UI hides the friend at once and commits later).
- Empty: no friends > "Your crew starts here" with Add friend, Share my @username and Invite link; no requests > section hidden; search with no match > "No one in your crew matches 'ro'."
- Loading: skeleton rows. Error: "No one has @asha_runs. Check the spelling."; network errors keep the input.
- Offline: cached list; adding and accepting disabled ("Needs internet").
- Permission denied: n/a (no contact-book upload, on purpose).
- Blocked user: blocked people can't find you by username (search says "No one has..."), can't send requests, and vanish everywhere (P9).
- Abuse: 20 requests per day; 30-day cool-off after a decline; reserved names; Report from the preview; invite links expire; auto-accept only through links you made.
- End state: a crew of mutually agreed friends; private profile details visible to the crew only.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F7-01 | Crew > Friends | Crew home (F2-G10, F7-G3) | Header "Crew" with Add friend icon, segmented Friends / Chats, requests strip (count, avatars, See all), birthdays strip, labelled search, favourites, crew list (avatar, name, status and minutes only if shared) | Add friend; open a person; see requests | default; empty crew; requests waiting; loading; offline; no search match | "Your crew" / "No crew yet. Add friends by @username or invite link." |
| F7-02 | Add friend | Find by exact username (F7-G1) | @ search field, result card (F7-03 inline), Share my @username, Create invite link | Search; Send request; Share; Create link | idle; searching; found; not found; yourself; already friends; request pending; blocked either way (shown as not found); daily limit; offline | "Ask your friend for their @username." / "You've sent 20 requests today. Try again tomorrow." |
| F7-03 | Person preview | Know who before adding (F7-G3, F7-G4) | Avatar (photo only if public or a friend, otherwise emoji or initial), first name, @username, member since, mutual friends, "Asha invited you" line when relevant, actions, More (Report, Block) | Send request / Accept / Add; More | not a friend; request received; request sent (Cancel); invite (auto or request); limited profile | "You'll see Asha's posts once you're friends." |
| F7-04 | Friend profile | Friend hub (F7-G10) | Avatar, name, @username, badges, stats if shared (streak, active minutes), Message (primary), Shout-out, Nudge, shared wins, More icon | Message; Shout-out; Nudge; More | default; stats hidden; taking a break; loading | "Asha keeps her activity private." / "Asha is taking a break." |
| F7-05 | Friend menu | All friend actions (F7-G5) | Favourite, Link as partner (F10-02) or Open couple page, Mute activity, Remove friend, Report, Block | as listed | partner request pending (Cancel request); partnered | "Removed Asha from your crew. Undo" |
| F7-06 | Requests | Manage requests (F7-G2) | Tabs Received / Sent; received rows (avatar, name, @username, mutual friends, Preview, Accept, Decline, More); sent rows (Cancel) | Accept; Decline; Cancel; Preview; Block or Report | empty; list; accepted; declined (silent); offline | "You and Asha are now friends." / "Request removed. Undo" |
| F7-07 | Invite link | Consent-based invites (F7-G1, F2-G9) | Explainer, expiry chips (24 h, 7 days), uses (1, 5), "Accept automatically" switch (off), Create, active links (expiry, uses, Copy, Share, Revoke) | Create link; Share; Copy; Revoke (Undo) | none; active; expired; revoked; offline | "Anyone with this link can send you a request until 6 Dec." / with auto-accept "...and becomes your friend straight away." |
| F7-08 | Block | Clear block with report option (F7-G5, F7-G6) | What happens (bullets), "Also report Asha", "Remove Asha from groups I admin", Block (danger), Cancel | Block; Cancel | default; blocking; done | "Asha won't be able to find you, message you, see your posts or join your Clubs. She isn't told." / "Blocked Asha. Undo" |
| F7-09 | Birthdays | Celebrate friends who share | Today list with Wish (then "Wished"), coming up in 14 days, note | Wish | none; today; wished | "Only friends who share their birthday appear here, never the year." |

```mermaid
flowchart TD
  A["F7-02 Add friend"] --> B{"Exact @username found?"}
  B -->|No, or blocked| C["No one has that username"]
  B -->|Yes| D["F7-03 Preview"] --> E["Send request"]
  E --> F["Receiver F7-06 Requests"]
  F -->|Accept| G["Friends"]
  F -->|Decline| H["Silent, 30-day cool-off"]
  F -->|Block| I["F7-08 Block, optional report"]
  J["F7-07 Invite link, expiring"] --> K["Opened by the invitee"] --> L["F7-03 Asha invited you"]
  L -->|Add| M{"Inviter chose auto-accept?"}
  M -->|Yes| G
  M -->|No| F
  G --> N["F7-04 Friend profile"] --> O["F7-05 Menu: remove with Undo, report, block"]
```

Spark notes: replace the requester-set `inv` flag with `invites/{token}` documents created by the inviter (`by`, `exp`, `uses`, `max`, `auto`); a request may reference a token only if the rules confirm `token.by == to`, not expired, uses left. Keep declined requests as `declined: true` (set by the receiver) so the sender can't re-create them for 30 days. Split the public card: `public/{uid}` keeps name, avatar, @username and the private flag for everyone; a friends-only `crew/{uid}` holds streak, minutes, last active, photo and birthday (readable by friends, or by everyone when the account is public). Per-account caps: a daily counter on the user document checked with `getAfter`.

### F8 Chats and plans

**Purpose.** Talk with friends and groups, and turn talk into plans people actually show up to.

**Current lifecycle.** Chats tab: list of DMs and groups (unread in bold) and a "+" sheet (friends list, New group). DM: header (back, avatar and name > friend sheet, Make a plan, options), plans strip, messages (tap > Delete own, or Report and Block others), composer (camera button in DMs, text, Send). Groups: create (name plus ticked friends, who are added at once), group info (rename, nickname, members, Remove, goal, add friends, Leave). Plans: sheet (kind, what, when, where) > posted with a chat message; "I'm in" toggles; creator or admin "Cancel plan" (instant; posts a message).

**Gaps and loopholes.**
- F8-G1 Groups add people without consent (SEC-17): creating a group or adding friends puts them in immediately (app.js:4011-4016, 1407; rules:248-255).
- F8-G2 Groups can never be deleted (rules:271), and there's no report-group, mute or make-admin screen (app.js:1398-1408).
- F8-G3 Leave group, remove member, delete message and cancel plan all happen instantly, with no confirm or undo (app.js:4383, 4380, 4392, 4302).
- F8-G4 The composer clears before the message is sent; on failure the text is lost and there's no retry (app.js:1445, 1503-1513).
- F8-G5 DM photos send the moment they're picked, with no preview, and incoming photos show unblurred (app.js:4391, 1496).
- F8-G6 After unfriending, the DM stays open but every send fails with "You may no longer be in this chat" (app.js:1513; rules:295).
- F8-G7 Plans: no edit screen although the rules allow edits (rules:287); times up to an hour in the past are accepted and there's no upper limit (app.js:3990); the rules don't check the time at all (rules:278-282; SEC-08).
- F8-G8 No plan reminders, and the "next plan" card exists in code but is never shown (app.js:1957).
- F8-G9 Plan changes and cancellations reach people only as a chat message, never as a notification.
- F8-G10 "Delete" removes a message for everyone without saying so (app.js:4392).
- F8-G11 A blocked person's group messages stay visible to the other members (STORE-READINESS B6c).
- F8-G12 The photo button is a camera emoji (app.js:1438).

**Redesigned lifecycle.**
- Entry points: Home header Chats icon; Crew > Chats; Message on a friend profile; story reply; plan or Club notification; deep links `chat:ID`, `plan:CHAT:PLAN`, `group:ID`.
- Chats list F8-01: group invites strip on top (Accept / Decline), labelled search, rows with unread dot and count, muted icon, plan badge; More on a row: Mute, Mark read, Leave (groups).
- DM F8-03: message states sending (clock) / sent / failed (alert icon, "Not sent. Tap to retry"); the composer keeps the text until the message is accepted; photo button > picker > F8-05 preview (Send, Choose another, Cancel); incoming photos blurred with "Tap to view" and Report; when you're no longer friends, a banner replaces the composer.
- Message actions F8-04: own message: Copy, Delete for everyone (Confirm, then an 8 s Undo before the delete is committed); others: Copy, Report, Block.
- Groups: F8-06 New group (name, pick friends) > the creator is the only member and invites are sent > invitees see F8-09 (group name, who invited, member count, Accept / Decline / Block inviter) > the members list shows an "Invited" section until they accept; invites expire after 14 days; admins can revoke.
- Group info F8-08: name (admins edit), members with roles, Invited (Revoke), Add people (invites), Make admin, Remove (Confirm; the person is told), nickname, group goal, Mute, Report group, Leave (Confirm; the last admin must pick a new admin), End group for everyone (admins; the group becomes read-only).
- Plans: F8-10 composer (kind, title, date, time, duration, place, note, reminder 1 h before by default; time must be in the future and within 90 days) > a plan card in the chat plus a notification to members > F8-11 detail (going list, I'm in / Can't make it, Add to calendar (.ics), Remind me, Open in Maps, Edit and Cancel for the creator or admins). Edits notify the people going; cancelling asks to confirm and notifies everyone; past plans show "How did it go?" for a day.
- Coming up F8-12: all upcoming plans and Clubs you're going to, grouped Today / This week / Later, each with Add to calendar.
- Reminders on Spark: in-app reminders when the app is open (as Clubs do today), "Add to calendar" files (reliable and free), and local notifications in the native shells; push reminders from the Worker on a schedule need an owner decision (section 8).
- Success: messages delivered or clearly retryable; groups only contain people who accepted; plans valid, editable and reminded.
- Cancel/back: drafts are kept per chat; closing the plan composer with content asks "Discard this plan?".
- Undo: delete message (8 s before commit), leave plan ("You're out. Undo").
- Empty: no chats > "Message a friend or start a group." with New message; new chat > "Say hi. Be kind: everyone here is working on something."
- Loading: message skeletons; "Load earlier messages".
- Error: failed send with retry; a failed plan post keeps the form.
- Offline: messages queue with a clock ("Sends when you're back online"); creating plans and groups disabled ("Needs internet").
- Permission denied: photos blocked > "Photos are blocked for KinnFit. Allow access in your phone settings."
- Blocked user: DMs with blocked people are read-only ("You blocked Asha"); their group messages collapse (P9); they can't invite you.
- Abuse: report message or group; word filter (kept); message rate limit; invites need acceptance; at most 20 pending invites per group; photo blur and report; group photos stay removed.
- End state: consensual groups; plans with reminders, edits and notified cancellations.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F8-01 | Crew > Chats | All conversations (F8-G1) | Segmented Friends / Chats, labelled search, group invites strip, chat rows (avatar or group tile, name, last message, time, unread count, muted icon), New message button | Open; New message; Accept or Decline an invite | default; empty; invites waiting; loading; offline cached | "No chats yet" / "Message a friend or start a group." |
| F8-02 | New message | Start a DM or a group | Search friends, New group row, friends list | Pick a friend; New group | default; no friends ("Add friends first") | |
| F8-03 | DM conversation | Reliable messaging (F8-G4, F8-G6, F8-G12) | Header (back, avatar, name and status, Make a plan, More), plans strip, messages with day separators and states, composer (photo icon, 16 px text, Send) | Send; photo; plan; More (View profile, Mute, Report, Block) | empty; sending; failed with retry; queued offline; no longer friends (composer off); blocked; load earlier | "Not sent. Tap to retry." / "You're no longer friends. You can read old messages but can't send new ones." |
| F8-04 | Message actions | Clear message actions (F8-G3, F8-G10) | Message preview, Copy, Delete for everyone (own), Report and Block (others) | as listed | own; others; photo message | Confirm "Delete for everyone?" / "Asha won't see this message anymore." / "Delete message" / "Keep message" |
| F8-05 | Photo preview and viewer | Safer DM photos (F8-G5) | Send preview: image, Send, Choose another, Cancel. Viewer: blurred until "Tap to view", full image, Report, Close | Send; Tap to view; Report | preparing; too large; sending; blurred; revealed | "Photos can only be sent in 1-to-1 chats." |
| F8-06 | New group | Invite, don't add (F8-G1) | Group name, friend checklist, note "People join when they accept", Create and invite | Create and invite | default; errors (name, at least one friend); creating; created | "Invites sent to 4 friends. They'll join when they accept." |
| F8-07 | Group conversation | Group chat with plans (F8-G11) | Header (group tile, name, member count, Plan, Info), goal bar, plans strip, invited banner, messages with names, composer (no photo) | Send; Plan; Info | empty; messages; blocked member collapsed; you were removed (read-only); ended group (read-only) | "2 invites pending" / "Message from someone you blocked. Show" |
| F8-08 | Group info | Manage the group (F8-G2, F8-G3) | Name (editable by admins), nickname, members (roles, More: Make admin, Remove), Invited (Revoke), Add people, group goal, Mute, Report group, Leave, End group (admins) | as listed | admin; member; last admin leaving; full (30) | Confirm leave "Leave 6am Runners?" / "You'll need a new invite to come back." / "Leave group" / "Stay" |
| F8-09 | Group invite | The invitee decides | Group tile, name, "Rohan invited you", member count with up to 3 friend avatars, Accept, Decline, More (Block Rohan, Report) | Accept; Decline; Block | pending; expired; revoked; full | "You'll see messages sent after you join." |
| F8-10 | Plan composer | Valid plans (F8-G7) | Kind chips, title, date, time, duration, place, note, reminder, Post or Save | Post plan; Save changes | new; edit; errors (past time, more than 90 days ahead, title missing); posting; offline (disabled) | "Pick a time from now on." / "Plans can be up to 90 days ahead." |
| F8-11 | Plan detail | Help people show up (F8-G8, F8-G9) | Title, kind, when, where (Open in Maps), going list, I'm in / Can't make it, Add to calendar, Remind me, Edit / Cancel (creator or admins), link to chat | I'm in; Add to calendar; Remind me; Edit; Cancel (Confirm) | upcoming; going; changed (banner); cancelled (read-only); past ("How did it go?") | Confirm "Cancel Saturday run?" / "Everyone going will be told." / "Cancel plan" / "Keep plan" |
| F8-12 | Coming up | All upcoming plans and Clubs (F8-G8) | Grouped list Today / This week / Later, rows (icon, title, time, place, going count), Add to calendar | Open; Add to calendar | empty; list | "Nothing planned yet. Make a plan in a chat or join a Club." |

```mermaid
flowchart TD
  A["F8-06 New group"] --> B["Creator is the only member"] --> C["Invites sent"]
  C --> D["Invitee F8-09"]
  D -->|Accept| E["Joins F8-07"]
  D -->|Decline| F["Invite removed"]
  D -->|Block| G["F7-08 Block"]
  H["Composer F8-03"] --> I{"Online?"}
  I -->|No| J["Queued, sends later"]
  I -->|Yes| K{"Accepted by server?"}
  K -->|No| L["Failed, tap to retry"] --> K
  K -->|Yes| M["Delivered"]
  N["F8-10 Plan composer"] --> O{"Valid time?"}
  O -->|No| N
  O -->|Yes| P["Plan card and notification"] --> Q["F8-11 I'm in, calendar, reminder"]
  Q -->|Edit| R["People going are notified"]
  Q -->|Cancel| S["Confirm, everyone notified"]
```

Spark notes: add `invited` (uid list or map) to group chats; rules let an admin add a friend to `invited`, let the invitee move only themselves from `invited` to `members`, and let invitees read the chat's name and member count. Add an `ended` flag (admins) instead of deleting groups. Plans: validate `when` on create and update (from 15 minutes ago up to 90 days ahead) and the types of `title`, `place` and `note`. New notification kinds `group_invite`, `plan_new`, `plan_change`, `plan_cancel`.

### F9 Clubs

**Purpose.** Find and host free, public, local meetups safely.

**Current lifecycle.** Club > Clubs: a MapLibre map with a "Near me" or area pill and a distance menu (2, 5, 10, 20 km), type chips (All, Running, Walk, Gym) and a list (title, distance, time, kind, going count, initials, Join / Open). The Club sheet shows kind, title, host first name, "edited", a menu (host: Edit, Cancel; others: Open in Maps, Report, Block host), facts, the exact place with a Maps link, the note, "Who's going" with names (host can remove), asks (host approves), the action, Club chat and Invite friends. A safety card shows once before the first join. Hosting is a 3-step flow. Club chat is text-only for members. A reminder toast appears 2.5 h before when the app is open. Hosted Clubs are deleted a day after they end.

**Gaps and loopholes.**
- F9-G1 The exact meeting point, map link and attendee names are shown to everyone (app.js:2615, 2639), and the rules let any signed-in member list up to 100 Clubs anywhere (rules:331; SEC-04).
- F9-G2 The host's pin starts at their current GPS position; at home, the Club's exact spot is their home. Only a hint says "Never your home" (app.js:2483).
- F9-G3 The host can change the time after people have joined, and nobody is told (rules:345).
- F9-G4 Cancelling only flips a status; attendees aren't notified, and neither are people who are removed or declined (app.js:2605-2609, 2588-2604).
- F9-G5 You can't report or block another attendee from the Club page, although the safety card says you can (app.js:1349 vs 2639).
- F9-G6 Hosts can't remove other people's Club chat messages in the app, although the rules allow it (app.js:1569; rules:390).
- F9-G7 Blocking the host leaves you on their going list (app.js:4344).
- F9-G8 The host limit is checked only in the app (app.js:2541); the rules allow unlimited Clubs (SEC-09).
- F9-G9 Ended Clubs are deleted a day later, so there's no history and no "after" step (app.js:2202-2205).
- F9-G10 Stale copy: "Fees are paid to the host directly" though fees were removed (app.js:2285).
- F9-G11 There's no "My Clubs" list; the upcoming-Clubs card is never rendered (app.js:2225).
- F9-G12 Type filters cover only Running, Walk and Gym (app.js:2281) though there are 9 kinds.
- F9-G13 The safety card is remembered per device, not per account (app.js:2566, 4333).
- F9-G14 The host's full name is stored in the public Club document (app.js:2552).
- F9-G15 Moving the pin relies on dragging the map (WCAG 2.5.7), and "Jump to area" lists only Bengaluru (app.js:2055).

**Redesigned lifecycle.**
- Privacy model: before joining, everyone sees the title, kind, day and time, duration, an approximate area ("Near Cubbon Park, Bengaluru"), a rounded distance ("about 3 km"), spots left, the host's first name with host stats (Clubs hosted, member since) and the join mode. The exact meeting point (pin and "Cubbon Park main gate"), any members-only note and attendee first names are visible only to members and the host. The map shows approximate circles (about 500 m), not pins.
- Discover F9-01 and F9-02: area pill (Near me or a chosen area), distance, when (Today, This week, All) and all 9 kind chips; list cards or map circles; empty state with a Host call to action.
- Club page, not joined F9-04: kind-coloured hero, facts, "Exact spot shared after you join", host card (More: Report host, Block host), going count and spots left, join mode, safety strip linking to F9-05, I'm in / Ask to join. The first join for an account shows F9-05. Asking shows "Request sent. You'll hear back from Asha." with Cancel request.
- Joined F9-06: exact spot (map preview, Open in Maps, Copy), attendees (tap > F7-03 with Report and Block), Club chat F9-07, Add to calendar, Remind me, Invite friends, Leave (Confirm; Undo while spots remain).
- Club chat F9-07: members only; More on each message (Report, Block; host: Remove message); read-only 7 days after the Club.
- Host: first time F9-19 host rules > F9-08 activity and name > F9-09 where and when (search or an India-wide area list, pin moved by map or by buttons, "Use my location"; if the pin is at the host's current position, ask "Is this a public place?"; a preview chip shows what non-members will see) > F9-10 who can join (Anyone instantly / I approve each person; 2-50 people; note with a "Members only" switch) > F9-11 review and publish. Up to 3 upcoming Clubs per host (rules-enforced).
- Hosting F9-12: requests (F9-13), attendees with Remove (Confirm; the person is told and can't rejoin), Club chat, Edit (F9-14), Cancel (F9-15).
- Edit F9-14: the meeting point is locked once others have joined (kept from v3.13.0, with the reason shown); changing the date or time notifies everyone and asks them to reconfirm ("Time changed to 7:30 am. Still going?" I'm still in / Leave); other edits update in place with an "Edited" tag.
- Cancel F9-15: reason chips plus an optional message; everyone going and everyone who asked gets a notification; the Club shows "Cancelled by host" for 24 h.
- My Clubs F9-16: Going, Hosting, Requested, Past (kept 90 days).
- After F9-17 (next day): "How was Sunday 5k?" Went / Didn't make it, thank the host (shout-out), Report a problem; hosts get "Host again" (copy with a new date).
- Club invite F9-18: landing for a friend's invite: summary with "Asha invited you", I'm in / Ask / Not interested.
- Success: safe join with the exact spot shared only to members; hosts manage with notifications to everyone affected.
- Cancel/back: closing the host flow with content asks "Discard this Club?"; values kept between steps.
- Undo: leave a Club (8 s, if a spot is still free).
- Empty: "No Clubs within 10 km yet. Be the first." with Host; My Clubs segments each have an empty message.
- Loading: map and list skeletons. Error: map failed > list only ("The map didn't load. Showing the list."); load error with Retry.
- Offline: cached list, read-only; join and host disabled ("Needs internet").
- Permission denied: location blocked > choose an area (F9-03); hosts can search or pick an area instead of using GPS.
- Blocked user: blocked hosts' Clubs are hidden; blocked people can't join yours (rules); blocking a host takes you out of their Clubs; blocking an attendee you'll meet asks "You're both going to Sunday 5k. Leave the Club?"
- Abuse: Report on the Club, host, attendees and chat messages; host limit; approve mode; removal means no rejoin; titles and notes filtered for payment words ("Clubs are free. Don't ask for payments."); exact spot hidden until joining.
- End state: Club history for 90 days; everyone told about changes and cancellations.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F9-01 | Clubs > Discover (list) | Find safe local meetups (F9-G1, F9-G12) | Header "Clubs" with Host button, segmented Discover / My Clubs, area pill, distance chips, when chips, 9 kind chips (scroll), result count, Club cards (kind tile, title, day and time, approximate area, about N km, spots left, host first name, join mode), list/map toggle | Open a Club; Host; filters | default; loading; empty; location denied (area chosen); error; offline cached | "Exact spot shared after you join." / "No Clubs within 10 km yet. Be the first." |
| F9-02 | Discover (map) | Browse by area | Map with approximate circles, zoom buttons, recentre, keyboard panning, card carousel with Next and Previous buttons, list toggle | Select a circle; open | default; map failed (list fallback); reduced motion (jump, no fly) | |
| F9-03 | Area picker | Choose where to look (F9-G15) | Near me (GPS), search over a static list of Indian cities and areas, recent areas | Use my location; pick an area | default; locating; denied | "Location is blocked for KinnFit. Pick an area instead." |
| F9-04 | Club page (not joined) | Decide to join, safely (F9-G1, F9-G14) | Hero (kind, title), facts (day, time, duration, approximate area, spots left), host card (first name, Clubs hosted, member since, More), join mode, safety strip, call to action | I'm in; Ask to join; Cancel request; More (Report Club, Block host) | open; approval needed; requested; full; started; cancelled; ended; removed; offline | "Clubs are always free." / "Full right now. You'll see it here if a spot opens." / "You can't join this Club." |
| F9-05 | Before you meet | Safety card per account (F9-G13) | Shield icon, five tips, emergency 112, link to F13-07, I understand | I understand | first time; re-read from Safety centre | "Meet only in busy public places. Tell a friend where you're going. Never pay anyone. Leave any time. In an emergency in India, call 112." |
| F9-06 | Club page (joined) | Everything a member needs (F9-G5, F9-G7) | Hero with "You're in", exact spot (map preview, Open in Maps, Copy), when with Add to calendar and Remind me, attendees (tap > preview with Report and Block), Club chat, Invite friends, Leave | Club chat; Add to calendar; Invite; Leave (Confirm) | upcoming; time changed (reconfirm banner); starting soon; live; ended (> F9-17); cancelled (reason banner) | Confirm "Leave Sunday 5k?" / "Spots may fill up." / "Leave Club" / "Stay" |
| F9-07 | Club chat | Member chat with moderation (F9-G6) | Header, messages (16 px), More per message (Report, Block; host: Remove message), text composer | Send; Report; Remove (host) | empty; messages; read-only after the Club; removed member; queued offline | "This chat closed 7 days after the Club." |
| F9-08 | Host 1: activity | Start hosting | "Step 1 of 4", name (60), 9 kind tiles (SVG), duration | Continue | default; errors (name missing, word filter) | "That name isn't allowed. Please pick another." |
| F9-09 | Host 2: where and when | Pick a public spot (F9-G2, F9-G15) | Place or area search, map with centre pin plus buttons (arrows, zoom), Use my location, "Where exactly" field, preview chip of what non-members see, date, time | Continue; Back | pin at current location (public-place check); errors (at least 30 min ahead, up to 60 days); map failed (area and place text only) | "Pick a public place like a park gate, gym or cafe. Never a home." / "Is this a public place?" / "People see: Near Cubbon Park" |
| F9-10 | Host 3: who can join | Access and size | Join mode radio, max people stepper with buttons (2-50), note (200) with "Members only" switch | Continue; Back | default; errors | |
| F9-11 | Host 4: review | Check before publishing (F9-G8) | Summary cards with Edit links, what's public vs members-only, host rules line, Publish | Publish Club | default; limit reached; publishing; failed (kept); offline (disabled) | "You can host up to 3 upcoming Clubs." / "Your Club is live. People nearby can find it now." |
| F9-12 | Club page (hosting) | Manage (F9-G4) | Hero "You're hosting", requests banner (count > F9-13), attendees with Remove, Club chat, Edit, Cancel, Share | Edit; Cancel; Remove (Confirm); Requests | upcoming; full; requests waiting; live; ended; cancelled | Confirm "Remove Rohan?" / "He'll be told and can't rejoin this Club." / "Remove" / "Keep" |
| F9-13 | Join requests | Approve people | Rows (first name, avatar, member since, mutual friends, Let in, Decline, More: Report, Block) | Let in; Decline | empty; list; full | "It's full. Raise max people to let more in." / to the person declined: "Your request for Sunday 5k wasn't accepted." |
| F9-14 | Edit Club | Safe edits (F9-G3) | Same fields; locked place with lock icon and reason; change summary before saving | Save changes | nobody joined (all editable); others joined (place locked); time-change warning; errors | "The meeting point can't change once people have joined. Cancel and create a new Club instead." / "3 people will be asked to confirm the new time." |
| F9-15 | Cancel Club | Cancel with notice (F9-G4) | Reason chips (weather, not enough people, personal, other), optional message (140), who will be told, Cancel Club (danger), Keep Club | Cancel Club; Keep Club | default; cancelling; done | "Everyone going and everyone who asked will get a notification." |
| F9-16 | My Clubs | Your Clubs at a glance (F9-G9, F9-G11) | Segmented Going / Hosting / Requested / Past, cards with status chips | Open | empty per segment; list | "No Clubs yet. Find one near you or host your own." |
| F9-17 | After the Club | Close the loop | Hero "How was Sunday 5k?", Went / Didn't make it, Thank the host, Report a problem; host: Host again | Went; Didn't make it; Thank host; Report | member; host | |
| F9-18 | Club invite | A friend's invite | "Asha invited you", Club summary (approximate area), I'm in / Ask, Not interested | I'm in; Not interested | valid; full; cancelled; ended; unavailable (blocked host) | "This Club isn't available." |
| F9-19 | Before you host | Host rules, first time | Rules list (public place, free, no selling, respect, how removal and reports work), checkbox, Continue | Continue | default | "Clubs are free, public meetups. Asking for money, selling or meeting at a home isn't allowed." |

```mermaid
flowchart TD
  A["F9-01 Discover"] --> B["F9-04 Club page, approximate area"]
  B --> C{"First Club for this account?"}
  C -->|Yes| D["F9-05 Before you meet"] --> E{"Join mode"}
  C -->|No| E
  E -->|Open| F["F9-06 Joined: exact spot, people, chat"]
  E -->|Approve| G["Request pending"]
  G -->|Host lets in| F
  G -->|Declined| H["Told politely"]
  F --> I{"Host changes"}
  I -->|Time changed| J["Notified, reconfirm or leave"]
  I -->|Cancelled| K["Notified with reason"]
  F --> L["F9-17 After the Club"]
  M["Host button"] --> N["F9-19 Host rules"] --> O["F9-08 to F9-11 Host steps"] --> P["F9-12 Hosting"]
  P --> Q["Requests, remove, edit, cancel"]
```

Spark notes: split each Club into a public summary (`huddles/{id}`: rounded `lat`/`lng` to about 0.01 degrees, area label, count `n`, no names, host first name only) and member-only children (`private/detail` with the exact place and coordinates; `members/{uid}` with first names), readable only by members and the host via `exists()` checks; joins create the member document and increment `n` in one batch verified with `getAfter`. Host limit through a `hosts/{uid}` document listing active Club ids (at most 3) checked with `getAfter`. Time changes set `changedAt` and clear a `confirmed` map; new notification kinds for Club approved, declined, removed, changed and cancelled. Keep ended Clubs 90 days (owner purge button or client cleanup).

### F10 Couples

**Purpose.** Let two consenting partners share the health logs each of them chooses, and let either one stop at any time.

**Current lifecycle.** Friend menu > "Link as partner" > inline confirm ("you'll both see each other's food, workouts, water, sleep and weight") > request > the partner sees a card in Notifications (Accept / Decline) > couple page: today side by side (eaten, protein, gym sets, active minutes, water, sleep, 7-day weight average, streak), week dots, Cheer, Message, Unlink with confirm. Unfriending or blocking ends the link.

**Gaps and loopholes.**
- F10-G1 All or nothing, and more than promised: a partner can read your whole private profile document (date of birth, block list, settings) and every daily log including GPS routes (rules:56, 59; app.js:3790; SEC-11), while the consent text names only food, workouts, water, sleep and weight (app.js:1370).
- F10-G2 Unlinking is silent; the other person just loses the page (app.js:4189).
- F10-G3 The couple page has no entry point: `coupleCard` is never rendered (app.js:3802), yet the accept toast says "Open your couple view from Kin" (app.js:3840).
- F10-G4 The sender can't cancel a pending request; the menu shows a disabled "Partner request sent" (app.js:1359).
- F10-G5 No cool-off: after a decline or an unlink, a new request can be sent immediately.
- F10-G6 Consent to share health data isn't explicit or itemised (PR-09 open).

**Redesigned lifecycle.**
- Entry points: friend menu (F7-05) "Link as partner"; couple card on You; notification; Settings > Privacy > Partner sharing.
- Steps: F10-01 intro (what it is, and what is never shared: messages, routes or location, your settings and block list) > F10-02 choose what you'll share (switches, all off by default: Food and calories, Workouts, Activities without routes, Water, Sleep, Weight as 7-day average or daily) > Send > partner gets a notification and F10-03, which shows exactly what you'll share and lets them pick what they share back (independently, possibly nothing) > Accept / Decline / Block > both are notified "You're linked" > couple page F10-04 shows only shared categories ("Not shared" chips for the rest).
- Change any time F10-05: per-category switches, Pause my sharing, Unlink (Confirm) > the other person gets a neutral notice ("Asha ended partner sharing") > F10-06.
- Pending: the sender can cancel (Undo); requests expire after 14 days.
- Cool-off: after a decline, no new request for 30 days.
- Unfriend or block ends the link straight away (kept); blocking stays silent, an explicit unlink sends the neutral notice.
- Success: an active link with exactly the chosen categories on each side.
- Cancel/back: leaving F10-02 discards the draft without sending.
- Undo: cancel a pending request.
- Empty: not linked > intro card on You.
- Loading: skeleton columns. Error: "Couldn't load Asha's logs. Try again." Offline: cached view with the time it was updated.
- Permission denied: n/a.
- Blocked user: the link ends silently; no request either way.
- Abuse: per-category consent, revocable at any time, no location data, neutral notices, cool-off; a trust note links to the Safety centre ("Only link with someone you trust. You can stop any time.").
- End state: an active, itemised link, or an ended link with no access left.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F10-01 | Couple intro | Explain before asking (F10-G6) | Illustration, what can be shared, what is never shared, Choose what to share, trust note | Choose what to share; Not now | default; already linked (> F10-04); pending (Cancel request) | "Never shared: messages, routes or location, your settings or block list." |
| F10-02 | Link request | Itemised consent (F10-G1, F10-G4) | Partner header, category switches (all off), live preview, Send request | Send request | nothing selected (button disabled); sending; sent ("Waiting for Rohan", Cancel request) | "Rohan will see: Food, Weight (7-day average)." / "Pick at least one thing to share." |
| F10-03 | Incoming request | The partner chooses independently | Requester header, "Asha will share: ...", your own switches, Accept, Decline, More (Block, Report) | Accept; Decline | default; expired; already linked with someone else | "You can change or stop this any time. Asha will only see a neutral notice." / "Unlink your current partner first." |
| F10-04 | Couple page | Side by side, only what's shared (F10-G3) | "You and Asha", today columns per shared category, "Not shared" chips, week strip (days you both moved), Cheer, Message, Sharing settings | Cheer; Message; Settings | both sharing; one-sided; paused; loading; error; offline cached | "Updated 10 min ago" |
| F10-05 | Sharing settings | Change or stop (F10-G2) | Your category switches, what they share (read-only), Pause my sharing, Unlink partner | Toggle; Pause; Unlink (Confirm) | default; paused | Confirm "Stop partner sharing with Asha?" / "You'll both stop seeing each other's logs. Asha will see that sharing ended." / "Stop sharing" / "Keep sharing" |
| F10-06 | Link ended | Clear end state (F10-G5) | Neutral message, Link again (after the cool-off), Back | Back; Link again | you ended it; they ended it; ended by unfriend or block (no reason shown) | "Asha ended partner sharing." |

```mermaid
flowchart TD
  A["Friend menu: Link as partner"] --> B["F10-01 Intro"] --> C["F10-02 Choose categories"] --> D["Request sent, can cancel"]
  D --> E["Partner F10-03"]
  E -->|Accept with own choices| F["F10-04 Couple page"]
  E -->|Decline| G["30-day cool-off"]
  E -->|Block| H["Ended silently"]
  F --> I["F10-05 Change categories or pause"]
  I -->|Unlink| J["Confirm"] --> K["Both see a neutral notice, F10-06"]
  F -->|Unfriend or block| H
```

Spark notes: each partner writes a mirror of only the categories they chose to `couples/{pairId}/days/{uid}_{date}`; the rules let the other partner read that subcollection while the link is active and both are still friends. Remove the partner read access to `users/{uid}` and `users/{uid}/days` (rules:56, 59). Unlinking deletes the mirror. Store per-person category choices on the `partners` document; keep a declined request for 30 days to enforce the cool-off.

### F11 Notifications

**Purpose.** Show what needs the person in one place, and give full control over what reaches the phone.

**Current lifecycle.** Bell in the header > Notifications: birthday card, friend requests (Accept / Decline), partner request card, items grouped Today / Earlier (reaction, comment, shout-out, accepted, plan join, partner, partnered, Club invite) with unread shown against a single "seen" time, and a "Friends' activity" list of workouts. Push: a prompt sheet after onboarding, a Home banner, and Settings > Notifications (phone switch plus kinds: messages, comments and replies, friend requests, Clubs, health reminders at 1 or up to 2 a day, never after 10 pm).

**Gaps and loopholes.**
- F11-G1 Friends can overwrite each other's notifications: the rules allow `update` (rules:80), and ids are fixed, so a second Club invite replaces the first (app.js:3716, 4030; SEC-06).
- F11-G2 A single "seen" timestamp: no per-item read state, no delete, no clear-all (app.js:3718, 3730).
- F11-G3 The rules allow only 8 kinds (rules:83): nothing for report updates, group invites, plan changes or reminders, or Club changes and cancellations.
- F11-G4 Only friend and partner requests can be answered inline; Club invites and plans open other screens (app.js:3743).
- F11-G5 No quiet-hours setting; "never after 10 pm" is fixed (app.js:4494).
- F11-G6 Tapping a notification can open another website (SEC-13, `notificationclick` in sw.js).
- F11-G7 Friends' workouts live in Notifications instead of the feed (app.js:3737), mixing alerts with content.

**Redesigned lifecycle.**
- Entry points: Home bell (badge); push tap (deep link); You > Settings > Notifications.
- Inbox F11-01: "Needs you" (friend requests, group invites, Club invites, partner requests, join requests for hosts; each answerable inline), "New" and "Earlier". Rows show an avatar or icon, text, time, an unread dot plus bold text (not colour alone) and More (Mark as read or unread, Delete, Turn off this kind, Mute this person). "Mark all read". Swipe actions always have button equivalents. Similar items collapse ("Asha and 3 others reacted to your win").
- Kinds: reaction, comment, reply, shout-out, nudge, friend request, request accepted, group invite, plan new, plan changed, plan cancelled, plan reminder, Club invite, Club join request (host), Club approved, declined or removed, Club changed, Club cancelled, Club reminder, partner request, linked, ended, report update, weekly recap.
- Settings F11-03: phone notifications status for this device, Pause all (1 h / until tomorrow), per-kind switches grouped (Crew, Chats, Plans and Clubs, Partner, Reminders, Safety updates), reminders per day (0, 1, 2), quiet hours (default 10 pm to 7 am: no phone notifications, items still land in the inbox).
- Primer F11-04: shown in context (after joining a first plan or Club: "Want a reminder before plans?") or from Settings; blocked state gives platform steps.
- Success: the person acts inline or opens the right screen; nothing is lost or overwritten.
- Cancel/back: closing the inbox marks nothing as read except what was opened or "Mark all read".
- Undo: delete a notification (8 s).
- Empty: "You're all caught up."; first run with no crew > "Alerts show up when friends react, comment or invite you." with Find friends.
- Loading: skeleton rows. Error: "Couldn't load notifications. Try again."
- Offline: cached inbox; inline actions disabled ("Needs internet").
- Permission denied: the inbox works; a banner offers "Phone notifications are off. Turn on" (dismissible).
- Blocked user: items from blocked people are hidden and deleted.
- Abuse: create-only items with unique ids per sender; rate limits per sender; mute a person; owner-only kinds for safety and report updates.
- End state: an accurate inbox and phone notifications only for the kinds the person wants.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F11-01 | Alerts | One inbox (F11-G2, F11-G4, F11-G7) | Header (back, "Alerts", Mark all read, settings icon), Needs you (inline actions), New, Earlier, rows with unread dot and bold text, More per row | Accept / Decline inline; open; Mark all read; More | default; all caught up; first run; loading; error; offline; phone notifications off banner | "Asha and 3 others reacted to your win" / "You're all caught up." |
| F11-02 | Alert actions | Control each item | Mark as read or unread, Delete, Turn off [kind] notifications, Mute Asha (24 h or always), Report (items from a person) | as listed | default | "Deleted. Undo" |
| F11-03 | Notification settings | Fine control (F11-G5) | Device status card (On / Blocked / Not supported / iPhone: add to home screen first), Pause all, grouped per-kind switches, reminders per day (radio), quiet hours pickers | Toggle; set quiet hours; Pause all | on; off; blocked; iPhone needs install; unsupported | "Quiet hours: 10:00 pm to 7:00 am. We don't send phone notifications then. You'll still see them in Alerts." |
| F11-04 | Turn on notifications | Primer and blocked help (P8) | Bell illustration, benefits, Turn on, Not now; blocked: steps for Android Chrome, iPhone and desktop | Turn on; Not now | primer; asking; denied; blocked; install needed (iPhone) | "Get a reminder before plans and Clubs, and know when friends reply." |

```mermaid
flowchart TD
  A["Event: reaction, invite, plan change"] --> B["Item created once, never overwritten"]
  B --> C{"Kind on and outside quiet hours?"}
  C -->|Yes| D["Phone notification"]
  C -->|No| E["Inbox only"]
  D --> F["Tap opens a same-site deep link"]
  E --> G["F11-01 Alerts"]
  F --> G
  G -->|Needs you| H["Accept or decline inline"]
  G --> I["F11-02 Read, delete with Undo, mute"]
  J["F11-03 Settings"] --> C
```

Spark notes: notifications become create-only (drop `update` in rules:80) with ids that include the sender, the kinds list grows, and owner-only kinds (`report`, `safety`) are allowed for `isAdmin()`. Per-item `read` is an owner-only update. The push Worker and `sw.js` only open same-origin URLs. Quiet hours and per-kind choices travel with the existing status call to the Worker.

### F12 Profile and settings

**Purpose.** Let people see and control their identity, privacy, account and data in clear, findable places.

**Current lifecycle.** Avatar > Profile (Me): ID card (avatar, name, @username, Private or Public pill), Edit profile, Share @username, achievements grid (edit, delete), gear > Settings sheet: Plan and targets, Body and BMI, Privacy (private switch), Sharing and nudges, Notifications, Appearance (theme, add to home screen), Blocked and area, Account and data (download, log out, delete), Owner dashboard, Send feedback, legal links and version. Delete: a sheet asking for the password.

**Gaps and loopholes.**
- F12-G1 No change-email or change-password flow in the app (app.js:1061-1063); passwords can only be reset while signed out.
- F12-G2 Private/Public flips instantly; going public exposes every achievement and photo to all members, with no confirm (app.js:4222).
- F12-G3 Delete-account copy says group messages stay as "Former member", but the code deletes your messages (app.js:1353 vs 1687); there's no offer to download first and no reversible alternative; a failure part-way leaves a half-deleted account with no way to finish.
- F12-G4 terms.html:47 says to delete the account from "Progress > Delete account", which doesn't exist.
- F12-G5 Settings is one long modal with nested sections and no deep links (app.js:1036-1066).
- F12-G6 Theme uses tab semantics for a setting (app.js:1057), and avatar colour swatches are all labelled "Colour" (app.js:1216).
- F12-G7 The profile photo sits on the public card, visible to any signed-in member, even for private accounts (rules:93, 97).
- F12-G8 The @username can't be changed (see F7-G7).
- F12-G9 Achievement edit and delete use pencil and wastebasket emoji (app.js:1003).

**Redesigned lifecycle.**
- Entry points: You tab; gear; deep links `settings:SECTION`; your own avatar anywhere.
- You F12-01: header (photo or emoji, name, @username, privacy pill, Edit), stats row, segments Progress / Goals / Achievements (content from F6 and F2), couple card, gear.
- Settings F12-05 (a full screen, grouped): Account (email, password, @username, log out); Privacy and safety (privacy, sharing defaults, partner sharing, blocked people, my reports, safety centre); Notifications; Appearance; Your data (download, take a break, delete account); Help and feedback; About and legal; Owner dashboard (owner only).
- Privacy F12-06: Private account (turning it off asks Confirm "Make your account public?"); who can send me requests; show when I'm active; show my birthday; crew leaderboard; route privacy (hide the first and last 200 m by default, or 500 m); profile photo visible to crew only on private accounts.
- Sharing defaults F12-07: workouts, PRs, runs and challenge levels (each Ask / Always / Never) and "Show numbers by default".
- Account F12-08 > change email F12-09 (current password > new email > "Check your new inbox"; a pending banner until verified; cancel pending) and change password F12-10 (current, new with show/hide and strength text).
- @username F12-04: live availability, reserved names, 30-day cooldown, and a warning that the old handle becomes free.
- Your data F12-12: what's included, Download (readable text plus JSON), progress, done.
- Take a break F12-13: hides your profile from search and your posts from the feed, pauses notifications and reminders, friends see "Taking a break"; logging in again offers "End your break?".
- Delete account F12-14: step 1 what's deleted and what's kept, with "Download my data first" and "Take a break instead" > step 2 password and type DELETE > step 3 progress checklist (can't be closed; on failure: "Some data couldn't be deleted yet. We'll finish the next time you open KinnFit, or email us.") > step 4 "Your account is deleted" (signed out).
- Grace period decision: not offered. On Spark nothing can finish a scheduled deletion if the person never returns (no scheduled functions), so "deleted in 14 days" would repeat the broken promise fixed in v3.13.0 (PR-06). Instead: immediate deletion with safeguards, a reversible "Take a break", and a resumable delete. Revisit only if a free scheduled job is approved (ADR).
- Appearance F12-11: theme radio (Automatic, Light, Dark), notes that text size and reduced motion follow the phone.
- About and legal F12-15: Terms, Privacy, Community guidelines (in-app F14-04), licences, "What's new", version.
- Success: changes saved with clear confirmation; account changes verified.
- Cancel/back: unsaved edits ask "Discard changes?".
- Undo: removing the profile photo; turning private back on is instant (no confirm needed in that direction).
- Empty: no achievements > "Your achievements live here" with Add your first.
- Loading: skeletons; button spinners.
- Error: wrong password; email already in use; weak password; too many tries; network (inputs kept).
- Offline: account changes disabled ("Needs internet"); theme and local settings still work.
- Permission denied: camera or photos blocked > emoji avatar still available.
- Blocked user: n/a.
- Abuse: names word-filtered; reserved handles; username cooldown; photos crew-only on private accounts.
- End state: settings that match what the person chose; account and data under their control.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F12-01 | You | Profile hub (F12-G9) | Header (avatar 72 px, name, @username, privacy pill, Edit, gear), stats (streak, workouts this month, levels), segments Progress / Goals / Achievements, couple card | Edit; Settings; switch segment | default; taking a break; no achievements; loading | "Your achievements live here." |
| F12-02 | Edit profile | Identity basics | Photo or avatar (> F12-03), first name, @username row (> F12-04), date of birth with note, Save | Save | errors (name filter, required); unsaved changes | "Used for your targets and to confirm you're 18 or over." |
| F12-03 | Photo and avatar | Picture choice (F12-G6, F12-G7) | Preview, Upload photo / Take photo, crop (zoom slider plus buttons), emoji grid (named labels), colour swatches (named: "Lime", "Lavender"), Save, Remove photo | Save; Remove (Undo) | photo; emoji; cropping; permission denied; too large | "Your photo is shown to your crew. Others see your emoji or initial." |
| F12-04 | Change @username | Handle changes (F12-G8) | Current handle, new field with live check, cooldown info, Save | Save | available; taken; reserved; cooldown; offline | "Your old @username will be free for others to take." / "You can change it again on 28 Dec." |
| F12-05 | Settings | Findable settings (F12-G5) | Grouped rows with icons and current values ("Private", "Ask each time"), owner row (owner only), version | Open a row | default | |
| F12-06 | Privacy | Privacy controls (F12-G2) | Private account switch, who can send requests (radio), show when I'm active, show my birthday, crew leaderboard, route privacy (radio), links to Partner sharing and Blocked people | Toggles | default; going public (Confirm) | Confirm "Make your account public?" / "Anyone on KinnFit can see your posts and achievements. Photos, food and weight stay private." / "Make public" / "Keep private" |
| F12-07 | Sharing defaults | Control auto-sharing (F2-G1) | Workouts, PRs, runs, challenge levels: Ask / Always / Never; "Show numbers by default" | Select | default | "We never share food, weight, water or sleep." |
| F12-08 | Account | Account access (F12-G1) | Email (verified chip) > change, Password > change, @username, Log out | Change email; Change password; Log out | default; email change pending (banner with Cancel) | "Waiting for you to confirm new@example.com." |
| F12-09 | Change email | Safe email change | Step 1 current password; step 2 new email; step 3 "Check your new inbox" with resend countdown | Continue; Send link; Resend | wrong password; invalid email; email in use; too many tries; sent; verified | "We'll switch to the new email after you tap the link we send there." |
| F12-10 | Change password | In-app password change | Current password, new password (show/hide, strength text), Save | Save | wrong current password; weak password; saved | "Use at least 8 characters." / "Password changed." |
| F12-11 | Appearance | Theme | Theme radio group (Automatic, Light, Dark) with previews, notes on text size and motion, Add to home screen row | Select | default | "Text size and motion follow your phone settings." |
| F12-12 | Your data | Access request (PR-11) | What's included, format, Download, last export date | Download my data | preparing (progress); ready; error; offline | "Includes your logs, posts, comments, messages you sent, plans, Clubs and reports you filed." |
| F12-13 | Take a break | Reversible pause | What happens (bullets), Start break; returning state: End break | Start break; End break | active; ended | "Your crew will see 'Taking a break'. Your data stays safe. Log in any time to come back." |
| F12-14 | Delete account | Deletion done right (F12-G3, F12-G4) | Step 1 consequences plus Download first and Take a break; step 2 password and type DELETE; step 3 progress checklist; step 4 done | Continue; Delete my account; Cancel | step 1; step 2 errors (wrong password, text mismatch); deleting; partial failure (resumable); done; offline (disabled) | "This can't be undone. We delete your profile, logs, posts, comments, messages you sent, plans, Clubs you host, friends and partner link. Reports others made about you are kept for up to 12 months." |
| F12-15 | About and legal | Legal and version | Terms, Privacy, Community guidelines, Licences, What's new, version | Open | default | |

```mermaid
flowchart TD
  A["You tab"] --> B["F12-05 Settings"]
  B --> C["F12-06 Privacy"]
  C -->|Make public| D["Confirm"]
  B --> E["F12-08 Account"]
  E --> F["F12-09 Change email: password, new email, verify link"]
  E --> G["F12-10 Change password"]
  B --> H["F12-12 Download my data"]
  B --> I["F12-13 Take a break, reversible"]
  B --> J["F12-14 Delete account"]
  J --> K["Step 1: what goes, download first or take a break"]
  K --> L["Step 2: password and type DELETE"]
  L --> M["Step 3: deleting, resumable"]
  M --> N["Step 4: deleted and signed out"]
```

Spark notes: email change uses `verifyBeforeUpdateEmail` after re-authentication; password change uses re-authentication plus `updatePassword` (both free client SDK calls). Take a break sets a `break` flag on the public card and pauses the Worker status. Deletion writes `deleting: true` first so a failed run can resume (F1-10). Fix terms.html:47 to "You > Settings > Your data > Delete account".

### F13 Safety and moderation

**Purpose.** Make reporting and blocking quick everywhere, keep reporters informed, and give the owner a workable queue on the free plan.

**Current lifecycle.** A report sheet (title, quoted content, a privacy note and screenshot tip, 11 reason chips with child safety first, optional note, Send) opens from messages, comments, posts, stories, profiles, Clubs and Club chat, then shows a toast "Report sent". Block from the friend sheet, messages or the Club host menu; a Blocked list with Unblock. Owner dashboard: stat tiles, daily chart, feedback list, the 30 newest reports with Check content / Remove it / Close report (Close deletes), "Delete reports older than 12 months", and console steps for suspending an account.

**Gaps and loopholes.**
- F13-G1 Reporters get a toast and nothing more: no reference, status or outcome (app.js:4034). Reports have no status field, and "Close" deletes them (rules:395-401; CHANGELOG v3.12.1; app.js:2662).
- F13-G2 The Privacy Policy and Terms promise acknowledgement within 24 hours and resolution within 15 days (privacy.html:89, terms.html:53); the app never acknowledges anything.
- F13-G3 One reason list for every surface, missing "Hate or discrimination", "Self-harm or eating-disorder risk" and "Intimate images shared without consent" although the policies cover them (app.js:163); the child-safety reason gives no urgent guidance.
- F13-G4 Report and block are separate trips; nothing offers "Also block" after reporting.
- F13-G5 No duplicate check and no per-account report cap; `at` and other fields aren't validated (SEC-09, SEC-16).
- F13-G6 The owner queue shows the 30 newest reports with raw user ids, no filters, no priority and no timer (app.js:2670, 2690).
- F13-G7 The Blocked list shows "Someone" for people who aren't in the local cache (app.js:1416).
- F13-G8 Suspended people see a raw error (F1-G4); suspension stays in the Firebase console (a Spark limit).
- F13-G9 No in-app safety centre; emergency numbers and the Grievance Officer appear only in policy pages.

**Redesigned lifecycle.**
- Entry points: More menu on every item (P10); profiles; Clubs; group info; the block sheet's "Also report"; Settings > Privacy and safety (My reports, Blocked people, Safety centre); owner: Settings > Owner dashboard.
- Report flow: F13-01 reason (list adapted to the surface, urgent reasons first: Child sexual abuse or exploitation; Intimate images shared without consent; Threats or violence; Self-harm or eating-disorder risk; This person is under 18; Harassment or bullying; Hate or discrimination; Sexual content or nudity; Scam, money or selling; Pretending to be someone else; Body shaming; Unsafe health advice; Spam; Something else). Urgent reasons show a panel with 112, the cyber crime helpline 1930 and cybercrime.gov.in. > F13-02 details: what will be sent (quote), optional note, for chats "Include the last 10 messages" (explained, on by default), "Also block" > Send > F13-03: reference ("Report K7F2"), "Received now", "We review within 24 hours", links to My reports, Block and the Safety centre.
- My reports F13-04 and status F13-05: Received > In review > Action taken / No violation found > Closed, with dates and plain outcome text; "Withdraw report".
- Blocked people F13-06: names from a snapshot taken when blocking; Unblock with Confirm.
- Safety centre F13-07: emergency card, "Before you meet", how reporting works, Grievance Officer contact and timelines, guidelines.
- Owner: F13-08 dashboard (queue counts: Open, Overdue over 24 h, Urgent), F13-09 queue (filters, priority sort, search by reference), F13-10 review (reporter note, reported snapshot vs "Stored now", Remove content, set outcome, internal note, suspension steps with a copyable user id), F13-11 feedback inbox.
- Success: the reporter sees an instant acknowledgement and later an outcome; the owner closes with a recorded outcome.
- Cancel/back: closing a started report asks "Discard this report?".
- Undo: block (8 s); withdraw report is confirmed.
- Empty: My reports > "You haven't reported anything. Thanks for keeping KinnFit kind."; owner queue > "No open reports."
- Loading: skeletons. Error: "Couldn't send your report. It's saved here. Try again."
- Offline: the report is saved on the phone and sent when back online ("Will send when you're back online").
- Permission denied: n/a.
- Blocked user: P9 everywhere; the reported person is never told who reported them.
- Abuse: 20 reports a day per account; a duplicate report on the same item shows "You already reported this. We'll update you in My reports."; rules validate fields and time; urgent reasons sort to the top of the owner queue.
- End state: every report has a status the reporter can see; the owner keeps an audit trail for 12 months.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F13-01 | Report: reason | The right reason, fast (F13-G3) | Title per surface ("Report message"), quoted content, reason list (radio, urgent first), urgent panel, Next | Next; Cancel | default; urgent reason chosen; already reported | "If someone is in immediate danger, call 112. You can also report online at cybercrime.gov.in or call 1930." |
| F13-02 | Report: details | Context and block (F13-G4) | What we'll send (quote), note (1,000, optional), "Include the last 10 messages" (chats), "Also block Asha", Send report | Send report; Back | default; sending; failed (saved, Retry); offline (queued) | "Asha won't know you reported her." |
| F13-03 | Report sent | Instant acknowledgement (F13-G1, F13-G2) | Check icon, reference, timeline preview (Received now, Review within 24 hours, Resolution within 15 days), Block (if not yet), View my reports, Done | Done; Block; My reports | sent; queued offline | "Thanks. We got your report K7F2. We'll review it within 24 hours and update you in My reports." |
| F13-04 | My reports | Status list | Rows (reason, what was reported, date, status chip with icon) | Open | empty; list | |
| F13-05 | Report status | Outcome and timeline | Status timeline with dates, outcome text, what you reported, Withdraw report, Block, Safety centre | Withdraw (Confirm); Block | received; in review; action taken; no violation found; closed | "We removed the message and took action on the account." / "We didn't find a guideline violation. You can still block Asha." |
| F13-06 | Blocked people | Manage blocks (F13-G7) | Rows (name snapshot, blocked date), Unblock | Unblock (Confirm) | empty; list | Confirm "Unblock Asha?" / "She'll be able to find you and send requests again. You won't be friends again." |
| F13-07 | Safety centre | Help in one place (F13-G9) | Emergency card (112, 1930, cybercrime.gov.in), Before you meet tips, How reporting works, Grievance Officer (contact; 24 h acknowledgement, 15-day resolution), Community guidelines | Call 112; Open guidelines; Email the Grievance Officer | default | "You can report anything that feels wrong. Reports are private." |
| F13-08 | Owner dashboard | Health at a glance (F13-G6) | Stat tiles, queue counts (Open, Overdue, Urgent), daily active chart with table toggle, shortcuts | Open queue; Feedback | loading; error (rules not published) | |
| F13-09 | Owner: report queue | Work the queue | Filters (Open, Overdue, Urgent, Closed), priority then age sort, rows (reason, surface, age, status), search by reference | Open a report | empty; list; error | "No open reports." |
| F13-10 | Owner: report review | Decide and record | Reason, reporter note, reported snapshot vs "Stored now", context link, Remove content (Confirm), outcome (Action taken / No violation found / Need more info), internal note, suspension steps with copyable user id, Close | Remove; Set outcome; Close | content still there; already gone; removed; closed | "To suspend: Firebase console > Authentication > find the user id > Disable account." |
| F13-11 | Owner: feedback inbox | Read feedback | Type filters, rows (type, date, version, screen, text), Reply by email (only if allowed), Mark done | Reply; Mark done | empty; list | |

```mermaid
flowchart TD
  A["More menu on any item"] --> B["F13-01 Reason"]
  B --> C{"Urgent reason?"}
  C -->|Yes| D["Show 112, 1930 and cybercrime.gov.in"] --> E["F13-02 Details"]
  C -->|No| E
  E -->|Also block| N["Block applied"]
  E --> F{"Online?"}
  F -->|No| G["Saved on phone"] --> H["Sent when online"]
  F -->|Yes| H
  H --> I["F13-03 Received, reference shown"]
  I --> J["F13-09 Owner queue"] --> K["F13-10 Review"]
  K --> L["Outcome recorded"] --> M["Reporter sees it in F13-04 and gets an alert"]
```

Spark notes: reports gain `status`, `outcome`, `ref` and `updatedAt`; create requires `status == 'received'`, typed fields and `at == request.time`; only the owner may update `status`, `outcome` and `updatedAt`; "Close" sets `status: closed` instead of deleting (the 12-month purge stays). The reporter's app compares statuses on open and raises an in-app alert; an optional owner-written notification kind `report` needs the rules change in F11. Store a name snapshot with each block entry.

### F14 Feedback and support

**Purpose.** Make it easy to get help or send ideas, and to know what happens next.

**Current lifecycle.** Settings > Send feedback: type chips (Idea, Bug, Slow loading, Lost data, Stats, Something else), a label that adapts to the type, text (2,000), "You can email me about this" (pre-ticked), Send; 5 per day per device. Legal pages open as separate web pages.

**Gaps and loopholes.**
- F14-G1 "You can email me about this" is pre-ticked (app.js:1341); permission to contact must be opt-in.
- F14-G2 No message about what happens next, and no history of sent feedback, although the rules let people read their own (rules:403).
- F14-G3 The daily cap is per device, in local storage (app.js:4005).
- F14-G4 No help or contact screen in the app; the Grievance Officer and support email appear only in the policy pages.
- F14-G5 Legal links open new browser tabs and leave the app shell (app.js:657).

**Redesigned lifecycle.**
- Entry points: Settings > Help and feedback; "Report a problem" on error screens (F15-06, prefilled with the error code); Safety centre.
- Hub F14-01: 5-8 short answers (privacy, deleting your account, Club safety, notifications on iPhone, lost data), Contact support (email with a prefilled subject and app version), Grievance Officer card, Send feedback, Safety centre.
- Feedback F14-02: type chips, adaptive label, text, "Attach app details" (version, screen, online status; on, explained), "You can email me about this" (off), Send > F14-03 thank-you plus history (Received / Read).
- Legal F14-04: in-app viewer with back, last-updated date, contents links and 16 px text; "Open in browser".
- Success: feedback received and visible in history.
- Cancel/back: closing with text asks "Discard your feedback?".
- Undo: n/a. Empty: history "Nothing sent yet."
- Loading: button spinner. Error: the text is kept, Retry.
- Offline: queued ("Will send when you're back online"); answers and legal pages work from the cache.
- Permission denied, blocked user: n/a. Abuse: 5 a day per account.
- End state: the person knows their message arrived and how to reach a human.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F14-01 | Help and feedback | Help hub (F14-G4) | Answers (accordion), Contact support, Grievance Officer card, Send feedback, Safety centre | Open an answer; Email support; Send feedback | default; offline (answers cached) | "We reply within 24 hours." |
| F14-02 | Send feedback | Opt-in contact (F14-G1, F14-G3) | Type chips, adaptive label, text (16 px, counter), "Attach app details" with "What's this?", "You can email me about this" (off), Send | Send | default; text missing; sending; failed (kept); offline (queued); daily limit | "You've sent 5 today. Send more tomorrow." |
| F14-03 | Feedback sent | Close the loop (F14-G2) | Check, thanks, what happens next, history list (type, date, status) | Done | sent; empty history | "Thanks for helping us improve KinnFit. We read everything. If you allowed contact, we may email you." |
| F14-04 | Legal page | In-app legal (F14-G5) | Header with back, title, last updated, contents links, body (16 px, 65 characters wide on tablets), Open in browser | Back | loading; offline (cached copy) | |

```mermaid
flowchart TD
  A["Settings, Help and feedback"] --> B["F14-01 Hub"]
  B --> C["Answer"]
  B --> D["Email support or the Grievance Officer"]
  B --> E["F14-02 Send feedback"] --> F{"Online?"}
  F -->|Yes| G["F14-03 Sent and history"]
  F -->|No| H["Queued, sends later"] --> G
  B --> I["F14-04 Legal page in the app"]
```

Spark notes: the history reads `feedback` where `by == me` (already allowed). Move the daily cap into the user document. The support and grievance address needs the role mailbox (PR-08 owner step); copy shows "[support email]" until then.

### F15 System states

**Purpose.** One consistent behaviour for the app frame, loading, offline, feedback, errors and updates.

**Current lifecycle.** Splash (9 s fallback via an inline script), skeletons on Home and lists, a header sync pill ("Offline · saved on this phone" / "Saving..."), toasts (one slot; 2.8 s, or 5 s with an action), inline confirm tips in sheets, an error screen "Couldn't load KinnFit" with the raw message, a back-button guard, a midnight refresh, and a network-first service worker with no update prompt.

**Gaps and loopholes.**
- F15-G1 Pinch-zoom is still blocked by script: `gesturestart` and two-finger `touchmove` are cancelled (app.js:4413-4415), so the BUG-001 fix is incomplete.
- F15-G2 The whole `<main>` is an `aria-live` region (index.html:28), so screen readers re-announce every re-render.
- F15-G3 No "update available" prompt; a new version applies only on the next full load (sw.js), even in the middle of a workout.
- F15-G4 Toasts have one slot and last 2.8 s, or 5 s with Undo; a new toast drops a pending Undo (app.js:259, 2725).
- F15-G5 Offline is only a small pill (app.js:683); social actions then fail with generic toasts.
- F15-G6 The error screen shows raw technical messages (app.js:346, 3879).
- F15-G7 No state for the Spark daily read limit (50,000 reads); quota errors look like random failures.
- F15-G8 Splash removal relies on an inline script, which keeps `'unsafe-inline'` in the CSP (index.html:27; BUG-002).
- F15-G9 Reduced motion is handled per component, and the focus ring is missing on the chat textarea and several inputs (design-system review).
- F15-G10 Confirmations are mixed: some actions are instant, some confirmed inline, some offer Undo.

**Redesigned lifecycle (patterns P1-P13 in section 5).**
- App shell F15-01: tab bar per section 3.1; headers (tab root: large title; inner screens: back, title, up to two actions); safe areas; badges announced as full phrases ("Crew, 3 new") through one status region; a skip link to the main content for keyboard users; the sync indicator in the header (icon and text: Saving / Offline / Synced; tap explains).
- Loading F15-02: skeleton sets for Home, lists, chat, profile and map; after 10 s, "Still loading. Check your connection." with Retry.
- Offline F15-03: sticky banner (P6); "Back online. Syncing..." then "All changes saved".
- Snackbar F15-04: above the tab bar, up to two lines, 8 s with Undo (pauses on focus or touch), 4 s for information; queued.
- Confirm F15-05: the single destructive-confirm pattern (P2).
- Errors F15-06: field, section card (with Retry), full screen (friendly text, Retry, Report a problem, Log out), not found ("This post was deleted"), no access ("You're no longer in this group"), permission denied (P8). A short error code is shown small for support.
- Update F15-07: banner "A new version of KinnFit is ready" with Reload; held back during a live run, an active workout or a composer with text; otherwise applied on the next launch.
- Service busy F15-08: when Firestore reports the quota is exhausted: tracking keeps working offline-style, social features show a clear message.
- Empty F15-09: the shared empty-state pattern (P7).
- Pinch-zoom is allowed everywhere; `main` loses `aria-live`; one status region is used for announcements; one global reduced-motion rule; focus ring on every control including textareas.

| ID | Screen | Purpose (fixes) | Key components, top to bottom | Actions: primary; secondary | States to draw | Key copy |
|---|---|---|---|---|---|---|
| F15-01 | App shell and tab bar | Consistent frame (F15-G1, F15-G2) | Header variants, skip link, tab bar with Log button, badges, sync indicator, safe areas | Switch tab; Log | default; badges; hidden in full-screen flows; keyboard open (tab bar hidden); large text | "Skip to content" |
| F15-02 | Loading | Perceived speed | Skeleton sets (Home, list, chat, profile, map), slow message after 10 s | Retry (slow) | loading; slow; reduced motion (no shimmer) | "Still loading. Check your connection." |
| F15-03 | Offline | Honest offline (F15-G5) | Sticky banner, disabled reasons on actions, queued markers, back-online toast | Retry; Dismiss | offline; back online syncing; all saved | "You're offline. Logs save on this phone and sync when you're back." |
| F15-04 | Snackbar and undo | Reversible actions (F15-G4) | Message, Undo or action button | Undo | info; with Undo; queued; error | "Removed dal tadka. Undo" |
| F15-05 | Confirm dialog | One confirm pattern (F15-G10) | Title, consequence, destructive button, safe button, optional reason chips or checkbox | Confirm; Keep | destructive; neutral; with reason | "Cancel Sunday 5k?" / "Cancel Club" / "Keep Club" |
| F15-06 | Error states | Friendly errors (F15-G6) | Variants: field, section card, full screen, not found, no access, permission denied | Retry; Go back; Report a problem; Log out | each variant | "Something went wrong on our side. Your logs are safe on this phone. Try again." / "Code: unavailable" |
| F15-07 | Update available | Safe updates (F15-G3) | Banner with Reload and Later | Reload; Later | default; held during live flows | "A new version of KinnFit is ready. Reload to update." |
| F15-08 | Service busy | Spark quota state (F15-G7) | Banner or full-screen variant, what still works | Try again later | banner; full screen | "KinnFit is very busy right now. Tracking still works and will sync later. Crew and Clubs may not load for a while." |
| F15-09 | Empty state | Consistent empties | Icon or illustration, headline, help line, primary action | Primary action | per area | |

```mermaid
flowchart TD
  A["Any action"] --> B{"Needs the server?"}
  B -->|No| C["Saved on phone, sync indicator"]
  B -->|Yes| D{"Online?"}
  D -->|No| E["Disabled with reason, or queued"]
  D -->|Yes| F{"Result"}
  F -->|OK| G["Snackbar, Undo if reversible"]
  F -->|Error| H["Inline or card error with Retry"]
  F -->|Quota| I["F15-08 Service busy"]
  F -->|Gone| J["F15-06 Not available"]
  K["New version deployed"] --> L{"In a live flow?"}
  L -->|Yes| M["Wait until it ends"]
  L -->|No| N["F15-07 Reload banner"]
```

Spark notes: detect `resource-exhausted` errors for F15-08; move the splash timeout into a file (lets BUG-002 drop `'unsafe-inline'`); the service worker posts a message when a new version is waiting so F15-07 can show.

---

## 7. Bugs found during the audit

Not logged in `bugs/BUGS.md` (this task may only write this file). The lead should log them.

| ID | Severity | Where | Problem | Fix (see area) |
|---|---|---|---|---|
| B-01 | Medium (accessibility, store review) | app.js:4413-4415 | Pinch-zoom still blocked by script even though BUG-001 is marked fixed | Remove the gesture and two-finger touchmove blockers (F15) |
| B-02 | Medium (accessibility) | index.html:28 | Whole `<main>` is `aria-live`, so every render is announced | Remove it; use one status region (F15) |
| B-03 | Medium (data) | app.js:4073 | Food added from search lands on today while another day is shown | Use the shown date (F3) |
| B-04 | Medium (data) | app.js:4075 | Removing food on a past or planned day does nothing | Use the shown date (F3) |
| B-05 | High (safety, consent) | app.js:453-457, 1621; rules:199 | Anyone can force a friendship with `inv: true`, which the target's app auto-accepts | Inviter-created invite tokens (F7) |
| B-06 | High (privacy) | rules:56, 59; app.js:3790 | A linked partner can read the whole private profile and all day logs including GPS routes (wider than SEC-11 says) | Shared mirror of chosen categories (F10) |
| B-07 | Medium (misleading) | app.js:2839 vs 4115, 935 | Welcome says friends never see the numbers; rep-record posts and the crew list show numbers | New copy and sharing model (F1, F2) |
| B-08 | Low (misleading) | app.js:1353 vs 1687 | Delete-account copy says group messages stay; the code deletes them | New copy (F12) |
| B-09 | Low (store: deletion must be findable) | terms.html:47 | Points to "Progress > Delete account", which doesn't exist | New path (F12) |
| B-10 | Medium (DPDP) | app.js:6, 320, 3913 | No re-consent when the terms version changes | F1-18 |
| B-11 | Medium (store UGC) | app.js:163 | Report reasons lack hate, self-harm and intimate-image abuse | New reason list (F13) |
| B-12 | Medium (WCAG 2.2.2) | app.js:3647, 3708 | Stories auto-advance with no pause | Pause control; no auto-advance under reduced motion (F2) |
| B-13 | Medium (SEC-06 confirmed) | app.js:4030; rules:80 | Club invite notifications from different friends overwrite each other | Create-only, sender-specific ids (F11) |
| B-14 | Low (consent) | app.js:1341 | Feedback contact permission pre-ticked | Off by default (F14) |
| B-15 | Low | app.js:3840, 3802 | Couple accept toast points to a card that is never rendered | Couple card on You (F10) |
| B-16 | Low | app.js:2285 | Club footer still talks about fees paid to the host | Remove (F9) |
| B-17 | Low (CODE-01 leftovers) | app.js:339, 1981, 3577 | Retired nearby code still runs at login; starter task and Home empty state mention it | Remove (F1, F2, F6) |
| B-18 | Low | app.js:4344 | Blocking a Club host leaves you on their going list | Leave their Clubs on block (F9) |
| B-19 | Low | app.js:4266-4267 | A failed reaction isn't rolled back | Roll back with a message (F2) |
| B-20 | Low | app.js:234-244 | Suspended accounts see a raw error code | F1-10 |
| B-21 | Low | app.js:1445 | Message text lost when sending fails | Keep text, retry (F8) |
| B-22 | Low (data loss) | app.js:4149 | Routines silently capped at 12, oldest dropped | Clear limit and message (F4) |

## 8. PRD gaps and open questions

PRD gaps:
1. `docs/PRD.md` is the blank template: no `US-NNN` stories exist, so traceability here uses feature areas and gap IDs. Every screen maps to an area; no screen lacks one. Non-UI work with no screen: App Check, HSTS, CSP (BUG-002), dependency updates (SEC-15).
2. Stories needed per area, with Given/When/Then criteria taken from each "Redesigned lifecycle" block, plus the Firestore impact (several areas need rules changes: F7 invites, F8 group invites and plan validation, F9 Club split, F10 couple mirror, F11 create-only notifications, F13 report status). Any rules change means "Rules publish needed: yes".
3. Read budget: the new subcollections and checks (Club members, couple mirror, report status, invite tokens) add Firestore reads; the architect should estimate against the Spark limit of 50,000 reads a day.

Open questions for the owner (to add to the PRD's Open Questions):
1. Account deletion grace period: recommended "no" on Spark (section F12). Confirm.
2. Plan and Club reminders: calendar files, in-app and native local notifications only (free, recommended), or scheduled Worker push with a service-account credential (security trade-off, needs an ADR)?
3. Report outcomes: in-app status only (recommended first step), or owner-written notifications (rules change)?
4. Should public accounts exist at all? Recommended: keep them, but photos always crew only.
5. Crew leaderboard default: follow the workout-sharing choice (recommended) or always off?
6. Club history retention: 90 days with an owner purge (recommended)?
7. Area list for India: which cities to include first (a static list keeps it free)?
8. Role mailbox for support and the Grievance Officer (PR-08): copy uses "[support email]" until it exists.
9. "End group for everyone" needs a rules change (an `ended` flag). Approve?
10. Starter challenge: keep it at all, and if so, which tasks (engagement-only tasks are removed here)?

## 9. Pre-delivery checklist and skill searches

Checklist from `references/pro-rules.md`, applied to this spec (screens aren't drawn or built yet, so device checks are marked open).

| Item | Result | Note |
|---|---|---|
| Ran only relevant searches | Pass | 16 searches plus 3 retries, listed below |
| Reviewed quick-reference sections 1-3 | Pass | Added skip link, redundant entry (setup no longer re-asks name and date of birth), live badge phrases, gesture alternatives |
| Tested at 375 px and landscape | Not applicable yet | Verify in Figma and with `kinnfit-verify` |
| Reduced motion and largest text size | Pass (spec) / open (device) | Global rule specified; device check pending |
| Dark mode contrast checked separately | Pass | Both themes measured (section 2) |
| Touch targets 44 px and safe areas | Pass (spec) | Rules in sections 1, 3.1, 5 |
| No emoji as icons | Pass (spec) | Current app fails (F2-G11, F8-G12, F12-G9); fixed in spec |
| One icon family | Pass | Section 2 icon list |
| Official brand assets | Not applicable | No third-party logos; "Open in Maps" is text |
| Pressed state without layout shift | Pass | Transform scale plus tint |
| Semantic tokens only | Pass | Section 2 |
| Pressed feedback on all tappables | Pass (spec) | Within 100 ms |
| Shared timing tokens | Pass | 120 / 200 / 300 ms |
| Disabled states clear | Pass | Disabled with a visible reason |
| Focus order matches visual order, descriptive labels | Pass (spec) / open (build) | Verify with a screen reader |
| No gesture conflicts | Pass | Story tap zones vs pause, live-run lock, map and badge button alternatives |
| Primary and secondary text 4.5:1 in both themes | Pass | Lowest: faint on light page 4.7; light primary text on page fails (4.36), so `--primary-ink` is used there |
| Dividers and states visible in both themes | Pass with note | Decorative `--line` is under 3:1 and never the only cue; `--field-line` is 3.5-4.5 |
| Scrim measured against the real background | Open | Values set; measure per screen in Figma |
| Both themes tested | Open | Screens not drawn yet; tokens measured |
| Safe areas, scroll content not hidden | Pass (spec) | Bottom inset = tab bar plus safe area; scroll padding |
| Small phone, large phone, tablet | Open | Gutters and 560 px max width specified |
| 4/8 spacing rhythm | Pass | Section 2 |
| Readable long text | Pass | Legal and help text capped at about 65 characters |
| Decorative icons hidden; images have alt text | Pass | Optional photo alt text in F2-05 |
| Icon controls named with state | Pass | Section 5 P10 and screen rows |
| Form labels, hints, errors, error summary | Pass | P4 |
| Colour not the only indicator | Pass | Section 2 state rules |
| Sticky UI doesn't hide focus | Pass (spec) | Scroll padding under the header and above the tab bar |
| Drag and swipe alternatives | Pass | Badge editor, map pin, routines reorder, swipe actions, story navigation |
| Password managers and paste | Pass | Kept and required |
| Auto-advancing content can pause | Pass (spec) | Stories (F2-02); current app fails |

Skill searches run (query > top result > use):

| # | Query | Top result | Use |
|---|---|---|---|
| 1 | `"fitness social tracker mobile" --design-system --density 5` | Style Vibrant & Block-based; orange/green on slate; Barlow; avoid "static design, no gamification" | Style adopted; palette and fonts not adopted |
| 2 | `"bottom navigation tabs" --domain ux`, retry `"bottom nav limit items"` | Off-topic both times (sticky navigation) | Fallback to the built-in rule "bottom nav 5 items max" (SKILL.md priority table), not a database match |
| 3 | `"destructive action confirmation undo" --domain ux` | Confirmation Dialogs (High); Undo for Reversible Actions | P2, P3 |
| 4 | `"inline form validation errors" --domain ux` | Inline Validation; Focusable Error Summary (High); Preserve Input After Failed Submit (High) | P4 |
| 5 | `"empty state guidance" --domain ux` | Touch Target Size first (off-topic), Empty States second | P7 |
| 6 | `"offline state network error" --domain ux`, retry `"offline mode indicator"` | Error Messages must be announced; retry off-topic (focus states) | P6 is general guidance, not a database match |
| 7 | `"auto-playing carousel pause" --domain ux` | Auto-Rotating Content Controls (High) | Stories pause (F2) |
| 8 | `"dragging movements alternative" --domain ux` | Dragging Movements (High); Map Keyboard and Non-Drag Navigation | F5-09, F9-02, F9-09 |
| 9 | `"focus not obscured sticky" --domain ux` | Focus Not Obscured (Minimum, AA) | Scroll padding rule |
| 10 | `"touch target spacing" --domain ux` | Touch Spacing 8 px; Touch Target Size | Section 1 |
| 11 | `"accessible authentication paste" --domain ux` | Accessible Authentication (Critical); Never Block Paste | F1 |
| 12 | `"permission request context" --domain ux`, retry `"location permission prompt"` | Off-topic both times (stacking context, breadcrumbs) | P8 is general guidance, not a database match |
| 13 | `"reduced motion preference" --domain ux` | Reduced Motion (High); Map Camera Reduced Motion | Motion rules, map jumps |
| 14 | `"fitness energetic dark" --domain color` | Running and Cycling GPS palette (orange on navy) | Not adopted; supports dark hero blocks |
| 15 | `"geometric sans bold" --domain typography` | Outfit single family | Not adopted; Manrope stays |
| 16 | `"progress trend over time" --domain chart` | Line chart; stat card under 4 points; table fallback; line styles not hue | F6-02, F6-03 |
