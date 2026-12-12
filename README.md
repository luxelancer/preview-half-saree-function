# Geethanvitha’s Pattu Voni invitation

Independent React + Vite static website based on the supplied Telugu invitation. No backend, analytics or guest-data collection.

`npm ci && npm run dev` runs locally. `npm run build` builds the static `dist/` directory. The WebP illustrations in `public/art/` were created for this invitation, not taken from the supplied composition.

Edit `public/data.json` for both languages, the dates and the Maps pin. Use ISO timestamps with an offset for `event.start`, `event.end`, `event.haldiStart` and `event.haldiEnd`, and a matching IANA time zone for display. The page, calendar, countdown and browser metadata use this data. The English venue and address supply Maps and calendar location.

Save to calendar offers a Google Calendar link for each event and a calendar file holding both. The build writes that file from `data.json` as `invitation-te.ics` and `invitation-en.ics`; a real file lets iPhones add the events straight to Calendar. Rebuild after changing event data or share copy so the calendar files and preview metadata stay in sync.

The HTML includes bilingual link preview copy from `data.json` and the landscape `public/art/invitation-preview.jpg` image. Vercel's production domain supplies the absolute preview URLs at build time. Set `SITE_URL` to the full public origin when building for another host or a specific domain.

The page opens with a sealed envelope that the guest taps to open. It uses GSAP, so run `npm ci` again after pulling this change. Its copy is under `envelope` in each language in `data.json`, its timings are in `src/envelope/timeline.js`, and [src/envelope/README.md](src/envelope/README.md) explains the layers, states and timeline. A link to a section such as `/#ceremony` skips the envelope.

Full-size originals (the family portrait, the Vinayaka drawing, the music, the favicon and a few pictures) live in `source-art/`, which is never deployed. To replace one, swap the original and run `python3 tools/bake_web_assets.py` (see [source-art/README.md](source-art/README.md)); the site only ships the web-sized results.

`vercel.json` sets the security headers (a strict same-origin Content Security Policy, frame denial, HSTS and others) and caching: hashed build files for a year, art and music for a day. The page loads in the order guests see it: the envelope first, then the hero, then the rest, with smaller envelope artwork on slow connections.
