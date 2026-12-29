"""PokeAPI encounter CSVs -> JSON. Usage: python3 -I pokeapi_enc.py <csv dir> <version> <out.json>"""
import csv,json,sys
D,V,OUT=sys.argv[1:4]
R=lambda f:list(csv.DictReader(open(f'{D}/{f}.csv',encoding='utf-8')))
ver={r['identifier']:r['id'] for r in R('versions')}[V]
meth={r['id']:r['identifier'] for r in R('encounter_methods')}
slot={r['id']:r for r in R('encounter_slots')}
loc={r['id']:r['identifier'] for r in R('locations')}
area={r['id']:(loc.get(r['location_id']),r['identifier']) for r in R('location_areas')}
pk={r['id']:(r['identifier'],int(r['species_id'])) for r in R('pokemon')}
cv={r['id']:r['identifier'] for r in R('encounter_condition_values')}
cond={}
for r in R('encounter_condition_value_map'):cond.setdefault(r['encounter_id'],[]).append(cv[r['encounter_condition_value_id']])
out=[]
for r in R('encounters'):
    if r['version_id']!=ver:continue
    s=slot[r['encounter_slot_id']];a=area.get(r['location_area_id'],('?','?'))
    out.append(dict(loc=a[0],sub=a[1],method=meth[s['encounter_method_id']],mon=pk[r['pokemon_id']][0],rate=int(s['rarity'] or 0),slot=s['slot'],min=int(r['min_level']),max=int(r['max_level']),cond=cond.get(r['id'],[])))
json.dump(out,open(OUT,'w'));print(V,len(out))
