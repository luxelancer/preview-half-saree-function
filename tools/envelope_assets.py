"""Prepare the envelope layers from the supplied artwork (see docs in src/envelope.css header).
Run: python3 envelope_assets.py <uploads dir> <out dir>"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter, ImageChops

U, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
src = lambda key: Image.open(U / f'{key}-image.png').convert('RGBA')

def solid(im, floor=245):
    """The renders are ~99% opaque inside; make interiors fully opaque so nothing shows through, keep soft edges."""
    a = np.asarray(im).copy()
    alpha = a[..., 3]
    alpha[alpha >= floor] = 255
    a[..., 3] = alpha
    return Image.fromarray(a, 'RGBA')

def crop(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())

def save(im, name, width=None, quality=86):
    if width and im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / name, 'WEBP', quality=quality, method=6)
    # Half-size copy for phones (EnvelopeIntro picks it when the envelope is drawn under ~720 device pixels wide).
    small = im.resize((round(im.width * .5), round(im.height * .5)), Image.LANCZOS)
    small.save(OUT / name.replace('.webp', '-sm.webp'), 'WEBP', quality=quality, method=6)
    print(f'{name:22s} {im.size}')
    return im

POCKET_W = 1400  # export width of the envelope; every layer is scaled to the same envelope coordinates

# Front pocket: the flat pocket artwork, cropped to its outline. It defines the envelope box.
pocket = solid(crop(src('51debfee')))
scale = POCKET_W / pocket.width
pocket = save(pocket, 'envelope-pocket.webp', POCKET_W)
H = pocket.height

# Top flap (exterior): same width as the pocket, hinged on the pocket's top edge.
flap = solid(crop(src('a7470012')))
flap = save(flap, 'flap-front.webp', POCKET_W)

# Velvet from the liner's plain lower area, used for the back and the flap's inside.
liner = solid(src('d50bfbe3'))
velvet = liner.crop((340, 450, 1190, 760)).convert('RGB')

def velvet_fill(size):
    v = velvet.resize((max(size[0], round(velvet.width * size[1] / velvet.height)), size[1]), Image.LANCZOS)
    if v.width < size[0]:
        v = v.resize((size[0], round(v.height * size[0] / v.width)), Image.LANCZOS)
    return v.crop((0, 0, size[0], size[1])).convert('RGBA')

# Flap inside: the flap outline flipped (as seen once open), liner velvet, the flap's own gold rim, liner ornament.
flipped = flap.transpose(Image.FLIP_TOP_BOTTOM)
alpha = flipped.getchannel('A')
inside = velvet_fill(flipped.size)
shade = Image.linear_gradient('L').resize(flipped.size)  # slightly darker toward the hinge (bottom when open)
inside = Image.composite(inside, Image.blend(inside, Image.new('RGBA', inside.size, (20, 0, 4, 255)), .35), shade.point(lambda v: 255 - v // 2))
rim = ImageChops.subtract(alpha, alpha.filter(ImageFilter.MinFilter(19)))  # outer ~9px band of the outline
inside.paste(flipped, (0, 0), rim)
ornament = liner.crop((560, 95, 970, 305))
# keep only the gold motif (gold has a high green channel, the red velvet does not), faded inside a soft ellipse
o = np.asarray(ornament).astype(np.float32)
gold = np.clip((o[..., 1] - 45) / 40, 0, 1)
yy, xx = np.mgrid[0:o.shape[0], 0:o.shape[1]]
ell = ((xx - o.shape[1] / 2) / (o.shape[1] * .5)) ** 2 + ((yy - o.shape[0] * .45) / (o.shape[0] * .62)) ** 2
gold *= np.clip((1 - ell) / .25, 0, 1)
gold *= np.clip((yy - (-78 + .78 * abs(xx - 204) + 48)) / 10, 0, 1)  # drop the liner's diagonal border (apex at 204,-78 in this crop)
ornament.putalpha(Image.fromarray((gold * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)))
ornament = ornament.resize((round(flipped.width * .30), round(ornament.height * flipped.width * .30 / ornament.width)), Image.LANCZOS)
inside.alpha_composite(ornament, (round((flipped.width - ornament.width) / 2), round(flipped.height * .2)))
inside.putalpha(alpha)
save(inside, 'flap-back.webp')

# Back panel: liner velvet in the pocket's box, darker toward the top like the inside of an envelope.
back = velvet_fill((POCKET_W, H))
depth = Image.linear_gradient('L').resize((POCKET_W, H)).point(lambda v: 150 - int(v * .55))
back = Image.composite(Image.new('RGBA', back.size, (18, 0, 4, 255)), back, depth)
mask = pocket.getchannel('A').filter(ImageFilter.MaxFilter(3))
box = Image.new('L', back.size, 0); box.paste(255, (0, 0, POCKET_W, H // 2))
back.putalpha(ImageChops.lighter(mask, box))
save(back, 'envelope-back.webp', quality=80)

# Wax seal, tassel.
save(solid(crop(src('0e5c982c'))), 'wax-seal.webp', 560)
save(solid(crop(src('de23bdaa'))), 'gold-tassel.webp', 300)

# Cord: 16 whole braid repeats (436 px) of the rope's straight run, so it tiles without a seam.
rope = src('add0a811').crop((10, 386, 446, 420))
save(rope, 'gold-cord.webp', quality=88)
