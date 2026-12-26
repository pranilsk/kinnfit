# Changelog

All notable changes to KinnFit. Newest first.

## 6.5.0 - QA swarm fix round: safer account deletion, reports, names and rules (26 Dec 2026)
Found by the QA Guild swarm (31 testers, 62 sub-testers, 6 department reviewers, a director) and fixed by the fix team
(6 fixers, each with a reviewer who approved every commit). Includes 6.4.3. Rules publish: yes.
- Delete account never says "done" while data is left: it stops at the first failed step, keeps the account to retry, deletes the sign-in last, and a second phone shows the finish screen.
- Couple sharing: a failed switch-off is remembered and retried.
- Owner dashboard: "Delete old reports" asks with a count and keeps open and child-safety reports; the reports queue can no longer miss reports (time required, rate-limited).
- Names: look-alike "KinnFit Support" names with invisible characters are refused on phone and server; usernames are claimed in one step and the card must match.
- Communities: a removed member loses the event meeting point and can only cancel their hosted events; leaving or removing someone cancels their events.
- Deleted posts, stories and comments stay deleted if the app closes right away; comment counts can't drift.
- Push: reminders are marked sent only after they are delivered, with a per-run cap; one person can't use up the notification budget.
- Number boxes read "1,200" as 1200 and refuse junk like "12abc" with a message.
- Phone Back no longer closes first-run setup; toasts show above open sheets; failed loads show Retry instead of looking empty.
- Photos stay under the size iPhone Safari can draw (no blank stories); Discover backs off when reads fail.
- Robots run in CI on every pull request (report only for now).
Held for the owner: the terms/privacy wording update (needs the re-accept decision), and the open choices in the swarm report.

## 6.4.3 - Tighter security setting, tidy-up (25 Dec 2026)

- The site's security setting (CSP) no longer lets scripts written straight into a page run, which blocks most injected-script attacks (BUG-002). The splash timeout and the legal pages' contact filler moved into files; the import map is allowed by its exact hash. Run `node tools/csp-hash.mjs` after every version bump; a test fails the gate if you forget.
- Removed an old, unreachable comment sender (BUG-003). BUG-004 was already fixed in 5.3.1; BUG-102 is a design choice.
- Rules publish: no. Push Worker deploy: no.

## 6.4.2 - Pinch to zoom on photos (live 25 Dec 2026)

- Pinch any post or story photo (and photos in chats) with two fingers to zoom up to 4x and move it around; it springs back when you let go, like other social apps.
- The rest of the app still never zooms (ADR 0003). Letting go never also counts as a tap, so a pinch on a story does not skip to the next one.
- Rules publish: no. Push Worker deploy: no.

## 6.4.1 - Comments: edit your own comment, replies with @name (live 25 Dec 2026)
- Comments: edit your own comment. Open its menu (the three dots), tap Edit, change the words, Save (Esc or Cancel keeps the old words). It shows a small "edited" mark. Nobody is notified again. The post owner and the KinnFit owner can still delete any comment; they can't edit someone else's (rules).
- Comments: replies show "@name" of the person answered. Replying to a reply stays in the same thread (one level, like Instagram) and names that person. The server now checks that a reply points at a real top comment on the same post (rules).
- Comments: when a comment with replies is deleted, its replies stay, shown under "Comment deleted"; that thread takes no new replies. The comment count still counts every reply.
- Comments: opening another post forgets a reply you started on the last one (it could point at a comment on the wrong post).
Tests: tests/unit/comments-er.test.js; rules tests at the end of tests/rules/core.test.js.

## 6.4.0 - A forgiving streak (live 25 Dec 2026)
Owner's request, 25 Dec 2026: people manage 2 or 3 days a week, so missing a day must not wipe the streak. Tests: tests/unit/v640.test.js and the v6.4.0 tests at the end of worker/kinnfit-push/worker.test.mjs.
- The streak is the number of active days since it began (food, weight, a workout or an activity, as before). 3 days this week and 3 next week = 6.
- It ends only after 3 days in a row with nothing logged. Missing 1 or 2 days keeps it.
- Streak passes are gone: no "rest passes" number, no pass notice. Track · Progress shows "N active days" and "best", with "Keeps going as long as you don't miss 3 days in a row." and, after a missed day, "Log by <day> to keep it."
- On the last day (2 days missed) Home shows "Today keeps your N-day streak going…" with Got it; the streak card shows a warning.
- The push Worker sends one warm last-chance reminder on that day (from 4 pm, 6 rotating lines, inside the daily limit and quiet hours). The app now tells the Worker the last active day (privacy page updated). Streak lines no longer say "don't let today be the gap".
- Friends' streaks stay visible until they miss 3 full days (was: active today or yesterday).
- The couple streak ("Days you both logged") uses the same rule and now reads "N days together".
- Milestone card and the big-day celebration say "N active days"; the starter task reads "Reach a 3-day streak".
Rules publish: no. Push Worker deploy: YES.

## 6.3.0 - The 15 product choices approved on 24 Dec 2026 (branch feature/v6.3.0, not live)
Owner's "All 15 are good" on the parked items of docs/test-reports/2026-12-24-second-pass.md. Each change has a test (tests/unit/v630.test.js; rules tests at the end of tests/rules/core.test.js).
- New post: "Show numbers" starts on, like every other sharing switch.
- Events: "Use my location" saves the meeting pin to about 100 m (3 decimal places); a spot you pick or move to stays exact (TS4).
- Privacy page: says who sees who viewed a story, with its own "last updated" date; nobody is asked to agree again (P1).
- Stories carry an expiry time (exp) so a Firestore TTL policy can delete them on the server; owner step in SETUP.txt (P3, rules).
- Blocking someone takes them out of the communities you own (C2).
- Suspending someone cancels their upcoming events and closes their communities (no new members); lifting it opens the communities again (TS3, rules).
- Community messages and posts show "Admin" or "Mentor" only while the sender still has that role (W7).
- Groups: only the group's creator can remove an admin, and nobody can remove the creator (any admin can once the creator has left) (C3, rules).
- Public accounts: new switch "Let people who aren't friends comment and cheer", on by default; off hides the cheer button and comment box for strangers and the rules refuse them (TS8, rules).
- Community challenges: when you are below the top 50, a "You" row shows your total with the place "50+" (G7).
- Story viewer: a photo that isn't tall shows whole, with a blurred copy of itself behind (E8).
- Events: "Cancel event" moved to the bottom of the Edit screen, in red, still asking first (E10).
- App errors are reported (at most 5 different ones per app session, no personal data) to a new owner-only errs collection, listed on the Owner dashboard; billing and budget alert steps in SETUP.txt (L3, rules).
- No change, as decided: People you may know keeps listing private accounts (TS2); the 20 friend requests a day stays on the phone (TS6).
Rules publish: YES. Push Worker deploy: no.

## 6.2.2 - Recheck of every 6.2.0 and 6.2.1 fix (branch fix/v6.2.2, not live)
Owner's "go through all the bug fixes again", 24 Dec 2026. 67 items checked: 59 fixed, 7 only partly or not at all (now finished), BUG-084 still the owner's question. Report: docs/test-reports/2026-12-24-recheck.md. Each fix has a test (tests/unit/v622.test.js; rules tests in tests/rules/core.test.js).
- Friends: a remove that could not be saved now says "Couldn't remove" and the friend comes back; the 6.2.0 fix never triggered on screen (BUG-096).
- 18+: accepting a friend request and cheering a stranger's post now need your own adult private document, like the other ways of reaching people (BUG-097, rules).
- History: older walks and runs draw their outline from the trimmed route when "Hide start and end" was on (BUG-098).
- Track, Food, Gym: a connection change keeps what you typed in an open sheet as well as on the page (BUG-099).
- Names: a new or renamed group, and a group invite's sender, can't be called "KinnFit Support" or similar; the screen says why (BUG-100, rules).
- Interval timer: "Custom" keeps the numbers you typed (BUG-101).
- Posting: only one Cancel shows under "Posting…" (BUG-103).
Rules publish: YES (friends create, stranger cheers, group names, invite sender name). Push Worker deploy: no.

## 6.2.1 - Remaining fixes from the second test pass (branch fix/v6.2.1, not live)
Owner's "fix remaining bugs", 24 Dec 2026. Each fix has a test (tests/unit/v621.test.js; rules tests in tests/rules/core.test.js).
- Food: editing, deleting or bringing back one of your own dishes is one save, so a closed app can't lose it (T4).
- Communities: leaving checks the connection before anything of yours is deleted (C4); settings save only what you changed, so another phone's older copy can't undo changes (W5).
- Camera: "Camera is off" stays when you switch Post/Story (S3); picking from the gallery turns the camera off at once (S4).
- Focus and size: after posting, focus goes to the new post (E2); a sheet that replaces another gets the focus, and the story buttons are 44 px with Delete apart (E5); cheer, comment, "Share my week", "Edit goals", Mark read and the story + are at least 44 px (E7); the story viewer keeps focus on the same button (K1).
- Track and gym: the rope chip says "Skipping" (E12); the live run's Back says to tap Finish (T11); a second Finish does nothing (T7); a connection change keeps what you typed (T5); closing Workout ends the interval timer and its awake lock (G3); a past workout keeps what you typed and refuses a time still to come (G8, G9).
- The phone Back closes the streak celebration (G4); challenge Leave and Delete ignore a second tap and Delete closes only its own page (G5).
- Inbox: Mark read says when requests still wait, and says when it failed (F6, F8).
- Account: deletion finds every comment, not only the last 300 (A1); a failed "Private" write is retried and says so (A3); data download adds bio, link, who you blocked, stories you viewed and run outlines (P5).
- Moderation: the second strike and the ban are saved together (D6). Rules: a friend request can't come from "KinnFit Support" or "Admin" (X3).
Rules publish: YES (X3, one line). Push Worker deploy: no.

## 6.2.0 - Posting, stories, who viewed my story, walk and run history (branch claude/fix-v6-2-0-750403, not live)
Owner's voice request, 23 Dec 2026, and the overnight check that followed.
- Posting: after Post a clear "Posting…" screen stays until the post is really saved, then you land on Kin (or your profile for "Only me") with the new post at the top. Cancel, the close button, Esc or Back while it saves asks "Stop posting?"; Stop really stops it, also a post still waiting without internet. A slow connection says so and keeps waiting; it no longer says "Couldn't post" while the post was still on its way (that is why cancelled posts appeared later).
- Posting is faster: the photo's best quality is found in at most 5 tries instead of up to 9 (the same picture is saved).
- Stories: while a story is open the Kin feed or profile behind it no longer moves, and it is exactly where it was when the story closes.
- New: who viewed your story. Your own story shows an eye with the number; tap it for the names and times. Only you can see the list; a viewer adds only themselves; blocked people are left out either way. Posts are unchanged.
- Track: "Past walks and runs" is on the tracker's start page. Each walk, run or ride shows date, distance, time and its route as an outline. New ones keep a small outline (40 points at most); older ones take theirs from the saved route once. Timed activities have no route.
- Fixed from the overnight check (BUG-073 to BUG-078): "Show more comments" did nothing; Back left a story open or the camera on; double taps on Send reply, community invite Decline/Block and Create group; a camera photo now says "Preparing your photo…"; editing a food entry or a set is saved in one go (no lost or doubled entries); Enter twice on a big weight change asked twice; a report notice that is gone now says so.
- From the QA team's review of this version (BUG-079 to BUG-083): "who viewed" says when it could not load (with Try again) instead of "nobody"; Undo says "removed" only when it really is; "Past walks and runs" waits for older days instead of saying none, and has Show more; a cancelled post answering late no longer lets a double tap post twice; a story shared again does not show the old one's viewers. Closing a story keeps the feed where it was (it jumped to the top, BUG-085, found by hand in the browser). Edit set closes again after saving (BUG-086, a slip made earlier in this version); while posting, Cancel has the focus and screen readers no longer repeat the status every second (BUG-087); Block on a group invite says so if it fails (BUG-088). Without internet it says "Needs internet." instead of hanging (BUG-089).
- The six high bugs from the second test pass (owner: "Fix the 6 first"; BUG-090 to BUG-095): a sent story reply now leaves the box empty, so it cannot go twice; "A little about you" shows why "See my targets" did nothing (Lose fat at a low weight, or no date of birth); a run restored after the app closed starts GPS again on Resume, and the closed time adds no distance; a new routine cannot take the name of another one (it used to replace it without a word); Back in the routine builder asks before throwing a started routine away; 18+: sending requests, starting chats, commenting, hosting or joining events and joining communities now need your own private document (created only with an adult date of birth); older accounts without a date still work.
- Not changed, owner's choice: the "Public in {city}" switch on a post does nothing (BUG-084, the same in 6.1.0).
- Owner's "fix all the bugs" (second pass, until the morning stop): friend requests and Accept say "friends" only when it really saved, a failed remove friend says so, an expired request of yours no longer auto-friends; Esc keeps a typed story reply; one Cancel while posting; a story says "Adding to your story…"; the host gets no "You're in" for their own event; audience Save saves once; the post hint says words alone are enough; the run outline follows "Hide start and end"; account deletion removes your story views and comment stamps; community events and their notices only from people allowed to host; cheer notices from non-friends only for a real cheer. Product choices are parked in the second-pass report.
Rules publish: YES. Push Worker deploy: no.

## 6.1.0 - 24 bug fixes from the full check (branch fix/v6.1.0, not live)
Includes 6.0.1 and the QA robots. Fixes BUG-048 to BUG-070 and BUG-072; BUG-071 (photos) needs the owner's decision first.
- Notifications: muted chats stay quiet. A cancelled event, a new time, a freed place, a removal or a decline rings the phone. Community owners hear about join requests (Inbox and phone), and people hear when they are approved, get a new role or are removed. Posts by a community's owner or admin ring its members (at most 40 phones). Each request for an event is its own notification. A photo says "Sent a photo".
- A phone that changes hands no longer gets the last person's notifications. A sixth phone is told that the first is now off.
- Fewer database reads: Discover, suggested people and community members are kept on the phone for a while, and a large crew's feed reads less.
- Fixed: a double tap on Add asked the next person too; saving a bio recorded a weigh-in, or was refused at goal weight; a new person's first post did not show on Kin; typed sleep hours also saved times nobody gave; the camera stayed on after Back; comments after the first 100; empty chats in the list; weeks called days on Progress; "Make a plan" with no chats; small layout slips.
- From the security and code reviews of this version: only a former member can be told they were removed, a notice sent again does not ring again, and being taken off someone's close friends no longer reloads the feed.
- A button that waits for a question or a save keeps the person it was pressed for, also when the list moves under it (removing from a challenge, making an admin, inviting, invite links).
- New robot: `npm run qa -- two` plays two people through ask, approve, join and remove.
Rules publish: YES. Push Worker deploy: YES (the notification fixes need it; the app works without it).

## 6.0.1 - Login ring reaches the screen edge (branch fix/login-ring, not live)
- Fixed: the ring in the corner of log in, reset and sign-up stopped 20 px before the edge of the screen.
Rules publish: no. Push Worker deploy: no.

## 6.0.0 - The Lap: a new look for the whole app (20 Dec 2026)
Owner's request: restyle every screen, then put it live. Ships everything under 5.9.0 below.
- One idea runs through it: a ring stays open until something is done, then closes. It is the logo, the opening, your goals, food, water, sleep, the timer, challenges and the Join button.
- Opening: the ring flies from the middle of the screen into the logo. Welcome has moving colours. Log in, sign-up, reset and verify are rebuilt, with a corner ring that fills as you type.
- Communities and events without a cover get their own colours and activity picture, the same every time. The map is dark on every phone, with coloured pins.
- Short posts with only words stand on the writer's colour, in the feed, in communities and on profiles.
- Food has no cards: one protein ring, plain numbers, meals as rows. Water is one big ring with - and +. Sleep is a ring that fills from your times.
- Movement: a banner grows into its page, a cheer sends out a ring, and a 7, 30, 100 or 365 day streak fills the screen once. Phones set to less motion skip all of it.
- Tests changed on purpose, because the design they checked was replaced: the water pills, the quote marks on word posts, the picture on Your clubs cards and the "I have an account" button (now "Log in").
Rules publish: no. Push Worker deploy: no.

## 5.9.0 - Every page in the profile's style (went live as part of 6.0.0)
Owner's request: redesign every page the way the profile was redesigned; pictures first, then live.
- **New look, part 1 of 4 (the basics, "The Lap")**: new font Anek Latin (self-hosted), warm near-black and chalk instead of blue-grey, thicker icons, a colour pair for each person's initials. Tabs show a dot; chips and segments fill in; fields are a line, not a box; new switches, steppers and tick boxes. Shared rules live in the new `lap.css`.
- Everywhere: one 20 px margin, no boxes round numbers or rows, titles in the middle with plain icons, tabs as text with an underline, pictures edge to edge, more space between sections. Sheets no longer let the page behind show through their words.
- Kin: smaller story rings, your week as one line with Share, one next event, posts with bare Cheer and comment icons. Share your week leaves weight out unless it is switched on, every time.
- Chats: Your crew is the first row; filters are text; search opens from its icon; requests have their own page.
- Club: the map is top left; Discover and Yours are tabs; wide banners with what is next and Join.
- Track: Today is one ring split per goal, with what comes next in words; Progress is streak, one edge-to-edge trend, six numbers, calendar, records, then rows. The monthly report, birthday goal and achievements open on their own.
- +: Post and Story on top, twelve plain icons, one button for what is likely next.
- A friend's profile has the same layout as yours, with their streak on the ring.
- Kin and Track now count active minutes the same way.
- Fixed: after joining a community straight from a list, the page stopped taking taps (a closed sheet left an empty page over it). The joined community also leaves Discover at once.
- Fixed: "Ask to join" in a list sends the request (it opened the Join sheet, which the rules refuse).
- Fixed: the "friend requests" row in Your crew opens the requests again.
- Fixed: the weight switch in Share your week can be reached again; it starts off every time.
- Fixed: 90-day and 1-year food sentences say weeks, not days.
Rules publish: no. Push Worker deploy: no.

## 5.8.2 - Track ring back in its card (19 Dec 2026; branch fix/track-ring)
- Fixed: in 5.8.1 the goal ring on Track > Today sat on top of the page title. The new profile photo ring had reused its style name (`.kf-ring`); the photo ring is now `.kf-photoring`.
Rules publish: no. Push Worker deploy: no.

## 5.8.1 - Undo closes fast, redesigned profile (19 Dec 2026; branch fix/undo-and-profile-numbers)
Owner's voice request.
- Undo: lasts 2 seconds everywhere (it was 4 to 8, and paused while touched). Touching anywhere else closes it, and any other short message, at once. Someone who reaches the button by keyboard gets 5 seconds. The message rises in place; it used to slide in from the right edge with Undo off screen.
- Profile (Figma 10.1 v5.8.1): the photo wears the streak, as a ring that opens at the bottom for a small flame and the days; with no streak the ring is plain. Posts, crew and level are three plain numbers, evenly spaced, no boxes. More space, one 20 px margin, text-only sides, posts edge to edge.
Rules publish: no. Push Worker deploy: no.

## 5.8.0 - Track colour and glass cards, whole-meal food log, profile sides, smoother map (19 Dec 2026; branch feature/track-profile-polish)
Owner's voice request; colour, plus-sheet layout, card style and two extras picked by the owner.
- Location: nothing is filled in by itself any more. A new community and a new event start with no location; an event offers "Community's usual spot" as one tap. Banners print only the name unless you type a location (or tap "Use <area>").
- Map: the panel follows the finger and glides to a stop using transform only; less blur; the map draws at 2x at most; redraws no longer resize or reload the map; zoom, pick and recentre glide; the map library loads ahead while you look at the Club list (not on data saver).
- Your clubs: Clubs is the first of five options beside Going, Hosting, Requested and Past.
- Create sheet: Post and Story as two wide buttons, then four in every row.
- Track (Today): one calm colour, sage green, and a glass card per goal. Progress is unchanged.
- Food: each meal is a full-width glass card with its calories and protein. Adding to a meal opens four dish boxes that search the food list, with amounts, "Add another dish" (up to 10) and one button that saves them all. The Search food box still adds a single food.
- Profile: photo on the left, name and numbers beside it, bio below, then Posts | Communities (the ones you host). Share moved to Settings > People; where sharing isn't supported it copies the text and says so.
- Club: a failed load says "Couldn't load communities" with Try again, not "No communities".
Rules publish: no. Push Worker deploy: no.

## 5.7.0 - Club phase 3 (scam checks, host track record), banner maker, Bangalore seed fixes (19 Dec 2026; branch feature/club-phase-3)
Owner's requests: "start phase 3", fix what the Bangalore seed found (docs/audits/BLR-SEED-2026-12-19.md), and keep the seed banners as backgrounds people can pick.
- Banner maker: every Add cover / Change cover (new community, community page, new event, event page) opens "Make a banner": 24 backgrounds and 24 sport icons, the name and area written on it, or "Choose a photo instead".
- Money checks (C10): asking for money or UPI (₹ amounts, UPI ids, GPay, PhonePe, Paytm, "pay me", "registration fee") is refused in community posts, community chat, event chat, the community About and house rules. Normal words like "entry gate" still go through.
- Host track record (C11): the event page shows "Hosted N events near here · M went" from the host's past events, or "New host · first event near here". Needs a new Firestore index (published by the deploy).
- The safety card before a first join also says never to share a UPI PIN or OTP.
- Names: reserved words (admin, support, official, moderator) are matched as whole words, so "Badminton" and "Supporters" work (S1).
- A Club page with only your own communities nearby now says so and links to Your clubs (S2).
- Events made from a community start with the community's banner (S3).
- "Exact spot · only for people going" replaces "members only" on events (S4); the owner's limit text says 30 (S5); finding a free community slot checks all slots at once (S7).
- Club page: the distance slider is gone from the page (owner). Filters is now a tidy list: Distance, Activity and When rows show the current choice; tap one to open it (Distance opens the slider). One open at a time.
- Comments: Reply now starts a thread under that comment. Replies stay hidden behind "View N replies" until tapped; replying opens the thread and shows "Replying to Name" with a cancel. Comments gain an optional `re` field (rules).
- Map (owner): the map button opens the map full screen, like a maps app. Glass buttons float over it (back to the list with the area name, list, my area, zoom), and a glass panel at the bottom holds search, Filters and the nearby communities. Tap or drag its handle for small, half or full; tap a community to fly to it and see its card. The tab bar hides while the map is open.
- Invite (owner): an Invite button on every community page. Anyone in it can share or copy a link that opens the community. The owner also gets a 6-character join code (no 0, O, 1 or I) that friends type in Club search, and can still invite friends directly with a notice. New `kcodes` collection (rules).
- Not done: a new-account hosting limit. The rules can't see how old an account is (no creation date in sign-in tokens, no server), so it needs a backend.
Rules publish: YES (names whole-word, comment replies, join codes) and indexes (host record). Push Worker deploy: no.

## 5.6.2 - Owner account can seed a city (19 Dec 2026; branch feature/owner-community-seed)
Owner's request: create 20 to 30 Bangalore communities from the owner account. The rules allowed 3 communities and 3 upcoming events per account.
- Only the KinnFit owner account (the admin email in the rules and config) may own up to 30 communities and host events without the 3-upcoming cap. Everyone else is unchanged.
Rules publish: YES. Push Worker deploy: no.

## 5.6.1 - Club phase 2: members-only events, who can host, member alerts (19 Dec 2026; branch feature/club-phase-2)
Owner's request: build phase 2 of docs/audits/CLUB-END-TO-END.md.
- Hosting from a community asks "Who is it for?": Members of <community> only (default) or Members and people nearby. A members-only event is hidden from Discover for everyone else, and its page shows "Only members of <community> can join" with a link to the community. The rules enforce it: only current members can join or ask.
- Community Settings has "Who can add events": Admins only (default), Mentors and admins, or Everyone. Allowed members get the Event button and add their own event to the community's list.
- When an event is made in a community, every member gets one notice ("added an event in <community>: <name>, <time>"), which opens the event.
- A community's Feed starts with a "Next up" card for its next event.
Rules publish: YES (src/firestore.rules: event kc/mo fields, members-only joins and asks, host setting, member-added events, club_kcev notices). Push Worker deploy: no.

## 5.6.0 - Events live inside communities (19 Dec 2026; branch feature/club-end-to-end)
Owner's request: hosting an event outside a community made no sense, and inside a community the option was hidden. Plan and audit: docs/audits/CLUB-END-TO-END.md (phase 1).
- No more stand-alone events from the Club page: its "Host an event" button and the "Or host a one-off event" link are gone; Start a community stays.
- Every "Host an event" (the + sheet > Event, Your events) now asks which of your communities it is for. With one, it goes straight in; with none, it offers to start a community.
- Inside a community, owners and admins have an Event button next to Chat and Members on every tab. Before, the owner only found "New event" on the About tab.
- Hosting from a community says "For <community>" on each step and starts from its activity, area and members-only meeting point.
- The event page shows "Part of <community>" with a link back. Publishing says "Your event is live in <community>".
- Your events opens on the list that has your events (a just-hosted event no longer looks gone). Host again keeps the community.
- The community action row fits a 360 px phone (icon over label, equal columns).
Rules publish: no. Push Worker deploy: no.

## 5.5.1 - Top-left buttons per tab, Your clubs cards (19 Dec 2026; branch feature/headers-your-clubs)
Owner's request: the Chats icon showed on every tab; it now lives on Kin only, and each tab gets its own top-left button.
- Kin: Chats icon top left (unchanged).
- Club: top left is "Your clubs". It opens your joined clubs as large picture cards (cover, name, kind, area, members, about), scrollable; tap it again to go back. The header search icon is gone; the search box is always shown, with a short "Search" placeholder, and its x now empties the box too.
- Track: a calendar icon top left opens History (Progress). It no longer also sits on the right.
- Profile: top left is now Edit profile; the separate Edit profile pill is removed (Share stays).
Rules publish: no. Push Worker deploy: no.

## 5.5.0 - Profile in the tab bar, Chats top left (19 Dec 2026; branch feature/profile-tab)
Owner's request: your photo showed at the top of pages and felt repeated; Profile now lives in the tab bar instead.
- Tab bar: Kin, Club, +, Track, Profile. Profile is where Chats was.
- Chats moved to the top-left icon on Kin, Club, Track and Profile (where your photo was), with one badge for unread messages and friend requests. The bell stays top right.
- Profile's top-left Back button is now the Chats icon (Profile is a tab, so there is nothing to go back to).
Rules publish: no. Push Worker deploy: no.

## 5.4.1 - Check after v5.4.0 (19 Dec 2026; branch release/v5.4.1)
- Friend requests now count on the Chats tab badge instead of Club, since they live in Chats › Your crew. The Your crew row says "3 requests" instead of "3 new".
- Kin draws its Bengaluru cards once (they are off today, so nothing visible changes).
Rules publish: no. Push Worker deploy: no.

## 5.4.0 - No more Crew | Communities switch (19 Dec 2026; branch release/v5.4.0)
Owner's request: move things, change nothing about how they look.
- Kin: one feed. Your friends' posts and your communities' posts are mixed, newest first, with your communities' challenges and this week's events on top. No Crew | Communities switch.
- Club: communities only. The Crew option is gone; the switch shows only when Pods is on (Communities | Pods).
- Chats: a "Your crew" button at the top opens the same crew list as before (search, requests, friends, add friends). Back, or the Chats tab, returns to your chats. Old links to Crew open it there.
- Backlog: ask for every permission once at sign-up, and GPS runs in the background, both after the redesign and store apps.
Rules publish: no. Push Worker deploy: no.

## 5.3.2 - Bugs from the second experience audit (19 Dec 2026; branch release/v5.3.2)
Only bugs that the coming redesign won't touch; layout, position and design changes wait for it.
- Streak: one number everywhere. Streaks were counted over the last 180 days only, so a 181-day streak showed 180 on Track and 181 on Profile. Now two years are counted, and Profile and the card friends see use the same streak as Track (rest-day passes included).
- Sign-up: when there are no communities to join, the step no longer says "Pick at least one" with a greyed-out Continue; Continue just goes on. "Find your crew" says it is optional instead of looking like a fourth step after "Step 3 of 3".
- Food: Copy a meal counts only foods that can be copied ("Yesterday (6)" with nothing to copy is gone), and days that haven't happened yet can't be picked in the week strip.
- Story viewer: the day is shown once ("Yesterday, 4:17 pm"), not twice.
- The settings icon is a gear (it looked like a sun). The join sheet says "cheers", the app's word, not "claps".
- Rules publish: no. Push Worker deploy: no.

## 5.3.1 - The rest of the experience audit (19 Dec 2026; branch release/v5.3.1)
Every screen was measured again on the 5.3.0 build. What was still open:
- Tap areas really reach 44 px now. In 5.3.0 the Crew/Communities and Today/Progress switches, chat and Inbox filter chips, Club's Filters and Map buttons, community rings, Add to your story, suggestion Add and Don't suggest, Cheer, Comment, Going?, Edit profile and the Activity minutes buttons still stopped at 18-42 px (their own box or the row they sit in cut the bigger area off). Same look.
- Email links on Help and the Safety centre are full-height rows.
- Community and event chats show "Sending" or "Sends when you're back online" under a message that hasn't reached the server yet (1-to-1 chats already did).
- The Club map no longer logs "Expected value to be of type number" warnings.
- Sheets and menus fade out over 150 ms when they close, instead of vanishing (also with reduced motion, where it is the only motion). The dimmed background behind them is the spec 50%, fading in over 300 ms.
- The workout summary compares with the last time you did the same routine, even if you renamed it.
- The birthday typed during sign-up is kept per account, so a second account on the same phone can never pick it up.
- Your very first cheer gets a short thank-you.
- iPhone: with the keyboard open, a chat (or comments) no longer slides up under the status bar with a gap above the keyboard. iOS was also scrolling the screen behind the chat; that screen is now held still while the keyboard is up.
- iPhone keyboard, every text box: sheets, pop-ups, comments, story replies and the post editor now sit in the space above the keyboard the same way chats do, and the bottom bar hides while you type.
- Security check: no text box can inject SQL. The app's data is in Firestore, which takes no SQL; the push Worker's reminder table (D1) uses fixed statements with bound values only (now tested).
- Kept as the owner decided: Club shows Communities before Crew; one dark theme.
Rules publish: no. Push Worker deploy: no.

## 5.3.0 - Fixes from the full experience audit (19 Dec 2026; branch release/v5.3.0)
- Fixed (blocker): an account whose sign-up record never saved, on a phone with no saved birthday, ended on "Something went wrong" and could not get out. Setup now asks for the birthday on About you (same 18+ check), saves the account record, and claims the friend code only after that. Startup also runs once instead of twice.
- Making someone a community admin, mentor or ordinary member now asks first.
- Sheets and menus are still glass but 84% solid, so the feed no longer reads through the buttons; solid when the phone asks for less transparency.
- Reduced motion now means almost no motion (it made every margin and height animate); tab switches fade for 150 ms otherwise.
- Community posts say Cheer, like everywhere else. One wording for deleting a post.
- Create › Challenge opens New challenge; Create › Plan asks who the plan is with, then opens the plan form in that chat.
- Club › Crew shows one "N friend requests" row instead of a second set of Accept/Decline buttons.
- Report and Block on a stranger's profile moved into the ⋯ menu.
- Workout summary: a short celebration, how it compares with last time, and your streak.
- Leaving the Club map no longer logs an error. Share copies the link when the share sheet isn't available. Send is greyed out until there's a message.
- Bigger tap areas for segments, chips, small buttons, text buttons, reactions, inline links and checkboxes (same look). Focus returns to the button that opened a sheet. Your own avatar shows your initial, not "Y". Landscape hides the stories row and uses a solid tab bar. Create labels wrap instead of cutting off.
- Site: HSTS header and a real 404 page.
Rules publish: no. Push Worker deploy: no.

## 5.2.2 - Fixes from the live bug report, and fewer repeats (18 Dec 2026; branch fix/v5.2.2-report)
- Track › Today updates as soon as a logger closes (it kept saying "Nothing logged yet today").
- Club: picking an area no longer says "Couldn't load communities/events". Area saves queue in order, a refused search saves the area again and retries once, and the message blames the connection only when offline. Opening Club saves the area once, not twice. Club starts where the phone is when location was already allowed.
- Sleep starts with the last bed and wake times (or 23:00 to 07:00); weight starts with the last weight.
- Runs start by themselves after 5 seconds instead of asking about weak GPS.
- Profile › Share copies, or shows the username, instead of failing silently. An empty comment says "Write a comment first."
- Fewer refused calls: no Discover copy (nothing shows Discover), no read of a friend request that isn't there.
- One object, one place: the comment count is only on the 💬 pill; your communities aren't repeated in "Communities near you"; the event page has one Chat and one Add to calendar.
- Privacy policy: birthday default corrected; Discover copies stopped.
Rules publish: no. Push Worker deploy: no.

## 5.2.1 - Everyone is suggested, and sign-up moves on again (18 Dec 2026; branch feature/v5.2.1-suggest-everyone)
- Fixed: in 5.2.0, tapping "Looks good" on the About you step of sign-up saved the profile but did not move on to the next step.
- Owner's call: no question and no sign-up tick. Every member is suggested in People you may know and announced as new, unless they switch off "Suggest me to people on KinnFit" in Settings, Privacy and safety. Each member's own app adds them (once a day).
- Fixed: People you may know could stay empty for the rest of the day after the first time the app was opened (since 5.0.3). The day's saved people were only shown if they were in that session's freshly mixed list; now anyone who can't be shown is swapped for someone who can.
- Owner's call: new profiles start with everything on: public profile (posts can show on Discover, with city), birthday shown to your crew, suggested in People you may know, announced as new, and every notification kind. Each can be switched off in Settings. Existing members keep their current settings. Marketing email stays off until someone says yes.
- Privacy policy updated.
Rules publish: no. Push Worker deploy: no.

## 5.2.0 - Friend suggestions for everyone who says yes (18 Dec 2026; branch feature/v5.2.0-find-people)
- Why: most accounts are private, so People you may know was empty for most people (it only knew friends of friends on public accounts, your communities, your groups and Discover posters).
- New members: the sign-up tick now reads "Tell people on KinnFit I joined and suggest me to them". Left on, they can be suggested to everyone.
- Existing members are asked once: "Let people on KinnFit find you?" Yes shows your first name and photo in People you may know. Not now is not asked again.
- Settings, Privacy and safety: new switch "Suggest me to people on KinnFit". Off deletes the entry.
- Privacy policy updated (new row). Deleting your account deletes the entry.
Rules publish: yes. Push Worker deploy: no.

## 5.1.0 - Share card, community challenges and notifications (17 Dec 2026; branch feature/v5.1.0-fast-share)
- Share card: after a run, a workout or an activity, one picture with up to three numbers. Add a photo, post it to your crew and communities, or share the picture anywhere. You see it first; nothing is posted until you tap Post. Routes keep their ends hidden; weight lifted is off until you switch it on.
- Community challenges: the owner or an admin starts one goal a month (distance, workouts, active minutes or logging days). Members choose to join; only they are on the leaderboard.
- New on KinnFit: the Inbox shows who joined in the last 14 days, with Add. New members can untick this during setup.
- Phone notifications for: new people (once a day at most), cheers, nudges and shout-outs, invites, and a new community challenge. New people has its own switch. Each one opens the right screen.
- Pace no longer reads "5:60".
Rules publish: yes. Push Worker deploy: yes.

## 5.0.5 - Things that were not working (16 Dec 2026; branch fix/v5.0.5-button-check)
Found by using the app as four people against the real security rules.
- Communities: joining works. Every join (open, approved or invited) was refused with "You can't join this community", because the app sends the community's start time in milliseconds and the rules compared it with a timestamp.
- Communities: the event list follows when the host renames, moves or cancels an event.
- Download my data: events you host or go to are in the file, with what you wrote in their chats. That read asked for more than the rules allow, so events were always missing.
- Editing a caption also updates the public Discover copy, and the profile shows the new words at once.
- Deleting a post that was never on Discover no longer says "Couldn't take it off Discover".
- Inbox: group invites and plans say what happened ("invited you to join Run squad", "made a plan: Morning run").
- Discover posts: commenting again within 30 seconds says to wait; deleting your comment lowers the count.
- Challenges: your own score shows as soon as you start one.
- Close friends: Back returns to Settings or to the post you were writing.
- Create > Plan closes the Create sheet; the Club map no longer says "No communities" when some are nearby; a group of one says "1 member".
- The v6 files (src/ui6) are saved for offline use and carry the version, like every other module; without this a new install opened blank offline. The lint check and tests now cover them.
- People you may know: most people saw no suggestions, because accounts start private and only public accounts were suggested. The row now also has people from your communities and group chats ("In Jayanagar Joggers"), shows however many friends you have (it stopped at 5), and is on Kin again after the second post. Private accounts are suggested only to people who already share a community or group with them. Privacy policy updated; people are not asked to agree again.
- A brand-new account no longer saves "NaN-NaN-NaN" as its join date.
- The test gate now runs every unit test file; storycam.test.js, v505.test.js, v6-nav.test.js, v6-start.test.js were missing from its list.
- Tests: tests/load/emu.mjs runs the real app on the local Firestore emulator with the real rules; new rules tests send times the way the app does.
- Rules publish: yes (joining a community; the author may update the words of their own Discover copy).

## 5.0.4 - Cheer and comment on Discover (12 Dec 2026; branch feature/v5.0.4-discover-cheers)
- Discover posts have the cheer bar and comments. They live on the author's real post, so the author sees every cheer and comment in one place and gets a notification.
- Who: any verified member, on a public account's crew posts, unless either has blocked the other. Someone who is not a friend waits 30 seconds between comments on one post. The author can delete any comment; anyone can report one.
- Privacy policy: says who sees cheers and comments on public posts.
- Rules publish: yes (cheers, comments, the 30-second stamp clast/{uid}, notifications from non-friends limited to their own cheer or comment).

## 5.0.3 - Story ring and a tighter Discover (12 Dec 2026; branch fix/v5.0.3-story-ring)
- Kin: your story ring and new-story rings were cut off at the top of the story row; the row now leaves room for them.
- Discover shows only people you may know and public posts; communities stay on Club.
- Discover: one even gap between blocks (was 30-40 px) and no explainer line under Near you.
- People you may know: at most 6 people a day per user, everywhere the row shows. × does not bring a new one; when all 6 are gone the row hides until tomorrow; the next day brings 6 different people (random order if there are not enough new ones).
- Release check: the preview now seeds your own story and an unseen friend story, and tools/check-clipping.js finds any ring, outline or shadow cut off by its container (kinnfit-verify runs it on every tab before a release).
- Rules publish: no.

## 5.0.2 - Camera-first posts, public city, people to add (12 Dec 2026; branch fix/v5.0.2-loading)
- Opening the app: the skeleton stays until the feed and its first photos are ready (no half-loaded feed).
- Create > Post opens the camera straight away, with a Post / Story switch, a glass gallery button and a Write button for words only. A post photo has a square guide.
- New photo editor for posts and stories: full-screen photo (square for a post), small glass buttons down the right (Text, Win, Who sees this, Numbers, City, Retake), words and Share at the bottom. Stories share to Your story or Close friends.
- No borders: feed and Discover posts are flat and the photo runs edge to edge on a phone; community cards have no outline.
- Public accounts: posts go to Discover with the city (never the area); the Public in {city} switch is gone. Hide the city in Privacy and safety (Show my city on posts) or on one post.
- New people (under 5 friends) see a shuffled list of public accounts to add, on Kin, Discover and Add friends.
- People you may know is one row of small cards you swipe left and right (friends of friends, then public accounts); × hides a person for good. Discover posts have no Add button and no "Public" label: tap the photo or name to open the profile and send a request there.
- Club shows Communities first, then Crew. Every popup (sheets, menus, confirm dialogs) is liquid glass.
- Activity: choosing Other asks what it was, and saves that name.
- Create > Food opens the Food day (meals, totals, search) instead of jumping to search.
- A refused community name says why and suggests names from your area.
- The kinnfit logo sits in the middle of the Kin header. Kin has no search button.
- Communities and events can have a cover photo (a wide 2:1 banner) on the page and on their cards; the owner or host can change or remove it.
- Communities show as wide post-style cards edge to edge: the cover, grey details, and ⋯ for Join and the other options.
- Search communities by name from the Communities tab (anywhere, not only nearby).
- Community names are unique: a name already taken (any spacing or capitals) is refused with suggestions. Rules publish: yes.
- Photos: camera posts and stories are saved at full quality (up to 1920 px) and, after 24 hours, saved again at the everyday size (1440 px, still sharp). Discover copies use the everyday size. Rules publish: yes.
- Club top is small: Club title, a slim Communities | Crew switch, one bar with search, area, Filters and map; your communities as one row of chips; the activity chips moved into Filters. Community settings moved to the ⋯ menu.
- The map shows communities as round pins with their cover photo; tap one for its card (details, about, Open, Join).
- Your profile circle shows only on Kin; other tabs start with their title.
- Slimmer tops: Kin header, story bubbles and Crew | Discover; Club switch, search bar, icons and chips one size smaller; your communities row scrolls to the screen edges.
- Profile: less space above and below, thinner buttons, a hairline before the grid, and no "N posts · newest first" line.
- Club has one search: the header search icon opens community search (the area pill picks the area). The bell shows only on Kin. Story bubbles are 44 px with the + on the corner.
- Privacy policy updated (city on public posts, people to add); everyone agrees again on next open.
- Rules: a Discover copy may carry a city (string, 1-40 characters). Rules publish: yes.

## 5.0.1 - Full app test fixes (12 Dec 2026; branch fix/v5.0.1-audit)
- Create: the Event and Community tiles work (they did nothing) and close the Create sheet first.
- Track: the Today next-event card opens the event (it did nothing).
- Switches: an ON switch shows a dark knob on a light track (it was white on white); older switches are monochrome too.
- Kin: the search icon opens Add friends (it opened the Club tab).
- Communities: the Joined menu has Leave community.
- Track Today: never says "Nothing logged yet" when a goal is done; the Workout goal no longer reads "Workout · Workout".
- Posts: no bare "Comment" line under posts with no cheers or comments.
- Club: "Start a community" and "Host an event" fit on one line.
- Posts: words alone make a post (Figma: photo optional); a story still needs a photo. A words-only post is not labelled Win.
- Settings: Notifications opens the full Notification settings page; Back returns to Settings.
- Add friends: typing a name also finds people in your crew, and People you may know shows below.
- Club: Active today says what a friend did ("Ran 5.2 km · 7:42 am") when they posted it; requests show "N mutual".
- Kin Discover: loading cards while communities load, instead of the empty state.
- Photos: a post photo is saved and shown square (the middle is kept; it was a half-height strip in the feed). A story photo is saved phone-shaped (9:16) and fills the screen.
- Figma polish: "Your day" story label, icon circles in Settings, area-only location chip, wrapping community names, clap icon, Monthly report card restyled, full nudge text.

## 5.0.0 - Monochrome (12 Dec 2026; branch feat/monochrome)
Rules publish needed: no. Push Worker deploy needed: no.

- A new look for the whole app, built from the owner's Figma file "Kinnfit Monochrome": near-black screens, one quiet type scale, flat rows, round icon wells, white pill buttons and soft press animations.
- Five tabs: Kin, Club, the + button, Track and Chats. Your photo (top left) opens your profile; the gear opens Settings.
- New layouts for Kin (stories, crew feed, Discover, Inbox, comments, friend profiles, New post), Club (communities, events, map, filters), Create (run start, live run, workout start, live workout, food day, food search and portion, water), Track (Today, Progress, History calendar, Challenges with ideas, a challenge's leaderboard) and Chats (list, chat, Make a plan, message menu, Group info).
- Workout History shows the month as a calendar with a dot on every workout day, and no longer prints each date twice.
- Club filters: "Show N" now counts events and communities, matching the list.
- Loading screens use soft shimmering placeholders; motion is turned off when the phone asks for reduced motion.

## 4.6.0 - Communities (11 Dec 2026; branch feat/communities)
Rules publish needed: **yes** (before the site). Push Worker deploy needed: no.

- Clubs are now Communities, up to 200 people. Opening one shows a feed: posts, achievements, plans and photos, claps, and a pinned post.
- The owner picks who can post and who can chat (everyone, mentors and admins, or admins only), and can turn photos, links and slow chat on or off. Members can be made admins or mentors.
- House rules on every community, shown before joining with what members will and won't see. Phone numbers are stopped in posts and chats.
- Find them in the Club tab (by area or all of the city, and by activity) and in Kin > Discover.
- Any post or chat message can be reported. Three reports hide it until it is reviewed, and the report keeps the words.
- Opening a community reads far less: the members list loads only when opened, and chat loads 30 messages at a time.
- Complaint times follow the IT Rules change of 20 Feb 2026: 7 days, and 2 hours for intimate images. A rules reminder shows every 3 months. Everyone agrees to the updated terms once.

## 4.5.2 - Your crew's posts load without reopening the app (11 Dec 2026; branch fix/v4.5.2-feed-lag)
Rules publish needed: no. Push Worker deploy needed: no.

- Kin no longer gets stuck showing only your own posts. When friends' posts failed, stalled, or came from the phone's saved copy on a bad connection, the app quietly left them out and didn't try again. Now each read has a 12-second limit, a friend who couldn't be read keeps the posts already shown, and the app tries again by itself (after 4 s, 15 s, 1 min and 3 min).
- Kin shows posts as they arrive instead of waiting for the slowest friend, and waits for your friends list before loading.
- Coming back to the app, or back online, freshens the feed.
- If only your own posts could load, Kin says "Couldn't load your crew's posts" with a Retry button.

## 4.5.1 - Fixes from testing the live app (11 Dec 2026; branch fix/v4.5.1-app-test)
Rules publish needed: no. Push Worker deploy needed: no.

- Commenting twice quickly no longer replaces the whole Kin feed with "Couldn't load your feed". The comment box and the feed shared one error flag.
- KinnFit's fonts load again. Once the app's offline helper was running, the site's own security header blocked the font files.
- App files always load with their version number. Cloudflare turned the page's modulepreload tags into a response header, so the browser started the app before reading the import map, and 28 files loaded without a version (the cause of mixed versions, BUG-005).
- Reactions: quickly switching to a different emoji is no longer ignored. A double press on the same emoji still counts once.
- Share a win says up front that a post needs a photo or an achievement.
- Load-test tool: merges data as Firestore does, and sends the live site's security and preload headers.

## 4.5.0 - Discover, people you may know, fire double-tap, camera zoom, report review and bans (11 Dec 2026; branch feat/v4.5.0)
Rules publish needed: yes. Push Worker deploy needed: no.

- Discover now shows wins, runs, workouts and photos from every public account (newest first, last 30 days). Meals, stories, close-friends posts and private accounts never appear. Going private or deleting the account takes your posts off Discover.
- People you may know: a side-scrolling row of friends of your friends, most mutual friends first, with Add and a dismiss button.
- Double-tap a post to add a 🔥 reaction, with a short fire burst.
- Home: the "Today" crew card is gone.
- The app stays upright: portrait only, with a "turn your phone upright" card if a phone is turned sideways.
- Undo bars and small popups use frosted glass.
- Camera: asks for permission once (the camera stays ready for a minute after closing, and turns off as soon as you leave the app); .5×, 1× and 2× zoom where the phone offers it (1× and 2× on iPhone); photos taken at the camera's full size and saved in very high quality at a moderate size (up to 1440 px, about 200 KB).
- Reports: when 3 people report a post it is hidden at once (its author sees "being reviewed") and goes to the owner. Reports are anonymous: the post keeps only a count, never who reported it. Keep shows it again and it can't be hidden again; Remove deletes it (and its Discover copy) and gives the account one strike per post. A 2nd strike bans the account and takes its Discover posts down; only the owner can lift a ban, which also clears the strikes.
- People you may know only lists friends whose own account is public. Privacy notice updated (11 Dec 2026).
- Load test fix: opening the app with many friends loaded the whole feed again on every redraw until the first load finished (300 friends: about 2,000 queries and 21,000 reads per open). Now one load at a time: 390 queries and about 4,600 reads (78% fewer). A load-test harness is in tests/load (20,000 made-up people, in-memory, nothing leaves the browser).

## 4.4.1 - One tap on the bottom bar switches tab (10 Dec 2026; branch fix/v4.4.1-tabbar)
Rules publish needed: no. Push Worker deploy needed: no.

- Fixed: a tab in the bottom bar sometimes needed two taps. Since v4.3.1 the pressed button shrank under the finger, so a tap near its label or edge landed on the empty bar. The button now keeps its size (only the icon and label inside shrink), and each tab's tap area covers the whole bar height and the gap to the next tab.

## 4.4.0 - Audit fixes, first batch (10 Dec 2026; branch fix/v4.4.0-audit)
Rules publish needed: yes. Push Worker deploy needed: yes.

### What changes for people
- Signing out now clears the copy of your data saved on the phone (location, meals, friends' posts, drafts). Nothing is deleted from your account: it all comes back when you log in again.
- Logging out keeps what exists only on this phone: a run or workout still in progress (only you see it after logging back in) and the log from before accounts, waiting to be imported. Deleting your account removes those too.
- If some changes haven't reached the cloud yet (offline or slow connection), Log out warns you and offers "Stay logged in" instead of losing them.
- The story camera turns off properly if you close it or flip twice quickly.
- Chats open faster (last 25 messages) and stay read on your other phones after "Load earlier".
- The food page moves to the new day after midnight.
- An app update no longer reloads the phone during a run or workout; the exercise timer stops when closed.
- Very long routes keep their end (thinned evenly instead of cut off).

### Safety and server
- Rules: a group chat can't take two people's 1-to-1 chat id; the owner can delete a chat.
- Moderation: "Suspend" applies to the author of the reported item, not whoever the reporter named.
- Moderation screen: shows, suspends and lifts the author of the reported item. When the item is gone, or the report is about a person, group or challenge, it shows the account the reporter named as an unchecked claim and names the account in the confirm.
- Rules: a new 1-to-1 chat starts empty with no admins; only group admins (or the owner) can cancel someone else's plan.
- Sign-out also deletes Firestore's offline copy on the next start, even if another tab held it open; a sign-out in another tab wipes this tab too.
- To remove a chat made to block two people's 1-to-1 chat, delete it with its messages and plans (Firebase console: delete the document and its subcollections), or the next real chat at that id would show them.
- Push Worker: senders no longer learn whether they were muted; made-up key ids can't force key refetches; push topics no longer collide; oversized bodies refused before reading; internal errors are not echoed.

## 4.3.1 - Every tap answers at once (10 Dec 2026; branch feat/tap-feedback)
Rules publish needed: no. Push Worker deploy needed: no.

### What changes for people
- **Whatever you tap lights up the moment your finger touches it** (darker, pressed in, with a blue ring) and stays lit until the screen has changed, so a slow phone no longer looks like it missed your tap. Rows and the tab bar get a softer version.
- **If a tap takes a moment (saving, loading), the button shows it is busy and a thin blue bar runs along the top** until it is done. Quick taps show nothing extra.
- With "Reduce motion" on, nothing moves: the highlight and the bar stay still.

### Technical
- New `ui4/core/tap.js`: `initTap` adds `is-tap` on `pointerdown` (capture, passive) and removes it two animation frames after `pointerup` (at least 180 ms), so it stays through the redraw the tap causes (`morph` keeps `is-tap`/`is-busy` on kept nodes), never longer than 1.5 s; a finger scroll and `pointercancel` clear it. Not on backdrops, form fields, the crop canvas, story tap zones, hold buttons or the camera shutter. `trackBusy(el, promise)` adds `is-busy`/`aria-busy` and shows `#kf-busy` when the tap's work runs longer than 250 ms, except while the app waits for the person (a confirm dialog, share sheet, install or notification prompt). Failing taps still log to the console.
- `app.js`: the `[data-act]` click handler is now `onActClick`; its result (and `P1`-`P4` `click`'s, now returned) goes to `trackBusy`. Nothing about what a tap does or when it runs changed.
- Styles at the end of `style.css` (inset-shadow tint follows each button's shape and colour in light and dark).
- Tests: `tests/unit/tap431.test.js`.

## 4.3.0 - Faster screens: pages, sheets and chats update in place, less work per tap, lighter look on phones (10 Dec 2026; branch perf/final)
**Rules publish needed: yes** (two small rules). **Push Worker deploy needed: yes** (`worker/kinnfit-push`, reminders).

### What changes for people
- **Food, Gym, Run and Chats pages no longer rebuild on every change.** Only the number or row that changed is updated, so scroll position and photos stay put and nothing flashes.
- **Bottom sheets (comments, settings, forms) update in place too**, so where you scrolled stays when something else changes.
- **New chat messages are added at the bottom** instead of redrawing every message (and every photo) in the conversation.
- **Several updates arriving together cost one redraw**, and the main screen is not redrawn at all while a full-screen page covers it; it is redrawn once when you close the page.
- **Track works out each day's totals, exercise history and week minutes once per redraw** instead of many times, and never saves anything while drawing (XP and the starter challenge are checked right after).
- **A lighter look on phones:** the top bar, chat box, page headers and reaction picker no longer blur what is behind them (an expensive effect on Android); the tab bar keeps a light blur, and none when your phone asks for less transparency.
- **Switching tabs loads less:** Profile, Progress and Couple use the copy loaded in the last 30 seconds, and friends' cards are read again only after 5 minutes (6 at a time).
- **Reminders go out faster at busy times:** the push server handles 25 people at once instead of one after another.
- **People you blocked can no longer read your posts** (your card was already hidden from them in 4.2.10).
- **A Club join name can't pretend to be KinnFit** ("KinnFit Team", "admin" and similar are refused, as everywhere else).

### Technical
- 1.1 `ui4/core/pages.js`: `show()` builds a page on first open and uses `morph` after that (sheet too: `innerHTML` only when it opens or closes). 1.8: `noscroll`/`inert` set on the first open only; the heading is focused in the next frame and only if nothing else took focus.
- 1.2 `renderLayer`: a sheet with the same `layerKey()` (type|uid|id|chat|step|page) is morphed (not the photo crop). `bindLayerForms` adds each form listener once (an element property, which morph leaves alone).
- 1.3 chat (`p4m`, `p5`, `p8`), the reports list (`p7`) and the owner queue (`p7o`) use `morph`; messages carry `data-key="m:<id>"` and day dividers `d:<day>`; chat rows `c:<id>`, food entries `f:<id>` and food search results `s:<id>` are keyed too, so focus and taps stay on the same item.
- 1.4 `renderSoon()` / `renderLayerSoon()` (one `requestAnimationFrame`); used by the requests, chats, days, profile and notification listeners and by `refreshPubs`, `loadMyEvents`, `loadPartner`, `loadAreas`, `loadFeed` and the city feed.
- 1.7 `renderNow` returns early while `pageOpen()` (the Chats page still runs `P4.onRender`); `PG.onClose` redraws once if something was skipped.
- 2.1 per-redraw caches (`rmemo`, reset by `rgen` at the start of each redraw): `foodOf` map, `dayTotals` (copy returned), `exHistory` (copy), `weekMinutes`, `lastWorkoutDay`. Outside a redraw nothing is cached. `fmt` reuses one `Intl.NumberFormat`.
- 2.2 `myXp` is pure; `P6.syncXp()` and `starterCheck()` run in `afterDraw` (a timer after the redraw, also while a page is open). `withData` (partner view) turns the per-redraw caches off while it runs.
- 3 `style.css`: blur removed from `.k-page-head::before`, `.kf-nav`, `.kf-composer`, `.k-reactpick>.k-reacts`; reduced-transparency fallback for the tab bar. `decoding="async"` on feed and chat photos.
- 5.1 `onTabEnter`: `loadMyEvents(false)`, `loadPartner(false)`. 5.3 `refreshPubs`: per-card 5-minute freshness, 6 reads at a time (`pool`).
- 6.1 Worker `runReminders`: due people first (no I/O), 25 at a time (`pool`, `REM_PARALLEL`), D1 updates saved as the run goes (groups of 25 via `env.DB.batch`, one by one if a batch fails); one person failing does not stop the others.
- Rules: `public/{uid}/events` read adds `!blockedBy(uid)` for friends and close friends (R10-01); Club join/waitlist names pass `okName` (R10-02). CI: actions pinned to commit SHAs (R10-03).
- Not in this release (see bugs/BUGS.md "4.3.0 deferred"): photos to R2 (phase 4, next), feed "only friends who posted" (5.2), start-up summary (5.5), App Check and list limits in rules (6.2), fb.js single-tab cache (6.4), reminder queue for 500+ people.
- Tests: `tests/unit/perf17.test.js`, `perf2.test.js`, `perf3.test.js`, `perf5.test.js`, `wake43.test.js`, worker reminder tests, two rules tests.

## 4.2.10 - Smoother saving, Club chat pings, reminder and time-zone fixes, people you blocked can't see your card (9 Dec 2026; branch fix/v4.2.10-push-security)
**Rules publish needed: yes** (one rule: reading a public card). **Push Worker deploy needed: yes** (`worker/kinnfit-push`).

### What changes for people
- **Logging food, water, a workout or a setting is smoother on phones.** Each save used to rebuild the whole screen up to four times: when saving started, when it finished, and twice more when the database sent the same data back. Now it is rebuilt once at most (so "Saving…" can appear), and again only if the data really changed. Screens, text and buttons are unchanged.
- **Club chat messages now send a phone notification** to the host and everyone going (at most one every 30 seconds per Club, under the "Plans and events" switch, and never from someone you blocked). The app always asked for it, but the push server did not know the message type and refused it.
- **Reminders set to "None" really send none.** The app told the push server "2 a day" whenever None was chosen.
- **Reminders arrive at the right hour for people on UTC+0** (UK in winter, Portugal, Ghana, Iceland). Zone 0 was read as "no zone" and replaced with India time.
- **"Keep screen on" during a tracked walk or run works again after you switch apps.** The browser drops the lock when the app is hidden and the app never asked again.
- **People you blocked can no longer open your public card** (name, photo, streak, last active day). You can still see the names on your own Blocked list, and the owner can still review reported profiles.

### Technical
- Worker: new `hmsg` send type (`huddles/{h}/messages/{m}`, read with the sender's login as the membership proof; host + going, up to 51; one ping per Club per person every 30 s; kind `hmsg` = Plans and events). `tzOf(r)` replaces four `r.tz || 330`, and a missing zone is stored as NULL instead of 0. The 4.2.9 app sent `hmsg` without a message id; those calls now get a 400 and nothing is sent, as before.
- App: `pushStatus` sends `lim: P6.remLimit(...)` (new `alerts.remLimit`). `p3r.js` clears the wake lock on its `release` event and asks again on return (one request at a time; a lock that arrives after the run ended is released). The push payload now sends everyone you blocked as permanent mutes (Worker `MAX_MUTES` 50 -> 150), so no kind of push from a blocked person reaches you. Club chat sends `{t:'hmsg', h, m}`.
- Rules: `public/{uid}` get = owner (isAdmin) or verified and (yourself or not blocked by that person). One extra read of `users/{uid}` per card; the app already ignores a refused card.
- Deploy workflow: the typed confirmation and ref are passed as environment variables (no script injection), wrangler pinned to 4.172.1, and the site is published from a copy of `src/` without `SETUP.txt` and `firestore.rules`.
- Speed programme 1.5: `fb.onPending(onSaving)`. `onSaving` patches `.syncpill` in place or removes it (`syncPill`); it redraws only when saving starts and no pill is on screen yet (so Saving… still appears). The end of a save never redraws. Offline keeps the old redraw because the banner counts waiting logs.
- Speed programme 1.6: the days listener applies rows through `daysChanged(rows)` and redraws only if `daySig` (everything `clearDay`/`addDayRow` touch) changed. The profile listener compares `userSig()` (the `USER_KEYS` fields `applyUserDoc` writes; a test keeps the list complete) before and after. The first snapshot of each listener always redraws.
- Tests: `tests/unit/perf15.test.js`, `tests/unit/perf16.test.js`.
- Tests: worker hmsg + tzOf, rules test for blocked card reads, `tests/unit/fixes4210.test.js`.

## 4.2.9 - Updates can't leave the app stuck on the logo; photos can't be saved (9 Dec 2026; branch fix/v4.2.7-speed-food-height)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **A new version can no longer leave the app stuck on the kinnfit logo.** On 9 Dec, Cloudflare kept handing browsers week-old copies of some app files, and the old and new files didn't fit together (BUG-005). Every app file is now loaded under an address that includes the version, so an old copy is never used with a new release.
- **Photos can't be saved with long-press (Android "Download image"), right-click "Save image as" or by dragging them out.** iPhone's "Save to Photos" menu was already off. Screenshots can't be blocked by any web app; who can see a photo at all is still decided by the database rules.

### Technical
- `index.html` has an import map that sends every module (`fb.js` and all of `ui4/`) to `<file>?v=<version>`. The module files and their `import` lines are unchanged. Cloudflare keeps the query text in its cache key (checked: a new `?v=` is a MISS), so a new version always fetches new files. Browsers without import maps (Safari before 16.4) load the plain addresses as before.
- `sw.js`: modules are listed once in `MODS` and saved under their versioned addresses; install fetches every file with `cache: 'reload'`, so it never copies an old file from the browser's own cache.
- `guardPhotos()` in `ui4/core/photo.js` blocks the context menu and dragging on `img`, `video`, `picture` and photo backgrounds; text fields keep their menu. `style.css`: `img,video` get no touch callout, no drag, no selection.
- Tests: `tests/unit/modver429.test.js` (import map covers every module with the current version, comes before any module load, imports stay relative, the service worker saves versioned addresses with `cache: 'reload'`, photo guard on and off cases).
- Release check: fetch files with an `Origin` header, the way a browser loads modules; plain downloads can get a different cached copy.

## 4.2.8 - The Kin feed with photos stays fast on phones (5 Dec 2026; branch fix/v4.2.7-speed-food-height)
Rules publish needed: no. No data or rules changes; photos are stored exactly as before.

### What changes for people
- **Kin is quicker on phones when friends share photos.** Each photo was put into the page as its full text (about 100-300 KB), so a feed with a few photo posts was megabytes of page, and every reaction, comment or notification redrew all of it. Photos now go into the page as short links, so the same feed is about 60 times smaller.

### Technical
- New `ui4/core/photo.js`: `photoSrc()` turns a stored JPEG, PNG, WebP, GIF or AVIF photo (2 KB or more, base64) into a `blob:` link once and reuses it. SVG and any other type stay as `data:` links as before (a `blob:` link belongs to kinnfit.com, so an SVG opened in its own tab could run script; found in the security review). Links are keyed by length, start, end and two hashes, so old photo text is not kept alive. Links are released a second after a redraw, oldest first, only when more than 150 are kept and only if nothing on the page shows them (so a long chat never loses a photo). A photo that cannot be read shows as before. `pic()` is the escaped form for templates.
- The 12 places that show a stored photo now use `pic()`: posts and win photos (`feed.js`, `kf.js`, `p2.js`, where it is imported as `photoPic` because of a local `pic`), stories (`story.js`), chat photos and the send preview (`p4m.js`), avatars, the story editor, the profile photo preview and achievement cards (`app.js`). The page CSP already allows `blob:` images.
- Measured with six months of logs and 20 photo posts (264 KB each) at 6x CPU slowdown: Kin page 2.4 MB to 38 KB of HTML; Kin tap 240 to 64 ms; a notification arriving while on Kin 783 to 241 ms (part of what is left is the test stand-in copying its data). Track 41 ms, Chats 26 ms, Club 28 ms.
- Tests: `tests/unit/photo428.test.js` (6; fail on 4.2.7). Code review and security review: 0 blockers after fixes.

## 4.2.7 - Taps react at once on phones, quicker food logging, height in feet and inches (5 Dec 2026; branch fix/v4.2.7-speed-food-height)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Taps no longer freeze on phones.** Every redraw worked out your streak, pass, XP and starter checklist by scanning all your workouts and activities once for each of the last 180 days, several times over, and one tap could cause several redraws. With months of logs this took seconds on a phone (a PC is several times faster, so it felt instant there). On the test copy, adding a food went from 45 seconds of frozen screen to 13 ms; Track, + Glass, Food and Add food take 4 to 13 ms. Reactions and comments use the same redraw, so they are faster too.
- **Log food opens food search straight away with the keyboard up.** It used to open the day first, then Add food opened search, and on phones the keyboard didn't open. Back from search shows the day.
- **Food search shows nothing until you type** (with a hint, and Add your own dish and Quick add calories). Recent, Favourites and Mine still list your foods.
- **Height in feet and inches** in setup and Edit profile, with a switch to cm. Height is still saved in cm; your choice of unit is remembered on the phone.

### Technical
- `app.js`: `render()` now wraps `renderNow()` and, during a redraw, `activeOn()` reads a set of active workout and activity days built once (`actDays()`); outside a redraw it reads the logs as before. `keepBest()` and `p6.js` `myXp()` save after the redraw (`setTimeout`), so a save can't start a redraw inside a redraw.
- `ui4/core/format.js`: `addDays()` remembers answers (up to 20,000).
- `ui4/p3.js` and `p3f.js`: Log food opens `search`; the search box is focused right after drawing, in the same tap (it was skipped on touch phones and done on a timer, which iPhone ignores).
- New `ui4/core/height.js` (`heightField`, `wireHeight`, `ftInToCm`, `cmToFtIn`); the cm box stays in the form and is kept in step, so saving is unchanged.
- From the code review (0 blockers): inches must be 0 to 11 (5 ft 14 in was saved as 6 ft 2 in; now the form asks again); the error names 4 ft 0 in as the lowest height (3 ft 11 in is 119 cm); only the visible height boxes are marked invalid; empty search no longer searches the whole list; the XP save reads the latest value when it runs.
- Tests: `tests/unit/speed427.test.js` (10, including behaviour tests of the height boxes, the unit switch and the redraw wrapper resetting after an error). Measured with the browser profiler on the local stand-in; not yet checked on a real iPhone.

## 4.2.6 - Comments open in their own sheet (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Tapping Comment opens just the comments** in a sheet that slides up from the bottom, with a Comments title, a count, an X to close and the comment box at its foot. The post page no longer opens behind it, so you don't see a different post while typing. Tapping the post itself still opens the full post.
- **Nothing shows through the iPhone keyboard:** on iOS 26 the keyboard is see-through, and the feed behind it showed through and looked broken. The sheet and open pages now paint their background behind the keyboard.
- A new comment scrolls into view at the bottom of the sheet.

### Technical
- `feed.js`: new `commentsSheetHTML` (shares `cmtParts` with `postDetailHTML`); the feed card Comment button opens `cmts`, inside the post page it stays `post`.
- `p2.js`: `openPost(uid,id,type)` opens the `cmts` sheet or the `k2post` page; comment notifications and post links still open the full post. `app.js` `renderLayer()` also updates an open comments sheet in place, so the box and keyboard stay.
- `style.css`: the sheet is a fixed-height column (list scrolls, box stays), fits the visible area when the keyboard is open, and its `::after` and `html.kb-open .k-page` paint below the visible area.
- From the code review: Delete, Report and Retry on a comment work in the sheet too (they only worked on the post page); only the comments sheet moves with the keyboard, so other sheets are unchanged; dark full-screen pages paint dark under the keyboard and see-through pages are left alone; the sheet keeps the notch safe areas, and its fill under the keyboard covers the full width on iPad. Two follow-ups logged as BUG-003 and BUG-004.
- Tests: `tests/unit/comments426.test.js` (6, including a behaviour test of Delete, Report and Retry in the sheet); `p2.test.js` and `keyboard425.test.js` updated for the new Comment button and in-place update. Checked on the local stand-in at 375 x 812 with a simulated keyboard; not yet checked on a real iPhone.

## 4.2.5 - Text box sits on the keyboard, comments show at once (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Chats and comments on iPhone:** the text box sits right on top of the keyboard, the messages or comments above it scroll, and the page no longer jumps up leaving an empty area at the top and a strip of the page under the box. The white gap under the box is gone.
- **Comments show as soon as you tap Send** ("Sending…" until saved); before, nothing happened for 2 to 4 seconds while it saved. If it fails, the comment is taken back and your text is put back in the box.
- **Sending a comment no longer redraws the post:** the photo stays and the keyboard stays open.

### Technical
- `ui4/core/keyboard.js`: follows `window.visualViewport` and sets `html.kb-open`, `--vvh`, `--vvt`, `--kbh`; `style.css` fits `.k-page`, chat pages, `.k-composer` and `.k-sheet` to them. Android already resizes the page, so it reports no keyboard there.
- `app.js` `renderLayer()`: an open post (`k2post`) is updated in place with `morph`; `p2.js` `postComment` adds the comment before the write.
- From the code review: the keyboard counts as open from how much of the screen is hidden (iPhone often scrolls the whole way, which the first version missed); pinch zoom is not taken for a keyboard; only the same open post is updated in place; a comment sent while comments are still loading still shows; a second send while one is sending says so; a failed send does not overwrite newer typing.
- Tests: `tests/unit/keyboard425.test.js` (9, including behaviour tests of sending a comment). Checked on the local stand-in with a simulated 312 px keyboard (the real keyboard can't open there).
- A custom in-app keyboard was considered and not built: a web app can't replace the phone keyboard, and a drawn one would lose autocorrect, other languages, voice typing and accessibility.

## 4.2.4 - Event publishing fixed, club chats in Chats, bigger buttons and text (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Publishing an event no longer gets stuck.** The event was saved, but the screen stayed on "Publishing…" and Close stopped working until the app was restarted. Close or Discard from the last steps did the same.
- **Posts on a friend's profile open on top of the profile.** They used to open hidden behind it, so tapping a post seemed to do nothing.
- **Club chats are in Chats** under All and Clubs (with event chats under Clubs), and open from there.
- **Chat top bars are full width**, so Back sits at the left edge again (it was in the middle of the screen).
- **Bigger tap targets:** buttons, chips, switches and icon buttons are at least 44 px (they were 32 to 40 px since v4.2.0). The small + on your story has a 44 px tap area.
- **No text under 12 px:** about 105 labels that were 9 to 11.7 px are now 12 px. Kept small: chart axis labels, unread count badges, the map credit and the calendar day letters.
- **Kin:** a thin line between posts instead of a wide empty gap.
- **Progress:** the Trends range chips wrap, so "1 year" is no longer cut off.
- **Settings:** a long account email wraps instead of being cut off.

### Technical
- `ui4/p4x.js` `popWhile(pred)`: takes matching pages off the stack, runs their leave hooks and draws once. `p5h.js` `leaveHost()` uses it; before, each `pop()` redrew the step page below after its form was cleared (TypeError reading 'mode' in `clh3`).
- `app.js` `renderLayer()`: when a full-screen page is open, `#layer` gets `.over-k3` (z-index 96, not inert) and `#k3layer` waits inert behind it. `core/pages.js` leaves that layer alone and lets Esc close it first.
- `ui4/p8.js` `REG.clubChats()` and `kcchatopen`; `ui4/p4m.js` lists them.
- `style.css`: v4.2.4 block at the end; `--k-fs-12` back to 12 px.
- Phone back gesture: a post on top of a page closes first (`onPopBack`), the screen behind stays inert while a page is open, and a club that couldn't be read isn't fetched again on every redraw (from the code review).
- Tests: `tests/unit/fixes424.test.js` (11). `ui2.test.js` now expects 44 px icon buttons (owner approved the sizing pass).
- Reports: `docs/test-reports/2026-12-05-live-test-v4.2.3.md`, `docs/test-reports/2026-12-05-ui-ux-review.md`.

## 4.2.3 - Maps show, no more flicker (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Maps show again:** the club map and the event meeting-point map were drawn into a box 0 px tall, so they looked empty. MapLibre's stylesheet loads after ours and overrode the size; the rule is now more specific.
- **No flicker on Kin:** the screen is updated in place instead of rebuilt. Before, the whole Kin screen (about 1 MB, 16 photos) was rebuilt five times in the first seconds after opening, once per piece of data arriving, and every rebuild reloaded the photos. Now unchanged photos and cards stay as they are.

### Technical
- `ui4/core/morph.js`: in-place update with keys (id, data-key, data-evu + data-evid); `data-own` boxes (maps) keep their contents.
- `app.js` `setHTML` uses it after the first draw, with a full rebuild as fallback if it fails.
- Tests: `tests/unit/morph.test.js`; browser check: after every tab and a reaction, the updated screen is identical to a full rebuild.

## 4.2.2 - Fixes from the live test (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Reactions sheet** shows the names of people who reacted, even when they aren't on your friends list (it showed "A friend").
- **Club map** shows the area map even when there are no events nearby, with the empty message under it.
- **Discover** has a "Pick your area" button when no area is set.
- **Inbox** has a Back button to the tab you opened it from.
- **Settings:** Plan and targets, Body and BMI, Notifications, and Sharing and nudges end with "Back to Settings" instead of a Cancel that closed all of Settings.
- **Friend status:** "Checked in today" now reads "Opened the app today, no workout yet", so it makes sense next to Nudge.
- **Add a friend:** a name like "A!" says "Usernames are 3 to 20 letters, numbers or _." instead of searching for something else.
- **Host an event:** the rules page no longer repeats "Events are free, public meetups", and Continue without the tick says why.
- **Sleep:** the Today card has "Edit or clear sleep" once sleep is logged, so an entry can be removed (with Undo).
- **Close friends:** with friends but an empty list, the audience option says "No one on your list yet. Tap Edit Close friends."
- **Make your account public?** now says that posts, including their photos, become visible; food, weight and daily logs stay private.
- **About > What's new** describes this release.
- **Screen readers:** the Track week strip reads each day once (for example "Sat 5, today, logged").

## 4.2.1 - Speed (5 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data or rules changes.

### What changes for people
- **Opens much faster:** the app now opens from the copy saved on the phone instead of downloading about 1.7 MB of files on every launch. New versions still arrive in the background and show the Reload banner.
- **Less lag:** the screen is no longer rebuilt when nothing on it changed (before, every tap and background update rebuilt the whole Kin feed, photos included).
- **Lighter glass:** the tab bar, top bars and chat composer use a lighter blur, which is cheaper to draw while scrolling. The tab bar is a little more solid.
- **Profile counts:** "N posts · N crew members" under your @username.
- **Posts on other people's profiles:** a public account's posts show to anyone; a private account's posts show only to its accepted crew, and everyone else sees a "This account is private" lock card.

### Technical
- `sw.js`: saved copy first for same-site files (page opens ignore query text), network only for files not saved yet. VERSION must change with every upload.
- `app.js`: `setHTML` skips identical redraws; a MutationObserver forces a full redraw if anything changed the screen outside a redraw.
- Tests: `tests/unit/sw.test.js`, `tests/unit/redraw.test.js`, profile posts and counts in `p2.test.js`.

## 4.2.0 - UI polish (4 Dec 2026; branch feature/ui-v2-polish)
Rules publish needed: no. No data, rules or network changes.

### What changes for people
- **One size smaller everywhere:** text, buttons, chips, rows, icons and spacing are about 10% smaller. Text boxes stay 16 px so phones do not zoom in.
- **No borders:** cards, rows, fields and chips use soft fills instead of outlines, and rows no longer have divider lines.
- **Photos reach the screen edge** in the Kin feed on phones.
- **Friend request ⋯ works:** it opened nothing before. It now opens its menu over the Crew screen. Post ⋯ menus always sit on top.
- **Crew redesigned (Figma 58):** Add by @username, up to 3 requests, "Missing from the crew" with Nudge, a short friend list with See all, and one tidy list for close friends, code, invite link and blocked people.
- **Clubs redesigned (Figma 27/64):** search area, List or Map, one filter line (Filters sheet), the next event as a featured card, "Near you" as compact rows with 3D icons, and a calmer empty state with Kinni, a distance slider and "Widen to X km".
- **Kin header (Figma 57):** your avatar on the left, the greeting as the small line and "Your crew is moving" as the title.
- Segmented controls follow Figma: the selected option is a dark pill.
- **Story camera:** the story + opens a full-screen camera straight away. Swipe up (or tap the gallery button) for the gallery. If the camera is blocked, the screen says so and offers the phone's camera app. The photo stays on the phone until you post.
- **Glass story editor:** the photo fills the screen; the caption and Post button sit on a glass panel, with audience, achievement and the other options under "More options".
- **Stories fill the screen:** photos cover the whole viewer, with the header and reply bar floating over them.
- **Glass tab bar** in light and dark.
- **Page headers** (Food and others) no longer show a box; content fades under them.
- **Kinni** now appears on empty screens and on the Kin crew card (cheering you on when nobody has moved yet, celebrating when everyone has).

- **Date fields on iPhone** (Edit profile, sign-up) stay inside their column instead of overlapping the next field.
- **Post footer as words:** "🔥 10 reactions · 5 comments". Tap the reactions to pick one (and see who reacted); tap the comments to open them. Stories keep a single emoji button that opens the reactions.
- **No "Seen by" anywhere:** removed from posts, your own story and the reactions sheet.
- **Partner link and Close friends** moved from your profile into Edit profile (a "People" section at the end).
- **Crew page is cleaner:** Close friends, My code, Invite link and Blocked people sit behind a ⋯ button next to "Add by @username".
- **Photo posts** show just the photo, plus the caption when you wrote one (no "Shared a moment" line).
- **Stories vs posts:** what you share from the story camera is a 24-hour story: it shows only in the stories row and is deleted after 24 hours. What you share with Share a win (an achievement or a photo) is a post: it stays on the Kin wall for good (no more 7-day limit) and never appears as a story. Posts shared before this update show as posts.
- **Your posts on your profile:** a new Posts grid under Achievements; tap one to open it. The empty "Your achievements live here" card goes away once you have posted.
- **Profile bio and link:** Edit profile has an optional bio (150 characters) and a link (https only; "yoursite.com" becomes "https://yoursite.com"). They show under your name on your profile, on friends' profile pages and on request previews (hidden from non-friends while the account is private). Links open in a new tab with no referrer. Firestore rules: the public card accepts `bio` and `link`. **Rules publish needed: yes.**
- **Privacy notice updated:** adds the profile bio and link, says stories last 24 hours and posts stay until deleted, and that post "seen" times are kept but not shown. Everyone is asked to agree again (TERMS_VERSION 2026-12-04.2).
- **Kin header:** the KinnFit name on the left, the bell and your profile on the right. No greeting.
- **No Crew wins heading or All / Wins / Workouts filter** on Kin.
- **Tab bar stays readable** over photos (denser glass, stronger icon colours).
- **Pinch zoom is off** on every page (owner decision, docs/adr/0003). The map and photo crop still pinch.
- **No page moves sideways:** the page never scrolls or bounces left and right; rows meant to scroll sideways (stories, chips) still do.

Security header change: Permissions-Policy now allows the camera for kinnfit.com itself (`camera=(self)`, was `camera=()`). The microphone stays off. Needed for the in-app story camera; takes effect with the next site deploy.

## v4.1.0 - 4 Dec 2026 (the v2 look and new features, branch release/v4.1.0, NOT live)
Rules publish needed: yes. No new indexes and no new network origin. Everyone sees "We've updated our terms" once and must agree to carry on (TERMS_VERSION 2026-12-04).

### What changes for people
- **The v2 look:** new colours (Ocean tokens), fonts (Bricolage Grotesque and Figtree), Kinni and 3D icons, Soft squish taps and Soft spring motion (off when reduced motion is on), light and dark. A new tab bar: Kin, Club, +, Track, Chats.
- **Screens rebuilt:** Track Today (week strip, Calories card, tiles, Up next), Kin home (crew card, nudges, crew wins), Chats and a grouped Inbox (Requests, For you, Updates), Profile and onboarding.
- **Small additions:** an offline banner, hold to finish a run, interval timer presets (Tabata, EMOM, Custom) with the screen kept awake, a 7-day logging streak card.
- **Events:** one-off meetups are now called events. Hosts can check people in, and runs and walks can have pace groups.
- **Clubs that last:** members, join modes (anyone, approval, invite only), club chat, an owner dashboard and the club's events. Up to 3 clubs per person.
- **Discover:** a city feed. A post shows there only when its author switches "Public in {city}" on: first name, city and words only, for 30 days. Report, block or hide any post.
- **Levels and XP** from what you log, and a **monthly report** made as a PDF on the phone.

### Security and privacy
- Clubs: the exact meeting point, members and chat are for members only; member documents carry the club generation, so people from a deleted club cannot see a new club in the same slot. Names that look official are refused.
- Discover copies must match the author's own crew post; the city key must match the city; expired posts are hidden from others.
- Reports of clubs, club messages and Discover posts go to the right item and do not copy private text. Account deletion and the data export cover clubs, Discover and levels.
- Privacy Policy and Terms updated for the above. Review items left for later: E-01 to E-09 in bugs/BUGS.md.

### Rules (publish needed: yes)
- New: `clubs/{owner}_{1|2|3}` with `private/detail`, `members`, `asks`, `invites`, `nope`, `messages`; `city/{key}/posts`; the `kcinvite` notice kind; event check-in and pace fields.

## v4.0.0 - 3 Dec 2026 (the redesign, release candidate, branch release/v4.0.0, NOT live)
Rules publish needed: yes (the deploy workflow also publishes `firestore.indexes.json`: two new indexes, `events` aud + at and `huddles` cell + v + when). No new network origin. This folds the eight internal milestones (alpha.1 to alpha.8) into one release: one rules publish, one site zip.

### What changes for people
- **A new look and a new tab bar:** Home, Crew, + Log, Clubs, You, in light and dark. Every screen has loading, empty, error and offline states. Login, sign-up and the screens in between were rebuilt.
- **Sign-up and account:** 4-step sign-up (18+ checked on the full date of birth), 7-step first-time setup (nothing pre-filled, nothing posted for you), log in with clear errors, reset password, change password in the app, change @username (once in 30 days), take a break, delete account with a checklist, a suspended-account screen, and a "We've updated our terms" screen that everyone sees once.
- **Home, feed and stories:** a Today card (Eat, Move, Protein, Water, streak), stories you can pause, one feed with Wins and Workouts filters, an audience on every post (Crew, Close friends, Only me), Seen by on your own posts, shout-outs and nudges, a weekly recap.
- **Logging (the + button):** Food diary (copy a meal or day, custom dishes, edit up to 30 days back), Water, Sleep, Weight (asks before a big jump), Workouts (routines, live workout, rest timer, resumes after the app closes), Runs and activities (location explained first, manual log if GPS is blocked, route trimmed before it is shared). A chip shows logs waiting to sync when offline.
- **Crew and Chats:** add friends by exact @username, invite links with an expiry, a QR code, requests that expire, friend profiles, block with every effect listed, group chats that invite instead of adding, replies, reactions, delete for everyone with Undo, plans with calendar files.
- **Clubs:** discovery by approximate area only (the exact spot is shown to people who joined), My Clubs, a waiting list, ask-to-join, hosting in three steps, Club chat for people going, an after-Club check.
- **Progress, challenges, couples, alerts:** charts with a written summary, streak passes, personal records, challenges with friends, couples with six sharing switches (all off by default), an Alerts inbox with Needs you, mute and quiet hours.
- **Safety and support:** a Safety centre (India helplines, Before you meet, how reporting works, the Grievance Officer), more report reasons with a 112 or 1098 panel for urgent ones, My reports with a status timeline, a Privacy checkup, and feedback contact off by default.
- **Reports from feed posts, stories and comments now use the same report screen as everywhere else** (reference number, status, Block).

### Security and privacy
- Rules (see below) close the ways to overwrite someone's notification (SEC-06), to add someone to a group without asking (SEC-17), to find Clubs by exact position (SEC-04), to post plans in the past (SEC-08), and to send report fields of any shape (SEC-16). Daily logs are validated (SEC-02).
- Privacy: accounts private by default, birthday sharing off, re-consent on every terms change (DPDP), delete account removes routes, invite links, challenge scores and Club data. Club exact spot, going list and notes are in a private document only people going can read.
- The owner reads a reported item only by its id (no listing); a person suspended by the owner is refused on every write path that creates content, but export and delete still work.
- Bugs closed in the redesign: the LC items (LC-05 and LC-06 were done in 3.13.1), SEC-02, SEC-04, SEC-06, SEC-08, SEC-16, SEC-17, TS-09 and TS-14. Each is marked in bugs/BUGS.md.

### Rules (publish needed: yes)
- New or changed: daily-log field checks and the private `users/{uid}/routes`; `events.aud` audiences and the close-friends list; one-per-day nudge ids and sender-specific notification ids; `invites/{token}`; group invites (`invited`, `ginvites`); plan checks; message replies and reactions; new-shape Clubs (`huddles/{id}` summary plus `huddles/{id}/private/detail`, `hostslots`, `after`, area cells in `users/{uid}.hcells`); challenges, `scores`, `chalslots`; per-category couple sharing and `partner_end`; typed `reports` with owner-only status and outcome, `report_update` notices; `suspended/{uid}`; away flag and username-change date.
- **Old-shape rules are still in this file on purpose**, so cached 3.x apps keep working until they update. They are listed in `docs/REDESIGN-PLAN.md` section 10 for removal in 4.0.1.
- 162 rules tests (tests/rules/core.test.js) and 146 unit tests (tests/unit/p1 to p7) run by `npm run test:rules`.

### Pre-release review fixes (3 Dec 2026, same version 4.0.0)
Rules publish needed: yes (the rules changed again; no new indexes, no new origin).
- **Challenge invites:** an invite must add exactly one new person, who is not already invited, a member, recorded in `invby` or removed (nope); a `chal_invite` notice now needs `invby[person] == you`. A reordered list could slip a stranger in before.
- **Age gate:** a `users` document needs a valid adult date of birth to be created; a public card can be created only when `users/{you}` holds one; a legacy document without a dob can still update other fields. The sign-up recovery path now re-creates the document from the date saved on the phone.
- **Blocking:** blocking a person also removes them from upcoming Clubs you host (spot or waiting line), so they lose the exact place and the chat. They are not told.
- **Notices:** the sender name on friend, Club and challenge notices, and the name on comments, must pass the same name rule as the public card. **DM previews:** need friendship and no block either way; new text also needs good standing.
- **Owner:** can delete one public card (and Mark as suspended now removes it). A report that someone is under 18 is treated as child safety. The Grievance contact shows the contact email until the owner sets a dedicated one.
- **Clubs:** discovery lists are capped at 30; `hcells` must be at most 9 cell strings.
- **Privacy and terms rewritten from the code:** Clubs (public listing vs private part), Club areas, after-Club check, challenges, close friends, couples by category, notifications, safety reports and suspension, providers (reCAPTCHA, Cloudflare), withdrawal, a longer deletion list. Terms gain Challenges, suspension and appeal. Re-consent text and `TERMS_VERSION` (2026-12-03) updated, so everyone sees it once more.
- **Your data download** now includes Club areas, challenges and scores, partner sharing, alerts and muted people, close friends, reports sent, account settings and the consent record. Re-consent saves `consent.version`, `consent.at` and a short history. Account deletion removes your entry from friends' close-friends lists.
- Rules tests: 162 in core.test.js (152 before; 10 new, 9 of which failed before the fix; one assertion changed for the close-friends delete) and 146 unit tests; 308 in all.

### Clean-up in this release (P8)
- The new UI is the only UI (there was never a user-facing `ui4` switch to remove). `src/app.js` went from 498 KB and 4,571 lines to 260 KB and 2,449 lines; `src/style.css` from 177 KB to 127 KB. Removed: the old Home, feed, story viewer, chat and group screens, the old Clubs map, list, host form and Club chat, the old run tracker and photo watermark, the old You > Food and Gym screens (Food and Workouts now open from + Log and from the Today screen), the old report sheet and the owner-dashboard report buttons, the old People and Friends lists, old sheets for plans, groups, friends and food, and about 600 CSS rules no screen uses. The unused Club photo (`club-empty.jpg`) is gone too.
- A tapped Club invite alert now opens the Club page (it used to open the old Club sheet), and Block from a story or comment opens the new Block screen.
- Accessibility pass: 44 px targets on the older controls (chips, small buttons, steppers, the Settings gear, banners), the "Contact us" button on the suspended screen is readable (it was 1.3:1), selected tabs on Today and Progress meet 4.5:1 in the light theme, visible keyboard focus on links and text areas, smooth scrolling honours reduced motion.

### Known gaps (also in bugs/BUGS.md)
- You > Settings still opens a few 3.x sheets: Plan and targets, Body and BMI, Notifications, Sharing and nudges, Send feedback, Add to home screen, Edit profile photo. Today, Progress (calendar, wins, birthday goal) and the Timer and Challenges sheets from the + Log sheet are 3.x screens in the new frame.
- Owner decisions open: the Grievance Officer address (`GRIEVANCE_EMAIL` in `src/ui4/safety.js`), the weigh-in confirm limits, check of the helpline numbers, partner link cool-off, the one-year Progress range quota.
- The push Worker needs `docs/worker-alerts-patch.md` for quiet hours and per-person mutes on the phone, and a small change to read the Club going list (go-live rows).
- Real-phone and screen-reader checks are listed in the go-live checklist (`docs/REDESIGN-PLAN.md` section 9).

## v3.13.1 - 30 Nov 2026 (security fixes)
Rules publish needed: yes.

### Security
- Forced friendship closed (LC-05): a friend request could carry an "invite" flag that made the other person's app accept it automatically, so knowing someone's username was enough. The flag is gone and the rules refuse it; invite-link requests now wait for the person to accept. Only two people adding each other connect automatically.
- Partners see only what's shared (LC-06): a linked partner could read your whole private profile and every daily log, including run routes. Partners now read a separate shared view with food, water, sleep, workouts and activities, plus weight only if you turn it on. Your profile, birthday, body details and routes stay private. Ending the partnership or deleting your account removes the shared view.

## v3.13.0 - 29 Nov 2026 (app store readiness)
Rules publish needed: yes.

### Removed (would need paid services to run safely)
- Women-only Clubs: gender can't be verified for free. Existing ones show "self-declared, not verified" until they end; the rules refuse new ones.
- Club entry fees and "how to pay" text. Existing fees show "Never pay before you meet" until they end; the rules refuse new fees.
- Photos in group chats. Photos stay in 1-to-1 chats and posts (rules enforced).
- The "inactive accounts are deleted after 12 months" promise.

### Safety
- 18+ checked on the full birth date on the server (TS-05).
- Reserved usernames (admin, support, kinnfit, official, ...) can't be claimed (TS-08).
- "Before you meet" safety card before the first Club join (TS-03).
- The meeting point can't move once others have joined (TS-09).
- New report reason "Child sexual abuse or exploitation", first in the list; child-safety section in the guidelines.
- Sign-up consent names the Community guidelines and their zero-tolerance rule.

### Privacy
- Accounts are private by default (only crew sees posts); birthday sharing is off by default. Anyone who never chose public becomes private (TS-11, PR-05).
- Privacy Policy: Grievance Officer with 24-hour acknowledgement and 15-day resolution, Data Protection Board link, "Delete your account" section that works without the app, retention text matches what happens.
- Owner dashboard: "Delete reports older than 12 months".

### Fixes
- "Seen by" shows the time instead of "NaN undefined" (BUG-003).
- Pinch-to-zoom works again; inputs are 16 px so iPhones don't auto-zoom (BUG-001).
- Bigger tap areas for Report, Seen by, Show me and the story + (UX-01).
- Retired People nearby code no longer writes to the database (CODE-01).
- robots.txt added.

## v3.12.0 - 29 Nov 2026 (moderation and blocking)
Rules publish needed: yes.

### Safety
- Blocking now works on the server, in both directions: a blocked person can't send a friend request, notification, comment or reaction, can't be added to your groups, and can't join or ask to join your Clubs (TS-06). Existing blocks count straight away.
- Word filter: messages, Club chat messages, comments and names with objectionable words can't be sent, and such words from others are masked (TS-18).
- Report button on other people's feed posts (TS-16).

### Moderation
- Owner dashboard: each report has "Check content" (shows what is stored now, not the reporter's copy), "Remove it" and "Close report". The rules let the owner delete reported posts, comments, chat and Club messages, and Clubs (TS-17). Suspending an account stays in the Firebase console.

## v3.11.1 - 28 Nov 2026 (security, safety and privacy)
Rules publish needed: yes.

### Security
- Fixed stored XSS: a story's comment count is now always shown as a number, and the rules reject non-numeric counts (SEC-01).
- Couple page now converts and escapes a partner's water and sleep values (SEC-02).

### Safety
- Report added to comments, stories and friend profiles; titles match what is reported; new reasons (under 18 first, threats, sexual content, scam, impersonation); screenshot tip before blocking (TS-01).
- People nearby data closed in the rules (the feature was already retired); owners can only delete their old entry (TS-02).

### Privacy
- Account deletion now also removes your chat and Club chat messages, your last-message preview, your username and reports you sent (PR-02).
- Privacy Policy names OpenFreeMap, Google Fonts and all push services; deletion and report retention text corrected (PR-01).
- New breach runbook in docs/BREACH-RUNBOOK.md (PR-03).
