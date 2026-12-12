---
name: kinnfit-verify
description: Phase 5 of KinnFit development - run the gates, serve src/ locally and smoke-test the changed flows in a real browser (built-in browser pane or Playwright connector) at 360 px, light and dark, offline, then file bugs. Use after Build, or when asked to test or check KinnFit.
---

# Phase 5 - Verify

1. `powershell -File loops/run-gates.ps1`. Report the real output.
2. Serve the app locally (no Node needed):
   ```powershell
   cd src; python -m http.server 5173
   ```
   If Python is missing, use `npx serve src -l 5173` (needs Node). Add a `.claude/launch.json` entry named `kinnfit` on port 5173 so the browser pane can start it with `preview_start`.
   Note: `localhost` must be in Firebase Auth > Authorized domains for sign-in to work locally (it is there by default).
3. Use the `qa-engineer` agent with the story's acceptance criteria. Drive the browser (built-in browser, or the Playwright connector for scripted runs):
   - Resize to 360x800 (mobile preset). Check light and dark (colorScheme).
   - Walk each criterion; screenshot each state (empty, loading, error, success).
   - Offline: load once, then go offline and reload. The shell must load from the sw.js cache.
   - Console: no errors; network: no requests blocked by the CSP.
   - Sign in only with a test account the user created for testing. Never use the owner account.
   - **Visual check before every release (added v5.0.3, after a story ring shipped cropped):** use the load preview
     (`kinnfit-load`, port 5180), which seeds your own story and an unseen friend story so every ring state shows.
     At 390x844, open Kin (Crew and Discover), Club (Communities and Crew), Track, Chats and the profile. On each,
     paste `findClipped` from `tools/check-clipping.js` into the page and run it: it must return `[]`
     (nothing cut by its container). Then screenshot the top of each tab and look for overlaps.
4. File each failure in `bugs/BUGS.md` with steps, expected and actual results, and a screenshot path.
5. Record which criteria were checked in `tests/TRACEABILITY.md`.

Exit gate: gates green, every criterion checked in the browser, no open critical or high bugs for the story.
