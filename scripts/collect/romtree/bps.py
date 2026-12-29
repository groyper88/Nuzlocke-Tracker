import sys,zlib
d=open(sys.argv[1],'rb').read();p=4
def v():
    global p
    r=0;s=1
    while 1:
        b=d[p];p+=1;r+=(b&127)*s
        if b&128:return r
        s<<=7;r+=s
ss=v();ts=v();m=v();print(d[:4],ss,ts,d[p:p+m]);p+=m
out=bytearray(ts);kn=bytearray(ts);o=0;so=to=0;end=len(d)-12;cnt=[0]*4;srcmap=[]
while p<end:
    x=v();L=(x>>2)+1;a=x&3;cnt[a]+=L
    if a==0:srcmap.append((o,o,L))
    elif a==1:out[o:o+L]=d[p:p+L];kn[o:o+L]=b'\1'*L;p+=L
    else:
        z=v();z=(-1 if z&1 else 1)*(z>>1)
        if a==2:so+=z;srcmap.append((o,so,L));so+=L
        else:
            to+=z
            for i in range(L):out[o+i]=out[to+i];kn[o+i]=kn[to+i]
            to+=L
    o+=L
print(o,cnt,sum(kn),len(srcmap),'src bytes',sum(l for _,_,l in srcmap));print(d[-12:].hex())
open(sys.argv[2],'wb').write(out);open(sys.argv[2]+'.known','wb').write(kn)
