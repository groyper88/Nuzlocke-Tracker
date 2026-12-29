"""Puts the icons the app lacks on two sheets of its own, with their styles.
Usage: python extra_sheet.py <out.json of extra_icons.mjs> <Showdown pokemonicons-sheet.png> <Showdown itemicons-sheet.png> <folder of own_sprites.py> <PokeAPI front pictures, <number>.png> <folder of ready icons> <folder of item icons> [items]
After a full run, run extra_sheet_add.py for the games it added."""
import json, os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
want, own = json.load(open(sys.argv[1])), json.load(open(f'{ROOT}/data/own-sprites.json'))


def cut(sheet, x, y, w, h):
    im = sheet.crop((x, y, x + w, y + h))
    return im.crop(im.getchannel('A').getbbox() or (0, 0, 1, 1))


def make(name, cls, icons, note, per=32):
    n = 32; rows = (len(icons) + n - 1) // n
    sheet = Image.new('RGBA', (n * per, rows * per)); css = [f'/* {note} */']
    for i, (key, im) in enumerate(sorted(icons.items())):
        x, y = i % n * per, i // n * per
        im = im.crop((0, 0, min(im.width, per), min(im.height, per))); sheet.paste(im, (x, y))
        css.append(f'.{cls}.{cls}-{key} {{ background-image: url(/assets/img/{name}.png); width: {im.width}px; height: {im.height}px; background-position: -{x}px -{y}px; }}')
    sheet.quantize(255, method=Image.Quantize.FASTOCTREE).save(f'{ROOT}/static/assets/img/{name}.png', optimize=True)
    open(f'{ROOT}/src/styles/_{name}.css', 'w').write('\n'.join(css) + '\n')
    print(name, len(icons), sheet.size)


def items():
    things = Image.open(sys.argv[3])
    if things.mode == 'RGB':
        back = things.getpixel((0, 0)); things = things.convert('RGBA'); things.putdata([(0, 0, 0, 0) if p[:3] == back else p for p in things.get_flattened_data()])
    icons = {k: cut(things, -x, -y, 24, 24) for k, (x, y, _) in want['items'].items()}
    for f in os.listdir(sys.argv[7]): icons[f[:-4]] = cut(Image.open(f'{sys.argv[7]}/{f}').convert('RGBA'), 0, 0, 24, 24)  # items only one hack has
    make('items-extra', 'pkitem', icons, 'Made by scripts/collect/extra_sheet.py')


items()
if len(sys.argv) > 8: sys.exit()  # any further word: the items alone
mons = Image.open(sys.argv[2]).convert('RGBA')
icons = {k: cut(mons, -x, -y, 40, 30) for k, (x, y, _) in want['pokemon'].items()}
for path in sorted({p for g in own.values() for p in g.values()}):
    im = Image.open(f'{sys.argv[4]}/{path}-icon.png').convert('RGBA'); icons[path.replace('/', '-')] = cut(im, 0, 0, *im.size)
for who, n in {'walking-wake': 1009, 'munkidori': 1015, 'fezandipiti': 1016}.items():  # Showdown's sheet has a question mark for these
    im = Image.open(f'{sys.argv[5]}/{n}.png').convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()); im.thumbnail((30, 30)); icons[who] = im
for f in os.listdir(sys.argv[6]): icons[f[:-4]] = Image.open(f'{sys.argv[6]}/{f}').convert('RGBA')  # Blazing Emerald's own, from its wiki
make('pokemon-extra', 'pkm', icons, 'Made by scripts/collect/extra_sheet.py: newer Pokemon and forms, and those only one hack has', 40)
