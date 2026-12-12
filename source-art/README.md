# Source art

Full-size originals behind files in `public/`. Vite publishes only `public/`, so nothing here is ever deployed or downloaded by guests.

| Original | Web file it makes | Made by |
| --- | --- | --- |
| `family-portrait-original.jpg` (6048 × 4024) | `public/art/family-portrait.webp` (1920 px) and `family-portrait-2560.webp` | `tools/bake_web_assets.py` |
| `vinayaka-original.png` | `public/art/vinayaka-line.webp` (the drawn hero Vinayaka) | `tools/bake_web_assets.py` |
| `family-brush.png`, `family-sweep.png` | `public/art/family-brush.webp`, `family-sweep.webp` (the portrait's masks) | `tools/bake_web_assets.py` |
| `countdown-reference.webp` (the supplied countdown artwork) | `public/art/countdown-emblem.webp` | `tools/bake_web_assets.py` |
| `invitation-music-original.mp3` (320 kb/s) | `public/invitation-music.mp3` (128 kb/s) | `tools/bake_web_assets.py` (needs ffmpeg) |
| `mango-branch.webp` | `public/art/mango-branch-soft.webp` | `tools/bake_textures.py` |

Replace an original and rerun its tool from the project root to update the site.
