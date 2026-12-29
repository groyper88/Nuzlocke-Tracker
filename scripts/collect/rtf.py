# minimal RTF to text: pictures and control words dropped
import re,sys
s=open(sys.argv[1],encoding='latin1').read()
s=re.sub(r"(?:[0-9a-fA-F]{60,}\s*)+",'',s)
o=[];st=[];skip=False;i=0;n=len(s)
rx=re.compile(r"\\([a-zA-Z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\(.)|([{}])|([^\\{}\r\n]+)|[\r\n]+",re.S)
for m in rx.finditer(s):
    if m[5]=='{':st.append(skip);continue
    if m[5]=='}':skip=st.pop() if st else False;continue
    if m[1] in('pict','fonttbl','colortbl','stylesheet','info','listtable','listoverridetable','themedata','datastore','latentstyles','rsidtbl','generator','colorschememapping'):skip=True;continue
    if m[4]=='*':skip=True;continue
    if skip:continue
    if m[1] in('par','line','row'):o.append('\n')
    elif m[1] in('tab','cell'):o.append('\t')
    elif m[1]=='u' and m[2]:o.append(chr(int(m[2])%65536))
    elif m[1]=='rquote':o.append("'")
    elif m[3]:o.append(bytes.fromhex(m[3]).decode('cp1252','replace'))
    elif m[4]:o.append(m[4] if m[4] in '\\{}' else ' ')
    elif m[6]:o.append(m[6])
open(sys.argv[2],'w').write(''.join(o))
