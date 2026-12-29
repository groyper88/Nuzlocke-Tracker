import sys,json;sys.path.insert(0,'/root/work/mario')
from rd import *
M=json.load(open('/root/work/mario/maps.json'));B=0x836bac
N=[]
for i in range(260):
  p=P(B+8*i+4)
  if p is None:break
  N.append(T(p,30))
json.dump(N,open('/root/work/mario/secs.json','w'));print(len(N))
from collections import defaultdict
c=defaultdict(list)
for g,n,h in M:c[d[h+20]].append(f'{g}.{n}')
for k in sorted(c):print(k,N[k] if k<len(N) else '?',len(c[k]),' '.join(c[k][:9]),end=' | ')
