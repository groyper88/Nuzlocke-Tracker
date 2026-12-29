import sys,os,io,contextlib,json;sys.path.insert(0,os.path.expanduser('~/work/gaia'))
with contextlib.redirect_stdout(io.StringIO()):
    from tabs2 import *
    import match
T={0:'Normal',1:'Fighting',2:'Flying',3:'Poison',4:'Ground',5:'Rock',6:'Bug',7:'Ghost',8:'Steel',9:'???',10:'Fire',11:'Water',12:'Grass',13:'Electric',14:'Psychic',15:'Ice',16:'Dragon',17:'Dark',23:'Fairy'}
AB=lambda i:s(0xa6600d-13+13*i,13)
sp=[]
for i in range(1,760):
    n=SP(i);a=0xacd000+28*i
    if n.startswith('?') or not n or '{' in n or not Y[a] or Y[a+6] not in T or Y[a+7] not in T:continue
    b=Y[a:a+28];sp.append(dict(i=i,n=n,bs=list(b[:6]),t=[T[b[6]],T[b[7]]],ab=[AB(x) for x in b[22:24] if x]))
mv=[]
for i in range(1,540):
    a=0x900000+12*i;b=Y[a:a+12]
    mv.append(dict(i=i,n=MVN(i),t=T.get(b[2],b[2]),p=b[1],acc=b[3],pp=b[4],pri=b[7]-256*(b[7]>127),cat=b[10]))
tr={i:dict(name=TR[i][0],team=[[a,b,INAME.get(c) if c else None,d] for a,b,c,d in party(i)[3]] if party(i)[3] else None) for i in (89,90,91,92,281,81,349,410,411,412,413,414,415,416,418,419,420,421,438,500,542,543,544,545,546,562)+tuple(range(329,332))+tuple(range(426,438))}
en={}
for o in match.OUT:
    e=match.T[o['t']];f=o['f'];ok=o['score']>.97
    en.setdefault(o['name'],{})[o['kind']]=dict(ok=ok,f=f,mons=e[f]['mons'] if ok else None)
tm=re.findall(r'MOVE_\w+',re.search(r'sTMHMMoves\[\][^{]*\{(.*?)\}',open(R+'src/data/party_menu.h').read(),re.S)[1])
tm=[MVN(MVC[m]^struct.unpack_from('<H',X,0x45a80c+2*k)[0]) for k,m in enumerate(tm)]
S=os.path.expanduser('~/work/sheets/')
json.dump(dict(species=sp,moves=mv,trainers=tr,enc=en,sheet=json.load(open(os.path.expanduser('~/work/gaia/sheet.json'))),items=json.load(open(S+'git_1995023360.json')),mega=json.load(open(S+'git_1992931730.json')),evo=json.load(open(S+'gev_0.json')),tutor=json.load(open(S+'gtu_0.json')),tms=tm),open(os.path.expanduser('~/work/gaia/data.json'),'w'),ensure_ascii=False)
print(len(sp),len(mv),[m for m in mv if m['n'] in('Cut','Magic Shine','Charming Cry','Barrage')],{x['n']:x['ab'] for x in sp if x['n'] in('Ralts','Gengar')}, [x['n'] for x in sp if x['i']>740])
print({i:t['name'] for i,t in tr.items() if not t['team']},tr[413])
