# Geethanvitha's Half Saree Ceremony — complete React source

The project is a standalone static React + Vite site. It does not require a backend, API keys or a ChatGPT Sites account to run locally.

## Run locally (Windows, macOS or Linux)

1. Install Node.js 22.12+ (Node.js 24 also works).
2. Extract the ZIP. Open a terminal in the `Half Saree Invitation` folder, where `package.json` is.
3. Run these commands, then open the local address printed by Vite:

   ```sh
   npm ci
   npm run dev
   ```

## Build and edit

- `npm run build` builds the static site into `dist/`. For a standalone host, upload the contents of that folder to the website's document root. `npm run preview` previews the build locally.
- `src/main.jsx` contains the React layout and interaction logic; `src/style.css` contains the responsive styling and animations.
- Edit `public/data.json` for both languages, the date and the Maps pin. Use an ISO timestamp with an offset for `event.start` and a matching IANA time zone for display. The page, calendar, countdown and browser metadata use this data. The English venue and address supply Maps and calendar location. On a static host you can replace `dist/data.json` and refresh without rebuilding. Keep the source copy in sync for future builds. Link preview crawlers that skip JavaScript only see the generic title.
- `public/art/` includes all artwork used by the site. The Akaya Telivigala and Cormorant Garamond fonts are installed by `npm ci` and bundled locally by Vite.
- `.openai/hosting.json` is the original Sites hosting manifest; it is not required on a different host. The existing private Site is unaffected by this export.
