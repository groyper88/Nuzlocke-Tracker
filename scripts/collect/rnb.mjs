// Run & Bun: encounters, species and moves from the author's repository, teams from the author's calculator, item places from a location guide
import fs from 'node:fs'
import {HOME,SRC,kebab,norm,write,problems,sp,mv,ab,it,Dex} from './lib.mjs'
import {source,register,changesOf,spC,mvC} from './cparse.mjs'
import {configure,IDS,mkSplits,mkAreas,ensureAreas,secName,slug} from './maps.mjs'
import {readLiteral} from './jslit.mjs'
const T=SRC+'dekzeh_runandbundex/',S=source(HOME+'/src/rnb/'),used=register(S)
const ids=['brawly','roxanne','wattson','norman','flannery','winona','tateliza','juan','league','postgame'],cap=[21,25,35,42,57,69,85,91,99,null]
configure({ids,names:['Brawly','Roxanne','Wattson','Norman','Flannery','Winona','Tate & Liza','Juan','Pokémon League','After the Champion'],during:[['fishing-rod','hm-flash'],['hm-cut'],['hm-rock-smash','bike'],[],['hm-strength','go-goggles'],['hm-surf'],['hm-fly'],['hm-dive'],['hm-waterfall'],[]]})
// ---- when each place opens, from the order the author's calculator lists the trainers in
const LAND={brawly:'ROUTE101 ROUTE102 ROUTE103 ROUTE104 LITTLEROOT_TOWN OLDALE_TOWN GRANITE_CAVE_1F GRANITE_CAVE_B1F GRANITE_CAVE_B2F GRANITE_CAVE_STEVENS_ROOM ROUTE106 ROUTE107 ROUTE109 SLATEPORT_CITY DEWFORD_TOWN',roxanne:'PETALBURG_WOODS PETALBURG_CITY ROUTE116 RUSTBORO_CITY',wattson:'RUSTURF_TUNNEL ROUTE117 VERDANTURF_TOWN ROUTE110',norman:'',flannery:'ROUTE111 ROUTE112 ROUTE113 ROUTE114 FALLARBOR_TOWN FIERY_PATH METEOR_FALLS_1F_1R MT_CHIMNEY JAGGED_PASS DESERT_UNDERPASS MIRAGE_TOWER_1F MIRAGE_TOWER_2F MIRAGE_TOWER_3F MIRAGE_TOWER_4F',winona:'ROUTE105 ROUTE108 ROUTE118 ROUTE119 ROUTE120 ROUTE134 NEW_MAUVILLE_ENTRANCE NEW_MAUVILLE_INSIDE ABANDONED_SHIP_ROOMS_B1F SCORCHED_SLAB FORTREE_CITY ALTERING_CAVE',tateliza:'ROUTE121 ROUTE122 LILYCOVE_CITY SAFARI_ZONE_SOUTH SAFARI_ZONE_SOUTHWEST SAFARI_ZONE_NORTH SAFARI_ZONE_NORTHWEST MT_PYRE_1F MT_PYRE_2F MT_PYRE_3F MT_PYRE_4F MT_PYRE_5F MT_PYRE_6F MT_PYRE_EXTERIOR MT_PYRE_SUMMIT MAGMA_HIDEOUT_1F MAGMA_HIDEOUT_2F_1R MAGMA_HIDEOUT_2F_2R MAGMA_HIDEOUT_2F_3R MAGMA_HIDEOUT_3F_1R MAGMA_HIDEOUT_3F_2R MAGMA_HIDEOUT_3F_3R MAGMA_HIDEOUT_4F ROUTE124 ROUTE125 ROUTE127 MOSSDEEP_CITY SHOAL_CAVE_LOW_TIDE_STAIRS_ROOM SHOAL_CAVE_LOW_TIDE_LOWER_ROOM SHOAL_CAVE_LOW_TIDE_INNER_ROOM SHOAL_CAVE_LOW_TIDE_ENTRANCE_ROOM SHOAL_CAVE_LOW_TIDE_ICE_ROOM',juan:'ROUTE126 ROUTE128 ROUTE129 ROUTE130 ROUTE131 ROUTE132 ROUTE133 PACIFIDLOG_TOWN EVER_GRANDE_CITY SOOTOPOLIS_CITY UNDERWATER_ROUTE126 UNDERWATER_ROUTE124 ABANDONED_SHIP_HIDDEN_FLOOR_CORRIDORS SEAFLOOR_CAVERN_ENTRANCE '+[1,2,3,4,5,6,7,8].map(i=>'SEAFLOOR_CAVERN_ROOM'+i).join(' ')+' CAVE_OF_ORIGIN_ENTRANCE CAVE_OF_ORIGIN_1F SKY_PILLAR_1F SKY_PILLAR_3F SKY_PILLAR_5F',league:'ROUTE115 ROUTE123 METEOR_FALLS_1F_2R METEOR_FALLS_B1F_1R METEOR_FALLS_B1F_2R VICTORY_ROAD_1F VICTORY_ROAD_B1F VICTORY_ROAD_B2F'}
const at={};for(const[s,l]of Object.entries(LAND))for(const m of l.split(' ').filter(Boolean))at[m]=s
const late=(a,b)=>ids.indexOf(a)>=ids.indexOf(b)?a:b,R=JSON.parse(fs.readFileSync(T+'locations/wild_encounters.json')).wild_encounter_groups[0],rates=Object.fromEntries(R.fields.map(f=>[f.type,f.encounter_rates]))
const secOf=m=>{const q=m.replace(/^ROUTE(\d+)$/,'ROUTE_$1').replace(/^UNDERWATER_ROUTE(\d+)/,'UNDERWATER_$1');for(const p of['GRANITE_CAVE','SAFARI_ZONE','MT_PYRE','MAGMA_HIDEOUT','SHOAL_CAVE','SEAFLOOR_CAVERN','CAVE_OF_ORIGIN','SKY_PILLAR','METEOR_FALLS','VICTORY_ROAD','NEW_MAUVILLE','ABANDONED_SHIP','MIRAGE_TOWER'])if(q.startsWith(p))return[p,q.slice(p.length+1)];return[q,'']}
const pretty=s=>s.toLowerCase().replace(/low_tide_/,'').replace(/_/g,' ').replace(/\b(b?\d+)f\b/g,(_,x)=>x.toUpperCase()+'F').replace(/\b(\d)r\b/g,'room $1').replace(/^\w/,x=>x.toUpperCase())
const pools=[],seen=new Set()
const FISH={ROUTE105:'winona',ROUTE115:'roxanne',ROUTE118:'wattson',ROUTE123:'tateliza',ROUTE111:'wattson',ROUTE114:'flannery',ROUTE120:'winona'}
for(const e of R.encounters){const m=e.map.slice(4);if(seen.has(m))continue;seen.add(m);const s=at[m];if(!s){if(!/UNUSED|ARTISAN|STEVENS_CAVE|SAFARI/.test(m))console.log('left out',m);continue}
  const[sec,pt]=secOf(m);for(const[k,method]of[['land_mons','walk'],['water_mons','surf'],['fishing_mons','super-rod'],['rock_smash_mons','rock-smash']]){if(!e[k])continue;const o={};e[k].mons.forEach((x,i)=>{if(x.species==='SPECIES_NONE')return;const id=spC(x.species),y=o[id]??={species:id,rate:0,min:x.min_level,max:x.max_level};y.rate+=rates[k][i];y.min=Math.min(y.min,x.max_level);y.max=Math.max(y.max,x.max_level)});const mons=Object.values(o);if(!mons.length)continue;for(const x of mons)x.min=x.max
    const under=/^UNDERWATER/.test(m);let from=s,req=[],sure=true
    if(under){req=['hm-dive']}else if(method==='surf'){from=late(m==='ROUTE115'||m==='ROUTE123'?'brawly':s,'winona');if(m==='ROUTE123')from='tateliza';req=['hm-surf']}else if(method==='super-rod'){from=FISH[m]??s;req=['fishing-rod']}else if(method==='rock-smash'){from=late(s==='flannery'&&m==='ROUTE111'?'wattson':s,'wattson');req=['hm-rock-smash']}
    if(ids.indexOf(from)>=5&&ids.indexOf(s)<=4&&method==='super-rod')req.push('hm-surf')
    if(m==='ALTERING_CAVE')sure=false
    pools.push({area:'MAPSEC_'+sec,pool:{method,from,requires:req,mons,confidence:sure?'verified':'unverified',...(pt||!sure?{note:[pt&&pretty(pt),!sure&&'when the cave opens is not confirmed'].filter(Boolean).join(', ')}:{})}})}}
pools.push({area:'MAPSEC_LITTLEROOT_TOWN',pool:{method:'starter',from:'brawly',requires:[],separateCatch:true,mons:['turtwig','chimchar','piplup'].map(s=>({species:s,rate:null,min:5,max:5})),confidence:'verified'}})
const G=(sec,method,from,mons,note,sure=false)=>pools.push({area:'MAPSEC_'+sec,pool:{method,from,requires:[],separateCatch:true,mons:mons.map(s=>({species:s,rate:null,min:null,max:null})),confidence:sure?'verified':'unverified',...(note?{note}:{})}})
G('LAVARIDGE_TOWN','egg','flannery',['wynaut'],'Egg from the old lady');G('FORTREE_CITY','static','winona',['kecleon'],'Around the city');G('ROUTE_119','gift','winona',['castform'],'Weather Institute, after Team Aqua leaves');G('AQUA_HIDEOUT','static','tateliza',['electrode-hisui'],'')
// ---- items
const items=[],bad=[];const I=(from,rows)=>{for(const r of rows.trim().split('\n')){const[a,b,how='',q='']=r.split('|').map(x=>x.trim());const req=q?q.split(',').map(x=>x.trim()):[],area=slug(secName('MAPSEC_'+a.toUpperCase().replace(/[^A-Z0-9]+/g,'_')));for(const x of b.split(';').map(x=>x.trim())){let id,move,kind='item';const m=x.match(/^(TM|HM)(\d+) (.+)$/);if(m){id=(m[1]+m[2]).toLowerCase();move=mv(m[3]);kind=m[1].toLowerCase()}else id=it(x);if(!m&&!Dex.items.get(norm(x)).exists)bad.push(x);items.push({item:id,kind:/mart|store/i.test(how)&&kind==='item'?'mart':kind,...(move?{move}:{}),area,from,requires:req,how:how||'On the ground',confidence:'unverified'})}}}
I('brawly',`Route 104|TM04 Feint Attack|Person near the flower shop
Route 104|Poison Barb|Reached through Petalburg Woods
Granite Cave|HM05 Flash|Given by a person
Granite Cave|TM20 Defog|Given by Steven
Granite Cave|TM45 Rock Blast; Never-Melt Ice
Granite Cave|Everstone|Hidden
Slateport City|TM37 Swagger|Grunt in the museum
Slateport City|Black Glasses|Person in the Battle Tent
Route 109|Soft Sand|Person on the beach
Dewford Town|Silk Scarf|Person in a house
Dewford Town|TM40 Sludge Bomb|Person in the Town Hall`)
I('roxanne',`Dewford Town|TM16 Seismic Toss|From Brawly
Rustboro City|HM01 Cut|Given by a person
Rustboro City|Moon Stone|From Cutter
Rustboro City|Wide Lens|Person in the Trainers' School
Petalburg Woods|TM27 Magical Leaf||hm-cut
Petalburg Woods|Miracle Seed|Person past a Cut tree|hm-cut
Petalburg Woods|Silver Powder||hm-cut
Route 116|Rare Candy|Behind Rich Boy Dawson, can be missed`)
I('wattson',`Rustboro City|HM06 Rock Smash|From Roxanne
Rusturf Tunnel|TM46 Rock Tomb|Given by a person
Rusturf Tunnel|Hard Stone
Rusturf Tunnel|Muscle Band||hm-rock-smash
Route 116|Wise Glasses|Hidden, reached through Rusturf Tunnel|hm-rock-smash
Route 117|TM08 Electroweb
Verdanturf Town|Protective Pads|Person in the Battle Tent
Mauville City|TM49 Smart Strike
Mauville City|Rare Candy|Person in a house
Mauville City|Moon Stone; Fire Stone; Water Stone; Thunder Stone; Leaf Stone; Ice Stone; Sun Stone; Shiny Stone|Poke Mart
Route 110|TM25 Night Shade||bike
Route 110|Rare Candy|By the south gate of Cycling Road
Route 103|TM36 Hyper Voice||bike
Granite Cave|TM33 Icy Wind||bike`)
I('norman',`Mauville City|TM09 Shock Wave|From Wattson
Route 104|White Herb|Person outside the flower shop, after 3 badges
Petalburg City|Dragon Scale; Up-Grade; Electirizer; Magmarizer; Razor Claw; Razor Fang|Poke Mart, after 3 badges`)
I('flannery',`Petalburg City|TM35 Facade|From Norman
Petalburg City|HM04 Strength|From Wally's father
Route 111|TM19 Aerial Ace
Route 111|TM21 Dual Wingbeat|Person past the desert|bike
Route 111|Sharp Beak|Past the desert|bike
Route 111|Rock Gem||go-goggles
Route 111|Rare Candy|Hidden|go-goggles
Route 112|TM02 X-Scissor
Fiery Path|TM28 Solar Blade; TM29 Solar Beam
Route 113|Dark Gem; Poison Gem
Route 113|Shed Shell|Behind Parasol Lady Madeline, can be missed
Fallarbor Town|TM47 Flash Cannon|Trade for the Meteorite
Fallarbor Town|Shiny Stone; Dusk Stone; Protector; King's Rock; Metal Coat|Poke Mart
Route 114|TM07 Dragon Tail|Person with a Poochyena
Route 114|TM30 Earth Power|Person in the Fossil Maniac's house
Route 114|Ground Gem|Hidden
Meteor Falls|Pixie Plate; Steel Gem|First floor
Route 115|Black Belt|By the south exit of Meteor Falls
Jagged Pass|Dragon Fang
Lavaridge Town|Charcoal|Person in a house
Lavaridge Town|Rare Candy|Hidden in the hot spring
Lavaridge Town|Honey|Poke Mart`)
I('winona',`Lavaridge Town|TM17 Flamethrower|From Flannery
Route 109|HM03 Surf|From Mr. Sea in the Seashore House, after beating everyone inside
New Mauville|Ampharosite; Magnet; Zoom Lens; Electric Gem||hm-surf
Mauville City|TM10 Thunderbolt|From Wattson, after New Mauville|hm-surf
Petalburg City|TM48 Heavy Slam||hm-surf
Petalburg City|Rare Candy|Hidden|hm-surf
Route 104|Pidgeotite||hm-surf
Route 105|Beedrillite|Guarded by Trainers|hm-surf
Route 108|Lopunnite|Guarded by Trainers|hm-surf
Route 108|Rare Candy|Hidden|hm-surf
Abandoned Ship|Audinite|Guarded by Trainers|hm-surf
Abandoned Ship|TM11 Draining Kiss; Mystic Water; Twisted Spoon||hm-surf
Slateport City|Choice Band; Choice Scarf; Choice Specs; Assault Vest|Pick one at the harbor for the Scanner|hm-surf
Route 118|TM50 Life Dew||hm-surf
Route 119|TM39 Weather Ball||hm-surf
Route 119|HM02 Fly|From your rival
Route 119|Life Orb|Held by the gift Castform
Route 119|Electric Seed; Grassy Seed; Misty Seed; Psychic Seed
Route 119|Grass Gem|Hidden
Route 119|Flying Gem|Hidden|hm-surf
Route 120|TM01 Struggle Bug; TM14 Aura Sphere; Altarianite; Psychic Gem; Bug Gem
Scorched Slab|Fire Gem||hm-surf
Fortree City|Dragon Scale; Up-Grade; Electirizer; Magmarizer; Protector; Dubious Disc; Prism Scale|Poke Mart`)
I('tateliza',`Fortree City|TM22 Roost|From Winona
Route 121|TM24 Curse; Absolite; Rare Candy
Safari Zone|Garchompite; Metronome; Power Herb; Mental Herb; Normal Gem
Lilycove City|Blastoisinite
Lilycove City|Heracronite; Rare Candy|Given by a person
Lilycove City|Dawn Stone; Metal Coat|Department Store
Mt Pyre|TM03 Dark Pulse; TM18 Will-O-Wisp; TM23 Tailwind; TM26 Shadow Ball; Spell Tag; Ghost Gem; Rare Candy
Magma Hideout|TM13 Play Rough; TM34 Explosion; Cameruptite; Houndoominite
Aqua Hideout|TM38 Me First; Sharpedonite
Mossdeep City|Medichamite
Fortree City|Room Service|Person, after meeting their Wingull in Mossdeep City
Route 125|Manectite|Guarded by Trainers|hm-surf
Route 127|Banettite; Pinsirite|Guarded by Trainers|hm-surf
Shoal Cave|TM06 Breaking Swipe; TM41 Heal Pulse; Shell Bell; Ice Gem||hm-surf
Shoal Cave|Fighting Gem|Given by a person|hm-surf
Shoal Cave|Rare Candy|High tide|hm-surf`)
I('juan',`Mossdeep City|TM42 Psychic|From Tate and Liza
Mossdeep City|HM08 Dive; Steelixite|From Steven, after the Space Center
Abandoned Ship|TM12 Misty Explosion; TM44 Skill Swap; Water Gem||hm-surf, hm-dive
Route 124|TM43 Psychic Fangs||hm-dive
Route 126|Aerodactylite|Guarded by Triathlete Pablo|hm-dive
Seafloor Cavern|Fairy Gem||hm-dive
Cave of Origin|Mawilite
Sootopolis City|Expert Belt|Person in a house
Pacifidlog Town|TM05 Flatter|Person in a house|hm-surf
Route 132|Rare Candy||hm-surf
Route 133|Gyaradosite|Guarded by Trainers|hm-surf`)
I('league',`Sootopolis City|TM32 Ice Beam|From Juan
Sootopolis City|HM07 Waterfall|From Wallace
Meteor Falls|Aggronite; Rocky Helmet; Dragon Gem||hm-surf, hm-waterfall
Route 115|TM15 Body Press; Galladite; Gardevoirite; Focus Sash|North exit of Meteor Falls|hm-surf, hm-waterfall
Route 119|Swampertite||hm-waterfall
Route 123|Slowbronite; Eject Button; Eject Pack; Red Card||hm-waterfall
Route 123|Scizorite|Guarded by Bug Catcher Davis|hm-waterfall
Victory Road|TM31 Earthquake; Charizardite X; Gengarite; Venusaurite; Glalitite; Heavy-Duty Boots
Victory Road|Alakazite|From Winstrate Vito, after beating them`)
if(bad.length)console.log('items?',bad.join())
const hm=new Set(['hm01','hm02','hm03','hm04','hm05','hm06','hm07','hm08']);for(const i of items)if(i.requires.length===0&&i.kind==='item'&&i.how==='On the ground')delete i.q
// ---- bosses
const D=readLiteral(SRC+'dekzeh_calc/src/js/data/sets/gen8.js'),TR={};for(const[s,x]of Object.entries(D))for(const[k,v]of Object.entries(x))(TR[k.trim()]??=[]).push({s,...v})
const team=k=>{const t=TR[k];if(!t){problems.push('trainer '+k);return[]}return t.sort((a,b)=>a.index-b.index).map(v=>({species:sp(v.s.replace(/%$/,'')),level:v.level,abilities:v.ability?[ab(v.ability)]:[],...(v.item?{item:it(v.item)}:{}),...(v.nature?{nature:v.nature.toLowerCase()}:{}),moves:v.moves.filter(Boolean).map(mv),...(v.ivs?{ivs:Object.fromEntries(Object.entries({hp:'hp',at:'atk',df:'def',sa:'spa',sd:'spd',sp:'spe'}).map(([a,b])=>[b,v.ivs[a]??31]))}:{})}))}
const bosses=[],B=(id,name,title,area,split,keys,x={})=>bosses.push({id,name,title,area,split,endsSplit:!!x.end,...(x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:[keys].flat().map(k=>Array.isArray(k)?{when:k[0],team:team(k[1])}:{team:team(k)}),confidence:'verified'})
const V=(p,...n)=>n.map(x=>['They have '+x,'Trainer Rival '+p+' '+x]),r3=p=>V(p,'Sceptile','Blaziken','Swampert')
B('aqua-1','Aqua Grunt','Team Aqua','petalburg-woods','brawly','Team Aqua Grunt Petalburg Woods');B('aqua-2','Aqua Grunt','Team Aqua','slateport-city','brawly','Team Aqua Grunt Museum #1');B('aqua-3','Aqua Grunt','Team Aqua','slateport-city','brawly','Team Aqua Grunt Museum #2');B('brawly','Brawly','Leader','dewford-town','brawly','Leader Brawly',{end:1,sp:'Fighting'})
B('roxanne','Roxanne','Leader','rustboro-city','roxanne','Leader Roxanne',{end:1,sp:'Rock'});B('chelle-1','Chelle','Trainer','route-117','wattson','Trainer Chelle Daycare');B('wattson','Wattson','Leader','mauville-city','wattson','Leader Wattson',{end:1,sp:'Electric'})
B('rival-1','Brendan or May','Rival','route-110','norman',r3('Cycling Road'));B('norman','Norman','Leader','petalburg-city','norman','Leader Norman',{end:1,sp:'Normal'})
B('vito-1','Winstrate Vito','Trainer','fallarbor-town','flannery','Winstrate Vito Fallarbor');B('tabitha-1','Tabitha','Team Magma','mt-chimney','flannery','Magma Admin Tabitha Mt Chimney');B('maxie-1','Maxie','Team Magma','mt-chimney','flannery','Magma Leader Maxie Mt Chimney');B('flannery','Flannery','Leader','lavaridge-town','flannery','Leader Flannery',{end:1,sp:'Fire',dbl:1})
B('shelly-1','Shelly','Team Aqua','route-119','winona','Aqua Admin Shelly Weather Institute');B('rival-2','Brendan or May','Rival','route-119','winona',r3('Bridge'),{dbl:1});B('winona','Winona','Leader','fortree-city','winona','Leader Winona',{end:1,sp:'Flying'})
B('rival-3','Brendan or May','Rival','lilycove-city','tateliza',r3('Lilycove'));B('archie-1','Archie','Team Aqua','mt-pyre','tateliza','Aqua Leader Archie Mt Pyre');B('chelle-2','Chelle','Trainer','mt-pyre','tateliza','Trainer Chelle Mt Pyre');B('tabitha-2','Tabitha','Team Magma','magma-hideout','tateliza','Magma Admin Tabitha Magma Hideout');B('maxie-2','Maxie','Team Magma','magma-hideout','tateliza','Magma Leader Maxie Magma Hideout');B('matt','Matt','Team Aqua','aqua-hideout','tateliza','Aqua Admin Matt Aqua Hideout');B('tate','Tate','Leader, straight before Liza','mossdeep-city','tateliza','Leader Tate',{sp:'Psychic'});B('tateliza','Liza','Leader','mossdeep-city','tateliza','Leader Liza',{end:1,sp:'Psychic'})
B('courtney','Courtney','Team Magma','mossdeep-city','juan','Magma Admin Courtney Space center');B('tabitha-3','Tabitha','Team Magma','mossdeep-city','juan','Magma Admin Tabitha Space Center');B('maxie-3','Maxie','Team Magma','mossdeep-city','juan','Magma Leader Maxie Space Center');B('steven','Steven','Your partner against Maxie and Tabitha','mossdeep-city','juan','Trainer Steven Space Center');B('shelly-2','Shelly','Team Aqua','seafloor-cavern','juan','Aqua Admin ShellySeafloorCavern');B('archie-2','Archie','Team Aqua','seafloor-cavern','juan','Aqua Leader Archie Seafloor Cavern');B('juan','Juan','Leader','sootopolis-city','juan','Leader Juan',{end:1,sp:'Water',dbl:1})
B('wally','Wally','Trainer','victory-road','league','Trainer Wally VR');B('vito-2','Winstrate Vito','Trainer','victory-road','league','Winstrate Vito VR');for(const[n,t]of[['Sidney','Dark'],['Phoebe','Ghost'],['Glacia','Ice'],['Drake','Dragon']])B(kebab(n),n,'Elite Four','ever-grande-city','league',[['Single battle','Elite Four '+n],['Double battle','Elite Four '+n+'Double']],{sp:t});B('champion','Wallace','Champion','ever-grande-city','league','Champion Wallace',{end:1,sp:'Water'})
// ---- species and moves
const tl={},tt={};{const s=fs.readFileSync(T+'species/teachable_learnsets.h','utf8');for(const m of s.matchAll(/(\w+)\[\]\s*=\s*\{([^}]*)\}/g))tt[m[1]]=[...m[2].matchAll(/MOVE_\w+/g)].map(x=>x[0]);const tmset=new Set(items.filter(i=>i.move).map(i=>i.move));for(const m of fs.readFileSync(T+'species/teachable_learnset_pointers.h','utf8').matchAll(/\[SPECIES_(\w+)\]\s*=\s*(\w+)/g))tl[m[1]]=(tt[m[2]]??[]).filter(x=>x!=='MOVE_UNAVAILABLE'&&tmset.has(mvC(x)))}
const ch=changesOf(S,8,{used,teach:tl});const splits=mkSplits(cap)
write({format:1,id:'run-and-bun',title:'Emerald Run & Bun',region:'Hoenn',platform:'gba',baseGen:8,gameVersion:'Author repository, as cloned December 2026',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits,areas:ensureAreas(mkAreas(pools),items,bosses),items,bosses,changes:ch,sources:[{label:'dekzeh/runandbundex, the author\'s data files',url:'https://github.com/dekzeh/runandbundex',note:'Encounters, species, moves and abilities.'},{label:'dekzeh/calc, the author\'s calculator',url:'https://github.com/dekzeh/calc',note:'All teams. It lists every Trainer in the order they are met, which is what the splits follow.'},{label:'SeatGem item locations',url:'https://seatgem.com/2023/03/pokemon-run-bun-item-locations.html',note:'Item, TM and HM places. Split of each item, checked against when the data of the author opens the area.'},{label:'Nuzlify guide',url:'https://nuzlify.com/guides/run-and-bun',note:'Level caps.'}]})
