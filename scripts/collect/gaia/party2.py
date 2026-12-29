import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from party import *
_ld=lambda f,p:{m[1]:int(m[2]) for m in re.finditer(r'#define ('+p+r'\w+)\s+(\d+)\b',open(R+'include/constants/'+f).read())}
SPC=_ld('species.h','SPECIES_');MVC=_ld('moves.h','MOVE_')
Z=bytearray(Y);cov=set()
for m in re.finditer(r'(\w+)\s+(sParty_\w+)\[\]\s*=\s*\{(.*?)\n\};',pt,re.S):
    ty,n,b=m.groups();a=SYM.get(n)
    if not a:continue
    a-=0x8000000;o=bytearray();item='Item' in ty and 'NoItem' not in ty;cust='Custom' in ty
    for q in re.finditer(r'\.iv\s*=\s*(\d+),\s*\.lvl\s*=\s*(\d+),\s*\.species\s*=\s*(\w+),(?:\s*\.heldItem\s*=\s*(\w+),)?(?:\s*\.moves\s*=\s*\{([^}]*)\})?',b):
        r=struct.pack('<HBBH',int(q[1]),int(q[2]),0,SPC[q[3]])
        if item:r+=struct.pack('<H',IT.get(q[4],0))
        if cust:r+=struct.pack('<4H',*([MVC.get(x.strip(),0) for x in q[5].split(',')]+[0]*4)[:4])
        r+=b'\0'*(-len(r)%(16 if cust else 8));o+=r
    Z[a:a+len(o)]=bytes(p^q for p,q in zip(o,X[a:]));cov.update(range(a,a+len(o)))
YY=bytes(Z);z16=lambda a:struct.unpack_from('<H',YY,a)[0]
def party(i):
    name,fl,ptr,sz,n,pm=TR[i];sz=sz^CNT.get(pm,0);a=int(ptr,16)-0x8000000;fl&=3
    if a<F0 and a not in cov:return name,fl,sz,None
    o=[]
    for k in range(sz):
        b=a+k*(16 if fl&1 else 8);sp=z16(b+4)
        o.append((SP(sp) if sp<900 else sp,YY[b+2],z16(b+6) if fl&2 else 0,[MVN(m) if m<800 else m for m in[z16(b+(8 if fl&2 else 6)+2*j) for j in range(4)] if m] if fl&1 else []))
    return name,fl,sz,o
