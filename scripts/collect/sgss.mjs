import fs from 'node:fs'
import {SRC,readBackup,diffMoves,diffSpecies,sp,mv,ab,kebab,norm,write,problems,Dex} from './lib.mjs'
import {parseTrainers,fill} from './rosters.mjs'
const D=SRC+'zh_sgss-wiki/data/documentation/',doc=n=>fs.readFileSync(D+n+'.txt','utf8').replace(/\r/g,'').replace(/’/g,"'").replace(/–/g,'-')
const rom=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/sgss.js')
// Badge per field move checked in pret/pokeheartgold src/field_move.c
const splits=[['falkner','Falkner',15,['badge-1'],['old-rod']],['bugsy','Bugsy',21,['badge-2'],[]],['whitney','Whitney',22,['badge-3'],['hm-cut','radio-card']],['morty','Morty',29,['badge-4'],['hm-rock-smash','hm-surf']],['chuck','Chuck',35,['badge-5'],['good-rod','hm-strength']],['jasmine','Jasmine',40,['badge-6'],[]],['pryce','Pryce',44,['badge-7'],[]],['clair','Clair',50,['badge-8'],['hm-whirlpool','super-rod','hm-waterfall','radio-tower']],['league','Pokémon League',60,['champion'],[]],
['brock','Brock',61,['badge-9'],[]],['misty','Misty',62,['badge-10'],[]],['surge','Lt. Surge',63,['badge-11'],['power-plant']],['janine','Janine',64,['badge-12'],[]],['erika','Erika',65,['badge-13'],[]],['sabrina','Sabrina',66,['badge-14'],[]],['blaine','Blaine',68,['badge-15'],[]],['blue','Blue',70,['badge-16'],[]],['red','Red',94,[],['hm-rock-climb']]].map(([id,name,levelCap,grantsOnClear,grantsDuring])=>({id,name,boss:id==='league'?'lance':id,levelCap,grantsOnClear,grantsDuring}))
splits.push({id:'postgame',name:'After Red',boss:null,levelCap:null,grantsOnClear:[],grantsDuring:[]})
const order=splits.map(s=>s.id),ix=s=>order.indexOf(s),later=(...a)=>a.reduce((x,y)=>ix(y)>ix(x)?y:x)
const SURF=['hm-surf','badge-4'],WH=['hm-whirlpool','badge-7'],WF=['hm-waterfall','badge-8'],RC=['hm-rock-climb','badge-16']
const AT={falkner:['New Bark Town','Route 29','Route 46','Cherrygrove City','Route 30','Route 31','Dark Cave [ Violet Side ]','Violet City','Sprout Tower [ 2F ]','Sprout Tower [ 3F ]'],
bugsy:['Route 32','Ruins of Alph','Union Cave [ 1F ]','Union Cave [ B1F ]','Route 33','Slowpoke Well [ 1F ]'],
whitney:['Ilex Forest','Route 34','Route 35','National Park','Route 36'],
morty:['Route 37','Ecruteak City','Burned Tower [ 1F ]','Burned Tower [ B1F ]'],
chuck:['Union Cave [ B2F ]','Slowpoke Well [ B1F ]','Route 38','Route 39','Olivine City','Route 40','Route 41','Cianwood City'],
jasmine:['Cliff Cave','Route 48'],
pryce:['Route 42','Mt. Mortar [ 1F ]','Mt. Mortar [ 1F-2 ]','Mt. Mortar [ B1F ]','Route 43','Lake of Rage'],
clair:['Whirl Islands [ 1F ]','Whirl Islands [ B1F ]','Whirl Islands [ B2F ]','Route 44','Ice Path [ 1F ]','Ice Path [ B1F ]','Ice Path [ B2F ]','Ice Path [ B3F ]','Blackthorn City','Route 45','Dark Cave [ Blackthorn Side ]'],
league:['Route 47','Mt. Mortar [ 1F-3 ]',"Dragon's Den",'Tohjo Falls','Route 27','Route 26','Victory Road [ 1F ]','Victory Road [ 2F ]','Victory Road [ 3F ]'],
brock:['Vermilion City',"Diglett's Cave",'Route 6','Route 2 [ North ]','Route 3'],misty:['Route 4','Mt. Moon [ 1F ]','Mt. Moon [ 2F ]','Mt. Moon [ Outside ]','Cerulean City','Route 5','Route 24','Route 25','Route 9'],
janine:['Route 10','Rock Tunnel [ 1F ]','Rock Tunnel [ B1F ]','Route 8','Route 11','Route 12','Route 13','Route 14','Route 15'],erika:['Fuchsia City','Route 18','Route 17','Route 16','Route 7'],sabrina:['Celadon City'],
blaine:['Route 20','Route 19','Seafoam Islands [ 1F ]','Seafoam Islands [ B1F ]','Seafoam Islands [ B2F ]','Seafoam Islands [ B3F ]','Seafoam Islands [ B4F ]'],
blue:['Route 21','Route 22','Route 1','Pallet Town','Cinnabar Island','Viridian City','Route 2 [ South ]'],
red:['Viridian Forest','Cerulean Cave [ 1F ]','Cerulean Cave [ 2F ]','Cerulean Cave [ B2F ]','Route 28']}
const SPLIT={};for(const s in AT)for(const a of AT[s])SPLIT[a]=s
const REQ={};const req=(re,r)=>{for(const a in SPLIT)if(re.test(a))REQ[a]=[...(REQ[a]??[]),...r]}
req(/^(Union Cave \[ B2F|Slowpoke Well \[ B1F|Route 40|Route 41|Cianwood|Cliff Cave|Route 47|Route 48|Route 42|Mt. Mortar|Route 43|Lake of Rage|Dragon|Tohjo|Route 2[0167]$|Route 19|Victory Road|Seafoam|Cinnabar)/,SURF);req(/^Whirl Islands/,[...SURF,...WH]);req(/^(Route 47|Mt. Mortar \[ 1F-3|Tohjo|Route 2[67]$|Victory Road)/,WF);req(/^Dragon/,WH)
const SOFT={'Mt. Mortar [ 1F-2 ]':'Upper part of the cave; exact access is not documented.',}
const main=a=>a.split(' [')[0].replace(/^Bell Tower.*/,'Bell Tower'),sub=a=>a.match(/\[ (.*) \]/)?.[1]
const areas=new Map(),A=n=>{const id=kebab(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const L=doc('Pokemon Locations').split('Encounters\n---')[1].split('\n')
const isLv=l=>/^(Sacred Gold |Storm Silver )?Wild Levels:/.test(l)
const heads=[];L.forEach((l,i)=>{if(isLv(l)&&!isLv(L[i-1]))heads.push(i)})
const M={Surf:['surf',SURF,'chuck'],'Old Rod':['old-rod',['old-rod'],'falkner'],'Good Rod':['good-rod',['good-rod'],'chuck'],'Super Rod':['super-rod',['super-rod'],'clair'],'Rock Smash':['rock-smash',['hm-rock-smash','badge-1'],'morty'],Swarm:['other',[],'falkner'],'Meridian Sound':['other',['radio-card'],'whitney'],'Pastoral Sound':['other',['radio-card'],'whitney']}
heads.forEach((h,n)=>{let name=L[h-1].trim(),from=SPLIT[name];const end=(heads[n+1]??L.length+1)-1
  let extra=''
  if(/^Bell Tower/.test(name)){from='league';extra='Level range is for Sacred Gold; Storm Silver is about 5 higher';}
  if(/^Whirl Islands/.test(name)&&!from){from='league';extra='Lower floors'}
  if(/^Mt. Silver/.test(name))from='red'
  if(!from){problems.push('area? '+name);return}
  const un=SOFT[name];if(/^Bell Tower|Lower/.test(name)||extra==='Lower floors')extra+=(extra?'. ':'')+'Opens with the Ho-Oh and Lugia events after Clair';if(name==='Dark Cave [ Blackthorn Side ]')extra='Reached from Route 45. The far part needs Surf'
  const lv=L[h].match(/(\d+) *- *(\d+)/),pools=[],day=new Map();let key=null,buf='';const flush=()=>{if(!key||!buf.trim())return;const k=key,vs=[],b=buf.replace(/\s+/g,' ').replace(/\*/g,'').replace('(SG) / Gengar','(SG), Gengar (SS)').replace(/([A-Z][A-Za-z.' ]+?) [\[(](SG|SS|SG\/SS|Fish|Surf)[\])]/g,(_,m,v)=>{const w={SG:'Sacred Gold only',SS:'Storm Silver only',Fish:'by fishing',Surf:'by surfing'}[v];if(w)vs.push(m.trim()+' '+w);return m});
    const mons=[...b.matchAll(/([^,()]+?) \((\d+)%\)/g)].map(x=>[sp(x[1].trim()),+x[2]])
    const g=k.match(/^(?:(Grass|Cave|Building|Day)(?:, )?)(.*)$/)
    if(g){const T=/Day/.test(k)?(/Morning/.test(k)||k==='Day*'||name==='Route 47'?['morning','day']:['day']):/Morning/.test(k)?['morning']:/Night/.test(k)?['night']:['morning','day','night'];for(const[s,r]of mons){const q=s+'|'+r;day.has(q)||day.set(q,{species:s,rate:r,time:[]});day.get(q).time.push(...T)}}
    else{const e=M[k];if(!e){problems.push('method? '+k+' @ '+name);return}
      const list=mons.length?mons:b.split(',').map(x=>x.trim()).filter(Boolean).map(x=>[sp(x),null])
      pools.push({method:e[0],from:later(from,e[2]),requires:[...new Set([...(REQ[name]??[]),...e[1]])],mons:list.map(([species,rate])=>({species,rate,min:null,max:null})),n:e[0]==='other'?k+(k==='Swarm'?'':/Meridian/.test(k)?' (radio, Wednesdays)':' (radio, Thursdays)')+(vs.length?'. '+vs.join(', '):''):null,un2:/Sound/.test(k)})}}
  for(let i=h+1;i<end;i++){const l=L[i].trim();const m=l.match(/^((?:Grass|Cave|Building|Day|Surf|Old Rod|Good Rod|Super Rod|Rock Smash|Swarm|Meridian Sound|Pastoral Sound)[^():]*):\s*$/);if(m){if(buf.trim()||!/^Day/.test(m[1]))flush();if(!buf.trim()&&key&&/Morning/.test(key)&&/^Day/.test(m[1]))key='Grass, Morning / Day';else key=m[1].replace('*','');buf=''}else if(isLv(l)||/^\*|^\(See|unchanged/.test(l))continue;else buf+=' '+l}
  flush()
  if(day.size)pools.unshift({method:'walk',from,requires:REQ[name]??[],mons:[...day.values()].map(({species,rate,time})=>({species,rate,min:lv?+lv[1]:null,max:lv?+lv[2]:null,...(time.length<3?{time}:{})}))})
  for(const p of pools){const note=[sub(name),p.n,extra,un].filter(Boolean).join('. ');p.confidence=un?'unverified':'verified';delete p.n;delete p.un2;if(note)p.note=note;A(main(name)).pools.push(p)}})
// gifts and events (Special Events.txt, Item Locations.txt)
const S=(area,method,from,mons,o={})=>A(area).pools.push({method,from,requires:o.req??[],separateCatch:true,mons:mons.map(m=>({species:sp(m),rate:null,min:o.lv??null,max:o.lv??null})),confidence:o.un?'unverified':'verified',...(o.note?{note:o.note}:{})})
S('Starter','starter','falkner',['Chikorita','Cyndaquil','Totodile'],{lv:5});S('Route 30','gift','falkner',['Eevee'],{lv:5,note:"From Cynthia outside Mr. Pokémon's house"})
S('Violet City','gift','falkner',['Bulbasaur','Charmander','Squirtle'],{note:'Pokémon Center quiz, choose one'});S('Violet City','egg','bugsy',['Togepi'],{req:['badge-1'],note:'Unchanged from HeartGold and SoulSilver'})
S('Azalea Town','gift','bugsy',['Treecko','Torchic','Mudkip'],{note:'Pokémon Center quiz, choose one'});S('Azalea Town','static','whitney',['Spiritomb'],{lv:20,note:'Throw the Odd Keystone into Slowpoke Well. Cynthia gives it on the way to Goldenrod City'})
S('Goldenrod City','gift','whitney',['Turtwig','Chimchar','Piplup'],{note:'Pokémon Center quiz, choose one'});S('Goldenrod City','fossil','whitney',['Omanyte','Kabuto','Lileep','Anorith','Cranidos','Shieldon'],{note:'One of each is free at the Archaeological Center and can be revived in the city'})
S('Route 35','gift','whitney',['Spearow'],{note:'Unchanged from HeartGold and SoulSilver'});S('New Bark Town','static','morty',['Rotom'],{lv:20,req:['badge-3'],note:'TV in your house'});S('Route 36','static','morty',['Sudowoodo'],{lv:25,req:['badge-3'],note:'Needs the SquirtBottle'})
S('Ecruteak City','gift','morty',['Castform'],{lv:25,note:'From Bill in the Pokémon Center'});S('Roaming Johto','static','morty',['Raikou','Entei'],{lv:40,note:'After Burned Tower'});S('Union Cave','static','chuck',['Lapras'],{lv:25,req:SURF,note:'Fridays, B2F'})
S('Cianwood City','gift','chuck',['Shuckle'],{req:SURF});S('Cianwood City','gift','chuck',['Pikachu'],{req:SURF,note:'From Caitlin on the beach. Needs a Pokémon at maximum happiness'})
S('Lake of Rage','static','pryce',['Gyarados'],{lv:40,req:SURF,note:'Shiny'});S('Mahogany Town','egg','pryce',['Riolu'],{note:'From Riley'})
S('Mt. Mortar','gift','league',['Tyrogue'],{req:[...SURF,...WF],note:'From the Karate King, behind the waterfall'});S("Dragon's Den",'gift','league',['Dragonair'],{lv:45,req:['badge-8'],note:'From the Elder on a return visit'})
S('Bell Tower','static','league',['Ho-Oh'],{lv:50,note:'Sacred Gold, after the Kimono Girls'});S('Whirl Islands','static','league',['Lugia'],{lv:50,note:'Storm Silver, after the Kimono Girls'})
for(const[a,ms,l]of[['Route 10',['Zapdos'],60],['Cinnabar Island',['Heatran','Moltres'],70],['Cerulean Cave',['Mewtwo'],75],['Viridian Forest',['Mew'],45],['Ilex Forest',['Celebi'],45],['Tohjo Falls',['Dragonite','Tyranitar','Salamence','Metagross','Garchomp'],60],['Route 3',['Deoxys'],60],['Mt. Moon',['Cresselia'],50],['New Bark Town',['Darkrai'],50],['National Park',['Shaymin'],45],['Route 40',['Manaphy'],null],['Mt. Mortar',['Jirachi'],45]])S(a,a==='Route 40'?'egg':'static','red',ms,{lv:l,req:['badge-16']})
S('Mt. Mortar','static','brock',['Regirock'],{lv:40,req:['champion']});S('Ice Path','static','brock',['Regice'],{lv:40,req:['champion']});S('Dark Cave','static','brock',['Registeel'],{lv:40,req:['champion']})
S('Embedded Tower','static','postgame',['Groudon','Kyogre','Rayquaza']);S('Route 11','static','janine',['Snorlax'],{lv:60,note:"By Diglett's Cave. Needs the Kanto radio card"});S('Sinjoh Ruins','static','surge',['Uxie','Mesprit','Azelf'],{lv:50,req:['power-plant'],note:'After the Power Plant event, by showing Cynthia the Red Chain'})
// TMs: first place each can be had. "Item Locations.txt" for changes, HGSS list by altissimo1 for the rest
const items=[],T=(n,m,area,from,how,r=[],un=0)=>items.push({item:n,kind:n[0]==='h'?'hm':'tm',move:mv(m),area:kebab(area),from,requires:r,how,confidence:un?'unverified':'verified'})
const TM=`tm01|Focus Punch|Cianwood City|jasmine|Reward for defeating Chuck|badge-5
tm02|Dragon Claw|Goldenrod City|whitney|Department Store lottery
tm03|Water Pulse|Route 32|bugsy|Fisherman in the Pokémon Center
tm04|Calm Mind|Goldenrod City|whitney|Man in the Pokémon Center
tm05|Roar|Route 32|whitney|Man on the northwestern plateau, past a Cut tree|hm-cut,badge-2
tm06|Toxic|Cliff Cave|jasmine|After defeating Petrel
tm07|Hail|Mahogany Town|pryce|Shop
tm08|Bulk Up|Goldenrod City|whitney|Man in the Pokémon Center
tm09|Bullet Seed|Route 32|bugsy|Item on ground
tm10|Hidden Power|Ruins of Alph|bugsy|Reward for catching 7 kinds of Unown
tm11|Sunny Day|Mahogany Town|pryce|Shop
tm12|Taunt|Route 34|whitney|Lady in the southern gate
tm13|Ice Beam|Goldenrod City|whitney|Game Corner, 4,000 coins
tm14|Blizzard|Goldenrod City|whitney|Department Store 5F
tm15|Hyper Beam|Goldenrod City|whitney|Department Store 5F
tm16|Light Screen|Goldenrod City|whitney|Department Store 5F
tm17|Protect|Goldenrod City|whitney|Department Store 5F
tm18|Rain Dance|Mahogany Town|pryce|Shop
tm19|Giga Drain|Route 39|chuck|Item ball
tm20|Safeguard|Celadon City|sabrina|Department Store 3F
tm21|Frustration|Goldenrod City|whitney|Department Store 5F, Sundays, low friendship
tm22|Solar Beam|Goldenrod City|whitney|Department Store 5F
tm23|Iron Tail|Olivine City|pryce|Reward for defeating Jasmine|badge-6
tm24|Thunderbolt|Goldenrod City|whitney|Game Corner, 4,000 coins
tm25|Thunder|Goldenrod City|whitney|Department Store 5F
tm26|Earthquake|Victory Road|league|2F, item ball|hm-surf badge-4 hm-waterfall badge-8
tm27|Return|Goldenrod City|whitney|Department Store 5F, Sundays, high friendship
tm28|Dig|National Park|whitney|Item ball
tm29|Psychic|Ruins of Alph|bugsy|Bottom right of the ruins||u
tm30|Shadow Ball|Ecruteak City|chuck|Reward for defeating Morty|badge-4
tm31|Brick Break|Route 36|whitney|Man on the route
tm32|Double Team|Celadon City|sabrina|Game Corner
tm33|Reflect|Goldenrod City|whitney|Department Store 5F
tm34|Shock Wave|Azalea Town|bugsy|Man in the Pokémon Center
tm35|Flamethrower|Goldenrod City|whitney|Game Corner, 4,000 coins
tm36|Sludge Bomb|Route 43|pryce|Guard in the gate after Team Rocket HQ|hm-surf badge-4
tm37|Sandstorm|Mahogany Town|pryce|Shop
tm38|Fire Blast|Goldenrod City|whitney|Department Store 5F
tm39|Rock Tomb|Union Cave|bugsy|B1F, item ball
tm40|Aerial Ace|Route 34|whitney|On the route
tm42|Facade|Goldenrod City|whitney|Department Store lottery
tm43|Secret Power|Lake of Rage|pryce|Not on Wednesdays|hm-surf badge-4
tm44|Rest|Route 31|whitney|Deliver Kenya the Spearow from Route 35
tm45|Attract|Goldenrod City|morty|Reward for defeating Whitney|badge-3
tm46|Thief|Azalea Town|bugsy|Man in the town
tm47|Steel Wing|Olivine Lighthouse|chuck|Item ball
tm48|Skill Swap|Mahogany Town|pryce|Shop
tm49|Snatch|Team Rocket HQ|pryce|B3F
tm50|Overheat|Burned Tower|morty|Basement
tm51|Roost|Violet City|bugsy|Reward for defeating Falkner|badge-1
tm52|Focus Blast|Goldenrod City|whitney|Department Store 5F
tm53|Energy Ball|Route 39|chuck|Gift from a girl who wants to see a Bellossom
tm54|False Swipe|Goldenrod City|whitney|Department Store 5F
tm55|Brine|Goldenrod City|whitney|Department Store
tm61|Will-O-Wisp|Ecruteak City|morty|Fantina in the Poké Mart
tm62|Silver Wind|Route 38|chuck|On the route. The item list says Route 39; the author's bug list corrects it to Route 38
tm63|Embargo|Route 40|chuck|On the route||u
tm65|Shadow Claw|Ecruteak City|morty|In the city
tm73|Thunder Wave|Olivine Lighthouse|chuck|Gift from Volkner
tm76|Stealth Rock|Mt. Mortar|pryce|Middle entrance, item ball|hm-surf badge-4
tm80|Rock Slide|Ruins of Alph|chuck|Behind the LIGHT door in the south chamber. Cross the pond with Surf, then use Flash|hm-surf,badge-4
tm81|X-Scissor|Ilex Forest|whitney|Gift from a Bug Catcher
tm84|Poison Jab|Route 47|jasmine|After defeating Ariana|hm-surf badge-4
tm86|Grass Knot|Ilex Forest|whitney|Gift from Gardenia
tm41|Torment|Route 8|janine|On the route
tm56|Fling|Rock Tunnel|janine|1F
tm57|Charge Beam|Goldenrod City|whitney|Department Store lottery. Also from the Power Plant manager. No longer in Olivine City
tm58|Endure|Celadon City|sabrina|Game Corner
tm59|Dragon Pulse|Blackthorn City|league|From Clair, in the Gym or the Dragon's Den|badge-8
tm60|Drain Punch|Goldenrod City|whitney|Department Store lottery. Also on Route 39
tm64|Explosion|Route 5|misty|Underground Path, man who wants a RageCandyBar
tm66|Payback|Route 35|whitney|On the route
tm67|Recycle|Celadon City|sabrina|In the city
tm68|Giga Impact|Celadon City|sabrina|Game Corner
tm69|Rock Polish|Route 10|janine|On the route. Needs Strength|hm-strength badge-3
tm70|Flash|Route 10|janine|Gift in the Pokémon Center. The Sprout Tower one is not mentioned
tm71|Stone Edge|Indigo Plateau|league|Man in the building
tm72|Avalanche|Ice Path|clair|B2F
tm74|Gyro Ball|Celadon City|sabrina|Game Corner
tm75|Swords Dance|Goldenrod City|whitney|Game Corner
tm77|Psych Up|Viridian Forest|red|On the ground
tm79|Dark Pulse|Victory Road|league|3F, needs Rock Smash|hm-surf badge-4 hm-waterfall badge-8 hm-rock-smash badge-1
tm78|Captivate|Celadon City|sabrina|Department Store 3F
tm82|Sleep Talk|Goldenrod Tunnel|clair|Warehouse, during the Radio Tower takeover
tm83|Natural Gift|Route 39|chuck|From the farmer's wife after healing Moomoo
tm85|Dream Eater|Viridian City|blue|Man west of the southwestern pond
tm87|Swagger|Olivine Lighthouse|chuck|4F
tm88|Pluck|Route 40|chuck|On the route|hm-surf badge-4
tm89|U-turn|Azalea Town|whitney|Reward for defeating Bugsy|badge-2
tm90|Substitute|Goldenrod City|whitney|Game Corner
tm91|Flash Cannon|Goldenrod City|whitney|Department Store lottery. Also on Route 9
tm92|Trick Room|Ecruteak City|morty|Clown in the city`.split('\n')
for(const l of TM){const[n,m,a,f,h,r,u]=l.split('|');T(n,m,a,f,h,r?r.split(/[ ,]/):[],u)}
const have=new Set(items.map(i=>i.item)),alt=fs.readFileSync(SRC+'alt/Main-Series/HGSS/moves.html','utf8').replace(/<[^>]+>/g,'|').replace(/(\|\s*)+/g,'|')
export const gaps=[];for(const m of doc('Item Locations').matchAll(/^(TM\d\d) (.+?): (.+)$/gm))if(!have.has(m[1].toLowerCase()))gaps.push(m[1]+' '+m[2]+' :: '+m[3]+' ## '+(alt.match(new RegExp('\\|'+m[1]+' [^|]*\\|(.*?)\\|TM\\d\\d '))?.[1]??''))
for(const[n,m,a,f,h,r]of[['hm01','Cut','Ilex Forest','whitney','Returning the Farfetch\'d'],['hm03','Surf','Ecruteak City','morty','Kimono Girls at the Dance Theater'],['hm04','Strength','Olivine City','chuck','Sailor in the city'],['hm06','Rock Smash','Route 36','morty','After clearing Sudowoodo'],['hm05','Whirlpool','Team Rocket HQ','pryce','From Lance'],['hm07','Waterfall','Ice Path','clair','Item on ground'],['hm02','Fly','Cianwood City','jasmine','After defeating Chuck']])T(n,m,a,f,h)
const I=(item,area,from,how,kind='item',r=[],un=0)=>items.push({item,kind,area:kebab(area),from,requires:r,how,confidence:un?'unverified':'verified'})
I('old-rod','Cherrygrove City','falkner','Guide Gent','key');I('good-rod','Olivine City','chuck','Fisherman in the diner','key');I('super-rod','Blackthorn City','clair','Fisherman','key');I('bicycle','New Bark Town','falkner','From your mother','key');I('exp-share','Violet City','falkner','Scientist in the Pokémon Center')
for(const s of ['Aubade Orb','Chilled Ore','Serenade Orb','Woodland Ore','Fire Stone','Thunder Stone','Water Stone'])I(kebab(s),'Sprout Tower','falkner','From the head sage')
for(const[i,a,f,h,r,u]of[['fire-stone','Goldenrod City','whitney','Department Store'],['water-stone','Goldenrod City','whitney','Department Store'],['thunder-stone','Goldenrod City','whitney','Department Store'],['leaf-stone','Goldenrod City','whitney','Department Store'],['oval-stone','Route 34','whitney','Item ball'],['dawn-stone','Route 35','whitney','Item ball'],['woodland-ore','Ilex Forest','whitney','Item ball'],['aubade-orb','Route 42','pryce','Item ball',SURF],['voltaic-ore','Route 42','pryce','By the apricorn trees',SURF],['dusk-stone','Mt. Mortar','pryce','Second room',SURF],['metal-coat','Olivine City','chuck','Man in a house'],['moon-stone','Olivine City','chuck','Man, once a day at night'],['sun-stone','Olivine City','chuck','Man, once a day in daylight'],['razor-claw','Cianwood City','chuck','Man in a house',SURF],['razor-fang','Cianwood City','chuck','Man in a house',SURF],['shiny-stone','Battle Frontier','pryce','Entrance, open after the Mineral Badge',['badge-6']],['kings-rock','Mahogany Town','pryce','Man in the Pokémon Center'],['dubious-disc','Team Rocket HQ','pryce','Item ball'],['electirizer','Route 44','clair','Item ball'],['magmarizer','Ice Path','clair','Top floor'],['chilled-ore','Ice Path','clair','Item ball'],['dragon-scale','Blackthorn City','clair','Gift in the Pokémon Center'],['reaper-cloth','Dark Cave','clair','Blackthorn side',[],1],['protector','Victory Road','league','First room',[...SURF,...WF]],['deep-sea-scale','Route 47','jasmine','Hidden on the beach',SURF,1],['deep-sea-tooth','Route 47','jasmine','Hidden on the beach',SURF,1]])I(i,a,f,h,'item',r??[],u)
I('covenant-orb','Any trade','falkner','Given after finishing any in-game trade. Trade places are not in the documents','item',[],1)
// bosses
const G={Falkner:'Flying',Bugsy:'Bug',Whitney:'Normal',Morty:'Ghost',Chuck:'Fighting',Jasmine:'Steel',Pryce:'Ice',Clair:'Dragon',Brock:'Rock',Misty:'Water','Lt. Surge':'Electric',Erika:'Grass',Janine:'Poison',Sabrina:'Psychic',Blaine:'Fire',Will:'Psychic',Koga:'Poison',Bruno:'Fighting',Karen:'Dark'}
const AB={'Cherrygrove City':'falkner','Sprout Tower':'falkner','Slowpoke Well':'bugsy','Azalea Town':'whitney','Goldenrod Tunnel':'whitney','Burned Tower':'morty','Cianwood City':'chuck','Route 47':'jasmine','Cliff Cave':'jasmine','Fuchsia City ~ Safari Zone Gate':'jasmine','Team Rocket HQ':'pryce','Radio Tower':'clair','Goldenrod City':'clair','Victory Road':'league','Round 1':'league','Mt. Moon':'misty','Mt. Silver':'red'}
const bosses=[],ids=new Set();const text=doc('Trainer Pokemon').replace(/^(.+?\(Lv\. \d+\) @ .+?)\s+\/\s+(.+?)\s+\/\s+(.+)$/gm,'$1 / ? / $2 / $3')
const romMon=(t,who)=>{for(const[n,sets]of Object.entries(rom.formatted_sets)){if(norm(n)!==norm(t.species))continue;const c=Object.entries(sets).filter(([k,x])=>x.level===t.level&&k.includes(who));if(new Set(c.map(([,x])=>JSON.stringify([x.moves,x.ability,x.item,x.nature]))).size!==1)return null;return c[0][1]}return null}
for(const a of parseTrainers(text)){const gym=/Gym$/.test(a.name);if(!gym&&!AB[a.name])continue
  const g=new Map();for(const s of a.short){const m=s.name.match(/^(Leader|Pokemon Trainer|PKMN Trainer|Executive|Elite Four|Champion|Rocket Boss|Mystery Man|Elder|Rival|Passerby Boy)\s?(.*)$/);if(m){g.has(s.name)||g.set(s.name,{t:m[1],n:m[2]||'Rival Silver',rows:[]});g.get(s.name).rows.push(s)}}
  for(const[k,{t,n,rows}]of g){let name=n.replace('Claire','Clair').replace(/^Boy$/,'Rival Silver');const lead=gym&&t==='Leader',champ=t==='Champion';const sid=champ?'lance':lead?({'Lt. Surge':'surge'}[name]??norm(name)):null
    let id=sid??kebab(name+' '+a.name.split(' ~ ')[0]);while(ids.has(id))id+='-2';ids.add(id);const split=champ?'league':lead?sid:AB[a.name];if(!order.includes(split)){problems.push('boss split? '+k+a.name);continue}
    const det=a.detail.length?a.detail:[];const variants=rows.map((r,i)=>({...(rows.length>1?{when:`Team ${i+1}, by your starter`}:{}),team:fill(r.team,det).map(m=>{const x=romMon(m,name.split(' ').at(-1));if(x&&!m.nature&&Dex.natures.get(x.nature).exists)m={...m,nature:x.nature};if(!m.moves.length&&x)m={...m,abilities:x.ability?[ab(x.ability)]:[],moves:x.moves.filter(q=>q&&!/^(none|-)$/i.test(q)).map(mv),...(x.item&&x.item!=='None'?{item:kebab(x.item)}:{})};return m})}))
    if(/Rival|Passerby/.test(t)&&['Azalea Town','Burned Tower','Cherrygrove City'].includes(a.name)){const K={'Azalea Town':['Rival Silver','Rival Silver5','Rival Silver8'],'Burned Tower':['Rival Silver2','Rival Silver6','Rival Silver9'],'Cherrygrove City':['Passerby Boy','Passerby Boy2','Passerby Boy3']}[a.name];K.forEach((w,i)=>{const T=[];for(const[p,sets]of Object.entries(rom.formatted_sets))for(const[k,x]of Object.entries(sets))if(k.replace(/^Lvl \d+ /,'').trim()===w)T.push({species:sp(p),level:x.level,abilities:x.ability&&x.ability!=='-'?[ab(x.ability)]:[],...(x.item&&!/^(None|-)$/.test(x.item)?{item:kebab(x.item)}:{}),...(Dex.natures.get(x.nature).exists?{nature:x.nature}:{}),moves:x.moves.filter(q=>q&&q!=='-').map(mv)});T.sort((x,y)=>x.level-y.level);if(T.length<1)problems.push('rom team '+w);else variants[i].team=T})}
    const miss=variants.flatMap(v=>v.team).filter(m=>!m.moves.length).length;if(miss)problems.push(`no moves for ${miss}: ${k} @ ${a.name}`)
    bosses.push({id,name,title:t.replace('Passerby Boy','Rival').replace('Pokemon Trainer','Trainer').replace('PKMN Trainer','Trainer'),area:kebab(a.name.split(' ~ ')[0]),split,endsSplit:!!(lead||champ||id==='red-mt-silver'),...(G[name]?{specialty:G[name]}:{}),variants,confidence:'verified'})}}
const red=bosses.find(b=>b.name==='Red');if(red)red.id='red'
const moves=diffMoves(rom.moves,4),species=diffSpecies(rom.poks,4)
delete moves.return;delete moves.frustration // variable power, placeholder in the dump
for(const b of bosses)if(/-fuchsia-city$/.test(b.id)){b.id=b.id.replace('fuchsia-city','safari-zone-gate');b.area='safari-zone-gate'}
if(moves.curse){delete moves.curse.type;if(!Object.keys(moves.curse).length)delete moves.curse} // dump labels the ??? type as Fairy; there is no Fairy type in this game
// Everything else that lies around or is handed out: Drayano's list says which items moved, the rest stays where HeartGold and SoulSilver have it.
{const HG=JSON.parse(fs.readFileSync('data/games/heartgold.json')),ORD=splits.map(s=>s.id),KAN=ORD.slice(ORD.indexOf('brock')),late=(a,b)=>ORD.indexOf(a)>=ORD.indexOf(b)?a:b
 const min=new Map();for(const a of areas.values())for(const p of a.pools){const k=min.get(a.id);if(!k||ORD.indexOf(p.from)<ORD.indexOf(k))min.set(a.id,p.from)}
 // Kanto towns without wild Pokemon, in the order of the author's encounter list
 const TOWN={'pewter-city':'brock','saffron-city':'sabrina','power-plant':'surge','ss-aqua':'brock','battle-frontier':'brock','indigo-plateau':'league','pokemon-league':'league','mt-silver-cave':'red'}
 const hgOrd=HG.splits.map(s=>s.id),SWAP=/^(route-(27|34|35|39|40|42|44|47)|ilex-forest|mt-mortar|team-rocket-hq|ice-path|victory-road|dark-cave|burned-tower|bellchime-trail|ruins-of-alph|olivine-lighthouse)$/
 const have=new Set(items.map(i=>i.item+'|'+i.area))
 for(const i of HG.items){if(/^(tm|hm)/.test(i.kind)||have.has(i.item+'|'+i.area)||items.some(x=>x.item===i.item&&x.kind==='key')||i.item==='up-grade')continue
  let from=i.from;const kanto=hgOrd.indexOf(from)>hgOrd.indexOf('league')
  if(kanto){const need=from;from=late(TOWN[i.area]??'brock',KAN.includes(min.get(i.area))?min.get(i.area):'brock')
   if(need==='red'||need==='postgame')from=need
   else if(need!=='surge'){const leader=hgOrd[hgOrd.indexOf(need)-1];from=late(from,ORD[ORD.indexOf(leader)+1])}}
  else if(min.has(i.area)&&ORD.indexOf(min.get(i.area))<ORD.indexOf('brock'))from=late(from,min.get(i.area))
  const swap=SWAP.test(i.area)&&/^On the ground/.test(i.how)
  areas.has(i.area)||areas.set(i.area,{id:i.area,name:HG.areas.find(a=>a.id===i.area)?.name??i.area,pools:[]})
  items.push({...i,from,confidence:swap?'unverified':i.confidence,how:swap?i.how+'. One item ball here holds something else in this hack, and the author does not say which':i.how})}}
// The table of item balls, read out of the author's own patch (Storm Silver 1.05): only 18 of its 255 entries differ from SoulSilver. TMs and renamed key items are in the author's list already.
{const at=(a,i,h='')=>items.findIndex(x=>x.area===a&&x.item===i&&x.how.startsWith('On the ground')&&x.how.includes(h))
 for(const[a,i,h,to]of[['ruins-of-alph','potion','.'],['ruins-of-alph','heal-powder','Southeast'],['ruins-of-alph','energy-root','Southeast'],['ruins-of-alph','revival-herb','Northwest','toxic-orb'],['ruins-of-alph','charcoal','Northwest','flame-orb'],['ilex-forest','x-attack',''],['ilex-forest','antidote',''],['route-42','super-potion',''],['route-42','dubious-disc',''],['team-rocket-hq','protein','B3F'],['dark-cave','potion','31','dread-plate'],['digletts-cave','pp-max','','earth-plate']]){const k=at(a,i,h);if(k<0){problems.push('ball '+a+' '+i);continue}
  if(to)items[k]={...items[k],item:to};else items.splice(k,1)}
 for(const i of items)if(/does not say which/.test(i.how)){i.how=i.how.split('. One item ball')[0];i.confidence='verified'}}
write({format:1,id:'sacred-gold-storm-silver',title:'Sacred Gold / Storm Silver',region:'Johto',platform:'nds',baseGen:4,gameVersion:'1.05 (Full)',mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species,moves,abilities:{}},
 sources:[{label:'Drayano: Sacred Gold and Storm Silver documents v1.05',url:'https://github.com/zhenga8533-archive/sgss-wiki/tree/main/data/documentation',note:'Encounters in order of accessibility, items, events. Trainer teams were logged by a player, not the author.'},{label:'hzla Dynamic Calc, data dumped from the ROM',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Types, stats, abilities, learnsets, moves. It shows Curse as Fairy, which is wrong: the game has no Fairy type.'},{label:'pret/pokeheartgold',url:'https://github.com/pret/pokeheartgold',note:'Which badge allows each field move, where the HMs are given, and that the Wednesday and Thursday radio sounds only need the National Dex.'},{label:'Sacred Gold and Storm Silver wiki',url:'https://github.com/zhenga8533-archive/sgss-wiki',note:'The National Dex comes with the Pokédex, so the radio sounds open with the Radio Card in Goldenrod City.'},{label:'altissimo1: HeartGold and SoulSilver TM locations',url:'https://altissimo1.github.io/Main-Series/HGSS/moves.html',note:'TMs the author marks as unchanged.'},{label:'HeartGold and SoulSilver item places',url:'https://github.com/pret/pokeheartgold',note:'All other items. The author lists only the ones that moved, so the rest are taken from the original games.'}]})
console.log(gaps.join('\n'))
