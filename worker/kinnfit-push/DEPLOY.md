# Deploy the patched push Worker (owner steps)

Claude prepared this and did not deploy it. Nothing here has touched Cloudflare. The patched Worker is `worker.js` + `filter.mjs`; the Worker that is live today is saved unchanged in `original/worker.js`.

What changes for people: per-person mutes, quiet hours, pause and the group switches now stop the phone ping (the notice still lands in Alerts); Club "joined / let in" pings work for v4 Clubs; "Turn off notifications" deletes the whole entry. Cached 3.x apps keep working exactly as before.

## 1. Review the diff

```powershell
cd "C:\Users\Prani\OneDrive\Desktop\Demo Claude\worker\kinnfit-push"
git diff --no-index original/worker.js worker.js
```

Read it top to bottom (about 100 changed lines). `filter.mjs` is new (the pure rules). Run the offline tests, nothing is contacted:

```powershell
node --test worker/kinnfit-push/filter.test.mjs worker/kinnfit-push/worker.test.mjs   # from the repo root
```

## 2. Before you deploy: make `wrangler.toml` match the live Worker

`wrangler deploy` replaces the Worker's bindings with what is in `wrangler.toml`. A missing binding is removed, and the Worker stops working. So:

1. Open `wrangler.toml` and replace the three `TODO-...` values (KV namespace id, D1 database name and id). Read-only ways to find them:
   - Dashboard > Workers & Pages > `kinnfit-push` > Settings > Bindings (`SUBS` is KV, `DB` is D1), or
   - `npx wrangler login`, then `npx wrangler kv namespace list` and `npx wrangler d1 list`.
2. In the same Bindings / Variables page check there is **no other binding or plain variable** (for example `DEV_ORIGIN`). If there is one, add it to `wrangler.toml` (`[vars]`), or deploy removes it. The secret `VAPID_JWK` is kept by deploy; do not re-enter it.
3. Check Settings > Triggers shows the cron `*/15 * * * *` and the custom domain `push.kinnfit.com` (the domain is not changed by this file). If workers.dev is on and you use it, set `workers_dev = true` in the toml.
4. Do not put your account id, tokens or the VAPID key in any file in this folder. `.dev.vars` and `.wrangler/` are git-ignored.

Dry run, uploads nothing and shows the bindings it would set (compare them with the dashboard):

```powershell
cd "C:\Users\Prani\OneDrive\Desktop\Demo Claude\worker\kinnfit-push"
$env:CLOUDFLARE_ACCOUNT_ID = "<your account id>"   # this shell only
npx.cmd wrangler deploy --dry-run
```

## 3. Deploy

```powershell
npx.cmd wrangler login            # once, opens the browser
npx.cmd wrangler deploy
```

Deploy at a quiet time. Keep the dashboard Worker page open so you can roll back.

## 4. Check it afterwards

1. Health: open `https://push.kinnfit.com/` in a browser. Expect `{"ok":true,"app":"kinnfit-push","ready":true,"reminders":true}`.
2. Logs: Dashboard > `kinnfit-push` > Logs (or the observability connector). Expect `send {...}` and `push fcm... 201` lines and no new errors for ten minutes.
3. `/status` stores the alerts (use two test accounts, A on a phone with notifications on, B on another):
   - On A open You > Settings > Alerts, turn Challenges off, mute B, save. Wait about a minute (the app sends `/status` within 15 s of a change; `/sub` runs daily).
   - A reply to `/status` is just `{"ok":true}` by design (it does not echo private settings). Confirm the effect with the next step instead.
4. Test push with a muted sender:
   - B sends A a chat message: **no** notification on A's phone, but the message and the Alerts item are there. Unmute B on A, wait a minute, B sends again: the phone pings.
   - Quiet hours: on A set quiet hours to a window that includes now (keep a minute of margin), have B send: no ping. Switch quiet hours off: ping again.
   - Pause: on A choose "Pause 1 hour", B sends: no ping. "Resume now": ping.
5. Clubs (three test accounts): host creates a Club, a second account joins: the host gets "joined your Huddle"; in an approve-mode Club the host lets a third account in: that account gets "You're in!". A non-member cannot trigger anything (the Worker answers 403).
6. Turn notifications off on A's phone (Settings), then in the dashboard KV viewer confirm the key `u:<A's uid>` is gone and, in D1, `SELECT uid FROM rem WHERE uid = '<A's uid>'` returns no row.

## 5. Roll back

Fastest, from the dashboard: Workers & Pages > `kinnfit-push` > Deployments > pick the previous version > Rollback. That restores the exact previous code and bindings.

Or redeploy the saved original from the folder. It needs the same bindings, so copy the `wrangler.toml` you filled in (the original has no `filter.mjs` import, so it deploys on its own):

```powershell
cd "C:\Users\Prani\OneDrive\Desktop\Demo Claude\worker\kinnfit-push"
Copy-Item wrangler.toml original\wrangler.toml
cd original
npx.cmd wrangler deploy      # uses original\wrangler.toml, main = worker.js
```

(`original\wrangler.toml` holds your ids; it is not secret, but do not add an account id to it.)

Data written by the patched Worker is harmless to the original: the extra `alerts` field in the KV entries is simply ignored (the original rewrites entries without it, so mutes and quiet hours stop working again until the patch is redeployed).

## Notes on limits

- KV free plan: 1,000 writes a day. The patch writes a KV entry only when the alerts or time zone really changed, plus the existing daily `/sub`.
- The patch adds one KV read to each `/status` call (free plan: 100,000 reads a day).
