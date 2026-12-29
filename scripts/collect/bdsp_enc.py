"""Brilliant Diamond/Shining Pearl wild tables in the shape dp_convert.py gives, so sinnoh.mjs can time them.
python3 -I bdsp_enc.py <pokediamond> <EncounterTableGenerator> <dp.json> <out.json>
The remakes keep the order of the original encounter files, so table number i belongs to map file i."""
import json,re,struct,sys,collections
R,A,DP,OUT=sys.argv[1:5];A+='/Gen8/bdsp/'
SPEC={}
for l in open(R+'/include/constants/species.h'):
    m=re.match(r'#define (SPECIES_\w+)\s+(\d+)',l)
    if m and int(m[2])<494:SPEC[int(m[2])]=m[1]
src=open(R+'/arm9/src/map_header.c').read();src=src[src.index('sMapHeaders[]'):]
idx=[]
for m in re.finditer(r'^    \{ (.*?) \}, // (MAP_\w+)$',src,re.M):
    q=[re.search(k+r'_narc_(\d+)_bin',m[1]) for k in('d_enc_data','p_enc_data')];idx.append([int(x[1]) if x else None for x in q])
d=json.load(open(DP));assert len(idx)==len(d['maps']),(len(idx),len(d['maps']))
AREA={l['labelName']:''.join(w['str'] for w in l['wordDataArray']) for l in json.load(open(A+'english_dp_fld_areaname.json'))['labelDataArray']}
Z={z['ZoneID']:AREA.get(z['PokePlaceName']) for z in json.load(open(A+'MapInfo.json'))['ZoneData']}
T={v:json.load(open(A+f'FieldEncountTable_{v}.json'))['table'] for v in'dp'};same=tot=0;names=[]
W=dict(surf=('encRate_wat','water_mons'),old=('encRate_turi_boro','boro_mons'),good=('encRate_turi_ii','ii_mons'),super=('encRate_sugoi','sugoi_mons'))
N=lambda x:SPEC[x['monsNo']]
for m,ix in zip(d['maps'],idx):
    for v,i in zip('dp',ix):
        if i is None or v not in m['enc']:continue
        b=T[v][i];o=m['enc'][v];r=dict(rate=b['encRate_gr'],land=[(x['maxlv'],N(x)) for x in b['ground_mons']],swarm=[N(x) for x in b['tairyo']],day=[N(x) for x in b['day']],night=[N(x) for x in b['night']],radar=[N(x) for x in b['swayGrass']])
        r['w']={k:dict(rate=b[a],mons=[(x['minlv'],x['maxlv'],N(x)) for x in b[c]]) for k,(a,c) in W.items()}
        r['w']['rock']=o['w']['rock'];tot+=1;same+=sum(a[1]==b2[1] for a,b2 in zip(o['land'],r['land']))/12;names.append((m['d'],Z.get(b['zoneID'])));m['enc'][v]=r
json.dump(d,open(OUT,'w'));print(tot,'tables, share of slots with the same species as Diamond/Pearl',round(same/tot,2))
bad=[x for x in names if x[1] and re.sub(r'\W','',x[1].lower())[:6]!=x[0].replace('_','')[:6]];print(sorted(set(bad))[:40])
