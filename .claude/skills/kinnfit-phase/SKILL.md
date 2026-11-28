---
name: kinnfit-phase
description: KinnFit product-development lifecycle router. Runs one or all of the 8 phases (Discover, Define, Design, Build, Verify, Secure, Release, Operate) for a KinnFit feature or release, with an exit gate between phases. Use when the user asks to plan, build, ship or improve anything in the KinnFit app, or asks "what phase are we in / what next".
---

# KinnFit phase router

KinnFit is live (v3.11.0 at kinnfit.com), so every change is an iteration. Run the phases in order and stop at a failed exit gate.

| # | Phase | Skill | Lead agents | Connectors | Exit gate |
|---|---|---|---|---|---|
| 1 | Discover | `kinnfit-discover` | growth-analyst, product-manager | Firebase (read), Gmail | Insight note with at most 3 bets and metrics |
| 2 | Define | `kinnfit-define` | product-manager, privacy-compliance | Claude Docs | PRD story with G/W/T criteria, data + safety impact filled in |
| 3 | Design | `kinnfit-design` | ux-designer | Figma | Every screen state designed; tokens from style.css |
| 4 | Build | `kinnfit-build` | firebase-engineer, then pwa-engineer | Firebase (read) | Gates green; rules-publish flag stated |
| 5 | Verify | `kinnfit-verify` | qa-engineer | Playwright / built-in browser | Smoke test passes on 360 px, light + dark, offline |
| 6 | Secure | `kinnfit-secure` | security-engineer, trust-safety-reviewer, privacy-compliance | — | `BLOCKERS: 0` from all three |
| 7 | Release | `kinnfit-release` | devops-engineer, cloudflare-engineer, tech-writer | Cloudflare | Version bumped, SETUP.txt + CHANGELOG updated, deploy steps handed to the user |
| 8 | Operate | `kinnfit-operate` | growth-analyst, trust-safety-reviewer, cloudflare-engineer | Firebase, Cloudflare observability, Sentry | Weekly health note; new bugs in bugs/BUGS.md |

## Helper skills (fullstack-dev-skills plugin, use inside a phase)
Installed as a plugin, so the full names are `fullstack-dev-skills:<skill>` (for example `fullstack-dev-skills:firebase-expert`). Plugin commands like `/fullstack-dev-skills:intake` (map the codebase) and `/fullstack-dev-skills:spec:create` are also available. Its `ticket:execute` turns on the plugin's ticket-guard hooks.
| Phase | Helper skills |
|---|---|
| Discover / Define | `feature-forge` (requirements workshop), `the-fool` (pre-mortem, challenge a bet), `spec-miner` (document existing app.js behaviour) |
| Build | `firebase-expert` (rules, Firestore, App Check), `javascript-pro` (vanilla ES modules, service worker), `debugging-wizard` |
| Verify | `playwright-expert`, `test-master` |
| Secure | `security-reviewer`, `secure-code-guardian` (CSP, input handling) |
| Operate | `monitoring-expert`, `sre-engineer` |
Their guidance is generic. Where it conflicts with KinnFit rules (no build step, no npm runtime deps, never deploy), KinnFit rules win.

## How to run
1. Work out the phase: what exists already (`docs/PRD.md`, `docs/UX.md`, open bugs, last entry in `src/SETUP.txt`)? Start at the first phase whose exit gate is not met. Tell the user in one line.
2. Run that phase's skill. After each phase, give a two-line status (done, next) and continue unless the user asked for one phase only.
3. A small bug fix can skip phases 1-3: start at Build with the `fix-bug` skill, then run Verify, Secure (security-engineer only) and Release.
4. Never skip Secure for anything that touches `firestore.rules`, `_headers`, auth, location, chats or personal data.
5. Phase 7 stops before anything goes live. Publishing rules and deploying the site are the user's actions.

Finish with: phase reached, gate results, blockers, the user's next action.
