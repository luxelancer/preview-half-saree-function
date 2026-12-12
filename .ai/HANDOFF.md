# Handoff

- Last updated: 2026-12-12 17:55 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `f7dd098` (peacock-and-lotus panels). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

The user supplied 15 burgundy-and-gold envelope assets and a detailed brief for a cinematic envelope opening:

- Use the supplied assets as given and map them to real layers.
- Assemble and check the closed envelope before animating.
- Drive the motion with one deterministic GSAP timeline: tap feedback, then the seal lifting, the cord loosening with the tassel following, the flap turning on its hinge, the card sliding out of the pocket, and a hand-over to the hero with text revealed in order.
- Add idle motion.
- Make it responsive from 360 to 1920 wide, in portrait and landscape.
- Support reduced motion, keyboard and touch, and loading and error states.
- Use no audio unless audio assets exist.
- Do visual QA at multiple moments.

## What changed

- **New `src/envelope/`:** `EnvelopeIntro.jsx`, `timeline.js` (`TIMING` and `IDLE` hold every time and ease), `envelope.css` and `README.md`. The README covers the asset mapping, masking, coordinate system, states, timeline and limitations.
- **Layers:** `public/envelope/`, in full-size and `-sm` (half-size, for phones) WebP. These were replaced later by the envelope kit; see the last follow-up.
- **`src/main.jsx`:**
  - `App` has an `intro` state (`envelope`, then `handover`, then `done`) and renders the layer before `<main>`.
  - While the envelope is up, `<main>` is `inert`, the page cannot scroll (`html.envelope-lock`), and `.envelope-waiting` holds the hero animations until the hand-over.
  - A URL hash skips the envelope.
  - `#guest-name` has `tabIndex={-1}`, so focus can land on it afterwards.
- **`public/data.json`:** `envelope` copy (`label`, `open`, `hint`, `loading`) for Telugu and English.
- **Dependency:** `gsap` ^3.15.1, under GSAP's own no-charge standard licence, which allows commercial use. The `package-lock.json` change is only the gsap entries; the local npm would otherwise have dropped unrelated `libc` fields.
- **Docs:** README, CONTEXT and DECISIONS updated.
- **Construction:** pocket-style, so the side-flap assets are unused. No card asset was supplied, so the card is built in CSS around `/art/vinayaka-brass.webp`. No audio was supplied, so there is no sound or mute control.

## Verification

- `npm run build` passed and `git diff --check` passed.
- Assembly: the closed and opened composites were checked in Pillow before any animation. The flap's inside ornament is cut out by colour, with the liner's border masked off.
- Frames: the dev-only `window.__envelopeTimeline` was seeked to exact times.
  - At 1440×900, 16 moments plus a close-up of the flap turn.
  - At 360×780, 390×844, 430×932, 844×390, 768×1024, 1024×768 and 1920×1080, seven moments each.
  - Card text at 360 and 390 in both languages, and at 844×390.
  - Result: every layer is in register, there is no cropping, and the opened flap and hint stay on screen.
- Behaviour, against the production build (the dev hook is not in it):
  - Tab reaches only the envelope button; Enter opens it; focus ends on `#guest-name`; the page unlocks and sits at the top.
  - A triple tap on a touch device gives one opening, with no horizontal overflow at any point.
  - Reduced motion reveals in about 0.8 s.
  - Aborting a flap image removes the layer at once and leaves the page usable.
  - `/#ceremony` skips the envelope.
  - The loading state shows its status text with the button disabled.
  - No console errors.
- Regression: `final10.py` (`final9.py` with an opening step) at 5 sizes, with and without reduced motion, shows no overflow, all text visible, no errors and no axe violations, both in `.details` and on the envelope layer. The contrast checks pass in both languages.
- Not verified: real devices, Safari and Firefox.

## Follow-up: full-screen sealed envelope

The user asked for the sealed envelope to fill the screen with no spacing, without stretching or cropping the art.

- **Fit:** `measure()` lays the envelope out as large as the screen allows. It touches the screen edges exactly along one axis and is centred along the other; the strips left over come from the art's 1.53 : 1 shape and can't go without cropping or stretching.
- **Tall screens:** the envelope was shown turned on its side on portrait screens. Removed with the envelope kit, which has portrait shapes of its own.
- **Pull-back:** a new first phase (0.12–0.97 s) eases the envelope from full screen to the working size, upright, before the seal lifts. Every later phase moved about 0.35 s later; the whole opening takes about 6.4 s.
- **Sharpness:** the layers are laid out at the sealed size and only ever scaled down. The card's reading and cover positions are converted from screen space through the working transform.
- **Breathing removed** (`IDLE.breathe = 1`): at the bottom of a breath it opened a 1–6px gap at the fitted edges.
- **Hint:** sits in the space below the envelope when there are at least 64px, otherwise it is a frosted pill over the lower edge. The button covers the sealed envelope as shown.
- **Perspective** is now `1.5 W`, so the flap turn looks the same at every size.
- **Verified:**
  - Measured at 360×780, 390×844, 430×932, 844×390, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080 and 2560×1440: the fitted axis is flush at 0px, the shape is 1.5334 everywhere, and the hint stays on screen.
  - Frames at 1440×900, 390×844, 768×1024 and 844×390 (seeked).
  - Behaviour checks, `final10.py` and the contrast checks all pass. The pill's contrast was computed by hand (about 12:1 on velvet, about 7:1 over the gold beads), because axe can't see through its blur.

## Follow-up: event panels on phones (lag, colour, alignment, height)

The user reported, from a phone screenshot, that the event panels showed yellow, their text was misaligned and hard to read, the flowing colour and other animations lagged badly, and the panels looked short. The screenshot matches the live site, which was several commits behind the local `main` at the time.

- **Cause of the lag:** measured with Playwright on a 390×844 phone with the CPU slowed 4×. The paint loop wrote `--paint`, `--wave-x` and `--wave-h` on `.schedule-sequence` and `--shine` on each card every frame, which restyled up to about 1,300 elements a frame. It also re-read every text line's position each frame, and repainted the masked cover. Scrolling the panels ran at a median of 100–117ms per frame.
- **Colour flow rebuilt (App in `main.jsx`, style.css):**
  - `.detail-paper` always carries the finished colour.
  - `.detail-flood` is a deeper shade of the same colour (`--flood-edge` and `--flood-deep`: amber under Haldi, wine under the ceremony). It slides down with `translate3d`.
  - Its `.flood-crest` is a seamless wave strip that ripples with a CSS `translate` animation and is swelled from script with `scale`.
  - The water line chases one resting crest below the bottom of the screen, with time-based easing (0.2s lag; the swell decays over 0.33s). So while you scroll, the colour visibly trails up to about 380px at 1,000px/s, and at rest the screen shows no flood at all.
  - The relief (`.detail-relief`, overlay blend, static) now sits above the flood. The glow and shine are real `<i>` elements moved by transform, and the glow no longer uses `soft-light`.
  - Text is no longer gated on the paint (`is-painting`/`is-painted` removed); it is always visible.
  - Per frame, the loop reads one rectangle per nearby panel and writes only transforms, then sleeps when still. Reduced motion and no-JS show no flood.
- **Centred details:** `.info-grid` is one centred column at every size. The date numeral has the weekday and month beneath it; the time and venue each have their icon above. The subgrid alignment was removed.
- **Phones (≤670 portrait):**
  - `.detail-inner` has a min-height of max(600px, 94% of the screen), with its content centred.
  - Larger type: title 26–40px, info 20–26px, labels 16.5–18.5px (Telugu 18–20px), address 16px.
  - A wider calm zone in the carving behind the text (removed with the peacock-and-lotus pattern; see the last follow-up).
- **Portrait tablets:** a min-height of 80% of the screen and larger type.
- **Other lag:**
  - Plaster: `.plaster-background` uses the pre-blended tiles `plaster-wall.webp` and `plaster-wall-phone.webp` instead of a live overlay blend across the whole lower page. They are pixel-identical: mean difference under 1 level in 255.
  - Hero branches: they use the pre-blurred `mango-branch-soft.webp` instead of a live `filter: blur()` on their animated container.
  - Footer outline: `SilkAmoeba` redraws at most 30 times a second.
  - `tools/bake_textures.py` makes the baked images.
- **Verified:**
  - Same throttled phone: the panels, countdown, gallery and footer, and the idle hero all have a median of 16.7ms per frame with no frames over 50ms (before: 117, 83, 67 and 67ms). The envelope opening has a median of 16.7ms.
  - Panels captured at 360×780, 390×844, 430×932, 768×1024, 820×1180, 844×390, 1440×900 and 1920×1080, in both languages.
  - At rest, the crest sits below the screen.
  - Regression (`final10.py`), contrast (`axe10.py`) and envelope behaviour checks all pass.

## Follow-up: new floral pearl ornament on the ribbons

The user supplied a new ornament (a gold lotus with a central pearl, jasmine flowers, green leaves, gold scrolls and pearl strands) in four sizes, to replace the joining pattern on the ribbons.

- **New art:** `public/art/floral-pearls-{780,1440,1536,1920}.webp`, converted from the supplied 3:1 PNGs at WebP quality 90. At display size they are visually identical to the originals (checked side by side) and about a third of the PNG size.
- **`ScheduleWave.jsx`:** the ornament is one `<img class="schedule-wave-crest">` with a `srcset` of the four widths and `sizes` matching its drawn width, so phones load the 780 file and wide or high-density screens the larger ones. It appears on all three ribbons (top, join and bottom).
- **Old pattern removed:**
  - `public/art/schedule-lotus-medallion.svg`.
  - The code-drawn vines, leaves, five-petal flowers and pearl drapes, with their `<defs>` and profile data. The ribbon profiles now hold only the curve, the silk and the trim.
- **Placement:**
  - Centred on the ribbon, with the central pearl on the ribbon's centre line (`translate: -50% -54%`).
  - Width is 2.8 times the band height, so it stands about 93% of the band's height, capped at 60% of the width (62% on phones), which keeps the pearl strands clear of the inner bells.
  - `--schedule-end-clearance` gained 14px, so the panel text above each ribbon never meets the ornament's top pearl.
- **Verified:** captures of every ribbon at 390, 768, 1440 and 1920 wide; each screen chooses the expected file; regression (`final10.py`) passes.

## Follow-up: new hero garlands, larger bells

The user supplied six garland images: replace the hero's hanging jasmine strands, without clutter, with natural swaying; make the event bells a little larger and swing a little faster.

- **Garlands used:** the two that hang straight down from the top edge. `garland-gold-cap.webp` (the wavy garland under a gold cap) and `garland-jasmine-rose.webp` (the slender jasmine, rose and lotus-bud strand) are trimmed, sized to 1,100px tall, and have a soft contact shadow baked in. The diagonal, S-curved and horizontal ones would have to float or cross the text, so they were not used.
- **Layout:**
  - Left: the gold-capped garland outside, the jasmine strand inside.
  - Right: one gold-capped garland, mirrored, with the language buttons placed just inside it (`.hero .language` right = the garland's offset + its half-width + 10px), so the buttons never cover a garland at any size.
  - Phones held sideways (max-height 520px, landscape): only the outer garlands, shorter, so nothing reaches the girl's head.
- **Motion:**
  - Each wrapper swings like a pendulum from its pin (the `rotate` property, ±1.4–1.8°, 2.2–2.75s per swing, with shorter garlands quicker).
  - The image inside bends on its own beat (`skewX`, ±1°, 2.9–3.6s), so the motion never repeats and no two garlands move in step.
  - Transforms only; the old live drop-shadow filter was removed. Reduced motion: still.
- **Removed:** `jasmine-long.webp` and `jasmine-short.webp`.
- **Bells:** about 15% larger at every size; the swing period went from 3.4s to 2.9s (long bells) and from 2.85s to 2.45s (short bells).
- **Clearance on phones:** the ribbon ornament is capped at 58% of the width (54% under 360px) and the inner bells are inset max(54px, 15vw), leaving at least 9px between them at 320–600px wide.
- **Hero text on sideways phones (fixes a problem that predates this change):**
  - The scroll seal overlapped the last invitation line. Short landscape screens now get a smaller, narrower text block, and the seal is 42px.
  - Phones under 671px wide held sideways got the portrait phone layout; they now have a compact layout of their own.
  - The last line clears the seal at 667×375, 740×360, 844×390 and 932×430.
- **Verified:**
  - Hero captures at 1440, 1920, 768×1024, 390×844, 844×390 and 667×375.
  - The garlands sway and bend on independent phases, and are still with reduced motion.
  - The hero holds a 16.7ms median frame on a 4×-throttled phone.
  - Regression (`final10.py`) and contrast (`axe10.py`) pass.

## Follow-up: red flip-tile countdown (Vinayaka drawing rolled back)

A Vinayaka line drawing with a draw-in animation was built, then rolled back at the user's request before it was committed. The brass `vinayaka-brass.webp` hero image is unchanged.

The user then asked for the countdown to match a reference: red tiles in gold rims, a gold hinge with two clips across the middle, the number above it and the unit below, with a real, smooth flip.

- **`CountdownCard` (main.jsx):**
  - Structure: `.count-card` (the size container) holds a `.count-tile` with a top half (the number), a bottom half (the unit) and a `.count-hinge` (rod and two clips).
  - Flip: when the value changes, a keyed `.count-leaf` covers the top half. Its front shows the old number and its back face is the lower half (the unit), plus a `.count-shade` on the lower half.
  - The readable text is now "value unit".
- **Flip (countdown.css):**
  - The leaf is hinged on its lower edge and falls to rotateX(-180deg) over 640ms, speeding up like a real leaf (ease-in to 72%), then settles with a small bounce (to -171deg and back).
  - Its front darkens as it turns from the light, its back brightens as it lands, and its shadow passes over the lower half.
  - The back face lands exactly over the lower half, so the end state is seamless.
  - Transforms and opacity only. Reduced motion: no leaf, no shade.
- **Tile:**
  - Gold gradient rim (a transparent border with a border-box background) and drop shadow.
  - Each half shows its half of one radial red gradient (#e21d14 to #6c0207, `background-size: 100% 200%`).
  - Sheen and vignette; cream numbers (Cormorant 700, 43cqi) with an emboss shadow; units at 14.5cqi (Telugu) or 11.5–12.5cqi in uppercase (English).
  - Everything is in cqi of the tile, because the card is its own size container. The rim and shadow sit on the inner tile, since an element's own cqi resolves against its parent.
- **Verified:**
  - A single flip frozen at 0–640ms shows the old number darkening, falling past edge-on and the back landing.
  - Tiles at 320, 390, 768, 1440 and 1920 wide in both languages: the number and unit fit their halves.
  - Regression (`final10.py`) and contrast (`axe10.py`) pass.
  - The countdown section holds a 16.7ms median frame on a 4×-throttled phone.

## Follow-up: registered envelope kit (eight shapes)

The user supplied `pattu-voni-envelope-assets-complete.zip`: the same envelope drawn in eight shapes (L1–L4 wide, T1–T2 tablet, P1–P2 phone), each with layers A (assembled preview), B (back), C (pocket), D (flap), E (flap inside), plus a shared seal, tassel and cord and a `geometry.json`. They asked for the assets to be used thoroughly and properly.

- **Shape per screen:** `pickFormat()` uses the shape closest to the screen's proportions, so the sealed envelope fills phones, tablets and desktops upright with only slim strips. The turned-on-its-side mode, `TURN_ON_TALL_SCREENS` and `.tassel-hang` are gone. Resizing or turning a phone to another shape loads that shape's artwork.
- **Geometry:** `tools/envelope_kit.py` crops B–E to the envelope box, writes them as WebP (full and `-sm`) and writes `src/envelope/formats.js` from `geometry.json`. `measure()` turns those measurements into px custom properties (`--flap-h`, `--seal-x/y/w/h`, `--tassel-w/h/drop`, `--cord-h`), replacing the old fixed fractions of W and H in `envelope.css`.
- **Fits found by comparing against the A previews:**
  - The cord's thickness per shape (about 1% of the width, centred on the seal's line).
  - The seal's visible wax is 0.96 × `sealDiameter`. The kit's diameter includes the padding around the wavy rim; the kit README says to compensate for it.
  - The tassel's visible height equals `tasselLength`, with its top 0.31 diameters below the seal's centre, exactly as the kit README says.
- **Timeline:** the seal's lift and the cord's droop are measured in seal diameters, and the card rises by 55% of its own height, so the opening keeps its proportions in every shape. The working size keeps the envelope and its opened flap within 86% of the usable height.
- **Pre-existing fix:** the flap's glint stripe was parked partly on the flap, leaving a pale band at its top-left corner, and its sweep stopped short of the right edge. It now parks fully off the flap and crosses it completely.
- **Removed:** the old envelope WebPs and `tools/envelope_assets.py`.
- **Weight:** one visit loads one shape: 0.5–0.7 MB at full size or 75–120 KB for the half-size set, plus 231 KB shared.
- **Verified:**
  - Each shape's sealed render at its kit size against its A preview: the correct shape is picked every time and the mean difference is 3.5–4.5 levels (out of 255), mostly WebP compression and where the cord's twist starts.
  - Opening frames (seeked) at 390×844 (P1), 1440×900 (L2), 844×390 (L4) and 820×1180 (T2).
  - Behaviour checks (keyboard, triple tap, reduced motion, failed artwork, deep link, loading), `final10.py` and the contrast checks all pass.

## Follow-up: peacock-and-lotus pattern on the Haldi and ceremony panels

The user supplied an ivory carved pattern (a peacock, a lily, a lotus pond, a swan and a draped saree with its border) in five shapes, asked for it to replace the hibiscus carving on the yellow and red panels with the colours unchanged, and for the details to sit exactly in its empty centre.

- **Artwork:** `tools/bake_panel_pattern.py` turns each picture into `public/art/panel-pattern-<shape>.webp`, the carving as light and shade around neutral grey, laid over the panel colour with `overlay`, so the yellow and red are unchanged. It also writes `panel-glint-<shape>.webp` (the raised highlights, half size) for the passing glint, and `src/panelPatternShapes.js`: per picture, 48 bands of the span that is free of carving.
- **Shapes:** wide 2.33, 16:9, 4:3, 3:4 and 9:16. The two 16:9 pictures were near-identical; `…03_57_46_PM-4` was used, as it is the sharper of the two.
- **Placement (`src/panelPattern.js`, called from `ScheduleCard`):**
  - Picks the picture closest to the panel's shape and covers the panel between the ribbons, stretching by at most 8% and cropping the rest evenly.
  - Measures the details by their ink (text and icons, not their full-width boxes) and moves them (`--content-shift`) so they sit inside the picture's empty centre, clear of the ribbons.
  - Where they don't fit at the panel's natural height, the panel grows at the bottom (`--pattern-room`, at most 35%), which enlarges the picture and its empty centre.
  - It prefers the shortest panel, then the details nearest the middle of the empty area. Text may brush the carving's edge by 1.5% of the width.
  - It reruns when the panel or the details resize (screen, language, fonts). `data-pattern-miss` reports any px still outside, for tests.
- **Spacing:** to help the details fit, the gaps inside them were tightened (the padding around date, time and venue, the gap under the heading). The type sizes are unchanged.
- **Removed:** `panel-relief.webp`, `panel-glints.webp`, the calm-zone mask and `--carving-position`.
- **Result:**
  - The Haldi details fit inside the empty centre at every size tested (320×640 to 2560×1440, both languages).
  - The ceremony panel, which has the address and map button, fits within a few px on laptops and desktops. On the smallest phones and on sideways phones, the map button rests on the drape's first fold.
  - Panels are now taller: Haldi by about 10–20% and the ceremony by 25–35%, so the drape, lotus and swan stand below the details.
- **Verified:** screenshots at 320×640, 360×780, 390×844, 430×932, 844×390, 768×1024, 820×1180, 1024×768, 1024×1366, 1280×800, 1366×768, 1440×900, 1920×1080 and 2560×1440 in Telugu and English. `final10.py` and `axe10.py` pass. On a 4×-throttled phone, every section holds a 16.7 ms median frame.

## Follow-up: full-screen envelope, no cord, seal and tassel fade, full-screen card

The user asked to remove the thread (the gold cord) permanently, to have the envelope cover the whole screen on every device with no space at all while its edges stay clearly visible, to fade the seal upward and the tassel downward slowly instead of moving them sideways, and for the white card to open to fill the screen with a smooth transition.

- **Cord removed:** the markup, styles, timeline phase, `public/envelope/cord.webp`, and the kit tool's cord output and fitted thicknesses (`formats.js` has no `cord` now). The tool still reproduces every other file byte for byte.
- **Full screen:** `measure()` makes the envelope box the screen's size. The closest shape is stretched the last little way to the screen's exact proportions (under 10% on common screens; a square window stretches 3 : 4 by a third). The seal and tassel use the average scale, so they stay round. The envelope's edges, rounded corners and gold border line sit at the screen's edges. The pull-back phase, the working size and the hint-below layout are gone; the whole screen is the button and the hint is the pill over the lower edge.
- **Seal and tassel:** after the press, the seal floats up about one diameter and fades over 1.4 s (its shadow first); the tassel settles from its sway and sinks half its length as it fades. Nothing moves sideways.
- **Card:** laid out at the screen's size, so it opens to fill the screen. It sits at 80% inside the pocket, rises out of it, then opens out to full screen as the envelope dissolves. Its type is in `--u` (1.3% of width or 0.9% of height, whichever is smaller). At hand-over the text fades, the card swells slightly and the layer fades into the page.
- **Timing:** the whole opening takes about 6 s (was 6.4 s).
- **Verified:**
  - At 13 sizes from 320×568 to 2560×1440 (plus a 1000×1000 window), in both languages, the envelope and the open card cover the screen exactly (0 px to the full width and height), the seal stays round, and the card's text fits inside its gold frame.
  - Frames (seeked) at 390×844 and 1440×900.
  - Behaviour checks (keyboard, triple tap, reduced motion, failed artwork, deep link, loading), `final10.py` and the contrast checks pass.
- **Committed separately:** the gold lotus border between the event sections (next follow-up).

## Follow-up: gold lotus border between the event sections

The user supplied a straight gold border (a rod, a row of beads, a second rod and hanging lotus-petal drops) to replace the curved ribbon separators, keeping the floral pearl ornament and the bells, and asked that the carved pattern, the bells and the border never run together but blend smoothly. They approved it from preview images.

- **Artwork:** `tools/bake_lotus_border.py` cuts a seamless tile from the supplied PNG: 22 drops (1610 × 117 px), chosen where the tile's end flows best into its start, beads included (the beads are not exactly five to a drop). `public/art/lotus-border.webp`, 97 KB.
- **Separators (`ScheduleWave.jsx`):** the curved ribbon SVG, its silk band and the curve masks (`ribbonMasks`) are gone. Each separator is `.schedule-wave-border`, repeated across the page, with its row of beads on the line where two sections meet and the drops hanging over the section below. Height `--border-h`, `clamp(22px,5.4vw,84px)`, which keeps the drop spacing of the supplied artwork (about thirty across a screen).
- **Ornament:** unchanged, centred, its central pearl on the bead row (`translate:-50% -47%`), above the border.
- **Bells:** unchanged in size, position and sway, hung from the border at `50% + 0.1 × border height`, behind it, so their chains tuck behind the lower rod. The old per-screen `--bell-anchor` values are gone; the long bell's width is `--bell-long-w`.
- **Panels:** `.detail-surface` now covers its panel exactly (`inset:0`), edge to edge with its neighbour; the border hides the join.
- **Blending (`--carving-room`):** the carving fades in below the border's drops and out above the next border, and softens to a fifth behind the bells across their whole length, feathering back around them. The glint uses the same mask. The panel colour itself is untouched.
- **Verified:** previews at 1440×900, 390×844, 768×1024 and 844×390. The panels' details still fit the pattern's empty centre as before. `final10.py` and `axe10.py` pass.

## Next action

Push when the user approves. The live site will not show any of these fixes until it is pushed and redeployed. After pulling elsewhere, run `npm ci` (gsap is new).
