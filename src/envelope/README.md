# Envelope opening

A full-screen layer over the invitation. The guest sees a sealed burgundy envelope filling the screen, taps it (or presses Enter or Space on it), and watches it open. The seal lifts off, the cord loosens, the flap turns open and the card slides out and comes forward with its text. The card then grows into the page and the hero's own entrance plays. The sequence is a GSAP timeline driven by real layers; there is no video or GIF.

| File | Role |
| --- | --- |
| `EnvelopeIntro.jsx` | Component: geometry, loading and decoding, states, the button, and the card's live text. |
| `timeline.js` | `TIMING` and `IDLE` (every time and ease), plus `idleTimeline`, `openingTimeline` and `gentleTimeline`. |
| `envelope.css` | Layer placement from the shape's measurements, shadows, the card, the hint, and the hero hold while the envelope is up. |
| `formats.js` | Generated: the eight envelope shapes and their measurements, plus the shared art sizes. |
| `public/envelope/*.webp` | The layers: four per shape at full size and a `-sm` half-size set, plus the shared seal, tassel and cord. |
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
| `loading` | Plaster background and a "preparing" line (a `role="status"` live region). The envelope is hidden and the button is disabled. Every layer, the Vinayaka art and the web fonts are decoded first, so nothing appears half-drawn. |
| `ready` | The envelope fades in with idle motion: the tassel sways ±2° about its top, a glint crosses the flap every few seconds, and the hint pulses. The envelope itself stays still: it fills the screen edge to edge, so breathing would crop it or open a gap at the edges (`IDLE.breathe = 1`; any other value brings it back). |
| `opening` | The master timeline plays. Further taps are ignored. |
| `opened` | `onDone`; the layer unmounts. |
| `error` | Artwork failed or took more than 12 seconds. The layer fades at once and the invitation shows. |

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

Shared by every shape: `seal`, `tassel` and `cord`, each cropped to its visible pixels. The cord's ends match, so it tiles; it is drawn as two strands meeting under the seal.

**Sizes.** The full-size set is the kit's own resolution. The `-sm` set (half size) is used when the sealed envelope needs no more than 55% of the shape's width in device pixels. One visit loads one shape: 0.5–0.7 MB at full size or 75–120 KB at half size, plus 231 KB shared.

**Missing, and how it was handled:**

- **Invitation card:** none was supplied, so the card is built in CSS. It is ivory paper with a light plaster grain, a double gold rule, the existing `/art/vinayaka-brass.webp`, and live text.
- **Sound:** no audio was supplied, so there is no sound and no mute control. To add sound, play a licensed file from `open()` after the tap, and add a visible mute toggle.

**Rebuilding the layers:** unzip the kit and run, from the project root:

```
python3 tools/envelope_kit.py <unzipped kit folder>
```

It needs Pillow. It rewrites `public/envelope/` and `src/envelope/formats.js`.

## Coordinate system and layering

The envelope has two states, set by `measure()`.

**Sealed.** The envelope is as large as the screen allows without cropping or stretching. It touches the screen edges along one axis, exactly (0px), and is centred along the other. Because the shape closest to the screen is used, the strips left along the other axis are slim (at most a few percent of the screen) and show the plaster background.

The hint sits in the space below the envelope when there is at least 64px. Otherwise it is a small frosted pill over the envelope's lower edge (`data-hint="below"` or `"over"`).

**Working.** On the tap, the envelope pulls back to a working size. That is the largest that keeps the envelope and its opened flap within 86% of the usable height, 90% of the usable width and 860px wide. The envelope and the opened flap above it are centred together inside the safe areas.

The layers are laid out at the sealed (largest) size, and the pull-back is a GSAP `scale` on `.env`. So the sealed envelope is drawn at full resolution, and the motion only ever shrinks it. Its proportions are always kept.

All layers live in `.env`, a box of `--W × --H` in the shape's proportions. `measure()` converts the shape's measurements (in its own envelope pixels, from `geometry.json`) to screen pixels and sets them as custom properties:

| Element | Position |
| --- | --- |
| Flap | `flapHeight` tall (`--flap-h`), hinged at the top edge |
| Cord | Centred on the seal's centre line, `cord` thick (about 1% of the width, fitted to each A preview) |
| Seal | Centred on `seal`. Its visible wax is 0.96 × `sealDiameter` wide: the kit's diameter includes the padding around the wavy rim, and 0.96 matched every A preview. |
| Tassel | `tasselLength` tall, centred under the seal, its top 0.31 seal diameters below the seal's centre (partly hidden behind the seal) |
| Card in the pocket | Up to 0.86 W wide (and no more than 0.8 H tall), centred, its top at 0.3 of the flap's height, so the pocket and closed flap hide it |

Motion distances (the seal's lift, the cord's droop) are in seal diameters, and the card's rise is 55% of its own height, so the opening keeps its proportions in every shape.

The card is laid out at its reading size (`--read-w × --read-h`, up to 820px wide) so its text is sharp when read. GSAP scales it down into the pocket with `transform-origin: 0 0`. Its reading and cover positions are screen positions converted into the envelope's own coordinates through the working transform.

Stacking, bottom to top:

| z | Layer |
| --- | --- |
| 0 | Shadow |
| 1 | Back |
| 2 | Flap, once open |
| 3 | Card |
| 4 | Pocket and flap shade |
| 5 | Closed flap |
| 6 | Cord |
| 7 | Seal and tassel |
| 20 | Button |

Two swaps happen where nothing overlaps, so the layering never pops:

- The flap drops from 5 to 2 at exactly 90°, when it is edge-on above the envelope.
- The card rises to 8 only once the pocket has faded.

The flap is `preserve-3d` with two `backface-visibility: hidden` faces inside the envelope's perspective (`1.5 W`, so the turn looks the same at every size). Fading targets the faces, never the flap, because opacity on the flap itself would flatten its 3D.

## Timeline

All values are in `TIMING` in `timeline.js`, in seconds from the tap:

| Time (s) | What happens |
| --- | --- |
| 0–0.12 | Press: the envelope dips, the hint fades, the seal compresses |
| 0.12–0.97 | Pull-back: from full screen to working size (`power2.inOut`) |
| 0.6–1.15 | The seal lifts (grows, its shadow drops away), turns 6° and moves aside (`power2.out`). It falls away from 1.2. |
| 0.6–1.75 | The tassel trails the seal and swings with a diminishing swing |
| 0.95–1.55 | The cord's freed ends draw back toward the edges, droop and fade |
| 1.45–2.45 | The flap turns 180° about its top hinge (`power2.inOut`). The front darkens, the inside brightens, and its shadow crosses the pocket. |
| 2.6–3.85 | The card slides up out of the pocket and slightly toward the viewer (`power3.out`). The pocket masks it. |
| 3.75–4.65 | The envelope dissolves; the card comes to the centre at reading size |
| 3.95–4.95 | Text appears in order: symbol, heading, name, date, details |
| 5.45–6.35 | Hand-over: the card grows past the screen edges and the layer fades as the hero's entrance plays |

Positions are read when each phase starts, so a resize mid-opening still lands correctly.

The spec's 3.4–4.5 s hand-over was stretched to about 6.4 s in total: the card's text needs time to be read, and the pull-back from full screen adds about a third of a second at the start. Shorten `handover.at` to tighten it.

## Testing notes

- In development (`import.meta.env.DEV`), the running timeline is exposed as `window.__envelopeTimeline`, so a script can `pause()` and `seek(t, false)` to exact moments. The production build does not include it.
- Its methods return the timeline itself. Wrap calls in `void` when evaluating them from Playwright, or the harness hangs trying to serialise it.
- Automated page tests must open the envelope first: click `.envelope-open` and wait for `.envelope-intro` to detach.
