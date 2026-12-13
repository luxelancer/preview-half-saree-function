# Handoff

2026-12-13 11:35 +05:30 main 59f2fb3. Inherited foreground playback edits in src/useInvitationMusic.js and .ai/CONTEXT.md.
Replace both source and served music with supplied MP3, avoid stale playback and verify looping and foreground controls.
Completed music replacement and foreground playback in src/useInvitationMusic.js. Both MP3s match input, tools/bake_web_assets.py preserves the file. Pre-commit checks passed again: npm run build, git diff --check, Chrome Web Audio (loop boundary, delayed loading, simulated focus and visibility, mute and page exit). No physical mobile or listening test. Next verify remote main after requested push.
