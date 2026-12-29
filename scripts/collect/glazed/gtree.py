# writes Glazed 9.1's maps, objects, warps, hidden items and scripts in the layout of pret/pokeemerald for solver.py
import os,shutil,bisect,collections
from n2 import *
from van import V,K
L=eval(re.search(r'^L=(\{.*\})$',open('/root/work/mario/scr.py').read(),re.M)[1])
W='/root/src/glztree/pokeemerald/'
shutil.rmtree(W,ignore_errors=True)
for p in('data/maps','data/layouts','data/scripts','src/data/tilesets','data/ts'):os.makedirs(W+p,exist_ok=True)
VEND=0xE3CF64;M=json.load(open('maps.json'));N=json.load(open('secn.json'));IT=json.load(open('items.json'));SPN=json.load(open('sp.json'));IC=json.load(open('itemc.json'))
d=D
inv={}
for k,v in S.items():
    if re.search(r'EventScript|Movement|Pokemart',k) or v not in inv:inv[v]=k
AD=sorted(set(S.values()))
cl=lambda s:re.sub('_+','_',re.sub("[^A-Z0-9]+",'_',s.upper().replace('é','E').replace("'",'').replace('.',''))).strip('_')
def it(v):
    n=IT.get(str(v));c=IC.get(str(v),'')
    if re.match(r'(TM|HM)\d',c):return 'ITEM_'+c
    return 'ITEM_'+(cl(n) if n and n!='????????' else f'N{v}')
sp=lambda v:'SPECIES_'+cl(SPN.get(str(v),f'N{v}'))
VARV=consts('include/constants/vars.h','VAR_');VAR={}
for k,v in VARV.items():VAR.setdefault(v,k)
VAR.update({0x800D:'VAR_RESULT',0x800C:'VAR_FACING'})
FLAG={}
from van import FV
for k,v in FV.items():
    if v:FLAG.setdefault(v,k)
fl=lambda v:FLAG.get(v,f'FLAG_{v:X}');va=lambda v:VAR.get(v,f'VAR_{v:X}')
GI={}
for k,v in GFX_.items() if 'GFX_' in globals() else []:pass
from van import GFX
for k,v in GFX.items():GI.setdefault(v,k)
sec=lambda h:(N.get(str(d[h+20])) or f'SECTION {d[h+20]}')
tc=lambda s:re.sub(r'[^A-Za-z0-9]','',''.join(w.capitalize() for w in re.split(r'[ .]+',s.replace("'",''))))
names={(g,n):f'{tc(sec(h))}_{g}_{n}' for g,n,h in M};ID={k:'MAP_'+v.upper() for k,v in names.items()}
C6={0:'lt',1:'eq',2:'gt',3:'le',4:'ge',5:'ne'};TB={0:2,1:3,2:3,3:1,4:3,5:2,6:4,7:3,8:4,9:2,10:2,11:0,12:2}
BAD=collections.Counter();need=set();patched={}
def vlabel(s):
    if s in inv:
        n=inv[s];e_=AD[bisect.bisect(AD,s)]
        if re.search(r'_EventScript_Item|EventScript_.*Item[A-Z]',n) and any(C[s:e_]) and X[s:s+3]==b'\0\0\0':
            m=re.search(re.escape(n)+r'::\s*finditem ITEM_(\w+)',BALLS)
            if m:
                v=IN2[m[1]]^struct.unpack_from('<H',X,s+3)[0];patched[s]=v;return f'GZ_EventScript_ball_{s:x}'
        return n
    return '0x0'
from van import IN as IN2
IN2=dict(IN2);
for k,v in list(IN2.items()):pass
h_=open(R+'include/constants/tms_hms.h').read()
for t in('TM','HM'):
    for i,m in enumerate(re.findall(r'F\((\w+)\)',re.search(r'#define FOREACH_'+t+r'\(F\)(.*?)\n\s*\n',h_,re.S)[1])):IN2[f'{t}_{m}']=IN2[f'{t}{i+1:02}']
BALLS=open(R+'data/scripts/item_ball_scripts.inc').read()
TRN=collections.defaultdict(list)
def dis(roots,name,done,out):
    lab=lambda o:f'{name}_EventScript_{o:x}' if o>=VEND else vlabel(o);st=list(roots)
    while st:
        p=st.pop()
        if p in done or p is None or p<VEND or p>=len(d)-16:continue
        done.add(p);out.append(lab(p)+'::');cv={};flag=None;ln=0
        while p<len(d)-16 and ln<700:
            ln+=1;c=d[p]
            if c==0x5C:
                n=TB.get(d[p+1])
                if n is None:BAD[c]+=1;break
                TRN[name].append((u16(p+2),d[p+1]))
                for k in range(2,n):
                    q=P(p+6+4*k)
                    if q is not None and d[p+1] not in(0,5) and q>=VEND and d[q] in L and k==n-1 and d[p+1] in(1,2,6,8):st.append(q);out.append('\tcall '+lab(q))
                p+=6+4*n;continue
            if c not in L:BAD[c]+=1;out.append(f'\t@ unknown {c:x}');break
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
                if q is not None:st.append(q);out.append(f'\t{w}_if_{"set" if d[p+1]==1 else "unset"} {flag}, {lab(q)}' if flag else f'\t{w}_if_{C6.get(d[p+1],"eq")} {lab(q)}')
            elif c in(0x1A,0x19,0x16):
                cv[u16(p+1)]=u16(p+3)
                if c==0x16 and u16(p+1)<0x8000:out.append(f'\tsetvar {va(u16(p+1))}, {u16(p+3)}')
            elif c in(8,9):
                k=d[p+1]
                if k in(0,1) and 0x8000 in cv:out.append(f'\t{"giveitem" if k==0 else "finditem"} {it(cv[0x8000])}, {cv.get(0x8001,1) if 0<cv.get(0x8001,1)<100 else 1}')
            elif c==0x29:out.append(f'\tsetflag {fl(u16(p+1))}')
            elif c==0x2A:out.append(f'\tclearflag {fl(u16(p+1))}')
            elif c==0x2B:flag=fl(u16(p+1))
            elif c in(0x21,0x22):flag=None;out.append(f'\tcompare {va(u16(p+1))}, {u16(p+3)}')
            elif c==0x44:out.append(f'\tadditem {it(u16(p+1))}, {u16(p+3)}')
            elif c==0x79:out.append(f'\tgivemon {sp(u16(p+1))}, {d[p+3]}')
            elif c==0x7A:out.append(f'\tgiveegg {sp(u16(p+1))}')
            elif c==0xB6:out.append(f'\tsetwildbattle {sp(u16(p+1))}, {d[p+3]}')
            elif c in(0x39,0x3a,0x3b,0x3d):out.append(f'\twarp {ID.get((d[p+1],d[p+2]),"MAP_X")}, {d[p+3]}, {u16(p+4)}, {u16(p+6)}')
            elif c==0x40:out.append(f'\tsetdivewarp {ID.get((d[p+1],d[p+2]),"MAP_X")}, {u16(p+4)}, {u16(p+6)}')
            elif c in(0x39,0x3a,0x3b,0x3c,0x3d,0x3e,0x3f,0xd1,0xd7):out.append(f'\tscriptwarp {ID.get((d[p+1],d[p+2]),"MAP_X")}, {u16(p+4)}, {u16(p+6)}')
            elif c in(0x86,0x87,0x88):
                q=P(p+1)
                if q is not None and q>=VEND:
                    out.append(f'\tpokemart {name}_Mart_{q:x}');z=[f'{name}_Mart_{q:x}::']
                    for k in range(40):
                        if not u16(q+2*k):break
                        z.append(f'\t.2byte {it(u16(q+2*k))}')
                    out.insert(0,'\n'.join(z))
                elif q in inv:out.append(f'\tpokemart {inv[q]}')
            p+=1+n
    return out
TS={};lay=[];JU={1:'down',2:'up',3:'left',4:'right',5:'dive',6:'emerge'};LS={};skip=[]
def ts(o):
    if o not in TS:
        TS[o]=f'gTileset_x{o:x}';a=P(o+16);ok=a is not None and KN[o+16];open(W+f'data/ts/x{o:x}.bin','wb').write(bytes(d[a+i] if KN[a+i] else 0 for i in range(1024)) if ok else b'')
        if not ok:print('tileset attributes unknown',hex(o))
    return TS[o]
for g,n,h in M:
    nm=names[(g,n)];l=P(h);os.makedirs(W+f'data/maps/{nm}',exist_ok=True);j=dict(id=ID[(g,n)],name=nm)
    if l not in LS:
        LS[l]=f'LAYOUT_x{l:x}';w_,h_=u32(l),u32(l+4);b=P(l+12);assert w_*h_<30000;bl=d[b:b+2*w_*h_]
        if not all(KN[b:b+2*w_*h_]):print('blocks unknown',nm,KN[b:b+2*w_*h_].count(0))
        open(W+f'data/layouts/x{l:x}.bin','wb').write(bl)
        lay.append(dict(id=LS[l],name=f'x{l:x}_Layout',width=w_,height=h_,primary_tileset=ts(P(l+16)),secondary_tileset=ts(P(l+20)),border_filepath='',blockdata_filepath=f'data/layouts/x{l:x}.bin'))
    j['layout']=LS[l];j['region_map_section']='MAPSEC_'+cl(sec(h));j['map_type']={1:'MAP_TYPE_TOWN',2:'MAP_TYPE_CITY',3:'MAP_TYPE_ROUTE',4:'MAP_TYPE_UNDERGROUND',5:'MAP_TYPE_UNDERWATER',6:'MAP_TYPE_OCEAN_ROUTE',8:'MAP_TYPE_INDOOR',9:'MAP_TYPE_SECRET_BASE'}.get(d[h+23],'MAP_TYPE_NONE')
    cn=[];c=P(h+12)
    if c and KN[c] and u32(c)<12 and P(c+4):
        for i in range(u32(c)):
            q=P(c+4)+12*i
            if all(KN[q:q+10]):cn.append(dict(map=ID.get((d[q+8],d[q+9]),'MAP_X'),offset=struct.unpack_from('<i',d,q+4)[0],direction=JU.get(d[q],'none')))
    j['connections']=cn;e=P(h+4);out=[];done=set();roots=[];no=nw=nc=nb=0
    if e is not None and all(KN[e:e+20]):
        no,nw,nc,nb=d[e:e+4];po,pw,pc,pb=[P(e+4+4*k) for k in range(4)];no,nw,nc,nb=[0 if q is None else c for c,q in((no,po),(nw,pw),(nc,pc),(nb,pb))]
    else:skip.append(nm)
    j.update(object_events=[],warp_events=[],coord_events=[],bg_events=[])
    lb=lambda s:(f'{nm}_EventScript_{s:x}' if s>=VEND else vlabel(s)) if s else '0x0'
    for i in range(no):
        o=po+24*i
        if not all(KN[o:o+9]) :skip.append((nm,'obj',i));continue
        s=P(o+16) if all(KN[o+16:o+20]) else None
        if (u16(o+4)>300):continue
        j['object_events'].append(dict(graphics_id=GI.get(d[o+1],str(d[o+1])),x=u16(o+4),y=u16(o+6),elevation=d[o+8],trainer_type=str(u16(o+12)),trainer_sight=u16(o+14),script=lb(s),flag=fl(u16(o+20))));roots.append(s)
    for i in range(nw):
        o=pw+8*i
        if all(KN[o:o+8]):j['warp_events'].append(dict(x=u16(o),y=u16(o+2),elevation=d[o+4],dest_map=ID.get((d[o+7],d[o+6]),'MAP_DYNAMIC'),dest_warp_id=str(d[o+5])))
        else:skip.append((nm,'warp',i));j['warp_events'].append(dict(x=0,y=0,elevation=0,dest_map='MAP_DYNAMIC',dest_warp_id='0'))
    for i in range(nc):
        o=pc+16*i;s=P(o+12) if all(KN[o+12:o+16]) else None;j['coord_events'].append(dict(type='trigger',x=u16(o),y=u16(o+2),var=va(u16(o+6)),var_value=str(u16(o+8)),script=lb(s)));roots.append(s)
    for i in range(nb):
        o=pb+12*i;k=d[o+5]
        if k==7:j['bg_events'].append(dict(type='hidden_item',x=u16(o),y=u16(o+2),item=it(u16(o+8)),flag=fl(u16(o+10)+0x1f4)))
        elif k!=8:s=P(o+8) if all(KN[o+8:o+12]) else None;j['bg_events'].append(dict(type='sign',x=u16(o),y=u16(o+2),script=lb(s)));roots.append(s)
    p=P(h+8) if all(KN[h+8:h+12]) else None
    if p is not None and p>=VEND:
        for _ in range(10):
            t=d[p]
            if not t or t>8:break
            q=P(p+1)
            if q is None:break
            if t in(2,4):
                for _ in range(20):
                    if q<VEND or not u16(q):break
                    roots.append(P(q+4));q+=8
            else:roots.append(q)
            p+=5
    dis([r for r in roots if r],nm,done,out);open(W+f'data/maps/{nm}/scripts.inc','w').write('\n'.join(out)+'\n');json.dump(j,open(W+f'data/maps/{nm}/map.json','w'))
json.dump({'layouts':lay},open(W+'data/layouts/layouts.json','w'))
open(W+'src/data/tilesets/metatiles.h','w').write(''.join(f'const u16 gMetatileAttributes_x{o:x}[] = INCBIN_U16("data/ts/x{o:x}.bin");\n' for o in TS))
open(W+'src/data/tilesets/headers.h','w').write(''.join(f'const struct Tileset {t} =\n{{\n .metatileAttributes = gMetatileAttributes_x{o:x},\n}};\n' for o,t in TS.items()))
open(W+'data/scripts/balls.inc','w').write(''.join(f'GZ_EventScript_ball_{s:x}::\n\tfinditem {it(v)}\n' for s,v in patched.items()))
def vit(m):
    v=IN2.get(m[1]);return 'ITEM_'+m[1] if v is None else it(v)
for p in glob.glob(R+'data/maps/*/scripts.inc')+glob.glob(R+'data/scripts/*.inc'):
    t=re.sub(r'ITEM_(\w+)',vit,open(p).read());open(W+'data/scripts/van_'+p.split('/')[-2]+'_'+p.split('/')[-1],'w').write(t)
json.dump(TRN,open('trn.json','w'));print('maps',len(M),'skipped',skip[:8],len(skip),'bad',BAD.most_common(8))
