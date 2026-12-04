# ADR-0002: Persistent clubs as their own collection, apart from events

- Status: accepted
- Date: 2026-12-04
- Deciders: owner (scope: core clubs + members-only club chat, no cover photo, no rating), architect

## Context
The v2 design (spec 27, 29, 37, 38, 75, 76, 40) adds lasting clubs with members, join approval, a club page,
a 3-step create flow, an owner dashboard and events grouped under a club. v4 already has one-off events in
`huddles/{id}` (called "Clubs" in v4 copy). Their rules sit close to Firestore's 1,000-expression limit, so new
checks there are costly. Clubs have no member cap (product decision 7), so members cannot live in one list
on the club document. Strangers may only ever see a rough area (product decision 3).

## Decision
- `clubs/{cid}` with `cid` = `{owner uid}_1`, `_2` or `_3`: the public summary (name, activity, about, rounded
  area and cell, join mode open | ask | invite, member count `n`, up to 10 upcoming events `evs`). The id caps
  each person at 3 clubs without a slot document. Listing works like events: by registered area cells only.
- `clubs/{cid}/private/detail`: the exact meeting point, read by members and the owner only.
- `clubs/{cid}/members/{uid}`: one document per member, written by that member. The count `n` moves by one
  only together with your own member document, so an owner cannot inflate it (an owner can only lower it, when
  removing someone).
- Joining: open = join now; ask = `asks/{uid}`, the owner marks it ok, then the person joins; invite = the owner
  writes `invites/{uid}` for a friend, then the person joins. `nope/{uid}` stops a removed person rejoining.
  Blocking either way stops joining.
- `clubs/{cid}/messages/{mid}`: members-only text chat, same limits as event chat; sender, owner or admin deletes.
  Reports use the existing reports flow.
- Events link to a club through the club's `evs` list (written by the owner), so the event rules do not change. The list
  keeps up to 10: every upcoming event first, then the most recent past ones (for the dashboard).
- Invites reach friends as a new notice kind `kcinvite` (friends only, like event invites).
- Deleting a club (by the owner, or on account deletion) clears messages, requests, invites, removals and every member
  document first, because the owner can reuse the id for a new club.
- Owner dashboard numbers are worked out on the owner's phone from data the owner can already read.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Members as a list on the club | One read | Document size limit, owner could edit the list |
| A `club` field on each event | Event shows its club | More checks in event rules already near the limit |
| A host-slot document like events | Same as events | One more document and rule for no gain |

## Consequences
- Firestore rules change: "Rules publish needed: yes".
- Approvals do not send a notice (notices are friends only); an approved person sees "Join now" on the club page.
- Cover photos, ratings and push notices for approvals are not in this version.
- Club ids are reused ({uid}_1 to _3), so each member document carries kg, the club generation (the club's "at"). A member
  document from an older club in the same slot no longer counts as a membership, cannot lower the count, and its owner can clear it.
- The event list on a club holds id, title and time only (checked per entry by the rules).
