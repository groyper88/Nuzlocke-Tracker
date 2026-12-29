"""Adds one game's own icons to the sheet of extra_sheet.py, keeping what is there.
Usage: python extra_sheet_add.py <folder of own_sprites.py> <game>"""
import os, re, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
png, style, per, n = f'{ROOT}/static/assets/img/pokemon-extra.png', f'{ROOT}/src/styles/_pokemon-extra.css', 40, 32
old, css, icons = Image.open(png).convert('RGBA'), open(style).read(), {}
for k, w, h, x, y in re.findall(r'\.pkm-([a-z0-9-]+)(?:, \S+)? \{.*?width: (\d+)px; height: (\d+)px; background-position: -(\d+)px -(\d+)px', css):
    icons[k] = old.crop((int(x), int(y), int(x) + int(w), int(y) + int(h)))
d, game = f'{sys.argv[1]}/{sys.argv[2]}', sys.argv[2]
for f in os.listdir(d):
    if not f.endswith('-icon.png'): continue
    im = Image.open(f'{d}/{f}').convert('RGBA'); box = im.getchannel('A').getbbox()
    if box: icons[f'{game}-{f[:-9]}'] = im.crop(box).crop((0, 0, per, per))
# The app often asks by the plain name, so a Pokemon no other sheet has answers to that too
import json
known = set(re.findall(r'\.pkm-([a-z0-9-]+)', ''.join(open(f'{ROOT}/src/styles/{f}').read() for f in ('_pokemon.css', '_pokemon-radicalred.css', '_pokemon-blazingem.css')))) | set(icons)
plain = {}
for g in json.load(open(f'{ROOT}/data/own-sprites.json')).values():
    for i, path in g.items():
        if i not in known and path.replace('/', '-') in icons: plain[path.replace('/', '-')] = i; known.add(i)
rows = (len(icons) + n - 1) // n; sheet = Image.new('RGBA', (n * per, rows * per)); out = [css.split('\n')[0]]
for i, (k, im) in enumerate(sorted(icons.items())):
    x, y = i % n * per, i // n * per
    w, h = min(im.width, per), min(im.height, per); sheet.paste(im.crop((0, 0, w, h)), (x, y))
    also = f', .pkm.pkm-{plain[k]}' if k in plain else ''
    out.append(f'.pkm.pkm-{k}{also} {{ background-image: url(/assets/img/pokemon-extra.png); width: {w}px; height: {h}px; background-position: -{x}px -{y}px; }}')
sheet.save(png, optimize=True); open(style, 'w').write('\n'.join(out) + '\n')
print(len(icons), sheet.size)
