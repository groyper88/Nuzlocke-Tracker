import sys;sys.path.insert(0,'/root/work/mario')
from flood import *
R={'W1':[((2,4),22,10),((2,0),30,24)],'W2':[((3,1),3,7)],'Castle':[((4,0),23,61)],'W3':[((6,0),11,7)],'W4':[((7,0),4,20)],'W5':[((8,0),8,9)],'W6':[((9,3),6,14)],'W7':[((12,1),30,32)],'BC':[((13,1),22,34)],'MH':[((14,0),11,32)],'GP':[((16,0),12,17)],'U':[((9,0),9,9)],'Pip':[((2,3),30,8)]}
ST=[('foot',{}),('foot?',dict(noel=1)),('surf',dict(surf=1)),('glove',dict(glove=1)),('surf+glove',dict(surf=1,glove=1)),('surf+fall',dict(surf=1,fall=1)),('all',dict(surf=1,fall=1,glove=1)),('all?',dict(surf=1,fall=1,glove=1,noel=1))]
S={}
for r,p in list(R.items()):
  q=set()
  for k,x,y in p:
    m=mp(k)
    for X in range(max(0,x-2),min(m.w,x+3)):
      for Y in range(max(0,y-1),min(m.h,y+3)):
        if not (m.c[Y*m.w+X]>>10)&3 and m.beh[Y*m.w+X] not in WAT:q.add((k,X,Y))
  R[r]=list(q)
for r,p in R.items():
  for s,a in ST:S[r,s]=flood(p,**a)
def acc(k,x,y):
  o=[]
  for r in R:
    for s,_ in ST:
      q=S[r,s]
      if any((k,x+dx,y+dy) in q for dx,dy in((0,0),(1,0),(-1,0),(0,1),(0,-1))):o.append(r+':'+s);break
  return o
if __name__=='__main__':
  for (g,n),h in HD.items():
    if g>16:continue
    m=mp((g,n));rows=[]
    for o in m.e['obj']:
      if o['scr'] is None:continue
      it=items(walk(o['scr']),o)
      if it and it[0][0]==1:rows.append((IT.get(it[0][1]),'ball',o['x'],o['y']))
    for b in m.e['bg']:
      if b[2]==7:rows.append((IT.get(b[3][0]),'hid',b[0],b[1]))
    mons=[k for k in json.load(open('/root/work/mario/wild.json')) if k==f'{g}.{n}']
    if rows or mons:
      reach=[]
      for r in R:
        for s,_ in ST:
          if any(q[0]==(g,n) for q in S[r,s]):reach.append(r+':'+s);break
      print(f'{g}.{n}',m.sec,'REACH',*reach)
      for t in rows:
        print('   ',*t,acc((g,n),t[2],t[3]))
