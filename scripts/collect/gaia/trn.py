import re,json;from tab import *
R=H+'/src/r/pret_pokefirered/'
src=open(R+'src/data/trainers.h').read()
num={m[1]:int(m[2]) for m in re.finditer(r'#define (TRAINER_\w+)\s+(\d+)',open(R+'include/constants/opponents.h').read())}
IT={m[1]:int(m[2]) for m in re.finditer(r'#define (ITEM_\w+)\s+(\d+)',open(R+'include/constants/items.h').read())}
base=0x23EAC8;out=[]
FL={'NO_ITEM_DEFAULT_MOVES':0,'NO_ITEM_CUSTOM_MOVES':1,'ITEM_DEFAULT_MOVES':2,'ITEM_CUSTOM_MOVES':3}
MVN=lambda i:s(0x905c00+13*i,13);SP=lambda i:s(0x745850+11*i,11)
blk=re.findall(r'\[(TRAINER_\w+)\]\s*=\s*\{(.*?)\n    \}',src,re.S)
print(len(blk),blk[1][1][:500])
TR={}
for n,b in blk:
    i=num.get(n)
    if i is None:continue
    a=base+40*i
    pm=re.search(r'\.party\s*=\s*(\w+)\((\w+)\)',b);nm=re.search(r'trainerName\s*=\s*_\("([^"]*)"\)',b)[1]
    if not pm:pf=0;pp=0;ps=0
    else:
        pf=FL[pm[1]];pp=SYM.get(pm[2],0);ps=None
    bn=bytearray(12)
    try:e=enc(nm)+b'\xff'
    except (StopIteration,RuntimeError):continue
    bn[:len(e)]=e
    name=''.join(C.get(x,'?') if x!=255 else '\0' for x in bytes(p^q for p,q in zip(bn,X[a+4:a+16]))).split('\0')[0]
    flag=pf^X[a];ptr=pp^struct.unpack_from('<I',X,a+36)[0]
    TR[i]=(name,flag,hex(ptr),X[a+32],n,pm and pm[2])
print(len(TR));print([ (i,)+TR[i][:4] for i in sorted(TR) if TR[i][0].lower() in('fernando','aria','nina','vernon','sid','will','marina','richter','herschel','nicola','morgana','kara','lief','knight','belle','akuto','eunice','enoch','ezekiel')][:80]);print([(i,)+TR[i][:4] for i in sorted(TR)][100:112])
