# fills in what Emerald has at the places the patch touches, from the decompiled data, and leaves the rest marked unknown
from gz import *
K=bytearray(1<<24);V=bytearray(1<<24)
def put(o,b):V[o:o+len(b)]=b;K[o:o+len(b)]=b'\1'*len(b)
def ptr(n):return struct.pack('<I',S[n]+0x8000000 if n in S else 0)
def consts(f,pre):
    o={}
    for m in re.finditer(r'#define ('+pre+r'\w+)\s+(?:\()?(0x[0-9A-Fa-f]+|\d+)\)?\s*(?:$|//)',open(R+f).read(),re.M):o[m[1]]=int(m[2],0)
    if not o:
        v=-1
        for m in re.finditer(r'^\s*('+pre+r'\w+)\s*(?:=\s*(0x\w+|\d+))?,',open(R+f).read(),re.M):v=int(m[2],0) if m[2] else v+1;o[m[1]]=v
    return o
GFX=consts('include/constants/event_objects.h','OBJ_EVENT_GFX_')
SECL=[x['id'] for x in json.load(open(R+'src/data/region_map/region_map_sections.json'))['map_sections']]
ft=open(R+'include/constants/flags.h').read();FD={m[1]:m[2] for m in re.finditer(r'#define (\w+)\s+(\(.*?\)|0x\w+|\d+|\w+)\s*(?:$|//)',ft,re.M)}
FD.update({m[1]:m[2] for m in re.finditer(r'#define (MAX_TRAINERS_COUNT|TRAINERS_COUNT)\s+(\w+)',open(R+'include/constants/opponents.h').read())})
def ev(x,d=0):
    if d>12:return None
    try:return eval(re.sub(r'\b[A-Z_][A-Z_0-9]*\b',lambda m:str(ev(FD.get(m[0],'None'),d+1)),x))
    except Exception:return None
FV={k:ev(v) for k,v in FD.items() if k.startswith('FLAG_')}
IN={};txt=open(R+'include/constants/items.h').read();v=-1
for m in re.finditer(r'^\s+ITEM_(\w+)(?:\s*=\s*(\w+))?,',txt,re.M):
    v=int(m[2],0) if m[2] and re.match(r'\d',m[2]) else (IN.get(m[2][5:],v+1) if m[2] else v+1);IN.setdefault(m[1],v)
for m in re.finditer(r'#define ITEM_(\w+)\s+(\d+)\b',txt):IN.setdefault(m[1],int(m[2]))
gr=json.load(open(R+'data/maps/map_groups.json'));LJ={l['id']:l for l in json.load(open(R+'data/layouts/layouts.json'))['layouts'] if l and 'id' in l}
put(S['gMapGroups'],b''.join(ptr(g) for g in gr['group_order']))
order=[gr[g] for g in gr['group_order']]
MJ={m:json.load(open(R+f'data/maps/{m}/map.json')) for l in order for m in l};where={MJ[m]['id']:(g,i) for g,l in enumerate(order) for i,m in enumerate(l)}
MT={'MAP_TYPE_NONE':0,'MAP_TYPE_TOWN':1,'MAP_TYPE_CITY':2,'MAP_TYPE_ROUTE':3,'MAP_TYPE_UNDERGROUND':4,'MAP_TYPE_UNDERWATER':5,'MAP_TYPE_OCEAN_ROUTE':6,'MAP_TYPE_UNKNOWN':7,'MAP_TYPE_INDOOR':8,'MAP_TYPE_SECRET_BASE':9}
CD={'down':1,'up':2,'left':3,'right':4,'dive':5,'emerge':6}
num=lambda s:int(s,0) if re.fullmatch(r'-?(0x)?[0-9a-fA-F]+',str(s)) else None
for g,l in enumerate(order):
    if gr['group_order'][g] in S:put(S[gr['group_order'][g]],b''.join(ptr(m) for m in l))
    for m in l:
        j=MJ[m]
        if m not in S:continue
        a=S[m];ly=LJ[j['layout']];sh=j.get('shared_events_map') or m;ss=j.get('shared_scripts_map') or m
        put(a,ptr(ly['name'])+ptr(sh+'_MapEvents')+ptr(ss+'_MapScripts')+(ptr(m+'_MapConnections') if j.get('connections') else bytes(4)))
        put(a+20,bytes([SECL.index(j['region_map_section'])]));put(a+23,bytes([MT[j['map_type']]]))
        if j.get('connections') and m+'_MapConnections' in S:
            put(S[m+'_MapConnections'],struct.pack('<I',len(j['connections']))+ptr(m+'_MapConnectionsList'))
            if m+'_MapConnectionsList' in S:put(S[m+'_MapConnectionsList'],b''.join(struct.pack('<IiBBH',CD[c['direction']],c['offset'],*where[c['map']],0) for c in j['connections']))
        if j.get('shared_events_map') or m+'_MapEvents' not in S:continue
        O=j.get('object_events')or[];W=j.get('warp_events')or[];Co=j.get('coord_events')or[];H=j.get('bg_events')or[]
        put(S[m+'_MapEvents'],bytes([len(O),len(W),len(Co),len(H)])+(ptr(m+'_ObjectEvents') if O else bytes(4))+(ptr(m+'_MapWarps') if W else bytes(4))+(ptr(m+'_MapCoordEvents') if Co else bytes(4))+(ptr(m+'_MapBGEvents') if H else bytes(4)))
        if O:
            for i,o in enumerate(O):
                q=S[m+'_ObjectEvents']+24*i;sc=o.get('script')or'0x0';f=o.get('flag','0');fv=FV.get(f,0 if f=='0' else None)
                put(q,bytes([i+1,GFX.get(o['graphics_id'],0)&255,0,0])+struct.pack('<hh',o['x'],o['y'])+bytes([o['elevation']]));put(q+16,ptr(sc) if sc in S else bytes(4))
                if sc not in S and sc not in('0x0','NULL'):K[q+16:q+20]=bytes(4)
                if fv is not None:put(q+20,struct.pack('<H',fv))
                try:put(q+12,struct.pack('<HH',{'TRAINER_TYPE_NONE':0,'TRAINER_TYPE_NORMAL':1,'TRAINER_TYPE_SEE_ALL_DIRECTIONS':2,'TRAINER_TYPE_BURIED':3}.get(o['trainer_type'],0),int(o['trainer_sight_or_berry_tree_id'])))
                except ValueError:put(q+12,b'\0\0')
        for i,w in enumerate(W):
            if w['dest_map'] in where:put(S[m+'_MapWarps']+8*i,struct.pack('<hhBBBB',w['x'],w['y'],w['elevation'],num(w['dest_warp_id'])&255 if num(w['dest_warp_id']) is not None else 255,where[w['dest_map']][1],where[w['dest_map']][0]))
            else:put(S[m+'_MapWarps']+8*i,struct.pack('<hhBBBB',w['x'],w['y'],w['elevation'],255,127,127))
        for i,c in enumerate(Co):
            q=S[m+'_MapCoordEvents']+16*i;put(q,struct.pack('<hh',c['x'],c['y'])+bytes([c['elevation'],0]))
            if c.get('script') in S:put(q+12,ptr(c['script']))
        for i,b in enumerate(H):
            q=S[m+'_MapBGEvents']+12*i;put(q,struct.pack('<HH',b['x'],b['y'])+bytes([b['elevation']]))
            if b['type']=='sign':
                put(q+5,b'\0')
                if b['script'] in S:put(q+8,ptr(b['script']))
            elif b['type']=='hidden_item':
                put(q+5,b'\7');it=IN.get(b['item'][5:]);f=FV.get(b['flag'])
                if it is not None:put(q+8,struct.pack('<H',it))
                if f is not None:put(q+10,struct.pack('<H',f-0x1f4))
            else:put(q+5,b'\x08')
for l in LJ.values():
    n=l['name']
    if n not in S:continue
    bd=n.replace('_Layout','')+'_Layout_Blockdata';bo=bd.replace('Blockdata','Border')
    if bd not in S:continue
    put(S[n],struct.pack('<II',l['width'],l['height'])+(ptr(bo) if bo in S else bytes(4))+ptr(bd)+ptr(l['primary_tileset'])+ptr(l['secondary_tileset']))
    put(S[bd],open(R+l['blockdata_filepath'],'rb').read())
mt=open(R+'src/data/tilesets/metatiles.h').read();hd=open(R+'src/data/tilesets/headers.h').read()
for m in re.finditer(r'(g(?:MetatileAttributes|Metatiles)_\w+)\[\]\s*=\s*INCBIN_U(?:16|32)\("([^"]+)"',mt):
    if m[1] in S:put(S[m[1]],open(R+m[2],'rb').read())
for m in re.finditer(r'const struct Tileset (gTileset_\w+)\s*=\s*\{(.*?)\};',hd,re.S):
    if m[1] in S:
        a=re.search(r'\.metatiles\s*=\s*(\w+)',m[2]);b=re.search(r'gMetatileAttributes_\w+',m[2])
        if a:put(S[m[1]]+12,ptr(a[1]))
        if b:put(S[m[1]]+16,ptr(b[0]))
SPV=consts('include/constants/species.h','SPECIES_')
WE=json.load(open(R+'src/data/wild_encounters.json'))
mis=[]
for grp in WE['wild_encounter_groups']:
    for e in grp['encounters']:
        for k,sfx in(('land_mons','LandMons'),('water_mons','WaterMons'),('rock_smash_mons','RockSmashMons'),('fishing_mons','FishingMons')):
            if k not in e:continue
            n=e['base_label']+'_'+sfx
            if n not in S:mis.append(n);continue
            put(S[n],b''.join(struct.pack('<BBH',m['min_level'],m['max_level'],SPV[m['species']]) for m in e[k]['mons']))
            if n+'Info' in S:put(S[n+'Info'],struct.pack('<I',e[k]['encounter_rate'])+ptr(n))
            else:mis.append(n+'Info')
print('wild syms missing',mis[:4],len(mis))

V[VEND:]=b'\xff'*((1<<24)-VEND);K[VEND:]=b'\1'*((1<<24)-VEND)
D=bytearray(G);D[:1<<24]=bytes(a^b for a,b in zip(X,V));D=bytes(D)
KN=bytes(K)+b'\1'*(len(G)-(1<<24))
if __name__=='__main__':
    open('/root/work/glazed/d.bin','wb').write(D);open('/root/work/glazed/d.kn','wb').write(KN)
    ch=sum(C[:1<<24]);print('changed below 16M',ch,'known',sum(1 for i in range(1<<24) if C[i] and K[i]))
