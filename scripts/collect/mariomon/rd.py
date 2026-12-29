import struct,re,html
d=open('/root/roms/mario/m.gba','rb').read();U=struct.unpack_from
cs={0:' ',0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xB4:"'",0xB3:"'",0x1B:'é',0xB8:',',0xBA:'/',0xFE:' ',0xFA:' ',0xFB:' ',0xF0:':',0xB0:'…',0xB1:'"',0xB2:'"',0x2D:'&',0x5C:'(',0x5D:')',0x5B:'%',0xB5:'♂',0xB6:'♀',0x53:'PK',0x54:'MN'}
cs.update({0xBB+i:chr(65+i) for i in range(26)});cs.update({0xD5+i:chr(97+i) for i in range(26)});cs.update({0xA1+i:str(i) for i in range(10)})
inv={v:k for k,v in cs.items() if len(v)==1};inv[' ']=0;inv["'"]=0xB4
def T(o,n=600):
  r='';i=o
  while i<min(len(d),o+n):
    b=d[i]
    if b==255:break
    if b==0xFD:r+='{%02x}'%d[i+1];i+=2;continue
    if b==0xFC:i+=3;continue
    r+=cs.get(b,'·');i+=1
  return r
enc=lambda s:bytes(inv[c] for c in s)
u32=lambda o:U('<I',d,o)[0]
u16=lambda o:U('<H',d,o)[0]
P=lambda o:(lambda v:v-0x8000000 if 0x8000000<=v<0xA000000 else None)(u32(o))
def find(b,m=50):
  r=[];i=d.find(b)
  while i>=0 and len(r)<m:r.append(i);i=d.find(b,i+1)
  return r
def ptrs(o,m=50):return [x for x in find(struct.pack('<I',o+0x8000000),m) if x%4==0]
def sheet(g):
  s=open(f'/root/src/mario/g{g}.html',encoding='utf8').read()
  rows=[[re.sub('<[^>]+>','',html.unescape(c)).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>',r,re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>',s,re.S)]
  return [r for r in rows if any(r)]
