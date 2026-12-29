// node johto.mjs heartgold|soulsilver
// From pret/pokeheartgold: wild tables, headbutt, Safari Zone, contest, items, gifts, bosses. Timing: johto_walk.py + johto_gates.py (reach), johto_people.py (what people hand over).
import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
const R=SRC+'pret_pokeheartgold/',W=HOME+'/work/hgss/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),T=f=>fs.readFileSync(R+f,'utf8')
const GAME=process.argv[2]??'heartgold',HG=GAME==='heartgold',VK=HG?'HEARTGOLD':'SOULSILVER',VL=HG?'gold':'silver'
const vz=x=>Array.isArray(x)?x.map(vz):x&&typeof x==='object'?(VK in x?vz(x[VK]):VL in x?vz(x[VL]):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,vz(v)]))):x
const ST='falkner bugsy whitney morty chuck jasmine pryce clair league surge sabrina erika janine misty brock blaine blue red postgame'.split(' '),n=s=>ST.indexOf(s),later=(...a)=>ST[Math.max(...a.map(n))]
const cap=s=>s[0].toUpperCase()+s.slice(1),NAME=s=>({league:'Pokémon League',surge:'Lt. Surge',postgame:'After Red'})[s]??cap(s)
const hw=J(W+'hw.json'),ppl=J(W+'ppl.json'),MAPS=hw.maps,zone=Object.fromEntries(Object.entries(MAPS).map(([k,m])=>[m.zone,k]))
const SPX={MR_MIME:'mr-mime',MIME_JR:'mime-jr',FARFETCHD:'farfetchd',HO_OH:'ho-oh',NIDORAN_F:'nidoran-f',NIDORAN_M:'nidoran-m',PORYGON2:'porygon2',PORYGON_Z:'porygon-z'}
const S=x=>{x=x.replace('SPECIES_','');return SPX[x]??sp(x.replace(/_/g,' '))},M=x=>mv(x.replace('MOVE_','').replace(/_/g,' ')),I=x=>it(x.replace('ITEM_','').replace(/_/g,' '))
// ---- areas: the name the game shows, the rest of the map name becomes the note
const LOC={BELLCHIME_TRAIL:'Bellchime Trail',LIGHTHOUSE:'Olivine Lighthouse',RADIO_TOWER:'Goldenrod Radio Tower',VICTORY_ROAD_JK:'Victory Road',TEAM_ROCKET_HQ:'Team Rocket HQ',SS_AQUA:'S.S. Aqua',DIGLETTS_CAVE:"Diglett's Cave",DRAGONS_DEN:"Dragon's Den",POKEMON_LEAGUE:'Pokémon League',POKEATHLON_DOME:'Pokéathlon Dome',RUINS_OF_ALPH:'Ruins of Alph',LAKE_OF_RAGE:'Lake of Rage',SAFARI_ZONE_GATE:'Safari Zone Gate',FRONTIER_ACCESS:'Battle Frontier',FIGHT_AREA:'Battle Frontier',BATTLE_PARK:'Battle Frontier',BATTLE_TOWER:'Battle Frontier',SAFARI_ZONE:'Safari Zone'}
const nameOf=s=>LOC[s]??s.split('_').map(w=>w==='MT'?'Mt.':cap(w.toLowerCase())).join(' ')
const areaOf=d=>nameOf(MAPS[d].sec.replace('MAPSEC_',''))
const areas=new Map(),A=name=>{const id=kebab(name);if(!areas.has(id))areas.set(id,{id,name,pools:[]});return areas.get(id)}
const noteOf=d=>{const a=new Set([...kebab(areaOf(d)).split('-'),'mount','digletts','diglett','route','league','pokemon','elms']);return cap(d.split('_').filter(w=>!a.has(w)&&!(w==='rocket')).join(' ').replace(/\b(b?\d)f\b/g,m=>m.toUpperCase()).replace(/^lighthouse |^radio tower /,'').trim()||' ').trim()}
// ---- wild
const LAND=[20,20,10,10,10,10,5,5,4,4,1,1],RATE={surf:[60,30,5,4,1],rod:[40,30,15,10,5],rock:[80,20],tree:[50,15,15,10,5,5]}
const FIRST={ruins_of_alph_underground_hall:'falkner',victory_road_2f:'league',victory_road_3f:'league',olivine_lighthouse_3f:'morty',olivine_lighthouse_5f:'morty',olivine_lighthouse_light_room:'morty',olivine_lighthouse_exterior:'morty'}
const EV=/_jp$|unused|bug_catching_contest|clefairy_event|power_plant_broken|cutscene|^mystery|jubilife|sinjoh_event/
const when=d=>FIRST[d]??MAPS[d].first
const merge=L=>{const o=new Map();for(const m of L){const k=m.species;const p=o.get(k);if(p){p.rate=p.rate==null?null:p.rate+m.rate;p.min=Math.min(p.min,m.min);p.max=Math.max(p.max,m.max)}else o.set(k,{...m})}return[...o.values()].sort((a,b)=>b.rate-a.rate)}
const timed=T3=>{const out=[];for(const s of new Set(Object.values(T3).flat().map(m=>m.species))){const g=new Map();for(const[t,L]of Object.entries(T3)){const m=L.find(m=>m.species===s);if(m)g.set(m.rate,[...(g.get(m.rate)??[]),[t,m]])}
  for(const[rate,L]of g)out.push({species:s,rate,min:Math.min(...L.map(x=>x[1].min)),max:Math.max(...L.map(x=>x[1].max)),...(L.length<3?{time:L.map(x=>x[0])}:{})})}
  return out.sort((a,b)=>b.rate-a.rate)}
const TM={morning:'morn',day:'day',night:'nite'}
const landFrom=d=>{const l=MAPS[d].land;if(FIRST[d]||!l||/CAVE/.test(MAPS[d].type))return when(d);return Object.entries(l).find(([,c])=>c>=4)?.[0]??Object.keys(l)[0]}
const P=(d,p,name)=>{const a=A(name??areaOf(d)),note=[d&&noteOf(d),p.note].filter(Boolean).join('. ');delete p.note;const x={...p,confidence:p.confidence??'verified',...(note?{note}:{})}
  const same=a.pools.find(q=>q.method===x.method&&q.from===x.from&&JSON.stringify([q.mons,q.requires])===JSON.stringify([x.mons,x.requires]));if(same){if(same.note&&x.note&&same.note!==x.note&&!same.note.includes(x.note))same.note=same.note.length<70?`${same.note}, ${x.note}`:same.note;else if(!x.note)delete same.note}else a.pools.push(x)}
const SWARM=Object.fromEntries([...T('src/unk_02097F6C.c').matchAll(/\{ MAP_(\w+),\s+(\d) \}/g)].map(m=>[m[1].toLowerCase(),+m[2]]))
const swarmKind=d=>SWARM[d]??SWARM[d.replace(/_1f$/,'_1f_entrance')]
const SURF=['hm-surf','badge-4'],missed=[],swarmed=[]
for(const e0 of J(R+'files/fielddata/encountdata/gs_enc_data.json').encounters){const e=vz(e0),d=zone[e.map];if(!d||EV.test(d)||/^safari/.test(d))continue;const f=when(d);if(!f){missed.push(d);continue}
  if(e.land.rate&&e.land.mons.length===12){const from=landFrom(d)??f,slot=(L,t)=>L.map((m,i)=>({species:S(m.species[TM[t]]),rate:LAND[i],min:m.level,max:m.level}))
    P(d,{method:'walk',from,requires:[],mons:timed(Object.fromEntries(Object.keys(TM).map(t=>[t,merge(slot(e.land.mons,t))])))})
    const lv=(...i)=>({min:Math.min(...i.map(k=>e.land.mons[k].level)),max:Math.max(...i.map(k=>e.land.mons[k].level))})
    for(const[k,day]of[['hoenn','Wednesday'],['sinnoh','Thursday']])if(e[k]?.length===2&&e[k].every(x=>x!=='SPECIES_NONE'))P(d,{method:'other',from:later(from,'surge'),requires:['national-dex','radio-card'],mons:merge(e[k].map((x,i)=>({species:S(x),rate:20,...lv(2+2*i,3+2*i)}))),note:`${cap(k)} Sound on the radio, ${day}s`})
    if(swarmKind(d)===0&&e.landSwarm!=='SPECIES_NONE'){swarmed.push(d);P(d,{method:'other',from:later(from,'surge'),requires:['national-dex'],mons:[{species:S(e.landSwarm),rate:40,...lv(0,1)}],note:'Only during a swarm'})}}
  const w=MAPS[d].water??[null,null],surf=w[1]&&later(w[1],'chuck'),lv=m=>({min:m.level.min,max:m.level.max})
  if(e.surf.rate&&e.surf.mons.length===5&&surf){P(d,{method:'surf',from:surf,requires:SURF,mons:merge(e.surf.mons.map((m,i)=>({species:S(m.species),rate:RATE.surf[i],...lv(m)})))})
    if(swarmKind(d)===1){swarmed.push(d);P(d,{method:'other',from:later(surf,'surge'),requires:['national-dex',...SURF],mons:[{species:S(e.surfSwarm),rate:60,...lv(e.surf.mons[0])}],note:'Surfing, only during a swarm'})}}
  if(w[0]){const s=n(w[0])>=n('chuck')&&w[0]===w[1]&&!/cianwood|vermilion|fuchsia|cerulean|viridian|pallet|cinnabar|route_(6|9|10|12|13|22|24|25|28)$|dragons_den/.test(d)?SURF:[]
    for(const[k,m,g,nf,sw]of[['old_rod','old-rod','bugsy',null,[2]],['good_rod','good-rod','morty',3,[0,2,3]],['super_rod','super-rod','surge',1,[0,1,2,3,4]]]){const r=e.fishing[k];if(!r.rate||r.mons.length!==5)continue
      const from=later(w[0],g),L=x=>merge(r.mons.map((q,i)=>({species:S(i===x?e.nightFish:q.species),rate:RATE.rod[i],...lv(q)}))),night=nf!=null&&e.nightFish!=='SPECIES_NONE'
      P(d,{method:m,from,requires:[m,...s],mons:night?timed({morning:L(),day:L(),night:L(nf)}):L()})
      if(swarmKind(d)===2&&m!=='old-rod'){swarmed.push(d);P(d,{method:m,from:later(from,'surge'),requires:['national-dex',m,...s],mons:[{species:S(e.fishSwarm),rate:sw.reduce((a,i)=>a+RATE.rod[i],0),...lv(r.mons[sw[0]])}],note:'Only during a swarm'})}}}
  if(e.rock_smash.rate&&e.rock_smash.mons.length)P(d,{method:'rock-smash',from:later(f,'morty'),requires:['hm-rock-smash','badge-1'],mons:merge(e.rock_smash.mons.map((m,i)=>({species:S(m.species),rate:RATE.rock[i],...lv(m)})))})}
// Headbutt: which list a tree uses depends on the tree and the player's Trainer ID
for(const b of vz(J(R+'files/arc/headbutt.json')).tables){const d=zone[b.Map];if(!d||!b.CommonMons.length||EV.test(d))continue;const t=MAPS[d].trees??{},splits=Object.values(t);if(!splits.length&&!MAPS[d].first){missed.push('trees '+d);continue}
  const cnt={};splits.forEach(s=>cnt[s]=(cnt[s]??0)+1);const f=later(ST.find(s=>cnt[s]>=6)??ST.find(s=>cnt[s])??when(d),'whitney'),L=k=>merge(b[k].map((m,i)=>({species:S(m.species),rate:RATE.tree[i],min:m.minLevel,max:m.maxLevel})))
  P(d,{method:'headbutt',from:f,requires:['headbutt'],mons:L('CommonMons'),note:'Common trees'});P(d,{method:'headbutt',from:f,requires:['headbutt'],mons:L('RareMons'),note:'Rarer trees, set by your Trainer ID'})
  if(b.SecretMons.length){const at=b.SecretTrees.flat().map(q=>t[q.x+','+q.y]).filter(Boolean);P(d,{method:'headbutt',from:later(at.length?ST[Math.min(...at.map(n))]:'postgame','whitney'),requires:['headbutt'],mons:L('SecretMons'),note:'One special tree',confidence:at.length?'verified':'unverified'})}}
// Safari Zone: the first six blocks are there on arrival, the others need the Area Customizer from the second test
{const FIRSTSET=['PLAINS','SWAMP','MEADOW','WETLAND','PEAK','FOREST']
for(const a of vz(J(R+'files/arc/safari_enc.json')).encounters){const k=a.area.replace('SAFARI_ZONE_AREA_',''),nm=cap(k.toLowerCase().replace('_',' ')),note=FIRSTSET.includes(k)?nm:nm+' area, placed with the Area Customizer'
  for(const[src,method,from,req]of[['land','walk','pryce',[]],['surf','surf','pryce',SURF],['oldrod','old-rod','pryce',['old-rod']],['goodrod','good-rod','pryce',['good-rod']],['superrod','super-rod','surge',['super-rod']]]){const m=a[src]?.mons;if(!m||!Object.values(m).some(l=>l?.length))continue
    P(null,{method,from,requires:req,mons:timed(Object.fromEntries(Object.entries(TM).map(([t,q])=>[t,merge(m[q].map(x=>({species:S(x.species),rate:10,min:x.level,max:x.level})))]))),note},'Safari Zone')}}
// Bug-Catching Contest: ten entries per list, `rate` is the threshold a roll must reach
const L=T('files/data/mushi/mushi_encount.csv').trim().split('\n').slice(1).map(l=>l.trim().split(',')),set=k=>merge(L.slice(k*10,k*10+10).map(([s,a,b,r],i,q)=>({species:S(s),rate:(i?+q[i-1][3]:100)-r,min:+a,max:+b})))
for(const[k,from,req,note]of[[0,'whitney',[],'Tuesday, Thursday and Saturday'],[1,'surge',['national-dex'],'after the National Dex, on some days'],[2,'surge',['national-dex'],'after the National Dex, on some days'],[3,'surge',['national-dex'],'after the National Dex, on some days']])P(null,{method:'other',from,requires:req,mons:set(k),note:'Bug-Catching Contest, '+note},'National Park')}
// ---- gifts, statics, trades, prizes
const G=(area,method,from,species,level,note,requires=[],confidence='verified')=>A(area).pools.push({method,from,requires,separateCatch:true,mons:[].concat(species).map(s=>({species:s,rate:null,min:level,max:level})),confidence,...(note?{note}:{})})
G('New Bark Town','starter','falkner',['chikorita','cyndaquil','totodile'],5)
G('Violet City','egg','bugsy','togepi',1,'From Elm\'s aide in the Poké Mart, after beating Falkner');G('Violet City','egg','bugsy',['mareep','wooper','slugma'],1,'From Primo in the Pokémon Center, for the phrases he asks for',[],'unverified')
G('Route 36','static','morty','sudowoodo',20,'Use the SquirtBottle',['squirtbottle']);G('Goldenrod City','gift','morty','eevee',5,'From Bill at home, after meeting Bill in Ecruteak City')
G('Goldenrod City','game-corner','whitney','abra',15,'200 Coins');G('Goldenrod City','game-corner','whitney',HG?'ekans':'sandshrew',15,'700 Coins');G('Goldenrod City','game-corner','whitney','dratini',15,'2,100 Coins')
G('Celadon City','game-corner','surge','mr-mime',15,'3,333 Coins');G('Celadon City','game-corner','surge','eevee',15,'6,666 Coins');G('Celadon City','game-corner','surge','porygon',15,'9,999 Coins')
G('Lake of Rage','static','chuck','gyarados',30,'The red one, always shiny',SURF);G('Mt. Mortar','gift','chuck','tyrogue',10,'B1F, after beating Kiyo',SURF);G('Union Cave','static','chuck','lapras',20,'B2F, Fridays',SURF)
G('Team Rocket HQ','static','chuck','electrode',23,'B2F, three of them power the transmitter');G('Cianwood City','gift','chuck','shuckle',20,'On loan from Kirk; it can stay once it likes you',SURF)
G('Burned Tower','other','morty',['raikou','entei'],40,'They start to roam Johto after you find them on B1F');G('Route 25','static','surge','suicune',40,'At the cape north of Cerulean, after seeing it at each of its stops')
G("Dragon's Den",'gift','league','dratini',15,'From the Elder; with Extreme Speed if you answer every question right')
if(HG){G('Bell Tower','static','league','ho-oh',45,'On the roof, after the Kimono Girls',['clear-bell']);G('Whirl Islands','static','surge','lugia',70,'Needs the Silver Wing from Pewter City');G('Vermilion City','other','surge','latias',35,'Roams Kanto after you help Steven');G('Pewter City','static','surge','latios',40,'Needs the event Enigma Stone',[],'unverified');G('Embedded Tower','static','postgame','kyogre',50,'Needs the Blue Orb from Mr. Pokémon')}
else{G('Whirl Islands','static','league','lugia',45,'On B3F, after the Kimono Girls',['tidal-bell']);G('Bell Tower','static','surge','ho-oh',70,'Needs the Rainbow Wing from Pewter City');G('Vermilion City','other','surge','latios',35,'Roams Kanto after you help Steven');G('Pewter City','static','surge','latias',40,'Needs the event Enigma Stone',[],'unverified');G('Embedded Tower','static','postgame','groudon',50,'Needs the Red Orb from Mr. Pokémon')}
G('Embedded Tower','static','postgame','rayquaza',50,'Needs the Jade Orb from Oak');G('Route 11','static','surge','snorlax',50,'Play the Poké Flute channel on the radio, after the Power Plant is fixed',['expn-card']);G('Route 10','static','red','zapdos',50,'Appears after beating Blue')
G('Seafoam Islands','static','surge','articuno',50,'B4F');G('Mt. Silver Cave','static','red','moltres',50,'Needs Rock Climb',['hm-rock-climb']);G('Cerulean Cave','static','red','mewtwo',70,'B1F')
G('Pewter City','fossil','surge',['omanyte','kabuto','aerodactyl','lileep','anorith','cranidos','shieldon'],20,'Museum of Science')
G('Pallet Town','gift','postgame',['bulbasaur','charmander','squirtle'],5,'From Oak, after beating Red');G('Saffron City','gift','postgame',['treecko','torchic','mudkip'],5,'From Steven at Silph Co., after beating Red')
G('Sinjoh Ruins','other','postgame',['dialga','palkia','giratina'],1,'Needs an event Arceus',[],'unverified')
for(const[a,f,g,ask]of[['Violet City','falkner','onix','Bellsprout'],['Goldenrod City','whitney','machop','Drowzee'],['Olivine City','morty','voltorb','Krabby'],['Blackthorn City','clair','dodrio','Dragonair'],['Power Plant','surge','magneton','Dugtrio'],['Pewter City','surge','xatu','Haunter'],["Diglett's Cave",'brock','rhyhorn','Bonsly']])G(a,'trade',f,g,null,'Trade for '+ask)
G("Olivine City",'trade','surge','steelix',null,'Trade with Jasmine at the Gym for any Pokémon',[],'unverified');G('Saffron City','trade','surge','pikachu',null,'Trade with Lt. Surge for a Pikachu',[],'unverified');G('Saffron City','trade','postgame','beldum',null,'Trade with Steven for a Forretress')
// ---- items
const DP=Dex.forGen(4),TMV={};for(const t of Dex.items.all())if(/^tm\d\d$/.test(t.id)){const m=t.desc?.match(/Teaches certain Pokemon the move (.+?)\./);if(m)TMV[t.id]=m[1]}
const TMS=J(SRC+'pret_pokeplatinum/generated/../res/items/data/tm01.json')&&Object.fromEntries(fs.readdirSync(SRC+'pret_pokeplatinum/res/items/data').flatMap(f=>{const m=f.match(/^(tm|hm)(\d+)\.json$/);return m?[[m[1]+m[2],J(SRC+'pret_pokeplatinum/res/items/data/'+f).teachesMove]]:[]}))
TMS.hm05='MOVE_WHIRLPOOL'
const items=[],put=(id,area,from,how,requires=[],confidence='verified')=>{const k=id.replace('ITEM_','').toLowerCase(),T=/^(tm|hm)\d/.test(k);if(/_MAIL$|COUPON|MULCH|_BALL_CASE|^ITEM_(LOST_ITEM|MACHINE_PART|MYSTERY_EGG|BLUE_CARD|SEAL_CASE|FASHION_CASE|GB_SOUNDS|UNOWN_REPORT|PASS|VS__RECORDER|GRACIDEA|SLOWPOKETAIL)$/.test(id))return;const item=T?k:I(id)
  if(items.some(i=>i.item===item&&i.area===kebab(area)&&i.how===how&&i.from===from))return;A(area)
  items.push({item,kind:k.startsWith('hm')?'hm':T?'tm':/_BERRY$/.test(id)?'berry':/ROD$|BICYCLE|_KEY|CASE$|_BOX$|MCHN|SQUIRTBOTTLE|SECRETPOTION|TICKET|_WING$|_ORB$(?<!TOXIC_ORB|FLAME_ORB)|_BELL$(?<!SHELL_BELL|SOOTHE_BELL)|RED_SCALE|BERRY_POTS/.test(id)?'key':'item',area:kebab(area),from,requires,how,confidence,...(T?{move:M(TMS[k])}:{})})}
const HIDX=Object.fromEntries([...T('include/constants/std_script.h').matchAll(/#define (std_hiddenitem_\w+)\s+(\d+)/g)].map(m=>[m[1],m[2]-8000])),HID=Object.fromEntries([...T('src/data/fieldmap/hidden_items.h').matchAll(/\{ (ITEM_\w+),\s*(\d+), \w+, \w+, (\d+)\s*\}/g)].map(m=>[m[3],m[1]]))
const flagOf={};for(const f of fs.readdirSync(R+'files/fielddata/eventdata/zone_event')){const d=f.endsWith('.json')&&zone[f.replace(/^\d+_|\.json$/g,'')];if(d)for(const l of Object.values(J(R+'files/fielddata/eventdata/zone_event/'+f)))if(Array.isArray(l))for(const o of l)if(/ITEMBALL/.test(o.eventFlag))flagOf[`${d},${o.x},${o.z}`]=o.eventFlag}
const ITEMS=[...T('include/constants/items.h').matchAll(/#define (ITEM_\w+)/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length),unk=[]
const LATE={route_21:'surge',victory_road_2f:'league',victory_road_3f:'league',olivine_lighthouse_exterior:'morty',olivine_lighthouse_3f:'morty',olivine_lighthouse_5f:'morty',olivine_lighthouse_light_room:'morty'}
for(const i of hw.items){if(EV.test(i.map)||i.item==='ITEM_HM07')continue;const hid=i.kind==='hidden';let id=hid?HID[HIDX[i.item]]:i.item
  if(/VAR_MODIFIER/.test(id)){const g=flagOf[`${i.map},${i.x},${i.z}`]??'';id=ITEMS.find(x=>g.replace(/_\d$/,'').endsWith(x.replace('ITEM_','_')))??(unk.push('modifier '+i.map+' '+g),null);if(!id)continue}
  const from=/alph_northwest_entrance_second/.test(i.map)?(HG?'league':'surge'):i.from??LATE[i.map];if(!id||!from){unk.push(i.map+' '+i.item);continue}
  put(id,areaOf(i.map),from,[hid?'Hidden':'On the ground',noteOf(i.map)].filter(Boolean).join(', '),[],(i.from||/lighthouse/.test(i.map))&&!/alph_southwest_entrance_second/.test(i.map)?'verified':'unverified')}
const LEAD={violet:['Falkner','bugsy'],azalea:['Bugsy','whitney'],goldenrod:['Whitney','morty'],ecruteak:['Morty','chuck'],cianwood:['Chuck','jasmine'],olivine:['Jasmine','pryce'],mahogany:['Pryce','clair'],vermilion:['Lt. Surge','sabrina'],saffron:['Sabrina','erika'],celadon:['Erika','janine'],fuchsia:['Janine','misty'],cerulean:['Misty','brock'],pewter:['Brock','blaine'],seafoam:['Blaine','blue'],viridian:['Blue','red']}
const SIB={SHARP_BEAK:'Monica, Mondays',TWISTEDSPOON:'Tuscany, Tuesdays',BLACK_BELT:'Wesley, Wednesdays',HARD_STONE:'Arthur, Thursdays',POISON_BARB:'Frieda, Fridays',SOFT_SAND:'Santos, Saturdays',MAGNET:'Sunny, Sundays'}
// where the walker only knows the place, not the event: [split, how, area, map filter]
const OV={HM06:['morty','From a person, after Sudowoodo is gone'],BERRY_POTS:['morty'],HM01:['bugsy','From the charcoal maker, after herding the Farfetch\'d; needs Bugsy\'s badge to use'],HM02:['jasmine','From Chuck\'s wife, after beating Chuck'],HM03:['morty','Kimono Girl Dance Theater, after the battle; needs Morty\'s badge to use'],HM04:['morty','From a person at the foot of Mt. Mortar'],HM05:['chuck','From Lance, after clearing the hideout; needs Pryce\'s badge to use'],HM07:null,HM08:['red','From Professor Oak, after all 16 badges'],SQUIRTBOTTLE:['morty','Flower shop, after beating Whitney'],
  MIRACLE_SEED:['bugsy'],S_S__TICKET:['surge','From Professor Elm, after the Champion'],EXP__SHARE:['chuck','From Mr. Pokémon, for the Red Scale'],BLUE_ORB:['postgame','From Mr. Pokémon, with the Kanto starter from Oak'],RED_ORB:['postgame','From Mr. Pokémon, with the Kanto starter from Oak'],JADE_ORB:['postgame','From Professor Oak, with the other two orbs shown'],CLEAR_BELL:['league','From the Kimono Girls'],TIDAL_BELL:['league','From the Kimono Girls'],EVERSTONE:['bugsy','From Professor Elm, for showing Togepi'],
  SECRETPOTION:['chuck','From the pharmacist'],RED_SCALE:['chuck','From the red Gyarados'],UPGRADE:['surge'],LAX_INCENSE:['surge'],SILVER_WING:['surge'],RAINBOW_WING:['surge'],TM10:['chuck'],POWER_HERB:null,SPELL_TAG:['surge'],FAST_BALL:['bugsy','From Kurt, after Slowpoke Well']}
const SKIPMAP=/_jp$|sinjoh|celadon_prize|battle_tower$|union_room/,VER=id=>HG?!/TIDAL_BELL|RAINBOW_WING|RED_ORB/.test(id):!/CLEAR_BELL|SILVER_WING|BLUE_ORB/.test(id)
for(const p of ppl){if(!p.item||EV.test(p.map)&&!/TM57/.test(p.item)||SKIPMAP.test(p.map)||p.item==='ITEM_SOUL_DEW'||!VER(p.item))continue;const k=p.item.replace('ITEM_',''),gym=/_gym/.test(p.map)
  if(/^(whirl_islands_b3f|bell_tower_roof)/.test(p.map)||/^(TM02|TM65|TM91|TM57|TM60|TM42|TM62)$/.test(k)&&/goldenrod_dep/.test(p.map)||/radio_tower_observation/.test(p.map)||p.map==='route_36'&&/_BERRY/.test(k)||p.map==='new_bark_elms_lab_1f'&&k==='POTION'||p.map==='celadon_department_store_2f'||p.map==='route_34'&&k==='POWER_HERB'||p.map==='azalea_gym'&&k!=='TM89'||p.map==='route_25_sea_cottage'&&k==='EVERSTONE'&&0)continue
  if(k==='EVERSTONE'&&p.map!=='new_bark_elms_lab_1f'){put(p.item,areaOf(p.map),'surge',"From Bill's grandfather, for showing a Pokémon");continue}
  const area=areaOf(p.map),nt=noteOf(p.map).toLowerCase()
  if(gym&&!/blackthorn/.test(p.map)){const l=LEAD[p.map.split("_")[0]];put(p.item,area,l[1],`From ${l[0]}, after the battle`);continue}
  if(/cinnabar_gym/.test(p.map)){put(p.item,area,'blue','From Blaine, after the battle');continue}
  if(p.map==='dragons_den'||k==='TM59'&&/blackthorn/.test(p.map)){put(p.item,"Dragon's Den",'league','From Clair, after the Elder\'s test');continue}
  if(SIB[k]&&p.cond.some(c=>/SHOCK_RIBBO/.test(c))){const f=later(p.from??'falkner',k==='HARD_STONE'?'morty':'falkner');put(p.item,area,f,'From '+SIB[k]);continue}
  const o=OV[k];let from=o?o[0]:p.from??p.first??MAPS[p.map].first;if(p.map==='route_10_power_plant_broken')from='surge'
  if(!from){unk.push('gift '+p.map+' '+k);continue}
  const who=/^violet$|^fuchsia$/.test(p.map)?'From the juggler, for a Shard':/^battle_frontier/.test(p.map)?'Battle Points prize':/captain_room/.test(p.map)?'From the captain, one a day':/game_corner/.test(p.map)&&k!=='COIN_CASE'?'Game Corner prize':/department_store_5f/.test(p.map)?'From the lady, Sundays, for a Pokémon that likes or dislikes you':/department_store_6f/.test(p.map)?'Daily Drawing Corner':/radio_tower_2f/.test(p.map)?"Buena's Password prize":['From a person',/house|condomin|mart|pokecenter|gate|store|shop|cottage|lab|kiln|theater|dome|tunnel|tower/.test(nt)?nt:''].filter(Boolean).join(', ')
  put(p.item,area,from,o?.[1]??who,[],/^pokeathlon/.test(p.map)?'unverified':'verified')}
for(const[t,d]of[['TM02','Sundays'],['TM65','Mondays'],['TM91','Tuesdays'],['TM57','Wednesdays'],['TM60','Thursdays'],['TM42','Fridays'],['TM62','Saturdays']])put('ITEM_'+t,'Goldenrod City','whitney',`Daily Drawing Corner, first prize, ${d}`)
put('ITEM_HM07','Ice Path','clair',"On the ground; needs Clair's badge to use")
for(const t of[70,17,54,83,16,33,22,52,38,25,14,15])put('ITEM_TM'+t,'Goldenrod City','whitney','Department Store 5F')
for(const t of[21,27,87,78,12,41,20,28,76,55,72,79])put('ITEM_TM'+t,'Celadon City','surge','Department Store 3F')
for(const x of['TM58','TM32','TM10','TM29','TM74','TM68','SILK_SCARF','WIDE_LENS','ZOOM_LENS','METRONOME'])put('ITEM_'+x,'Celadon City','surge','Game Corner prize')
// ---- bosses
const TR=J(R+'files/poketool/trainer/trainers.json').trainers,PER=Object.fromEntries(J(R+'files/poketool/personal/personal.json').baseStats.map(x=>[x.species,x]))
const SPNO=Object.fromEntries([...T('include/constants/species.h').matchAll(/#define SPECIES_(\w+)\s+(\d+)/g)].map(m=>[m[1],+m[2]])),MVNO=Object.fromEntries([...T('include/constants/moves.h').matchAll(/#define MOVE_(\w+)\s+(\d+)/g)].map(m=>[m[2],m[1]]).reverse())
const wb=fs.readFileSync(R+'files/poketool/personal/wotbl.narc'),bt=wb.indexOf('BTAF'),gm=wb.indexOf('GMIF')+8
const last4=(s,l)=>{let o=gm+wb.readUInt32LE(bt+12+8*SPNO[s]),r=[];for(;;o+=2){const v=wb.readUInt16LE(o);if(v===0xffff||(v>>9)>l)break;const x=mv(MVNO[v&511].replace(/_/g,' '));if(!r.includes(x)){r.push(x);if(r.length>4)r.shift()}}return r}
const team=id=>TR[id].party.map(p=>{const k=p.species.replace('SPECIES_',''),a=PER[k].abilities.filter(x=>x!=='ABILITY_NONE'),x=/SECOND/.test(p.abilityOverride)&&a[1]?a[1]:a[0]
  return{species:S(k),level:p.level,abilities:[ab(x.replace('ABILITY_','').replace(/_/g,' '))],...(p.item&&p.item!=='ITEM_NONE'?{item:I(p.item)}:{}),moves:p.moves?p.moves.filter(m=>m!=='MOVE_NONE').map(M):last4(k,p.level)}})
const bosses=[],B=(id,name,title,area,split,key,x={})=>{A(area);const ks=[].concat(key);bosses.push({id,name,title,area:kebab(area),split,endsSplit:!!x.end,...(x.opt?{optional:true}:{}),...(x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:ks.length===1?[{team:team(ks[0])}]:ks.map((k,i)=>({when:'You chose '+['Chikorita','Cyndaquil','Totodile'][i],team:team(k)})),confidence:'verified'})}
const LD=(id,area,k,sp,x={})=>B(id,NAME(id),x.t??'Leader',area,id,k,{end:1,sp})
B('rival-1','Silver','Rival','Cherrygrove City','falkner',[2,3,265]);B('li','Li','Elder','Sprout Tower','falkner',290,{opt:1});LD('falkner','Violet City',20,'Flying')
B('proton-1','Proton','Team Rocket','Slowpoke Well','bugsy',486);LD('bugsy','Azalea Town',21,'Bug')
B('rival-2','Silver','Rival','Azalea Town','whitney',[266,269,1]);LD('whitney','Goldenrod City',30,'Normal')
B('rival-3','Silver','Rival','Burned Tower','morty',[267,270,263]);LD('morty','Ecruteak City',31,'Ghost')
B('eusine','Eusine','Mystery Man','Cianwood City','chuck',498,{opt:1});B('kiyo','Kiyo','Karate King','Mt. Mortar','chuck',158,{opt:1})
B('petrel-1','Petrel','Team Rocket','Team Rocket HQ','chuck',488,{opt:1});B('ariana-1','Ariana','Team Rocket','Team Rocket HQ','chuck',479,{opt:1,dbl:1});LD('chuck','Cianwood City',34,'Fighting')
LD('jasmine','Olivine City',33,'Steel');LD('pryce','Mahogany Town',32,'Ice')
B('petrel-2','Petrel','Team Rocket','Goldenrod Radio Tower','clair',487);B('rival-4','Silver','Rival','Goldenrod City','clair',[289,271,288]);B('proton-2','Proton','Team Rocket','Goldenrod Radio Tower','clair',706);B('ariana-2','Ariana','Team Rocket','Goldenrod Radio Tower','clair',478);B('archer','Archer','Team Rocket','Goldenrod Radio Tower','clair',485);LD('clair','Blackthorn City',35,'Dragon')
;[['Zuki',162],['Naoko',160],['Miki',164],['Sayo',161],['Kuni',163]].forEach(([k,i])=>B('kimono-'+k.toLowerCase(),TR[i].name.replace('{TRNAME}',''),'Kimono Girl','Ecruteak City','league',i))
B('rival-5','Silver','Rival','Victory Road','league',[268,272,264])
for(const[k,i,t]of[['Will',245,'Psychic'],['Koga',247,'Poison'],['Bruno',418,'Fighting'],['Karen',246,'Dark']])B(k.toLowerCase(),k,'Elite Four','Pokémon League','league',i,{sp:t})
B('champion','Lance','Champion','Pokémon League','league',244,{end:1,sp:'Dragon'})
B('rival-6','Silver','Rival','Mt. Moon','surge',[286,287,285],{opt:1})
LD('surge','Vermilion City',255,'Electric');LD('sabrina','Saffron City',258,'Psychic');LD('erika','Celadon City',256,'Grass');LD('janine','Fuchsia City',257,'Poison');LD('misty','Cerulean City',254,'Water');LD('brock','Pewter City',253,'Rock');LD('blaine','Seafoam Islands',259,'Fire');LD('blue','Viridian City',261)
LD('red','Mt. Silver Cave',260,undefined,{t:'Pokémon Trainer'})
B('rival-7','Silver','Rival','Pokémon League','postgame',[490,491,489],{opt:1})
for(const[k,i,t]of[['Will',702,'Psychic'],['Koga',703,'Poison'],['Bruno',704,'Fighting'],['Karen',705,'Dark'],['Lance',701,'Dragon']])B(k.toLowerCase()+'-rematch',k,(k==='Lance'?'Champion':'Elite Four')+' (rematch)','Pokémon League','postgame',i,{opt:1,sp:t})
for(let i=712;i<728;i++){const k=TR[i].name.replace('{TRNAME}','').replace(/^(Lt\. ?)?Surge$/,'Lt. Surge');B(kebab(k)+'-rematch',k,'Leader (rematch)','Saffron City','postgame',i,{opt:1})}
const DUR={falkner:[],bugsy:['old-rod','hm-cut'],whitney:['bicycle','headbutt','coin-case'],morty:['squirtbottle','hm-rock-smash','hm-surf','hm-strength','good-rod','radio-card'],chuck:['hm-whirlpool','secret-potion'],jasmine:['hm-fly'],clair:['hm-waterfall'],league:[HG?'clear-bell':'tidal-bell'],surge:['national-dex','super-rod','expn-card'],red:['hm-rock-climb']}
const BADGE={surge:9,sabrina:10,erika:11,janine:12,misty:13,brock:14,blaine:15,blue:16}
const splits=ST.map((s,i)=>{const b=bosses.find(b=>b.split===s&&b.endsSplit);return{id:s,name:NAME(s),boss:b?.id??null,levelCap:b?Math.max(...b.variants[0].team.map(m=>m.level)):null,grantsOnClear:i<8?['badge-'+(i+1)]:BADGE[s]?['badge-'+BADGE[s]]:s==='league'?['game-clear']:[],grantsDuring:DUR[s]??[]}})
for(const a of areas.values())a.pools=a.pools.filter(p=>p.mons.length).sort((a,b)=>n(a.from)-n(b.from))
// ---- anything the game does differently from the generation's defaults
const changes={species:{},moves:{},abilities:{}},BS={hp:'hp',atk:'atk',def:'def',spatk:'spa',spdef:'spd',speed:'spe'}
for(const[k,p]of Object.entries(PER)){const s=SPNO[k]&&SPNO[k]<494&&k!=='EGG'?DP.species.get(S(k)):null;if(!s?.exists)continue;const ty=[...new Set(p.types.map(t=>cap(t.replace('TYPE_','').toLowerCase()).replace('Mystery','???')))]
  if(ty.join()!==s.types.join())console.log('types',k,ty,s.types);for(const q in BS)if(p[q]!==s.baseStats[BS[q]])console.log('stat',k,q,p[q],s.baseStats[BS[q]])
  const a=p.abilities.filter(x=>x!=='ABILITY_NONE').map(x=>norm(x.replace('ABILITY_',''))),b=['0','1'].map(i=>s.abilities[i]).filter(Boolean).map(norm);if([...new Set(a)].sort().join()!==b.sort().join())console.log('abilities',k,a,b)}
write({format:1,id:GAME,title:HG?'HeartGold':'SoulSilver',region:'Johto',platform:'nds',baseGen:4,gameVersion:'English release',mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()].filter(a=>a.pools.length||items.some(i=>i.area===a.id)||bosses.some(b=>b.area===a.id)),items,bosses,changes,sources:[{label:'pret/pokeheartgold',url:'https://github.com/pret/pokeheartgold',note:'Decompiled game: wild tables, headbutt trees, Safari Zone, items, scripts, trainers, maps.'}]})
console.log('not placed',missed.join(' '));console.log('swarms',new Set(swarmed).size,'of',Object.keys(SWARM).filter(k=>!swarmed.includes(k)).join(' '));console.log('unknown',unk.join(' | '))
