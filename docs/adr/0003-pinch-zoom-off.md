# 0003 - Pinch zoom off on every page

- Status: accepted (owner, 4 Dec 2026)
- Supersedes: the BUG-001 (v3.11.1) and LC-01 (v4.0.0) fixes that allowed pinch zoom

## Context
The owner wants the app to feel like a native app: no page should zoom or drift sideways. v3.11.1 and v4.0.0 had turned
pinch zoom on for accessibility (WCAG 2.2 SC 1.4.4 Resize Text), and the store-readiness review listed it as a hard rule.

## Decision
- `index.html` viewport: `maximum-scale=1, user-scalable=no`.
- iPhone Safari ignores that, so `app.js` cancels page-level `gesturestart`/`gesturechange` and two-finger `touchmove`.
  The map, the photo crop and other canvases (`.maplibregl-map, canvas, #cropcv, [data-pinch]`) keep their own gestures.
- CSS: `html{touch-action:pan-y}`, controls use `touch-action:manipulation` (no double-tap zoom). Pages never scroll sideways.

## Consequences
- People with low vision lose page zoom. Mitigations still in place: 16 px minimum input text, the system text size where
  supported, AA contrast in light and dark. A text-size setting inside the app would restore most of the benefit.
- App Store and Play accessibility reviews may flag it. Revisit before store submission.
- To undo: remove the viewport additions, the three listeners in app.js and the touch-action rules.

## Amendment (v6.4.2, 25 Dec 2026)

The owner asked for pinch zoom on photos only. Post, story and chat photos now zoom with two fingers (src/ui4/pinch.js):
a floating copy follows the fingers up to 4x and springs back on release. The page itself still never zooms.
