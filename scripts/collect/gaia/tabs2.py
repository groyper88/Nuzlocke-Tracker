import sys,os;sys.path.insert(0,os.path.expanduser('~/work/gaia'))
from party2 import *
ij=json.load(open(R+'src/data/items.json'));L=ij['items'] if isinstance(ij,dict) else ij
def nm(e):return e.get('english') or e.get('name') or ''
INAME={}
for i,e in enumerate(L):
    a=0x3DB028+44*i
    try:b=enc(nm(e))+b'\xff'
    except Exception:
        b=nm(e).encode()
    b=(b+b'\0'*14)[:14];n=''
    for p,q in zip(b,X[a:a+14]):
        c=p^q
        if c==255:break
        n+=C.get(c,'{%02X}'%c)
    INAME[i]=n
if __name__=='__main__':
    print(len(L),nm(L[13]),{i:INAME[i] for i in(1,13,112,142,178,197,199,204,212,226,230,235,238,248,250,258,267,273,283,347,363) if i in INAME})
    print([INAME[i] for i in range(289,347)])
    # species: base stats, moves
    BS=0x903b80
    for i in(1,25,35,281,700,392):print(i,SP(i),Y[BS+28*i:BS+28*i+28].hex())
    AB=0xa6600d-13;ab=lambda i:s(AB+13*i,13)
    print([ab(i) for i in(1,2,65,100,150,190,200)])
    print([(MVN(i),Y[0x900000+12*i:0x900000+12*i+12].hex()) for i in(1,15,33,85,354,400,600,620)])
    # evolutions: which stride
    q=0xa955ec;print(Y[q-40:q+90].hex())
    k=Y.find(bytes([1,0x21+0]),F0)
