// Adds the newer games to src/link/tables.json. Run it after link-tables.mjs.
// Number order comes from the official National Dex, move and ability numbers. Item and place name lists are the games' own, as listed in github.com/kwsch/PKHeX.
// Growth rates come from github.com/rh-hideout/pokeemerald-expansion.
// Usage: node scripts/link-tables-extra.mjs <PKHeX> <pokeemerald-expansion> src/link
import {Dex} from '@pkmn/dex'; import fs from 'node:fs'
const [,,hex,exp,out]=process.argv,file=`${out}/tables.json`,T=JSON.parse(fs.readFileSync(file,'utf8'))
const id=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const kebab=s=>s.toLowerCase().replace(/♀/g,'-f').replace(/♂/g,'-m').replace(/é/g,'e').replace(/['’.:,]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const text=f=>fs.readFileSync(`${hex}/PKHeX.Core/Resources/text/${f}`,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)
const places=(f)=>text(f).map((s)=>s.trim()&&!/^[－-]+$|\\x/.test(s)?s.trim().replace(/ \(.*\)$/,''):null)
const byNum=(kind,max)=>{const r=Array(max+1).fill(null);for(const e of Object.keys(Dex.data[kind]).map(k=>Dex[kind==='Species'?'species':kind.toLowerCase()].get(k)))if(e.num>0&&e.num<=max&&!e.forme&&!e.realMove&&!r[e.num]&&!/^(CAP|Custom)$/.test(e.isNonstandard??''))r[e.num]=kebab(e.name);return r}
const conv=raw=>{const e=Dex.items.get(raw);return e.exists?kebab(e.name):kebab(raw)}
const items=text('items/text_Items_en.txt').map((s,i)=>i&&s.trim()&&!/^\?+$/.test(s)?conv(s.trim()):null)
const RATE={MEDIUM_FAST:0,ERRATIC:1,FLUCTUATING:2,MEDIUM_SLOW:3,FAST:4,SLOW:5},growth=[]
for(const f of fs.readdirSync(`${exp}/src/data/pokemon/species_info`).filter(f=>/^gen_/.test(f)))for(const m of fs.readFileSync(`${exp}/src/data/pokemon/species_info/${f}`,'utf8').split(/\n\s*\[SPECIES_/).slice(1)){const g=/growthRate = GROWTH_(\w+)/.exec(m),n=/natDexNum = NATIONAL_DEX_(\w+)/.exec(m);if(!g||!n)continue;const e=Dex.species.get(n[1]);if(e.exists)growth[e.num]??=RATE[g[1]]}
growth[0]=0
const gen=(sp,mv,ab,it,loc)=>({species:byNum('Species',sp),moves:byNum('Moves',mv),abilities:byNum('Abilities',ab),items:items.slice(0,it+1),locations:places(loc),growth:Array.from({length:sp+1},(_,i)=>growth[i]??0),chars:{}})
T.gen5=gen(649,559,164,638,'locations/gen5/text_bw2_00000_en.txt')
T.gen6=gen(721,621,191,775,'locations/gen6/text_xy_00000_en.txt')
T.gen7=gen(807,728,233,959,'locations/gen7/text_sm_00000_en.txt')
T.gen4.locations=places('locations/gen4/text_hgss_00000_en.txt'); T.gen3.locations=places('locations/gen3/text_rsefrlg_00000_en.txt').map((s,i)=>T.gen3.locations[i]??s)
fs.writeFileSync(file,JSON.stringify(T)+'\n')
for(const g of['gen5','gen6','gen7'])console.log(g,Object.entries(T[g]).map(([k,v])=>k+':'+v.length+'/'+(Array.isArray(v)?v.filter(x=>x==null).length:0)).join(' '))
console.log(T.gen4.growth.map((g,i)=>g===T.gen5.growth[i]?0:i).filter(Boolean),T.gen5.moves.map((x,i)=>x?0:i).filter(Boolean),T.gen4.species.map((x,i)=>x===T.gen5.species[i]?0:x+'/'+T.gen5.species[i]).filter(Boolean),T.gen4.items.map((x,i)=>x===T.gen5.items[i]?0:i+x+'/'+T.gen5.items[i]).filter(Boolean).slice(0,30))
