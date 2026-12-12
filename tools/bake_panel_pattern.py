"""Bake the carved peacock-and-lotus pattern for the ceremony (red) panel.

Run from the project root:
  python3 tools/bake_panel_pattern.py <folder with the five pattern PNGs>   bake everything from the supplied pictures
  python3 tools/bake_panel_pattern.py --derive                              rebuild only the in-between shapes

The supplied pattern is ivory relief on peach paper, drawn five times for different panel shapes. The panel keeps its
own colour, so each picture becomes two greyscale layers in public/art/:

  panel-pattern-<shape>.webp  The carving as light and shade around neutral grey (128). It is laid over the panel's
                              colour with mix-blend-mode:overlay, so grey changes nothing, lighter lifts and darker
                              shades, and the red stays red.
  panel-glint-<shape>.webp    The raised highlights as an alpha mask (half size), for the band of light that glints
                              along the carving as the panel scrolls past.

The five supplied shapes are far apart (each about a third taller than the next), so a panel between two of them would
have its carving cropped. In-between shapes are made from the nearest supplied one by content-aware stretching, taller or wider: rows (or
columns) of plain paper and of the smooth drape are doubled along paths that avoid the carving, a little at a time, so the
peacock, lily, lotus and swan keep their true shape and only the calm centre and the drape grow longer. With them the
shapes run from 1:3 to 7:3, each within about 15% of the next (6:7 to 7:6 is the one wider step: there, made either
way, the drape kinks or the peacock's tail smears), and the page shows any panel's carving whole or nearly so.

Last, every shape's empty centre is measured from its pattern into src/panelPatternShapes.js: for each of 48
horizontal bands, the span of the band that is free of carving (with a little breathing room), around the middle. The
page places the panel's details inside that span (src/panelPattern.js).

Needs NumPy and OpenCV.
"""
import sys, json, pathlib
import numpy as np, cv2

OUT = pathlib.Path('public/art')
SHAPES = {   # shape: supplied file
    'wide': 'ChatGPT_Image_Dec_12__2026__03_57_47_PM-5.png',
    '16x9': 'ChatGPT_Image_Dec_12__2026__03_57_46_PM-4.png',
    '4x3': 'ChatGPT_Image_Dec_12__2026__03_57_45_PM-3.png',
    '3x4': 'ChatGPT_Image_Dec_12__2026__03_57_43_PM-2.png',
    '9x16': 'ChatGPT_Image_Dec_12__2026__03_57_42_PM-1.png',
}
# In-between shapes, each made from the one before it in its chain: shape: (made from, width / height).
DERIVED = {
    '2x1': ('wide', 2.03),
    '3x2': ('16x9', 1.55),
    '7x6': ('4x3', 1.16),
    '6x7': ('3x4', .86),
    '2x3': ('3x4', .652),
    '1x2': ('9x16', .489),
    '3x7': ('1x2', .424),
    '3x8': ('3x7', .369),
    '1x3': ('3x8', .321),
}
SPREAD = 26     # standard deviation of the relief around grey; the earlier hibiscus carving measured about 26
BANDS = 48
STEP = 1.16     # stretch at most this much in one go, so no row of the picture is doubled twice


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


def gleam(light):
    """Highlights: the brightest edges of the raised work (well above their surroundings), softened a little so the
    moving band of light catches them as gleams rather than as hard specks. Full size, 0-255."""
    height, width = light.shape
    near = cv2.GaussianBlur(light, (0, 0), max(width, height) * .006)
    lift = light - near
    edge = np.percentile(lift, 96.5)
    shine = np.clip((lift - edge) / (np.percentile(lift, 99.7) - edge + 1e-6), 0, 1)
    shine = cv2.GaussianBlur(shine, (0, 0), 1.2)
    return (np.clip(shine * 1.4, 0, 1) * 255).astype(np.uint8)


def write(shape, relief, alpha):
    height, width = relief.shape
    cv2.imwrite(str(OUT / f'panel-pattern-{shape}.webp'), relief, [cv2.IMWRITE_WEBP_QUALITY, 82])
    alpha = cv2.resize(alpha, (width // 2, height // 2), interpolation=cv2.INTER_AREA)   # a soft mask: half size is plenty
    rgba = np.dstack([np.full_like(alpha, 255)] * 3 + [alpha])
    cv2.imwrite(str(OUT / f'panel-glint-{shape}.webp'), rgba, [cv2.IMWRITE_WEBP_QUALITY, 80])
    print(shape, f'{width}x{height}', 'relief std %.1f' % relief.std(), 'glint cover %.1f%%' % (100 * (alpha > 128).mean()))


def seams(relief, count):
    """`count` distinct horizontal paths of least carving, left to right, as the row each takes in every column."""
    blur = cv2.GaussianBlur(relief.astype(np.float32), (0, 0), 2)
    energy = np.abs(cv2.Sobel(blur, cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(blur, cv2.CV_32F, 0, 1))
    energy = cv2.GaussianBlur(energy, (0, 0), 3)
    height, width = energy.shape
    rows = np.tile(np.arange(height, dtype=np.int32)[:, None], (1, width))   # where each pixel came from
    found = []
    for _ in range(count):
        h = energy.shape[0]
        cost = energy[:, 0].copy()
        step = np.zeros((h, width), np.int8)
        for x in range(1, width):
            up = np.r_[np.inf, cost[:-1]]
            down = np.r_[cost[1:], np.inf]
            best = np.where(up < cost, -1, 0).astype(np.int8)
            low = np.minimum(up, cost)
            best[down < low] = 1
            step[:, x] = best
            cost = np.minimum(low, down) + energy[:, x]
        y = int(cost.argmin())
        path = np.empty(width, np.int32)
        for x in range(width - 1, -1, -1):
            path[x] = y
            y += int(step[y, x])
        found.append(rows[path, np.arange(width)])
        keep = np.ones((h, width), bool)
        keep[path, np.arange(width)] = False
        energy = energy.T[keep.T].reshape(width, h - 1).T
        rows = rows.T[keep.T].reshape(width, h - 1).T
    return found


def stretch(relief, alpha, factor):
    """Make the picture `factor` times taller by doubling the rows of its seams (each row at most once)."""
    height, width = relief.shape
    twice = np.zeros((height, width), np.int32)
    for path in seams(relief, round(height * (factor - 1))):
        twice[path, np.arange(width)] = 1
    out_height = height + int(twice[:, 0].sum())
    taller = [np.empty((out_height, width), np.uint8) for _ in range(2)]
    for x in range(width):
        repeat = 1 + twice[:, x]
        taller[0][:, x] = np.repeat(relief[:, x], repeat)
        taller[1][:, x] = np.repeat(alpha[:, x], repeat)
    return taller


def derive(shape, base, aspect, made):
    """Stretch `base` (kept in `made` when it was made in this run, so a chain is compressed only once) to `aspect`."""
    if base in made:
        relief, alpha = made[base]
    else:
        relief = cv2.imread(str(OUT / f'panel-pattern-{base}.webp'), cv2.IMREAD_GRAYSCALE)
        alpha = gleam(relief.astype(np.float32))
    if aspect < relief.shape[1] / relief.shape[0]:   # taller
        goal = round(relief.shape[1] / aspect)
        while relief.shape[0] < goal:
            relief, alpha = stretch(relief, alpha, min(STEP, goal / relief.shape[0]))
    else:                                              # wider: the same, on the picture turned on its side
        relief, alpha = relief.T, alpha.T
        goal = round(relief.shape[1] * aspect)
        while relief.shape[0] < goal:
            relief, alpha = stretch(relief, alpha, min(STEP, goal / relief.shape[0]))
        relief, alpha = np.ascontiguousarray(relief.T), np.ascontiguousarray(alpha.T)
    made[shape] = relief, alpha
    write(shape, relief, alpha)


def measure():
    lines = ['// Generated by tools/bake_panel_pattern.py from the pattern pictures. Do not edit by hand.',
             '// Each shape: its width / height, the vertical middle of its empty centre (a fraction of its height), and for each of',
             f'// {BANDS} horizontal bands, top to bottom, the [left, right] span free of carving (fractions of its width).',
             'export const PATTERNS = [']
    for shape in sorted([*SHAPES, *DERIVED], key=lambda s: -aspect_of(s)):
        relief = cv2.imread(str(OUT / f'panel-pattern-{shape}.webp'), cv2.IMREAD_GRAYSCALE).astype(np.float32)
        height, width = relief.shape
        spans, centre_y = empty_centre(relief)   # the relief is the picture's own light and shade, so it measures the same
        lines.append(f"  {{shape: '{shape}', aspect: {width} / {height}, middle: {centre_y}, spans: {json.dumps(spans, separators=(',', ':'))}}},")
        print(shape, 'empty centre at %.0f%% down' % (100 * centre_y))
    lines.append('];')
    pathlib.Path('src/panelPatternShapes.js').write_text('\n'.join(lines) + '\n')


def aspect_of(shape):
    height, width = cv2.imread(str(OUT / f'panel-pattern-{shape}.webp'), cv2.IMREAD_GRAYSCALE).shape
    return width / height


def main():
    if sys.argv[1:] != ['--derive']:
        src = pathlib.Path(sys.argv[1])
        for shape, name in SHAPES.items():
            image = cv2.imread(str(src / name))
            if image is None:
                sys.exit(f'missing {src / name}')
            height, width = image.shape[:2]
            light = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32)
            # Keep the carving, drop the paper's broad colour: subtract a wide blur (about 4% of the picture's longer
            # side), so only the relief's light and shade and the paper grain remain.
            wide = cv2.GaussianBlur(light, (0, 0), max(width, height) * .04)
            detail = light - wide
            relief = np.clip(128 + detail / (detail.std() + 1e-6) * SPREAD, 0, 255).astype(np.uint8)
            write(shape, relief, gleam(light))
    made = {}
    for shape, (base, aspect) in DERIVED.items():   # in order: each chain starts from a shape made before it
        derive(shape, base, aspect, made)
    measure()


if __name__ == '__main__':
    main()
