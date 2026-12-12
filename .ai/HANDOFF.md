# Handoff

- Updated 2026-12-12 12:27:56 UTC
- completed on main at 7ad29adadabf213a9955595798e91f8ff368db1f
- Includes pending and previously verified family portrait size and mask changes.

## Objective and acceptance

Loop the background song after it starts. Preserve envelope-triggered playback and pause/resume. Build, verify the loop in Chrome, then commit and push together with the pending family portrait updates.

## Verification and next action

Production build passed. Instrumented Chrome verified audio remained audible after crossing the track boundary at an accelerated test rate. Verified envelope timing, reduced-motion opening, direct-link manual play, language switching and pause/resume without restarting the source. The pending portrait refinements were previously checked at five widths and in reduced motion. Next commit the reviewed files and push to origin/main.
