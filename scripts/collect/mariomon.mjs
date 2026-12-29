// Super Mariomon 1.5.1 Anniversary. Everything is read out of the game file by scripts/collect/mariomon/*.py (export.py writes mm.json);
// this file only places it in the story. The game file itself is not in the repository.
import fs from 'node:fs'
import { write, kebab, Dex, norm } from './lib.mjs'
const M=JSON.parse(fs.readFileSync(process.env.HOME+'/work/mario/mm.json','utf8'))
const title=s=>s.toLowerCase().replace(/(^|[\s.-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/’/g,"'").replace(/(\d)f\b/,'$1F')
const AB={};const abil=a=>a&&(AB[a]??=(x=>x.exists?x.name:a.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '))(Dex.abilities.get(norm(a))))
const LONG={'Heavy-DtyBts':'Heavy-Duty Boots','Never-MeltIce':'Never-Melt Ice',AbilityCapsle:'Ability Capsule',AbilityPatch:'Ability Patch',WeaknssPolicy:'Weakness Policy',BlundrPolicy:'Blunder Policy',TerainExtendr:'Terrain Extender',PunchingGlove:'Punching Glove',AbilityShield:'Ability Shield',UtltyUmbrlla:'Utility Umbrella',SafetyGoggles:'Safety Goggles',CatchngCharm:'Catching Charm','Exp.Candy S':'Exp. Candy S','Exp.Candy M':'Exp. Candy M',GoldBottlCap:'Gold Bottle Cap',HealthFeather:'Health Feather',MuscleFeather:'Muscle Feather',ResistFeather:'Resist Feather',GeniusFeather:'Genius Feather',CleverFeather:'Clever Feather',SwiftFeather:'Swift Feather',PrettyFeather:'Pretty Feather','King’s Rock':"King's Rock"}
const full=n=>LONG[n]??n
const TMV=Object.fromEntries(M.tms.map(t=>[t.item,t.move]))
// ---- splits
const B=(id,name,cap,clear=[],during=[])=>({id,name,boss:id,levelCap:cap,grantsOnClear:clear,grantsDuring:during})
const splits=[
 B('peach','Princess Peach',11,['power-star-1'],['hammer','old-rod']),
 B('daisy','Princess Daisy',17,['power-star-2']),
 B('wario','Wario',24,['power-star-3']),
 B('waluigi','Waluigi',32,['power-star-4'],['koopa-shell','good-rod']),
 B('donkey-kong','Donkey Kong',40,['power-star-5','power-glove'],['jet-attachment']),
 B('pauline','Pauline',45,['power-star-6'],['super-rod']),
 B('rosalina','Rosalina',47,['power-star-7']),
 B('bowser','Bowser',56,['power-star-8'],['lava-surf']),
 B('champion','Champion',62,['champion']),
 {id:'postgame',name:'After the Champion',boss:null,levelCap:100,grantsOnClear:[],grantsDuring:[]}]
const ORDER=splits.map(s=>s.id)
const NEED={surf:['koopa-shell'],fall:['koopa-shell','jet-attachment'],glove:['power-glove']}
const AT={surf:'waluigi',fall:'donkey-kong',glove:'pauline'}
const later=(a,b)=>ORDER.indexOf(a)>=ORDER.indexOf(b)?a:b
const UNUSED=/^(1\.|9\.[012]$|5\.([0-479]|1[2-6])$|3\.[05]$|6\.[78]$|2\.(3|6|13|14|22)$|13\.0$|12\.0$|14\.2$)/
const world=m=>{const[g,n]=m.split('.').map(Number)
  if(g===2||g===4)return'peach'
  if(g===3||g===5)return m==='3.8'?'pauline':'daisy'
  if(g===6)return'wario'
  if(g===7||g===15)return'waluigi'
  if(g===8)return'donkey-kong'
  if(g===9||g===11)return'pauline'
  if(g===10)return m==='10.2'?'postgame':'pauline'
  if(g===12)return n>=5?'postgame':'rosalina'
  if(g===13)return'bowser'
  if(g===14)return'champion'
  return'postgame'}
/** place + what it takes to get there, from the walk over the maps (export.py) */
const FOOT=new Set(['2.5','3.1','3.2','3.3','3.4','6.40','8.0x','9.11','9.16','11.0','11.1','12.5','12.6','15.1'])
const spot=(m,stage)=>{let from=world(m),req=[]
  const s=(FOOT.has(m)||!stage)&&!['3.8'].includes(m)?'foot':stage
  if(m==='3.8')return['pauline',['power-glove']]
  if(m==='2.18'||m==='2.19'||m==='2.20')return['waluigi',['koopa-shell']]
  const add=k=>{for(const r of NEED[k])if(!req.includes(r))req.push(r);from=later(from,AT[k])}
  if(s==='surf'||s==='surf+glove')add('surf')
  if(s==='surf+fall'||s==='all')add('fall')
  if(/glove/.test(s)||s==='all')add('glove')
  return[from,req]}
// ---- areas
const areas=new Map()
const area=name=>{const id=kebab(name).replace(/[^a-z0-9-]/g,'');if(!areas.has(id))areas.set(id,{id,name,pools:[]});return id}
const SEEN=new Set()
const pool=(name,p)=>{const id=area(name),k=id+JSON.stringify([p.method,p.mons,p.from]);if(SEEN.has(k))return;SEEN.add(k);areas.get(id).pools.push({method:p.method,from:p.from,requires:p.requires??[],...(p.until?{until:p.until}:{}),mons:p.mons,confidence:p.confidence??'verified',...(p.note?{note:p.note}:{})})}
const one=(species,l,rate=100)=>[{species,rate,min:l,max:l}]
const ORD=['2.4','2.16','2.0','2.15','2.5','4.0','4.7']
const METH={land:'walk',surf:'surf',rock:'rock-smash',old:'old-rod',good:'good-rod',super:'super-rod'}
const ROD={old:'old-rod',good:'good-rod',super:'super-rod'},RODAT={old:'peach',good:'waluigi',super:'pauline'}
const NAMES={'2.28':'Toad Town Sewer','15.0':'Glittering Cave'}
const sorted=[...M.pools].sort((a,b)=>{const r=p=>{const i=ORD.indexOf(p.map);return i<0?ORDER.indexOf(spot(p.map,p.foot)[0])*100+50+Number(p.map.split('.')[1]):i};return r(a)-r(b)})
for(const p of sorted){
  if(UNUSED.test(p.map)||['13.14','13.16'].includes(p.map))continue
  const name=title(p.sec)
  // two lists for Worlds 3 and 4: the first when it is the first of the two you visit, the second when it is the other
  const w3=p.map.startsWith('6.')&&p.v.length>1&&!['6.37'].includes(p.map),w4=p.map.startsWith('7.')&&p.v.length>1&&!['7.29','7.30'].includes(p.map)
  let vs=p.v.map((v,i)=>({v,i}))
  if(p.map==='6.0')vs=[vs[0],vs[2]];else if(w3)vs=[vs[0]];else if(w4)vs=[vs[1]];else if(p.map==='2.19')vs=[vs[1]]
  for(const {v,i} of vs)for(const [k,l] of Object.entries(v)){
    if(!l.length)continue
    let [from,requires]=spot(p.map,k==='land'&&p.hasgrass?p.grass??p.foot:p.foot)
    if(k==='land'&&p.map==='2.0')continue
    const lava=p.map.startsWith('13.')
    if(k==='surf'){if(!requires.includes('koopa-shell'))requires=['koopa-shell',...requires];from=later(from,'waluigi');if(lava)requires=[...requires,'lava-surf']}
    if(ROD[k]){requires=[...requires,ROD[k]];from=later(from,RODAT[k]);if(lava)requires=[...requires,'lava-surf']}
    if(k==='rock')requires=[...requires,'hammer']
    const mons=l.map(([species,rate,min,max])=>({species,rate,min,max}))
    let note=w3&&k==='land'?'Levels if you do World 3 before World 4; they are about 5 higher the other way round':w4&&k==='land'?'Levels if you do World 4 after World 3; they are about 5 lower the other way round':undefined
    if(p.map==='6.0'&&k==='land')note=(i>=2?'Second part of the route. ':'First part of the route. ')+note
    if(p.map==='12.5'&&p.v.length>1&&k==='land')note=['Meadow galaxy','Snow galaxy','Dark galaxy'][i]?`Part ${i+1} of the galaxy`:undefined
    pool(name,{method:METH[k],from,requires,mons,note})}
}
// ---- gifts, trades and fixed encounters (levels and places from the map scripts)
for(const [s] of [['piranha-plant'],['bob-omb'],['blooper']])pool('Toad Town',{method:'starter',from:'peach',mons:one(s,5)})
pool("Peach's Castle",{method:'egg',from:'daisy',requires:['power-star-1'],mons:[{species:'baby-yoshi',rate:100,min:null,max:null}],note:'Yoshi Egg from Peach after her battle'})
pool('Cloud Cap',{method:'gift',from:'daisy',mons:one('podoboo',5),note:'Bought from the Fisherman for 500 coins'})
for(const [s,c] of [['lil-sparky',1000],['mechakoopa',3000],['snoozorb',5000],['fever-virus',7500],['mini-yux',9999]])pool('Main Street',{method:'game-corner',from:'waluigi',mons:one(s,10),note:`${c.toLocaleString('en-US')} Purple Coins at the Casino`})
pool('Diamond City',{method:'trade',from:'wario',mons:[{species:'goomba',rate:100,min:null,max:null}],note:'Trade a Minion; the Goomba is nicknamed MINION'})
pool('Diamond City',{method:'trade',from:'pauline',requires:['power-glove'],mons:[{species:'birdo',rate:100,min:null,max:null}],note:'Trade a Pyoro at the academy. Wild Pyoro need the Power Glove; one can be traded for a Gushen at the Nature Reserve before that'})
pool('Nature Reserve',{method:'trade',from:'waluigi',requires:['koopa-shell'],mons:[{species:'pyoro',rate:100,min:null,max:null}],note:'Trade a Gushen'})
pool('World 4-2',{method:'static',from:'waluigi',mons:[{species:'pokey',rate:100,min:null,max:null}],note:'Hides in a thorny bush'})
pool('Toad Town Sewer',{method:'static',from:'waluigi',requires:['koopa-shell'],mons:one('gloomtail',50),note:'At the end of the sewer, far above the level cap at that point'})
pool('Glittering Cave',{method:'static',from:'pauline',requires:['koopa-shell','jet-attachment','power-glove'],mons:one('hooktail',40)})
pool('Glittering Cave',{method:'static',from:'waluigi',mons:[{species:'antasma',rate:100,min:25,max:55}],note:'In the Nightmare. Its level depends on how many Power Stars you have'})
pool('New Donk Sewers',{method:'static',from:'pauline',mons:one('mad-piano',40),note:'Play the piano on the stage'})
pool('New Donk City',{method:'static',from:'postgame',mons:one('bonetail',70),note:'At the bottom of the Pit, after beating its challenge'})
for(const [s,l] of [['luma',43],['angry-sun',43]])pool('World 7-1',{method:'static',from:'rosalina',mons:one(s,l),note:'Guards a Silver Star'})
for(const [s,l] of [['crystal-king',45],['mr-blizzard',43],['penguin',43]])pool('World 7-2',{method:'static',from:'rosalina',mons:one(s,l),note:'Guards a Silver Star'})
pool('Shiny Galaxy',{method:'static',from:'postgame',mons:one('exor',60)})
pool('Shiny Galaxy',{method:'static',from:'postgame',mons:one('antasma',60)})
pool('Shiny Galaxy',{method:'gift',from:'postgame',mons:one('minion',25)})
// ---- items
const items=[]
const KEY=new Set(['Hammer','Koopa Shell','Power Glove','Coin Case','Old Rod','Good Rod','Super Rod','Quest Book','Bubble Key','Bullet Key','Bowser Key','Exp. Share','Vs. Recorder','Translator','Warp Pipe','Catching Charm','Shiny Charm','Yoshi Whistle'])
const add=(name,a,from,how,o={})=>{if(!name||name==='None')return;const n=full(name),tm=/^TM\d+$/.test(n)
  const item=tm?n.toLowerCase():kebab(n).replace(/[^a-z0-9-]/g,'')
  const e={item,kind:o.kind??(tm?'tm':KEY.has(n)?'key':/ Berry$/.test(n)?'berry':'item'),...(tm?{move:TMV[n]}:{}),area:area(a),from,requires:o.requires??[],...(o.qty?{qty:o.qty}:{}),how,confidence:o.confidence??'verified'}
  const k=JSON.stringify(e);if(!items.some(i=>JSON.stringify(i)===k))items.push(e)}
for(const [m,sec,n,kind,x,y,stage] of M.items){
  if(UNUSED.test(m)||n==='None'||(m==='2.18'&&n==='TM39'))continue
  if(m==='6.20')continue // Wario's TM, listed as his reward
  let [from,requires]=spot(m,stage)
  if(m==='8.0'&&!stage){from='donkey-kong';requires=[]}
  let how=kind==='ball'?'On the ground':'Hidden'
  if(m==='6.37'&&requires.includes('power-glove'))how+=', behind boulders'
  add(n,title(sec),from,how,{requires})}
add('TM39','Toad Town Sewer','champion','Behind a brick the Hammer cannot break; how to open it is not known',{requires:['koopa-shell'],confidence:'unverified'})
const G=(n,a,from,how,o)=>add(n,a,from,how,o)
G('Hammer',"Mario's Pad",'peach','At the start');G('Old Rod',"Peach's Castle",'peach','From the fisherman in the castle grounds')
G('Quest Book','Toad Town','peach','Trouble Center');G('Oran Berry','World 1-2','peach','From a Toad');G('Rare Candy','Toad Town','peach','From the old sailor, for listening to his story')
G('Exp. Share',"Peach's Castle",'daisy','After beating Peach',{requires:['power-star-1']})
G('TM53','Toad Town','peach','From the Toad you help in Quest 1');G('TM51',"Peach's Castle",'peach','From a Toad in the castle')
G('TM38',"Peach's Castle",'daisy','From Peach after beating her',{requires:['power-star-1']})
G('TM84','Cloud Cap','daisy','From a Toad in a house');
G('Shuca Berry','Cloud Cap','daisy','From a Toad in a house');G('Explorer Cap','Cloud Cap','daisy','From Captain Toad, for getting Lakitu to save him')
G('TM16',"Daisy's Cruiser",'wario','From Daisy after beating her',{requires:['power-star-2']})
G('TM45','World 3-1','wario','From the zen Toad');G('Ultra Shroom','Diamond City','wario','From the Department Store greeter');G('Eviolite','Diamond City','wario','Department Store, from a customer')
G('TM22','Diamond City','wario','Department Store, from the sleepy customer');G('Chesto Berry','Diamond City','wario','Department Store, with TM22');G('Lax Incense','Diamond City','wario','From the Yoshis in an apartment');G('Revival Herb','Diamond City','wario','From a Toad in an apartment');G('Exp.Candy M','Diamond City','wario','From a teacher at the academy')
G('Ability Patch','Diamond City','postgame',"For winning Toadsworth's last lesson",{confidence:'unverified'})
G('TM59','Diamond City','waluigi','From Wario after beating him',{requires:['power-star-3']})
G('Coin Case','World 4-1','waluigi','From the first Purple Coin trainer, or at Smile Square');G('Koopa Shell','World 4-1','waluigi','100 Purple Coins; lets you surf');G('Good Rod','World 4-1','waluigi','From the fisherman in the house')
G('Sturdy Shell','World 4-1','waluigi','After beating Goomp and Paraplonk');G('Goomba Boots','World 4-1','waluigi','After beating Goomp and Paraplonk')
G('Max Nut','Main Street','waluigi','12 for 1,000 Purple Coins',{qty:12});G('Light Ball','Main Street','waluigi','9,999 Purple Coins from the shady dealer')
for(const t of ['TM11','TM43','TM48','TM50','TM56','TM61','TM62','TM63','TM82'])G(t,'Main Street','waluigi','Casino prize, for Purple Coins')
G('TM74','Main Street','donkey-kong','From Waluigi after beating him',{requires:['power-star-4']})
G('Super Shroom','World 5-1','donkey-kong','From the Kong Birch, after beating him');G('TM57','Kong Kapital','donkey-kong',"From Cranky Kong's comedy show");G('TM65','Kong Kapital','donkey-kong','From a Kong in a house');G('Translator','Kong Kapital','donkey-kong','During the story')
G('TM44','Jungle Village','pauline','From Donkey Kong after beating him',{requires:['power-star-5']});G('Power Glove','Jungle Village','pauline','From Donkey Kong after beating him; moves boulders',{requires:['power-star-5']})
G('TM17','Tostarena','pauline','From Toadsworth after beating him');G('TM64','Tostarena','pauline','From a Toad in the shop');G('UtltyUmbrlla','Tostarena','pauline','For finding the lost umbrella')
G('Super Rod','New Donk City','pauline','From the fisherman');G('Catching Charm','New Donk City','pauline','From Captain Toad');G('Legacy Cap','New Donk City','pauline','From the man on the bench');G('Amulet Coin','New Donk City','pauline','From a worker in an office');G('BlundrPolicy','New Donk City','pauline','From a Minion in the office building');G('Naughty Mint','New Donk City','postgame','For finishing the Minion quest',{confidence:'unverified'})
G('TM40','New Donk City','pauline','For beating everyone in the office building');G('Lax Incense','New Donk City','pauline','In an office')
G('TM97','New Donk City','rosalina','From Pauline after beating her',{requires:['power-star-6']})
G('TM90','Comet Observatory','rosalina','From the drifting Luma you push back');G('TM70','Comet Observatory','bowser','From Rosalina after beating her',{requires:['power-star-7']})
G('Star Piece','Comet Observatory','bowser','From Rosalina after beating her',{requires:['power-star-7'],qty:5});G('Comet Shard','Comet Observatory','bowser','From Rosalina after beating her',{requires:['power-star-7'],qty:3})
for(const n of ['Golden Shroom','1-Up DX','Max Syrup','Max Bean'])G(n,'B. Castle 1F','bowser','From a Toad near the entrance')
G('Max Lure','B. Castle 1F','bowser','For showing a Lava Drop to the fisherman',{qty:10,requires:['good-rod','lava-surf']});G('TM21',"Bowser's Castle",'bowser','In the last hall')
G('TM100',"Bowser's Castle",'champion','From Bowser after beating him',{requires:['power-star-8']})
G('TM55','Shiny Galaxy','postgame','From the guard, if you did not get it already');G('Loaded Dice','Main Street','postgame','For beating Waluigi again');G('Icy Rock',"Peach's Castle",'postgame','For beating Captain Toad');G('Light Clay',"Daisy's Cruiser",'postgame','For beating Daisy again');G('Choice Scarf','Diamond City','postgame','For beating Wario again');G('Choice Band','Jungle Village','postgame','For beating Donkey Kong again');G('Assault Vest','New Donk City','postgame','For beating Pauline again');G('Choice Specs',"Bowser's Castle",'postgame','For beating Bowser Jr.')
for(const n of ['Life Orb','Focus Sash'])G(n,'Diamond City','postgame',"For winning Toadsworth's lesson",{confidence:'unverified'})
G('TM95','New Donk City','postgame','From E. Gadd, for the Tattledex')
// shops
const shop=(a,from,how,list,o={})=>{for(const n of list)add(n,a,from,how,{kind:/^TM/.test(n)?'tm':'mart',...o})}
shop('Diamond City','wario','Department Store',['TM18','TM19','TM20','TM25','TM26','TM30','TM31','Red Shell','Blue Shell','Yellow Shell','Green Shell','Everstone','HP Bean','Atk. Bean','Def. Bean','SpA. Bean','SpD. Bean','Speed Bean'])
shop('Jungle Village','donkey-kong','Village stand',['Yoshi Cookie','Honey','Figy Berry','Wiki Berry','Mago Berry','Aguav Berry','Iapapa Berry'])
shop('New Donk City','pauline','Shop',['TM02','TM08','TM09','TM10','TM29','TM32','TM46','TM77','TM78','TM79','TM80','TM89','TM92','TM94','TM99'])
shop('Toad Town','pauline','Shop next to the Battle School, once you have the Translator',['Clear Amulet','Covert Cloak','Assault Vest','Weakness Policy','Blunder Policy','Room Service','Air Balloon','Mental Herb'])
shop('Toad Town','postgame',"Shop next to the Battle School, after Toadette's challenges",['Toxic Orb','Red Card','Terrain Extender','Throat Spray','Eject Pack','Punching Glove','Ability Shield','Mirror Herb','Bottle Cap','Gold Bottle Cap','Reset Bean'],{confidence:'unverified'})
shop('Comet Observatory','rosalina','Shop',['Star Bits','TM47','TM71','TM72','TM73','TM93'])
shop('Mushroom Hill','champion','Shop',['TM01','TM04','TM05','TM06','TM33','TM34','TM35','TM36','TM67','TM68','TM69','Charcoal','Miracle Seed','Mystic Water','Black Belt','Black Glasses','Dragon Fang','Pixie Plate','Hard Stone','Magnet','Metal Coat','Never-Melt Ice','Poison Barb','Sharp Beak','Silk Scarf','Silver Powder','Soft Sand','Spell Tag','Twisted Spoon','Bottle Cap','Gold Bottle Cap'])
shop('Shiny Galaxy','postgame','Shop',['Leftovers','Rocky Helmet','Clear Amulet','Covert Cloak','Terrain Extender','Toxic Orb','Flame Orb','Red Card','Throat Spray','Eject Button','Eject Pack','Ability Shield','Mirror Herb',"King's Rock",'White Herb','Punching Glove','Wise Glasses','Heavy-Duty Boots','Lucky Egg','Quick Claw'])
shop('Glitz Pit','postgame','Shop',['Choice Scarf','Choice Specs','Choice Band','Bright Powder','Focus Band','Focus Sash','Scope Lens','Leftovers','Shell Bell','Wide Lens','Muscle Band','Wise Glasses','Expert Belt','Light Clay','Life Orb','Power Herb','Zoom Lens','Metronome','Black Sludge','Eviolite','Rocky Helmet','Ability Capsule','Ability Patch'])
// ---- bosses
// Many teams name an ability the creature does not have; the game then gives it the first one
const SLOTS=Object.fromEntries(M.species.map(s=>[s.slug,s.abilities]))
const own=m=>m.ability?[abil(!SLOTS[m.species]||SLOTS[m.species].includes(m.ability)?m.ability:SLOTS[m.species][0])]:[]
const team=(n,k='team')=>M.trainers[n][k].map(m=>({species:m.species,level:m.level,abilities:own(m),...(m.item?{item:kebab(full(m.item)).replace(/[^a-z0-9-]/g,'')}:{}),...(m.nature?{nature:m.nature}:{}),moves:m.moves}))
const bosses=[]
const boss=(id,name,ttl,a,split,t,o={})=>bosses.push({id,name,title:ttl,area:area(a),split,endsSplit:!!o.ends,...(o.opt?{optional:true}:{}),...(o.double?{double:true}:{}),...(o.type?{specialty:o.type}:{}),group:o.group,...(o.note?{note:o.note}:{}),variants:Array.isArray(t)?t:[{team:team(t)}],confidence:o.confidence??'verified'})
const PICK={'Piranha Plant':'grass','Bob-omb':'fire',Blooper:'water'}
// Luigi takes the partner that loses to yours
const three=(p,f,w)=>[['Piranha Plant',p],['Bob-omb',f],['Blooper',w]].map(([n,t])=>({when:`You chose ${n}`,starter:PICK[n],team:team(t)}))
const gym={ends:true,group:'gym-leader'},riv={group:'rival'},evil={group:'evil-team'},mini={group:'mini-boss'}
boss('toadsworth-1','Toadsworth','',"Peach's Castle",'peach',3,mini)
boss('bowser-1','Bowser','',"Peach's Castle",'peach',7,evil)
boss('peach','Princess Peach','World 1 Power Star',"Peach's Castle",'peach',102,gym)
boss('luigi-1','Luigi','','Toad Town','daisy',three(84,87,90),riv)
boss('koopa-troop-admin-1','Admin','Koopa Troop','World 2-2','daisy',120,evil)
boss('bowser-2','Bowser','',"Daisy's Cruiser",'daisy',17,evil)
boss('daisy','Princess Daisy','World 2 Power Star',"Daisy's Cruiser",'daisy',121,gym)
boss('penny','Penny','','Diamond City','wario',36,mini)
boss('jimmy-t','Jimmy T.','','Diamond City','wario',24,mini)
boss('ashley','Ashley','',"Ashley's House",'wario',108,mini)
boss('luigi-2','Luigi','','Diamond City','wario',three(86,89,92),riv)
boss('red','Red','','Diamond City','wario',9,mini)
boss('wario','Wario','World 3 Power Star','Diamond City','wario',104,gym)
boss('kamek-1','Kamek','','Toad Town','waluigi',56,evil)
const two=(n)=>[{team:team(n,'late')}]
boss('goomp-1','Pvt. Goomp','Koopa Troop','World 4-1','waluigi',two(54),evil)
boss('paraplonk-1','Paraplonk','Koopa Troop','World 4-1','waluigi',two(55),evil)
boss('bowser-3','Bowser','','Main Street','waluigi',58,evil)
boss('waluigi','Waluigi','World 4 Power Star','Main Street','waluigi',two(105),gym)
boss('goomp-2','Pvt. Goomp','Koopa Troop','World 5-2','donkey-kong',287,evil)
boss('paraplonk-2','Paraplonk','Koopa Troop','World 5-2','donkey-kong',288,evil)
boss('kamek-2','Kamek','','Banana Temple','donkey-kong',148,evil)
boss('bowser-4','Bowser','','Banana Temple','donkey-kong',147,evil)
boss('donkey-kong','Donkey Kong','World 5 Power Star','Jungle Village','donkey-kong',149,gym)
boss('toadsworth-2','Toadsworth','','Tostarena','pauline',150,mini)
boss('kamek-3','Kamek','','Tostarena Apex','pauline',151,evil)
boss('luigi-3','Luigi','','New Donk City','pauline',three(154,153,152),riv)
boss('paraplonk-3','Paraplonk','Koopa Troop','New Donk Sewers','pauline',163,evil)
boss('goomp-3','Goomp','Koopa Troop','New Donk Sewers','pauline',164,evil)
boss('sgt-guy-1','Sgt. Guy','Koopa Troop','New Donk Sewers','pauline',165,evil)
boss('pauline','Pauline','World 6 Power Star','New Donk City','pauline',166,gym)
boss('rosalina','Rosalina','World 7 Power Star','Comet Observatory','rosalina',175,gym)
boss('goomp-4','Goomp','Koopa Troop','B. Castle 1F','bowser',203,evil)
boss('sgt-guy-2','Sgt. Guy','Koopa Troop','B. Castle 1F','bowser',204,evil)
boss('paraplonk-4','Paraplonk','Koopa Troop','B. Castle 1F','bowser',202,evil)
boss('bowser','Bowser','World 8 Power Star',"Bowser's Castle",'bowser',201,gym)
boss('luigi-4','Luigi','','Rainbow Road','champion',three(276,275,277),riv)
const e4={group:'elite-four'}
boss('toadsworth','Toadsworth','Elite Four','Mushroom Hill','champion',176,e4)
boss('kamek','Kamek','Elite Four','Mushroom Hill','champion',178,e4)
boss('elite-peach','Princess Peach','Elite Four','Mushroom Hill','champion',177,e4)
boss('e-gadd','Elvin Gadd','Elite Four','Mushroom Hill','champion',282,e4)
boss('champion','Mr. L','Champion','Mushroom Hill','champion',three(206,205,207),{ends:true,group:'elite-four'})
for(const [id,name,a,n] of [['captain-toad','Captain Toad',"Peach's Castle",237],['daisy-2','Princess Daisy',"Daisy's Cruiser",238],['wario-2','Wario','Diamond City',239],['waluigi-2','Waluigi','Main Street',240],['donkey-kong-2','Donkey Kong','Jungle Village',241],['pauline-2','Pauline','New Donk City',242],['rosalina-2','Rosalina','Comet Observatory',243],['bowser-jr','Bowser Jr.',"Bowser's Castle",244],['toadsworth-3','Toadsworth','Mushroom Hill',247],['kamek-4','Kamek','Mushroom Hill',249],['peach-3','Princess Peach','Mushroom Hill',248],['e-gadd-2','Elvin Gadd','Mushroom Hill',283]])boss(id,name,'Rematch',a,'postgame',n,{opt:true,group:'mini-boss'})
boss('mr-l-2','Mr. L','Rematch','Mushroom Hill','postgame',three(254,252,253),{opt:true,group:'rival'})
// ---- the hack's own creatures
const HOW=e=>e.method===4?`Level ${e.value}`:e.method===13?`Level ${e.value}`:e.method===14?`Level ${e.value}, appears in a free party spot with a cap in the bag`:e.method===16?`Level ${e.value}, female`:`Use ${String(e.value).split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')}`
const species={}
for(const s of M.species){
  const [a,b,h]=s.abilities.map(abil)
  species[s.slug]={name:s.name,num:s.num,types:s.types,baseStats:s.baseStats,abilitySlots:[[...new Set([a,b,h].filter(Boolean))]],
    ...(s.ls.evolutions?.length?{evolutions:s.ls.evolutions.map(e=>({to:e.toId,how:HOW(e)}))}:{}),
    learnset:[...s.ls.onEvolution.map(m=>({move:Array.isArray(m)?m[1]:m,level:0})),...s.ls.levelUp.map(([level,move])=>({move,level}))],tms:[...new Set(s.ls.tms)]}}
const R=JSON.parse(fs.readFileSync('/mnt/project-files/live-link/rom-tables/super-mariomon.json','utf8')).moves,D=Dex.forGen(9),moves={}
for(const [k,m] of Object.entries(R)){const b=D.moves.get(norm(k));if(!b.exists){if(/pummeling/.test(k))continue;moves[k]={name:k.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),type:m.type,category:m.category,power:m.power??0,accuracy:m.accuracy||null,pp:m.pp};continue};const c={}
  if(m.type&&m.type!==b.type)c.type=m.type
  if(m.category&&m.category!==b.category)c.category=m.category
  if(m.power>1&&m.power!==b.basePower)c.power=m.power
  const ba=b.accuracy===true?null:b.accuracy;if(m.accuracy&&ba&&m.accuracy!==ba)c.accuracy=m.accuracy
  if(m.pp&&m.pp!==b.pp)c.pp=m.pp
  if(Object.keys(c).length&&!b.isZ&&!b.isMax)moves[k]=c}
const g={format:1,id:'super-mariomon',title:'Super Mariomon',region:'Mushroom Kingdom',logo:'super-mariomon-logo',platform:'gba',baseGen:9,gameVersion:'1.5.1 Anniversary',
 mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species,moves,abilities:{}},
 sources:[{label:'Super Mariomon 1.5.1 Anniversary',url:'https://docs.google.com/spreadsheets/d/1k-IYNQVKsUhMCTb4XaKoVj4tksjoWjaG-5zmKAwHG5U',note:'Encounters, items, TMs, teams, types, stats, moves and the level caps are read from the game file. The linked sheet is a little older; where the two differ the game is used.'},{label:'Order of Worlds 3 and 4',url:'https://docs.google.com/spreadsheets/d/1k-IYNQVKsUhMCTb4XaKoVj4tksjoWjaG-5zmKAwHG5U',note:'After Daisy you choose World 3 or World 4. This list has World 3 first. If you do World 4 first, its trainers and wild creatures are weaker and those of World 3 stronger. Surfing needs the Koopa Shell from World 4.'}]}
write(g)
