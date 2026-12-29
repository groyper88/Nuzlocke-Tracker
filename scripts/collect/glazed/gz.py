# Glazed 9.1 patch read against what is known of Emerald (symbol addresses and decompiled data)
import sys,json,re,struct;sys.path.insert(0,'/root/work')
from g3 import *
R='/root/src/r/pret_pokeemerald/'
S={}
for l in open('/root/work/ek/em.sym'):
    a=l.split()
    if len(a)==4 and a[0].startswith('08'):S[a[3]]=int(a[0],16)-0x8000000
G=open('/root/work/glazed/g.out','rb').read();C=open('/root/work/glazed/g.ch','rb').read()
import glob
base=open(glob.glob('/mnt/project-files/uploads/hearth/b0148200*')[0],'rb').read()
X=bytes(a^b for a,b in zip(G[:1<<24],base)) # the patch itself
VEND=0xE3CF64
def u8s(o,n,van=None):
    """n bytes at o: exact above 16 MB and past Emerald's end, else the patch over the given Emerald bytes"""
    if o>=1<<24:return G[o:o+n]
    if van is None:
        if o>=VEND:return bytes(x^255 for x in X[o:o+n])
        return None
    return bytes(x^y for x,y in zip(X[o:o+n],van))
def u32(b,i=0):return struct.unpack_from('<I',b,i)[0]
def u16(b,i=0):return struct.unpack_from('<H',b,i)[0]
P=lambda v:v-0x8000000 if 0x8000000<=v<0xA000000 else None
p4=lambda n:struct.pack('<I',S[n]+0x8000000)
