# ADR-0001: Account changes without editing the Firebase bundle

- Status: accepted (alpha.2, to be confirmed on the preview deployment)
- Date: 2026-11-30
- Deciders: pwa-engineer (owner to confirm before go-live)

## Context
`src/fb.js` is a hand-built, minified Firebase SDK bundle (firebase 10.x, tree-shaken) with a fixed export list. The P1 plan said `updatePassword` was already inside it, and that `verifyBeforeUpdateEmail` needed adding. Neither is exported: only `signIn`, `signUp`, `reauth`, `resendVerify`, `resetPw`, `refreshUser`, `deleteAuthUser` and the Firestore helpers are. The bundle's source entry file is not in the repository, so it cannot be rebuilt reproducibly, and editing minified output by hand risks breaking every screen.

## Decision
- Change password: `src/ui4/identity.js` sends the documented Identity Toolkit REST call (`accounts:update`) with the person's own fresh ID token (after `reauth`), then signs in again with the new password, because Firebase revokes the old refresh token. This also signs other devices out (within about an hour, when their ID token expires). No new network origin: `connect-src` already allows `https://*.googleapis.com`.
- Change email: the screen ships, but the send action only explains that it is coming soon. The same REST pattern (`accounts:sendOobCode`, `requestType: VERIFY_AND_CHANGE_EMAIL`) would work, but it was not wired because it could not be tested against the real service in this milestone and the brief said to fall back to "coming soon" when the bundle cannot be rebuilt safely.

## Alternatives considered
| Option | Pros | Cons |
|---|---|---|
| Hand-edit minified `fb.js` | Smallest diff | Unreviewable, easy to break, lost on the next rebuild |
| Rebuild `fb.js` from the npm `firebase` package | Proper SDK functions | The original entry and build flags are unknown; behaviour (persistence, App Check, cache settings) could change |
| REST helper module (chosen for password) | Additive, reviewable, no bundle change | Not exercised against live Firebase yet; must be checked on the preview deployment |
| "Coming soon" for both | Zero risk | Leaves F12-G1 (no way to change a password while signed in) open |

## Consequences
- Before go-live, someone must change a password on the preview deployment with a test account and confirm: the REST call succeeds, this device stays signed in, and a second device is signed out.
- If it fails, the screen shows a clear error and nothing is lost; the fallback is the existing "Forgot password" email.
- A future rebuild of `fb.js` should export `updatePassword` and `verifyBeforeUpdateEmail`; `identity.js` can then be deleted.
