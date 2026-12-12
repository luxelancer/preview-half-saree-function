"""Bake two live effects into static images so the page does no blending or filtering while it animates.
Run from the project root: python3 tools/bake_textures.py

1. Plaster below the hero: plaster-grain.webp was laid over the wall tone with mix-blend-mode:overlay at an opacity.
   The same arithmetic is done here, once, for the two tones the page uses (wide screens and phones).
2. Hero mango branches: the branch had filter:blur() applied live while it swayed. The blur is baked in instead.
"""
import numpy as np
from PIL import Image, ImageFilter

ART = 'public/art/'
SOURCE = 'source-art/'

def overlay(base_hex, strength, out):
    grain = np.asarray(Image.open(SOURCE + 'plaster-grain.webp').convert('RGB')).astype(np.float64) / 255
    base = np.array([int(base_hex[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float64) / 255
    b = np.broadcast_to(base, grain.shape)
    blended = np.where(b <= .5, 2 * b * grain, 1 - 2 * (1 - b) * (1 - grain))   # CSS overlay(backdrop=b, source=grain)
    result = b * (1 - strength) + blended * strength
    Image.fromarray(np.round(result * 255).astype(np.uint8)).save(ART + out, 'WEBP', quality=90, method=6)
    print(out, base_hex, strength)

overlay('#e5c5a7', .6, 'plaster-wall.webp')         # .invitation default
overlay('#eac8a9', .38, 'plaster-wall-phone.webp')  # phones showing the peach hero art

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
