import sys,os,io,contextlib;sys.path.insert(0,os.path.expanduser('~/work/gaia'))
from rom import *
def enc(t):return bytes(next(k for k,v in C.items() if v==c and k not in(0xFA,0xFB)) for c in t)
def fa(t,lim=8):
    z=[];q=F0
    while (q:=Y.find(enc(t)+b'\xff',q+1))>=0 and len(z)<lim:z.append(q)
    return z
if __name__=='__main__':
    for t in('Pound','Karate Chop','Magic Shine','Overgrow','Stench','Drizzle','Fernando','Aria','Vernon','Richter','Herschel','Nicola','Morgana','Sid','Master Ball','Potion','Sharpedonite','Normal','Fairy'):print(t,[hex(x) for x in fa(t)])
    k=Y.find(bytes([4,0,16,0,2,0]),0x900000);print()
    # evolution table: Bulbasaur entry (method 4, level 16, species 2)
    q=F0;z=[]
    while (q:=Y.find(bytes([4,0,16,0,2,0]),q+1))>=0:z.append(hex(q))
    print('evo',z[:5])
