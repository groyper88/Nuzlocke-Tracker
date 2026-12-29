import os,struct
H=os.path.expanduser('~');X=open(H+'/work/gaia/xor.bin','rb').read()
F0=0x71A240
Y=bytearray(X);Y[F0:0x1000000]=bytes(b^0xFF for b in X[F0:0x1000000]);Y=bytes(Y)  # free space in the base game is FF
u32=lambda a:struct.unpack_from('<I',Y,a)[0]
u16=lambda a:struct.unpack_from('<H',Y,a)[0]
C={0x2D:'&',0:' ',0xB4:"'",0xAE:'-',0xAD:'.',0xAB:'!',0xAC:'?',0xB8:',',0x1B:'é',0xF0:':',0xFE:'\n',0xFA:'\n',0xFB:'\n',0xB5:'♂',0xB6:'♀',0xBA:'/',0x5C:'(',0x5D:')'}
for i in range(26):C[0xBB+i]=chr(65+i);C[0xD5+i]=chr(97+i)
for i in range(10):C[0xA1+i]=str(i)
def s(a,n=999):
    o='';
    for i in range(n):
        b=Y[a+i]
        if b==255:break
        o+=C.get(b,'{%02X}'%b)
    return o
SYM={}
for l in open(H+'/src/r/pret_pokefirered-symbols/pokefirered.sym'):
    a=l.split()
    if len(a)==4:SYM.setdefault(a[3],int(a[0],16))
def litptr(name):
    """new address of a base table: any literal in the untouched half that pointed at it and was changed the same way"""
    import collections
    base=SYM[name];r=collections.Counter()
    for a in range(0,0x200000,4):
        v=struct.unpack_from('<I',X,a)[0]
        if v and v>>25<<25 in(0,0x2000000):
            t=v^base
            if 0x8000000+F0<=t<0xA000000:r[t]+=1
    return r.most_common(4)
def ptrs(a,n):return [u32(a+4*i) for i in range(n)]
