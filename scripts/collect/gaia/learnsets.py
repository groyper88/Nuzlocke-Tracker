from rd import *
MNT,SNT,LT,TT=0x905c00,0x745850,0x2bdd70,0x23eac8
mn=lambda i:T(MNT+13*i,13);sn=lambda i:T(SNT+11*i,11)
def learn(i):
    q=P(LT+4*i);r=[]
    while q and u16(q)!=0xffff and len(r)<60:
        v=u16(q);q+=2
        if v>>9<=100 and v&511:r.append([v>>9,mn(v&511)])
    return r
sp={}
for i in range(1,900):
    n=sn(i)
    if n and '·' not in n and not n.startswith('?'):sp[i]=dict(name=n,learn=learn(i))
print(len(sp),[ (i,s['name']) for i,s in sp.items()][:3],sp[1],[(i,sp[i]['name']) for i in list(sp)[-20:]])
tr={}
for i in range(0,743):
    a=TT+40*i;n=d[a+32];q=P(a+36)
    if not q or not 0<n<7:continue
    f=d[a];z=16 if f&1 else 8;t=[]
    for j in range(n):
        o=q+z*j;s=u16(o+4);l=d[o+2];mvs=[mn(u16(o+6+(2 if f&2 else 0)+2*k)) for k in range(4) if u16(o+6+(2 if f&2 else 0)+2*k)] if f&1 else None
        t.append(dict(sp=s,n=sn(s),lv=l,moves=mvs,item=u16(o+6) if f&2 else None))
    tr[i]=dict(name=T(a+4,12),kind=f,team=t)
json.dump(dict(species=sp,trainers=tr),open('ls.json','w')) if 0 else __import__('json').dump(dict(species=sp,trainers=tr),open('ls.json','w'))
for i,t in tr.items():
    if t['name'].upper() in('VERNON','BELLE','AGEM','EUNICE','COULTER') :print(i,t['name'],t['kind'],[(m['n'],m['lv'],m['moves']) for m in t['team']])
