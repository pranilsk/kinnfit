# Push Worker change proposed for P6 alerts (not deployed)

For the cloudflare-engineer. The Worker source is not in this repo, so this is a proposal written against what the app sends. Do not deploy as part of the app release; it is go-live row 22.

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

New Clubs have no `going` list on the public document; the Worker should read `huddles/{id}/private/detail` or use the notice text for `hjoin`, `hok` and `hask`.
