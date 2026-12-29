from dex import *
t=open(R+'src/data/pokemon/evolution.h').read();O={}
A={m[1]:m[2] for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*\{(\{.*?\})\}',t,re.S)}
MVV=MV
for i,s in SP.items():
    b=bytearray(40)
    for k,m in enumerate(re.finditer(r'\{(EVO_\w+),\s*(\w+),\s*SPECIES_(\w+)\}',A.get(s['van'],''))):
        p=m[2];p=int(p) if p.isdigit() else IN[p[5:]] if p.startswith('ITEM_') else 0
        b[8*k:8*k+6]=struct.pack('<HHH',EV[m[1]],p,SPV['SPECIES_'+m[3]])
    a=S['gEvolutionTable']+40*i;y=bytes(p^q for p,q in zip(b,X[a:a+40]));L=[]
    for k in range(5):
        me,p,to=struct.unpack('<HHH',y[8*k:8*k+6])
        if me:L.append((me,p,to))
    O[i]=L
inv={v:k[4:] for k,v in EV.items()}
json.dump({i:[(inv.get(a,a),(IT.get(str(p),p) if 'ITEM' in inv.get(a,'') else p),t) for a,p,t in l] for i,l in O.items()},open('evo.json','w'))
if __name__=='__main__':
    for i,l in json.load(open('evo.json')).items():
        if l:print(SPN.get(int(i)),'|',' ; '.join(f"{a} {p} {SPN.get(t,t)}" for a,p,t in l),end=' // ')
