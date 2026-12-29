import sys,zlib,zipfile
z=zipfile.ZipFile('/root/src/glazed/g.zip');u=z.read(z.namelist()[0])
import glob
b=bytearray(open(glob.glob('/mnt/project-files/uploads/hearth/b0148200*')[0],'rb').read())
p=4
def v():
    global p
    r=0;s=1
    while 1:
        x=u[p];p+=1;r+=(x&127)*s
        if x&128:return r
        s<<=7;r+=s
ss=v();ts=v();print(u[:4],ss,ts,'src crc',u[-12:-8][::-1].hex(),'dst',u[-8:-4][::-1].hex(),'have',hex(zlib.crc32(b)))
b+=bytes(ts-len(b));o=0;e=len(u)-12;ch=bytearray(ts)
while p<e:
    o+=v()
    while u[p]:
        if o<ts:b[o]^=u[p];ch[o]=1
        o+=1;p+=1
    p+=1;o+=1
open('g.out','wb').write(b);open('g.ch','wb').write(ch);print('changed',sum(ch),'below16M',sum(ch[:1<<24]),'crc',hex(zlib.crc32(b)))
