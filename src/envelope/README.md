# Envelope opening

A full-screen layer over the invitation. The guest sees a sealed burgundy envelope covering the whole screen, taps it (or presses Enter or Space on it), and watches it open. The seal floats up and fades, the tassel sinks and fades, the flap turns open and the card slides out, then opens out to fill the screen with its text. The card then fades softly into the page and the hero's own entrance plays. The sequence is a GSAP timeline driven by real layers; there is no video or GIF.

| File | Role |
| --- | --- |
| `EnvelopeIntro.jsx` | Component: geometry, loading and decoding, states, the button, and the card's live text. |
| `timeline.js` | `TIMING` and `IDLE` (every time and ease), plus `idleTimeline`, `openingTimeline` and `gentleTimeline`. |
| `envelope.css` | Layer placement from the shape's measurements, shadows, the card, the hint, and the hero hold while the envelope is up. |
| `formats.js` | Generated: the eight envelope shapes and their measurements, plus the shared art sizes. |
| `public/envelope/*.webp` | The layers: four per shape at full size and a `-sm` half-size set, plus the shared seal and tassel. |
| `tools/envelope_kit.py` | Rebuilds the layers and `formats.js` from the envelope kit (see below). |

## Integration

`App` in `src/main.jsx` renders `<EnvelopeIntro>` before `<main>` while `intro` is not `'done'`.

- While the envelope is up, `<main>` is `inert`, the page cannot scroll (`html.envelope-lock`), and `.envelope-waiting` holds every hero animation on its first frame.
- At hand-over (`onHandover`), the page scrolls to the top, the hold is lifted so the hero's entrance plays under the fading card, and the layer stops taking taps.
- When the layer is done (`onDone`), it unmounts and focus moves to the heading.
- A link to a section, such as `/#ceremony`, skips the envelope.

The copy lives in `public/data.json` under `copy.te.envelope` and `copy.en.envelope`: `label`, `open`, `hint` and `loading`. The hint shows both languages, the current one first. The card shows the invocation, the ceremony title, the name, the date and the time with the venue, all taken from the existing copy.

## States

| State | What the guest sees |
| --- | --- |
| `loading` | Plaster background and a "preparing" line (a `role="status"` live region). The envelope is hidden and the button is disabled. Every layer is decoded first (with up to 2.5 s for the hint's fonts), so nothing appears half-drawn. Nothing else downloads meanwhile: the page behind mounts on `onReady`, once this state ends. |
| `ready` | The envelope fades in with idle motion: the tassel sways ±2° about its top, a glint crosses the flap every few seconds, and the hint pulses. The envelope itself stays still: it fills the screen edge to edge, so breathing would crop it or open a gap at the edges (`IDLE.breathe = 1`; any other value brings it back). |
| `opening` | The master timeline plays. Further taps are ignored. |
| `opened` | `onDone`; the layer unmounts. |
| `error` | Artwork failed or took more than 20 seconds. The layer fades at once and the invitation shows. |

**Reduced motion** shows the same sealed envelope without idle motion. A tap fades the layer in about half a second. If GSAP throws, the layer hands over at once. The invitation is reachable in every case.

## Asset mapping

The artwork is the registered envelope kit (`pattu-voni-envelope-assets-complete.zip`, 43 PNGs plus `geometry.json`). It draws the same envelope in eight shapes, each with its own canvas, so the sealed envelope can fill screens of very different proportions without turning or cropping:

| Shape | Envelope (px) | Proportions | Typical screen |
| --- | --- | --- | --- |
| L4 | 1536 × 709 | 2.17 : 1 | Phones held sideways |
| L3 | 1536 × 864 | 16 : 9 | Laptops and desktops |
| L2 | 1536 × 960 | 16 : 10 | MacBooks |
| L1 | 1365 × 1024 | 4 : 3 | Tablets held sideways |
| T1 | 1024 × 1365 | 3 : 4 | Tablets |
| T2 | 1024 × 1536 | 2 : 3 | Tall tablets |
| P2 | 864 × 1536 | 9 : 16 | Short phones |
| P1 | 709 × 1536 | 1 : 2.17 | Modern phones |

`pickFormat()` uses the shape whose proportions are closest to the screen's (by ratio, so 2 : 1 is as far from 1 : 1 as 1 : 2 is). Resizing a window or turning a phone to another shape loads that shape's artwork.

Kit layers, per shape:

| Kit layer | Web file | Use |
| --- | --- | --- |
| A | not used | The assembled closed envelope, a preview only. It was used to check the assembly. |
| B | `<ID>-back` | The inside back panel, behind the card |
| C | `<ID>-pocket` | The front pocket, over the card |
| D | `<ID>-flap` | The flap's outer face, cropped to the flap's height |
| E | `<ID>-flap-in` | The flap's inner face. The kit stores it tip up in the same footprint as D, which is how the flap's back face is drawn here (turned 180° about the hinge). |

**Deeper phone flaps.** The kit's phone shapes (P1, P2) have a shallow flap: its tip sits at 29% and 35% of the height, so on a phone the open envelope showed a short V high on the screen. `tools/envelope_kit.py` rebuilds their flap, inner flap and pocket so the tip reaches 48% of the height, near the centre, as on the other shapes. The flap's beaded edges are stretched straight, its velvet is refilled with the pocket's plain grain under the flap's own lighting, and its gold ornaments (the tip lotus, the top spray and the edge sprigs) are placed back at their original size, so nothing gold is stretched. The pocket's V is moved down to match, keeping a 30 px gap under the flap. The other six shapes are the kit's own.

**Room for the seal and tassel.** The same tool measures, for each shape, the clear velvet above the flap's tip (`sealRoom`, up to the lotus) and below the tassel's top (`tasselRoom`, down to the next gold on the pocket), and writes them to `formats.js`.

Shared by every shape: `seal` and `tassel`, each cropped to its visible pixels. The kit's cord is not used: the envelope has no cord.

**Sizes.** The full-size set is the kit's own resolution. The `-sm` set (half size, seal and tassel included) is used when the sealed envelope needs no more than 55% of the shape's width in device pixels, or on a slow connection (2G/3G, an estimated bandwidth under 2.5 Mb/s, or Data Saver; Chromium browsers report these). One visit loads one shape: 0.5–0.7 MB at full size plus 200 KB for the seal and tassel, or 75–120 KB plus 58 KB at half size.

**Waiting for the page.** The card's fonts and emblem start loading once the envelope is ready; the card's text waits for them (at most 6 s). The hand-over waits for the hero's picture, gold title ribbon and fonts (`pageReady` from `App`, at most 20 s; the guest is reading the full-screen card meanwhile). Both waits usually take no time at all.

**Missing, and how it was handled:**

- **Invitation card:** ivory paper with a light plaster grain, a double gold rule, live text and the static `/envelope/vinayaka.webp` emblem derived from the supplied gold artwork.
- **Sound:** `src/useInvitationMusic.js` unlocks Web Audio on the tap (`onOpen`) and starts the music as the layer fades (`onReveal`); the hero has the toggle.

**Rebuilding the layers:** unzip the kit and run, from the project root:

```
python3 tools/envelope_kit.py <unzipped kit folder>
```

It needs Pillow. It rewrites `public/envelope/` and `src/envelope/formats.js`.

## Coordinate system and layering

The envelope covers the whole screen, edge to edge, from the moment it appears until it dissolves; there is no space around it at any point.

**Fit.** `measure()` sets the envelope box (`.env`, `--W × --H`) to the screen's size. The closest shape is stretched the last little way to the screen's exact proportions: usually under 10% on phones, tablets and laptops, more only on unusual windows (a square window stretches the 3 : 4 shape by a third). So the envelope's own edges, rounded corners and gold border line sit exactly at the screen's edges and stay visible. Measurements along the width use the horizontal scale, along the height the vertical one. The seal and tassel are sized by the average of the two, so they stay round and in proportion.

The hint is a small frosted pill over the envelope's lower edge, clear of the phone's home bar. The whole screen is the button.

`measure()` converts the shape's measurements (in its own envelope pixels, from `geometry.json`) to screen pixels and sets them as custom properties:

| Element | Position |
| --- | --- |
| Flap | `flapHeight` tall (`--flap-h`), hinged at the top edge |
| Seal | Centred on `seal`. Its visible wax is 0.96 × `sealDiameter` wide (the kit's diameter includes the padding around the wavy rim), but never so large that it covers the small gold lotus above the flap's tip: its top stays 10% of `sealRoom` short of the lotus. On laptops and wide screens this makes it about half the kit's size, so it stays in proportion; on phones and tablets the kit's size already fits. |
| Tassel | Scaled with the seal: `tasselLength` tall and hung below the seal's centre as in the kit, both times the seal's share of its kit size. It is also shortened, if needed, to end 1.5% of the screen above the next gold on the pocket below (`tasselRoom`: a motif, the corner flowers or the border), and at least 88 px above the bottom of the screen, clear of the "tap to open" pill. |
| Card in the pocket | 80% of the screen's size, centred across, its top 19% down, so the pocket and closed flap hide it. It rises 15% of the screen's height, so its top stops 4% below the top of the screen and never runs past it. |

**The card** is laid out at the screen's size (`--W × --H`), so it can open to fill the screen with sharp text, and GSAP scales it down into the pocket with `transform-origin: 0 0`. Its type is sized in `--u`: 1.3% of the screen's width or 0.9% of its height, whichever is smaller, so it reads well on tall phones and wide screens alike.

Motion distances follow the seal's and tassel's own sizes and the screen's, so the opening keeps its proportions in every shape.

Stacking, bottom to top:

| z | Layer |
| --- | --- |
| 1 | Back |
| 2 | Flap, once open |
| 3 | Card |
| 4 | Pocket and flap shade |
| 5 | Closed flap |
| 7 | Seal and tassel |
| 20 | Button |

Two swaps happen where nothing overlaps, so the layering never pops:

- The flap drops from 5 to 2 at exactly 90°, when it is edge-on, swinging up out of the screen.
- The card rises to 8 only once the pocket has faded.

The flap is `preserve-3d` with two `backface-visibility: hidden` faces inside the envelope's perspective (`1.5 W`, so the turn looks the same at every size). Fading targets the faces, never the flap, because opacity on the flap itself would flatten its 3D.

## Timeline

All values are in `TIMING` in `timeline.js`, in seconds from the tap:

| Time (s) | What happens |
| --- | --- |
| 0–0.15 | Press: the hint fades and the seal is pressed |
| 0.25–1.65 | The seal floats slowly upward (about one diameter) and fades; its shadow lets go first (`sine.inOut`) |
| 0.25–1.65 | The tassel settles from its sway and sinks slowly downward (half its length), fading (`sine.inOut`). Nothing moves sideways. |
| 1.3–2.3 | The flap turns 180° about its top hinge, up and out over the top of the screen (`power2.inOut`). The front darkens, the inside brightens, and its shadow crosses the pocket. |
| 2.2–3.3 | The card slides up out of the pocket (`power3.out`). The pocket masks it. |
| 3.1–4.1 | The envelope dissolves; the card opens out to fill the screen, edge to edge (`power3.inOut`) |
| 3.55–4.53 | Text appears in order: symbol, heading, name, date, details |
| 5.05–5.95 | Hand-over: the text fades, the card swells very slightly and the layer fades softly as the hero's entrance plays |

Positions are read when each phase starts, so a resize mid-opening still lands correctly.

The whole opening takes about 6 s: the seal and tassel fade slowly, and the card's text needs time to be read. Shorten `handover.at` to tighten it.

## Testing notes

- In development (`import.meta.env.DEV`), the running timeline is exposed as `window.__envelopeTimeline`, so a script can `pause()` and `seek(t, false)` to exact moments. The production build does not include it.
- Its methods return the timeline itself. Wrap calls in `void` when evaluating them from Playwright, or the harness hangs trying to serialise it.
- Automated page tests must open the envelope first: click `.envelope-open` and wait for `.envelope-intro` to detach.
