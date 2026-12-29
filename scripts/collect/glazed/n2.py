from n1 import *
from gz import X,G
from van import consts
def table(sym,n,sz):
    a=S[sym];return [(i,X[a+i*sz:a+(i+1)*sz]) for i in range(n)]
sp=consts('include/constants/species.h','SPECIES_');SI={}
for k,v in sp.items():SI.setdefault(v,k[8:])
nm={m[1]:m[2] for m in re.finditer(r'\[SPECIES_(\w+)\]\s*=\s*_\("([^"]*)"\)',open(R+'src/data/text/species_names.h').read())}
def e2(s,n,special={'♀':0xb6,'♂':0xb5,'’':0xb4}):
    b=bytes(special[c] if c in special else R_[c] for c in s)+b'\xff';return b+bytes(n-len(b))
from g3 import R as R_
R_=dict(R_)
def dc(b):
    r=''
    for c in b:
        if c==255:break
        r+={0xb5:'M',0xb6:'F'}.get(c,CH.get(c,'?'))
    return r
if __name__=='__main__':
    o={}
    for i,x in table('gSpeciesNames',412,11):
        if any(x):
            v=nm.get(SI.get(i,''),'?');
            try:b=e2(v,11)
            except KeyError:continue
            o[i]=(v,dc(bytes(p^q for p,q in zip(b,x))))
    print(len(o),list(o.items())[:400])
