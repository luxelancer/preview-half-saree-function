# Handoff
2026-12-14 12:19 +05:30 | main 43e12cd before release commit | Local work completed
Release scroll fix. src/main.jsx batches panel reads and removes moving glint, src/style.css keeps carving highlights fixed and water/glow animated. No orphan files confirmed. Client content unchanged.
Build and diff checks passed. Production data, .htaccess and both calendars checked. Headless Chrome 1440x900 149/157 callbacks per 2.6s vs 53–54 baseline, p95 17ms. Six widths 320–1440, both languages, motion settings, panel fit, navigation links, gallery open/close passed. Prior mobile simulation showed a brief first-scroll stall. Physical phones and Safari unverified.
User requested GitHub push. Next verify origin/main and public bundle after push.
