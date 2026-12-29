"""Makes the 72x52 boss pictures and data/boss-pictures.json.
Usage: python boss_pictures.py <trainer pictures read from the games> <pokeemerald-rogue front_pics> <Pokemon Showdown sprites> <pokeemerald front_pics>
Each game folder holds <picture>.png and trainers.json (name, class, pic), so people are matched by the game's own list."""
import json, os, re, sys, unicodedata
from PIL import Image

ROM, ROGUE, SD, EMERALD = sys.argv[1:5]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'static/assets/img/leaders')
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).strip('-')
key = lambda s: slug(s).replace('-and-', '-').replace('-', '')
pictures, made = {}, set()


def sprite(f):
    im = Image.open(f)
    if im.mode == 'P' and 'transparency' not in im.info:  # colour 0 is see-through on the GBA
        im.info['transparency'] = 0
    im = im.convert('RGBA')
    if im.width == 64: im = im.crop((0, 0, 64, 64))
    return im.crop(im.getchannel('A').getbbox())


def save(name, *files):
    """Feet are cut off where needed, like the pictures the app came with; two people stand side by side"""
    if name not in made:
        out = Image.new('RGBA', (72, 52))
        for i, f in enumerate(files):
            s = sprite(f)
            if s.width > 60 and len(files) == 1: s = s.crop(((s.width - 60) // 2, 0, (s.width + 60) // 2, s.height))  # wider ones cover the arrow and the name
            x = 36 - s.width // 2 + ([0] if len(files) == 1 else [-16, 16])[i]
            layer = Image.new('RGBA', (72, 52)); layer.paste(s, (x, max(0, 52 - s.height)))
            out = Image.alpha_composite(out, layer)
        out.save(f'{OUT}/{name}.png', optimize=True)
        out.save(f'{OUT}/{name}.webp', lossless=True)
        made.add(name)
    return name


def put(game, who, name): pictures.setdefault(game, {})[who] = name


# ---------- hacks whose files hold their own pictures
EMERALD_LIKE = {slug(f[:-4].replace('_front_pic', '')): sprite(f'{EMERALD}/{f}').getchannel('A').tobytes() for f in os.listdir(EMERALD) if f.endswith('.png')}
RIVALS = {'radical-red': {'rival-1': 106, 'champion': 125, '*': 124}, 'unbound': {'*': 8}}
BY_HAND = {'unbound': {'marlon-1': 73, 'marlon-2': 73, 'marlon-3': 55, 'james': 0, 'ivory-1': 74, 'gruff': 31}, 'gaia': {'akuto': 106}}
MARIOMON = {'toadsworth': 108, 'bowser': 101, 'peach': 96, 'luigi': 94, 'koopa-troop-admin': 100, 'daisy': 142, 'penny': 117, 'jimmy-t': 116, 'ashley': 113, 'red': 89, 'wario': 137, 'kamek': 97, 'goomp': 134, 'paraplonk': 135, 'waluigi': 118,
            'donkey-kong': 123, 'sgt-guy': 124, 'pauline': 139, 'rosalina': 141, 'elite-peach': 96, 'e-gadd': 138, 'champion': 140, 'captain-toad': 95, 'bowser-jr': 131, 'mr-l': 140}
GAMES = {'gaia': ['gaia'], 'unbound': ['unbound-vanilla', 'unbound-difficult', 'unbound-expert', 'unbound-insane'], 'radical-red': ['radical-red', 'radical-red-hardcore'],
         'emerald-seaglass': ['emerald-seaglass'], 'emerald-kaizo': ['emerald-kaizo'], 'run-and-bun': ['run-and-bun'], 'inclement-emerald': ['inclement-emerald'], 'elite-redux': ['elite-redux']}
OWN = {'gaia', 'unbound', 'radical-red', 'emerald-seaglass'}  # every picture is the hack's own; the others keep most of Emerald's
for rom, games in GAMES.items():
    people = {}
    for t in json.load(open(f'{ROM}/{rom}/trainers.json'))['trainers']:
        people.setdefault(key(t['name']), {}).setdefault(t['pic'], []).append(t['class'])
    for game in games:
        for b in json.load(open(f'{ROOT}/data/games/{game}.json'))['bosses']:
            pics = []
            hand = BY_HAND.get(rom, {}).get(b['id'])
            if hand is None and b['name'] in ('Rival', 'Blue') and rom in RIVALS: hand = RIVALS[rom].get(b['id'], RIVALS[rom]['*'])
            if hand is not None: pics = [hand]
            else:
                for who in ([b['name']] if key(b['name']) in people else re.split(r' and | or ', b['name'])):
                    if key(who).startswith('winstrate'): who = who.split()[-1]
                    if who == 'Aqua Grunt': who = 'Grunt'
                    p = people.get(key(who), {})
                    want = (b.get('title') or '').lower().split(',')[0]
                    if p: pics.append(max(p, key=lambda n: (max(c.lower() in want or want in c.lower() for c in p[n]), 'Player' not in p[n], len(p[n]), -n)))
                if ' or ' in b['name'] : pics = pics[:1]
                pics = list(dict.fromkeys(pics))[:2]
            if not pics: print('no picture:', game, b['id'], b['name']); continue
            fs = [f'{ROM}/{rom}/{n}.png' for n in pics]
            if rom not in OWN and all(sprite(f).getchannel('A').tobytes() in EMERALD_LIKE.values() for f in fs) and b['name'] not in ('Red', 'Chelle', 'Winstrate Vito', 'Aqua Grunt', 'Greta', 'Lucy', 'Spenser'): continue
            put(game, b['id'], save(f'{rom}-{"-".join(map(str, pics))}', *fs))

for b in json.load(open(f'{ROOT}/data/games/super-mariomon.json'))['bosses']:
    n = MARIOMON[re.sub(r'-\d$', '', b['id'])]; put('super-mariomon', b['id'], save(f'super-mariomon-{n}', f'{ROM}/super-mariomon/{n}.png'))

# ---------- Emerald Rogue: everyone who can turn up in a run
files = {}
for d, _, fs in os.walk(ROGUE):
    for f in fs:
        if f.endswith('.png'): files[key(re.sub(r'_front_pic|^leader_|^elite_four_|^champion_', '', f[:-4]))] = os.path.join(d, f)
ALIAS = {'raven': 'pokemonbreederf', 'tmk4': 'tails', 'profkukui': 'kukui', 'profoak': 'professoroak', 'ls7': 'lightningstrike7', 'liza': 'tateliza', 'blue': 'rival'}
pools = json.load(open(f'{ROOT}/data/generated/emerald-rogue.json'))['pools']
for who in sorted({p.split('|')[0] for k in ('gym-leaders', 'elite-four', 'champions', 'rivals') for p in pools[k]}):
    f = files.get(ALIAS.get(key(who), key(who)))
    if f: put('emerald-rogue', who, save(f'rogue-{slug(who)}', f))
    else: print('no picture: emerald-rogue', who)

# ---------- people of the official games, from Pokemon Showdown; the artists are named where they are known
for who, f, author in [('Zinnia', 'zinnia', 'Gnomowladny'), ('AZ', 'az', 'Gnomowladny'), ('Arven', 'arven-s', 'kyledove'), ('Lyra', 'lyra', ''), ('Ethan', 'ethan', ''), ('Hilbert', 'hilbert', ''), ('Hilda', 'hilda', ''),
                       ('Buck', 'buck', ''), ('Kiyo', 'blackbelt-gen4', ''), ('Gambler John Keating', 'gambler', ''), ('Rocket Executive', 'rocketexecutive-gen2', '')]:
    name = save(f'sd-{f}', f'{SD}/{f}.png')
    put('*', who, {'src': name, 'author': author, 'link': 'https://play.pokemonshowdown.com/sprites/trainers/'} if author else name)
for game in ('gold-version', 'silver-version', 'crystal-version'):  # two of the executives are women
    for b in ('executive-2', 'executive-5'): put(game, b, save('sd-rocketexecutivef-gen2', f'{SD}/rocketexecutivef-gen2.png'))
for img, f, author in [('swsh-marnie-2', 'marnie-league', 'ZacWeavile'), ('swsh-bede-2', 'bede-leader', 'Brumirage')]:
    save(img, f'{SD}/{f}.png'); put('*', img, {'src': img, 'author': author, 'link': 'https://play.pokemonshowdown.com/sprites/trainers/'})
put('*', 'rs-zinnia', pictures['*']['Zinnia']); put('*', 'xy-az', pictures['*']['AZ'])
put('*', 'unbound-ivory-zeph', save('unbound-74-116', f'{ROM}/unbound/74.png', f'{ROM}/unbound/116.png'))
for who in ('Morimoto', 'Nishino'): put('*', who, save(f'blwh-{who.lower()}', f'{ROM}/black-2/{who.lower()}.png'))
for who in ('Greta', 'Lucy', 'Spenser'):
    f = [x for x in os.listdir(EMERALD) if who.lower() in x][0]; put('*', who, save(f'rs-{who.lower()}', f'{EMERALD}/{f}'))
for who, img in {'Li': 'gs-elderli', 'Zuki': 'gs-kimono', 'Naoko': 'gs-kimono', 'Miki': 'gs-kimono', 'Sayo': 'gs-kimono', 'Kuni': 'gs-kimono', 'Dulse': 'sm-dulse', 'Soliera': 'sm-soliera',
                 'Ingo & Emmet': 'blwh-ingo-emmet', 'Lenora and Hawes': 'blwh-lenora', 'blazevolt-lenora-hawes': 'blwh-lenora'}.items(): put('*', who, img)

# the original app's own entries, by name
pictures['emrunbun'] = {'Chelle': 'run-and-bun-90', 'Winstrate Vito': 'run-and-bun-3'}
pictures['blazingem'] = {'Serena': 'xy-serena', 'Bede': 'swsh-bede'}
blake = Image.open(f'{ROM}/blazing-emerald/blake.png').convert('RGBA').crop((4, 12, 76, 64))  # head and shoulders, from the hack's wiki
for e, o in (('png', {'optimize': True}), ('webp', {'lossless': True})): blake.save(f'{OUT}/blazing-emerald-blake.{e}', **o)
put('blazingem', 'Blake', 'blazing-emerald-blake')

# ---------- Glazed: read out of the official 9.1 patch; three of the leaders from the wiki
glazed = {}
for t in json.load(open(f'{ROM}/glazed/trainers.json'))['trainers']: glazed[key(t['name'])] = t['pic']  # the last entry is the grown-up one
PEOPLE = {'Pokemon Trainer Red': 'Red', 'PokeFan X': 'Trainer X', 'Spark': 'Sparky'}
first = json.load(open(f'{ROOT}/data/original/league/glazed.fire.json'))
for b in first.values():
    if not b.get('name'): continue
    names = PEOPLE.get(b['name'], re.sub(r'(Fusion Boss|Champion|Gym Guardian|Alpha Leader|Alpha) ', '', b['name'])).split(' & ')
    pics = [42 if n == 'Wattson' else glazed.get(key(n)) for n in names]
    if None in pics or b['name'] == 'Wattson': print('no picture: glazed', b['name']); continue
    put('glazed', b['name'], save(f'glazed-{"-".join(map(str, pics))}', *[f'{ROM}/glazed/{n}.png' if os.path.exists(f'{ROM}/glazed/{n}.png') else f'{ROM}/glazed/{n:02}.png' for n in pics]))
# ---------- New Generations: read out of the game, version of April 7 2024
NG = {'Gym Leader Joey': 82, 'Duff & Eda': 129, 'Franklin': 90, 'Gym Leader Charles': 91, 'Gym Leader AAAAAAAHHH': 126, 'Gym Leader Bob': 83, 'Gym Leader Deidara': 89, 'Gym Leader Eevolove': 14,
      'Admin': 109, 'Admin 1': 109, 'Admin 2': 109, 'Admin (protecting elevator key)': 109, 'Rival': 124, 'r1': 106, 'r2': 106, 'Champion': 125}
for who, n in NG.items(): put('newgen', who, save(f'new-generations-{n}', f'{ROM}/new-generations/{n}.png'))
put('platinum-kaizo', 'sinister-hooded-figure', save('platinum-kaizo-sinister-hooded-figure', f'{ROM}/platinum-kaizo/sinister-hooded-figure.png'))

json.dump(pictures, open(f'{ROOT}/data/boss-pictures.json', 'w'), indent=1, ensure_ascii=False)
print(len(made), 'pictures')
