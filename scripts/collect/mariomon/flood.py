import sys;sys.path.insert(0,'/root/work/mario')
from scr import *
from collections import deque
HD={(g,n):h for g,n,h in M}
class Mp:pass
def load(k):
  h=HD[k];l=P(h);m=Mp();m.w=u32(l);m.h=u32(l+4);b=P(l+12);T1=P(l+16);T2=P(l+20)
  a1=P(T1+16);a2=P(T2+16)
  if a1 is None or a2 is None:print('attr?',k)
  m.c=[u16(b+2*i) for i in range(m.w*m.h)]
  m.beh=[u16((a1+2*(c&1023)) if (c&1023)<512 else (a2+2*((c&1023)-512)))&255 for c in m.c]
  m.e=events(h);m.sec=N[d[h+20]];return m
MP={}
def mp(k):
  if k not in MP:MP[k]=load(k)
  return MP[k]
WAT={0x10,0x11,0x12,0x14,0x15,0x22,0x50,0x51,0x52,0x53,0x19,0x2a}
def flood(roots,surf=False,fall=False,glove=False,block=(),noel=False):
  seen=set(roots);Q=deque(roots)
  def add(s):
    if s not in seen and s not in block:seen.add(s);Q.append(s)
  while Q:
    k,x,y=Q.popleft();m=mp(k);i=y*m.w+x;b=m.beh[i];el=m.c[i]>>12
    for w in m.e['warp']:
      if (w[0],w[1])==(x,y):
        t=(w[3],w[4])
        if t in HD and w[3]<17 and (w[3]==2)==(k[0]==2):
          tw=mp(t).e['warp']
          if w[2]<len(tw):add((t,tw[w[2]][0],tw[w[2]][1]))
    for dx,dy,nm in((1,0,0x38),(-1,0,0x39),(0,-1,0x3a),(0,1,0x3b)):
      X,Y=x+dx,y+dy
      if not(0<=X<m.w and 0<=Y<m.h):
        dr={(0,1):1,(0,-1):2,(-1,0):3,(1,0):4}[(dx,dy)]
        for c in m.e['conn2']if hasattr(m.e,'conn2') else conns(k):
          if c[0]==dr:
            t=(c[2],c[3]);tm=mp(t);off=c[1]
            if dr in(1,2):nx,ny=X-off,(0 if dr==1 else tm.h-1)
            else:nx,ny=(tm.w-1 if dr==3 else 0),Y-off
            if 0<=nx<tm.w and 0<=ny<tm.h and not((tm.c[ny*tm.w+nx]>>10)&3) and (surf or tm.beh[ny*tm.w+nx] not in WAT):add((t,nx,ny))
        continue
      j=Y*m.w+X;bb=m.beh[j];col=(m.c[j]>>10)&3;e2=m.c[j]>>12
      if bb==nm:
        XX,YY=X+dx,Y+dy
        if 0<=XX<m.w and 0<=YY<m.h and not (m.c[YY*m.w+XX]>>10)&3:add((k,XX,YY))
        continue
      if any((w[0],w[1])==(X,Y) for w in m.e['warp']):add((k,X,Y));continue
      if col or bb in(0x38,0x39,0x3a,0x3b):continue
      if bb==0x13:
        if fall and surf:add((k,X,Y))
        continue
      if bb in WAT:
        if surf:add((k,X,Y))
        continue
      if b in WAT or b==0x13:
        add((k,X,Y));continue
      if not noel and el not in(0,15) and e2 not in(0,15) and el!=e2:continue
      if not glove and any((o['x'],o['y'])==(X,Y) and (k,o['lid']) in GL for o in m.e['obj']):continue
      add((k,X,Y))
  return seen
def conns(k):
  h=HD[k];c=P(h+12);r=[]
  if c:
    n=u32(c);q=P(c+4)
    for i in range(min(n,12)):
      a=q+12*i;r.append((d[a],struct.unpack_from('<i',d,a+4)[0],d[a+8],d[a+9]))
  return r
GL=set()
for (g,n),h in HD.items():
  if g<17:
    for o in events(h)['obj']:
      if o['scr'] and any(x[1]=='checkitem' and IT.get(x[2])=='Power Glove' for x in walk(o['scr'])):GL.add(((g,n),o['lid']))
if __name__=='__main__':
  import collections
  for k in ((2,0),(3,3),(7,0)):
    m=mp(k);print(k,collections.Counter(m.beh).most_common(14))
  for (g,n) in HD:
    if g>16:continue
    m=mp((g,n))
    for w in m.e['warp']:
      if w[3]==2 and g not in(1,2):print((g,n),m.sec,w)
