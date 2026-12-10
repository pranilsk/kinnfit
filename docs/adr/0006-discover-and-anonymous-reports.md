# 0006: Discover for public accounts, people you may know, and anonymous report counts

Date: 11 Dec 2026 (v4.5.0). Status: accepted.

## Context
The owner asked for a Discover feed of every public account's achievements, "people you may know" from mutual friends,
and for a post that 3 people report to be hidden at once until the owner reviews it (2 removals ban the account).

## Decision
- **Discover copies.** A public account's crew posts of kind win, run, workout or photo are copied to `discover/<uid>_<post id>`
  for 30 days. Kinds are an allow-list (stories, meals and any later kind never go). A run card's route map is left out.
  The copy goes when the post is deleted, undone, moved to Close friends or Only me, when the account goes private (retried on
  next start until none are left), on account deletion, and when the owner suspends or bans the account.
- **People you may know.** A public card lists `pals`: the ids of friends whose own card is public. Private accounts are
  never named. Suggestions are counted on the phone from friends' cards.
- **Anonymous report counts.** A post keeps only `nf` (a count). Each reporter writes `<post>/flags/<uid>` in the same batch,
  readable only by that reporter and the owner. Rules require the count to go up by exactly one, only for a person with no flag
  document yet, and the 3rd to set `hide`. A hidden Discover copy also loses its words and photo (Keep restores them from the
  original). Reporting either copy counts on both.
- **Strikes.** `strikes/<uid>` (owner only) lists removed items by canonical post path, so a post and its Discover copy, or a
  second report about the same post, are one strike. The 2nd strike writes `suspended/<uid>` with `ban: true`; lifting it
  clears the strikes.

## Consequences
List queries can't apply per-document checks, so the app filters hidden, expired and blocked-by-them Discover posts, and a
raw list still shows a hidden copy's first name and kind (BUG-043). A hidden feed post is hidden by the app, not by the read
rule (BUG-042).
