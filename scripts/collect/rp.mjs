import fs from 'node:fs'
import {SRC,readBackup,diffMoves,diffSpecies,sp,mv,ab,kebab,norm,write,problems} from './lib.mjs'
import {parseTrainers,fill} from './rosters.mjs'
const D=SRC+'zh_renegade-platinum-wiki/data/documentation/',doc=n=>fs.readFileSync(D+n+'.txt','utf8').replace(/\r/g,'')
const rom=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/rp.js')
// ---- splits. Badge/HM pairs checked in pret/pokeplatinum src/field_move_tasks.c: Surf=Fen(5) Rock Climb=Icicle(7) Waterfall=Beacon(8)
const splits=[
 ['roark','Roark',16,['badge-1'],['old-rod','poke-radar']],
 ['gardenia','Gardenia',26,['badge-2'],[]],
 ['fantina','Fantina',33,['badge-3'],[]],
 ['maylene','Maylene',39,['badge-4'],['good-rod']],
 ['wake','Crasher Wake',44,['badge-5','hm-waterfall'],[]],
 ['byron','Byron',53,['badge-6'],['hm-surf']],
 ['candice','Candice',56,['badge-7','hm-rock-climb'],['super-rod']],
 ['volkner','Volkner',62,['badge-8'],['distortion-world']],
 ['league','Pokémon League',78,['champion'],[]],
].map(([id,name,levelCap,grantsOnClear,grantsDuring])=>({id,name,boss:id==='league'?'cynthia':id,levelCap,grantsOnClear,grantsDuring}))
splits.push({id:'postgame',name:'Postgame',boss:null,levelCap:null,grantsOnClear:[],grantsDuring:[]})
const order=splits.map(s=>s.id),ix=s=>order.indexOf(s),later=(...a)=>a.reduce((x,y)=>ix(y)>ix(x)?y:x)
// ---- where each documented area first opens. Order follows the author's own document order, which matches wild and trainer levels.
const AT={roark:['Twinleaf Town','Route 201','Lake Verity','Route 202','Route 204 ~ South','Ravaged Path','Route 203','Oreburgh Gate ~ 1F','Oreburgh Gate ~ B1F','Route 207','Oreburgh Mine ~ 1F','Oreburgh Mine ~ B1F'],
 gardenia:['Route 204 ~ North','Valley Windworks','Floaroma Meadow','Route 205 ~ South','Eterna Forest','Eterna Forest ~ Outside','Old Chateau','Route 205 ~ North','Eterna City','Route 211 ~ West','Mt. Coronet ~ Route 211 Entrance','Route 211 ~ East','Mt. Coronet ~ Tunnel to Route 211 Entrance','Mt. Coronet ~ B1F','Mt. Coronet ~ Route 216 Entrance','Route 216','Route 206'],
 fantina:['Wayward Cave','Mt. Coronet ~ Route 207 Entrance','Route 208'],
 maylene:['Route 212 ~ North','Trophy Garden','Route 209','Lost Tower','Solaceon Ruins','Route 210 ~ South','Route 215'],
 wake:['Route 214','Maniac Tunnel','Valor Lakefront','Route 213','Pastoria City','Great Marsh ~ Area 1/2','Great Marsh ~ Area 3/4','Great Marsh ~ Area 5/6','Route 212 ~ South'],
 byron:['Route 210 ~ North','Celestic Town','Route 219','Route 220','Route 221','Fuego Ironworks','Route 218','Canalave City','Iron Island ~ Outside','Iron Island ~ 1F, B1F','Iron Island ~ B2F, B3F'],
 candice:['Route 217','Acuity Lakefront','Snowpoint Temple'],
 volkner:['Lake Acuity','Mt. Coronet ~ 2F','Mt. Coronet ~ 3F','Mt. Coronet ~ Snow Area','Mt. Coronet ~ 4F','Mt. Coronet ~ Summit','Mt. Coronet ~ 5F','Mt. Coronet ~ 6F','Mt. Coronet ~ 7F','Sendoff Spring','Lake Valor','Turnback Cave','Route 222','Sunyshore City'],
 league:['Route 223','Pokémon League','Victory Road ~ 1F','Victory Road ~ 2F','Victory Road ~ B1F','Victory Road ~ 1F Back 1','Victory Road ~ 1F Back 2','Victory Road ~ 1F Back 3','Route 224'],
 postgame:['Route 225','Route 226','Route 227','Route 228','Route 229','Resort Area','Route 230','Stark Mountain ~ Outside','Stark Mountain ~ Entrance','Stark Mountain ~ Interior']}
const SPLIT={};for(const s in AT)for(const a of AT[s])SPLIT[a]=s
const REQ={'Lake Acuity':['hm-surf','badge-5','hm-rock-climb','badge-7'],'Mt. Coronet ~ Snow Area':['hm-rock-climb','badge-7'],'Route 223':['hm-surf','badge-5','badge-8'],'Pokémon League':['hm-surf','badge-5','hm-waterfall','badge-8'],'Route 219':['hm-surf','badge-5'],'Route 220':['hm-surf','badge-5'],'Route 221':['hm-surf','badge-5'],'Route 218':['hm-surf','badge-5'],'Fuego Ironworks':['hm-surf','badge-5'],'Mt. Coronet ~ Summit':['hm-rock-climb','badge-7']}
for(const a of AT.league.filter(a=>/Victory|224/.test(a)))REQ[a]=['hm-surf','badge-5','hm-waterfall','badge-8']
const SOFT={'Snowpoint Temple':'Listed by the author between Acuity Lakefront and Lake Acuity, so placed before Candice. The temple has a story event with guards whose exact timing is not documented.','Lake Acuity':'The original tracker lists this before Candice, but the lake needs Rock Climb, which Candice gives.','Sendoff Spring':'Placed by document order and wild levels.','Turnback Cave':'Placed by document order and wild levels.'}
const main=a=>a.split(' ~ ')[0],sub=a=>a.split(' ~ ')[1]
const NAME={'Eterna Forest':'Eterna Forest'}
const areas=new Map(),A=n=>{const id=kebab(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const M={Surf:['surf',['hm-surf','badge-5'],'byron'],'Old Rod':['old-rod',['old-rod'],'roark'],'Good Rod':['good-rod',['good-rod'],'maylene'],'Super Rod':['super-rod',['super-rod'],'candice'],'Honey Tree':['honey',[],'gardenia'],'Poké Radar':['other',['poke-radar'],'roark'],'Pokemon Radar':['other',['poke-radar'],'roark']}
const W=doc('Wild Pokemon').split('Area Changes')[1].split('\n');const seen={}
for(let i=1;i<W.length;i++){ if(!/^(Wild )?Levels?:/.test(W[i]))continue
  const name=W[i-1].trim(),lv={};let from=SPLIT[name];if(!from){problems.push('area? '+name);continue}
  if(seen[name]){from='postgame'};seen[name]=1
  for(const m of W[i].replace(/^.*?: /,'').matchAll(/(\d+)(?: - (\d+))?(?: \(([^)]*)\))?/g))lv[m[3]??'Walking']=[+m[1],+(m[2]??m[1])]
  const day=new Map(),pools=[]
  for(let j=i+2;W[j]?.trim();j++){const m=W[j].match(/^(Morning|Day|Night|Pok[ée] Radar|Surf|Old Rod|Good Rod|Super Rod|Honey Tree|All)\s+(.+)$/);if(!m){problems.push('line? '+W[j]);continue}
    const mons=[...m[2].matchAll(/([^,(]+) \((\d+)%\)/g)].map(x=>[sp(x[1].trim()),+x[2]])
    if(/Morning|Day|Night/.test(m[1])){for(const[s,r]of mons){const k=s+'|'+r;day.has(k)||day.set(k,{species:s,rate:r,time:[]});day.get(k).time.push(m[1].toLowerCase())}}
    else{const[method,req,first]=M[m[1].replace('Poke','Poké')];const rod={'old-rod':10,'good-rod':25,'super-rod':50}[method],L=method==='surf'?lv.Surf:method==='honey'?lv['Honey Tree']:rod?(lv['All Rods']??[rod,rod]):lv.Walking
      pools.push({method,from:later(from,first),requires:[...new Set([...(REQ[name]??[]),...req])],mons:mons.map(([species,rate])=>({species,rate,min:L?.[0]??null,max:L?.[1]??null})),note:method==='other'?'Poké Radar':undefined})}}
  if(day.size)pools.unshift({method:'walk',from,requires:REQ[name]??[],mons:[...day.values()].map(({time,...o})=>({species:o.species,rate:o.rate,min:lv.Walking?.[0]??null,max:lv.Walking?.[1]??null,...(time.length<3?{time}:{})}))})
  for(const p of pools){const note=[sub(name)??(from==='postgame'&&name==='Turnback Cave'?'Postgame levels':null),p.note,SOFT[name]].filter(Boolean).join('. ');p.confidence=SOFT[name]?'unverified':'verified';delete p.note;if(note)p.note=note;A(main(name)).pools.push(p)}
}
// ---- gifts, statics (Special Events.txt, Trade Changes.txt)
const S=(area,method,from,mons,o={})=>A(area).pools.push({method,from,requires:o.req??[],separateCatch:true,mons:mons.map(m=>({species:sp(m),rate:null,min:o.lv??null,max:o.lv??null})),confidence:o.un?'unverified':'verified',...(o.note?{note:o.note}:{})})
S('Starter','starter','roark',['Turtwig','Chimchar','Piplup'],{lv:5})
S('Twinleaf Town','gift','roark',['Eevee'],{lv:5,note:'From your mother'})
S('Jubilife City','egg','roark',['Pichu','Cleffa','Igglybuff','Togepi','Tyrogue','Smoochum','Elekid','Magby','Azurill','Wynaut','Budew','Chingling','Bonsly','Mime Jr.','Happiny','Munchlax','Riolu','Mantyke'],{lv:1,note:"Trainers' School, one at random"})
S('Jubilife City','gift','roark',['Bulbasaur','Charmander','Squirtle'],{lv:5,un:1,note:'Pokémon Center interviewer, all three. The author gives no opening time; her own team is level 5'})
S('Oreburgh City','gift','roark',['Treecko','Torchic','Mudkip'],{lv:10,note:'Pokémon Center interviewer, all three'})
S('Oreburgh City','gift','roark',['Beldum'],{lv:10,note:'From Steven'})
S('Oreburgh City','trade','roark',['Spheal'],{note:'Trade a Ponyta (Route 207)'})
S('Sandgem Town','gift','volkner',['Turtwig','Chimchar','Piplup'],{lv:5,un:1,note:"Rowan's briefcase, the two you did not pick. Opening time is not documented; placed late so it does not show too early"})
S('Floaroma Town','gift','gardenia',['Chikorita','Cyndaquil','Totodile'],{lv:15,note:'Pokémon Center interviewer, all three'})
S('Floaroma Town','trade','gardenia',['Skorupi'],{note:'Trade a Cherubi'})
S('Eterna City','fossil','gardenia',['Omanyte','Kabuto','Aerodactyl','Lileep','Anorith','Cranidos','Shieldon'],{lv:20,note:"Underground Man's house; revive at the Oreburgh museum"})
S('Eterna City','trade','gardenia',['Chatot'],{note:'Trade a Snorunt'})
S('Eterna Galactic Building','static','fantina',['Porygon'],{lv:22,note:'Behind Jupiter, whose top level is 27, above the Gardenia cap'})
S('Old Chateau','static','gardenia',['Gengar','Rotom'],{lv:20})
S('Wayward Cave','static','fantina',['Gabite'],{lv:25,note:'Basement'})
S('Route 209','static','maylene',['Spiritomb'],{lv:30,note:'Needs the Odd Keystone'})
S('Pastoria City','gift','wake',['Lapras'],{lv:35})
S('Route 226','trade','postgame',['Magikarp'])
const DW={req:['distortion-world']},RC=['distortion-world','hm-rock-climb','badge-7'],SF=['distortion-world','hm-surf','badge-5']
for(const[a,m,l,r]of[['Mt. Coronet','Articuno',60,RC],['Valley Windworks','Zapdos',60,SF],['Route 208','Raikou',60,RC],['Route 211','Entei',60,RC],['Route 213','Suicune',60,RC],['Lake Acuity','Uxie',60,[...RC,'hm-surf','badge-5']],['Lake Verity','Mesprit',60,SF],['Lake Valor','Azelf',60,SF],['Mt. Coronet','Regice',60,DW.req],['Iron Island','Registeel',60,DW.req]])S(a,'static','volkner',[m],{lv:l,req:r,note:'After the Distortion World'})
S('Distortion World','static','volkner',['Giratina'],{lv:70})
S('Victory Road','static','league',['Moltres'],{lv:60,req:[...RC,'hm-waterfall','badge-8']})
S('Route 201','static','wake',['Mew'],{lv:40,un:1,note:'Final step after Route 203, Route 209 and Pastoria City. Pastoria is the last documented step'})
S('Eterna Forest','static','byron',['Celebi'],{lv:40,un:1,note:'Needs the GS Ball from the Celestic Town shrine'})
S('Solaceon Ruins','static','wake',['Jirachi'],{lv:40,un:1,note:'Needs steps in Eterna, Solaceon and Pastoria'})
S('Flower Paradise','static','league',['Shaymin'],{lv:30,un:1,note:"After Route 224 and Oak's Letter"})
for(const[a,ms,l]of[['Route 228',['Regirock'],60],['Oreburgh Gate',['Mewtwo'],70],['Route 220',['Lugia'],70],['Lost Tower',['Ho-Oh'],70],['Fullmoon Island',['Cresselia','Latias','Latios'],68],['Mt. Coronet',['Kyogre'],70],['Stark Mountain',['Groudon','Heatran'],null],['Pokémon League',['Rayquaza'],70],['Veilstone City',['Deoxys'],70],['Spear Pillar',['Dialga','Palkia'],70],['Snowpoint Temple',['Regigigas'],70],['Newmoon Island',['Darkrai'],68],['Hall of Origin',['Arceus'],80]])S(a,'static','postgame',ms,{lv:l,req:['champion']})
S('Pokémon Mansion','egg','maylene',['Manaphy'],{un:1,note:'After the mansion story events, which are not dated in the document'})
// ---- TMs, HMs, items, key items
const TOWN={...SPLIT,'Jubilife City':'roark','Oreburgh City':'roark','Sandgem Town':'roark','Oreburgh Gate':'roark','Oreburgh Mine':'roark','Route 204':'roark','Floaroma Town':'gardenia','Route 205':'gardenia','Route 211':'gardenia','Eterna Galactic Building':'fantina','Galactic Eterna Building':'fantina','Eterna Galactic Bldg':'fantina','Hearthome City':'fantina','Amity Square':'fantina','Pokémon Mansion':'maylene','Route 212':'maylene','Route 210':'maylene','Solaceon Town':'maylene','Solaceon Ruins':'maylene','Veilstone City':'maylene','Game Corner':'maylene','Veilstone City Dept. Store':'maylene','Veilstone Dept. Store':'maylene','Veilstone Game Corner Prize':'maylene','Galactic Warehouse':'wake','Great Marsh':'wake','Hotel Grand Lake':'wake','Iron Island':'byron','Pal Park':'byron','Snowpoint City':'candice','Galactic HQ':'volkner','Veilstone Galactic HQ':'volkner','Lake Acuity':'volkner','Distortion World':'volkner','Victory Road':'league','Stark Mountain':'postgame','Fight Area':'postgame','Survival Area':'postgame','Mt. Coronet':'fantina',
 'Oreburgh Gym':'gardenia','Eterna Gym':'fantina','Veilstone Gym':'wake','Pastoria Gym':'byron','Canalave Gym':'candice','Sunyshore Gym':'league','Fullmoon Island':'postgame'}
const MULTI=new Set(['Mt. Coronet','Iron Island','Route 210','Route 205','Route 211','Route 212','Route 204']) // several parts open at different times and the document does not say which part
const SURFY=new Set(['Route 203','Route 205','Route 208','Route 209','Route 212','Route 213','Route 214','Ravaged Path','Oreburgh Gate','Lake Verity','Valley Windworks','Route 224','Great Marsh','Twinleaf Town','Eterna City','Oreburgh Gate']) // has water, spot might need Surf
const items=[]
const place=raw=>{raw=raw.replace('Eterna Forest Outside','Eterna Forest ~ Outside');let t=raw.replace(/ \((?!South|North|East|West)[^)]*\)/g,'').trim(),k=t;const part=raw.match(/\((South|North|East|West)\)/);if(part)k=t.replace(/ \(.*/,'')+' ~ '+part[1];const base=t.replace(/ \(.*/,'').split(' - ')[0]
  return{split:SPLIT[k]??TOWN[t]??TOWN[base],base:main(base),k}}
const addItem=(kind,item,raw,how,move)=>{const p=place(raw);if(!p.split){problems.push('item place? '+raw+' for '+item);return}
  let from=p.split,requires=[],conf='verified',h=how
  if(/surf|HM03/i.test(item)){requires=[]}
  const partKnown=/~/.test(p.k)
  const ground=/ground|found/i.test(how)
  if(ground&&((MULTI.has(p.base)&&!partKnown)||SURFY.has(p.base))){conf='unverified';h+=MULTI.has(p.base)&&!partKnown?'. The document does not say which part of the area, so it may open later':'. The area has water, so the spot may need Surf'}
  items.push({item,kind,...(move?{move}:{}),area:kebab(p.base),from,requires:[...requires,...(REQ[p.k]??[])],how:h,confidence:conf})}
const I=doc('Item Changes')
for(const m of I.matchAll(/^((?:TM|HM)\d\d) (.+?)\s{2,}(.+?)\s{2,}(.+?)\s*(\*?)$/gm)){
  let loc=m[3].trim(),how=m[4].trim(); const isH=m[1][0]==='H'
  addItem(isH?'hm':'tm',m[1].toLowerCase(),loc,how,mv(m[2])); const it=items.at(-1)
  const fix=(from,req,h,c='verified')=>{it.from=from;it.requires=req;if(h)it.how=h;it.confidence=c}
  const t=m[1]
  if(/Gift from (Roark|Gardenia|Maylene|Byron|Candice|Volkner|Wake)/.test(how)&&/Gym/.test(loc))it.requires=[`badge-${{Roark:1,Gardenia:2,Maylene:4,Wake:5,Byron:6,Candice:7,Volkner:8}[how.split('from ')[1]]}`]
  if(t==='TM72'||t==='HM08')fix('volkner',['badge-7'],'Gift from Candice')
  if(t==='TM30')fix('maylene',['badge-3'],'Gift from Fantina','unverified')
  if(t==='TM52')fix('candice',[],'Gift from Maylene on Route 217')
  if(t==='TM03')fix('byron',['hm-surf','badge-5'],'Item on ground, across the water')
  if(t==='HM03')fix('byron',[],'Gift from NPC after the Celestic Town events')
  if(t==='HM04')fix('byron',[])
  if(t==='TM15')fix('volkner',[],how,'unverified')
}
for(const line of I.split('Item Locations')[1].split('TM Locations')[0].split('\n')){const m=line.match(/^(\S.{1,22}?)\s{2,}(.+)$/);if(!m||/^(Item|---)/.test(line))continue
  for(const raw of m[2].split(/,\s*(?![^(]*\))/)){ if(/^(attached|Trade for|.* gifts$)/.test(raw))continue
    const buy=/Buyable|Prize/.test(raw),gift=/Gift|NPC/.test(raw);addItem(buy?'mart':'item',kebab(m[1]),raw,buy?'Sold here':gift?'Gift from NPC':/Hidden/.test(raw)?'Found hidden on the ground':'Item found here')}}
const KEY={'Old Rod':['route-218','roark','Fisherman in the gate west of Jubilife City. He has no conditions in the Platinum source code'],'Good Rod':['route-209','maylene','Gift from NPC'],'Super Rod':['snowpoint-city','candice','Gift from NPC'],Bicycle:['twinleaf-town','roark','Gift from your mother'],'Poke Radar':['sandgem-town','roark','Gift from Rowan']}
for(const k in KEY)items.push({item:kebab(k),kind:'key',area:KEY[k][0],from:KEY[k][1],requires:[],how:KEY[k][2],confidence:'verified'})
// ---- bosses
const romMon=(t,who)=>{for(const[n,sets]of Object.entries(rom.formatted_sets)){if(norm(n)!==norm(t.species))continue
  const c=Object.entries(sets).filter(([k,x])=>x.level===t.level&&k.includes(who));if(!c.length)return null
  const same=new Set(c.map(([,x])=>JSON.stringify([x.moves,x.ability,x.item])));if(same.size>1)return null
  const x=c[0][1];return{...t,abilities:x.ability?[ab(x.ability)]:[],...(x.item&&x.item!=='None'?{item:kebab(x.item)}:{}),...(x.nature?{nature:x.nature}:{}),moves:x.moves.filter(m=>m&&!/^(none|-)$/i.test(m)).map(mv)}}return null}
const T=parseTrainers(doc('Trainer Pokemon')),bosses=[],ids=new Set()
const BS={'Route 201':'roark','Route 202':'roark','Route 203':'roark','Oreburgh City ~ Oreburgh Gym':'roark','Jubilife City':'gardenia','Valley Windworks':'gardenia','Eterna Forest':'gardenia','Eterna City ~ Eterna Gym':'gardenia','Eterna City ~ Team Galactic Building':'fantina','Route 207':'fantina','Wayward Cave':'fantina','Route 208':'fantina','Hearthome City ~ Hearthome Gym':'fantina','Route 212 ~ North':'maylene','Veilstone City ~ Veilstone Gym':'maylene','Pastoria City':'wake','Pastoria City ~ Pastoria Gym':'wake','Route 210 ~ North':'byron','Celestic Town':'byron','Pal Park':'byron','Canalave City':'byron','Iron Island':'byron','Canalave City ~ Canalave Gym':'byron','Lake Valor':'candice','Lake Verity':'candice','Snowpoint City ~ Snowpoint Gym':'candice','Galactic HQ':'volkner','Spear Pillar':'volkner','Distortion World':'volkner','Sunyshore City ~ Sunyshore Gym':'volkner','Victory Road ~ East':'league','Route 224':'league','Pokémon League':'league','Pokémon League ~ Round 1':'league','Fight Area':'postgame','Route 227':'postgame','Stark Mountain ~ Entrance':'postgame'}
const GYM={Roark:['Rock'],Gardenia:['Grass'],Fantina:['Ghost'],Maylene:['Fighting'],Wake:['Water'],Byron:['Steel'],Bryon:['Steel'],Candice:['Ice'],Volkner:['Electric'],Aaron:['Bug'],Bertha:['Ground'],Flint:['Fire'],Lucian:['Psychic']}
const fam=t=>{const s=t.at(-1).species;return/turtwig|grotle|torterra/.test(s)?'turtwig':/chimchar|monferno|infernape/.test(s)?'chimchar':/piplup|prinplup|empoleon/.test(s)?'piplup':null}
const BARRY={chimchar:'Turtwig',piplup:'Chimchar',turtwig:'Piplup'},OTHER={piplup:'Turtwig',turtwig:'Chimchar',chimchar:'Piplup'} // Barry counters you; Dawn/Lucas have the remaining one
for(const a of T){const split=BS[a.name];if(!split)continue
  const det=a.name.includes('Round 1')?T.find(x=>x.name.includes('Round 2')).detail.filter(d=>/\(R1\)/.test(d.name)):a.name==='Pokémon League'?T.find(x=>x.name.includes('Round 2')).detail.filter(d=>/Barry/.test(d.name)):a.detail
  const g=new Map();for(const s of a.short)if(/^(Leader|PKMN Trainer|Galactic Boss|Commander|Elite Four|Champion|Castle Valet)/.test(s.name)){g.has(s.name)||g.set(s.name,[]);g.get(s.name).push(s)}
  const romFill=(team,who)=>team.map(t=>t.moves.length?t:(romMon(t,who)??t))
  for(const[n,rows]of g){let short=n.replace(/^(Leader|PKMN Trainer|Galactic Boss|Commander|Elite Four|Champion|Castle Valet) /,'').replace('Bryon','Byron')
    const lead=/^Leader/.test(n)&&split!=='postgame',champ=/^Champion/.test(n);let id=champ?'cynthia':lead?splits.find(s=>s.id===norm(short))?.id:kebab(short+' '+a.name.split(' ~ ')[0]);if(ids.has(id))id+='-2';ids.add(id)
    const team4=/Round 1/.test(a.name)
    const variants=(short==='Cyrus'&&a.name==='Distortion World')?rows.map((r,i)=>({when:i?'Second battle':'Dialga and Palkia, fought with Cynthia\'s help',team:fill(r.team,det)})):rows.map((r,i)=>({...(rows.length>1?{when:team4?`Random team ${i+1} of 4`:/Barry/.test(n)?`You chose ${BARRY[fam(r.team)]}`:/Dawn|Lucas/.test(n)?`You chose ${OTHER[fam(r.team)]}, playing as ${/Dawn/.test(n)?'Lucas':'Dawn'}`:`Team ${i+1}`}:{}),team:fill(r.team,det)}))
    for(const v of variants)v.team=romFill(v.team,short)
    const miss=variants.flatMap(v=>v.team).filter(m=>!m.moves.length).length;if(miss)problems.push(`no moves for ${miss} mons: ${n} @ ${a.name}`)
    const sSplit=short==='Barry'&&/Hearthome/.test(a.name)?'maylene':split
    bosses.push({id,name:short==='Wake'?'Crasher Wake':short,title:n.replace(' '+short,'').replace('Bryon','').replace(short.replace('Byron','Bryon'),'').replace('PKMN Trainer',/Barry/.test(n)?'Rival':'Trainer').trim(),area:kebab(main(a.name)),split:sSplit,endsSplit:lead||champ,...(GYM[short]?{specialty:GYM[short][0]}:{}),variants,confidence:'verified'})}}
for(const b of bosses)if(b.id==='wake')b.name='Crasher Wake'
const moves=diffMoves(rom.moves,7),species=diffSpecies(rom.poks,7)
if(moves.feint){delete moves.feint} // see notes: the documents say numbers follow Ultra Sun; not confirmed
write({format:1,id:'renegade-platinum',title:'Renegade Platinum',region:'Sinnoh',platform:'nds',baseGen:7,gameVersion:'1.3.0 (Complete)',
 mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species,moves,abilities:{}},
 sources:[{label:'Drayano: Renegade Platinum documents v1.3.0',url:'https://github.com/zhenga8533/renegade-platinum-wiki/tree/main/data/documentation',note:'Encounters, items, TMs, trainers, events. The forum post states that Cut, Rock Smash and Strength obstacles are removed.'},{label:'hzla Dynamic Calc, data dumped from the ROM',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Types, stats, abilities, learnsets and move data. Pokémon types match the author\'s type list.'},{label:'pret/pokeplatinum',url:'https://github.com/pret/pokeplatinum',note:'Which badge allows each field move; Old Rod conditions.'},{label:'Original tracker route order (BSD 3-Clause)',url:'https://github.com/domtronn/nuzlocke.data',note:'Second opinion on area order only.'}]})
