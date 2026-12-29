import sys;sys.path.insert(0,'/root/work/mario')
from scr import *
KS=list(RT['moves']);MS=lambda i:KS[i-1]
mn=lambda i:KS[i-1] if 0<i<=len(KS) else str(i)
CR={c['number']:c for c in RT['creatures']}
NAT='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split()
def party(p,n):
  r=[]
  for i in range(n):
    q=p+32*i
    r.append(dict(sp=u16(q+20),lv=d[q+26],item=u16(q+22),ab=u16(q+24),mv=[u16(q+12+2*k) for k in range(4)],nat=d[q+28+1]&31,raw=d[q:q+12].hex(' ',4)+' '+d[q+26:q+32].hex()))
  return r
def tr(i):
  a=0x417360+44*i
  P1=P(a+4);n=d[a+0x1f];P2=P(a+0x24);n2=d[a+0x20]
  n3=d[a+0x21];P3=u32(a+0x28);P3=P3-0x8000000 if 0x8000000<P3<0xA000000 else None
  return dict(p3=party(P3,n3) if P3 else [],i=i,name=T(a+0x13,12),cls=d[a+16],pic=d[a+18],items=[u16(a+8+2*k) for k in range(4)],x=d[a+0x20:a+0x24].hex(),y=u32(a+0x28),p=party(P1,n) if P1 else [],p2=party(P2,n2 or n) if P2 else [],dbl=d[a+0x21])
if __name__=='__main__':
  i=1
  ids=[int(x) for x in sys.argv[1:]] or range(1,330)
  for i in ids:
    t=tr(i)
    print(i,t['name'],'cls',t['cls'],'pic',t['pic'],t['x'],hex(t['y']),[IT.get(x) for x in t['items'] if x])
    for k in("p","p2","p3"):
      if t[k]:print('  ',k,' / '.join(f"{SPN.get(m['sp'],m['sp'])} {m['lv']}" + (f" @{IT.get(m['item'])}" if m['item'] else '')+(f" [{','.join(mn(x) for x in m['mv'] if x)}]" if len(ids)<9 else '') for m in t[k]))
