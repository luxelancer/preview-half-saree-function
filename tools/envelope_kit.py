"""Build the web envelope from the registered envelope kit (pattu-voni-envelope-assets-complete.zip).

Run from the project root:  python3 tools/envelope_kit.py <unzipped kit folder>

For each of the eight envelope shapes (L1-L4 wide, P1-P2 phone, T1-T2 tablet) it crops the layers to the envelope
box and writes WebP files to public/envelope/:
  <ID>-back   (B, the inside back panel)        <ID>-pocket   (C, the front pocket)
  <ID>-flap   (D, the flap's outer face)        <ID>-flap-in  (E, the flap's inner face, as seen once opened)
each also at half size (-sm). Layer A (the assembled preview) is not used: the live scene is built from the parts.
The shared seal and tassel are cropped to their visible pixels, also at half size (-sm, for small screens and slow
connections); the kit's cord is not used (the envelope has no cord).
src/envelope/formats.js receives the geometry in envelope pixels, from the kit's geometry.json. The kit's seal diameter
includes the padding around the seal's wavy rim, so EnvelopeIntro draws the cropped seal at 0.96 of it (fitted
against A). sealRoom is the distance from the seal's centre up to the small lotus above the flap's tip, measured from
the gold in layer D, so the seal can be kept small enough to leave the lotus in view. tasselRoom is the distance from
the tassel's top down to the first gold on the pocket below it (a motif, the corner flowers or the bottom border),
so the tassel can end clear of it.

Needs Pillow, NumPy and OpenCV.
"""
import json, sys, pathlib
import numpy as np, cv2
from PIL import Image

KIT = pathlib.Path(sys.argv[1])
OUT = pathlib.Path('public/envelope')
OUT.mkdir(parents=True, exist_ok=True)

def save(im, name, quality=88, half=True):
    im.save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6)
    if half:
        im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS).save(OUT / f'{name}-sm.webp', 'WEBP', quality=quality, method=6)

def visible(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v >= 8 else 0).getbbox())


def gold(rgb):
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    return (g > 90) & (r > 150) & (g > b * 1.15)   # gold and cream against the burgundy velvet


def ornaments(face, edge):
    """Gold on a flap face, leaving out its beaded edge (anything within `edge` px of the outline)."""
    inside = (face[..., 3] > 200).astype(np.uint8)
    core = cv2.erode(inside, np.ones((edge * 2 + 1,) * 2, np.uint8)).astype(bool)
    return gold(face[..., :3]) & core


def seal_room(D, seal_x, seal_y, w):
    """Distance from the seal's centre up to the lowest gold of the small lotus above the flap's tip."""
    n, lab, st, cen = cv2.connectedComponentsWithStats(ornaments(D, int(w * .03)).astype(np.uint8), 8)
    above = [st[i, cv2.CC_STAT_TOP] + st[i, cv2.CC_STAT_HEIGHT] for i in range(1, n)
             if st[i, cv2.CC_STAT_AREA] > 30 and abs(cen[i][0] - seal_x) < w * .08 and cen[i][1] < seal_y]
    return seal_y - max(above)


def tassel_room(C, seal_x, top, w):
    """Distance from the tassel's top down to the first gold on the pocket in the tassel's column."""
    band = gold(C[:, int(seal_x - w * .1):int(seal_x + w * .1), :3]) & (C[:, int(seal_x - w * .1):int(seal_x + w * .1), 3] > 200)
    hits = np.where(band[int(top):].sum(1) > 2)[0]
    return hits[0] if len(hits) else C.shape[0] - top


formats = []
for g in json.load(open(KIT / 'geometry.json')):
    fid = g['id']; x, y, w, h = g['envelope']; flap = g['flapHeight']
    layer = lambda L: Image.open(KIT / f'envelope-{fid}-{L}.png').convert('RGBA')
    back = layer('B').crop((x, y, x + w, y + h))
    pocket = layer('C').crop((x, y, x + w, y + h))
    face = layer('D').crop((x, y, x + w, y + flap))
    inner = layer('E').crop((x, y, x + w, y + flap))
    seal_x, seal_y = g['sealCenter']; d = g['sealDiameter']; lowest = g['pocketLowestY']
    save(back, f'{fid}-back', quality=84)
    save(pocket, f'{fid}-pocket')
    save(face, f'{fid}-flap')
    save(inner, f'{fid}-flap-in')
    formats.append({
        'id': fid, 'width': w, 'height': h, 'flapHeight': flap,
        'pocketLowest': round(lowest, 2),
        'seal': [round(seal_x, 2), round(seal_y, 2)], 'sealDiameter': round(d, 2),
        'sealRoom': round(float(seal_room(np.asarray(face), seal_x, seal_y, w)), 2),
        'tasselTop': round(seal_y + .31 * d, 2), 'tasselLength': round(g['tasselLength'], 2),
        'tasselRoom': round(float(tassel_room(np.asarray(pocket), seal_x, seal_y + .31 * d, w)), 2),
    })

def fit(im, width=None, height=None):
    scale = (width / im.width) if width else (height / im.height)
    return im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)

# Sized for the largest they are ever drawn (a 245px seal and a 432px tassel at native size, on dense screens).
save(fit(visible(Image.open(KIT / 'seal.png').convert('RGBA')), width=520), 'seal', quality=90)
save(fit(visible(Image.open(KIT / 'tassel.png').convert('RGBA')), height=620), 'tassel', quality=90)
sizes = {n: Image.open(OUT / f'{n}.webp').size for n in ('seal', 'tassel')}

js = ("// Generated by tools/envelope_kit.py from the envelope kit's geometry.json. Do not edit by hand.\n"
      "// Lengths are in envelope pixels: x from the envelope's left edge, y from its top edge.\n"
      f"export const ART = {json.dumps(sizes)};\n"
      "export const FORMATS = [\n" + ''.join(f'  {json.dumps(f)},\n' for f in formats) + "];\n")
pathlib.Path('src/envelope/formats.js').write_text(js)
print('formats', [f['id'] for f in formats], 'shared', sizes)
