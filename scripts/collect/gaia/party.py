import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from trn import *
pt=open(R+'src/data/trainer_parties.h').read()
CNT={m[1]:m[2].count('.lvl') for m in re.finditer(r'(sParty_\w+)\[\]\s*=\s*\{(.*?)\n\};',pt,re.S)}
def party(i):
    name,fl,ptr,sz,n,pm=TR[i];sz=sz^CNT.get(pm,0);a=int(ptr,16)-0x8000000;fl&=3
    if a<F0:return name,fl,sz,None
    o=[]
    for k in range(sz):
        b=a+k*(16 if fl&1 else 8)
        lv=Y[b+2];sp=u16(b+4);it=u16(b+6) if fl&2 else 0;mv=[u16(b+(8 if fl&2 else 6)+2*j) for j in range(4)] if fl&1 else []
        o.append((SP(sp) if sp<900 else sp,lv,it,[MVN(m) if m<800 else m for m in mv if m]))
    return name,fl,sz,o
if __name__=='__main__':
    for i in(414,415,416,417,418,419,420,421,63,81,281,344,410,411,412,438,500,542,543,544,545,546,562,727,739):print(i,party(i))
    print([(i,TR[i][0]) for i in TR if TR[i][0] in('Lief','Akuto','Coulter','Agem','Maya','Atsushi','Mikel','Nicholi','Rival','Regirock') or 'Rival' in TR[i][4].title()])
