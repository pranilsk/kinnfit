---
name: kinnfit-discover
description: Phase 1 of KinnFit development - collect evidence (Firestore feedback and reports, usage stats, support email, open bugs, competitor apps) and turn it into at most three prioritised bets with success metrics. Use when deciding what to build next or why a metric moved.
---

# Phase 1 - Discover

1. Use the `growth-analyst` agent. Give it the question and time window (default: since the last release in `src/SETUP.txt`).
2. Evidence to gather (read-only):
   - Firebase connector: `feedback` and `reports` since the window start, the owner-dashboard counts (users, active this week, huddles, chats).
   - Gmail connector, only if the user agrees: support email threads to the contact address. Summarise themes; never copy addresses into files.
   - `bugs/BUGS.md` open items.
   - Optional: competitor scan of fitness/social apps popular in India (web search). Note features, not copy.
3. Output `docs/insights/YYYY-MM-DD.md`: themes with counts, 3 bets max, each with the metric it should move, target, and effort (S/M/L).
4. Ask the user to pick a bet. That choice is the input to `kinnfit-define`.

Exit gate: the user has picked a bet, and the bet has a metric.
