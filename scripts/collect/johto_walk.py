"""HeartGold/SoulSilver: which split first reaches each map, item, person, grass and water tile.
python3 -I johto_walk.py <workdir from hgss_convert.py> <out.json> [--blockers]"""
import json,struct,sys,collections
W0,OUT=sys.argv[1:3];D=json.load(open(W0+'/hg.json'))
ST='falkner bugsy whitney morty chuck jasmine pryce clair league surge sabrina erika janine misty brock blaine blue red postgame'.split()
I=ST.index;W='0';grp=D['mats'];bins={}
def tiles(n):
    if n not in bins:bins[n]=struct.unpack('<1024H',open(f'{W0}/land/{n:04d}.bin','rb').read()[16:2064])
    return bins[n]
def tile(g,x,z):
    m=grp[g]['maps'];r,c=z//32,x//32
    if x<0 or z<0 or r>=len(m) or c>=len(m[0]) or m[r][c]=='MAP_NONE':return None
    return tiles(int(m[r][c][3:]))[(z%32)*32+x%32]
maps={'MAP_HEADER_'+m['d'].upper():dict(m,g=str(m['matrix']),e=m['events']) for m in D['maps']}
def owner(nm,x,z):
    h=grp[maps[nm]['g']]['headers']
    if h:
        r,c=z//32,x//32
        if 0<=r<len(h) and 0<=c<len(h[0]) and h[r][c]!='MAP_HEADER_EVERYWHERE':return h[r][c]
    return nm
OV={}
USE=dict(rocksmash='morty',cut='whitney',surf='chuck',strength='pryce',whirlpool='clair',waterfall='league',climb='red')
GATE=[]
exec(open(__file__.replace('johto_walk.py','johto_gates.py')).read())
def opens(d):
    c=[k for k in OV if d.startswith(k)];return I(OV[max(c,key=len)]) if c else 0
OPEN={m:opens(v['d']) for m,v in maps.items()}
blk={};warp={};wid={};items=[];ppl={}
for m,v in maps.items():
    K=v['k']=(v['g'],) if grp[v['g']]['headers'] else (v['g'],m)
    for o in v['e']['object_events']:
        k=K+(o['x'],o['z']);q={'OBJ_EVENT_GFX_ROCK_SMASH':'rocksmash','OBJ_EVENT_GFX_CUT_TREE':'cut','OBJ_EVENT_GFX_STRENGTH_BOULDER':'strength'}.get(o['graphics_id'])
        if q:blk[k]=q
        elif o['graphics_id']=='OBJ_EVENT_GFX_POKEBALL':
            if o['script'].startswith('Visible'):items.append((m,o['script'].split('_',2)[-1],'ball',o['x'],o['z']));blk[k]='item'
        else:ppl.setdefault(k,[]).append((v['d'],o['id'],o['hidden_flag'],o['graphics_id'],o['script'],o['mv']))
        for name,fl,st in GATE:
            if v['d']==name and (fl in(o['id'],o['hidden_flag'])):blk[k]=st
    for name,fl,st in GATE:
        if v['d']==name and isinstance(fl,tuple):
            for a in range(fl[2]):
                for e in range(fl[3]):blk[K+(fl[0]+a,fl[1]+e)]=st
    for b in v['e']['bg_events']:
        if b.get('hidden_item'):items.append((m,b['item'],'hidden',b['x'],b['z']))
    for i,w in enumerate(v['e']['warp_events']):
        warp[K+(w['x'],w['z'])]=w;wid[(m,i)]=(w['x'],w['z'])
DIR=dict(E=(1,0),W=(-1,0),N=(0,-1),S=(0,1));JMP={0x38:'E',0x39:'W',0x3a:'N',0x3b:'S'}
B={0x30:'E',0x31:'W',0x32:'N',0x33:'S',0x34:'NE',0x35:'NW',0x36:'SE',0x37:'SW',0x49:'NS',0x4a:'EW'};OPP=dict(E='W',W='E',N='S',S='N')
WATER=(0x10,0x12,0x15)
def run(have,stage,people=False):
    q=collections.deque();seen={}
    def push(m,x,z,p):
        k=maps[m]['k']+(x,z)
        if k in seen or OPEN.get(m,0)>stage:return
        seen[k]=(m,p);q.append((m,x,z))
    def land(m,i=0):
        for w in maps['MAP_HEADER_'+m]['e']['warp_events'][:1 if not i else 99]:push('MAP_HEADER_'+m,w['x'],w['z'],None);push('MAP_HEADER_'+m,w['x'],w['z']+1,None)
    land('NEW_BARK')
    for st,m in LANDINGS:
        if stage>=I(st):land(m,1)
    while q:
        m,x,z=q.popleft();g=maps[m]['g'];K=maps[m]['k'];me=K+(x,z);t=tile(g,x,z);bh=(t or 0)&0xff
        for d,(dx,dz) in DIR.items():
            nx,nz=x+dx,z+dz;t=tile(g,nx,nz);q0=blk.get(K+(nx,nz))
            if q0 in ST and I(q0)>stage:continue
            if people and K+(nx,nz) in ppl and q0 not in ST:continue
            w=warp.get(K+(nx,nz))
            if w and w['dest_header_id'] in maps:
                dm=w['dest_header_id'];p=wid.get((dm,w['dest_warp_id']))
                if p:push(dm,p[0],p[1],me)
            if t is None:continue
            b=t&0xff;col=t>>15
            if d in B.get(bh,'') or OPP[d] in B.get(b,''):continue
            if b in JMP and not w:
                if JMP[b]==d:
                    nx+=dx;nz+=dz;t=tile(g,nx,nz)
                    if t is None:continue
                    b=t&0xff;col=t>>15
                elif col or True:continue
            o=blk.get(K+(nx,nz))
            if o in ST:
                if I(o)>stage:continue
            elif o and o!='item' and o not in have:continue
            if b in WATER and 'surf' not in have:continue
            if b==0x11:
                if 'whirlpool' not in have:continue
                col=0
            if b==0x13:
                if 'waterfall' not in have:continue
                col=0
            if b in(0x4b,0x4c):
                if 'climb' not in have or (b==0x4b)!=(d in'NS'):continue
                col=0
            if b in(0x3c,0x3d,0x3e):col=0
            if col:continue
            push(owner(m,nx,nz),nx,nz,me)
    return seen
if __name__=='__main__':
    if '--blockers' in sys.argv:
        for s,n in enumerate(ST):
            have={k for k,v in USE.items() if I(v)<=s};a=run(have,s);b=run(have,s,True)
            fr={k:v for k,v in ppl.items() if k in a and k not in b and any(k[:-2]+(k[-2]+x,k[-1]+z) in b for x,z in DIR.values()) and any((lambda q:q in a and q not in b and q not in ppl)(k[:-2]+(k[-2]+x,k[-1]+z)) for x,z in DIR.values())}
            print(n,len(a),len(b))
            for k,v in fr.items():print('   ',k[-2:],v)
        sys.exit()
    first={};got={};npc={};land={};water={};tree={}
    for s,n in enumerate(ST):
        have={k for k,v in USE.items() if I(v)<=s};seen=run(have,s);c=[]
        for k,(m,_) in seen.items():
            g=maps[m]['g'];x,z=k[-2:]
            if m not in first:first[m]=n;c.append(maps[m]['d'])
            b=(tile(g,x,z) or 0)&0xff
            if b in(2,3):l=land.setdefault(m,{});l[n]=l.get(n,0)+1
            for a,e in DIR.values():
                b2=(tile(g,x+a,z+e) or 0)&0xff
                if b2 in WATER:w=water.setdefault(m,[None,None]);w[0]=w[0] or n
                if b2==6:tree.setdefault(owner(m,x+a,z+e),{}).setdefault(f'{x+a},{z+e}',n)
            if b in WATER:w=water.setdefault(m,[None,None]);w[1]=w[1] or n
        for it in items:
            k=maps[it[0]]['k'];x,z=it[3:]
            if it not in got and any(k+(x+a,z+e) in seen for a,e in [(0,0)]+list(DIR.values())):got[it]=n
        for m,v in maps.items():
            for i,o in enumerate(v['e']['object_events']):
                if (m,i) not in npc and any(v['k']+(o['x']+a*q,o['z']+e*q) in seen for a,e in DIR.values() for q in(1,2)):npc[m,i]=n
        print(n,len(seen),' '.join(c),file=sys.stderr)
    json.dump(dict(maps={v['d']:dict(zone=v['zone'],sec=v['sec'],type=v['type'],region=v['region'],scr=v['scr'],enc=v['enc'],first=first.get(m),land=land.get(m),water=water.get(m),trees=tree.get(m),people=[dict(script=o['script'],id=o['id'],flag=o['hidden_flag'],gfx=o['graphics_id'],**{'from':npc.get((m,i))}) for i,o in enumerate(v['e']['object_events'])]) for m,v in maps.items()},
      items=[dict(map=maps[i[0]]['d'],item=i[1],kind=i[2],x=i[3],z=i[4],**{'from':got.get(i)}) for i in items]),open(OUT,'w'))
    print('never',[v['d'] for m,v in maps.items() if m not in first and v['zone']!='DUMMY'],file=sys.stderr);print('items',[(maps[i[0]]['d'],i[1]) for i in items if i not in got],file=sys.stderr)
