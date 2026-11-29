# KinnFit - App Store and Google Play readiness (v2, 29 Nov 2026, live v3.12.0 / rules v3.12.1)

Store policy points come from the published Apple App Review Guidelines and Google Play policies as of late 2026. Check the exact wording when you submit.

## 1. What was tested

| Check | Result |
|---|---|
| Quality gates (`loops/run-gates.ps1`): release consistency, JS syntax, 23 Firestore rules tests | Pass |
| Guardrail evals | 57/57 pass |
| Live site kinnfit.com | 200, serves v3.12.0 (service worker, index, app.js carry the new code) |
| Live Firestore rules | v3.12.1, read back from Firebase, identical to the repo |
| Legal pages /privacy, /terms, /guidelines | 200 (the .html URLs 308-redirect to them) |
| Signed-out flow at 375 px (onboarding x3, sign-up form) | No overflow, all inputs labelled, 18+ notice, consent checkbox; client age check uses the full date |
| Signed-in walkthrough at 375 px, read-only (Home, People, Track, Chats, Me, Settings) | No JS errors, no overflow, no unlabelled buttons or broken text |
| Security headers | CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy present; **no HSTS** |
| Store files | **No** `/.well-known/assetlinks.json`, no `apple-app-site-association`, no `robots.txt` (all return the app page) |

Not tested: real phones (iOS Safari / Android Chrome), push delivery, offline mode, and any flow that writes data (to avoid changing live data).

## 2. New bugs found in this pass

| ID | Severity | Issue | Fix |
|---|---|---|---|
| BUG-003 | Low (but visible) | Still present: "Seen by" sheet shows **"NaN undefined"** instead of the time | Format the Firestore Timestamp with the app's time helper |
| UX-01 | Medium | Tap targets too small: **⚑ Report** (55x18 px), **Seen by** (80x18), **Show me** (58x18), story **+** (22x22). Apple asks for 44x44 pt, WCAG 2.2 for at least 24x24 | Min height 44 px via padding (no layout change) |
| COPY-01 | High for review | Onboarding says **"Private by default"**, but accounts and posts are **public** by default (only food/weight are private). Reviewers treat this as misleading | Make accounts private by default (also fixes TS-11), or change the wording |
| SEC-18 | Low | `SETUP.txt` and `firestore.rules` are publicly downloadable from kinnfit.com (owner notes, admin email) | Exclude them from the upload (zip only the app files) |
| SEC-19 | Low | No HSTS header | Cloudflare > SSL/TLS > Edge Certificates > HSTS on (free) |
| SEO-01 | Low | No robots.txt | Add a 2-line robots.txt |
| CODE-01 | Low | Retired People-nearby code still writes to `near/` (2 places; rules deny it) | Delete the dead code |

## 3. Store blockers - must be fixed before submitting

| # | Store | Blocker | End-to-end solution | Cost |
|---|---|---|---|---|
| B1 | Both | **There is no store app.** KinnFit is a website (PWA). | Android: wrap as a **Trusted Web Activity** with Bubblewrap/PWABuilder (the site stays the app). iOS: **Capacitor** shell that bundles `src/` (see B2-B3). | Free tools |
| B2 | Apple | **Guideline 4.2: a website in a wrapper is rejected.** | Add real native value in the iOS build: native push (APNs), native location prompt, share sheet, offline bundled shell, optional **HealthKit** step/workout import, home-screen widgets later. | Free |
| B3 | Apple | **Web push and the service worker don't work inside an iOS app.** The `kinnfit-push` Worker sends VAPID web push only. | Use **Firebase Cloud Messaging** (free) in the Capacitor app; store the FCM token; teach the Worker to send FCM HTTP v1 messages besides web push. Bundle the app shell in the app instead of relying on the service worker. | Free (FCM, Workers free tier) |
| B4 | Google | **No Digital Asset Links file**, so a TWA shows a browser bar and can be rejected as a webview spam app. | Generate the app signing key, publish `src/.well-known/assetlinks.json` with its SHA-256 fingerprint, and add a `_headers` rule so it is served as JSON. | Free |
| B5 | Google | **New personal developer accounts need a closed test with 12+ testers for 14 days** before production. | Recruit 12 testers (friends, gym crew), run the closed test, keep them active for 14 days. | Free (time) |
| B6 | Both | **User-generated content rules** (Apple 1.2, Play UGC): filter, report, block, act quickly, and accepted terms. Done in v3.12.0: server blocking, report on all surfaces, owner remove, text filter. **Still missing:** (a) photo filtering, (b) a "no tolerance for objectionable content" term accepted at sign-up (TS-19), (c) group posts from a blocked person are still visible to others. | (a) see Section 5 (paid, so limit/remove); (b) add the clause to terms.html and the sign-up checkbox text; (c) leave as is (others can report) or auto-leave shared groups on block. | Free except (a) |
| B7 | Google | **Child Safety Standards policy** for social apps: published CSAE standards, an in-app way to report it, a named contact, compliance with law. Applies even to 18+ apps. | Add a "Child safety" section to guidelines.html, a report reason "Child sexual abuse or exploitation" (first in the list), and your contact in Play Console. | Free |
| B8 | Google | **Account deletion web link** (usable without the app). In-app deletion exists. | Add a "Delete your account" section to /privacy with steps and an email/form link; put that URL in the Play Data safety form. | Free |
| B9 | Both | **Privacy forms must match reality**: Apple privacy labels + `PrivacyInfo.xcprivacy`, Play Data safety, Play **Health apps declaration**, Play **location permission declaration**. Data: email, name, date of birth, sex, health/fitness logs, precise location (Clubs, runs), photos, messages, usage stats. | Fill them from privacy.html after the privacy fixes in Section 4. Declare location as foreground only. | Free |
| B10 | Both | **Developer accounts.** | Apple Developer Program (US$99/year) and Google Play Console (US$25 once). You also need a Mac or a cloud Mac build service for iOS (Codemagic has a free tier). | **Paid store fees, unavoidable** |

## 4. High risk of rejection or later removal - fix before submitting

| # | Issue | Solution (all free) |
|---|---|---|
| H1 | **"Women-only" Clubs aren't enforced** (sex is self-set). A false safety claim. | **Remove the women-only option** (real verification needs a paid ID service). See Section 5. |
| H2 | **Weak 18+ check on the server** (missing or year-only birth date passes) (TS-05). | Require a full birth date in the rules and compare the full date; keep the client check. Use **Apple Declared Age Range** and **Google Play Age Signals** (free) in the native apps where the law requires them. |
| H3 | **Meetup safety**: no safety notice before meeting strangers (TS-03); host can move the venue after people join (TS-09); free-text payment field invites prepayment scams (TS-10). | One-time safety card before first join; lock place/time once others have joined (or notify everyone); **remove the fee/payment fields** (see Section 5) or show "Never pay before you meet". |
| H4 | **Privacy defaults and consent**: public profiles, birthday and feed sharing on by default; one bundled consent checkbox (TS-11, PR-04, PR-05) and COPY-01. | Private by default; separate opt-ins for birthday and feed sharing; short notice at sign-up. |
| H5 | **Promises the app doesn't keep**: privacy.html says inactive accounts and reports/feedback are deleted after 12 months, but nothing does it (PR-06, PR-07). | Automatic deletion needs scheduled Cloud Functions (paid). **Remove the promises** from privacy.html, and add an owner-dashboard "Delete reports older than 12 months" button (free, rules already allow it). |
| H6 | **India IT Rules / DPDP**: no grievance officer, response timelines or Data Protection Board route; contact is a personal Gmail (TS-07, PR-08). | Name a grievance officer (you), publish timelines (acknowledge 24 h, resolve 15 days), add the Board route, use a role address (for example support@kinnfit.com via Cloudflare Email Routing, free). |
| H7 | **Impersonation**: usernames like `admin`, `kinnfit`, `support` allowed (TS-08). | Reserved-username list in rules and app. |
| H8 | **App Check is off**; no per-account limits on reports, requests, usernames (SEC-09). Bots could drain the free Firestore quota. | Turn on App Check with **reCAPTCHA v3 (free)** on web and **Play Integrity / App Attest (free)** in the apps; enforce after a day of monitoring. |
| H9 | **Group add without consent** (SEC-17). | Invite + accept: added people appear as "invited" until they accept. |
| H10 | **Accessibility**: pinch-zoom disabled (BUG-001), small tap targets (UX-01). | Remove `maximum-scale=1, user-scalable=no`; 44 px targets. |

## 5. Features that need a paid plan - recommendation: remove or limit them

KinnFit runs on the free Firebase **Spark** plan and Cloudflare's free tier. These would need **Firebase Blaze (pay as you go)** or a paid service:

| Feature / need | Why it costs | Recommendation (free) |
|---|---|---|
| **Automatic photo moderation** (nudity/violence check on uploads) | Needs Cloud Functions + Cloud Vision (Blaze) | **Limit photos**: remove photo upload from **group chats** and from **public** posts (photos only in 1-to-1 chats and friends-only posts), keep Report + owner Remove. If you want zero risk, **remove photo uploads entirely** (keep emoji avatars). |
| **Verified women-only Clubs** | Needs a paid ID/gender verification service | **Remove the women-only option.** |
| **Entry fees on Clubs** (fee + "pay the host" text) | Safe in-app payments need a payment provider (fees) and Apple/Google payment rules | **Remove the fee and payment fields**; Clubs become free meetups. |
| **Automatic deletion** of inactive accounts / old reports | Needs scheduled Cloud Functions (Blaze) | **Remove the promises** from the privacy policy; owner deletes old reports with a dashboard button. |
| **In-app account suspension** | Needs the Admin SDK on a server (Functions) | Keep suspending in **Firebase console > Authentication > Disable** (free). |
| **Server-side rate limiting / spam scoring** | Functions | App Check (free) + rules caps. |

Everything else (FCM push, App Check with reCAPTCHA v3 / Play Integrity / App Attest, Cloudflare Pages + Worker, Bubblewrap, Capacitor, Health Connect / HealthKit) is free at KinnFit's size. Watch the Spark limit of **50,000 Firestore reads a day**: the new block checks add a few reads per write.

## 6. Lower-severity items (fix when convenient)

SEC-04 (Clubs listable worldwide with names and exact venue), SEC-05, SEC-06 (notification overwrite), SEC-08 (plan edits unvalidated), SEC-02 rules part (daily-log fields unvalidated), BUG-002 (CSP allows inline scripts), SEC-11, SEC-12, SEC-13 (notification click can open other sites), SEC-14 (admin email public), SEC-15 (Firebase SDK 10.12.2 and MapLibre 4.7.1 are old), SEC-16, TS-12 to TS-15, PR-09 to PR-15, CSP-03, SEC-18, SEC-19, SEO-01, CODE-01, BUG-003. Full list: `bugs/BUGS.md`.

## 7. End-to-end plan

**Step 1 - Web fixes (free, one release, v3.13.0)**
1. Remove features: women-only option, Club fee/payment fields, photos in group chats and public posts (or all photos).
2. Privacy: private by default (fixes COPY-01), separate opt-ins, remove the auto-deletion promises, add grievance officer + Board route + role email, add "Delete your account" web section (B8).
3. Safety: server-side full-date 18+ check, safety card before first Club join, lock venue after joins, reserved usernames, group invite + accept, child-safety section and report reason (B7), "no tolerance" term at sign-up (B6b).
4. Fix BUG-003, UX-01, BUG-001, CODE-01; add robots.txt; stop uploading SETUP.txt and firestore.rules; turn on HSTS.
5. Turn on App Check (reCAPTCHA v3), monitor a day, enforce.
6. Gates, `/kinnfit-secure`, deploy (rules via workflow, site via zip upload).

**Step 2 - Android (Google Play) - about 1-2 weeks including the 14-day test**
1. Play Console account (US$25).
2. Bubblewrap: `bubblewrap init --manifest https://kinnfit.com/manifest.webmanifest`, package `com.kinnfit.app`, build signed AAB.
3. Publish `/.well-known/assetlinks.json` (B4) and verify the TWA opens without a browser bar.
4. Store listing, screenshots (Figma file already has 45 screens), content rating questionnaire (18+, user interaction, shares location), Data safety, Health apps declaration, location declaration (foreground), child-safety contact, deletion URL, target audience 18+.
5. Closed test: 12+ testers for 14 days (B5), then request production.

**Step 3 - iOS (App Store) - about 2-4 weeks**
1. Apple Developer Program (US$99/year); Mac or Codemagic free tier.
2. Capacitor project that bundles `src/`; plugins: push (FCM), geolocation, share, camera (if photos kept), optional HealthKit.
3. Push: FCM tokens on iOS, Worker sends via FCM (B3).
4. Sign-in stays email/password (no Sign in with Apple needed).
5. Privacy manifest, App Privacy labels, age rating 18+, review notes with a demo account and an explanation of report/block/moderation.
6. TestFlight beta, then submit.

**Step 4 - After launch**
Weekly `/kinnfit-operate`: reports answered within 24 hours, quota check, crash/feedback review.
