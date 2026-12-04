# 02 · Components (35)

Figma: page **Design System** `164:2` (most) and **Components** `2:104` (Button `82:341`, Chip `82:350`, Icon button `82:359`, Avatar `6:49`, Tab bar `7:96`). Each component exists in light and dark; dark = same structure with dark tokens. Build each as a small JS template function returning an HTML string (the app's existing pattern) plus one CSS block. Suggested names below (`kf-*`); keep existing `data-act` attributes on whatever element triggers behaviour.

Sizes are W × H in px. "AL" = flex layout: direction, gap, padding (T,R,B,L).

---

## A · Actions

### 1. Button — `kfBtn({label, style, size, icon, state})`
- **Styles:** `primary` (accent fill, on-accent text) · `tinted` (accent-tint fill, accent-text) · `gray` (fill-3, label) · `surface` (surface fill, label; for grouped/tinted backgrounds) · `inverse` (label color fill, bg-colored text; on photos/maps/heroes) · `danger` (solid `--kf-danger` fill, white text; Delete, Leave, Remove, Cancel event).
- **Sizes:** Large 52 h (pad 15/20, screen footers, full width) · Medium 42 h (inside cards and sheets) · Small 36 h (inline; wrap in a 44 px hit area).
- **States:** default · pressed (accent-pressed / 0.94 scale) · disabled (40% opacity, `aria-disabled`) · loading (spinner replaces label but **keeps the label width**).
- Radius 999, label Subheadline Emphasized (15/600), optional leading icon 18 px, gap 6.
- **Rules:** one Primary per screen. Never two Primary side by side. Danger only for destructive actions and always behind a confirm sheet. Icons only when they help.

### 2. Pill — `kfPill({label, style:'surface'|'danger'|…})`
36 h, pad 8/14, radius 18. Compact action inside cards, rows and message action bars ("Join", "Going", "+ Add", "Report", "Block Vikram", "Delete", "Close"). Same styles as Button; the row provides the 44 px tap area. Never alone where nothing else is tappable; never two Primary pills together.

### 3. Icon button — `kfIconBtn({icon, label})`
44 × 44 circle, solid `--kf-surface` (on photos: `rgba(0,0,0,.35)` + white icon), 24 px line icon. States default/pressed. Always `aria-label`. Chevron-left = back, X = close, ••• = more, bell (with Badge) = Inbox. No text, no 3D icons inside.

### 4. Chip — `kfChip({label, icon, selected, disabled})`
38 h, pad 9/16, radius 999, Subheadline Emphasized. Default = `--kf-fill-3` bg, label text. **Selected = inverse fill** (`--kf-label` bg, `--kf-bg` text). Pressed, Disabled. Optional 18 px 3D/line icon. One line, never wraps; a row of chips scrolls horizontally (`overflow-x:auto; scroll-snap`), 8 px gap. Filters and option pickers (meal, portion, pace group, report reason). Single or multi-select per context. `aria-pressed`.

---

## B · Inputs

### 5. Field — `kfField({label, value, unit, size:'regular'|'large', trailing:'none'|'unit'|'icon', error, hint})`
Vertical, gap 6: Footnote label (`--kf-label-2`) above a box. Box: `--kf-surface` (on cards `--kf-surface-2`), radius 16, height 50 (Large 56 with Metric-M value for numbers). Trailing unit text (`cm`, `kg`, `km`) or a picker icon (location). Hint/error line below in Footnote (`--kf-label-3` / `--kf-danger-text`), success line in `--kf-success-text` ("Available"). Focus: 2 px `--kf-accent` ring. Label always visible (never placeholder-only). Large only for numbers.

### 6. Search field — `kfSearch({placeholder})`
Pill, pad 12/14, radius 999, `--kf-fill-3` bg, 20 px search icon, gap 8. Placeholder says what can be searched ("Search clubs", "Search name or @username", "Search chats", "Search your crew"). Filters live as you type; no Search button. `type="search"`, `enterkeyhint="search"`.

### 7. Toggle — `kfToggle({on, label})`
51 × 31, radius 16; on = `--kf-success`, off = `--kf-fill-3`, white 27 px knob. Changes apply immediately (no Save). Always inside a row whose label says what ON means ("Show my birthday to my crew"). `<button role="switch" aria-checked>`.

### 8. Segmented control — `kfSeg({options:[…], selected})`
Full width (335), 46 h, pad 4, gap 4, radius 999, track `--kf-fill-3`; selected segment `--kf-surface` + float shadow, label Subheadline Emphasized. 2–3 options, 1–2 words each. Uses: **Crew | Clubs** (Club tab), **My crew | Discover** (Kin), **List | Map**, **Anyone | Approval | Invite only** (create club). Not for filters (Chip) or yes/no (Toggle).

### 9. Composer — `kfComposer({type:'chat'|'comment', placeholder, action})`
Bottom bar, full width, pad 10/16/30/16 (+safe area), gap 10, `--kf-bar` + blur. Chat: camera icon button (1:1 chats only) + rounded input (`--kf-fill-3`, radius 20, grows to 5 lines) + send icon button. Comment: 28 px avatar + input + "Post" text button. Send/Post stays tertiary (`--kf-label-3`) until there is text, then accent. Sits above the keyboard (`interactive-widget=resizes-content` is already in the viewport meta).

---

## C · Navigation & structure

### 10. Nav bar — `kfNav({type, title, subtitle, back:'back'|'close', action})`
375 × 44 (+ status area), pad 0/20, gap 12. Types:
- `title` — back/close left, centered Headline title.
- `title+icon` / `title+button` / `title+more` — one trailing Icon button, text button ("Finish", "Post", "Approve all") or ••• menu.
- `large+link` — Large Title left-aligned below, trailing text link ("Mark all read").
- `back-only`.
- `group-chat` — club/group 3D tile + name + subtitle ("38 going · Club chat"), tappable to info.
- `person-chat` — avatar + name + "Active now".
Back = chevron for pushed screens, X for modals. Max one trailing action. Titles ≤ ~22 chars. Tab roots don't use it (they use the tab header, see Screen recipes).

### 11. Tab bar + Tab item — `kfTabBar(active)`
Floating pill 343 × 74, radius 32, 16 px inset from edges and bottom (`bottom: max(16px, env(safe-area-inset-bottom))`), `--kf-bar` + blur + float shadow + 1 px white/10% inner edge. 5 slots: **Kin · Club · (+) · Track · Chats**. Item 64 × 50: 24 px line icon + Label/Tab text, gap 2. Active item: icon + label in that tab's page color (`--kf-page-kin/club/track/chats`) on a soft tint pill; inactive `--kf-label-3`. Center **+** = 52 px accent circle with white plus (opens Plus sheet, `quick`). Badges on Club (requests) and Chats (unread). Only on the 4 tab roots; hidden on pushed screens, sheets, onboarding. Never a 6th tab. Existing `tabBtn(id,label,badge)` is the place to change.

### 12. Section header — `kfSection({type:'label'|'label+meta'|'title+link', label, meta, title, link})`
335 wide. `label` = UPPERCASE Footnote Emphasized `--kf-label-2` ("FOR YOU", "RESULTS FOR “PANEER”"). `label+meta` adds a count ("REQUESTS 2"). `title+link` = Title 3 + right link in `--kf-accent-text` ("This week … 1 of 4 done", "Crew wins … See all"). 24 px above, 8 px below. Link only if there is more to see.

### 13. Progress steps — `kfSteps({steps:3|4, done})`
Row of equal bars, gap 6, height 6, radius 3; done = `--kf-accent`, todo = `--kf-fill-3`. Full width under the nav bar in onboarding (4 steps: 04–07) and Create club (3 steps: 38/75/76). Not for continuous progress.

### 14. Grabber — `kfGrabber()`
36 × 5, radius 3, `--kf-fill-3`, centered; 10 px above, 16 px below. First child of every bottom sheet. Never accent.

### 15. Menu item — `kfMenuItem({label, tone:'default'|'danger'})`
Row in a popover menu, 48 h, pad 13/16, Body text; danger tone = `--kf-danger-text`. Menu container: `--kf-elevated`, radius 18, 230 wide, float shadow, anchored top-right under the ••• button, separators between items. 3–5 items, destructive last. No nested menus.

---

## D · Lists

### 16. List row — `kfRow({leading, title, subtitle, value, trailing, tone})`
335 wide, min 70 h when subtitle (52 without), pad 13/16, gap 12, inside a Card.
- **Leading:** none · Avatar (40) · Unread dot (8 px accent) · Icon tile (40 px tint tile + 24 px 3D icon).
- **Trailing (one only):** Value · Value + chevron · Chevron · Toggle · Button (Small) · Icon button · Check (accent) · None.
- **Tone:** default · danger (title `--kf-danger-text`, for Log out / Delete / Leave / Block / Unlink / Remove).
- Title Body/Headline-weight 17; subtitle Subheadline `--kf-label-2` (state, not marketing: "Activity visible to My crew").
Don't mix avatars and icon tiles in one card. Rows are `<button>` or `<a>` when they navigate.

### 17. Person row — `kfPersonRow({name, detail, trailing:'button'|'reaction'|'time'|'online'})`
303 wide, 44 h, gap 12: 36 px avatar, name (Subheadline Emph) + detail (Footnote). Trailing Small button ("Add", "Nudge", "Check in"), a reaction 3D icon, a time ("Seen"), or a green online dot. Used in sheets (Seen by, Going, Reactions, check-in, Discover). One line. Never show exact location or distance for non-crew.

### 18. Chat row — `kfChatRow({type:'person'|'group', name, time, preview, unread})`
44 px avatar (person) or 44 px 3D-icon tile (group/club), name Headline, time Caption right, preview one line Subheadline `--kf-label-2` ("Rohan: Bal Bhavan gate…", "You: …", "Photo"). Unread = time in accent + Badge. Chats list only.

### 19. Log item — `kfLogItem({title, meta, value})`
Compact line inside a meal/workout card: title (Subheadline Emph) + meta (Footnote, portion "1 katori · 150 g") left, value right-aligned with unit ("265 kcal · 18 g P"). No chevron; the card opens on tap. Optional "Not synced" Tag when queued offline.

---

## E · Identity

### 20. Avatar — `kfAvatar({name, photo, size, ring})`
Sizes: XS 24 · S 36 · M 44 · L 88 (profile 96). Photo `object-fit:cover`, circle. No photo → initials (Label/Initials size by avatar) on a tint chosen by hashing the uid across the 6 tints. **Story ring** (2.5 px accent→lavender gradient ring + 2 px bg gap) only when there's an unseen story. Deleted account → neutral gray circle with "?" (from 32b). Never show strangers' photos on maps or in city totals. Avatar stacks: −8 px overlap, 2 px bg border.

### 21. Story bubble — `kfStoryBubble({name, ring})`
64 × 86: 64 px avatar with ring + first name (Caption, truncate). Horizontal crew strip on Kin home, "You" first (with + badge to add a story). First names only.

---

## F · Data display

### 22. Stat tile — `kfStat({style:'labelled'|'compact', label, value, unit, tone})`
162 × 80, radius 24, pad 14/16, gap 2. **Labelled**: Footnote label on top, Metric-M value + unit (dashboards, run summary). **Compact**: value first then label, on a mood tint (profile, first win, week summary). Tones: surface · peach · lavender · sky · mint. 2–3 per row, equal width; don't mix styles in one row; no needless decimals.

### 23. Week day — `kfWeekDay({weekday, date, state:'logged'|'missed'|'today'|'future'})`
40 × 72, vertical gap 6: weekday Caption, 36 px date circle (today = accent fill, on-accent text), 6 px dot below: peach = logged, gray (`--kf-fill-3`) = missed, none = future. **Never red for missed.** 7 across on Today/Track/Food.

### 24. Streak day — `kfStreakDay({day, active})`
43 w, pad 8/0, radius 14: small flame + day letter. Active = peach tint + peach-ink flame; inactive = fill-4. Broken streak never red.

### 25. Calendar date — `kfCalDate({date, note, state:'default'|'selected'|'empty'|'today'})`
40 × 40, radius 20. Selected = accent fill; today = accent ring; empty = blank placeholder for days outside the month. Optional tiny month note ("DEC") for event date chips. Month views: on-target (mint), over (peach), not logged (fill-4) as cell backgrounds (89b), moved / logged dots (97b).

### 26. Badge — `kfBadge(count)`
20 px min, radius 10, accent fill, on-accent Caption-Emph number, pad 0/6. Cap "99+" (tab bar uses "9+"). Hidden at 0. Unread chats, inbox requests, join requests.

### 27. Tag — `kfTag({label, size:'s'|'m', tone:'mint'|'rose'|'neutral'|'sky'|'butter'})`
S 19 h (on cards), M 24 h (alone), pad 3/8, radius 999, Caption-Emph, tint bg + tint ink. Read-only: "New PR", "PR", "Host", "Waitlist", "Beginner", "Sun 6 am", "Not synced". Mint = good/new, Rose = attention, Sky = info, Butter = time, Neutral = plain. ≤ 3 in a row, 1–2 words.

---

## G · Social

### 28. Win card — `kfWinCard({name, value, unit, caption, media:'photo'|'icon', icon, tone, tag, reactions})`
220 × 297 fixed (every card in a rail the same height), radius 24, pad 14/14/16/14, gap 10. Top: photo (radius 16, 4:3) or a big 3D icon on its tint. Then avatar S + name, Tag ("New PR"), Metric-M value + unit ("5.2 km", "45 kg × 5 reps"), caption Footnote ("Cubbon Park · 7:42 am"), reaction pills row. Card tint follows the win type: Mint = PR/new best, Rose = strength, Peach = food, Sky = cardio, Lavender = crew. Horizontal rail on Kin home (`scroll-snap-type:x mandatory`), grid in Wins reel. Never body photos or weight unless the person chose to share.

### 29. Reaction pill — `kfReaction({icon, count, size:'s'|'m', mine})`
S 24 h (feed cards), M 32 h (post detail), pad 4/8, gap 4, radius 999, `--kf-fill-4`; viewer's own reaction = accent-tint bg + accent-text count. 3D icon (fire/muscle/clap) 16/20 px — never real emoji. Max 3 pills, then "+N". Tap toggles; long-press/tap count opens Seen by & reactions (26).

### 30. Nudge chip — `kfNudgeChip({person, text})`
291 × 62, radius 999, pad 8, gap 10, `--kf-surface` on the Kin hero: avatar S + "Arjun is quiet · 5 days" + Small Primary "Nudge". One quiet friend at a time. Copy is factual and friendly; never "lazy"/"skipped".

### 31. Message — `kfMsg({type:'in'|'out'|'in+reactions', sender, text, time, status})`
Max width 75%. Incoming: 28 px avatar (first in group only) + `--kf-surface` bubble, sender name Footnote-Emph (groups only, "Sid · host"), text Body, time Caption. Outgoing: accent bubble, on-accent text, right-aligned, no sender name; status line "Sending…", "Seen", or "Failed to send · Tap to retry" (danger-text). Radius 20 with 6 px on the tail corner; group consecutive messages (4 px gap, 12 px between senders). Shared win/run card inside a bubble = mini card with 3D icon + "5K PR · 30:12". Photo messages: radius 16 image (1:1 chats only). Real emoji OK in text; no 3D icons in text. Long-press opens the action pills (95a/95b).

### 32. System note — `kfSysNote({text, icon:'lock'})`
Centered, pad 4/24, Footnote `--kf-label-2`, optional 16 px lock 3D icon. "Only the 38 people going can see this chat. It closes a day after the Club ends." Also join/leave lines and the day divider ("Today").

---

## H · Guidance

### 33. Tip card — `kfTip(text)`
Surface card, radius 24, pad 12/14, gap 10: 24 px bulb 3D icon + one sentence Footnote. One per screen. Not for errors (use a rose banner: rose tint card + rose ink text).

### 34. Kinni — `kfKinni({pose, size})`
See 01-foundations §8. 160 px tile (radius 36) default, 96–120 in cards. One per screen max.

---

## I · Icons

### 35. Icons
Line icons (16, UI chrome) and 3D clay icons (54, meaning) — see 01-foundations §6–7. A row uses one kind only.

---

## Layout recipes (not components — build from tokens)

- **Card:** `--kf-surface`, radius 24, pad 16, rows separated by `--kf-separator`. Never nest a card in a card. No shadow.
- **Hero card:** mood tint, radius 32, pad 20, Kinni or 3D icon on its tile, Title 2 + Callout, actions as Medium/Small buttons.
- **Bottom sheet:** `--kf-bg` (or bar glass), top radius 32, Grabber first, pad 10/20/34, sheet shadow over `--kf-scrim`. One job per sheet, Title 2 heading, Primary button at the bottom. Drag down / scrim tap / Esc to close. Max height 92vh, inner scroll. Existing `#layer` + `.sheet` is the host.
- **Confirm sheet (destructive):** Title 2 question ("Remove Rohan from your friends?"), one-line consequence in Callout, Danger Large button + Gray/Surface "Keep" button.
- **Popover menu:** see Menu item.
- **Toast:** float shadow pill above the tab bar, `--kf-label` bg, `--kf-bg` text, optional Tinted Small action ("Undo"), auto-hide 4 s (8 s when it has Undo). Existing `#toast`.
- **Skeleton loading:** `--kf-fill-4` blocks with the real layout shapes (radius as the real element) and a 1.2 s shimmer; reduced motion = static. Every list/tab has one (48, 13b, 22b, 28b, 31b, 33b, 71b).
- **Tab root header:** eyebrow (Footnote-Emph in page color: date "Monday, 30 Nov" or area "Indiranagar, Bengaluru") + Large Title ("Track", "Club", "Chats", greeting on Kin) left; right: bell Icon button with Badge (→ Inbox) + avatar S (→ Profile). Same on all 4 roots.
- **Screen:** 375 wide, Nav bar or tab header, 20 px gutters, footer buttons 52, content bottom padding = footer height + 16 (or tab bar 74 + 32).
- **Empty state:** centered Kinni Curious (or 56–72 px 3D icon), Title 2, one Callout sentence that says what to do, Primary + Surface buttons.
- **Error state:** same shape; copy says the user's data is safe; "Try again" Primary + "Report a problem" Surface; small error code in Caption.
