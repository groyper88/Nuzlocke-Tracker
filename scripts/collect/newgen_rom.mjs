// New Generations, second step: the game file itself (April 7 2024) replaces what the author's documents leave open.
// newgen/ reads the file as data (maps, scripts, tables), solver.py walks it with plan_newgen.py. Run after newgen.mjs.
import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems,diffMoves,diffSpecies,sp,mv,ab,it} from './lib.mjs'
import {spC} from './cparse.mjs'
import './kanto.mjs'
import {objects,wild,mkAreas,ensureAreas,secName,slug} from './maps.mjs'
const G=JSON.parse(fs.readFileSync('data/games/new-generations.json')),N=JSON.parse(fs.readFileSync(HOME+'/work/ngr/ng.json')),D=Dex.forGen(3)
const VR=JSON.parse(fs.readFileSync(SRC+'pret_pokefirered/src/data/wild_encounters.json')).wild_encounter_groups[0]
let F=JSON.parse(fs.readFileSync(HOME+'/work/hoenn/ng.json'))
for(const r of F){if(r.name==='CeladonCity_GameCorner_PrizeRoom'){r.sec='MAPSEC_VIRIDIAN_CITY';r.split='brock'}if(r.items)r.items=r.items.filter(i=>!/ITEM_N\d|SPECIES_N\d/.test(i[0]))}
F=F.filter(r=>!(r.k==='lost'&&!r.items.length))
const NEWMV={'ultra-punch':'Ultra-Punch','shadow-rage':'Shadow Rage','bug-slash':'Bug Slash'}
const mvi=n=>NEWMV[kebab(n)]?kebab(n):/^Hidden Power /.test(n)?kebab(n):mv(n),species=s=>spC('SPECIES_'+s)
const tmMoves=Object.fromEntries(N.tms.map((m,i)=>[i<50?'TM'+String(i+1).padStart(2,'0'):'HM0'+(i-49),m.toUpperCase().replace(/[ -]/g,'_')]))
// ---- items
const NEWK=new Set(Object.keys(NEWMV).map(k=>k.toUpperCase().replace(/-/g,'_')))
for(const k in tmMoves)if(NEWK.has(tmMoves[k]))tmMoves[k]='TACKLE_'+tmMoves[k]
const o=objects(F.filter(r=>r.items?.length||r.k!=='obj'),{tmMoves:Object.fromEntries(Object.entries(tmMoves).map(([k,v])=>[k,v.startsWith('TACKLE_')?'TACKLE':v]))})
for(const i of o.items){if(i.move){const n=N.tms[i.item.startsWith('tm')?+i.item.slice(2)-1:49+ +i.item.slice(3)];i.move=mvi(n)}
 if(i.area==='celadon-city'&&{tm16:1,tm20:1,tm33:1}[i.item])i.how='Department Store roof, give the girl a '+{tm16:'Fresh Water',tm20:'Soda Pop',tm33:'Lemonade'}[i.item]}
const items=o.items
// ---- encounters
const W=wild({fields:VR.fields,encounters:N.wild},F,{rod:{old:'surge',good:'koga',super:'koga'}})
console.log('not placed',W.miss.filter(x=>!/NAVEL|TANOBY/.test(x)).join(' ').slice(0,900))
const P=(sec,method,from,mons,note,requires=[])=>({area:'MAPSEC_'+sec,pool:{method,from,requires,separateCatch:true,mons:mons.map(([s,l])=>({species:s,rate:null,min:l??null,max:l??null})),confidence:'verified',...(note?{note}:{})}})
const TR=[['ROUTE_2','surge',['hm-cut','badge-2']],['CERULEAN_CITY','misty'],['ROUTE_5','surge'],['VERMILION_CITY','surge'],['ROUTE_11','surge'],['ROUTE_18','koga'],['CINNABAR_ISLAND','blaine'],['CINNABAR_ISLAND','blaine'],['CINNABAR_ISLAND','blaine']]
for(const p of o.pools){if(/yanma|numel/.test(p.pool.mons[0].species))Object.assign(p.pool,{from:'koga',requires:['poke-flute'],confidence:'verified',note:'Blocks the road, needs the Poke Flute'});if(p.pool.mons[0].species==='mew')p.pool.note="6F, the tower's ghost. In FireRed that ghost cannot be caught, so this is not confirmed"}
for(const[n,d]of[['tm16','Fresh Water'],['tm20','Soda Pop'],['tm33','Lemonade']])o.items.push({item:n,kind:'tm',move:mvi(N.tms[+n.slice(2)-1]),area:'celadon-city',from:'erika',requires:[],how:'Department Store roof, give the girl a '+d,confidence:'verified'})
const nm=s=>Dex.species.get(species(s)).name
const nine=o.pools.filter(p=>p.area==='MAPSEC_VIRIDIAN_CITY'&&p.pool.method==='game-corner'||p.area==='MAPSEC_VIRIDIAN_CITY'&&p.pool.method==='gift')
const pools=[...W.pools,...o.pools.filter(p=>!nine.includes(p)),
 P('PALLET_TOWN','starter','brock',[['rattata',5],['sentret',5],['zigzagoon',5]]),P('VIRIDIAN_CITY','gift','brock',nine.flatMap(p=>p.pool.mons).map(m=>[m.species,5]),'Starter house north of the Pokémon Center, choose one of nine'),
 P('SAFFRON_CITY','gift','erika',[['hitmonlee',25],['hitmonchan',25]],'Fighting Dojo, choose one after beating the master'),
 ...N.trades.map(([g,w],i)=>P(TR[i][0],'trade',TR[i][1],[[species(g)]],'Trade a '+nm(w),TR[i][2]))]
// ---- teams
const T=Object.values(N.trainers),key=t=>t.map(m=>m.species).sort().join(),rom=T.map(t=>({...t,k:t.team.map(m=>species(m.sp)).sort().join()}))
const abil=s=>{const a=N.poks[Object.keys(N.poks).find(k=>species(k)===s)]?.abilities??[];return new Set(a).size===1?[ab(a[0])]:[]}
const mk=t=>t.team.map(m=>{const s=species(m.sp);return{species:s,level:m.lv,abilities:abil(s),...(m.item&&m.item!=='NONE'?{item:it(m.item.replace(/_/g,' '))}:{}),moves:m.moves.map(mvi)}})
let same=0;for(const b of G.bosses)for(const v of b.variants){const L=v.team[0].level>50?1:0,q=rom.filter(t=>t.k===key(v.team)).sort((a,c)=>Math.abs(a.team[0].lv-v.team[0].level)-Math.abs(c.team[0].lv-v.team[0].level))[0]
 if(!q&&v.team.some(m=>m.species==='porygon')){for(const m of v.team)if(m.species==='porygon'){m.species='porygon2'}const z=rom.find(t=>t.k===key(v.team));if(z){v.team=mk(z);same++;continue}}
 if(!q){console.log('team only in the documents',b.id,key(v.team));v.miss=1;continue}
 const n=mk(q),d=n.filter(m=>!v.team.some(x=>x.species===m.species&&x.level===m.level&&(x.item??'')===(m.item??'')&&[...x.moves].sort().join()===[...m.moves].sort().join()));if(d.length)console.log(b.id,'game differs:',d.map(m=>{const x=v.team.find(y=>y.species===m.species);return`${m.species} ${x.level}/${m.level} ${x.item??'-'}/${m.item??'-'} ${x.moves.filter(z=>!m.moves.includes(z))}/${m.moves.filter(z=>!x.moves.includes(z))}`}).join('; ').slice(0,400));else same++
 v.team=n}
console.log('teams the same',same)
const by=id=>G.bosses.find(b=>b.id===id),gio=(id,cid,split,area,title)=>({id,name:'Giovanni',title,group:'evil-team',area,split,endsSplit:false,variants:[{team:mk(N.trainers[cid])}],confidence:'verified'})
by('rival-3').area='cerulean-city'
if(!by('giovanni-rocket-hideout')){G.bosses.splice(G.bosses.indexOf(by('rival-5')),0,gio('giovanni-rocket-hideout',348,'erika','rocket-hideout','Team Rocket'));G.bosses.splice(G.bosses.indexOf(by('sabrina')),0,gio('giovanni-silph-co',349,'sabrina','silph-co','Team Rocket, Silph Co. 11F'))
 const post=(id,name,title,ids,when)=>G.bosses.push({id,name,title,group:'elite-four',area:'indigo-plateau',split:'postgame',endsSplit:false,variants:ids.map((i,j)=>({...(when?{when:when[j][1],starter:when[j][0]}:{}),team:mk(N.trainers[i])})),confidence:'verified'})
 for(const[i,n]of[[735,'Lorelei'],[736,'Bruno'],[737,'Agatha'],[738,'Lance']])post(n.toLowerCase()+'-2',n,'Elite Four, round 2',[i])
 const ch=by('champion').variants;post('champion-2','Blue','Champion, round 2',[739,740,741],ch.map(v=>[v.starter,v.when]))}
// ---- what the game changes
const C=G.changes,desc=Object.fromEntries(Object.entries(C.moves).filter(([,m])=>m.desc).map(([k,m])=>[k,m.desc]))
const VF=JSON.parse(fs.readFileSync('/mnt/project-files/live-link/rom-tables/firered.json'))
const polished=Object.fromEntries(Object.entries(N.poks).map(([k,p])=>[species(k),{...p,abilities:p.abilities.filter(a=>a!=='-------'),learnset_info:{learnset:p.learnset_info.learnset.map(([l,m])=>[l,m])}}]))
const S=diffSpecies(Object.fromEntries(Object.entries(polished).map(([k,p])=>[k,{...p,learnset_info:null}])),3)
const vlist={};{const src=fs.readFileSync(SRC+'pret_pokefirered/src/data/pokemon/level_up_learnsets.h','utf8');for(const m of src.matchAll(/s(\w+)LevelUpLearnset\[\]\s*=\s*\{([\s\S]*?)\};/g))vlist[norm(m[1])]=[...m[2].matchAll(/LEVEL_UP_MOVE\(\s*(\d+),\s*MOVE_(\w+)\)/g)].map(x=>x[1]+norm(x[2])).join()}
for(const[k,p]of Object.entries(polished)){const l=p.learnset_info.learnset,mine=l.map(([a,m])=>a+norm(m)).join();if(vlist[norm(k)]!==mine)(S[k]??={}).learnset=l.map(([level,m])=>({move:mvi(m),level}))
 if(p.tm.length)(S[k]??={}).tms=[...new Set(p.tm.map(mvi))]
 const dx=D.species.get(k),now=p.evo.map(([m,q,t])=>[species(t),m,q]),dev=(dx.evos??[]).map(e=>D.species.get(e)).filter(e=>e.gen<=3)
 const how=([,m,q])=>/^EVO_LEVEL/.test(m)?'Level '+q:m==='EVO_FRIENDSHIP'?'Friendship':m==='EVO_FRIENDSHIP_DAY'?'Friendship, day':m==='EVO_FRIENDSHIP_NIGHT'?'Friendship, night':m==='EVO_ITEM'?'Use a '+String(q).split('_').map(w=>w[0]+w.slice(1).toLowerCase()).join(' '):m==='EVO_TRADE'?'Trade':m==='EVO_TRADE_ITEM'?'Trade holding '+q:m==='EVO_BEAUTY'?'Beauty':m
 const sameEvo=dev.length===now.length&&dev.every(e=>now.some(([t,m,q])=>t===kebab(e.name)&&(e.evoLevel?/^EVO_LEVEL/.test(m)&&q===e.evoLevel:e.evoType==='levelFriendship'?/FRIEND/.test(m):e.evoType==='useItem'?m==='EVO_ITEM'&&norm(q)===norm(e.evoItem):e.evoType==='trade'?/TRADE/.test(m):true)))
 if(!sameEvo&&now.length)(S[k]??={}).evolutions=now.map(x=>({to:x[0],how:how(x)}))}
C.species=S
const own={},plain={};for(const[n,m]of Object.entries(N.moves)){const id=kebab(n);if(NEWMV[id])own[id]=m;else if(!/^Hidden Power .|^-+$/.test(n))plain[n]=m}
const isNew=['dark-pulse','head-smash','roost','power-up-punch'],M=diffMoves(Object.fromEntries(Object.entries(plain).filter(([n])=>!isNew.includes(mvi(n)))),3)
const PH=new Set(['Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel'])
for(const[k,m]of Object.entries(M)){const b=D.moves.get(k);if((m.type||m.power)&&(m.power??b.basePower)>0){const cat=PH.has(m.type??b.type)?'Physical':'Special';if(cat!==b.category)m.category=cat}}
for(const n of[...Object.keys(own),...isNew]){const m=own[n]??Object.entries(plain).find(([k])=>mvi(k)===n)[1],old=C.moves[n]??{};M[n]={name:NEWMV[n]??Dex.moves.get(n).name,type:m.type,category:m.basePower?PH.has(m.type)?'Physical':'Special':'Status',power:m.basePower,accuracy:m.acc||null,pp:m.pp,desc:old.desc??Dex.moves.get(n).shortDesc??''}}
for(const[k,x]of Object.entries(desc))if((D.moves.get(k).exists&&D.moves.get(k).gen<=3||M[k])&&!M[k]?.desc)(M[k]??={}).desc=x
for(const[k,m]of Object.entries(C.moves)){const a=JSON.stringify(m),b=JSON.stringify(M[k]);if(a!==b&&process.argv[2])console.log('move',k,a.slice(0,140),'->',(b??'-').slice(0,140))}
C.moves=M
const have=new Set(Object.keys(N.moves).map(n=>mvi(n)));C.removedMoves=[...new Set([...C.removedMoves,...[...D.moves.all()].filter(m=>m.exists&&m.gen<=3&&!/^Hidden Power .|^Struggle$/.test(m.name)&&!m.isNonstandard).map(m=>kebab(m.name)).filter(k=>!have.has(k))])]
const areas=ensureAreas(mkAreas(pools),items,G.bosses);delete G.replaces;delete G.logo
for(const b of G.bosses)b.confidence??='verified'
G.sources=G.sources.filter(s=>!/pokefirered|game file/.test(s.label+s.url)).concat({label:'The game file itself, version of April 7 2024',url:'https://github.com/groyper88/Nuzlocke-Tracker/blob/main/docs/live-link.md',note:'Encounters, items, shops, trades, teams, moves, stats and learnsets are read out of the game. Splits come from walking its maps with the moves each badge allows. The game writes "Golduck" for the unevolved form and "Psyduck" for the evolved one; this site keeps the usual names.'})
write({...G,gameVersion:'April 7 2024',areas,items})
