"""Insurgence pictures from the game's wiki: Pokemon into the folder of own_sprites.py, trainers onto the 72x52 boss pictures, and the logo.
Usage: python3 -I pictures.py <folder with mon/ and trainer/> <pokemon-pics folder> <boss id -> picture .json> <logo.png>"""
import json, os, re, sys
from PIL import Image
src, pics, bosses, logo = sys.argv[1:5]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
def trim(im): return im.crop(im.getchannel('A').getbbox())
def native(f):
    """The wiki shows every picture at double size; back to the game's own pixels"""
    im = Image.open(f).convert('RGBA'); w, h = im.width // 2, im.height // 2; small = im.resize((w, h), Image.NEAREST)
    return small if small.resize((w * 2, h * 2), Image.NEAREST).tobytes() == im.crop((0, 0, w * 2, h * 2)).tobytes() else im
half = 0; out = f'{pics}/insurgence'; os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(f'{src}/mon')):
    full = trim(Image.open(f'{src}/mon/{f}').convert('RGBA')); im = trim(native(f'{src}/mon/{f}')); half += im.width < full.width
    if max(im.size) > 96: im.thumbnail((96, 96), Image.LANCZOS)
    side = max(64, *im.size); sq = Image.new('RGBA', (side, side)); sq.paste(im, ((side - im.width) // 2, side - im.height)); sq.save(f'{out}/{f}')
    icon = full.copy(); icon.thumbnail((36, 32), Image.LANCZOS); icon.save(f'{out}/{f[:-4]}-icon.png')
print('Pokemon', len(os.listdir(f'{src}/mon')), 'at double size', half)
D = f'{ROOT}/static/assets/img/leaders'; mine = {}
for boss, f in json.load(open(bosses)).items():
    f = f.replace(' ', '_'); name = 'insurgence-' + re.sub(r'[^a-z0-9]+', '-', f[:-4].lower()); mine[boss] = name
    im = trim(native(f'{src}/trainer/{f}')); pad = Image.new('RGBA', (72, 52))
    if max(im.size) > 100: im.thumbnail((100, 80), Image.LANCZOS)
    if im.width > 60: im = im.crop(((im.width - 60) // 2, 0, (im.width + 60) // 2, im.height))
    pad.paste(im, (36 - im.width // 2, max(0, 52 - im.height))); pad.save(f'{D}/{name}.png', optimize=True); pad.save(f'{D}/{name}.webp', lossless=True)
P = f'{ROOT}/data/boss-pictures.json'; raw = open(P).read(); d = json.loads(raw)
for g in ('easy', 'normal', 'hard'): d[f'insurgence-{g}'] = {k: v for k, v in mine.items() if g == 'hard' or k != 'abyssal-cultist'}
open(P, 'w').write(json.dumps(d, indent=1 if raw.startswith('{\n "') else 0 if '\n' in raw else None, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))
L = trim(Image.open(logo).convert('RGBA'))
for w, h, s in ((384, 192, ''), (200, 100, '-small')):
    x = L.copy(); x.thumbnail((w - 4, h - 4), Image.LANCZOS); c = Image.new('RGBA', (w, h)); c.paste(x, ((w - x.width) // 2, (h - x.height) // 2)); c.save(f'{ROOT}/static/assets/img/logos/insurgence-logo{s}.png', optimize=True); c.save(f'{ROOT}/static/assets/img/logos/insurgence-logo{s}.webp', quality=90)
