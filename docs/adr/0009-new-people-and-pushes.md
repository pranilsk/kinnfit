# 0009 - New-people notices and more phone notifications

Status: accepted, 17 Dec 2026 (v5.1.0)

**Context.** The owner wants members told when someone joins (private accounts too), and 4 to 5 kinds of notification that lead to an action.

**Decision.**
- `newcomers/{uid}` holds a first name and a time. The person's app writes it once, if "Tell people on KinnFit I joined" is left ticked during setup. Shown in the Inbox for 14 days with an Add button.
- The push Worker collects joins in D1 and sends at most one "joined KinnFit" notification a day, between 5 and 6 pm local time. A ping for every join would not scale and would make people switch notifications off.
- Cheers, nudges, shout-outs, invites and new community challenges also ring the phone. The Worker reads the real document with the sender's login and never uses text from the app.

**Consequences.** The Worker must be deployed for the phone part; without it the Inbox part still works. One new-challenge ping reaches at most 40 phones (Cloudflare free plan limit of 50 outgoing calls). The tick is on by default, an owner decision; the privacy notice says so.
