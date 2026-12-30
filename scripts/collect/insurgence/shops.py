"""Shops, TM list, move tutors and Game Corner prizes of the Insurgence wiki. Usage: python3 -I shops.py pages.json outdir"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wiki import tmpl, args, clean
p = json.load(open(sys.argv[1])); out = sys.argv[2]
nc = lambda t: re.sub(r'<!--.*?-->', '', p[t], flags=re.S)
tms = []
for _, s in tmpl(nc('TM Locations'), 'TM'):
    a, _n = args(s); tms.append([a[0], clean(a[2]), clean(a[3]) if len(a) > 3 else '', next((clean(z) for z in a[4:] if re.search(r'\d', z)), ''), 'HM' in a[4:]])
json.dump(tms, open(out + '/tms.json', 'w'), ensure_ascii=False)
shops = {}; JUNK = r'Hat$|Cap$|Shirt|Pants|Pack$|Dye|Hair|Headband|Helmet|Fedora|Beret|Beanie|Ears|Horns|Crown|suit|Fresh Water|Soda Pop|Lemonade|Moomoo|Coin|Lords Suit|Jumppants|Shaved'
for t in ['Black Market', 'Helios Department Store', 'Torren Game Corner', 'Route 15', 'Kepler City', 'Murk Forest', 'Gaea Town', 'Battle Frontier', 'Cerebrum Town', 'Nasca Town', 'Hekate Town', 'Oranos Town', 'Narra Town']:
    x = nc(t)
    for _, s in tmpl(x, 'shopitem'):
        a, _n = args(s)
        if re.search(JUNK, a[0]) and a[0] != 'Fur Coat': continue
        shops.setdefault(t, []).append([a[0].replace('&nbsp;', ' ').strip(), a[1]])
json.dump(shops, open(out + '/shops.json', 'w'), ensure_ascii=False)
json.dump([[a[0], a[1], n.get('lv', '')] for _, s in tmpl(nc('Torren Game Corner'), 'shopmon') for a, n in [args(s)]], open(out + '/corner.json', 'w'))
tut, x = {}, nc('Move Tutor')
for sec in re.split(r'\n(?===[^=])', x)[1:]:
    t = clean(re.match(r'==(.*?)==', sec)[1]).replace(' (Spider Nest)', '')
    m = [args(s)[0][0] for _, s in tmpl(sec, 'tutormv')]
    if m: tut[t] = m
json.dump(tut, open(out + '/tutors.json', 'w'), ensure_ascii=False)
print(len(tms), {k: len(v) for k, v in shops.items()}, {k: len(v) for k, v in tut.items()}); print(json.dumps(shops)[:3500])
