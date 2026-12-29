import json,re
from rd import *
R='/root/src/r/pret_pokefirered/'
def C(f,p):return {m[1]:int(m[2],0) for m in re.finditer(r'#define ('+p+r'\w+)\s+\(?(\d+|0x\w+)\)?',open(R+f).read())}
S={}
for l in open('/root/src/r/pret_pokefirered-symbols/pokefirered.sym'):
    a=l.split()
    if len(a)==4 and a[0][:2]=='08':S.setdefault(a[3],int(a[0],16)-0x8000000)
norm=lambda s:re.sub('[^a-z0-9]','',s.lower().replace('é','e'))
I=C('include/constants/items.h','ITEM_');inv={}
for k,v in I.items():inv.setdefault(v,k[5:])
items={};ch=[]
for i in range(375):
    n=T(S['gItems']+44*i,14);c=inv.get(i,f'N{i}');items[i]=c
    if norm(n)!=norm(c) and not n.startswith(('TM','HM')) and '??' not in n:ch.append((i,c,n))
print('items',ch)
sp=C('include/constants/species.h','SPECIES_');si={}
for k,v in sp.items():si.setdefault(v,k[8:])
species={i:si.get(i,f'N{i}') for i in range(412)}
print('species',[(i,species[i],T(S['gSpeciesNames']+11*i,11)) for i in range(1,412) if norm(species[i])!=norm(T(S['gSpeciesNames']+11*i,11))][:60])
mv={}
for k,v in C('include/constants/moves.h','MOVE_').items():mv.setdefault(v,k[5:])
MN={i:T(S['gMoveNames']+13*i,13) for i in range(355)}
print('moves',[(i,mv.get(i),MN[i]) for i in range(1,355) if norm(mv.get(i,''))!=norm(MN[i])])
TM=[u16(S['sTMHMMoves']+2*i) for i in range(58)];print('tm',[MN[m] for m in TM]);TV=[u16(S['sTutorMoves']+2*i) for i in range(15)];print('tut',[MN[m] for m in TV])
json.dump(items,open('items.json','w'));json.dump(species,open('species.json','w'));json.dump(MN,open('moves.json','w'))
