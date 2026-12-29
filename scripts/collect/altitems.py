# HTML tables -> JSON: {region:{page:{name,utility:{game:[..]},items:{caption:[[item,loc,note]]},static:[..]}}}
import re,os,json,html,sys
from html.parser import HTMLParser
b=os.path.expanduser('~/src/r/alt/Main-Series/')
def strip(x):return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip()
out={}
for r in ['Kanto','Johto','Hoenn','Sinnoh','Unova','Kalos']:
    d=b+r+'-Locations/';out[r]={}
    for f in sorted(os.listdir(d)):
        if not f.endswith('.html') or f=='index.html':continue
        t=open(d+f,encoding='utf8',errors='replace').read()
        o={'items':{},'util':[],'static':{}}
        for m in re.finditer(r'Utility:([\s\S]*?)</(?:p|ul|div)>',t):o['util'].append(strip(m.group(1)))
        for m in re.finditer(r'<table[\s\S]*?</table>',t):
            T=m.group(0);cap=re.search(r'<caption[^>]*>([\s\S]*?)</caption>',T);cap=strip(cap.group(1)) if cap else ''
            head=[strip(x) for x in re.findall(r'<th[^>]*>([\s\S]*?)</th>',T)]
            rows=[]
            for tr in re.findall(r'<tr[^>]*>([\s\S]*?)</tr>',T):
                c=[strip(x) for x in re.findall(r'<td[^>]*>([\s\S]*?)</td>',tr)]
                if c:rows.append(c)
            if head[:1]==['Item'] or cap.endswith('Items'):o['items'].setdefault(cap,[]).append({'head':head,'rows':rows})
            elif head and head[0] in("Pokémon","Player's Pokémon"):
                h=re.findall(r'<h4[^>]*>([^<]*)</h4>',t[:m.start()]);o['static'].setdefault((h or ['?'])[-1],[]).append({'cap':cap,'head':head,'rows':rows,'game':(re.findall(r'<div class="tabcontent[^>]*id="([^"]+)"|class="(bw|b2w2|hgss|gsc|rse|oras|dppt|bdsp|frlg|rby|xy)\b',t[:m.start()]) or [''])[-1]})
        out[r][f[:-5]]=o
json.dump(out,open(os.path.expanduser('~/work/alt.json'),'w'),ensure_ascii=False)
print({r:len(v) for r,v in out.items()})
