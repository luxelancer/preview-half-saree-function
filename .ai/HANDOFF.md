# Handoff

- Updated 2026-12-12 12:34:56 UTC
- completed on main at b550d0463a7f68f12fc4e0228a6d83176e21fddd
- Preserve the pending footer flower, family photo and mask timing changes.

## Objective and acceptance

Move the shared language and music control down onto the hero parchment. Keep it clear of the garlands, pole and invitation copy on mobile and desktop.

## Verification and next action

Control group moved down onto the parchment with responsive top and right offsets in src/style.css. Existing pending footer work is preserved. Final Vite production build passed. Chrome verified the placement below the valance and clearance from the right garland at ten widths including portrait and landscape phones, tablets and desktop. Language and music controls passed interaction checks. git diff --check passed. Changes remain local.
