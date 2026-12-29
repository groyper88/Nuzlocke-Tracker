// Pokémon Unbound 2.1: wild tables from the Unbound Pokédex project, species from the author's source, order from unboundwiki.com
import fs from 'node:fs'
import {SRC,HOME,Dex,norm,kebab,write} from './lib.mjs'
import {plainChanges,mon,move,abil,item} from './plain.mjs'
import {load,spName,unresolved} from './unbound_dex.mjs'
const S=['mirskle','vega','alice','mel','galavan','bigmo','tessy','benjamin','league','postgame'],n=s=>S.indexOf(s),later=(...a)=>S[Math.max(...a.map(n))]
const ch=plainChanges(load(),8)
const areas=new Map(),A=name=>{const id=kebab(name);if(!areas.has(id))areas.set(id,{id,name,pools:[]});return areas.get(id)}
const T={surf:['bigmo','hm-surf','badge-5'],smash:['mel','hm-rock-smash','badge-3'],cut:['alice','hm-cut','badge-2'],strength:['galavan','hm-strength','badge-4'],climb:['tessy','hm-rock-climb','badge-6'],fall:['benjamin','hm-waterfall','badge-7'],dive:['postgame','hm-dive'],old:['alice','old-rod'],good:['mel','good-rod'],super:['tessy','super-rod']}
// ---- wild
const CV='Cinder Volcano',RV='Ruins of Void',KB='KBT Expressway',TC='Thundercap Mountain',CP='Crystal Peak',VR='Victory Road',IC='Icicle Cave'
// "group.map": [area, part, split, overrides per method]
const M={'1.4':['Flower Paradise','','mirskle'],'1.5':['Flower Paradise','','mirskle'],'1.6':['Flower Paradise','','mirskle'],'1.33':['Rift Cave','Entrance floors','bigmo'],'1.34':['Rift Cave','Entrance floors','bigmo'],'1.35':['Rift Cave','Inner maze','postgame'],'1.36':['Rift Cave','Inner maze','postgame'],
'1.46':[CV,'','vega'],'1.48':[CV,'','vega'],'1.49':[CV,'','vega'],'1.50':[CV,'4F','vega'],'45.3':[CV,'','vega'],'45.4':[CV,'','vega'],'45.5':[CV,'','vega'],
'6.12':[CV,'Depths','galavan'],'1.51':[CV,'Depths','galavan'],'1.52':[CV,'Depths','galavan'],'1.53':[CV,'Depths','galavan'],'1.54':[CV,'Depths','galavan'],
'1.68':['Antisis Sewers','','bigmo'],'1.69':['Antisis Sewers','','bigmo'],'1.72':['Antisis Sewers','','bigmo'],'1.81':['Frozen Forest','','alice'],
...Object.fromEntries([83,84,85,86,87,88,89,90].map(i=>['1.'+i,['Tomb of Borrius','','postgame']])),
'1.98':['Redwood Forest','','postgame'],'1.99':['Vivill Woods','','bigmo'],'1.102':['Vivill Warehouse','Flooded lab','bigmo'],'1.107':[RV,'After the League','postgame'],'1.108':[RV,'After the League','postgame'],'1.109':[RV,'Outside','bigmo'],
...Object.fromEntries([110,111,112,113,114,115,116,117].map(i=>['1.'+i,[RV,'Inside','galavan']])),
'1.119':['Autl Woods','','bigmo'],'1.120':['Autl Woods','','bigmo'],'1.121':['Lost Tunnel','','bigmo'],'2.59':['Lost Tunnel','','bigmo'],'2.0':['Icy Hole','1F','tessy'],'2.14':['Icy Hole','B1F','tessy'],
'3.0':['Polder Town','','tessy'],'3.1':['Cootes Bog','','benjamin'],'3.4':['Magnolia Fields','','benjamin'],'3.5':['Redwood Village','','benjamin'],'3.6':['Cube Corp.','','postgame'],
'3.67':['Route 1','','mirskle'],'3.69':['Route 2','','mirskle'],'3.70':['Route 3','','mirskle'],'3.71':['Dresco Town','','mirskle'],'3.72':['Route 4','','vega'],'3.73':['Route 5','','vega'],'3.75':['Route 6','','alice'],'3.76':['Route 7','','alice'],'3.77':['Route 8','','alice'],'3.79':['Route 9','','mel'],'3.80':['Tehl Town','','mel'],'3.81':['Route 10','','mel'],'3.82':['Auburn Waterway','','mel'],'3.83':['Auburn Waterway','','mel'],'3.84':['Fallshore City','','mel'],'3.85':['Route 11','','mel'],'3.86':['Epidimy Town','','mel'],'3.87':['Tarmigan Town','','galavan'],'3.88':['Route 12','','galavan'],'3.89':['Dehara City','','galavan'],
'3.90':['Great Desert','','bigmo'],'3.91':['Great Desert','','bigmo'],'3.92':['Great Desert','','bigmo'],'3.93':['Route 13','','bigmo'],'3.94':['Route 13','','bigmo'],'3.95':['Route 14','','bigmo'],'3.96':['Route 14','','bigmo'],'3.97':['Route 14','','bigmo'],'3.98':['Gurun Town','','bigmo'],'3.99':['Vivill Town','','bigmo'],'3.100':['Route 15','','bigmo'],'3.101':['Route 16','','bigmo'],'3.102':['Antisis City','','bigmo'],'3.103':[TC,'Outside, Antisis side','tessy'],'3.104':['Route 17','','tessy'],'3.105':['Seaport City','','tessy'],'3.106':['Route 18','','league'],'3.107':['Route 18','','league'],
...Object.fromEntries([0,1,2,5,6].map(i=>['32.'+i,['Underwater','','postgame']])),
'43.0':[IC,'4F','mirskle'],'43.1':[IC,'3F','mirskle'],'43.2':[IC,'2F','mirskle'],'43.3':[IC,'1F','mirskle'],'43.4':[IC,'Lower ice puzzles','tessy'],'43.5':[IC,'Back rooms','tessy'],'43.6':[IC,'Clearing','mirskle'],'43.7':[IC,'B1F','tessy'],
'45.1':['Grim Woods','','vega'],'46.0':[KB,'Crater Town, Dresco Town and Frozen Heights tunnels','vega'],'46.1':[KB,'Crater Town, Dresco Town and Frozen Heights tunnels','vega'],'46.2':[KB,'Crater Town, Dresco Town and Frozen Heights tunnels','vega'],'46.3':[KB,'Crater Town, Dresco Town and Frozen Heights tunnels','vega'],
'46.4':[KB,'Blizzard City and Epidimy Town ends','mel'],'46.5':[KB,'Blizzard City and Epidimy Town ends','mel'],'46.6':[KB,'Dehara City end','galavan'],'46.7':[KB,'Gurun Town, Antisis City and Seaport City ends','bigmo'],'46.8':[KB,'Gurun Town, Antisis City and Seaport City ends','bigmo'],'46.9':[KB,'Gurun Town, Antisis City and Seaport City ends','bigmo'],
'47.0':['Valley Cave','','alice'],'47.1':['Valley Cave','','alice'],'47.2':['Valley Cave','','alice'],'47.3':['Valley Cave','','alice'],'50.0':['Frost Mountain','1F','alice'],'50.1':['Frost Mountain','2F','alice'],'48.1':['Frost Mountain','3F','alice'],'52.0':['Cliff Cave','1F','galavan'],'52.1':['Cliff Cave','Upper floors','galavan'],'52.2':['Cliff Cave','Upper floors','galavan'],
'53.1':[TC,'1F','galavan'],'53.2':[TC,'2F to 5F','galavan'],'53.4':[TC,'2F to 5F','galavan'],'53.5':[TC,'2F to 5F','galavan'],'53.6':[TC,'2F to 5F','galavan'],'53.8':[TC,'2F to 5F','galavan'],'53.9':[TC,'2F to 5F','galavan'],'53.11':[TC,'2F to 5F','galavan'],'53.7':[TC,'Maze chamber','bigmo'],'53.3':[TC,'Northwest chamber','tessy'],
...Object.fromEntries([0,1,2,3,4,5,6,7,8].map(i=>['55.'+i,[VR,['Lower caverns','Lower caverns','Volcano room','Middle caverns','Hedge maze','Middle caverns','Snowy slopes','Ice cave','Ice cave'][i],'league']])),
...Object.fromEntries([0,1,2,5,7,8,9,10,11].map(i=>['56.'+i,[CP,i===7?'Cliffside':'Inside','benjamin']])),'56.3':[CP,'Rooms open after the League','postgame'],'56.4':[CP,'Rooms open after the League','postgame'],'56.6':[CP,'Rooms open after the League','postgame']}
const W={g:[20,20,10,10,10,10,5,5,4,4,1,1],w:[60,30,5,4,1],o:[70,30],d:[60,20,20],p:[40,40,15,4,1]}
const seen=new Map(),skipped=[]
const row=(slots,rates)=>{const o={};slots.forEach((s,i)=>{const nm=spName(s.species);if(!nm)return;const id=mon(nm),r=o[id]??={species:id,rate:0,min:s.minLevel,max:s.maxLevel};r.rate+=rates[i];r.min=Math.min(r.min,s.minLevel);r.max=Math.max(r.max,s.maxLevel)});return Object.values(o)}
const enc=JSON.parse(fs.readFileSync(SRC+'ydarissep_Unbound-Pokedex/src/locations/encounters.json'))
for(const m of enc){const k=m.mapGroup+'.'+m.mapNum,e=M[k];if(!e){skipped.push(k+' '+m.mapName);continue}
  const[name,part,from]=e,a=A(name)
  const add=(method,mons,time,...req)=>{const t=req.map(r=>T[r]),f=later(from,...t.map(x=>x[0])),key=JSON.stringify([a.id,method,mons,part.slice(0,99),time,f]);if(seen.has(key))return;seen.set(key,1)
    a.pools.push({method,from:f,requires:t.flatMap(x=>x.slice(1)),mons:time?mons.map(x=>({...x,time:[time]})):mons,confidence:'verified',...(part||time?{note:[part,time&&`At ${time}`].filter(Boolean).join('. ').replace('At day','In the day')}:{})})}
  const E=m.encounters,wt=/Cinder/.test(name)||/Volcano room/.test(part)
  if(E.grassDay&&E.grassNight){const d=row(E.grassDay.slots,W.g),g=row(E.grassNight.slots,W.g);if(JSON.stringify(d)===JSON.stringify(g))add('walk',d);else{add('walk',d,'day');add('walk',g,'night')}}
  if(E.grassAnytime&&!/DISTORTION/.test(m.mapName))add(name==='Underwater'?'other':'walk',row(E.grassAnytime.slots,W.g),undefined,...(name==='Underwater'?['dive']:[]))
  if(E.water)add('surf',row(E.water.slots,W.w),undefined,'surf')
  if(E.rockSmash)add('rock-smash',row(E.rockSmash.slots,W.w),undefined,'smash')
  if(E.fishing){const s=E.fishing.slots;add('old-rod',row(s.slice(0,2),W.o),undefined,'old');add('good-rod',row(s.slice(2,5),W.d),undefined,'good');add('super-rod',row(s.slice(5),W.p),undefined,'super')}}
// ---- gifts and one-time Pokémon. area|method|split|species|note
const G=`Frozen Heights|starter|mirskle|beldum,gible,larvitar|One of the three
Bellin Town|egg|mirskle|stunky,skorupi,glameow|Hatches into one of the three
Route 2|static|mirskle|litleo|Reward for beating every Trainer on the route
Dresco Town|trade|mirskle|ducklett|For an Alolan Sandshrew
Route 3|static|mirskle|sandygast|Monday and Tuesday
Route 5|gift|vega|snivy,tepig,oshawott|One now, the other two with 4 and 7 badges
Crater Town|static|vega|clefairy|Secret room behind the Pokémon Center bookshelf
Frozen Forest|static|alice|crabominable|After the battle with Burglar Jett
Blizzard City|egg|alice|vulpix-alola|After returning the stolen Ninetales
Blizzard City|trade|alice|electrode|For an Onix
Fallshore City|egg|mel|togepi|From the old lady near the Pokémon Center
Epidimy Town|trade|mel|hitmontop|For a Lickitung
Tarmigan Town|trade|galavan|pachirisu|For a Manectric
Dehara City|gift|galavan|turtwig,chimchar,piplup|One now, the other two with 6 and 8 badges
Dehara City|game-corner|galavan|emolga,hawlucha,eevee,klefki,axew,porygon|500 to 9,999 Coins
Vivill Woods|static|bigmo|foongus,morelull|Which one appears depends on your Trainer ID
Vivill Town|trade|bigmo|amoonguss,shiinotic|For the evolved form of the one you found in Vivill Woods
Route 16|static|bigmo|kecleon|Needs the Devon Scope from the route
Antisis City|egg|bigmo|grimer-alola|After the scientist mission
Seaport City|gift|tessy|rowlet,litten,popplio|One now, the other two with 7 and 8 badges
Seaport City|static|tessy|mimikyu|In the west warehouse
Epidimy Town|egg|tessy|elekid|After rescuing the Electivire in Seaport City
Polder Town|gift|benjamin|rotom|After curing the children who watched the TV
Polder Town|gift|tessy|feebas|After catching 100 Pokémon by fishing
Crystal Peak|static|benjamin|hoopa|After the battle at the summit
Redwood Village|trade|benjamin|lampent|For a Zweilous
Redwood Village|static|postgame|snorlax|South of the village
Route 12|gift|postgame|cosmog|On Vanilla it can be taken as soon as you reach the beach; on higher difficulties only after the League
Redwood Forest|static|postgame|zoroark|Find the suspicious person three times
Cube Corp.|gift|postgame|type-null|Show another Type: Null or a Silvally`
for(const l of G.split('\n')){const[a,method,from,sp,note]=l.split('|');A(a).pools.push({method,from,requires:[],separateCatch:true,mons:sp.split(',').map(s=>({species:s,rate:null,min:null,max:null})),confidence:'verified',note})}
const SAF={Easy:'blitzle,bounsweet,helioptile,meowth-alola,minun,natu,plusle,rhyhorn,skitty,mudkip,treecko,torchic',Medium:'diglett-alola,helioptile,kangaskhan,rhyhorn,spinda,steenee,tauros,wobbuffet,xatu,zebstrika,mudkip,treecko,torchic',Hard:'diglett-alola,exeggcute-alola,golisopod,helioptile,kangaskhan,rhydon,spinda,tauros,wobbuffet,zebstrika,combusken,grovyle,marshtomp',Insane:'doublade,dugtrio-alola,exeggcute-alola,golisopod,heliolisk,kangaskhan,rhydon,tauros,wobbuffet,combusken,grovyle,marshtomp'}
for(const k in SAF)A('Safari Zone').pools.push({method:'other',from:'tessy',requires:[],mons:SAF[k].split(',').map(s=>({species:s==='exeggcute-alola'?'exeggcute':s,rate:null,min:null,max:null})),confidence:'verified',note:`${k} course`})
A('Gurun Town').pools.push({method:'fossil',from:'bigmo',requires:['hm-rock-smash','badge-3'],separateCatch:true,mons:'shieldon,anorith,tirtouga,kabuto,omanyte,tyrunt,archen,lileep,amaura,cranidos'.split(',').map(s=>({species:s,rate:null,min:null,max:null})),confidence:'verified',note:'Fossils drop rarely from breakable rocks in the Great Desert and are revived here'})
// ---- TMs. number|area|split|how|needs
const TM=`1|Victory Road|league|Hedge maze, hidden
2|Victory Road|league|Snowy slopes, far east, hidden|climb
3|Valley Cave|alice|North of the stone tablet
4|Fallshore City|mel|TM merchant, $10,000
5|Crystal Peak|benjamin|1F, east of the ladder|surf
6|Cootes Bog|benjamin|East part|surf
7|Icy Hole|tessy|From the clown on the ice
8|Fallshore City|mel|TM merchant, $10,000
9|Route 5|alice|Past a tree near the Crater Town entrance|cut
10|Fallshore City|mel|East house
11|Route 16|tessy|From the clown in the west, if you show a Solrock or Solgaleo|climb
12|Seaport City|tessy|Behind the Poké Mart, hidden
13|Icicle Cave|bigmo|4F, ladder on the east side of the 3F lake|surf
14|Icicle Cave|tessy|B1F, after pushing a boulder down|climb
15|Dehara City|galavan|Department Store 4F, $50,000
16|Dehara City|galavan|Game Corner, 2,000 Coins
17|Fallshore City|mel|TM merchant, $10,000
18|Auburn Waterway|bigmo|From the clown near the center|surf
19|Redwood Forest|postgame|East of the Cube Corp. exit|cut
20|Battle Tower|postgame|16 BP
21|Tomb of Borrius|postgame|B1F, motorcycle room
22|Magnolia Fields|benjamin|South, behind trees|surf
23|Route 14|postgame|Reached by diving near the Ruins of Void|dive
24|Thundercap Mountain|bigmo|1F, near the Epidimy entrance|surf
25|Thundercap Mountain|tessy|Peak, far east|climb
26|Great Desert|tessy|Above the Tomb of Borrius|smash,climb
27|Blizzard City|alice|Return the missing boy to the east-most house
28|Auburn Waterway|bigmo|Rescue Hiker Finn from the Lost Tunnel|surf
29|Fallshore City|benjamin|East of the KBT Expressway entrance|fall
30|Route 9|bigmo|Island in the lake|surf
31|Ruins of Void|galavan|B3F, behind breakable rocks|smash
32|Dehara City|galavan|Game Corner, 3,000 Coins
33|Dehara City|galavan|Game Corner, 2,000 Coins
34|Blizzard City|alice|Poké Mart, $10,000
35|Cinder Volcano|bigmo|1F East, across the lava|surf
36|Antisis Sewers|benjamin|Flooded area|surf,fall
37|Great Desert|bigmo|From the clown, after breaking the rocks he names|smash
38|Cinder Volcano|tessy|3F East|climb
39|Blizzard City|alice|Poké Mart, $10,000
40|Blizzard City|mel|From Alice
41|Shadow Base|galavan|B2F
42|Fallshore City|galavan|From Mel
43|Dehara City|galavan|Game Corner, 3,000 Coins
44|Valley Cave|bigmo|B1F, southwest|surf
45|Route 3|bigmo|East island|surf
46|Crater Town|alice|From Vega
47|Route 12|galavan|East side
48|Ruins of Void|postgame|East side of the mountain|dive
49|Redwood Village|league|From Benjamin
50|Crystal Peak|postgame|1F, once the red and blue crystals are off
51|Route 13|tessy|Small rocky island|surf,climb
52|Dehara City|galavan|Department Store 4F, $30,000
53|Seaport City|tessy|TM merchant, $20,000
54|Route 10|mel|East side, behind a fence
55|Blizzard City|alice|Poké Mart, $10,000
56|Icicle Cave|mirskle|From the man in the Sandslash lair
57|Seaport City|tessy|TM merchant, $10,000
58|Battle Tower|postgame|24 BP
59|Route 18|league|Behind the Pokémon Center|cut
60|Antisis City|tessy|From Big Mo
61|Dehara City|galavan|Game Corner, 4,000 Coins
62|Flower Paradise|mirskle|Catch three Combee for the woman here
63|Blizzard City|alice|Poké Mart, $10,000
64|Dehara City|galavan|Department Store 4F, $40,000
65|Route 11|tessy|On the cliff|climb
66|Route 4|alice|North of the Grim Woods entrance|cut
67|Antisis Sewers|bigmo|Northern part
68|Dehara City|galavan|Department Store 4F, $50,000
69|Icicle Cave|tessy|B1F ice puzzle|climb
70|Crater Town|vega|From a woman in the Poké Mart
71|Crystal Peak|postgame|1F, once the yellow crystals are off|climb
72|Frost Mountain|alice|2F
73|Thundercap Mountain|bigmo|Find the lost kid Milo in the maze chamber|surf
74|Route 6|tessy|West of the Route 14 path|surf,climb
75|Dehara City|galavan|Game Corner, 4,000 Coins
76|Cinder Volcano|galavan|Depths B1F, west room|smash
77|Autl Woods|bigmo|Behind a tree|surf
78|Blizzard City|alice|Poké Mart, $10,000
79|Frost Mountain|tessy|1F, west of the entrance|climb
80|Frost Mountain|tessy|2F, under a bridge|climb
81|Vivill Woods|bigmo|Southwest|surf
82|Dehara City|galavan|Game Corner, 4,000 Coins
83|Route 14|tessy|North island|climb
84|Seaport City|tessy|TM merchant, $20,000
85|Tarmigan Town|galavan|From a scientist in the Dream Research Lab
86|Dresco Town|vega|From Mirskle
87|Dehara City|galavan|Game Corner, 2,000 Coins
88|Blizzard City|alice|Poké Mart, $10,000
89|Auburn Waterway|bigmo|On an island|surf
90|Battle Tower|postgame|32 BP
91|Thundercap Mountain|tessy|Northwest chamber|climb,smash,surf,strength
92|Dehara City|bigmo|From Galavan
93|Rift Cave|postgame|In the maze
94|Cinder Volcano|vega|3F West, dead end
95|Route 6|alice|Between two ledges
96|Blizzard City|alice|Poké Mart, $10,000
97|Bellin Town|tessy|Next to the top right house|climb
98|Crater Town|vega|After beating James in the KBT Expressway
99|Seaport City|tessy|East warehouse
100|Grim Woods|vega|North side
101|Valley Cave|tessy|Behind the stone tablet, with a Bug-type leading the party|climb
102|Redwood Village|benjamin|Behind a tree|cut
103|Battle Tower|postgame|48 BP
104|Route 17|tessy|Near Seaport City|climb
105|Dresco Town|bigmo|Under the bridges|surf
106|Route 10|mel|Beat the Terror Granbull gang
107|Antisis City|bigmo|Southwest house, for a Pokémon that knows Eerie Impulse
108|Route 7|alice|East of Frost Mountain
109|Antisis Sewers|benjamin|Flooded area, for a Pokémon that knows Sweet Scent|surf,fall
110|Vivill Warehouse|postgame|Drowned section|dive
111|Gurun Town|bigmo|Northwest house, for 20 Hard Stones
112|Route 2|alice|Behind trees|cut
113|Dehara City|galavan|Game Corner, 2,000 Coins
114|Seaport City|tessy|From a girl in the Marketplace
115|Battle Tower|postgame|24 BP
116|Battle Tower|postgame|48 BP
117|Route 16|postgame|Reached by diving|dive
118|Blizzard City|alice|From the juggler in the east-most house
119|Route 4|benjamin|Above the waterfall north of Cinder Volcano|fall
120|Cootes Bog|benjamin|Help Tessy protect the swamp`
const tmMove=fs.readdirSync(SRC+'skeli_dpe-unbound/src/tm_compatibility').reduce((o,f)=>{const m=f.match(/^(\d+) - (.+)\.txt/);if(m)o[+m[1]]=m[2];return o},{})
const items=[],BAD=[]
const push=(o,need='')=>{const t=need?need.split(',').map(r=>T[r]):[];const f=later(o.from,...t.map(x=>x[0]));if(f!==o.from)BAD.push(o.item+' '+o.area+' '+o.from+'->'+f);items.push({...o,area:A(o.area).id,from:f,requires:t.flatMap(x=>x.slice(1)),confidence:'verified'})}
for(const l of TM.split('\n')){const[no,area,from,how,need]=l.split('|');push({item:'tm'+no.padStart(2,'0'),kind:'tm',move:move(tmMove[+no]),area,from,how},need)}
for(const[no,mv,area,from,how]of[['01','cut','KBT Expressway','alice','From a Hiker in the tunnel south of Crater Town'],['02','fly','Fallshore City','galavan','From Mel, outside the Gym'],['03','surf','Route 12','bigmo','From Professor Log, after beating Galavan'],['04','strength','Epidimy Town','mel','From the Black Belt in the first house. Usable after Mel'],['05','dive','Seaport City','postgame','Shipyard, $250,000'],['06','rock-smash','Blizzard City','alice','From the Hiker in the north house. Usable after Alice'],['07','waterfall','Polder Town','benjamin','From Tessy'],['08','rock-climb','Route 17','bigmo','From a construction worker. Usable after Big Mo']])push({item:'hm'+no,kind:'hm',move:mv,area,from,how})
// ---- items. area|split|need|list ("*" = hidden, "=" adds how)
const I=`Shadow Base|mirskle||Potion;Repel*;Potion
Frozen Heights|mirskle||Berry Juice
Route 1|mirskle||Ice Heal;Oran Berry*
Bellin Town|mirskle||Heal Ball=Five of them;Quick Ball=From the old man after his catching lesson
Icicle Cave|mirskle||Escape Rope;Great Ball*;Poke Ball;Chesto Berry*;Super Potion
Route 2|mirskle||Great Ball;Revive;Super Potion
Dresco Town|mirskle||Rare Candy*;Bottle Cap=For saving 100 times;Soothe Bell=Show a Riolu or Azurill
Dresco Town|vega||Grass Gem=From the Gym guide after beating Mirskle
Grim Woods|vega||Nest Ball*;Super Repel*;Super Potion;Tiny Mushroom*;Carbos
Route 4|vega||Awakening;Persim Berry*;Revive;Potion=Three from the Potion Man;Ether;Super Repel*
Cinder Volcano|vega||Rawst Berry*;Rare Candy;Revive*;Iron*;Calcium;Ether*;X Speed*;Dusk Ball;Lava Cookie*;Red Shard*;Super Potion
Route 5|vega||Fresh Water*;Moon Ball;Ether;Revive;Super Potion;Super Repel;Oval Charm=For completing the Day Care's baby Pokémon research
Crater Town|vega||Stardust;Star Piece
KBT Expressway|vega||Motorcycle=From James after beating him
Route 5|alice|cut|Moon Stone*
Valley Cave|alice||Super Repel;Stardust;Focus Band*
Route 6|alice||Sun Stone*;Cheri Berry*;Ether;Lemonade;Pecha Berry*
Route 7|alice||Blue Shard;Heart Scale;Super Repel;Dawn Stone*;Protein*;Leaf Stone;Figy Berry;Old Rod=From the Fisherman in the house
Frost Mountain|alice||Dusk Stone*;Black Belt*;Max Repel;Revive*
Route 8|alice||Moon Stone;Blue Shard*;X Defense*;Max Repel;Super Potion;Nugget*;Great Ball;Revive;Ether*;Big Pearl;Lax Incense*;Mago Berry*;Icy Rock
Blizzard City|alice||Revive;Eviolite=From the Breeder in the Pokémon Center, for a Pokémon that can still evolve;Ice Stone=In the Mart, for showing an Eevee;Sharp Beak=From the man near the Mart;Casteliacone;VS Seeker=Upstairs in the Berry house;Ice Gem=From Candice after beating her
Frozen Forest|alice||Snowball;Aguav Berry*;Ice Stone
Blizzard City|mel||Power Anklet=Bring Alice 20 Pretty Wings
Frozen Forest|mel|smash|PP Up
Route 7|mel|smash|Shiny Stone*
Valley Cave|mel|smash|Heart Scale;Razor Fang
Icicle Cave|mel|smash|Never-Melt Ice;Rare Candy
Frozen Heights|mel|smash|Dawn Stone
Cinder Volcano|mel|smash|Quick Ball;Full Heal;Fire Stone;Burn Heal;Nugget;Fire Gem=After beating Ace Trainer Alexa
Fallshore City|mel||Link Stone=Evolution House;Oval Stone=Evolution House, for showing a Happiny;Everstone=Evolution House, for a Pokémon that does not evolve;Heart Scale;Lemonade;Full Heal*;Power Belt=For finding the runaway daughter five times
Epidimy Town|mel||Nugget*;Dire Hit;Full Heal;PP Up*;Nest Ball*;Rocky Helmet=House on the north side;Ultra Ball=Three from a woman;Good Rod=From the Fisherman, needs the Old Rod;Max Repel=Three a day from the southeast house
Route 10|mel||Psychic Seed*;Quick Ball;Green Shard;Damp Rock;Max Repel;Fire Stone;Yellow Shard
Tehl Town|mel||Water Stone=From the man in the Poké Mart;Quick Ball=Five of them;Dowsing Machine=For having caught 30 Pokémon;Big Mushroom
Route 9|mel||Hyper Potion;Net Ball*;Grassy Seed*;Wiki Berry*;Revive;X Sp. Atk*
Route 9|galavan|strength|Green Shard
Frost Mountain|galavan|strength|Razor Claw;Shiny Stone
Cinder Volcano|galavan|strength|Red Shard;Sun Stone*;Charizardite X=2F West, tablet puzzle;Scope Lens;Cameruptite=3F West, beat Mega Trainer Yale
Thundercap Mountain|galavan||Elixir;Max Repel;Dusk Ball;Yellow Shard;Dusk Stone;Star Piece;Revive;Iron;Paralyze Heal;PP Up;Thunder Stone;Escape Rope
Cliff Cave|galavan||Rare Bone
Route 11|galavan||Yellow Shard;Roseli Berry;Ultra Ball;Rare Candy
Tarmigan Town|galavan||Awakening;Repeat Ball;Ether*;Adrenaline Orb=After the mansion
Tarmigan Mansion|galavan||Hyper Potion;Calcium;HP Up;Iron;Carbos;Escape Rope;Zinc;Heart Scale;Nugget;Revive;Mega Keystone=Beat Successor Maxima;Altarianite=Beat Successor Maxima
Route 12|galavan||Max Repel*;Revive*;Link Stone;Pearl;Mental Herb*;Heart Scale;X Sp. Def*
Dehara City|galavan||Rare Candy;Ultra Ball;Luxury Ball=Five, in the Pokémon Center;Expert Belt=North beach, for a Soda Pop;Air Balloon=Top left house, for a balloon-like Pokémon;Power Band=Clear the Pyukumuku from the north beach;Passho Berry=Top right house;Yellow Shard=Two, top right house;Binding Band=For having seen 250 Pokémon
Ruins of Void|galavan||Dusk Ball*;Max Repel;Full Heal*;Dusk Stone;Odd Incense;Spell Tag;Nugget*;Zinc*
Cinder Volcano|galavan||X Attack*;Heat Rock;Max Revive*;Lava Cookie;Occa Berry*;Dire Hit*;Star Piece;Elixir*;Ultra Ball*
Shadow Base|galavan||Hyper Potion;Metagrossite=1F with the Level 2 Key Card, if you started with Beldum;Garchompite=1F with the Level 2 Key Card, if you started with Gible;Tyranitarite=1F with the Level 2 Key Card, if you started with Larvitar;Pearl*;Calcium*;Dusk Ball;Reaper Cloth;Protein;Up-Grade;Black Glasses;Houndoominite=B3F, beat Zeph
Icicle Cave|bigmo|surf|Max Revive
Route 2|bigmo|surf|Shiny Stone
Route 3|bigmo|surf|Carbos;Deep Sea Scale*;Deep Sea Tooth*
Cinder Volcano|bigmo|surf|Flame Orb;Magmarizer
Valley Cave|bigmo|surf|Energy Root
Tehl Town|bigmo|surf|Nugget
Route 10|bigmo|surf|Green Shard;Macho Brace;Dawn Stone;Max Elixir
Fallshore City|bigmo|surf|Fast Ball;Silk Scarf;Shed Shell;Steelixite=East beach
Epidimy Town|bigmo|surf|Quick Ball
Route 13|bigmo|surf|HP Up*;Dive Ball*;Stardust*;Max Ether*;Water Stone*;Gyaradosite=Beat Ocean Master Osean
Route 14|bigmo|surf|Hyper Potion*;Rare Candy*;Zinc*;Dragon Scale*;Dawn Stone;PP Up;Eject Button
Auburn Waterway|bigmo|surf|Heart Scale;Misty Seed*
Lost Tunnel|bigmo||Aggronite=Behind a breakable rock;Luminous Moss*;Max Repel
Thundercap Mountain|bigmo|surf|Max Ether;Electric Seed;Electirizer;Protein;Manectite=Solve both boulder puzzles on 3F;Nugget*;Calcium;Timer Ball;Rare Candy;Thick Club
Great Desert|bigmo||Yellow Shard;Fire Stone;Smooth Rock;Fresh Water;Sun Stone;Iron;Rock Incense;Rare Candy;Rare Bone;Max Repel;Carbos;Lucarionite=From the Lucario believer, after 2,000 battles
Gurun Town|bigmo||Charti Berry*;Pearl=From the Fisherman after three fishing catches;Lemonade=In the Poké Mart
Vivill Woods|bigmo||Big Root;Big Mushroom*;Sun Stone;Tiny Mushroom*;PP Up
Vivill Warehouse|bigmo||Fairy Gem*;Hyper Potion;Whipped Dream;PP Up*;Sachet;Max Revive;Gardevoirite=Small chamber reached by warp panel;Shiny Stone;Power Lens
Vivill Town|bigmo||Pure Incense
Route 2|bigmo|surf|Lopunnite=Beat Mega Trainers Vivian and Mathis
Route 16|bigmo||Devon Scope;Rare Candy*;Big Pearl;Dive Ball;Hyper Potion;Max Potion*;Max Repel
Antisis City|bigmo||PP Up;Throat Spray=Port, from 6 PM;Max Potion;Galladite=Port, hidden, around noon;Assault Vest=Port, from noon;Power Bracer=Help the Black Emboar gang
Antisis Sewers|bigmo||Poison Gem*;Nugget*;HP Up;Max Repel;X Sp. Atk;Black Sludge=For returning the socks
Ferrothorn Turf|bigmo||Full Restore;Rare Candy;Poke Doll*;Max Potion*;Max Elixir;Heracronite=From James after beating Barbs
Icicle Cave|tessy|climb|Ice Stone*;Full Restore;Calcium;Dusk Ball;Moon Stone;Wise Glasses;Blue Shard*;Rose Incense;Escape Rope;PP Up;Elixir;Big Pearl*;Glalitite=Beat Lily at the Skiers Club
Icy Hole|tessy|climb|Ice Stone;Bright Powder*
Thundercap Mountain|tessy|climb|Heart Scale*;Float Stone;Rare Candy;Iron Ball;Blue Shard;Utility Umbrella;HP Up*;Shiny Stone;Metal Powder*;Metal Coat;Max Revive;Ampharosite=Beat Mountain Master Aloysius;Pikanium Z
Route 10|tessy|climb|Medichamite=Beat Mega Trainer Ernesto
Route 11|tessy|climb|Alakazite=Beat Route Master Timothy
Great Desert|tessy|climb|Scizorite=Beat Route Master Travon
Route 17|tessy|climb|Prism Scale*;Sun Stone;Max Potion;Max Revive;Max Repel;Terrain Extender;Full Heal;Lum Berry*;Rare Candy;Quick Ball;Metronome;Shiny Stone;Pidgeotite=Beat Sky Master Almuth
Seaport City|tessy|climb|Sticky Barb;Slowbronite*;Max Revive*;Dive Ball*;Full Heal*;Super Rod=From the Fisherman on the docks;Destiny Knot=Breeder's School;Rare Candy;Max Elixir;Max Potion;Audinite=West warehouse, hidden;Dubious Disc*;Icium Z=From the old man after the warehouse
Epidimy Town|tessy|climb|Electirizer=From the Electivire's owner;Power Weight=From the Electivire's owner;Gold Bottle Cap=From the Electivire's owner
Polder Town|tessy||Tiny Mushroom*
Route 4|benjamin|fall|PP Max;Full Restore;Starf Berry
Valley Cave|benjamin|fall|Toxic Orb
Fallshore City|benjamin|fall|Nugget
Antisis Sewers|benjamin|fall|Leftovers
Cootes Bog|benjamin||Max Repel;Heavy-Duty Boots;Big Mushroom*;Tiny Mushroom*;Max Potion;King's Rock
Magnolia Town|benjamin||Moomoo Milk;Rare Bone*;Max Ether=Four, in the cafe
Crystal Peak|benjamin|fall|Max Potion;Coba Berry*;Nugget;X Defense;Full Restore*;Escape Rope*;Green Shard*;PP Up
Epidimy Town|benjamin||Master Ball=From the old couple, for showing Hoopa
Magnolia Fields|benjamin|surf|Heart Scale*;Net Ball;Zinc;Max Repel*;Elixir*;Max Potion;Rare Candy*;X Sp. Def
Redwood Village|benjamin||Tanga Berry;Cleanse Tag;Rare Candy;Luck Incense=For showing a Pokémon that holds Charcoal
Route 18|league|surf|Twisted Spoon*;Soft Sand*;Focus Sash*;Roseli Berry*;Hyper Potion;Max Revive;Sablenite=Beat Route Master Reena
Victory Road|league||Dragon Scale;Dusk Ball*;Max Elixir*;Rare Candy;Max Revive*;Full Restore*;Green Shard*;Dragon Fang;Nugget;Dragon Gem*;Razor Fang;Life Orb;Blue Shard*;Moon Stone;Gengarite;PP Max;Protector*;Ice Stone*;Rockium Z*
Magnolia Town|postgame||Blastoisinite=Cafe;Charizardite Y=Cafe;Venusaurite=Cafe
Dresco Town|postgame||Salamencite=From Arthur
Cube Corp.|postgame||Sceptilite=For Grass Gems;Blazikenite=For Fire Gems;Swampertite=For Water Gems;Moon Stone
Redwood Forest|postgame||Choice Specs;Kangaskhanite=Beat Mega Trainer Ravonna
Crystal Peak|postgame||Absolite=Beat Route Master Krystal
Ruins of Void|postgame|dive|Primarium Z=Aklove's chamber`
for(const l of I.split('\n')){const[area,from,need,list]=l.split('|');for(const x of list.split(';')){const[a,how]=x.split('=');const hid=a.endsWith('*'),nm=a.replace('*','');push({item:item(nm),kind:/ Berry$/.test(nm)?'berry':/ Rod$|Seeker|Motorcycle|Machine|Scope$|Keystone|Oval Charm/.test(nm)?'key':'item',area,from,how:how??(hid?'Hidden':'On the ground')},need)}}
for(const i of items)if(i.item==='scope-lens')i.kind='item'
// ---- bosses
const sets=JSON.parse(fs.readFileSync(HOME+'/work/unbound_sets.json'))
const BO=[['r3','Rival 3','Rival','Rival','Frost Mountain','alice',{rival:1}],['marlon-1','Shadow Admin Marlon1','Marlon','Shadow Admin','Cinder Volcano','vega',{double:1,plus:'Shadow Grunt w/ Marlon1'}],['mirskle','Leader Mirskle','Mirskle','Leader','Dresco Town','mirskle',{end:1,double:1,sp:'Grass'}],['james','Black Emboar James','James','Black Emboar Boss','KBT Expressway','vega',{}],['vega','Leader Vega','Vega','Leader','Crater Town','vega',{end:1,sp:'Dark'}],['ivory-1','Shadow Admin Ivory1','Ivory','Shadow Admin','Cinder Volcano','alice',{}],['zeph-1','Boss Zeph1','Zeph','Shadow Boss','Cinder Volcano','alice',{}],['candice','Sinnoh Leader Candice','Candice','Sinnoh Leader','Blizzard City','alice',{opt:1,sp:'Ice'}],['alice','Leader Alice','Alice','Leader','Blizzard City','alice',{end:1,sp:'Flying'}],['gruff','Terror Granbull Gruff','Gruff','Terror Granbull Boss','Route 10','mel',{}],['ivory-2','Shadow Admin Ivory2','Ivory','Shadow Admin','Route 9','mel',{double:1}],['mel','Leader Mel','Mel','Leader','Fallshore City','mel',{end:1,sp:'Normal'}],['yale','Mega Trainer Yale','Yale','Mega Trainer','Cinder Volcano','galavan',{opt:1}],['marlon-2','Shadow Admin Marlon2','Marlon','Shadow Admin','Thundercap Mountain','galavan',{}],['maxima','Sucessor Maxima','Maxima','Mega Trainer','Tarmigan Mansion','galavan',{}],['r4','Rival 4','Rival','Rival','Route 12','galavan',{rival:1}],['zeph-2','Boss Zeph2','Zeph','Shadow Boss','Shadow Base','galavan',{}],['galavan','Leader Galavan','Galavan','Leader','Dehara City','galavan',{end:1,double:1,sp:'Electric'}],['osean','Mega Trainer Osean','Osean','Mega Trainer','Route 13','bigmo',{opt:1}],['aklove-1','Light of Ruin Aklove1','Aklove','Light of Ruin Leader','Vivill Warehouse','bigmo',{}],['vivian','Mega Trainer Vivian','Vivian','Mega Trainer, with Mathis','Route 2','bigmo',{opt:1,double:1}],['mathis','Mega Trainer Mathis','Mathis','Mega Trainer, with Vivian','Route 2','bigmo',{opt:1,double:1}],['barbs','Black Ferrothorn Barbs','Barbs','Black Ferrothorn Boss','Ferrothorn Turf','bigmo',{}],['bigmo','Leader Big Mo','Big Mo','Leader','Antisis City','bigmo',{end:1,sp:'Fighting'}],['lily','Mega Trainer Lily','Lily','Mega Trainer','Icicle Cave','tessy',{opt:1}],['aloysius','Mega Trainer Aloysius','Aloysius','Mega Trainer','Thundercap Mountain','tessy',{opt:1}],['ernesto','Mega Trainer Ernesto','Ernesto','Mega Trainer','Route 10','tessy',{opt:1}],['timothy','Mega Trainer Timothy','Timothy','Mega Trainer','Route 11','tessy',{opt:1}],['travon','Mega Trainer Travon','Travon','Mega Trainer','Great Desert','tessy',{opt:1}],['almuth','Mega Trainer Almuth','Almuth','Mega Trainer','Route 17','tessy',{opt:1}],['tessy','Leader Tessy','Tessy','Leader','Polder Town','tessy',{end:1,sp:'Water'}],['r5','Rival 5','Rival','Rival','Crystal Peak','benjamin',{rival:1}],['ivory-3','Light of Ruin Admin Ivory3','Ivory','Light of Ruin Admin','Crystal Peak','benjamin',{}],['aklove-2','Light of Ruin Aklove2','Aklove','Light of Ruin Leader','Crystal Peak','benjamin',{double:1}],['marlon-3','Shadow Admin Marlon3','Marlon','Ex-Shadow Admin','Crystal Peak','benjamin',{double:1}],['benjamin','Leader Benjamin','Benjamin','Leader','Redwood Village','benjamin',{end:1,sp:'Bug'}],['reena','Mega Trainer Reena','Reena','Mega Trainer','Route 18','league',{opt:1}],['portia','Mega Trainer Portia','Portia','Mega Trainer, with Sterling','Victory Road','league',{double:1}],['sterling','Mega Trainer Sterling','Sterling','Mega Trainer, with Portia','Victory Road','league',{double:1}],['moleman','Elite Four Moleman','Moleman','Elite Four','Pokémon League','league',{double:1,sp:'Ground'}],['elias','Elite Four Elias','Elias','Elite Four','Pokémon League','league',{sp:'Ghost'}],['arabella','Elite Four Arabella','Arabella','Elite Four','Pokémon League','league',{sp:'Fairy'}],['penny','Elite Four Penny','Penny','Elite Four','Pokémon League','league',{double:1,sp:'Dragon'}],['jax','Champion Jax','Jax','Champion','Pokémon League','league',{double:1,end:1}],['krystal','Mega Trainer Krystal','Krystal','Mega Trainer','Crystal Peak','postgame',{opt:1}],['aklove-3','Light of Ruin Aklove3','Aklove','Light of Ruin Leader','Ruins of Void','postgame',{double:1}]]
BO.push(BO.shift());BO.splice(9,0,BO.pop()); // first rival in the ROM dump comes after Zeph
const mode=(key,id,title,label)=>{const T={};for(const[sp,o]of Object.entries(sets[key]))for(const[k,x]of Object.entries(o)){const nm=k.replace(/^Lvl [-\d]+ /,'').replace(/\s+/g,' ').trim();(T[nm]??=[]).push({sp,x})}
  const st=e=>e&&Object.keys(e).length?Object.fromEntries(Object.entries({hp:'hp',at:'atk',df:'def',sa:'spa',sd:'spd',sp:'spe'}).filter(([a])=>e[a]!=null).map(([a,b])=>[b,e[a]])):undefined
  const F=({sp,x})=>({species:mon(sp.replace(/Aegislash-(Shield|Both)/,'Aegislash')),level:x.level,abilities:x.ability?[abil(x.ability)]:[],...(x.item&&x.item!=='None'&&x.item!=='-'?{item:item(x.item)}:{}),...(x.nature?{nature:x.nature.toLowerCase()}:{}),moves:(x.moves??[]).filter(m=>m&&!/^(None|-+)$/i.test(m)).map(m=>move(m.replace(/Bad Tantrum/i,'Stomping Tantrum'))),...(st(x.ivs)?{ivs:st(x.ivs)}:{}),...(st(x.evs)?{evs:st(x.evs)}:{})})
  const team=L=>L.map(F).sort((a,b)=>a.level-b.level),bosses=[],miss=[]
  for(const[bid,k,name,t,area,split,o]of BO){let variants
    if(o.rival)variants=['Gible','Beldum','Larvitar'].map(s=>T[`${k} |Player Chose ${s}|`]&&{when:`You chose ${s}`,starter:{Gible:'fire',Beldum:'water',Larvitar:'grass'}[s],team:team(T[`${k} |Player Chose ${s}|`])}).filter(Boolean)
    else{const L=T[k]??T[k.replace('Sucessor','Successor')];variants=L?[{team:team(L)}]:[]}
    if(!variants.length){miss.push(k);continue}
    bosses.push({id:bid==='jax'?'champion':bid,name,title:t,area:A(area).id,split,endsSplit:!!o.end,...(o.opt?{optional:true}:{}),...(o.double?{double:true}:{}),...(o.sp?{specialty:o.sp}:{}),variants,confidence:'verified'})}
  console.log(id,'missing',miss.join(', '))
  const NAME={mirskle:'Mirskle',vega:'Vega',alice:'Alice',mel:'Mel',galavan:'Galavan',bigmo:'Big Mo',tessy:'Tessy',benjamin:'Benjamin',league:'Pokémon League',postgame:'After the Champion'},cap=[20,26,32,36,45,52,57,61,75,null],DUR={vega:['motorcycle'],alice:['hm-cut','old-rod','hm-rock-smash'],mel:['good-rod','hm-strength'],galavan:['hm-fly','mega-keystone'],bigmo:['hm-surf','hm-rock-climb'],tessy:['super-rod'],benjamin:['hm-waterfall'],postgame:['hm-dive']}
  const splits=S.map((s,i)=>({id:s,name:NAME[s],boss:s==='postgame'?null:s==='league'?'champion':s,levelCap:cap[i],grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:DUR[s]??[]}))
  write({format:1,id,title,region:'Borrius',platform:'gba',baseGen:8,gameVersion:`2.1, ${label} difficulty`,mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits,areas:[...areas.values()],items:structuredClone(items),bosses,changes:ch,sources:[
    {label:'Skeli789, Dynamic Pokémon Expansion, branch Unbound',url:'https://github.com/Skeli789/Dynamic-Pokemon-Expansion/tree/Unbound',note:"The author's species, abilities, learnsets, TMs and evolutions."},{label:'Skeli789, Complete Fire Red Upgrade',url:'https://github.com/Skeli789/Complete-Fire-Red-Upgrade',note:"The author's battle engine: move data."},{label:'ydarissep, Unbound Pokédex',url:'https://github.com/ydarissep/Unbound-Pokedex',note:'Wild encounter tables.'},{label:'Unbound Wiki',url:'https://unboundwiki.com/walkthrough/part-1/',note:'Order of the game, items, TMs and gift Pokémon.'},{label:'hzla, Dynamic Calc',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Boss teams. It leaves out the first two rival battles.'}]})}
mode('difficult','unbound-difficult','Unbound (Difficult)','Difficult');mode('insane','unbound-insane','Unbound (Insane)','Insane')
console.log('unmapped',skipped.join(', '));console.log('later than written',BAD.join('; '));
console.log(Object.keys(sets.difficult).length,[...new Set(Object.values(sets.difficult).flatMap(o=>Object.keys(o)))].filter(k=>/Maxima|Rival [12]/.test(k)).join())
