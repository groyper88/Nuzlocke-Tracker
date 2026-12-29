"""PKHeX wild tables -> JSON. Usage: python3 -I pkhex_dump.py <PKHeX repo> <game> <out.json>. Data files only, nothing is run."""
import sys,json,struct,os
R,G,OUT=sys.argv[1:4]
B=R+'/PKHeX.Core/Resources/'
K6=['walk','walk','surf','old-rod','good-rod','super-rod','rock-smash','horde','friend-safari']
F={'x':('Gen6/encounter_x','gen6/text_xy'),'y':('Gen6/encounter_y','gen6/text_xy'),'or':('Gen6/encounter_or','gen6/text_xy'),'as':('Gen6/encounter_as','gen6/text_xy'),
 'sn':('Gen7/encounter_sn','gen7/text_sm'),'mn':('Gen7/encounter_mn','gen7/text_sm'),'us':('Gen7/encounter_us','gen7/text_sm'),'um':('Gen7/encounter_um','gen7/text_sm'),
 'bd':('Gen8/encounter_bd','gen8b/text_bdsp'),'sp':('Gen8/encounter_sp','gen8b/text_bdsp')}
f,t=F[G]
d=open(B+'legality/wild/'+f+'.pkl','rb').read();n=struct.unpack_from('<H',d,2)[0];off=struct.unpack_from('<%dI'%(n+1),d,4)
loc=open(B+'text/locations/'+t+'_00000_en.txt',encoding='utf-8-sig').read().split('\n')
out=[]
for i in range(n):
    a=d[off[i]:off[i+1]];L,T=struct.unpack_from('<HB',a);s=[]
    for o in range(4,len(a)-3,4):
        v=struct.unpack_from('<H',a,o)[0];s.append([v&0x3ff if G in('bd','sp') or 1 else v,v>>11,a[o+2],a[o+3]])
    out.append(dict(loc=L,name=loc[L].strip() if L<len(loc) else '?',type=T,kind=K6[T] if G in('x','y','or','as') else T,slots=s))
json.dump(dict(areas=out,locations=[l.strip() for l in loc]),open(OUT,'w'))
print(G,n,'areas')
