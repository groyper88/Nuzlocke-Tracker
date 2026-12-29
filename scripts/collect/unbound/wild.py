import re,subprocess,json,os,sys
src=open(os.path.expanduser('~/work/ubgrid.py')).read().split('def go')[0];exec(src)
def grid(i,g):
    h=subprocess.run(['curl','-sSL','-m','60','https://docs.google.com/spreadsheets/d/%s/htmlview/sheet?headers=true&gid=%s'%(i,g)],capture_output=True).stdout.decode('utf8','replace')
    p=P();p.feed(h);R=max(r for r,_ in p.g)+1;C=max(c for _,c in p.g)+1
    return [[p.g.get((r,c),('',0)) for c in range(C)] for r in range(R)]
I='1PyGm-yrit5Ow6cns2tBA9VEMwLVMzn3YhDRipABjLUM'
json.dump({str(g):grid(I,g) for g in(897380238,115905588)},open(os.path.expanduser('~/work/ub/wild.json'),'w'),ensure_ascii=False)
