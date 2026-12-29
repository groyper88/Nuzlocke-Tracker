# Reads the maps, objects, warps, hidden items and scripts out of an Emerald-based game file and writes them
# in the layout of pret/pokeemerald, so solver.py can walk them. usage: tree.py <empty out dir>
import sys,json,os,re,shutil;sys.path.insert(0,'/root/work/ngr')
from rd import *
import importlib.util
L=eval(re.search(r'^L=(\{.*\})$',open('/root/work/mario/scr.py').read(),re.M)[1])
W=sys.argv[1].rstrip('/')+'/';R='/root/src/r/pret_pokefirered/'
M=json.load(open('/root/work/ngr/maps.json'))
for p in('data/maps','data/layouts','data/scripts','src/data/tilesets','include/constants','data/ts'):os.makedirs(W+p,exist_ok=True)
gr=json.load(open(R+'data/maps/map_groups.json'));ORD=[gr[g] for g in gr['group_order']]
names={}
for g,n,h in M:names[(g,n)]=ORD[g][n] if g<len(ORD) and n<len(ORD[g]) else f'NewMap_{g}_{n}'
VJ={}
for v in names.values():
    p=R+f'data/maps/{v}/map.json';VJ[v]=json.load(open(p)) if os.path.exists(p) else {'id':'MAP_'+v.upper(),'name':v,'map_type':'MAP_TYPE_INDOOR'}
ID={k:VJ[v]['id'] for k,v in names.items()}
def consts(f,pre):
    o={}
    for m in re.finditer(r'#define ('+pre+r'\w+)\s+(?:\()?(0x[0-9A-Fa-f]+|\d+)\)?\s*(?:$|//)',open(R+f).read(),re.M):o.setdefault(int(m[2],0),m[1])
    return o
def enumc(f,pre):
    o={};v=-1
    for m in re.finditer(r'^\s*('+pre+r'\w+)\s*(?:=\s*(0x\w+|\d+))?,',open(R+f).read(),re.M):v=int(m[2],0) if m[2] else v+1;o.setdefault(v,m[1])
    return o
GFX=consts('include/constants/event_objects.h','OBJ_EVENT_GFX_') or enumc('include/constants/event_objects.h','OBJ_EVENT_GFX_')
SEC={i:x['id'] for i,x in enumerate(json.load(open(R+'src/data/region_map/region_map_sections.json'))['map_sections'])}
VAR=consts('include/constants/vars.h','VAR_');VAR.update({0x800D:'VAR_RESULT',0x800C:'VAR_FACING',0x800F:'VAR_LAST_TALKED'})
ft=open(R+'include/constants/flags.h').read();FD={m[1]:m[2] for m in re.finditer(r'#define (\w+)\s+(\(.*?\)|0x\w+|\d+|\w+)\s*(?:$|//)',ft,re.M)}
FD.update({m[1]:m[2] for m in re.finditer(r'#define (MAX_TRAINERS_COUNT|TRAINERS_COUNT)\s+(\w+)',open(R+'include/constants/opponents.h').read())})
def ev(x,d=0):
    if d>12:return None
    try:return eval(re.sub(r'\b[A-Z_][A-Z_0-9]*\b',lambda m:str(ev(FD.get(m[0],'None'),d+1)),x))
    except Exception:return None
FLAG={}
for k,x in FD.items():
    if k.startswith('FLAG_'):
        v=ev(x)
        if v is not None:FLAG.setdefault(v,k)
fl=lambda v:FLAG.get(v,f'FLAG_{v:x}');va=lambda v:VAR.get(v,f'VAR_{v:x}')
IT=json.load(open('/root/work/ngr/items.json'));SP=json.load(open('/root/work/ngr/species.json'))
it=lambda v:'ITEM_'+IT.get(str(v),f'N{v}');sp=lambda v:'SPECIES_'+SP.get(str(v),f'N{v}')
C={0:'lt',1:'eq',2:'gt',3:'le',4:'ge',5:'ne'}
TB={0:2,1:3,2:3,3:1,4:3,5:2,6:4,7:3,8:4,9:2,10:2,11:0,12:2}
BAD={}
def dis(roots,name,done,out):
    lab=lambda o:f'{name}_EventScript_{o:x}';st=list(roots)
    while st:
        p=st.pop()
        if p in done or p is None or p>=len(d)-16:continue
        done.add(p);out.append(lab(p)+'::');cv={};flag=None;ln=0
        while p<len(d)-16 and ln<600:
            ln+=1;c=d[p]
            if c==0x5C:
                out.append(f'\ttrainerbattle {d[p+1]} {u16(p+2)}');n=TB.get(d[p+1])
                if n is None:BAD[p]=c;break
                for k in range(2,n):
                    q=P(p+6+4*k)
                    if q is not None:st.append(q);out.append('\tcall '+lab(q))
                p+=6+4*n;continue
            if c not in L:BAD[p]=c;out.append(f'\t@ unknown {c:x}');break
            n=L[c]
            if c in(2,3):out.append('\tend');break
            if c in(12,13):break
            if c==4:q=P(p+1);q is not None and (st.append(q),out.append('\tcall '+lab(q)))
            elif c==5:
                q=P(p+1)
                if q is not None:st.append(q);out.append('\tgoto '+lab(q))
                break
            elif c in(6,7):
                q=P(p+2);w='goto' if c==6 else 'call'
                if q is not None:
                    st.append(q);out.append(f'\t{w}_if_{"set" if d[p+1]==1 else "unset"} {flag}, {lab(q)}' if flag else f'\t{w}_if_{C.get(d[p+1],"eq")} {lab(q)}')
            elif c in(0x1A,0x19,0x16):cv[u16(p+1)]=u16(p+3)
            elif c in(8,9):
                k=d[p+1]
                if k in(0,1) and 0x8000 in cv:out.append(f'\t{"giveitem" if k==0 else "finditem"} {it(cv[0x8000])}, {cv.get(0x8001,1) if cv.get(0x8001,1)<100 else 1}')
            elif c==0x2B:flag=fl(u16(p+1))
            elif c in(0x21,0x22):flag=None;out.append(f'\tcompare {va(u16(p+1))}, {u16(p+3)}')
            elif c==0x44:out.append(f'\tadditem {it(u16(p+1))}, {u16(p+3)}')
            elif c==0x79:out.append(f'\tgivemon {sp(u16(p+1))}, {d[p+3]}')
            elif c==0x7A:out.append(f'\tgiveegg {sp(u16(p+1))}')
            elif c==0xB6:out.append(f'\tsetwildbattle {sp(u16(p+1))}, {d[p+3]}')
            elif c==0x40:out.append(f'\tsetdivewarp {ID.get((d[p+1],d[p+2]),"MAP_X")}, {u16(p+4)}, {u16(p+6)}')
            elif c in(0x86,0x87,0x88):
                q=P(p+1)
                if q is not None:
                    out.append(f'\tpokemart {name}_Mart_{q:x}');z=[f'{name}_Mart_{q:x}::']
                    for k in range(80):
                        if not u16(q+2*k):break
                        z.append(f'\t.2byte {it(u16(q+2*k))}')
                    out.insert(0,'\n'.join(z))
            p+=1+n
    return out
TS={};lay=[]
def ts(o):
    if o not in TS:
        TS[o]=f'gTileset_x{o:x}';a=P(o+20);open(W+f'data/ts/x{o:x}.bin','wb').write(d[a:a+2560] if a is not None else b'')
    return TS[o]
JU={1:'down',2:'up',3:'left',4:'right',5:'dive',6:'emerge'};LS={}
import collections;stat=collections.Counter()
for g,n,h in M:
    nm=names[(g,n)];l=P(h);j={k:v for k,v in VJ[nm].items() if k in('id','name','map_type')};os.makedirs(W+f'data/maps/{nm}',exist_ok=True)
    if l not in LS:
        LS[l]=f'LAYOUT_x{l:x}';w_,h_=u32(l),u32(l+4);b=P(l+12);open(W+f'data/layouts/x{l:x}.bin','wb').write(d[b:b+2*w_*h_])
        lay.append(dict(id=LS[l],name=f'x{l:x}_Layout',width=w_,height=h_,primary_tileset=ts(P(l+16)),secondary_tileset=ts(P(l+20)),border_filepath='',blockdata_filepath=f'data/layouts/x{l:x}.bin'))
    j['layout']=LS[l];j['region_map_section']=SEC.get(d[h+20],f'MAPSEC_{d[h+20]:x}')
    if VJ[nm].get('region_map_section',j['region_map_section'])!=j['region_map_section']:print('section',nm,VJ[nm]['region_map_section'],j['region_map_section'])
    j['map_type']={1:'MAP_TYPE_TOWN',2:'MAP_TYPE_CITY',3:'MAP_TYPE_ROUTE',4:'MAP_TYPE_UNDERGROUND',5:'MAP_TYPE_UNDERWATER',6:'MAP_TYPE_OCEAN_ROUTE',8:'MAP_TYPE_INDOOR',9:'MAP_TYPE_SECRET_BASE'}.get(d[h+23],'MAP_TYPE_NONE')
    cn=[];c=P(h+12)
    if c and u32(c)<12 and P(c+4):
        for i in range(u32(c)):
            q=P(c+4)+12*i;cn.append(dict(map=ID.get((d[q+8],d[q+9]),'MAP_X'),offset=int.from_bytes(d[q+4:q+8],'little',signed=True),direction=JU.get(d[q],'none')))
    j['connections']=cn;e=P(h+4);out=[];done=set();roots=[]
    no,nw,nc,nb=d[e:e+4];po,pw,pc,pb=[P(e+4+4*k) for k in range(4)];no,nw,nc,nb=[0 if q is None else c for c,q in((no,po),(nw,pw),(nc,pc),(nb,pb))];j.update(object_events=[],warp_events=[],coord_events=[],bg_events=[])
    lb=lambda s:f'{nm}_EventScript_{s:x}' if s else '0x0'
    for i in range(no):
        o=po+24*i;s=P(o+16);j['object_events'].append(dict(graphics_id=GFX.get(d[o+1],str(d[o+1])),x=u16(o+4),y=u16(o+6),elevation=d[o+8],trainer_type=str(u16(o+12)),trainer_sight=u16(o+14),script=lb(s),flag=fl(u16(o+20))));roots.append(s);stat[j['object_events'][-1]['graphics_id']]+=1
    for i in range(nw):
        o=pw+8*i;j['warp_events'].append(dict(x=u16(o),y=u16(o+2),elevation=d[o+4],dest_map=ID.get((d[o+7],d[o+6]),'MAP_DYNAMIC'),dest_warp_id=str(d[o+5])))
    for i in range(nc):
        o=pc+16*i;s=P(o+12);j['coord_events'].append(dict(type='trigger',x=u16(o),y=u16(o+2),var=va(u16(o+6)),var_value=str(u16(o+8)),script=lb(s)));roots.append(s)
    for i in range(nb):
        o=pb+12*i;k=d[o+5]
        if k==7:j['bg_events'].append(dict(type='hidden_item',x=u16(o),y=u16(o+2),item=it(u16(o+8)),flag=fl(u16(o+10)+0x1f4)))
        elif k==8:continue
        else:
            s=P(o+8);j['bg_events'].append(dict(type='sign',x=u16(o),y=u16(o+2),script=lb(s)));roots.append(s)
    p=P(h+8)
    if p is not None:
        for _ in range(10):
            t=d[p]
            if not t:break
            q=P(p+1)
            if q is None:break
            if t in(2,4):
                for _ in range(20):
                    if not u16(q):break
                    roots.append(P(q+4));q+=8
            else:roots.append(q)
            p+=5
    dis([r for r in roots if r],nm,done,out);open(W+f'data/maps/{nm}/scripts.inc','w').write('\n'.join(out)+'\n')
    j['object_events']or j.pop('object_events');json.dump(j,open(W+f'data/maps/{nm}/map.json','w'))
json.dump({'layouts':lay},open(W+'data/layouts/layouts.json','w'))
open(W+'src/data/tilesets/metatiles.h','w').write(''.join(f'const u16 gMetatileAttributes_x{o:x}[] = INCBIN_U16("data/ts/x{o:x}.bin");\n' for o in TS))
open(W+'src/data/tilesets/headers.h','w').write(''.join(f'const struct Tileset {t} =\n{{\n .metatileAttributes = gMetatileAttributes_x{o:x},\n}};\n' for o,t in TS.items()))
print('maps',len(M),'layouts',len(lay),'tilesets',len(TS),'bad',len(BAD),collections.Counter(hex(v) for v in BAD.values()).most_common(8));print(stat.most_common(12))
