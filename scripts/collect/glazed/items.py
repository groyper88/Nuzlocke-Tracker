from n2 import *
src=open(R+'src/data/items.h').read();VN={};cur=None
from van import IN
inv={}
for k,v in IN.items():inv.setdefault(v,k)
for b in re.split(r'\n\s*\[ITEM_',src)[1:]:
    k=b[:b.index(']')];m=re.search(r'\.name = _\("([^"]*)"\)',b);p=re.search(r'\.price = (\d+)',b)
    if k in IN and m:VN[IN[k]]=(m[1],int(p[1]) if p else 0)
I={}
for i in range(377):
    a=S['gItems']+44*i;x=X[a:a+14];v=VN.get(i)
    if v is None:continue
    try:b=e2(v[0].replace('{PKMN}',''),14)
    except KeyError:b=None
    I[i]=dc(bytes(p^q for p,q in zip(b,x))) if any(x) and b else v[0]
json.dump(I,open('items.json','w'));json.dump({i:inv[i] for i in range(377) if i in inv},open('itemc.json','w'))
print([(i,VN[i][0],I[i]) for i in I if I[i]!=VN[i][0]])
# TM moves
MV=consts('include/constants/moves.h','MOVE_');mi={}
for k,v in MV.items():mi.setdefault(v,k[5:])
h=open(R+'include/constants/tms_hms.h').read();T=[]
for t in('TM','HM'):T+=re.findall(r'F\((\w+)\)',re.search(r'#define FOREACH_'+t+r'\(F\)(.*?)\n\s*\n',h,re.S)[1])
a=S['sTMHMMoves'];TM=[MV['MOVE_'+m]^struct.unpack_from('<H',X,a+2*i)[0] for i,m in enumerate(T)]
mt=open(R+'src/data/text/move_names.h').read();mn={m[1]:m[2] for m in re.finditer(r'\[MOVE_(\w+)\]\s*=\s*_\("([^"]*)"\)',mt)}
MN={}
for i in range(355):
    v=mn.get(mi.get(i,''),'');x=X[S['gMoveNames']+13*i:S['gMoveNames']+13*i+13]
    try:MN[i]=dc(bytes(p^q for p,q in zip(e2(v,13),x)))
    except KeyError:MN[i]=v
json.dump(MN,open('moves.json','w'));json.dump(TM,open('tm.json','w'))
print('moves changed',[(mn.get(mi[i]),MN[i]) for i in MN if i in mi and MN[i]!=mn.get(mi[i])])
print('TM',[(f'{"TM" if i<50 else "HM"}{i%50+1:02}',MN[m]) for i,m in enumerate(TM)])
