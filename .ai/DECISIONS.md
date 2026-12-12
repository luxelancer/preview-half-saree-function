# Decisions

## Static invitation and centralized event data

Keep one Vite-built React application and a shared JSON source for event metadata and translations. This supports bilingual updates on a static host without a database, authenticated API, or guest records. Generate calendar downloads and format zoned dates in the browser.

## Preserve a basic gallery without JavaScript

Render the Telugu gallery fallback at build time with the same mosaic component used by the live gallery. This shares the photo order and tile markup while leaving interactive viewing to the client.

## Repository-owned handoff

Keep one canonical `AGENTS.md` and a `CLAUDE.md` import. Keep the active checkpoint separate from durable context, decisions, and backlog so startup reads stay short. The working tree and Git history carry the implementation. Files from an uncommitted checkpoint need to travel with the working tree when moving to another checkout.
