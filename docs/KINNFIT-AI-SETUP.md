# KinnFit × Claude - agents, skills, connectors and plugins

_Created 28 Nov 2026 for KinnFit v3.11.0. This is the guide to everything set up in this workspace and copied to the Desktop folder **KinnFit Claude Kit**._

## 1. What this is
KinnFit is live, so every piece of work is an iteration that moves through 8 phases. Each phase is a **skill** (a workflow Claude follows). Each skill calls **agents** (specialist roles), and agents use **connectors** (MCP servers) to reach Firebase, Cloudflare, Figma, the browser and more. Guardrails stop Claude from deploying, publishing rules or deleting data: you always do those yourself.

```
Discover → Define → Design → Build → Verify → Secure → Release → Operate
   ↑                                                                 │
   └──────────────── feedback, reports, metrics ─────────────────────┘
```

Start any session with: **"/kinnfit-phase <what you want>"**, for example `/kinnfit-phase add a weekly step challenge for friends`.

## 2. Phase skills (`.claude/skills/`)
| Skill | Phase | What it does | Exit gate |
|---|---|---|---|
| `kinnfit-phase` | Router | Works out the current phase and runs the next ones in order | — |
| `kinnfit-discover` | 1 Discover | Reads Firestore feedback, reports and stats (plus support email if you allow) → at most 3 bets with metrics | You pick a bet |
| `kinnfit-define` | 2 Define | PRD stories with Given/When/Then and a KinnFit **impact block** (Firestore, rules, personal data, location, safety, quota, offline) | Testable, no open questions |
| `kinnfit-design` | 3 Design | Flows and all screen states using style.css tokens; frames in Figma | All 5 states designed |
| `kinnfit-build` | 4 Build | firebase-engineer (rules/data) first, then pwa-engineer (UI), cloudflare-engineer (CSP/push) | Gates green, rules-publish flag |
| `kinnfit-verify` | 5 Verify | Serves `src/` on localhost:5173 and tests in a real browser at 360 px, light/dark, offline | Every criterion checked |
| `kinnfit-secure` | 6 Secure | security + trust-safety + privacy reviews in parallel | `BLOCKERS: 0` |
| `kinnfit-release` | 7 Release | Bumps version everywhere, SETUP.txt notes, CHANGELOG; hands you the publish and deploy steps | Gates green, steps handed over |
| `kinnfit-operate` | 8 Operate | Weekly health: quota, moderation queue, push Worker errors, client errors | Health note written |

The workspace's general skills still work alongside these: `write-prd`, `design-architecture`, `implement-feature`, `write-tests`, `review-code`, `security-audit`, `fix-bug`, `bug-fix-loop`, `triage-bugs`, `release`, `run-evals`, `orchestrate-feature`.

### Fullstack Dev Skills plugin (installed 28 Nov 2026)
The full plugin `fullstack-dev-skills@fullstack-dev-skills` v0.5.2 from [jeffallan/claude-skills](https://github.com/jeffallan/claude-skills) (MIT) is installed at **user scope**, so it's available in every project. It was installed with the Claude Code CLI (`claude.cmd`, v2.1.332); its hooks need `uv` 0.13.10, installed with winget.
- **71 skills**, named `fullstack-dev-skills:<skill>`. Most useful for KinnFit: `firebase-expert`, `javascript-pro`, `playwright-expert`, `test-master`, `security-reviewer`, `secure-code-guardian`, `debugging-wizard`, `code-reviewer`, `feature-forge`, `the-fool`, `spec-miner`, `monitoring-expert`. `kinnfit-phase` maps them to phases.
- **13 commands**: `/fullstack-dev-skills:intake`, `common-ground`, `discovery:create|approve`, `spec:triage|create|review|status|current|diff|complete`, `ticket:execute|complete`.
- **8 agents**: architect, assumption-checker, code-reader, doc-writer, reviewer, security-prober, test-writer, verifier (plugin-prefixed, so no clash with yours).
- **Hooks (ticket-guard)**: run `runtime/guard.pyz` through uv before and after edits and commands, at stop, and after context compaction, but **only while a ticket is in progress** (`.git/ticket-guard/marker.json` exists). Otherwise they exit immediately. The installed copy was checked to be byte-identical to the reviewed one (commit bdbd3bb).
- **Careful with**: `spec:triage`, `spec:create` and `spec:complete` push branches, open PRs and write to Jira/Confluence. Your guardrails still ask before `git push` and block settings edits.
- **Manage**: `claude.cmd plugin list` · update with `claude.cmd plugin marketplace update fullstack-dev-skills` · remove with `claude.cmd plugin uninstall fullstack-dev-skills@fullstack-dev-skills`.
- The Desktop kit keeps a standalone copy of the 70 skills in `skills\` in case you ever uninstall the plugin.

### Apple Design skill (installed 28 Nov 2026)
`apple-design` from [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) (MIT, commit ab027f0), in `.claude/skills/apple-design/`. It reviews screens, Figma frames or code against Apple's Human Interface Guidelines (accessibility, typography, colour, layout, dark mode, Liquid Glass). `kinnfit-design` step 6 uses it for iOS-friendly PWA checks. `scripts/pull-hig.mjs` re-downloads the guideline references from developer.apple.com; it never runs automatically. Run it by hand with `node .claude/skills/apple-design/scripts/pull-hig.mjs` to refresh.

## 3. Agents (`.claude/agents/`)
**New, KinnFit-specific**
| Agent | Role | Can edit? | Connectors |
|---|---|---|---|
| `firebase-engineer` | Firestore data model, `firestore.rules`, Auth, App Check, quota | Yes (code); read-only in Firebase | Firebase |
| `pwa-engineer` | app.js, style.css, sw.js, MapLibre, offline, push UI | Yes | Playwright, Figma (via skill) |
| `cloudflare-engineer` | Pages deploy prep, `_headers` CSP, push Worker, domains | Yes (code); never deploys | Cloudflare |
| `trust-safety-reviewer` | 18+, location privacy, contact, reports, impersonation | No (read-only) | — |
| `privacy-compliance` | India DPDP Act 2023, consent, deletion/export, privacy.html/terms.html drafts | Policy drafts only | — |
| `growth-analyst` | Feedback themes, retention/activation metrics, next bets | No (read-only) | Firebase |

**Existing general roles**: `product-manager`, `ux-designer`, `architect`, `frontend-developer`, `backend-developer`, `qa-engineer`, `code-reviewer`, `security-engineer`, `devops-engineer`, `tech-writer`, `bug-fixer`.

## 4. Connectors
### A. Project connectors (`.mcp.json`, load automatically when you open this folder in Claude Code)
| Name | Used for | Needs |
|---|---|---|
| `firebase` | Read Firestore, Auth users, rules; emulators | Node.js + `npx firebase-tools login` |
| `playwright` | Scripted browser tests (Verify phase) | Node.js |
| `cloudflare-docs` | Up-to-date Cloudflare docs | Nothing |
| `cloudflare-observability` | Worker logs and errors for push.kinnfit.com | Cloudflare sign-in (browser prompt) |
| `cloudflare-builds` | Pages/Workers build and deploy status | Cloudflare sign-in |

Claude Code asks you to approve each one the first time.

> **Status 28 Nov 2026:** playwright, cloudflare-docs, cloudflare-observability and cloudflare-builds are connected and signed in (they can see the `kinnfit-push` Worker). The firebase server is **signed in** as the owner account and sees project `kinn-d90ff` (13 collections, live rules readable). On this PC the browser doesn't open by itself, so sign in with `npx.cmd firebase login --reauth --no-localhost` and paste the code back into your own window.
> **Note:** Cloudflare has marked the observability and builds servers as deprecated in favour of its single API server at `https://mcp.cloudflare.com/mcp`. They still work; switch when convenient (the Cloudflare plugin includes the new server).

### B. claude.ai connectors (Settings → Connectors)
| Connector | Status | Phase |
|---|---|---|
| Figma | ✅ connected | Design |
| Gmail | ✅ connected | Discover (support email, only with your OK) |
| Claude Docs | ✅ available | Define (shareable specs) |
| Sentry | ➕ add | Operate (client errors; also needs the Sentry SDK in the app plus a CSP entry) |
| Linear | ➕ optional | Backlog, if you outgrow `bugs/BUGS.md` |

### C. Plugins to install (Claude → Customize → Plugins, Anthropic Directory)
| Plugin | Why |
|---|---|
| **firebase** (Google) | Official Firebase MCP + guidance |
| **Cloudflare** (Cloudflare) | Wrangler, Workers, web-perf, Turnstile skills + Cloudflare MCP |
| **Product Management** (Anthropic) | Specs, roadmap, metrics review, research synthesis |
| **Design** (Anthropic) | Accessibility review, UX copy, design critique, handoff |
| **frontend-design** (Anthropic) | Higher-quality UI implementation |
| **code-review** (Anthropic) | Multi-agent PR review once the project is on GitHub |

If you install the firebase or Cloudflare plugin, remove the matching entry from `.mcp.json` so the same server isn't loaded twice.

## 5. One-time setup on your PC
Run the setup script in a terminal you can see. It installs only what is missing, and you answer winget's license prompts and Windows admin prompts yourself:
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools/setup-kinnfit.ps1
```
It does, in order:
1. `winget install` Node.js LTS, Microsoft OpenJDK 21 (Firestore emulator), Python 3.12 (preview server), Git (only for the Git Bash shell Claude Code uses on Windows; the project does **not** use git version control).

> **Setup status on this PC (28 Nov 2026):** Node 26.13.1, npm 11.20, OpenJDK 17.0.21, Python 3.12.10 and Git 2.56.1 installed. 793 dev packages installed, Playwright connector fetched. No git repository (owner's choice, 28 Nov 2026). Gates: lint ✅, typecheck ✅, test ✅ (13/13 rules tests). Guardrail evals 57/57.
> Note: firebase-tools 15 will need Java 21+. This PC has Java 17, which is fine for the current firebase-tools 14; when you upgrade, run `winget install --id Microsoft.OpenJDK.21 -e`.
2. `npm install`: dev tools only (firebase-tools, @firebase/rules-unit-testing, firebase). The app in `src/` still has no dependencies.
3. Pre-fetches the Playwright connector. It drives Microsoft Edge, so no extra browser download is needed.
5. `npx firebase login`, which opens your browser. Sign in with the KinnFit owner Google account.

Then restart Claude so the `.mcp.json` connectors load, and approve each one when asked.

> **Windows tip:** this PC blocks PowerShell scripts (execution policy), so in PowerShell type `npx.cmd` and `npm.cmd` instead of `npx` / `npm`, for example `npx.cmd firebase login` or `npx.cmd wrangler pages deploy src --project-name kinnfit`. The connectors, gates and setup script already handle this.

**Ask-before-deploy rules (you add these; Claude is blocked from editing settings).** Create `.claude/settings.local.json` with:
```json
{
  "permissions": {
    "ask": [
      "PowerShell(npx wrangler:*)", "Bash(npx wrangler:*)",
      "PowerShell(npx firebase deploy:*)", "Bash(npx firebase deploy:*)",
      "PowerShell(npx firebase-tools deploy:*)", "Bash(npx firebase-tools deploy:*)",
      "PowerShell(npx firebase firestore:delete:*)", "Bash(npx firebase firestore:delete:*)"
    ]
  }
}
```

### Quality gates after setup
| Gate | Command | Checks |
|---|---|---|
| lint | `tools/check-kinnfit.ps1` | Version, cache, CSP, admin email, rule red flags |
| typecheck | `npm run check` | JavaScript syntax of app.js, sw.js, fb.js |
| test | `npm run test:rules` | 13 Firestore rules tests in `tests/rules/core.test.js` (privacy, 18+, impersonation, codes, reports), run offline on the emulator |

## 6. Other files created or changed
| File | What |
|---|---|
| `src/` | KinnFit v3.11.0 source, imported from the zip |
| `tools/check-kinnfit.ps1` | Quality gate: one version everywhere, sw.js SHELL files exist, admin email matches in rules and config, CSP allows the push origin, security headers, no `if true` rules, 18+ rule present, no `debugger`; warns when App Check is off |
| `project.config.json` | Name, stack and the `lint` gate filled in |
| `firebase.json`, `.firebaserc` | Point Firebase CLI and emulators at `src/firestore.rules`, project `kinn-d90ff` |
| `.claude/launch.json` | Local preview server for the browser pane |
| `docs/ARCHITECTURE.md` | Real architecture and data model of KinnFit |
| `CLAUDE.md` | Stack section and KinnFit phase rules |

## 7. Safety rules built in
- Claude never deploys, publishes Firestore rules, deletes Firestore data or disables accounts. It writes the exact steps and you run them.
- Firebase access through Claude is read-only by instruction; reads are kept small to protect the free-plan quota.
- Personal data (names, emails, messages) is never copied into files; only counts and anonymised quotes.
- Location stays coarse (cells or neighbourhoods). Any rules, auth, location or chat change must pass the Secure phase.

## 8. Using the Desktop kit
The folder `Desktop\KinnFit Claude Kit` holds copies: `agents\`, `skills\`, `connectors\` (.mcp.json, firebase.json, .firebaserc, launch.json), `tools\check-kinnfit.ps1` and this guide.
- **This workspace** already uses the live files in `.claude\`. The kit is a portable backup, not what Claude reads.
- **To use them in another project folder**: copy `agents\` to `<project>\.claude\agents\`, `skills\` to `<project>\.claude\skills\`, and `connectors\*` to the project root (launch.json goes in `.claude\`).
- **To make them available in every project**: copy `agents\` to `%USERPROFILE%\.claude\agents\` and `skills\` to `%USERPROFILE%\.claude\skills\`.
- **For claude.ai (web/desktop chat)**: zip a skill folder (for example `skills\kinnfit-release`) and upload it under Customize → Skills.
- If you change a file in `.claude\`, re-copy it to the kit.

## 9. Known gaps / next steps
- App Check key is empty. Enabling it is the top security recommendation.

## 10. GitHub and deploys (set up 28 Nov 2026)
- **Repo:** private [pranilsk/kinnfit](https://github.com/pranilsk/kinnfit), branch `main`. The GitHub CLI (`gh`) is signed in on this PC as `pranilsk`; commits use the GitHub no-reply address.
- **checks workflow** (`.github/workflows/checks.yml`): on every pull request and push to `main`, on a Windows runner: release-consistency gate, JS syntax, 16 Firestore rules tests (emulator), 57 guardrail evals.
- **deploy workflow** (`.github/workflows/deploy.yml`): runs only when the owner clicks **Actions > deploy > Run workflow** on `main` and types `deploy`. Order: checks, then publish `src/firestore.rules` to `kinn-d90ff`, then `wrangler pages deploy src` to project `kinnfit`, then confirm kinnfit.com serves the new `sw.js` version.
- **Secrets** (GitHub > Settings > Secrets > Actions, owner-managed): `CLOUDFLARE_API_TOKEN` (Pages: Edit), `CLOUDFLARE_ACCOUNT_ID`. Google needs no key: the deploy signs in keyless (Workload Identity Federation, pool `github`, provider `kinnfit-repo`, only `pranilsk/kinnfit` on `main`) as service account `github-deploy` (Firebase Rules Admin, Service Usage Consumer, Service Usage Viewer). The old `FIREBASE_SERVICE_ACCOUNT` secret is no longer used and can be deleted.
- **Release flow:** branch, then PR, then checks pass, then the owner merges, then the owner runs deploy. Rollback = revert PR and run deploy again. `kinnfit-release` follows this.
- `releases/` folder snapshots are retired (ignored by git). Plugin commands `spec:*` and `ticket:*` work now that there is a git repo.
