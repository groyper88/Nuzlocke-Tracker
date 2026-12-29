# writes the Emerald source tree with Kaizo's maps, objects, items and scripts put in
import sys;sys.path.insert(0,'/root/work/ek')
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from ek3 import *
W='/root/src/ek/tree/'
LJ=json.load(open(R+'data/layouts/layouts.json'));nl=0
for l in LJ['layouts']:
    if not l or 'name' not in l:continue
    a=S.get(l['name']);bd=S.get(l['name'].replace('_Layout','')+'_Layout_Blockdata')
    if a is None or bd is None:print('no sym',l['name']);continue
    vb=open(R+l['blockdata_filepath'],'rb').read()
    v=l['width'].to_bytes(4,'little')+l['height'].to_bytes(4,'little')+bytes(4)+(bd+0x8000000).to_bytes(4,'little')
    q=rd(a,v,16);wi,he,p=w(q[:4]),w(q[4:8]),w(q[12:16])-0x8000000
    if wi>300 or he>300:print('bad',l['name'],wi,he);continue
    new=rd(p,vb if p==bd else b'',wi*he*2)
    if new!=vb[:wi*he*2] or (wi,he)!=(l['width'],l['height']):
        nl+=1;l['width'],l['height']=wi,he;open(W+l['blockdata_filepath'],'wb').write(new)
json.dump(LJ,open(W+'data/layouts/layouts.json','w'));print('layouts changed',nl)
gr=json.load(open(R+'data/maps/map_groups.json'));order=[[json.load(open(R+f'data/maps/{m}/map.json'))['id'] for m in gr[g]] for g in gr['group_order']]
where={m:(g,i) for g,l in enumerate(order) for i,m in enumerate(l)}
inc=['@ Kaizo'];seen={}
ds={v:k for k,v in G.items()};nw=nm=0
for p in sorted(glob.glob(R+'data/maps/*/map.json')):
    j=json.load(open(p));n=j['name'];ev=n+'_MapEvents'
    if ev not in S or j.get('shared_events_map'):continue
    O=j.get('object_events')or[];H=j.get('bg_events')or[];X=j.get('warp_events')or[]
    ptr=lambda k:(S[n+k]+0x8000000).to_bytes(4,'little') if n+k in S else bytes(4)
    van=bytes([len(O),len(X),len(j.get('coord_events')or[]),len(H)])+ptr('_ObjectEvents')+ptr('_MapWarps')+ptr('_MapCoordEvents')+ptr('_MapBGEvents')
    e=rd(S[ev],van,20)
    if n+' overwritten' in lost:continue
    if not any(S[ev]+i in B for i in range(20)) and not any((S.get(n+k,-9**9)+i) in B for k,l in(('_ObjectEvents',24*len(O)),('_MapWarps',8*len(X)),('_MapBGEvents',12*len(H))) for i in range(l)):continue
    nm+=1;op=w(e[4:8])-0x8000000;bp=w(e[16:20])-0x8000000;wp=w(e[8:12])-0x8000000;no=[]
    for i in range(e[0]):
        o=dict(O[i]) if i<len(O) else dict(movement_range_x=0,movement_range_y=0,elevation=3,flag='0',trainer_type='0');same=op==S.get(n+'_ObjectEvents');v=bytearray(24)
        if same and i<len(O):
            v[1]=G.get(o['graphics_id'],0)&255;v[4:6]=(o['x']&0xffff).to_bytes(2,'little');v[6:8]=(o['y']&0xffff).to_bytes(2,'little')
            sc=o.get('script');v[16:20]=(S[sc]+0x8000000).to_bytes(4,'little') if sc in S else bytes(4)
        q=rd(op+24*i,v,24);o['x'],o['y']=w(q[4:6]),w(q[6:8])
        if i>=len(O) or q[1]!=G.get(O[i]['graphics_id'],0)&255:o['graphics_id']=ds.get(q[1],str(q[1]))
        s=w(q[16:20])-0x8000000
        if s>0:
            it=item_at(s) if s not in inv else None
            if it:o['script']=f'EK_EventScript_{s:x}';seen[s]=it
            elif s in inv:o['script']=inv[s] if inv[s]!=o.get('script') and (o.get('script') not in S or S[o['script']]!=s) else o['script']
            else:o['script']='0x0'
        no.append(o)
    j['object_events']=no;nh=[]
    for i in range(e[3]):
        o=dict(H[i]) if i<len(H) else {};same=bp==S.get(n+'_MapBGEvents');v=bytearray(12)
        if same and o:
            v[0:2]=o['x'].to_bytes(2,'little');v[2:4]=o['y'].to_bytes(2,'little')
            if o['type']=='hidden_item':v[5]=7;v[8:10]=N[o['item'][5:]].to_bytes(2,'little')
        q=rd(bp+12*i,v,12);o['x'],o['y']=w(q[:2]),w(q[2:4])
        if q[5]==7:o.update(type='hidden_item',item='ITEM_'+I.get(w(q[8:10]),'NONE'),flag=o.get('flag','0'),elevation=q[4])
        elif not o.get('type') or o['type']=='hidden_item':o.update(type='sign',script='0x0')
        nh.append(o)
    j['bg_events']=nh
    for i,x in enumerate(X):
        if wp!=S.get(n+'_MapWarps'):
            if i==0:print('warps moved',n)
        v=(x['x']&0xffff).to_bytes(2,'little')+(x['y']&0xffff).to_bytes(2,'little');q=rd(wp+8*i,v if wp==S.get(n+'_MapWarps') else b'',4)
        if q!=v:nw+=1;x['x'],x['y']=w(q[:2]),w(q[2:4])
        a=wp+8*i
        if any(a+k in B for k in(5,6,7)) and x['dest_map'] in where:
            gi,mi=where[x['dest_map']];d=rd(a,bytes([0,0,0,0,0,int(x['dest_warp_id']) if str(x['dest_warp_id']).isdigit() else 0,mi,gi]) ,8)
            if d[7]<len(order) and d[6]<len(order[d[7]]):x['dest_map'],x['dest_warp_id']=order[d[7]][d[6]],str(d[5])
        if 0:print('warp dest',n,i,[B.get(a+k) for k in range(8)],order[B[a+7]][B[a+6]] if a+7 in B and a+6 in B and B[a+7]<len(order) and B[a+6]<len(order[B[a+7]]) else '',x['dest_map'])
    json.dump(j,open(W+f'data/maps/{n}/map.json','w'))
print('maps',nm,'warps',nw,'new scripts',seen)
for s,it in seen.items():inc+=[f'EK_EventScript_{s:x}::',f'\tfinditem ITEM_{it}']
open(W+'data/scripts/ek.inc','w').write('\n'.join(inc)+'\n')
# item balls and gifts
f=W+'data/scripts/item_ball_scripts.inc';t=open(R+'data/scripts/item_ball_scripts.inc').read()
t=re.sub(r'(\w+)(::\s*finditem ITEM_)(\w+)',lambda m:m[1]+m[2]+(m[3] if I[N[m[3]]]==ball[S[m[1]]] else ball[S[m[1]]]),t);open(f,'w').write(t)
def sub(path,label,old,new):
    t=open(R+path).read() if not sub.done.get(path) else sub.done[path];i=t.index(label+'::');k=t.index(old,i);t=t[:k]+new+t[k+len(old):];sub.done[path]=t
sub.done={}
D='data/maps/Route110_TrickHouseEnd/scripts.inc'
for i,(o,q) in enumerate([('RARE_CANDY',169),('TIMER_BALL',172),('HARD_STONE',173),('SMOKE_BALL',168),('TM_TAUNT',171),('MAGNET',170),('PP_MAX',174)],1):sub(D,f'Route110_TrickHouseEnd_EventScript_CompletedPuzzle{i}','ITEM_'+o,'ITEM_'+I[q])
for m,lab,o,q in[('RustboroCity_PokemonSchool','RustboroCity_PokemonSchool_EventScript_Teacher','QUICK_CLAW','SALAC_BERRY'),('MossdeepCity','MossdeepCity_EventScript_KingsRockBoy','KINGS_ROCK','EVERSTONE'),('ShoalCave_LowTideLowerRoom','ShoalCave_LowTideLowerRoom_EventScript_BlackBelt','FOCUS_BAND','TM_FOCUS_PUNCH'),
  ('MossdeepCity_Gym','MossdeepCity_Gym_EventScript_GiveCalmMind2','TM_CALM_MIND','TM_PSYCHIC'),('MossdeepCity_Gym','MossdeepCity_Gym_EventScript_GiveCalmMind','TM_CALM_MIND','TM_PSYCHIC'),
  ('MauvilleCity_GameCorner','MauvilleCity_GameCorner_EventScript_BuyTMDoubleTeam','additem ITEM_TM_DOUBLE_TEAM','additem ITEM_TM_BRICK_BREAK'),('MauvilleCity_GameCorner','MauvilleCity_GameCorner_EventScript_BuyTMThunderbolt','additem ITEM_TM_THUNDERBOLT','additem ITEM_TM_SHADOW_BALL')]:
    sub(f'data/maps/{m}/scripts.inc',lab,o if 'ITEM_' in o else 'giveitem ITEM_'+o,q if 'ITEM_' in q else 'giveitem ITEM_'+q)
for m,lab,o,q in[('SkyPillar_Top','SkyPillar_Top_EventScript_Rayquaza','RAYQUAZA, 70','RAYQUAZA, 100'),('TerraCave_End','TerraCave_End_EventScript_Groudon','GROUDON, 70','GROUDON, 100'),('MarineCave_End','MarineCave_End_EventScript_Kyogre','KYOGRE, 70','KYOGRE, 100'),('MossdeepCity_StevensHouse','MossdeepCity_StevensHouse_EventScript_GiveBeldum','givemon SPECIES_BELDUM','givemon SPECIES_JIRACHI'),('Route120','Route120_EventScript_StevenBattleKecleon','KECLEON, 30','KECLEON, 50')]:sub(f'data/maps/{m}/scripts.inc',lab,o,q)
sub('data/scripts/kecleon.inc','EventScript_BattleKecleon','KECLEON, 30','KECLEON, 50')
AL={}
for k,v in N.items():
    if re.match('(TM|HM)_',k):AL[v]=k
SP={}
for m in re.finditer(r'#define SPECIES_(\w+)\s+(\d+)',open(R+'include/constants/species.h').read()):SP[int(m[2])]=m[1]
for p in sorted(glob.glob(R+'data/maps/*/scripts.inc')+glob.glob(R+'data/scripts/*.inc')):
    rel=p[len(R):];t=open(p).read()
    for m in re.finditer(r'^(\w+_Pokemart\w*):+\n((?:\s*\.2byte ITEM_\w+\n)+)',t,re.M):
        if m[1] not in S:continue
        L=[N[x] for x in re.findall(r'ITEM_(\w+)',m[2])];a=S[m[1]];v=b''.join(x.to_bytes(2,'little') for x in L)
        if not any(a+i in B for i in range(len(v))):continue
        q=rd(a,v,60);o=[]
        for i in range(30):
            x=w(q[2*i:2*i+2])
            if not x:break
            o.append(AL.get(x,I.get(x)))
        print('mart',m[1],[AL.get(x,I.get(x)) for x in L if x not in[N[y] for y in o]],'->',[y for y in o if N[y] not in L])
        c=sub.done.get(rel,t);sub.done[rel]=c.replace(m[0],m[1]+'::\n'+''.join(f'\t.2byte ITEM_{y}\n' for y in o),1)
for m,lab in[('AquaHideout_B1F','Electrode1'),('AquaHideout_B1F','Electrode2'),('NewMauville_Inside','Voltorb1'),('NewMauville_Inside','Voltorb2'),('NewMauville_Inside','Voltorb3')]:
    n=f'{m}_EventScript_{lab}';a=S[n];old=re.sub(r'\d','',lab).upper();print(n,SP[B[a+3]],B[a+5]);rel=f'data/maps/{m}/scripts.inc';t=sub.done.get(rel) or open(R+rel).read();i=t.index(n+'::');k=re.compile(r'setwildbattle SPECIES_\w+, \d+').search(t,i);sub.done[rel]=t[:k.start()]+f'setwildbattle SPECIES_{SP[B[a+3]]}, {B[a+5]}'+t[k.end():]
for p,t in sub.done.items():open(W+p,'w').write(t)
