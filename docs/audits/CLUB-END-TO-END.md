# Club, end to end: audit and plan (19 Dec 2026, from v5.5.1)

Owner's ask (voice): hosting an event outside a community makes no sense; inside a community there is no
obvious way to host. Check every Club flow, look at the market, and design one simple structure from the
user's point of view, including how people stay safe from scams.

## How it works today (tested on the fake-data rig, 300 users)

Club has two separate things that barely know about each other:

| Thing | Where you make it | Who sees it | Where it shows after |
|---|---|---|---|
| Community (lasting group) | Club > Start a community | Anyone nearby (join: anyone / approval / invite) | Your clubs cards, Discover |
| One-off event | Club > Host an event, the + sheet "Event", empty states | Anyone nearby | Your clubs page, bottom: Your events > Hosting |
| Community event | Community > About tab > New event (owner/admin only) | Anyone nearby (same as one-off) | Community > Events tab, and Hosting |

## Problems found

| # | Problem | Seen where | Severity |
|---|---|---|---|
| C1 | "Host an event" on the Club page makes a public event that belongs to no community. Nobody you care about is told. | Club bottom, empty states, + sheet | High (owner's main point) |
| C2 | The owner of a community lands on Feed and has **no** event button there. "New event" is hidden on the About tab. (Admins get it on Feed, owners don't.) | Community > Feed | High (bug) |
| C3 | Ordinary members can't host or suggest an event at all. Only owner/admin. | Community | Medium |
| C4 | Hosting from a community never says which community it is for, and does not fill in the community's kind, area or members-only meeting point. Our test went to "Near Indiranagar" while the community is in Jayanagar. | Host steps 1 and 2 | High |
| C5 | Community events are open to everyone nearby; there is no "members only" choice. | Host step 3 | Medium |
| C6 | The event page doesn't say which community it belongs to, so there is no way back and no context. | Event page | Medium |
| C7 | New events are not posted in the community feed and members are not notified, so they get no traction. | Feed | High |
| C8 | Your events opens on "Going" even when you only host; a just-hosted event looks like it vanished ("Nothing here"). | Your clubs page | Medium |
| C9 | After publishing, the toast says "People nearby can find it" even for a community event. | Publish | Low |
| C10 | Money, UPI and link checks exist for event notes, but community posts and chat only block phone numbers. | Feed, chat | Medium (scams) |
| C11 | Before joining, there is no host track record (events hosted, did they show up), so you can't tell a real host from a new fake account. | Event page, community page | Medium (scams) |
| C12 | A community's event opened as "This event isn't available" on the rig. Likely fake data only; recheck on live. | Events tab | Check |

## What the market does

- **Strava clubs:** owners and admins create events from the club page; members tap "I'm in"; attendance cap; up to four pace groups; events can be hidden from public search; club-level waiver. 2026 adds an Events tab that lists local club runs.
- **Meetup:** every event belongs to a group; organizers and event hosts create; members RSVP; waitlists; group discussions. (Not re-checked this session.)
- **WhatsApp Communities / Discord:** the group is the home; announcements and chat inside it.
- Scam pattern seen in run clubs: strangers join public clubs and offer things for advance payment, a QR code or a link. Advice: anything asking for money, a QR or a link from a stranger is a warning sign.

KinnFit already matches Strava on caps, pace groups, "I'm in" and free-only events. What it misses is the
idea that **the community is the home**: events, posts and chat all live inside it.

## The structure (proposal)

**Rule: every event belongs to a community.** No more stand-alone events from the Club page.

1. **Club tab** = communities. Top left Your clubs; search, area, filters, map. Each community card shows its next event.
2. **Inside a community (member view)** one action row: **Post · Event · Chat · Members**. Event shows for anyone allowed to host.
3. **Feed** opens with a "Next up" event card with I'm in, then posts. A new event appears in the feed automatically.
4. **Host an event from a community**: "New event for Jayanagar Runners", kind, area and meeting point already filled; choose **Members only** (default) or **Members and people nearby**.
5. **The + button > Event** asks which of your communities; if you have none: "Start a community first" (takes 3 steps).
6. **Event page** shows "Part of Jayanagar Runners" with a link back.
7. **Who can host**: owner setting, like the existing "who can post": Admins / Admins and mentors / Everyone.
8. **Joining**: one tap I'm in from the feed card, the Events tab or the event page. Approval communities: request once, then every event is one tap.

**Staying safe (scams)**

- Keep: always free, public places only, exact spot only after joining, no phone numbers, report, 3 reports hide, block, owner review.
- Add: block money words, UPI IDs, QR/payment links in community posts and chat (same check events use).
- Add: host track record before you join: "Hosted 6 events · showed up every time · member since Oct 2026".
- Add: brand-new accounts (under 7 days) can host members-only events, not public ones.
- Add: first time you join an event, a one-screen safety card (meet in public, tell a friend, never pay).

## Build order

| Phase | What | Rules publish |
|---|---|---|
| 1 (v5.6.0, built and tested) | C1, C2, C4, C6, C8, C9: no stand-alone hosting; Event button in the action row for hosts; host form filled from the community; "Part of" on event page; Your events opens on Hosting when that's where your events are; + > Event picks a community. Also found and fixed while testing: the meeting point was blank when hosting from +; the action row overflowed a 375 px phone | No |
| 2 (v5.6.1, built and tested) | C3, C5, C7: members-only events, who-can-host setting, a Next up card leading the feed for each new event (instead of an auto post), member notifications | Yes |
| 3 (v5.7.0, built and tested) | C10, C11 + first-join safety card; new-account limit needs a backend (rules can't see account age) | Maybe (track record counts) |
