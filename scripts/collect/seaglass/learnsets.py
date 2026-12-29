import json,struct,glob
d=open(glob.glob('/mnt/project-files/uploads/hearth/b0148200*')[0],'rb').read()
D=json.load(open('/mnt/project-files/item-dump/emerald-seaglass.json'));SP={int(k):v for k,v in D['species'].items()};MV={int(k):v for k,v in D['moves'].items()}
u16=lambda o:struct.unpack_from('<H',d,o)[0];u32=lambda o:struct.unpack_from('<I',d,o)[0]
B=D['speciesTable'][0];Z=208;off=[]
def rd(q):
    r=[]
    while q+4<len(d) and u16(q)!=0xffff and len(r)<60:
        r.append((u16(q),u16(q+2)));q+=4
    return r
for o in range(-60,Z,4):
    p=u32(B+(o//4*4)-B%4)-0x8000000
    if 0<=p<len(d):
        r=rd(p)
        if r and len(r)>5 and all(0<a<935 and b<=100 for a,b in r):off.append(((B+(o//4*4)-B%4)-B,[(MV.get(a),b) for a,b in r][:6]))
print(off)
o=off[0][0] if off else 0
L={}
for i,n in SP.items():
    p=u32(B+Z*(i-1)+o)-0x8000000
    if 0<=p<len(d):
        r=rd(p)
        if r and all(a in MV and b<=100 for a,b in r):L[i]=[[b,MV[a]] for a,b in r]
print(len(L),len(SP),[SP[i] for i in SP if i not in L][:20])
json.dump(dict(species=SP,learn=L,trainers=D['trainers'],items=D['items'],moves=MV),open('/root/work/sg/ls.json','w'))
T=D['trainers']
print({k:(t['name'],[(SP.get(m['species']),m['level']) for m in t['party']]) for k,t in T.items() if t['name'] in('STEVEN','WALLY')})
print([(k,t['name'],[(SP.get(m['species']),m['level']) for m in t['party']]) for k,t in T.items() if t['name'] in('BRENDAN','MAY','Brendan','May')][:40])
