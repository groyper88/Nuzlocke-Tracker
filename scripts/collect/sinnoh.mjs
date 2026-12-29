// node sinnoh.mjs platinum|diamond|pearl
// Platinum from pret/pokeplatinum, Diamond and Pearl from pret/pokediamond (dp_convert.py): wild tables, items, gifts, bosses; timing from sinnoh_vanilla.py and sinnoh_people.py.
import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
const R=SRC+'pret_pokeplatinum/res/',W=HOME+'/work/sinnoh/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),ex=f=>fs.existsSync(f)
const GAME=process.argv[2]??'platinum',DP=GAME!=='platinum',V=GAME[0]
const ST=(DP?'roark gardenia maylene wake fantina byron candice volkner league postgame':'roark gardenia fantina maylene wake byron candice volkner league postgame').split(' '),n=s=>ST.indexOf(s),later=(...a)=>ST[Math.max(...a.map(n))]
const NAME={roark:'Roark',gardenia:'Gardenia',fantina:'Fantina',maylene:'Maylene',wake:'Crasher Wake',byron:'Byron',candice:'Candice',volkner:'Volkner',league:'Pokémon League',postgame:'After the Champion'}
const pt=J(W+(DP?'dpw.json':'pt.json')),dp=DP?J(W+(process.env.BDSP?'bdsp.json':'dp.json')):null
// first split of the bicycle, of Hearthome, and of Surf; Surf's badge
const BIKE=DP?'maylene':'fantina',SURF=DP?'fantina':'byron',FEN=DP?'badge-4':'badge-5'
const EXTRA=[['eterna_city_underground_man_house','EXPLORER_KIT'],['route_218_gate_to_jubilife_city','OLD_ROD'],['route_209','GOOD_ROD'],['hearthome_city_dp_gym_leader_room','TM65'],['route_221_house','BLACK_BELT'],['route_221_house','EXPERT_BELT'],['route_221_house','FOCUS_SASH'],['jubilife_city','FASHION_CASE'],['route_209_lost_tower_5f','CLEANSE_TAG']]
const ppl=DP?dp.maps.flatMap(m=>{const skip=/underground_man|^hearthome_city$|contest_hall|battle_park|pal_park|veilstone_store|unused/.test(m.d),w=pt.maps[m.d],P=Object.fromEntries((w.people??[]).map(p=>[p.script,p]))
  return[...(skip?[]:m.gives),...EXTRA.filter(e=>e[0]===m.d).map(e=>['ITEM_'+e[1],null])].map(([i,k])=>({map:m.d,item:i.replace('EXP__','EXP_').replace('VS__','VS_'),script:'x_'+(/gym/.test(m.d)?'Leader':''),first:w.first,opens:w.opens,from:P[k]?.from??null,cond:[]}))}):J(W+'ppl.json')
const LOC=Object.fromEntries(J(R+'text/location_names.json').messages.map(m=>[m.id,[].concat(m.en_US??'').join('')]))
const SPX={MR_MIME:'mr-mime',MIME_JR:'mime-jr',FARFETCHD:'farfetchd',HO_OH:'ho-oh',NIDORAN_F:'nidoran-f',NIDORAN_M:'nidoran-m',PORYGON2:'porygon2',PORYGON_Z:'porygon-z'}
const S=x=>{x=x.replace('SPECIES_','');return SPX[x]??sp(x.replace(/_/g,' '))},M=x=>mv(x.replace('MOVE_','').replace(/_/g,' ')),I=x=>it(x.replace('ITEM_','').replace(/_/g,' ')),cap=s=>s[0].toUpperCase()+s.slice(1)
const hdr=d=>J(`${R}field/maps/${d}/header.json`)
// ---- areas: the name the game shows, the rest of the map name becomes the note
const SUB={'verity-cavern':'Lake Verity','valor-cavern':'Lake Valor','acuity-cavern':'Lake Acuity'}
const areaOf=d=>{let l=LOC[hdr(d).locationName]??'';if(/wayward/.test(d))l='Wayward Cave';if(/^spear_pillar|^hall_of_origin/.test(d))l='Spear Pillar';if(/^(verity|valor|acuity)_cavern/.test(d))l=SUB[d.replace(/_/g,'-')]
  if(!l||/Mystery Zone/.test(l))problems.push('no name '+d);return l.replace(/^Pokémon (Mansion|League)$/,'Pokémon $1')}
const areas=new Map(),A=name=>{const id=kebab(name);if(!areas.has(id))areas.set(id,{id,name,pools:[]});return areas.get(id)}
const noteOf=d=>{const a=kebab(areaOf(d)).split('-'),r=d.split('_');let i=0;while(i<a.length&&r[i]===a[i])i++;const x=r.slice(i).join(' ').replace(/^outside$/,'').replace(/\b(b?\d)f\b/g,m=>m.toUpperCase()).trim();return x&&i?cap(x):''}
const HOUSE=/house|condomin|_gym|mart|pokecenter|gate|mansion|hall|store|building|tv_|office|_inn|shop|school|cafe|museum|corner|lab|headquarters|restaurant|library/
// ---- wild
const RATE=J(R+'field/encounter_rates.json')
const BADGE={surf:['hm-surf',FEN]}
// maps the walker can't enter (cutscene versions, or behind a script)
const FALL={lake_verity_low_water:null,lake_acuity_low_water:null,lake_valor_drained:'candice',spear_pillar:null}
const when=d=>{const m=pt.maps[d];if(d in FALL)return FALL[d];return m.first??(m.opens==='roark'?null:m.opens)}
const merge=L=>{const o=new Map();for(const m of L){const k=m.species+'|'+(m.time??'');const p=o.get(k);if(p){p.rate+=m.rate;p.min=Math.min(p.min,m.min);p.max=Math.max(p.max,m.max)}else o.set(k,{...m})}return[...o.values()].sort((a,b)=>b.rate-a.rate)}
const byTime=(land,day,night)=>{ // slots 3 and 4 change with the time of day
  const base=land.map((e,i)=>({species:S(e.species),rate:RATE.land[i],min:e.level,max:e.level})),T={morning:base,day:base.map((m,i)=>i===2||i===3?{...m,species:S(day[i-2])}:m),night:base.map((m,i)=>i===2||i===3?{...m,species:S(night[i-2])}:m)}
  const R3=Object.fromEntries(Object.entries(T).map(([t,L])=>[t,merge(L)])),out=[]
  for(const s of new Set(Object.values(R3).flat().map(m=>m.species))){const r=Object.entries(R3).map(([t,L])=>[t,L.find(m=>m.species===s)]).filter(x=>x[1]),g=new Map()
    for(const[t,m]of r)g.set(m.rate,[...(g.get(m.rate)??[]),[t,m]])
    for(const[rate,L]of g)out.push({species:s,rate,min:Math.min(...L.map(x=>x[1].min)),max:Math.max(...L.map(x=>x[1].max)),...(L.length<3?{time:L.map(x=>x[0])}:{})})}
  return out.sort((a,b)=>b.rate-a.rate)}
const landFrom=d=>{const l=pt.maps[d].land;if(!l||/CAVE/.test(hdr(d).mapType))return when(d);return Object.entries(l).find(([,c])=>c>=4)?.[0]??Object.keys(l)[0]}
const tb=k=>w=>({[k+'_rate']:w.rate,[k+'_encounters']:w.mons.map(([a,b,s])=>({species:s??'SPECIES_NONE',level_min:a,level_max:b}))})
const cv=e=>({land_rate:e.rate,land_encounters:e.land.map(([l,s])=>({level:l,species:s})),swarms:e.swarm,day:e.day,night:e.night,radar:e.radar,...tb('surf')(e.w.surf),...tb('old_rod')(e.w.old),...tb('good_rod')(e.w.good),...tb('super_rod')(e.w.super)})
const DE=DP?Object.fromEntries(dp.maps.filter(m=>m.enc[V]&&!/^(unused|unknown)/.test(m.d)).map(m=>[m.d,cv(m.enc[V])])):null
if(DP)DE.trophy_garden.daily_encounters='EEVEE BONSLY HAPPINY MEOWTH CLEFFA CLEFAIRY IGGLYBUFF PLUSLE JIGGLYPUFF PORYGON CASTFORM MINUN MIME_JR MARILL CHANSEY AZURILL'.split(' ')
const missed=[],enc=DP?Object.keys(DE):fs.readdirSync(R+'field/maps').filter(d=>ex(`${R}field/maps/${d}/encounters.json`)&&!/^(unused|unknown)/.test(d))
const P=(d,p,name)=>{const a=A(name??areaOf(d)),note=[noteOf(d),p.note].filter(Boolean).join('. ');delete p.note;const x={...p,confidence:p.confidence??'verified',...(note?{note}:{})}
  const same=a.pools.find(q=>q.method===x.method&&q.from===x.from&&JSON.stringify([q.mons,q.requires])===JSON.stringify([x.mons,x.requires]));if(same){if(same.note&&x.note&&same.note!==x.note&&!same.note.includes(x.note))same.note=same.note.length<70?`${same.note}, ${x.note}`:same.note;return}a.pools.push(x)}
const HONEY=[...fs.readFileSync(SRC+'pret_pokeplatinum/src/overlay005/honey_tree.c','utf8').match(/sHoneyTreeMapHeaderIDs[\s\S]*?\};/)[0].matchAll(/MAP_HEADER_(\w+)/g)].map(m=>m[1].toLowerCase()),HT=DP?{common:['WURMPLE',V==='d'?'SILCOON':'CASCOON','COMBEE','BURMY','CHERUBI','AIPOM'],uncommon:['HERACROSS']}:J(R+'field/maps/encounters_honey_tree.json')
for(const d of enc){const e=DE?.[d]??J(`${R}field/maps/${d}/encounters.json`),f=when(d);if(!f||/turnback_cave_pillar|turnback_cave_entrance|solaceon_ruins/.test(d)&&!e.land_rate){missed.push(d);continue}
  const land=(e.land_encounters??[]).filter(x=>x.species!=='SPECIES_NONE')
  if(e.land_rate&&land.length===12){const lf=landFrom(d)??f;P(d,{method:'walk',from:lf,requires:[],mons:byTime(e.land_encounters,e.day,e.night)})
    if(e.radar?.some(x=>x!=='SPECIES_NONE')&&!/CAVE/.test(hdr(d).mapType)&&pt.maps[d].land)P(d,{method:'other',from:'postgame',requires:['poke-radar'],mons:merge(e.radar.map((x,i)=>({species:S(x),rate:[10,10,1,1][i],min:land[[4,5,10,11][i]].level,max:land[[4,5,10,11][i]].level}))),note:'Poké Radar'})
    if(e.swarms?.some((x,i)=>x!=='SPECIES_NONE'&&x!==land[i].species))P(d,{method:'other',from:'postgame',requires:['national-dex'],mons:merge(e.swarms.map((x,i)=>({species:S(x),rate:20,min:land[i].level,max:land[i].level})).filter((x,i)=>e.swarms[i]!==land[i].species)),note:'Swarm'})
    if(e.daily_encounters)P(d,{method:'other',from:'postgame',requires:['national-dex'],mons:[...new Set(e.daily_encounters)].map(x=>({species:S(x),rate:null,min:land[6].level,max:land[7].level})),note:'Two of these a day, after the Mansion owner names them'})}
  const w=pt.maps[d].water??[null,null],surf=w[1]&&later(w[1],SURF)
  const wat=(k,method,from,req)=>{const L=(e[k+'_encounters']??[]).filter(x=>x.species!=='SPECIES_NONE');if(!e[k+'_rate']||L.length!==5||!from)return;P(d,{method,from,requires:req,mons:merge(L.map((x,i)=>({species:S(x.species),rate:RATE[k][i],min:x.level_min,max:x.level_max})))})}
  wat('surf','surf',surf,BADGE.surf)
  if(w[0]){const s=n(w[0])>=n(SURF)&&!['celestic_town'].includes(d)&&w[0]===w[1]?BADGE.surf:[];for(const[k,m,g]of[['old_rod','old-rod','roark'],['good_rod','good-rod','maylene'],['super_rod','super-rod','postgame']])wat(k,m,later(w[0],g),[m,...s])}}
for(const d of HONEY){const f=when(d)??'gardenia';P(d,{method:'honey',from:later(pt.honey[d]??f,'gardenia'),requires:['honey'],mons:merge([...HT.common.map(s=>({species:S(s),rate:null,min:5,max:15})),...HT.uncommon.map(s=>({species:S(s),rate:null,min:5,max:15}))]).map(m=>({...m,rate:null})),note:'Honey tree, wait 6 hours. Munchlax is on four trees per save file, about 1%'})}
// Great Marsh lookout species, one per area each day
{const L=DP?{before_national_dex:'CROAGUNK SKORUPI CARNIVINE GOLDUCK ROSELIA STARAVIA MARILL AZURILL WOOPER QUAGSIRE BIDOOF BIBAREL'.split(' '),after_national_dex:'CROAGUNK SKORUPI CARNIVINE GOLDUCK ROSELIA STARAVIA TOXICROAK DRAPION EXEGGCUTE YANMA SHROOMISH PARAS KANGASKHAN GULPIN'.split(' ')}:J(R+'field/maps/encounters_great_marsh_lookout.json');A('Great Marsh').pools.push({method:'other',from:'wake',requires:[],mons:[...new Set(L.before_national_dex)].map(s=>({species:S(s),rate:null,min:null,max:null})),confidence:'verified',note:'Daily: one of these per section, shown by the lookout'},{method:'other',from:'postgame',requires:['national-dex'],mons:[...new Set(L.after_national_dex)].map(s=>({species:S(s),rate:null,min:null,max:null})),confidence:'verified',note:'Daily, after the National Dex'})}
A('Mt. Coronet').pools.push({method:'other',from:pt.maps.mt_coronet_b1f.water?.[1]?later(pt.maps.mt_coronet_b1f.water[1],SURF):'volkner',requires:['old-rod',...BADGE.surf],mons:[{species:'feebas',rate:50,min:10,max:20}],confidence:'verified',note:'B1F lake, any rod, only on four water tiles that change each day'})
if(process.env.BDSP){for(const p of A('Mt. Coronet').pools)p.confidence??='verified';fs.writeFileSync(W+`bdsp-${V}.json`,JSON.stringify([...areas.values()]));process.exit()} // bdsp.mjs goes on from here
// ---- gifts, statics, trades
const G=(area,method,from,species,level,note,requires=[],confidence='verified')=>A(area).pools.push({method,from,requires,separateCatch:true,mons:[].concat(species).map(s=>({species:s,rate:null,min:level,max:level})),confidence,...(note?{note}:{})})
G('Route 201','starter','roark',['turtwig','chimchar','piplup'],5)
G('Oreburgh City','trade','roark','abra',null,'Trade for Machop');G('Eterna City','trade','gardenia','chatot',null,'Trade for Buizel');G('Snowpoint City','trade','candice','haunter',null,'Trade for Medicham, holds an Everstone');G('Route 226','trade','postgame','magikarp',null,'Trade for Finneon, German')
const LATE=()=>{G('Lake Acuity','static','volkner','uxie',50,DP?'After Spear Pillar':'After the Distortion World');G('Lake Valor','static','volkner','azelf',50,DP?'After Spear Pillar':'After the Distortion World');G('Lake Verity','static','volkner','mesprit',50,DP?'Roams once met, after Spear Pillar':'Roams once met, after the Distortion World');G('Fullmoon Island','static','postgame','cresselia',50,'Roams once met');G('Flower Paradise','static','postgame','shaymin',30,'Event item needed',[],'unverified');G('Spear Pillar','static','postgame','arceus',80,'Event item needed',[],'unverified');G('Iron Island','egg','byron','riolu',1,'From Riley, after clearing the cave');G('Route 209','static','maylene','spiritomb',25,'Odd Keystone in the tower, after talking to 32 people in the Underground')}
if(DP){
G('Hearthome City','egg','maylene','happiny',1,'From a hiker in the city');G('Hearthome City','gift','postgame','eevee',5,'From Bebe, after the National Dex',['national-dex'])
G('Valley Windworks','static','gardenia','drifloon',22,'Fridays, after beating Mars');G('Old Chateau','static','postgame','rotom',15,'The TV at night, after the National Dex',['national-dex'])
G('Spear Pillar','static','volkner',V==='d'?'dialga':'palkia',47,'After beating Cyrus');G('Turnback Cave','static','postgame','giratina',70)
G('Stark Mountain','static','postgame','heatran',70,'After returning the Magma Stone');G('Snowpoint Temple','static','postgame','regigigas',70,'Needs the three Regis');G('Newmoon Island','static','postgame','darkrai',40,'Event item needed',[],'unverified')
}else{
G('Eterna City','egg','fantina','togepi',1,'From Cynthia, after Team Galactic leaves the building')
G('Hearthome City','gift','fantina','eevee',20,'From Bebe');G('Veilstone City','gift','maylene','porygon',25,'In the house in the northeast');
G('Valley Windworks','static','gardenia','drifloon',15,'Fridays, after beating Mars');G('Old Chateau','static','fantina','rotom',20,'The TV at night');
G('Spear Pillar','static','postgame',['dialga','palkia'],70,'Needs the Adamant or Lustrous Orb');G('Turnback Cave','static','postgame','giratina',47,'If not caught in the Distortion World');G('Distortion World','static','volkner','giratina',47,'After beating Cyrus')
G('Stark Mountain','static','postgame','heatran',50,'After returning the Magma Stone');G('Snowpoint Temple','static','postgame','regigigas',1,'Needs the three Regis');G('Eterna City','other','postgame',['articuno','zapdos','moltres'],60,'Roaming, after talking to Professor Oak')
G('Newmoon Island','static','postgame','darkrai',50,'Event item needed',[],'unverified');
for(const[a,s]of[['Rock Peak Ruins','regirock'],['Iceberg Ruins','regice'],['Iron Ruins','registeel']])G(a,'static','postgame',s,30,'Needs an event Regigigas',[],'unverified')
}
LATE()
G('Oreburgh City','fossil',BIKE,[...(DP?[V==='d'?'cranidos':'shieldon']:['cranidos','shieldon']),'omanyte','kabuto','aerodactyl','lileep','anorith'],20,'Oreburgh Mining Museum. '+(DP?(V==='d'?'Skull Fossil':'Armor Fossil')+' before the National Dex, the others after it.':'Skull or Armor Fossil by Trainer ID, others after the National Dex.')+' Fossils are dug up in the Underground')
// ---- items
const tm={};for(const f of fs.readdirSync(R+'items/data')){const m=f.match(/^(tm|hm)(\d+)\.json$/);if(m)tm[m[1]+m[2]]=J(R+'items/data/'+f).teachesMove}
const items=[],put=(id,area,from,how,requires=[],confidence='verified')=>{const k=id.replace('ITEM_','').toLowerCase(),T=/^(tm|hm)\d/.test(k);if(/_MAIL$|POKETCH|COUPON|^ITEM_(PARCEL|JOURNAL|WORKS_KEY|OLD_CHARM|LAVA_COOKIE)$/.test(id))return;const item=T?k:I(id)
  if(items.some(i=>i.item===item&&i.area===kebab(area)&&i.how===how&&i.from===from))return;A(area)
  items.push({item,kind:k.startsWith('hm')?'hm':T?'tm':/_BERRY$/.test(id)?'berry':/ROD$|BICYCLE|_KEY|CASE$|RECORDER|SEEKER|EXPLORER|RADAR|SPRAYDUCK|TOWN_MAP|SECRETPOTION|SECRET_POTION/.test(id)?'key':'item',area:kebab(area),from,requires,how,confidence,...(T?{move:M(tm[k])}:{})})}
const VIS={};{let c;for(const l of fs.readFileSync(R+'field/scripts/visible_items.s','utf8').split('\n')){const m=l.match(/^VisibleItems_(\w+):/);if(m)c=m[1];const q=l.match(/SetVar VAR_0x8008, (ITEM_\w+)/);if(q&&c)VIS[c]=q[1]}}
const ITEMS=fs.readFileSync(SRC+'pret_pokeplatinum/generated/items.txt','utf8').split('\n').map(s=>s.trim()).filter(s=>s.startsWith('ITEM_')).sort((a,b)=>b.length-a.length)
const LAKE={lake_valor:0,lake_valor_drained:['lake_valor_drained','candice']}
const HARD=[[/^stark|^route_22[4-9]|iron_ruins|iceberg_ruins|rock_peak|^battle|^villa|^resort|^survival|^fight/,'postgame'],[/^old_chateau|^amity/,BIKE],[/^mt_coronet_outside/,'volkner'],[/^ruin_maniac/,'wake'],[/^victory_road/,'league']]
const NM={lake_valor_drained:'TM25',ruin_maniac_cave_long:'TM28',maniac_tunnel:'TM28',mt_coronet_1f_north_room_1:'TM02',old_chateau_back_middle_east_room:'TM90'}
const unk=[]
for(const i of pt.items){if(/^(unused|unknown)/.test(i.map))continue;let id,hid=i.kind==='hidden'
  if(DP)id=i.item.startsWith('ITEM_')?i.item:'ITEM_'+i.item;else if(hid)id=ITEMS.find(x=>i.item.replace(/_\d+$/,'').endsWith(x.replace('ITEM','')));else id=VIS[i.item]??VIS[Object.keys(VIS).find(k=>k.endsWith('_'+i.item)&&norm(k).startsWith(norm(i.map)))]
  if(!id&&NM[i.map]===i.item)id='ITEM_'+i.item;if(!id&&i.item==='DreadPlate')id='ITEM_DREAD_PLATE';if(/^ruin_maniac_cave_|^lake_\w+_low_water/.test(i.map))continue
  if(!id){unk.push(i.map+' '+i.item);continue}
  if(LAKE[i.map]===0)continue;const L=LAKE[i.map],d=L?.[0]??i.map,from=L?.[1]??i.from??HARD.find(([r])=>r.test(i.map))?.[1];if(!from){unk.push('when '+i.map+' '+i.item);continue}
  const h=pt.maps[i.map]?.first;put(id,areaOf(d),h&&!L?later(from,'roark'):from,[hid?'Hidden':'On the ground',noteOf(d)].filter(Boolean).join(', '))}
// handed over by people: when the walker's answer is not the whole story
const OVI={HM06:['gardenia',0,'From the hiker in Oreburgh Gate, before Roark; needs his badge to use'],HM01:['gardenia'],HM03:['byron'],HM04:['byron'],HM07:['league',0,'From Jasmine, after beating Volkner'],TM76:['gardenia'],TM86:['fantina'],TM65:['maylene'],TM60:['wake'],TM55:['byron'],TM91:['candice'],TM72:['volkner'],TM57:['league'],SECRETPOTION:['byron'],BICYCLE:['fantina'],UPGRADE:['postgame'],POKE_RADAR:['postgame'],SHELL_BELL:['fantina'],METAL_COAT:['candice',0,'From Byron, after his Gym'],TM63:['maylene'],GRACIDEA:null,TM78:['fantina'],FLAME_PLATE:['roark'],HEART_SCALE:null,VS_SEEKER:['fantina'],GREEN_SHARD:['maylene'],SPELL_TAG:null,GREAT_BALL:null,MASTER_BALL:['volkner'],FASHION_CASE:['gardenia'],HM01b:0}
OVI.HM06=['roark']
if(DP){Object.assign(OVI,{TM86:['maylene'],TM60:['wake'],TM55:['fantina'],TM65:['byron'],HM03:['fantina'],SECRETPOTION:['fantina'],BICYCLE:['maylene'],SHELL_BELL:['maylene'],VS_SEEKER:['maylene'],TM78:['maylene'],HM05:['wake',0,'From a person in the marsh; needs Fantina\'s badge to use'],HM04:['maylene',0,'From a person on top of Lost Tower; needs Byron\'s badge to use']})}
for(const p of ppl){if(!p.item||(!DP&&/_dp_/.test(p.map))||/^unused|pokemon_news|great_marsh_6|celestic_town_pokecenter|route_222_east|turnback_cave_g/.test(p.map))continue
  const k=p.item.replace('ITEM_',''),o=OVI[k];if(k==='GRACIDEA')continue
  let from=o?o[0]:p.from??p.first??(p.opens!=='roark'?p.opens:null);if(!from){unk.push('gift '+p.map+' '+p.item);continue}
  if(o&&p.first&&n(p.first)>n(from))from=p.first
  const LEAD={oreburgh:'Roark',eterna:'Gardenia',hearthome:'Fantina',veilstone:'Maylene',pastoria:'Wake',canalave:'Byron',snowpoint:'Candice',sunyshore:'Volkner'}
  const who=/_gym/.test(p.map)?'From '+LEAD[p.map.split('_')[0]]+', after the battle':/Battle|Defeat/.test(p.cond.join())?'From a person, after a battle':'From a person'
  put(p.item,areaOf(p.map),from,o?.[2]||[who,HOUSE.test(noteOf(p.map).toLowerCase())&&!/gym/.test(p.map)?noteOf(p.map).toLowerCase():''].filter(Boolean).join(', '))}
const ma=fs.readFileSync(SRC+'pret_pokeplatinum/include/data/mart_items.h','utf8'),stock=k=>[...(ma.match(new RegExp(k+'\\[\\] = \\{([^}]*)')))[1].matchAll(/ITEM_\w+/g)].map(m=>m[0]).filter(x=>x!=='ITEM_END'&&!/SHOP/.test(x))
for(const f of['3F_UP','3F_DOWN'])for(const x of stock('VeilstoneDeptStoreStock_'+f))put(x,'Veilstone City','maylene','Department Store 3F')
for(const x of stock('VeilstoneDeptStoreStock_2F_MID'))put(x,'Veilstone City','maylene','Department Store 2F')
for(const m of fs.readFileSync(SRC+'pret_pokeplatinum/src/scrcmd_game_corner_prize.c','utf8').matchAll(/\{ (ITEM_\w+), (\d+) \}/g))put(m[1],'Veilstone City','maylene',`Game Corner, ${(+m[2]).toLocaleString('en')} Coins`)
for(const m of fs.readFileSync(SRC+'pret_pokeplatinum/src/scrcmd_battle_tower.c','utf8').matchAll(/\{ (ITEM_\w+), (\d+) \}/g))put(m[1],'Battle Frontier','postgame',`${m[2]} BP`)
// ---- bosses
const TR=DP?J(SRC+'pret_pokediamond/files/poketool/trainer/trdata.json').trdata:null,WT=DP?Object.fromEntries(J(SRC+'pret_pokediamond/files/poketool/personal/wotbl.json').wotbl.map(x=>[x.species,x.moves.map(m=>[m.level,m.move])])):null
const dat={},D=s=>dat[s]??=J(`${R}pokemon/${s.replace('SPECIES_','').toLowerCase()}/data.json`)
const last4=(s,l)=>{const r=[];for(const[a,m]of WT?.[s.replace('SPECIES_','')]??D(s).learnset.by_level){if(a>l)break;const x=M(m);if(!r.includes(x)){r.push(x);if(r.length>4)r.shift()}}return r}
const trainer=f=>DP?{party:TR[f].party,double_battle:TR[f].doubleBattle}:J(`${R}trainers/data/${f}.json`)
const team=f=>trainer(f).party.map(p=>({species:p.form&&/ROTOM/.test(p.species)?'rotom-'+['','heat','wash','frost','fan','mow'][p.form]:p.form&&/WORMADAM/.test(p.species)?'wormadam-'+['','sandy','trash'][p.form]:S(p.species),level:p.level,abilities:[ab(D(p.species).abilities[0].replace('ABILITY_','').replace(/_/g,' '))],...(p.item&&p.item!=='ITEM_NONE'?{item:I(p.item)}:{}),moves:p.moves?.length?p.moves.filter(m=>m&&m!=='MOVE_NONE').map(M):last4(p.species,p.level)}))
const bosses=[],B=(id,name,title,area,split,key,x={})=>{A(area);bosses.push({id,name,title,area:kebab(area),split,endsSplit:!!x.end,...(x.opt?{optional:true}:{}),...(trainer(Array.isArray(key)?key[0][1]:key).double_battle||x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:Array.isArray(key)?key.map(([w,k])=>({when:w,team:team(k)})):[{team:team(key)}],confidence:'verified'})}
const riv=p=>['Turtwig','Chimchar','Piplup'].map(s=>['You chose '+s,`rival_${p}_${s.toLowerCase()}`])
if(DP){
// the rival takes the starter that beats yours: Torterra's line means you chose Piplup
const rv=(...k)=>['Piplup','Turtwig','Chimchar'].map((s,i)=>['You chose '+s,k[i]])
B('rival-1','Barry','Rival','Route 203','roark',rv(247,248,249));B('roark','Roark','Leader','Oreburgh City','roark',246,{end:1,sp:'Rock'})
B('mars-1','Mars','Team Galactic','Valley Windworks','gardenia',295);B('gardenia','Gardenia','Leader','Eterna City','gardenia',315,{end:1,sp:'Grass'})
B('jupiter-1','Jupiter','Team Galactic','Eterna City','maylene',406);B('rival-2','Barry','Rival','Hearthome City','maylene',rv(470,471,472));B('maylene','Maylene','Leader','Veilstone City','maylene',317,{end:1,sp:'Fighting'})
B('rival-3','Barry','Rival','Pastoria City','wake',rv(473,474,475));B('wake','Crasher Wake','Leader','Pastoria City','wake',316,{end:1,sp:'Water'})
B('fantina','Fantina','Leader','Hearthome City','fantina',318,{end:1,sp:'Ghost'});B('rival-4','Barry','Rival','Canalave City','byron',rv(476,477,478));B('byron','Byron','Leader','Canalave City','byron',250,{end:1,sp:'Steel'})
B('saturn-1','Saturn','Team Galactic','Lake Valor','candice',408);B('mars-2','Mars','Team Galactic','Lake Verity','candice',405);B('candice','Candice','Leader','Snowpoint City','candice',319,{end:1,sp:'Ice'})
B('cyrus-1','Cyrus','Team Galactic','Veilstone City','volkner',403);B('saturn-2','Saturn','Team Galactic','Veilstone City','volkner',409);B('mars-3','Mars','Team Galactic','Spear Pillar','volkner',528,{dbl:1});B('jupiter-2','Jupiter','Team Galactic','Spear Pillar','volkner',407,{dbl:1});B('cyrus-2','Cyrus','Team Galactic','Spear Pillar','volkner',404);B('volkner','Volkner','Leader','Sunyshore City','volkner',320,{end:1,sp:'Electric'})
B('rival-5','Barry','Rival','Pokémon League','league',rv(479,480,481));B('aaron','Aaron','Elite Four','Pokémon League','league',261,{sp:'Bug'});B('bertha','Bertha','Elite Four','Pokémon League','league',262,{sp:'Ground'});B('flint','Flint','Elite Four','Pokémon League','league',263,{sp:'Fire'});B('lucian','Lucian','Elite Four','Pokémon League','league',264,{sp:'Psychic'});B('champion','Cynthia','Champion','Pokémon League','league',267,{end:1})
B('rival-6','Barry','Rival','Fight Area','postgame',rv(837,838,839),{opt:1});B('rival-7','Barry','Rival','Fight Area','postgame',rv(840,841,842),{opt:1})
}else{
B('rival-1','Barry','Rival','Route 201','roark',riv('route_201'));B('rival-2','Barry','Rival','Route 203','roark',riv('route_203'));B('roark','Roark','Leader','Oreburgh City','roark','leader_roark',{end:1,sp:'Rock'})
B('mars-1','Mars','Team Galactic','Valley Windworks','gardenia','commander_mars_valley_windworks');B('gardenia','Gardenia','Leader','Eterna City','gardenia','leader_gardenia',{end:1,sp:'Grass'})
B('jupiter-1','Jupiter','Team Galactic','Eterna City','fantina','commander_jupiter_team_galactic_eterna_building');B('fantina','Fantina','Leader','Hearthome City','fantina','leader_fantina',{end:1,sp:'Ghost'})
B('rival-3','Barry','Rival','Route 209','maylene',riv('route_209'));B('maylene','Maylene','Leader','Veilstone City','maylene','leader_maylene',{end:1,sp:'Fighting'})
B('rival-4','Barry','Rival','Pastoria City','wake',riv('pastoria_city'));B('wake','Crasher Wake','Leader','Pastoria City','wake','leader_wake',{end:1,sp:'Water'})
B('cyrus-1','Cyrus','Team Galactic','Celestic Town','byron','galactic_boss_cyrus_celestic_town_ruins');B('rival-5','Barry','Rival','Canalave City','byron',riv('canalave_city'));B('byron','Byron','Leader','Canalave City','byron','leader_byron',{end:1,sp:'Steel'})
B('saturn-1','Saturn','Team Galactic','Lake Valor','candice','commander_saturn_valor_cavern');B('mars-2','Mars','Team Galactic','Lake Verity','candice','commander_mars_lake_verity');B('candice','Candice','Leader','Snowpoint City','candice','leader_candice',{end:1,sp:'Ice'})
B('cyrus-2','Cyrus','Team Galactic','Veilstone City','volkner','galactic_boss_cyrus_galactic_hq');B('saturn-2','Saturn','Team Galactic','Veilstone City','volkner','commander_saturn_galactic_hq');B('mars-3','Mars','Team Galactic','Spear Pillar','volkner','commander_mars_spear_pillar',{dbl:1});B('jupiter-2','Jupiter','Team Galactic','Spear Pillar','volkner','commander_jupiter_spear_pillar',{dbl:1});B('cyrus-3','Cyrus','Team Galactic','Distortion World','volkner','galactic_boss_cyrus_distortion_world');B('volkner','Volkner','Leader','Sunyshore City','volkner','leader_volkner',{end:1,sp:'Electric'})
B('rival-6','Barry','Rival','Pokémon League','league',riv('pokemon_league'));for(const[k,t]of[['Aaron','Bug'],['Bertha','Ground'],['Flint','Fire'],['Lucian','Psychic']])B(k.toLowerCase(),k,'Elite Four','Pokémon League','league','elite_four_'+k.toLowerCase(),{sp:t})
B('champion','Cynthia','Champion','Pokémon League','league','champion_cynthia',{end:1})
B('rival-7','Barry','Rival','Fight Area','postgame',riv('fight_area'),{opt:1});B('mars-4','Mars','Team Galactic','Stark Mountain','postgame','commander_mars_stark_mountain');B('jupiter-3','Jupiter','Team Galactic','Stark Mountain','postgame','commander_jupiter_stark_mountain')
for(const[k,t]of[['roark','Rock'],['gardenia','Grass'],['fantina','Ghost'],['maylene','Fighting'],['wake','Water'],['byron','Steel'],['candice','Ice'],['volkner','Electric']])B(k+'-rematch',NAME[k],'Leader (rematch)','Survival Area','postgame',`leader_${k}_rematch`,{opt:1,sp:t})
for(const k of['aaron','bertha','flint','lucian'])B(k+'-rematch',cap(k),'Elite Four (rematch)','Pokémon League','postgame',`elite_four_${k}_rematch`,{opt:1});B('cynthia-rematch','Cynthia','Champion (rematch)','Pokémon League','postgame','champion_cynthia_rematch',{opt:1})
}
const DUR=DP?{roark:['old-rod','hm-rock-smash'],gardenia:['honey','hm-cut'],maylene:['bicycle','good-rod','hm-strength'],wake:['hm-fly','hm-defog'],fantina:['hm-surf'],candice:['hm-rock-climb'],league:['hm-waterfall'],postgame:['super-rod','national-dex','poke-radar']}:{roark:['old-rod','hm-rock-smash'],gardenia:['honey','hm-cut'],fantina:['bicycle'],maylene:['good-rod','hm-defog'],wake:['hm-fly'],byron:['hm-surf','hm-strength'],candice:['hm-rock-climb'],league:['hm-waterfall'],postgame:['super-rod','national-dex','poke-radar']}
const splits=ST.map((s,i)=>{const b=bosses.find(b=>b.split===s&&b.endsSplit);return{id:s,name:NAME[s],boss:b?.id??null,levelCap:b?Math.max(...b.variants[0].team.map(m=>m.level)):null,grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:DUR[s]??[]}})
for(const a of areas.values())a.pools=a.pools.filter(p=>p.mons.length).sort((a,b)=>n(a.from)-n(b.from))
write({format:1,id:GAME,title:cap(GAME),region:'Sinnoh',platform:'nds',baseGen:4,gameVersion:'English release',mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species:{},moves:DP?{hypnosis:{accuracy:70}}:{},abilities:{}},sources:[{label:DP?'pret/pokediamond, the decompiled game':'pret/pokeplatinum, the decompiled game',url:'https://github.com/pret/'+(DP?'pokediamond':'pokeplatinum'),note:'Encounters, items, gifts, shops and teams. Which split first reaches a place was worked out by walking its maps with the moves and story events each badge allows.'}]})
console.log('not placed',missed.join(' '));console.log('unknown',unk.join(' | '))
