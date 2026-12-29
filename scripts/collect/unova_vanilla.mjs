// Black, White, Black 2, White 2. Usage: node unova_vanilla.mjs black|white|black2|white2 (after unova_dump.py wrote ~/work/unova/<game>.json)
import fs from 'node:fs'
import {HOME,ab,it,mv,kebab,norm,write,problems,Dex} from './lib.mjs'
import {altItems} from './altitems.mjs'
import * as U1 from './unova1.mjs'
import * as U2 from './unova2.mjs'
const V=process.argv[2],TWO=/2$/.test(V),W=/white/.test(V),U=TWO?U2:U1,{order,ix,later,SPLIT,BYID}=U
const D=JSON.parse(fs.readFileSync(`${HOME}/work/unova/${V}.json`,'utf8')),G5=Dex.forGen(5)
const orig=JSON.parse(fs.readFileSync('/home/user/nuzlocke-tracker/data/original/league.json','utf8'))[TWO?'b2w2':'bw']
const BASE={};for(const s of Dex.species.all())if(!s.forme&&s.num>0)BASE[s.num]??=s
const spn=(n,f)=>n===550&&f===1?'basculin-blue-striped':n===550?'basculin':kebab(BASE[n].name)
const named=n=>{const s=Dex.species.get(norm(n));if(!s.exists)problems.push('species '+n);return n==='Basculin-Blue-Striped'?'basculin-blue-striped':kebab(s.name)}
const SURF=['hm-surf'],surfAt=TWO?'skyla':'icirrus',first=order[1],P='postgame'
Object.assign(SPLIT,TWO?{'Clay Tunnel':P,'Nature Preserve':P}:{'Dragonspiral Tower':'opelucid'});for(const a in SPLIT)if(!/~/.test(a))BYID[kebab(a)]=SPLIT[a]
if(TWO)Object.assign(BYID,{'pokemon-world-tournament':'skyla','royal-unova':P,'challengers-cave':P,'big-stadium':'elesa','small-court':'elesa'})
// ---- wild Pokémon
const areas=new Map(),A=n=>{const id=kebab(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const CAVE=/Cave|Tower|Mountain|Tunnel|Passage|Ruins|Chamber|Victory|Relic Castle|Laboratory/,BRIDGE=/Drawbridge|Marvelous Bridge/
const zone=z=>{let a=z.name,i=z.i,sub='',from,req=[]
  if(a==='Guidance Chamber')a='Mistralton Cave',sub='Guidance Chamber'
  if(a==='Trial Chamber')a='Victory Road',sub='Trial Chamber'
  if(/^(Rock Peak|Iceberg|Iron) Chamber$/.test(a))a='Underground Ruins'
  from=SPLIT[a]??SPLIT[a.replace("'",'’')]
  if(U.SURFONLY.includes(a))req.push(...SURF)
  if(a==='Pinwheel Forest'){sub=i===154?'Outer area':'Inner forest';if(!TWO)from=i===154?'nacrene':'castelia'}
  if(a==='Desert Resort')sub=i===157?'Entrance':'Desert'
  if(a==='Dreamyard'){sub=i===153?'Basement':'';if(!TWO){req.push('hm-cut');if(i===153)from=P}}
  if(a==='Relic Castle'){const lv=z.t[0].grass[0][2];if(TWO){if(i<162)sub='1F and B1F';else sub='Lower floors, through the Relic Passage',from='skyla',req.push('badge-5')}else if(lv<30)sub='1F and B1F';else if(lv<40)sub='B2F to B5F, open during the Team Plasma visit',from='opelucid';else sub='Maze and lowest floors',from=P}
  if(a==='Dragonspiral Tower')sub=i<207?'Outside':'Inside'
  if(a==='Wellspring Cave'&&i===325)sub='B1F',req.push(...SURF),from=later(from,surfAt)
  if(a==='Giant Chasm')sub=i===230?'Outside':i===231||i===234?'Cave':'Crater forest'
  if(a==='Celestial Tower')sub=(i-337)+'F'
  if(a==='Floccesy Ranch')sub=i===444?'Outer area':'Inner area';if(a==='Virbank Complex')sub=i===456?'Outer area':'Inner area'
  if(a==='Reversal Mountain')sub=i===461?'Outside':'Inside'
  if(a==='Castelia City')sub='Empty lot, reached through the sewers'
  if(a==='Relic Passage'){if(i===503)sub='Castelia Sewers side';else sub='Central part and Driftveil side',from='skyla'}
  if(a==='Seaside Cave')sub=i===515?'1F':'B1F'
  if(TWO&&a==='Victory Road'&&i===228)sub="Ruins near N's Castle",from=P
  if(!from)problems.push('zone '+z.name)
  return{a,sub,from,req}}
const KIND={grass:['walk'],dark:['walk','Dark grass'],special:['other'],surf:['surf',null,SURF,surfAt],surfspecial:['surf','Rippling water',SURF,surfAt],fish:['super-rod',null,['super-rod'],P],fishspecial:['super-rod','Rippling water',['super-rod'],P]}
const SEAS=['spring','summer','autumn','winter'],acc=new Map()
for(const z of D.zones){const e=z.enc&0x1fff;if(z.enc===65535||e>=D.enc.length)continue;z.t=D.enc[e];const Z=zone(z)
  for(const k in KIND){if(!z.t[0][k])continue;let[m,label,r=[],f]=KIND[k],from=Z.from,req=[...Z.req];if(f)from=later(from,f);req.push(...r)
    if(k==='special'){label=BRIDGE.test(z.name)?'Flying shadow on the bridge':CAVE.test(z.name)&&!/Outside/.test(Z.sub)?'Dust cloud':'Rustling grass';if(!/shadow/.test(label)){req.push('badge-1');from=later(from,first)}}
    if(k==='dark'){if(z.name==='Route 1'&&!TWO)req.push(...SURF),from='icirrus';if(z.name==='Route 16')req.push('hm-strength');if(z.name==='Dreamyard')from=P}
    const key=[Z.a,Z.sub,k].join('|');if(!acc.has(key))acc.set(key,{Z,k,m,label,from,req,mons:new Map(),n:z.t.length});const o=acc.get(key)
    z.t.forEach((s,si)=>{const sum={};for(const[n,fm,lo,hi,rt]of s[k]??[]){if(!n)continue;const id=spn(n,fm);(sum[id]??=[0,99,0]);sum[id][0]+=rt;sum[id][1]=Math.min(sum[id][1],lo);sum[id][2]=Math.max(sum[id][2],hi)}
      for(const id in sum){const c=o.mons.get(id)??{r:0,lo:99,hi:0,s:new Set()};c.r=Math.max(c.r,sum[id][0]);c.lo=Math.min(c.lo,sum[id][1]);c.hi=Math.max(c.hi,sum[id][2]);c.s.add(si);o.mons.set(id,c)}})}}
for(const o of acc.values()){const mons=[...o.mons].map(([species,c])=>({species,rate:c.r,min:c.lo,max:c.hi})).sort((a,b)=>b.rate-a.rate);let sea=''
  if(o.n===4){const by={};for(const[id,c]of o.mons)if(c.s.size<4)(by[[...c.s].map(i=>SEAS[i]).join(', ')]??=[]).push(Dex.species.get(id).name);sea=Object.entries(by).map(([k,v])=>`Only in ${k}: ${v.join(', ')}`).join('. ')}
  const note=[o.Z.sub,o.label,sea,!TWO&&o.Z.sub==='Outside'&&o.Z.a==='Dragonspiral Tower'?'Listed after Brycen, when the story leads here':''].filter(Boolean).join('. ')
  A(o.Z.a).pools.push({method:o.m,from:o.from,requires:[...new Set(o.req)],mons,confidence:'verified',...(note?{note}:{})})}
const S=(area,method,from,mons,o={})=>A(area).pools.push({method,from,requires:o.req??[],separateCatch:true,mons:mons.map(m=>({species:named(m),rate:null,min:o.lv??null,max:o.lv??null})),confidence:o.un?'unverified':'verified',...(o.note?{note:o.note}:{})})
const swarm=(o)=>{for(const[a,x]of Object.entries(o)){const m=Array.isArray(x)?x[+W]:x;A(a).pools.push({method:'walk',from:P,requires:[],mons:[{species:named(m),rate:40,min:TWO?40:15,max:55}],confidence:'verified',note:'Swarm, after the Elite Four'})}}
const FOSS=['Omanyte','Kabuto','Aerodactyl','Lileep','Anorith','Cranidos','Shieldon']
const MONKEY='Pansage if you chose Tepig, Pansear if you chose Oshawott, Panpour if you chose Snivy'
if(!TWO){
 S('Nuvema Town','starter','striaton',['Snivy','Tepig','Oshawott'],{lv:5});S('Dreamyard','gift','striaton',['Pansage','Pansear','Panpour'],{lv:10,note:'From a girl in the Dreamyard. '+MONKEY})
 S('Nacrene City','fossil','nimbasa',['Tirtouga','Archen'],{lv:25,note:'Choose one fossil from the Backpacker in Relic Castle, then revive it at the Nacrene Museum'});S('Nacrene City','fossil',P,FOSS,{lv:25,note:'Revive the fossil at the Nacrene Museum'})
 S('Nacrene City','trade','castelia',[W?'Cottonee':'Petilil'],{lv:15,note:`Trade a ${W?'Petilil':'Cottonee'}, found in the inner Pinwheel Forest`});S('Driftveil City','trade','driftveil',[W?'Basculin-Blue-Striped':'Basculin'],{lv:25,note:'Trade a Minccino'})
 S('Route 7','trade','mistralton',['Emolga'],{lv:30,note:'Trade a Boldore'});S('Undella Town','trade',P,['Munchlax'],{lv:60,note:'Trade a Cinccino, only in summer'});S('Route 15','trade',P,['Rotom'],{lv:60,note:'Trade a Ditto'})
 S('Route 6','static','mistralton',['Foongus'],{lv:20,note:'Looks like an item ball'});S('Route 10','static','league',['Foongus'],{lv:30,note:'Looks like an item ball'});S('Route 10','static','league',['Amoonguss'],{lv:40,note:'Looks like an item ball'})
 S('Route 18','egg','icirrus',['Larvesta'],{lv:1,req:SURF,note:'Egg from the Pokémon Ranger in the house'});S('Mistralton Cave','static','icirrus',['Cobalion'],{lv:42,req:SURF,note:'Guidance Chamber'})
 S('Pinwheel Forest','static','icirrus',['Virizion'],{lv:42,req:SURF,note:'Rumination Field, after meeting Cobalion in Mistralton Cave'});S('Victory Road','static','league',['Terrakion'],{lv:42,req:SURF,note:'Trial Chamber, after meeting Cobalion in Mistralton Cave'})
 S('Route 7','static',P,[W?'Thundurus':'Tornadus'],{lv:40,un:1,note:'Roams Unova. The sources do not say from which badge'})
 S("N's Castle",'static','league',[W?'Zekrom':'Reshiram'],{lv:50});S('Desert Resort','static',P,['Darmanitan'],{lv:35,note:'Use the RageCandyBar on the statues'});S('Dreamyard','static',P,['Musharna'],{lv:50,note:'Basement, on Fridays'})
 S('Relic Castle','static',P,['Volcarona'],{lv:70,note:'Lowest floor'});S('Giant Chasm','static',P,['Kyurem'],{lv:75});S('Abundant Shrine','static',P,['Landorus'],{lv:70,un:1,note:'Needs Tornadus and Thundurus in the party, so a trade'});S('Marvelous Bridge','gift',P,['Magikarp'],{lv:5,note:'Sold for 500'})
 S('Liberty Garden','static','castelia',['Victini'],{lv:15,un:1,note:'Needs the Liberty Pass, given out until 2011'});S('Castelia City','gift','castelia',['Zorua'],{lv:10,un:1,note:'Needs the event Celebi'});S('Lostlorn Forest','static','nimbasa',['Zoroark'],{lv:25,un:1,note:'Needs an event Raikou, Entei or Suicune'})
 swarm({'Route 1':"Farfetch’d",'Route 2':'Wynaut','Route 3':['Volbeat','Illumise'],'Route 4':'Hippopotas','Route 5':'Smeargle','Route 6':['Plusle','Minun'],'Route 7':'Sentret','Route 8':'Croagunk','Route 9':['Houndour','Poochyena'],'Route 10':'Tyrogue','Route 11':['Shroomish','Paras'],'Route 12':'Doduo','Route 13':'Shuppet','Route 14':'Yanma','Route 15':'Mankey','Route 16':'Pineco','Route 18':'Exeggcute'})
}else{
 S('Aspertia City','starter','cheren',['Snivy','Tepig','Oshawott'],{lv:5});S('Driftveil City','gift','clay',['Zorua'],{lv:25,note:"N's Zorua, after beating Rood"})
 S('Route 4','trade','elesa',[W?'Cottonee':'Petilil'],{lv:20,note:`Trade a ${W?'Petilil':'Cottonee'}`});S('Route 4','static','elesa',[W?'Braviary':'Mandibuzz'],{lv:25,note:`Only on ${W?'Mondays':'Thursdays'}. Has its hidden ability`})
 S('Relic Castle','static','skyla',['Volcarona'],{lv:35,req:['badge-5'],note:'Lowest room, through the Relic Passage'})
 S('Route 6','gift','skyla',['Deerling'],{lv:30,note:'From a scientist in the research lab. Has its hidden ability'});S('Route 6','static','skyla',['Foongus'],{lv:29,note:'Looks like an item ball'});S('Route 7','static','skyla',['Foongus'],{lv:36,note:'Looks like an item ball'});S('Route 7','trade','skyla',['Gigalith'],{lv:35,note:'Trade an Emolga'})
 S('Undella Bay','static','drayden',['Jellicent'],{lv:40,req:SURF,note:`Only on ${W?'Thursdays':'Mondays'}. Has its hidden ability`});S('Route 13','static','drayden',['Cobalion'],{lv:45});S('Route 11','static','drayden',['Virizion'],{lv:45});S('Route 11','static','drayden',['Amoonguss'],{lv:47,note:'Looks like an item ball'})
 S('Humilau City','trade','marlon',['Tangrowth'],{lv:45,note:'Trade a Mantine'});S('Route 22','static','marlon',['Amoonguss'],{lv:47,note:'Looks like an item ball'});S('Route 22','static','ghetsis',['Terrakion'],{lv:45,req:['badge-8'],note:'After beating Marlon'})
 S('Seaside Cave','static','ghetsis',['Crustle'],{lv:42,req:['badge-8',...SURF],note:'Use the Colress MCHN from Route 22'});S('Route 23','static','league',['Amoonguss'],{lv:56,note:'Looks like an item ball'})
 S('Castelia City','gift',P,['Eevee'],{lv:10,note:'From Amanita. Has its hidden ability'});S('Dreamyard','static',P,[W?'Latias':'Latios'],{lv:68});S('Dragonspiral Tower','static',P,[W?'Reshiram':'Zekrom'],{lv:70,note:`Needs the ${W?'Light':'Dark'} Stone from N`})
 S('Giant Chasm','static',P,['Kyurem'],{lv:70,note:`After ${W?'Reshiram':'Zekrom'}`});S('Nacrene City','static',P,['Uxie'],{lv:65,note:'After the Cave of Being'});S('Celestial Tower','static',P,['Mesprit'],{lv:65,note:'After the Cave of Being'});S('Route 23','static',P,['Azelf'],{lv:65,note:'After the Cave of Being'})
 S('Marvelous Bridge','static',P,['Cresselia'],{lv:68,note:'Needs the Lunar Wing from the Strange House'});S('Marvelous Bridge','gift',P,['Magikarp'],{lv:5,note:'Sold for 500'});S('Reversal Mountain','static',P,['Heatran'],{lv:68,note:'Needs the Magma Stone'});S('Twist Mountain','static',P,['Regigigas'],{lv:68,note:'Needs Regirock, Regice and Registeel in the party'})
 S('Underground Ruins','static',P,['Regirock'],{lv:65});S('Underground Ruins','static',P,['Regice'],{lv:65,un:W,note:W?'Needs the Iceberg Key: linked with Black 2 or after Regirock':'Needs the Iceberg Key'});S('Underground Ruins','static',P,['Registeel'],{lv:65,un:!W,note:W?'Needs the Iron Key':'Needs the Iron Key: from White 2 by link'})
 S('Nature Preserve','static',P,['Haxorus'],{lv:60,note:'Shiny'});S('Nacrene City','egg',P,['Happiny'],{lv:1,note:'Gate to Route 3'});S('Nacrene City','fossil',P,['Tirtouga','Archen',...FOSS],{lv:25,note:'Revive the fossil at the Nacrene Museum'});S('Floccesy Town','gift',P,[W?'Dratini':'Gible'],{lv:1,note:'After beating Benga. Shiny'})
 S('Accumula Town','trade',P,['Ambipom'],{lv:40,note:'Trade an Excadrill'});S('Accumula Town','trade',P,['Alakazam'],{lv:40,note:'Trade a Hippowdon'});S('Route 15','trade',P,['Rotom'],{lv:60,note:'Trade a Ditto'})
 S('Liberty Garden','static','burgh',['Victini'],{lv:15,un:1,note:'Needs an event Liberty Pass'})
 swarm({'Abundant Shrine':'Slowpoke','Desert Resort':'Hippowdon','Dreamyard':'Hypno','Reversal Mountain':'Cacturne','Route 1':"Farfetch’d",'Route 3':['Volbeat','Illumise'],'Route 5':'Natu','Route 6':['Plusle','Minun'],'Route 7':'Furret','Route 8':'Quagsire','Route 9':'Swalot','Route 11':'Masquerain','Route 12':'Doduo','Route 13':'Swellow','Route 15':'Fearow','Route 16':'Pineco','Route 18':'Hoppip','Route 20':['Sudowoodo','Mr. Mime'],'Route 22':['Ariados','Ledian']})
 const GR=`Floccesy Ranch||skyla|hm-surf|10-14|marill 75 herdier 20 dunsparce 5
Lostlorn Forest||elesa||20-24|combee 75 leavanny 20 ${W?'heracross 4 pinsir 1':'pinsir 4 heracross 1'}
Route 5||clay||20-24|foongus 75 liepard 20 minccino 5
Route 6|Near the Pokémon Breeder|skyla||25-29|foongus 75 woobat 20 dunsparce 5
Route 6|Near Mistralton Cave|skyla|hm-surf|25-29|foongus 75 woobat 20 nosepass 5
Route 7||skyla||30-34|seviper 38 zangoose 38 watchog 20 cubchoo 5
Route 9||drayden||35-39|liepard 75 garbodor 10 muk 10 bouffalant 5
Route 13|Near Giant Chasm|drayden||35-39|foongus 75 tangela 20 skorupi 5
Route 13|Near Lacunosa Town|drayden||35-39|foongus 75 drifloon 20 spheal 5
Abundant Shrine|Near Youngster Wes|drayden||35-39|amoonguss 75 bronzor 20 vulpix 5
Abundant Shrine|Near the shrine|drayden||35-39|amoonguss 75 golduck 20 swablu 5
Route 22||marlon||40-44|amoonguss 75 pelipper 20 mienfoo 5
Giant Chasm||ghetsis||45-49|clefairy 75 metang 10 sneasel 10 ditto 5
Route 23||league||50-54|seviper 38 zangoose 38 absol 10 golduck 10 gligar 5
Route 2||postgame||55-59|watchog 75 nidoran-f 10 nidoran-m 10 granbull 5
Route 3|Dark grass|postgame||55-59|pachirisu 75 manectric 20 zebstrika 5
Route 3|Across the pond|postgame|hm-surf|55-59|bibarel 75 venonat 20 lombre 5
Pinwheel Forest|Outer area|postgame||55-59|${W?'medicham 75 hariyama 5':'hariyama 75 medicham 5'} bagon 15 poliwhirl 5
Pinwheel Forest|Inner area|postgame||55-59|amoonguss 56 ${W?'butterfree':'beedrill'} 20 breloom 19 murkrow 5
Route 18||postgame|hm-surf|55-59|corsola 38 kingler 38 chatot 20 dragonite 5`
 for(const l of GR.split('\n')){const[a,sub,from,req,lv,m]=l.split('|'),[lo,hi]=lv.split('-'),q=m.split(' ');A(a).pools.push({method:'other',from,requires:req?[req]:[],mons:q.filter((_,i)=>i%2===0).map((s,i)=>({species:named(s),rate:+q[2*i+1],min:+lo,max:+hi})),confidence:'verified',note:['Hidden Grotto, all with their hidden ability',sub].filter(Boolean).join('. ')})}
 // Abundant Shrine lies behind water and a waterfall
}
if(TWO)for(const p of A('Abundant Shrine').pools)if(p.from!==P){p.from=later(p.from,'league');p.requires=[...new Set([...p.requires,'hm-surf','hm-waterfall'])]}
if(!TWO)for(const p of A('Abundant Shrine').pools)p.requires=[...new Set([...p.requires,'hm-surf','hm-waterfall'])]
// ---- items
const gates=TWO?{...U2.gates,Surf:{from:'skyla',req:SURF},Cut:{from:'burgh',req:['hm-cut']}}:U1.gates
const NEXT=TWO?U2.after:U1.after
const place2=(p,where,note,name,part)=>{let from=BYID[p];if(!from)return null;const req=[];let un=false,sure=false
  if(U2.SURFONLY.some(a=>kebab(a)===p))req.push(...SURF)
  if(p==='abundant-shrine')from='league',req.push('hm-surf','hm-waterfall')
  if(p==='relic-castle'&&!/\b(1F|B1F)\b/.test(where))from='skyla',req.push('badge-5')
  const g=where.match(/btained from (Cheren|Roxie|Burgh|Elesa|Clay|Skyla|Drayden|Marlon)\b/);if(g&&/after defeating (him|her)\b/i.test(note)){from=NEXT[g[1]];req.push('badge-'+ix(from));sure=true}
  if(/^HM03/.test(name))from='skyla',req.push('badge-5'),sure=true
  if(/^HM01/.test(name))from='burgh',req.push('badge-2'),sure=true
  if(/Colress MCHN/.test(name))from='ghetsis',req.push('badge-8'),sure=true
  if(p==='mistralton-city'&&/^Master Ball/.test(name))from='drayden',req.push('badge-6'),sure=true
  if(p==='relic-passage'&&!/Castelia/.test(part))from='skyla'
  if(/Relic Crown|docked at the P2/.test(note))from=P,sure=true
  if(/[Oo]btained from (Colress|the Team Plasma Grunt)/.test(where)&&/defeating (him|her)/.test(note)||/defeating the Team Plasma Grunts?\b|defeating Hugh|three Workers/.test(note)||/btained from Hugh/.test(where)&&/defeating him/.test(note))sure=true
  if(/tournament|Tournament/.test(note))from=later(from,'skyla'),sure=true
  return{from,req,un,sure}}
const SURE=/rescuing Munna|answers her question|(first|second|third) option|Ingo and Emmet in a Multi|obtaining a starter|Poké Balls from Bianca|battling the School Kids|defeating Team Plasma\.|Pokémon at level 30|Obtained from N/
let items=altItems({region:'Unova',caption:TWO?/^Black 2 and White 2/:/^Black and White/,place:(p,w,n,nm,part)=>{const r=(TWO?place2:U1.place)(p,w,n,nm,part);if(r&&SURE.test(n))r.sure=true;if(r&&!TWO&&p==='dragonspiral-tower')r.from='opelucid',r.un=false;if(r&&!TWO&&/^HM02/.test(nm))r.from='mistralton',r.req.push('badge-5'),r.sure=true;return r},gates,badges:order,league:P,later,after:NEXT,mart:true,showPart:true,exclude:(n,p,w,note)=>/repeated daily|Reward for/.test(note+w)||/^(Gift Box|Fluffy Beard|Big Bag|Scarlet Hat|Gram \d|Dropped Item|.*Medals?|Medal Box|DNA Splicers|Permit|Fluffy Tail|Shoal .*)$/.test(n)})
{const seen=new Map();items=items.filter(i=>{const k=[i.item,i.area,i.from,i.how].join('|');if(seen.has(k))return false;seen.set(k,1);return true})}
for(const i of items){delete i._n;delete i._p;}
// ---- bosses
const T=Object.fromEntries(D.trainers.map(t=>[t.i,t])),AB={};for(const b of Object.values(orig))if(b?.pokemon)for(const p of b.pokemon)((AB[p.name]??={})[p.level]??=p.ability)
let shift=()=>0
const team=(i,split)=>T[i].team.map(m=>{const s=G5.species.get(BASE[m.sp].name),a=s.abilities,k=m.ab>>4,know=AB[kebab(s.name)]?.[m.lv];const slots=[a['0'],a['1']??a['0']];const abil=k===1?[a['0']]:k===2?[slots[1]]:k===3?[a.H]:know&&slots.some(x=>norm(x)===norm(know))?[ab(know)]:slots[0]===slots[1]?[slots[0]]:[] // two possible, not known which
  return{species:spn(m.sp,m.form),level:m.lv+shift(split),abilities:abil,...(m.item?{item:it(m.item)}:{}),moves:m.moves.map(mv)}})
let bosses=[];const defs=[],B=(...a)=>defs.push(a)
const build=(id,name,title,area,split,keys,o={})=>bosses.push({id,name,title,area:kebab(area),split,endsSplit:!!o.end,...(o.sp?{specialty:o.sp}:{}),...(o.opt?{optional:true}:{}),...(o.dbl?{double:true}:{}),variants:(Array.isArray(keys)?keys:[keys]).map(k=>Array.isArray(k)?{when:k[0],team:team(k[1],split)}:{team:team(k,split)}),confidence:o.un?'unverified':'verified'})
const R=(id,n,t,is,area,split,o={})=>{B(id,n,t,area,split,is.map(i=>{const s=T[i].team.map(m=>BASE[m.sp].name).find(x=>/^(Snivy|Servine|Serperior|Tepig|Pignite|Emboar|Oshawott|Dewott|Samurott)$/.test(x));return[`They have ${s}`,i]}),o)}
const LD=(id,n,area,i,sp)=>B(id,n,'Leader',area,TWO?id:({lenora:'nacrene',burgh:'castelia',elesa:'nimbasa',clay:'driftveil',skyla:'mistralton',brycen:'icirrus',iris:'opelucid',drayden:'opelucid'})[id],i,{end:1,sp})
const E4=(is,sfx,split,o={})=>['Shauntal|Ghost','Marshal|Fighting','Grimsley|Dark','Caitlin|Psychic'].forEach((x,j)=>{const[n,sp]=x.split('|');B(kebab(n)+sfx,n,'Elite Four'+(sfx?' (rematch)':''),'Pokémon League',split,is[j],{sp,...o})})
let CH=false
const def=()=>{if(!TWO){
 R('bianca-1','Bianca','Rival',[59,60,61],'Nuvema Town','striaton');R('cheren-1','Cheren','Rival',[53,54,55],'Nuvema Town','striaton');B('n-1','N','Trainer','Accumula Town','striaton',64);R('bianca-2','Bianca','Rival',[498,499,500],'Route 2','striaton');R('cheren-2','Cheren','Rival',[287,288,289],'Striaton City','striaton')
 B('striaton','Cilan, Chili or Cress','Leader','Striaton City','striaton',[['Cilan, if you chose Oshawott',12],['Chili, if you chose Snivy',11],['Cress, if you chose Tepig',13]],{end:1})
 R('cheren-3','Cheren','Rival',[56,57,58],'Route 3','nacrene');B('n-2','N','Trainer','Nacrene City','nacrene',65);LD('lenora','Lenora','Nacrene City',21,'Normal')
 LD('burgh','Burgh','Castelia City',22,'Bug');R('bianca-3','Bianca','Rival',[507,508,509],'Route 4','nimbasa');R('cheren-4','Cheren','Rival',[403,404,405],'Route 4','nimbasa');B('n-3','N','Team Plasma','Nimbasa City','nimbasa',89);LD('elesa','Elesa','Nimbasa City',23,'Electric')
 R('cheren-5','Cheren','Rival',[90,91,92],'Route 5','driftveil');LD('clay','Clay','Driftveil City',24,'Ground');R('bianca-4','Bianca','Rival',[491,492,493],'Driftveil City','mistralton');B('n-4','N','Team Plasma','Chargestone Cave','mistralton',218);LD('skyla','Skyla','Mistralton City',25,'Flying')
 R('cheren-6','Cheren','Rival',[539,540,541],'Twist Mountain','icirrus');LD('brycen','Brycen','Icirrus City',131,'Ice');R('bianca-5','Bianca','Rival',[494,495,496],'Route 8','opelucid');W?LD('iris','Iris','Opelucid City',132,'Dragon'):LD('drayden','Drayden','Opelucid City',133,'Dragon')
 R('cheren-7','Cheren','Rival',[588,589,590],'Route 10','league');E4([228,229,230,231],'','league');B('n-final','N','Team Plasma',"N's Castle",'league',W?586:587);B('ghetsis','Ghetsis','Team Plasma',"N's Castle",'league',232,{end:1})
 R('cheren-final','Cheren','Rival',[591,592,593],'Victory Road',P,{opt:1});R('bianca-final','Bianca','Rival',[594,595,596],'Nuvema Town',P,{opt:1});E4([563,564,565,566],'-2',P);B('alder','Alder','Champion','Pokémon League',P,407);B('cynthia','Cynthia','Trainer','Undella Town',P,567,{opt:1});B('morimoto','Morimoto','GAME FREAK','Castelia City',P,542,{opt:1})
}else{const L=CH?764:0,l=(n,c)=>CH?c:n
 R('hugh-1','Hugh','Rival',[161,162,163],'Aspertia City','cheren',{un:CH});R('hugh-2','Hugh','Rival',[166,167,168],'Floccesy Ranch','cheren');LD('cheren','Cheren','Aspertia City',l(156,764),'Normal');LD('roxie','Roxie','Virbank City',l(157,765),'Poison')
 B('morimoto','Morimoto','GAME FREAK','Castelia City','burgh',592,{opt:1});B('nishino','Nishino','GAME FREAK','Castelia City','burgh',357,{opt:1});LD('burgh','Burgh','Castelia City',l(154,766),'Bug')
 B('colress-1','Colress','Trainer','Route 4','elesa',358);LD('elesa','Elesa','Nimbasa City',l(153,767),'Electric')
 B('charles','Charles','Motorcyclist','Route 5','clay',339,{opt:1});B('rood','Rood','Trainer','Driftveil City','clay',346);LD('clay','Clay','Driftveil City',l(158,768),'Ground')
 LD('skyla','Skyla','Mistralton City',l(155,769),'Flying');R('hugh-3','Hugh','Rival',[378,379,380],'Undella Town','drayden');B('zinzolin-1','Zinzolin','Team Plasma','Lacunosa Town','drayden',704,{dbl:1});LD('drayden','Drayden','Opelucid City',l(159,770),'Dragon')
 B('zinzolin-2','Zinzolin','Team Plasma','Opelucid City','marlon',584);B('shadow-1','Shadow','Team Plasma','Opelucid City','marlon',583);LD('marlon','Marlon','Humilau City',l(160,771),'Water')
 B('zinzolin-3','Zinzolin','Team Plasma','Plasma Frigate','ghetsis',347,{dbl:1});B('zinzolin-4','Zinzolin','Team Plasma','Plasma Frigate','ghetsis',497);B('colress-2','Colress','Team Plasma','Plasma Frigate','ghetsis',344);B('shadow-2','Shadow','Team Plasma','Giant Chasm','ghetsis',348);B('ghetsis','Ghetsis','Team Plasma','Giant Chasm','ghetsis',345,{end:1})
 R('hugh-4','Hugh','Rival',[684,685,686],'Victory Road','league');E4(CH?[772,774,773,775]:[38,39,40,41],'','league');B('iris','Iris','Champion','Pokémon League','league',l(341,776),{end:1})
 B('n','N','Pokémon Trainer',"N's Castle",P,W?6:5,{un:CH});B('alder','Alder','Trainer','Floccesy Town',P,582,{opt:1});B('cynthia','Cynthia','Trainer','Undella Town',P,456,{opt:1,un:CH});B('colress-3','Colress','Trainer','P2 Laboratory',P,813,{opt:1,un:CH})
 for(const[n,i]of[['Chili',494],['Cress',495],['Cilan',496]])B(kebab(n),n,'Trainer','Striaton City',P,i,{opt:1,un:CH})
 B('morimoto-2','Morimoto','GAME FREAK','Castelia City',P,140,{opt:1,un:CH});B('nishino-2','Nishino','GAME FREAK','Castelia City',P,591,{opt:1,un:CH})
 E4(CH?[777,779,778,780]:[143,144,145,146],'-2',P,{un:CH});B('iris-2','Iris','Champion (rematch)','Pokémon League',P,l(536,781),{un:CH})}}
const during=TWO?{burgh:['hm-cut','hm-strength'],clay:['hm-fly'],skyla:['hm-surf'],league:['hm-waterfall'],[P]:['super-rod','hm-dive']}:{nimbasa:['hm-strength'],mistralton:['hm-fly'],icirrus:['hm-surf','hm-waterfall'],[P]:['super-rod','hm-dive']}
const NAMES={black:'Black',white:'White',black2:'Black 2',white2:'White 2'}
for(CH of TWO?[false,true]:[false]){shift=s=>!CH?0:({cheren:1,roxie:1,burgh:2,elesa:2,clay:3,skyla:3}[s]??(s===P?5:4));bosses=[];defs.length=0;def();for(const d of defs)build(...d)
 const cap=s=>{const b=bosses.find(b=>b.split===s&&b.endsSplit);return b?Math.max(...b.variants.flatMap(v=>v.team.map(m=>m.level))):null},caps=order.map(cap)
 const splits=TWO?U2.makeSplits(caps,during):U1.makeSplits(caps,['striaton','lenora','burgh','elesa','clay','skyla','brycen',W?'iris':'drayden','ghetsis',null]);if(!TWO)for(const s of splits){s.grantsDuring.push(...(during[s.id]??[]));if(s.id==='opelucid')s.name=W?'Iris':'Drayden'}
 const list=[...areas.values()].map(a=>({...a,pools:a.pools.filter(p=>p.mons.length).sort((x,y)=>ix(x.from)-ix(y.from))}))
 for(const b of [...bosses,...items])if(!list.some(a=>a.id===b.area)){const n=Object.keys(SPLIT).find(a=>kebab(a)===b.area)??{'pokemon-world-tournament':'Pokémon World Tournament','big-stadium':'Big Stadium','small-court':'Small Court','royal-unova':'Royal Unova'}[b.area];if(!n)problems.push('area name '+b.area);list.push({id:b.area,name:(n??b.area).replace('’',"'"),pools:[]})}
 write({format:1,id:NAMES[V].toLowerCase().replace(' ','-')+'-version'+(CH?'-challenge':''),title:NAMES[V]+(CH?' (Challenge Mode)':''),region:'Unova',platform:'nds',baseGen:5,gameVersion:'English release',mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits,areas:list,items,bosses,...(CH?{bossNote:'The team is from the game files. Challenge Mode raises levels by up to 5; the exact level of this fight is an estimate.'}:{}),changes:{species:{},moves:{},abilities:{}},
 sources:[TWO?{label:'nds197/pokeblack2',url:'https://github.com/nds197/pokeblack2',note:'Files of the game: wild tables, trainers, moves, species.'}:{label:'squiddonaut/pokeblack',url:'https://github.com/squiddonaut/pokeblack',note:'Files of the game: wild tables, trainers, moves, species.'},{label:'PokeAPI data',url:'https://github.com/PokeAPI/pokeapi',note:'Second source for the wild tables; gifts, trades, static Pokémon'+(TWO?' and Hidden Grottoes.':'.')},{label:'altissimo1: Unova locations',url:'https://altissimo1.github.io/',note:'Item places and what each needs.'},{label:'Gamer Guides walkthroughs',url:'https://www.gamerguides.com/pokemon-black-white'+(TWO?'-2':'')+'/guide',note:'Order of areas.'}]})}
