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

Phone shapes (DEEPEN): the kit draws their flap ending a third of the way down, so the seal sits high with a long
empty pocket below. Their flap and pocket opening are deepened to reach the middle of the screen, like the wide and
tablet shapes, without stretching any ornament:
  flap outer face (D): rebuilt. The beaded edges run straight to the new tip (from a vertical stretch, in which
    straight lines stay straight); the velvet inside is the pocket's plain velvet grain (the same material: colour
    within 2 levels, the same grain) lit like the original flap; every gold ornament (top spray, tip lotus, edge
    sprigs) is put back at its own size: the spray where it was, the lotus at its distance above the new tip, the
    sprigs at their places along the edges.
  flap inner face (E): stretched; it is only ever seen edge-on, swinging up out of the screen.
  pocket (C): the band holding the scalloped opening is stretched to the new depth and the plain velvet below it gives
    back the same height; the lower motif and the corner flowers are untouched.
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

DEEPEN = {'P1': .48, 'P2': .48}   # new flap tip, as a share of the envelope's height (the wide shapes reach .49)
POCKET_GAP = 30                    # px from the pocket's lowest point up to the flap's tip, as in the kit's shapes


def gold(rgb):
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    return (g > 90) & (r > 150) & (g > b * 1.15)   # gold and cream against the burgundy velvet


def ornaments(face, edge):
    """Gold on a flap face, leaving out its beaded edge (anything within `edge` px of the outline)."""
    inside = (face[..., 3] > 200).astype(np.uint8)
    core = cv2.erode(inside, np.ones((edge * 2 + 1,) * 2, np.uint8)).astype(bool)
    return gold(face[..., :3]) & core


def rows(img, source, height):
    """Resample rows: output row y takes source row source(y)."""
    ys = np.clip(source(np.arange(height, dtype=np.float32)), 0, img.shape[0] - 1)
    mapx = np.tile(np.arange(img.shape[1], dtype=np.float32), (height, 1))
    mapy = np.tile(ys[:, None], (1, img.shape[1])).astype(np.float32)
    return cv2.remap(img, mapx, mapy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def deepen(D, E, C, g, tip):
    """The phone flap and pocket at the new depth (see the notes at the top). Arrays are float RGBA, cropped to the
    envelope; D and E to the flap's height."""
    h, w = C.shape[:2]
    F = g['flapHeight']; F2 = round(tip * h); s = F2 / F
    edge = int(w * .035)
    Dst = rows(D, lambda yy: yy / s, F2)
    core = cv2.erode((Dst[..., 3] > 200).astype(np.uint8), np.ones((edge * 2 + 1,) * 2, np.uint8)).astype(np.float32)
    orn = cv2.dilate(ornaments(D, edge).astype(np.uint8), np.ones((11, 11), np.uint8)).astype(np.float32)
    orn = rows(orn, lambda yy: yy / s, F2)
    core = cv2.GaussianBlur(np.maximum(core, (orn > .05).astype(np.float32)), (0, 0), edge * .35)
    core = np.where(orn > .05, 1.0, core)
    # velvet: the pocket's plain velvet grain (mirrored tiles, so no seams), lit like the original flap
    plain = C[int(h * .36):int(h * .64), :, :3]
    grain = plain - cv2.GaussianBlur(plain, (0, 0), 20)
    tiles = [grain if i % 2 == 0 else grain[::-1] for i in range(F2 // grain.shape[0] + 2)]
    grain = np.concatenate(tiles, 0)[:F2]
    keep = ((D[..., 3] > 200) & ~cv2.dilate(gold(D[..., :3]).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool))
    keep = keep.astype(np.float32)
    light = cv2.GaussianBlur(D[..., :3] * keep[..., None], (0, 0), 30) / (cv2.GaussianBlur(keep, (0, 0), 30)[..., None] + 1e-4)
    velvet = np.clip(rows(light, lambda yy: yy / s, F2) + grain, 0, 255)
    out = Dst.copy()
    out[..., :3] = Dst[..., :3] * (1 - core[..., None]) + velvet * core[..., None]
    # the ornaments, back at their own size
    n, lab, st, cen = cv2.connectedComponentsWithStats(ornaments(D, edge).astype(np.uint8), 8)
    seal_x = g['sealCenter'][0]
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 25:
            continue
        cx, cy = cen[i]
        if abs(cx - seal_x) < w * .1 and cy > F * .55:
            dy = F2 - F                     # the tip lotus keeps its distance above the tip
        elif cy < F * .5 and abs(cx - w / 2) < w * .35:
            dy = 0                          # the top spray stays where it is
        else:
            dy = round(cy * s - cy)         # the edge sprigs keep their places along the edges
        x0, y0 = max(st[i, 0] - 8, 0), max(st[i, 1] - 8, 0)
        x1, y1 = st[i, 0] + st[i, 2] + 8, st[i, 1] + st[i, 3] + 8
        a = cv2.GaussianBlur(cv2.dilate((lab == i).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 1.6)
        src, a = D[y0:y1, x0:x1, :3], a[y0:y1, x0:x1, None]
        reg = out[y0 + dy:y1 + dy, x0:x1, :3]
        hh, ww = reg.shape[:2]
        reg[:] = reg * (1 - a[:hh, :ww]) + src[:hh, :ww] * a[:hh, :ww]
    E2 = rows(E, lambda yy: yy / s, F2)
    # pocket: stretch the band holding the opening, give the height back from the plain velvet below
    P = g['pocketLowestY']; P2 = F2 - POCKET_GAP
    b = P + int(h * .02); b2 = round(b * P2 / P); c = int(h * .66)
    C2 = rows(C, lambda yy: np.where(yy < b2, yy * b / b2, np.where(yy < c, b + (yy - b2) * (c - b) / (c - b2), yy)), h)
    return out, E2, C2, F2, P * b2 / b


def pil(a):
    return Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8), 'RGBA')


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
    if fid in DEEPEN:
        D2, E2, C2, flap2, lowest = deepen(*(np.asarray(im).astype(np.float32) for im in (face, inner, pocket)), g, DEEPEN[fid])
        face, inner, pocket = pil(D2), pil(E2), pil(C2)
        seal_y += flap2 - flap; flap = flap2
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
