// Pokemon Emerald Seaglass v3.0. The hack keeps Emerald's maps, so timing comes from the solved emerald.json;
// encounters, teams, TMs and species data come from the sources listed at the bottom.
import fs from 'node:fs'
import {SRC,HOME,Dex,norm,kebab,sp,mv,ab,it,write,problems} from './lib.mjs'
import {readLiteral} from './jslit.mjs'
const E=JSON.parse(fs.readFileSync('/home/user/nuzlocke-tracker/data/games/emerald.json')),D=new URL('./seaglass/',import.meta.url).pathname
const SURF=['hm-surf','badge-5'],DIVE=['hm-dive','badge-7',...SURF],WF=[...SURF,'hm-waterfall','badge-8']
const M={walk:'walk',surf:'surf',old:'old-rod',good:'good-rod',super:'super-rod',smash:'rock-smash',dive:'surf'}
const LV={surf:'5-35',old:'5-10',good:'10-30',super:'20-45',smash:'5-20',dive:'20-35'}
const GR={OT:'Magikarp 70; Tentacool 30',GT:'Magikarp 60; Tentacool 20; Wailmer 20',WS:'Wailmer 60 25-45; Sharpedo 40 25-45',QL:'Tentacool 60; Qwilfish 30; Wingull 5; Lapras 5',WK:'Wailmer 45 25-45; Sharpedo 40 25-45; Kingdra 15 25-45'}
const mons=(s,k)=>(GR[s]??s).split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^(.+?) (\d+)(?: (\d+)(?:-(\d+))?)?$/);if(!m)throw Error(x);const[a,b]=m[3]?[+m[3],+(m[4]??m[3])]:LV[k].split('-').map(Number);return{species:sp(m[1]),rate:+m[2],min:a,max:b}})
const areas=new Map(),A=(id,name)=>{if(!areas.has(id))areas.set(id,{id,name,pools:[]});return areas.get(id)}
for(const a of E.areas)A(a.id,a.name)
const eid=n=>kebab(n)
// grass that Emerald does not have
const NEW={'littleroot-town':['roxanne',[]],'rustboro-city':['roxanne',[]],'dewford-town':['brawly',[]],'route-106':['brawly',[]],'mossdeep-city':['tateliza',SURF],'route-127':['tateliza',SURF],'route-128':['tateliza',SURF],'scorched-slab':['winona',SURF],'pacifidlog-town':['wattson',[]]}
const last=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','juan','league','postgame']
for(const l of fs.readFileSync(D+'enc.txt','utf8').split('\n')){if(!l||/FILL/.test(l)){if(l)console.log('todo',l.slice(0,40));continue}
  const[n,k,note,m]=l.split('|'),id=eid(n),a=A(id,n),me=M[k],es=(E.areas.find(x=>x.id===id)?.pools??[]).filter(p=>p.method===me)
  let e=es.length===1&&!note?es[0]:es.find(p=>p.note===note)??(note?es.find(p=>p.note&&(p.note.startsWith(note.split(',')[0])||note.startsWith(p.note.split(',')[0]))):null)
  if(!e&&es.length)e=[...es].sort((x,y)=>last.indexOf(y.from)-last.indexOf(x.from))[0] // sources do not split it, take the latest
  let from=e?.from,req=e?.requires
  if(me==='walk'&&NEW[id])[from,req]=NEW[id]
  if(!from){if(k==='surf'||k==='good')[from,req]=['winona',k==='surf'?SURF:['good-rod',...SURF]];else if(k==='super')[from,req]=['tateliza',['super-rod',...SURF]];else if(k==='old')[from,req]=['winona',['old-rod',...SURF]];else problems.push('no timing '+l.slice(0,40))
    console.log('new timing',n,k,from)}
  if(id==='pacifidlog-town'&&k==='old')[from,req]=['wattson',['old-rod']]
  if(id==='pacifidlog-town'&&k==='good')[from,req]=['winona',['good-rod']]
  if(id==='pacifidlog-town'&&k==='super')[from,req]=['tateliza',['super-rod']]
  const ms=mons(m,k).filter(x=>x.rate)
  a.pools.push({method:me,from,requires:req,mons:ms,confidence:'verified',...(note?{note}:{})})}
const P=(area,method,from,requires,sps,lv,note,x={})=>A(area,x.name??area).pools.push({method,from,requires,separateCatch:true,mons:sps.map(s=>({species:sp(s),rate:x.rate??Math.round(100/sps.length),min:lv,max:lv})),confidence:x.c??'verified',...(note?{note}:{})})
P('route-101','starter','roxanne',[],['Treecko','Torchic','Mudkip'],5,null)
P('rustboro-city','fossil','norman',[],['Lileep'],20,'From the Root Fossil, Devon Corp 2F')
P('rustboro-city','fossil','norman',[],['Anorith'],20,'From the Claw Fossil, Devon Corp 2F')
P('route-119','gift','winona',SURF,['Castform'],25,'Weather Institute, after beating Shelly')
// Scuba Safari, open once the Kirlia next to Slateport's Pokemon Center teleports you to Pacifidlog
for(const[z,s]of Object.entries({'main area':'Tentacool 60 5-10; Krabby 30 5-15; Corsola 5 10-25; Mantyke 4 20-30; Luvdisc 1 30-50',north:'Seel 60 5-15; Spheal 30 5-20; Shellder 5 10-25; Wailmer 4 20-40; Dewgong 1 30-50','far east':'Remoraid 60 5-10; Wailmer 30 10-20; Slowpoke 9 15-30; Whiscash 1 25-45',east:'Barboach 60 5-10; Corphish 30 10-15; Wooper 5 10-20; Quagsire 4 20-25; Nosepass 1 30-40',south:'Horsea 60 5-10; Chinchou 30 10-20; Omanyte 5 10-30; Kabuto 5 10-30','far south':'Tentacool 60 5-10; Qwilfish 30 10-20; Huntail 5 20-35; Gorebyss 4 20-35; Relicanth 1 30-55','far west':'Lotad 60 5-10; Psyduck 30 10-20; Marill 5 15-25; Anorith 4 15-30; Gyarados 1 25-45',west:'Poliwag 60 5-10; Goldeen 30 5-15; Clamperl 5 10-25; Lileep 4 15-30; Lapras 1 30-50'}))
  A('scuba-safari','Scuba Safari').pools.push({method:'other',from:'wattson',requires:[],mons:mons(s),confidence:'verified',note:'Pacifidlog minigame, '+z+'. Beat Team Aqua in the Slateport museum, then ask the Kirlia by the Pokemon Center for a lift'})
A('pacifidlog-town').pools.push({method:'surf',from:'winona',requires:SURF,mons:mons('Corsola 60; Wingull 35 10-30; Pelipper 5 25-30','surf'),confidence:'verified'})
// legendaries, from the author's documentation
P('ancient-tomb','static','juan',DIVE,['Registeel'],40);P('desert-ruins','static','juan',DIVE,['Regirock'],40);P('island-cave','static','juan',DIVE,['Regice'],40)
P('sky-pillar','static','postgame',WF,['Rayquaza'],70,'Top');P('marine-cave','static','postgame',DIVE,['Kyogre'],70);P('terra-cave','static','postgame',SURF,['Groudon'],70)
const sail='Ticket from the Mossdeep sailor'
A('southern-island','Southern Island');A('faraway-island','Faraway Island');A('navel-rock','Navel Rock');A('birth-island','Birth Island')
P('southern-island','static','juan',SURF,['Latias','Latios'],50,'Eon Ticket from the Mossdeep sailor after the gym. Which one appears is random')
P('faraway-island','static','juan',SURF,['Mew'],30,sail+', shown a Pokedex entry for Rhydon')
P('navel-rock','static','juan',SURF,['Ho-Oh'],50,sail+', shown a Pokedex entry for Octillery');P('navel-rock','static','juan',SURF,['Lugia'],50,sail+', shown a Pokedex entry for Octillery')
P('birth-island','static','juan',DIVE,['Deoxys'],70,sail+', shown a Pokedex entry for Rayquaza')
const q='Appears once the first three Mossdeep sailor quests are done'
P('route-119','static','league',DIVE,['Celebi'],40,q+'. Shrine north of the Weather Institute');P('granite-cave','static','league',DIVE,['Mewtwo'],80,q+'. Stevens Room')
P('shoal-cave','static','league',DIVE,['Raikou','Entei','Suicune'],50,q+'. One at random, Ice Room');P('mt-pyre','static','league',DIVE,['Articuno','Zapdos','Moltres'],50,q+'. One at random, Summit')
P('mossdeep-city','static','juan',SURF,['Jirachi'],50,'Bring a Wishing Star to the White Rock. The source does not state a level or when it opens',{c:'unverified'})
for(const p of areas.get('mossdeep-city').pools)if(p.method==='static')for(const m of p.mons){delete m.min;delete m.max}

// ---- items
const items=[],I=(item,area,from,requires,how,x={})=>items.push({item:x.raw?item:it(item),kind:x.kind??'item',...(x.move?{move:mv(x.move)}:{}),area,from,requires,...(x.qty?{qty:x.qty}:{}),how,confidence:x.c??'verified'})
// Emerald pickups the Seaglass walkthrough also lists in the same place
const SEEN='route-104/wailmer-pail rustboro-city/hm01 route-104/chesto-berry rustboro-city/quick-claw dewford-town/old-rod petalburg-woods/miracle-seed granite-cave/hm05 granite-cave/everstone dewford-town/silk-scarf route-111/macho-brace route-103/pp-up mauville-city/hm06 mauville-city/mach-bike mauville-city/acro-bike mauville-city/coin-case route-109/soft-sand slateport-city/soothe-bell slateport-city/powder-jar route-114/carbos lavaridge-town/charcoal route-111/razz-berry route-114/protein meteor-falls/moon-stone fiery-path/fire-stone petalburg-city/rare-candy mt-pyre/zinc route-118/iron route-121/hp-up route-119/zinc route-119/calcium route-119/leaf-stone route-120/rare-candy route-121/zinc mt-pyre/cleanse-tag route-121/carbos route-118/good-rod lilycove-city/pp-up route-120/zinc mossdeep-city/sun-stone mossdeep-city/super-rod mossdeep-city/kings-rock magma-hideout/rare-candy lavaridge-town/go-goggles mossdeep-city/hm08 petalburg-city/hm03 route-110/itemfinder route-119/hm02 rusturf-tunnel/hm04 underwater-route-126/iron mirage-tower/claw-fossil mirage-tower/root-fossil route-127/zinc route-127/rare-candy route-127/carbos victory-road/pp-up underwater-route-127/hp-up'.split(' ')
const GONE=new Set(['rustboro-city/exp-share','route-106/protein','sootopolis-city/hm07'])
const seen=new Set
for(const i of E.items){const k=i.area+'/'+i.item;if(i.kind==='tm'||/^tm\d/.test(i.item)||GONE.has(k))continue;const ok=SEEN.includes(k);if(ok)seen.add(k)
  items.push({...i,confidence:ok?'verified':'unverified',how:ok?i.how:i.how+'. In original Emerald; not confirmed for Seaglass'})}
for(const s of SEEN)if(!seen.has(s))problems.push('not in emerald '+s)
const TM={};for(const m of fs.readFileSync(SRC+'ac_companion/app/data/emerald-seaglass/tms.ts','utf8').matchAll(/id: '(TM\d\d)', move: '([^']+)'.*?location: '((?:[^'\\]|\\.)*)'/g))TM[m[1]]={move:m[2].replace(/ \(.*/,''),loc:m[3]}
const mossTM=(n,from,req,how,area)=>{const t=TM['TM'+n];I('tm'+n,area,from,req,how,{raw:1,kind:'tm',move:t.move})}
const eTM=i=>E.items.find(x=>x.item==='tm'+i)
const FROM={ // number: split, requirements, how, area
'01':['winona',SURF,'On the ground, north end','route-115'],'02':['league',WF,'On the ground, back room','meteor-falls'],'03':['juan',DIVE,'Shop','sootopolis-city'],'04':['juan',SURF,'Beat Tate & Liza','mossdeep-city'],'05':['flannery',[],'Given by the man with a Poochyena','route-114'],'06':['norman',['hm-strength','badge-4'],'On the ground, past the boulders','fiery-path'],'07':['tateliza',['hm-strength','badge-4',...SURF],'On the ground, Ice Room','shoal-cave'],'08':['wattson',[],'Beat Brawly','dewford-town'],'09':['roxanne',[],'Given by the man at the Petalburg Woods exit','route-104'],'10':['winona',SURF,'Win the guessing game, second house east of the Pokemon Center','fortree-city'],'11':['winona',SURF,'On the ground','scorched-slab'],'12':['tateliza',[],'Trick House, fifth puzzle, after the Feather Badge','route-110'],'13':['league',DIVE,'Beat Juan','sootopolis-city'],
'18':['juan',DIVE,'On the ground, Room 1','abandoned-ship'],'19':['winona',SURF,'Show a Grass type to the woman in the northeast','route-123'],'21':['wattson',[],'Southwest house, low friendship. Reached by the Kirlia in Slateport','pacifidlog-town'],'22':['winona',['bike',...SURF],'On the ground, past the pond','safari-zone'],'23':['league',WF,'On the ground, northwest corner','meteor-falls'],'24':['winona',SURF,'Given by Wattson after the New Mauville generator is off','mauville-city'],'26':['juan',['hm-strength','badge-4',...DIVE],'On the ground, last room','seafloor-cavern'],'27':['wattson',[],'Southwest house, high friendship. Reached by the Kirlia in Slateport','pacifidlog-town'],'28':['flannery',[],"Given by the Fossil Maniac's brother",'route-114'],'29':['league',['hm-rock-smash','badge-3','hm-strength','badge-4',...WF],'On the ground, B1F','victory-road'],'30':['winona',SURF,'On the ground, 6F','mt-pyre'],'31':['juan',DIVE,'Given by the Black Belt in the northwest house','sootopolis-city'],'32':['flannery',[],'Hidden in the ash, west of the Glass Workshop','route-113'],'34':['flannery',[],'Beat Wattson','mauville-city'],'35':['wattson',['coin-case'],'Game Corner prize','mauville-city'],'36':['winona',[],'Dewford Hall, after the Balance Badge','dewford-town'],'37':['norman',[],'On the ground, needs the Go-Goggles','route-111'],'39':['brawly',[],'Beat Roxanne','rustboro-city'],'40':['tateliza',SURF,'Beat Winona','fortree-city'],'41':['wattson',[],'Given by the sailor in the Battle Tent','slateport-city'],'42':['winona',[],'Beat Norman','petalburg-city'],'43':['flannery',[],'Given by the man at the big tree','route-111'],'44':['winona',SURF,'Given by the man in the blue house','lilycove-city'],'46':['wattson',[],'Given by the Aqua member in the museum','slateport-city'],'47':['brawly',[],"Deliver Steven's letter",'granite-cave'],'48':['winona',SURF,'On the ground, Exterior','mt-pyre'],'49':['juan',SURF,'Given by the sick man. The ferry ticket comes from the Mossdeep sailor after the seventh gym','ss-tidal'],'50':['norman',[],'Beat Flannery','lavaridge-town']}
for(const n of['14','15','16','17','20','25','33','38'])FROM[n]=['winona',SURF,'Shop, Department Store 4F','lilycove-city']
for(const n of['45',...Array.from({length:10},(_,i)=>String(51+i))])FROM[n]=['wattson',[],'Shop, Poke Mart','slateport-city']
for(const n of Object.keys(TM).map(x=>x.slice(2)).sort()){if(!FROM[n]){problems.push('TM? '+n);continue}const[f,r,h,a]=FROM[n];mossTM(n,f,r.filter(x=>x!=='coin-case'),h,a)
  const e=E.items.filter(x=>x.item==='tm'+n&&x.area===a)[0];if(e&&e.from!==f)console.log('TM diff',n,a,'emerald',e.from,'mine',f)}
I('hm07','pacifidlog-town','wattson',[],'First high score in the Scuba Safari',{raw:1,kind:'hm',move:'Waterfall'})
I('Exp. Share','petalburg-city','roxanne',[],"Given by Scott after Wally's lesson. Works for the whole party",{kind:'key'})
const G=(area,from,req,l)=>{for(const[n,h,q]of l)I(n,area,from,req,h,q?{qty:q}:{})}
G('rustboro-city','roxanne',[],[['Premier Ball','Given by a child, southwest apartments'],['Wishing Star','Given by the girl at the Wishing Well',5],['Wishing Star','On the ground by the Wishing Well']])
G('rusturf-tunnel','brawly',[],[['Wishing Star','On the ground, northwest corner']])
G('rusturf-tunnel','flannery',['hm-rock-smash','badge-3'],[['Metal Coat','On the ground, near the Verdanturf entrance'],['Max Ether','On the ground, northeast edge']])
G('dewford-town','brawly',[],[['Wishing Star','On the ground, east beach']])
G('granite-cave','brawly',[],[['Wishing Star','Given by the hiker on B2F',4],['Wishing Star','On the ground, B2F west']])
G('route-106','brawly',[],[["King's Rock",'On the ground, northwest corner above Granite Cave']])
for(const s of['Water Stone','Thunder Stone','Fire Stone','Sun Stone','Moon Stone'])I(s,'slateport-city','wattson',[],'Shop, market')
for(const s of['Leaf Stone','Ice Stone','Dawn Stone','Dusk Stone','Shiny Stone'])I(s,'lavaridge-town','flannery',[],'Shop, Herb Shop')
G('route-110','wattson',[],[['Wishing Star','Hidden, middle of the bridge'],['Wishing Star','Hidden, near the north end']])
G('route-111','flannery',[],[['Wishing Star','On the ground, above the Winstrate house']])
G('route-113','flannery',[],[['Wishing Star','Hidden in the ash, first plateau'],['Nugget','Hidden in the ash, below the northeast plateau']])
G('fallarbor-town','flannery',[],[['Nugget','Hidden in the crater']])
G('route-114','flannery',[],[['Linking Cord',"On the ground, Lanette's house"],['Wishing Star','On the ground, by the big boulder']])
G('meteor-falls','flannery',[],[['Wishing Star','On the ground, north corner']])
G('jagged-pass','flannery',[],[['Magmarizer','On the ground, southeast']])
G('route-112','flannery',[],[['Nugget','On the ground, third ledge']])
G('petalburg-city','winona',SURF,[['Max Revive','On the ground, across the northeast pond']])
G('route-110','winona',SURF,[['Rare Candy','On the ground, island in the middle']])
G('new-mauville','winona',SURF,[['Electirizer','On the ground']])
G('route-118','winona',SURF,[['Dragon Scale','On the ground, by the Route 123 entrance']])
G('route-119','winona',SURF,[['Razor Fang','On the ground, southern grass'],['Black Augurite','On the ground, southeast of the Weather Institute'],['Upgrade','On the ground, Weather Institute 1F'],['Linking Cord','On a table, Weather Institute 1F']])
G('route-119','winona',['bike',...SURF],[['Nugget','On the ground, needs the Acro Bike'],['Rare Candy','On the ground, needs the Acro Bike']])
G('route-120','winona',SURF,[['Wide Lens','On the ground, past the invisible Kecleon'],['Nugget','On the ground, grass maze'],['Rare Candy','Hidden, southwest pond']])
I('Devon Scope','route-120','winona',SURF,'Given by Steven on the bridge',{kind:'key'})
G('route-121','winona',SURF,[['Razor Claw','On the ground, fenced area'],['Max Revive','Hidden, fenced area'],['Nugget','Hidden, fenced area']])
G('lilycove-city','winona',SURF,[['Peat Block','On the ground, southeast peninsula']])
G('magma-hideout','tateliza',['hm-strength','badge-4'],[['PP Up','On the ground, B3F'],['Nugget','On the ground, B1F'],['Max Revive','On the ground, B4F'],['Max Elixir','On the ground, B1F']])
G('aqua-hideout','tateliza',SURF,[['Dubious Disc','On the ground, 1F'],['Master Ball',"On the ground, Archie's room"],['Nugget',"On the ground, Archie's room"],['Max Elixir','On the ground, B1F']])
G('abandoned-ship','juan',DIVE,[['Metal Coat','On the ground. The spot is not stated, so it is listed once the whole ship can be searched']])
G('route-127','tateliza',SURF,[['Prism Scale','On the ground, small northeast island']])
for(const s of['Tart Apple','Sweet Apple'])I(s,'pacifidlog-town','wattson',[],'Shop, apple seller')
I('Pokemon Box Link','slateport-city','flannery',[],'Given by the scientist in the Pokemon Center after beating Wattson',{raw:0,kind:'key'})
I('Shiny Charm','littleroot-town','roxanne',[],"In the player's PC",{kind:'key'})
I('Shiny Charm','fortree-city','winona',SURF,'Touch every shrine from east to west',{kind:'key'})
I('S.S. Ticket','mossdeep-city','juan',SURF,'Given by the sailor by the telescope after the gym',{kind:'key'})
I('Eon Ticket','mossdeep-city','juan',SURF,'Given by the sailor by the telescope after the gym',{kind:'key'})
I('Z-Power Ring','rustboro-city','wattson',[],"Devon Corp, after delivering Steven's letter",{kind:'key'})
// ---- bosses
const bosses=[],mon=l=>{const m=l.match(/^(.+?) Lv\.? ?(\d+)(?: @([^(\[]+?))?(?: \(([^)]+)\))?(?: \[([^\]]+)\])?$/);if(!m)throw Error(l);return{species:sp(m[1]),level:+m[2],abilities:m[4]?[ab(m[4])]:[],...(m[3]?{item:it(m[3].trim())}:{}),moves:m[5]?m[5].split(',').map(x=>mv(x.trim())):[]}}
let cur;for(const l of fs.readFileSync(D+'bosses.txt','utf8').split('\n')){if(!l.trim())continue
  if(l[0]==='#'){const[id,name,title,area,split,x='']=l.slice(1).split('|');const f=Object.fromEntries(x.split(',').filter(Boolean).map(y=>{const[a,b]=y.split('=');return[a,b??true]}));cur={id,name,title,area,split,endsSplit:!!f.end,...(f.opt?{optional:true}:{}),...(f.double?{double:true}:{}),...(f.type?{specialty:f.type}:{}),variants:[{team:[]}],confidence:'verified'};bosses.push(cur)}
  else if(l[0]==='?'){if(cur.variants[0].team.length||cur.variants[0].when)cur.variants.push({when:l.slice(1),team:[]});else cur.variants[0].when=l.slice(1);cur.variants.at(-1).when=l.slice(1)}
  else cur.variants.at(-1).team.push(mon(l.trim()))}
{const n=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','juan','league','postgame'],k=b=>n.indexOf(b.split)*4+(b.id==='champion'||b.endsSplit?3:b.title==='Elite Four'?2:1)
bosses.sort((a,b)=>k(a)-k(b))}
// ---- changes
const G9=Dex.forGen(9),mc={},sc={}
{const T=SRC+'jb_seaglass/tools/character_mode/',a=JSON.parse(fs.readFileSync(T+'move_changes.json')),l=JSON.parse(fs.readFileSync(T+'legacy_changes.json')),o={}
 for(const c of[...a.changes,...l.moves]){o[c.move]??={};if(!(c.field in o[c.move]))o[c.move][c.field]=c.from}
 for(const[m,c]of Object.entries(o)){const b=G9.moves.get(norm(m));if(!b.exists)continue;const r={},t=a.type_map[c.type]??c.type
  if(t&&t!==b.type)r.type=t;if(c.power>1&&c.power!==b.basePower)r.power=c.power;if(c.accuracy&&b.accuracy!==true&&c.accuracy!==b.accuracy)r.accuracy=c.accuracy;if(c.pp&&c.pp!==b.pp)r.pp=c.pp
  if(Object.keys(r).length)mc[kebab(b.name)]=r}}
const dex=readLiteral(SRC+'ac_companion/app/data/emerald-seaglass/pokedex.ts','PokedexEntry\\[\\]')
const fix=n=>{const m=n.match(/^(Alolan|Galarian|Hisuian|Paldean) (.+)$/);return m?m[2]+'-'+m[1].replace(/n$/,'').replace('Alola','Alola').replace('Galaria','Galar').replace('Hisuia','Hisui').replace('Paldea','Paldea'):n}
let miss=[];for(const p of dex){const b=G9.species.get(norm(fix(p.name)));if(!b.exists){miss.push(p.name);continue}const c={}
  const ty=[...new Set(p.types)];if(ty.join()!==b.types.join())c.types=ty
  const bs={};for(const[k,v]of Object.entries(p.stats))if(v.seaglass!=null&&v.seaglass!==b.baseStats[k])bs[k]=v.seaglass
  if(Object.keys(bs).length)c.baseStats=bs
  const L=[...new Set(p.abilities.map(x=>ab(x.name)))],B=Object.entries(b.abilities).filter(([k])=>k!=='S').map(([,v])=>v)
  if(L.length&&[...L].sort().join()!==[...B].sort().join())c.abilitySlots=[L]
  if(Object.keys(c).length)sc[kebab(b.name)]=c}
console.log('dex',dex.length,'missing',miss.join(', '),'changed',Object.keys(sc).length,'moves',Object.keys(mc).length)
const splits=E.splits.map(s=>({...s,grantsDuring:s.grantsDuring.filter(x=>x!=='hm-waterfall')}))
splits.find(s=>s.id==='wattson').grantsDuring.push('hm-waterfall')
const out=[...areas.values()].filter(a=>a.pools.length||items.some(i=>i.area===a.id)||bosses.some(b=>b.area===a.id))
write({format:1,id:'emerald-seaglass',title:'Emerald Seaglass',region:'Hoenn',platform:'gba',baseGen:9,gameVersion:'v3.0',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits,areas:out,items,bosses,changes:{species:sc,moves:mc,abilities:{Athletic:{desc:'Kicking moves do 1.66 times the damage, and Speed rises by one stage at the end of each turn.'},'Water Power':{desc:'Halves damage taken from Fire moves, doubles the power of its Water moves and prevents burns.'},'Last Survivor':{desc:'Moves gain 10% power for each fainted ally in the party.'},'Nasty Surprise':{desc:'An enemy poisoned by its moves also becomes confused.'}}},sources:[
 {label:'Emerald Seaglass guide, ROM Hack Guides',url:'https://romhackguides.com/hacks/emerald-seaglass/',note:'Encounter rates and levels, boss teams on Normal, level caps.'},
 {label:'Emerald Seaglass walkthrough, Mr Walkthroughs',url:'https://mrwalkthroughs.com/pokemon-emerald-seaglass/',note:'Items, TMs and order of events.'},
 {label:"Transcription of the author's v3.0 documentation",url:'https://github.com/antoinecoulon/pokemon-companion',note:'Types, stats, abilities, Scuba Safari and legendaries.'},
 {label:'Seaglass Character Mode, v3.0 ROM values',url:'https://github.com/jbfish00/Seaglass-Character-Mode',note:'Original move values. Its own balance changes are left out.'},
 {label:'pret/pokeemerald',url:'https://github.com/pret/pokeemerald',note:'Seaglass keeps these maps, so timing was solved on them. Emerald pickups the walkthrough does not mention stay unconfirmed.'}]})
