# unova_dump.py <decomp dir> <version overlay dir or -> <bw|b2w2> <out.json>
# Reads the Gen 5 game files (plain data): zones, wild tables, trainers, place names.
import sys,struct,json,os
R,V,G,OUT=sys.argv[1:5];B2=G=='b2w2'  # version overlay: a folder, or _b/_w for files with that suffix
u16=lambda b,o:struct.unpack_from('<H',b,o)[0];u32=lambda b,o:struct.unpack_from('<I',b,o)[0]
def path(p):
    q=os.path.join(R,'files',p+V) if V[0]=='_' else os.path.join(V,'files',p) if V!='-' else ''
    return q if q and os.path.exists(q) else os.path.join(R,'files',p)
def narc(p):
    b=open(path(p),'rb').read();assert b[:4]==b'NARC';o=16;n=u16(b,o+8);fat=[(u32(b,o+12+8*i),u32(b,o+16+8*i)) for i in range(n)]
    o+=u32(b,o+4);o+=u32(b,o+4);return [b[o+8+s:o+8+e] for s,e in fat]
def text(b):
    ne=u16(b,2);out=[];s=u32(b,12);key=0x7C89
    for i in range(ne):
        off=u32(b,s+4+8*i);ln=u16(b,s+8+8*i);k=key;ch=[]
        for j in range(ln):
            ch.append(u16(b,s+off+2*j)^k);k=((k<<3)|(k>>13))&0xffff
        key=(key+0x2983)&0xffff;t='';j=0
        if ch and ch[0]==0xF100: # 9-bit packed
            bits=0;nb=0
            for c in ch[1:]:
                bits|=(c&0x7fff)<<nb;nb+=15
                while nb>=9:
                    x=bits&0x1ff;bits>>=9;nb-=9
                    if x==0x1ff:nb=-1;break
                    t+=chr(x)
                if nb<0:break
        else:
            while j<len(ch):
                c=ch[j]
                if c==0xffff:break
                if c==0xf000:j+=2+ch[j+2] if j+2<len(ch) else 2;j+=1;continue
                t+=chr(c) if c not in(0xfffe,) else ' ';j+=1
        out.append(t)
    return out
T=[text(x) if len(x)>16 else [] for x in narc('a/0/0/2')]
places,classes,names,items,moves=[T[i] for i in ((109,383,382,64,403) if B2 else (89,191,190,54,203))]
z=narc('a/0/1/2')[0];zones=[dict(i=i,name=places[z[i*48+26]] if z[i*48+26]<len(places) else '?',enc=u16(z,i*48+20),parent=u16(z,i*48+24),scr=u16(z,i*48+6),matrix=u16(z,i*48+4)) for i in range(len(z)//48)]
RATES=[20,20,10,10,10,10,5,5,4,4,1,1];W5=[60,30,5,4,1]
def wild(b):
    seasons=[]
    for k in range(len(b)//232):
        c=b[k*232:k*232+232];o=8;d={}
        for i,(n,rt) in enumerate([('grass',RATES),('dark',RATES),('special',RATES),('surf',W5),('surfspecial',W5),('fish',W5),('fishspecial',W5)]):
            L=[]
            for r in rt:
                s=u16(c,o);L.append([s&0x7ff,s>>11,c[o+2],c[o+3],r]);o+=4
            if c[i]:d[n]=L
        seasons.append(d)
    return seasons
TY='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Fire Water Grass Electric Psychic Ice Dragon Dark'.split()
sn=T[90 if B2 else 70];an=T[374 if B2 else 182]
per=[dict(n=sn[i] if i<len(sn) else i,bs=list(b[:6]),t=[TY[b[6]],TY[b[7]]],ab=list(b[0x18:0x1b])) for i,b in enumerate(narc('a/0/1/6')) if len(b)>=27 and b[6]<17 and b[7]<17]
mov=[dict(n=moves[i],t=TY[b[0]] if b[0]<17 else '?',cat=b[2],pw=b[3],acc=b[4],pp=b[5]) for i,b in enumerate(narc('a/0/2/1')) if i<len(moves)]
def lv(b):
    o=[]
    for i in range(0,len(b)-3,4):
        if u16(b,i)==0xffff:break
        o.append([u16(b,i),u16(b,i+2)])
    return o
learn=[lv(b) for b in narc('a/0/1/8')]
def default(sp,l):
    o=[]
    for m,q in learn[sp]:
        if q<=l and m not in o:o.append(m)
    return [moves[m] for m in o[-4:]]
enc=[wild(b) for b in narc('a/1/2/7' if B2 else 'a/1/2/6')]
td,tp=(narc('a/0/9/1'),narc('a/0/9/2')) if B2 else (narc('a/0/9/2'),narc('a/0/9/3'))
tr=[]
for i,(d,p) in enumerate(zip(td,tp)):
    if len(d)<20:continue
    fl,cl,bt,n=d[:4];o=0;t=[]
    sz=8+(2 if fl&2 else 0)+(8 if fl&1 else 0)
    if n*sz>len(p):continue
    for k in range(n):
        m=dict(iv=p[o],ab=p[o+1],lv=p[o+2],sp=u16(p,o+4),form=u16(p,o+6));q=o+8
        if fl&2:m['item']=items[u16(p,q)] if u16(p,q) else None;q+=2
        if fl&1:m['moves']=[moves[u16(p,q+2*j)] for j in range(4) if u16(p,q+2*j)]
        else:m['moves']=default(m['sp'],m['lv'])
        o+=sz;t.append(m)
    tr.append(dict(i=i,name=names[i] if i<len(names) else '?',cls=classes[cl] if cl<len(classes) else cl,double=bt,team=t))
json.dump(dict(zones=zones,enc=enc,trainers=tr,personal=per,moves=mov,learn=[[[moves[m],q] for m,q in l] for l in learn]),open(OUT,'w'))
print(len(zones),'zones',len(enc),'tables',len(tr),'trainers')
