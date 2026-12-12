# Handoff

- Updated 2026-12-12 IST (UTC+05:30)
- Branch `main`, based on `4516694` (Codex's akshinthalu commit). This snapshot covers the five commits that follow it: the audit and handoff commit, the envelope sizing commit, the panel carving and bells commit, the panel spacing and scroll fix, then the event name, headings and Telugu font repair.
- Status: completed. Ready for client handoff once the owner applies the two manual steps under "Before going live".

## Objective

Audit Codex's six commits, then make the invitation fast and smooth on every device and network, remove unused files and code, and make it ready for a secure client handoff. Then refine the envelope: a smaller seal and tassel on large screens, the lotus above the seal and the tassel's tip visible everywhere, and a card that never rises past the top of the screen. Then show the panels' carving whole, hang the bells visibly from the border, and use the new Maps pin. Then space out the panels' details, shorten their dividers on small screens, and stop the carving jumping while scrolling on phones. Then rename the event in Telugu to పుష్పాలంకరణ, make every section's heading stand out, enlarge the English text that was small, and fix how Telugu draws a final virama after a stacked consonant.

## What changed

- **Loading order.** The envelope's artwork loads alone; the page mounts on `onReady`. The hero picture is then requested first at high priority, and everything below the hero mounts once the hero's pictures are ready (or when the opening ends). The opening waits, with caps, for the card's fonts and emblem (6 s) and for the hero (20 s). The envelope's timeout is 20 s, and the hint's fonts get at most 2.5 s.
- **Slow connections.** 2G/3G, under 2.5 Mb/s or Data Saver get the `-sm` envelope set, now including `seal-sm` and `tassel-sm`. The music downloads at the hand-over instead of at the tap (at low priority either way).
- **Downloads.**
  - Only the hero layer and the panel pattern for the current screen are drawn, so only they download.
  - The portrait's 17 MB original is out of `srcset`. It now uses a 2560 px WebP, and the 1920 px WebP is 40% smaller at the same fidelity.
  - A duplicate portrait CSS background (which made the portrait load eagerly) was removed.
  - The Vinayaka is a 480 px crop (113 KB) instead of a 1.4 MB PNG.
  - The masks are WebP, the countdown emblem is its own 19 KB crop (not the 231 KB mock-up), and the music is 128 kb/s (1.7 MB).
  - The envelope card's emblem waits for the envelope.
  - `will-change` on the card halves the opening's drawing work, with identical sharpness.
- **Removed.**
  - Seven unused images in `public/art` (old gold wave, zari hem, gold trim, two schedule portraits, jasmine garland, brass Vinayaka) and `share.webp`.
  - The duplicate in-app meta tags, the `@fontsource/allura` dependency, and the exports of panelPattern's helpers.
  - The originals, which moved to `source-art/` (not deployed); `tools/bake_web_assets.py` rebuilds the web files from them.
- **Security.** `vercel.json`: CSP (`default-src 'self'`, no inline or third-party scripts), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP and HSTS; immutable caching for `/assets`, one day plus stale-while-revalidate for art, envelope, gallery and music.

- **Envelope sizing** (second commit; details in `src/envelope/README.md`).
  - The seal keeps the kit's size but never covers the gold lotus above the flap's tip, so on laptops and wide screens it is about half its former size (1440 × 900: 111 px). The tassel scales with it and ends clear of the next gold on the pocket and of the hint pill.
  - Phone shapes P1 and P2 briefly had rebuilt, deeper flaps; the owner preferred the kit's originals, so a later commit restored them (all 69 envelope images are the kit's own) and removed the rebuilding code from `tools/envelope_kit.py`.
  - The card starts lower in the pocket and rises less, so its top stops 4% below the top of the screen.
  - Checked on eight screens (360 × 640 to 1920 × 1080, portrait and landscape): the lotus is visible above the seal, the tassel ends clear, and the card's top never goes above the screen during the opening.

- **Panel carving and bells** (third commit).
  - The carving's fade (under the border and behind the bells) is gone. The carving sits whole, at full strength, between the tips of the border's lotus drops and the next border's top rod; only its top edge is feathered over a fifth of the border's height, so no line shows between the drops. `panelPattern.js` fits the picture to that space and crops any excess from the bottom, so the birds and flowers along its top always show.
  - Fixed a gap from the audit commit: the `16x9` pattern had no CSS rule, so a panel that picked it (the Haldi panel on wide screens) showed no carving.
  - The bells are drawn over the border, their top ring hooked over the lower rod, so the whole chain shows.
  - The Maps pin is `https://maps.app.goo.gl/VLTKPj7hrRzLFNMk7`.

- **Panel spacing and scroll fix** (fourth commit).
  - On phones held upright the panels' height followed `100dvh`, which changes as the address bar hides while scrolling. The panel grew, `panelPattern.js` refitted the carving mid-scroll (it jumped larger), and the repeated refits stuttered. The height now follows `svh`, which stays fixed.
  - More space between the heading, date, time and venue, and inside each block. The dividers between them are about half the screen on phones (150–230 px) and 220–290 px on tablets.
  - On phones the details start below the long bells, so the ceremony heading never sits between them.

- **Event name, headings and Telugu font** (fifth commit).
  - Telugu: పట్టు హాఫ్ సారీ is now పుష్పాలంకరణ in the hero ribbon, the ceremony panel, the envelope card, the welcome message and the page title. The gallery photo's alt text still says she wears a half saree, as it describes the clothing. English still says Half Saree Ceremony.
  - Headings: every section heading is larger and gilded like the dates (maroon gradient on the plaster; gold on the ceremony's red, deep brown on the Haldi gold), one gradient per line.
  - English: support text 14 → 16–18 px, labels 11 → 12.5–14.5 px, panel headings 21–30 → 29–48 px, section headings up to 54 px; "Half Saree Ceremony" is no longer forced onto two lines; the gallery title reads "Geethanvitha’s Gallery".
  - Telugu font: Akaya Telivigala drew the virama of న్స్ and ప్స్ (ఏ కన్వెన్షన్స్, మ్యాప్స్‌లో) to the right of the cluster. `tools/fix_akaya_font.py` adds two substitution rules so it sits on the base letter; 13,690 other clusters shape identically. The repaired font is in `src/fonts` (OFL, licence in `public/font-licenses`), and the `@fontsource/akaya-telivigala` dependency is removed.

- **Pre-handoff audit fixes** (last commit).
  - The link-preview tags are placed after `<meta charset>` (it had been pushed past the first 1024 bytes by the long Telugu text).
  - The Haldi heading's gradient starts darker (#552606), so its lightest part keeps 4.2 : 1 contrast on the panel's darkest gold.
  - The countdown heading no longer names Allura, a font removed earlier (both languages already set their own).
  - The Haldi panel has no text glow or shadow (owner's choice): its dark ink sits directly on the gold. The ceremony panel keeps its dark shadow.
  - Gilded headings no longer crop Telugu: gradient text is painted only inside the element's box, and Akaya's vowel signs and stacked consonants reach past the line box, so these headings get room around their text (0.25em above, 0.7em below) taken back by equal negative margins (`--ink-mt`, `--ink-mb` carry a heading's own margins).

- **No text on the carving** (last commit). `panelPattern.js` used to accept the least overlap when the details did not fit the carving's empty centre; on the ceremony panel the heading, address and Maps button ran onto the carving at every size. It now keeps every block clear, in this order: grow the panel (35%), show the carving larger (up to 1.4×, anchored at the top and cropped at its edges), wrap long body lines (never below 55% of their width), grow more (80%), and last scale a block down (headings 70%, other text 80%). Headings stay on one line and the Maps button never wraps. Checked clear on both panels at 11 screen sizes in both languages; text keeps its full size at all of them. The small flowers sit closer to every heading.

- **Portrait, favicon and seal** (last commit).
  - The family portrait is larger (up to 1080 px wide, 98% of a phone's width) in a soft, irregular frame that moves slowly like jelly: an SVG clip path whose outline is an ellipse bent by five slow waves with amplitudes, phases and speeds drawn on each visit. It opens from a small blob as it scrolls into view, moves only while on screen (60 fps at 4× CPU), and is still with reduced motion. The brush masks it replaces (`family-brush`, `family-sweep`) are removed with their originals.
  - Favicon from the supplied lotus icon (`source-art/invitation-favicon.png`): `public/favicon.ico` (16, 32, 48 px) and `apple-touch-icon.png` (180 px, corners filled with the icon's burgundy), made by `tools/bake_web_assets.py`. The supplied icon is 128 px, so the 180 px home-screen icon is slightly upscaled; a 512 px original would make it sharper.
  - The seal and tassel now fall together as one piece (same start, length and distance, `power2.in`), fading, instead of the seal floating up and the tassel sinking.

## Verification (commands run)

- Ran `npm run build`, `git diff --check`, and ESLint (ad hoc config; the repository has none): clean.
- Network runs: HTTP/2, compressed, `vercel.json` headers, cache disabled.

  | Network | Envelope ready | Tap to page | Before (Codex's version) |
  | --- | --- | --- | --- |
  | Wi‑Fi | 0.5–0.7 s | 5.5 s | |
  | 4G | 1.5 s | 5.3 s | 3.1–3.9 s |
  | Fast 3G | 3.0 s | 6.4 s | failed at 13–14 s |
  | Slow 3G | 9.9 s | 17.5 s | failed at 16–17 s |

  The hero picture was always loaded by the hand-over.
- Per visit: phone 5.49 → 3.35 MB, laptop 7.21 → 5.04 MB, phone held sideways about 17.9 → 0.64 MB for the portrait. Built site 40 → 18 MB.
- Frames, CPU throttled:
  - Phones at 4× and 6×: 16.7 ms median while sealed, opening and scrolling (per section).
  - Opening slow frames at 4×: 14 → 1.
  - Laptop at 2× in software rendering: slow opening frames 32 → 6 (the same as Codex's version while sealed; the test machine has no GPU).
- `final10.py` (5 sizes × 2 motion settings): no overflow, hidden text or errors. `axe10.py`: none. Envelope behaviour (keyboard, triple tap, reduced motion, failed artwork in 0.7–0.9 s, deep link, loading): pass.
- The full flow under the real CSP produced no violations or console errors.
- Secrets in the tree and history: none. Committed env files: none. Photo metadata and GPS: none. `npm audit`: 0 vulnerabilities.

## Before going live (owner)

1. The GitHub repository `luxelancer/preview-half-saree-function` is public, so the family's photos (including `source-art/family-portrait-original.jpg`) and the source are visible to anyone. Make it private in GitHub settings if that is not intended; the history keeps every photo that was ever committed.
2. Push `main` and confirm on the Vercel deployment that the new headers are served (`curl -I` on the site).

## Next action

None pending. On the next change, follow AGENTS.md.
