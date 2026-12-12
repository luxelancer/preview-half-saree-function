# Handoff

- Last updated: 2026-12-12 13:05 IST (UTC+05:30)
- Status: completed and committed locally on `main` (not pushed)
- Branch and checkpoint base: `main` at `f055a65` (gallery motion). Find the commit carrying this snapshot with `git log -1 --format=%H -- .ai/HANDOFF.md`.

## Objective and acceptance

Fix audit items 2 and 3, as the user asked:

- **Calendar:** save both the Haldi and the ceremony, with end times, venue, Maps pin and a reminder. Make saving work on iPhone, on Android (where the Google Calendar app cannot import `.ics` files) and in in-app browsers.
- **Telugu copy:** the venue should read ఏ కన్వెన్షన్స్ (no zero-width non-joiner, long ఏ). The 4 PM Haldi should use సాయంత్రం, not CLDR's మధ్యాహ్నం.

## What changed

- `public/data.json`:
  - Added `event.end` and `event.haldiEnd`. These are assumed times, 12–3 PM for the ceremony and 4–6 PM for the Haldi; the user should confirm them.
  - Added `calendarGoogle` and `calendarFile` labels in both languages, and corrected the Telugu venue.
- `src/event.js`:
  - Telugu day parts come from a local hour table: ఉదయం from 5, మధ్యాహ్నం from 12, సాయంత్రం from 16, రాత్రి from 19.
  - `calendarEvents` builds per-language entries. `calendarFile` writes several VEVENTs with DTEND, DESCRIPTION and a `-PT2H` VALARM, CRLF line endings and 75-octet folding. `googleCalendarUrl` and `calendarPath` were added.
- `vite.config.js`: a `calendar-files` plugin writes `invitation-te.ics` and `invitation-en.ics` at build time and serves them in development. `vercel.json` sets `text/calendar` for `*.ics`.
- `src/main.jsx` and `src/countdown.css`: Save to calendar is now a disclosure button with `aria-expanded` that closes on Escape or an outside tap. It lists a Google Calendar link per event and the `.ics` file for both. The old blob download was removed.
- README, `.ai/CONTEXT.md` and `.ai/DECISIONS.md` were updated. Swapping `dist/data.json` without a rebuild now leaves the `.ics` files on the old dates.

## Verification

- Build passed. Both `.ics` files parse with Python `icalendar`: times are correct in IST, the reminder is 2 hours before, Telugu unfolds intact, lines use CRLF and none exceeds 75 octets.
- `vite preview` and the dev server both serve the files as `text/calendar`.
- Playwright with Chromium at 320 (Telugu), 390 (English) and 1440 (Telugu):
  - The Haldi card shows సాయంత్రం and the venue shows ఏ కన్వెన్షన్స్.
  - The menu opens, closes on Escape (focus returns) and closes on an outside tap.
  - The Google link parameters (dates, text, details, location, ctz) are correct.
  - No overflow and no console errors.
- Not verified: real iPhone and Android devices, WhatsApp's in-app browser, and Safari or Firefox.

## Next action

The user should confirm the end times, push, and test Save to calendar on an iPhone and an Android phone.
