# Handoff

- Last updated: 2026-12-12 13:20 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `0c407ff8c858168a90f39199f967c677b225e5ec`. The working tree was clean at the start of this task. Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

Make the gallery photos move exactly like the "Our gallery" section of the Luxelancer Royal Traditional demo (`https://invite.luxelancer.com/demo/royal-traditional`), as the user requested. Keep this invitation's own mosaic layout, artwork, languages and reduced-motion behavior.

Motion measured from the reference source (`css/sections.css`, `js/components/Gallery.js`, `js/lib/motion.js`, `js/lib/scrollfx.js`):

- Reveal: each tile wipes open top-down with `clip-path: inset(0 0 100% 0)` to `inset(0)` over 1.3s `cubic-bezier(.77,0,.175,1)`. Its image settles from `scale(1.22)` to none over 1.7s `cubic-bezier(.22,1,.36,1)`. Tiles are staggered by 130ms per position.
- Trigger: an IntersectionObserver with threshold .18 and rootMargin `0px 0px -6% 0px`. A reset observer with rootMargin 14% removes the state once a tile is well off screen, so the reveal replays.
- Drift: images keep `scale: 1.14` and translate by up to ±6% of their height as they cross the viewport.
- Hover (mouse): the image eases to `scale(1.06)` over 1.1s.
- Viewer: fades in over 260ms and the photo scales from .95 over 420ms. Changing photo slides the old one out over 170ms (48px, ease-in), waits for the new image to decode, then slides it in over 360ms. A horizontal drag follows the finger and changes photo past 60px. A downward drag past 110px closes the viewer. The viewer fades out over 200ms on close.
- Reduced motion: nothing animates and photos stay fully visible.

## What changed

- `src/EditorialGallery.jsx`: each photo now sits in a `.gallery-frame` span inside its tile. `useTileMotion` sets `data-motion` on the section and `data-in` on tiles, and runs the drift loop. The viewer motion uses the Web Animations API, and Escape goes through the dialog's `cancel` event so the close can fade. The old `data-reveal` soft rise and `onRevealEnd` are gone.
- `src/gallery.css`: the clip wipe goes on `.gallery-frame`, not the tile. Chrome's IntersectionObserver treats a target clipped to nothing as not intersecting, so the observed tile must stay unclipped, as in the reference, which clips the button inside an observed `li`. `--tile` staggers by column (three columns, two for phone portraits). The viewer `::backdrop` is transparent so the whole viewer fades. The stage uses `touch-action: none` for the drag gestures, so pinch-zoom inside the viewer is gone, as in the reference.

## Verification

- `npm run build -- --outDir <scratch-dir>` and `git diff --check` passed.
- Playwright with Chromium at 390×844 and 1440×900:
  - Reveal frames sampled at 0 to 2200ms show the top-down wipe and zoom settle with the column stagger.
  - Tiles reset after scrolling away and replay on return, and the drift translate changes with scroll. Hover gives `scale(1.06)` on desktop.
  - The viewer's open fade and scale, slide out and in on arrow keys, rapid-press guard, mouse drag past 60px, spring-back on a short drag, drag-down close, Escape, close button, reopen and focus return all passed.
  - Switching language keeps revealed tiles. No console errors.
  - Under reduced motion there is no clip, zoom or animation, and navigation and Escape work. Without JavaScript the fallback tiles are unclipped.
- Not verified: real touch devices (only emulated mouse drags), Safari and Firefox.

## Next action

Push and deploy when the user approves. Real-phone checks of the swipe gestures are still pending.
