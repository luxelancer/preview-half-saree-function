# Decisions

## Static invitation and centralized event data

Keep one Vite-built React application and a shared JSON source for event metadata and translations. This supports bilingual updates on a static host without a database, authenticated API, or guest records. Format zoned dates in the browser.

## Calendar files at build time, plus a Google link

Write one `.ics` file per language at build time, holding the ceremony with its end time and a 2-hour reminder (the Haldi is on the page but not offered for calendars). A real file served as `text/calendar` lets iPhones open it straight into Calendar and works in in-app browsers, where a download made in the page is unreliable. The Google Calendar app on Android cannot import `.ics` files, so the ceremony also gets a Google Calendar template link built in the browser. As a trade-off, swapping `dist/data.json` without a rebuild leaves the calendar files on the old dates.

## Preserve a basic gallery without JavaScript

Render the Telugu gallery fallback at build time with the same mosaic component used by the live gallery. This shares the photo order and tile markup while leaving interactive viewing to the client.

## Repository-owned handoff

Keep one canonical `AGENTS.md` and a `CLAUDE.md` import. Keep the active checkpoint separate from durable context, decisions, and backlog so startup reads stay short. The working tree and Git history carry the implementation. Files from an uncommitted checkpoint need to travel with the working tree when moving to another checkout.

## Lotus envelope

The approved lotus envelope uses responsive CSS layers and a shared SVG flap curve. The live hero lifts through the pocket to avoid duplicating the invitation in a separate card. Keep the English opening hint and hand, localized button name and reduced-motion shortcut. See [the envelope guide](../src/envelope/README.md).

## Scroll effects move layers, never restyle them

Scroll-synced effects write only transforms (or the individual `scale`/`translate` properties) on a few composited elements, never CSS custom properties on ancestors, and they never measure many elements per frame. A custom property set on `.schedule-sequence` restyled about 1,300 elements a frame and made phones drop to about 10 fps. Blends and filters that would run under animation are baked into images where the result is static (`tools/bake_textures.py`). The panel colour flow trails the scroll and settles off screen, so a resting screen shows only finished colours.

## Load in the order the guest sees things

The sealed envelope's artwork loads alone: the page mounts only once it is ready (or has failed). The hero's picture is then requested first at high priority, and everything below the hero mounts once the hero's pictures are ready (or when the opening ends). The opening waits up to 20 seconds for the hero. Music starts as the hero rises. Only the hero layer and panel pattern for the current screen are drawn, so only they download. Originals live in `source-art/` (never deployed) and `tools/bake_web_assets.py` makes the web-sized files from them.

## Security headers and caching (Hostinger and Vercel)

`public/.htaccess` (Apache or LiteSpeed, such as Hostinger) and `vercel.json` set the same rules and must stay alike. They set a strict same-origin Content Security Policy (no inline or third-party scripts; inline styles allowed for React and GSAP), frame denial, `nosniff`, a strict referrer policy, a closed permissions policy and HSTS. Hashed build assets are cached for a year as immutable; art, envelope, gallery and music for a day with a week of stale-while-revalidate, so a replaced image reaches everyone within a day. The page, `data.json` and the calendar files are revalidated on every visit. On Hostinger every response also carries `no-transform`, so its CDN does not resize, re-encode or minify the files, and the page, `data.json` and calendar files carry `X-LiteSpeed-Cache-Control: no-cache`, so its server cache never serves an old copy; the redirect to HTTPS also reads `X-Forwarded-Proto` to avoid a loop behind the CDN.
