from n2 import *
SPN={i:dc(e2(nm.get(SI.get(i,''),'?'),11)) if True else '' for i in range(412) if nm.get(SI.get(i,''))}
for i,x in table('gSpeciesNames',412,11):
    if any(x):SPN[i]=dc(bytes(p^q for p,q in zip(e2(nm.get(SI.get(i,''),'?'),11),x)))
# wild table
def hdrs(o):
    r=[]
    while o+20<len(D) and not(D[o]==255 and D[o+1]==255):
        if D[o]>33 or u16(o+2)!=0:return None
        ps=[P(o+4+4*k) for k in range(4)]
        if any(u32(o+4+4*k) and ps[k] is None for k in range(4)):return None
        r.append((D[o],D[o+1],ps));o+=20
    return r
c=[]
i=VEND=0xE3CF64
best=None
for o in range(0xE3CF64&~3,len(D)-400,4):
    if D[o]<=33 and D[o+2]==0 and D[o+3]==0 and D[o+7] in(8,9) or (D[o]<=33 and u32(o+4)==0 and D[o+11]in(8,9)):
        if D[o+20]<=33 and D[o+22]==0 and D[o+23]==0 and (D[o+27] in(0,8,9)):
            h=hdrs(o)
            if h and len(h)>30 and (not best or len(h)>len(best[1])):best=(o,h)
print(hex(best[0]),len(best[1]))
W=[]
for g,n,ps in best[1]:
    m={'map':(g,n)}
    for k,(t,c) in enumerate((('land',12),('water',5),('rock',5),('fish',10))):
        if ps[k] is None:continue
        q=P(ps[k]+4) if KN[ps[k]+4] else None
        if q is None or not all(KN[q:q+4*c]):m[t]='unknown '+hex(ps[k]);continue
        m[t]=(D[ps[k]],[(D[q+4*i],D[q+4*i+1],u16(q+4*i+2)) for i in range(c)])
    W.append(m)
json.dump(W,open('wild.json','w'));json.dump(SPN,open('sp.json','w'))
print(sum(isinstance(v,str) for m in W for v in m.values()),[(m['map'],[(a,b,SPN.get(s)) for a,b,s in m['land'][1]]) for m in W if 'land' in m and not isinstance(m['land'],str)][:3])
