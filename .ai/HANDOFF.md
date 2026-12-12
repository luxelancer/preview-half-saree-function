# Handoff

- Last updated: 2026-12-12 13:30 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `bec8e17` (calendar and Telugu fixes). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

Make every beige area below the hero (schedule heading, countdown, gallery, footer) match the hero wall's plaster tone and texture, as the user asked. Leave the yellow Haldi and red ceremony panels unchanged.

## Cause and change

- **Cause:** `.plaster-background` used to stretch one crop of `ceremony.webp` (viewBox `475 145 805 505`, `preserveAspectRatio="none"`) over the whole lower page, roughly 3,000 to 6,000px tall. The vertical stretch turned the plaster grain into streaks that read as wood. The colour was already within a few levels of the hero.
- **New asset:** `public/art/plaster-grain.webp` (640px, about 23 KB) is a seamless, neutral-grey tile made from the clean centre of the hero wall in `ceremony.webp` (crop x 600, y 170, size 640). Lighting broader than a 140px blur was removed and the grain was scaled ×4. It was built with a short Python script that is not kept in the repo: it crops, high-passes, blends with a half-offset copy to hide seams, and normalises variance.
- **`src/style.css`:** `.plaster-background` is now `var(--below-hero)` plus the tile in `::before`, using `mix-blend-mode: overlay` at `--plaster-grain-strength`. Values are tone `#e5c5a7`, tile 600px and strength .6 on desktop. When the phone hero art shows, `(max-width:1100px) and (max-aspect-ratio:4/5)`, they are `#eac8a9`, 340px and .38. The tones were measured from the rendered hero wall.
- **`src/main.jsx`:** the stretched SVG inside `.plaster-background` was removed.

## Verification

- Build passed and `git diff --check` passed.
- Playwright with Chromium at 1440×900 and 390×844 (Telugu): the median tone of plain hero patches against the lower areas was #e4c5a7 vs #e6c7a8 on desktop, and #eac8a9 vs #eacbac on phone. Side-by-side crops show matching plaster grain with no streaks or tile seams.
- The joins at the hero's bottom edge and at the schedule waves' beige edges show no bands.
- Not verified: other browsers and real devices.

## Next action

Push when the user approves.
