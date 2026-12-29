import struct,sys,re,json
src=open('/root/work/frwild.py').read().split('# the author')[0].split('# headers rewritten')[0]
sys.argv=['',sys.argv[1],sys.argv[2],'/dev/null'];exec(src)
K=sorted(ov);import bisect
blob={};b=bytearray();s=K[0];pr=K[0]-1;segs=[]
for o in K:
    if o!=pr+1:segs.append((s,bytes(b)));b=bytearray();s=o
    b.append(ov[o]);pr=o
segs.append((s,bytes(b)))
for s,b in segs:
    for m in re.finditer(re.escape(struct.pack('<I',0x083C73D0)),b):print('ptr',hex(s+m.start()),len(b))
    n=len(re.findall(rb'.[\x73-\x9c]\x3c\x08',b,re.S))
    if n>5:print('seg',hex(s),len(b),n)
print('freespace segs',[(hex(s),len(b)) for s,b in segs if s>0x700000][:40])
mg=json.load(open(R+'/data/maps/map_groups.json'));nm={}
for gi,gn in enumerate(mg['group_order']):
    for i,x in enumerate(mg[gn]):nm[(gi,i)]=x
def tab(p,n):
    if not p:return None
    a=p-0x08000000;rate,mp=struct.unpack('<II',g(a,8));mp-=0x08000000
    M=[]
    for k in range(n):
        lo,hi,s=struct.unpack('<BBH',g(mp+k*4,4))
        if s not in ID or not 1<=lo<=100 or not 1<=hi<=100:return'BAD %x'%mp
        M.append(dict(min_level=min(lo,hi),max_level=max(lo,hi),species=ID[s]))
    return dict(encounter_rate=rate,mons=M)
q=0x72CE50;out=[];bad=[]
while True:
    b=g(q,20);q+=20
    if b[0]==255:break
    k=(b[0],b[1]);r={'map':nm.get(k,'%d.%d'%k)}
    for (f,n),p in zip(F,struct.unpack('<4I',b[4:])):
        t=tab(p,n)
        if isinstance(t,str):bad.append((r['map'],f,t))
        elif t:r[f]=t
    out.append(r)
print(len(out),'maps',bad);print([r['map'] for r in out if '.' in r['map']],[r['map'] for r in out][:140])
json.dump(dict(fields=G['fields'],maps=out),open('/root/work/fro_wild.json','w'))
for r in out:
    if r['map'] in('CeruleanCity','ViridianCity','Route1'):print(r['map'],[(x['species'][8:],x['min_level']) for x in r.get('land_mons',{'mons':[]})['mons']])
