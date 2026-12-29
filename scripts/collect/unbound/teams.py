import json,re,os,sys
os.chdir(os.path.expanduser('~/work/ub'));O={}
def col(rows,s,c,lab):
    # s=row index of the name row; label->offset
    v={k:(rows[r][c] if r<len(rows) else '') for k,r in lab.items()}
    return v
def mons(rows,n,cs,L):
    t=[]
    for c in cs:
        g=lambda k:rows[L[k]][c] if k in L and L[k]<len(rows) else ''
        if not rows[n][c]:continue
        t.append(dict(species=rows[n][c],level=g('level'),ability=g('ability'),item=g('item'),moves=[rows[r][c] for r in L['moves']],nature=g('nature'),evs=[g(k) for k in('hp','atk','def','spa','spd','spe')]))
    return t
KEY=[('level',r'^(min|level|max)'),('ability',r'^ability'),('item',r'^held'),('nature',r'^nature'),('hp',r'^hp ev'),('atk',r'^attack ev'),('def',r'^defense ev'),('spa',r'^(special attack|sp atk) ev'),('spd',r'^(special defense|sp def) ev'),('spe',r'^speed ev')]
for d in('vi','vx','vd'):
    for tab in('gym','league','rival','shadow','light','mega','other'):
        R=json.load(open(f'{d}_{tab}.json'));rows=[r for r in R if any(r)]
        meta={};head=None
        for i,r in enumerate(rows):
            a=r[0]
            if a=='' and any('PLAYER' in x for x in r):head=r
            if a.startswith('Name ('):a='Name'
            if a in('Name','Location','Location / Event','Fight Gimmicks','Trainer Items'):
                if a=='Name' or(a=='Location' and tab in('rival',)):meta={}
                meta[a]=r
            if a=='Pokemon Names':
                L={'moves':[]}
                for j in range(i+1,min(i+18,len(rows))):
                    if rows[j][0]=='Pokemon Names':break
                    if rows[j][0]=='Moves':L['moves'].append(j)
                    for k,p in KEY:
                        if re.match(p,rows[j][0],re.I):L.setdefault(k,j)
                top=meta.get('Name') or meta.get('Location') or meta.get('Location / Event') or r
                gs=[];cur=[]
                for c in range(1,len(r)):
                    k=(top[c],head[c] if head else '')
                    if cur and k==cur[0]:cur[1].append(c)
                    else:cur=[k,[c]];gs.append(cur)
                for k,cs in gs:
                    t=mons(rows,i,cs,L)
                    if t:O.setdefault(d,[]).append(dict(tab=tab,name=k[0],who=k[1] if tab=='rival' else '',loc=next((meta[x][cs[0]] for x in('Location','Location / Event') if x in meta),''),gim=meta.get('Fight Gimmicks',['']*99)[cs[0]],lv=rows[L['level']][0],team=t))
    
for d in('insane','expert','difficult','vanilla','rival'):
    R=json.load(open(f'vo_{d}.json'));out=[]
    heads=R[1]
    C=len(R[0])
    # rows with a title: cell value repeated across a group of columns and followed by names 2-3 rows below
    groups=[];cur=None
    for c in range(1,C):
        h=heads[c]
        if h and cur and cur[0]==h and cur[1][-1]==c-1:cur[1].append(c)
        elif h:cur=[h,[c]];groups.append(cur)
        else:cur=None
    for h,cs in groups:
        for i in range(2,len(R)-10):
            v=R[i][cs[0]]
            if v and not re.search(r' x\d( |$)|^\d+$|\[Never',v) and len(cs)>1 and all(R[i][c]==v for c in cs) and v!='default moveset':
                n=next((j for j in range(i+1,i+5) if j<len(R) and any(R[j][c] for c in cs) and not all(R[j][c]==R[j][cs[0]] for c in cs)),None)
                if n is None:continue
                if not re.match(r'\d+$',next((R[n+1][c] for c in cs if R[n+1][c]),'')):continue
                off=dict(level=1,ability=2,item=3,nature=8,hp=10,atk=11,**{'def':12},spa=13,spd=14,spe=15)
                L={k:n+o for k,o in off.items()};L['moves']=[n+4,n+5,n+6,n+7]
                # some blocks drop the empty item row
                nat=R[L['nature']][cs[0]] if L['nature']<len(R) else ''
                t=mons(R,n,cs,L);out.append(dict(tab=h,name=v,who=h if d=='rival' else '',loc='',team=t))
    O['o_'+d]=out
json.dump(O,open('teams.json','w'),ensure_ascii=False)
if __name__=='__main__':
    for k,v in O.items():
        print('==',k,len(v))
        for b in v:
            if k in('vd','o_vanilla','o_rival') :print(' ',b['tab'][:12],'|',b['name'][:60],'|',b['who'][13:],'|',b['loc'][:50],'|',' '.join(f"{m['species']}{m['level']}" for m in b['team'])[:170])
    bad=[(k,b['name'],m['species'],m['nature'],m['evs'],m['level']) for k,v in O.items() for b in v for m in b['team'] if not re.match(r'^[A-Z][a-z]+$',m['nature']) or not m['level'].isdigit() or not all(e.isdigit() for e in m['evs'])]
    print(len(bad),bad[:12])
