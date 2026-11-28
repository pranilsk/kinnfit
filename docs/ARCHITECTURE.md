# Architecture - KinnFit

_Owner: architect / firebase-engineer. Status: documented from the live v3.11.0 code (imported 2026-11-28)._

## Overview
KinnFit is a mobile-first social fitness PWA: food, lifts, runs, water, sleep and weight tracking plus friends, feed and stories, chats and plans, groups, People nearby, Huddle map meetups, birthdays and achievements. The browser talks straight to Firebase; access control is entirely in Firestore security rules. There is no app server.

```
Phone browser (PWA, sw.js cache)
  ├── Firebase Auth (email/password, verified email, 18+)
  ├── Cloud Firestore asia-south1  ← src/firestore.rules
  ├── push.kinnfit.com (Cloudflare Worker, web push / VAPID)
  ├── tiles.openfreemap.org (map tiles for Huddle, runs)
  └── fonts.googleapis.com (Manrope)
Hosted on Cloudflare Pages (kinnfit.com); headers from src/_headers
```

## Stack
| Layer | Choice | Notes |
|---|---|---|
| Frontend | Vanilla JS ES modules, no build | `src/app.js` (one module), `src/style.css`, `src/index.html` |
| Offline | Service worker `src/sw.js` | Cache name = `kinnfit-v<VERSION>`; SHELL pre-cache list |
| Auth | Firebase Auth email/password | App Check (reCAPTCHA v3) supported but key not yet set |
| Data | Cloud Firestore, Spark free plan | Rules in `src/firestore.rules` |
| Maps | MapLibre GL (vendored CSP build) + OpenFreeMap | No API key |
| Push | Cloudflare Worker `kinnfit-push` | Public VAPID key in config.js |
| Hosting | Cloudflare Pages | Upload `src/` as is |

## Modules (inside src/app.js)
Auth and onboarding · Track (food, workouts, rest timer, water, sleep, weight) · Progress (charts, achievements, birthday goal) · Kin/Home (friends, stories, feed) · People (friends, requests, nearby) · Chats (DMs, groups, plans) · Huddle (map meetups, asks, chat) · Runs (GPS run, history, watermark) · Notifications · Profile and Settings · Owner dashboard (admin only).

## Data model (Firestore)
| Path | Purpose |
|---|---|
| users/{uid}, users/{uid}/days/{day} | Private profile and daily logs |
| public/{uid}, .../events/{eid}/comments | Public card, feed posts and achievements |
| stats/{uid} | Aggregates for dashboards |
| partners/{id} | Couples |
| notifs/{uid}/items | In-app notifications |
| near/{cell}/people/{uid}, nearby/{uid}, areas/{id} | Coarse-cell People nearby and area totals |
| usernames/{name}, codes/{code} | Unique usernames and friend codes |
| requests/{id}, friends/{id} | Friend graph |
| chats/{id}/messages, chats/{id}/plans | DMs, groups, plans |
| huddles/{id}/asks, huddles/{id}/messages | Huddle meetups |
| reports, feedback | Moderation and feedback inbox |

## Cross-cutting
- **Auth/authorization**: only rules. Helpers `verified()`, `isAdmin()`, `okName()`, 18+ check. Admin email must match `src/config.js` admins (checked by the gate).
- **Config/secrets**: `src/config.js` holds public Firebase web config only. VAPID private key lives in Worker secrets.
- **Release invariant**: one version in app.js, sw.js and every `?v=`; rules are published before the site deploy. Enforced by `tools/check-kinnfit.ps1`.
- **Budgets**: Firestore free-plan quotas; app.js is ~500 KB, so keep new code lean.
