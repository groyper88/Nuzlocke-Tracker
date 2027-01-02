"""Where every one-time item of Black, White, Black 2, White 2 or a hack of them is, with the event flag the game sets when it is taken. Only reads the game file.
Usage: python3 -I spots_ds5.py <game.nds> <out.json>   (needs: pip install ndspy)
Item balls run script 7000+n and hidden items 8000+n; each of those two families has one script file, which says what is in it."""
import sys,json,struct,re
from collections import Counter
import ndspy.rom,ndspy.narc
path,out=sys.argv[1:3]
rom=ndspy.rom.NintendoDSRom.fromFile(path);two=rom.idCode[:3] in(b'IRE',b'IRD')
narc=lambda p:ndspy.narc.NARC(rom.getFileByName(p)).files
H=narc('a/0/1/2')[0];E=narc('a/1/2/6' if two else 'a/1/2/5');S=narc('a/0/5/6' if two else 'a/0/5/7')
BALL,HID=(1240,1241) if two else (864,865)
u16=lambda b,o:struct.unpack_from('<H',b,o)[0]
def entries(s):
    o=[];p=0
    while p+4<=len(s) and u16(s,p)!=0xFD13:o.append(p+4+struct.unpack_from('<i',s,p)[0]);p+=4
    return o
def rows(f):
    """the variables each script sets before it calls the shared one"""
    o=[];s=S[f]
    for p in entries(s):
        d={};end=p+40
        while 0<=p<end and p+6<=len(s):
            c=u16(s,p)
            if c in(0x28,0x2A):d.setdefault(u16(s,p+2),u16(s,p+4));p+=6
            elif c in(4,0x1C):break
            else:p+=2
        o.append(d)
    return o
balls,hidden=rows(BALL),rows(HID)
# A gift: item in 0x8000, number in 0x8001, shared script 2805 (0xAF5) or 2806; then a flag is set, and the script asks for it first
GIVE=re.compile(rb'[\x28\x2a]\0\x00\x80(..)[\x28\x2a]\0\x01\x80(..)\x1c\0[\xf5\xf6]\x0a',re.S)
# Shared script 2800: the same with the flag in 0x8002; it sets the flag by itself
GIVE3=re.compile(rb'[\x28\x2a]\0\x00\x80(..)[\x28\x2a]\0\x01\x80(..)[\x28\x2a]\0\x02\x80(..)(?:[\x28\x2a]\0[\x03-\x07]\x80..){0,5}(?:\xcc\0..)?\x1c\0\xf0\x0a',re.S)
SET=re.compile(rb'\x23\0(..)',re.S)
def gifts(s):
    G=list(GIVE.finditer(s));E_=sorted(entries(s));res=[]
    of=lambda at:max([i+1 for i,e in enumerate(entries(s)) if e==max([e for e in E_ if e<=at],default=0)],default=0)
    for m in GIVE3.finditer(s):
        it,q,f=(u16(m[i],0) for i in(1,2,3))
        if 0<it<640 and 0<q<100 and 64<=f<4096:res.append((it,q,f,True,of(m.start())))
    for k,m in enumerate(G):
        it,q=u16(m[1],0),u16(m[2],0)
        if not(0<it<640 and 0<q<100):continue
        stop=min(m.end()+70,G[k+1].start() if k+1<len(G) else len(s));f=None;first=max([e for e in E_ if e<=m.start()],default=0)
        near=[u16(x[1],0) for x in SET.finditer(s,m.end(),stop)]+[u16(x[1],0) for x in SET.finditer(s,max(first,m.start()-30),m.start())][::-1]
        asked=lambda n:bool(re.search(re.escape(struct.pack('<HHH',0x10,n,8)),s))
        f=next((n for n in near if 64<=n<4096 and asked(n)),None)
        ask=f is not None
        if f is None:f=next((n for n in near if 64<=n<4096),None)
        res.append((it,q,f,ask,max([i+1 for i,e in enumerate(entries(s)) if e==first],default=0)))
    return res
spots=[];done=set();bad=0;no=Counter()
for n in range(len(H)//48):
    h=struct.unpack_from('<24H',H,48*n);e=E[h[11]];M=dict(n=n,sec=h[13]&255)
    nb,nn,nw,nt=struct.unpack_from('<4B',e,4)
    if 8+nb*20+nn*36>len(e):bad+=1;continue
    for k in range(nb):
        b=struct.unpack_from('<10H',e,8+20*k);d=hidden[b[0]-8000] if 8000<=b[0]<8000+len(hidden) else {}
        if 0<d.get(0x8000,0)<640:spots.append(dict(M,how='hidden',item=d[0x8000],qty=d.get(0x8001,1),flag=d.get(0x8002),x=b[4],y=b[6]))
    own={}
    for k in range(nn):
        b=struct.unpack_from('<18H',e,8+20*nb+36*k);s=b[5];own.setdefault(s,b[4])
        if 7000<=s<7000+len(balls):
            d=balls[s-7000]
            if 0<d.get(0x800C,0)<640:spots.append(dict(M,how='ball',item=d[0x800C],qty=d.get(0x800D,1),flag=b[4],own=b[4],x=b[14],y=b[15]))
    if h[3] in done or h[3]>=len(S):continue
    done.add(h[3])
    for it,q,f,ask,s in gifts(S[h[3]]):
        if f is None:no[it]+=1
        spots.append(dict(M,how='gift' if s in own else 'event',item=it,qty=q,flag=f,own=own.get(s,0),asked=ask))
json.dump(dict(code=rom.idCode.decode(),maps=len(H)//48,spots=spots),open(out,'w'))
print(path.split('/')[-1],'bad headers',bad,dict(Counter(s['how'] for s in spots)),'no flag',sum(s['flag'] in(None,0) for s in spots))
