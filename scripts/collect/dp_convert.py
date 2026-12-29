"""Diamond/Pearl: turn the game's binary map files into one JSON the walker can read. python3 -I dp_convert.py <pokediamond> <pokeplatinum> <out.json>"""
import json,os,re,struct,sys
R,P,OUT=sys.argv[1:4];F=R+'/files/fielddata/';U=struct.unpack_from
rd=lambda d,n:open(f'{F}{d}/narc_{n:04d}.bin','rb').read()
def enum(f,pre):
    r={}
    for l in open(f,encoding='utf8'):
        m=re.match(rf'#define ({pre}\w+)\s+(\d+|0x[0-9A-Fa-f]+)\b',l)
        if m:r[int(m[2],0)]=m[1]
    return r
C=R+'/include/constants/'
ITEM=enum(C+'items.h','ITEM_');SPEC=enum(C+'species.h','SPECIES_');GFX=[l.strip() for l in open(P+'/generated/object_events_gfx.txt')] if os.path.exists(P+'/generated/object_events_gfx.txt') else []
src=open(R+'/arm9/src/map_header.c').read();src=src[src.index('sMapHeaders[]'):]
maps=[]
for m in re.finditer(r'^    \{ (.*?) \}, // (MAP_\w+)$',src,re.M):
    s=m[1];g=lambda k:(lambda x:int(x[1]) if x else None)(re.search(k+r'_narc_(\d+)_bin',s))
    sec=re.search(r'MAPSEC_\w+',s)[0];tail=[x.strip() for x in s[s.index(sec):].split(',')]
    maps.append(dict(name=m[2][4:],matrix=g('map_matrix'),scr=g('scr_seq_release'),d=g('d_enc_data'),p=g('p_enc_data'),ev=g('zone_event_release'),sec=sec,type=tail[3]))
mats={}
for n in {m['matrix'] for m in maps if m['matrix'] is not None}:
    b=rd('mapmatrix/map_matrix',n);w,h,hh,ha,nl=b[:5];o=5+nl;H=None
    if hh:H=[list(U(f'<{w}H',b,o+2*w*r)) for r in range(h)];o+=2*w*h
    if ha:o+=w*h
    mats[n]=dict(headers=H,maps=[list(U(f'<{w}H',b,o+2*w*r)) for r in range(h)])
for m in maps:
    b=rd('eventdata/zone_event_release',m['ev']);o=0
    def rows(size,fmt,keys):
        global o
        n=U('<I',b,o)[0];o+=4;r=[]
        for i in range(n):r.append(dict(zip(keys,U(fmt,b,o))));o+=size
        return r
    m['bg']=rows(20,'<HHiii',['script','type','x','z','y'])
    m['obj']=rows(32,'<14HI',['id','gfx','mv','tt','flag','script','dir','d0','d1','d2','rx','rz','x','z','y'])
    m['warp']=rows(12,'<4HI',['x','z','dest','dw','y'])
    s=rd('script/scr_seq_release',m['scr']);ent=[];o=0
    while o+2<=len(s) and U('<H',s,o)[0]!=0xFD13:ent.append(o+4+U('<I',s,o)[0]);o+=4
    m['nscr']=len(ent);m['gives']=[]
    for x in range(o,len(s)-6):
        c,v,val=U('<3H',s,x)
        if c==0x28 and v in(0x8004,0x8008) and val in ITEM and val and x+12<=len(s) and U('<2H',s,x+6)==(0x28,v+1):
            before=[i for i,e in enumerate(ent) if e<=x];k=max(before,key=lambda i:ent[i]) if before else None
            m['gives'].append((ITEM[val],None if k is None else k+1,x))
def enc(v,n):
    b=rd(f'encountdata/{v}_enc_data',n);I=U('<106I',b)
    r=dict(rate=I[0],land=[(I[1+2*i],SPEC[I[2+2*i]]) for i in range(12)]);k=['swarm','swarm','day','day','night','night']+['radar']*4
    q=I[25:35];r.update(swarm=[SPEC[x] for x in q[:2]],day=[SPEC[x] for x in q[2:4]],night=[SPEC[x] for x in q[4:6]],radar=[SPEC[x] for x in q[6:10]])
    # 35-40 unknown rates, 41-50 dual slot
    o=51;r['w']={}
    for t in('surf','rock','old','good','super'):
        rate=I[o];o+=1;r['w'][t]=dict(rate=rate,mons=[((I[o+2*i]>>8)&255,I[o+2*i]&255,SPEC.get(I[o+1+2*i])) for i in range(5)]);o+=10
    return r
for m in maps:
    m['enc']={v:enc(v,m[v]) for v in'dp' if m[v] is not None}
json.dump(dict(maps=maps,mats=mats),open(OUT,'w'))
print(len(maps),len(mats),len(ITEM),len(SPEC))
# ---- second half: the same shape as pokeplatinum's own map files, so sinnoh_vanilla.py can walk it
import collections
PT=[l.strip()[11:].lower() for l in open(P+'/generated/map_headers.txt') if l.startswith('MAP_HEADER_')]
tx=open(P+'/generated/vars_flags.txt').read().split('\n');s0=next(i for i,l in enumerate(tx) if l.startswith('FLAG_OBTAINED_HIDDEN'));HID=[l.split(' ')[0] for l in tx[s0:s0+256]]
b=rd('script/scr_seq_release',370);ent=[];o=0
while U('<H',b,o)[0]!=0xFD13:ent.append(o+4+U('<I',b,o)[0]);o+=4
BALL=[ITEM.get(U('<H',b,e+4)[0]) if U('<2H',b,e)==(0x28,0x8008) else None for e in ent]
vote=collections.defaultdict(collections.Counter)
evp={}
for i,m in enumerate(maps):
    f=f'{P}/res/field/maps/{PT[i]}/events.json'
    if os.path.exists(f):
        evp[i]=json.load(open(f));q={(x['x'],x['z'],x['graphics_id']):x for x in evp[i].get('object_events') or []}
        for x in m['obj']:
            y=q.get((x['x'],x['z'],GFX[x['gfx']] if x['gfx']<len(GFX) else None))
            if y and x['flag']:vote[x['flag']][str(y.get('hidden_flag'))]+=1
FLAG={k:c.most_common(1)[0][0] for k,c in vote.items()}
hid=[]
t=open(R+'/arm9/asm/unk_02038C78.s').read();raw=bytes(int(x,16) for l in t.splitlines() if l.strip().startswith('.byte') for x in re.findall(r'0x([0-9A-F]{2})\b',l))
HT={}
for back in range(0,len(raw)-8,8):
    it_,q,r,_,sc=U('<HBBHH',raw,back)
    if it_ in ITEM and q<10 and sc<256:HT.setdefault(sc,ITEM[it_])
out=[]
for i,m in enumerate(maps):
    ob=[]
    for x in m['obj']:
        sc=x['script'];name=str(sc)
        if x['gfx']==87 and 7000<=sc<7000+len(BALL)+1:name=f'VisibleItems_{PT[i]}_{BALL[sc-7000]}'
        ob.append(dict(graphics_id=GFX[x['gfx']] if x['gfx']<len(GFX) else str(x['gfx']),x=x['x'],z=x['z'],script=name,hidden_flag=FLAG.get(x['flag'],str(x['flag']))))
    bg=[dict(x=x['x'],z=x['z'],script='QuickTramStation' if 8803<=x['script']<=8808 else str(x['script']),**({'hidden_item':HID[x['script']-8000] if x['script']-8000<256 else 'X','item':HT.get(x['script']-8000)} if x['type']==2 else {})) for x in m['bg']]
    w=[dict(id=j,x=x['x'],z=x['z'],dest_header_id='MAP_HEADER_'+PT[x['dest']].upper() if x['dest']<len(PT) else 'NONE',dest_warp_id=x['dw']) for j,x in enumerate(m['warp'])]
    out.append(dict(d=PT[i],matrix=m['matrix'],type=m['type'],sec=m['sec'],events=dict(object_events=ob,bg_events=bg,warp_events=w),gives=[[a,s] for a,s,_ in m['gives']],enc=m['enc']))
json.dump(dict(maps=out,mats={n:dict(maps=[['MAP_NONE' if x==0xFFFF else f'MAP{x:05d}' for x in r] for r in v['maps']],headers=v['headers'] and [['MAP_HEADER_'+PT[x].upper() for x in r] for r in v['headers']]) for n,v in mats.items()}),open(OUT,'w'))
# checks: item balls and hidden items against Platinum where the same spot holds one
ok=bad=0
for i,m in enumerate(out):
    if i not in evp:continue
    q={(x['x'],x['z']):str(x.get('script')) for x in evp[i].get('object_events') or [] if x['graphics_id'].endswith('POKEBALL')}
    for x in m['events']['object_events']:
        a=q.get((x['x'],x['z']))
        if x['script'].startswith('Visible') and a:
            if re.sub(r'\W|_','',x['script'].split('ITEM_')[-1]).lower() in a.lower().replace('_',''):ok+=1
            else:bad+=1;print(x['script'],a) if bad<8 else None
print('balls',ok,bad,'hidden table',len(HT),[(HID[k],v) for k,v in HT.items() if v and v[5:].replace('_','') not in HID[k].replace('_','')][:20])
print('flags',len(FLAG),[v for v in FLAG.values() if re.search('BLOCKADE|PSYDUCK|COLLECTOR',v)])
# who opens a blockade: every script that sets or clears its flag
for want in('ROUTE_212_BLOCKADE','HEARTHOME_CITY_ROUTE_209_BLOCKADE','ROUTE_210_SOUTH_PSYDUCK','VALOR_LAKEFRONT_COLLECTOR','VICTORY_ROAD_1F_COLLECTOR','VEILSTONE_GALACTIC_GRUNTS','JUBILIFE_CITY_COLLECTOR','MT_CORONET_1F_NORTH_ROOM_1_GRUNTS_M','ETERNA_CITY_GALACTIC_GRUNTS'):
    for fl in[k for k,v in FLAG.items() if v.endswith(want)]:
        print(want,fl,'stands in',[PT[i] for i,m in enumerate(maps) if any(x['flag']==fl for x in m['obj'])],[(PT[i],'set' if op==0x1e else 'clear') for i,m in enumerate(maps) for op in(0x1e,0x1f) if struct.pack('<2H',op,fl) in rd('script/scr_seq_release',m['scr'])])
# wild battles, gifts and trades
S2={v:k for k,v in SPEC.items()}
for i,m in enumerate(maps):
    s=rd('script/scr_seq_release',m['scr'])
    if m['scr'] in(368,370):continue
    for x in range(0,len(s)-8):
        op,a,b_=U('<3H',s,x)
        if op in(0x96,0x97,0x124,0x2bd,0x23b,0x226) and a in SPEC and a and (b_<=100 or op==0x97):print('%04x'%op,PT[i],SPEC[a],b_,U('<2H',s,x+6) if x+10<=len(s) else '')
