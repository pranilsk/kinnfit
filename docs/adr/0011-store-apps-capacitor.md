# 0011 - Store apps: Capacitor shells for Android and iOS

- Status: accepted (owner decision, 25 Dec 2026: "wrap the existing app now; a native rebuild may come later")
- Supersedes: the Trusted Web Activity (Bubblewrap) idea in docs/STORE-READINESS.md, B1/B4.

## Context

KinnFit is a no-build vanilla JS PWA. The owner wants it in Google Play and the Apple App Store as a real app, not a
website. A full native rewrite is months of work. Apple rejects plain website wrappers (guideline 4.2), and web push and
service workers do not work inside an iOS app. A TWA would only cover Android and still loads the live website.

## Decision

1. Use **Capacitor 9** (`@capacitor/core`, `cli`, `android`, `ios`, plus only `@capacitor/app` for closing on Android Back
   and `@capacitor/browser` for opening other sites). The app **bundles its own copy of `src/`** (no `server.url`), so it
   opens offline and does not depend on kinnfit.com being up.
2. **App ID `com.kinnfit.app`** for both stores (Android `applicationId`, iOS bundle id). Nothing in the repo claimed
   another id before this change.
3. **Keep the app ID and the Android upload key forever.** A later native rebuild (Kotlin/Swift, Flutter, React Native)
   must ship as an **update** to the same store listing: same `com.kinnfit.app`, same Play App Signing key, a higher
   `versionCode` / build number. Changing the id creates a new app with no users, reviews or ratings. Losing the upload
   key means asking Google for a reset (days); with Play App Signing Google keeps the real signing key.
4. **Origin: `https://kinnfit.com` on Android, `capacitor://kinnfit.com` on iOS** (`server.hostname = kinnfit.com`).
   Firebase Auth (authorised domains, email verification continue URL), the API key referrer rules and a future App Check
   reCAPTCHA key already trust kinnfit.com. **Never change `hostname` or the schemes after the first release**: the
   WebView keeps sign-in and local data per origin, so a change signs everyone out and loses unsent offline data.
5. The app files come from `native-web/`, a copy of `src/` made by `tools/cap-web.mjs` without `SETUP.txt`,
   `firestore.rules`, `_headers` and other web-only files (same idea as the deploy workflow). It is not a build step.
6. `src/native.js` (classic script, loaded after `config.js`) is the only bridge. On the website it sets
   `KNative.on = false` and does nothing. In the app it: opens other sites (and KinnFit pages meant for a new tab) in the
   in-app browser sheet, gives shared links the live site address (`config.siteUrl`), and closes the Android app on the
   second Back press. `app.js` skips the service worker, web push and "add to home screen" prompts when `KNative.on`.
7. Camera, photo picker and foreground GPS use the existing web APIs; Capacitor's WebView asks for the Android runtime
   permissions declared in the manifest and iOS uses the Info.plist texts. No camera/geolocation plugins.
8. Native push (FCM for Android and iOS) is **designed, not built** (docs/STORE-LAUNCH.md, "Notifications"). Until then
   the app says notifications aren't ready in the app.

## Consequences

- One codebase still serves the website and both apps. Every website release also needs a new app build to reach app
  users (`npm run cap:sync`, bump `versionCode`, upload). The live site cannot hot-update the app.
- Building needs Android Studio (JDK 21, Android SDK 37) for Android and a Mac with Xcode (or a cloud Mac) for iOS.
- Guideline 4.2 risk remains on iOS until the app adds clearly native value (native push first).
