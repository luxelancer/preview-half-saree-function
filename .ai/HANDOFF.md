# Handoff

- Last updated: 2026-12-12 14:30 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `64f1d7e` (carving runs into the ribbons). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

The user asked for three changes:
1. Remove the girls' photos from the yellow (Haldi) and red (ceremony) panels.
2. Paint the panel colour from top to bottom in sync with scrolling, like the gallery's top-down wipe.
3. Remove the white horizontal flash on the ribbons.

## What changed

- **Portraits removed.** `ScheduleCard` has no portrait, so the arch, urli and lamp that framed it went too. `ScheduleArt.jsx` now holds only `MarigoldPetals`. The panels show the heading and the centred details, and the `--portrait-*`, `--stand-drop` and `--panel-screen` sizing was removed. The `schedule-*-portrait.webp` files stay in `public/art`, unused.
- **Scroll-synced paint.**
  - `.detail-paper`'s own background is the panel colour. `::before` is a cream plaster cover, masked to appear below `--paint`, with a soft edge of `--paint-edge`, `clamp(70px,14svh,150px)`. It sits inside `@supports` for masks, so without masks or without script the colour is simply shown, and the default `--paint` of 200% means no cover.
  - The App effect sets `--paint` in px from the top of each `.detail-surface` to a line at 90% of the viewport, eased by a factor of .18 per frame, so the colour flows down from the Haldi panel through the ribbon into the ceremony panel and reverses on scroll up.
  - `.section-name`, the heading lotus, the `.info` rows and the dividers get `.is-painted` once the eased paint passes their middle, and fade in only then, under `.schedule-sequence.is-painting`. That keeps cream text off bare plaster.
  - Reduced motion skips all of this.
- **Ribbon flash removed.** The `.schedule-wave-art::after` shimmer and its keyframes are gone, and ribbons are no longer armed by the reveal observer.

## Verification

- Build passed and `git diff --check` passed.
- Playwright with Chromium:
  - Scroll frames at 1440×900 and 390×844 show the colour painting downward, easing, and text appearing with the colour.
  - At 320, 390, 768, 1920 and 844×390, with and without reduced motion: no overflow, no errors, all text visible after scrolling through, and no ribbon `::after`.
  - axe in `.details` at 390 wide finds no violations in either language. An earlier colour-contrast flag came from the cream base being the element background, and the layer swap fixed it.
- Not verified: real devices, Safari and Firefox.

## Next action

Push when the user approves.
