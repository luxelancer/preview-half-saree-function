# Handoff

- Last updated: 2026-12-12 14:10 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `5a41178` (event panel redesign). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

Apply the eight panel improvements the user approved, on top of the carved-plaster Haldi and ceremony panels:

1. No empty band under the panel headings.
2. Both portraits the same height.
3. Text aligned with the portrait, and no redundant English "Time" label.
4. The portrait stands on the ribbon.
5. A gold temple arch with a glow behind each portrait.
6. A big date numeral.
7. Props (a marigold urli for Haldi, a brass lamp for the ceremony) and drifting marigold petals on the Haldi panel.
8. A gentle entrance.

## What changed

- **Sizing (`src/style.css`):**
  - `.detail-inner` is an inline-size container and no longer has a full-screen `min-height`.
  - `--portrait-h` is `max(200px, min(--portrait-room, --portrait-col / .5326, 780px))`. `--portrait-room` is the panel screen minus the paddings and the estimated heading space, plus `--stand-drop`. `--portrait-col` is `(min(100cqi,1080px) - gap) * --portrait-share`: .42 on desktop, .45 on tablets and on phones up to 359px, .47 on phones.
  - Both panels use the same rule, so the portraits match: 245, 313, 461, 624 and 780px at 320, 390, 768, 1440 and 1920 wide. Each panel wraps its content.
- **Standing on the ribbon:**
  - `.schedule-portrait` is exactly `--portrait-h` tall, uses `align-self:end` and has a negative bottom margin of `--stand-drop` (half the wave height), so the feet reach the ribbon trim.
  - It has `z-index:3`, and `.detail-card` no longer uses `isolation:isolate`, so it layers above the waves (`z-index:2`). Paper, glow and shine stay at `z-index:-1` in the `.plaster-flow` context, after the plaster background in DOM order.
- **New `src/ScheduleArt.jsx`:** `TempleArch` (viewBox `0 -12 132 214`, outlines with `pathLength=1` drawn in on reveal, glow `fill-opacity` from `--arch-glow-strength`), `MarigoldUrli`, `BrassLamp` (flame flicker and halo animations) and `MarigoldPetals`, which reuses the hero `.petals` drift and is hidden under reduced motion. Panel colours come from `--arch-line`, `--arch-line-light` and `--arch-glow`.
- **Date leaf:** `src/event.js` adds `dayNumber` and `monthYear`. In `ScheduleCard`, the date row shows a large serif numeral (`--date-gild` text gradient) beside the weekday and month-year, with spaces so screen readers read "15 Tuesday December 2026".
- **English time label:** `public/data.json` has `"morning": ""` in English, and the time label renders only when non-empty, so Telugu keeps మధ్యాహ్నం and సాయంత్రం.
- **Entrance (reduced motion off only):** the figure rises from its side (`--rise-x`, +34px for Haldi and -34px for the ceremony), the arch draws in, the glow and finial fade in, the info rows stagger at .35, .5 and .65s, and the props rise at 1.1s.

## Follow-up: carving runs into the ribbons

The ribbon art used to paint flat gold, wine and paper fills, plus an `earth-paper` grain, on either side of its curve. That left plain bands of colour beside the trim.

- `ScheduleWave.jsx` no longer paints those fills, and the `above`/`below` props are gone. It exports `ribbonMasks`: per-profile SVG data URLs (`--ribbon-above-{wide,tablet,phone}`, `--ribbon-below-…`), stretched with `preserveAspectRatio none` exactly like the ribbon.
- `ScheduleCard` wraps the paper, glow and shine in `.detail-surface`. That wrapper reaches half a ribbon past each edge of the card and is masked: below-curve at the top, solid in the middle, above-curve at the bottom.
- The carved colour now meets the gold trim from both sides, and the plaster background shows through the outer ribbons. `.detail-glow` gets `isolation:isolate` to keep its earlier look.
- Verified at 1920, 768 and 390 wide on all three ribbons. Regression checks at four sizes, with and without reduced motion, show no overflow and no errors, and the pour and shine still play.

## Verification

- Build passed and `git diff --check` passed.
- Playwright with Chromium at 320, 390, 768, 1440 and 1920 wide, plus a phone held sideways at 844×390, in both languages and with and without reduced motion:
  - No overflow and no console errors. Portrait heights match between the panels, and the panels show no empty band.
  - Entrance frames were checked at 0.12, 0.5, 1, 1.5 and 3.2 seconds.
  - axe found no violations in `.details`, in Telugu or English.
- Not verified: real devices, Safari and Firefox.

## Next action

Push when the user approves. Then check the panels on an iPhone and an Android phone.
