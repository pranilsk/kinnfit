# KinnFit UI/UX review (v4.2.3, 5 Dec 2026)

**Method:** the `ui-ux-pro-max` skill (its KinnFit profile, its priority table, the canonical pre-delivery checklist and its UX guideline search) applied to the live site https://kinnfit.com.

**Test setup:**
- Dummy account on a 375 x 812 phone screen, light and dark mode.
- On every main tab, in both themes, scripts measured:
  - text contrast against the real background;
  - tap-target sizes and text sizes;
  - buttons with no name, and buttons that use glyphs as icons;
  - input font sizes.
- `src/style.css` and `src/index.html` were checked for tokens, z-index layers, motion, safe areas and the zoom setting.

This report goes with the functional live test in [2026-12-05-live-test-v4.2.3.md](2026-12-05-live-test-v4.2.3.md), which lists the bugs, gaps and per-screen layout issues.

## Scorecard (skill priority order)

| # | Category (skill priority) | Result | Summary |
|---|---|---|---|
| 1 | Accessibility | **Partly fails** | Contrast passes everywhere in both themes. **Pinch zoom is turned off.** About 30 labels are under 12 px. |
| 2 | Touch and interaction | **Fails** | About 15 controls are under 44 px (34 to 40 px). Some neighbouring buttons have uneven heights. |
| 3 | Performance | Pass | The v4.2.3 in-place updates stopped the flicker. Photos stay put. |
| 4 | Style consistency | **Partly fails** | Two card styles on Track. Some actions use text glyphs (×, ✎) instead of the SVG icon set. Repeated titles. |
| 5 | Layout and responsive | **Partly fails** | Over-tall sheets and pages, some overflow (Trends chips, area chip, email), and a narrow chat header. |
| 6 | Typography and colour | **Partly fails** | 43 font sizes, many under 12 px. 52 raw hex colours outside the theme tokens. 22 different corner radii. |
| 7 | Animation | Pass with notes | Reduced motion is respected (17 rules). Durations range from 0.05 to 1.2 s with no shared tokens. |
| 8 | Forms and feedback | **Partly fails** | Placeholders look like filled-in values. Labels are repeated. The publish freeze leaves no feedback. |
| 9 | Navigation | **Fails** | The Track switch acts two ways. The Review step count is wrong. Layer order hides posts. Club chats are missing from Chats. |
| 10 | Charts and data | Pass with notes | Trends and the calendar read well, but take a lot of space (339 and 380 px). |

## 1. Accessibility (CRITICAL)

**Passes (measured):**
- **Contrast:** every visible text element on Kin, Club, Track, Chats and Profile was measured in light and dark. None falls under WCAG AA (4.5:1 normal text, 3:1 large text). The lowest is 4.71:1 (the avatar initial on the gold ring). Dark mode needed no separate fixes.
- **Labels and inputs:** every button has an accessible name. All inputs are 16 px, so iPhones won't auto-zoom.
- **Platform rules:** `:focus-visible` styles exist (37 rules), `prefers-reduced-motion` is handled (17 rules), and safe areas are used (`viewport-fit=cover`, 50 `safe-area-inset` uses).

**Fails:**
- **Pinch zoom is off.** `index.html` has `maximum-scale=1, user-scalable=no`, and app.js cancels iPhone pinch.
  - **Owner decision:** this was a choice (ADR 0003, v4.2.0), and a unit test locks it in.
  - **Conflict:** it breaks the skill's KinnFit hard rule ("Pinch-zoom stays enabled") and WCAG 1.4.4 Resize Text.
  - **Why it matters now:** combined with the 11 px labels, people with low vision have no way to read them. That is an App Store review risk and an accessibility risk.
  - **Recommendation:** turn zoom back on, or at least raise every label to 12 px or more before store submission. This needs your decision, and ADR 0003 would need updating.
- **Text under 12 px:** style.css has 50 rules under 12 px:
  - 35 rules at 11.5 px;
  - 10 rules at 11 px;
  - 1 rule at 10.5 px, 1 at 0.6875 rem (11 px) and 3 at 10 px.

  The skill recommends 16 px body text and 12 px as the floor for labels.
- **Glyph close buttons:** "Not now" on the install banner and five other close buttons use the × character instead of the SVG close icon. They have labels, so screen readers are fine, but the size and stroke don't match the icon set. The ✎ edit badge on Profile is the same.

## 2. Touch and interaction (CRITICAL)

The skill guideline is 44 pt on iOS and 48 dp on Android, with an 8 px gap between targets. Controls measured under that:

| Size | Controls |
|---|---|
| 34 px | Kin My crew/Discover switch; Track Today/Food/Gym/Progress switch |
| 38 px | Club filter chips; Log food / Log activity |
| 40 px | Header bell and avatar; post ⋯; See who; Inbox settings and ⋯; Food day buttons; Settings icon; Close settings; Back in Settings pages |
| 22 px | Story "+" badge (inside a larger avatar button, but the visible target is tiny) |

**Root cause:** v4.2.0 made everything about 10% smaller ("One size smaller everywhere", CHANGELOG). The 44 px buttons became 40 px and the 38 px chips became 34 px.

**Fix:** one CSS pass that sets `min-height:44px` on `.k-seg` buttons, chips, icon buttons and header buttons. For the story badge and small icons, keep the look but widen the tap area with `::after` (the pattern already used for `.seenline` and `.splus` in v3.13.0).

**Uneven neighbours:** reactions (48 px) next to See who (40 px); the Food date (48 px) between day buttons (40 px). Give each row's buttons one height.

**Missing feedback:** Publish event stays on "Publishing…" for ever (the blocker bug in the live test). Every loading state needs an end, both on success and on error.

## 4. Style consistency (HIGH)

- **Two generations of cards:** the Water/Sleep card on Track uses the old style (different type sizes and button shapes) next to the v2 cards. Move it to the v2 card style and drop the duplicate Water tile.
- **Repeated titles:** club name, friend name, "Clubs" and "Who can join?" each appear twice on one screen. Keep one; in v2 the top bar title can fade in on scroll.
- **Icons:** the Inbox's Notification settings icon reads as brightness (a sun). Use the gear or sliders icon from the `ICON` set.
- **Selected state:** Run is preselected with a heavy double ring that looks like a keyboard focus ring. Selected and focus need different looks: a fill or tick for selected, and the ring only for `:focus-visible`.

## 5. Layout and responsive (HIGH)

**Too tall:**
- **Log sheet:** 945 px on an 812 px screen, so Cancel is off-screen. Cap the sheet at about 90% of the screen height and scroll inside it, or make the Sleep row a fifth tile in a 3-column grid.
- **Progress:** 2,579 px, 10 cards. The skill's progressive-disclosure guidance applies:
  - collapse the Streak and Level explanations into a "How it works" link;
  - show 4 weeks of the Activity calendar with a "See all" link;
  - move the Monthly report to a row.
- **Create club step 1:** about 110 px kind tiles, 9 in 5 rows. A 3-column grid of 72 px tiles fits them all on one screen.
- **Club page:** the hero card is mostly empty. Put the description inside it.

**Overflow:**
- the Trends range chips ("1 year" is cut);
- the area chip ("Jayanagar, Benga…");
- the account email in Settings.

For chips, the skill's "compact label overflow" rule says: keep the label on one line, let it shrink, and give a way to see the full value. For the range chips, a 4-way segment fits.

**Narrow header:** the club chat top bar is 163 px wide and centred (`.k4-chatpage .k-page-head`). It should be full width.

**Spacing rhythm:** the skill asks for a 4/8 px rhythm. The Kin posts sit 52 px apart with no divider (16 + 20 + 16). Use 24 px plus a 1 px `--line` divider, or put each post on a card.

## 6. Typography and colour (MEDIUM)

- **43 font sizes** across the CSS. Reduce them to a scale of about 7: 12 / 14 / 16 / 18 / 22 / 28 / 34. Map the 11 to 11.7 px labels to 12 px.
- **52 raw hex colours** outside the theme tokens. Dark mode currently passes, but every raw hex is a place a future theme change can break. Move them to `--` tokens.
- **22 different corner radii** (2 to 32 px, plus 999 px). Set a radius scale (8 / 12 / 16 / 24 / pill) for a calmer look.
- **Brand fit:** the skill's product search for a fitness social app recommends "Vibrant and block-based, dark mode, energetic orange". KinnFit's indigo accent with lime, peach and orange highlights already fits that, so no palette change is needed.

## 7. Animation (MEDIUM)

- Reduced motion is respected.
- Durations vary: 0.05, 0.15, 0.2, 0.25, 0.3, 0.32, 0.4, 1, 1.1 and 1.2 s.
- Set 3 tokens: `--t-fast:150ms` (taps), `--t-med:250ms` (sheets and pages) and `--t-slow:400ms` (celebrations). Loading shimmer can stay longer.

## 8. Forms and feedback (MEDIUM)

- **Placeholders:** "Cubbon Park Runners" and "Easy 5k every Sunday…" look like filled-in values. Start them with "e.g." and use lighter placeholder text.
- **Examples should match the person's area:** Cubbon Park was suggested when the area was Jayanagar.
- **Validation and focus are good:** errors appear next to the field and focus moves there. Keep this pattern.
- **Toasts:** "Your club is live" covers the Members row mid-screen. Show toasts above the tab bar.

## 9. Navigation (HIGH)

- **Track switch:** Today and Progress switch in place, while Food and Gym open full-screen pages with Close. One control should behave one way: show all four in place, or make Food and Gym rows under Today.
- **Layer order:** there are 25 different z-index values, up to 99999. Posts open hidden behind profiles because `#layer` and the page stack are both at 70. The skill's z-index guidance is to define one scale and use only those values:
  - page 10
  - sheet 20
  - layer over a page 30
  - toast 40
  - modal 50
- **Step counts:** Review says "Step 3 of 3" but is the fourth screen, and it has both Back and Close. Use "Review" with no count and keep only Back.
- **Area settings:** Discover's "home area" and Club's "search area" are two separate settings. Merge them, or name them differently.
- **Chats:** Groups appears in both the switch and the chips, and club chats are missing. Use one chip row (All / Friends / Groups / Clubs) and drop the switch.

## Skill search notes

**Searches that matched (results above are used as given):**
- `touch target size spacing`
- `minimum text size readability`
- `modal stacking z-index`
- `placeholder as label` (the compact label overflow result was used for the chips)
- `progressive disclosure long page`
- `fitness social tracker mobile` (product domain)

**Searches that came back off-topic**, so general guidance was used instead:
- `bottom sheet modal height`
- `segmented control navigation consistency`
- `duplicate heading redundancy`

## Pre-delivery checklist (skill), current state

**Passing:**
- [x] Tested on 375 px
- [x] Dark mode contrast checked separately, and it passes
- [x] Primary and secondary text at least 4.5:1 in both themes
- [x] Safe areas used for the tab bar and headers; content clears the tab bar
- [x] Icon controls have accessible names
- [x] Form fields have labels; errors appear next to the field
- [x] Reduced motion supported

**Failing:**
- [ ] Touch targets at least 44 px (about 15 fail)
- [ ] No glyph icons for actions (× and ✎)
- [ ] Semantic tokens only (52 raw hex colours)
- [ ] Shared motion timing tokens
- [ ] 4/8 spacing rhythm and one radius scale
- [ ] Zoom and large text: pinch zoom is disabled (owner decision, ADR 0003)
- [ ] Disabled and loading states always end (publish freeze)

**Not tested:**
- [ ] Landscape and tablet sizes
- [ ] Phone "largest text" setting

## Suggested order of work

1. **v4.2.4 bug fixes:** publish freeze, post hidden behind the profile, chat header width, club chats in Chats.
2. **One CSS pass:** 44 px targets, a 12 px text floor, the Log sheet height cap, the chip overflow fixes and the Kin post spacing. This is low risk and touches mostly style.css.
3. **Decide on pinch zoom** (ADR 0003) before the store submission.
4. **Tidy-up:** one z-index scale, type and radius scales, motion tokens, and moving the raw hex colours to tokens.
5. **Flow fixes:** the Track switch, Progress made shorter, club edit and club event defaults, merged area settings.
