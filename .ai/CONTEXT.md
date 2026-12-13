# Project context

## Purpose and requirements

This is a bilingual Telugu and English static Pattu Voni invitation. Guests can read the event schedule and venue, open Maps, add both events to Google Calendar or another calendar, see a countdown, and browse portraits. Telugu is the default language. Every page load starts in Telugu. English can be selected during the visit. The application has no backend, database, analytics, or guest-data collection.

## Architecture and entry points

| Location | Role |
| --- | --- |
| `index.html`, `src/main.jsx` | HTML shell and React 19 entry point. Fetches `/data.json`, prepares copy, and renders the invitation. The page mounts in stages behind the envelope (envelope artwork, then the hero, then everything below it); `PageEffects` holds the scroll effects. |
| `src/english.css` | English typography tokens and local Fontsource WOFF2 faces for Marcellus, Tangerine and Lora. Licenses live in `public/font-licenses`. Keep Telugu styles separate. |
| `src/FamilyPortrait.jsx` | The footer family portrait in a soft, irregular frame that moves slowly like jelly and opens as it scrolls into view (an SVG clip path drawn each frame while on screen; still with reduced motion). |
| `src/fonts/`, `tools/fix_akaya_font.py` | The Telugu face, Akaya Telivigala, repaired so a final virama after a stacked consonant (న్స్, ప్స్) sits on the base letter; the stock font draws it to the right of the cluster. The tool rebuilds it from `source-art/fonts`; every other cluster shapes exactly as before. |
| `src/useInvitationMusic.js`, `public/invitation-music.mp3` | The opening tap prepares Web Audio (and, on fast connections, starts the download at low priority). The hero lift starts continuous music that the hero control can pause and resume. Direct section links require manual play. |
| `public/data.json`, `src/event.js` | Every client and event detail (nothing is written into code or HTML): content for both languages, event data, gallery metadata, the footer family portrait (`portrait`) and the link preview (`share`). Formats schedules via `Intl` (Telugu day parts come from a local table), supplies countdown values, and builds the calendar entries, `.ics` text and Google Calendar links. |
| src/haldi.css, src/main.jsx, public/art/haldi-*.webp | Haldi shares the schedule heading’s plaster background and uses mirrored mango and marigold corners with independently swaying jasmine strands and bells, a right-side lamp, a scalloped saffron card and a seated girl with SVG eyelids. Reduced motion keeps her still. |
| `src/ScheduleWave.jsx`, `src/style.css`, `src/countdown.css`, `tools/bake_lotus_border.py` | The gold lotus border between the event sections (`public/art/lotus-border.webp`, a seamless tile cut by the tool) with the temple bells, bell motion, responsive layout, and countdown styles. |
| `src/Akshinthalu.jsx`, `src/akshinthalu.css` | Falling akshinthalu and click or tap spills that start after the envelope closes or on direct section links. |
| `src/panelPattern.js`, `src/panelPatternShapes.js`, `tools/bake_panel_pattern.py`, `public/art/panel-pattern-*.webp`, `public/art/panel-glint-*.webp` | The peacock-and-lotus carving on the ceremony panel, always shown whole: fourteen shapes from 1:3 to 7:3 (the five supplied ones plus in-between shapes the tool makes by content-aware stretching, which lengthens only the plain centre and the drape), the one closest to the panel used, fitted between the panel's two borders (never under them, never faded, never enlarged past the panel). The panel's details are placed in the pattern's empty centre so that no text touches the carving: the panel may grow (so a taller shape fits), long body lines wrap, and only as a last resort a heading or block is made slightly smaller. The carving is blended onto the still panel colour; the moving liquid colour lies over it as a see-through tint, because phone graphics chips blend wrongly across a moving layer. The tool rebuilds the layers and shapes from the supplied pictures, or only the in-between shapes (`--derive`). |
| `src/EditorialGallery.jsx`, `src/gallery.css`, `vite.config.js` | Gallery, dialog viewer, and build-time Telugu gallery fallback for browsers without JavaScript. `vite.config.js` also writes `invitation-te.ics` and `invitation-en.ics` at build time and serves them in development. |
| src/envelope/EnvelopeIntro.jsx, envelope.css, public/envelope/lotus/ | Lotus envelope with swaying tassel. CSS lifts the live hero between backing and pocket. See src/envelope/README.md. |
| `public/art/`, `public/gallery/` | Local invitation art and photo assets. Paths are served from the site root. |
| `source-art/`, `tools/bake_web_assets.py`, `tools/bake_textures.py` | Full-size originals that are never deployed (the family portrait, the Vinayaka drawing, the countdown artwork, the music, the mango branch, the favicon) and the tools that make the web-sized files in `public/` from them. |

## Conventions and integrations

- Use an ISO date/time with an explicit offset and a matching IANA zone. Keep event data in the source JSON and both languages consistent. The Maps pin is an outbound link. No signing keys, API credentials, or database migrations are required by the checked-in app.
- Preserve the invitation's established visual theme. Fit borders, portraits, and decorations to the screen, keep faces visible, and honor reduced-motion preferences. Keep approved layouts and unrelated sections intact for targeted changes.
- Vite 7 builds `dist/` for static hosting. Deployment configuration exists in `vercel.json` (region, security headers, caching, calendar file type) and `.openai/hosting.json`. The active production host, deployment workflow, and deployed revision were outside the repository assessment.
- The [README](../README.md) documents setup, content edits, and static publishing. Vite writes the bilingual page title, the welcome copy and the share image from `data.json` into the static HTML for link previews. Use the [handoff](HANDOFF.md) for local work that may be newer than Git HEAD.
