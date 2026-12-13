# Geethanvitha’s Pattu Voni invitation

Independent React + Vite static website based on the supplied Telugu invitation. No backend, analytics or guest-data collection.

`npm ci && npm run dev` runs locally. `npm run build` builds the static `dist/` directory. The WebP illustrations in `public/art/` were created for this invitation, not taken from the supplied composition.

Every client and event detail lives in `public/data.json`, and no code or HTML holds any: edit it for both languages (names, family, venue, copy), the dates, the Maps pin, the gallery, the footer family portrait (`portrait`: its photo files, size and description) the link preview (`share`: the welcome line and the preview picture with its size and description) and the credits at the foot (`credits`, optional: each entry has its words, a name, an optional link for the name, an optional gold `underline` and an optional Instagram link; `"show": false` hides an entry, and with none shown or no `credits` the line disappears). Use ISO timestamps with an offset for `event.start`, `event.end` and `event.haldiStart`, and a matching IANA time zone for display. The page, calendar, countdown and browser metadata use this data. The English venue and address supply Maps and calendar location.

Save to calendar offers the ceremony as a Google Calendar link and as a calendar file; the Haldi is not offered. The build writes that file from `data.json` as `invitation-te.ics` and `invitation-en.ics`; a real file lets iPhones add the event straight to Calendar. Rebuild after changing event data or share copy so the calendar files and preview metadata stay in sync.

The build writes the page title (both languages, from the copy) and the link preview (the welcome line and the picture in `share`) into the HTML from `data.json`. Link previews need the picture's full address, so set `share.url` in `data.json` to the invitation's address (`https://…`) before building; the build warns while it is empty. A `SITE_URL` set for the build overrides it, and on Vercel the production domain is used when neither is set.

The sealed envelope opens on tap or keyboard activation. See [the envelope guide](src/envelope/README.md) for artwork, bilingual copy and timing. Section links skip the envelope.

Full-size originals (the family portrait, the Vinayaka drawing, the music, the favicon and a few pictures) live in `source-art/`, which is never deployed. To replace one, swap the original and run `python3 tools/bake_web_assets.py` (see [source-art/README.md](source-art/README.md)); the site only ships the web-sized results.

`public/.htaccess` (copied to `dist/`, for Hostinger and other Apache or LiteSpeed hosts) and `vercel.json` (for Vercel) set the same security headers (a strict same-origin Content Security Policy, frame denial, HSTS and others) and caching: hashed build files for a year; art and music for a day; the page, `data.json` and the calendar files checked on every visit. Keep the two alike. The page loads in the order guests see it: the envelope first, then the hero, then the rest, with smaller envelope artwork on slow connections.

## Hosting on Hostinger

Host the invitation at the root of a domain or subdomain (the files are addressed from `/`). Deploy it as a Node.js web app from GitHub, which builds `main` and serves the result: framework Vite, branch `main`, install command `npm ci`, build command `npm run build`, output directory `dist`, Node 22 (Vite 7 needs 20.19 or later; see `.nvmrc` and `engines` in `package.json`). Each push to `main` then rebuilds and redeploys the site. Do not use hPanel's plain Git deployment, which copies the repository into `public_html` without building it and shows a blank page.

Link previews need the invitation's address. Until it is decided, leave `share.url` empty; once it is, set `share.url` in `data.json` or the environment variable `SITE_URL` in the app's settings, and redeploy. A manual upload works too: `npm ci && npm run build` and upload the contents of `dist/`, the hidden `.htaccess` included, into `public_html`.

`.htaccess` (built into `dist/`) handles what Hostinger would otherwise decide on its own: it redirects to HTTPS (also behind its CDN), serves `index.html` rather than a placeholder or folder listing, gives the calendar files the `text/calendar` type, marks every file `no-transform` so the CDN's image optimisation and minification leave the artwork and code as built, and keeps Hostinger's server cache from holding an old copy of the page, `data.json` or the calendar files. Turn on SSL for the domain in hPanel; leave hotlink protection off so link previews can load the picture. After replacing art, gallery photos or music under the same name, purge the CDN cache in hPanel if the change must show before the one-day cache ends.
