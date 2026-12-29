import sys,json;sys.path.insert(0,'/root/work/mario')
from rd import *
M=json.load(open('/root/work/mario/maps.json'));N=json.load(open('/root/work/mario/secs.json'));RT=json.load(open('/mnt/project-files/live-link/rom-tables/super-mariomon.json'))
IT={i['number']:i['inGameName'] for i in RT['items']};SPN={c['number']:c['inGameName'] for c in RT['creatures']}
L={0:0,1:0,2:0,3:0,4:4,5:4,6:5,7:5,8:1,9:1,10:2,11:2,12:0,13:0,14:1,15:5,16:2,17:5,18:5,19:5,20:2,21:8,22:4,23:4,24:4,25:4,26:4,27:2,28:2,29:5,30:5,31:5,32:8,33:4,34:4,35:4,36:4,37:2,38:4,39:0,40:2,41:2,42:2,43:2,44:4,45:0,46:0,47:2,48:0,49:2,50:0,51:3,52:2,53:0,54:2,55:1,56:1,57:7,58:7,59:7,60:2,61:7,62:7,63:7,64:7,65:7,66:4,67:0,68:4,69:4,70:4,71:4,72:2,73:4,74:4,75:2,76:2,77:2,78:2,79:6,80:8,81:2,82:4,83:2,84:4,85:2,86:4,87:6,88:4,89:4,90:0,91:3,93:0,94:0,95:0,96:2,97:2,98:2,99:6,100:2,101:3,102:0,103:4,104:0,105:0,106:0,107:0,108:0,109:0,110:2,111:4,112:5,113:5,114:0,115:4,116:4,117:4,118:0,119:1,120:4,121:14,122:2,123:4,124:2,125:3,126:1,127:3,128:3,129:3,130:3,131:3,132:3,133:5,134:4,135:4,136:4,137:2,138:3,139:0,140:0,141:0,142:0,143:2,144:5,145:5,146:5,147:3,148:0,149:3,150:2,151:1,152:2,153:2,154:1,155:4,156:2,157:3,158:2,159:2,160:0,161:4,162:8,163:0,164:2,165:0,166:1,167:2,168:5,169:4,170:8,171:2,172:4,173:4,174:0,175:4,176:4,177:7,178:0,179:2,180:2,181:2,182:5,183:0,184:4,185:4,186:4,187:5,188:5,189:4,190:4,191:5,192:2,193:2,194:2,195:1,196:7,197:0,198:3,199:1,200:4,201:0,202:0,203:0,204:0,205:2,206:2,207:0,208:2,209:7,210:3,211:2,212:4,213:4,214:4,215:7,216:0,217:0,218:0,219:4,220:1,221:3,222:3,223:3,224:4,225:3,226:5,227:4,228:3,229:5,230:0,231:0,233:5,232:2,234:6,235:4,238:6}
TB={0:16-0}
def tb(o): # returns (len, info)
  t=d[o+1];tr=u16(o+2)
  # type, trainer, local id, then pointers
  n={0:2,1:3,2:3,3:1,4:3,5:2,6:4,7:3,8:4,9:2,10:2,11:0,12:2}.get(t)
  if n is None:return None
  return 6+4*n,(t,tr,[P(o+6+4*k) for k in range(n)])
def walk(o,seen=None,lim=4000):
  out=[];st=[o];seen=set() if seen is None else seen;bad=0
  while st and lim:
    p=st.pop()
    while p is not None and p<len(d)-16 and p not in seen and lim:
      lim-=1;seen.add(p);c=d[p]
      if c==0x5C:
        r=tb(p)
        if not r:bad+=1;break
        out.append((p,'battle',r[1][0],r[1][1]));
        for q in r[1][2][2:]:
          if q is not None:st.append(q)
        p+=r[0];continue
      if c not in L:out.append((p,'BAD',c));bad+=1;break
      n=L[c]
      if c in(2,3,12,13):break
      if c==4:st.append(P(p+1))
      elif c==5:p=P(p+1);continue
      elif c in(6,7):st.append(P(p+2))
      elif c in(8,9):out.append((p,'std',d[p+1]))
      elif c==0x1A:out.append((p,'cv',u16(p+1),u16(p+3)))
      elif c==0x16:out.append((p,'setvar',u16(p+1),u16(p+3)))
      elif c in(0x29,0x2A,0x2B):out.append((p,{0x29:'setflag',0x2A:'clearflag',0x2B:'checkflag'}[c],u16(p+1)))
      elif c==0x21:out.append((p,'cmp',u16(p+1),u16(p+3)))
      elif c in(0x44,0x45,0x47):out.append((p,{0x44:'additem',0x45:'removeitem',0x47:'checkitem'}[c],u16(p+1),u16(p+3)))
      elif c==0x79:out.append((p,'givemon',u16(p+1),d[p+3]))
      elif c==0x7A:out.append((p,'giveegg',u16(p+1)))
      elif c==0xB6:out.append((p,'wild',u16(p+1),d[p+3]))
      elif c in(0x86,):out.append((p,'mart',P(p+1)))
      elif c in(0x67,):out.append((p,'msg',P(p+1)))
      elif c==0x0F:out.append((p,'msg',P(p+2)))
      elif c in(0x39,0x3A,0x3B,0x3D,0x3E):out.append((p,'warp',d[p+1],d[p+2]))
      elif c==0x7C:out.append((p,'move',u16(p+1)))
      elif c in(0x23,0x24):out.append((p,'native',u32(p+1)))
      p+=1+n
  return out
def items(ev,o=None):
  r=[]
  for i,e in enumerate(ev):
    if e[1]=='std' and e[2] in(0,1):
      a=[x for x in ev[max(0,i-3):i] if x[1]=='cv' and x[2]==0x8000]
      if a:r.append((e[2],a[-1][3]))
    if e[1]=='additem':r.append((9,e[2]))
  if o and any(x[1]==0x800d for x in r):r=[(1,o['sight'])]
  return r
def events(h):
  e=P(h+4);no,nw,nc,nb=d[e:e+4];po,pw,pc,pb=[P(e+4+4*k) for k in range(4)];r=dict(obj=[],warp=[],coord=[],bg=[],conn=[])
  for i in range(no):
    o=po+24*i;r['obj'].append(dict(lid=d[o],gfx=u16(o+1) if 0 else d[o+1],gfx2=u16(o+2),x=u16(o+4),y=u16(o+6),tt=u16(o+12),sight=u16(o+14),scr=P(o+16),flag=u16(o+20)))
  for i in range(nw):
    o=pw+8*i;r['warp'].append((u16(o),u16(o+2),d[o+5],d[o+7],d[o+6]))
  for i in range(nc):
    o=pc+16*i;r['coord'].append((u16(o),u16(o+2),u16(o+6),u16(o+8),P(o+12)))
  for i in range(nb):
    o=pb+12*i;k=d[o+5]
    r['bg'].append((u16(o),u16(o+2),k,(u16(o+8),u16(o+10)) if k>=7 else P(o+8)))
  c=P(h+12)
  if c:
    n=u32(c);q=P(c+4)
    if q and n<12:
      for i in range(n):r['conn'].append((d[q+12*i],d[q+12*i+8],d[q+12*i+9]))
  return r
def mapscripts(h):
  p=P(h+8);r=[]
  if p is None:return r
  while d[p] and len(r)<10:
    t=d[p];q=P(p+1)
    if q is None:break
    if t in(2,4):
      while u16(q):
        s=P(q+4);r.append((t,(u16(q),u16(q+2)),s));q+=8
        if len(r)>20:break
    else:r.append((t,None,q))
    p+=5
  return r
