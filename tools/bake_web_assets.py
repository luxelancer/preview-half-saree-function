"""Make the web-sized files the page loads from the full-size originals in source-art/.

Run from the project root:  python3 tools/bake_web_assets.py

source-art/ holds originals that are never deployed (Vite only publishes public/). Each output is sized to the largest
it is ever drawn at on a high-density screen, so nothing looks soft, and nothing larger is downloaded:

  vinayaka-original.png        -> public/art/vinayaka-line.webp     the hero's drawn Vinayaka (VinayakaDrawIn): only
                                                                       the area its outline can show (x 298-944, y 62-932
                                                                       of the 1254 px original), at 480 px wide; it is drawn
                                                                       at most ~120 px wide
  family-portrait-original.jpg -> public/art/family-portrait.webp   the footer portrait at 1920 and 2560 px wide (the
                               -> public/art/family-portrait-2560.webp  larger for screens needing more, such as a
                                                                       phone held sideways at 3x), quality 84: the same
                                                                       fidelity as the earlier 1920 file, 40% smaller
  family-brush.png             -> public/art/family-brush.webp      the portrait's brush mask, 2000 px, lossless
  family-sweep.png             -> public/art/family-sweep.webp      the portrait's reveal sweep, lossless
  countdown-reference.webp     -> public/art/countdown-emblem.webp  the countdown's lehenga emblem, cropped from the
                                                                       supplied countdown artwork
  invitation-music-original.mp3 -> public/invitation-music.mp3     128 kb/s stereo MP3 (needs ffmpeg)

Needs Pillow; ffmpeg for the music.
"""
import pathlib, shutil, subprocess
from PIL import Image

SRC = pathlib.Path('source-art')
ART = pathlib.Path('public/art')


def fit(image, width):
    if image.width <= width:
        return image
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def save(image, name, **options):
    path = ART / name
    image.save(path, 'WEBP', method=6, **options)
    print(f'{path}  {image.width}x{image.height}  {path.stat().st_size / 1024:.0f} KB')


VINAYAKA_CROP = (298, 62, 944, 932)   # the SVG viewBox in VinayakaDrawIn: everything else is clipped away
vinayaka = Image.open(SRC / 'vinayaka-original.png').convert('RGBA').crop(VINAYAKA_CROP)
save(fit(vinayaka, 480), 'vinayaka-line.webp', quality=90, alpha_quality=100)

portrait = Image.open(SRC / 'family-portrait-original.jpg').convert('RGB')
save(fit(portrait, 1920), 'family-portrait.webp', quality=84)
save(fit(portrait, 2560), 'family-portrait-2560.webp', quality=84)

save(fit(Image.open(SRC / 'family-brush.png').convert('RGBA'), 2000), 'family-brush.webp', lossless=True)
save(Image.open(SRC / 'family-sweep.png').convert('RGBA'), 'family-sweep.webp', lossless=True)

reference = Image.open(SRC / 'countdown-reference.webp').convert('RGB')
save(reference.crop((448, 66, 448 + 552, 66 + 211)), 'countdown-emblem.webp', quality=92)

if shutil.which('ffmpeg'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC / 'invitation-music-original.mp3',
                    '-codec:a', 'libmp3lame', '-b:a', '128k', '-compression_level', '0', '-map_metadata', '-1',
                    'public/invitation-music.mp3'], check=True)
    print('public/invitation-music.mp3', f"{pathlib.Path('public/invitation-music.mp3').stat().st_size / 1024:.0f} KB")
else:
    print('ffmpeg not found: the music was left as it is')
