import sys,json,re;sys.path.insert(0,'/root/work/mario')
from rd import *
j=json.load(open('/mnt/project-files/live-link/rom-tables/super-mariomon.json'));C={c['number']:c for c in j['creatures'] if 906<=c['number']<=1072}
MISS={'Sniffit':927,'Thwomp':934,'Dino Rhino':940,'Birdo':948,'Baby Penguin':961,'Mollusque-Lanceur':981,'Handfake':1006,'Mr. I':1032,'Hooktail':1053}
FIX={'Sniffit':'Snifit','Sprangler':'Spangler','Chargin’ Chuck':"Chargin' Chuck",'Strollin’ Stu':"Strollin' Stu"}
EX={1017:'Fever Virus',1018:'Weird Virus',1057:'Baby Bowser',1060:'Tiptron',1061:'Fuzzy Swarm',1062:'Rex (Alt)',1063:'Supersonic',1064:'Bowser',1065:'Uproot (Alt)',1066:'Fire Bro',1067:'Boomerang Bro',1068:'Ice Bro',1069:'Wiggler (Angry)',1070:'Bowser (Form 2)',1071:'Bowser (Form 3)',1072:'Giga Bowser'}
sl=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower().replace("'",'').replace('’','').replace('.','')).strip('-')
out={};diff=[];ab=lambda s:re.sub('[^a-z]','',s.lower())
for r in sheet('0'):
  if not r[0].isdigit():continue
  n=int(r[0]);S=list(map(int,r[8:14]));m=[k for k,c in C.items() if list(c['baseStats'].values())==S];k=MISS.get(r[1]) or m[0];nm=FIX.get(r[1],r[1]);out[k]=dict(number=k,id=sl(nm),name=nm,num=n);c=C[k]
  if list(c['baseStats'].values())!=S:diff.append((nm,'stats',S,list(c['baseStats'].values())))
  t={x for x in r[2:4] if x not in('–','-','')}
  if t!=set(c['types']):diff.append((nm,'types',t,c['types']))
  a=[ab(x) for x in r[4:7]];b=[ab(x or '') for x in c['abilities']]
  if a[:3]!=(b+['']*3)[:3] :diff.append((nm,'abil',r[4:7],c['abilities']))
x=152
for k in sorted(EX):out[k]=dict(number=k,id=sl(EX[k]),name=EX[k],num=x);x+=1
assert set(out)==set(C),set(C)-set(out)
assert len({o['id'] for o in out.values()})==len(out)
json.dump([out[k] for k in sorted(out)],open('/root/work/mario/ids.json','w'),indent=0)
print(len(out));[print(d) for d in diff]
