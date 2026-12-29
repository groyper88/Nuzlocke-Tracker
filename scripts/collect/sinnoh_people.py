"""Items and Pokémon handed over by people, from the map scripts. python3 -I sinnoh_people.py <pokeplatinum> <pt.json> <out.json>"""
import json,os,re,sys
R,PT,OUT=sys.argv[1:4];M=R+'/res/field/maps/';o=json.load(open(PT));out=[]
def parse(t):
    L={};cur=None
    for l in t.splitlines():
        m=re.match(r'(\w+):',l)
        if m:
            if cur and not re.match(r'\s*(End|Return|GoTo\s)',(L[cur] or [''])[-1]): L[cur].append('    GoTo '+m[1])
            cur=m[1];L[cur]=[]
        elif cur and l.strip(): L[cur].append(l)
    return L
for d,v in o['maps'].items():
    f=M+d+'/scripts.s'
    if not os.path.exists(f):continue
    T=open(f,encoding='utf8').read();L=parse(T);seen={}
    entry={}
    for p in v['people']:
        s=str(p['script'])
        if s in L: entry.setdefault(s,(p['from'],p['gfx'][14:],p['flag']))
    for s in re.findall(r'ScriptEntry (\w+)',T): entry.setdefault(s,(None,'',''))
    for s,(fr,gfx,flag) in entry.items():
        q=[(s,())];vis=set()
        while q:
            a,c=q.pop(0)
            if a in vis or a not in L:continue
            vis.add(a);last=None
            for l in L[a]:
                m=re.search(r'\b(GoTo\w*|Call\w*)\s+(.*?)(\w+)$',l.rstrip())
                cond=c
                if m and m[3] in L:
                    cc=(m[1]+' '+m[2]).strip(' ,')
                    q.append((m[3],c+((cc,) if cc not in('GoTo','Call') else ())))
                    if 'If' in m[1]: c=c+('not '+cc,)
                m=re.search(r'SetVar VAR_0x800[48], (ITEM_\w+)',l) or re.search(r'AddItem (ITEM_\w+)',l)
                if m: seen.setdefault((m[1],s),dict(map=d,item=m[1],script=s,gfx=gfx,flag=flag,first=v['first'],opens=v['opens'],cond=[x for x in c if re.search('FLAG|BADGE|VAR_[A-Z]{3}|SPECIES|ITEM',x)],**{'from':fr}))
                m=re.search(r'(GivePokemon|GiveEgg|StartWildBattle|StartLegendaryBattle|StartFatefulEncounter|InitNPCTrade) (\w+)(?:, (\d+))?',l)
                if m: seen.setdefault((m[2],s),dict(map=d,mon=m[2],how=m[1],level=m[3],script=s,gfx=gfx,flag=flag,first=v['first'],opens=v['opens'],cond=[x for x in c if re.search('FLAG|BADGE|VAR_[A-Z]{3}|SPECIES|ITEM',x)],**{'from':fr}))
    byitem={}
    for (it,s),r in seen.items():
        if it not in byitem or (byitem[it]['from'] is None and r['from']):byitem[it]=r
    out+=byitem.values()
json.dump(out,open(OUT,'w'),indent=0)
for r in out:print(r.get('item',r.get('mon'))[:28],'|',r['map'],r['first'],r['from'],'|',r['script'].split('_',1)[-1][:32],'|',[x.replace('GoToIf','').replace('CallIf','C:')[:52] for x in r['cond'][-3:]])
