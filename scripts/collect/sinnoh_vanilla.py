"""Original Platinum: which split first reaches each map, item, person, grass and water tile.
Blockades are the game's own people and flags. python3 -I sinnoh_vanilla.py <pokeplatinum> <out.json>
Diamond/Pearl: python3 -I sinnoh_vanilla.py <pokediamond> <out.json> <dp.json from dp_convert.py>"""
import json,struct,sys,os,collections,re
R,OUT=sys.argv[1:3];RP=False;DP=json.load(open(sys.argv[3])) if len(sys.argv)>3 else None
M=R+'/res/field/maps/'
ST=('roark gardenia maylene wake fantina byron candice volkner league postgame' if DP else 'roark gardenia fantina maylene wake byron candice volkner league postgame').split()
LAND=R+'/files/fielddata/land_data/land_data_release/narc_%04d.bin' if DP else R+'/res/field/mapmodels/data/map_data_%03d.bin'
grp={(k if k!='0' else 'TownsAndRoutes'):g for k,g in DP['mats'].items()} if DP else {g['id']:g for g in json.load(open(M+'groups.json'))}
bins={}
def tiles(n):
    if n not in bins:
        b=open(LAND%n,'rb').read(); bins[n]=struct.unpack('<1024H',b[16:2064])
    return bins[n]
maps={}
if DP:
    for v in DP['maps']: maps['MAP_HEADER_'+v['d'].upper()]=dict(d=v['d'],g='TownsAndRoutes' if v['matrix']==0 else str(v['matrix']),e=v['events'],t=v['type'])
for d in [] if DP else os.listdir(M):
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
# maps the story closes until a flag is set (longest name wins); everything else is decided by walking
OV=dict(lake_valor='volkner',valor_cavern='volkner',lake_acuity='volkner',acuity_cavern='volkner',verity_cavern='volkner',lake_verity_low_water='postgame',
 mt_coronet_2f='volkner',mt_coronet_3f='volkner',mt_coronet_4f='volkner',mt_coronet_5f='volkner',mt_coronet_6f='volkner',mt_coronet_outside='volkner',mt_coronet_tunnel='volkner',spear_pillar='volkner',
 galactic_hq='volkner',veilstone_city_galactic_warehouse='wake',spring_path='volkner',sendoff_spring='volkner',turnback_cave='volkner',distortion_world='volkner',
 snowpoint_temple='postgame',route_224='postgame',victory_road_1f_room_2='postgame',victory_road_1f_room_3='postgame',flower_paradise='postgame',seabreak_path='postgame',fight_area='postgame',survival_area='postgame',resort_area='postgame',
 stark_mountain='postgame',newmoon='postgame',fullmoon='postgame',iron_island='byron',iron_ruins='postgame',iceberg_ruins='postgame',rock_peak_ruins='postgame',mt_coronet_iceberg_ruins='postgame',hall_of_origin='postgame',battle='postgame',pal_park='postgame',
 pokemon_league='league',route_222='volkner',sunyshore='volkner',route_216='candice',route_217='candice',acuity_lakefront='candice',snowpoint='candice',team_galactic_eterna_building='fantina',cycle_shop='fantina',
 # open once Veilstone is reached; listed after Maylene, the order of the level caps
 route_214='wake',maniac_tunnel='wake',ruin_maniac='wake',solaceon_ruins_maniac_tunnel='wake',valor_lakefront='wake',route_213='wake',pastoria='wake',great_marsh='wake',route_212='wake',grand_lake='wake',pokemon_mansion='wake',trophy_garden='wake',restaurant='wake',route_206='fantina',old_chateau='fantina')
if DP: # bike, Cut and Hearthome come before Maylene, Fantina is fifth and there is no Distortion World
    OV={k:{'fantina':'maylene'}.get(v,v) for k,v in OV.items()};OV.pop('route_212')
    OV.update(route_212_south='wake',spring_path='postgame',sendoff_spring='postgame',turnback_cave='postgame',lake_valor='volkner',iron_island='byron',canalave='byron')
for n in range(225,231): OV[f'route_{n}']='postgame'
def opens(m):
    d=maps[m]['d'];c=[k for k in OV if d.startswith(k)]
    return ST.index(OV[max(c,key=len)]) if c else 0
OPEN={m:opens(m) for m in maps}
# people who stand in the way until a split
GATE={'HEARTHOME_CITY_ROUTE_209_BLOCKADE':'maylene','ROUTE_212_BLOCKADE':'wake','ROUTE_210_SOUTH_PSYDUCK':'byron','ROUTE_218_BLOCKADE':'byron','VALOR_LAKEFRONT_COLLECTOR':'volkner',
 'MT_CORONET_1F_NORTH_ROOM_1_GRUNTS_M':'candice','VICTORY_ROAD_1F_COLLECTOR':'postgame','VEILSTONE_GALACTIC_GRUNTS':'volkner','ROUTE_206_CYCLING_ROAD_NORTH_GATE_SCIENTIST_M':'fantina','ETERNA_CITY_GALACTIC_GRUNTS':'gardenia'}
USE=dict(bike='fantina',rocksmash='gardenia',cut='fantina',surf='byron',strength='candice',climb='volkner',waterfall='league')
if DP:
    USE.update(bike='maylene',cut='maylene',surf='fantina')
    GATE.update(ROUTE_210_SOUTH_PSYDUCK='fantina',ROUTE_212_BLOCKADE='maylene',ROUTE_218_BLOCKADE='byron',ROUTE_206_CYCLING_ROAD_NORTH_GATE_SCIENTIST_M='maylene')
if RP: USE.update(rocksmash='roark',cut='roark',strength='roark')
blk={};warp={};wid={};items=[]
for m,v in maps.items():
    g=v['g'];gk=(g,) if g==W else (g,m)
    v['k']=gk
    for o in v['e'].get('object_events') or []:
        q={'OBJ_EVENT_GFX_ROCK_SMASH':'rocksmash','OBJ_EVENT_GFX_CUT_TREE':'cut','OBJ_EVENT_GFX_STRENGTH_BOULDER':'strength'}.get(o['graphics_id'])
        if q: blk[gk+(o['x'],o['z'])]=q
        f=str(o.get('hidden_flag'))
        for k,st in GATE.items():
            if f.endswith(k): blk[gk+(o['x'],o['z'])]=st
        if o['graphics_id']=='OBJ_EVENT_GFX_POKEBALL' and str(o.get('script','')).startswith('VisibleItems'):
            items.append((m,o['script'].split('ITEM_')[-1] if DP else o['script'].split('_',2)[-1],'ball',o['x'],o['z'])); blk[gk+(o['x'],o['z'])]='item'
    for b in v['e'].get('bg_events') or []:
        if b.get('hidden_item'): items.append((m,b.get('item') or b['hidden_item'],'hidden',b['x'],b['z']))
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
    if stage>=ST.index('postgame'):
        for m in('MAP_HEADER_FIGHT_AREA','MAP_HEADER_NEWMOON_ISLAND','MAP_HEADER_FULLMOON_ISLAND'):
            for w in maps[m]['e'].get('warp_events') or []: push(m,w['x'],w['z']+1,None)
    if stage>=ST.index('wake'): # Great Marsh tram
        for n in range(1,7):
            m=f'MAP_HEADER_GREAT_MARSH_{n}'
            for w in maps[m]['e'].get('warp_events') or []: push(m,w['x'],w['z'],None)
            for o in (maps[m]['e'].get('object_events') or [])+(maps[m]['e'].get('bg_events') or []):
                if 'QuickTramStation' in str(o.get('script')):
                    for a in range(-3,4):
                        for c in range(1,4):
                            t=tile(maps[m]['g'],o['x']+a,o['z']+c)
                            if t is not None and not t>>15: push(m,o['x']+a,o['z']+c,None)
    while q:
        m,x,z=q.popleft();g=maps[m]['g'];K=maps[m]['k'];me=K+(x,z);t=tile(g,x,z);bh=(t or 0)&0xff
        for d,(dx,dz) in DIR.items():
            nx,nz=x+dx,z+dz;t=tile(g,nx,nz)
            q0=blk.get(K+(nx,nz))
            if q0 in ST and ST.index(q0)>stage: continue
            if K+(nx,nz) in warp:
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
            elif o in ST:
                if ST.index(o)>stage: continue
            elif o and o not in have: continue
            if b in(0x10,0x15) and 'surf' not in have: continue
            if b==0x13:
                if 'waterfall' not in have: continue
                col=0
            if b in(0x4b,0x4c):
                if 'climb' not in have: continue
                if (b==0x4b)!=(d in'NS'): continue
                col=0
            if b in(0xd9,0xda) and d!='S' and 'bike' not in have: continue
            if b in(0xd7,0xd8):
                if 'bike' not in have: continue
                col=0
                if (b==0xd7)==(d=='E'): # jump off the ramp
                    for u in range(2,6):
                        t2=tile(g,nx+dx*u,nz)
                        if t2 is not None and not t2>>15 and blk.get(K+(nx+dx*u,nz)) is None: push(owner(m,nx+dx*u,nz),nx+dx*u,nz,me);break
            if col and not(K+(nx,nz) in warp): continue
            if col: continue
            push(owner(m,nx,nz),nx,nz,me)
    return seen
if __name__=='__main__':
    first={};got={};npc={};land={};water={};honey={}
    # honey trees are models placed on the map: 48-byte records after the tiles
    HID=[l.strip() for l in open(R+'/res/field/props/models/map_prop_models.order')].index('honey_tree.nsbmd') if not DP else 26;trees={}
    for r,row in enumerate(grp[W]['maps']):
        for c,mm in enumerate(row):
            if mm=='MAP_NONE': continue
            b=open(LAND%int(mm[4:]),'rb').read();a,p=struct.unpack('<2I',b[:8])
            for o in range(16+a,16+a+p,48):
                i,x,y,z=struct.unpack('<I3i',b[o:o+16])
                if i==HID: trees[wh[r][c]]=(c*32+16+x//65536,r*32+16+z//65536)
    for s,n in enumerate(ST):
        have={k for k,v in USE.items() if ST.index(v)<=s}
        seen=run(have,s);cnt=0
        for k,(m,_) in seen.items():
            g=maps[m]['g'];x,z=k[-2:]
            if m not in first: first[m]=n;cnt+=1
            b=(tile(g,x,z) or 0)&0xff
            if b in(2,3): land.setdefault(m,{}).setdefault(n,0)
            if b in(2,3) and 1: land[m][n]+=1
            if m not in water or water[m][0] is None or water[m][1] is None:
                w=water.setdefault(m,[None,None])
                if b in(0x10,0x15) and w[1] is None: w[1]=n
                if w[0] is None and any(((tile(g,x+a,z+c) or 0)&0xff) in(0x10,0x15) for a,c in DIR.values()): w[0]=n
        for t,(x,z) in trees.items():
            if t not in honey and any((W,x+a,z+c) in seen for a in range(-3,4) for c in range(-3,4)): honey[t]=n
        for it in items:
            if it in got: continue
            k=maps[it[0]]['k'];x,z=it[3:]
            if any(k+(x+a,z+c) in seen for a,c in [(0,0)]+list(DIR.values())): got[it]=n
        for m,v in maps.items():
            for i,o in enumerate(v['e'].get('object_events') or []):
                if (m,i) in npc: continue
                if any(v['k']+(o['x']+a*q,o['z']+c*q) in seen for a,c in DIR.values() for q in(1,2)): npc[m,i]=n
        print(n,len(seen),cnt,file=sys.stderr)
    print(len(trees),{t[11:]:(p,honey.get(t)) for t,p in trees.items()},file=sys.stderr)
    out={'honey':{maps[t]['d']:h for t,h in honey.items()},'maps':{v['d']:dict(group=v['g'],first=first.get(m),opens=ST[OPEN[m]],land=land.get(m),water=water.get(m),
        people=[dict(script=o.get('script'),gfx=o['graphics_id'],flag=o.get('hidden_flag'),**{'from':npc.get((m,i))}) for i,o in enumerate(v['e'].get('object_events') or [])]) for m,v in maps.items()},
     'items':[dict(map=maps[i[0]]['d'],item=i[1],kind=i[2],x=i[3],z=i[4],**{'from':got.get(i)}) for i in items]}
    json.dump(out,open(OUT,'w'),indent=0)
