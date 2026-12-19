# Check after v5.4.0 (19 Dec 2026)

The owner asked for every page touched by v5.4.0 to be checked again: Kin, Club, Chats and Crew. The check looked for repeats, odd layout, broken links and Firestore rules problems.

## How it was checked
- Code search for anything still pointing at the old switches (`clubSeg 'crew'`, the Kin switch, the old `friends` tab links).
- Clicked through in the fake-data rig (`tests/load/serve.mjs`, 300 users, 40 friends): Kin with every "Show more" opened, Club, Chats, Your crew, friend requests, Back, the Chats tab, and an old link to the `friends` tab.
- Compared the live Firestore rules on kin-d90ff with `src/firestore.rules`.

## Results

| Area | Result |
|---|---|
| Kin | No switch. 71 items after every "Show more" (51 friends' posts, 20 community posts). None repeated, no repeated headings or element ids. Challenges and "This week" events sit above the feed. Same cards and look as before. |
| Club | No switch, no Crew. Headings "Yours" and "Communities near you", none repeated. The only "Crew" left is a community's own name ("Iron Temple Crew"). |
| Chats | "Your crew" row on top, then search, chips and chats. No repeated headings. |
| Your crew | Opens the same crew list as before (Today, Your crew, Add more, People you may know). One search box. Back and the Chats tab both return to Chats. Old links to the `friends` tab open Your crew inside Chats. |
| Console | No errors during the whole click-through. |
| Firestore rules | Live rules are exactly the same as `src/firestore.rules` (whitespace ignored). v5.4.0 changed no data reads or writes, so no rules change is needed. Rules publish: no. |

## Bugs found and fixed (v5.4.1)
1. **Club tab badge counted friend requests.** Requests moved to Chats › Your crew, but the red badge stayed on Club, pointing people to a tab with nothing to act on. The count now adds to the Chats badge, and the Club badge shows nothing.
2. **"Your crew" row said "40 new".** It now says "40 requests" ("1 request" for one), so it's clear what is waiting.
3. **Kin drew the Bengaluru cards twice.** The cards are off today, so nobody saw this, but it would have shown them twice once switched on. Now drawn once.

## Not covered
- Real phones (iPhone and Android) and a real account on kinnfit.com: checked in the fake-data rig only.
- Pods switched on (it is off in the app today): Club then shows Communities | Pods, which unit tests cover.
- Someone with no friends: Kin keeps its earlier layout there (your day, fill your crew, community posts), unchanged by v5.4.0.

## Left as it is
- The Crew page code still has its old Club-only branch (`crewPage(..., club=true)`). Nothing calls it any more. Removing it is safe clean-up for later.
