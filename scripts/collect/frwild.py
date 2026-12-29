"""Rebuilds Fire Red Omega's wild tables: original tables from pret/pokefirered laid out as in the ROM, with the author's IPS bytes on top. usage: frwild.py patch repo out"""
import json,struct,sys,re
d=open(sys.argv[1],'rb').read();R=sys.argv[2];ov={};p=5
while d[p:p+3]!=b'EOF':
    o=int.from_bytes(d[p:p+3],'big');s=int.from_bytes(d[p+3:p+5],'big');p+=5
    if s:b=d[p:p+s];p+=s
    else:c=int.from_bytes(d[p:p+2],'big');b=d[p+2:p+3]*c;p+=3
    for i,x in enumerate(b):ov[o+i]=x
SP={m[1]:int(m[2]) for m in re.finditer(r'#define (SPECIES_\w+)\s+(\d+)\b',open(R+'/include/constants/species.h').read())}
ID={v:k for k,v in reversed(list(SP.items()))}
j=json.load(open(R+'/src/data/wild_encounters.json'));G=j['wild_encounter_groups'][0]
E=[e for e in G['encounters'] if 'LeafGreen' not in e['base_label']]
F=[('land_mons',12),('water_mons',5),('rock_smash_mons',5),('fishing_mons',10)]
tot=sum(n*4+8 for e in E for f,n in F if f in e);HDR=0x3C9CB8;a=HDR-tot
print('start',hex(a),'maps',len(E))
img={};pos={}
for e in E:
    for f,n in F:
        if f in e:
            pos[(e['map'],f)]=a
            for i,m in enumerate(e[f]['mons']):
                for k,x in enumerate(struct.pack('<BBH',m['min_level'],m['max_level'],SP[m['species']])):img[a+i*4+k]=x
            for k,x in enumerate(struct.pack('<II',e[f]['encounter_rate'],0x08000000+a)):img[a+n*4+k]=x
            a+=n*4+8
g=lambda o,n:bytes(ov.get(o+i,img.get(o+i,0)) for i in range(n))
bad=0;out=[]
for i,e in enumerate(E):
    r={'map':e['map']}
    for f,n in F:
        if f not in e:continue
        a=pos[(e['map'],f)];M=[]
        for k in range(n):
            lo,hi,s=struct.unpack('<BBH',g(a+k*4,4))
            if s not in ID or not 1<=lo<=hi<=100:bad+=1
            M.append(dict(min_level=lo,max_level=hi,species=ID.get(s,str(s))))
        r[f]=dict(encounter_rate=struct.unpack('<I',g(a+n*4,4))[0],mons=M)
    out.append(r)
print('bad',bad,'changed bytes in tables',sum(1 for o in ov if HDR-tot<=o<HDR),'header changes',sorted({(o-HDR)//20 for o in ov if HDR<=o<HDR+20*200})[:60])
# headers rewritten by the patch
for h in sorted({(o-HDR)//20 for o in ov if HDR<=o<HDR+20*180}):
    b=g(HDR+h*20,20);have=[HDR+h*20+i in ov for i in range(20)];print(h,E[h]['map'] if h<len(E) else None,b.hex(),''.join('x' if z else '.' for z in have))
json.dump(dict(fields=G['fields'],maps=out),open(sys.argv[3],'w'))
# the author's editor moved the header table and the tables it enlarged: find them in the patched bytes
keys=sorted(ov);runs=[];st=None
for o in keys:
    if st is None or o!=pr+1:
        if st is not None:runs.append((st,pr+1))
        st=o
    pr=o
runs.append((st,pr+1))
def ptr(v):return v==0 or 0x08000000<=v<0x0A000000
best=None
for s,e in runs:
    for off in range(s,min(e,s+400)):
        n=0;q=off
        while True:
            b=g(q,20)
            if b[2:4]!=b'\0\0' and b[:2]!=b'\xff\xff' or b[0]>45 and b[0]!=255:break
            P=struct.unpack('<4I',b[4:])
            if not all(map(ptr,P)) or not any(P):break
            n+=1;q+=20
        if n>20 and (not best or n>best[1]):best=(off,n)
print('table',best and hex(best[0]),best and best[1])
