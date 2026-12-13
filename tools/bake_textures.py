"""Pre-blur the hero mango branches so they need no live filter while swaying.
Run from the project root with python3 tools/bake_textures.py.
"""
import numpy as np
from PIL import Image, ImageFilter

ART = 'public/art/'
SOURCE = 'source-art/'

# Blur in premultiplied alpha so the soft edge does not darken. 2.2 px at the 553 px source is about 1.4 px on wide
# screens and .4 px on phones, close to the 1.2 px and .62 px the live filters used.
branch = np.asarray(Image.open(SOURCE + 'mango-branch.webp').convert('RGBA')).astype(np.float64) / 255
alpha = branch[..., 3:]
premul = np.concatenate([branch[..., :3] * alpha, alpha], axis=-1)
blurred = np.stack([np.asarray(Image.fromarray(np.round(premul[..., i] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float64) / 255 for i in range(4)], axis=-1)
a = blurred[..., 3:]
rgb = np.where(a > 0, blurred[..., :3] / np.maximum(a, 1e-6), 0)
soft = np.concatenate([np.clip(rgb, 0, 1), a], axis=-1)
Image.fromarray(np.round(soft * 255).astype(np.uint8), 'RGBA').save(ART + 'mango-branch-soft.webp', 'WEBP', quality=88, method=6)
print('mango-branch-soft.webp')
