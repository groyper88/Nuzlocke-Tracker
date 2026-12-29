"""Items of Emerald Seaglass 3.0, read from the game (JSON of dump_seaglass.py), with the split of the same spot in Emerald.
Usage: python items.py <dump.json> <pret/pokeemerald> <emerald.json> <out.json>"""
import json, re, sys
from collections import Counter, defaultdict
D = json.load(open(sys.argv[1])); R = sys.argv[2]; E = json.load(open(sys.argv[3])); IT = {int(k): v for k, v in D['items'].items()}
key = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('é', 'e').replace('item_', '').replace('thunderstone', 'thunderstone'))
gr = json.load(open(R + '/data/maps/map_groups.json')); maps = {}
for g, n in enumerate(gr['group_order']):
    for i, m in enumerate(gr[n]): maps[g, i] = json.load(open(f'{R}/data/maps/{m}/map.json'))
balls = {m[1]: m[2] for f in ('data/scripts/item_ball_scripts.inc',) for m in re.finditer(r'(\w+)::\s*\n\s*finditem (ITEM_\w+)', open(f'{R}/{f}').read())}
kebab = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('.', '').replace("'", '')).strip('-')
SEC = {int(k): kebab(v) if v else None for k, v in D['sections'].items()}
F = defaultdict(list)
for i in E['items']: F[i['area'], key(i['item'])].append(i)
AREA = {a['id'] for a in E['areas']} | {i['area'] for i in E['items']}
out = []
for m in D['maps']:
    v = maps.get((m['group'], m['num'])); a = SEC.get(m['section'])
    if v and v['name'].startswith('Underwater_Route'): a = 'underwater-route-' + v['name'][16:19]
    vb = {}; vh = {}
    if v:
        for o in v.get('object_events', []):
            if o.get('script') in balls: vb[o['x'], o['y']] = balls[o['script']]
        for o in v.get('bg_events', []):
            if o['type'] == 'hidden_item': vh[o['x'], o['y']] = o['item']
    def put(kind, n, x, y, old):
        if n not in IT: return
        t = F.get((a, key(old)), []) if old else []
        out.append(dict(item=IT[n], area=a, kind=kind, map=v['name'] if v else f"{m['group']}.{m['num']}", x=x, y=y, old=old, times=[(q['from'], q['requires'], q['how']) for q in t]))
    for o in m['people']:
        if ['std', 1] in o['script']: put('ball', o['sight'], o['x'], o['y'], vb.get((o['x'], o['y'])))
        else:
            s = o['script']
            for i, c in enumerate(s):
                if c[0] == 'std' and c[1] == 0:
                    z = [q for q in s[max(0, i - 3):i] if q[0] == 'copy' and q[1] == 0x8000]
                    if z: put('person', z[-1][2], o['x'], o['y'], None)
                if c[0] == 'additem': put('person', c[1], o['x'], o['y'], None)
    for part in ('signs', 'tiles', 'start'):
        for o in m[part]:
            s = o['script']
            for i, c in enumerate(s):
                if c[0] == 'std' and c[1] == 0:
                    z = [q for q in s[max(0, i - 3):i] if q[0] == 'copy' and q[1] == 0x8000]
                    if z: put('event', z[-1][2], o.get('x'), o.get('y'), None)
    for o in m['hidden']:
        if o['kind'] == 7: put('hidden', o['item'], o['x'], o['y'], vh.get((o['x'], o['y'])))
print(len(out), Counter((o['kind'], bool(o['old']), bool(o['times'])) for o in out)); print('areas unknown', {o['area'] for o in out} - AREA)
json.dump(out, open(sys.argv[4], 'w'), indent=0)
