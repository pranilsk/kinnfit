---
name: kinnfit-release
description: Phase 7 of KinnFit development - on a release branch, bump the version everywhere (app.js, sw.js, index.html cache-busters, project.config.json), write SETUP.txt notes and CHANGELOG, pass the gates, open a pull request on GitHub (pranilsk/kinnfit) and hand the owner the merge and "Run deploy workflow" steps. Stops before anything goes live. Use when the user wants to ship a KinnFit version.
---

# Phase 7 - Release

Code lives in the private GitHub repo **pranilsk/kinnfit** (default branch `main`). Production deploys happen only through the GitHub Actions **deploy** workflow, which the **owner** starts by hand. Claude never runs it, never pushes to `main` directly for a release, and never runs `wrangler pages deploy` or `firebase deploy` itself.

Pre-checks: Verify and Secure exit gates met. If not, stop and say which.

**QA gate (required for every release):** run the `qa-team` skill on the exact code being released: `full` for a minor or major
version, `changes` for a patch. Fix what it proves, then run it again, at most 2 rounds. Do not hand off the release while:
- a robot run ended with exit 2 (not everything ran), or
- a high bug is open, or a medium bug is open that the owner has not accepted by name for this release.
Put the result in the pull request: run folder name, counts, bugs fixed, bugs accepted, and what was not covered.

1. **Branch:** `git switch -c release/vX.Y.Z` from an up-to-date `main` (`git pull`).
2. **Pick the version** (semver): patch = fixes, minor = features, major = breaking (for example friend codes reset). Confirm with the user.
3. **Bump everywhere**, then let the gate prove it:
   - `src/app.js` `const VERSION = 'X.Y.Z'`
   - `src/sw.js` `const VERSION = 'kinnfit-vX.Y.Z'` and every `?v=` in `SHELL`
   - `src/index.html` every `?v=X.Y.Z`
   - `project.config.json` `version`
   - `package.json` `version` and `package-lock.json` (both `version` fields): a unit test pins them to the app version
   - `src/config.js` `legalUpdated` only if privacy.html or terms.html changed
   - `src/firestore.rules` header comment, if the rules changed
   - then run `node tools/csp-hash.mjs` (the import map changed, so its CSP hash in `src/_headers` must too; the gate fails otherwise)
4. **Notes:** add a `CHANGELOG.md` entry, and an `UPDATING TO vX.Y.Z` block in `src/SETUP.txt` saying "Rules publish: yes/no" (the deploy workflow publishes rules automatically now).
5. `powershell -File loops/run-gates.ps1` must exit 0.
6. **Commit and push the branch**, then open a pull request: `gh pr create --base main --title "Release vX.Y.Z" --body "<what changed, rules publish yes/no, gate result>"`. End commit messages and the PR body with the attribution lines from the system reminder.
7. Wait for the **checks** workflow on the PR to pass (`gh pr checks`). If it fails, fix on the branch.
8. **Hand off to the owner** (never do these yourself):
   1. Review and **merge** the pull request on GitHub.
   2. GitHub > **Actions** > **deploy** > **Run workflow** (branch `main`), type `deploy`, then **Run**. It re-runs the checks, publishes `src/firestore.rules` to kinn-d90ff, deploys `src/` to Cloudflare Pages project `kinnfit`, then confirms kinnfit.com serves the new version.
   3. Open https://kinnfit.com, close and reopen the app, and check the version in Settings.
9. After the owner reports the deploy finished: verify live yourself (sw.js version, live rules through the Firebase connector), tag the release (`git tag vX.Y.Z && git push origin vX.Y.Z`), and update the status doc.

**Rollback:** revert the release on a branch (`git revert <merge commit>`), open a PR, the owner merges it and runs **deploy** again. That republishes the previous rules and site together.

Finish with: version, gate result, rules publish yes/no, PR link, and the owner's steps.
