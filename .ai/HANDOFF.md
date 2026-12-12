# Handoff

- Last updated: 2026-12-12 13:40 IST (UTC+05:30)
- Status: carved-plaster panels completed and committed locally on `main` (not pushed). The eight-point panel redesign is **not started**.
- Branch and checkpoint base: `main` at `0473896` (lower plaster). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

The user supplied a cream carved floral plaster image and asked for it as the surface of the yellow (Haldi) and red (ceremony) panels. The colour should lie on top smoothly, with a shining effect as the page scrolls, and look artistic.

## What changed

- **New assets**, made from the user's image with a short Python script that is not kept in the repo:
  - `public/art/panel-relief.webp` (1200×900, about 147 KB): a neutral grey relief, where 128 means flat. It is the luminance minus a 50px blur, ×4.2.
  - `public/art/panel-glints.webp` (about 83 KB): white with alpha only on the lit edges of the carving. Local detail energy is about 25 on flat plaster and 45–50 on the carving, so the mask fades in between 32 and 48.
- **`src/style.css`:**
  - `.detail-paper` is cream plaster `#f4e1c8` under `--schedule-edge`. Its `::before` holds the panel colour gradient, and the existing reveal sweep now pours that colour across the cream plaster.
  - `::after` overlays the relief map (`cover`, `--carving-position`) at `--carving-strength` (yellow .82, red 1). The old `earth-paper` grain on the panels was removed; `earth-paper` is still used by the wave grain and the no-JavaScript gallery.
  - The new `.detail-glow` (a soft-light radial light) and `.detail-shine` (a gold glint band masked by the glint map) move with `transform` as `--shine` runs from 0 to 1. Yellow moves left to right and red right to left (`--shine-from`/`--shine-to`). Both stay hidden until a panel's colour has poured in.
  - On phones the carving is shifted toward the portrait side: right for Haldi, left for the ceremony.
- **`src/main.jsx`:** adds the two light spans to `ScheduleCard`, and an App effect sets `--shine` on visible `.detail-card`s from scroll position inside `requestAnimationFrame`. It is skipped under reduced motion, which leaves the default static .5.

## Verification

- Build passed and `git diff --check` passed.
- Playwright with Chromium at 320 (Telugu), 390 (English), 768 (Telugu) and 1920 (English), with and without reduced motion: no overflow, no console errors, no failed requests. `--shine` reached 1 after scrolling past; under reduced motion it stays unset and the colour shows straight away.
- Screenshots confirmed the colour pour over cream plaster, the relief on both colours, and gold glints moving across the carving. The glow was softened after the red looked washed out.
- Not verified: real devices, Safari and Firefox, including mask support and how smooth the scroll is on low-end phones.

## Pending

The eight points the user asked for just before this request were deferred when the texture request interrupted them:

1. Remove the gap under the panel headings.
2. Show both portraits at the same height.
3. Align the text with the portrait, and drop the English "Time" label.
4. Have the portrait stand on the ribbon. The waves sit above the isolated cards, so this needs a layering change.
5. Add a gold temple arch and glow behind the portrait.
6. Show a big date numeral.
7. Add props (a marigold bowl and a brass lamp) and drifting marigold petals in the yellow panel.
8. Add a rise-in entrance with staggered details.

Measured portrait bounds: Haldi 552×1536 with the figure at x 68–472 and feet at y 1530; ceremony 818×1536 with x 64–753 and feet at 1532.

## Next action

Ask whether to proceed with the eight points on top of the textured panels.
