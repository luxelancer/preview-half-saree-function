# Geethanvitha’s Pattu Voni invitation

Independent React + Vite static website based on the supplied Telugu invitation. No backend, analytics or guest-data collection.

`npm ci && npm run dev` runs locally. `npm run build` builds the static `dist/` directory. The WebP illustrations in `public/art/` were created for this invitation, not taken from the supplied composition.

Edit `public/data.json` for both languages, the dates and the Maps pin. Use ISO timestamps with an offset for `event.start`, `event.end`, `event.haldiStart` and `event.haldiEnd`, and a matching IANA time zone for display. The page, calendar, countdown and browser metadata use this data. The English venue and address supply Maps and calendar location.

Save to calendar offers a Google Calendar link for each event and a calendar file holding both. The build writes that file from `data.json` as `invitation-te.ics` and `invitation-en.ics`; a real file lets iPhones add the events straight to Calendar. On a static host you can replace `dist/data.json` and refresh without rebuilding, but rebuild after changing a date, time or venue so the calendar files match. Keep the source copy in sync for future builds. Link preview crawlers that skip JavaScript only see the generic title.

The page opens with a sealed envelope that the guest taps to open. It uses GSAP, so run `npm ci` again after pulling this change. Its copy is under `envelope` in each language in `data.json`, its timings are in `src/envelope/timeline.js`, and [src/envelope/README.md](src/envelope/README.md) explains the layers, states and timeline. A link to a section such as `/#ceremony` skips the envelope.
