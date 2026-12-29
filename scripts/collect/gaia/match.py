import json,os,re,sys
sys.argv=['x'];sys.path.insert(0,os.path.expanduser('~/work/gaia'))
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from wild2 import *
_XR=X
def rd0(a):return struct.unpack_from('<I',X,a)[0]
# five tables sit in a part of the base game that is not blank: try both readings
for i,o in enumerate(range(0xa2e230,0xa2e230+94*20,20)):
    e=T[i]
    for f,n,q in(('land',12,4),('water',5,8),('smash',5,12),('fish',10,16)):
        p=u32(o+q)
        if p and f not in e:
            p-=0x8000000;l=rd0(p+4)-0x8000000
            if 0<l<0x2000000:
                m=[(struct.unpack_from('<H',X,l+4*k+2)[0],X[l+4*k],X[l+4*k+1]) for k in range(n)]
                if all(0<a<800 and 0<b<=c<=100 for a,b,c in m):e[f]=dict(rate=X[p],mons=[(SP(a),b,c) for a,b,c in m])
                else:print('still',e['g'],e['m'],f,m[:3])
            else:print('noptr',e['g'],e['m'],f,hex(p),X[p:p+8].hex())
fix={'Ground':'land','Grass':'land','Flowers':'land','Rough Terrain':'land','Ground, Grass':'land','Canyon Ground':'land','Wheat':'land','Seaweed':'land','Water':'water','Rock Smash':'smash','Fishing':'fish'}
N=lambda x:re.sub(r'[^a-z]','',x.lower().replace('é','e').replace('♀','f').replace('♂','m'))[:10]
def agg(ms,rs):
    d={}
    for (n,a,b),r in zip(ms,rs):
        v=d.setdefault(n,[0,a,b]);v[0]+=r;v[1]=min(v[1],a);v[2]=max(v[2],b)
    return d
used=set();OUT=[]
for b in B:
    hd=None;cols={}
    for r in b['rows']:
        if any(c in('Encounter Rates',) for c in r):hd=r;cols={i:c for i,c in enumerate(r) if i and r[i-1]=='Encounter Rates'};data={c:{} for c in cols};continue
        for i in cols:
            if len(r)>i and r[i] and '%' in r[i-1]:
                k=r[i-1];rod=re.match(r'(Old|Good|Super) Rod',k);data[i].setdefault(rod[1].lower() if rod else '',{})[r[i]]=data[i].setdefault(rod[1].lower() if rod else '',{}).get(r[i],0)+float(re.search(r'([\d.]+)%',k)[1])
    for i,c in cols.items():
        f=next((v for k,v in fix.items() if c.startswith(k)),None)
        want={N(k):v for g in data[i].values() for k,v in g.items()}
        best=None
        for t,e in enumerate(T):
            if f not in e:continue
            if f=='fish':have={N(x[0]) for x in e[f]['mons']};sc=len(have&set(want))/max(1,len(have|set(want)))
            else:
                h={N(k):v[0] for k,v in agg(e[f]['mons'],R1[f]).items()};sc=1-sum(abs(h.get(k,0)-want.get(k,0)) for k in set(h)|set(want))/200
            sc-=0.001*((t,f) in used)
            if best is None or sc>best[0]:best=(sc,t)
        sc,t=best;ms=T[t][f]['mons'];used.add((t,f))
        OUT.append(dict(name=b['name'],kind=c,f=f,score=round(sc,2),t=t,map=(T[t]['g'],T[t]['m']),lv=(min(x[1] for x in ms),max(x[2] for x in ms)),want=want))
if __name__=='__main__':
    for o in OUT:print(o['name'][:60],'|',o['kind'],o['score'],o['map'],o['lv'],'' if o['score']>.98 else o['want'])
    print('unused',[(e['g'],e['m'],f,e[f]['mons'][0]) for t,e in enumerate(T) for f in fix.values() if f in e and (t,f) not in used][:30])
