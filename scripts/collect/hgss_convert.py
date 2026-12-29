"""HeartGold/SoulSilver map files from pret/pokeheartgold as one JSON the map walker can read. python3 -I hgss_convert.py <pokeheartgold> <workdir>"""
import json,os,re,struct,sys,glob
R,W=sys.argv[1:3];U=struct.unpack_from
b=open(R+'/files/a/0/6/5','rb').read();n=U('<I',b,0x18)[0];fat=U(f'<{2*n}I',b,0x1c);p=0x10+U('<I',b,0x14)[0];p+=U('<I',b,p+4)[0]+8
os.makedirs(W+'/land',exist_ok=True)
for i in range(n):
    f=b[p+fat[2*i]:p+fat[2*i+1]];x=U('<H',f,18)[0]
    open(f'{W}/land/{i:04d}.bin','wb').write(f[:16]+f[20+x:]) # drop the extra block so it looks like a Platinum file
C=R+'/include/constants/'
SECS=dict((m[2],m[1]) for m in re.finditer(r'#define (MAPSEC_\w+)\s+(\d+)\b',open(C+'map_sections.h').read()))
MAPID={m[1]:int(m[2]) for m in re.finditer(r'#define (MAP_\w+)\s+(\d+)\b',open(C+'maps.h').read())}
ID={m[1]:int(m[2]) for m in re.finditer(r'#define (std_\w+)\s+(\d+)\b',open(C+'std_script.h').read())}
ITEM={int(m[2]):m[1] for m in re.finditer(r'#define (ITEM_\w+)\s+(\d+)\b',open(C+'items.h').read())}
S=R+'/files/fielddata/script/scr_seq/'
def balls(f):
    t=open(S+f).read();o={}
    for m in re.finditer(r'scr_seq_\d+_(\d+):\n\tSetVar VAR_SPECIAL_x8008, (\w+)',t):o[int(m[1])]=ITEM.get(int(m[2])) if m[2].isdigit() else m[2]
    return o
BALL=balls('scr_seq_0141.s')
src=open(R+'/src/data/map_headers.h').read();maps=[]
for m in re.finditer(r'\[(MAP_\w+)\] = \{(.*?)\n\s*\},',src,re.S):
    g=lambda k:(lambda x:x[1] if x else None)(re.search(r'\.'+k+r' = (\w+)',m[2]))
    maps.append(dict(name=m[1],d=m[1][4:].lower(),matrix=int(re.search(r'map_matrix_(\d+)',g('matrixId'))[1]),ev=re.search(r'zone_event_(\d+)_(\w+?)_bin',g('eventsBank')),enc=g('wildEncounterBank'),sec=g('mapsec'),type=g('mapType'),scr=g('scriptsBank'),region=g('regionNo')))
mats={}
for n in {m['matrix'] for m in maps}:
    b=open(glob.glob(f'{R}/files/fielddata/mapmatrix/map_matrix/map_matrix_{n:04d}*.bin')[0],'rb').read();w,h,hh,ha,nl=b[:5];o=5+nl;H=None
    if hh:H=[list(U(f'<{w}H',b,o+2*w*r)) for r in range(h)];o+=2*w*h
    if ha:o+=w*h
    mats[n]=(H,[list(U(f'<{w}H',b,o+2*w*r)) for r in range(h)])
byid={v:k for k,v in MAPID.items()};names={m['name'] for m in maps}
out=[]
for m in maps:
    ev=m.pop('ev');fs=glob.glob(f'{R}/files/fielddata/eventdata/zone_event/{ev[1]}_*.json') if ev else [];E=json.load(open(fs[0])) if fs else {}
    ob=[]
    for x in E.get('objects') or []:
        s=str(x['scriptId'])
        if s.startswith('std_itemball'):s='VisibleItems_x_'+str(BALL.get(ID[s]-7000))
        ob.append(dict(graphics_id={'SPRITE_BREAKROCK':'OBJ_EVENT_GFX_ROCK_SMASH','SPRITE_TREE':'OBJ_EVENT_GFX_CUT_TREE','SPRITE_ROCK':'OBJ_EVENT_GFX_STRENGTH_BOULDER','SPRITE_MONSTARBALL':'OBJ_EVENT_GFX_POKEBALL'}.get(x['spriteId'],x['spriteId']),x=x['x'],z=x['z'],script=s,hidden_flag=str(x['eventFlag']),id=x['id'],mv=x['movement']))
    bg=[dict(x=x['x'],z=x['z'],script=str(x['scriptId']),**({'hidden_item':str(x['scriptId']),'item':str(x['scriptId'])} if str(x['scriptId']).startswith('std_hidden') else {})) for x in E.get('bgs') or []]
    w=[dict(id=j,x=x['x'],z=x['z'],dest_header_id='MAP_HEADER_'+str(x['header'])[4:].upper(),dest_warp_id=x['anchor']) for j,x in enumerate(E.get('warps') or [])]
    out.append(dict(m,zone=ev[2] if ev else None,events=dict(object_events=ob,bg_events=bg,warp_events=w,coord_events=E.get('coords') or [])))
nm=lambda x:'MAP_HEADER_'+byid.get(x,'MAP_EVERYWHERE')[4:].upper()
json.dump(dict(maps=out,mats={n:dict(maps=[['MAP_NONE' if x==0xFFFF else f'MAP{x:05d}' for x in r] for r in v[1]],headers=v[0] and [[nm(x) for x in r] for r in v[0]]) for n,v in mats.items()}),open(W+'/hg.json','w'))
print(len(out),len(mats),len(BALL),'None balls',[k for k,v in BALL.items() if not v][:5])
import collections
c=collections.Counter()
for n,(H,M) in mats.items():
    for r in M:
        for x in r:
            if x!=0xFFFF:
                f=open(f'{W}/land/{x:04d}.bin','rb').read()
                for t in U('<1024H',f,16):c[t&255]+=1
print({hex(k):v for k,v in sorted(c.items())})
print([ (m['d'],m['zone']) for m in out][:600:1])
