from rd import *;import json,re
SP=json.load(open('species.json'));IT=json.load(open('items.json'));MN=json.load(open('moves.json'))
B='/root/src/ngtree/pokefirered/data/maps/'
def sv(m,var):
    r=[]
    for a in re.findall(r'EventScript_([0-9a-f]+)::',open(B+m+'/scripts.inc').read()):
        o=int(a,16)
        for i in range(o,o+90):
            if d[i]==0x16 and u16(i+1)==var:r.append((a,SP.get(str(u16(i+3)),u16(i+3))))
    return sorted(set(r))
print(sv('PalletTown_ProfessorOaksLab',0x4002));print(sv('SaffronCity_Dojo',0x4001))
S={}
for l in open('/root/src/r/pret_pokefirered-symbols/pokefirered.sym'):
    a=l.split()
    if len(a)==4 and a[0][:2]=='08':S.setdefault(a[3],int(a[0],16)-0x8000000)
o=S['sInGameTrades']
for i in range(9):
    b=o+60*i;print('trade',T(b,11),'gives',SP[str(u16(b+12))],'wants',SP[str(u16(b+56))],'item',IT.get(str(u16(b+40))))
