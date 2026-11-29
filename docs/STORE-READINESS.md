# KinnFit - Security and app store readiness (29 Nov 2026, v3.11.1)

Scope: live Firestore rules (checked against the repo, identical), `src/_headers` CSP, `src/config.js`, app code checks, the open backlog in `bugs/BUGS.md`, and Apple App Store / Google Play policy requirements. Store policy points are from current public guidelines; confirm the exact wording when you submit.

## 1. Hard blockers - the app cannot be submitted as it is

| # | Store | Issue | What to do |
|---|---|---|---|
| B1 | Both | **There is no store app.** KinnFit is a PWA (website). Neither store accepts a URL. | Android: wrap with a Trusted Web Activity (Bubblewrap / PWABuilder). iOS: wrap with Capacitor (WKWebView) plus native features. |
| B2 | Apple | **Guideline 4.2 (minimum functionality):** a plain website in a wrapper is rejected. | Add real native value: native push (APNs), native location prompt, share sheet, offline shell, optionally HealthKit step/workout import. |
| B3 | Apple | **Web push does not work inside an iOS wrapper.** The `kinnfit-push` Worker sends VAPID web push, which WKWebView cannot receive. The service worker / offline cache also does not run in a Capacitor WKWebView. | Add APNs (directly or via Firebase Cloud Messaging) and a native push token path in the Worker; bundle the app shell in the app. |
| B4 | Android | **No Digital Asset Links file.** `src/.well-known/assetlinks.json` is missing, so a TWA would show a browser address bar (and can be rejected as a webview spam app). | Generate the signing key fingerprint and publish `/.well-known/assetlinks.json` with Pages. |
| B5 | Android | **New personal developer accounts must run a closed test with at least 12 testers for 14 days** before production access. | Plan two weeks and recruit 12+ testers. |
| B6 | Both | **User-generated content rules (Apple 1.2, Play UGC policy)** need all four: a way to filter objectionable content, report, block, and act on reports quickly. KinnFit is missing parts: <br>- **Block is client-side only** (TS-06): a blocked person can still send requests, stay in groups and huddles, and message in groups.<br>- **No content filtering** of text or photos (photos are stored as data URLs up to 220 KB with no check).<br>- **Report button missing** on non-friend profiles, usernames and feed cards outside stories (TS-16).<br>- **The owner cannot remove content or ban a user from the app**: rules only let the admin *read* reports. Removing a post or message needs the Firebase console. | Server-side `blocks` enforced in rules; a basic word filter plus image check (for example Cloud Vision SafeSearch through a function, or manual review queue); report everywhere; an admin "remove content / suspend user" path. |
| B7 | Android | **Child Safety Standards policy** (social apps): you must publish CSAE (child sexual abuse and exploitation) standards, an in-app way to report it, a named contact, and act on it - even for an 18+ app. | Add a CSAE section to guidelines.html, a "child safety" report reason, and name the contact in Play Console. |
| B8 | Both | **Account deletion outside the app.** In-app deletion exists (`deleteAccount`, password re-check). Play also wants a **web link** where people can ask for deletion without the app. | Add a deletion request page (or a section in privacy.html with a form/email) and put its URL in the Play Data safety form. |
| B9 | Both | **Privacy forms must match the app:** Apple privacy labels plus a `PrivacyInfo.xcprivacy` manifest; Play Data safety form; Play **Health apps declaration** (fitness and health logs). Data collected: email, name, date of birth, sex, health and fitness logs, precise location (huddles, runs), photos, messages, usage stats. | Fill these in from privacy.html; fix the privacy gaps below first so the answers are true. |

## 2. High risk of rejection or removal (fix before submitting)

| # | Area | Issue | Ref |
|---|---|---|---|
| H1 | Misleading claim | **"Women-only" huddles are not enforced**: `profile.sex` is self-set, so anyone can join. Reviewers treat false safety claims harshly (Apple 1.1.6 / 2.3, Play deceptive behaviour). | SEC-03 / TS-04 |
| H2 | Age | **18+ check is weak**: a missing `dob` passes `adultDob`, and only the year is compared, so some 17-year-olds pass. Apple 18+ rating and Play target-audience settings need a real gate. Some US states now require store age signals (Apple Declared Age Range, Play Age Signals): check before launch. | TS-05 |
| H3 | Meetups | **No safety card before meeting strangers**; host can move the venue after people join; free-text pay field invites prepayment scams. | TS-03, TS-09, TS-10 |
| H4 | Privacy defaults | Profiles **public by default**, birthday and feed sharing **on by default**, one bundled consent checkbox. Apple 5.1.1 and DPDP want clear, separate consent. | TS-11, PR-04, PR-05 |
| H5 | Promises not kept | privacy.html promises inactive-account deletion and 12-month report/feedback deletion, but nothing does it. Store forms must match reality. | PR-06, PR-07 |
| H6 | India law | No grievance officer and timelines (IT Rules 2021) or Data Protection Board route; contact is a personal Gmail. | TS-07, PR-08 |
| H7 | Impersonation | Usernames like `admin`, `kinnfit`, `support` are allowed; no look-alike character check. | TS-08 |
| H8 | Abuse / bots | **App Check is off** (`appCheckKey` empty), and nothing limits how many reports, requests, usernames or area counts one account can create. Anyone with the public config can script the database. | SEC-09, standing item |
| H9 | Groups | **A group admin can add any friend to a group without that person agreeing** (rules: admin adds one member). Combined with client-only block, this is a harassment path. | new SEC-17 |
| H10 | Terms | terms.html has no explicit "no tolerance for objectionable content or abusive users" clause that users accept (Apple 1.2 asks for it). guidelines.html covers the rules but isn't framed as an accepted EULA term. | new TS-19 |

## 3. Security findings in the live rules and config (not store blockers on their own)

| Severity | Issue | Ref |
|---|---|---|
| Medium | Huddles can be listed worldwide (limit 100) with attendee names and exact venue | SEC-04 |
| Medium | A friend can overwrite a notification another friend sent; `fromName` not name-checked | SEC-06 |
| Medium | Plan edits and `msg` not validated | SEC-08 |
| Medium | `users/{uid}/days` writes have no field validation (partner sees the values) | SEC-02 (rules part) |
| Medium | CSP still allows `'unsafe-inline'` scripts | BUG-002 |
| Low | Report fields and `at` time can be invented | SEC-16, SEC-09 |
| Low | Partner can read the whole `users` doc, not just shared health data | SEC-11 |
| Low | Notification click can open off-site URLs | SEC-13 |
| Low | Admin email is hard-coded in rules and visible in the public `config.js` | SEC-14 |
| Low | Firebase SDK 10.12.2 and MapLibre 4.7.1 are old, hand-pinned copies | SEC-15 |
| Low | Pinch zoom disabled (`user-scalable=no`): accessibility issue reviewers may flag | BUG-001 |
| Low | Cloudflare analytics beacon injected but blocked by CSP | CSP-03 |

What is already good: every collection is closed by default; health logs are owner-only (plus an agreed partner); email verification is required for social actions; field allow-lists and size caps on most writes; friend-only DMs; People nearby fully closed; in-app account deletion and data export; report reasons on comments, posts, profiles, huddles and chats; email/password sign-in only, so **Sign in with Apple is not required**.

## 4. Suggested order

1. Server-side block, report everywhere, admin remove/suspend, basic text and photo filtering, CSAE section (B6, B7).
2. Fix the age gate, women-only wording, group consent, safety card, privacy defaults and the policy promises (H1-H7, H9, H10).
3. Turn on App Check (H8).
4. Android first: assetlinks.json, Bubblewrap TWA, Data safety + Health declaration, deletion URL, 12-tester closed test (B4, B5, B8, B9).
5. iOS: Capacitor shell, APNs push, bundled offline shell, privacy manifest, then submit (B1-B3, B9).
