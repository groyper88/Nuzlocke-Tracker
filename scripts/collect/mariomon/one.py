import sys;sys.path.insert(0,'/root/work/mario')
from scr import *
def show(ev):
  for e in ev:
    k=e[1]
    if k=='msg':print('   msg',T(e[2],230) if e[2] else None)
    elif k in('setflag','clearflag','checkflag','setvar','cmp','warp','native','cv'):print('  ',k,*[hex(x) for x in e[2:]])
    elif k in('additem',):print('   ITEM',IT.get(e[2],e[2]))
    elif k in('givemon','wild','giveegg'):print('  ',k,SPN.get(e[2],e[2]),e[3:])
    elif k!='move' :print('  ',*e[1:])
if __name__=='__main__':
  g,n,l=sys.argv[1:4]
  h=[h for a,b,h in M if a==int(g) and b==int(n)][0]
  if l=='map':
    for t,c,s in mapscripts(h):print('MS',t,c);show(walk(s))
    for c in events(h)['coord']:print('COORD',c[:4]);show(walk(c[4])) if c[4] else None
  else:
    for o in events(h)['obj']:
      if o['lid']==int(l):print(o);show(walk(o['scr']))
