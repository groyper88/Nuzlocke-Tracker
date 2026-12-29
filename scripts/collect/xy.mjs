// X and Y. Usage: node xy.mjs x|y (after pokeapi_enc.py wrote ~/work/pa/<version>.json)
import fs from 'node:fs'
import {HOME,Dex,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
import {parseItems} from './itemlist.mjs'
const V=process.argv[2],Y=V==='y',v=(x,y)=>Y?y:x,P='postgame'
const E=JSON.parse(fs.readFileSync(`${HOME}/work/pa/${V}.json`,'utf8'))
const IDS=['viola','grant','korrina','ramos','clemont','valerie','olympia','wulfric','league',P],ix=s=>IDS.indexOf(s),late=(a,b)=>ix(a)>=ix(b)?a:b
// token -> [first split in which it works, requirements]. Surf needs the Rumble Badge, Waterfall the Iceberg Badge.
const REQ={cut:['grant','hm-cut','badge-1'],smash:['grant','rock-smash'],strength:['korrina','hm-strength','badge-2'],surf:['ramos','hm-surf','badge-3'],waterfall:['league','hm-waterfall','badge-8'],old:['grant','old-rod'],good:['ramos','good-rod'],super:['olympia','super-rod'],e4:[P]}
const AREA={},put=(s,l)=>{for(const a of l.split('|'))AREA[a]=s}
put('viola','Vaniville Town|Aquacorde Town|Route 2|Santalune Forest|Route 3|Santalune City|Route 22');put('grant','Route 4|Lumiose City|Route 5|Camphrier Town|Route 6|Parfum Palace|Route 7|Berry Fields|Connecting Cave|Route 8|Ambrette Town|Route 9|Glittering Cave|Cyllage City')
put('korrina','Route 10|Geosenge Town|Route 11|Reflection Cave|Shalour City');put('ramos','Tower of Mastery|Route 12|Azure Bay|Coumarine City');put('clemont','Route 13|Kalos Power Plant');put('valerie','Route 14|Laverre City');put('olympia','Poké Ball Factory|Route 15|Lost Hotel|Route 16|Dendemille Town|Frost Cavern|Route 17|Anistar City')
put('wulfric','Lysandre Labs|Team Flare Secret HQ|Route 18|Terminus Cave|Couriway Town|Route 19|Route 20|Pokémon Village|Snowbelle City');put('league','Route 21|Victory Road|Pokémon League');put(P,"Kiloude City|Friend Safari|Sea Spirit's Den|Unknown Dungeon|Roaming in Kalos")
const areas=new Map(),A=n=>{const id=kebab(n);if(!AREA[n])problems.push('area '+n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
// ---- wild Pokémon
const BY=Object.fromEntries(Object.keys(AREA).map(n=>[kebab(n),n])),SUBS={'unknown-area-322':'Inside 1','unknown-area-324':'Inside 2','unknown-area-326':'Inside 3','unknown-area-328':'Inside 4','unknown-area-303':'1F','unknown-area-304':'B1F','unknown-area-305':'1F','unknown-area-306':'B1F','unknown-area-307':'B2F','unknown-area-308':'B3F','unknown-area-313':'Outside','unknown-area-314':'1F','unknown-area-315':'2F','unknown-area-316':'3F','unknown-area-317':'Ice Rock room','outside':'Outside','1f':'1F','b1f-left':'B1F, west','b1f-right':'B1F, east','b2f':'B2F','zygardes-chamber':"Zygarde's chamber"}
const METH={walk:['walk'],'yellow-flowers':['walk','Yellow flowers'],'purple-flowers':['walk','Purple flowers'],'red-flowers':['walk','Red flowers'],'rough-terrain':['walk','Rough terrain'],horde:['other','Horde battle'],surf:['surf','','surf'],'old-rod':['old-rod','','old'],'good-rod':['good-rod','','good'],'super-rod':['super-rod','','super'],'rock-smash':['rock-smash','','smash'],'ceiling-ambush':['other','Drops from the ceiling'],'sky-ambush':['other','Swoops down from the sky'],'ground-ambush':['other','Pops out of the ground'],'rustling-bush-ambush':['other','Rustling bush'],'trash-can-ambush':['other','Shaking trash can. Which Pokémon appears depends on the day'],'berry-trees':['other','Attacks at the Berry trees now and then']}
const G=new Map()
for(const e of E){const M=METH[e.method];if(!M||e.loc==='friend-safari')continue;const name=BY[e.loc.replace('kalos-','')]??BY[e.loc];if(!name){problems.push('loc '+e.loc);continue}
  const sub=SUBS[e.sub]??'',k=[name,sub,e.method].join('|');if(!G.has(k))G.set(k,{name,sub,M,m:e.method,mons:{}});const o=G.get(k).mons[e.mon]??={species:e.mon,rate:0,min:99,max:0};o.rate+=e.rate;o.min=Math.min(o.min,e.min);o.max=Math.max(o.max,e.max)}
const fix=n=>({'basculin-blue-striped':'basculin-blue-striped','basculin-red-striped':'basculin','pumpkaboo-average':'pumpkaboo','flabebe':'flabebe'})[n]??n.replace(/-male$/,'')
const seen=new Map()
for(const{name,sub,M,m,mons}of G.values()){let from=AREA[name];const req=[],need=t=>{const[s,...r]=REQ[t];from=late(from,s);req.push(...r)};if(M[2])need(M[2])
  if(name==='Azure Bay')need('surf');if(sub==="Zygarde's chamber")from=P;if(name==='Victory Road'&&/surf|rod/.test(m)&&!sub)need('waterfall')
  const list=Object.values(mons).map(x=>({...x,species:fix(x.species)})).sort((a,b)=>b.rate-a.rate),trash=m==='trash-can-ambush'||m==='berry-trees';if(trash)for(const x of list)x.rate=null
  const p={method:M[0],from,requires:req,mons:list,confidence:'verified'},note=[M[1]].filter(Boolean),key=JSON.stringify([name,p.method,M[1],from,req,list]);if(seen.has(key)){const q=seen.get(key);if(sub&&!q._s.includes(sub))q._s.push(sub);continue}
  p._s=sub?[sub]:[];p._n=note;seen.set(key,p);A(name).pools.push(p)}
for(const a of areas.values())for(const p of a.pools){const n=[p._s.join(', '),...p._n].filter(Boolean).join('. ');delete p._s;delete p._n;if(n)p.note=n}
const S=(area,method,from,mons,note,o={})=>A(area).pools.push({method,from:(o.req??[]).reduce((f,r)=>late(f,REQ[r][0]),from),requires:(o.req??[]).flatMap(r=>REQ[r].slice(1)),separateCatch:true,mons:mons.map(([s,l])=>({species:sp(s),rate:null,min:l,max:l})),confidence:o.un?'unverified':'verified',...(note?{note}:{})})
S('Aquacorde Town','starter','viola',[['Chespin',5],['Fennekin',5],['Froakie',5]]);S('Lumiose City','gift','grant',[['Bulbasaur',10],['Charmander',10],['Squirtle',10]],'From Professor Sycamore after his battle. Choose one')
S('Santalune City','trade','viola',[['Farfetch’d',10]],'Trade a Bunnelby');S('Route 7','static','grant',[['Snorlax',15]],'Needs the Poké Flute from Parfum Palace');S('Ambrette Town','fossil','grant',[['Tyrunt',20],['Amaura',20]],'Fossil Lab. Choose one fossil in Glittering Cave');S('Cyllage City','trade','grant',[['Steelix',20]],'Trade a Luvdisc')
S('Tower of Mastery','gift','ramos',[['Lucario',32]],'From Korrina, after the battle on top of the tower');S('Route 12','gift','ramos',[['Lapras',30]],'From the man at the gate');S('Lost Hotel','static','olympia',[['Rotom',38]],'Trash can, only on Tuesdays')
S('Team Flare Secret HQ','static','wulfric',[[v('Xerneas','Yveltal'),50]]);S('Snowbelle City','trade','wulfric',[['Bisharp',50]],'Trade a Phantump or any Pokémon the trader asks for',{un:1})
S('Ambrette Town','fossil',P,['Omanyte','Kabuto','Lileep','Anorith','Cranidos','Shieldon','Tirtouga','Archen'].map(x=>[x,20]),'Fossil Lab. These fossils come from breaking rocks in Glittering Cave after the Champion');S('Ambrette Town','fossil','grant',[['Aerodactyl',20]],'Fossil Lab, with an Old Amber from breaking rocks in Glittering Cave',{req:['smash']})
S('Lumiose City','trade',P,[['Ralts',5]],'Diantha at Café Soleil. Holds Gardevoirite');S('Terminus Cave','static',P,[['Zygarde',70]]);S('Unknown Dungeon','static',P,[['Mewtwo',70]],'',{req:['surf','waterfall']});S("Sea Spirit's Den",'static',P,[['Articuno',70],['Zapdos',70],['Moltres',70]],'Articuno if you chose Chespin, Zapdos if you chose Fennekin, Moltres if you chose Froakie. It roams first',{req:['surf']})
{const m=new Map();for(const e of E)if(e.loc==='friend-safari')m.set(e.mon,1);A('Friend Safari').pools.push({method:'walk',from:P,requires:[],mons:[...m.keys()].map(s=>({species:fix(s),rate:null,min:30,max:30})),confidence:'verified',note:'Which three species you find depends on each friend code'})}
// ---- items
const TM={TM01:'Hone Claws',TM02:'Dragon Claw',TM03:'Psyshock',TM04:'Calm Mind',TM05:'Roar',TM06:'Toxic',TM07:'Hail',TM08:'Bulk Up',TM09:'Venoshock',TM10:'Hidden Power',TM11:'Sunny Day',TM12:'Taunt',TM13:'Ice Beam',TM14:'Blizzard',TM15:'Hyper Beam',TM16:'Light Screen',TM17:'Protect',TM18:'Rain Dance',TM19:'Roost',TM20:'Safeguard',TM21:'Frustration',TM22:'Solar Beam',TM23:'Smack Down',TM24:'Thunderbolt',TM25:'Thunder',TM26:'Earthquake',TM27:'Return',TM28:'Dig',TM29:'Psychic',TM30:'Shadow Ball',TM31:'Brick Break',TM32:'Double Team',TM33:'Reflect',TM34:'Sludge Wave',TM35:'Flamethrower',TM36:'Sludge Bomb',TM37:'Sandstorm',TM38:'Fire Blast',TM39:'Rock Tomb',TM40:'Aerial Ace',TM41:'Torment',TM42:'Facade',TM43:'Flame Charge',TM44:'Rest',TM45:'Attract',TM46:'Thief',TM47:'Low Sweep',TM48:'Round',TM49:'Echoed Voice',TM50:'Overheat',TM52:'Focus Blast',TM53:'Energy Ball',TM54:'False Swipe',TM55:'Scald',TM56:'Fling',TM57:'Charge Beam',TM58:'Sky Drop',TM59:'Incinerate',TM60:'Quash',TM61:'Will-O-Wisp',TM62:'Acrobatics',TM63:'Embargo',TM64:'Explosion',TM65:'Shadow Claw',TM66:'Payback',TM67:'Retaliate',TM68:'Giga Impact',TM69:'Rock Polish',TM70:'Flash',TM71:'Stone Edge',TM72:'Volt Switch',TM73:'Thunder Wave',TM74:'Gyro Ball',TM75:'Swords Dance',TM76:'Struggle Bug',TM77:'Psych Up',TM78:'Bulldoze',TM79:'Frost Breath',TM80:'Rock Slide',TM81:'X-Scissor',TM82:'Dragon Tail',TM83:'Infestation',TM84:'Poison Jab',TM85:'Dream Eater',TM86:'Grass Knot',TM87:'Swagger',TM88:'Sleep Talk',TM89:'U-turn',TM90:'Substitute',TM91:'Flash Cannon',TM92:'Trick Room',TM93:'Wild Charge',TM94:'Rock Smash',TM95:'Snarl',TM96:'Nature Power',TM97:'Dark Pulse',TM98:'Power-Up Punch',TM99:'Dazzling Gleam',TM100:'Confide',HM01:'Cut',HM02:'Fly',HM03:'Surf',HM04:'Strength',HM05:'Waterfall'}
const TXT=`@Route 3|viola
Dawn Stone; West of the lake; +surf
@Santalune City|viola
Roller Skates; From Roller Skater Rinka, after beating her
TM83; From Viola; grant
Exp. Share; From Alexa, after beating Viola; grant
@Route 22|league
Draco Plate; East of the Chamber of Emptiness; +surf,+waterfall
TM26; Southeast of the Chamber of Emptiness; +surf,+waterfall,+strength
Spooky Plate; Chamber of Emptiness; +surf,+waterfall
Tanga Berry; Berry tree; +surf,+waterfall
Banettite; Chamber of Emptiness, 8 to 9 PM with the upgraded Mega Ring; postgame; +surf,+waterfall
@Route 4|grant
Poison Barb; Between the two middle hedges north of the fountain
TM27; From Sina and Dexio at the north end
@Lumiose City|grant
Venusaurite; From Professor Sycamore if you chose Bulbasaur
Charizardite X; From Professor Sycamore if you chose Charmander; =x
Charizardite Y; From Professor Sycamore if you chose Charmander; =y
Blastoisinite; From Professor Sycamore if you chose Squirtle
TM54; Sycamore Pokémon Lab, 3F, after seeing 30 species
Quick Claw; Building opposite the Shutterbug Café
Wide Lens; Shutterbug Café, with 1 to 14 photos
Scope Lens; Shutterbug Café, with 15 to 29 photos
Zoom Lens; Shutterbug Café, with 30 or more photos
Fire Stone, Water Stone, Leaf Stone; Stone Emporium, 2,100; mart
TM11, TM18, TM75, TM76, TM78; Poké Mart in the north of the city; clemont; mart
Expert Belt; Office building 1, 3F; clemont
Protein; Office building 1, 3F; clemont
TM82; Lumiose Museum, 1F; clemont
TM49; Hotel Richissime, 5F; clemont
Prism Scale; Office building 3, 4F; clemont
Destiny Knot; Back alleys, after beating Beauty Aimee; clemont
King's Rock; Lysandre Café; clemont
TM24; From Clemont; valerie
Poké Radar; Sycamore Pokémon Lab, 2F, after the Champion; postgame
@Route 5|grant
TM01; Northwest ledge, over the grind rails
Sharp Beak; East of Youngster Keita; +cut
@Camphrier Town|grant
TM46; From a person in the town
Mawilite; Shabboneau Castle, 8 to 9 PM with the upgraded Mega Ring; postgame
@Route 6|grant
TM09; South of Tourist Mari
Aguav Berry; Berry tree
@Parfum Palace|grant
Amulet Coin; 2F, westernmost room
HM01; Southwest hedge maze
Rare Candy; Hidden, north side of the fountain
TM17; From the butler, after bringing back Furfrou
Poké Flute; After bringing back Furfrou
@Berry Fields|grant
Miracle Seed; Southwest corner
Oran Berry x5, Pecha Berry x5; From the farmer
@Route 7|grant
PP Up; Southwest of the Battle Chateau
Silver Powder; Between the two entrances of Connecting Cave; +cut
Persim Berry; Berry tree
@Connecting Cave|grant
TM40; North branch, opposite the Cyllage City exit; +strength
TM21; From a Backpacker in the north branch, near the Strength boulder; +strength
@Route 8|grant
HP Up; Ledges west of the Connecting Cave
Leaf Stone; Over the stepping stones
Water Stone; End of the narrow path west of the yellow flowers; +strength
Mago Berry; Berry tree
Dowsing Machine; From the Swimmer north of the aquarium, after Glittering Cave
TM19; Small island in the northwest; +surf
@Ambrette Town|grant
TM94; From the girl outside the aquarium
TM96; Hotel Ambrette, 1F
Rocky Helmet; From the girl at the east gate
Aerodactylite; From the scientist in the Fossil Lab, after Glittering Cave
Old Rod; Aquarium, lower floor
Rare Candy; Hidden, south of the three breakable rocks; +smash
@Route 9|grant
Fire Stone; Narrow path behind the boulders
@Glittering Cave|grant
Hard Stone; 1F, second dead end
TM65; 1F, third dead end
Jaw Fossil; From the Fossil Lab assistant, choose this or the Sail Fossil
Sail Fossil; From the Fossil Lab assistant, choose this or the Jaw Fossil
Kangaskhanite; 8 to 9 PM with the upgraded Mega Ring; postgame
@Cyllage City|grant
Whipped Dream; From the chef in the southernmost house; =x
Sachet; From the chef in the southernmost house; =y
Bicycle; From the owner of the bike shop
TM44; Hotel Cyllage, lobby
TM88; Hotel Cyllage, lobby
Destiny Knot; Hotel Cyllage, 2F
Protein; Hidden, rock in front of the Gym
TM39; From Grant; korrina
HM04; From Grant; korrina
Charti Berry; House on the island; +surf
Tyranitarite; Gym, 8 to 9 PM with the upgraded Mega Ring; postgame
@Route 10|korrina
TM73; North of the Berry tree; +strength
Mind Plate; Southern stone field, southeast corner
Thunder Stone; Central stone field
Iapapa Berry; Berry tree
@Geosenge Town|korrina
TM66; Pokémon Center
Soft Sand; Southwest of the Pokémon Center
Everstone; House northwest of the Pokémon Center
@Route 11|korrina
TM69; North of the Berry tree; +cut
Thunder Stone; Hidden, near Sky Trainer Yvette
Sitrus Berry; Berry tree
@Reflection Cave|korrina
Moon Stone; 1F
Black Belt; B1F
TM70; B1F, from Tierno
Iron; B1F
Earth Plate; B2F
TM74; B2F, in the hidden passage
Alakazite; B2F, 8 to 9 PM with the upgraded Mega Ring; postgame
@Shalour City|korrina
Soothe Bell; House west of the Pokémon Center, after showing a friendly Pokémon
Eviolite; House east of the Pokémon Center, after seeing 40 Pokémon of the Coastal Pokédex
Intriguing Stone; From Tierno on the beach
Sun Stone; From the Hiker east of the Pokémon Center, for the Intriguing Stone; ramos
TM28, TM84, TM20, TM07, TM37; Poké Mart; mart
TM98; From Korrina; ramos
HM03; From your rival at the Route 12 gate; ramos
@Tower of Mastery|ramos
Mega Ring; From Korrina
Lucarionite; Held by the Lucario from Korrina
TM47; Inside the tower
@Route 12|ramos
Aspear Berry; Berry tree; +cut
TM45; From the girl in the cottage
Sachet; North of the cottage; +cut
Shiny Stone; Northeast, over three ledges, riding Skiddo
Whipped Dream; East of the ranch, riding Skiddo
Leftovers; Southwest of the ranch; +cut
Water Stone; Hidden, near Fisherman Murray; +surf
@Azure Bay|ramos|surf
Ampharosite; From the old man on the southern island
Splash Plate; Northeast of the Sea Spirit's Den
Deep Sea Tooth, Deep Sea Scale; Southwest island
TM81; Southwest island
@Coumarine City|ramos
HM02; From Professor Sycamore
Good Rod; From the Fisherman on the marina
Sea Incense, Odd Incense, Lax Incense, Luck Incense, Rose Incense, Full Incense, Pure Incense, Wave Incense, Rock Incense; Incense shop, 9,600; mart
Silk Scarf; House by the lighthouse
TM62, TM63, TM92, TM100; From the man west of the hotel, one a day for a right answer
Lucky Egg; Hotel, after showing a Pokémon with full friendship
Metronome; Hillcrest Station
Sky Plate; Cliff edge near the Gym
TM86; From Ramos; clemont
Black Sludge; Route 13 gate; clemont
@Route 13|clemont
Smooth Rock; Northeast corner, over the grind rail
Fire Stone; Hidden, behind the middle building in the east
Flame Plate; Northeast of the southeast building
Heat Rock; Hidden, southwest of the grind rail in the northwest
PP Up; Hidden, over two grind rails
TM57; End of the western ravine, over two grind rails; +smash
Sun Stone; Ravine west of the Lumiose gate, over the grind rail
Rare Candy; End of the path east of the Lumiose gate; +smash
Power Plant Pass; Hidden, rock near the Team Flare Grunt
@Kalos Power Plant|clemont
Zap Plate; Northeast corner of the staff room
TM43; From a worker, after beating Team Flare
Magnet; From a scientist, after beating Team Flare
@Route 14|valerie
Rare Candy; Behind the swings
Cleanse Tag; Dead end east of Pokémon Ranger Melina
Roseli Berry; Berry tree
TM61; South of Fairy Tale Girl Imogen; +cut
TM06; From the Hex Maniac north of Pokémon Ranger Reed
Damp Rock; North of that Hex Maniac; +surf
Spell Tag; Ledge south of the scary house
@Laverre City|valerie
TM41; From the boy near the Route 14 entrance
Gengarite; From the Hex Maniac northwest of the Gym, after seeing Gastly, Haunter or Gengar
Leaf Stone; Hidden, among the mushrooms next to the café
HP Up, Protein, Iron, Calcium, Zinc, Carbos; Poké Mart, 9,800; mart
TM99; From Valerie; olympia
Dusk Stone; From a former Team Flare Grunt, after the Champion; postgame
Medichamite; In front of the Gym, 8 to 9 PM with the upgraded Mega Ring; postgame
@Poké Ball Factory|olympia
Metal Coat; Inside, east of the middle stairs
@Route 15|olympia
Leppa Berry; Berry tree
PP Up; North end of the western stream; +surf
Protein; Cracked wall northeast of the western bridge; +smash
Macho Brace; Cracked wall northeast of the eastern bridge; +smash
HP Up; Hidden, above the eastern waterfall; +smash,+surf,+waterfall
Stone Plate; Above the eastern waterfall; +smash,+surf,+waterfall
TM97; Eastern stream, reached from Route 16; +cut,+surf,+waterfall
@Lost Hotel|olympia
Smoke Ball; South end of the first hall
Twisted Spoon; End of the hall east of the skaters, needs their two tricks
TM95; Closed room east of the skaters, needs their two tricks; +smash
Dread Plate; Route 16 side, behind the middle cracked wall; +smash
TM56; Route 16 side, from the Roller Skater
Protector; Route 16 side, far west; +smash
@Route 16|olympia
Super Rod; Fishing Shack
Rare Candy; Northeast of the long grass west of the hotel; +cut
Rare Candy; Hidden, southeast of the Fishing Shack; +strength
Fist Plate; Southeast of the Fishing Shack; +strength
Lum Berry; Berry tree
Manectite; 8 to 9 PM with the upgraded Mega Ring; postgame; =x
Houndoominite; 8 to 9 PM with the upgraded Mega Ring; postgame; =y
@Dendemille Town|olympia
Big Root; South side of the field
Shell Bell; House in the northeast, with 70 Pokémon of the Mountain Pokédex
TM42; House in the southwest
@Frost Cavern|olympia
TM71; Outside, east end of the river; +surf,+waterfall
Icy Rock; 1F, Ice Rock room, reached from 2F; +surf
Never-Melt Ice; 2F, south edge of the river; +surf
TM79; 2F, southeast room, reached from 3F
Zinc; 3F
Abomasite; 3F, from Abomasnow
@Route 17|olympia
Icicle Plate; Northern path
Calcium; Southwest path
Rare Candy; North of the Anistar gate
@Anistar City|olympia
TM35; Pokémon Center, 11 AM to 6 PM
TM77; Pokémon Center, 6 PM to 8 PM
TM90; Pokémon Center, 8 PM to 4 AM
TM32; Pokémon Center, 4 AM to 11 AM
TM10; House next to the boutique
Sun Stone; Hidden, bush next to the sundial
TM14, TM25, TM38, TM52, TM15; Poké Mart; mart
TM04; From Olympia; wulfric
@Lysandre Labs|wulfric
TM12; From a Grunt in the western room
Black Glasses; Northeast corner
Rare Candy; North-central room
Elevator Key; From Mable
@Route 18|wulfric
Wacan Berry; Berry tree; +cut
PP Up; Down the grind rail near the Berry tree; +cut
@Terminus Cave|wulfric
Dragon Scale; First small room; +smash
TM31; Second small room
Heat Rock; B1F, southwest corner; +smash
Moon Stone; Hidden, B1F, far north; +smash
Iron; Hidden, B2F, west side
Dusk Stone; B2F, far west
TM30; B2F, by the mine cart in the pit; +smash
Iron Plate; B2F, around the pit
Reaper Cloth; B1F, east part, between the ledges
Griseous Orb, Lustrous Orb, Adamant Orb; Zygarde's chamber, after the Champion; postgame
@Couriway Town|wulfric
TM89; Couriway Station
Rare Candy; East side of the station
Miracle Seed, Charcoal, Mystic Water; House in the southwest, one for a right answer
TM55; Couriway Hotel, for a right answer
Prism Scale; Hidden, shallow pool northeast of the hotel
TM80; Southeast of the hotel; +surf,+waterfall
Gyaradosite; 8 to 9 PM with the upgraded Mega Ring; postgame
@Route 19|wulfric
HM05; From Shauna, after the battles on the bridge
HP Up; Southeast corner
Damp Rock; Hidden, southeast corner of the swamp; +surf
Rare Bone; Southwest corner of the swamp; +surf
Toxic Plate; Far north, end of the swamp; +surf,+strength
PP Up; Up the stairs at the end of the swamp; +surf
TM36; West of the Couriway gate, through the swamp; +surf
Yache Berry; Berry tree; +surf
@Snowbelle City|wulfric
TM08; House north of the Pokémon Center
Icy Rock; Hidden, ice formation northeast of the boutique
TM13; From Wulfric; league
@Route 20|wulfric
Kasib Berry; Berry tree
Meadow Plate; Area 1
Protein; Area 4, red flowers; +cut
Mental Herb; Hidden, area 5
TM53; Area 7, dead end; +cut
@Pokémon Village|wulfric
Pixie Plate; Yellow flowers west of the river; +surf
Chople Berry; From Furfrou
TM29; On top of the waterfall; +surf,+waterfall
@Route 21|league
Insect Plate; North of the Snowbelle gate; +surf
PP Up; Hidden, rock southwest of Ace Trainer Evan
Figy Berry; Berry tree; +cut,+strength,+surf
Rare Candy; South bank of the river; +cut,+strength,+surf
TM22; Southeast of Ace Trainer Evan; +cut,+strength,+surf
@Victory Road|league
Rare Candy; Outside 2, on the cliff; +strength
Carbos; Inside 2, far north
Smooth Rock; Hidden, inside 2, wall north of the Carbos
TM03; Inside 2, cave behind the southeast exit; +smash
PP Up; Outside 3, behind the tower; +smash
Zinc; Outside 3, behind the cracked wall; +smash
Dragon Fang; Inside 3, east of the ledges
TM02; Outside 4, on top of the waterfall; +surf,+waterfall
Garchompite; Outside 3, 8 to 9 PM with the upgraded Mega Ring; postgame; +smash
@Kiloude City|postgame
Vs. Recorder; When you first arrive
TM91; House east of the Pokémon Center
TM58; House in the northwest
PP Up; Hidden, potted plant in front of the Friend Safari
Absolite; From your rival, after beating them
TM50, TM93, TM68, TM33, TM16; Poké Mart; mart
TM05, TM23, TM34, TM48, TM59, TM60, TM64, TM67, TM72, TM85, TM87; Battle Maison prize; mart
Choice Band, Choice Scarf, Choice Specs, Life Orb, Focus Sash, Assault Vest, Air Balloon, Muscle Band, Razor Claw, Razor Fang, Focus Band, Binding Band, Safety Goggles; Battle Maison prize, 48 BP; mart
White Herb, Power Herb, Up-Grade, Electirizer, Magmarizer, Dubious Disc, Protector, Reaper Cloth, Red Card, Eject Button, Cell Battery, Absorb Bulb, Weakness Policy, Ring Target; Battle Maison prize, 32 BP; mart
Toxic Orb, Power Bracer, Power Belt, Power Lens, Power Band, Power Anklet, Power Weight; Battle Maison prize, 16 BP; mart
Ability Capsule; Battle Maison prize, 200 BP; mart
@Unknown Dungeon|postgame
Mewtwonite X; After catching or beating Mewtwo; +surf,+waterfall; =x
Mewtwonite Y; After catching or beating Mewtwo; +surf,+waterfall; =y
@Santalune Forest|postgame
Pinsirite; 8 to 9 PM with the upgraded Mega Ring; =x
Heracronite; 8 to 9 PM with the upgraded Mega Ring; =y`
const items=parseItems(TXT,{REQ,order:IDS,tm:TM,opt:o=>o===V})
// ---- bosses
const O=JSON.parse(fs.readFileSync('/home/user/nuzlocke-tracker/data/original/league.json','utf8')).xy,bosses=[],YOU={grass:'Chespin',fire:'Fennekin',water:'Froakie'}
const mon=p=>({species:kebab(p.name),level:+p.level,abilities:p.ability?[ab(p.ability)]:[],...(p.held?{item:it(p.held.name??p.held)}:{}),moves:p.moves.map(m=>mv(m.name??m))})
const B=(id,name,title,area,split,key,o={})=>{const T=O[key].pokemon,st=T.some(p=>p.starter);A(area);bosses.push({id,name,title,area:kebab(area),split,endsSplit:!!o.end,...(o.sp?{specialty:o.sp}:{}),...(o.opt?{optional:true}:{}),...(o.dbl?{double:true}:{}),...(o.note?{note:o.note}:{}),variants:o.each?T.map(p=>({when:'You chose '+o.each(p),team:[mon(p)]})):st?Object.keys(YOU).map(k=>({when:'You chose '+YOU[k],team:T.filter(p=>!p.starter||p.starter===k).map(mon)})):[{team:T.map(mon)}],confidence:'verified'})}
const L=(id,n,a,k,sp)=>B(id,n,'Leader',a,id,k,{end:1,sp}),RV='Calem or Serena',F='Team Flare'
B('shauna-1','Shauna','Friend','Aquacorde Town','viola','sh1');L('viola','Viola','Santalune City','1','Bug')
B('sycamore-1','Professor Sycamore','Professor','Lumiose City','grant','sy1');B('tierno-1','Tierno','Friend','Route 5','grant','ti1');B('tierno-trevor','Tierno and Trevor','Friends','Route 7','grant','tnt',{dbl:1});L('grant','Grant','Cyllage City','2','Rock')
B('korrina-1','Korrina','Leader','Geosenge Town','korrina','3a');B('rival-1',RV,'Rival','Tower of Mastery','korrina','se1');L('korrina','Korrina','Shalour City','3','Fighting')
B('korrina-2','Korrina','Leader','Tower of Mastery','ramos','3b');B('rival-2',RV,'Rival','Coumarine City','ramos','se2');L('ramos','Ramos','Coumarine City','4','Grass')
B('aliana-1','Aliana',F,'Kalos Power Plant','clemont','al1');L('clemont','Clemont','Lumiose City','5','Electric');B('rival-3',RV,'Rival','Route 14','valerie','se3');L('valerie','Valerie','Laverre City','6','Fairy')
B('celosia-bryony','Celosia and Bryony',F,'Poké Ball Factory','olympia','cnb',{dbl:1});B('mable-1','Mable',F,'Frost Cavern','olympia','m1');B('rival-4',RV,'Rival','Anistar City','olympia','se4');L('olympia','Olympia','Anistar City','7','Psychic')
B('lysandre-1','Lysandre','Boss','Lysandre Labs','wulfric','l1');for(const[k,n]of[['al2','Aliana'],['c','Celosia'],['b','Bryony'],['m2','Mable'],['x','Xerosic']])B(kebab(n)+(/al2|m2/.test(k)?'-2':''),n,F,'Lysandre Labs','wulfric',k)
B('lysandre-2','Lysandre','Boss','Team Flare Secret HQ','wulfric','l2');B('lysandre-3','Lysandre','Boss','Team Flare Secret HQ','wulfric','l3');B('sycamore-2','Professor Sycamore','Professor','Couriway Town','wulfric','sy2');B('tierno-2','Tierno','Friend','Route 19','wulfric','ti2');B('shauna-2','Shauna','Friend','Route 19','wulfric','sh2');B('trevor','Trevor','Friend','Route 19','wulfric','trv');L('wulfric','Wulfric','Snowbelle City','8','Ice')
B('rival-5',RV,'Rival','Victory Road','league','se5');for(const[k,n,s]of[['e1','Malva','Fire'],['e2','Siebold','Water'],['e3','Wikstrom','Steel'],['e4','Drasna','Dragon']])B(kebab(n),n,'Elite Four','Pokémon League','league',k,{sp:s});B('diantha','Diantha','Champion','Pokémon League','league','c1',{end:1});B('az','AZ','Trainer','Lumiose City',P,'c2')
const NAMES=['Viola','Grant','Korrina','Ramos','Clemont','Valerie','Olympia','Wulfric','Pokémon League','After the Champion'],during={grant:['hm-cut','rock-smash','old-rod','bicycle'],ramos:['hm-surf','hm-fly','good-rod'],korrina:['hm-strength'],olympia:['super-rod'],wulfric:['hm-waterfall']}
const cap=s=>{const b=bosses.find(b=>b.split===s&&b.endsSplit);return b?Math.max(...b.variants.flatMap(x=>x.team.map(m=>m.level))):null}
for(const i of items){A(i._a);delete i._a}
const list=[...areas.values()];for(const a of list)a.pools.sort((x,y)=>ix(x.from)-ix(y.from));const names=Object.keys(AREA).map(kebab);list.sort((a,b)=>names.indexOf(a.id)-names.indexOf(b.id))
write({format:1,id:V+'-version',title:V.toUpperCase(),region:'Kalos',platform:'3ds',baseGen:6,gameVersion:'1.5',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits:IDS.map((s,i)=>({id:s,name:NAMES[i],boss:s===P?null:s==='league'?'diantha':s,levelCap:cap(s),grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:during[s]??[]})),areas:list,items,bosses,changes:{species:{},moves:{},abilities:{}},
 sources:[{label:'PokeAPI data',url:'https://github.com/PokeAPI/pokeapi',note:'Wild tables with rates.'},{label:'PKHeX encounter tables',url:'https://github.com/kwsch/PKHeX',note:'Taken from the game files. Confirms the species of every area; gifts, trades and static Pokémon with their levels.'},{label:'Bulbapedia',url:'https://bulbapedia.bulbagarden.net/wiki/Appendix:X_and_Y_walkthrough',note:'Items, what each needs, and the order of the story.'},{label:'MissingEventFlagsChecker',url:'https://github.com/fattard/MissingEventFlagsCheckerPlugin',note:'List of item places from the game itself, used as a cross-check.'},{label:'Pokémon Completion',url:'https://github.com/RainingChain/pokemoncompletion',note:'Second item list.'},{label:'Original Nuzlocke Tracker',url:'https://github.com/Bassel-T/nuzlocke.app',note:'Boss teams.'}]})
