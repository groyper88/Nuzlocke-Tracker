import tiles
from n2 import *
from van import V as VV,K,put,IN,SPV
def cs(f,p):return consts(f,p)
TY=cs('include/constants/pokemon.h','TYPE_');AB=cs('include/constants/abilities.h','ABILITY_');MV=cs('include/constants/moves.h','MOVE_');EF=cs('include/constants/battle_move_effects.h','EFFECT_');EV=cs('include/constants/pokemon.h','EVO_')
SPN={int(k):v for k,v in json.load(open('sp.json')).items()};MN={int(k):v for k,v in json.load(open('moves.json')).items()};IT=json.load(open('items.json'))
def names(sym,f,pre,sz,V):
    o={}
    for m in re.finditer(r'\[('+pre+r'\w+)\]\s*=\s*_\("([^"]*)"\)',open(R+f).read()):
        i=V[m[1]];a=S[sym]+sz*i
        try:o[i]=dc(bytes(p^q for p,q in zip(e2(m[2],sz),X[a:a+sz])))
        except KeyError:o[i]=m[2]
    return o
import glob as G2
AT=open(R+'src/data/text/abilities.h').read()
if 1:
    ab=names('gAbilityNames','src/data/text/abilities.h','ABILITY_',13,AB)
    f=[x for x in glob.glob(R+'src/**/*.[ch]',recursive=True) if 'gTypeNames[' in open(x).read() and 'TYPE_NORMAL] = _(' in open(x).read()]
    ty=names('gTypeNames',f[0][len(R):],'TYPE_',7,TY) if f else {}
print(ty);van_ab={v:k[8:] for k,v in AB.items()};print([(i,van_ab[i],n) for i,n in ab.items() if n.replace(' ','')!=van_ab[i].replace('_','')])
# base stats
st=open(R+'src/data/pokemon/species_info.h').read();old=re.search(r'#define OLD_UNOWN_SPECIES_INFO(.*?)\n\n',st,re.S)[1].replace('\\','')
blk={m[1]:m[2] for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*\{(.*?)\n    \}',st,re.S)}
for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*OLD_UNOWN',st):blk[m[1]]=old
def base(b):
    g=lambda k:int(re.search(r'\.'+k+r'\s*=\s*(\d+)',b)[1])
    l=lambda k,p,T:[T[x] for x in re.findall(p+r'\w+',re.search(r'\.'+k+r'\s*=\s*\{([^}]*)\}',b)[1])]
    it=lambda k:IN[re.search(r'\.'+k+r'\s*=\s*ITEM_(\w+)',b)[1]]
    return bytes([g(k) for k in('baseHP','baseAttack','baseDefense','baseSpeed','baseSpAttack','baseSpDefense')]+l('types','TYPE_',TY)),struct.pack('<HH',it('itemCommon'),it('itemRare')),bytes(l('abilities','ABILITY_',AB))
SP={}
n_=blk.pop("NONE","");m_=re.search(r"\[SPECIES_BULBASAUR\]\s*=\s*\{(.*)",n_,re.S)
if m_:blk["BULBASAUR"]=m_[1]
for k,b in blk.items():
    i=SPV['SPECIES_'+k];a=S['gSpeciesInfo']+28*i;b0,b1,b2=base(b);x=X[a:a+28];z=lambda p,q:bytes(m^n for m,n in zip(p,q))
    if len(b2)<2:b2=b2+bytes(2-len(b2))
    n0=z(b0,x[:8]);SP[i]=dict(name=SPN.get(i,k),van=k,stats=list(n0[:6]),types=list(n0[6:8]),items=struct.unpack('<HH',z(b1,x[12:16])),ab=list(z(b2,x[22:24])))
# moves
bm=open(R+'src/data/battle_moves.h').read();MO={}
for m in re.finditer(r'\[(MOVE_\w+)\]\s*=\s*\{(.*?)\n    \}',bm,re.S):
    i=MV[m[1]];g=lambda k:re.search(r'\.'+k+r'\s*=\s*(\w+)',m[2])[1];b=bytes([EF[g('effect')],int(g('power')),TY[g('type')],int(g('accuracy')),int(g('pp')),int(g('secondaryEffectChance'))])
    x=X[S['gBattleMoves']+12*i:][:12];y=bytes(p^q for p,q in zip(b,x));MO[i]=dict(name=MN.get(i,m[1]),van=m[1][5:],vb=list(b),b=list(y),x=x[6:].hex())
# learnsets
lt=open(R+'src/data/pokemon/level_up_learnsets.h').read()
for m in re.finditer(r'(s\w+LevelUpLearnset)\[\] = \{(.*?)\}',lt,re.S):
    b=b''.join(struct.pack('<H',int(q[1])<<9|MV[q[2]]) for q in re.finditer(r'LEVEL_UP_MOVE\(\s*(\d+),\s*(\w+)\)',m[2]))+b'\xff\xff';put(S[m[1]],b)
pt=open(R+'src/data/pokemon/level_up_learnset_pointers.h').read()
def rb(o,n):return D[o:o+n] if o>=VEND else bytes(VV[o+i]^X[o+i] for i in range(n))
from gz import VEND
for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*(\w+)',pt):
    i=SPV['SPECIES_'+m[1]];a=S['gLevelUpLearnsets']+4*i;p=(S[m[2]]+0x8000000)^struct.unpack('<I',X[a:a+4])[0];p-=0x8000000;L=[]
    for k in range(60):
        v=struct.unpack('<H',rb(p+2*k,2))[0]
        if v==0xffff:break
        L.append([v>>9,v&511])
    if i in SP:SP[i]['learn']=L;SP[i]['lp']=hex(p)
json.dump(dict(species=SP,moves=MO,abilities=ab,types=ty),open('dex.json','w'))
if __name__=='__main__':
    for i in(1,6,25,35,39,277,252,257,269,274,282,303,411,410,133):
        if i in SP:s=SP[i];print(i,s['name'],s['stats'],[ty.get(t,t) for t in s['types']],[ab.get(x,x) for x in s['ab']],[(l,MN.get(m,m)) for l,m in s.get('learn',[])][:7])
    print('odd',[(i,s['name'],s['types'],s['stats']) for i,s in SP.items() if max(s['types'])>17 or min(s['stats'])<1 or s['ab'][0]>77][:20])
    print('oddl',[(i,s['name'],s.get('lp')) for i,s in SP.items() if not s.get('learn') or any(l>100 or m>354 for l,m in s['learn'])][:20])
    ch=[(m['name'],m['van'],m['vb'],m['b']) for m in MO.values() if m['vb']!=m['b'] or m['name'].replace(' ','').replace('-','')!=m['van'].replace('_','')];print(len(ch));[print(c) for c in ch]
