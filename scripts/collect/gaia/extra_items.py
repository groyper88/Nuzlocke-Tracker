from scr import *
import re
from collections import Counter,defaultdict,deque
out=json.load(open('out.json'));b=4135772-16;HD={(g,n):h for g,n,h in M}
nm=lambda s:re.sub(r'[^a-z0-9]+','-',T(P(b+4*s),20).lower()).strip('-') if P(b+4*s) else '?'
k=lambda s:re.sub(r'[^a-z0-9]','',s.lower().replace('é','e'))
G=json.load(open('/home/user/nuzlocke-tracker/data/games/gaia.json'));ORD=[s['id'] for s in G['splits']]
F=defaultdict(list)
for i in G['items']:
    if re.search('Pok. Ball|Hidden|Gold|hidden',i['how']):F[i['area'],k(i['item'])].append(i)
allF=Counter((i['area'],k(i['item'])) for i in G['items'])
WAT=set(range(0x10,0x1c))|{0x22,0x50,0x51,0x52,0x53,0x2a}
def comps(key):
    h=HD[key];l=P(h);w,H=u32(l),u32(l+4);bb=P(l+12);T1,T2=P(l+16),P(l+20);a1,a2=P(T1+20),P(T2+20)
    c=[u16(bb+2*i) for i in range(w*H)];beh=[u32((a1+4*(t&1023)) if (t&1023)<640 else (a2+4*((t&1023)-640)))&511 for t in c]
    e=events(h);blk={(o['x'],o['y']) for o in e['obj'] if o['gfx'] in(95,96,97)}
    bad=lambda i:(c[i]>>10)&3 or beh[i] in WAT
    comp={};n=0
    for i in range(w*H):
        if i in comp or bad(i) or (i%w,i//w) in blk:continue
        n+=1;Q=deque([i]);comp[i]=n
        while Q:
            j=Q.popleft();x,y=j%w,j//w
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x+dx,y+dy
                if not(0<=X<w and 0<=Y<H):continue
                q=Y*w+X;e1,e2=c[j]>>12,c[q]>>12
                if q in comp or bad(q) or (X,Y) in blk or (e1 not in(0,15) and e2 not in(0,15) and e1!=e2):continue
                comp[q]=n;Q.append(q)
    def at(x,y):
        r=set()
        if 0<=x<w and 0<=y<H:
            if y*w+x in comp:r.add(comp[y*w+x])
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x+dx,y+dy
                if 0<=X<w and 0<=Y<H and Y*w+X in comp:r.add(comp[Y*w+X])
        return r
    return at,Counter(beh),len(blk)
used=Counter();new=[];un=[]
for g,n,s,r in out:
    a=nm(s);at,bh,nb=comps((g,n));kn=[];ex=[]
    for t,i,x,y in r:
        if t not in('ball','hid') or i not in IT:continue
        q=k(IT[i])
        if used[a,q]<allF[a,q] and F[a,q]:
            used[a,q]+=1
            c=F[a,q]
            # several of the same item: only usable when all agree
            if len({(z['from'],tuple(z['requires'])) for z in c})==1:kn.append((at(x,y),c[0]))
        else:ex.append((t,IT[i],x,y))
    for t,i,x,y in ex:
        z=at(x,y);m=[q for c,q in kn if c&z]
        if m:
            m=max(m,key=lambda q:ORD.index(q['from']));new.append((a,i,t,m['from'],m['requires'],(g,n)))
        else:un.append((a,i,t,(g,n),len(kn)))
print(len(new),len(un));print(Counter(x[0] for x in new));print(Counter((x[0],x[3],x[4]) for x in un))
json.dump(dict(new=new,un=un),open('extra.json','w'))
# maps connected to the played world: from Celanto Town over warps and borders
adj={}
def conns(h):
    c=P(h+12);r=[]
    if c and u32(c)<12:
        q=P(c+4);r=[(d[q+12*i+8],d[q+12*i+9]) for i in range(u32(c))]
    return r
home=[(g,n) for g,n,h in M if nm(d[h+20])=='celanto-town' and g==3]
seen=set(home);Q=deque(home)
while Q:
    x=Q.popleft();h=HD[x];e=events(h)
    for t in [(w[3],w[4]) for w in e['warp']]+conns(h):
        if t in HD and t not in seen:seen.add(t);Q.append(t)
L=defaultdict(list)
for i in G['items']:
    if i['how']!='mart':L[i['area']].append(i)
A={a['id']:a for a in G['areas']};fin=[];drop=[]
for a,i,t,f,r,m in new:fin.append((a,i,t,f,r,1))
for a,i,t,m,_ in un:
    if a not in A or m not in seen:drop.append((a,i,m));continue
    c=[(q['from'],q['requires']) for q in L[a]]
    if m[0]!=3 and not c:pass
    c+= [(p['from'],p['requires']) for p in A[a]['pools'] if p['method'] in('walk',)]
    if not c:drop.append((a,i,m));continue
    z=max(c,key=lambda q:ORD.index(q[0]));fin.append((a,i,t,z[0],z[1],0))
print(len(home),len(seen),len(fin),len(drop),drop[:20]);json.dump(fin,open('fin.json','w'))
print(Counter((x[0],x[3]) for x in fin if not x[5]))
