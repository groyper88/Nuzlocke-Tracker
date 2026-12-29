# Unbound trainer sheets -> normalized teams. Reads the HTML as data only.
import re,subprocess,json,sys
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
D=dict(vi='1pLTQKQkWTnSkev4_kcjHbY0AkBujbTUDybxXFNZ_aVY',vx='1yl1AXKfarFb8_8-iF8We9zmLB135kxJ82yOGQDoMHOs',vd='1_HF-bxEfamTW8S3q7tLjHWWPjo9E1QLS5dtMIhJHoeY',vo='1k8hAxAkyr4psjULstyVQAjF0EouKehwRNhz4Cu9hFbE')
T=dict(gym=707456878,league=702503872,rival=1758032880,shadow=1997196398,light=2114438586,mega=312677232,other=1839373825)
class P(HTMLParser):
    def __init__(s):super().__init__();s.r=-1;s.g={};s.c=None
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=='tr':s.r+=1;s.col=0
        if t=='td':
            while (s.r,s.col) in s.g:s.col+=1
            s.c='';s.sp=(int(a.get('rowspan') or 1),int(a.get('colspan') or 1))
        if t=='br' and s.c is not None:s.c+=' '
    def handle_endtag(s,t):
        if t=='td' and s.c is not None:
            for i in range(s.sp[0]):
                for j in range(s.sp[1]):s.g[s.r+i,s.col+j]=(re.sub(r'\s+',' ',s.c).strip(),i==0 and j==0)
            s.col+=s.sp[1];s.c=None
    def handle_data(s,d):
        if s.c is not None:s.c+=d
def go(j):
    k,n,g=j;h=subprocess.run(['curl','-sSL','-m','60','https://docs.google.com/spreadsheets/d/%s/htmlview/sheet?headers=true&gid=%s'%(D[k],g)],capture_output=True).stdout.decode('utf8','replace')
    p=P();p.feed(h);R=max(r for r,_ in p.g)+1;C=max(c for _,c in p.g)+1
    rows=[[p.g.get((r,c),('',0))[0] for c in range(C)] for r in range(R)]
    json.dump(rows,open('%s_%s.json'%(k,n),'w'),ensure_ascii=False);return k,n,R,C
J=[(k,n,g) for k in('vi','vx','vd') for n,g in T.items()]+[('vo','insane',2123858185),('vo','expert',1557753331),('vo','difficult',1774684216),('vo','vanilla',700160977),('vo','rival',1047980522)]
with ThreadPoolExecutor(8) as e:
    for x in e.map(go,J):print(*x)
