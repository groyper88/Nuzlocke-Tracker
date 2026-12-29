import zipfile,sys,os
z=zipfile.ZipFile('/mnt/user-data/uploads/2515b346-pokemon_gaia_v3.2.zip')
d=z.read('pokemon_gaia_v3.2.ups');p=4
print(z.read('README.txt').decode('latin1')[:2500]);print(d[:4])
def vi():
    global p
    r=0;s=1
    while 1:
        b=d[p];p+=1;r+=(b&0x7f)*s
        if b&0x80:return r
        s<<=7;r+=s
a=vi();b=vi();print(hex(a),hex(b))
x=bytearray(b);o=0;end=len(d)-12;n=0
while p<end:
    o+=vi();j=d.index(b'\0',p);x[o:o+j-p]=d[p:j];o+=j-p+1;p=j+1;n+=1
print('hunks',n,'nonzero <16M',sum(1 for c in x[:a] if c),'above',sum(1 for c in x[a:] if c))
open(os.path.expanduser('~/work/gaia/xor.bin'),'wb').write(x)
