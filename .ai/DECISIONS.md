# Decisions

## Static invitation and centralized event data

Keep one Vite-built React application and a shared JSON source for event metadata and translations. This supports bilingual updates on a static host without a database, authenticated API, or guest records. Format zoned dates in the browser.

## Calendar files at build time, Google links per event

Write one `.ics` file per language at build time, holding the Haldi and the ceremony with end times and a 2-hour reminder. A real file served as `text/calendar` lets iPhones open it straight into Calendar and works in in-app browsers, where a download made in the page is unreliable. The Google Calendar app on Android cannot import `.ics` files, so each event also gets a Google Calendar template link built in the browser. As a trade-off, swapping `dist/data.json` without a rebuild leaves the calendar files on the old dates.

## Preserve a basic gallery without JavaScript

Render the Telugu gallery fallback at build time with the same mosaic component used by the live gallery. This shares the photo order and tile markup while leaving interactive viewing to the client.

## Repository-owned handoff

Keep one canonical `AGENTS.md` and a `CLAUDE.md` import. Keep the active checkpoint separate from durable context, decisions, and backlog so startup reads stay short. The working tree and Git history carry the implementation. Files from an uncommitted checkpoint need to travel with the working tree when moving to another checkout.

## Envelope from layers, not video

The opening is built from the supplied artwork as separate layers in one coordinate system, animated by a single GSAP timeline, rather than as a video or GIF. That keeps it sharp at every size, lets the card carry live bilingual text, and lets the timing be tuned in `timeline.js`. The envelope is pocket-style. The artwork is drawn in eight shapes, and the one closest to the screen's proportions is used and stretched the last little way, so the envelope covers any screen exactly, edge to edge, with its own edges visible and without cropping or turning it on its side. It stays full screen while it opens, and the card opens to fill the screen. No card or sound assets were supplied: the card is built in CSS around the existing Vinayaka art, and there is no sound.

The layer must never block the invitation. If the artwork fails, takes more than 12 seconds or the timeline throws, the layer hands over at once; reduced motion gets a half-second fade; a link to a section skips it; and `<main>` is `inert` only while the envelope is up.

## Scroll effects move layers, never restyle them

Scroll-synced effects write only transforms (or the individual `scale`/`translate` properties) on a few composited elements, never CSS custom properties on ancestors, and they never measure many elements per frame. A custom property set on `.schedule-sequence` restyled about 1,300 elements a frame and made phones drop to about 10 fps. Blends and filters that would run under animation are baked into images where the result is static (`tools/bake_textures.py`). The panel colour flow trails the scroll and settles off screen, so a resting screen shows only finished colours.
