# kanto_gb.py <pokered|pokeyellow checkout> <out.json>
# Walks the Red/Blue/Yellow maps split by split (usual leader order) with the moves each split allows, and lists the items reached.
import sys,re,json,os
from collections import deque
R=sys.argv[1]+'/';T=lambda f:open(R+f,encoding='utf8',errors='replace').read()
ST='brock misty surge erika koga sabrina blaine giovanni league postgame'.split()
dims={m[1]:(int(m[2]),int(m[3])) for m in re.finditer(r'map_const (\w+),\s*(\d+),\s*(\d+)',T('constants/map_constants.asm'))}
coll={};names=[]
for l in T('data/tilesets/collision_tile_ids.asm').split('\n'):
    m=re.match(r'(\w+)_Coll::',l)
    if m:names.append(m[1]);continue
    if 'coll_tiles' in l and 'MACRO' not in l:
        for x in names:coll[x]={int(h,16) for h in re.findall(r'\$([0-9a-f]{2})',l)}
        if '\t' in l:names=[]
bst={};names=[]
for l in T('gfx/tilesets.asm').split('\n'):
    m=re.match(r'(\w+)_Block::',l)
    if m:names.append(m[1])
    m=re.search(r'INCBIN "(gfx/blocksets/\w+\.bst)"',l)
    if m:
        d=open(R+m[1],'rb').read()
        for x in names:bst[x]=d
        names=[]
norm=lambda s:s.replace('_','').lower()
TS={norm(k):k for k in bst};WATER={'overworld','forest','dojo','gym','ship','shipport','cavern','facility','plateau'}
pair={}
for sec,key in((r'TilePairCollisionsLand::(.*?)db -1','land'),(r'TilePairCollisionsWater::(.*?)db -1','water')):
    for t,a,b in re.findall(r'db (\w+), \$(\w+), \$(\w+)',re.search(sec,T('data/tilesets/pair_collision_tile_ids.asm'),re.S)[1]):pair.setdefault((norm(t),key),set()).update({(int(a,16),int(b,16)),(int(b,16),int(a,16))})
ledge={}
for d,a,b in re.findall(r'SPRITE_FACING_(\w+),\s*\$(\w+), \$(\w+)',T('data/tilesets/ledge_tiles.asm')):ledge.setdefault({'DOWN':(0,1),'LEFT':(-1,0),'RIGHT':(1,0)}[d],set()).add((int(a,16),int(b,16)))
M={};label={}
for f in os.listdir(R+'data/maps/headers'):
    h=T('data/maps/headers/'+f);m=re.search(r'map_header (\w+), (\w+), (\w+)',h)
    if not m:continue
    lab,c,ts=m.groups();t=norm(ts);t={'redshouse1':'redshouse1'}.get(t,t)
    of='data/maps/objects/'+lab+'.asm'
    if c not in dims or not os.path.exists(R+of):continue
    w,H=dims[c];blk=None
    for cand in(lab,):
        if os.path.exists(R+f'maps/{cand}.blk'):blk=open(R+f'maps/{cand}.blk','rb').read()
    if blk is None:
        ms=re.search(r'(?:^|\n)((?:\w+_Blocks::?\s*\n?)*\s*'+lab+r'_Blocks:.*?)INCBIN "(maps/\w+\.blk)"',T('maps.asm'),re.S);blk=open(R+ms[2],'rb').read() if ms else None
    if blk is None:print('no blk',lab);continue
    o=T(of);warps=[(int(a),int(b),d,int(i)) for a,b,d,i in re.findall(r'\n\s*warp_event\s+(\d+),\s*(\d+), (\w+), (\d+)',o)]
    objs=[]
    for l in o.split('\n'):
        q=re.match(r'\s*object_event\s+(\d+),\s*(\d+), (\w+), \w+, \w+, (\w+)(?:, (\w+))?(?:, (\w+))?',l)
        if q:objs.append((int(q[1]),int(q[2]),q[3],q[4],q[5],q[6]))
    S=bst[TS[t]] if t in TS else bst['Overworld']
    def tile(x,y,w=w,blk=blk,S=S):
        b=blk[(y//2)*w+x//2];return S[b*16+((y%2)*2+1)*4+(x%2)*2]
    M[c]=dict(lab=lab,t=t,w=w*2,h=H*2,tile=tile,coll=coll[TS[t]],warps=warps,objs=objs,conn=[(a,b,int(o2)) for a,b,o2 in re.findall(r'connection (\w+), \w+, (\w+), (-?\d+)',h)])
    label[lab]=c
into={}
for c,m in M.items():
    for i,(x,y,d,k) in enumerate(m['warps']):into.setdefault(d,[]).append((c,x,y))
# splits the usual route opens each place in; map-name prefixes, first match wins
OPEN=[('VIRIDIAN_GYM','giovanni'),('SAFFRON_GYM','sabrina'),('SILPH_CO','sabrina'),('POWER_PLANT','sabrina'),('CERULEAN_CAVE','postgame'),('ROUTE_23','league'),('VICTORY_ROAD','league'),('INDIGO','league'),('LORELEI','league'),('BRUNO','league'),('AGATHA','league'),('LANCE','league'),('CHAMPION','league'),('HALL_OF','postgame'),
 ('ROUTE_19','sabrina'),('SUMMER_BEACH','sabrina'),('ROUTE_20','blaine'),('ROUTE_21','blaine'),('SEAFOAM','blaine'),('CINNABAR','blaine'),('POKEMON_MANSION','blaine'),
 ('ROUTE_12_SUPER','koga'),('ROUTE_12','koga'),('ROUTE_13','koga'),('ROUTE_14','koga'),('ROUTE_15','koga'),('ROUTE_17','koga'),('ROUTE_18','koga'),('FUCHSIA','koga'),('SAFARI','koga'),('WARDENS','koga'),
 ('ROUTE_9','erika'),('ROUTE_10','erika'),('ROCK_TUNNEL','erika'),('LAVENDER','erika'),('MR_FUJI','erika'),('NAME_RATER','erika'),('POKEMON_TOWER','erika'),('ROUTE_8','erika'),('ROUTE_7','erika'),('UNDERGROUND_PATH_WEST','erika'),('CELADON','erika'),('GAME_CORNER','erika'),('ROCKET_HIDEOUT','erika'),('ROUTE_16','erika'),('SAFFRON','erika'),('FIGHTING_DOJO','erika'),('COPYCAT','erika'),('MR_PSYCHIC','erika'),
 ('ROUTE_5','surge'),('ROUTE_6','surge'),('UNDERGROUND_PATH','surge'),('VERMILION','surge'),('POKEMON_FAN','surge'),('SS_ANNE','surge'),('ROUTE_11','surge'),('DIGLETT','surge'),
 ('ROUTE_3','misty'),('MT_MOON','misty'),('ROUTE_4','misty'),('CERULEAN','misty'),('BIKE_SHOP','misty'),('ROUTE_24','misty'),('ROUTE_25','misty'),('BILLS_HOUSE','misty')]
def opens(c):
    for p,s in OPEN:
        if c==p or c.startswith(p+'_') or c.startswith(p) and not p[-1].isdigit():return ST.index(s)
    return 0
HOLES={'POKEMON_MANSION_3F':[('POKEMON_MANSION_1F',16,14),('POKEMON_MANSION_2F',18,14)],'SEAFOAM_ISLANDS_1F':[('SEAFOAM_ISLANDS_B1F',18,7),('SEAFOAM_ISLANDS_B1F',23,7)],'SEAFOAM_ISLANDS_B1F':[('SEAFOAM_ISLANDS_B2F',19,7),('SEAFOAM_ISLANDS_B2F',22,7)],'SEAFOAM_ISLANDS_B2F':[('SEAFOAM_ISLANDS_B3F',18,7),('SEAFOAM_ISLANDS_B3F',19,7)],'VICTORY_ROAD_3F':[('VICTORY_ROAD_2F',22,16)]}
start=('PALLET_TOWN',5,6)
def flood(i):
    cut=i>=2;surf=i>=5;strength=i>=4
    seen={start};q=deque([start]);land=set();shore=set();water=set();swim=set()
    def add(c,x,y):
        if c in M and opens(c)<=i and (c,x,y) not in seen:seen.add((c,x,y));q.append((c,x,y))
    def isw(m,t):return m['t'] in WATER and (t==0x14 or t in(0x32,0x48) and m['t']!='shipport')
    while q:
        c,x,y=q.popleft();m=M[c];t=m['tile'](x,y) if x<m['w'] and y<m['h'] else 0;onw=isw(m,t) and t not in m['coll']
        if onw:swim.add((c,x,y))
        for k,(wx,wy,d,n) in enumerate(m['warps']):
            if (wx,wy)==(x,y):
                if d=='LAST_MAP':
                    src={a[0] for a in into.get(c,[]) if a[0] in M and M[a[0]]['t'] in('overworld','plateau')} or {a[0] for a in into.get(c,[])}
                    for s in src:
                        if s in M and n-1<len(M[s]['warps']):add(s,*M[s]['warps'][n-1][:2])
                elif d in M and n-1<len(M[d]['warps']):add(d,*M[d]['warps'][n-1][:2])
                if 'ELEVATOR' in c:
                    for a in into.get(c,[]):add(*a)
        for h in HOLES.get(c,[]):add(*h)
        for dx,dy in((0,1),(0,-1),(1,0),(-1,0)):
            nx,ny=x+dx,y+dy
            if not(0<=nx<m['w'] and 0<=ny<m['h']):
                for s,d,off in m['conn']:
                    if d not in M:continue
                    D=M[d]
                    if s=='north' and ny<0:p=(nx-off*2,D['h']-1)
                    elif s=='south' and ny>=m['h']:p=(nx-off*2,0)
                    elif s=='west' and nx<0:p=(D['w']-1,ny-off*2)
                    elif s=='east' and nx>=m['w']:p=(0,ny-off*2)
                    else:continue
                    if 0<=p[0]<D['w'] and 0<=p[1]<D['h']:
                        tt=D['tile'](*p)
                        if tt in D['coll']:add(d,*p)
                        elif isw(D,tt):
                            water.add((d,)+p)
                            if surf:add(d,*p)
                continue
            u=m['tile'](nx,ny)
            if (t,u) in ledge.get((dx,dy),()) and m['t']=='overworld':add(c,x+2*dx,y+2*dy);continue
            if any(o[0]==nx and o[1]==ny and ('BOULDER' in o[2] and not strength or 'SNORLAX' in o[2] and i<4) for o in m['objs']):continue
            w=isw(m,u) and u not in m['coll']
            if w:
                if (t,u) in pair.get((m['t'],'water'),()) :continue
                shore.add(c);water.add((c,nx,ny))
                if surf:add(c,nx,ny)
            elif u in m['coll'] or any(a[0]==nx and a[1]==ny for a in m['warps']) or cut and (u==0x3d and m['t']=='overworld' or u==0x50 and m['t']=='gym'):
                if (t,u) in pair.get((m['t'],'land'),()) or onw and (t,u) in pair.get((m['t'],'water'),()):continue
                add(c,nx,ny)
    return seen,shore,{a[0] for a in swim}
hid=[];cur=None;src=T('data/events/hidden_events.asm')
lab2={}
for l in src.split('\n'):
    q=re.match(r'(\w+?)HiddenEvents:',l) or re.match(r'\s*hidden_events_for (\w+)',l)
    if q:cur=q[1]
    q=re.search(r'hidden_event\s+(\d+),\s*(\d+), HiddenItems, (\w+)',l)
    if q:hid.append((cur,int(q[1]),int(q[2]),q[3]))
maps={c:dict(lab=m['lab'],first=None,fish=None,surf=None) for c,m in M.items()};items=[]
want=[(c,x,y,it,'ball') for c,m in M.items() for x,y,s,tx,it,_ in m['objs'] if it and not it.startswith('OPP_') and not it.isdigit()]
nl={norm(c):c for c in M}
for c,x,y,it in hid:
    k=c if c in M else label.get(c) or nl.get(norm(c))
    if k:want.append((k,x,y,it,'hidden'))
    else:print('hidden map?',c,it)
got={};grid=[]
for i,s in enumerate(ST):
    seen,shore,sw=flood(i);grid.append(seen)
    for c in {a[0] for a in seen}:maps[c]['first']=maps[c]['first'] or s
    for c in shore:maps[c]['fish']=maps[c]['fish'] or s
    for c in sw:maps[c]['surf']=maps[c]['surf'] or s
    for w in want:
        if w not in got and any((w[0],w[1]+a,w[2]+b) in seen for a,b in((0,0),(0,1),(0,-1),(1,0),(-1,0))):got[w]=s
grass={'overworld':0x52,'forest':0x20,'plateau':0x45}
for c,m in M.items():
    g=grass.get(m['t'])
    if g is not None:maps[c]['grass']={s:n for i,s in enumerate(ST) if (n:=sum(1 for a in grid[i] if a[0]==c and a[1]<m['w'] and a[2]<m['h'] and m['tile'](a[1],a[2])==g))}
json.dump(dict(maps=maps,items=[dict(map=w[0],x=w[1],y=w[2],item=w[3],kind=w[4],split=got.get(w)) for w in want],trainers=[(c,o[3],o[4],o[5]) for c,m in M.items() for o in m['objs'] if o[4] and o[4].startswith('OPP_')]),open(sys.argv[2],'w'))
print(len(M),'maps; never reached:',' '.join(c for c in maps if not maps[c]['first']));print('items not reached:',[(w[0],w[3]) for w in want if w not in got])
for s in ST:print(s,':',' '.join(c for c in maps if maps[c]['first']==s)[:900])
