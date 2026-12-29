import json,os,re
H=os.path.expanduser('~');o=json.load(open(H+'/work/sinnoh/out.json'));g=json.load(open('/tmp/old/renegade-platinum.json'))
doc=open(H+'/src/r/zh_renegade-platinum-wiki/data/documentation/Item Changes.txt',encoding='utf8').read()
ST=[s['id'] for s in g['splits']];n=lambda s:re.sub('[^a-z0-9]','',s.lower())
def split(x):
    m=x['map']
    if m.startswith('great_marsh'):return 'wake'
    if m.startswith('wayward'):return 'fantina'
    if m.startswith('old_chateau'):return 'gardenia'
    if m.startswith('victory_road'):return 'league'
    return x['from']
SKIP=lambda x:x['map'] in('lake_verity_low_water','lake_acuity_low_water','lake_valor_drained','mt_coronet_iceberg_ruins','iron_island_iron_ruins') or 'STAR_PIECE_1' in x['item'] and 'outside' in x['map'] or 'STAR_PIECE_2' in x['item'] and 'outside' in x['map']
GIFT={('pastoria-city',k) for k in('blue-scarf','green-scarf','pink-scarf','red-scarf','yellow-scarf','macho-brace')}|{('solaceon-town','power-'+k) for k in('anklet','band','belt','bracer','lens','weight')}
out={}
for i in g['items']:
    if not re.search('ground|found here',i['how'],re.I) or (i['area'],i['item']) in GIFT:continue
    a=i['area'];pre=a.replace('-','_')
    line=next((l for l in doc.splitlines() if n(l[:23])==n(i['item'])),'') if i['kind']=='item' else next((l for l in doc.splitlines() if l.lower().startswith(i['item']+':') or l.upper().startswith(i['item'].upper()+' ')),'')
    q=re.search(re.escape(a.replace('-',' '))+r'\s*\((North|South|East|West)\)',line.lower().replace('.',''),re.I)
    sp=[x for x in o if x['map'].startswith(pre+('_'+q[1].lower() if q else '')) and not SKIP(x)]
    hid='idden' in i['how']; same=[x for x in sp if (x['kind']=='hidden')==hid]
    hit=[x for x in same if n(i['item']) in n(x['item'])]; pool=hit or same
    fr=[split(x) for x in pool]
    if not fr: continue
    if None in fr: res='?'
    else: res=ST[max([ST.index(f) for f in fr]+[ST.index(i['from'])])]
    if res=='?' and i['from']!='postgame': print('UNSOLVED',i['item'],a,i['from'])
    if res=='?': continue
    out[f"{i['item']}|{a}|{'h' if hid else 'g'}"]=[res,bool(hit)]
    if res!=i['from']:print(i['item'],a,q[1] if q else '',i['from'],'->',res,'exact' if hit else 'latest')
json.dump(out,open(H+'/work/sinnoh/rp_settle.json','w'),indent=0)
