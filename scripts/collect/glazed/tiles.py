# known bytes: vanilla tileset pictures and colours, packed again the way the game's own data is
from van import *
from PIL import Image
sz={}
for l in open('/root/work/ek/em.sym'):
    p=l.split()
    if len(p)>=4:sz[p[-1]]=int(p[2],16)
def lz(s,md=2):
    o=bytearray([16,len(s)&255,len(s)>>8&255,len(s)>>16]);p=0;n=len(s);H={}
    def add(i):
        if i+3<=n:H.setdefault(s[i:i+3],[]).append(i)
    while 1:
        f=len(o);o.append(0)
        for i in range(8):
            bd=bs=0
            for st in reversed(H.get(s[p:p+3],[])):
                d=p-st
                if d>0x1000:break
                if d<md:continue
                k=3
                while k<18 and p+k<n and s[st+k]==s[p+k]:k+=1
                if k>bs:
                    bs=k;bd=d
                    if k==18:break
            if bs>=3:
                o[f]|=128>>i
                for q in range(p,p+bs):add(q)
                p+=bs;o+=bytes([(bs-3)<<4|(bd-1)>>8,(bd-1)&255])
            else:o.append(s[p]);add(p);p+=1
            if p>=n:
                o+=bytes(-len(o)%4);return bytes(o)
def img(f,nt=None):
    im=Image.open(R+f);w,h=im.size;px=im.load();b=bytearray()
    if im.mode not in('P','L'):im=im.convert('P');px=im.load()
    for ty in range(h//8):
        for tx in range(w//8):
            for y in range(8):
                for x in range(0,8,2):b.append(px[tx*8+x,ty*8+y]&15|(px[tx*8+x+1,ty*8+y]&15)<<4)
    return bytes(b[:nt*32] if nt else b)
if __name__!='__main__' or 1:
    g=open(R+'src/data/tilesets/graphics.h').read();ok=bad=0
    for m in re.finditer(r'(gTilesetTiles_\w+)\[\] = INC\w+\("([^"]+)", "([^"]+)"(?:, "([^"]*)")?\)',g):
        if m[1] not in S:continue
        nt=re.search(r'num_tiles (\d+)',m[4] or '');b=img(m[2],nt and int(nt[1]));b=lz(b) if m[3].endswith('lz') else b
        if len(b)==sz.get(m[1]):put(S[m[1]],b);ok+=1
        else:bad+=1;print(m[1],len(b),sz.get(m[1]))
    for m in re.finditer(r'(gTilesetPalettes_\w+)\[\]\[16\] =\s*\{(.*?)\};',g,re.S):
        if m[1] not in S:continue
        b=b''
        for f in re.findall(r'"([^"]+\.pal)"',m[2]):
            for c in open(R+f).read().split('\n')[3:19]:
                r,q,z=map(int,c.split());b+=struct.pack('<H',r>>3|q>>3<<5|z>>3<<10)
        put(S[m[1]],b)
    print('tilesets',ok,bad)
