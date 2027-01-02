"""Where every one-time item of a GBA game is, with the event flag the game sets when it is taken. Only reads the game file.
Usage: python3 -I spots.py <game.gba> <out.json> [where the list of map groups is, hex; FireRed and its hacks: 3526a8, the default]
For a hack that builds that list while it runs (Unbound): scan:<hex> <FireRed.gba>, every map header after that place in the file that is not one of FireRed's own"""
import sys,json,struct
from collections import Counter
rom,out=sys.argv[1:3]
d=open(rom,'rb').read();N=len(d);code=d[0xAC:0xB0].decode()
u8=lambda o:d[o]
u16=lambda o:struct.unpack_from('<H',d,o)[0]
u32=lambda o:struct.unpack_from('<I',d,o)[0]
def P(o):
    if o is None or o<0 or o+4>N:return None
    v=u32(o)-0x8000000
    return v if 0<=v<N else None
# length of each script command
L = {0:0,1:0,2:0,3:0,4:4,5:4,6:5,7:5,8:1,9:1,10:2,11:2,12:0,13:0,14:1,15:5,16:2,17:5,18:5,19:5,20:2,21:8,22:4,23:4,24:4,25:4,26:4,27:2,28:2,29:5,30:5,31:5,32:8,33:4,34:4,35:4,36:4,37:2,38:4,39:0,40:2,41:2,42:2,43:2,44:4,45:0,46:0,47:2,48:0,49:2,50:0,51:3,52:2,53:0,54:2,55:1,56:1}
REST = {57:7,58:7,59:7,60:2,61:7,62:7,63:7,64:7,65:7,66:4,67:0,68:4,69:4,70:4,71:4,72:2,73:4,74:4,75:2,76:2,77:2,78:2,79:6,80:8,81:2,82:4,83:2,84:4,85:2,86:4,87:6,88:4,89:4,90:0,91:3,93:0,94:0,95:0,96:2,97:2,98:2,99:6,100:2,101:3,102:0,103:4,104:0,105:0,106:0,107:0,108:0,109:0,110:2,111:4,112:5,113:5,114:0,115:4,116:4,117:4,118:0,119:1,120:4,121:14,122:2,123:4,124:2,125:3,126:1,127:3,128:3,129:3,130:3,131:3,132:3,133:5,134:4,135:4,136:4,137:2,138:3,139:0,140:0,141:0,142:0,143:2,144:5,145:5,146:5,147:3,148:0,149:3,150:2,151:1,152:2,153:2,154:1,155:4,156:2,157:3,158:2,159:2,160:0,161:4,162:8,163:0,164:2,165:0,166:1,167:2,168:5,169:4,170:8,171:2,172:4,173:4,174:0,175:4,176:4,177:7,178:0,179:2,180:2,181:2,182:5,183:0,184:4,185:4,186:4,187:5,188:5,189:4,190:4,191:5,192:2,193:2,194:2,195:1,196:7,197:0,198:3,199:1,200:4,201:0,202:0,203:0,204:0,205:2,206:2,207:0,208:2,209:7,210:3,211:2,212:4,213:4,214:4,215:7,216:0,217:0,218:0,219:4,220:1,221:3,222:3,223:3,224:4,225:3,226:5,227:4,228:3,229:5,230:0,231:0,233:5,232:2,234:6,235:4,238:6}
L.update(REST)
CS={0:' ',0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xB4:"'",0xB3:"'",0x1B:'e',0xB8:',',0xBA:'/',0x2D:'&',0xF0:':'}
for i in range(26):CS[0xBB+i]=chr(65+i);CS[0xD5+i]=chr(97+i)
for i in range(10):CS[0xA1+i]=str(i)
def T(o,n=24):
    r=''
    for b in d[o:o+n]:
        if b==255:break
        r+=CS.get(b,'~')
    return r
fr=code[:3]=='BPR'
def battle(o):
    n={0:2,1:3,2:3,3:1,4:3,5:2,6:4,7:3,8:4,9:2,10:2,11:0,12:2}.get(d[o+1])
    return None if n is None else(6+4*n,[P(o+6+4*k) for k in range(n)])
def walk(o,lim=3000):
    """every straight run of the script: a list of lists of events"""
    runs=[];st=[o];seen=set()
    while st and lim:
        p=st.pop();run=[]
        while p is not None and p<N-16 and p not in seen and lim:
            lim-=1;seen.add(p);c=d[p]
            if c==0x5C:
                r=battle(p)
                if not r:break
                st+=[q for q in r[1][2:] if q is not None];p+=r[0];continue
            if c not in L or c in(2,3,12,13):break
            if c==4:st.append(P(p+1));run.append(('call',P(p+1)))
            elif c==5:p=P(p+1);continue
            elif c in(6,7):st.append(P(p+2));run.append(('if',))
            elif c in(8,9):run.append(('std',d[p+1]))
            elif c==0x1A:run.append(('copy',u16(p+1),u16(p+3)))
            elif c==0x16:run.append(('copy',u16(p+1),u16(p+3)))
            elif c==0x29:run.append(('setflag',u16(p+1)))
            elif c==0x2B:run.append(('checkflag',u16(p+1)))
            elif c in(0x44,):run.append(('add',u16(p+1),u16(p+3)))
            p+=1+L[c]
        if run:runs.append(run)
    return runs
TEMP=0x20
def G(o):return [x for x in gifts(o) if x[0]<0x4000]
def gifts(o):
    """[(item, qty, flag or None)]: what a script hands over, and the first lasting flag set after it (or before, in the same run)"""
    res=[];runs=walk(o);asked={e[1] for r in runs for e in r if e[0]=='checkflag'}
    for run in runs:
        v={};got=[]
        for i,e in enumerate(run):
            if e[0]=='copy':v[e[1]]=e[2]
            elif e[0]=='std' and e[1] in(0,1,9) and (0<v.get(0x8000,0)<0x2000 or v.get(0x8000,0)>=0x8000):got.append((i,v[0x8000],v.get(0x8001,1),e[1]));v={}
            elif e[0]=='add' and 0<e[1]<0x2000:got.append((i,e[1],e[2],0))
        for k,(i,it,q,s) in enumerate(got):
            after=[e[1] for e in run[i:] if e[0]=='setflag' and e[1]>=TEMP]
            before=[e[1] for e in run[:i] if e[0]=='setflag' and e[1]>=TEMP]
            near=(after[:1] or before[-1:] or [None])[0]
            res.append((it,q,near,s,near in asked))
    return res
scan=int(sys.argv[3][5:],16) if len(sys.argv)>3 and sys.argv[3].startswith('scan:') else None
base=int(sys.argv[3],16) if len(sys.argv)>3 and scan is None else 0x3526A8
def good(h):
    if h is None or h%4 or h+28>N:return False
    l=P(h)
    return l is not None and l+24<N and P(h+4) is not None and 1<=u32(l)<=400 and 1<=u32(l+4)<=400
def header(h):
    """strict test for a map header found by scanning: layout with borders and tiles, tables with a sane number of entries"""
    l=P(h)
    if l is None or l%4 or (P(h+8) is None and u32(h+8)) or l+24>N or not(1<=u32(l)<=300 and 1<=u32(l+4)<=300) or None in(P(l+8),P(l+12),P(l+16),P(l+20)):return False
    e=P(h+4)
    return e is not None and e%4==0 and all(d[e+k]<=(64 if k==0 else 100) and (d[e+k]==0 or P(e+4+4*k) is not None) for k in range(4))
groups=[]
own=open(sys.argv[4],'rb').read() if scan is not None else b''
def unchanged(h):
    e=P(h+4);return own[h:h+28]==d[h:h+28] and own[e:e+20]==d[e:e+20]
if scan is not None:groups=[[h for h in range(scan,N-28,4) if d[h+3] in(8,9) and d[h+7] in(8,9) and d[h+11] in(0,8,9) and header(h) and not unchanged(h)]]
while scan is None and len(groups)<120 and P(base+4*len(groups)) is not None:groups.append(P(base+4*len(groups)))
S=sorted(set(groups+[base])) if scan is None else []
spots=[];maps=0
for g,a in enumerate(groups):
    found=a if scan is not None else None
    lim=next((x for x in S if x>a),a+800) if found is None else 0;n=0
    while n<len(found) if found is not None else a+4*n<lim and P(a+4*n) is not None:
        h=P(a+4*n) if found is None else found[n]
        if not good(h):n+=1;continue
        e=P(h+4);maps+=1;no,nw,nc,nb=d[e:e+4];po,pw,pc,pb=[P(e+4+4*k) for k in range(4)];sec=d[h+20];M=dict(g=g,n=n if found is None else h,sec=sec,floor=struct.unpack('b',d[h+26:h+27])[0] if fr else 0)
        if po is not None:
            for i in range(no):
                q=po+24*i;s=P(q+16)
                if s is None:continue
                fl=u16(q+20)
                for it,qt,f,st,ask in gifts(s):
                    if it>=0x4000:
                        it=u16(q+14);qt=1
                        if not 0<it<0x1000:continue
                    ball=st==1 or (fl and st!=0 and d[q+1]==(92 if fr else 59))
                    spots.append(dict(M,how='ball' if ball else 'gift',item=it,qty=qt,flag=fl if ball and fl else f,own=fl,asked=ask,x=u16(q+4),y=u16(q+6)))
        if pb is not None:
            for i in range(nb):
                q=pb+12*i
                if d[q+5]==7:
                    it=u16(q+8);f=(u8(q+10)+1000) if fr else u16(q+10)+(0x258 if code[:3] in('AXV','AXP') else 0x1F4)
                    spots.append(dict(M,how='hidden',item=it,qty=max(1,d[q+11]&127) if fr else 1,flag=f,x=u16(q),y=u16(q+2)))
                elif d[q+5]<5 and P(q+8) is not None:
                    for it,qt,f,_,ask in G(P(q+8)):spots.append(dict(M,how='sign',item=it,qty=qt,flag=f,asked=ask))
        if pc is not None:
            for i in range(nc):
                s=P(pc+16*i+12)
                if s is not None:
                    for it,qt,f,_,ask in G(s):spots.append(dict(M,how='tile',item=it,qty=qt,flag=f,asked=ask))
        q=P(h+8);k=0
        while q is not None and d[q] and k<10:
            s=P(q+1)
            if s is None:break
            if d[q] in(2,4):
                j=0
                while s+8<N and u16(s) and j<20:
                    if P(s+4) is not None:
                        for it,qt,f,_,ask in G(P(s+4)):spots.append(dict(M,how='event',item=it,qty=qt,flag=f,asked=ask))
                    s+=8;j+=1
            q+=5;k+=1
        n+=1
json.dump(dict(code=code,maps=maps,spots=spots),open(out,'w'))
print(rom,code,'maps',maps,Counter(s['how'] for s in spots),'without a flag',sum(s['flag'] is None for s in spots))
