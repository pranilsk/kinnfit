# 0010 People you may know, for everyone who says yes (v5.2.0, 18 Dec 2026)

## Problem
"People you may know" only listed friends of friends (public accounts only), people in your communities and group chats,
and public accounts that posted to Discover. Most accounts are private and few people are in communities, so most people
saw no suggestions at all.

## Decision (owner, 18 Dec 2026: "Opt-in for everyone")
- New collection `findme/{uid}` = `{name, at, r}`: first name, when, and a random number in [0, 1) so each phone reads a
  different 30 (`r >= x` ordered by `r`, then wrap around). Only the person writes it; any verified member may list 30 at a time.
- It is written only after a yes: the sign-up tick (now "Tell people on KinnFit I joined and suggest me to them"), a
  one-time "Let people on KinnFit find you?" card above People you may know for existing members, or the
  Settings > Privacy and safety switch "Suggest me to people on KinnFit". The answer is kept in `users/{uid}.flags.findMe` ('y'/'n'),
  so the question is asked once on any phone. "Not now" is a no and is not asked again.
- Private accounts can say yes: they show their first name and photo (already on their public card); posts stay private.
- Off, or deleting the account, deletes the entry. A suspended person's card is removed, so they drop out (no card, no suggestion).
- Order in the row: friends of friends, people from your communities and groups, people who said yes, then Discover posters.
  The 6-a-day limit stays.

## Changed in v5.2.1 (owner, 18 Dec 2026: "dont ask for permission to show if ppl can add you, just suggest directly")
The question and the sign-up tick are gone. Every member is on by default (`flags.findMe` unset or 'y'); their own app writes
`findme/{uid}` once a day. Only 'n' (Settings switch off) keeps someone out. New members are also announced in New on KinnFit.
Claude flagged that this shows private accounts' first name and photo to all members without asking; the owner chose it.

## Not chosen at first
Suggesting every member without asking: it would show private accounts to strangers without consent.

Rules publish needed: yes. No Worker change. No new index (single-field order on `r`).
