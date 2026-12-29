import sys,re,glob,json,bisect;sys.path.insert(0,'/root/work/ek')
from ips import ips
R='/root/src/r/pret_pokeemerald/'
S={}
for l in open('/root/work/ek/em.sym'):
    a=l.split()
    if len(a)==4 and a[0].startswith('08'):S[a[3]]=int(a[0],16)-0x8000000
txt=open(R+'include/constants/items.h').read()
I={}
v=-1
for l in txt.split('\n'):
    m=re.match(r'\s*#define ITEM_(\w+)\s+(\d+)\b',l)
    if m:I.setdefault(int(m[2]),m[1])
for i,m in enumerate(re.finditer(r'^\s+ITEM_(\w+)(?:\s*=\s*(\w+))?,',txt,re.M)):
    v=int(m[2],0) if m[2] and re.match(r'\d',m[2]) else v+1;I.setdefault(v,m[1])
N={v:k for k,v in I.items()}
h=open(R+'include/constants/tms_hms.h').read()
for t in('TM','HM'):
    for i,m in enumerate(re.findall(r'F\((\w+)\)',re.search(r'#define FOREACH_'+t+r'\(F\)(.*?)\n\s*\n',h,re.S)[1])):N[f'{t}_{m}']=N[f'{t}{i+1:02}']
C=ips(open('/root/work/ek/Pokemon - Emerald Kaizo.ips','rb').read())
B={}
for a,x in C:
    for i,c in enumerate(x):B[a+i]=c
if __name__=='__main__':
    print(len(I),I.get(0x6f),I.get(13))
    src=open(R+'data/scripts/item_ball_scripts.inc').read()
    out={'ball':{},'hid':{}}
    for m in re.finditer(r'(\w+)::\s*finditem ITEM_(\w+)',src):
        a=S[m[1]];o=N.get(m[2]);t=[B.get(a+i) for i in range(12)]
        if any(x is not None for x in t):
            n=(t[3] if t[3] is not None else o&255)|(t[4] if t[4] is not None else o>>8)<<8
            print('ball',m[1],m[2],'->',I.get(n),'odd' if any(t[i] is not None for i in(0,1,2,5,6,7)) else '',t[8]);out['ball'][m[1]]=I.get(n)
    for p in sorted(glob.glob(R+'data/maps/*/map.json')):
        j=json.load(open(p));n=j['name']
        for kind,sz,sym in(('bg_events',12,'_MapBGEvents'),('object_events',24,'_ObjectEvents')):
            if n+sym not in S:continue
            for i,o in enumerate(j.get(kind)or[]):
                a=S[n+sym]+sz*i;t={k:B[a+k] for k in range(sz) if a+k in B}
                if t and kind=='bg_events' and o['type']=='hidden_item':
                    q=N[o['item'][5:]] if o['item'][5:] in N else 0
                    r=(t.get(8,q&255))|t.get(9,q>>8)<<8;print('hid',n,o['item'],o['x'],o['y'],'->',I.get(r),t);out['hid'][f"{n},{o['x']},{o['y']}"]=I.get(r)
                elif t:print(kind,n,i,o.get('graphics_id'),o.get('script'),{k:hex(v) for k,v in t.items()})
        if n+'_MapEvents' in S:
            a=S[n+'_MapEvents'];t={k:hex(B[a+k]) for k in range(20) if a+k in B}
            if t:print('EVENTS MOVED',n,t)
    json.dump(out,open('ek2.json','w'))
