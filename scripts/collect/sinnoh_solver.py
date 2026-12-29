"""Walk the decompiled Platinum maps split by split. python3 -I solver.py <pokeplatinum> <game.json> <out.json>"""
import json,struct,sys,os,collections
R,GAME,OUT=sys.argv[1:4]
RP=GAME.endswith('renegade-platinum.json')
M=R+'/res/field/maps/'
G=json.load(open(GAME)); ST=[s['id'] for s in G['splits']]
grp={g['id']:g for g in json.load(open(M+'groups.json'))}
bins={}
def tiles(n):
    if n not in bins:
        b=open(f'{R}/res/field/mapmodels/data/map_data_{n:03d}.bin','rb').read(); bins[n]=struct.unpack('<1024H',b[16:2064])
    return bins[n]
maps={}
for d in os.listdir(M):
    if os.path.exists(M+d+'/header.json') and os.path.exists(M+d+'/events.json'):
        h=json.load(open(M+d+'/header.json'));e=json.load(open(M+d+'/events.json'))
        maps['MAP_HEADER_'+d.upper()]=dict(d=d,g=h['mapGroup'],e=e)
W='TownsAndRoutes'
wh=grp[W]['headers']
def tile(g,x,z):
    m=grp[g]['maps'];r,c=z//32,x//32
    if x<0 or z<0 or r>=len(m) or c>=len(m[0]) or m[r][c]=='MAP_NONE': return None
    return tiles(int(m[r][c][4:]))[(z%32)*32+x%32]
def owner(node_map,x,z):
    g=maps[node_map]['g']; h=grp[g].get('headers')
    if h:
        r,c=z//32,x//32
        if 0<=r<len(h) and 0<=c<len(h[0]):
            return h[r][c] if h[r][c]!='MAP_HEADER_EVERYWHERE' else node_map
    return node_map
# split in which the story first lets the player into each map
AREA={a['id']:min((ST.index(p['from']) for p in a['pools']),default=None) for a in G['areas']}
for i in G['items']:
    k=i['area'];s=ST.index(i['from']); AREA[k]=s if AREA.get(k) is None else min(AREA[k],s)
OV=dict(sandgem_town='roark',jubilife_city='roark',oreburgh_city='roark',floaroma_town='gardenia',eterna_city='gardenia',
 hearthome_city='fantina',amity_square='maylene',solaceon_town='maylene',veilstone_city='maylene',celestic_town='byron',snowpoint_city='candice',canalave_city='byron',
 pastoria_city='wake',sunyshore_city='volkner',route_210_north='byron',route_211_east='byron',route_211_west='gardenia',mt_coronet='gardenia',
 route_204_north='gardenia',route_204_south='roark',route_205_south='gardenia',route_205_north='gardenia',spear_pillar='volkner',lake_verity='roark',verity='roark',
 victory_road='league',route_224='league',spring_path='volkner',valor_cavern='volkner',acuity='candice',route_207='roark',route_206='gardenia',fight_area='postgame',survival_area='postgame',
 iron_island='byron',great_marsh='wake',snowpoint_temple='postgame',galactic_hq='volkner',veilstone_store='maylene',route_216='candice',route_217='candice',route_213='wake',route_215='maylene',route_214='maylene')
if RP: # the hack sends the player to Route 216 before Gardenia and removes every Cut tree, breakable rock and boulder
    OV.update(snowpoint_temple='volkner',route_216='gardenia',route_211_east='gardenia',celestic_town='gardenia',amity_square='fantina',veilstone_store='maylene')
def opens(m):
    d=maps[m]['d']; best=None
    for k,v in OV.items():
        if d.startswith(k) and (best is None or len(k)>len(best[0])): best=(k,ST.index(v))
    if best: return best[1]
    k=d.replace('_','-'); c=[a for a in AREA if k.startswith(a)]
    return AREA[max(c,key=len)] if c else 0
OPEN={m:opens(m) for m in maps}
USE=dict(rocksmash='gardenia',cut='fantina',surf='byron',strength='candice',climb='volkner',waterfall='league')
if RP: USE.update(rocksmash='roark',cut='roark',strength='roark')
blk={};warp={};wid={};items=[]
for m,v in maps.items():
    g=v['g'];gk=(g,) if g==W else (g,m)
    v['k']=gk
    for o in v['e'].get('object_events') or []:
        q={'OBJ_EVENT_GFX_ROCK_SMASH':'rocksmash','OBJ_EVENT_GFX_CUT_TREE':'cut','OBJ_EVENT_GFX_STRENGTH_BOULDER':'strength'}.get(o['graphics_id'])
        if q: blk[gk+(o['x'],o['z'])]=q
        if o['graphics_id']=='OBJ_EVENT_GFX_POKEBALL' and str(o.get('script','')).startswith('VisibleItems'):
            items.append((m,o['script'].split('_',2)[-1],'ball',o['x'],o['z'])); blk[gk+(o['x'],o['z'])]='item'
    for b in v['e'].get('bg_events') or []:
        if b.get('hidden_item'): items.append((m,b['hidden_item'],'hidden',b['x'],b['z']))
    for i,w in enumerate(v['e'].get('warp_events') or []):
        warp[gk+(w['x'],w['z'])]=w; wid[(m,w['id'])]=(w['x'],w['z']); wid[(m,i)]=(w['x'],w['z'])
DIR=dict(E=(1,0),W=(-1,0),N=(0,-1),S=(0,1))
JMP={0x38:'E',0x39:'W',0x3a:'N',0x3b:'S',0x5a:'N',0x5b:'S',0x5c:'W',0x5d:'E'}
B={0x30:'E',0x31:'W',0x32:'N',0x33:'S',0x34:'NE',0x35:'NW',0x36:'SE',0x37:'SW',0x49:'NS',0x4a:'EW'}
OPP=dict(E='W',W='E',N='S',S='N')
def run(have,stage,free=()):
    start=('MAP_HEADER_TWINLEAF_TOWN',)
    w=(maps[start[0]]['e']['warp_events'] or [])[0]
    q=collections.deque([(start[0],w['x'],w['z']+1)]);seen={};
    def push(m,x,z,p):
        k=maps[m]['k']+(x,z)
        if k in seen or OPEN.get(m,0)>stage: return
        seen[k]=(m,p);q.append((m,x,z))
    f=q.popleft();push(*f,None)
    # ferry from Canalave, a script and not a warp
    if stage>=ST.index('byron'):
        w=maps['MAP_HEADER_IRON_ISLAND']['e']['warp_events'][0];push('MAP_HEADER_IRON_ISLAND',w['x'],w['z']+1,None)
    if stage>=ST.index('wake'): # Great Marsh tram
        for n in range(1,7):
            m=f'MAP_HEADER_GREAT_MARSH_{n}'
            for w in maps[m]['e'].get('warp_events') or []: push(m,w['x'],w['z'],None)
    while q:
        m,x,z=q.popleft();g=maps[m]['g'];K=maps[m]['k'];me=K+(x,z);t=tile(g,x,z);bh=(t or 0)&0xff
        for d,(dx,dz) in DIR.items():
            nx,nz=x+dx,z+dz;t=tile(g,nx,nz)
            if K+(nx,nz) in warp or me in warp and False:
                w=warp[K+(nx,nz)];dm=w['dest_header_id']
                if dm in maps:
                    p=wid.get((dm,w['dest_warp_id']))
                    if p and not(t is not None and t>>15 and (t&0xff) in(0,)): push(dm,p[0],p[1],me)
            if t is None: continue
            b=t&0xff;col=t>>15
            if d in B.get(bh,'') or OPP[d] in B.get(b,''): continue
            if b in JMP:
                if JMP[b]==d:
                    n=2 if b>=0x5a else 1
                    if b>=0x5a and not col: pass
                    nx+=dx*n;nz+=dz*n;t=tile(g,nx,nz)
                    if t is None: continue
                    b=t&0xff;col=t>>15
                elif col: continue
            o=blk.get(K+(nx,nz))
            if o=='item': pass
            elif o and o not in have: continue
            if b in(0x10,0x15) and 'surf' not in have: continue
            if b==0x13:
                if 'waterfall' not in have: continue
                col=0
            if b in(0x4b,0x4c):
                if 'climb' not in have: continue
                if (b==0x4b)!=(d in'NS'): continue
                col=0
            if b in(0xd7,0xd8): col=0
            if col and not(K+(nx,nz) in warp): continue
            if col: continue
            push(owner(m,nx,nz),nx,nz,me)
    return seen
if __name__=='__main__':
    got={}
    for s,n in enumerate(ST):
        have={k for k,v in USE.items() if ST.index(v)<=s}
        seen=run(have,s)
        for it in items:
            if it in got: continue
            m,_,kind,x,z=it;k=maps[m]['k']
            near=[(x,z)]+[(x+a,z+b) for a,b in DIR.values()]
            if any(k+(a,b) in seen for a,b in near): got[it]=s
        print(n,len(seen),sum(v==s for v in got.values()),file=sys.stderr)
    json.dump([dict(map=maps[i[0]]['d'],item=i[1],kind=i[2],x=i[3],z=i[4],**{'from':ST[got[i]] if i in got else None}) for i in items],open(OUT,'w'),indent=0)
