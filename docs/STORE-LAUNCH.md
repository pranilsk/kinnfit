# KinnFit in Google Play and the App Store - launch plan (25 Dec 2026)

Plain-language guide for the owner. Technical decision: `docs/adr/0011-store-apps-capacitor.md`. Older checklist with
safety/privacy blockers: `docs/STORE-READINESS.md` (most of its B and H items have since been fixed; re-check the ones
marked "check" below).

Nothing here is live. No account was created, nothing was paid, signed in to, uploaded or deployed.

## 1. What exists now

| Part | State |
|---|---|
| App shell (Capacitor 9) | `capacitor.config.json`, `android/` (Android Studio project), `ios/` (Xcode project, generated on Windows, must be finished on a Mac) |
| App id | **`com.kinnfit.app`** for both stores. Keep it forever (also for a future fully native app). |
| What the app shows | Its own bundled copy of the website (`src/` minus owner notes and the rules file), so it opens without network and doesn't depend on kinnfit.com being up |
| Sign-in | Email + password (Firebase). Works inside the app. No Google/Apple/Facebook buttons, so **Sign in with Apple is not required** |
| Android Back button | Closes sheets/pages like on the web; on Home, "press back again to leave" then the app closes |
| Links to other sites, Maps, privacy/guidelines pages | Open in an in-app browser sheet, never replace the app |
| Shared links and invite codes | Point at `https://kinnfit.com/...` (not at the app's internal address) |
| Camera (stories, photos, code scanner) and photo picker | Work; Android asks for camera permission the first time. No storage permission is asked for |
| GPS for runs | Works **while the app is open and the screen is on** (same as the website) |
| Notifications | **Not yet in the app.** The app says "Notifications aren't ready in the app yet". Website notifications are unchanged. Plan in section 6 |
| Service worker / "Add to home screen" | Switched off inside the app only (the app already has its own files). Website unchanged |
| Website | Behaves exactly as before (`src/native.js` does nothing on the website; tests prove it) |

How to rebuild the app files after any website change: `npm run cap:sync` (Android) or `npm run cap:ios` (on a Mac).

## 2. Building it

**Android - this PC can't build yet.** Java 17 is installed, but Capacitor 9 needs **Java 21** and the **Android SDK**
(API 37); neither is here. So no APK was produced. To build (free, about 1 hour the first time):
1. Install **Android Studio** from developer.android.com/studio (it includes Java 21 and the SDK). Open it once and let it
   finish "SDK setup".
2. In the project folder: `npm ci`, then `npm run cap:android` (copies the files and opens Android Studio).
3. Test build: Android Studio > Build > Build APK(s), or in a terminal `cd android` then `.\gradlew.bat assembleDebug`.
   The file appears at `android/app/build/outputs/apk/debug/app-debug.apk`. Install it on your phone to try it.
4. Store build (signed bundle): see section 3, step A4.

**iOS - needs a Mac.** `ios/` was generated on Windows, but Windows can't finish it (Swift packages, Xcode, signing).
Either:
- **A Mac** (any Apple-silicon Mac with the latest Xcode): `npm ci`, `npm run cap:ios`, then in Xcode pick your team
  (Signing & Capabilities), set the bundle id `com.kinnfit.app`, Product > Archive > Distribute > App Store Connect.
- **A cloud Mac** without buying one: **Codemagic** (free tier with limited macOS minutes; check current limits) or
  **Ionic Appflow** (paid). Connect the GitHub repo, build command `npm ci && node tools/cap-web.mjs && npx cap sync ios`,
  then the Xcode archive step with your Apple certificates (Codemagic can create and manage them for you).

**App icons and splash.** The native projects still have Capacitor's default icon. Before any store upload, make a
1024x1024 PNG of the KinnFit logo (no transparency for iOS) and run `npx @capacitor/assets generate` (an official
Capacitor tool; it downloads from npm), or set the icons in Android Studio (Image Asset) and Xcode (AppIcon).

## 3. Owner-only steps, in order, with costs

Who: **O** = owner only (accounts, money, identity, legal), **C** = Claude/a developer can do it, **O+C** = together.

### A. Google Play (do first)

| # | Step | Who | Cost | Time |
|---|---|---|---|---|
| A1 | Create a **Google Play Console** developer account (play.google.com/console). Choose **Personal** (just you) unless you have a registered company (Organisation needs a free **D-U-N-S number**, which takes days to weeks). Verify identity (government ID) and a phone number | O | **US$25 once** | 1-3 days for verification |
| A2 | Install Android Studio, build the debug APK, try it on your own phone for a few days (sign-in, logging, runs, camera, chats, Back button, links) | O+C | Free | 1 day |
| A3 | Replace the app icon (section 2) and set version: `android/app/build.gradle` `versionCode` (raise by 1 for every upload) and `versionName` | C | Free | 1 hour |
| A4 | Create the **upload key** in Android Studio (Build > Generate Signed Bundle > Create new). Save the `.jks` file and both passwords **in two safe places outside the repo** (password manager + offline copy). Put the path and passwords in `android/keystore.properties` (git-ignored). Build the **AAB** (Android App Bundle). Turn on **Play App Signing** when uploading (default): Google keeps the real signing key; if you lose the upload key, Google can reset it | O | Free | 1 hour |
| A5 | Create the app in Play Console: name KinnFit, default language, App, Free | O | Free | 15 min |
| A6 | Store listing: short description (80 chars), full description, **app icon 512x512 PNG**, **feature graphic 1024x500**, **2-8 phone screenshots** (the Figma file already has screens; real screenshots from the app are safest), category Health & Fitness, contact email, privacy policy URL `https://kinnfit.com/privacy` | O+C (C can draft text) | Free | 2-4 hours |
| A7 | App content forms (Policy > App content): Privacy policy, Ads (none), **App access** (give the reviewer a demo account you create, with some sample data), **Content rating** questionnaire (social features, users interact, shares location; expect a 16+/18+ style rating), **Target audience: 18 and over only**, **Data safety** (draft in section 4), **Health apps declaration** (fitness/nutrition tracking, not medical; no Health Connect), **Account deletion** (in-app path + web URL, section 4), **Government apps: no**, **Financial features: none**, **News: no** | O (C drafts answers) | Free | 2-3 hours |
| A8 | **Closed test** (required for new personal accounts): upload the AAB to a closed testing track, invite **at least 12 testers** (Google accounts: friends, gym crew), and keep **at least 12 opted in for 14 days in a row** (someone leaving and rejoining restarts their count). Ask them to really use it and send feedback | O | Free | **14+ days** |
| A9 | Apply for production access (Play Console asks about the test and your testers' feedback). Google usually answers within about a week | O | Free | ~7 days |
| A10 | Production release: roll out (start at 20%, then 100%). First reviews can take several days | O | Free | 1-7 days |

Google policy checked 25 Dec 2026 on the official Play Console Help page "App testing requirements for new personal
developer accounts": 12 testers, 14 continuous days, for personal accounts created after 13 Nov 2023. Check again when
you start; Google changes these rules.

### B. Apple App Store

| # | Step | Who | Cost | Time |
|---|---|---|---|---|
| B1 | Join the **Apple Developer Program** (developer.apple.com/programs) as an Individual (company needs a D-U-N-S number). Needs an Apple ID with two-factor sign-in | O | **US$99 per year** (shown in rupees in India) | 1-2 days |
| B2 | Get a Mac with Xcode, or set up Codemagic (section 2) | O | Mac: your own; Codemagic: free tier | 1 day |
| B3 | Build native push first (section 6) - it is the best defence against "this is just a website" (guideline 4.2) | C | Free | 2-4 days of work |
| B4 | In App Store Connect: create the app (bundle id `com.kinnfit.app`), **App Privacy** labels (same facts as section 4), age rating questionnaire (user-generated content, location sharing between users, unrestricted web access no; expect **18+**), category Health & Fitness, privacy policy URL, support URL | O (C drafts) | Free | 2-3 hours |
| B5 | Screenshots: 6.9-inch iPhone set (and 13-inch iPad only if you allow iPad; the project targets iPhone and iPad by default - C can switch it to iPhone only) | O+C | Free | 2 hours |
| B6 | **TestFlight**: upload a build, test with friends (internal testers need no review; external testers need a quick beta review) | O | Free | 2-7 days |
| B7 | Submit for review with **review notes**: a demo account you create (email + password, with sample friends/posts), where Report and Block are, that accounts are 18+, how moderation works (reports reviewed within 24 hours; owner dashboard), and what is native (push, camera, location) | O (C drafts the notes) | Free | Review ~1-3 days; rejections add days |

### C. Things both stores need from you

- Your **real legal name and address** become public on the store pages (both stores show developer contact details,
  and Google may show your address for some account types). Use a business address if you don't want your home shown.
- A support email that you read (a role address like support@kinnfit.com is better than a personal Gmail).
- The demo account for reviewers (create it yourself; never share your own account).
- Decide the store name (KinnFit), the short tagline and the price (free).

## 4. Draft answers for the privacy forms (check every line against `src/privacy.html` before you submit)

**Google Play Data safety** (Apple App Privacy uses the same facts):

| Data type (store wording) | Collected? | Shared with third parties? | Why | Optional? |
|---|---|---|---|---|
| Email address | Yes | No (Firebase is a service provider, not "sharing") | Account | Required |
| Name (first name) | Yes | No | App functionality (shown to friends) | Required |
| Date of birth / age, sex | Yes | No | 18+ check, calorie targets | Required |
| Health info (weight, height) and **Fitness info** (workouts, activities, steps/minutes, sleep, water), meals | Yes | No | App functionality | Optional (you choose what to log) |
| **Precise location** | Yes, only while recording a run (route saved privately) and when you search for events (stays on the phone; only rounded areas are saved) | No | App functionality | Optional |
| Approximate location | Yes (rough area squares for event search, city on posts) | No | App functionality | Optional |
| Photos | Yes (stories, posts, community posts, profile if used) | No | App functionality | Optional |
| Messages (in-app chats, comments) | Yes | No | App functionality | Optional |
| Other user-generated content (bio, link, plans, events) | Yes | No | App functionality | Optional |
| Contacts (phone address book) | **No** (friends are added by code/username, not by reading contacts) | - | - | - |
| App activity (feature use counts, last active) | Yes | No | App functionality, analytics (own dashboard totals) | Required |
| Device IDs / advertising ID | No (no ads, no ad SDK) | - | - | - |
| Crash logs | No crash SDK today | - | - | - |

Also answer: data is **encrypted in transit** (HTTPS) - yes; users can **request deletion** - yes; data is processed
in India (Firestore Mumbai) and by Google/Cloudflare as processors.

**Account deletion (both stores require it):**
- In the app: You > Settings > Account and security > Delete account (exists).
- Without the app: `https://kinnfit.com/privacy` already has a "Without the app: email us" section. Give Play Console
  that URL. Better: add an anchor (`/privacy#delete`) so it opens on that section.

**Location permission:** foreground only. The app never asks for background location, so Google's background-location
declaration and video are **not** needed. If you ever want runs to keep recording with the screen off, that needs a
background-location plugin with an Android foreground service, the `ACCESS_BACKGROUND_LOCATION` permission, a Play
declaration with a demo video, and iOS "Always" permission text - a separate project.

**Health apps declaration (Play):** KinnFit is a fitness and nutrition tracker, not a medical device; it does not use
Health Connect or HealthKit.

**User-generated content and social features:** Report (people, posts, messages, communities, events), Block, an owner
moderation queue, community guidelines with a child-safety section, a "child sexual abuse or exploitation" report
reason, Grievance Officer details and 18+ sign-up all exist in the app today. Google's **Child Safety Standards** form
also needs a named contact (you) and the URL of the published standards (`https://kinnfit.com/guidelines`). Check: there
is still no automatic photo filtering; say in review notes that every photo can be reported and is removed by the owner.

## 5. What could get it rejected (most likely first) and the fix

| # | Risk | Store | Fix |
|---|---|---|---|
| 1 | **"Just a website in a wrapper"** (Apple 4.2 minimum functionality) | Apple | Ship native push first; mention native camera, location and push in review notes; the app works offline from its own files. Later: HealthKit import, widgets. |
| 2 | **Closed test not passed** (fewer than 12 testers continuously for 14 days) | Google | Invite 15-20 people, remind them not to leave the test, check the count in Play Console daily. |
| 3 | **Privacy forms don't match the app** (Data safety / App Privacy say less than the app really does) | Both | Use section 4, compare with `privacy.html`, declare photos, messages, location, health/fitness. |
| 4 | **Reviewer can't get in** (no demo account, email verification blocks them) | Both | Create a verified demo account with sample data; put it in App access / review notes. |
| 5 | **Default icon or broken screenshots** | Both | Real KinnFit icon (section 2) and real screenshots. |
| 6 | **UGC/safety questions** (meeting strangers, location sharing, chats) | Both | Point the reviewer to Report, Block, the safety notes before events, guidelines and the 24-hour response promise. |
| 7 | **Account deletion web link missing** in the form | Google | Give `https://kinnfit.com/privacy` (deletion section). |
| 8 | **Notifications button that does nothing** in the app | Apple | Today the app explains it isn't ready; better to ship native push before the iOS submission. |
| 9 | **Downloading "my data"** may not save a file inside the app (WebView limits) | Both (low) | Check on the first test build; if it fails, add the Share/Filesystem plugins. |
| 10 | **Content rating answered too low** | Both | Answer honestly: users interact, share location, user-generated photos. |

## 6. Notifications in the app (designed, not built)

Web push (VAPID) works on the website only. In the apps, notifications must go through **Firebase Cloud Messaging
(FCM)**, which is free and also delivers to iPhones through Apple's push service (APNs).

What has to happen:
1. Owner (Firebase console, free): add an **Android app** `com.kinnfit.app` and an **iOS app** `com.kinnfit.app` to the
   kinn-d90ff project; download `google-services.json` (to `android/app/`) and `GoogleService-Info.plist` (to
   `ios/App/App/`). Both are git-ignored. Upload an **APNs key** (.p8, from the Apple developer site) to Firebase >
   Cloud Messaging.
2. Developer: add `@capacitor/push-notifications`; in `src/native.js` ask permission, `register()`, receive the FCM token
   and send it to the Worker at a new `/fsub` endpoint (same Firebase sign-in check as `/sub`). On Android 13+ the app
   must declare `POST_NOTIFICATIONS`. A tap on a notification opens the right screen (the `go=` value the website
   already uses).
3. Worker (`worker/kinnfit-push`): store FCM tokens next to web subscriptions in the same KV record (`u:<uid>` gets a
   `fcm` list, max 5 devices like today); in `send()` and the reminder/new-people jobs, for each FCM token call the
   **FCM HTTP v1 API** (`POST https://fcm.googleapis.com/v1/projects/kinn-d90ff/messages:send`) with a short-lived OAuth
   token made from a Google **service-account key** stored as a Worker secret (`FCM_SA`, owner adds it with Cloudflare;
   never in the repo). Remove tokens FCM reports as unregistered. Same mutes, quiet hours and pause rules as web push.
4. Cost: FCM free; Worker stays on the free plan at today's volume (watch the 50 subrequests per request limit when one
   message fans out to many devices; batch if needed).
5. Size: about 2-4 days of work with tests; the Worker change needs the owner to deploy the Worker.

Already done in this change: the Worker now accepts calls from the iPhone app's address (`capacitor://kinnfit.com`), so
friends still get notified when an iPhone-app user messages them. **The owner must deploy the Worker for this to take
effect** (same way as before); until then, notifications to friends from iPhone-app users fail silently. Android
already works (its address is `https://kinnfit.com`).

## 7. Other things to know

- **Every website release also needs an app release** to reach app users: `npm run cap:sync`, raise `versionCode`,
  build, upload. The website can't update the app by itself (that would also break store rules).
- **Never change the app id, `server.hostname` (`kinnfit.com`) or the schemes** after launch: everyone would be signed
  out and lose unsent offline logs.
- **App Check**: if you turn it on later, the reCAPTCHA key must allow `kinnfit.com` (it already would); for stronger
  protection in the apps use Play Integrity (Android) and App Attest (iOS), both free.
- **Firebase email verification links** open the Firebase page in the phone's browser; after verifying, the person
  goes back to the app. On iPhone, check on the first TestFlight build that the verification email still sends (the
  app's address is `capacitor://kinnfit.com`; if Firebase refuses it, sign-up shows an error and needs a small fix).
- **Opening kinnfit.com links in the app** (App Links / Universal Links) needs `/.well-known/assetlinks.json` and
  `apple-app-site-association` on the website. Optional, later.

## 8. Order from today to live

| Week | What | Who |
|---|---|---|
| 0 (now) | Merge this pull request (no website change visible) | O |
| 0 | Play Console account (US$25) + identity verification; install Android Studio; build and try the APK | O (+C) |
| 0-1 | Icon, screenshots, listing text, Data safety and other forms, upload key, first AAB to closed test | O+C |
| 1-3 | Closed test: 12+ testers for 14 days in a row; fix anything they find | O+C |
| 3-4 | Apply for production; release on Google Play | O |
| 1-3 (in parallel) | Native push (section 6); deploy the Worker | C, then O deploys |
| 3-4 | Apple Developer Program (US$99/yr), Mac or Codemagic, TestFlight | O (+C) |
| 4-6 | App Store submission and review | O |

Rough total: **Google Play about 3-4 weeks, App Store about 4-6 weeks**, mostly waiting (test period, reviews).

## 9. Legal and tax - check with a lawyer / CA (not legal advice)

- Privacy policy and terms: they already cover India's **DPDP Act 2023** points (grievance officer, deletion, Board
  route). Ask a lawyer to confirm they cover the **apps** too (mention the Android and iOS apps, the stores as
  distributors, camera and location permissions, and FCM if push ships).
- Apple's and Google's developer agreements make **you personally** the seller/developer of record.
- **GST / income tax**: not relevant while the app is free with no in-app purchases. If you ever charge, store fees and
  GST rules apply (talk to a CA first). Any paid digital feature must use Google Play Billing / Apple In-App Purchase.
- Health data: KinnFit is not a medical device; keep wording away from medical claims ("diagnose", "treat").
