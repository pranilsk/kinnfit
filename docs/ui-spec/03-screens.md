# 03 · Screens (172, in 12 flows)

Figma page **App · Final flow** `145:9470`. Light row node IDs are given (`[id]`); every screen also has a dark twin in the "Dark mode · final flow" section with the same name. Frame width 375; height shown when the screen scrolls (`h1018` = full scroll length).

How to read each entry:
- **Code** = where it lives today (view function / `sheet` type / layer / `data-act`). **Status** = RESKIN / EXTEND / NEW (see README).
- **Layout** = top-to-bottom blocks. **Uses** = components from 02. **Copy** = exact strings (keep them; `{…}` = dynamic).
- **States** = sibling screens or rules for loading/empty/error/offline.

Global rules for every screen: tokens only (no hex in markup), 20 px gutters, footer buttons pinned, safe-area padding, dark mode via tokens, every number tabular, no Kinni next to body numbers.

---

## Flow 01 · Welcome, sign-up & onboarding

Order: 01 → (iPhone Safari: 74 / Android: 74b, shown as a sheet only when not installed and only after sign-up, never blocking) → 02 → 73 (18+ gate) → 03 → 53/54 → 04 → 05 → 06 → 07 → 08 → 09 → 10/10a → 11 → Kin.
Code today: `vWelcome()`, `vAuth()` (sign up / log in), `vVerify()`, `vSetup()` + `sheet:'onboard'` / `'profile'` / `'onboardagain'`, `sheet:'install'`, `sheet:'pushask'`. Onboarding plan steps 04–07 are EXTEND (code computes targets but doesn't show a stepped flow).

### 01 Welcome `[145:9473]` · RESKIN · `vWelcome()`
- Layout: full-height hero (Kinni Wave on lavender tile, centered, top 55%), Title 1 + Callout, footer with 2 Large buttons.
- Uses: Kinni(Wave), Button Primary L, Button Surface L.
- Copy: **Move together. Stay consistent.** / Workouts, food and runs with your crew, all in one place. / [Get started] / [I already have an account]

### 74 Add to Home Screen · iPhone Safari `[145:9490]` · RESKIN · `sheet:'install'` (iOS branch)
- Layout: close Icon button; Title 1 + Callout; 3 numbered steps (number in 28 px accent-tint circle, Headline + Footnote) with a share-icon illustration; footer 2 buttons.
- Copy: **Put KinnFit on your home screen** / Opens full-screen like an app, loads faster, and lets us remind you about Sunday runs. / 1 **Tap Share** — The square with an arrow, in Safari’s bottom bar / 2 **Tap “Add to Home Screen”** — Scroll down the share menu if you don’t see it / 3 **Tap Add** — KinnFit appears next to your other apps / [Show me how] / [Maybe later]

### 74b Install app · Android Chrome `[145:9529]` · RESKIN · `sheet:'install'` (Android, `beforeinstallprompt`)
- Copy: **Install KinnFit** / One tap. Opens full-screen, works offline and can send you crew nudges. / 1 **Tap Install app** — Below, or in Chrome’s menu / 2 **Confirm in Chrome’s pop-up** — Chrome asks once. No Play Store needed. / 3 **Open from your app drawer** — KinnFit appears next to your other apps / [Install app] (calls the saved prompt) / [Maybe later]

### 02 Sign up · email + password `[145:9568]` · RESKIN · `vAuth()` sign-up mode
- Layout: back Icon button; Title 1 + Callout; Field Email (`type=email autocomplete=email`), Field Password (`autocomplete=new-password`, show/hide eye) with hint; legal Footnote with links; "Already have an account? Log in" link; footer Primary.
- Copy: **Create your account** / Sign up with your email and a password. We’ll email you a link to verify it. / Email / Password / hint "At least 8 characters" / By continuing you agree to our Terms and Privacy Policy. (links `terms.html`, `privacy.html`) / Already have an account? **Log in** / [Create account]
- States: field errors inline under the field (danger-text): invalid email, weak password, "An account with this email already exists. Log in?". Button loading state while creating.

### 02b Log in · forgot password `[145:9593]` · RESKIN · `vAuth()` login mode
- Copy: **Welcome back** / Log in with your email and password. / Email / Password / **Forgot password?** (accent-text link → sends Firebase reset email, then toast "Reset link sent to {email}") / New here? **Create an account** / [Log in]
- Error: "Email or password is wrong." under password. Too many attempts: "Too many tries. Wait a minute and try again."

### 73 Age check (18+) `[145:9617]` · EXTEND · inside sign-up / `vSetup()`
- Layout: back; Title 1 + Callout; 3 Fields in a row (Day / Month / Year; Month is a picker); live result line; privacy Footnote; footer Primary.
- Copy: **When’s your birthday?** / We use it to set your targets. KinnFit is for people 18 and over. / Day · Month · Year / result "You’re {age}. Targets will use this." / Never shown on your profile. / [Continue]
- **73b Under 18 `[145:9657]`:** result line in danger-text "You’re {age}. KinnFit is 18+ for now, sorry!" + "We don’t keep your details if you’re under 18." Button becomes [Close] and signs out / deletes the pending account (existing 18+ logic).

### 80a Sign-up · birthday `[145:9697]` · EXTEND · `vSetup()` (DOB + birthday sharing)
- This is the same birthday step with the **birthday-sharing** toggle (v3.13 birthdays feature). Use it in place of 73 when combining: Nav "Create account · 3 of 4"; Title "When's your birthday?"; Callout "Your crew gets a nudge to wish you. Only the day and month show. Your age never does."; Day/Month/Year; List row Toggle **Show my birthday to my crew** / "Friends see "Birthday today" on Kin"; [Continue].
- **Fix:** replace "You need to be 13 or older to join." with the 18+ line from 73.

### 03 Verify your email · link sent `[145:9733]` · RESKIN · `vVerify()`
- Layout: back; 3D mail (72) on sky tile; Title 1 + Callout; resend row with countdown; Tip card; footer Primary.
- Copy: **Check your email** / We sent a verification link to **{email}**. Tap it to finish signing up. / Didn’t get it? **Resend in 0:24** (countdown, then "Resend link" link) / Tip: Can’t find it? Check Promotions or Spam, from no-reply@kinnfit.app (use the real sender address from Firebase) / [Open email app] (`mailto:` fallback)
- Poll `user.reload()` on focus/visibility change; when verified → 54.
- **03b Link expired `[145:9756]`:** **This link has expired** / Verification links work for a limited time. We’ll send a fresh one to {email}. / [Send a new link]
- **53 Verify email `[145:9772]`** is the variant reached later from Settings → Email (Nav back only, two buttons [Open email app] + [Resend link in 0:42]). Same rules; don't show "15 minutes".

### 54 Email verified `[145:9792]` · RESKIN · `vVerify()` success
- 3D check on mint tile; **Email verified** / {email} is now linked. We’ll send your weekly progress recap here every Sunday. / [Continue]. (Drop the recap sentence unless the weekly recap email exists.)

### 04 Goal `[145:9806]` · EXTEND · `vSetup()` step 1 of 4
- Layout: back + Progress steps (4/1); Title 1 + Callout; 4 selectable option cards (radio): 48 px 3D icon tile + Headline + Subheadline; selected = accent 2 px border + accent-tint bg + check; footer Primary (disabled until one picked).
- Copy: **What’s your main goal?** / We’ll set your daily calories and protein around this. You can change it anytime. / fire **Lose fat** — Drop 4 to 6 kg at a steady, healthy pace / muscle **Build muscle** — Get stronger with more protein and progressive lifts / run **Improve stamina** — Run longer, climb stairs without huffing / handshake **Stay consistent** — Show up 4 days a week with friends keeping you honest / [Continue]

### 05 Body stats `[145:9852]` · EXTEND · `vSetup()` step 2
- Copy: **A little about you** / Used only to calculate your targets. / Chips **Male · Female · Other** + Footnote "Pick “Other” and we use the average of both calorie formulas. Change it any time." / Field Large **Height** 175 cm / **Current weight** 78 kg · **Target weight** 72 kg (side by side) / lock line "Only you see your body stats. They are never shared with your crew." / [Continue]
- Inputs `inputmode=decimal`; validate ranges (height 120–230 cm, weight 30–250 kg).

### 06 Activity level `[145:9898]` · EXTEND · `vSetup()` step 3
- Same option-card pattern. **How active are you on a normal day?** / chair **Mostly sitting** — Desk job, under 5,000 steps a day / walk **Lightly active** — Daily walks, 1 to 2 workouts a week / dumbbell **Active** — 3 to 5 workouts a week / bolt **Very active** — Training most days or a physical job / [Continue]

### 07 Your targets `[145:9943]` · EXTEND · `vSetup()` step 4 (targets reveal)
- Layout: Progress 4/4; Title 1 + Callout; hero card (peach tint, radius 32): eyebrow DAILY CALORIES, Metric XL **1,920** kcal, Footnote "500 kcal under your maintenance of 2,420"; 2×2 Stat tiles (Protein 153 g a day · Steps 8,000 a day · Workouts 4 a week · Water 8 glasses); footer Primary + Surface.
- Copy: **Your daily plan is ready** / Based on {78} kg to {72} kg, {lightly active}. About {0.5} kg a week, so you reach {72} kg around {22 Feb}. / [Looks good] / [Adjust targets] (opens editable fields, same as Settings → Daily targets)

### 08 Profile setup `[145:9990]` · RESKIN · `sheet:'profile'`/`'onboard'`
- Layout: back; Title 1 + Callout; Avatar L with camera badge (tap → `sheet:'avatar'` → crop 91a); Field Full name; Field Username with "@" prefix and live availability line; Field City with location icon (city only); footer Primary.
- Copy: **How should your crew see you?** / Your name and photo show on wins and in chats. / Full name / Username @ / "Available" (success-text) / City / [Continue]
- **08b Username taken `[145:10025]`:** hint in danger-text "Taken. Try {suggestion1} or {suggestion2}" (suggestions tappable). Check `usernames/{name}` debounced 400 ms.

### 09 Find your crew `[145:10060]` · EXTEND · onboarding activation (existing friend code + search)
- Layout: "Skip" text button top-right; Title 1 + Callout; Search field; card "Invite with a link" (Surface Small [WhatsApp] + [Copy], link `kinnfit.app/i/{CODE}` in Footnote); card "Pick from phone contacts" + Gray Small [Choose] + Footnote "Android only. You pick; nothing is uploaded." (Contact Picker API; hide the card where unsupported); Section "PUBLIC PROFILES IN {CITY}" with rows (avatar, name, @handle · tagline, Tinted Small [Add] / Surface Small "Added"); footer Primary "Continue · {n} added".
- Copy as above. Only public profiles in the same city; show city-level info only.

### 10 Stay in the loop · Android + installed iPhone `[145:10110]` · RESKIN · `sheet:'pushask'`
- Kinni Nudge hero optional; **Let your crew nudge you** / We only ping you when it matters. Max 3 a day, and never between 10 pm and 7 am. / 3 rows with 3D tiles: trophy "When someone in your crew hits a PR", wave "Friendly nudges after 3 quiet days", alarm "Your workout and meal reminders" / [Turn on notifications] (requests permission → existing push subscribe) / [Not now]
- **10a iPhone in Safari (not installed) `[145:10144]`:** Title **First, add KinnFit to your Home Screen** / iPhone only sends notifications to apps on your Home Screen. It takes 10 seconds, then we’ll ask. / [Show me how] → 74. Detect with `navigator.standalone` / `display-mode: standalone`.

### 11 First win `[145:10178]` · EXTEND · after the first log in onboarding
- Kinni Celebrate on mint tile; **Day 1 done!** / You logged your first meal: {Poha with peanuts, 1 plate, 320 kcal}. That’s how streaks start. / 3 Compact Stat tiles: peach "1 day · Streak", sky "320 kcal · Logged", lavender "1 friend · Crew" / [Go to my crew] / [Share with {Rohan}] (Tinted; only if a friend was added).

---

## Flow 02 · Kin home & crew

Code: `vHome()` (tab `home`), `vFeed()`, stories in `#storylayer` (`renderStory`, `openStoryCompose`), `sheet:'friend'`, `'shout'`, `'cmts'`, `'reactors'`, `'birthdays'`, `'nearby'/'homearea'/'nearbyopts'`, `vCouple()`, card helpers `missingCard`, `nearbyCard`, `areaCard`, `coupleCard`.

### 57 Kin · Home `[145:10208]` h1018 · RESKIN · `vHome()`
- **Layout (top→bottom):**
  1. Tab header: "Good morning, {first name}" (Large Title; greeting by local time: morning <12, afternoon <17, evening) + bell Icon button (badge) + avatar S.
  2. Eyebrow "Your crew is moving" + Story strip: Story bubbles, "You" first (with + when no story), then friends with unseen stories first.
  3. **Crew hero card** (lavender tint, radius 32): eyebrow TODAY, Metric L **8** + "/12" + "moved today", Footnote "4-day crew streak" with flame; Nudge chip inside ("Arjun is quiet · 5 days" + [Nudge]).
  4. Section header "Crew wins" + "See all" → horizontal rail of Win cards (photo or 3D-icon media), each with Tag (New PR / PR), value, caption, 3 reaction pills.
  5. (Optional cards, one at a time, inserted between 3 and 4: birthday 80b, missed log 92c, couple card, city totals card.)
  6. Floating Tab bar (Kin active, lavender).
- Uses: Avatar, Icon button, Story bubble ×5, Nudge chip, Win card (Photo/Icon), Tag S Mint/Rose, Reaction pill S, Tab bar.
- Copy: Good morning, {name} / Your crew is moving / TODAY / {8} /{12} moved today / {4}-day crew streak / {Arjun} is quiet · {5} days / [Nudge] / Crew wins / See all
- Tap a story → 33. Tap a win → 60. Tap avatar in strip long-press / ••• → 96b. Reaction pill → toggle; long-press → 26.
- **States:** **48 loading `[145:10509]`** skeleton of header, story strip, hero and 2 win cards · **47 error `[145:10554]`**: 3D signal/Kinni Rest, **Couldn’t load your crew** / Something went wrong on our side. Your logs are safe. / [Try again] [Report a problem] / Caption "Error {code} · {time}" · **42 no crew `[145:10577]`**: Kinni Curious, **Your crew lives here** / Fitness sticks when friends see it. Add 3 people and you’ll see their wins, streaks and nudges right here. / [Invite friends] [Find people on KinnFit] / card "Your invite code" **{PRANIL27}** + Tinted Small [Copy].

### 80b Kin · friend birthday today `[145:10604]` · RESKIN · birthday card in `vHome()`
- Butter hero card after the story strip: 3D sparkles + avatar M; **It's {Rohan}'s birthday** / Turns a year stronger today · {3} friends wished / [Wish {Rohan}] (Primary M) [Later] (Surface M). Never show age.

### 92c Kin · missed log card `[145:10719]` · RESKIN · `missingCard()`
- Sky card: 3D calendar; **You missed yesterday** / Your crew streak is safe until 11:59 pm tonight. / [Log yesterday] (Primary S → past-day picker 89a) [It was a rest day] (Gray S).

### 86a Kin · Bengaluru this week `[145:10834]` · EXTEND (replaces individual People nearby) · `areaCard()` / `sheet:'nearby'`
- Nav "Your city"; hero (sky) eyebrow "{BENGALURU} · THIS WEEK", Metric L **{48,210} km**, Footnote "moved by {3,912} KinnFit people in your city"; Section "BY AREA" card with List rows (3D pin tile, area name, value "{6,420} km") top 5; lock footer: **Only totals, never people** / Strangers see your city only. No names, faces or distances. Your area counts only if you’re in it 4+ days a week.
- Remove any UI that lists individual nearby strangers. Data: `areas/{id}` totals already exist.

### 62 Kin · Discover `[145:10893]` · NEW (city public feed; `vFeed()` is the crew feed) — Phase E
- Kin tab with Segmented **My crew | Discover**; Footnote "Public posts from people in {Bengaluru}. We only ever show city, never area."; feed of public posts: Person row (name, "{City} · public", Tinted Small [Add]) + caption with 3D icon. ••• on post → 63 report.

### 59 Add by @username `[145:10943]` · RESKIN · `data-act="tab" data-tab="people"` search / `vFriends()`
- Nav "Add to crew"; Search field prefilled "@meera"; "3 RESULTS"; Person rows: "{name}" / "@{handle} · {n} mutual · {area}" (area only if they're friends-of-friends and allow it; otherwise city) with Primary S [Add] / Surface S "Requested" / [Request] (private account); Section "NOT ON KINNFIT YET?" card with invite link `kinnfit.com/i/{CODE}` + [Copy] + "Anyone with this link joins your crew" + share buttons [WhatsApp] [Instagram] [More] (Web Share API).

### 58 Club · Crew `[145:10990]` h896 · RESKIN · `vClub()` with `view.clubSeg='crew'` (= `vFriends()`)
- Tab header: eyebrow "{Indiranagar, Bengaluru}" (own area, only you see it), Large Title "Club", bell + avatar; Segmented **Crew | Clubs**; "Add by @username" row → 59; Section "MISSING FROM THE CREW" Person row (Arjun, "Quiet for 5 days · last moved Wed", Primary S [Nudge]); Section "ACTIVE TODAY · {8} OF {12}" + See all, Person rows with online dot and "{Ran at Cubbon Park · 7:42 am}"; card List row Toggle **People nearby** / "Off · turn on to be seen by others within 2 km" → per decision 4, relabel to **Count me in city totals** / "Off · your activity isn’t added to {Bengaluru} totals".

### 82a Shout-out · pick one `[145:11058]` · RESKIN · `sheet:'shout'`
- Nav "Shout out {Rohan}"; context card (avatar, "{Rohan} · 5.2 km run", "Cubbon Park · 7:42 am"); 2×3 grid of selectable tiles (3D icon 40 + label; selected = accent border + accent-tint): muscle "Beast mode", fire "On fire!", clap "Proud of you", bolt "So fast", trophy "New PR!", hearthands "Showing up counts"; Footnote "{Rohan} sees who sent it. One shout per post."; footer [Send shout-out].

### 82b Nudges · let my crew nudge me `[145:11098]` · RESKIN · nudge settings (in `sheet:'settings'`/notifications)
- Nav "Nudges"; incoming nudge card (rose tint): avatar, "**Priya nudged you**", "“No log in 3 days. Evening walk?” · 9:10 am", [Log something] (Primary S) [Thanks, not today] (Surface S); Section "WHO CAN NUDGE ME": Toggle **Let my crew nudge me** / "After 2 quiet days, friends can send one nudge"; Toggle **Only favourite friends** / "{4} favourites" (→ 82c); Value row **Quiet hours** "10 pm – 7 am"; Section "LIMITS": **Max nudges a day** "2"; Footnote "Nudges never show your weight, food or where you are."

### 82c Favourite friends `[145:11148]` · RESKIN · favourites (`sheet:'friend'` favourite toggle)
- Nav "Favourites"; Callout "Favourites see your wins first and can nudge you even when “Only favourites” is on. Up to 8."; Section "FAVOURITES · {4} OF 8" rows (Avatar, name, @handle, Surface S [Remove]); Section "ADD FROM YOUR CREW" rows with Tinted S [Add]. Disable Add at 8.

### 60 Post · comments `[145:11205]` · RESKIN · `sheet:'cmts'`
- Nav "{Rohan}’s win"; post block: avatar, name, "New PR · Cubbon Park · 7:42 am", caption (user text, real emoji OK), 3 Reaction pills M; Section "{4} COMMENTS"; comment bubbles (avatar XS, name, time, text); Composer(Comment) "Add a comment…" + [Post].
- Own comment: long-press → Delete; others → Report.

### 61 Story · compose `[145:11261]` · RESKIN · `openStoryCompose()` (`#storylayer`)
- Full-bleed photo with top/bottom scrims; top tools: close, "Aa" text tool, 3D tag (sticker), 3D sparkles; centered caption on auto text background; run sticker (3D run + "8.4 km · Cubbon Park"); bottom: audience chip "Your crew · 24h" + Primary [Share].

### 96a Story · yours · delete `[158:10426]` · EXTEND · `renderStory()` own story
- Viewer (see 33) with confirm sheet: **Delete this story?** / It disappears for everyone, along with its {3} comments. Your run stays in your history. / [Delete] (Danger L) / [Keep] (Gray L).

### 96b Friend · more menu `[158:10487]` · RESKIN · `sheet:'friend'`
- Sheet over Kin: avatar M, **{Rohan Mehta}**, "Moved today · 5.2 km run", Stat row "12 day streak · 186 active min this week", buttons [Message] (Primary L) [👏 Shout-out] (Tinted L) → use 3D clap not emoji; Section "Give {Rohan} a nudge" chips: "👋 Let’s move today?", "🔥 Keep the streak going!", "🏃 Walk later? I’m in." (3D wave/fire/run icons); ••• popover menu: ☆ Add to favourites · Link as partner (3D hearthands) · Remove friend · ⚑ Report {Rohan} (danger) · Block {Rohan} (danger).

### 96c Friend · remove friend `[158:10734]` · RESKIN · confirm in `sheet:'friend'`
- **Remove {Rohan} from your friends?** / You can add them again by their @username. They aren’t told. / [Remove] (Danger M) / [Keep] (Surface S).

### 96d Friend · link as partner `[158:10956]` · RESKIN · couples request (`partners/{id}`)
- **Link with {Rohan} as partners?** / Once they accept, you’ll both see each other’s food, workouts, water, sleep and weight. Either of you can unlink any time. / [Send request] / [Cancel]. Note: 87a says weight is never shared — copy here must match the actual sharing defaults; use: "…you can each choose what to share. Weight is never shared."

---

## Flow 03 · Plus sheet & logging

Code: `sheet:'quick'` (Plus), `vFood()` + `sheet:'pick'` (food detail) + `sheet:'custom'`, `vGym()` + `addex`/`customex`/`savetpl`/`timer`, weight/water/sleep inside `vToday()` cards, `sheet:'activity'`, offline queue (Firestore offline persistence).

### 12 Plus sheet `[145:11288]` · RESKIN · `sheet:'quick'`
- Bottom sheet over the current tab. Grabber; Section "Log" → 2×2 grid of tiles (radius 24, tint by meaning, 3D icon 40, title, sub): curry **Food** "Lunch next" (peach) · dumbbell **Workout** "Push day" (rose) · scale **Weight** "Only you" (sky) · drop **Water & sleep** "5 of 8" (sky). Section "Start moving" → List rows with 3D tiles: run **Track a run or walk** / GPS, live with your crew · **Add a past activity** / Badminton, yoga, cricket and more · **Join a challenge** / {Dec 100K steps · 214 joined}. Last row: trophy **Share a win with your crew** → 20.
- Dynamic subtitles: next meal by time, today's template, water count.

### 13 Log food · search `[145:11445]` · RESKIN · `vFood()` search
- Nav "Add to {Lunch}"; meal Chips (Breakfast · Lunch · Snacks · Dinner; current selected); Search field (value "paneer"); Section `RESULTS FOR “{PANEER}”`; result rows: name Headline + "1 katori · 150 g · 265 kcal · 18 g protein", trailing + Icon button (adds; becomes check); sticky footer summary "{1} item added · 265 kcal · 18 g protein" + [Done].
- **13b loading `[145:11502]`:** skeleton rows. **45 no results `[145:11559]`:** **No match for “{query}”** / Try a shorter name, or add it once and we’ll remember it for next time. / [Add as custom food] → 89d / Section "DID YOU MEAN" rows.

### 14 Food detail `[145:11598]` · RESKIN · `sheet:'pick'`
- Nav "{Paneer bhurji}" + ☆ favourite icon; hero: 3D egg/curry, Metric L **265** kcal, "Home-style, cooked in 1 tsp ghee"; "Portion" chips (½ katori · 1 katori · 1½ katori · 2 katori) + Footnote "1 katori = 150 g"; macro row 3 tiles Protein 18 g · Carbs 6 g · Fat 19 g; mint fit note with 3D check: "Fits your day. Protein left drops from {57} g to {39} g, and you stay {415} kcal under target."; footer [Add to {Lunch} · {265} kcal].

### 89a Food · log a past day `[145:11644]` · RESKIN · past-day picker in `vFood()`
- Sheet: **Log for which day?** 5 Week-day cells (selectable) / Footnote "You can fill in the last 7 days. Streaks count a day only if it’s logged the same day." / [Log for {Sat 28 Nov}].

### 89c Food · favourites `[145:11683]` · RESKIN
- Nav "Favourites"; Search "Search favourites"; "FAVOURITES · {8}" rows (3D food tile, name, "1 katori · 265 kcal · 18 g P", + button); empty hint "Tap ★ on any food to add it here."

### 89d Food · custom food `[145:11731]` · RESKIN · `sheet:'custom'`
- Nav "New food"; Fields Name, Serving, Calories (kcal), Protein/Carbs/Fat (g, 3 across); Toggle "Save to favourites"; Footnote "Only you see custom foods."; footer [Save food].

### 15 Workout logger `[145:11777]` · RESKIN · `vGym()` active workout
- Nav "{Push day}" + text button [Finish]; timer bar: Metric M "42:18" + rest pill "Rest 1:24" (sky) + "3 exercises · 2 of 10 sets done"; exercise card: Headline **Bench press**, Tag Mint "Try 22.5 kg", Footnote "Barbell · Last time 20 kg × 8, 8, 7"; set table header SET · PREVIOUS · KG · REPS · ✓; rows (done rows check = success fill, current row highlighted accent-tint, inputs Large numeric); [Add set] tinted; Section "UP NEXT" rows "Overhead press — 3 × 10 · last 15 kg".
- Set types (warm-up/drop/failure) only in stress test 15s: optional.

### 88c Gym · rest timer settings `[145:11970]` · RESKIN · `sheet:'timer'`
- Sheet: **Rest timer** chips 0:45 · 1:00 · 1:30 · 2:00 · 3:00; Toggles "Start automatically after a set", "Sound when time’s up", "Use for this exercise only"; [Done].

### 88d Gym · custom exercise `[145:12015]` · RESKIN · `sheet:'customex'`
- Nav "New exercise"; Field Name; "MAIN MUSCLE" chips (Chest, Shoulders, Triceps, Back, Legs, Core; multi); "EQUIPMENT" chips (Barbell, Dumbbell, Machine, None); "TRACKING" row "Track — Weight × reps ›"; [Save exercise].

### 16 Log weight `[145:12056]` · RESKIN · weight log (in `vToday()`/Progress)
- Nav "Log weight"; eyebrow "TODAY · 7:10 AM"; stepper: − Icon button · Metric XL **77.4** kg · + Icon button (0.1 steps; tap number to type); delta line "−0.2 kg since Friday" (label-2, **not green**); 30-day sparkline card "Last 30 days −0.6 kg", axis "1 Nov … Today", goal line "Goal 72 kg by 22 Feb"; lock Footnote "Only you can see your weight. Your crew sees streaks, never numbers."; footer [Save {77.4} kg].
- **16b going up `[145:12095]`:** delta "+1.2 kg since Friday · normal swing" in label-2 (never red/green). No Kinni here.

### 66 Log water & sleep `[145:12134]` · RESKIN · water/sleep cards
- Nav "Water & sleep"; Water card: "Goal 8 glasses · 2 L", glass row (filled sky), "**5** of 8 glasses · 1.25 L", Surface S [+ 250 ml] [+ 500 ml] [Custom]; Sleep card: "Last night", Bedtime 11:40 pm / Woke up 6:25 am fields, Metric M "6 h 45 min", Footnote "45 min under your 7.5 h", "How did you sleep?" chips Poor · Okay · Great; [Save].

### 98a Add an activity `[159:11989]` · RESKIN · `sheet:'activity'`
- Sheet over Today: **Add an activity** / For movement you didn’t track live. It counts towards your 150 active minutes. / chips (multi-row grid allowed here): Walk, Run, Cycle, Swim, Hike, Yoga, Sport, Dance… with 3D icons; minutes stepper − **30** + "Minutes"; [Add {30} minutes].

### 46 Offline · logs queued `[145:12244]` h1266 · EXTEND · global offline banner
- Top banner (butter tint) under the header: 3D signal, **You’re offline** / {2} logs will sync when you’re back. Queued items show Tag Neutral "Not synced" in their Log item. Use `navigator.onLine` + Firestore `hasPendingWrites`.

---
## Flow 04 · Today & Track tabs

Code: tab `track` with sub-views `today` / `food` / `gym` / `progress` → `vToday()`, `vFood()`, `vGym()`, `vProgress()`. Cards: `starterCard`, `comebackCard`, `dailyCard`, `missingCard`, `mealCard`, `workoutCard`, `progressCard`, `bmiCard`, `calendarCard`, `recapCard`, `bgoalCard`, `winsCard`, `gymCard`; sheets `challenges`, `timer`, `warmup`, `bgoal`.

**Shared Track header (65, 22, 23, 24):** eyebrow date "Monday, 30 Nov" (page-track color), Large Title "Track", bell + avatar; Chips row **Today · Food · Gym · Progress** (selected = inverse) — replaces any current sub-tab UI; then on Today/Food a 7-day **Week day** strip (Tue…Mon; peach dot logged, gray missed, today accent). Tab bar with Track active (peach).

### 65 Track · Today `[145:12398]` h970 · RESKIN · `vToday()`
- Layout: header → week strip → **Calories hero** (peach tint, radius 32): eyebrow CALORIES LEFT, Metric XL **680**, ring/progress bar 65%, Footnote "{1,240} of {1,920} kcal eaten" → 3 Stat-like tiles row: **Protein** 96 g "of 153 g" (peach) · **Move** 108 "of 150 min" (sky) · **Water** 5 "of 8 glasses" (sky), each with a thin progress bar → "UP NEXT · DINNER" card: "{57} g protein to go. Paneer bhurji or 3 eggs closes it." + [Log dinner] (Primary M) + [Same as yesterday] (Surface M).
- No Kinni on this screen (body numbers).
- **65b over target `[145:12498]`:** eyebrow "OVER TODAY", Metric XL "+320" in **label color (not red)**, 117%, Protein tile "goal hit ✓" (success-text), next card eyebrow "DONE FOR TODAY": "You’re over by 320 kcal. A 30-min walk covers about half. No pressure."
- Optional top cards (max one at a time, priority: comeback > starter > missed > daily):
  - **81a Starter challenge card `[145:12697]`** (`starterCard`): mint card, eyebrow "STARTER CHALLENGE · DAY {4} OF 21", "{2} of 3 done today", 3 checklist rows with 3D tiles (walk "Walk 4,000 steps", curry "Log every meal", drop "Drink 8 glasses of water"); tap → 81b.
  - **92a Comeback card `[145:12917]`** (`comebackCard`): lavender, Kinni Wave (small) **Welcome back, {Pranil}** / {6} days away. No catching up needed. One small log restarts your streak. / [Log a 10 min walk] [Log food].
  - **92b Daily card `[145:13027]`** (`dailyCard`): butter, 3D sparkles, eyebrow "TODAY’S CARD · {TUE 1 DEC}", **Add 1 egg to breakfast** / You’re ~30 g short on protein most mornings. One egg is 6 g and 2 minutes.

### 81b Starter challenge · detail `[145:12821]` h887 · RESKIN
- Nav "Starter challenge"; hero eyebrow "DAY 4 OF 21" **Build the habit, 3 small things a day** / 17 tasks rotate. Miss a day and the streak pauses, it doesn’t reset.; day dots 1–7 (done mint, today accent ring); Section TODAY rows with 3D tiles + check; Section TOMORROW (yoga "10 min stretch", muscle "Hit your protein", sleepy "Sleep before 11") dimmed; footer [Leave challenge] (Gray L).
### 81c Starter challenge · complete `[145:12890]` · RESKIN
- Kinni Celebrate; **21 days. Done.** / You finished the starter challenge. The habit is yours now. / stats 58 "of 63 tasks" · 19 "active days" · 12 "workouts" / [Share as a win] / [Pick my next goal].

### 22 Track · Food `[145:13135]` h1192 · RESKIN · `vFood()`
- Header + week strip → summary card: Metric L "1,240 kcal" + Tag Mint "On track" + "of 1,920 · 680 left"; macro bars Protein 96/153 g · Carbs 128/200 g · Fat 44/60 g → meal cards (Breakfast/Lunch/Snack/Dinner): header row "Breakfast · 370 kcal · 8:10 am" + add Icon button; Log items ("Moong dal chilla — 2 pcs — 280 kcal · 20 g P"); Dinner empty card "680 kcal and 57 g protein left" + add. Month link → 89b.
- **22b loading `[145:13281]`:** skeleton. **89b Food · month `[145:13572]`:** Nav "November"; summary "22 of 30 days on target" / "Avg 1,880 kcal · protein 118 g · best week: 16–22 Nov"; month grid of Calendar dates colored on-target (mint) / over (peach) / not logged (fill-4) + legend.

### 23 Track · Gym `[145:13683]` h1016 · RESKIN · `vGym()`
- Header → "TODAY · DONE" card (rose tint): **Push day**, stats 52 min · 10 sets · 3,840 kg (Duration · Sets · Volume), mint banner with 3D medal "New PR · Bench press 22.5 kg × 6" → Section "This week · 1 of 4 done" rows (Mon Done · 52 min / Pull day Wed "Rows, lat pulldown, curls" / Leg day Fri / Cubbon Park 5K Sun "Run club · 6:00 am") → Section "Bench press · Last 4 weeks" mini bar chart 17.5 → 22.5 kg with week labels. Entry points: Templates (88a), Start workout (15).

### 88a Gym · workout templates `[145:13780]` · RESKIN · `savetpl` / templates
- Nav "Templates"; "MY TEMPLATES" rows (3D dumbbell tile, **Push day**, "6 exercises · ~55 min · last Mon", Primary S [Start]); "STARTER TEMPLATES" rows (Full body beginner "3 days a week", Home, no equipment "20 min"); footer [New template] (Gray L).
### 88b Gym · edit template `[145:13836]` · RESKIN
- Nav "Edit template"; Field Name; "EXERCISES · 6" rows "Bench press — 4 × 8 · rest 2:00 ›" (drag handle to reorder); [Add exercise] row; [Save template].
### 88e Gym · exercise history `[145:13889]` · RESKIN · exercise history + plateau tip
- Nav "{Bench press}"; Tip-style butter card (3D bulb): **Stuck at 60 kg for 3 weeks** / Try 3 × 5 at 62.5 kg next session, or add a 4th set at 57.5 kg.; "BEST SET · LAST 8 WEEKS" line chart; "MUSCLES WORKED" tags Chest · Triceps · Front delts (muscle map if present); "HISTORY" rows "Mon 30 Nov — 60 × 8, 60 × 8, 60 × 7, 57.5 × 8".

### 24 Track · Progress `[145:13941]` h845 · RESKIN · `vProgress()`
- Header → range chips 1W · 1M · 3M · All → Weight card: "Weight · −0.6 kg this month", Metric L 77.4 kg, line chart with x labels, footer "Goal 72 kg by 22 Feb · 5.4 kg to go" → "Daily average · Last 30 days" 3 tiles 1,860 kcal · 118 g protein · 7,420 steps → "Your wins" card (3D medal) "14 wins · 6 PRs · latest 5K in 30:12" → 21.
### 97b Progress · calendar & your week `[159:11567]` h1275 · RESKIN · `calendarCard` + `recapCard`
- Month calendar card "December 2026" with ‹ › ; legend Moved (accent dot) / Logged food or weight (peach dot); Footnote "{2} days moved this month · longest streak 9 days (Nov)". "Your last 7 days" card + [Share]: rows Active minutes 186 "+42 min vs the week before"; Days you logged 6 of 7 "+1"; Gym sets "−4"; Average calories 1,880 kcal; Average sleep 7.1 h; Average water 6.4 glasses; Weight, 7-day average 76.9 kg "−0.5 kg". Deltas in label-2 (no red/green on body metrics).
### 67 Progress · BMI & report `[145:14009]` · RESKIN · `bmiCard()` + monthly PDF
- Nav "Body & reports"; BMI card: Metric L 25.3, "Slightly above range" (warning-text), segmented scale 18.5 · 24.9 · 30 with marker, Footnote "175 cm · 77.4 kg. At your 72 kg goal your BMI will be 23.5, inside the healthy range."; "Monthly report" card: November 2026 · PDF · "1–30 Nov · weight, calories, protein, workouts, runs", 3 summary lines, [Download PDF]; lock Footnote "Only you can see this. Your crew never sees weight or food."
### 80e Progress · birthday goal `[145:14060]` · RESKIN · `bgoalCard()` / `sheet:'bgoal'`
- Nav "Birthday goal"; hero (butter, 3D target): eyebrow COUNTDOWN, Metric XL **102 days** "to your birthday on 14 March"; goal card **Run my first 10K** "Longest run so far: 6.2 km", progress 6.2 of 10 km + Tag Mint "On track"; "GOAL SETTINGS" Value row Goal "10 km run ›", Toggle "Share with my crew" / "They get a nudge in the last week"; [Save goal].

### 68 Challenge ladder `[145:14103]` · RESKIN · `sheet:'challenges'`
- Nav "Challenge ladder"; current step card: eyebrow "STEP 23 OF 100", **30 push-ups in a day**, progress "18 of 30 done today · resets at midnight"; ladder list: done steps (check, dimmed) above, upcoming numbered 24–26.
### 68b Challenges · crew leaderboard `[159:11268]` h1033 · RESKIN (code has `leaderboard`)
- Nav "Challenges"; hero 3D medal Metric L **23** "levels cleared" / "Strongest: Run Lv 9" / "Clear your next level to post it to your wall."; "Crew leaderboard · This week · active min": rank 1–3 with 3D medal (not 🥇 emoji), avatar, name, "312 min"; your row highlighted accent-tint; Footnote "You’re #3 of 6 this week. Only your friends appear here."; "YOUR LADDERS" rows (3D run "Run — Best: 5.2 km in 29:58 · Lv 9", bolt "Skipping — Best: 6:00 skipping · Lv 6").
### 69 Interval timer `[145:14148]` · EXTEND · `sheet:'timer'` / interval
- Nav "Timer"; chips Tabata · EMOM · Stopwatch (code has interval; EMOM/Tabata presets EXTEND); big ring: eyebrow WORK, Metric XL "0:14", "Round 3 of 8"; settings row Work 20 s · Rest 10 s · Total 4:00; footer [Pause] (Inverse L) [Skip] (Surface L). Keep screen awake.
### 70 Warm-up guide `[145:14182]` · RESKIN · `warmupSheet()`
- Nav "Warm-up"; eyebrow "BEFORE YOUR RUN", **6-minute dynamic warm-up** / Loosens hips and calves. Do each move once, no rest between.; numbered rows: Leg swings 30 s "Front-back, then side to side"; Hip circles "Big slow circles, both ways"; Walking lunges 60 s "Knee just above the floor"; High knees "Quick feet, tall chest"; Butt kicks "Heels to glutes"; Easy jog 3 min "Conversational pace"; [Start warm-up].

---

## Flow 05 · Track me & runs

Code: `#runlayer` via `openRun()` / `startRun()`, `renderRunStats()`, `openRunHistory()`, `openRunDetail()`, `sheet:'winshare'` (run photo watermark). MapLibre + OpenFreeMap tiles.

### 17a Track me · before you start `[145:14242]` · RESKIN
- Full-bleed map with "You" dot; bottom sheet: **Ready for a run?**; chips Run · Walk · Cycle (+ Skip → 98b); Toggle **Keep screen on** / "iPhone stops GPS when the screen locks. We keep it on and dim it to save battery." (Wake Lock API); "Share live location" chips **Nobody** (default) · My crew · Choose…; [Start run].
### 17 Track me · live `[145:14266]` · RESKIN
- Map with route line (accent, 5 px), top pill "Live · {2} crew can see you" (only if sharing) + "Screen stays on"; bottom sheet: eyebrow "RUN · {CUBBON PARK}", Metric XL **3.42** km; 3 Compact stat tiles (sky Time 21:08 · lavender Pace 6′11″ /km · peach Calories 224); [Pause] (Surface L) + **[Hold to finish]** (Inverse L, 1 s press-and-hold with fill progress; prevents accidental stop).
- **55 weak GPS `[145:14333]`:** butter banner (3D satellite) **Weak GPS signal** / Under tall trees. Distance may be off by a little until signal is back.; pace shows "—".
- **56 auto-paused `[145:14368]`:** banner (3D pause) **Auto-paused** / You stopped at {the signal near MG Road}. We’ll resume when you move.; eyebrow "PAUSED · 0:48"; [Resume] (Primary) + [Finish run].
- **17b recording paused (recovery) `[145:14403]`:** sheet **Recording paused at {3.42} km** / KinnFit was closed or your phone locked at {6:21 am}, so GPS stopped. Nothing after that was saved. / [Resume run] / [Save 3.42 km and finish] / Footnote "Tip: keep KinnFit open and the screen on while you run."
- **17c GPS never found `[145:14416]`:** **Still looking for GPS…** / 2 min and no signal. Step outside or near a window. Indoors? Log it as a treadmill run instead. / [Keep trying] / [Log treadmill run].
- **49 location off `[145:14299]`:** Nav "Track me"; **Turn on location to track** / KinnFit needs your location while Track me is on to map your route and pace. We never share your start or end point.; 3 numbered steps (platform-specific); [Open settings] / [Log this run manually].
### 98b Track me · skipping (timer, no GPS) `[159:12319]` · RESKIN
- Nav "Track me"; chips Walk · Run · Cycle · **Skip**; 3D bolt, Metric XL "12:48" "time skipping", "142 kcal (approx)"; lock Footnote "Skipping is timed, so GPS stays off and your location isn’t used."; [Pause] (Gray) [Finish] (Primary).
### 18 Run summary `[145:14426]` · RESKIN
- Nav "Morning run"; mint banner (3D medal) **New 5K PR: 30:12** / 48 seconds faster than 9 Nov (only when PR); 2×2 Labelled stat tiles Distance 5.20 km · Time 31:24 · Avg pace 6′02″ /km · Calories 342 kcal; "Splits" bars km 1–5 (fastest highlighted); footer [Share as a win] → 19/20.
- **18b forgot to stop `[145:14567]`:** butter banner (3D alarm) **Trimmed: you forgot to stop** / You stopped moving at 7:12 am. We cut the 5 h 48 m after that.
- **18c 0.0 km `[145:14637]`:** neutral banner (3D satellite) **No distance recorded** / GPS didn’t catch any movement. Save the {31} min as a workout instead?; tiles show "0.00", "–"; buttons [Log run manually] / [Discard]. **No "Share as a win", no success styling.**
### 83a Runs · history `[145:14708]` · RESKIN · `openRunHistory()`
- Nav "Runs"; 3 stats 42.6 "km this month" · 9 "runs" · 6:12 "avg /km"; chips All · Run · Walk · Cycle; grouped by "THIS WEEK" / "LAST WEEK": rows with 3D activity tile, "Morning run · 5.2 km", "Sun 29 Nov · 31:24 · 6:02 /km", Tag Mint "PR".
### 83b Run detail `[145:14778]` h1012 · RESKIN · `openRunDetail()`
- Nav "{Sun 29 Nov · Morning run}"; map with route (start/end trimmed 200 m if privacy on); 4 stat tiles; Splits; "DETAILS" rows Shoes "Nike Pegasus 40 ›", Felt "Strong ›", Who can see "My crew ›"; rows [Share as a win] (check style), [Edit distance or time]; danger row **Delete run** (confirm sheet).
### 91b Run · share photo `[145:14876]` · RESKIN · `sheet:'winshare'` (watermark)
- Nav "Share run"; 4:5 preview card with photo + overlay "5.2 km · 31:24 / 6:02 /km · Cubbon Park · KinnFit" watermark; chips Stats · Stats + map · No stats; [Share] (Web Share API with file) / [Save to photos] (download).

---

## Flow 06 · Wins, streaks & celebrations

Code: `sheet:'achieve'` (edit/delete win), `winsCard`, achievements in `public/{uid}/events`, streak/level logic in `vProgress()`; `sheet:'winshare'`, `sheet:'birthdays'`.

### 19 PR celebration `[145:14900]` · RESKIN (sheet over 18)
- Sheet: Kinni Celebrate (mint tile) + optional 3D-icon burst; **New 5K PR!** / 30:12 at Cubbon Park. That’s 48 seconds faster than your last best on 9 Nov. / [Share with my crew] (Primary) / [Maybe later] (Surface). Fires once per PR.
### 20 Win composer `[145:14984]` · RESKIN · win/achievement composer
- Nav "New win" + text button [Post]; attached auto card (3D medal, **5K PR · 30:12**, "5.20 km run · 6′02″ /km · auto-added"); textarea (user text, emoji allowed) with counter "108 / 280"; "Who can see this" chips **My crew · 12** · Cubbon Park Runners · Only me; "Tagged" row with avatar chips (@mention).
### 99a Win saved · share picture `[159:12543]` · RESKIN · `sheet:'winshare'`
- Sheet over Wins reel: preview share card (gradient, "kinnfit" wordmark, 3D trophy, **New 5K PR** 30:12, "Cubbon Park · 6′02″ /km", quote "“Finally under 30:30!”"); **Saved** (+ 3D sparkles, not 🎉 emoji) / Your friends will see it in their feed. Share the picture on Instagram, WhatsApp or anywhere. / [Done] (Gray) [Share picture] (Primary).
### 21 Wins reel `[145:15082]` · EXTEND (unified wins) · `winsCard` / profile wins
- Nav "Your wins"; 3 Compact tiles (mint 6 PRs · peach 31 days Best streak · lavender 14 Wins); chips All · PRs · Streaks · Challenges; 2-column grid of Win cards (Bench press 22.5 kg × 6 "Today · PR"; Streak; Distance 100 km "November total"; First pull-up 1 rep "12 Nov"; 5K PR 30:12; Crew challenge Top 3 "Diwali 50K steps").
### 72 Achievement · edit & delete `[145:15132]` · RESKIN · `sheet:'achieve'`
- Full-bleed win photo + caption scrim ("5K PR · 30:12 / Cubbon Park · 30 Nov", reactions); action sheet rows with 3D icons: pencil Edit caption · picture Change photo · eye "Who can see: My crew" · trash **Delete win** (danger) ; [Cancel].
- **72b Win deleted · undo toast `[145:15166]`:** Toast "Win deleted" + Tinted S [Undo]; Footnote under: "Undo for 8 seconds, then it’s gone for good." (soft-delete, commit after 8 s).
### 50 Streak · 7 days `[145:15204]` · EXTEND
- Close Icon button; Kinni Celebrate; eyebrow "LOGGING STREAK" **7 days in a row!** / You’ve logged food every day this week. Your best is 31 days, set in October.; 7 Streak days (active peach); [Share with my crew] / [Keep going].
- **50b missed a day `[145:15246]`:** Kinni Rest; eyebrow "STREAK PAUSED" **You missed Sunday** / Life happens. Use 1 freeze to keep your 6-day streak, or start fresh today. Missed day gray (never red). [Use a freeze (1 left)] / [Start fresh]. Freeze = NEW logic.
### 51 Level up `[145:15330]` · NEW (app-wide levels/XP don't exist in code; only challenge-ladder levels `chLevel()` do)
- Kinni Celebrate; "LEVEL UP" **Level 5 · Steady** / You showed up 4 times a week for a month. Next: Level 6 · Unstoppable.; XP bar "1,500 XP … Level 6 at 2,400 XP"; [See what’s unlocked] / [Close].
### 52 Challenge complete `[145:15356]` · RESKIN/EXTEND
- Kinni Celebrate; "CHALLENGE DONE" **100 km in November** / You moved 100.4 km this month and finished 2nd in your crew.; top-3 rows (rank, avatar XS, name, km); [Share as a win] / [Join December challenge].
### 80c Birthdays · coming up `[145:15393]` · RESKIN · `sheet:'birthdays'`
- Nav "Birthdays" + "Next 7 days"; TODAY row (Rohan, "Today · wished by 3", Primary S [Wish]); THIS WEEK rows ("Thu, 3 Dec · in 2 days", Surface S [Remind me]); Footnote "Only friends who share their birthday show here. Nobody sees anyone's age."
### 80d Your birthday · confetti `[145:15437]` h868 · RESKIN
- 3D sparkles + light confetti (CSS, reduced-motion off); **Happy birthday, {Pranil}!** / {12} friends wished you today. Here’s to another year of showing up.; "WISHES" rows (avatar, name, message); [Thank everyone] / [Set a birthday goal] → 80e.

---
## Flow 07 · Clubs & events

**Concept map — read this first.** In code, the Club tab's "Clubs" segment is the **Huddle** system: map meetups/events (`huddles/{id}`, `hud` state, `#hudlayer`, `openHuddleSheet`, `openHudChat`, `renderHostPage`, sheets `huddle`, `hudinvite`, `hudloc`, `hsafe`). The design adds **persistent clubs** (Cubbon Park Runners: members, rating, join approval, recurring events) on top. Build order: first reskin huddles as **events** (30, 90a–b, 93a–c, 94*), then add the club layer (27 list grouping, 29, 37, 38/75/76, 40) as NEW work with a data model + rules (`clubs/{id}`, `clubs/{id}/members`, `clubs/{id}/requests`; events reference `clubId`). The copy "Cancel Club" / "Leave Club" in some frames means *this event*; use "event" wording in code strings ("Cancel event", "Leave Sunday 5K?").

### 27 Club · List `[145:15475]` h925 · RESKIN (events list) + NEW (club grouping) · `vClub()` clubs segment
- Tab header eyebrow "{Indiranagar, Bengaluru}" + Large Title "Club"; Segmented **Crew | Clubs**; Search field "Search clubs" (tap area chip → 99b); Segmented **List | Map**; featured event card (mint): eyebrow "THIS SUNDAY · 6 DEC, 6:00 AM", **Sunday 5K with Cubbon Park Runners**, avatar stack + "Rohan, Priya + 36 going"; "Near you · {5} clubs"; club rows: 48 px 3D activity tile, name Headline, "Running · 1.2 km · 248 members", Tag M (Mint "Sun 6 am" / Neutral "Waitlist" / Sky / Butter).
- Distances are from the user's chosen point, computed on device, never stored (see 99b).
### 28 Club · Map `[145:15625]` · RESKIN · `#clubmap` (MapLibre)
- Full map; pins = 44 px white circles with 3D activity icon (selected pin larger + accent ring); top overlay Search field + "Search this area" pill + List|Map; bottom preview card (float shadow): club name, "Sun 6 am" tag, meta, "Next: Sunday 5K · 6 Dec, 6:00 am" with 3D calendar. Tab bar visible. **28b loading `[145:15664]`**: gray map + skeleton pins + card skeleton. Cluster pins when >20 (QA 28s).
### 64 Club · no clubs nearby `[145:15752]` · RESKIN
- Distance chips (Within 2 km · 1 km · 5 km · 10 km) — map to existing `opts=[2,5,10,20]`; Kinni Curious; **No clubs within 2 km** / There are 3 clubs within 5 km, including {Lalbagh Walkers}. Or start one, your crew will follow. / [Widen to 5 km] (Surface M) [Create a club] (Primary M).
### 99b Clubs · search near `[159:12707]` · RESKIN · area picker (`sheet:'homearea'`/`hudloc` style)
- Sheet: **Search near** / Your location is only used on this phone to work out distances. It’s never saved or shown. / [📍 Use my location] (Primary, use 3D pin) / "OR PICK AN AREA" chips (Koramangala, HSR Layout, Indiranagar, BTM Layout, Bellandur, Marathahalli, Whitefield, Electronic City, Jayanagar, JP Nagar, Banashankari, MG Road…) — wrap allowed inside this sheet.
### 29 Club detail `[145:15789]` · NEW
- Cover photo header with back Icon button; eyebrow "RUNNING · CUBBON PARK", Title 1 **Cubbon Park Runners**, description Callout; 3 stats (248 members · 3 runs a week · 4.8 rating with 3D star); "Rohan, Priya and Kabir run here" + avatar stack (crew only); Section "Upcoming" + See all: event rows with Calendar date chip (6 DEC), "Sunday 5K — 6:00 am · 38 going"; footer [Join club] (or "Request to join" if approval; "Joined" state).
### 30 Event · Sunday 5K `[145:15909]` · RESKIN · `openHuddleSheet` / huddle detail
- Nav "Event"; eyebrow club name; Title 1 **Sunday 5K**; info rows with 3D icons: calendar "Sunday, 6 Dec · 6:00 – 7:00 am", pin "Bal Bhavan gate, Cubbon Park · 1.2 km from you" (exact point only after joining), run "5 km loop · easy pace · Water at the finish"; "Your pace group" chips 5:30 · 6:00 · 6:30 /km + Footnote "Matches your last 5K at 6′02″ /km. Priya runs this group too."; "{38} going · {4} from your crew" avatar stack; reminder card (butter, 3D alarm) **Reminder set** "Sat, 9:00 pm. Keep your shoes ready tonight."; footer [You’re going ✓] (Surface L, opens 94g) + [Invite crew] (Surface L) — before joining: [Join event] Primary.
- **30b full / waitlist `[145:15969]`:** "60/60 going · event full"; card **You’re #4 on the waitlist** / We’ll ping you if a spot opens. Spots often free up the night before.; footer [Leave waitlist] (Gray) + [Invite crew]. Event spots and the waitlist are NEW (huddles have no capacity field today).
- 30c "Event moved by host" is **removed** — do not build.
### 90a Club event · invite friends `[145:16029]` · RESKIN · `sheet:'hudinvite'`
- Nav "Invite to {Sunday 5K}"; Search "Search your crew"; "YOUR CREW" rows with check (selected), "Going" disabled rows ("Already going"); Footnote "Only friends can be invited. They see the meeting point after they join."; footer [Invite {2} friends].
### 90b Club event · before you join `[145:16077]` · RESKIN · `sheet:'hsafe'` (first meet-up only)
- Sheet: event summary row; 3D handshake **Before your first meet-up**; rows with tiles: pin **Meet in public** "The meeting point is always a public place." · bell **Tell someone** "Share the event with a friend or family." · lock **Your number stays private** "Chat in the event, never on WhatsApp first."; [Got it, join event].
### 93a Club event · chat `[156:9494]` · RESKIN · `openHudChat()` / `renderHudMsgs()`
- Nav(Group chat): 3D run tile, "**Sunday 5K ›**" / "38 going · Club chat"; day divider "Today"; System note (lock) "Only the {38} people going can see this chat. It closes a day after the event ends."; Messages (host tagged "Sid · host"); reactions on messages; Composer(Chat) "Message" (no photo button in event chats).
- **93b report or block `[156:9645]`:** long-press another person's message → inline Pill row under it: [Report] (Surface) [Block {Vikram}] (Danger) [Close] (Surface) → report sheet 95c.
- **93c empty `[156:9788]`:** 3D chat 56; **Say hi to your event** / Ask about the meeting point, pace or parking. {Sid} (host) gets every message.
### 94e Event · cancelled by host `[157:10570]` h868 · RESKIN
- Event screen with top rose banner (3D noentry) **{Sid} cancelled this event** / Sorry about that. Your spot and reminder are cleared. The event chat is now read-only.; footer [Find another event] (Primary) — no join/going buttons.
### 94f Event · member menu `[157:10678]` · RESKIN
- Nav ••• popover: Open in Maps · Report this event (danger) · Block {Sid} (danger).
### 94g Event · leave `[157:10883]` · RESKIN
- Confirm sheet: **Leave {Sunday 5K}?** / Your spot goes to the next person on the waitlist. You can join again if there’s room. / [Leave] (Danger L) [Stay] (Gray L).

---

## Flow 08 · Club host

Code: `renderHostPage()` (host view of a huddle), `sheet:'huddle'` (create), `sheet:'hudloc'` (meeting point). 37/38/75/76/40 are NEW (club entity); 39/90c/94a–d/41 map to huddle hosting (RESKIN/EXTEND).

### 37 Owner dashboard (club host) `[145:16121]` · NEW · host-only
- Header: back, "{Cubbon Park Runners}" + Tag "Owner only"; Title 1 **Host dashboard**; chips This week · November · 3 months; 2×2 stats 248 members "+14" · 72% show-up rate · 12 runs held · 41 avg. per run; card **{5} join requests** avatar stack + "Oldest waiting 2 days" → 40; "Next event · Manage" card: **Sunday 5K** 38/60 bar, "Sun, 6 Dec · 6:00 am · Bal Bhavan gate", pace-group split 11 / 17 / 10 for 5:30 / 6:00 / 6:30; buttons [New event] (Primary S) [Message all] (Surface S). Visible only to the club owner.
### 38 Create club · 1 of 3 · basics `[145:16187]` · NEW
- Nav "New club · 1 of 3" (+ Progress 3/1); cover photo picker card "Add a cover photo"; Field **Club name** with counter "20 / 40"; "Activity" chips Walking · Running · Yoga · Strength · Cycling; Field "Meeting point" with pin icon; "Who can join" Segmented **Anyone · Approval · Invite only**; Footnote "You approve each request. No member cap; each event sets its own spots."; [Next: meeting point].
### 75 Create club · 2 of 3 · meeting point `[145:16241]` · NEW (reuse `hudloc` map)
- Full map with center pin (3D walk/pin) that stays fixed while the map drags; bottom sheet **Where do you meet?** "Agara Lake main gate / HSR Layout, Bengaluru 560102" (reverse-geocode label only if available; else editable text field); Footnote "Drag the map to move the pin. Members see this spot, not your home."; [Next: schedule].
### 76 Create club · 3 of 3 · review `[145:16268]` · NEW
- **When do you meet?** day chips Mon–Sun (multi); Field "Start time" "6:30 am · about 45 min"; "Preview" club card; "Invite Priya and Aditi as first members" row with avatars; [Publish club].
### 39 Create event `[145:16319]` · RESKIN/EXTEND · `sheet:'huddle'` create
- Nav "New event"; Fields Event name; Date + Start (side by side); Meeting point (pin icon); Distance (km) + Spots (people) side by side; "Pace groups (min/km)" chips 5:00 · 5:30 · 6:00 · [+ Add]; Toggle **Repeat weekly** / "Every Wednesday until 31 Mar"; [Publish event].
### 90c Club host · meeting point `[145:16374]` · RESKIN · `sheet:'hudloc'`
- Nav "Meeting point"; Search "Cubbon Park"; "SUGGESTED" rows with 3D pin tiles "Cubbon Park · Bal Bhavan gate — Public · lit · 1.2 km away"; lock Footnote "Once someone joins, the meeting point is locked."; [Use this spot].
### 94a Event · host · menu `[157:9870]` h1007 · RESKIN · `renderHostPage()`
- Event screen for host + "WHO’S GOING · 38 OF 40" card: rows "Sid (you) — Host", "Ananya — Joined yesterday", "Rohan — From your crew", "Vikram — Joined 2h ago" each with ••• Icon button; [See all 38]; footer [Event chat] [Invite]. Nav ••• popover: **Edit details** · **Cancel event** (danger).
### 94b Event · host · remove someone `[157:10029]` h1173 · EXTEND
- Inline confirm card under the row: **Remove {Vikram} from {Sunday 5K}?** / They won’t be able to join this event again, and they aren’t told why. / [Remove] (Danger M) [Keep] (Surface S).
### 94c Event · host · cancel `[157:10345]` · RESKIN
- Confirm sheet (3D noentry): **Cancel {Sunday 5K}?** / All {38} people going get a notification and the event chat closes. This can’t be undone. / [Cancel event] (Danger L) / [Keep it] (Gray L).
### 94d Event · host · edit details `[157:10484]` h856 · RESKIN
- Same form as 39 titled "Edit event", Meeting point field disabled with lock + Footnote "Meeting point is locked because {38} people have joined. To change it, cancel and create a new event."; [Save changes].
### 40 Join requests `[145:16412]` · EXTEND for events (huddle join requests already exist as `huddles/{id}/asks`) · NEW for club membership
- Nav "Join requests" + text button [Approve all]; chips Pending 5 · Approved · Declined; request cards: avatar, name, age-of-request ("2 days"), context Footnote "Friends with Priya · 3 runs logged · 5K best 34:10" (only facts the requester shares), [Approve] (Primary S) [Decline] (Gray S). Multi-select bar for 200+ (QA 40s).
### 41 Event check-in `[145:16543]` · NEW (no check-in in code; needs a `checkedIn` field on the going list + rules)
- Nav "Check-in" + QR icon; hero eyebrow "SUNDAY 5K · LIVE NOW" Metric L **31** "of 38 checked in"; Person rows: name, "6:00 group" / "5:30 group · leader", trailing check (done) or Primary S [Check in]; footer [Show QR for check-in] (Surface L).

---

## Flow 09 · Chats & groups

Code: `vChats()` (tab `chats`), `openChat()` → `#chatlayer`, `renderChatHead()`, `renderMsgs()`, `renderPlans()`; sheets `newchat`, `newgroup`, `groupinfo`, `newplan`, `report`.

### 31 Chats `[145:16603]` · RESKIN · `vChats()`
- Tab header Large Title "Chats" + avatar; Search field "Search chats"; Chat rows: groups (3D tile: run/hearthands/tree), people (avatar), unread = accent time + Badge; preview one line. Floating compose button? No — new message via header "+"/pencil Icon button → 95d. Tab bar (Chats active, sky).
- **31b loading `[145:16675]`** skeleton rows. **43 empty `[145:16769]`:** Kinni Curious, **No chats yet** / Start one with your crew, or join a club to chat about Sunday runs. / [Message your crew] / [Browse clubs].
### 95d New message `[158:11181]` · RESKIN · `sheet:'newchat'`
- Sheet: **New message**; [New group chat] (Tinted L) → 77; Search "Search your crew"; Person rows with status ("Active now", "Moved today", "Last active 2h ago", "Quiet · 3 days").
### 32 Chat · Sunday 5K squad `[145:16790]` · RESKIN · `openChat()`
- Nav(Group chat) "Sunday 5K squad" / "Rohan, Priya, Kabir, you"; day divider; Messages grouped by sender; shared PR card inside a message (3D medal "5K PR · 30:12 / Cubbon Park · 6′02″ /km"); reaction pills under a message; Composer(Chat).
- **32b states `[145:16846]`:** outgoing "Sending…" (60% opacity), "Seen" under last outgoing, failed photo bubble "📷 Route photo" + danger-text "Failed to send · Tap to retry", deleted account incoming = gray "?" avatar + name "Deleted account".
- **95a your message · delete `[156:10038]`:** long-press own message → Pills [Delete] (Danger) [Close]. Deleted message becomes System-note style "Message deleted".
- **95b their message · report or block `[156:10130]`:** Pills [Report] [Block {Rohan}] (Danger) [Close].
- **95c Report message `[156:10224]`:** sheet **Report message** / Reports are private. {Rohan} isn’t told. We review every report and remove people who break the community guidelines.; quoted message; reason chips (single): Harassment or bullying · Threats or violence · Body shaming · Scam, money or selling · Sexual content or nudity · Spam · Something else; Field "Anything else? (optional)" "Add details"; [Send report]. Writes to `reports` (existing).
### 95e DM · photo message `[158:11359]` · RESKIN
- Nav(Person chat) avatar + "Priya Sharma" / "Active now"; photo bubbles (radius 16, caption "Morning loop 🌅", "8:05 am · Seen"); System note "Photos can only be sent in 1:1 chats."; Composer with camera button.
### 33 Story viewer `[145:16903]` · RESKIN · `renderStory()`
- Full-bleed media, top scrim; segmented progress bars (2 px, white); header avatar XS + "Rohan Mehta · 2h" + close; optional run sticker card (eyebrow "MORNING RUN · CUBBON PARK", Metric L 5.2 km, "29:58 · 5′46″ /km · new PR"); bottom reply bar "Reply to {Rohan}" + 3 quick 3D reactions (fire, muscle, clap). Tap left/right to navigate, hold to pause, swipe down to close. **33b image loading `[145:16934]`:** dark shimmer + spinner.
### 77 New group chat `[145:16965]` · RESKIN · `sheet:'newgroup'`
- Nav "New group"; Field "Group name" ("Protein squad 🥚"); selected avatars strip (removable); "YOUR CREW · {4} of 30" rows with checkboxes; footer [Create group · {4} people]. Max 30.
### 78 Group chat · plan & goal `[145:17032]` · RESKIN · `renderPlans()` / `sheet:'newplan'`
- Nav(Group chat) "Pranil’s crew / 12 members"; pinned crew-goal card (lavender): "CREW GOAL · THIS WEEK" **40 workouts together** bar 26/40 "Ends Sun 6 Dec · you added 3"; Plan card inside a message: eyebrow PLAN, **Saturday yoga**, 3D calendar "Sat, 5 Dec · 7:00 am · Indiranagar Yoga Circle", [I’m in] (Primary S) + "{5} going" avatars; composer with "+" Icon button for New plan.
### 85a Group chat · info `[145:17083]` h965 · RESKIN · `sheet:'groupinfo'`
- Nav "Group info"; 3D tile + **Sunday 5K squad** "Group · 6 members · you’re an admin"; 3 Surface M buttons Mute · Search · Add people; "MEMBERS · 6" rows (avatar, name, "Admin" value / check); "SETTINGS": "Group name and photo ›", Toggle "Only admins can add people"; danger row **Leave group**.
- **85b remove member `[145:17152]`:** sheet on member tap: avatar M + name; rows "Message {Kabir}", "Make admin", danger "Remove from group" + Footnote "{Kabir} is told he was removed. He can’t rejoin unless re-added." (use they/them in code-generated copy: "They’re told they were removed."); [Cancel].
- **85c leave group `[145:17208]`:** 3D chat; **Leave {Sunday 5K squad}?** / You’ll stop getting messages. The group sees “{Pranil} left”. You’re an admin, so {Rohan} stays in charge. / [Leave] (Danger) [Cancel] (Gray). (Figma's Primary here should be Danger.)

---

## Flow 10 · Inbox

Code: `vAlerts()` (tab `alerts`, reached by the header bell), `notifs/{uid}/items`, `sheet:'reactors'`.

### 25 Inbox `[145:17232]` · RESKIN/EXTEND (grouped sections) · `vAlerts()`
- Nav(Large + link) "Inbox" + [Mark all read]; three sections:
  1. "REQUESTS {2}" (pinned, actionable): "**Neha Joshi** wants to join your crew" / "Friends with Priya · 1h" + [Accept] (Primary S) [Decline] (Gray S); event invite "Cubbon Park Runners invited you to Sunday 5K" / "Sun, 6 Dec · 6:00 am · Gate 4, Cubbon Park" + [Going] [Not now].
  2. "FOR YOU" (grouped): reactions summary "Priya, Rohan and 4 others reacted to your 5K PR" with reaction counts (fire 4 · muscle 2 · clap 2) "· 12m"; comment "Aditi commented: “Sub-30 next Sunday? 🔥”" "On your 5K PR · 25m"; streak (3D notebook) "7-day logging streak. Food logged every day this week" "Yesterday".
  3. "CREW ACTIVITY": "Rohan ran 5.2 km at Cubbon Park" "Today · 7:42 am"; "Priya set a bench press PR" "45 kg × 5 · Today · 7:05 am"; "Arjun has been quiet for 5 days" + Tinted S [Nudge] "Last move: Wed, 25 Nov".
- Unread rows: unread dot leading + `--kf-accent-tint` background.
- **25b club & crew changes `[145:17311]`:** section "UPDATES": "Sunday 5K was cancelled by Cubbon Park Runners" "Heavy rain warning · 1h"; "Koramangala Lifters was deleted by its host" "Your posts there are hidden · 3h"; "Kabir left your crew"; "You were removed from HSR Yoga" "Hosts can remove members. You can ask to rejoin in 30 days."; "A post you reported was hidden. Thanks for keeping KinnFit safe."
- **44 all caught up `[145:17469]`:** Kinni Curious, **You’re all caught up** / No requests or new activity. We’ll ping you when your crew moves. / [Notification settings] (Surface L) → 84a.
### 26 Seen by & reactions `[145:17488]` · RESKIN · `sheet:'reactors'`
- Sheet: title "Your 5K PR", "Seen by 9 of 12 · 6 reacted"; chips "All 9" · fire 4 · muscle · clap (3D icons); Person rows with trailing reaction icon or "Seen". Paginate at 50 (QA 26s). Fix the known "NaN undefined" bug in this sheet.

---

## Flow 11 · Profile & settings

Code: `vMe()` (tab `me`, from the header avatar), `sheet:'profile'`, `'avatar'`, `'avcrop'`, `'settings'`, `'blocked'`, `'feedback'`, `'delete'`, `'report'`, `vCouple()`.

### 34 Profile `[145:17771]` h1379 · RESKIN · `vMe()`
- Nav "@{pranil.runs}" + gear Icon button (→ 35); Avatar L 96 centered, Title 1 **Pranil Kulkarni**, "Bengaluru · {Runner in training}" (bio); 3 Compact tiles mint 14 Wins · lavender 12 Crew · peach 31 days Best streak; [Edit profile] (Surface M) [Share profile] (Tinted M); goal card **Goal · Lose 6 kg** "by 22 Feb", progress bar with "78 kg start · 77.4 kg now · 72 kg" (own profile only); Section "Recent wins" + "See all 14" → 2-col win grid.
- Other people's profiles: no weight/goal card, show "Public"/"Private" Tag, Add/Message buttons; private + not friend → "This account is private" lock card.
- **71 reels `[145:17843]`** = same profile scrolled to the wins grid (compact header with avatar M, "Public" tag with 3D globe). **71b loading `[145:17888]`** skeleton.
### 91a Profile · crop photo `[145:17933]` · RESKIN · `sheet:'avcrop'`
- Dark full-screen; circular mask; Title "Move and scale" / "Pinch to zoom, drag to move. Only the circle shows."; [Use photo] (Primary) [Choose another] (Gray).
### 87a Profile · couple `[145:17950]` h865 · RESKIN (minimal) · `vCouple()`
- Nav "Couple"; two Avatars L overlapping + **Pranil + Neha** "Linked since Aug 2026"; card "THIS WEEK TOGETHER" **9 of 10 workouts** "You 5 · Neha 4. One more for your shared goal."; "WHAT YOU SHARE": Toggle Workouts and runs (on) · Toggle Food logs "Off by default" · Weight "Off — Never shared" (no toggle); danger row **Unlink** + Footnote "Either of you can unlink. The other person is told."
### 63 Report & block `[145:17999]` · RESKIN · `sheet:'report'`
- Sheet: **Report {Neha}’s post** / {Neha} won’t know you reported. Our team reviews within 24 hours.; reason rows (radio): Spam or fake account · Harassment or bullying · Inappropriate photo · Shares someone’s private info · Something else; [Submit report] (Primary) [Block @{neha.lifts}] (Surface, danger text).
### 63b Profile · you blocked them `[145:18074]` · RESKIN
- Profile header with Tag "Blocked"; card (3D noentry) **You blocked @{arjun.k}** / They can’t see your posts, find you or message you. They aren’t told. / [Unblock] (Gray M).
### 35 Settings `[145:18104]` h1261 · RESKIN · `sheet:'settings'` (→ make it a pushed screen)
- Nav "Settings"; grouped cards, rows with 3D icon tiles + value + chevron:
  - ACCOUNT: person Username "@pranil.runs" → 84d · mail Email "{email}" → 53 · lock Password "Change" (reset email)
  - GOALS & TARGETS: target Daily targets "1,920 kcal · 153 g protein · 8,000 steps" · ruler Units "kg, km"
  - NOTIFICATIONS: bell Reminders & alerts "Smart · Quiet hours 10 pm – 7 am" → 84a
  - PRIVACY & SAFETY: lock Privacy "Activity visible to My crew" → 36 · noentry Blocked accounts "{2}" → 84c
  - HELP & ABOUT: chat Help & feedback → 84e · info About KinnFit "v{VERSION}"
  - Danger rows: **Log out** · **Delete account** → 35b
  - Also: Appearance → 84b, Edit profile → 84g, Download my data → 84f (place under ACCOUNT / YOUR DATA).
  - Owner only: "Owner dashboard" row → 79 (existing `data-tab="admin"`).
### 84g Settings · edit profile `[145:18212]` · RESKIN · `sheet:'profile'`
- Nav "Edit profile"; Avatar L + "Change photo"; ABOUT: Name, Bio, City (value + chevron rows, each opens an edit field); BODY: Height 175 cm, Weight 72.4 kg, Birthday 14 Mar; Footnote "Height and weight are only used for calories. Nobody else sees them."
### 84d Settings · change username `[145:18266]` · RESKIN
- Nav "Username"; Field with "@" prefix + "Available"; Footnote "You can change it once every 30 days. Your old username frees up after 14 days." (match real rule in `usernames`); [Save].
### 84a Settings · notifications `[145:18285]` · RESKIN
- Nav "Notifications"; SOCIAL toggles: Shout-outs · Nudges from my crew · Comments and replies · Friend requests · Birthdays "Morning of, and 1 day before"; CLUBS AND CHATS: Event reminders "2 hours before" · Group chat messages; ME: Daily log reminder "8:30 pm ›" · Weekly recap. Quiet hours row (from 82b) also here.
### 84b Settings · theme `[145:18357]` · RESKIN
- Nav "Appearance"; THEME radio rows: **Match my phone** "Switches with system light and dark" · Light · Dark (check trailing). Sets `data-theme` on `<html>` + localStorage.
### 84c Settings · blocked people `[145:18383]` · RESKIN · `sheet:'blocked'`
- Nav "Blocked"; "{3} PEOPLE" rows (avatar, name, "Blocked 12 Nov", Surface S [Unblock]); Footnote "Blocked people can’t see your posts, find you or message you. They aren’t told." Empty: "You haven’t blocked anyone."
### 84e Settings · send feedback `[145:18417]` · RESKIN · `sheet:'feedback'`
- Nav "Send feedback"; chips Bug · Idea · Something else; textarea; "Add a screenshot" row; Toggle **Include device info** "Phone model, browser, app version"; [Send]. Writes to `feedback` (existing).
### 84f Settings · download my data `[145:18446]` · EXTEND
- Nav "Your data"; 3D notebook **Download everything** / A .zip with your logs, runs, workouts, wins, chats you sent and profile. We email a link when it’s ready, usually within an hour.; "LAST EXPORT" row "27 Oct 2026 · 14 MB · Link expired"; [Email me a copy]. If the app can only do a client-side JSON download (no server), change copy to "Download a file with your logs, runs, workouts, wins and profile." + [Download] — don't promise an email.
### 36 Privacy `[145:18471]` h1150 · RESKIN/EXTEND
- Nav "Privacy"; ACCOUNT TYPE radio: **Public** "Anyone can follow and see Public posts" / **Private** "Only people you approve can follow you"; DEFAULT AUDIENCE FOR NEW POSTS radio: My crew "12 people you added" · Club members "Plus people in your 1 club" · Only me + Footnote "You can change the audience on every post."; LIVE RUNS: Live location "Ask each run ›" "Off until you share it on a run"; Toggle Hide start & end of routes "Hides 200 m around home and office"; DISCOVERY: Toggle Show me in Find people "People can find you by name or @{handle}"; Toggle Show my area to non-crew "Off: others see your city only" (default off); YOUR DATA: Download my data · **Delete account** (danger).
### 35b Delete account · confirm `[145:18558]` · RESKIN · `sheet:'delete'`
- Close Icon button; Title 1 **Delete your account?** / Your wins, logs, chats and crew go in 30 days. Log back in before then to cancel. (match real deletion behaviour; if deletion is immediate, say so); Field "Type DELETE to confirm"; link "Download my data first →"; [Delete account] (**Danger** L, disabled until "DELETE" typed — Figma shows Primary, use Danger) / [Keep my account] (Surface L).

---

## Flow 12 · App owner (admin)

### 79 App owner dashboard `[145:18584]` · RESKIN · `vAdmin()` (admin only, `isAdmin()`)
- Header "KinnFit beta · week of {23 Nov}" + Tag "Owner"; Title 1 **Owner dashboard**; hero "NORTH STAR · WEEKLY CONNECTED ACTIVES" Metric XL **8** "of 12 weekly actives · 67%" + "▲ 2 vs last week · target ≥ 60%"; 2×3 stat tiles with target lines: Activation (48h) 53% "Target ≥ 50%" · Day-7 retention 40% "≥ 35%" · Day-30 retention 29% "≥ 20%" · Log days / week 4.5 "≥ 4" · Push opt-in 73% · Wins / member / wk 0.6 "≥ 1" (below target → warning-text value); footer line "99.2% error-free sessions · First screen p75 · 2.1 s on mid-range Android". Show only metrics the code already computes from `stats/`; hide tiles with no data rather than faking numbers.

---

## QA frames (not screens — use as test cases)

Section 13 `[153:9494]`: **57s** Kin with crew of 150 (story strip scrolls, counts "150"), **57h** Hindi +30% copy (no truncation, Noto Sans Devanagari), **25s** Inbox 200 requests summarised ("Neha and 199 others want to join" + See all), **26s** Seen by 150 paginated, **27s** long club names (2-line clamp), **28s** 50 clubs clustered, **18s** marathon numbers (42.20 km, 4:12:08), **66s** water goal 12 glasses (wrap glasses into 2 rows), **40s** 200 join requests with multi-select bar, **15s** 8 exercises + set types, **20s** audience sheet, **50s** 365-day streak, **29s** 1.2K members + capacity, **65w / 22w** Track Today / Food at **320 px**.
Every screen must pass at 320 px (no horizontal page scroll, chips scroll, tab labels may hide), at 200% text zoom, and in both themes.
