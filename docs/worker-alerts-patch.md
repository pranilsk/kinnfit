# Push Worker change for P6 alerts (prepared, not deployed)

**Status (3 Dec 2026): prepared, waiting for the owner to deploy.** The patched Worker, the unchanged deployed source (`original/`), a `wrangler.toml`, offline tests and the owner's steps are in [`worker/kinnfit-push/`](../worker/kinnfit-push/); start with [`DEPLOY.md`](../worker/kinnfit-push/DEPLOY.md). Go-live row 4 in `docs/REDESIGN-PLAN.md`. The text below is the original proposal; where it differs, the code in `worker/kinnfit-push/` is what counts (for example the group of a push kind is mapped in `filter.mjs`, and `/unsub {all:true}` already deleted the KV entry, which now includes the alerts).

## What the app now sends

`POST /sub` body (existing: `sub`, `off`) and `POST /status` body (existing: `day, meals, water, moved, streak, name, p, tz, lim, woAt`) gain one optional field:

```json
"alerts": {
  "off":   ["chal", "rem"],            // group ids switched off in Settings (see groups below)
  "mute":  { "<uid>": 0, "<uid2>": 1764800000000 },   // 0 = always, else muted until this time (ms)
  "quiet": { "from": "22:00", "to": "07:00" },        // null when quiet hours are off; local time of the phone
  "pause": 0                                           // ms; no phone notifications before this time
}
```

Old Workers ignore the field. `off` (legacy push kinds `msg, cmt, req, hud, rem`) is still sent and still honoured, so per-type switches already work today.

## What the Worker should do

Store `alerts` next to the subscription (same KV key as `off`). Before sending any push to a recipient, apply `shouldPush`:

1. `pause` in the future: do not send.
2. The notice's group is in `off`: do not send.
3. The sender uid (known from the verified token on `/send`) is in `mute` and not expired: do not send.
4. The recipient's local time (UTC plus the `tz` offset from `/status`, minutes east) is inside `quiet`: do not send. `from > to` crosses midnight.
5. Otherwise send. The notice is always written to the inbox by the app, so nothing is lost.

Reminders (`/status` driven) follow the same rules 1, 2 (group `rem`) and 4. The existing `lim` stays.

Groups and the push types that belong to them: `crew` = `cmt`, `req`, `acc`; `chats` = `msg`; `plans` = `hjoin`, `hok`, `hask`, `hmsg`; `rem` = reminders; `partner`, `chal`, `safety` have no push type today.

## Reference implementation

`src/ui4/alerts.js` exports `shouldPush({prefs, kind, from, nowMs, tzMin})`, `inQuietMin`, and `pushPayload`. It is plain JavaScript with no imports, so it can be copied into the Worker. The rules it follows are covered by tests in `tests/unit/p6.test.js` ("shouldPush honours pause, group switches, muted people and quiet hours").

```js
// prefs = the `alerts` object above, with mute renamed mutedP
function shouldPush(o) {
  const p = o.prefs;
  if (p.pause && p.pause > o.nowMs) return false;
  if (p.off.includes(groupOf(o.kind))) return false;
  const m = o.from && p.mutedP[o.from]; if (m === 0 || m > o.nowMs) return false;
  const local = (((Math.floor(o.nowMs / 60000) + (o.tzMin || 0)) % 1440) + 1440) % 1440;
  return !inQuietMin(p.quiet, local);
}
```

## Optional: challenge pushes

The app does not call `/send` for challenges. If wanted: accept `{t:'chal', c:<challengeId>, to:<uid>, k:'invite'|'accept'|'end'}`, verify the sender with the same Firestore checks used for `hjoin` (sender is a member; recipient is invited or a member), and open `?go=people` or a new `go=chal:<id>` deep link handled by `handleGo` in `app.js`.

## Related note from P5 (row 18)

New Clubs have no `going` list on the public document. Done in the patch: for `hjoin` and `hok` on a v4 Club (`v: 2`) the Worker reads `huddles/{id}/private/detail` with the sender's own login (the rules let only the host and people going read it, so a stranger gets 403); `hask` already needs only the public summary. The Club and challenge notices the app writes (`club_*`, `chal_*`) never go through the Worker (the app does not call `/send` for them), so they are inbox-only; the filter still knows their groups. The Club chat call `{t:'hmsg'}` is not handled by the deployed Worker either (it answers 400 and the app ignores it); adding it needs the app to send the message id, so it is left as a follow-up.
