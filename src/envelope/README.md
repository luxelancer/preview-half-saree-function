# Envelope opening

A full-screen layer over the invitation. The guest sees a sealed burgundy envelope filling the screen, taps it (or presses Enter or Space on it), and watches it open. The seal lifts off, the cord loosens, the flap turns open and the card slides out and comes forward with its text. The card then grows into the page and the hero's own entrance plays. The sequence is a GSAP timeline driven by real layers; there is no video or GIF.

| File | Role |
| --- | --- |
| `EnvelopeIntro.jsx` | Component: geometry, loading and decoding, states, the button, and the card's live text. |
| `timeline.js` | `TIMING` and `IDLE` (every time and ease), plus `idleTimeline`, `openingTimeline` and `gentleTimeline`. |
| `envelope.css` | Layer placement in envelope units, shadows, the card, the hint, and the hero hold while the envelope is up. |
| `public/envelope/*.webp` | The layers: a full-size set and a `-sm` half-size set for phones. |
| `tools/envelope_assets.py` | Rebuilds those layers from the supplied artwork (see below). |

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

Fifteen PNGs were supplied. All have real alpha; interiors sit at about 99% opacity, and `tools/envelope_assets.py` makes them fully opaque while keeping soft edges.

| Layer | Source (upload id) | Treatment |
| --- | --- | --- |
| Back panel `envelope-back` | Liner `d50bfbe3` | Plain velvet from the liner's lower area (its ornaments avoided), filling the pocket's box. It darkens toward the top like the inside of an envelope. The alpha is the pocket outline plus a full top half. |
| Front pocket `envelope-pocket` | Pocket front `51debfee` (`e79031ab` is identical) | Cropped to its outline. It defines the envelope box: 1400 × 913. |
| Flap front `flap-front` | Top flap `a7470012` | Cropped and scaled to the pocket width; it is 446px tall at the 1400 size. |
| Flap inside `flap-back` | Flap outline + liner `d50bfbe3` | The flap outline flipped (tip up, as seen when open), filled with liner velvet, with the flap's own gold rim and the liner's lotus ornament. The ornament is cut out by colour (gold has a high green channel; the velvet does not), with its diagonal border masked off. |
| Cord `gold-cord` | Rope with bow `add0a811` | 436px of the rope's straight run, which is exactly 16 braid repeats (27.25px each), so it tiles without a seam. It is drawn as two strands meeting under the seal. |
| Seal `wax-seal` | Lotus seal `0e5c982c` | Cropped. |
| Tassel `gold-tassel` | Tassel `de23bdaa` | Cropped. It hangs from behind the seal. |

**Not used:**

- The side flaps (`2129422f`, `e105151b`, `fe14a30a`, `26f38abc`). This is a pocket-style envelope, not a gatefold, so there are no side panels to open.
- The second top-flap design (`4e763806`).
- The sleeve renders (`6ba7a3ef`, `8253e869`). They don't register pixel-for-pixel with the pocket, so the pocket front and a derived back panel were used instead.
- The rope's bow.
- The closed reference image (`fba68a67`). It was used only to check the assembly; its elephant seal exists nowhere else as a separate asset.

**Missing, and how it was handled:**

- **Invitation card:** none was supplied, so the card is built in CSS. It is ivory paper with a light plaster grain, a double gold rule, the existing `/art/vinayaka-brass.webp`, and live text.
- **Sound:** no audio was supplied, so there is no sound and no mute control. To add sound, play a licensed file from `open()` after the tap, and add a visible mute toggle.

**Rebuilding the layers:** put the original PNGs in a folder as `<id>-image.png` (for example `d50bfbe3-image.png`) and run:

```
python3 tools/envelope_assets.py <that folder> public/envelope
```

It needs Pillow and NumPy.

## Coordinate system and layering

The envelope has two states, set by `measure()`.

**Sealed.** The envelope is as large as the screen allows without cropping or stretching. It touches the screen edges along one axis, exactly (0px), and is centred along the other. The remaining strips come from the artwork's shape (1400 × 913, about 1.53 : 1) differing from the screen's, and they show the plaster background. Only cropping or stretching could remove them.

On tall screens (portrait phones and tablets), the envelope is shown turned on its side, top edge to the right, wherever that makes it more than 8% larger. A landscape envelope there would fill under a third of the screen. `.tassel-hang` turns the other way, so the tassel still hangs straight down. Set `TURN_ON_TALL_SCREENS = false` in `EnvelopeIntro.jsx` to keep it upright.

The hint sits in the space below the envelope when there is at least 64px. Otherwise it is a small frosted pill over the envelope's lower edge (`data-hint="below"` or `"over"`).

**Working.** On the tap, the envelope pulls back to a working size and turns upright if it was turned. The working size is the smallest of 90% of the usable width, 800px, and half the usable height, sitting slightly below centre inside the safe areas, so the opened flap above it and the card fit.

The layers are laid out at the sealed (largest) size, and the pull-back is a GSAP `scale` on `.env`. So the sealed envelope is drawn at full resolution, and the motion only ever shrinks it. The source artwork is about 1,460px wide, so on screens wider than that (and on high-density displays) the sealed envelope is drawn somewhat above its native size. Its proportions are always kept.

All layers live in `.env`, a box of `--W × --H` with `H = W × 913/1400`. Positions are fractions of W and H from the artwork:

| Element | Position |
| --- | --- |
| Flap | 0.4885 H tall, hinged at the top edge |
| Cord | Centred at 0.482 H |
| Seal | 0.16 W wide, centred at 0.5 W, 0.482 H |
| Tassel | 0.0937 W wide, top 0.0898 H below the seal centre |
| Card in the pocket | 0.07 W, 0.14 H, 0.86 W × 0.80 H |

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
| 0.12–0.97 | Pull-back: from full screen to working size, turning upright if it was turned (`power2.inOut`) |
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
