"""PKHeX Scarlet/Violet wild table -> JSON. python3 -I sv_dump.py <PKHeX repo> <out.json>"""
import sys,json,struct
B=sys.argv[1]+'/PKHeX.Core/Resources/';d=open(B+'legality/wild/Gen9/encounter_wild_paldea.pkl','rb').read();n=struct.unpack_from('<H',d,2)[0];off=struct.unpack_from('<%dI'%(n+1),d,4)
loc=[l.strip() for l in open(B+'text/locations/gen9/text_sv_00000_en.txt',encoding='utf-8-sig')];out=[]
for i in range(n):
    a=d[off[i]:off[i+1]];s=[list(struct.unpack_from('<HBBBBBB',a,o)) for o in range(4,len(a)-7,8)]
    out.append(dict(loc=a[0],name=loc[a[0]],cross=a[2],crossName=loc[a[2]] if a[2] else None,slots=s))
json.dump(dict(areas=out,locations=loc),open(sys.argv[2],'w'));print(n)
