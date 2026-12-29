import io,contextlib,sys
sys.path.insert(0,'/root/work/ek')
from ek2 import *
src=open(R+'data/scripts/item_ball_scripts.inc').read()
ball={}
for m in re.finditer(r'(\w+)::\s*finditem ITEM_(\w+)',src):
    a=S[m[1]];o=N[m[2]];ball[a]=I[B.get(a+3,o&255)|B.get(a+4,o>>8)<<8]
inv={v:k for k,v in S.items()}
gfx=open(R+'include/constants/event_objects.h').read();G={}
for m in re.finditer(r'#define (OBJ_EVENT_GFX_\w+)\s+(\d+)',gfx):G[m[1]]=int(m[2])
if not G:
    for i,m in enumerate(re.findall(r'^\s+(OBJ_EVENT_GFX_\w+)',gfx,re.M)):G[m]=i
BALL=G['OBJ_EVENT_GFX_ITEM_BALL']
def w(b):return int.from_bytes(bytes(b),'little')
def rd(a,van,n):return bytes(B.get(a+i,van[i] if i<len(van) else 0) for i in range(n))
out=[];lost=[]
def item_at(p):
    if p in ball:return ball[p]
    b=[B.get(p+i) for i in range(40)]
    for i in range(30):
        if b[i:i+3]==[0x1a,0,0x80] and None not in b[i+3:i+5]:return I.get(b[i+3]|b[i+4]<<8)
    return None
for p in sorted(glob.glob(R+'data/maps/*/map.json')):
    j=json.load(open(p));n=j['name'];ev=n+'_MapEvents'
    if ev not in S or j.get('shared_events_map'):continue
    O=j.get('object_events')or[];H=j.get('bg_events')or[]
    ptr=lambda k:(S[n+k]+0x8000000).to_bytes(4,'little') if n+k in S else bytes(4)
    van=bytes([len(O),len(j.get('warp_events')or[]),len(j.get('coord_events')or[]),len(H)])+ptr('_ObjectEvents')+ptr('_MapWarps')+ptr('_MapCoordEvents')+ptr('_MapBGEvents')
    e=rd(S[ev],van,20);
    raw=[B.get(S[ev]+i) for i in range(20)]
    if e[0]>64 or e[3]>64:lost.append(n+' overwritten');continue
    op=w(e[4:8])-0x8000000;bp=w(e[16:20])-0x8000000
    for i in range(e[0]):
        o=O[i] if i<len(O) else None;same=op==S.get(n+'_ObjectEvents')
        v=bytearray(24)
        if same and o:
            v[1]=G.get(o['graphics_id'],0)&255;v[4:6]=(o['x']&0xffff).to_bytes(2,'little');v[6:8]=(o['y']&0xffff).to_bytes(2,'little')
            sc=o.get('script');v[16:20]=(S[sc]+0x8000000).to_bytes(4,'little') if sc in S else bytes(4)
        q=rd(op+24*i,v,24);x,y,g,s=w(q[4:6]),w(q[6:8]),q[1],w(q[16:20])-0x8000000
        if s<0:continue
        it=item_at(s)
        ob=o and ball.get(S.get(o.get('script'),-1))
        if g==BALL or it:
            if it or g==BALL:out.append(dict(k='ball',n=n,i=i,x=x,y=y,item=it,script=inv.get(s),moved=bool(o) and (x!=o['x'] or y!=o['y'] or not same),was=(o or {}).get('script')))
    for i in range(e[3]):
        o=H[i] if i<len(H) else None;same=bp==S.get(n+'_MapBGEvents');v=bytearray(12)
        if same and o:
            v[0:2]=o['x'].to_bytes(2,'little');v[2:4]=o['y'].to_bytes(2,'little')
            if o['type']=='hidden_item':v[5]=7;v[8:10]=N[o['item'][5:]].to_bytes(2,'little')
        q=rd(bp+12*i,v,12)
        if q[5]==7:out.append(dict(k='hid',n=n,i=i,x=w(q[:2]),y=w(q[2:4]),item=I.get(w(q[8:10])),was=o.get('item') if o else None))
json.dump(out,open('/root/work/ek/ek3.json','w'))
print(len(out),sum(o['k']=='hid' for o in out),'no item',[(o['n'],o['script'],o['was']) for o in out if not o['item']][:30]);print(lost)
van=set()
for p in glob.glob(R+'data/maps/*/map.json'):
    j=json.load(open(p))
    for o in j.get('bg_events')or[]:
        if o['type']=='hidden_item':van.add((j['name'],o['item'][5:]))
hk={(o['n'],o['item']) for o in out if o['k']=='hid'}
T={v:k for k,v in N.items() if re.match('TM_',k)}
print('hidden gone',sorted(x for x in van if (x[0],I.get(N[x[1]])) not in hk));print('hidden new',sorted(hk-{(a,I.get(N[b])) for a,b in van}))
