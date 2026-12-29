import re,sys,io,contextlib,os,json
with contextlib.redirect_stdout(io.StringIO()): exec(open(os.path.expanduser('~/work/fropatch.py')).read())
V={};A2S={}
for k,(a,n) in S.items(): A2S.setdefault(a,[]).append(k)
def put(a,b):
    for i,x in enumerate(b):V.setdefault(a+i,x)
def p32(x):return (x).to_bytes(4,'little')
def ptr(sym):return p32(S[sym][0]+0x8000000) if sym in S else p32(0)
def rd(a,n):
    r=[B.get(a+i,V.get(a+i)) for i in range(n)]
    return None if None in r else bytes(r)
maps={}
for m in sorted(os.listdir(P)):
    f=P+m+'/map.json'
    if not os.path.exists(f) or m not in S:continue
    j=json.load(open(f));ev=j.get('shared_events_map') or m
    O=j.get('object_events') or [];W=j.get('warp_events') or [];C=j.get('coord_events') or [];G=j.get('bg_events') or []
    put(S[m][0]+4,ptr(ev+'_MapEvents'))
    if ev==m and m+'_MapEvents' in S:
        put(S[m+'_MapEvents'][0],bytes([len(O),len(W),len(C),len(G)])+(ptr(m+'_ObjectEvents'))+(ptr(m+'_MapWarps') )+ptr(m+'_MapCoordEvents')+ptr(m+'_MapBGEvents'))
        on=next((k for k in(m+'_ObjectEvents',m+'_EventObjects',m+'_MapObjects') if k in S),None)
        maps[m]=(O,G)
        if on:
            for i,e in enumerate(O):put(S[on][0]+24*i+16,ptr(e.get('script') or ''))
        bn=next((k for k in(m+'_MapBGEvents',m+'_BGEvents',m+'_BgEvents') if k in S),None)
        if bn:
            for i,e in enumerate(G):
                q=S[bn][0]+12*i
                if e['type']=='hidden_item':put(q+5,b'\x07');put(q+8,(R.get(e['item'].replace('ITEM_',''),0)).to_bytes(2,'little'))
                else:put(q+5,b'\x00')
def scan(a,lim=700):
    out=[];d=[B.get(a+i) for i in range(lim)]
    for i in range(lim-12):
        if d[i:i+3]==[0x1a,0,0x80] and d[i+5:i+8]==[0x1a,1,0x80] and None not in d[i:i+12] and d[i+10]==9 and d[i+11] in(0,1):out.append((I.get(d[i+3]|d[i+4]<<8),d[i+8],'ball' if d[i+11] else 'gift',i))
    return out
names=[k for k in S if 'MapEvents' in k][:3];print(names,[k for k in S if k.startswith('Route4_') and 'cript' not in k and 'ext' not in k][:12])
ball={m[1]:m[2] for m in re.finditer(r'(\w+)::\s*finditem ITEM_(\w+)',src)}
for m,(O,G) in maps.items():
    e=rd(S[m][0]+4,4);
    if not e:continue
    e=int.from_bytes(e,'little')-0x8000000
    if e<0:continue
    c=rd(e,20)
    if not c:print('??',m,hex(e));continue
    oN,bN=c[0],c[3];oP=int.from_bytes(c[4:8],'little')-0x8000000;bP=int.from_bytes(c[16:20],'little')-0x8000000
    van=sorted(ball[x['script']] for x in O if x.get('script') in ball);new=[];extra=[]
    for i in range(oN):
        q=rd(oP+24*i+16,4)
        if not q:extra.append('?obj%d'%i);continue
        s=int.from_bytes(q,'little')-0x8000000
        if s<0:continue
        sy=[x for x in A2S.get(s,[]) if x in ball]
        if sy:
            v=ball[sy[0]];b=[B.get(s+3),B.get(s+4)]
            if b[0] is not None or b[1] is not None:
                o=R[v];v=I.get((b[0] if b[0] is not None else o&255)|((b[1] if b[1] is not None else o>>8)<<8))
            new.append(v)
        else:
            g=scan(s)
            if g:extra.append((A2S.get(s,['new'])[0],hex(s),[x[:3] for x in g[:3]]))
    hv=sorted(x['item'][5:] for x in G if x['type']=='hidden_item');hn=[]
    for i in range(bN):
        k=rd(bP+12*i+5,1);v=rd(bP+12*i+8,2)
        if k is None:hn.append('?');continue
        if k[0] in(5,6,7):hn.append(I.get(int.from_bytes(v,'little'),'?') if v else '?')
    new.sort();hn.sort()
    if new!=van or hn!=hv or extra:print(m,'BALL -',[x for x in van if x not in new],'+',[x for x in new if x not in van],'HID -',[x for x in hv if x not in hn],'+',[x for x in hn if x not in hv],extra)
print('=====')
b=sorted(B)
for a in b:
    d=[B.get(a+i) for i in range(12)]
    if d[0:3]==[0x1a,0,0x80] and d[5:8]==[0x1a,1,0x80] and None not in d and d[10]==9 and d[11] in(0,1):print(hex(a),I.get(d[3]|d[4]<<8),d[8],d[11])
for a in b:
    d=[B.get(a+i) for i in range(15)]
    if d[0]==0x79 and None not in d and 1<=d[1]|d[2]<<8<=411 and d[3]<=100 and d[6:14]==[0]*8 : print('givemon',hex(a),d[1]|d[2]<<8,d[3])
addr=sorted((v[0],k) for k,v in S.items() if '_EventScript_' in k)
import bisect
K=[x[0] for x in addr];T={}
for a in b:
    if K[0]<=a<K[-1]+50:
        i=bisect.bisect_right(K,a)-1;T.setdefault(addr[i][1],[]).append(a-K[i])
text=''.join(open(P+m+'/scripts.inc').read() for m in os.listdir(P) if os.path.exists(P+m+'/scripts.inc'))
import glob
for f in glob.glob(H+'/src/r/pret_pokefirered/data/scripts/*.inc'):text+=open(f).read()
for k,o in T.items():
    m=re.search(re.escape(k)+r'::(.*?)\n\n',text,re.S);bd=m[1] if m else ''
    if re.search('give|additem|removeitem|obtained|finditem|goto_if|badge|checkitem|flag',bd,re.I):print(k,len(o),o[:6],[x.strip() for x in bd.split('\n') if re.search('give|finditem|checkitem|badge',x)][:3])
print(len(T))
print('#####')
def ch(x):
    if x is None:return '~'
    if 0xBB<=x<=0xD4:return chr(65+x-0xBB)
    if 0xD5<=x<=0xEE:return chr(97+x-0xD5)
    if 0xA1<=x<=0xAA:return chr(48+x-0xA1)
    return {0:' ',0xFE:' ',0xFA:' ',0xFB:' ',0xAD:'.',0xB8:',',0xAB:'!',0xAC:'?',0xB4:"'",0x1b:'e',0xFF:'|',0xAE:'-',0xF0:':'}.get(x,'^')
s=''.join(ch(B.get(a)) for a in range(0x800000,0x803100))
for m in re.finditer(r"[A-Za-z0-9 .,!?'^:\-]{25,}\|",s):
    if sum(c=='^' for c in m[0])<len(m[0])*.1:print(hex(0x800000+m.start()),re.sub(r'\^+','*',m[0])[:330])
def mart(a):
    out=[]
    while 1:
        q=rd(a,2)
        if not q or q==b'\0\0':return out
        out.append(I.get(int.from_bytes(q,'little')));a+=2
        if len(out)>30:return out
for k,o in T.items():
    if 'Mart_EventScript_Clerk' in k or 'Clerk' in k:
        a=S[k][0]
        for i in range(0,60):
            if [B.get(a+i),B.get(a+i+1)]!=[None,None] :
                q=rd(a+i,4)
                if q and 0x8000000<=int.from_bytes(q,'little')<0xA000000 and B.get(a+i) is not None:print(k,i,mart(int.from_bytes(q,'little')-0x8000000));
print('MARTS')
for k,o in T.items():
    if 'Clerk' in k:
        a=S[k][0];g=[x for x in o]
        i=g[0]
        while i<=g[-1]:
            q=[B.get(a+i+j) for j in range(3)]
            if None not in q and B.get(a+i+3,8)==8 and q[2]>=0x10:
                r=mart(q[0]|q[1]<<8|q[2]<<16)
                if r and None not in r[:3]:print(k,i,r);i+=3
            i+=1
print('DBG')
for k,o in T.items():
    if 'Clerk' in k and 'Script' in k:
        a=S[k][0];q=[hex(B[a+x]) for x in o][:8];p=None
        for x in o:
            if B.get(a+x+3)==8 and all(a+x+j in B for j in range(4)):p=B[a+x]|B[a+x+1]<<8|B[a+x+2]<<16
        if p:print(k,hex(p),[ (I.get(B.get(p+2*i,0)|B.get(p+2*i+1,0)<<8)) for i in range(14)])
        else:print(k,o[:8],q)
print('LISTS')
for m in re.finditer(r'(\w+)::?\n((?:\s*\.2byte ITEM_\w+\n?)+)',text):
    k=m[1];L=re.findall(r'ITEM_(\w+)',m[2])
    if k not in S:print('nosym',k);continue
    a=S[k][0];new=[]
    for i,v in enumerate(L):
        o=R.get(v,0);new.append(I.get(B.get(a+2*i,o&255)|B.get(a+2*i+1,o>>8)<<8,'NONE'))
    if new!=L:print(k,[(x,y) for x,y in zip(L,new) if x!=y])
print('XY')
for m,(O,G) in maps.items():
    e=rd(S[m][0]+4,4);c=rd(int.from_bytes(e,'little')-0x8000000,20) if e and int.from_bytes(e,'little') else None
    if not c:continue
    oP=int.from_bytes(c[4:8],'little')-0x8000000
    for i in range(c[0]):
        q=rd(oP+24*i,24)
        if q:
            s=int.from_bytes(q[16:20],'little')-0x8000000
            if s>=0x800000:print(m,i,'xy',int.from_bytes(q[4:6],'little'),int.from_bytes(q[6:8],'little'),'gfx',q[1],hex(s))
    if m.startswith('Safari'):
        bP=int.from_bytes(c[16:20],'little')-0x8000000
        for i in range(c[3]):
            q=rd(bP+12*i,12) 
            if q and q[5]==7:print(m,'hid',q[0],q[2],I.get(q[8]|q[9]<<8))
