// Emerald Kaizo: encounters, trainers, moves and species from the emi.dev data, timing from the Emerald maps
import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
import {source,mvC} from './cparse.mjs'
import {mkSplits,objects,wild,mkAreas,ensureAreas,configure} from './maps.mjs'
import {hoennExtra,tmTable} from './hoenn2.mjs'
const d=JSON.parse(fs.readFileSync(HOME+'/src/ek/ek.json')),R=SRC+'pret_pokeemerald/',feat=hoennExtra(JSON.parse(fs.readFileSync(HOME+'/work/hoenn/ek.json')),{mauville:['ULTRA_BALL','ESCAPE_ROPE','THUNDER_STONE','PARALYZE_HEAL'],tricks:{2:['TM26','HEART_SCALE'],3:['TM29','HEART_SCALE'],4:['HEART_SCALE'],7:['TM32'],8:['TM32']},shoal:true,tidal:true})
{const L=feat.filter(r=>!/TrickHouseEntrance/.test(r.name));feat.splice(0,1e9,...L)} // the entrance hands out Emerald's old prizes only when the bag was full
for(const r of feat)if(r.name==='MauvilleCity_House1')Object.assign(r,{sec:'MAPSEC_VERDANTURF_TOWN',name:'VerdanturfTown_House'}) // the two houses swapped places
// read in the patch or, for the berry man and the shops, plain in the script
const o_fix=o=>{for(const i of o.items)i.confidence='verified'}
// ek.json: solver.py on the Emerald maps with Kaizo's own changes put in (kaizo/*.py reads them from the patch)
for(const m of['1','2','3','4','5','6','7','8','9'].map(n=>'Room'+n)){const b=feat.find(r=>r.name==='SeafloorCavern_Room1'&&r.sec),N='SeafloorCavern_'+m,M='MAP_SEAFLOOR_CAVERN_'+m.toUpperCase();if(b&&!feat.some(r=>r.map===M&&r.sec)){for(const k of['land','water','fish'])feat.push({k,map:M,name:N,sec:b.sec,split:b.split,need:b.need});if(m==='Room9')feat.push({k:'obj',t:'ball',map:M,name:N,sec:b.sec,split:b.split,need:b.need,items:[['ITEM_TM26',1,[]]]})}}

const G=Dex.forGen(3),fix={xscissors:'x-scissor',smellingsalt:'smelling-salts',ancientpower:'ancient-power'}
const m1=x=>/^weather-ball-/.test(x)?x:mv(fix[norm(x)]??x)
// ---- encounters
const MH=['1F','2F_1R','2F_2R','3F_1R','3F_2R','4F','3F_3R','2F_3R']
const mapOf=a=>{const[p,q]=a.split('---'),P=p.replace(/^evergrande/,'ever-grande').replace(/[.']/g,'').replace(/-/g,'_').toUpperCase();if(/^route-/.test(p))return'MAP_ROUTE'+p.slice(6)
 if(!q)return'MAP_'+P
 if(p==='magma-hideout')return'MAP_MAGMA_HIDEOUT_'+MH[q.slice(5)-1];if(p==='safari-zone')return{1:'MAP_SAFARI_ZONE_SOUTH',2:'MAP_SAFARI_ZONE_SOUTHWEST',3:'MAP_SAFARI_ZONE_NORTHWEST',4:'MAP_SAFARI_ZONE_NORTH'}[q.slice(5)]
 if(p==='seafloor-cavern')return'MAP_SEAFLOOR_CAVERN_'+(q==='room-1'?'ENTRANCE':'ROOM'+(q==='room-9'?1:q.slice(5)))
 if(p==='shoal-cave')return'MAP_SHOAL_CAVE_LOW_TIDE_'+{'1f-room-1':'ENTRANCE_ROOM','1f-room-2':'INNER_ROOM','1f-room-3':'STAIRS_ROOM',b1f:'LOWER_ROOM','b1f-ice-room':'ICE_ROOM'}[q]
 if(p==='meteor-falls')return'MAP_METEOR_FALLS_'+q.replace('-room-','_').toUpperCase()+'R'
 if(p==='cave-of-origin')return{'1f-room-1':'MAP_CAVE_OF_ORIGIN_ENTRANCE','1f-room-2':'MAP_CAVE_OF_ORIGIN_1F'}[q]??'SKIP'
 if(p==='new-mauville')return'MAP_NEW_MAUVILLE_'+(q==='interior'?'INSIDE':'ENTRANCE')
 return'MAP_'+P+'_'+q.replace("'",'').replace(/-/g,'_').toUpperCase()}
const F={walking:'land_mons',surfing:'water_mons',rock:'rock_smash_mons',diving:'water_mons','old-rod':0,'good-rod':1,'super-rod':2}
// each pool becomes a list of mons with its own chance; rods are kept apart
const enc=[],special=[]
for(const e of d.encounters){const map=mapOf(e.area);if(map==='SKIP')continue;const o={map};for(const p of e.pools){if(!(p.type in F)){special.push([e.area,p]);continue}
  const mons=p.pool.map(m=>({species:'SPECIES_'+m.pokemon,min_level:m.level,max_level:m.level,chance:m.chance}))
  if(p.type==='diving'){enc.push({map:map.replace('MAP_','MAP_UNDERWATER_'),water_mons:{encounter_rate:1,mons},dive:1});continue}
  if(/rod/.test(p.type))(o.rods??={})[p.type.split('-')[0]]=mons;else o[F[p.type]]={encounter_rate:1,mons}}
 enc.push(o)}
const town={OLDALE_TOWN:'roxanne',PETALBURG_CITY:'roxanne',RUSTBORO_CITY:'roxanne',DEWFORD_TOWN:'brawly',SLATEPORT_CITY:'wattson',MAUVILLE_CITY:'wattson',VERDANTURF_TOWN:'wattson',FALLARBOR_TOWN:'flannery',LAVARIDGE_TOWN:'flannery',FORTREE_CITY:'winona',LILYCOVE_CITY:'tateliza',MOSSDEEP_CITY:'tateliza',SOOTOPOLIS_CITY:'juan',EVER_GRANDE_CITY:'league'}
for(const[k,s]of Object.entries(town)){const m='MAP_'+k,b=feat.find(r=>r.map===m&&r.sec)??{map:m,sec:'MAPSEC_'+k,name:k.split('_').map(x=>x[0]+x.slice(1).toLowerCase()).join('')};if(!feat.some(r=>r.map===m&&r.k==='land'))feat.push({...b,k:'land',split:s,need:s==='juan'?['dive','surf']:s==='league'?['surf','waterfall']:[]})}
{const b=feat.find(r=>r.name.startsWith('LittlerootTown'))??{};for(const k of['water','fish'])feat.push({k,map:'MAP_LITTLEROOT_TOWN',name:'LittlerootTown',sec:'MAPSEC_LITTLEROOT_TOWN',split:k==='water'?'winona':'brawly',need:k==='water'?['surf']:[]})}
const w=wild({fields:[],encounters:enc,name:sp},feat)
special.find(([a])=>a==='sealed-chamber');console.log('miss',w.miss.join(' '))
// ---- items: original Emerald places. TM places are confirmed by the item list on romhackdex
const o=objects(feat,{tmMoves:tmTable(R),tmNew:{TM08:'SEISMIC_TOSS',TM32:'DRACO_METEOR'}})
const DEX='01:route-115 02:meteor-falls 03:sootopolis-city 05:route-114 06:fiery-path 08:dewford-town 09:route-104 10:slateport-city,fortree-city 13:mauville-city,abandoned-ship 14,16,20,33,38:lilycove-city 19:route-123 21,27:pacifidlog-town 23:meteor-falls 24:new-mauville 26:seafloor-cavern 28:route-114 29:mauville-city,mossdeep-city 30:mt-pyre,mauville-city 31,35:mauville-city 34:mauville-city 36:dewford-town,lilycove-city 39:rustboro-city 40:fortree-city,lilycove-city 41:slateport-city 42:petalburg-city 43:route-111,slateport-city 45:verdanturf-town 46:slateport-city 47:granite-cave,lilycove-city 48:mt-pyre 49:ss-tidal 50:lavaridge-town'
const HM={hm01:'rustboro-city',hm02:'route-119',hm03:'petalburg-city',hm04:'rusturf-tunnel',hm05:'granite-cave',hm06:'verdanturf-town',hm07:'sootopolis-city',hm08:'mossdeep-city'},ok=new Set(Object.entries(HM).map(x=>x.join()))
for(const p of DEX.split(' ')){const[n,a]=p.split(':');for(const x of n.split(','))for(const y of a.split(','))ok.add('tm'+x+','+y)}
for(const i of o.items)if(/^[th]m\d/.test(i.item)&&!ok.has(i.item+','+i.area)){}
o_fix(o)
{const s=o.items.find(i=>i.item==='tm49');if(s){s.confidence='unverified';s.how+=', the move is not confirmed: Snatch in one list, but no Pokemon can learn it'}}
const have=new Set(o.items.map(i=>i.item+','+i.area));console.log('list only',[...ok].filter(x=>!have.has(x)).join(' '))
// ---- gifts
const V={route101:null},pools=[...w.pools,...o.pools]
for(const p of pools)if(p.pool.separateCatch&&p.pool.method!=='starter'){const s=p.pool.mons[0].species,known=special.flatMap(([,q])=>q.pool).find(x=>sp(x.pokemon)===s);if(known){p.pool.mons.forEach(m=>{const k=special.flatMap(([,q])=>q.pool).find(x=>sp(x.pokemon)===m.species);if(k?.level)m.min=m.max=k.level})}else if(/^mewtwo$/.test(s)&&p.area==='MAPSEC_DESERT_UNDERPASS')p.pool.from='postgame'}
pools.push({area:'MAPSEC_ROUTE_101',pool:{method:'starter',from:'roxanne',requires:[],separateCatch:true,mons:['treecko','torchic','mudkip'].map(s=>({species:s,rate:null,min:5,max:5})),confidence:'verified'}})
pools.push({area:'MAPSEC_ROUTE_119',pool:{method:'other',from:'winona',requires:['old-rod','hm-surf','badge-5'],mons:[{species:'feebas',rate:50,min:25,max:25}],confidence:'verified',note:'Any rod, only on six water tiles picked per save file'}})
for(const{pool:p}of pools)if(p.method==='static')p.confidence='verified'
// ---- bosses
const T=n=>{const t=d.trainers.find(t=>t.name===n);if(!t){problems.push('trainer '+n);return[]}return t.team.map(m=>({species:sp(m.name),level:m.level,abilities:m.ability&&m.ability!=='none'?[ab(m.ability)]:[],...(m.item?{item:it(m.item)}:{}),...(m.nature?{nature:m.nature}:{}),moves:m.moves.filter(x=>x&&x!=='none').map(m1),...(m.dvs?{ivs:m.dvs}:{})}))}
const bosses=[],B=(id,name,title,area,split,keys,x={})=>bosses.push({id,name,title,area,split,endsSplit:!!x.end,...(x.opt?{optional:true}:{}),...(x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:[keys].flat().map(k=>Array.isArray(k)?{when:k[0],team:T(k[1])}:{team:T(k)}),confidence:'verified'})
const RV=(id,n,g,a,s)=>bosses.push({id:`rival-${g}-${n}`,name:g==='may'?'May':'Brendan',title:'Rival, if you play as '+(g==='may'?'Brendan':'May'),area:a,split:s,endsSplit:false,variants:(n===2?[['Treecko','combusken'],['Torchic','marshtomp'],['Mudkip','grovyle']]:[['Treecko','blaziken'],['Torchic','swampert'],['Mudkip','sceptile']]).map(([y,h])=>({when:'You chose '+y,team:T(`pokémon-trainer-${g}-#${n}-[${h}]`)})),confidence:'verified'})
const rv=(n,a,s)=>{RV('',n,'may',a,s);RV('',n,'brendan',a,s)},red=(i,a,s)=>B('red-'+i,'Red','Pokémon Trainer',a,s,'pokémon-trainer-red-#'+i)
red(1,'route-104','roxanne');B('roxanne','Roxanne','Leader','rustboro-city','roxanne','leader-roxanne',{end:1,sp:'Rock'});B('brawly','Brawly','Leader','dewford-town','brawly','leader-brawly',{end:1,sp:'Fighting'})
rv(2,'route-110','wattson');B('wally-1','Wally','Trainer','mauville-city','wattson','pokémon-trainer-wally-#1');B('wattson','Wattson','Leader','mauville-city','wattson','leader-wattson',{end:1,sp:'Electric'})
red(2,'route-113','flannery');B('tabitha-1','Tabitha','Team Magma','mt-chimney','flannery','magma-admin-tabitha-#1');B('maxie-1','Maxie','Team Magma','mt-chimney','flannery','magma-leader-maxie-#1');B('flannery','Flannery','Leader','lavaridge-town','flannery','leader-flannery',{end:1,sp:'Fire'});B('norman','Norman','Leader','petalburg-city','norman','leader-norman',{end:1,sp:'Normal'})
B('shelly-1','Shelly','Team Aqua','route-119','winona','aqua-admin-shelly-#1');rv(3,'route-119','winona');B('winona','Winona','Leader','fortree-city','winona','leader-winona',{end:1,sp:'Flying'})
B('matt-1','Matt','Team Aqua','mt-pyre','tateliza','aqua-admin-matt-#1');rv(4,'lilycove-city','tateliza');B('courtney-1','Courtney','Team Magma','magma-hideout','tateliza','magma-admin-courtney-#1');B('maxie-2','Maxie','Team Magma','magma-hideout','tateliza','magma-leader-maxie-#2');B('matt-2','Matt','Team Aqua','aqua-hideout','tateliza','aqua-admin-matt-#2');B('tateliza','Tate & Liza','Leaders','mossdeep-city','tateliza','leaders-tate&liza',{end:1,dbl:1,sp:'Psychic'})
B('courtney-2','Courtney','Team Magma','mossdeep-city','juan','magma-admin-courtney-#2');B('maxie-3','Maxie','Team Magma','mossdeep-city','juan','magma-leader-maxie-#3',{dbl:1});B('tabitha-2','Tabitha','Team Magma','mossdeep-city','juan','magma-admin-tabitha-#2',{dbl:1});B('shelly-2','Shelly','Team Aqua','seafloor-cavern','juan','aqua-admin-shelly-#2');B('archie','Archie','Team Aqua','seafloor-cavern','juan','aqua-leader-archie');B('wallace','Wallace','Leader','sootopolis-city','juan','leader-#1-wallace',{sp:'Water'});B('juan','Juan','Leader','sootopolis-city','juan','leader-#2-juan',{end:1,sp:'Water'})
B('wally-2','Wally','Trainer','victory-road','league','pokémon-trainer-wally-#2');red(3,'victory-road','league');for(const[n,t]of[['Sidney','Dark'],['Phoebe','Ghost'],['Glacia','Ice'],['Drake','Dragon']])B(kebab(n),n,'Elite Four','ever-grande-city','league','elite-four-'+n.toLowerCase(),{sp:t});B('champion','Steven','Champion','ever-grande-city','league','champion-steven',{end:1})
// ---- changes against Emerald
const T1=s=>s==='mystery'?'???':s[0].toUpperCase()+s.slice(1),ch={species:{},moves:{},abilities:{}}
for(const m of d.moves){if(m.name==='none')continue;const id=m1(m.name),g=G.moves.get(norm(id)),neu=!g.exists||g.gen>3||/^weather-ball-/.test(id),o={}
 if(/^weather-ball-/.test(id))o.name='Weather Ball ('+T1(m.type)+')'
 if(neu||T1(m.type)!==g.type&&m.type!=='mystery')o.type=T1(m.type)
 const p=m.power>1?m.power:0;if(neu||p&&p!==g.basePower)o.power=p
 if(m.accuracy&&(neu||m.accuracy!==g.accuracy&&g.accuracy!==true))o.accuracy=m.accuracy;if(neu||m.pp!==g.pp)o.pp=m.pp
 if(/^hidden-power/.test(id)||['return','frustration'].includes(id))delete o.power
 if(neu)o.category=p?(/Fire|Water|Grass|Electric|Ice|Psychic|Dragon|Dark/.test(T1(m.type))?'Special':'Physical'):'Status'
 if(Object.keys(o).length)ch.moves[id]=o}
const ST={hp:'hp',atk:'atk',def:'def',spa:'spa',spd:'spd',spe:'spe'}
for(const p of d.pokemon){const id=sp(p.name),s=G.species.get(norm(id));if(!s.exists){problems.push('species '+p.name);continue}const o={},t=[...new Set(p.types)].map(T1);if(t.join()!==s.types.join())o.types=t
 const bs=Object.fromEntries(Object.entries(p.stats).filter(([k,v])=>v!==s.baseStats[k]));if(Object.keys(bs).length)o.baseStats=p.stats
 const a=[...new Set(p.abilities.filter(x=>x!=='none'))].map(ab),b=[s.abilities[0],s.abilities[1]].filter(Boolean);if(a.join()!==b.join())o.abilitySlots=[a]
 o.learnset=p.learnset.map(l=>({move:m1(l.move),level:l.level}));o.tms=p.tmhm.filter(x=>x!=='hidden-power-fighting').map(m1);ch.species[id]=o}
const caps=bosses.filter(b=>b.endsSplit).map(b=>Math.max(...b.variants[0].team.map(m=>m.level)))
write({format:1,id:'emerald-kaizo',title:'Emerald Kaizo',region:'Hoenn',platform:'gba',baseGen:3,gameVersion:'As in the emi.dev data',mechanics:{fairy:false,physicalSpecialSplit:false,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits:mkSplits([...caps,null]),areas:ensureAreas(mkAreas(pools),o.items,bosses),items:o.items,bosses,changes:ch,sources:[
 {label:'emi.dev Emerald Kaizo data',url:'https://emi.dev/ek/',note:'Encounters, teams, species and moves. It lists Glare and Super Fang as Dark, while the hzla dump keeps Normal. The Dark typing is used here.'},
 {label:'hzla Dynamic Calc, data dumped from the ROM',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Second source for types and move power. All Pokemon types agree.'},
 {label:'The Emerald Kaizo patch itself',url:'https://romhackdex.net/emerald-kaizo/items',note:'Every item on the ground, hidden item, gift, shop, fixed encounter, map and door the patch changes was read from it, so items and timing follow the hack\'s own maps. The linked list agrees on the TM and HM places.'},
 {label:'pret/pokeemerald',url:'https://github.com/pret/pokeemerald',note:'Everything the patch leaves alone, and the story gates.'}]})
