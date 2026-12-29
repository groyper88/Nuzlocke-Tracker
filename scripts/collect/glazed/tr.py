from n2 import *
import tiles
from van import V as VV,put,IN,SPV
t=open(R+'src/data/trainers.h').read();pt=open(R+'src/data/trainer_parties.h').read()
CLS=consts('include/constants/trainers.h','TRAINER_CLASS_');MV=consts('include/constants/moves.h','MOVE_');OPP=consts('include/constants/opponents.h','TRAINER_')
SPN=json.load(open('sp.json'));MN=json.load(open('moves.json'));IT=json.load(open('items.json'))
clsn={}
for m in re.finditer(r'\[TRAINER_CLASS_(\w+)\]\s*=\s*_\("([^"]*)"\)',open(R+'src/data/text/trainer_class_names.h').read()):
    a=S['gTrainerClassNames']+13*CLS['TRAINER_CLASS_'+m[1]]
    try:clsn[CLS['TRAINER_CLASS_'+m[1]]]=dc(bytes(p^q for p,q in zip(e2(m[2].replace('{PKMN}','PM'),13),X[a:a+13])))
    except KeyError:clsn[CLS['TRAINER_CLASS_'+m[1]]]=m[2]
PB={}
FMT={'NoItemDefaultMoves':0,'NoItemCustomMoves':1,'ItemDefaultMoves':2,'ItemCustomMoves':3}
def enc_mon(b,f):
    g=lambda k,d='0':(re.search(r'\.'+k+r'\s*=\s*([^,\n]+(?:,[^.]*)?)',b) or [0,d])[1]
    iv=int(re.search(r'\.iv = (\d+)',b)[1]);lv=int(re.search(r'\.lvl = (\d+)',b)[1]);sp=SPV[re.search(r'\.species = (\w+)',b)[1]]
    o=struct.pack('<HBxH',iv,lv,sp)
    if f&2:o+=struct.pack('<H',IN[re.search(r'\.heldItem = ITEM_(\w+)',b)[1]])
    if f&1:
        mv=[MV[x] for x in re.findall(r'MOVE_\w+',re.search(r'\.moves = \{?([^}\n]*)',b)[1])];o+=struct.pack('<4H',*(mv+[0]*4)[:4])
    if len(o)%4:o+=b'\0\0'
    return o
for m in re.finditer(r'TrainerMon(\w+) (sParty_\w+)\[\] = \{(.*?)\n\};',pt,re.S):
    f=FMT[m[1]];mons=re.findall(r'\{\s*(\.iv.*?)\n\s*\}',m[3],re.S);b=b''.join(enc_mon(x,f) for x in mons);PB[m[2]]=(b,len(mons),f)
    if m[2] in S:put(S[m[2]],b)
TR={}
known=dict()
def rb(o,n):
    if o>=0xE3CF64:return D[o:o+n]
    return bytes(VV[o+i]^X[o+i] for i in range(n))
for m in re.finditer(r'\[(TRAINER_\w+)\] =\s*\{(.*?)\n    \},',t,re.S):
    i=OPP.get(m[1]);b=m[2]
    if i is None:continue
    a=S['gTrainers']+40*i;x=X[a:a+40];c=CLS[re.search(r'trainerClass = (\w+)',b)[1]];nm_=re.search(r'trainerName = _\("([^"]*)"\)',b)[1];p=re.search(r'(NO_ITEM|ITEM)_(DEFAULT|CUSTOM)_MOVES\((sParty_\w+)\)',b)
    if p:n=PB[p[3]][1];f=(p[1]=='ITEM')*2|(p[2]=='CUSTOM');ptr_=S[p[3]]+0x8000000
    else:n=f=ptr_=0
    F=f^x[0];C_=c^x[1];N_=dc(bytes(p^q for p,q in zip(e2(nm_,12),x[4:16])));db='doubleBattle = TRUE' in b
    n^=x[32];pp=(ptr_^struct.unpack('<I',x[36:40])[0])-0x8000000;T=[]
    if 0<n<=6 and 0<pp<len(D):
        sz=[8,16,8,16][F&3]
        for k in range(n):
            q=rb(pp+sz*k,sz);iv,lv,s=struct.unpack('<HBxH',q[:6]);it=struct.unpack('<H',q[6:8])[0] if F&2 else 0
            mv=struct.unpack('<4H',q[8:16] if F&3==3 else q[6:14]) if F&1 else ()
            T.append([SPN.get(str(s),s),lv,IT.get(str(it)) if it else None,[MN.get(str(v),v) for v in mv if v]])
    TR[i]=dict(name=N_,cls=clsn.get(C_,C_),dbl=db^bool(x[24]),team=T)
json.dump(TR,open('trainers.json','w'))
print(len(TR));L=[(i,v['cls'],v['name'],[(a[0],a[1]) for a in v['team']]) for i,v in TR.items() if re.search('LEADER|ELITE|CHAMP|RIVAL|BOSS|ADMIN',str(v['cls']))]
print(len(L));print('\n'.join(str(x) for x in L[:90]))
from van import K
if len(sys.argv)>1:
    for q in(0x33cc70,0x33ab90,0x33dce8,0x343ea8):
        z=max((v,k) for k,v in S.items() if v<=q and k.startswith('sParty'));print(hex(q),z[1],hex(z[0]),len(PB[z[1]][0]),bytes(K[q:q+40]).count(1),X[q:q+32].hex(),bytes(VV[q:q+32]).hex())
