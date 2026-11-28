---
name: kinnfit-release
description: Phase 7 of KinnFit development - bump the version everywhere (app.js, sw.js, index.html cache-busters, project.config.json), write the SETUP.txt upgrade notes and CHANGELOG, pass the gates, then hand the user the exact rules-publish and Cloudflare deploy steps. Stops before anything goes live. Use when the user wants to ship a KinnFit version.
---

# Phase 7 - Release

Pre-checks: Verify and Secure exit gates met. If not, stop and say which.

1. **Pick the version** (semver): patch = fixes, minor = features, major = breaking (for example friend codes reset). Confirm with the user.
2. **Bump everywhere**, then let the gate prove it:
   - `src/app.js` `const VERSION = 'X.Y.Z'`
   - `src/sw.js` `const VERSION = 'kinnfit-vX.Y.Z'` and every `?v=` in `SHELL`
   - `src/index.html` every `?v=X.Y.Z`
   - `project.config.json` `version`
   - `src/config.js` `legalUpdated` only if privacy.html or terms.html changed
3. **Notes**: append an `UPDATING TO vX.Y.Z` block to `src/SETUP.txt` in its plain style (numbered console steps, "No rules change" when true). Add a `CHANGELOG.md` entry (tech-writer).
4. `powershell -File loops/run-gates.ps1` must exit 0.
5. **Hand off to the user** (never run these yourself):
   1. If rules changed: Firebase console > Firestore Database > Rules > paste `src/firestore.rules` > Publish. (Or `npx firebase-tools deploy --only firestore:rules --project kinn-d90ff`.)
   2. Within minutes: Cloudflare > Workers & Pages > kinnfit > Create deployment > upload the `src` folder. (Or `npx wrangler pages deploy src --project-name kinnfit`.)
   3. Open https://kinnfit.com, close and reopen the app, and check the new version under Settings.
6. Snapshot (the project has no git, so this is the only version history): before step 5, copy the whole `src/` folder to `releases/vX.Y.Z/` (the version being released). Never edit or delete files in `releases/`.
7. Rollback plan: re-upload the previous `releases/vPREV/` folder to Cloudflare; if rules changed, re-publish `releases/vPREV/firestore.rules`.

Finish with: version, gate result, rules publish yes/no, the user's three steps.
