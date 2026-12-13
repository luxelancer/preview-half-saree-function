# Source art

Full-size originals behind files in `public/`. Vite publishes only `public/`, so nothing here is ever deployed or downloaded by guests.

| Original | Web file it makes | Made by |
| --- | --- | --- |
| `family-portrait-original.jpg` (6048 × 4024) | `public/art/family-portrait.webp` (1920 px) and `family-portrait-2560.webp` | `tools/bake_web_assets.py` |
| `vinayaka-original.png` | `public/art/vinayaka-line.webp` (the drawn hero Vinayaka) | `tools/bake_web_assets.py` |
| `countdown-reference.webp` (the supplied countdown artwork) | `public/art/countdown-emblem.webp` | `tools/bake_web_assets.py` |
| `invitation-music-original.mp3` | `public/invitation-music.mp3` | `tools/bake_web_assets.py` copies the MP3 unchanged. On replacement, refresh the SHA-256 prefix in `src/useInvitationMusic.js` and check the loop overlap. |
| `mango-branch.webp` | `public/art/mango-branch-soft.webp` | `tools/bake_textures.py` |
| `invitation-favicon.png` | `public/favicon.ico` and `public/apple-touch-icon.png` | `tools/bake_web_assets.py` |
| `fonts/akaya-telivigala-telugu-400-original.woff2` (Fontsource 5.3.1, Telugu subset) | `src/fonts/akaya-telivigala-telugu-400.woff2`, with a final virama after a stacked consonant (న్స్) placed on the base letter | `tools/fix_akaya_font.py` (needs `pip install fonttools brotli uharfbuzz`) |

Replace an original and rerun its tool from the project root to update the site.
