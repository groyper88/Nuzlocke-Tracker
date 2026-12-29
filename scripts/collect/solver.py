"""Works out what a player can reach on foot in a pokeemerald-based game, per split.
Reads map data only (layouts, collision, elevation, behaviours, warps, ledges, HM obstacles). usage: solver.py <repo> <out.json>"""
import json,os,re,struct,sys,collections
R=sys.argv[1].rstrip('/')+'/';OUT=sys.argv[2]
rd=lambda p:open(R+p,encoding='utf8',errors='replace').read()
# ---- behaviours
MB={}
v=0;P=os.path.expanduser('~/src/r/pret_pokeemerald/');src=open(P+'include/constants/metatile_behaviors.h').read()  # numbers are the same in every fork
for m in re.finditer(r'^#define (MB_\w+)\s+(0x[0-9A-Fa-f]+|\d+)',src,re.M):MB[m[1]]=int(m[2],0)
if not MB:
    v=0
    for l in re.search(r'enum[^{]*\{(.*?)\}',src,re.S)[1].split('\n'):
        m=re.match(r'\s*(MB_\w+)(?:\s*=\s*(\w+))?',l)
        if m:
            if m[2]:v=int(m[2],0)
            MB[m[1]]=v;v+=1
bn={v:k for k,v in MB.items()}
ENC=set();SURF=set()
FR=os.path.exists(R+'data/maps/PalletTown') and 'fire' in R.lower()
if FR:MB={m[1]:int(m[2],0) for m in re.finditer(r'#define (MB_\w+)\s+(0x\w+)',rd('include/constants/metatile_behaviors.h'))}
NP=640 if FR else 512
for m in re.finditer(r'\[(MB_\w+)\]\s*=\s*([^,]+),',open(P+'src/metatile_behavior.c').read()):
    if m[1] in MB:
        if 'HAS_ENCOUNTERS' in m[2]:ENC.add(MB[m[1]])
        if 'SURFABLE' in m[2]:SURF.add(MB[m[1]])
if FR:SURF={v for k,v in MB.items() if k in('MB_POND_WATER','MB_FAST_WATER','MB_DEEP_WATER','MB_WATERFALL','MB_OCEAN_WATER','MB_CYCLING_ROAD_WATER','MB_EASTWARD_CURRENT','MB_WESTWARD_CURRENT','MB_NORTHWARD_CURRENT','MB_SOUTHWARD_CURRENT')};ENC=set()
g=lambda *n:{MB[x] for x in n if x in MB}
FALL=g('MB_WATERFALL');SLOPE=g('MB_MUDDY_SLOPE');RAIL={v for k,v in MB.items() if 'RAIL' in k}|g('MB_BUMPY_SLOPE')
DEEP={v for k,v in MB.items() if k in('MB_DEEP_WATER','MB_INTERIOR_DEEP_WATER','MB_SOOTOPOLIS_DEEP_WATER','MB_NO_SURFACING')}
JUMP={'MB_JUMP_EAST':(1,0),'MB_JUMP_WEST':(-1,0),'MB_JUMP_NORTH':(0,-1),'MB_JUMP_SOUTH':(0,1)};JUMP={MB[k]:v for k,v in JUMP.items() if k in MB}
BLOCK={}
for k,ds in {'MB_IMPASSABLE_EAST':'E','MB_IMPASSABLE_WEST':'W','MB_IMPASSABLE_NORTH':'N','MB_IMPASSABLE_SOUTH':'S','MB_IMPASSABLE_NORTHEAST':'NE','MB_IMPASSABLE_NORTHWEST':'NW','MB_IMPASSABLE_SOUTHEAST':'SE','MB_IMPASSABLE_SOUTHWEST':'SW','MB_IMPASSABLE_SOUTH_AND_NORTH':'NS','MB_IMPASSABLE_WEST_AND_EAST':'EW'}.items():
    if k in MB:BLOCK[MB[k]]=ds
DIR={'N':(0,-1),'S':(0,1),'E':(1,0),'W':(-1,0)};OPP={'N':'S','S':'N','E':'W','W':'E'}
CUR={MB[k]:v for k,v in {'MB_EASTWARD_CURRENT':'E','MB_WESTWARD_CURRENT':'W','MB_NORTHWARD_CURRENT':'N','MB_SOUTHWARD_CURRENT':'S'}.items() if k in MB}
# ---- layouts
mt=rd('src/data/tilesets/metatiles.h') if os.path.exists(R+'src/data/tilesets/metatiles.h') else rd('data/tilesets/metatiles.inc')
TA={}
if os.path.exists(R+'src/data/tilesets/headers.h'):
    AT={m[1]:m[2] for m in re.finditer(r'gMetatileAttributes_(\w+)\[\]\s*=\s*INCBIN_U(?:16|32)\("([^"]+)"',mt)}
    for m in re.finditer(r'const struct Tileset (gTileset_\w+)\s*=\s*\{(.*?)\};',rd('src/data/tilesets/headers.h'),re.S):
        a=re.search(r'gMetatileAttributes_(\w+)',m[2]);TA[m[1]]=AT.get(a[1]) if a else None
else:
    AT={m[1]:m[2] for m in re.finditer(r'gMetatileAttributes_(\w+)::?[^\n]*\n(?:\s*\.align.*\n)?\s*\.incbin "([^"]+)"',mt)}
    for blk in re.split(r'\n(?=gTileset_\w+::)',rd('data/tilesets/headers.inc')):
        n=re.search(r'^(gTileset_\w+)::',blk,re.M);a=re.search(r'gMetatileAttributes_(\w+)',blk)
        if n:TA[n[1]]=AT.get(a[1]) if a else None
def attrs(ts):
    p=TA.get(ts)
    if not p or not os.path.exists(R+p):return[]
    d=open(R+p,'rb').read()
    if FR:return[(x&0xff)|((x>>24&7)<<8) for x in struct.unpack('<%dI'%(len(d)//4),d)]
    return[x&0xff for x in struct.unpack('<%dH'%(len(d)//2),d)]
cache={};A=lambda ts:cache.setdefault(ts,None) or cache.__setitem__(ts,attrs(ts)) or cache[ts]
LAY={l['id']:l for l in json.loads(rd('data/layouts/layouts.json'))['layouts'] if l and 'id' in l}
MAPS={};SHORT=[]
for d in sorted(os.listdir(R+'data/maps')):
    p='data/maps/'+d+'/map.json'
    if not os.path.exists(R+p):continue
    m=json.loads(rd(p));l=LAY.get(m['layout'])
    if not l:continue
    raw=open(R+l['blockdata_filepath'],'rb').read();b=struct.unpack('<%dH'%(len(raw)//2),raw);pa,sa=A(l['primary_tileset']),A(l['secondary_tileset'])
    beh=[];col=[];el=[]
    for x in b:
        t=x&0x3ff;beh.append((pa[t] if t<len(pa) else 0) if t<NP else (sa[t-NP] if t-NP<len(sa) else 0));col.append((x>>10)&3);el.append(x>>12)
    land=[x>>8==1 or x in ENC and x not in SURF for x in beh];beh=[x&255 for x in beh]
    n=l['width']*l['height']
    if len(b)<n:SHORT.append((m['name'],len(b),n));z=n-len(b);beh+=[0]*z;land+=[False]*z;col+=[3]*z;el+=[0]*z
    MAPS[m['id']]=dict(j=m,dir=d,w=l['width'],h=l['height'],beh=beh,col=col,el=el,land=land,warp={(w['x'],w['y']):i for i,w in enumerate(m.get('warp_events')or[])})
shared={m:MAPS[m]['j'].get('shared_events_map') for m in MAPS}
byname={v['j']['name']:k for k,v in MAPS.items()}
for k,s in shared.items():
    if s and s in byname:
        for f in('object_events','bg_events','coord_events','warp_events'):MAPS[k]['j'].setdefault(f,MAPS[byname[s]]['j'].get(f))
DIVE={}
for k,v in MAPS.items():
    p='data/maps/'+v['dir']+'/scripts.inc'
    if os.path.exists(R+p):
        z=re.findall(r'setdivewarp (MAP_\w+)(?:,\s*(?:0x[fF]+|255|WARP_ID_NONE))?,\s*(\d+),\s*(\d+)',rd(p))
        if z:DIVE[k]=[(a,int(b),int(c)) for a,b,c in z if a in MAPS]
def objs(m):return MAPS[m]['j'].get('object_events')or[]
OBST={}
for m in MAPS:
    for o in objs(m):
        gfx=str(o.get('graphics_id',''))
        if o.get('type')=='clone':continue
        k='cut' if re.search('CUTTABLE_TREE|CUT_TREE',gfx) else 'smash' if re.search('BREAKABLE_ROCK|ROCK_SMASH_ROCK',gfx) else 'strength' if re.search('PUSHABLE_BOULDER|STRENGTH_BOULDER',gfx) else 'flute' if FR and 'SNORLAX' in gfx else None
        if k:OBST[(m,o['x'],o['y'])]=k
def cross(m,x,y):
    M=MAPS[m]
    for c in M['j'].get('connections')or[]:
        o=c['offset'];d=c['direction'];t=MAPS.get(c['map'])
        if not t:continue
        if d=='up' and y<0:nx,ny=x-o,t['h']+y
        elif d=='down' and y>=M['h']:nx,ny=x-o,y-M['h']
        elif d=='left' and x<0:nx,ny=t['w']+x,y-o
        elif d=='right' and x>=M['w']:nx,ny=x-M['w'],y-o
        else:continue
        if 0<=nx<t['w'] and 0<=ny<t['h']:return c['map'],nx,ny
    return None
def bfs(seeds,allowed,ab,closed=lambda m,x,y:False):
    seen=set();q=collections.deque()
    def push(m,x,y,e):
        if not(0<=x<MAPS[m]['w'] and 0<=y<MAPS[m]['h']):return
        if (m,x,y,e) in seen or not allowed(m) or closed(m,x,y):return
        seen.add((m,x,y,e));q.append((m,x,y,e))
    def warp(m,x,y):
        i=MAPS[m]['warp'].get((x,y))
        if i is None:return
        w=MAPS[m]['j']['warp_events'][i];t=MAPS.get(w['dest_map'])
        if not t:return
        try:z=t['j']['warp_events'][int(w['dest_warp_id'])]
        except(ValueError,IndexError,KeyError,TypeError):return
        k=z['y']*t['w']+z['x']
        if 0<=z['x']<t['w'] and k<len(t['el']):
            push(w['dest_map'],z['x'],z['y'],0)
    for m,x,y in seeds:
        if x<MAPS[m]['w'] and y<MAPS[m]['h']:push(m,x,y,0)
        else:print('bad seed',m)
    while q:
        m,x,y,e=q.popleft();M=MAPS[m];w=M['w'];i=y*w+x;b=M['beh'][i]
        if (x,y) in M['warp']:warp(m,x,y)
        if 'dive' in ab:
            for c in M['j'].get('connections')or[]:
                if c['direction'] in('dive','emerge') and c['map'] in MAPS and (c['direction']=='emerge' or b in DEEP):
                    t=MAPS[c['map']]
                    if x<t['w'] and y<t['h'] and (c['direction']=='dive' or t['beh'][y*t['w']+x] in DEEP or t['beh'][y*t['w']+x] in SURF) and t['col'][y*t['w']+x]==0:push(c['map'],x,y,t['el'][y*t['w']+x])
            if m in DIVE and (b in DEEP or M['j'].get('map_type')=='MAP_TYPE_UNDERWATER'):
                for a,X,Y in DIVE[m]:push(a,X,Y,0)
        for d,(dx,dy) in DIR.items():
            if d in BLOCK.get(b,''):continue
            if b in CUR and CUR[b]!=d:continue
            nx,ny=x+dx,y+dy;nm=m
            if not(0<=nx<w and 0<=ny<M['h']):
                c=cross(m,nx,ny)
                if not c:continue
                nm,nx,ny=c
            N=MAPS[nm];j=ny*N['w']+nx
            if j>=len(N['beh']):continue
            nb=N['beh'][j];ne=N['el'][j]
            if nb in JUMP:
                if JUMP[nb]==(dx,dy):
                    lx,ly=nx+dx,ny+dy;lm=nm
                    if not(0<=lx<N['w'] and 0<=ly<N['h']):
                        c=cross(nm,lx,ly)
                        if not c:continue
                        lm,lx,ly=c
                    T=MAPS[lm];k=ly*T['w']+lx
                    if k<len(T['col']) and T['col'][k]==0:push(lm,lx,ly,T['el'][k])
                continue
            if OPP[d] in BLOCK.get(nb,''):continue
            if N['col'][j]:
                if (nx,ny) in N['warp'] and dy==-1:warp(nm,nx,ny) # doors
                elif (nx,ny) in N['warp']:warp(nm,nx,ny)
                continue
            ob=OBST.get((nm,nx,ny))
            if ob and ob not in ab:continue
            if nb in FALL and 'waterfall' not in ab:continue
            if nb in SLOPE and dy<0 and 'mach' not in ab:continue
            if nb in RAIL and 'acro' not in ab:continue
            wat=nb in SURF
            if wat and 'surf' not in ab and not(N['j'].get('map_type')=='MAP_TYPE_UNDERWATER'):continue
            under=N['j'].get('map_type')=='MAP_TYPE_UNDERWATER'
            if under and 'dive' not in ab:continue
            if ne in(0,15):
                push(nm,nx,ny,e if ne==15 else 0);continue
            if e==0 or e==ne:push(nm,nx,ny,ne);continue
            cb_s=b in SURF
            if wat!=cb_s and {e,ne}=={1,3}:push(nm,nx,ny,ne)
    return seen
# ---- script items
SCR={};
for root in ['data/scripts','data/maps','data']:
    base=R+root
    if not os.path.isdir(base):continue
    for dp,_,fs in os.walk(base):
        if root=='data' and dp!=base:continue
        for f in fs:
            if f.endswith(('.inc','.s','.pory')):
                cur=None
                for l in open(os.path.join(dp,f),encoding='utf8',errors='replace'):
                    m=re.match(r'^(\w+)::?',l) or re.match(r'^script (\w+)',l)
                    if m:cur=m[1];SCR.setdefault(cur,[]);continue
                    if cur is not None and l.strip():SCR[cur].append(l.strip())
def gates(label,depth=0,seen=None):
    seen=seen if seen is not None else set()
    if label in seen or depth>7 or label not in SCR:return[]
    seen.add(label);o=[]
    for l in SCR[label]:
        l=l.split('@')[0]
        m=re.search(r'\b((?:goto|call)_if_(?:un)?set|checkflag|(?:goto|call)_if_(?:eq|ne|lt|ge|gt|le)|compare)\s*\(?\s*((?:FLAG|VAR)_\w+)(?:,\s*(\w+))?',l)
        if m and 'TEMP' not in m[2] and 'RESULT' not in m[2] and 'FACING' not in m[2]:o.append(m[1]+' '+m[2]+(' '+m[3] if m[3] and m[2].startswith('VAR') else ''))
        for x in re.findall(r'\b(\w+_EventScript\w*)\b',l):o+=gates(x,depth+1,seen)
    return o
def script(label,cond=(),depth=0,seen=None):
    """items a script can hand out, each with the conditions on the way: +FLAG set, -FLAG unset, ?VAR"""
    seen=seen if seen is not None else set()
    if label in seen or depth>9 or label not in SCR:return[]
    seen.add(label);o=[];c=list(cond);pend=None
    for l in SCR[label]:
        l=l.split('@')[0].strip();last=False
        m=re.search(r'\b(?:giveitem\w*|finditem|additem|givedecoration|obtaineditem)\s*\(?\s*(?:\w+_Text_\w+\s*,\s*)?(ITEM_\w+)(?:\s*,\s*(\d+))?',l)
        if m:o.append((m[1],int(m[2] or 1),c[:]))
        m=re.search(r'\b(givemon\w*|givecustommon|giveegg|setwildbattle\w*)\s*\(?\s*(SPECIES_\w+)(?:\s*,\s*(\d+))?',l)
        if m:o.append((re.sub('setwild.*','setwildbattle',re.sub('give(cust.*|mon.*)','givemon',m[1]))+':'+m[2],int(m[3] or 0),c[:]))
        m=re.search(r'\bpokemart\s+(\w+)',l)
        if m:
            for it in SCR.get(m[1],[]):
                q=re.search(r'(ITEM_\w+)',it)
                if q and q[1]!='ITEM_NONE':o.append(('mart:'+q[1],1,c[:]))
        m=re.search(r'\b(goto|call)_if_(set|unset)\s+(FLAG_\w+),\s*(\w+)',l)
        if m:
            s='+' if m[2]=='set' else '-';o+=script(m[4],tuple(c+[s+m[3]]),depth+1,seen)
            if m[1]=='goto':c.append(('-' if s=='+' else '+')+m[3])
            continue
        m=re.search(r'\b(?:goto|call)_if_(?:eq|ne|lt|le|gt|ge)\s+(?:((?:VAR)_\w+),\s*(\w+),\s*)?(\w+)$',l)
        k=re.search(r'\bcompare\s+(VAR_\w+),\s*(\w+)',l)
        if k:pend=k[1]+'='+k[2];continue
        if m:
            v=(m[1]+'='+m[2]) if m[1] else (pend or '')
            bad='?'+v if v and not re.search('RESULT|FACING|0x80|TEMP',v) else None
            o+=script(m[3],tuple(c+([bad] if bad else [])),depth+1,seen);continue
        for x in re.findall(r'\b(\w+_EventScript\w*|EventScript_\w+)\b',l):o+=script(x,tuple(c),depth+1,seen)
    return o
def script_line(l):
    SCR['__x']=[l];return script('__x')
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),sys.argv[3] if len(sys.argv)>3 else 'plan.py')).read())
res={};done={};
SPL=[s['id'] for s in PLAN]
def feats(seen,ab):
    f={}
    tiles={(m,x,y) for m,x,y,e in seen}
    for m in {t[0] for t in tiles}:f[('map',m)]=1
    for m,x,y in tiles:
        M=MAPS[m];b=M['beh'][y*M['w']+x]
        if M['land'][y*M['w']+x]:f[('land',m)]=1
        if b in SURF:
            f[('water',m)]=1;f[('fish',m)]=1
        for dx,dy in DIR.values():
            nx,ny,nm=x+dx,y+dy,m
            if not(0<=nx<M['w'] and 0<=ny<M['h']):
                c=cross(m,nx,ny)
                if not c:continue
                nm,nx,ny=c
            N=MAPS[nm]
            if ny*N['w']+nx<len(N['beh']) and N['beh'][ny*N['w']+nx] in SURF:f[('fish',nm)]=1
            if OBST.get((nm,nx,ny))=='smash' and 'smash' in ab:f[('smash',nm)]=1
    near=set()
    for m,x,y in tiles:
        for dx,dy in((0,0),(0,1),(0,-1),(1,0),(-1,0),(0,2),(0,-2),(2,0),(-2,0)):near.add((m,x+dx,y+dy,abs(dx)+abs(dy)))
    for m in {t[0] for t in tiles}:
        for i,o in enumerate(objs(m)):
            d=min([k for k in(0,1,2) if any((m,o['x']+a,o['y']+c) in tiles for a,c in((0,0),(k,0),(-k,0),(0,k),(0,-k)))]or[9])
            if d<=1 or(d==2 and 'ITEM_BALL' not in str(o['graphics_id'])):f[('obj',m,i)]=1
        for i,o in enumerate(MAPS[m]['j'].get('bg_events')or[]):
            if o.get('type')=='hidden_item' and any((m,o['x']+a,o['y']+c) in tiles for a,c in((0,0),(1,0),(-1,0),(0,1),(0,-1))):f[('hid',m,i)]=1
    return f
AB=set();maps=set();seeds=[]
import multiprocessing as mp
def job(t):
    i,drop=t;AB=set();sd=[]
    for s in PLAN[:i+1]:AB|=set(s['ab']);sd+=[z for z in s['seeds'] if z[0] in MAPS]
    AB-={drop};sid=PLAN[i]['id'];return t,set(feats(bfs(sd,allowed_upto(sid),AB,closed_upto(sid)),AB))
jobs=[];ab=[]
for i,s in enumerate(PLAN):
    ab+=s['ab'];jobs+=[(i,None)]+[(i,a) for a in ab]
with mp.get_context('fork').Pool(max(1,(os.cpu_count() or 2)-1)) as p:RES=dict(p.imap_unordered(job,jobs))
ab=[]
for i,s in enumerate(PLAN):
    ab+=s['ab']
    for k in RES[(i,None)]:
        if k not in done:done[k]=(s['id'],[a for a in sorted(ab) if k not in RES[(i,a)]])
out=[]
for k,(s,n) in done.items():
    if k[0]=='map':continue
    M=MAPS[k[1]]['j'];r=dict(k=k[0],map=k[1],name=M['name'],sec=M['region_map_section'],split=s,need=n)
    if k[0]=='obj':
        o=objs(k[1])[k[2]];it=script(o.get('script','') or '');t='ball' if 'ITEM_BALL' in str(o['graphics_id']) else 'npc'
        if not it:continue
        r.update(t=t,items=it,script=o['script'],flag=o.get('flag'),x=o['x'],y=o['y'])
    if k[0]=='hid':
        o=MAPS[k[1]]['j']['bg_events'][k[2]];r.update(item=o['item'],x=o['x'],y=o['y'])
    out.append(r)
lost=[]
for m in MAPS:
    d=MAPS[m]['dir'];p='data/maps/'+d+'/scripts.inc'
    if not os.path.exists(R+p):continue
    used={(i[0]) for r in out if r['k']=='obj' and r['map']==m for i in r['items']}
    for lab in re.findall(r'^(\w+)::?',rd(p),re.M):
        for l in SCR.get(lab,[]):
            for i,n,c in ([] if not re.search('give|find|setwild|additem',l) else script_line(l)):
                if i not in used:lost.append(dict(k='lost',map=m,name=d,script=lab,items=[(i,n,c)],split=done.get(('map',m),(None,))[0],need=[]));used.add(i)
json.dump(out+lost,open(OUT,'w'))
never=[]
for m in MAPS:
    if not any(k[1]==m for k in done):never.append(MAPS[m]['j']['name'])
print('short',SHORT);print('enc',len(ENC),'surf',len(SURF),'tilesets',len(TA),'missing',[k for k,v in TA.items() if not v][:9]);print('never:',[n for n in never if not re.search('House|Center|Mart|Gym|Contest|Frontier|Secret|Trainer|Battle|Union|Record|Prototype|Unused|Inside|Hall',n)][:200]);print(len(out),'features;',len(never),'maps never reached')
