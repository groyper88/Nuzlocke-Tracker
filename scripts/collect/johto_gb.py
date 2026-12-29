# johto_gb.py <pokecrystal|pokegold checkout> <out.json>
# Walks the Gold/Silver/Crystal maps split by split with the moves each badge allows and the places story events keep shut.
import sys,re,json,os
from collections import deque
R=sys.argv[1]+'/';T=lambda f:open(R+f,encoding='utf8',errors='replace').read();GS='pokegold' in R
ST='falkner bugsy whitney morty chuck jasmine pryce clair league surge sabrina erika janine misty brock blaine blue red postgame'.split();n=ST.index
COL={m[1]:int(m[2],16) for m in re.finditer(r'DEF COLL_(\w+)\s+EQU \$(\w+)',T('constants/collision_constants.asm'))}
dims={m[1]:(int(m[2]),int(m[3])) for m in re.finditer(r'map_const (\w+),\s*(\d+),\s*(\d+)',T('constants/map_constants.asm'))}
at=T('data/maps/attributes.asm');idof={};conn={};cur=None
for l in at.split('\n'):
    m=re.match(r'\s*map_attributes (\w+), (\w+),',l)
    if m:cur=m[2];idof[m[1]]=cur;conn[cur]=[]
    m=re.match(r'\s*connection (north|south|west|east), (\w+), (\w+), (-?\d+)',l)
    if m and cur:conn[cur].append((m[1],m[3],int(m[4])))
blkf={};names=[]
for l in T('data/maps/blocks.asm').split('\n'):
    m=re.match(r'(\w+)_Blocks:',l)
    if m:names.append(m[1])
    m=re.search(r'INCBIN "(maps/[\w/]+\.blk)"',l)
    if m:
        for x in names:blkf[x]=m[1]
        names=[]
tsc={}
def colls(ts):
    if ts not in tsc:
        k=ts.lower();f=f'data/tilesets/{k}_collision.asm'
        if not os.path.exists(R+f):
            h=T('gfx/tilesets.asm');m=re.search(r'\nTileset'+''.join(x.capitalize() for x in k.split('_'))+r'Coll::?[^I]*?INCLUDE "([^"]+)"',h);f=m[1] if m else None
        tsc[ts]=[[COL.get(x.strip(),0x07) if not re.fullmatch(r'[0-9A-Fa-f]{2}',x.strip()) else int(x,16) for x in q.split(',')] for q in re.findall(r'tilecoll ([^;\n]+)',T(f))] if f else None
    return tsc[ts]
hdr={m[1]:(m[2],m[3],m[4],m[5]) for m in re.finditer(r'\n\s*map (\w+), TILESET_(\w+), (\w+), LANDMARK_(\w+), .*, FISHGROUP_(\w+)',T('data/maps/maps.asm'))}
M={}
for nm,(ts,env,lm,fish) in hdr.items():
    c=idof.get(nm)
    if not c or nm not in blkf or not os.path.exists(R+f'maps/{nm}.asm') or colls(ts) is None:print('skip',nm,ts);continue
    w,h=dims[c];blk=open(R+blkf[nm],'rb').read();o=T(f'maps/{nm}.asm');C=colls(ts)
    def tile(x,y,w=w,blk=blk,C=C):
        i=(y//2)*w+x//2;b=blk[i] if i<len(blk) else 0
        return C[b][(y%2)*2+x%2] if b<len(C) else 7
    itb=dict(re.findall(r'\n(\w+):\n\s*itemball (\w+)',o));hdi=dict(re.findall(r'\n(\w+):\n\s*hiddenitem (\w+)',o));frt=dict(re.findall(r'\n(\w+):\n\s*fruittree (\w+)',o))
    objs=[dict(x=int(a),y=int(b),spr=s,typ=t,lab=l) for a,b,s,t,l in re.findall(r'object_event\s+(\d+),\s*(\d+), SPRITE_(\w+),.*?OBJECTTYPE_(\w+), \w+, (\w+),',o)]
    M[c]=dict(name=nm,blk=blk,env=env,lm=lm,fish=fish,ts=ts,w=w*2,h=h*2,tile=tile,objs=objs,itb=itb,hdi=hdi,frt=frt,conn=conn[c],src=o,
      warps=[(int(a),int(b),d,int(i)) for a,b,d,i in re.findall(r'\n\s*warp_event\s+(\d+),\s*(\d+), (\w+),\s*(-?\d+)',o)],bg=[(int(a),int(b),l) for a,b,l in re.findall(r'bg_event\s+(\d+),\s*(\d+), BGEVENT_ITEM, (\w+)',o)])
into={}
for c,m in M.items():
    for x,y,d,k in m['warps']:into.setdefault(d,[]).append((c,x,y))
KANTO={'KANTO','PALLET_TOWN','VIRIDIAN_CITY','PEWTER_CITY','CERULEAN_CITY','LAVENDER_TOWN','VERMILION_CITY','CELADON_CITY','FUCHSIA_CITY','CINNABAR_ISLAND','SAFFRON_CITY','SEAFOAM_ISLANDS','ROCK_TUNNEL','POWER_PLANT','DIGLETTS_CAVE','MT_MOON','UNDERGROUND_PATH','LAV_RADIO_TOWER','FAST_SHIP','S_S_AQUA'}|{f'ROUTE_{i}' for i in range(1,26)}
GATE=[('ROUTE_32_POKECENTER','bugsy'),('UNION_CAVE','bugsy'),('ROUTE_33','bugsy'),('GOLDENROD_UNDERGROUND_WAREHOUSE','clair'),('GOLDENROD_DEPT_STORE_B1F','clair'),('RADIO_TOWER_1F','whitney'),('RADIO_TOWER','clair'),('TEAM_ROCKET_BASE','chuck'),('ROUTE_44','clair'),('VICTORY_ROAD_GATE','league'),('VICTORY_ROAD','league'),('INDIGO','league'),('WILLS','league'),('KOGAS','league'),('BRUNOS','league'),('KARENS','league'),('LANCES','league'),('HALL_OF','postgame'),('DRAGONS_DEN','league'),('DRAGON_SHRINE','league'),('ROUTE_19','blue'),('VIRIDIAN_GYM','blue'),('SEAFOAM_GYM','surge'),('ROUTE_28','red'),('SILVER_CAVE','red'),('BATTLE_TOWER','jasmine'),('ROUTE_40_BATTLE','jasmine'),
 ('TIN_TOWER_1F','clair'),('TIN_TOWER','clair' if GS else 'surge'),('WISE_TRIO','clair'),('OLIVINE_PORT','surge'),('FAST_SHIP','surge')]
def opens(c):
    for p,s in GATE:
        if c.startswith(p):return n(s)
    return n('surge') if M[c]['lm'] in KANTO else 0
def shut(c,x,y,i):
    if c=='ROUTE_32':return y>=9 and i<1
    if c=='MAHOGANY_TOWN':return x>=19 and i<n('clair')
    if c=='ECRUTEAK_TIN_TOWER_ENTRANCE':return y<=7 and i<n('chuck')
    return False
WAT={0x20,0x21,0x29};LAND_BAD=lambda t:t in(0x07,0x12,0x15,0x1a,0x1d,0x24,0x2c,0x29,0x21,0x27,0x2f,0x33,0x62,0x6a,0x80,0x81,0x82,0x83,0x84) or 0x90<=t<=0x9f or t in(0xff,) or 0x30<=t<=0x3b
HOP={(1,0):{0xa0,0xa4,0xa6},(-1,0):{0xa1,0xa5,0xa7},(0,1):{0xa3,0xa4,0xa5},(0,-1):{0xa2,0xa6,0xa7}}
W={(1,0):{0xb0,0xb4,0xb6},(-1,0):{0xb1,0xb5,0xb7},(0,-1):{0xb2,0xb6,0xb7},(0,1):{0xb3,0xb4,0xb5}}
OPP={(1,0):(-1,0),(-1,0):(1,0),(0,1):(0,-1),(0,-1):(0,1)}
START=[(('NEW_BARK_TOWN',13,8),0),(('VERMILION_PORT',9,11) if False else ('VERMILION_CITY',19,30),n('surge'))]
def flood(i):
    cut=i>=n('whitney');smash=i>=n('morty');strength=i>=n('morty');surf=i>=n('chuck');whirl=i>=n('clair');fall=i>=n('league')
    seen=set();q=deque();shore=set();swim=set();trees={}
    def add(c,x,y):
        if c in M and opens(c)<=i and (c,x,y) not in seen and not shut(c,x,y,i):seen.add((c,x,y));q.append((c,x,y))
    for s,k in START:
        if k<=i:add(*s)
    block={}
    for c,m in M.items():
        for o in m['objs']:
            if 'BOULDER' in o['spr'] and not strength or o['spr']=='ROCK' and not smash or o['spr']=='WEIRD_TREE' and i<n('morty') or o['spr']=='BIG_SNORLAX' and i<n('surge'):block[(c,o['x'],o['y'])]=1
    while q:
        c,x,y=q.popleft();m=M[c];t=m['tile'](x,y)
        if t in WAT:swim.add(c)
        for wx,wy,d,k in m['warps']:
            if (wx,wy)==(x,y):
                if d in M and 0<k<=len(M[d]['warps']):add(d,*M[d]['warps'][k-1][:2])
                elif k==-1 and c!='POKECENTER_2F':
                    for a in into.get(c,[]):add(*a)
        if 'ELEVATOR' in c:
            for a in into.get(c,[]):add(*a)
        for dv in((0,1),(0,-1),(1,0),(-1,0)):
            dx,dy=dv;nx,ny=x+dx,y+dy
            if t in(0x71,0x79,0x7a,0x7b) and dv!=(0,1):continue # doors push the player down
            if t in W[dv]:continue
            if t in HOP[dv]: # ledges are jumped from the ledge tile itself
                if 0<=x+2*dx<m['w'] and 0<=y+2*dy<m['h']:add(c,x+2*dx,y+2*dy)
                else:
                    for s,d,off in m['conn']:
                        if s=='south' and dy==1 and d in M:add(d,x-off*2,y+2-m['h'])
                continue
            C2,X,Y=c,nx,ny
            if not(0<=nx<m['w'] and 0<=ny<m['h']):
                hit=None
                for s,d,off in m['conn']:
                    if d not in M:continue
                    D=M[d]
                    if s=='north' and ny<0:p=(nx-off*2,D['h']-1)
                    elif s=='south' and ny>=m['h']:p=(nx-off*2,0)
                    elif s=='west' and nx<0:p=(D['w']-1,ny-off*2)
                    elif s=='east' and nx>=m['w']:p=(0,ny-off*2)
                    else:continue
                    if 0<=p[0]<D['w'] and 0<=p[1]<D['h']:hit=(d,)+p
                if not hit:continue
                C2,X,Y=hit
            u=M[C2]['tile'](X,Y);warp=any(a[0]==X and a[1]==Y for a in M[C2]['warps'])
            if (C2,X,Y) in block:continue
            if u in(0x15,0x1d):trees[(C2,X,Y)]=1;continue
            if u in WAT:
                shore.add(C2)
                if surf:add(C2,X,Y)
                continue
            if u in(0x24,0x2c):
                if whirl:add(C2,X,Y)
                continue
            if u==0x33:
                if fall or dv==(0,1):add(C2,X,Y)
                continue
            if u in W[OPP[dv]]:continue
            if u in(0x12,0x1a) and cut or warp or not LAND_BAD(u):add(C2,X,Y)
    return seen,shore,swim,trees
maps={c:dict(name=m['name'],lm=m['lm'],env=m['env'],fish=m['fish'],first=None,shore=None,surf=None,trees={},grass={}) for c,m in M.items()}
want=[]
for c,m in M.items():
    for o in m['objs']:
        if o['lab'] in m['itb']:want.append((c,o['x'],o['y'],m['itb'][o['lab']],'ball'))
        elif o['lab'] in m['frt']:want.append((c,o['x'],o['y'],m['frt'][o['lab']],'fruit'))
    for x,y,l in m['bg']:
        if l in m['hdi']:want.append((c,x,y,m['hdi'][l],'hidden'))
got={};who={};G=[]
for i,s in enumerate(ST):
    seen,shore,swim,trees=flood(i);G.append(seen)
    for c in {a[0] for a in seen}:maps[c]['first']=maps[c]['first'] or s
    for c in shore:maps[c]['shore']=maps[c]['shore'] or s
    for c in swim:maps[c]['surf']=maps[c]['surf'] or s
    for t in trees:maps[t[0]]['trees'].setdefault(s,0);maps[t[0]]['trees'][s]+=1
    near=lambda c,x,y,r=1:any((c,x+a,y+b) in seen for a in range(-r,r+1) for b in range(-r,r+1) if abs(a)+abs(b)<=r)
    for w in want:
        if w not in got and near(*w[:3]):got[w]=s
    for c,m in M.items():
        for o in m['objs']:
            if (c,o['lab']) not in who and near(c,o['x'],o['y'],2):who[(c,o['lab'])]=s
    for a in seen:
        if M[a[0]]['tile'](a[1],a[2]) in(0x10,0x14,0x18,0x1c):g=maps[a[0]]['grass'];g[s]=g.get(s,0)+1
people=[]
for c,m in M.items():
    parts=re.split(r'\n(?=\w+:)',m['src'])
    for p in parts:
        lab=p.split(':')[0].strip()
        for k,it in re.findall(r'\n\s*(verbosegiveitem|giveitem|givepoke|giveegg|loadwildmon|trade)\s+(\w+(?:, \d+)?)',p):
            people.append(dict(map=c,lab=lab,cmd=k,item=it,split=who.get((c,lab)) or maps[c]['first'],exact=(c,lab) in who,ev=re.findall(r'checkevent (\w+)|checkflag (\w+)',p)[:3]))
json.dump(dict(maps=maps,people=people,items=[dict(map=w[0],x=w[1],y=w[2],item=w[3],kind=w[4],split=got.get(w)) for w in want]),open(sys.argv[2],'w'))
print(len(M),'maps; never:',' '.join(c for c in maps if not maps[c]['first'])[:1500]);print('items not reached:',[(w[0],w[3]) for w in want if w not in got])
for s in ST:print(s,':',' '.join(c for c in maps if maps[c]['first']==s and not re.search('HOUSE|POKECENTER|MART|GATE',c))[:1100])
