# Decisions

## Static invitation and centralized event data

Keep one Vite-built React application and a shared JSON source for event metadata and translations. This supports bilingual updates on a static host without a database, authenticated API, or guest records. Format zoned dates in the browser.

## Calendar files at build time, Google links per event

Write one `.ics` file per language at build time, holding the Haldi and the ceremony with end times and a 2-hour reminder. A real file served as `text/calendar` lets iPhones open it straight into Calendar and works in in-app browsers, where a download made in the page is unreliable. The Google Calendar app on Android cannot import `.ics` files, so each event also gets a Google Calendar template link built in the browser. As a trade-off, swapping `dist/data.json` without a rebuild leaves the calendar files on the old dates.

## Preserve a basic gallery without JavaScript

Render the Telugu gallery fallback at build time with the same mosaic component used by the live gallery. This shares the photo order and tile markup while leaving interactive viewing to the client.

## Repository-owned handoff

Keep one canonical `AGENTS.md` and a `CLAUDE.md` import. Keep the active checkpoint separate from durable context, decisions, and backlog so startup reads stay short. The working tree and Git history carry the implementation. Files from an uncommitted checkpoint need to travel with the working tree when moving to another checkout.
