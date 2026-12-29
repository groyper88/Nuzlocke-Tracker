import sys,json,struct;sys.path.insert(0,'/root/work/mario')
from rd import *
def layout(o):
  if o is None or o%4 or o+24>len(d):return None
  w,h=u32(o),u32(o+4)
  if not(1<=w<=200 and 1<=h<=200):return None
  if any(P(o+k) is None for k in(8,12,16)):return None
  return w,h
def hdr(o):
  if o%4 or o+28>len(d):return None
  l=layout(P(o));ev=P(o+4)
  if not l or ev is None:return None
  if u32(o+8) and P(o+8) is None:return None
  if u32(o+12) and P(o+12) is None:return None
  return l
H=set(o for o in range(0,len(d)-28,4) if d[o+3]in(8,9) and d[o+7] in(8,9) and hdr(o));print(len(H),'headers')
# groups: runs of pointers to headers
pt={}
runs=[];o=0
E=sorted(H);import bisect
cur=[]
o=0
while o<len(d)-4:
  v=P(o)
  if v in H:
    s=o
    while P(o) in H:o+=4
    runs.append((s,(o-s)//4))
  o+=4
runs=[r for r in runs if r[1]>=1]
rs={r[0]:r[1] for r in runs};print(len(runs),sum(r[1] for r in runs))
# table of groups: consecutive pointers to addresses that start inside runs
allp={r[0]+4*k for r in runs for k in range(r[1])}
o=0;best=None
while o<len(d)-4:
  if P(o) in allp:
    s=o
    while P(o) in allp:o+=4
    if not best or (o-s)//4>best[1]:best=(s,(o-s)//4)
  o+=4
print('groups',hex(best[0]),best[1])
G=[P(best[0]+4*i) for i in range(best[1])];S=sorted(set(G+[best[0]]))
maps=[]
for g,a in enumerate(G):
  n=0;nx=[x for x in S if x>a];lim=nx[0] if nx else a+4*400
  while a+4*n<lim and P(a+4*n) in H:
    maps.append((g,n,P(a+4*n)));n+=1
print(len(maps))
json.dump(maps,open('/root/work/mario/maps.json','w'))
