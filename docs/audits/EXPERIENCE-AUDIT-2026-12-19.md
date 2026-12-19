# KinnFit v5.3.1 experience audit, part 2: is each flow well designed? (19 Dec 2026)

Tested: `src/` on main = v5.3.1, on local test copies of the app only. Nothing live was touched. No code was changed.
Screenshots are in `docs/audits/img-2026-12-19/` (file names are given next to each finding).

---

**Figma, now vs proposed (10 screens side by side):** https://www.figma.com/design/UBrNRxSF3NggnoD9L5uApe

## 1. Summary: the plan, from a product designer's point of view

**Overall score: 6 / 10.** The app is fast, stable and safe, and the gym logger is genuinely good. It feels cluttered
and flat for three reasons:

1. **The same thing appears in many places.** I found 26 things that exist two to six times (section 4). Every copy adds
   one more choice, so the screen feels busy even when each copy is fine on its own.
2. **The everyday job, logging food, takes too many taps.** Three foods you eat every day take **14 taps** and **9 screen
   changes**. Repeating last week's workout takes **3 taps** to start, and then one tick per set. Food has no "repeat"
   shortcut on its main path, and no one-tap add.
3. **Nothing rewards you.** The v5 Monochrome look turned every "good" colour into the same white (`--kf-success` and
   `--kf-warning` are both `#EDEEEF`, src/mono.css:26). A 180-day streak (a big deal) sits in a plain grey card on the
   second segment of Track. It does not appear on Kin or on Today. People come back for streaks, friends and small wins.
   KinnFit has all three, but they are hidden.

### What to do first, and why (in this order)

| # | Change | Why first | Effort |
|---|---|---|---|
| 1 | **Rebuild food logging like the gym logger** (section 6): the meal is picked from the time of day; the top of the sheet offers "Same as yesterday's breakfast" in one tap; a real one-tap **+** on recent and frequent foods; − / + steppers on each logged row; you stay on the sheet until **Done**. | Food is the most frequent log. It goes from 14 taps to 3–6. This change gives the biggest visible difference. | Big (3–4 days) |
| 2 | **Put the streak and today's progress at the top of Kin** as one compact strip: flame + "181 days", today's ring, and a "Log" button. Remove the separate "Your day" card and the weekly recap card from the feed. | The streak is the reason to come back tomorrow. Today it is two taps deep. | Medium (1 day) |
| 3 | **Bring back one reward colour** for wins only: goal reached, new best, streak, first cheer. Keep everything else monochrome. | It gives the "kick" at low cost. Owner decision, because it changes the v5 Monochrome rule. | Small (0.5 day) |
| 4 | **Cut the Create sheet from 14 tiles to 8** (one Camera tile instead of Post and Story, and no Timer, Event or Community tiles, because each already has a home). | Hick's law: fewer choices make the choice faster. The sheet is the app's front door. | Small |
| 5 | **Remove the duplicate copies** listed in section 4, one per object (Settings: "Your data", Safety centre twice, empty "Units and display"; People you may know in two tabs; the weekly recap built twice). | The owner's rule: one object lives in one place. Removing the copies makes every screen calmer. | Medium, many small edits |
| 6 | **Fix lone left-aligned buttons**: the food meal "Add" pills, the Club › Crew "Add more" pills and the orphaned "Invite link" pill, the onboarding "Start a community" button that wraps to two lines. Use full-width rows or equal-width button pairs. | This is the "half the screen is empty" complaint. It is visible on every visit. | Small |
| 7 | **Group creation**: a sticky "Create group (3)" button, a search box over the friend list, and the name asked last. | Today the Create button sits about 1,600 px below the fold, under 40 friends. | Small |
| 8 | **Inbox**: collapse 40 friend requests into one "Friend requests · 40 ›" row with the first three faces, and make Accept and Decline 44 px. | Today the requests push every other alert off the screen. | Small |
| 9 | **Onboarding**: ask only date of birth and goal up front, and ask for body details later, inside the first food log. Never show a "Pick at least one" step with nothing to pick. Make the step count honest. | A new user's first 2 minutes decide whether they stay. | Medium |
| 10 | **Chat**: your own bubbles in a different shade from theirs, and timestamps grouped (not one under every message). | Jakob's law: every chat app people know does this. | Small |

### What the last audit missed, and why
The 18 Dec audit was a **checklist audit**: it pressed every button and asked "does it work, is it big enough, is it
fast?" Almost everything passed. So the fixes (v5.3.0 and v5.3.1) were small: sizes, wording, one crash, sheet opacity.
They are real fixes, but none of them changes how a flow **feels**. That audit never asked:
- *How many taps does the most common job take, compared with the best app for that job?* (food: 14 vs about 3 in
  MyFitnessPal "Quick add from recent")
- *Does this control exist somewhere else too?* It found 2 duplicates. This pass finds 26.
- *Is there a reason to come back tomorrow, and can you see it?*
- *Where does the eye land first, and is that the right thing?*

Several items from that audit are still open and measured again here: Accept/Decline 32 px, Cheer 36 px tall, Edit
profile / Share 28 px, the Create sheet's "Communit/y" label. Fixed since then: tab cross-fade (now 150 ms), Create ›
Plan (now opens a friend picker), sheet opacity (0.62 → 0.84), and requests in Club › Crew (now one row).

---

## 2. The six core jobs

Tap counts were measured in the test copy at 390 x 844. "Tap" means a press. Typing is counted separately.

| Job | New user | Regular user | Score | Where you hesitate |
|---|---|---|---|---|
| 1a. Log a workout | Create › Workout › Start empty › Add exercise › search › pick › type kg/reps › tick › Finish: **9 taps + typing per exercise** | Create › Workout › **Repeat last** › tick each set › Finish: **3 taps + 1 per set** | **8** | Six bin icons sit next to the ticks (gym-2.png) |
| 1b. Log food (3 items) | Create › Food › Add breakfast › type › pick › Add, three times: **14 taps + 3 typings** | Same, with Recent: **14 taps**. With "Copy a meal": 8 taps | **4** | Search opens on an empty "All" tab. The **+** on each row looks like one-tap add but opens a sheet. You choose the meal twice. The confirm is a small "Add" link at the top right. After each add you are sent back. |
| 1c. Log water | Create › Water › + : **3 taps** | same | **9** | 75 % of the screen is empty (create-water.png) |
| 1d. Sleep | Create › Sleep › times › quality › Update: **4–5 taps** | same | **7** | Quality chips are 32 px |
| 1e. Weight | Create › Weight › type › Update: **3 taps + typing** | same | **8** | Date shows as `19-12-2026`, while the rest of the app writes "Sat 19 Dec" |
| 2. Add a friend | Kin › People you may know › **Add: 1 tap** (gives a toast "Request sent…", card leaves; first change in 19 ms) | To find one named person: Club › Crew › type in search › pick › Add: **3 taps + typing** | **6** | There are **seven** ways to add a friend (section 4). The search box and "Add by @username" do the same thing. |
| 3. Talk 1-to-1 | Chats › New message › pick friend: **3 taps** | Chats › row: **2 taps** | **7** | Your bubbles and theirs are the same grey. Every message has its own time stamp (chat-1to1.png). |
| 4. Create a group | Chats › New message › New group › type name › tick friends › **scroll about 1,600 px** › Create and invite | same | **4** | No search among 40 friends. The button is not sticky and is enabled with 0 friends picked (it then shows an error). (group-1.png) |
| 5. Join a community | Club › card › Join community › Agree and join: **3 taps** | same | **7** | The join sheet repeats the house rules and "Members see" text already on the page. Two toasts appear ("You joined the community." and "You joined Evening Walks."). The sheet says "claps". |
| 6. First 2 minutes | DOB, goal, sex, height, weight, activity (**10 inputs**) › "Join a community, pick at least one" with nothing to pick and **Continue disabled with no reason** › Skip › "Find your crew" (a 4th screen after "Step 3 of 3") › Go to Kin › Kin is all prompts: "Your day", "Fill your crew", People you may know, "Communities to join" | n/a | **5** | No "aha" moment: nobody to see, nothing logged, no reward. (new-1.png, new-3b.png, new-6-kin.png) |

**Simplest design for each job**
1. **Log:** every logger works like the gym logger: last time prefilled, tick to confirm, steppers to adjust, stay until
   Done. Food details are in section 6.
2. **Add friends:** one "Add friends" page (Club › Crew header), with one search box for names and @usernames, then
   People you may know, then "Invite with link / Show my code" as two equal buttons. Remove the other entry points, or
   make them links to this page.
3. **Talk:** own bubbles in `--kf-surface-3` (#1F2024) with a 1 px `--kf-line-strong` edge; theirs in `--kf-surface`
   (#111214). Show a time only when there is a gap of 5 minutes or more, centred, 12 px.
4. **Group:** pick friends first (with search and a sticky "Next (3)" button), then the name and Create. That is the same
   pattern as WhatsApp and Instagram.
5. **Join:** pressing "Join community" joins at once, with a toast that has Undo. Show the rules once, on the page above
   the button, with "By joining you agree…" under it. One toast only.
6. **First 2 minutes:** DOB (legal) and goal, then straight to Kin with **one** card: "Log your first meal: tap what you
   had for breakfast" showing 8 common Indian breakfasts as one-tap chips. The calorie plan asks height and weight the
   first time it is needed. Celebrate the first log (section 8).

---

## 3. Screen-by-screen inventory

Verdicts: **Keep**, **Merge** (fold into another control), **Move**, **Remove**. Sizes are width x height in px.

### Header (every tab)
| Control | What it does | Verdict |
|---|---|---|
| Profile avatar "LT" 44x44 | Opens Profile | Keep |
| Inbox bell 44x44 | Opens Inbox | Keep |
| Club: Search 44x44; Track: History (calendar) 44x44; Chats: New message 44x44; Club › Crew: My code 44x44 | Tab-specific actions | Keep Search and New message. **Remove** Track › History (Progress has a calendar and Workout has History). **Remove** Crew › My code from the header (there is already a "My code" row on the same page). |

### Kin › Crew (kin-crew.png)
15 controls, 4 cards and 66 words above the fold.
| Control | What it does | Verdict |
|---|---|---|
| Stories row: "Your day" + 8 friends, 44x44 hit area each; "Add to your story" badge **18x18** | Open story / camera | Keep; make the whole "Your day" ring the add target |
| Crew / Communities segment, 158x28 | Switch the feed | Keep; 44 px tall |
| "Your week" card: close 44x44, "Include my weight change" switch, "Share my week" 287x34 | Weekly recap | **Move** to Track › Progress (it already has "Your last 7 days", built separately). Kin should lead with friends, not your own stats. |
| Post: author, "More options" 44x44, Cheer **90x36**, Comment **42x36** | Cheer, comment, menu | Keep; Cheer and Comment 44 px tall |
| People you may know rail: Add 128x34, "Don't suggest" 36x36 | Send request | Keep here **or** in Club › Crew, not both (keep on Kin, where it gets seen) |
| Show more | Next page of posts | Keep (or infinite scroll) |

### Kin › Communities (kin-top.png)
21 controls, 6 cards and 71 words above the fold. It holds a challenge card (Join 60x32), "This week" events (Going?
70x28), and community posts with a community chip each (120x32).
Verdict: **Merge**. The same events and challenges are in Club and on each community page. Keep only the posts from your
communities here, and one row "2 events this week ›" that opens Club.

### Club › Communities (club.png)
| Control | What it does | Verdict |
|---|---|---|
| Location pill "Indiranagar, Bengal…" 192x36 (text cut off) | Change area and distance | Keep; show the area only, and let it wrap |
| Filters 34x34, Map 34x34 | Filter sheet / map | Keep; 44x44 |
| Chips row "Jayanagar Runners", "Iron Temple Crew", … 32 px | Shortcuts to **your** communities | **Remove**. They look like filters but they open communities you already joined. Put "Your communities" as a small list at the top instead. |
| Community cards 390x269 with a 195 px grey placeholder and a small icon | Open a community | **Fix**: without a cover photo, use a 72 px row (icon, name, meta, next event). That shows 7 communities per screen instead of 2. The cards also start at x = −8 while the chips start at x = 28, so the left edges do not line up. |
| Start a community / Host an event 156x44 | Create | Keep (this is their single home; remove them from the Create sheet) |

### Club › Crew (club-crew.png, club-crew-2.png)
| Control | What it does | Verdict |
|---|---|---|
| Search "Name or @username" 319x44 | Find people | Keep (the one search) |
| "40 friend requests" row | Opens requests | Keep, but point it to Inbox › Requests (one home) |
| Crew rows with Message 44x44 or Nudge 44x44 (flame icon) | Chat or nudge | Keep; the Nudge icon is a flame, which is also the streak icon. Use a hand-wave icon and the label "Nudge". |
| See all 40 | Full list | Keep |
| "Add more": Add by @username, My code, Invite link (pills, left edge x = 44 while the heading is at x = 28 and rows at x = 12; "Invite link" alone on a second line) | Add friends | **Merge**: "Add by @username" does the same as the search box, so remove it. Keep "Invite link" and "My code" as two equal-width 44 px buttons in one row. |
| People you may know | Same rail as Kin | **Remove** here (keep on Kin) |

### Create sheet (create-sheet.png)
14 tiles in three groups. The Log rows leave the right side empty ("Activity, Weight, Timer" then a gap), and the label
"Community" still wraps to "Communit / y".
| Tile | Verdict |
|---|---|
| Post, Story | **Merge** into one "Camera" tile. Both open the same camera, which has a Post / Story switch (post-1.png). |
| Water, Food, Workout, Run, Sleep, Activity, Weight | Keep (7) |
| Timer | **Remove**. Workout already has Interval timer and Rest timer (gym-1.png). |
| Plan | Keep (it now opens a friend picker, good) |
| Event, Community | **Remove**. Their home is Club ("Host an event", "Start a community"). |
| Challenge | **Move** to Track › Progress › Challenges (where challenges are shown) |
Result: Camera, Water, Food, Workout, Run, Sleep, Activity, Weight, Plan = 9 tiles, in a 3x3 grid with 104 px tiles
(no empty cells, no wrapped labels).

### Food logger (food-1.png, food-2-add.png, food-5-portion.png, food-copy.png)
| Control | What it does | Verdict |
|---|---|---|
| Close 44x44, Pick a date 44x44, 7-day strip 43x48 (tomorrow can be picked) | Date | Keep the strip, remove the calendar icon (the strip and "Copy" cover it); grey out future days |
| Summary card (ring + calories/carbs/fat) 328x124 | Totals | Keep |
| "Search food" 328x48 | Opens search for the time-of-day meal | **Merge** with the meal Add buttons (both open the same search) |
| "Add breakfast / lunch / snack / dinner" pills 120–147 x 36, left-aligned, about 60 % of the row empty | Opens search for that meal | **Replace** with full-width meal rows (see section 6) |
| "Same as yesterday" link (only when the meal is empty and yesterday had entries) | Copies yesterday's meal | **Promote** to the main one-tap action |
| "Copy a meal or day" | Sheet with 3 chip groups | Keep as an advanced option at the bottom |
| Search page: Back **and** Cancel; tabs All / Recent / Favourites / My foods (40 px); "Add your own dish", "Quick add calories" | Find food | Remove Cancel (Back is enough). Open on Recent, or show "Recent and frequent" under the box while it is empty. |
| Result row (292x56) + decorative **+** | Opens the portion sheet | Make the **+** a real 44x44 button that adds 1 portion at once (toast with Undo). The row still opens the portion sheet. |
| Portion sheet: − 48x48, amount, + 48x48, meal chips **30 px**, "Add" **38x44 text link** at the top right | Choose amount and confirm | Remove the meal chips when you came from a meal. Put a 52 px full-width "Add to breakfast" button at the bottom. |

### Workout (gym-1.png, gym-2.png)
Keep the structure. Fix: the per-set delete (32x32) sits 12 px from the set tick (24x24). Move delete to a swipe or the
set's menu, and make the tick 44x44. Add a "Finish" summary with a peak moment (from the 18 Dec audit, still open).

### Water, Sleep, Weight, Activity, Run, Timer
- **Water** (create-water.png): − / 8 of 8 / + and a Today/Yesterday switch. Keep. Use the empty space for "+250 ml /
  +500 ml / bottle 1 L" quick buttons.
- **Sleep**: two time fields, 5 quality chips (32 px), Update, "Clear this night". Keep; chips 44 px.
- **Weight** (create-weight.png): 7-day average card, date (`19-12-2026` format), weight, private note, Update, recent
  weigh-ins. Keep; show the date as "Today, Sat 19 Dec".
- **Activity**: 10 type chips, 3 duration chips, minutes field, 3 intensity chips, all 32 px. That is 16 choices
  (Hick's law). Show the last 3 types used first, and the duration chips at 44 px.
- **Run**: type chips (30 px) and a large 88x88 Start. Keep.
- **Timer**: Stopwatch / Countdown, Start / Reset, Cancel. **Remove from Create.** It stays reachable inside Workout.

### Track › Today (track-top.png)
10 controls, 1 card and 39 words: the calmest screen in the app. Week dots, "2/4 Good start" ring, Goals (Workout, Move,
Water, Protein) with + buttons, Edit.
Verdict: Keep. Add the streak here (flame + days) next to the ring. Show "Calories 120 / 2,270" as a goal row (calories
appear only inside the food logger today).

### Track › Progress (progress-1.png)
15 controls and 100 words above the fold; the page is 2,732 px long. Streak card, Trends (5 metric chips + 4 range
chips), Personal records, Challenges, Monthly report, Birthday goal, Achievements, month calendar, "Your last 7 days".
Verdict: too much on one page. Keep Streak, Trends and Personal records at the top. Put Monthly report, Birthday goal and
Achievements behind a single "More" row. "Your last 7 days" is the Kin "Your week" card built a second time (src/app.js:1608
vs src/ui4/feed.js:72), so keep one.

### Chats (chats.png, chat-1to1.png)
Search 319x48, filter chips All / Friends / Groups / Communities (30 px), chat rows 58 px, New message.
- Keep. Chips 44 px.
- A chat has Back, name and "Moved yesterday", Plan (calendar) 44x44, Options 44x44, photo +, Message box (16 px, good),
  Send.
- "New message" page has New group, **"Coming up: Plans and events you're in"** (wrong place: it is not a message), and the
  friend list. Move "Coming up" to Club, where events live.

### Inbox (inbox.png)
"Mark read" 70x36, chips All / Requests · 40 / Mentions (30 px), then 40 rows of Decline (75x32) / Accept (74x32) on
"All". Each name is cut off ("Wants to be frien…").
Verdict: on All, show one row "Friend requests · 40 ›" with three faces, then the alerts. Accept and Decline 44 px tall.
The back arrow and chips start at x = 44 while the list starts at x = 12, so line them up at 16.

### Profile (profile.png)
Back, @username, **Settings icon drawn as a sun** (src/ui4/icons.js:40), avatar, name, 4 numbers (posts, crew, **181**
day streak, level), Edit profile 92x28, Share 82x28, post grid.
- The streak here says **181**. Track › Progress says **180-day streak** on the same day. Use one source.
- Use a gear icon for Settings. Make Edit profile and Share 44 px tall and equal width (2 x 163 px).

### Settings (settings sheet and set-*.png)
| Row | Inside | Verdict |
|---|---|---|
| Account and security | Change email, password, @username, Log out, **Your data: Download my data, Take a break, Delete account** | Keep; **remove the "Your data" block** (it is also its own row) |
| Goals and targets | Plan (Gentle / Steady / Faster); **"All settings" (top) and "Back to Settings" (bottom)**; old styling (src/app.js:948) | Keep one back control |
| Body and BMI | BMI, "Edit height & weight" | **Merge** into Goals and targets ("Body and plan") |
| Privacy and safety | Privacy checkup, Safety centre, My reports, 4 switches with 3–4 lines of text each, "How it works today" | Keep; one line per switch plus "Learn more" |
| Close friends | 40 switches | Keep |
| Notifications | Pause all (1 hour / Until tomorrow, 32 px), 8 type switches (one is **Reminders**), **Reminders each day: None / One / Two** (32 px), times, Quiet hours, Muted people | **Merge** the Reminders switch with None / One / Two (None = off) |
| Units and display | Only text ("KinnFit uses kg, cm and km", "one dark look") and "Add to home screen" | **Remove** the row. Move "Add to home screen" to Help. |
| Your data | Download my data, Take a break | Keep (the single home); add Delete account here |
| Help, feedback and legal | **Safety centre** (again), Send feedback, About and legal, Email us (a personal Gmail address is shown) | Remove Safety centre here (it is in Privacy and safety). Use a support@ address on the kinnfit.com domain. |

### Community page (community-1.png, community-member.png)
Not joined: header with the name, a 200 px empty cover with a pin icon, the name again as a 28 px title, Join community
328x44, privacy line, Coming next, House rules, Meeting point, Started by.
Joined: **two rows of navigation**: pills Joined (91x32) / Chat (80x32) / Members (109x32), then the segment Feed /
Events · 1 / About (34 px). Then the composer and posts.
Verdict: one segment, Feed · Events · Chat · Members (44 px). "Joined" moves into the "…" menu as "Leave community". Without
a cover photo, show no cover block.

### Onboarding (new-1.png, new-3b.png, new-6-kin.png, new-tab-people.png)
- About you: DOB, 3 goal chips (34 px), Sex / Height / Weight selects, 4 activity chips (28 px), plan preview, Looks good.
- Join a community: "Pick at least one" when there are none nearby; Use my location (28 px); Continue (disabled, no
  reason); Skip for now.
- Find your crew (after "Step 3 of 3"): search, Copy link / Show my code / Share, People you may know, Go to Kin.
- First Kin: Your day (Water, Food, Workout, Run), Fill your crew (Find people, My code), People you may know,
  Communities to join (Find communities, Start one).
- First Club (no communities within 10 km): distance slider, "Widen to 20 km" and "Start a community" side by side, but
  "Start a community" wraps to two lines while "Widen" does not, so the pair looks uneven.

Note: the emulator test copy starts new accounts at step 2 (the email sign-up screens in `src/ui6/start.js` were not walked).

---

## 4. Duplication map

| # | What | Where it appears | Keep | Remove or change |
|---|---|---|---|---|
| D1 | Start a post | Create › Post; Create › Story; camera Post/Story switch; Kin story "+" | Create › Camera (one tile), Kin story ring | Separate Post and Story tiles |
| D2 | Timers | Create › Timer; Workout › Interval timer; Workout › Rest timer | Workout | Create › Timer |
| D3 | Start a community | Create › Community; Club › Start a community; Kin › "Start one"; onboarding | Club | Create tile; Kin button becomes a link to Club |
| D4 | Host an event | Create › Event; Club › Host an event; empty Club "Or host a one-off event" | Club | Create tile |
| D5 | Challenges | Create › Challenge; Track › Progress › Challenges; Kin › Communities challenge card; community page | Progress (yours), community page (that community's) | Create tile; Kin card becomes a count |
| D6 | Events list | Kin › Communities "This week"; Club; community › Events; Chats › New message › Coming up | Club and the community page | Kin list (show a count); Chats "Coming up" |
| D7 | Weekly recap | Kin "Your week" (src/ui4/feed.js:72); Progress "Your last 7 days" (src/app.js:1608), with two share actions | Progress | Kin card |
| D8 | Privacy note on the recap | "Off by default. Only you see this card." and "Only you see this. Your weight is never included unless you turn it on." in the same card (src/ui4/feed.js:74-75) | One line | Second line |
| D9 | People you may know | Kin › Crew feed; Club › Crew; onboarding "Find your crew" | Kin | Club › Crew |
| D10 | Add friend by name | Club › Crew search box; "Add by @username" pill; onboarding search | Search box | "Add by @username" |
| D11 | My code | Club › Crew header icon; "My code" pill; Kin "Fill your crew" My code; onboarding "Show my code" | One "My code" button on the Add friends page | Header icon |
| D12 | Invite / share me | Invite link pill; Profile › Share; onboarding Copy link / Share; Kin recap share | Profile › Share and the Add friends page | Duplicates in onboarding become one button |
| D13 | Friend requests | Inbox › Requests; Inbox › All (40 rows); Club › Crew row | Inbox › Requests | Rows on All (one summary row); Crew row links to Inbox |
| D14 | Pick the meal | Food page "Add breakfast" and the portion sheet chips (Breakfast / Lunch / Snack / Dinner) | Meal row on the food page | Chips in the portion sheet (keep only when editing) |
| D15 | Search food | Food page "Search food" box and the four "Add [meal]" buttons | One "Add food" (meal from time of day) | Four separate pills |
| D16 | Leave the food search | Back and Cancel | Back | Cancel |
| D17 | Your data | Settings › Account (Download, Take a break, Delete) and Settings › Your data | Your data | Block inside Account |
| D18 | Safety centre | Settings › Privacy and safety; Settings › Help | Privacy and safety | Help |
| D19 | Back from Goals / Body | "All settings" (top) and "Back to Settings" (bottom) | Top back arrow | Bottom button |
| D20 | Reminders on/off | Notifications › Reminders switch; Notifications › Reminders each day None / One / Two | None / One / Two | Switch |
| D21 | Height and weight | Settings › Body and BMI; onboarding; Weight logger | Weight logger (weight), Goals (height) | Body and BMI row |
| D22 | History | Track header calendar; Workout › History; Progress calendar | Progress calendar, Workout › History | Track header icon |
| D23 | Distance filter | Club location pill "· 10 km"; Filters sheet Distance; inline slider on empty Club | Filters sheet | Slider (keep "Widen to 20 km") |
| D24 | Your name and face on Kin | Header avatar "LT" and the story ring "L" side by side | Both have a purpose, but show the same initials | Mismatched initials |
| D25 | Community name | Page header and 28 px title on the same screen | Title | Header text (show it only after scrolling) |
| D26 | Join confirmation | House rules and "Members see" on the page and again on the join sheet; two toasts on join | Page | Sheet copy and the second toast |

---

## 5. Layout and positioning

| # | Screen | Problem (measured) | Exact fix | Screenshot |
|---|---|---|---|---|
| P1 | Food › day page | 4 meal pills 120–147 px wide, all at x = 16 on a 328 px row: 55–63 % of each row is empty, and the pills look like an afterthought | Each meal becomes a full-width 56 px row: "Breakfast · 120 kcal" on the left, a 44x44 **+** on the right, logged foods listed under it | food-1.png |
| P2 | Food › portion sheet | The main action is a 38x44 text link "Add" at the top right (out of thumb reach). The bottom has 30 px meal chips. | A 52 px full-width "Add to breakfast" button at the bottom, 16 px side margins | food-5-portion.png |
| P3 | Club › Crew › Add more | Three left edges on one screen (heading x = 28, pills x = 44, rows x = 12). "Invite link" alone on line 2 | Two equal buttons (163 px each, 8 px gap) in one row at x = 16 | club-crew-2.png |
| P4 | Create sheet | 5-column grid of 65 px tiles: rows of 2, 5, 3 and 4. The right side is empty in three rows. "Community" wraps. | 3 x 3 grid of 104 px tiles (9 tiles, section 3) | create-sheet.png |
| P5 | Kin › Your week | 3 stat tiles in a 2-column grid, so the third sits alone with an empty cell beside it | 3 tiles in one row (104 px each), or move the card (D7) | kin-crew.png |
| P6 | Club list | Card 269 px tall, 195 px of it an empty grey placeholder: 2 communities per screen. Card starts at x = −8, chips at x = 28 | 72 px rows when there is no cover photo; same 16 px left edge as the chips | club.png |
| P7 | Community page | 200 px empty cover with a pin icon above the name | No cover block when there is no photo | community-1.png |
| P8 | Inbox | Back arrow and chips at x = 44, list at x = 12. 80 buttons on one screen | Align at 16; one requests row (D13) | inbox.png |
| P9 | Group create | "Create and invite" at y = 2,444 px (about 3 screens down), not sticky | Sticky bottom button, 52 px, with the count | group-1.png |
| P10 | Water | Content ends at y = 230; 73 % of the screen is empty | Quick-amount buttons and a "today" list under the counter | create-water.png |
| P11 | Onboarding step 3 | A disabled full-width Continue is the biggest thing on screen; the real choice ("Skip for now") is below it | When there are no communities, skip this step automatically | new-3b.png |
| P12 | Empty Club | "Widen to 20 km" (1 line) next to "Start a community" (2 lines): uneven pair | Stack them full width, or shorten to "Start one" | new-tab-people.png |
| P13 | Profile | Edit profile 92x28 and Share 82x28, centred, with lots of space around | Two equal 44 px buttons, full width between the 16 px margins | profile.png |
| P14 | Workout set row | Tick 24x24 and delete 32x32 only 12 px apart | Tick 44x44 on the right; delete via swipe or the menu | gym-2.png |
| P15 | Every full-screen page (`.k-page`) | The page box is 375 px wide in a 360 px scroll area, so it can move 15 px sideways (seen with desktop scrollbars; on phones, check that it does not wobble) | `overflow-x:hidden` on `.k-page`, width 100 % not 100vw | community-member.png |

---

## 6. Food logging redesign

### Today (measured): breakfast of roti, dal and chai, all eaten before
| Step | Screen | Taps |
|---|---|---|
| 1 | Tab bar **+** (Create) | 1 |
| 2 | Food tile, which opens the day page | 2 |
| 3 | "Add breakfast", which opens the search page on the **empty "All" tab** | 3 |
| 4 | "Recent" tab | 4 |
| 5 | Roti row (the **+** is only a picture), which opens the portion sheet | 5 |
| 6 | "Add" text link (top right), which sends you **back to the day page** | 6 |
| 7–10 | Again for dal | 10 |
| 11–14 | Again for chai | 14 |
**14 taps and 9 screen changes.** A new food adds typing instead of step 4. Each item takes 4 taps.

### The gym logger, which the owner finds easy
Create › Workout › **Repeat last**: the whole session is laid out with last time's numbers. Each set is one tick, which
starts the rest timer and can show "New best". Nothing sends you back. **3 taps to start, then 1 per set**, and every tap
gives a visible result.

### Proposed: "Food works like sets"
**Screen A: the Food sheet (opens from Create › Food, Track › Protein +, Kin's Log button)**
- The title is the meal picked from the time of day (the code already has `slotNow()` at src/ui4/p3f.js:31: before
  11:00 Breakfast, before 16:00 Lunch, before 19:00 Snack, then Dinner). Show it as a 44 px dropdown chip next to the title
  ("Breakfast ▾"), so changing the meal is possible but never needed.
- **Top card: "Same as yesterday · Roti ×2, Dal, Chai · 430 kcal" with one 52 px button "Log all".** Tap it and the
  three items appear below, each ticked, with a toast "Breakfast logged · Undo". (1 tap)
- Search box (16 px text). Under it while empty: **Frequent at breakfast** (top 8 foods for this meal over 30 days),
  each a row with a real 44x44 **+**. Tapping **+** adds 1 portion at once, the row shows "✓ Added", and a short
  vibration on Android (iPhone: visual only). You stay on the screen.
- "Logged for breakfast": each logged food is a row like a set row: name, **− 1 +** stepper (44 px), kcal, and a tick.
  Swipe left to delete, with Undo.
- Bottom: a 52 px "Done" button with the meal total ("Done · 430 kcal").

**Screen B: the portion sheet** (only when you tap a food's name, not its **+**): stepper, unit, macros, a 52 px "Add to
breakfast" button at the bottom, and no meal chips.

**Screen C: the day page** (from Track › Today or the date strip): four full-width meal rows (P1) showing what was
eaten, each with **+**. "Copy a meal or day" stays at the bottom.

### Tap counts, before and after
| Task | Today | Proposed |
|---|---|---|
| Same breakfast as yesterday | 14 (or 8 via Copy) | **3** (Create, Food, Log all) |
| Three foods from Frequent | 14 | **6** (Create, Food, + + +, Done) |
| One new food by search | 5 + typing | **4** + typing (Create, Food, type, +) |
| Change a portion after logging | open the entry, change, Save: 3 | **1** (stepper on the row) |
| Log from the Track "Protein +" button | 4 per item (lands on the day page) | same as above minus the Create tap |

### Also
- The **Recent** tab opens empty for a new user. Show 12 common Indian dishes for the meal (idli, poha, upma, roti,
  dal, rice, chai, curd…) as a starter list.
- The **Copy** sheet's day chips count every entry, but copying keeps only entries whose food is still known, so a chip
  can say "Yesterday (6)" while the sheet says "Nothing logged on Fri 18 Dec" and Copy is disabled (seen on the test copy:
  src/ui4/p3f.js:274 counts `entriesOf(d).length`; line 268 filters with `foodOf`). Use the same filter for the count.
- Files: src/ui4/p3f.js (day page lines 110-131, search 141-153, portion sheet 200-218), src/ui4/shell.js:75 (Create tile).

---

## 7. Theme and visual consistency

**Dark-only is the owner's decision (v5.0 Monochrome) and is not counted as a bug.**

Contrast measured on the v5 tokens (src/mono.css:15-23):
| Pair | Ratio | Verdict |
|---|---|---|
| Text #EDEEEF on bg #08080A | 17.2 : 1 | Pass |
| Secondary text #8E9198 on bg / card / raised | 6.3 / 5.9 / 5.6 : 1 | Pass |
| Tertiary text #85888F on #18191C / #1F2024 | 4.95 / 4.58 : 1 | Pass (just) |
| **Card #111214 on bg #08080A** | **1.07 : 1** | Cards are almost invisible. They are told apart only by a 1 px line. |
| **Line #27292D on bg / card** | **1.37 / 1.29 : 1** | Below 3 : 1 for edges that identify an input box (WCAG 1.4.11): the search and text fields |
| Secondary pill #1F2024 on bg | 1.23 : 1 | The button shape cannot be seen; only the label shows it is a button |

**Hierarchy:** the only strong element is the white pill (primary). Everything else is grey on near-black. So every
screen reads as "one white button plus a lot of grey". That is the flat, "no kick" feeling.

**Consistency notes**
- The font in use is **Plus Jakarta Sans** (measured: every element). The design notes in the skill still say Manrope.
  Update the notes, not the app.
- Two visual systems still mix: older screens (Goals, Body and BMI, Progress "Your last 7 days") use `style.css` classes
  (`.card`, `.chip`, `.sethead`, an 17 px inline heading) next to v5 `k-`/`kf-` components.
- Dates appear in three formats: "Sat 19 Dec", "19-12-2026" (Weight), "Yesterday, 4:17 pm · 18 Dec 2026" (Story).
- The Settings gear is drawn as a sun (src/ui4/icons.js:40). In a dark-only app it reads as "brightness".
- Motion: tab cross-fade is now 150 ms (good). Sheets 240 ms `cubic-bezier(0.2,0,0,1)`, scrim 300 ms. Full-screen logger
  pages appear with **no** transition (0 ms), unlike sheets.

**Recommendation on a light theme:** not now. It would double the visual QA of every screen while the layout is about
to change (sections 5 and 6). Do it **after** the redesign batches, as "Follow phone setting" only (no extra switch).
Rough cost: 4–6 developer days. Light values for every `--kf-*` token, removing the remaining hard-coded dark colours in
`style.css` (228 KB), the chart and map colours, and a screenshot pass in both themes. The case for it: running and gym
use outdoors in bright sun, where light screens read better. **Do now instead (0.5–1 day):** raise card and line
contrast (card #141518 → #16171A, line #2E3035 → #3A3D42 for input edges), and add **one** reward colour (section 8).

---

## 8. Clutter, "kick" and retention

### Clutter: what is above the fold (390 x 844, tab bar excluded)
| Screen | Controls | Cards / rows | Words | Primary action today | Remove, hide or merge to get one clear primary |
|---|---|---|---|---|---|
| Kin › Crew | 15 | 4 | 66 | none clear (story "+", Share my week, Cheer) | Move "Your week" to Progress; add the streak strip with one "Log" button |
| Kin › Communities | 21 | 6 | 71 | Join challenge / Going? | Posts only; events and challenges as one count row |
| Club › Communities | 14 | 4 | 32 | none (cards) | Remove "your communities" chips; compact rows |
| Club › Crew | 21 | 4 | 54 | Search | Remove "Add by @username" and the second People you may know |
| Track › Today | 10 | 1 | 39 | Goal "+" buttons | Keep; add the streak |
| Track › Progress | 15 | 3 | 100 | none | Fold 4 sections into "More" |
| Chats | 18 | 10 | 96 | New message | Keep |
| Create sheet | 14 tiles | | | | 9 tiles |
| Inbox | 80+ buttons | 40 rows | | Accept | One requests row |

### What brings someone back tomorrow: what KinnFit has, and where it is
| Hook element | Exists? | Where | Problem |
|---|---|---|---|
| **Trigger** (push, reminders) | Yes: push Worker, 8 notification types, daily reminders None/One/Two, quiet hours | Settings › Notifications | Fine. Make sure a new user gets one reminder at their usual log time on day 2 (defaults are ON by owner rule). |
| **Trigger** (friend activity) | Yes: "Moved today" in Club › Crew, story rings, Nudge | Club › Crew (second tab) | Kin does not say "4 of your crew moved today". Put that line at the top of Kin. |
| **Action** (easy log) | Gym yes; food no | | Section 6 |
| **Variable reward** (cheers, comments, new best) | Yes: Cheer, comments, "New best" chip, streak milestone toasts at 3/7/14/30/50/100 days (src/app.js:355) | Toasts, which vanish in 3 s | Everything looks the same white. No reward colour, no celebration on finishing a workout, no "first cheer". |
| **Investment** (streak, level, PRs, achievements) | Yes: 180-day streak, rest-day passes, level 10, personal records, achievements, birthday goal | Track › Progress (second segment) and Profile | Hidden. The streak number also differs (180 vs 181). |
| **Social proof** | Members count, "Nithish and 5 more" on suggestions | Club, People you may know | Fine |

### What to add or surface
1. **Kin top strip** (one 64 px row): flame + "181" (taps to Progress), today's ring "2/4", a "Log" button that opens
   the Create sheet. Replaces the "Your day" card for new users and the recap card for regulars.
2. **One reward colour** (owner decision): for example a warm amber `#F2B66D` (already `--kf-status-warn`) or the existing
   `--kf-status-safe` green, used only for goal reached, new best, streak and cheers received.
3. **Peak moments**: finishing a workout (a summary with best set and "+5 kg since last time", 600 ms burst; the burst
   icons already exist in src/ui4/motion.js:31), the first food log of the day ("Breakfast logged, 3rd day in a row"), and
   the first cheer received.
4. **"Your crew today"** line on Kin: "Riya and 3 others moved today · Cheer them". One tap gives a cheer to each.
5. **Weekly recap as a Monday push** with one-tap share, instead of a card that sits in the feed all week.

### Market comparison
**Why it matters.** Health and fitness apps keep only about 27–28% of new users on day 1 and 3–8% by day 30 ([Business of Apps](https://businessofapps.com/data/health-fitness-app-benchmarks), [social.plus](https://www.social.plus/blog/to-fitness-app-teams-your-members-need-more-than-workouts-to-stay-motivated)). Apps whose users connect with each other retain best, because each friend gives a reason to come back ([UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/), [Stream](https://getstream.io/blog/app-retention-guide)). These are vendor figures, so read them as a direction, not a target. KinnFit's edge is social, so the first two minutes have to end with at least one friend or one community.

| Job | Leading pattern | Source | What KinnFit should do |
|---|---|---|---|
| Log food | MyFitnessPal: tap **Log** on a meal to open your **recent and frequent foods**; **Saved Meals** for meals you repeat; **Quick Add** calories; photo **Meal Scan** with a review step (Premium) | [MFP support](https://support.myfitnesspal.com/hc/en-us/articles/39985611667341), [MFP blog](https://blog.myfitnesspal.com/meal-scan/) | One Food screen: the meal is picked from the time of day, recent foods are one tap away, "Same as yesterday" is one tap, portion uses a stepper like gym sets, Quick Add for calories only. Target 2–3 taps for a repeat meal. |
| Log food (speed) | A barcode scan takes about 3–4 s; a repeat meal from the recent list is the fastest path | [NutriScan test](https://nutriscan.app/blog/posts/myfitnesspal-vs-lose-it-2026-which-app-is-faster-d4cb63c7c2) (unverified) | Measure our current tap count and time against 3–4 s per item. |
| Add friends | Strava: one **Find Friends** page with optional contact sync, **mutual-friend suggestions** (shown even without contact sync), name search and a **QR code**; dismissing a suggestion hides it for 28 days | [Strava help](https://support.strava.com/hc/articles/216919127-Finding-Friends-and-Managing-Contacts-on-Strava), [contact sync](https://support.strava.com/hc/articles/360016371512-Syncing-your-Contacts-and-Connections-with-Strava) | One "Find friends" place (not several), with search, suggestions, friends-of-friends, QR code and invite link together. Dismiss hides for a while, not forever. |
| Join a club | Strava: search clubs by name, place, sport and type; public clubs are one tap to join, private ones send a request; a **weekly top-10 leaderboard** in clubs of up to 500 members | [Strava clubs](https://support.strava.com/hc/en-us/articles/221622188-Strava-Clubs-for-Android-and-iOS) | Clubs near me first, one tap to join a public club, and a small weekly leaderboard on each community as the reason to return. |
| Come back tomorrow | Strava: follow friends, kudos, shared progress, leaderboards | [social.plus](https://www.social.plus/blog/to-fitness-app-teams-your-members-need-more-than-workouts-to-stay-motivated) | Make cheers, friend activity and the streak the first thing on Kin. Send one useful notification a day (a friend moved, your streak is at risk), not many. |
| Log a workout | Hevy and Strong (general product knowledge, not a cited source): last time's weights are pre-filled, steppers, a rest timer, a routine started in one tap | – | KinnFit's set logger already works this way. Use it as the template for food, water, sleep and weight. |

**Observations from walking the app (audit):**
- **MyFitnessPal / HealthifyMe:** meal from time of day, "Recent / Frequent" under an empty search, one-tap add,
  "Copy yesterday's meal" as a top action. KinnFit has the pieces (`slotNow`, Recent, Copy) but hides them.
- **Hevy / Strong:** KinnFit's gym logger already matches them (prefilled sets, ticks, rest timer, new best). Missing:
  the end-of-workout summary card.
- **Strava / Nike Run Club:** the finish of an activity is the peak. A big summary, "PR" badges, and kudos from friends
  within minutes. KinnFit's finish is plain.
- **Duolingo:** the streak is the first thing on the home screen, with a colour and a flame. KinnFit's streak is two taps
  deep and grey.
- **Instagram / WhatsApp:** one camera entry with a Post/Story switch; your own chat bubbles in a different colour;
  groups created by picking people first.

---

## 9. All findings

Severity: **Blocker** (stops a core job), **High** (big visible friction), **Medium**, **Low**.
Rules: HIG (Apple Human Interface Guidelines), M3 (Material 3), N1–N10 (Nielsen heuristics), WCAG 2.2, and the Laws of UX.

| # | Sev | Screen | What's wrong | Rule | Exact fix | Files |
|---|---|---|---|---|---|---|
| 1 | High | Food | 3 known foods take 14 taps and 9 screen changes; you are sent back to the day page after each add | Fogg (ability), Doherty, N7 (efficiency) | The section 6 design: stay on the sheet, one-tap +, Log all | src/ui4/p3f.js:110-218 |
| 2 | High | Food › search | Opens on an empty "All" tab ("Type a food…") even when Recent has items | N6 (recognition over recall), Hick | When the query is empty, show Recent and Frequent for the meal under the box | src/ui4/p3f.js:141 |
| 3 | High | Food › result row | The **+** is decorative (`aria-hidden`), so tapping it opens the portion sheet | N2, N4 (consistency), affordance | Make it a 44x44 button that adds 1 portion with Undo | src/ui4/p3f.js:152 |
| 4 | High | Food › day page | Four left-aligned pills with 55–63 % of each row empty | Gestalt / layout, Fitts | Full-width meal rows with a right-side + (P1) | src/ui4/p3f.js:120 |
| 5 | High | Food › portion | The confirm is a 38x44 "Add" text link at the top right; you pick the meal again | Fitts (thumb zone), HIG primary button, duplication | 52 px bottom button "Add to [meal]"; no meal chips when coming from a meal | src/ui4/p3f.js:205-218 |
| 6 | High | Kin, Track | The streak is only on Progress and Profile, and they disagree (180 vs 181) | Hooked (investment), N1 | Streak strip on Kin and Today; one streak function for both | src/ui4/p6.js:137, src/ui4/p2.js:966 |
| 7 | High | Whole app | No reward colour: success = warning = text white | Aesthetic-Usability, Peak-End | One reward colour for wins only (**owner decision**) | src/mono.css:26-27 |
| 8 | High | Create sheet | 14 tiles: Post and Story duplicate one camera; Timer, Event, Community and Challenge duplicate their homes | Hick, owner rule "one place" | 9 tiles, 3x3 (section 3) | src/ui4/shell.js:62-84 |
| 9 | High | Group create | Create button about 1,600 px below the fold, not sticky, no friend search, enabled with 0 picked | Fitts, N1, N5 | Pick-first flow, search, sticky "Next (n)" | src/ui4/p4m.js:80-100 |
| 10 | High | Onboarding | 10 inputs before any value; "Pick at least one" with nothing to pick and Continue disabled with no reason; a 4th screen after "Step 3 of 3" | Fogg, N1, N9 | DOB + goal only; skip the community step when there are none; honest step count | src/ui6/start.js, src/ui4/p1.js:298 |
| 11 | Medium | Inbox › All | 40 request rows push alerts off screen; Accept/Decline 32 px; names cut off | Miller, Fitts, owner rule | One "Friend requests · 40 ›" row; 44 px buttons | src/ui4/p6a.js:28, src/mono.css:397 |
| 12 | Medium | Settings › Account | Contains "Your data" (Download, Take a break, Delete), which is also its own row | Duplication, N8 | Remove the block from Account; add Delete account to Your data | src/ui4/account.js:27, src/ui4/settings.js:34 |
| 13 | Medium | Settings › Help | Safety centre again (also in Privacy) | Duplication | Remove from Help | src/ui4/settings.js:115 |
| 14 | Medium | Settings › Units and display | No setting inside, only text and "Add to home screen" | N8 (minimalist) | Remove the row; move "Add to home screen" to Help | src/ui4/settings.js:33, 94-96 |
| 15 | Medium | Settings › Goals, Body | Two back controls ("All settings" and "Back to Settings"); old styling | N4 | One back arrow; restyle with k- components; merge Body into Goals | src/app.js:948 |
| 16 | Medium | Settings › Notifications | Reminders switch plus Reminders each day None / One / Two | Duplication | Keep None / One / Two (None = off) | src/ui4/alerts.js:12, src/ui4/p6a.js:141 |
| 17 | Medium | Kin and Progress | Weekly recap built twice, with two share actions; privacy line written twice in the Kin card; 2+1 stat grid | Duplication, N8 | One recap in Progress | src/ui4/feed.js:72-76, src/app.js:1600-1610 |
| 18 | Medium | Community join | Rules and "Members see" repeated on the sheet; two toasts; the word "claps" | Duplication, owner rule "Cheer" | Join in one tap with Undo; one toast; "cheers" | src/ui4/p8.js:233-235 |
| 19 | Medium | Community page | Two navigation rows (Joined/Chat/Members pills + Feed/Events/About); name twice; 200 px empty cover | M3 tabs, N8 | One 44 px segment Feed · Events · Chat · Members; Leave in the menu; no empty cover | src/ui4/p8.js |
| 20 | Medium | Club list | 269 px cards with a 195 px empty placeholder; 2 per screen; left edge −8 vs 28 | N8, alignment | 72 px rows without a cover; 16 px edge | src/ui4/p5.js |
| 21 | Medium | Club list | The chip row under the location shows your own communities but looks like filters | N2, Jakob | Replace with a "Your communities" list | src/ui4/p5.js |
| 22 | Medium | Add friends | Seven entry points; the search box and "Add by @username" do the same | Hick, duplication | One Add friends page (job 2) | src/ui4/p4.js:77, 83, 193 |
| 23 | Medium | Club › Crew | People you may know repeats the Kin rail | Owner rule "one place" | Keep on Kin only | src/ui6/nav.js |
| 24 | Medium | Club › Crew › Add more | Three different left edges; orphan "Invite link" pill | Alignment, Gestalt | Two equal buttons, one row (P3) | src/ui4/p4.js:77 |
| 25 | Medium | Kin › Communities | Events and challenges repeat Club and the community page | Owner rule | Posts only; one count row linking to Club | src/ui6/nav.js:128-158 |
| 26 | Medium | Chats › New message | "Coming up: plans and events" inside New message | N2, duplication | Move to Club | src/ui4/p4m.js:80 |
| 27 | Medium | Chat | Own and other bubbles the same grey; a timestamp under every bubble | Jakob, N8 | Different shades; group times by 5-minute gaps | chat view (src/ui4/p4m.js) |
| 28 | Medium | Comments | Box placeholder says "Message"; Cheer 90x36 and Comment 42x36 | N2, Fitts (44 px) | "Add a comment"; 44 px tall | src/ui4/feed.js |
| 29 | Medium | Profile | Settings icon is a sun | N2, HIG icons | Gear icon | src/ui4/icons.js:40 |
| 30 | Medium | Every screen | Card on background 1.07 : 1; lines 1.29–1.37 : 1; input edges below 3 : 1 | WCAG 1.4.11, hierarchy | Lighter card and line tokens (section 7) | src/mono.css:15-22 |
| 31 | Medium | Workout | Per-set delete 32x32 sits 12 px from the 24x24 tick; 7 bin icons on one screen | Fitts, destructive next to primary | 44 px tick; delete by swipe or menu | src/ui4/p3w.js |
| 32 | Medium | Food › Copy | The chip count includes entries that cannot be copied ("Yesterday (6)" with "Nothing logged") | N1, consistency | Count with the same `foodOf` filter | src/ui4/p3f.js:268, 274 |
| 33 | Medium | Club filters | Distance in three places (location pill, Filters sheet, inline slider) | Duplication | Filters sheet only | src/ui4/p5.js |
| 34 | Medium | Activity logger | 16 chip choices, all 32 px | Hick, Fitts | Last 3 types first; 44 px chips | src/ui4/log.js |
| 35 | Medium | Progress | 2,732 px page of 10 sections | Miller, N8 | Top 3 sections; the rest under "More" | src/ui4/progress.js |
| 36 | Low | Create sheet | "Community" label still wraps (open since 18 Dec) | N4 | Solved by #8; else `white-space:nowrap` with a shorter label | src/ui4/shell.js:83 |
| 37 | Low | Weight | Date shown as `19-12-2026` | Consistency | "Today, Sat 19 Dec" | src/ui4/p3w.js (weight form) |
| 38 | Low | Story viewer | "Yesterday, 4:17 pm · 18 Dec 2026" says the date twice | N8 | "Yesterday, 4:17 pm" | src/ui4/story.js |
| 39 | Low | Track header | History icon duplicates the Progress calendar and Workout › History | Duplication | Remove the icon | src/ui4/shell.js (youseg History) |
| 40 | Low | Food › search | Back and Cancel both leave | Duplication | Remove Cancel | src/ui4/p3f.js |
| 41 | Low | Food › date strip | Tomorrow can be picked | N5 | Grey out future days | src/ui4/p3f.js |
| 42 | Low | Full-screen loggers | Appear with 0 ms transition while sheets slide in 240 ms | HIG navigation | 200 ms push, opacity-only under reduced motion | src/mono.css |
| 43 | Low | 320 px phones | Tab labels disappear (icons only) | HIG tab bars | Keep 10 px labels | src/style.css |
| 44 | Low | Club › Crew | Nudge uses a flame icon (the streak icon) in the slot where others show Message | N4 | Wave icon with a "Nudge" label | src/ui6/nav.js |
| 45 | Low | Help | A personal email address is shown as the support contact | Trust | support@ on the kinnfit.com domain (**owner decision**) | src/ui4/settings.js:115 |
| 46 | Low | Privacy and safety | 3–4 lines of help under every switch | N8 | One line plus "Learn more" | src/ui4/settings.js:77 |
| 47 | Low | Inbox | Header and chips at x = 44, list at x = 12 | Alignment | 16 px everywhere | src/ui4/p6a.js |
| 48 | Low | Profile | Edit profile 92x28, Share 82x28 (open since 18 Dec) | Fitts | Two 44 px equal buttons | src/ui4/p2.js |
| 49 | Low | Full-screen pages | `.k-page` 375 px wide inside 360 px, so it can scroll 15 px sideways where scrollbars take space | Layout | `overflow-x:hidden`, width 100 % | src/mono.css |
| 50 | Low | Design notes | The skill notes say Manrope; the app uses Plus Jakarta Sans | Docs | Update `.claude/skills/ui-ux-pro-max/references/kinnfit.md` | docs only |

**Counts:** Blocker 0 · High 10 · Medium 25 · Low 15 (50 findings).

---

## 10. Suggested fix plan

### Batch 1: quick wins (1–2 days, no owner decision needed)
#3 real + button · #2 open on Recent · #5 bottom Add button · #4 full-width meal rows · #12 #13 #14 #15 #16 Settings
duplicates · #18 join wording and one toast · #24 Add more row · #26 move "Coming up" · #28 comment placeholder and 44 px ·
#29 gear icon · #32 copy count · #36 #37 #38 #40 #41 #47 #48 small fixes · #11 requests row.

### Batch 2: medium (3–5 days)
#9 group flow · #6 streak on Kin and Today (one source) · #17 one weekly recap · #22 #23 one Add friends page · #19
community page tabs · #20 #21 compact Club list · #25 Kin › Communities posts only · #27 chat bubbles · #30 token contrast
· #31 workout tick and delete · #33 #34 #35 trims.

### Batch 3: redesigns (1–2 weeks)
#1 food logging (section 6) · #8 Create sheet 9 tiles · #10 onboarding to first value · peak moments (workout summary,
first log, first cheer) · light theme later, if wanted (section 7).

### Needs an owner decision
- **One reward colour** (#7). It changes the v5 Monochrome rule. Recommended.
- **Create sheet without Event, Community, Challenge and Timer** (#8). They stay reachable from Club, Progress and Workout.
- **Weekly recap off Kin** (#17), and Kin leading with a streak strip.
- **Club shows Communities first** (recorded decision): kept. A new user with no communities lands on an empty Club, so
  consider opening Crew first for accounts with no communities (recommendation only).
- **Workout share stays a 2-step "Post" flow** (recorded decision): kept. A one-tap "Share to crew" on the workout summary
  would fit the peak-moment work (recommendation only).
- **All sharing switches ON by default** (recorded decision): kept, not flagged.
- **Support email** (#45).
- **Light theme**: recommend "later, follow phone setting".

---

## 11. How it was tested, and what was not covered
- **Fake-data copy:** `node tests/load/serve.mjs 5183`, opened at `/?users=300&friends=40`, 390 x 844, dark. Every tab, both
  segments of Kin, Club and Track, the Create sheet and all 14 tiles, every logger, food end to end (search, Recent,
  portion, add, copy), workout (Repeat last, tick, discard), Chats list, a 1-to-1 chat, New message, New group, Inbox,
  Profile, all 9 Settings sections, a community (before and after joining), Club filters, story viewer, comments, the
  post menu, Track › Progress, offline Kin, and 320 x 568 for Kin and Create. About 45 screens and about 150 presses.
- **Real-rules copy:** Firestore emulator + `node tests/load/emu.mjs 5182` as a brand-new account: About you, Join a
  community, Find your crew, first Kin, Club, Track, Chats, and Add friend (first visual change in 19 ms).
- **Measured with scripts:** control sizes and positions, controls, cards and words above the fold, token contrast,
  running animations, sideways overflow.
- All rigs and browsers started for this audit were stopped at the end.

**Not covered**
- The email sign-up screens (the emulator copy starts new accounts at step 2).
- A run from start to finish (no GPS in the test browser).
- Light theme (does not exist), real phones, iPhone Safari keyboard behaviour, screen-reader speech.
- Story and post creation through to publishing (camera only opened); the map view; Help › Safety centre contents.
- Slow-network and reduced-motion timing (measured on 18 Dec; not repeated).
- Not repeated: an early reading where Track's workout minutes went from 6 to 9 after a workout was discarded. A second,
  controlled try (start, wait 62 s, discard) left the number unchanged, so it is not reported as a finding.
- No step timed out. No screen hit the 10-minute limit.
