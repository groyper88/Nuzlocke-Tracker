import os,re,json
H=os.path.expanduser('~');d=open(H+'/work/fro.patch','rb').read();p=5;B={}
while d[p:p+3]!=b'EOF':
    o=int.from_bytes(d[p:p+3],'big');s=int.from_bytes(d[p+3:p+5],'big');p+=5
    if s: x=d[p:p+s];p+=s
    else: c=int.from_bytes(d[p:p+2],'big');x=d[p+2:p+3]*c;p+=3
    for i,b in enumerate(x):B[o+i]=b
S={}
for l in open(H+'/src/r/pret_pokefirered-symbols/pokefirered.sym'):
    a=l.split()
    if len(a)==4 and a[0].startswith('08'):S[a[3]]=(int(a[0],16)-0x8000000,int(a[2],16))
print(len(B),len(S),[ (k,v) for k,v in S.items() if 'WildMonHeaders' in k])
I={}
n=0
for l in open(H+'/src/r/pret_pokefirered/include/constants/items.h'):
    m=re.match(r'#define ITEM_(\w+) (\d+)',l)
    if m:I.setdefault(int(m[2]),m[1])
src=open(H+'/src/r/pret_pokefirered/data/scripts/item_ball_scripts.inc').read()
ch=0
for m in re.finditer(r'(\w+)::\s*finditem ITEM_(\w+)(?:, (\d+))?',src):
    a=S.get(m[1]);
    if not a:print('nosym',m[1]);continue
    a=a[0];t=[B.get(a+i) for i in range(14)]
    if any(x is not None for x in t):
        ch+=1;van=[k for k,v in I.items() if v==m[2]][0]
        lo,hi=van&255,van>>8;lo=t[3] if t[3] is not None else lo;hi=t[4] if t[4] is not None else hi
        print(m[1],m[2],'->',I.get(lo|hi<<8),t[:3],t[5:])
print('changed',ch)
ev=[(k,v) for k,v in S.items() if re.search(r'MapBGEvents|_BGEvents|EventObjects|ObjectEvents|_MapEvents',k)]
print(len(ev),ev[:4])
print('-----')
P=H+'/src/r/pret_pokefirered/data/maps/'
R={v:k for k,v in I.items()}
import collections
for m in sorted(os.listdir(P)):
    f=P+m+'/map.json'
    if not os.path.exists(f):continue
    j=json.load(open(f))
    for kind,key,sz in(('ObjectEvents','object_events',24),('BgEvents','bg_events',12),('MapBGEvents','bg_events',12),('MapObjects','object_events',24)):
        k=S.get(m+'_'+kind) or S.get(m+'_'+kind.replace('Events','s'))
        if not k:continue
        L=j.get(key) or []
        for i,e in enumerate(L):
            t={q:B[k[0]+i*sz+q] for q in range(sz) if k[0]+i*sz+q in B}
            if t: 
                x=''
                if key=='bg_events' and e.get('type')=='hidden_item':
                    v=R.get(e['item'].replace('ITEM_',''),0);b=[t.get(8,v&255),t.get(9,v>>8)];x='-> '+str(I.get(b[0]|b[1]<<8))
                print(m,key,i,e.get('item') or e.get('script'),t,x)
    ks=S.get(m+'_MapEvents')
    if ks:
        t={q:B[ks[0]+q] for q in range(ks[1]) if ks[0]+q in B}
        if t:print('EVENTS',m,t)
