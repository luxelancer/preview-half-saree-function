# Handoff

- Last updated: 2026-12-12 14:45 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `395dcbf` (envelope opening). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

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
- **Layers:** `public/envelope/`, in full-size and `-sm` (half-size, for phones) WebP: the back panel, pocket front, flap front and inside, cord, seal and tassel. `tools/envelope_assets.py` rebuilds them from the original PNGs.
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
- **Tall screens:** where turning the envelope on its side makes it more than 8% larger (portrait phones and tablets), it is shown turned, top edge to the right. `.tassel-hang` counter-turns so the tassel still hangs straight down. `TURN_ON_TALL_SCREENS` switches this off.
- **Pull-back:** a new first phase (0.12–0.97 s) eases the envelope from full screen to the working size, upright, before the seal lifts. Every later phase moved about 0.35 s later; the whole opening takes about 6.4 s.
- **Sharpness:** the layers are laid out at the sealed size and only ever scaled down. The card's reading and cover positions are converted from screen space through the working transform.
- **Breathing removed** (`IDLE.breathe = 1`): at the bottom of a breath it opened a 1–6px gap at the fitted edges.
- **Hint:** sits in the space below the envelope when there are at least 64px, otherwise it is a frosted pill over the lower edge. The button covers the sealed envelope as shown.
- **Perspective** is now `1.5 W`, so the flap turn looks the same at every size.
- **Verified:**
  - Measured at 360×780, 390×844, 430×932, 844×390, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080 and 2560×1440: the fitted axis is flush at 0px, the shape is 1.5334 everywhere, and the hint stays on screen.
  - Frames at 1440×900, 390×844, 768×1024 and 844×390 (seeked).
  - Behaviour checks, `final10.py` and the contrast checks all pass. The pill's contrast was computed by hand (about 12:1 on velvet, about 7:1 over the gold beads), because axe can't see through its blur.

## Next action

After pulling, run `npm ci` (gsap is new). Push when the user approves.
