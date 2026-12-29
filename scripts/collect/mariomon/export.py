import sys;sys.path.insert(0,'/root/work/mario')
from stage import *
from trd import tr,KS
CR={c['number']:c for c in RT['creatures']};IDS={x['number']:x for x in json.load(open('/root/work/mario/ids.json'))}
AB={}
for c in RT['creatures']:
  b=0x440fc8+36*(c['number']-906)
  for k,a in enumerate(c['abilities'][:3]):
    n=u16(b+22+2*k)
    if a and n:AB[n]=a
SL=lambda n:IDS[n]['id'] if n in IDS else CR[n]['id'] if n in CR else None
WD=json.load(open('/root/work/mario/wild.json'));WN={'W1','Castle','W2','W3','W4','W5','W6','W7','BC','MH','GP'}
def st(k,pred):
  for r in R:
    if r not in WN:continue
    for s,_ in ST:
      if any(q[0]==k and pred(q) for q in S[r,s]):return s
  return None
ITO=[];POOL=[];TR={}
for k in sorted(HD):
  if k[0]>16:continue
  m=mp(k)
  for o in m.e['obj']:
    if not o['scr']:continue
    it=items(walk(o['scr']),o)
    if it and it[0][0]==1 and o['x']<1000:ITO.append((f'{k[0]}.{k[1]}',m.sec,IT.get(it[0][1]),'ball',o['x'],o['y'],st(k,lambda q:abs(q[1]-o['x'])+abs(q[2]-o['y'])<=1)))
  for b in m.e['bg']:
    if b[2]==7 and b[0]<m.w:ITO.append((f'{k[0]}.{k[1]}',m.sec,IT.get(b[3][0]),'hidden',b[0],b[1],st(k,lambda q:abs(q[1]-b[0])+abs(q[2]-b[1])<=1)))
for k,v in WD.items():
  g,n=map(int,k.split('.'))
  if g>16:continue
  m=mp((g,n));reach=lambda f:st((g,n),f)
  POOL.append(dict(map=k,sec=m.sec,foot=reach(lambda q:True),grass=reach(lambda q:m.beh[q[2]*m.w+q[1]] in(2,3)),hasgrass=any(b in(2,3) for b in m.beh),water=any(b in WAT for b in m.beh),v=[{a:[(SL(x[1]),*x[2:]) for x in l] for a,l in r.items()} for r in v]))
def mv(m):
  l=[KS[x-1] for x in m['mv'] if x]
  if l:return l
  L=[];
  for a,b in lst(P(0x473d9c+4*m['sp'])):
    if 0<b<=m['lv']:
      a=KS[a-1]
      if a in L:continue
      L.append(a);L=L[-4:]
  return L
def lst(o):
  r=[]
  while o and u16(o)!=0xffff and len(r)<60:r.append((u16(o),u16(o+2)));o+=4
  return r
from trd import NAT
for i in range(1,292):
  t=tr(i)
  if not t['p']:continue
  f=lambda p:[dict(species=SL(m['sp']),level=m['lv'],item=IT.get(m['item']) if m['item'] else None,ability=AB.get(m['ab']) if m['ab'] else None,nature=NAT[m['nat']] if m['nat'] and m['nat']<25 else None,moves=mv(m)) for m in p]
  TR[i]=dict(name=t['name'],team=f(t['p']),late=f(t['p3']))
LS=json.load(open('/mnt/project-files/live-link/rom-tables/super-mariomon-learnsets.json'))['species'];LS={x['number']:x for x in LS}
SPC=[dict(CR[n],slug=IDS[n]['id'],name=IDS[n]['name'],num=IDS[n]['num'],ls=LS[n]) for n in IDS]
TM=json.load(open('/mnt/project-files/live-link/rom-tables/super-mariomon-tms.json'))['tms']
json.dump(dict(items=ITO,pools=POOL,trainers=TR,species=SPC,tms=TM),open('/root/work/mario/mm.json','w'))
print(len(ITO),len(POOL),len(TR),len(SPC),SPC[0]);print(TR[102]);print([p['map'] for p in POOL if not p['foot']]);print([(p['map'],p['grass'],p['foot']) for p in POOL if p['grass']!=p['foot']])
print({x[0]:x[6] for x in ITO if x[6]!='foot'})
print(sorted({'TM%02d'%i for i in range(1,101)}-{x[2] for x in ITO}))
