"""Pictures of Pokemon that exist only in one hack, read out of the game: writes static/assets/img/pokemon/<game>/<id>.png and data/own-sprites.json.
Usage: python own_sprites.py <folder with <game>/<id>.png and <id>-icon.png>"""
import json, os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SHARED = {'insurgence': ['insurgence-easy', 'insurgence-normal', 'insurgence-hard'], 'blazingem': ['blazingem', 'blazing-emerald'], 'radical-red': ['radical-red', 'radical-red-hardcore']}
out = {}
for g in sorted(os.listdir(sys.argv[1])):
    d = f'{ROOT}/static/assets/img/pokemon/{g}'; os.makedirs(d, exist_ok=True)
    ids = [f[:-4] for f in sorted(os.listdir(f'{sys.argv[1]}/{g}')) if f.endswith('.png') and not f.endswith('-icon.png')]
    for i in ids: Image.open(f'{sys.argv[1]}/{g}/{i}.png').save(f'{d}/{i}.png', optimize=True)
    for app in SHARED.get(g, [g]): out[app] = {i: f'{g}/{i}' for i in ids}
json.dump(out, open(f'{ROOT}/data/own-sprites.json', 'w'), indent=0)
print({k: len(v) for k, v in out.items()})
