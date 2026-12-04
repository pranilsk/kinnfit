# 04 · Implementation order

Ship in small PRs, one step each, gates green every time (`powershell -File loops/run-gates.ps1`). Bump the app version once per release, not per PR. After each step: test at 375 and 320 px, light and dark, offline, iPhone Safari standalone and Android Chrome.

## Phase A — Foundations (no visible feature change)
1. **Tokens.** Add the `--kf-*` block from 01-foundations §1. Alias old vars to new ones (`--bg:var(--kf-bg)` …) so the app instantly takes the new palette. Update `theme-color` metas. Make the theme switch honour `data-theme="light"|"dark"` and system.
   *Done when:* every screen renders with the Ocean palette in both themes; no layout changes yet.
2. **Fonts + type scale.** Swap Manrope for Bricolage Grotesque + Figtree in `index.html`; add `.t-*` utility classes; set body to Figtree 17/22, titles to Bricolage. `tabular-nums` on numbers.
3. **Background glow, radius, spacing.** Cards radius 24 / no shadow, inputs 16, pills 999, sheets 32; 20 px gutters.
4. **Assets.** Copy `docs/ui-spec/assets/web/3d/*.webp` → `src/assets/3d/`, `web/kinni/*.webp` → `src/assets/kinni/`; add `i3d()` and `kinni()` helpers; add the above-the-fold ones to `sw.js` SHELL; check `_headers` CSP (`img-src 'self'` already covers them).
5. **Hard-coded colors cleanup.** Replace the `:root[data-theme="dark"] .x{background:#…}` overrides in `style.css` with tokens (birthday, wins, cbkcard, chips, menus…).

## Phase B — Component library
6. Build the 35 components (02-components) as template functions + CSS, in this order (most reused first): Button, Pill, Icon button, Chip, Card/List row, Section header, Nav bar, Tab bar, Field, Search field, Toggle, Segmented, Avatar, Tag, Badge, Stat tile, Sheet recipe + Grabber, Menu, Toast, Skeleton, Empty/Error recipes, Week day, Streak day, Calendar date, Person row, Chat row, Log item, Message, System note, Composer, Reaction pill, Win card, Story bubble, Nudge chip, Tip card, Kinni.
   Optional but useful: a hidden `?ds=1` route that renders every component in both themes for visual QA.
7. **Motion (final, 01-foundations §9):** tap = Soft squish (`.kf-press`), app = Soft spring (sheet slide, 45 ms stagger, View Transitions), Kinni breathe/hop, win burst. All via the `--kf-ease-*`/`--kf-dur-*` tokens and `prefers-reduced-motion`.

## Phase C — Reskin existing screens (RESKIN items in 03, by traffic)
8. **Shell:** Tab bar (floating, page colors, center +), tab root header (eyebrow + Large Title + bell + avatar), Plus sheet (12).
9. **Track:** 65/65b Today + cards (81a, 92a, 92b, 92c), 22 Food + 13/14/45/89a/89c/89d, 23 Gym + 15/88a–e, 16/16b weight, 66 water & sleep, 98a activity, 24 Progress + 97b/67/80e, 68/68b/69/70.
10. **Kin:** 57 + states 48/47/42, 80b, 86a (and remove individual nearby list), 59, 82a–c, 60, 61/33/96a stories, 96b–d friend sheet, 80c/80d birthdays.
11. **Track me:** 17a/17/55/56/17b/17c/49/98b, 18/18b/18c, 83a/83b, 91b.
12. **Wins:** 19, 20, 99a, 21, 72/72b, 50, 52.
13. **Chats:** 31/31b/43, 95d, 32/32b/95a–c, 95e, 77, 78, 85a–c.
14. **Inbox:** 25, 25b, 44, 26 (fix "NaN undefined").
15. **Profile & settings:** 34/71/71b, 91a, 87a, 63/63b, 35 (as pushed screen), 84a–g, 36, 35b.
16. **Auth & onboarding:** 01, 02/02b, 73/73b/80a (18+), 03/03b/53/54, 08/08b, 09, 10/10a, 74/74b, then the EXTEND plan steps 04–07 and 11.
17. **Events (huddles):** 58 Crew segment, 27/28/28b/64/99b (list/map of existing huddles), 30, 90a/90b, 93a–c, 94a–g, 39/90c, 40 for event join requests (`asks`).
18. **Owner:** 79.

## Phase D — EXTEND items (small logic)
19. Offline banner + "Not synced" tags (46). Hold-to-finish + Wake Lock on runs. Story delete (96a). Remove-participant (94b). Message delete/report (95a–c). Interval presets (69). Streak/day states. Onboarding plan steps (04–07) + First win (11). Grouped Inbox (25/25b). Download data copy (84f).

## Phase E — NEW, design-only features (ask the owner before building — Ankit's OK is required for each; each needs data model + `firestore.rules` → "Rules publish needed: yes")
- Persistent **clubs** with members, approval and owner dashboard: 27 grouping, 29, 37, 38/75/76, 40.
- Event **waitlist** (30b) and pace groups (30, 39).
- **Levels/XP** (51), streak **freeze** (50b).
- **Discover** public city feed (62).
- Event **check-in** (41).
- Weekly recap email (54 copy), monthly PDF report (67) if not present.
- Hindi locale (57h).

## Definition of done (whole redesign)
- Every RESKIN screen in 03 matches its Figma frame in both themes at 375 and 320 px.
- No hex colors in `app.js` markup; no `Manrope` anywhere; no emoji used as UI icons.
- All copy in 03 shipped verbatim (except the documented conflict fixes in README).
- Product decisions in README hold (18+, city-only for strangers, area totals, no 30c, etc.).
- Gates green, `code-reviewer` + `security-engineer` + `trust-safety-reviewer` no blockers, CHANGELOG updated, version bumped everywhere.
