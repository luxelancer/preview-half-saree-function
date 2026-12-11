# Geethanvitha’s Pattu Voni invitation

Independent React + Vite static website based on the supplied Telugu invitation. No backend, analytics or guest-data collection.

`npm ci && npm run dev` runs locally. `npm run build` builds the static `dist/` directory. The WebP illustrations in `public/art/` were created for this invitation, not taken from the supplied composition.

Edit `public/data.json` for both languages, the date and the Maps pin. Use an ISO timestamp with an offset for `event.start` and a matching IANA time zone for display. The page, calendar, countdown and browser metadata use this data. The English venue and address supply Maps and calendar location. On a static host you can replace `dist/data.json` and refresh without rebuilding. Keep the source copy in sync for future builds. Link preview crawlers that skip JavaScript only see the generic title.
