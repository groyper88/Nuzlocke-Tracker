// Omega Ruby and Alpha Sapphire. Usage: node oras.mjs or|as (after pkhex_dump.py wrote ~/work/pk/<game>.json and altitems.py wrote ~/work/alt.json)
import fs from 'node:fs'
import {Dex,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
import {known} from './itemlist.mjs'
import {altItems} from './altitems.mjs'
import {load,sum,hordes,GRASS,FIVE,ROD,nameOf} from './gen6wild.mjs'
const V=process.argv[2],AS=V==='as',D=load(V)
const IDS=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','wallace','league','postgame'],P='postgame'
const ix=s=>IDS.indexOf(s),late=(a,b)=>ix(a)>=ix(b)?a:b,slug=s=>kebab(s).replace(/[()&]/g,'').replace(/-+/g,'-')
const REQ={cut:['hm-cut','badge-1'],smash:['hm-rock-smash','badge-3'],strength:['hm-strength','badge-4'],surf:['hm-surf','badge-5'],fly:['hm-fly','badge-6'],dive:['hm-dive','badge-7'],waterfall:['hm-waterfall','badge-8']}
const surf=REQ.surf,dive=[...surf,...REQ.dive],fall=[...surf,...REQ.waterfall]
// ---- first split in which each place can be reached
const PG={},put=(s,l)=>{for(const p of l.split(' '))PG[p]=s}
put('roxanne','littleroot-town oldale-town route-101 route-102 route-103 petalburg-city route-104 petalburg-woods rustboro-city route-116')
put('brawly','rusturf-tunnel dewford-town route-106 route-107')
put('wattson','granite-cave slateport-city route-109 route-110 mauville-city route-117 verdanturf-town trick-house')
put('flannery','route-111 route-112 fiery-path route-113 route-114 route-115 fallarbor-town meteor-falls mt-chimney jagged-pass lavaridge-town')
put('winona','route-105 route-108 route-118 route-119 route-120 route-123 route-134 fortree-city scorched-slab sea-mauville southern-island')
put('tateliza','route-121 route-122 mt-pyre lilycove-city safari-zone route-124 route-125 route-126 route-127 route-128 route-129 route-130 route-131 route-132 route-133 mossdeep-city shoal-cave pacifidlog-town team-magma-hideout team-aqua-hideout team-magma-aqua-hideout ever-grande-city')
put('wallace','cave-of-origin seafloor-cavern sootopolis-city new-mauville sealed-chamber desert-ruins island-cave ancient-tomb mirage-forest mirage-cave mirage-island mirage-mountain trackless-forest pathless-plain fabled-cave gnarled-den crescent-isle nameless-cavern soaring-in-the-sky secret-islet secret-meadow secret-shore')
put('league','victory-road');put(P,'battle-resort sky-pillar ss-tidal pokemon-league')
const baseReq=(p,from)=>{const r=[];if(from==='flannery'&&!/route-11[15]$/.test(p))r.push(...REQ.smash);if(/^(winona|tateliza)$/.test(from))r.push(...surf);if(/seafloor|cave-of|sootopolis|sealed/.test(p))r.push(...dive);else if(from==='wallace')r.push(...surf);if(from==='league')r.push(...fall);return r}
// ---- wild Pokémon
const areas=new Map(),A=n=>{const id=slug(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const SUB={'Route 104':['North','South'],'Route 111':['Desert','North and south'],'Route 112':['North','South'],'Granite Cave':['1F','B1F','B2F'],'Meteor Falls':['Front, 1F','Behind the waterfall','Deepest room'],'Mt. Pyre':['Inside','Outside','Summit'],'Shoal Cave':['Entrance and lower rooms','Entrance room, at the other tide','Ice room'],'Seafloor Cavern':['Entrance','Front rooms','Back rooms'],'Scorched Slab':['1F','B1F','B2F'],'Safari Zone':['Area 1','Area 2','Area 3','Area 4'],'Victory Road':['Main floors','Pools'],'Sea Mauville':['Outside','Inside']}
const cnt={},seen=new Set()
for(const a of D.areas){const n=a.name,k=n+a.kind,i=cnt[k]=(cnt[k]??-1)+1,S=a.slots;if(!S.some(s=>s[0]))continue
  let name=n,id=slug(n),from=PG[id];if(!from){problems.push('no split '+n);continue}
  let sub=SUB[n]?.[i]??'',req=baseReq(id,from)
  const under=/^Route/.test(n)&&S[0][0]===170;if(under){name=`Underwater (${n})`;from='wallace';req=[...dive];sub=''}
  if(n==='Route 111'&&i===0&&a.kind==='walk'){from='norman';req=['go-goggles']}
  if(n==='Granite Cave'&&(i>0||a.kind==='rock-smash'))req.push('bike')
  if(n==='Meteor Falls'&&i>0){from='league';req=[...fall]}
  if(n==='Route 115')from='winona',req.push(...surf)
  if(n==='Route 123')from='tateliza'
  if(/^Mirage/.test(n)){req=['eon-flute'];sub='Which one appears depends on the day. Levels are above the cap of this split'}
  const add=(method,f,r,mons,note)=>{if(!mons.length)return;const p={method,from:late(from,f),requires:[...new Set([...req,...r])],mons,confidence:'verified',...([sub,note].filter(Boolean).length?{note:[sub,note].filter(Boolean).join('. ')}:{})}
    const key=JSON.stringify([name,p.method,p.from,p.requires,p.mons]);if(seen.has(key))return;seen.add(key);A(name).pools.push(p)}
  if(a.kind==='walk'){let g=late(from,'roxanne');if(n==='Route 115'||n==='Route 118')g='winona';if(n==='Route 120')g='winona'
    add('walk',g,/Route 118/.test(n)?surf:[],sum(S.slice(0,12),GRASS));add('walk',g,/Route 118/.test(n)?surf:[],sum(S.slice(12,24),GRASS),'Long grass')
    add('other','wallace',[],sum(S.slice(24,27)),'DexNav only, after the clash in the Cave of Origin')
    add('surf','winona',surf,sum(S.slice(27,32),FIVE));add('old-rod','brawly',['old-rod'],sum(S.slice(32,35),ROD));add('good-rod','winona',['good-rod'],sum(S.slice(35,38),ROD));add('super-rod','tateliza',['super-rod'],sum(S.slice(38,41),ROD))}
  if(a.kind==='rock-smash')add('rock-smash','flannery',REQ.smash,sum(S,FIVE))
  if(a.kind==='horde'){const f=n==='Route 111'?'norman':/Route 11[58]|Route 120/.test(n)?'winona':n==='Meteor Falls'&&i===0?from:from;add('other',f,n==='Route 111'?['go-goggles']:n==='Route 118'?surf:[],hordes(S),'Horde battle')}}
const G=(n,method,from,req,mons,note,un)=>A(n).pools.push({method,from,requires:[...new Set(req)],separateCatch:true,mons:mons.map(([s,l])=>({species:sp(s),rate:null,min:l,max:l})),confidence:un?'unverified':'verified',...(note?{note}:{})})
const v=(o,a)=>AS?a:o,EON=['eon-flute']
G('Route 101','starter','roxanne',[],[['Treecko',5],['Torchic',5],['Mudkip',5]]);G('Lavaridge Town','egg','flannery',REQ.smash,[['Wynaut',1]],'Egg from the old woman near the hot springs')
G('Rustboro City','trade','roxanne',[],[['Makuhita',9]],'Trade a Slakoth');G('Fortree City','trade','winona',surf,[['Skitty',30]],'Trade a Spinda');G('Pacifidlog Town','trade','tateliza',surf,[['Corsola',50]],'Trade a Bellossom. Has its hidden ability')
G('Rustboro City','fossil','norman',['go-goggles'],[['Lileep',20],['Anorith',20]],'Devon Corporation. Choose one of the two fossils in the Route 111 desert')
G('Rustboro City','fossil','wallace',EON,['Omanyte','Kabuto','Aerodactyl','Cranidos','Shieldon','Tirtouga','Archen','Tyrunt','Amaura'].map(x=>[x,20]),'Devon Corporation. These fossils come from Mirage spots or trades and depend on the version',1)
G('Route 119','gift','winona',surf,[['Castform',30]],'Weather Institute');G('Route 119','static','winona',[...surf,'devon-scope'],[['Kecleon',30]],'Unseen, needs the Devon Scope');G('Route 120','static','winona',[...surf,'devon-scope'],[['Kecleon',30]],'Unseen, needs the Devon Scope')
G('Southern Island','gift','winona',surf,[[v('Latios','Latias'),30]],'Joins you in the story that starts on Route 118');G('Southern Island','static','wallace',surf,[[v('Latias','Latios'),30]],'Needs the Eon Ticket',1)
G(v('Team Magma Hideout','Team Aqua Hideout'),'static','tateliza',surf,[['Electrode',40]],'Looks like an item ball');G('New Mauville','static','wallace',surf,[['Voltorb',20]],'Looks like an item ball')
G('Cave of Origin','static','wallace',dive,[[v('Groudon','Kyogre'),45]]);G('Lavaridge Town','static','wallace',['devon-scope'],[['Kecleon',40]],'Unseen, after the clash in the Cave of Origin');G('Mossdeep City','static','wallace',[...surf,'devon-scope'],[['Kecleon',45]],'Unseen',1)
G('Lavaridge Town','egg','wallace',[],[['Togepi',1]],'Egg from the old woman, after the clash in the Cave of Origin');G('Scorched Slab','static','wallace',surf,[['Heatran',50]],'After the clash in the Cave of Origin');G('Sea Mauville','static','wallace',dive,[['Spiritomb',50]],'After the clash in the Cave of Origin. Needs the Odd Keystone')
G('Sea Mauville','static','wallace',dive,[[v('Ho-Oh','Lugia'),50]],'Needs the Clear or Tidal Bell, given for the Scanner by Captain Stern')
for(const[n,s]of[['Desert Ruins','Regirock'],['Island Cave','Regice'],['Ancient Tomb','Registeel']])G(n,'static','wallace',n==='Desert Ruins'?dive:dive,[[s,40]],'After the Sealed Chamber puzzle, which needs Relicanth and Wailord');G('Island Cave','static','wallace',dive,[['Regigigas',50]],'Needs the three other golems in the party')
G('Soaring in the Sky','static','wallace',EON,[[v('Palkia','Dialga'),50],['Giratina',50],[v('Tornadus','Thundurus'),50],['Landorus',50]],'Each has its own condition: the lake trio for the dragons, both of Tornadus and Thundurus for Landorus');G('Soaring in the Sky','static','wallace',EON,[['Murkrow',45],['Taillow',40],['Wingull',40],['Pelipper',40],['Swablu',40],['Drifloon',45],[v('Braviary','Braviary'),45]],'Flocks met while soaring')
G('Trackless Forest','static','wallace',EON,[['Raikou',50],['Entei',50],['Suicune',50]],'Mirage spot, needs Ho-Oh or Lugia in the party');G('Pathless Plain','static','wallace',EON,[['Cobalion',50],['Terrakion',50],['Virizion',50]],'Mirage spot, needs three Pokémon at full Effort Values');G('Nameless Cavern','static','wallace',EON,[['Uxie',50],['Mesprit',50],['Azelf',50]],'Mirage spot, needs three Pokémon at high friendship');G('Fabled Cave','static','wallace',EON,[[v('Reshiram','Zekrom'),50]],'Mirage spot, needs a Pokémon at level 100');G('Gnarled Den','static','wallace',EON,[['Kyurem',50]],'Mirage spot, needs Reshiram and Zekrom, so a trade',1);G('Crescent Isle','static','wallace',EON,[['Cresselia',50]],'Mirage spot')
G('Sky Pillar','static',P,[],[['Rayquaza',70]],'Delta Episode');G('Sky Pillar','static',P,[],[['Deoxys',80]],'Delta Episode');G('Mossdeep City','gift',P,surf,[['Beldum',1]],"In Steven's house");G('Battle Resort','gift',P,[],[[v('Camerupt','Sharpedo'),40]],'After the Delta Episode')
for(const[l,w]of[[['Chikorita','Cyndaquil','Totodile'],'after beating the Champion'],[['Turtwig','Chimchar','Piplup','Snivy','Tepig','Oshawott'],'after the Delta Episode']])G('Littleroot Town','gift',P,[],l.map(x=>[x,5]),'From Professor Birch, '+w)
G('Slateport City','gift','wattson',[],[['Pikachu',20]],'Cosplay Pikachu, from the first contest you enter')
// ---- items
const gates={Cut:{from:'brawly',req:REQ.cut},'Rock Smash':{from:'flannery',req:REQ.smash},Strength:{from:'norman',req:REQ.strength},Surf:{from:'winona',req:surf},Dive:{from:'wallace',req:REQ.dive},Waterfall:{from:'league',req:REQ.waterfall},'Mach Bike':{from:'wattson',req:['bike']},'Acro Bike':{from:'wattson',req:['bike']},'Devon Scope':{from:'winona',req:['devon-scope']}}
const after={Roxanne:'brawly',Brawly:'wattson',Wattson:'flannery',Flannery:'norman',Norman:'winona',Winona:'tateliza',Tate:'wallace',Wallace:'league','Elite Four':P,Champion:P}
const place=(p,where,note,name)=>{let from=PG[p];if(!from){if(!/secret-base|contest/.test(p))problems.push('page '+p);return null}
  if(/Delta Episode|steals (Maxie|Archie)'s Key Stone|from Looker/.test(note+where))from=P
  const req=baseReq(p,from);let un=false,sure=from===P
  if(p==='route-111'&&/desert|sand|northeast|Mirage/i.test(where+note)||/Fossil/.test(name)&&p==='route-111'){from='norman';req.push('go-goggles')}
  if(p==='route-111'&&/Winstrate/.test(where))sure=true
  if(p==='route-115')un=!/Surf/.test(note)
  if(p==='granite-cave'&&/B[12]F/.test(where+note+PART))req.push('bike')
  if(p==='meteor-falls'&&/\(back\)|B1F/.test(where)&&from!==P){from='league';req.push(...fall)}
  if(p==='route-123'&&!/Requires Surf/.test(note))from='tateliza'
  if(p==='route-120'&&!/Kecleon/.test(note))from='tateliza'
  if(/Underwater/i.test(PART+where)){from=late(from,'wallace');req.push(...dive)}
  if(/^(Clear|Tidal) Bell/.test(name)){from='wallace';req.push(...dive);sure=true}
  if(/Only if the player/.test(note))sure=true
  if(/engaging (Groudon|Kyogre)|has been awakened|catching Groudon/.test(note)){from=late(from,'wallace');sure=true}
  if(/Orb$/.test(name)&&p==='sootopolis-city')sure=true
  if(/Scanner|Slowbronite/.test(name))sure=true
  const m=where.match(/btained from (Roxanne|Brawly|Wattson|Flannery|Norman|Winona|Tate|Wallace)\b/);if(m){from=late(from,after[m[1]]);sure=true}
  if(/Winstrate|breaking a rock|defeating (him|her|them|Wally|Brendan|all|Rotation|Team|the Team|Maxie|four)|battling Kecleon|retrieving|delivering|receiving the Pok|obtaining the Pok|completing Puzzle|finding (him|her)|Obtained from Steven|first obtaining TM44|speaking to him|the second time|the first time|first talking|showing him an Altaria|clearing the|first witnessing/.test(note))sure=true
  if(p==='trick-house'){const k=+(note.match(/Puzzle (\d)/)?.[1]??0);from=[from,'wattson','flannery','norman','winona','tateliza','wallace','league'][k]??from;sure=true}
  if(p==='rusturf-tunnel'&&/breaking a rock|Rock Smash/.test(note)){from='flannery';req.push(...REQ.smash)}
  if(/^TM24/.test(name)&&p==='mauville-city')from='wallace',sure=true
  if(/^HM02/.test(name))sure=true
  if(/Eon Ticket/.test(note))from='wallace',un=true
  if(/Metagrossite/.test(name))from=P
  if(/Gyaradosite|Eviolite/.test(name))sure=true
  return{from,req,un,sure}}
const hide=v('Team Magma Hideout','Team Aqua Hideout')
let PART='',items=altItems({region:'Hoenn',caption:/^Omega Ruby|^Alpha Sapphire/,games:AS?['AS']:['OR'],place:(p,w,n,nm,part)=>{PART=part;return place(p,w,n,nm)},gates,badges:IDS,league:P,later:late,after,mart:true,showPart:true,exclude:(n,p,w,note)=>/Contest Hall|win streak|repeated|Secret Base|O-Power|\bChaz\b|Lisia|Genesect|Only if the player has a Shaymin|100 wins|200 wins|completing the National|Regional/i.test(n+w+note)||/Ribbon|Award|Suit$|Letter|Parts$|Meteorite|Doll$|Props?$|^(Prison Bottle|Intriguing Stone|Shoal|Lava Cookie|Poké Ball|Devon Scuba|Pair of|Scanner|PlayNav|BuzzNav|DexNav|AreaNav|PokéNav|Town Map|Eon Ticket|Reveal Glass|National Pok|Pokédex|Storage Key|Pokéblock Kit|Oval Charm|Shiny Charm|Casteliacone|Lumiose Galette|Old Gateau|Shalour Sable|Red Orb|Blue Orb|DNA Splicers|Glass Ornament)/.test(n)})
{const S=new Set();items=items.filter(i=>{if(i.kind==='item'&&!known(i._n))return false;if(i.item===v('tidal-bell','clear-bell'))return false;if(i.area==='team-magma-aqua-hideout'){i.area=slug(hide);if(S.has(i.item+'hide'))return false;S.add(i.item+'hide')}const k=[i.item,i.area,i.from,i.how].join('|');if(S.has(k))return false;S.add(k);return true})}
for(const i of items){if(AS?/engaging Groudon\.|only.*Omega Ruby/i.test(i.how):/only.*Alpha Sapphire/i.test(i.how))problems.push('version item '+i.item);delete i._n;delete i._p}
// ---- bosses: teams of the original tracker's data
const O=JSON.parse(fs.readFileSync('/home/user/nuzlocke-tracker/data/original/league.json','utf8')).oras,bosses=[]
const mon=p=>({species:sp(p.name),level:+p.level,abilities:p.ability?[ab(p.ability)]:[],...(p.held?{item:it(p.held.name??p.held)}:{}),moves:p.moves.map(m=>mv(m.name??m))})
const YOU={grass:'Treecko',fire:'Torchic',water:'Mudkip'}
const B=(id,name,title,area,split,key,o={})=>{const T=O[key]?.pokemon;if(!T)return problems.push('boss '+key);const st=T.some(p=>p.starter);bosses.push({id,name,title,area:slug(area),split,endsSplit:!!o.end,...(o.sp?{specialty:o.sp}:{}),...(o.opt?{optional:true}:{}),...(o.dbl?{double:true}:{}),variants:st?Object.keys(YOU).map(k=>({when:'You chose '+YOU[k],team:T.filter(p=>!p.starter||p.starter===k).map(mon)})):[{team:T.map(mon)}],confidence:'verified'})}
const n1=v('Tabitha','Shelly'),n2=v('Courtney','Matt'),bs=v('Maxie','Archie'),tm=v('Team Magma','Team Aqua'),r=v('ruby','saph'),mx=v('max','arc')
B('rival-1','Brendan or May','Rival','Route 103','roxanne','r1');B('roxanne','Roxanne','Leader','Rustboro City','roxanne','1',{end:1,sp:'Rock'});B('brawly','Brawly','Leader','Dewford Town','brawly','2',{end:1,sp:'Fighting'})
B('rival-2','Brendan or May','Rival','Route 110','wattson','r2');B('wally-1','Wally','Trainer','Mauville City','wattson','w1');B('wattson','Wattson','Leader','Mauville City','wattson','3',{end:1,sp:'Electric'})
B('meteor-falls',n1+' and a Grunt',tm,'Meteor Falls','flannery',r+1);B('chimney-admin',n1,tm,'Mt. Chimney','flannery',r+2);B('chimney-boss',bs,tm,'Mt. Chimney','flannery',mx+1);B('aarune','Aarune','Trainer','Fiery Path','flannery','aarune',{opt:1});B('flannery','Flannery','Leader','Lavaridge Town','flannery','4',{end:1,sp:'Fire'});B('norman','Norman','Leader','Petalburg City','norman','5',{end:1,sp:'Normal'})
B('southern-island',n2+' and a Grunt',tm,'Southern Island','winona',r+3);B('weather',n1,tm,'Route 119','winona',r+4);B('rival-3','Brendan or May','Rival','Route 119','winona','r3');B('winona','Winona','Leader','Fortree City','winona','6',{end:1,sp:'Flying'})
B('rival-4','Brendan or May','Rival','Lilycove City','tateliza','r4');B('pyre',n2,tm,'Mt. Pyre','tateliza',r+5);B('hideout',n2,tm,hide,'tateliza',r+6);B('tateliza','Tate & Liza','Leaders','Mossdeep City','tateliza','7',{end:1,dbl:1,sp:'Psychic'})
B('seafloor',bs,tm,'Seafloor Cavern','wallace',mx+2);B('wallace','Wallace','Leader','Sootopolis City','wallace','8',{end:1,sp:'Water'})
B('wally-2','Wally','Trainer','Victory Road','league','w2');for(const[k,n,s]of[['e1','Sidney','Dark'],['e2','Phoebe','Ghost'],['e3','Glacia','Ice'],['e4','Drake','Dragon']])B(kebab(n),n,'Elite Four','Pokémon League','league',k,{sp:s});B('champion','Steven','Champion','Pokémon League','league','c',{end:1,sp:'Steel'})
B('zinnia-1','Zinnia','Trainer','Meteor Falls',P,'z1');B('zinnia-2','Zinnia','Trainer','Sky Pillar',P,'z2')
// ---- splits
const N=['Roxanne','Brawly','Wattson','Flannery','Norman','Winona','Tate & Liza','Wallace','Pokémon League','After the Champion']
const dur=[['hm-cut'],['old-rod'],['hm-rock-smash','bike'],['hm-strength'],['go-goggles'],['hm-surf','hm-fly','good-rod','devon-scope'],['super-rod'],['hm-dive','eon-flute'],['hm-waterfall'],[]]
const cap=s=>{const b=bosses.find(b=>b.split===s&&b.endsSplit);return b?Math.max(...b.variants.flatMap(x=>x.team.map(m=>m.level))):null}
const L=[...areas.values()];for(const a of L)a.pools.sort((x,y)=>ix(x.from)-ix(y.from));L.sort((x,y)=>ix(x.pools[0].from)-ix(y.pools[0].from))
const ids=new Set(L.map(a=>a.id));for(const o of[...items,...bosses])if(!ids.has(o.area)){ids.add(o.area);L.push({id:o.area,name:({'team-magma-aqua-hideout':'Team Hideout','ss-tidal':'S.S. Tidal'})[o.area]??o.area.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ').replace(/^Mt /,'Mt. ').replace('Pokemon','Pokémon'),pools:[]})}
if(process.argv[3])for(const s of IDS)console.log('##',s,items.filter(i=>i.from===s&&(process.argv[3]==='all'||i.confidence!=='verified')).map(i=>`${i.item}@${i.area}${i.confidence==='verified'?'':'?('+i.how.slice(0,110)+')'}`).join('; '))
const id=v('omega-ruby','alpha-sapphire')
write({format:1,id,title:v('Omega Ruby','Alpha Sapphire'),region:'Hoenn',platform:'3ds',baseGen:6,gameVersion:'1.4',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits:IDS.map((s,i)=>({id:s,name:N[i],boss:s===P?null:s==='league'?'champion':s,levelCap:cap(s),grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:dur[i]})),areas:L,items,bosses,changes:{species:{},moves:{},abilities:{}},
 sources:[{label:'PKHeX encounter tables',url:'https://github.com/kwsch/PKHeX',note:'Wild tables taken from the game files, gifts, trades and static Pokémon with their levels.'},{label:'PokeAPI data',url:'https://github.com/PokeAPI/pokeapi',note:'Rate of each encounter slot.'},{label:'altissimo1: Hoenn locations',url:'https://altissimo1.github.io/',note:'Item places and what each needs.'},{label:'Bulbapedia',url:'https://bulbapedia.bulbagarden.net/wiki/Hoenn_Route_120',note:'What blocks the way: Granite Cave opens after Brawly, Route 120 south of the bridge after Winona, New Mauville after the clash in the Cave of Origin.'},{label:'Gamer Guides walkthrough',url:'https://www.gamerguides.com/pokemon-omega-ruby-alpha-sapphire/guide',note:'Order of areas.'},{label:'Original Nuzlocke Tracker',url:'https://github.com/Bassel-T/nuzlocke.app',note:'Boss teams.'}]})
