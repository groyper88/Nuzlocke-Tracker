import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems,readBackup,diffMoves,diffSpecies,sp,mv,ab,it} from './lib.mjs'
import {altItems} from './altitems.mjs'
import {IDS,nxt,late,REQ,slug} from './maps.mjs'
const doc=n=>fs.readFileSync(HOME+'/work/dv/rr_'+n+'.txt','utf8').split('\n')
const FIXS={'Flabébé':'Flabebe','Flabebe':'Flabebe'}
const S=x=>sp((FIXS[x]??x).replace('♀','-F').replace('♂','-M'))
// ---- parse the area document
const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim())
const A=[];{const L=doc('area');let a=null,m='',sb=null
  for(let i=45;i<L.length;i++){const l=L[i],c=cells(l)
    if(/^\|/.test(l)&&c.length===1&&/^o-+o/.test(L[i-1]??'')&&/^(o|\|)-/.test(L[i+1]??'')){const t=c[0]
      if(/^o-{20,60}o\s*$/.test(L[i-1])){a={name:t,wild:[],tr:[],spec:[]};A.push(a);sb=null;continue}
      if(/^Special Battle/.test(t)){sb={name:t.replace(/^Special Battle - (Leader )?/,''),team:[]};a?.spec.push(sb);continue}
      sb=null;continue}
    if(!a)continue
    if(c.length===5&&c[0]==='Pokemon'&&sb)sb.sw=/Ability/.test(c[2])
    if(c.length===3&&!/^(Method|ID|Pokemon)$/.test(c[0])&&c[2]){if(/^\d+$/.test(c[0])||c[0]==='xxx')a.tr.push(c);else a.wild.push(c)}
    if(c.length===5&&sb&&c[0]!=='Pokemon'){if(sb.sw)[c[2],c[3]]=[c[3],c[2]];const isA=x=>Dex.abilities.get(norm(x)).exists;if(!isA(c[3])&&isA(c[2]))[c[2],c[3]]=[c[3],c[2]];sb.team.push({species:S(c[0]),level:+c[1],abilities:isA(c[3])?[ab(c[3])]:[],...(c[2]&&!/^(-+|None)$/.test(c[2])?{item:it(c[2])}:{}),moves:c[4].split(',').map(x=>mv(x.trim()))})}}}
export {A}
// ---- where things sit
const AT={'Route 101':'roxanne','Route 103':'roxanne','Route 102':'roxanne','Petalburg City':'roxanne','Route 104 South':'roxanne','Petalburg Woods':'roxanne','Route 104 North':'roxanne','Route 116':'roxanne','Rusturf Tunnel':'brawly','Route 106':'brawly','Dewford Town':'brawly','Route 107':'brawly','Granite Cave 1F':'wattson','Granite Cave B1F':'wattson','Granite Cave B2F':'wattson','Route 109':'wattson','Slateport City':'wattson','Route 110':'wattson','Mauville City':'wattson','Route 117':'wattson','Route 111':'flannery','Route 112 South':'flannery','Fiery Path':'flannery','Route 112 North':'flannery','Route 113':'flannery','Route 114':'flannery','Meteor Falls 1F':'flannery','Jagged Pass':'flannery','Route 111 (Desert)':'norman'}
const later1='Route 105|Route 108|Sea Mauville Outside|Sea Mauville Inside|Route 115|Route 118|Route 119 (Mauville)|Weather Institute|Route 119 (Fortree)|Fortree City|Route 120 (Fortree)|Scorched Slab|Scorched Slab Basement|Route 134'
for(const x of later1.split('|'))AT[x]='winona'
for(const x of'Route 120 South-West|Route 121|Safari Zone (1)|Safari Zone (2)|Safari Zone (3)|Safari Zone (4)|Route 122|Route 123|Mt. Pyre 1F / 2F|Mt. Pyre 3F / 4F|Mt. Pyre Summit 1|Mt. Pyre Summit 2|Lilycove City|Magma Hideout|Aqua Hideout|Route 124|Mossdeep City|Route 125|Shoal Cave 1F|Shoal Cave B1F, B2F, B3F|Shoal Cave Ice Room|Route 126|Route 127|Route 128|Ever Grande City|Route 129|Route 130|Route 131|Pacifidlog Town|Route 132|Route 133'.split('|'))AT[x]='tateliza'
for(const x of'Seafloor Cavern Out|Seafloor Cavern Front Rooms|Seafloor Cavern Water Rooms|Seafloor Cavern Back Rooms|Sootopolis City|Cave of Origin 1F|Cave of Origin Other|New Mauville|Soaring in the Sky|Mirage Forest (Any)|Mirage Cave (Any)|Mirage Mountain (Any)|Mirage Island (Any)'.split('|'))AT[x]='juan'
for(const x of'Meteor Falls 1F-2|Meteor Falls B1F|Meteor Falls B1F-2|Victory Road 1F|Victory Road B1F|Victory Road 2F'.split('|'))AT[x]='league'
for(const x of'Sky Pillar|Battle Resort|S.S Tidal|Granite Cave 1F-2'.split('|'))AT[x]='postgame'
const AFTER=new Set('Route 134'.split('|'))
const base=n=>{let m;if(m=n.match(/^Underwater (\d+)/))return['Underwater (Route '+m[1]+')',''];if(m=n.match(/^(Mirage \w+) \(Any\)/))return[m[1],''];if(m=n.match(/^(Route 1\d\d|Safari Zone|Granite Cave|Meteor Falls|Scorched Slab|Mt\. Pyre|Shoal Cave|Seafloor Cavern|Cave of Origin|Sea Mauville|Victory Road)\s+(.+)$/))return[m[1],m[2].replace(/[()]/g,'')];return[n,'']}
const areas=new Map(),area=n=>{const id=slug(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const surf=REQ.surf,dive=[...REQ.surf,...REQ.dive],fall=[...REQ.surf,...REQ.waterfall]
const M={Grass:'walk','Tall Grass':'walk',Walking:'walk',Surfing:'surf',Surf:'surf','Rock Smash':'rock-smash','Old Rod':'old-rod','Good Rod':'good-rod','Super Rod':'super-rod',Horde:'other',DexNav:'other',Birds:'other'}
const seen=new Set()
for(const a of A){if(!a.wild.length)continue;let at=/^Underwater/.test(a.name)?'juan':AT[a.name];const[n,pt]=base(a.name)
  if(!at){if(!seen.has(a.name))problems.push('no split '+a.name);seen.add(a.name);continue}
  if(seen.has(a.name))continue;seen.add(a.name)
  for(const[me,lv,list]of a.wild){const method=M[me];if(!method){problems.push('method '+me);continue}
    const L=list.split(',').map(x=>x.trim()).filter(Boolean),ex=L.map(x=>/\*$/.test(x)),lvls=lv.split('-').map(x=>+x.trim());let from=at,req=[]
    const wet=/^Underwater|Seafloor|Sootopolis|Cave of Origin/.test(a.name)?dive:/league/.test(at)&&/Meteor/.test(a.name)?fall:at==='league'?fall:/Route 1(05|08|15|18|19|2\d|3\d)|Sea Mauville|New Mauville|Fortree|Scorched|Safari|Pyre|Lilycove|Hideout|Mossdeep|Shoal|Pacifidlog|Ever Grande|Weather/.test(a.name)&&IDS.indexOf(at)>=5?surf:[]
    req.push(...wet);if(/^Granite Cave B/.test(a.name))req.push('bike');if(IDS.indexOf(at)>=3&&/Route 11[1-4]|Fiery|Meteor|Jagged/.test(a.name))req.push(...REQ.smash)
    if(method==='surf'){from=late(from,'winona');req.push(...surf)}
    if(method==='rock-smash'){from=late(from,'flannery');req.push(...REQ.smash)}
    if(method==='old-rod'){from=late(from,'brawly');req.push('old-rod')}
    if(method==='good-rod'){from=late(from,'winona');req.push('good-rod')}
    if(method==='super-rod'){from=late(from,'tateliza');req.push('super-rod')}
    if(me==='DexNav'||me==='Birds'||/^Mirage/.test(n)){from=late(from,'juan')}
    if(/Route 111 \(Desert\)/.test(a.name))req.push('go-goggles')
    if(me==='Birds'||/^Mirage/.test(n))req.push('eon-flute')
    const known=['Grass','Tall Grass','Walking'].includes(me),half=ex.filter(Boolean).length
    const rate=i=>L.length===1&&/rod$/.test(method)?100:known&&(L.length-half)*10+half*5===100?(ex[i]?5:10):null
    const un=/^Mirage|Soaring/.test(a.name)||AFTER.has(a.name)
    const note=[pt,me==='Horde'?'Horde battle':me==='DexNav'?'DexNav, after the clash in the Cave of Origin':me==='Birds'?'Soaring in the Sky':me==='Tall Grass'?'Tall grass':'',AFTER.has(a.name)?'the author lists this area after Winona, but it can be reached before':/^Granite Cave B/.test(a.name)?'needs the Mach Bike':/^Mirage/.test(n)?'levels are far above the cap for this split':''].filter(Boolean).join('. ')
    area(n).pools.push({method,from,requires:[...new Set(req)],mons:L.map((x,i)=>({species:S(x.replace(/\*$/,'')),rate:rate(i),min:lvls[0],max:lvls.at(-1)})),confidence:un?'unverified':'verified',...(note?{note:note[0].toUpperCase()+note.slice(1)}:{})})}}
const G=(n,method,from,req,mons,note,un)=>area(n).pools.push({method,from,requires:req,separateCatch:true,mons:mons.map(([s,l])=>({species:S(s),rate:null,min:l,max:l})),confidence:un?'unverified':'verified',...(note?{note}:{})})
G('Route 101','starter','roxanne',[],[['Treecko',5],['Torchic',5],['Mudkip',5]],'Holds an Oran Berry, best IVs')
G('Rustboro City','fossil','norman',['go-goggles'],['Lileep','Anorith','Aerodactyl','Shieldon','Cranidos','Tirtouga','Archen','Tyrunt','Amaura'].map(x=>[x,30]),'Devon Corporation. Wild Pokémon in the Route 111 desert hold the fossils half of the time')
G('Lavaridge Town','egg','flannery',REQ.smash,[['Wynaut',1]],'Egg from the old woman, as in the original game',1)
G('Southern Island','gift','winona',surf,[['Latias',40],['Latios',40]],'Follows from Route 118. Latias in Sinking Sapphire, Latios in Rising Ruby')
G('Route 119','gift','winona',surf,[['Castform',40]],'Weather Institute');G('Route 119','static','winona',[...surf,'devon-scope'],[['Kecleon',40]]);G('Route 120','static','winona',[...surf,'devon-scope'],[['Kecleon',40]])
G('Team Hideout','static','tateliza',surf,[['Voltorb',40],['Electrode',50]],'Magma Hideout or Aqua Hideout')
for(const[n,s]of[['Desert Ruins','Regirock'],['Island Cave','Regice'],['Ancient Tomb','Registeel']])G(n,'static','juan',dive,[[s,60]],'After the Sealed Chamber puzzle')
G('Island Cave','static','juan',dive,[['Regigigas',68]],'Needs the three other golems in the party',1);G('Cave of Origin','static','juan',dive,[['Groudon',65],['Kyogre',65]],'Groudon in Rising Ruby, Kyogre in Sinking Sapphire')
G('Sky Pillar','static','postgame',[],[['Rayquaza',75]],'Delta Episode');G('Soaring in the Sky','static','juan',['eon-flute'],[['Thundurus',65],['Tornadus',65],['Landorus',68],['Dialga',70],['Palkia',70],['Giratina',70]],'Each has its own condition, as in the original game',1)
G('Trackless Forest','static','juan',['eon-flute'],[['Raikou',65],['Entei',65],['Suicune',65]],'Depends on the day',1);G('Pathless Plain','static','juan',['eon-flute'],[['Cobalion',65],['Terrakion',65],['Virizion',65]],'Depends on the day',1);G('Fabled Cave','static','juan',['eon-flute'],[['Reshiram',70],['Zekrom',70]],'',1);G('Gnarled Den','static','juan',['eon-flute'],[['Kyurem',70]],'',1)
G('Sea Mauville','static','postgame',dive,[['Ho-Oh',70],['Lugia',70]],'Ho-Oh in Rising Ruby, Lugia in Sinking Sapphire',1);G('Sea Mauville','static','juan',dive,[['Spiritomb',60]],'',1)
G('Littleroot Town','gift','postgame',[],['Chikorita','Cyndaquil','Totodile','Turtwig','Chimchar','Piplup','Snivy','Tepig','Oshawott'].map(x=>[x,5]),'From Professor Birch');G('Battle Resort','gift','postgame',[],[['Camerupt',80],['Sharpedo',80]])
// ---- items: original ground items and gifts, new shops
const PG={};for(const[s,l]of Object.entries({roxanne:'littleroot-town oldale-town route-101 route-102 route-103 petalburg-city route-104 petalburg-woods rustboro-city route-116',brawly:'rusturf-tunnel dewford-town route-106 route-107',wattson:'granite-cave slateport-city route-109 route-110 mauville-city route-117 verdanturf-town trick-house',flannery:'route-111 route-112 fiery-path route-113 route-114 route-115 fallarbor-town meteor-falls mt-chimney jagged-pass lavaridge-town',winona:'route-105 route-108 route-118 route-119 route-120 route-123 route-134 fortree-city scorched-slab sea-mauville southern-island',tateliza:'route-121 route-122 mt-pyre lilycove-city safari-zone route-124 route-125 route-126 route-127 route-128 route-129 route-130 route-131 route-132 route-133 mossdeep-city shoal-cave pacifidlog-town team-magma-aqua-hideout ever-grande-city',juan:'new-mauville cave-of-origin seafloor-cavern sootopolis-city',league:'victory-road',postgame:'battle-resort crescent-isle gnarled-den sky-pillar ss-tidal'}))for(const p of l.split(' '))PG[p]=s
const gates={Cut:{from:'brawly',req:REQ.cut},'Rock Smash':{from:'flannery',req:REQ.smash},Strength:{from:'norman',req:REQ.strength},Surf:{from:'winona',req:REQ.surf},Dive:{from:'juan',req:REQ.dive},Waterfall:{from:'league',req:REQ.waterfall},'Mach Bike':{from:'wattson',req:['bike']},'Acro Bike':{from:'wattson',req:['bike']}}
const place=(p,where,note,name,PART='')=>{let from=PG[p];if(!from)return null;let req=[],un=false
  if(/Contest Hall|purchas|Berry ?Blend/i.test(note+where)&&/Contest/.test(note))return null
  if(p==='route-111'&&/desert|sand|northeast|Mirage/i.test(where+note)||/Fossil/.test(name)&&p==='route-111'){from='norman';req.push('go-goggles')}
  if(['flannery'].includes(from)&&!/route-115/.test(p))req.push(...REQ.smash)
  if(p==='route-115')un=!/Surf/.test(note)
  if(from==='winona'||from==='tateliza')req.push(...REQ.surf);if(from==='juan')req.push(...dive);if(from==='league')req.push(...fall)
  if(p==='granite-cave'&&/B[12]F/.test(where+PART)){from='wattson';req.push('bike')}
  if(/Obtained from (Roxanne|Brawly|Wattson|Flannery|Norman|Winona|Tate|Liza|Wallace)/.test(where)){const i=['Roxanne','Brawly','Wattson','Flannery','Norman','Winona','Tate','Wallace'].findIndex(x=>where.includes(x));from=late(from,IDS[i+1])}
  if(/Groudon\/Kyogre|Groudon|Kyogre/.test(note))from=late(from,'juan')
  if(p==='route-123'&&!/Requires Surf/.test(note)||p==='route-120'&&!/Kecleon/.test(note))from=late(from,'tateliza')
  if(/Underwater/i.test(where+PART)){from=late(from,'juan');req.push(...dive)}
  return{from,req,un}}
const after={Roxanne:'brawly',Brawly:'wattson',Wattson:'flannery',Flannery:'norman',Norman:'winona',Winona:'tateliza',Tate:'juan',Wallace:'league',Wally:'wattson'}
const items=altItems({region:'Hoenn',caption:/Omega Ruby/,place,gates,badges:IDS,league:'postgame',later:late,after,mart:false}).filter(i=>i.kind!=='item'||Dex.items.get(norm(i.item)).exists)
const shop=(area,from,list,req=[],how='Shop')=>{for(const x of list.split(', ')){const m=x.match(/^(TM\d+) (.+)$/);items.push({item:m?m[1].toLowerCase():it(x),kind:'mart',...(m?{move:mv(m[2])}:{}),area,from,requires:req,how,confidence:'verified'})}}
shop('slateport-city','wattson','Fire Stone, Water Stone, Leaf Stone, Thunder Stone, Sun Stone, Moon Stone, Whipped Dream, Sachet');shop('slateport-city','wattson','Deep Sea Tooth, Deep Sea Scale, Dragon Scale, King\'s Rock, Metal Coat, Up-Grade',[],'Slateport Market');shop('fallarbor-town','flannery','Dawn Stone, Dusk Stone, Shiny Stone',REQ.smash)
shop('lilycove-city','tateliza','TM66 Payback, TM74 Gyro Ball, TM84 Poison Jab, TM90 Substitute, TM91 Flash Cannon, TM95 Snarl, Heart Scale, Dubious Disc, Electirizer, Magmarizer, Protector, Razor Claw, Razor Fang, Reaper Cloth',surf,'Department Store, 3F')
for(const[from,l,b]of[['tateliza','Audinite, Blastoisinite, Cameruptite, Galladite, Gengarite, Lucarionite, Sharpedonite',6],['league','Garchompite, Metagrossite',8]])for(const x of l.split(', '))items.push({item:it(x),kind:'mart',area:'any-poke-mart',from,requires:['badge-'+b],how:`Any Poké Mart with ${b} badges`,confidence:'verified'})
const gg=items.filter(i=>i.item==='go-goggles');if(!gg.length)items.push({item:'go-goggles',kind:'key',area:'lavaridge-town',from:'norman',requires:[],how:'From your rival, after the Gym',confidence:'verified'})
// ---- bosses
const bosses=[],find=(a,s,k=0)=>A.filter(x=>x.name===a).flatMap(x=>x.spec).filter(x=>x.name===s)[k]?.team
const B=(id,name,title,ar,split,src,o={})=>bosses.push({id,name,title,area:slug(ar),split,endsSplit:!!o.end,...(o.dbl?{double:true}:{}),...(o.sp?{specialty:o.sp}:{}),variants:src.map(([w,a,s,k])=>{const t=find(a,s,k);if(!t?.length)problems.push('team '+a+' '+s);return{...(w?{when:w}:{}),team:t??[]}}),confidence:'verified'})
const sh=(a,s,k)=>[[null,a,s,k]],rv=a=>['Treecko','Torchic','Mudkip'].map(x=>['You chose '+x,a,`Rival (${x})`])
const two=(a,x,y)=>[['Rising Ruby',a,x],['Sinking Sapphire',a,y]]
{const r3=A.find(x=>x.name==='Route 103').tr.slice(0,3);bosses.push({id:'rival-1',name:'Brendan or May',title:'Rival',area:'route-103',split:'roxanne',endsSplit:false,variants:r3.map(t=>{const[,s,l]=t[2].match(/^(\w+) (\d+)/);return{when:'They have '+s,team:[{species:S(s),level:+l,abilities:[],moves:[]}]}}),confidence:'verified'})}
B('roxanne','Roxanne','Leader','Rustboro City','roxanne',sh('Rustboro Gym','Roxanne'),{end:1,sp:'Rock'});B('brawly','Brawly','Leader','Dewford Town','brawly',sh('Dewford Gym','Brawly'),{end:1,sp:'Fighting'})
B('rival-2','Brendan or May','Rival','Route 110','wattson',['Treecko','Torchic','Mudkip'].map(x=>['Rival line of '+x,'Route 110',`Rival (${x})`]));B('wally-1','Wally','Trainer','Mauville City','wattson',sh('Mauville City','Wally'));B('wattson','Wattson','Leader','Mauville City','wattson',sh('Mauville Gym','Wattson'),{end:1,sp:'Electric'})
B('meteor-falls','Tabitha or Shelly','Admin','Meteor Falls','flannery',two('Meteor Falls 1F','Tabitha','Shelly'));B('chimney-admin','Tabitha or Shelly','Admin','Mt. Chimney','flannery',two('Mt. Chimney','Tabitha','Shelly'));B('chimney-boss','Maxie or Archie','Team leader','Mt. Chimney','flannery',two('Mt. Chimney','Maxie','Archie'));B('flannery','Flannery','Leader','Lavaridge Town','flannery',sh('Lavaridge Gym','Flannery'),{end:1,sp:'Fire'})
B('norman','Norman','Leader','Petalburg City','norman',sh('Petalburg Gym','Norman'),{end:1,sp:'Normal'})
B('southern-island','Courtney or Matt','Admin','Southern Island','winona',two('Southern Island','Courtney','Matt'));B('weather','Tabitha or Shelly','Admin','Route 119','winona',two('Weather Institute','Tabitha','Shelly'));B('rival-3','Brendan or May','Rival','Route 119','winona',rv('Route 119 (Fortree)').map(x=>['Rival line of '+x[0].slice(10),x[1],x[2]]));B('winona','Winona','Leader','Fortree City','winona',sh('Fortree Gym','Winona'),{end:1,sp:'Flying'})
const where=(s,re)=>A.filter(x=>re.test(x.name)&&x.spec.some(y=>y.name===s)).map(x=>x.name)
B('pyre','Courtney or Matt','Admin','Mt. Pyre','tateliza',two('Mt. Pyre Summit 2','Courtney','Matt'));B('rival-4','Brendan or May','Rival','Lilycove City','tateliza',rv('Lilycove City').map(x=>['Rival line of '+x[0].slice(10),x[1],x[2]]));B('hideout','Courtney or Matt','Admin','Team Hideout','tateliza',[['Rising Ruby','Magma Hideout','Courtney'],['Sinking Sapphire','Aqua Hideout','Matt']])
B('tateliza','Liza & Tate','Leaders','Mossdeep City','tateliza',sh('Mossdeep Gym','Liza & Tate'),{end:1,dbl:1,sp:'Psychic'})
B('seafloor','Maxie or Archie','Team leader','Seafloor Cavern','juan',two('Seafloor Cavern Back Rooms','Maxie','Archie'));B('juan','Wallace','Leader','Sootopolis City','juan',sh('Sootopolis Gym','Wallace'),{end:1,sp:'Water'})
B('wally-2','Wally','Trainer','Victory Road','league',sh('Victory Road 2F','Wally'));for(const[n,t]of[['Sidney','Dark'],['Phoebe','Ghost'],['Glacia','Ice'],['Drake','Dragon']])B(kebab(n),n,'Elite Four','Pokémon League','league',sh('Pokémon League',n),{sp:t})
B('champion','Steven','Champion','Pokémon League','league',sh('Pokémon League','Steven'),{end:1,sp:'Steel'})
B('zinnia','Zinnia','Trainer','Sky Pillar','postgame',sh('Sky Pillar','Zinnia'))
console.log('spec at',A.filter(x=>x.spec.length).slice(-14).map(x=>x.name+':'+x.spec.map(s=>s.name)).join(' | ').slice(0,900))
// ---- changes
const rom=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/rrss.js');for(const p of Object.values(rom.poks))if(Array.isArray(p.learnset_info))p.learnset_info={learnset:p.learnset_info}
for(const[k,n]of[['\ue08f','Nidoran-F'],['\ue08e','Nidoran-M']]){rom.poks[n]=rom.poks['Nidoran'+k];delete rom.poks['Nidoran'+k]}
const BAD=/-(attack|defense|speed|sky|origin|wash|heat|frost|fan|mow|sandy|trash|sunny|rainy|snowy|therian|black|white|resolute|pirouette|zen|small|large|super|blade|mega|primal|f|eternal|10|complete)/i
const poks=Object.fromEntries(Object.entries(rom.poks).filter(([n])=>!BAD.test(n)||/^nidoran/i.test(n)))
const species=diffSpecies(poks,6),moves=diffMoves(rom.moves,6)
// document types against the dump
{const L=doc('poke');let cur;const T={};for(const l of L){const m=l.match(/^#\d+ (.+)$/);if(m){cur=m[1].trim();continue}const t=l.match(/^Type: .+>>\s*(.+)$/);if(t&&cur)T[sp(cur)]=t[1].split('/').map(x=>x.trim())}
 for(const[k,t]of Object.entries(T))if((species[k]?.types??[]).join()!==t.join())console.log('type conflict',k,'doc',t.join('/'),'rom',species[k]?.types);for(const[k,c]of Object.entries(species))if(c.types&&!T[k])console.log('type only in rom',k,c.types.join('/'))}
{const L=doc('att').slice(24);let cur;const D={};for(let i=0;i<L.length;i++){if(/^=+$/.test(L[i]))cur=mv(L[i-1].trim());const m=L[i].match(/^(Power|PP|Accuracy|Type)\s+(\S+) >> (\S+)/);if(m&&cur)(D[cur]??={})[m[1].toLowerCase()]=/Type/.test(m[1])?m[3]:+m[3]}
 for(const[k,c]of Object.entries(D))for(const f in c)if(moves[k]?.[f]!==c[f]){console.log('move doc only',k,f,c[f],'rom',moves[k]?.[f]);(moves[k]??={})[f]??=c[f]}
 for(const[k,c]of Object.entries(moves))for(const f in c)if(D[k]?.[f]===undefined){console.log('move rom only',k,f,c[f]);if(f!=='pp')delete c[f]}
 for(const k in moves)if(!Object.keys(moves[k]).length)delete moves[k]}
for(const l of doc('evo')){const c=cells(l);if(/^\d{3}$/.test(c[0])&&c.length>=4){const how=(c.length>=6&&/^Lv/.test(c[4])?c[4].replace(/^Lv\. (\d+).*/,'Level $1'):c[3]).replace(/\.$/,'');if(/^\(?Lv|^\d+/.test(how)||/Level|Use|level/.test(how))(species[S(c[1])]??={}).evolutions=[...(species[S(c[1])].evolutions??[]),{to:S(c[2]),how:how.replace(/^(\d+)$/,'Level $1')}];else problems.push('evo '+l.slice(0,90))}}
const caps=[16,19,28,38,42,50,62,67,79,null]
const N=['Roxanne','Brawly','Wattson','Flannery','Norman','Winona','Liza & Tate','Wallace','Pokémon League','After the Champion']
const dur=[['hm-cut'],['old-rod'],['hm-rock-smash','bike'],['hm-strength'],['go-goggles'],['hm-surf','hm-fly','good-rod','devon-scope'],['super-rod'],['hm-dive','eon-flute'],['hm-waterfall'],[]]
for(const b of bosses.filter(b=>b.endsSplit)){const i=IDS.indexOf(b.split),m=Math.max(...b.variants.flatMap(v=>v.team.map(t=>t.level)));if(m!==caps[i])console.log('cap',b.id,m,caps[i])}
const L=[...areas.values()];for(const a of L)a.pools.sort((x,y)=>IDS.indexOf(x.from)-IDS.indexOf(y.from));L.sort((x,y)=>IDS.indexOf(x.pools[0].from)-IDS.indexOf(y.pools[0].from))
const ids=new Set(L.map(a=>a.id));for(const o of[...items,...bosses])if(!ids.has(o.area)){ids.add(o.area);L.push({id:o.area,name:o.area==='any-poke-mart'?'Any Poké Mart':o.area.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ').replace(/^Mt /,'Mt. ').replace('Pokemon','Pokémon'),pools:[]})}
write({format:1,id:'rising-ruby-sinking-sapphire',title:'Rising Ruby / Sinking Sapphire',region:'Hoenn',platform:'3ds',baseGen:6,gameVersion:'2.1.0',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits:IDS.map((id,i)=>({id,name:N[i],boss:id==='postgame'?null:id==='league'?'champion':id,levelCap:caps[i],grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:dur[i]})),areas:L,items,bosses,changes:{species,moves,abilities:{}},sources:[{label:'Drayano: Rising Ruby and Sinking Sapphire v2.1.0 documents',url:'https://drive.google.com/drive/folders/0B-zmEVN0Mas6Q3lLbDJDaWNyaVU',note:'Encounters, gifts, shops, trainers, evolutions and moves.'},{label:'hzla Dynamic Calc, data dumped from the ROM',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Types, stats, abilities, learnsets and moves, checked against the documents.'},{label:'altissimo1: Hoenn locations',url:'https://altissimo1.github.io/',note:'Original item places and what each needs. The hack only changes shops.'}]})
