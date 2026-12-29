import sys,os,json,re;sys.path.insert(0,os.path.expanduser('~/work/gaia'))
from rom import *
SP=lambda i:s(0x745850+11*i,11)
R1=dict(land=[20,20,10,10,10,10,5,5,4,4,1,1],water=[60,30,5,4,1],smash=[60,30,5,4,1],fish=[70,30,60,20,20,40,40,15,4,1])
# original wild tables, rebuilt from pret/pokefirered, for the ones Gaia edited in place
_R=H+'/src/r/pret_pokefirered';_SP={m[1]:int(m[2]) for m in re.finditer(r'#define (SPECIES_\w+)\s+(\d+)\b',open(_R+'/include/constants/species.h').read())}
_E=[e for e in json.load(open(_R+'/src/data/wild_encounters.json'))['wild_encounter_groups'][0]['encounters'] if 'LeafGreen' not in e['base_label']]
_F=[('land_mons',12),('water_mons',5),('rock_smash_mons',5),('fishing_mons',10)];_a=0x3C9CB8-sum(n*4+8 for e in _E for f,n in _F if f in e);A0=_a;IMG=bytearray()
for e in _E:
    for f,n in _F:
        if f in e:
            q=0x8000000+A0+len(IMG)
            for m in e[f]['mons']:IMG+=struct.pack('<BBH',m['min_level'],m['max_level'],_SP[m['species']])
            IMG+=struct.pack('<II',e[f]['encounter_rate'],q)
Y=bytearray(Y);Y[A0:A0+len(IMG)]=bytes(a^b for a,b in zip(IMG,X[A0:]));Y=bytes(Y)
import rom;rom.Y=Y
T=[]
o=0xa2e230
for k in range(94):
    b,m=Y[o],Y[o+1];e={'g':b,'m':m}
    for f,n,q in(('land',12,4),('water',5,8),('smash',5,12),('fish',10,16)):
        p=u32(o+q)
        if not p:continue
        p-=0x8000000;l=u32(p+4)-0x8000000
        if not 0<l<0x2000000:print('nolist',b,m,f,hex(p));continue
        e[f]=dict(rate=Y[p],mons=[(SP(u16(l+4*i+2)),Y[l+4*i],Y[l+4*i+1]) for i in range(n)])
    T.append(e);o+=20
json.dump(T,open(os.path.expanduser('~/work/gaia/wild.json'),'w'),ensure_ascii=False)
sh=json.load(open(os.path.expanduser('~/work/sheets/gpk_1106854944.json')))
# sheet blocks
B=[];cur=None
for x in sh:
    c=[y for y in x if y]
    if len(c)==1 and '%' not in c[0]:cur=dict(name=c[0].replace('\n',' '),rows=[]);B.append(cur)
    elif cur:cur['rows'].append(x)
json.dump(B,open(os.path.expanduser('~/work/gaia/sheet.json'),'w'),ensure_ascii=False)
if __name__=='__main__':
    for b in B:
        if any('Static' in str(r) or 'Trade' in str(r) or 'Gift' in str(r) or 'Fishing' in str(r[:9]) for r in b['rows'][:1]) and b['name'][:6] not in('Celant',):
            if re.search('Reach|Nestpine Town|Grotto|Temple|Sabulo Isl|Telmurk|Valoon Town|Marsh|Falls|Peak|Loamas|Aerous City|Deoxys|Strength|Edashore T',b['name']):print(b['name'],b['rows'][:5])
    bad=[(e['g'],e['m'],f) for e in T for f in('land','water','smash','fish') if f in e and any(not 1<=a<=z<=100 or '{' in n for n,a,z in e[f]['mons'])];print('bad',bad)
    k=Y.find(bytes([45,49,49,45,65,65,12,3]),F0);print('base stats',hex(k),Y[k:k+28].hex());
    for eff in (bytes([0,40,0,100,35]),):
        q=F0
        while (q:=Y.find(eff,q+1))>=0:
            if Y[q+12+1]==50:print('moves',hex(q),Y[q:q+24].hex())
