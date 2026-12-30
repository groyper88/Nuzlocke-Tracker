"""Adds item icons to the sheet of extra_sheet.py, keeping what is there.
Usage: python extra_items_add.py <folder of item icons, <id>.png>"""
import os, re, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
png, style, per, n = f'{ROOT}/static/assets/img/items-extra.png', f'{ROOT}/src/styles/_items-extra.css', 32, 32
old, css, icons = Image.open(png).convert('RGBA'), open(style).read(), {}
for k, w, h, x, y in re.findall(r'\.pkitem-([a-z0-9-]+) \{.*?width: (\d+)px; height: (\d+)px; background-position: -(\d+)px -(\d+)px', css):
    icons[k] = old.crop((int(x), int(y), int(x) + int(w), int(y) + int(h)))
for f in os.listdir(sys.argv[1]):
    im = Image.open(f'{sys.argv[1]}/{f}').convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()); im.thumbnail((24, 24), Image.LANCZOS); icons.setdefault(f[:-4], im)
sheet = Image.new('RGBA', (n * per, (len(icons) + n - 1) // n * per)); out = [css.split('\n')[0]]
for i, (k, im) in enumerate(sorted(icons.items())):
    x, y = i % n * per, i // n * per; sheet.paste(im, (x, y))
    out.append(f'.pkitem.pkitem-{k} {{ background-image: url(/assets/img/items-extra.png); width: {im.width}px; height: {im.height}px; background-position: -{x}px -{y}px; }}')
sheet.save(png, optimize=True); open(style, 'w').write('\n'.join(out) + '\n'); print(len(icons), sheet.size)
