import json,re,struct
from rd import *
R='/root/src/r/pret_pokefirered/';B='/root/src/ngtree/pokefirered/data/maps/'
S={}
for l in open('/root/src/r/pret_pokefirered-symbols/pokefirered.sym'):
    a=l.split()
    if len(a)==4 and a[0][:2]=='08':S.setdefault(a[3],int(a[0],16)-0x8000000)
SP={int(k):v for k,v in json.load(open('species.json')).items()}
IT={int(k):v for k,v in json.load(open('items.json')).items()};MN={int(k):v.strip() for k,v in json.load(open('moves.json')).items()}
FIX={'Ultra-punch':'Ultra-Punch','PowerUpPunch':'Power-Up Punch'};HP={'Hp Ice','Hp Rock','Hp Ground','Hp Electric','Hp Grass'}
MN={k:'Hidden Power '+v[3:] if v in HP else FIX.get(v,v) for k,v in MN.items()}
TY='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel ??? Fire Water Grass Electric Psychic Ice Dragon Dark'.split()
def C(f,p):
    o={}
    for m in re.finditer(r'#define ('+p+r'\w+)\s+\(?(\d+|0x\w+)\)?',open(R+f).read()):o.setdefault(int(m[2],0),m[1])
    return o
ab={i:T(S['gAbilityNames']+13*i,13) for i in range(78)};EF=C('include/constants/battle_move_effects.h','EFFECT_')
poks={};EVN=C('include/constants/pokemon.h','EVO_')
tmv=[MN[u16(S['sTMHMMoves']+2*i)] for i in range(58)];tut=[MN[u16(S['sTutorMoves']+2*i)] for i in range(15)]
for i in range(1,412):
    if SP[i].startswith('OLD_') or SP[i].startswith('N2'):continue
    b=d[S['gSpeciesInfo']+28*i:][:28];q=P(S['gLevelUpLearnsets']+4*i);L=[]
    while q and u16(q)!=0xffff and len(L)<60:L.append([u16(q)>>9,MN[u16(q)&511]]);q+=2
    e=[]
    for k in range(5):
        a=S['gEvolutionTable']+40*i+8*k;m,p,t=u16(a),u16(a+2),u16(a+4)
        if m:e.append([EVN.get(m,m),IT.get(p,p) if 'ITEM' in EVN.get(m,'') else p,SP[t]])
    tl=S.get('sTMHMLearnsets',S.get('gTMHMLearnsets'));tms=[]
    if tl:
        v=int.from_bytes(d[tl+8*i:tl+8*i+8],'little');tms=[tmv[k] for k in range(58) if v>>k&1]
    poks[SP[i]]=dict(name=T(S['gSpeciesNames']+11*i,11),types=[TY[b[6]],TY[b[7]]],bs=dict(hp=b[0],at=b[1],df=b[2],sp=b[3],sa=b[4],sd=b[5]),abilities=[ab[x] for x in b[22:24] if x],held=[IT[x] for x in struct.unpack('<HH',b[12:16]) if x],learnset_info=dict(learnset=L),tm=tms,evo=e)
moves={}
for i in range(1,355):
    b=d[S['gBattleMoves']+12*i:][:12];moves[MN[i]]=dict(effect=EF.get(b[0],b[0]),basePower=b[1],type=TY[b[2]],acc=b[3],pp=b[4],chance=b[5],id=i)
CL=[T(S['gTrainerClassNames']+13*i,13) for i in range(107)]
trn={};NT='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split()
OP=C('include/constants/opponents.h','TRAINER_')
for i in range(1,743):
    a=S['gTrainers']+40*i;f=d[a];n=d[a+32];q=P(a+36);t=[]
    if not q or n>6:continue
    z=16 if f&1 else 8
    for k in range(n):
        o=q+z*k;s=SP.get(u16(o+4),'?');L=poks.get(s,{}).get('learnset_info',{}).get('learnset',[]);lv=d[o+2]
        if f&1:mv=[MN[x] for x in struct.unpack('<4H',d[o+8:o+16] if f&2 else d[o+6:o+14]) if x]
        else:
            mv=[]
            for l,m in L:
                if l<=lv and m not in mv:mv=(mv+[m])[-4:]
        t.append(dict(sp=s,lv=lv,iv=u16(o),**({'item':IT[u16(o+6)]} if f&2 and u16(o+6) else {}),moves=mv))
    trn[i]=dict(name=T(a+4,12),cls=CL[d[a+1]],const=OP.get(i),pic=d[a+3],dbl=d[a+24],team=t)
names={(j['id']):0 for j in []}
mapn={};M=json.load(open('maps.json'));gr=json.load(open(R+'data/maps/map_groups.json'));ORD=[gr[g] for g in gr['group_order']]
W=[];o=0x71b8b4
while d[o]!=255:
    nm=ORD[d[o]][d[o+1]];e=dict(map=json.load(open(B+nm+'/map.json'))['id'],base_label=nm)
    for k,(f,n) in enumerate((('land_mons',12),('water_mons',5),('rock_smash_mons',5),('fishing_mons',10))):
        p=P(o+4+4*k)
        if p is None:continue
        q=P(p+4);e[f]=dict(encounter_rate=d[p],mons=[dict(min_level=d[q+4*j],max_level=d[q+4*j+1],species='SPECIES_'+SP[u16(q+4*j+2)]) for j in range(n)])
    W.append(e);o+=20
tr=[];a=S['sInGameTrades']
for i in range(9):b=a+60*i;tr.append([SP[u16(b+12)],SP[u16(b+56)]])
json.dump(dict(poks=poks,moves=moves,trainers=trn,wild=W,trades=tr,tms=tmv,tutors=tut),open('ng.json','w'))
if __name__=='__main__':
    print(poks['PSYDUCK'],poks['GOLDUCK']['bs']);print([ (i,t['cls'],t['name'],t['const'],[(m['sp'],m['lv']) for m in t['team']]) for i,t in trn.items() if re.search('LEADER|ELITE|CHAMP|RIVAL|BOSS',t['cls'],re.I)])
    print(len(W),W[0]['map'])
