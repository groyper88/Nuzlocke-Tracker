import sys,collections;sys.path.insert(0,'/root/work/mario')
from scr import *
o=0x7cc3c0+0
o=[x for x in range(0x7cc380,0x7cc420) if d[x:x+4]==bytes([2,4,0,0]) and P(x+4)][0]
while d[o-20]!=255 and P(o-20+4) or (d[o-20]<17 and d[o-19]<80 and u16(o-18)==0 and any(P(o-20+4*k) for k in (1,2,3,4))):o-=20
S={(g,n):N[d[h+20]] for g,n,h in M}
R={'land':[20,20,10,10,10,10,5,5,4,4,1,1],'surf':[60,30,5,4,1],'rock':[60,30,5,4,1],'old':[70,30],'good':[60,20,20],'super':[40,40,15,4,1]}
W={}
while d[o]!=255:
  g,n=d[o],d[o+1];r={}
  for k,a in zip(('land','surf','rock','fish'),range(1,5)):
    p=P(o+4*a)
    if p is None:continue
    q=P(p+4)
    sl=[(d[q+4*i],d[q+4*i+1],u16(q+4*i+2)) for i in range({'land':12,'fish':10}.get(k,5))]
    for kk,s in ([(k,sl)] if k!='fish' else [('old',sl[:2]),('good',sl[2:5]),('super',sl[5:])]):
      a={}
      for (lo,hi,sp),rt in zip(s,R[kk]):
        if sp==0:continue
        e=a.setdefault(sp,[0,99,0]);e[0]+=rt;e[1]=min(e[1],lo);e[2]=max(e[2],hi)
      r[kk]=[(SPN.get(sp,'?%d'%sp),sp,*e) for sp,e in a.items()]
  W.setdefault(f'{g}.{n}',[]).append(r)
  o+=20
json.dump(W,open('/root/work/mario/wild.json','w'))
for k,v in W.items():
  g,n=map(int,k.split('.'))
  if g>16:continue
  for i,r in enumerate(v):
    for m,l in r.items():print(k,S.get((g,n)),i if len(v)>1 else '',m,', '.join(f'{x[0]} {x[2]}% {x[3]}-{x[4]}' for x in l))
