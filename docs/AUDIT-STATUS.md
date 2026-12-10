# Speed, scale and audit programme: status

Checked against the code on 10 Dec 2026 (after v4.3.1). One line per suggestion. "Owner" = needs a step only the owner can take.

## Speed programme (phases 1-7)
| Item | Status |
|---|---|
| 1.1-1.8 redraws (pages, sheets, chats in place, one redraw per frame, saving pill, own saves, hidden screens, focus) | Done (4.2.10, 4.3.0) |
| 2.1-2.2 calculations once per redraw, no saving while drawing | Done (4.3.0) |
| 3 lighter CSS on phones | Done (4.3.0) |
| Tap feedback (owner request) | Done (4.3.1) |
| 4 photos to R2 | Worker part built and capped at $10/month (branch feat/photo-storage). Waiting: owner enables R2 |
| 5.1 no forced reloads on tab switch, 5.3 fewer friend-card reads | Done (4.3.0) |
| 5.2 feed only from friends who posted | Deferred (stale counts; needs design) |
| 5.4 limits on every list | Mostly done; delete/export loops unbounded |
| 5.5 start-up loads less | Deferred (needs a summary field and rule) |
| 6.1 reminders 25 at a time, batched writes | Done (4.3.0). Queue for 500+ due at once: Owner (Queue binding) |
| 6.2 App Check, rules list limits | Owner (App Check key); limits deferred |
| 6.3 Blaze plan, budget alerts, Workers Paid | Owner |
| 6.4 single-tab offline cache | Deferred (fb.js rebuild) |
| 7 real-phone measurement | Not started (privacy notice change) |

## Audit: cost (Firestore)
| # | Item | Status |
|---|---|---|
| 1 | Photos inside documents | See phase 4 |
| 2 | Feed also loads your own 60 posts | Open |
| 3 | Feed: no age limit, reloads on friend updates | Partly (one load at a time); open |
| 4 | Chat opens with 80 messages | Open: now 25 in 4.4.0 |
| 5 | 35 days of logs and 60 notifications on every open | Open |
| 6 | Read receipts rewrite the big profile document | Open (needs a data move) |
| 7 | Plans refresh queries every chat | Open |
| 8 | Clubs load off screen; time filters never cached | Open |
| 9 | Rules read extra documents (suspension, blocks) | Open (needs custom claims: Owner/Cloud Function) |
| 10 | 4-6 writes per gym set | Open |
| 11 | "Seen" marks | Open (privacy notice already says not shown) |
| 12 | Partner share re-synced on every open | Open |
| 13 | Admin dashboard reads every stats document | Open |
| 14 | No expiry (TTL), every field indexed | Open (TTL policy is Owner in the console; index exemptions can ship in firestore.indexes.json) |

## Audit: security
| # | Item | Status |
|---|---|---|
| 1 | Public card readable by anyone signed in | Partly: blocked people can't (4.2.10). Birthday/last-active still readable by others: open |
| 2 | Impostors: username not tied to registry; fromName free text | fromName fixed earlier; username registry check open |
| 3 | Group chat with someone's DM pair id blocks their chat | Open: fixed in 4.4.0 |
| 4 | Reporter chooses who is suspended | Open: fixed in 4.4.0 |
| 5-11 | Stats/feedback types, unlimited usernames and reports, 18+ only at sign-up, client-only filters, forgeable counters, expired city posts, suspended user recreating card | Open |
| 12 | CSP inline scripts, no HSTS/COOP | Open |
| 13 | Deploy workflow injection, unpinned wrangler | Done (4.2.10, 4.3.0) |
| 14 | Personal email in repo; admin is a Gmail login | Owner (2-step verification); email move open |

## Audit: push Worker
| # | Item | Status |
|---|---|---|
| 1-3 | Club chat push, "None" reminders, UTC+0 | Done (4.2.10) |
| 4 | Reminder job at 20,000 users | Partly (25 at a time, 4.3.0); Queue: Owner |
| 5 | KV writes on every /sub (free plan 1,000/day) | Open |
| 6 | Overlapping runs send twice | Partly (marks saved as the run goes); conditional claim open |
| 7 | KV read-modify-write races | Open |
| 8 | Sender can learn they were muted | Open: fixed in 4.4.0 |
| 9 | Weak rate limits, no email_verified | Open |
| 10 | Unknown key id re-fetches Google keys | Open: fixed in 4.4.0 |
| 11 | Push topic cut to 32 characters | Open: fixed in 4.4.0 |
| 12-15 | DB setup each run, VAPID re-signed per push, 403/400 subs kept, body read before size check, raw errors | Open (some in 4.4.0) |

## Audit: client bugs
| # | Item | Status |
|---|---|---|
| 1 | Release can blank the app (unversioned modules) | Done (all modules versioned, cache reload) |
| 2 | Keep screen on after app switch | Done (4.2.10, test 4.3.0) |
| 3 | Camera stays on after closing while starting / double flip | Open: fixed in 4.4.0 |
| 4 | Sign-out leaves location, run track, meals, friends' posts on the phone | Open: fixed in 4.4.0 |
| 5 | Chat unread after "Load earlier" | Open: fixed in 4.4.0 |
| 6 | Failed saves shown as successful; frozen listeners | Open |
| 7 | Whole arrays written back (edits overwrite each other) | Partly (wins add uses arrayUnion); open |
| 8 | Food page doesn't roll over at midnight | Open: fixed in 4.4.0 |
| 9-12 | Hidden screen reachable, no focus trap, Escape closes too much, Android Back and story/camera | Open |
| 13 | Live-run Back only shows a message | Open |
| 14 | Update can reload a phone mid-run | Open: fixed in 4.4.0 |
| 15-17 | Update banner missed, local storage fills up, seen marks lost | Open |
| 18 | Exercise timer keeps running after close; audio contexts never closed | Open: fixed in 4.4.0 |
| 19-20 | Weekly recap returns Monday; streak milestones hidden | Open |
| 21 | Long routes lose their end | Open: fixed in 4.4.0 |
| 22-23 | Paused run counts pause after crash; crop photo kept in memory | Open |

## Agent and process changes (section "Agent by agent", scale-auditor, evals)
Not started. These change `.claude/agents`, skills and `evals/`, which are guardrail-protected: the owner starts Claude with `CLAUDE_GUARD_OVERRIDE=1` to allow it.
