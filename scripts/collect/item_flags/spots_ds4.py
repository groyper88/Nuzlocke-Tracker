"""Where every one-time item of Platinum, HeartGold, SoulSilver or a hack of them is, with the event flag the game sets when it is taken. Only reads the game file.
Usage: python3 -I spots_ds4.py <game.nds> <out.json> platinum|heartgold ds4-commands.json   (needs: pip install ndspy)
ds4-commands.json has the length of every script command, from the macros in pret/pokeplatinum and pret/pokeheartgold: { len: { platinum: { command: bytes after its number }, heartgold: {...} } }"""
import sys,json,struct
from collections import Counter
import ndspy.rom,ndspy.narc
path,out,kind,lens=sys.argv[1:5]
K=dict(
  platinum=dict(headers=0xE601C,n=593,scr=4,ev=16,loc=18,hid=730,give=(123,),common={0x7E0},narcs=('fielddata/script/scr_seq.narc','fielddata/eventdata/zone_event.narc'),badge=348),
  heartgold=dict(headers=0xF6BE0,n=540,scr=6,ev=16,loc=18,hid=800,give=(125,),common={2033},narcs=('a/0/1/2','a/0/3/2'),badge=295))[kind]
LEN={int(k):v for k,v in json.load(open(lens))['len'][kind].items()}
rom=ndspy.rom.NintendoDSRom.fromFile(path)
arm=rom.loadArm9();main=bytes(arm.sections[0].data)
def narc(n):return ndspy.narc.NARC(rom.getFileByName(n)).files
scr,eve=map(narc,K['narcs'])
H=[main[K['headers']+24*i:K['headers']+24*i+24] for i in range(K['n'])]
h16=lambda h,o:struct.unpack_from('<H',h,o)[0]
maps=[dict(n=i,scr=h16(h,K['scr']),ev=h16(h,K['ev']),sec=h[K['loc']]) for i,h in enumerate(H)]
bad=[m for m in maps if m['scr']>=len(scr) or m['ev']>=len(eve)]
def entries(s):
    o=[];p=0
    while p+4<=len(s) and struct.unpack_from('<H',s,p)[0]!=0xFD13:
        o.append(p+4+struct.unpack_from('<i',s,p)[0]);p+=4
        if len(o)>600:return []
    return [x if 0<=x<len(s) else None for x in o]
unknown=Counter()
def size(c,s,p):
    """bytes after the command number; a few commands are as long as their first value says"""
    a=struct.unpack_from('<H',s,p+2)[0] if p+4<=len(s) else 0
    if kind=='platinum':
        if c in(463,464,465):return 3 if a&255==2 else 1
        if c==541:return 6 if a in(0,1,4,5) else 4 if a in(2,3) else 2
        if c==565:return 4 if a in(0,6) else 8 if a in(1,3,5) else 6 if a==4 else 2
        if c==574:return 4 if a in(1,2,3) else 6 if a in(5,6) else 2
    else:
        if c in(400,401,402):return 3 if a&255==2 else 1
        if c==465:return 6 if a<=3 else 4 if a!=6 else 2
        if c==489:return 4 if 1<=a<=3 else 6 if a in(5,6) else 2
    return LEN.get(c)
def runs(s,o):
    """every straight run of a script, as lists of events"""
    R=[];st=[o];seen=set()
    while st:
        p=st.pop();run=[]
        while p is not None and 0<=p<len(s)-1 and p not in seen:
            seen.add(p);c=struct.unpack_from('<H',s,p)[0];n=size(c,s,p)
            if n is None or p+2+n>len(s):unknown[c]+=1;break
            a=[struct.unpack_from('<H',s,p+2+2*i)[0] for i in range(min(n//2,4))]
            if c in(2,27,21):run.append(('end',));break
            if c==22:p=p+6+struct.unpack_from('<i',s,p+2)[0];continue
            if c==26:st.append(p+6+struct.unpack_from('<i',s,p+2)[0])
            elif c in(28,29):st.append(p+7+struct.unpack_from('<i',s,p+3)[0]);run.append(('if',))
            elif c==30:run.append(('setflag',a[0]))
            elif c==32:run.append(('checkflag',a[0]))
            elif c in(40,41):run.append(('set',a[0],a[1]))
            elif c==20:run.append(('std',a[0]))
            elif c in K['give']:run.append(('give',a[0],a[1]))
            elif c==K['badge']:run.append(('badge',a[0]))
            p+=2+n
        if run:R.append(run)
    return R
def gifts(s,o,stds):
    """[(item, number, flag or None, was the flag asked for)]"""
    R=runs(s,o);asked={e[1] for r in R for e in r if e[0]=='checkflag'};res=[]
    for run in R:
        v={};got=[]
        for i,e in enumerate(run):
            if e[0]=='set':v[e[1]]=e[2]
            elif e[0]=='give':
                it=v.get(e[1],0) if e[1]>=0x4000 else e[1];q=v.get(e[2],1) if e[2]>=0x4000 else e[2]
                if 0<it<2000:got.append((i,it,q))
            elif e[0]=='std' and e[1] in stds and 0<v.get(0x8004,0)<2000:got.append((i,v[0x8004],v.get(0x8005,1)));v={}
        for k,(i,it,q) in enumerate(got):
            after=[e[1] for e in run[i:] if e[0]=='setflag' and e[1]>=K.get('temp',64)];before=[e[1] for e in run[:i] if e[0]=='setflag' and e[1]>=64]
            f=(after[:1] or before[-1:] or [None])[0];res.append((it,q,f,f in asked))
    return res
# The scripts of all item balls sit in one file: each puts the item and its number in two variables
def ball_file():
    best=(0,None,None)
    for n,s in enumerate(scr):
        E=entries(s);k=0;L=[]
        for o in E:
            if o is None or o+14>len(s):L.append(None);continue
            w=struct.unpack_from('<6H',s,o)
            ok=w[0] in(40,41) and w[3] in(40,41) and w[1]==0x8008 and w[4]==0x8009 and w[2]<2000;k+=ok
            L.append((w[2],w[5]) if ok else None)
        if k>best[0]:best=(k,n,L)
    return best
nballs,bfile,balls=ball_file()
# Hidden items: 8-byte rows in the program itself; found by the first rows of the official game, which hacks change in part
def hidden_table():
    best=(0,0)
    for o in range(0x80000,len(main)-8*200,4):
        if main[o+4:o+6]!=b'\0\0' and kind=='platinum':continue
        it,q,r,_,f=struct.unpack_from('<HBBHH',main,o)
        if not(0<it<600 and 1<=q<=20 and r<=10 and _==0 and f==0):continue
        n=0;seen=set()
        while o+8*n+8<=len(main):
            it,q,r,z,f=struct.unpack_from('<HBBHH',main,o+8*n)
            if not(0<it<600 and 1<=q<=99 and r<=10 and z==0 and f<400 and f not in seen):break
            seen.add(f);n+=1
        if n>best[0]:best=(n,o)
    n,o=best
    return n,o,{struct.unpack_from('<H',main,o+8*i+6)[0]:struct.unpack_from('<HB',main,o+8*i) for i in range(n)}
nh,ho,hidden=hidden_table()
spots=[];done=set()
STD={'platinum':{2016,2044,2045},'heartgold':{2033,2008,2009}}[kind]
for m in maps:
    if m in bad or m['ev']==0 and m['n']>0:continue
    e=eve[m['ev']];M=dict(n=m['n'],sec=m['sec'])
    p=4;nb=struct.unpack_from('<I',e,0)[0]
    for i in range(nb):
        s,t,x,z=struct.unpack_from('<HHii',e,p);p+=20
        if 8000<=s<8800 and (s-8000) in hidden:
            it,q=hidden[s-8000];spots.append(dict(M,how='hidden',item=it,qty=q,flag=K['hid']+s-8000,x=x,y=z))
    no=struct.unpack_from('<I',e,p)[0];p+=4;S=scr[m['scr']];E=entries(S);used=set()
    for i in range(no):
        ident,gfx,mv,tr,fl,s=struct.unpack_from('<6H',e,p);x,z=struct.unpack_from('<HH',e,p+24);p+=32
        if 7000<=s<8000 and s-7000<len(balls) and balls[s-7000]:
            it,q=balls[s-7000];spots.append(dict(M,how='ball',item=it,qty=q,flag=fl,own=fl,x=x,y=z))
        elif 0<s<=len(E) and E[s-1] is not None:
            used.add(s)
            for it,q,f,ask in gifts(S,E[s-1],STD):spots.append(dict(M,how='gift',item=it,qty=q,flag=f,own=fl,asked=ask,x=x,y=z))
    if m['scr'] not in done:
        done.add(m['scr'])
        for s,o in enumerate(E,1):
            if s not in used and o is not None:
                for it,q,f,ask in gifts(S,o,STD):spots.append(dict(M,how='event',item=it,qty=q,flag=f,asked=ask))
json.dump(dict(code=rom.idCode.decode(),maps=len(maps),spots=spots),open(out,'w'))
print(path.split('/')[-1],'bad headers',len(bad),'ball file',bfile,nballs,'hidden',nh,hex(ho),dict(Counter(s['how'] for s in spots)),'no flag',sum(s['flag'] is None for s in spots),'unknown commands',unknown.most_common(5))
