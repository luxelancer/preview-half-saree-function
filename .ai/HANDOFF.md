# Handoff

- Last updated: 2026-12-12 15:05 IST (UTC+05:30)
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

## Follow-up: readable text and liquid paint

The user reported dull, hard-to-read text and a white flash before the colour arrived.

- **Text:**
  - Deeper ink: Haldi `#241002` and ceremony `#fff6e4`.
  - `--text-halo` text shadows: a light-gold glow on yellow and a wine shadow on red. `--text-firm` adds `-webkit-text-stroke` (.35px on yellow, .25px on red), drawn under the fill with `paint-order`, to firm up the thin Telugu strokes.
  - The date numeral uses `--numeral-halo` drop-shadows instead, because of its gradient fill. The icons get a matching drop-shadow.
  - On phones, `.schedule-address` is 15.5px.
- **Calm zone:** the relief `::after` is masked by a radial gradient (about 53% strength in a 36%×34% oval at 50% 52%), so the carving is calmer behind the details and full strength around them.
- **Liquid paint, no white:**
  - The cover is now `--paint-cover`: a pale turmeric radial for Haldi, and the Haldi gold for the ceremony, so red floods over yellow.
  - Its top edge is a seamless 420×100 wave tile in the mask (repeat-x), positioned at `--paint - --wave-h`, plus a solid layer from `--paint`.
  - The paint loop eases at .14 per frame, tracks flow speed in `energy` (decaying by .95 per frame), advances `--wave-x` (ripple) and sets `--wave-h` (26–84px) on `.schedule-sequence`, and stops once the energy settles. The default `--paint` is now `100000px`, because percentages in `mask-position` resolve against the size difference.
- Verified: paint frames at 1440 and 390; text close-ups in both languages at both sizes; ripple swells (84px) on a fast scroll and then settles (27.7px) and stops; final regression at 5 sizes with and without reduced motion shows no overflow, no errors, all text visible and no axe violations.

## Follow-up: wine cover and aligned details

- **Cover:** the ceremony `--paint-cover` is now a deep-wine radial (`#5e0912`, `#470610`, `#36040b`) instead of gold, so the red section only shows reds while vivid red floods in. The cover comment in `style.css` was corrected too; an earlier unchecked replace had left it describing the old plaster cover.
- **Alignment:** under `@supports (grid-template-columns: subgrid)`, `.info-grid` is `max-content minmax(0,max-content)` with `width: fit-content`. The rows, the date row and the `.date-leaf` are subgrids that inherit the column gap. The date numeral and the icons share one centre line, the date, time and venue text share one left edge, and the block is centred under the heading. The date leaf's vertical rule was dropped. Without subgrid support, the previous layout applies.
- **Verified:** measured numeral and icon centres and text left edges are identical within each panel at 1440, 390 and 320 wide, in both languages, and the block centre equals the heading centre. Regression at 5 sizes with and without reduced motion shows no overflow, no errors, all text visible and no axe violations.

## Verification

- Build passed and `git diff --check` passed.
- Playwright with Chromium:
  - Scroll frames at 1440×900 and 390×844 show the colour painting downward, easing, and text appearing with the colour.
  - At 320, 390, 768, 1920 and 844×390, with and without reduced motion: no overflow, no errors, all text visible after scrolling through, and no ribbon `::after`.
  - axe in `.details` at 390 wide finds no violations in either language. An earlier colour-contrast flag came from the cream base being the element background, and the layer swap fixed it.
- Not verified: real devices, Safari and Firefox.

## Next action

Push when the user approves.
