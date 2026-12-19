# KinnFit v5.2.2 experience audit (18 Dec 2026)

Tested: `src/` at origin/main = v5.2.2 (merge of PR #35). Local rigs only. Nothing live was touched.

## 1. Executive verdict

| Area | Flow friction | One-line reason |
|---|---|---|
| Kin | Med | Fast (taps answer in under 20 ms), but 56 of 122 controls are under 44 px, "Clap" next to "Cheer", and admin tools are one tap from the feed |
| Club | Med | Segment order is the reverse of Kin, 19 filter chips at 32 px, map teardown throws an error |
| Create | Med | Sheet is 62% see-through so the feed shows through the buttons; "Challenge" and "Plan" do not do what they say |
| Track and loggers | Low | Every logger saves with Undo; workout finish is flat (no delight) |
| Chats | Low | Sends show at once and survive going offline; filter chips 30 px; empty Send does nothing |
| Profile and Settings | Low | Fast; Edit profile and Share are 28 px; Report/Block are plain buttons on profiles |
| Inbox | Med | 40 request pairs at 74x32 px; the same requests also live in Club › Crew |
| Sign-up / first run | High | An account with no saved profile and no date of birth on the phone lands on "Something went wrong" and cannot get out |

### Top 10 fixes by impact
1. F1 First run dead end: route a signed-in user with no `users` doc to the date-of-birth step before `claimCode()` runs (src/app.js:380-391, 458-469).
2. F2 Make admin/mentor in one tap with no confirm (src/ui4/p8.js:461-468).
3. F3 Sheets at 62% opacity (src/mono.css:965-966).
4. F4 Reduced motion makes every layout property animate (src/mono.css:246).
5. F5 "Clap for this" instead of "Cheer" (src/ui4/p8c.js:50).
6. F10 Requests in two places and 32 px Accept/Decline.
7. F7 Create › Challenge opens a leaderboard, not "create".
8. F8 Create › Plan drops you on the Chats list.
9. F12 Workout summary has no peak moment.
10. F17 Small targets: pills and segments at 28-34 px (src/mono.css:97, 118, 397, 449, 653).

Taps that could be saved: Create › Plan (2 taps), Inbox requests seen twice (1 visit), workout share (Share › Post = 2 taps; one "Share to crew" button = 1 tap).

## 2. How it was tested
- **Fake-data rig:** `node tests/load/serve.mjs 5183` (2,000 people, 150 friends). Playwright driving Edge/Chromium at 390 x 844.
- **Crawler:** breadth-first, presses each distinct control on a screen, replays the path from the tab before each press, records time to first DOM change, time to settle, the next screen, toasts and errors. Repeated controls (one per person or post) were pressed once per kind.
  Kin 120 presses, Profile/Settings 90, Club 110, Create 120, Track 36, Chats 50, Inbox 60: about 590 presses over 80+ screens and sheets, 3-4 taps deep.
  Delete, block, leave, remove, log out: opened to the confirm, not confirmed.
- **Emulator rig with real rules:** `firebase emulators:start --only firestore` + `node tests/load/emu.mjs 5182`, as alice (cheer, comment, new chat with Bob, offline send) and as two brand-new uids (first run).
- **Network:** 2 s delay on Firestore writes; network cut mid-send; slow 4G (150 ms, 1.6 Mbps) + 4x CPU for load.
- **Motion:** `document.getAnimations()` + computed timing on tab switch, sheets, page push, cheer, toast, story, normal and `prefers-reduced-motion: reduce`.
- **Sizes:** 390 x 844, 320 x 568, 844 x 390.
- **Contrast:** computed text vs. composited background on Kin, Track, Club and Create.

**Not covered, and why**
- Light theme: setting `kinn-theme=light` still renders the dark Monochrome look, and Settings has no theme control. Only dark could be judged.
- Run tracking peak (finish a run): the test browser has no GPS. Only Start run was pressed.
- Offline cold start: the service worker does not register on the mock rig (`!fb.isMock`, src/app.js:2796).
- Real phone haptics, iOS Safari, screen-reader speech (names and states were read from the accessibility tree), 200% text zoom.
- Push notification limits and quiet hours: the Worker was not read in this pass.
- Live-site checks (CSP beacon, HSTS, 404): re-checked from `src/_headers` and the file list only.
- One crawler run hung for 30 min. A download (monthly PDF) opened a browser tab and throttled the page's timers. Downloads were skipped after that. No other step timed out.

## 3. Findings table

| ID | Sev | Screen › control | What was measured | Methodology | Exact fix | File:line |
|---|---|---|---|---|---|---|
| F1 | Blocker | Sign-up / first open with no `users` doc (new uid on the emulator, no `kinn-dob` on the phone) | The app writes `users/{uid} {code, codeV:2}` with no dob. The rules refuse it (create needs dob, rules L126). `claimCode` then tries 8 more codes, refused at L482, and the user sees "Something went wrong · Code: unavailable" with Try again / Log out. Try again loops. Two codes were claimed twice in parallel, so boot runs twice. Seen on 2 of 2 new uids. | Nielsen #9 (recover from errors) | In boot, when `!u && !ls.get('kinn-dob')`, show the DOB/onboarding step and return. Call `claimCode()` only after the users doc exists with dob. Guard boot with a single in-flight promise so it runs once. | src/app.js:380, 391, 458-469 |
| F2 | High | Kin › Communities › post author › Options › Make admin (also Make mentor / Make ordinary member) | One tap made the member an admin. Toast "Rohan is an admin now." No confirm, no Undo. Reached from the Kin feed. | Nielsen #5 (error prevention) | Confirm: "Make Rohan an admin? Admins can remove posts, pin and add events." [Make admin] [Cancel]. Or keep one tap and add Undo to the toast for 5 s. | src/ui4/p8.js:461, 466-468 |
| F3 | High | Create sheet and every sheet and menu | Sheet background is rgba(26,27,31,0.62) plus blur. Feed text and photos show through the buttons (screenshot: "Evening Walks", "Mon … pm" behind Food/Workout). No fallback for reduced transparency or no blur. | WCAG 1.4.3, Aesthetic-Usability | `--kf-pop-glass: rgba(26,27,31,.92)`. Add `@media (prefers-reduced-transparency:reduce)` and `@supports not (backdrop-filter:blur(1px))` → `background:var(--kf-surface)!important`. | src/mono.css:965-966 |
| F4 | Med | Reduced motion, every screen | `*{transition-duration:100ms!important}` gives every element a transition. On tab switch, Profile and Account, margin, padding, border-radius, gap and min-height animated (12+ transitions per change). Reduced motion adds motion. | WCAG 2.3.3 | `*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}`, then add a 150 ms opacity fade only on `.sheet,.k-page,.kf-toast`. | src/mono.css:246 |
| F5 | Med | Kin › Communities and community feeds › reaction | Label "Clap for this" / "Take back your clap". Everywhere else it is "Cheer". | Jakob's law; owner rule "Cheer" | aria-label `Cheer` / `Take back your cheer`. | src/ui4/p8c.js:50 |
| F6 | Med | Club segment vs Kin segment | Kin: Crew · Communities. Club: Communities · Crew. | Jakob's law (consistency) | Same order on both: Crew · Communities. | src/ui6/nav.js (Club seg) |
| F7 | Med | Create › Challenge | Opens "Challenges": your levels and a crew leaderboard. Nothing to create. A new challenge is at Track › Challenges › Start a challenge, or Community › Start a December challenge. | Nielsen #2 (match) | Open "New challenge" from this tile, or rename it "Challenges" and move it out of "Together". | Create sheet |
| F8 | Med | Create › Plan ("Pick a chat, then make a plan") | Switches to the Chats tab list. You must find a chat, open it, then tap Make a plan: 2 extra taps. | Hick's law / Fogg ability | Open a friend picker sheet, then the plan form in place. | Create sheet |
| F9 | Med | Club › Show the map, then leave | Console error "AbortError: signal is aborted without reason" from destroyMap. 8 MapLibre warnings "Expected value to be of type number, but found null". Map took 453-548 ms to settle. | Nielsen #9 | Wrap `map.remove()` in try/catch; give null style values a default (`["coalesce", …, 0]`). | src/ui4/p5.js:191, 235 |
| F10 | Med | Inbox › Requests and Club › Crew | 40 Accept/Decline pairs, 74x32 and 75x32 px, side by side. The same requests also listed in Club › Crew with the same 32 px buttons. | Fitts's law; owner rule "one object, one place" | Requests live in Inbox. Club › Crew shows one row "40 requests ›". Buttons min-height 44 px. | src/mono.css:397 |
| F11 | Med | Profile of a stranger › Report (73x34), Block (65x34) | Plain buttons under "Send request". Block opens a confirm (good); Report opens the report sheet. | Owner spec: destructive actions only in menus | Move both into a "…" menu in the profile header. | src/ui4/p4.js:231 |
| F12 | Med | Workout › Finish › Workout summary | No animation (0 running animations), no confetti, title "Workout", no comparison with last time, no streak, half the screen empty. Share is 2 taps (Share › Post). | Peak-End rule, Hooked (variable reward) | Show a one-time 600 ms ring or confetti (opacity-only under reduced motion), the best set or a PR ("+5 kg on bench"), the streak, and one "Share to crew" primary button. `confetti` already exists in app.js. | workout summary view |
| F13 | Low | Kin and Club › Crew/Communities segment | 158x28 px | Fitts's law | min-height 44 px | src/mono.css:118 |
| F14 | Low | Pills everywhere: suggestion Add 128x34, Join 60x32, Going? 70x28, community chips 32 px, Message 103x28, Nudge 88x28, In your crew 121x28, Edit profile 92x28, Share 82x28 | under 44 px | Fitts's law | `.kf-pill,.kf-btn--small{min-height:44px}`, or keep the 32 px look and add `::after{inset:-6px 0}` | src/mono.css:97, 449, 653, 721 |
| F15 | Low | Kin › post › Cheer 90x36, Comment 42x36; Don't suggest 36x36; Add to your story 18x18 | under 44 px | Fitts's law | Cheer/Comment 44 px tall; Don't suggest 44x44 hit area; story "+" badge: make the whole "Your day" ring the add target | |
| F16 | Low | Club › Filters sheet (19 chips), Chats filters (All 39x30 …), Notification settings (1 hour, Until tomorrow, None, One, Two), Sleep quality chips, Run kind chips | 30-32 px tall | Fitts's law | 44 px | |
| F17 | Low | Profile › Share; Club › Crew › My code › Share my link | No visible response within 3.5 s in desktop Chromium (no toast, no sheet). | Doherty threshold | If `navigator.share` is missing or rejects, copy the link and toast "Link copied". | |
| F18 | Low | Chats › chat › Send with an empty box | Button enabled; pressing it does nothing. | Nielsen #1 | `disabled` until there is text or a photo. | |
| F19 | Low | Help › support email link 169x15; Before you meet › "112" 26x18 and "community guidelines" 154x18 | under 24 px tall | WCAG 2.5.8 | Make them full rows (44 px). | |
| F20 | Low | Confirm wording | Community post: "Remove this post?" with buttons "Delete" / "Keep". Own post: "Delete this post?" "Delete post" / "Keep post". | Consistency (several names, one action) | One verb per object: "Delete post?" [Delete post] [Keep post]. | |
| F21 | Low | Closing a sheet opened from a profile | Focus goes to BODY, not back to the button that opened it. | WCAG 2.4.3 | Save `document.activeElement` when a sheet opens and focus it on close. | |
| F22 | Low | Tab switch and page push | 0 ms: no transition. | Owner motion spec (150 ms cross-fade) | 150 ms opacity on the page container. | |
| F23 | Low | Kin › your own identity | Header avatar "LT", story "L", own post avatar "Y" (from "You"). | Consistency | Use your initials on the avatar; "You" only as the name text. | src/ui4/discover.js:135 and feed post head |
| F24 | Low | Create › Event › Before you host | Native checkbox 13x13 px (its label is 56 px tall, so it works). | Fitts's law | Style it as a 24 px box inside the 44 px label row. | |
| F25 | Low | Landscape 844x390 | The floating tab bar (62 px) and the header, stories and segment leave 114 px of feed. Inactive tab labels are grey on the photo through the glass. | Fitts / WCAG 1.4.11 | Hide stories in landscape or let them scroll away; solid tab bar when `(max-height:430px)`. | src/style.css:1808, 2350 |
| F26 | Low | Create sheet labels | "Communi…", and two tiles truncated at 390 px. | Nielsen #6 | Short labels: "Group" or wrap to two lines. | |
| F27 | Low | Chat offline | Message shows at once and is sent when back online (good). An "Offline" banner shows, but the message has no "waiting" mark. | Nielsen #1 | A small clock icon on unsent bubbles. | |

Already known and re-measured (no new ID): one post copied to crew and communities (the workout share sheet still lists your communities as targets); Kin › Communities shows community posts, events and challenges; events and suggestions in many places; CSP `connect-src` has no Cloudflare Insights host (`src/_headers`); no HSTS line in `src/_headers`; no `404.html`; first load is slow (below); choice chips now report `aria-pressed` (Sleep, Run kind, Filters all have it), so that item looks fixed.

## 4. Per-area sections

### Kin
- **Flow:** open → feed at 869 ms locally. Cheer is optimistic (pressed state in under 150 ms with a 2 s write delay). Comment shows in under 150 ms with a 2 s delay.
- **Buttons:** 122 controls on screen, 56 under 44 px. Main misses: segment 28 px, Cheer 36 px, Add 34 px, Don't suggest 36 px, story "+" 18 px.
- **Motion:** cheer 240 ms; no tab cross-fade.
- **Edge cases:** admin actions from the feed (F2); "Clap" (F5).
- **Retention:** first cheer has no extra reward; show a one-time "First cheer sent" chip.

### Club
- **Flow:** Communities list, Filters, community page (Feed/Events/About/Chat/Members). Join gives a toast; "Request to join" gives "Request sent."
- **Buttons:** chips 32 px, tabs 34 px, Chat/Members 32 px, Filters and Map icons 34x34.
- **Performance:** map 450-550 ms and an error on leave (F9).
- **Retention:** the challenge card on community pages is a good prompt; make Join 44 px.

### Create
- **Flow:** 14 tiles. Post/Story open the camera; loggers open in under 20 ms.
- **Problems:** see-through sheet (F3), Challenge (F7), Plan (F8), truncated labels (F26).
- **Motion:** sheet 240 ms cubic-bezier(0.2,0,0,1); scrim 200 ms to 38% (spec 300 ms, 50%).

### Track and loggers
- Water, Sleep, Weight save with a toast and Undo. Sleep "Clear this night" has Undo. Food date strip 43x48 (1 px short). Workout: "2 sets are not ticked" check before finishing (good). Summary lacks a peak (F12). Track ring fills in 600 ms.

### Chats
- New message › Bob creates the chat and opens it (emulator, rules allowed it). Offline send shows at once and syncs on reconnect (F27). Filter chips 30 px. Empty Send (F18).

### Profile and Settings
- Every settings row opens in under 10 ms. Log out, Delete account and Delete post all confirm. Take a break toggles with a toast. Switches have names. Edit profile and Share 28 px (F14).

### Inbox
- Mark read gives "All caught up." 40 request pairs at 32 px (F10). Each alert's "More" opens a sheet with Mark as unread.

### Sign-up
- The new-user path from a missing profile dead-ends (F1). The normal sign-up screens (ui6/start.js) were not walked in this pass.

## 5. Measurements appendix

**Load (fake rig, localhost)**
| Run | First contentful paint | Feed cards | Requests | Transfer |
|---|---|---|---|---|
| Fast, cold | 144 ms | 869 ms | 83 (76 JS) | 1,966 KB decoded, 1,557 KB JS |
| Fast, repeat | 88 ms | 591 ms | 82 | same (rig sends no-store) |
| Slow 4G + 4x CPU, cold | 3,672 ms | 12,374 ms | 83 | 1,990 KB (rig sends no compression; live is smaller) |
- Long tasks: 133 ms at 306 ms and 61 ms at 791 ms. CLS 0.0205 (skeleton block at 587 ms); 0 after that.
- Biggest files: app.js 298 KB, style.css 228 KB, mono.css 126 KB, p2.js 77 KB, p8.js 64 KB, p5.js 62 KB, p4m.js 58 KB, start.js 52 KB.
- Fix for the known slow load: load `style.css` only for screens that still need it or merge the used rules into mono.css; lazy-import p2/p5/p8 on first use of those tabs.

**Per-control response (crawler)**
- Time to first visual change: 0-20 ms for almost every control; slowest Chats › club chat rows 101-111 ms, challenge Join 94-98 ms.
- Time to settle: under 300 ms everywhere except Show the map (453-548 ms) and the timer (ticks by design).

**Motion**
| Transition | Duration | Easing |
|---|---|---|
| Sheet in | 240 ms | cubic-bezier(0.2,0,0,1) |
| Scrim | 200 ms | ease, to 38% |
| Page push / tab switch | 0 ms | none |
| Cheer | 240 ms | cubic-bezier(0.2,0,0,1) |
| Press | scale .97, 100 ms (src/mono.css:46) | |
| Track ring | 600 ms | cubic-bezier(0,0,0.2,1) |
| Story bar | 6,000 ms | linear |
| Reduced motion | sheet becomes a 100 ms fade (good); every other property gets a 100 ms transition (F4) | |

**Targets under 44 px (390 x 844):** Kin 56 of 122 (55 under 40). Club 9 kinds, Filters 19, Inbox 80+ (request buttons), Chats 4 chips, community page 7.

**Contrast:** no text below 4.5:1 on solid backgrounds on Kin, Track, Club or Create (dark). Failures come from see-through surfaces (F3, F25), which a static check cannot score.

**Sizes:** 320 x 568 and 844 x 390 have no page-level horizontal overflow (only the rails scroll, by design).
