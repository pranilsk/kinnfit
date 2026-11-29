---
name: kinnfit-design
description: Phase 3 of KinnFit development - design the flow and every screen state for a story, mobile-first, matching KinnFit's existing look (Manrope, style.css tokens, light/dark, bottom tab bar), optionally in Figma. Use after Define and before Build for any UI change.
---

# Phase 3 - Design

1. Use the `ux-designer` agent with the story IDs. It runs on Opus at max effort and always loads the `ui-ux-pro-max` skill (design data, UX guidelines and a pre-delivery checklist, tuned for KinnFit in `references/kinnfit.md`).
2. Ground it in the real app first:
   - Grep `src/style.css` for `--` custom properties (colours, radius, spacing). Reuse them; new tokens need a reason.
   - Find the nearest existing screen in `src/app.js` (`render*`/`open*` functions) and reuse its patterns: sheets in `#layer`, toasts, tab bar, header bell.
3. Write `docs/UX.md` sections: flow, screen inventory, states (empty, loading, error, offline, success), copy, accessibility notes (labels, focus order, 44 px targets, contrast in both themes).
4. Existing screens live in the Figma file "KinnFit - App screens (v3.11.1)" (https://www.figma.com/design/ALiYZbg9Yjd6hafaP8i7kB), 6 pages, 45 screens x light/dark = 90 frames. Page "6 Chats & stories" has a direct chat, group chat, group info, new plan, your story viewer and comments (all message text replaced). Other pages: "1 Signed-out" (onboarding, sign up, log in, reset), "2 Main tabs" (Kin, Notifications, Profile, Club, Crew, Track Today/Food/Gym/Progress, Chats), "3 Sheets" (Log, Log activity, Share a win, Rest timer, Challenges, New chat, Add to home screen, Edit profile, Avatar, Feedback, Friend profile, Seen by, Choose area), "4 Settings" (main + 8 sections), "5 Run & Club hosting" (run start/history/detail, host steps 1-3). Signed-in captures came from the owner account, read-only, with friends' names, photos, captions, comments, messages and ids replaced or stripped; never put real people's data in Figma. Not captured: a live run (records GPS) and a friend's story (none active when captured); maps are canvases and show blank. Lesson: in chat bubbles the message is a bare text node and `span.t` is the time, so rebuild bubbles from scratch when redacting. Design new frames next to them, same 375x812 size.
   Figma (connector is connected): if the user wants visuals, create or update frames in their KinnFit file, 360x800 mobile, light and dark. Link each frame in UX.md. To capture the current live screen into Figma, serve `src/` locally and use the code-to-Figma capture.
5. Social or location UI: ask `trust-safety-reviewer` to check the flow before you finish.

6. Design review: run the `apple-design` skill on the screens (screenshots, Figma frames or `src/` code). Most KinnFit users install the PWA on phones, so check iOS conventions: safe areas, 44 pt targets, Dynamic Type-friendly sizes, dark mode, tab bar behaviour. KinnFit keeps its own brand look; adopt HIG guidance for usability and accessibility, not for copying iOS visuals.

Exit gate: every UI story has a flow and all five states, and copy is final.
