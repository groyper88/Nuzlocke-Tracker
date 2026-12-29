"""Isle of Armor and Crown Tundra wild tables from PKHeX -> JSON. Usage: python3 -I swsh_dlc.py <PKHeX repo> <sw|sh> <out.json>"""
import sys,json,struct,re
R,G,OUT=sys.argv[1:4];B=R+'/PKHeX.Core/'
loc=[l.strip() for l in open(B+'Resources/text/locations/gen8/text_swsh_00000_en.txt',encoding='utf-8-sig')]
T=['symbol','hidden','fishing','surfing','grass-fly','sky','inaccessible']
res=[]
for kind in('symbol','hidden'):
    d=open(B+f'Resources/legality/wild/Gen8/encounter_{G}_{kind}.pkl','rb').read();n=struct.unpack_from('<H',d,2)[0];off=struct.unpack_from('<%dI'%(n+1),d,4)
    for i in range(n):
        a=d[off[i]:off[i+1]];L,cnt=a[0],a[1];o=2;c=0
        while c<cnt:
            w,lo,hi,k,t=struct.unpack_from('<HBBBB',a,o);o+=6
            for _ in range(k):
                v=struct.unpack_from('<H',a,o)[0];o+=2;c+=1
                res.append([loc[L],L,kind,t,v&0x3ff,v>>11,lo,hi,w])
src=open(B+'Legality/Encounters/Data/Gen8/Encounters8.cs').read();st=[]
for m in re.finditer(r'^\s*new\(([A-Z]*) ?\) *\{(.*?)\},? *//',src,re.M):
    q=dict(re.findall(r'(\w+) = (\d+)',m[2]))
    if 'Species' in q and 'Location' in q:st.append([loc[int(q['Location'])],int(q['Location']),int(q['Species']),int(q.get('Form',0)),int(q.get('Level',0)),m[1],'Never' in m[2],'FixedBall' in m[2],'CanGigantamax' in m[2]])
json.dump(dict(slots=res,statics=st),open(OUT,'w'))
from collections import Counter
print(len(res),len(st),Counter(r[3] for r in res if r[1]>=164),sorted({(r[1],r[0]) for r in res if r[1]>=164})[:60])
