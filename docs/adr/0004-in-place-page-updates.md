# 0004: Pages, sheets and chats update in place

Date: 10 Dec 2026 (v4.3.0). Status: accepted.

## Context
Full-screen pages (Food, Gym, Run, Chats), bottom sheets and chat lists were rebuilt with `innerHTML` on every change. On a
cheap Android phone one save caused several full rebuilds, typing could be reset, and photos were drawn again.

## Decision
- `ui4/core/pages.js` builds a page on first open and uses `morph` (`ui4/core/morph.js`, from v4.2.3) after that; the same for
  the sheet while it stays open.
- `renderLayer` morphs a sheet while its `layerKey()` (type, person, post, chat, step, page) is unchanged. The photo crop is
  always drawn fresh. Form listeners in `bindLayerForms` are added once per element.
- Data arrivals call `renderSoon()` (one redraw per animation frame). Taps keep calling `render()`.
- While a full-screen page is open the main screen is not rebuilt; it is redrawn once when the page closes.
- History scans are cached for the length of one redraw only (`rmemo`), never between redraws, so no save path has to
  remember to clear a cache.

## Consequences
- Elements survive redraws, so code that adds listeners to them must do it once. Delegated (document-level) listeners are
  preferred.
- A redraw cannot replay entry animations; the old `style.animation = 'none'` lines stay for that.
- Covered screens are only drawn when they are visible again.
