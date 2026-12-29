// Run & Bun: adds every item lying around, hidden, given or sold in 1.07. Run after rnb.mjs.
// The game file is read by romtree/ (patch -> maps, objects and scripts in the layout of pret/pokeemerald), then walked by solver.py.
import fs from 'node:fs'
import {HOME,norm,write,problems,it,Dex} from './lib.mjs'
import {objects} from './maps.mjs'
const g=JSON.parse(fs.readFileSync('data/games/run-and-bun.json')),f=JSON.parse(fs.readFileSync(HOME+'/work/hoenn/rnb.json')),S=g.splits.map(s=>s.id),late=(...a)=>a.reduce((x,y)=>S.indexOf(x)>=S.indexOf(y)?x:y)
g.items=g.items.filter(i=>!i.rom)
const tmMoves=Object.fromEntries(g.items.filter(i=>i.move).map(i=>[i.item.toUpperCase(),i.move]))
const o=objects(f.filter(r=>!/ContestHall|SSTidal|TrainerHill|BattlePyramid|Underwater_SeaFloor/.test(r.name)),{tmMoves,dropItem:b=>/HEART_SCALE|DEVON_PARTS|DEVON_RADAR|KEY_TO_ROOM|^CASE$|^N\d|^NONE$|^LUXURY_BALL$/.test(b)}),key=i=>i.item+'|'+i.area
const old=new Map(g.items.map(i=>[key(i),i])),grp={},first={}
for(const a of g.areas)for(const p of a.pools)if(p.method!=='super-rod')first[a.id]=first[a.id]?(S.indexOf(p.from)<S.indexOf(first[a.id])?p.from:first[a.id]):p.from
for(const i of g.items)first[i.area]=first[i.area]&&S.indexOf(first[i.area])<=S.indexOf(i.from)?first[i.area]:i.from
const early=(a,b)=>S.indexOf(a)<=S.indexOf(b)?a:b,rq=i=>i.requires.filter(r=>!/^badge/.test(r)).sort().join(),gk=i=>i.area+'|'+i.from+'|'+rq(i)
for(const i of o.items){const q=old.get(key(i));if(q&&i.kind!=='mart'){const k=gk(i);grp[k]=grp[k]?early(grp[k],q.from):q.from}}
const MAP={roxanne:'brawly',brawly:'brawly',wattson:'brawly',flannery:'flannery',norman:'flannery',winona:'winona',tateliza:'tateliza',juan:'juan',league:'league',postgame:'postgame'}
const NEED={'hm-cut':'roxanne','hm-rock-smash':'wattson','bike':'wattson','hm-strength':'flannery','hm-surf':'winona','hm-dive':'juan','hm-waterfall':'league','hm-flash':'brawly'}
const EM={'hm-cut':'brawly','hm-rock-smash':'flannery','bike':'flannery','hm-strength':'norman','hm-surf':'winona','hm-dive':'juan','hm-waterfall':'league'},EO=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','juan','league','postgame']
// Where the location guide has an item with the same way in, its split counts; else the split the area opens and the moves it takes
const WEST=/^(rusturf-tunnel|route-117|verdanturf-town|route-116)$/,FIX={'endless-candy':'brawly','repellent':'brawly','poke-ball':'brawly','mega-ring':'winona','amulet-coin':'norman','leftovers':'winona'}
const place=i=>{if(FIX[i.item])return FIX[i.item];if(i.area==='desert-underpass')return'flannery'
 if(grp[gk(i)])return grp[gk(i)];const need=i.requires.filter(r=>!(WEST.test(i.area)&&r==='hm-strength')),byNeed=i.requires.some(r=>EO.indexOf(EM[r])>=EO.indexOf(i.from))
 return late(first[i.area]??'brawly',byNeed?'brawly':MAP[i.from],...need.map(r=>NEED[r]).filter(Boolean),'brawly')}
if(process.argv[2]==='pools')console.log(o.pools.map(p=>[p.area,p.pool.method,p.pool.from,p.pool.mons.map(m=>m.species+' '+m.min).join(),p.pool.note].join(' ')).join('\n'))
else if(process.argv[2]){for(const i of o.items){const q=old.get(key(i));if(q&&place(i)!==q.from)console.log(key(i),i.from,i.requires.join(),'->',place(i),'guide',q.from)}
 for(const i of o.items)if(!old.has(key(i)))console.log('new',place(i),key(i),i.how,i.requires.join(),i.confidence)}
let n=0;for(const i of o.items){if(old.has(key(i)))continue;if(!Dex.items.get(norm(i.item)).exists&&i.kind==='item'&&!/shard|pearl|dust|piece|nugget|candy|up$|repel|potion|revive|heal|ether|elixir|mulch|mushroom/.test(i.item))console.log('name?',i.item)
 if(i.area==='desert-underpass')i.how='On the ground';if(i.item==='poke-ball')continue
 const NM={protectivepad:'protective-pads','h-duty-boots':'heavy-duty-boots',protectivepads:'protective-pads'};i.item=NM[i.item]??i.item.replace(/^expcandy-/,'exp-candy-').replace(/^(\w+)feather$/,'$1-feather').replace('dynamaxcandy','dynamax-candy');if(old.has(key(i)))continue
 g.items.push({...i,from:place(i),requires:i.requires.filter(r=>!/^badge/.test(r)&&!(WEST.test(i.area)&&r==='hm-strength'))});n++
 if(!g.areas.some(a=>a.id===i.area))g.areas.push({id:i.area,name:i.area.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),pools:[]})}
// ---- gifts, fixed encounters and prizes, with the levels in the game file
const A=id=>g.areas.find(a=>a.id===id)??(g.areas.push({id,name:id.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),pools:[]}),g.areas.at(-1))
const pool=(area,method,from,list,note,requires=[])=>A(area).pools.push({method,from,requires,separateCatch:true,mons:list.map(([species,l])=>({species,rate:null,min:l,max:l})),confidence:'verified',...(note?{note}:{})})
for(const a of g.areas)a.pools=a.pools.filter(p=>!['egg','gift','static','fossil','game-corner'].includes(p.method))
const at=(l,...n)=>n.map(x=>[x,l])
pool('lavaridge-town','egg','flannery',at(null,'treecko','torchic','mudkip'),'Egg from the old lady, one of the three')
pool('rustboro-city','fossil','flannery',at(20,'omanyte','kabuto','aerodactyl','lileep','anorith','cranidos','shieldon','tirtouga','archen','tyrunt','amaura'),'Devon Corp 2F, the fossils lie in the Desert Underpass')
pool('mauville-city','game-corner','wattson',at(20,'smoochum','elekid','magby','tauros','miltank','throh','sawk','pinsir','heracross','larvitar','beldum','dratini','bagon','deino','gible','goomy','jangmo-o','dreepy','mew','celebi','jirachi','victini'),'2,000 to 9,000 Coins')
pool('new-mauville','static','winona',[['voltorb-hisui',40],['electrode-hisui',50]],'Looks like an item')
pool('route-119','gift','winona',at(25,'castform'),'Weather Institute, after Team Aqua leaves')
for(const r of['route-119','route-120','fortree-city'])pool(r,'static','winona',at(55,'kecleon'),'Invisible, needs the Devon Scope')
pool('aqua-hideout','static','tateliza',at(75,'electrode-hisui'),'Looks like an item')
pool('mossdeep-city','gift','juan',at(5,'kubfu'),'After beating Tate & Liza')
pool('island-cave','static','juan',at(40,'regice'));pool('desert-ruins','static','juan',at(40,'regirock'));pool('ancient-tomb','static','juan',at(40,'registeel'))
pool('littleroot-town','gift','postgame',at(5,'chikorita','cyndaquil','totodile'),"Professor Birch's Lab");pool('mossdeep-city','gift','postgame',at(5,'beldum'),"Steven's House")
pool('marine-cave','static','postgame',at(70,'kyogre'));pool('terra-cave','static','postgame',at(70,'groudon'));pool('sky-pillar','static','postgame',at(70,'rayquaza'))
g.sources=g.sources.filter(s=>!/patch itself/.test(s.label));g.sources.push({label:'The Run & Bun 1.07 patch itself',url:'https://github.com/dekzeh/runandbundex',note:'Every item on the ground, hidden item, gift and shop that the location guide leaves out was read from the game file. Its split follows the places the guide and the trainer order give.'})
if(!process.argv[2]){write(g);console.log('added',n)}
