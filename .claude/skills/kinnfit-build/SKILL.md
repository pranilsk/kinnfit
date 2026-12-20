---
name: kinnfit-build
description: Phase 4 of KinnFit development - implement stories in src/ with the firebase-engineer (data model and firestore.rules) first, then the pwa-engineer (app.js, style.css, sw.js), running the gates after each task. Use for "build/add/implement" on a defined KinnFit story.
---

# Phase 4 - Build

1. Read `project.config.json`, the story and its impact block, `docs/UX.md`, and the rules in `docs/QA-PLAYBOOK.md` (bugs we already made once). Pass the rules that apply to each agent.
2. Split into tasks, data first:
   - **Data/rules task** (if "Rules publish needed: yes") → `firebase-engineer`. Output: ARCHITECTURE.md data-model entry, rules change, `tests/rules/<collection>.md` cases.
   - **Client task** → `pwa-engineer`. Output: app.js/style.css changes, sw.js SHELL update if new files.
   - **Edge task** (new origin, push change) → `cloudflare-engineer` for `_headers` / Worker.
3. Tasks that touch different files may run as parallel subagents; app.js tasks run one at a time (one big file).
4. After each task: `powershell -File loops/run-gates.ps1`. On a failure, hand it to `bug-fixer`.
5. Record any architecture choice in `docs/adr/NNNN-title.md` (for example a new collection or a new third-party origin).

Exit gate: gates green, every story criterion implemented, and the summary states "Rules publish needed: yes/no" and "New origins: none/list".
