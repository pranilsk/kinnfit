# 0005: Reminders handled in parallel with batched writes

Date: 10 Dec 2026 (v4.3.0). Status: accepted.

## Context
The push Worker's 15-minute cron handled every person due a reminder one after another (KV read, D1 write, push), so a
busy slot took as long as all of them added together.

## Decision
- Work out who is due first (no I/O), then handle them 25 at a time (`REM_PARALLEL`).
- Collect the reminder-row updates and send them with `env.DB.batch` in groups of 100.
- The number of outside requests per run is unchanged, so plan limits apply as before.

## Later
When more than about 500 people are due in one slot, move them to a Cloudflare Queue (50 per message). That needs a Queue
binding, which the owner creates.
