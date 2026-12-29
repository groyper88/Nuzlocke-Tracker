"""Items and Pokemon handed over by people in HeartGold/SoulSilver, from the map scripts.
python3 -I johto_people.py <pokeheartgold> <hw.json> <out.json>"""
import json,re,sys,glob,os
R,HW,OUT=sys.argv[1:4];o=json.load(open(HW));out=[]
ITEM={int(b):a for a,b in re.findall(r'#define (ITEM_\w+)\s+(\d+)',open(R+'/include/constants/items.h').read())}
MON=r'(GiveMon|GiveEgg|GiveTogepiEgg|GiveLoanMon|WildBattle\w*|\w*WildBattle\w*|LoadNPCTrade|CreateRoamer|GiveSpikyEarPichu|\w*GiveStarter\w*)\b\s*(.*)'
for d,v in o['maps'].items():
    f=glob.glob(f'{R}/files/fielddata/script/scr_seq/scr_seq_*_{v["zone"]}.s')
    if not f:continue
    L={};cur=None
    for l in open(f[0],encoding='utf8'):
        m=re.match(r'(\w+):',l)
        if m:
            if cur and not re.match(r'\s*(End|Return|GoTo)\b',(L[cur] or [''])[-1]):L[cur].append('\tGoTo '+m[1])
            cur=m[1];L[cur]=[]
        elif cur and l.strip():L[cur].append(l.rstrip())
    entry={}
    for p in v['people']:
        s=re.sub(r'^_EV_|\s*\+.*','',str(p['script']))
        if s in L and (s not in entry or entry[s][0] is None):entry[s]=(p['from'],p['gfx'],p['flag'])
    for s in re.findall(r'ScrDef (\w+)',open(f[0]).read()):entry.setdefault(s,(None,'',''))
    seen={}
    for s,(fr,gfx,flag) in entry.items():
        q=[(s,())];vis=set()
        while q:
            a,c=q.pop(0)
            if a in vis or a not in L:continue
            vis.add(a);var=None
            for l in L[a]:
                t=l.strip();cond=c
                m=re.match(r'(GoTo\w*|Call\w*|Case)\s+(.*?)(\w+)$',t)
                if m and m[3] in L:
                    cc=(m[1]+' '+m[2]).strip(' ,')
                    if var and re.search('Eq|Ne|Ge|Lt|Gt|Le',m[1]):cc+=' '+var
                    q.append((m[3],c+((cc,) if cc not in('GoTo','Call') else ())))
                    if 'If' in m[1] and 'NoItemSpace' not in m[1]:c=c+('not '+cc,)
                if t.startswith('Compare'):var=t[8:]
                if t.startswith('CheckBadge'):var=t
                g=re.match(r'(GiveItem\w*|GoToIfNoItemSpace)\s+(ITEM_\w+)',t) or re.match(r'(SetVar) VAR_SPECIAL_x8004, (ITEM_\w+|\d+)$',t)
                key=None
                if g:
                    it=g[2]
                    if it.isdigit():it=ITEM.get(int(it)) if int(it)>40 or 'std_obtain' in ' '.join(L[a]) else None
                    if it:key=it;r=dict(item=it)
                g=re.match(MON,t)
                if g:key=g[1]+g[2];r=dict(mon=g[2],how=g[1])
                if key and (key,s) not in seen:seen[key,s]=dict(map=d,**r,script=s,gfx=gfx,flag=flag,first=v['first'],cond=[x for x in c if re.search('FLAG|BADGE|VAR_|SPECIES|ITEM',x) and 'SPECIAL_RESULT, 255' not in x],**{'from':fr})
    by={}
    for (k,s),r in seen.items():
        if k not in by or (by[k]['from'] is None and r['from']):by[k]=r
    out+=by.values()
json.dump(out,open(OUT,'w'),indent=0)
for r in out:print((r.get('item') or r['how']+' '+r['mon'])[:60].replace('ITEM_',''),'|',r['map'],r['first'],r['from'] if r['from']!=r['first'] else '','|',r['script'][8:],'|',[x.replace('GoToIf','').replace('VAR_','').replace('FLAG_','')[:40] for x in r['cond'][-3:]])
