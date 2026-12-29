"""Lists what a Pokemon Emerald or FireRed based game file has on each map: item balls, hidden items, items people give, shops,
one-time Pokemon and trainers. It only reads the game file and writes one JSON file.
Variant for Emerald Seaglass 3.0 (newer game engine): fixed places for the item, move and trainer tables,
gift Pokemon given through a native call, and text after double battles no longer read as a script.
Teams: species, item, ability, level, moves, ivs. Item balls: people with std 1, the item id is in 'sight'.
Usage: python3 -I dump_seaglass.py <game.gba> <out.json>"""
import json, re, struct, sys
d = open(sys.argv[1], 'rb').read(); N = len(d); U = struct.unpack_from
u8 = lambda o: d[o]
u16 = lambda o: U('<H', d, o)[0]
u32 = lambda o: U('<I', d, o)[0]
def P(o):
    if o is None or o < 0 or o + 4 > N: return None
    v = u32(o) - 0x8000000
    return v if 0 <= v < N else None
CS = {0: ' ', 0xAB: '!', 0xAC: '?', 0xAD: '.', 0xAE: '-', 0xB4: "'", 0xB3: "'", 0x1B: 'e', 0xB8: ',', 0xBA: '/', 0xFE: ' ', 0xFA: ' ', 0xFB: ' ', 0xF0: ':', 0x2D: '&', 0xB5: '(m)', 0xB6: '(f)'}
for i in range(26): CS[0xBB + i] = chr(65 + i); CS[0xD5 + i] = chr(97 + i)
for i in range(10): CS[0xA1 + i] = str(i)
def T(o, n=40):
    r = ''; i = o
    while i is not None and i < min(N, o + n):
        b = d[i]
        if b == 255: break
        if b == 0xFD: r += '{%02x}' % d[i + 1]; i += 2; continue
        if b == 0xFC: i += 3; continue
        r += CS.get(b, '~'); i += 1
    return r
INV = {v: k for k, v in CS.items() if len(v) == 1}; INV[' '] = 0; INV["'"] = 0xB4
enc = lambda s: bytes(INV[c] for c in s)
def find(b, m=60):
    r = []; i = d.find(b)
    while i >= 0 and len(r) < m: r.append(i); i = d.find(b, i + 1)
    return r
def names(first, second, limit, strides):
    """a table of names with a fixed distance: found by its first two names"""
    for w in (str, str.upper):
        for a in find(enc(w(first)) + b'\xff'):
            for s in strides:
                if T(a + s, 14) == w(second): return a, s
    return None
# ---- maps: headers, the lists of headers, and the list of those lists
def layout(o):
    if o is None or o % 4 or o + 24 > N: return None
    w, h = u32(o), u32(o + 4)
    return (w, h) if 1 <= w <= 300 and 1 <= h <= 300 and all(P(o + k) is not None for k in (8, 12, 16)) else None
def header(o):
    if o + 28 > N or not layout(P(o)) or P(o + 4) is None: return False
    return all(not u32(o + k) or P(o + k) is not None for k in (8, 12))
H = {o for o in range(0, N - 28, 4) if d[o + 3] in (8, 9) and d[o + 7] in (8, 9) and header(o)}
inrun = set(); o = 0
while o < N - 4:
    if P(o) in H: inrun.add(o)
    o += 4
best = (0, 0); o = 0
while o < N - 4:
    if P(o) in inrun:
        s = o
        while o < N - 4 and P(o) in inrun: o += 4
        if (o - s) // 4 > best[1]: best = (s, (o - s) // 4)
    o += 4
groups = [P(best[0] + 4 * i) for i in range(best[1])]; stops = sorted(set(groups + [best[0]])); maps = []
for g, a in enumerate(groups):
    lim = next((x for x in stops if x > a), a + 1600); n = 0
    while a + 4 * n < lim and P(a + 4 * n) in H: maps.append((g, n, P(a + 4 * n))); n += 1
# ---- scripts
L = {0:0,1:0,2:0,3:0,4:4,5:4,6:5,7:5,8:1,9:1,10:2,11:2,12:0,13:0,14:1,15:5,16:2,17:5,18:5,19:5,20:2,21:8,22:4,23:4,24:4,25:4,26:4,27:2,28:2,29:5,30:5,31:5,32:8,33:4,34:4,35:4,36:4,37:2,38:4,39:0,40:2,41:2,42:2,43:2,44:4,45:0,46:0,47:2,48:0,49:2,50:0,51:3,52:2,53:0,54:2,55:1,56:1}
REST = {57:7,58:7,59:7,60:2,61:7,62:7,63:7,64:7,65:7,66:4,67:0,68:4,69:4,70:4,71:4,72:2,73:4,74:4,75:2,76:2,77:2,78:2,79:6,80:8,81:2,82:4,83:2,84:4,85:2,86:4,87:6,88:4,89:4,90:0,91:3,93:0,94:0,95:0,96:2,97:2,98:2,99:6,100:2,101:3,102:0,103:4,104:0,105:0,106:0,107:0,108:0,109:0,110:2,111:4,112:5,113:5,114:0,115:4,116:4,117:4,118:0,119:1,120:4,121:14,122:2,123:4,124:2,125:3,126:1,127:3,128:3,129:3,130:3,131:3,132:3,133:5,134:4,135:4,136:4,137:2,138:3,139:0,140:0,141:0,142:0,143:2,144:5,145:5,146:5,147:3,148:0,149:3,150:2,151:1,152:2,153:2,154:1,155:4,156:2,157:3,158:2,159:2,160:0,161:4,162:8,163:0,164:2,165:0,166:1,167:2,168:5,169:4,170:8,171:2,172:4,173:4,174:0,175:4,176:4,177:7,178:0,179:2,180:2,181:2,182:5,183:0,184:4,185:4,186:4,187:5,188:5,189:4,190:4,191:5,192:2,193:2,194:2,195:1,196:7,197:0,198:3,199:1,200:4,201:0,202:0,203:0,204:0,205:2,206:2,207:0,208:2,209:7,210:3,211:2,212:4,213:4,214:4,215:7,216:0,217:0,218:0,219:4,220:1,221:3,222:3,223:3,224:4,225:3,226:5,227:4,228:3,229:5,230:0,231:0,233:5,232:2,234:6,235:4,238:6}
L.update(REST)
def battle(o):
    n = {0: 2, 1: 3, 2: 3, 3: 1, 4: 3, 5: 2, 6: 4, 7: 3, 8: 4, 9: 2, 10: 2, 11: 0, 12: 2}.get(d[o + 1])
    return None if n is None else (6 + 4 * n, d[o + 1], u16(o + 2), [P(o + 6 + 4 * k) for k in range(n)])
NAT = {}; GIVE = u32(0x30fe23 + 1) & ~1
def walk(o, lim=3000):
    out = []; st = [o]; seen = set()
    while st and lim:
        p = st.pop()
        while p is not None and p < N - 16 and p not in seen and lim:
            lim -= 1; seen.add(p); c = d[p]
            if c == 0x5C:
                r = battle(p)
                if not r: out.append(('bad', c)); break
                out.append(('battle', r[1], r[2])); st += [q for q in r[3][{4: 3, 6: 3, 7: 3, 8: 3}.get(r[1], 2):] if q is not None]; p += r[0]; continue
            if c not in L: out.append(('bad', c)); break
            if c in (2, 3, 12, 13): break
            if c == 4: st.append(P(p + 1))
            elif c == 5: p = P(p + 1); continue
            elif c in (6, 7): st.append(P(p + 2))
            elif c in (8, 9): out.append(('std', d[p + 1]))
            elif c == 0x1A: out.append(('copy', u16(p + 1), u16(p + 3)))
            elif c == 0x16: out.append(('set', u16(p + 1), u16(p + 3)))
            elif c in (0x29, 0x2A, 0x2B): out.append(({0x29: 'setflag', 0x2A: 'clearflag', 0x2B: 'checkflag'}[c], u16(p + 1)))
            elif c == 0x21: out.append(('compare', u16(p + 1), u16(p + 3)))
            elif c in (0x44, 0x45, 0x47): out.append(({0x44: 'additem', 0x45: 'removeitem', 0x47: 'checkitem'}[c], u16(p + 1), u16(p + 3)))
            elif c == 0x79: out.append(('givemon', u16(p + 1), d[p + 3]))
            elif c == 0x7A: out.append(('giveegg', u16(p + 1)))
            elif c == 0xB6: out.append(('wild', u16(p + 1), d[p + 3]))
            elif c == 0x86:
                q = P(p + 1); m = []
                while q is not None and u16(q) and len(m) < 60: m.append(u16(q)); q += 2
                out.append(('mart', m))
            elif c == 0x23:
                f = u32(p + 1) & ~1; NAT[f] = NAT.get(f, 0) + 1
                if f == GIVE:
                    q = p + 5; fl = u32(q + 6); out.append(('givemon', u16(q + 2), u16(q + 4))); p = q + 10 + 2 * bin(fl).count('1'); continue
            p += 1 + L[c]
    return out
KEEP = {'std', 'copy', 'set', 'setflag', 'checkflag', 'compare', 'additem', 'removeitem', 'checkitem', 'givemon', 'giveegg', 'wild', 'mart', 'battle', 'bad'}
out = []; fights = set()
for g, n, h in maps:
    e = P(h + 4); no, nw, nc, nb = d[e:e + 4]; po, pw, pc, pb = [P(e + 4 + 4 * k) for k in range(4)]
    m = dict(group=g, num=n, section=d[h + 20], size=layout(P(h)), people=[], hidden=[], signs=[], tiles=[], start=[], warps=[], conn=[])
    for i in range(no if po is not None else 0):
        q = po + 24 * i; s = P(q + 16)
        m['people'].append(dict(id=d[q], gfx=u16(q + 1) if 0 else d[q + 1], x=u16(q + 4), y=u16(q + 6), type=u16(q + 12), sight=u16(q + 14), flag=u16(q + 20), script=walk(s) if s is not None else []))
    for i in range(nw if pw is not None else 0): q = pw + 8 * i; m['warps'].append([u16(q), u16(q + 2), d[q + 7], d[q + 6]])
    for i in range(nc if pc is not None else 0):
        q = pc + 16 * i; s = P(q + 12)
        if s is not None: m['tiles'].append(dict(x=u16(q), y=u16(q + 2), script=walk(s)))
    for i in range(nb if pb is not None else 0):
        q = pb + 12 * i
        if d[q + 5] >= 5: m['hidden'].append(dict(x=u16(q), y=u16(q + 2), kind=d[q + 5], item=u16(q + 8), flag=u16(q + 10)))
        elif P(q + 8) is not None: m['signs'].append(dict(x=u16(q), y=u16(q + 2), script=walk(P(q + 8))))
    c = P(h + 12)
    if c is not None and u32(c) < 12 and P(c + 4) is not None: m['conn'] = [[d[P(c + 4) + 12 * i], d[P(c + 4) + 12 * i + 8], d[P(c + 4) + 12 * i + 9]] for i in range(u32(c))]
    q = P(h + 8); k = 0
    while q is not None and d[q] and k < 10:
        s = P(q + 1)
        if s is None: break
        if d[q] in (2, 4):
            j = 0
            while s + 8 < N and u16(s) and j < 20:
                if P(s + 4) is not None: m['start'].append(dict(type=d[q], var=u16(s), value=u16(s + 2), script=walk(P(s + 4))))
                s += 8; j += 1
        else: m['start'].append(dict(type=d[q], script=walk(s)))
        q += 5; k += 1
    for part in ('people', 'signs', 'tiles', 'start'):
        for x in m[part]:
            fights |= {y[2] for y in x['script'] if y[0] == 'battle'}
    out.append(m)
# ---- names
res = dict(size=N, groups=[best[0], best[1]], maps=out)
a = 0x67e7d0; res['itemTable'] = [a, 84]
res['items'] = {i: T(a + 84 * (i - 1), 20) for i in range(1, 828) if T(a + 84 * (i - 1), 20) and '~' not in T(a + 84 * (i - 1), 20)}
for key, x, y, cap in (('species', 'Bulbasaur', 'Ivysaur', 2000), ('moves', 'Pound', 'Karate Chop', 1000)):
    f = names(x, y, 0, list(range(10, 30)) + list(range(30, 400, 2)))
    res[key + 'Table'] = f
    if f: res[key] = {i + 1: T(f[0] + f[1] * i, 16) for i in range(cap) if f[0] + f[1] * i + 16 < N and '~' not in T(f[0] + f[1] * i, 16)}
a = 0x6d2a18; res['movesTable'] = [a, 56]; res['moves'] = {}
for i in range(1, 1000):
    q = P(a + 56 * (i - 1))
    if q is None or '~' in T(q, 20): break
    res['moves'][i] = T(q, 20)
# section names: the pointer table that gives most used sections a place name
secs = sorted({m['section'] for m in out}); top = (0,)
for w in ('Littleroot Town', 'LITTLEROOT TOWN', 'Pallet Town', 'PALLET TOWN'):
    for a in find(enc(w) + b'\xff'):
        for p in [x for x in find(struct.pack('<I', a + 0x8000000)) if x % 4 == 0]:
            for st in (4, 8, 12):
                for k in (0, 88):
                    b = p - st * k; ok = sum(bool(re.match(r"^[A-Za-z][A-Za-z0-9.' -]{3,}$", T(P(b + st * s), 24) if 0 <= b + st * s < N - 4 and P(b + st * s) is not None else '')) for s in secs)
                    if ok > top[0]: top = (ok, b, st)
if top[0]: res['sections'] = {s: T(P(top[1] + top[2] * s), 24) if P(top[1] + top[2] * s) is not None else None for s in secs}
# ---- trainers: 36 byte entries, 32 byte team members
a = 0x51c8cc; res['trainerTable'] = [a, 36]; tr = res['trainers'] = {}
for i in range(1, 855):
    o = a + 36 * i; q = P(o + 4); team = []
    for k in range(d[o + 32]):
        m = U('<4H4H', d, q + 32 * k + 12); iv = u32(q + 32 * k + 8)
        team.append(dict(species=m[4], item=m[5], ability=m[6], level=d[q + 32 * k + 26], moves=list(m[:4]), ivs=[iv >> 5 * j & 31 for j in range(6)]))
    tr[i] = dict(cls=d[o + 16], name=T(o + 19, 12), items=list(U('<4H', d, o + 8)), double=d[o + 30], party=team)
json.dump(res, open(sys.argv[2], 'w'), separators=(',', ':'))
print('maps', len(out), 'items named', len(res.get('items', {})), 'species', res['speciesTable'], 'moves', res['movesTable'], 'sections', top[0], 'of', len(secs), 'trainers', len(res.get('trainers', {})), 'fights', len(fights))
if len(sys.argv) > 3: print({hex(k): v for k, v in NAT.items()}, hex(GIVE))
