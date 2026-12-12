"""Bake the carved peacock-and-lotus pattern for the Haldi (yellow) and ceremony (red) panels.

Run from the project root:  python3 tools/bake_panel_pattern.py <folder with the five pattern PNGs>

The supplied pattern is ivory relief on peach paper, drawn five times for different panel shapes. The panels keep their
own colours, so each picture becomes two greyscale layers in public/art/:

  panel-pattern-<shape>.webp  The carving as light and shade around neutral grey (128). It is laid over the panel's
                              colour with mix-blend-mode:overlay, so grey changes nothing, lighter lifts and darker
                              shades, and the yellow stays yellow and the red stays red.
  panel-glint-<shape>.webp    The raised highlights as an alpha mask (half size), for the band of light that glints
                              along the carving as the panel scrolls past.

It also measures each picture's empty centre and writes it to src/panelPatternShapes.js: for each of 48 horizontal
bands, the span of the band that is free of carving (with a little breathing room), around the middle. The page
places each panel's details inside that span (src/panelPattern.js).

Shapes (width / height):  wide 2.33, 16x9 1.78, 4x3 1.33, 3x4 0.75, 9x16 0.56.
Needs NumPy and OpenCV.
"""
import sys, json, pathlib
import numpy as np, cv2

SRC = pathlib.Path(sys.argv[1])
OUT = pathlib.Path('public/art')
SHAPES = {   # shape: supplied file
    'wide': 'ChatGPT_Image_Dec_12__2026__03_57_47_PM-5.png',
    '16x9': 'ChatGPT_Image_Dec_12__2026__03_57_46_PM-4.png',
    '4x3': 'ChatGPT_Image_Dec_12__2026__03_57_45_PM-3.png',
    '3x4': 'ChatGPT_Image_Dec_12__2026__03_57_43_PM-2.png',
    '9x16': 'ChatGPT_Image_Dec_12__2026__03_57_42_PM-1.png',
}
SPREAD = 26     # standard deviation of the relief around grey; the earlier hibiscus carving measured about 26
BANDS = 48


def empty_centre(light):
    """The calm middle of a picture: per band, the [left, right] span (fractions of the width) that holds no carving."""
    height, width = light.shape
    scale = 600 / max(width, height)
    small = cv2.resize(light, (round(width * scale), round(height * scale)), interpolation=cv2.INTER_AREA)
    detail = cv2.GaussianBlur(np.abs(small - cv2.GaussianBlur(small, (0, 0), 6)), (0, 0), 4)   # fine relief only
    quiet = cv2.morphologyEx((detail < 1.6).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    count, labels, stats, centres = cv2.connectedComponentsWithStats(quiet)
    largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    blob = (labels == largest).astype(np.uint8)
    blob = cv2.morphologyEx(blob, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))   # drop thin fingers of space
    room = round(600 * .012)
    blob = cv2.erode(blob, np.ones((2 * room + 1, 2 * room + 1), np.uint8))       # keep clear of the carving
    rows, cols = blob.shape
    middle = int(centres[largest][0])
    spans = []
    for band in range(BANDS):
        free = blob[int(band * rows / BANDS):int((band + 1) * rows / BANDS)].min(0)   # free across the whole band
        if not free[middle]:
            spans.append([.5, .5])
            continue
        left = right = middle
        while left > 0 and free[left - 1]:
            left -= 1
        while right < cols - 1 and free[right + 1]:
            right += 1
        spans.append([round(left / cols, 3), round((right + 1) / cols, 3)])
    ys = [band for band, (left, right) in enumerate(spans) if right > left]
    centre_y = (np.mean(ys) + .5) / BANDS
    return spans, round(float(centre_y), 3)


shapes = []

for shape, name in SHAPES.items():
    image = cv2.imread(str(SRC / name))
    if image is None:
        sys.exit(f'missing {SRC / name}')
    height, width = image.shape[:2]
    light = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32)

    # Keep the carving, drop the paper's broad colour: subtract a wide blur (about 4% of the picture's longer side),
    # so only the relief's light and shade and the paper grain remain.
    wide = cv2.GaussianBlur(light, (0, 0), max(width, height) * .04)
    detail = light - wide
    relief = 128 + detail / (detail.std() + 1e-6) * SPREAD
    relief = np.clip(relief, 0, 255).astype(np.uint8)
    cv2.imwrite(str(OUT / f'panel-pattern-{shape}.webp'), relief, [cv2.IMWRITE_WEBP_QUALITY, 82])

    # Highlights: the brightest edges of the raised work (well above their surroundings), softened a little so the
    # moving band of light catches them as gleams rather than as hard specks.
    near = cv2.GaussianBlur(light, (0, 0), max(width, height) * .006)
    lift = light - near
    edge = np.percentile(lift, 96.5)
    gleam = np.clip((lift - edge) / (np.percentile(lift, 99.7) - edge + 1e-6), 0, 1)
    gleam = cv2.GaussianBlur(gleam, (0, 0), 1.2)
    alpha = (np.clip(gleam * 1.4, 0, 1) * 255).astype(np.uint8)
    alpha = cv2.resize(alpha, (width // 2, height // 2), interpolation=cv2.INTER_AREA)   # a soft mask: half size is plenty
    rgba = np.dstack([np.full_like(alpha, 255)] * 3 + [alpha])
    cv2.imwrite(str(OUT / f'panel-glint-{shape}.webp'), rgba, [cv2.IMWRITE_WEBP_QUALITY, 80])
    spans, centre_y = empty_centre(light)
    shapes.append((shape, width, height, centre_y, spans))
    print(shape, f'{width}x{height}', 'relief std %.1f' % relief.std(), 'glint cover %.1f%%' % (100 * (alpha > 128).mean()),
          'empty centre at %.0f%% down' % (100 * centre_y))

lines = ['// Generated by tools/bake_panel_pattern.py from the pattern pictures. Do not edit by hand.',
         '// Each shape: its width / height, the vertical middle of its empty centre (a fraction of its height), and for each of',
         f'// {BANDS} horizontal bands, top to bottom, the [left, right] span free of carving (fractions of its width).',
         'export const PATTERNS = [']
for shape, width, height, centre_y, spans in shapes:
    lines.append(f"  {{shape: '{shape}', aspect: {width} / {height}, middle: {centre_y}, spans: {json.dumps(spans, separators=(',', ':'))}}},")
lines.append('];')
pathlib.Path('src/panelPatternShapes.js').write_text('\n'.join(lines) + '\n')
