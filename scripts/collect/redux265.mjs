// Elite Redux: encounters and trainer teams of 2.65 beta 2, read from the game file.
// node scripts/collect/redux265.mjs <folder with the rom tables>   (after hack.mjs elite and romfix.mjs)
import fs from 'node:fs'
import {Dex,HOME,norm,write,problems,it} from './lib.mjs'
import {wild,mkAreas,IDS} from './maps.mjs'
import {hoennExtra} from './hoenn2.mjs'
const DIR=process.argv[2],J=f=>JSON.parse(fs.readFileSync(`${DIR}/${f}.json`)),g=JSON.parse(fs.readFileSync('data/games/elite-redux.json')),T=J('elite-redux-trainers')
if(!T.teamsFixed)throw Error('teams are shifted by one row in this copy')
// ---- encounters
const feat=hoennExtra(JSON.parse(fs.readFileSync(HOME+'/work/hoenn/Elite-Redux_eliteredux.json'))),byKey=new Map(feat.map(r=>[r.map.replace('MAP_','').replace(/_/g,''),r.map]))
const R={land:[20,20,10,10,10,10,5,5,4,4,1,1],water:[60,30,5,5],rockSmash:[60,30,5,5],old:[60,40],good:[60,20,20],super:[40,30,15,10,5],honey:[50,15,15,10,5,5],hidden:[33,33,34]}
const L=(o,r)=>(o?.mons??o??[]).map((m,i)=>m.name&&m.slug?{species:'SPECIES_'+m.slug,chance:R[r][i],min_level:m.min,max_level:m.max}:null).filter(x=>x?.chance)
const F=(o,r)=>{const mons=L(o,r);return mons.length?{encounter_rate:o.rate||1,mons}:undefined},lost=[]
const encounters=J('elite-redux-wild').maps.flatMap(m=>{const map=m.map&&byKey.get(m.map.replace(/_/g,'').toUpperCase());if(!map){lost.push(m.map??`${m.group}.${m.num}`);return[]}
  const f=m.fishing?.mons??[],rods={old:L(f.slice(0,2),'old'),good:L(f.slice(2,5),'good'),super:L(f.slice(5,10),'super')}
  return[{map,land_mons:F(m.land,'land'),water_mons:F(m.water,'water'),rock_smash_mons:F(m.rockSmash,'rockSmash'),honey_mons:F(m.honey,'honey'),hidden_mons:F(m.hidden,'hidden'),...(f.length?{rods}:{})}]})
const w=wild({fields:['honey_mons','hidden_mons','land_mons','water_mons','rock_smash_mons'].map(type=>({type,encounter_rates:[]})),name:s=>s,encounters},feat,{scaled:true,honeyFrom:'roxanne'})
console.log('maps without a place:',lost.join(' '),'| no reachable grass or water:',w.miss.join(' ').slice(0,600))
const WILD=/^(walk|surf|rock-smash|honey|(old|good|super)-rod)$/,isWild=p=>WILD.test(p.method)||/DexNav/.test(p.note??''),cnt=()=>g.areas.reduce((n,a)=>n+a.pools.filter(isWild).length,0),before=cnt(),sum=(a)=>JSON.stringify(a.pools.filter(isWild)),old=Object.fromEntries(g.areas.map(a=>[a.id,sum(a)]))
for(const a of g.areas)a.pools=a.pools.filter(p=>!isWild(p))
for(const a of mkAreas(w.pools)){const o=g.areas.find(x=>x.id===a.id);if(o)o.pools.push(...a.pools);else g.areas.push(a)}
for(const a of g.areas)a.pools.sort((x,y)=>IDS.indexOf(x.from)-IDS.indexOf(y.from))
console.log('wild pools',before,'->',cnt(),'areas changed',g.areas.filter(a=>old[a.id]!==sum(a)).length)
// ---- teams
const tr=Object.fromEntries(T.trainers.map(t=>[t.const?.replace('TRAINER_','')??'#'+t.id,t]))
const names=Object.fromEntries([...Object.keys(g.changes.abilities),...Object.values(g.changes.species).flatMap(s=>(s.abilitySlots??[]).flat())].map(x=>[norm(x),x])),ab=x=>names[norm(x)]??(Dex.abilities.get(x).exists?Dex.abilities.get(x).name:x.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '))
const RV=p=>['TREECKO','TORCHIC','MUDKIP'].map(s=>['You chose '+s[0]+s.slice(1).toLowerCase(),`BRENDAN_${p}_${s}`]),one=k=>[[null,k]]
const KEY={'rival-1':RV('ROUTE_103'),'rival-2':RV('RUSTBORO'),'rival-3':RV('ROUTE_110'),'rival-4':RV('ROUTE_119'),'rival-5':RV('LILYCOVE'),roxanne:'ROXANNE_1','steven-1':'STEVEN_GRANITE_CAVE',brawly:'BRAWLY_1',greta:'GRETA_SLATEPORT','archie-0':'ARCHIE_SLATEPORT','wally-1':'WALLY_MAUVILLE',wattson:'WATTSON_1','courtney-1':'COURTNEY_METEOR_FALLS','tabitha-1':'TABITHA_MT_CHIMNEY','maxie-1':'MAXIE_MT_CHIMNEY',lucy:'LUCY_LAVARIDGE',flannery:'FLANNERY_1',norman:'NORMAN_1','steven-2':'#874','shelly-1':'SHELLY_WEATHER_INSTITUTE',spenser:'SPENSER_FORTREE',winona:'WINONA_1','matt-1':'MATT_MT_PYRE','courtney-2':'COURTNEY_MAGMA_HIDEOUT','tabitha-2':'TABITHA_MAGMA_HIDEOUT','maxie-2':'MAXIE_MAGMA_HIDEOUT','matt-2':'MATT',tateliza:'TATE_AND_LIZA_1','courtney-3':'COURTNEY_MOSSDEEP','tabitha-3':'TABITHA_MOSSDEEP','maxie-3':'MAXIE_MOSSDEEP','steven-3':'STEVEN_MOSSDEEP','shelly-2':'SHELLY_SEAFLOOR_CAVERN',archie:'ARCHIE',juan:'JUAN_1','wally-2':'WALLY_VR_1',sidney:'SIDNEY',phoebe:'PHOEBE',glacia:'GLACIA',drake:'DRAKE',champion:'#876','steven-4':'STEVEN',cynthia:'CYNTHIA_1'}
const DOUBT=new Set(['juan','champion']) // new, shorter Juan and Wallace teams exist; which fight uses which is not in the tables
const DIFF=['Easy and Ace difficulty','Elite difficulty','Hell difficulty'],lead=s=>/^(tm|hm)\d/.test(s)
const mon=(m,level)=>({species:m.slug,level,abilities:[m.ability,...m.innates].filter(Boolean).map(ab),...(m.item?{item:it(m.item)}:{}),...(m.nature?{nature:m.nature.toLowerCase()}:{}),moves:m.moves.filter(Boolean),ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},evs:m.evs})
g.bosses=g.bosses.filter(b=>{const k=KEY[b.id];if(!k){console.log('dropped boss',b.id);return false}const lv=Math.max(...b.variants[0].team.map(m=>m.level)),V=[];let dbl=false
  for(const[when,c]of typeof k==='string'?one(k):k){const t=tr[c];if(!t?.teams[0].length){problems.push('trainer '+c);continue}dbl||=t.double;const s=t.teams.map(x=>JSON.stringify(x)),groups=[]
    t.teams.forEach((x,i)=>{const q=groups.find(q=>q.s===s[i]);if(q)q.d.push(i);else groups.push({s:s[i],d:[i],x})})
    for(const q of groups){const d=q.d.length===3?'':q.d.length===2?(q.d[0]===1?'Elite and Hell difficulty':q.d[1]===1?'Easy, Ace and Elite difficulty':'Easy, Ace and Hell difficulty'):DIFF[q.d[0]],label=[when,d].filter(Boolean).join(', ');V.push({...(label?{when:label}:{}),team:q.x.map(m=>mon(m,lv))})}}
  b.variants=V;if(dbl)b.double=true;else delete b.double;b.confidence=DOUBT.has(b.id)?'unverified':'verified';return true})
// ---- species and moves that are new since the source: the tables hold no learnsets or descriptions
{const X=J('elite-redux'),title=k=>k.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),spK=new Set(Object.keys(g.changes.species).map(norm)),mvK=new Set(Object.keys(g.changes.moves).map(norm)),usedS=new Set([...g.bosses.flatMap(b=>b.variants.flatMap(v=>v.team.map(m=>m.species))),...g.areas.flatMap(a=>a.pools.flatMap(p=>p.mons.map(m=>m.species)))]),usedM=new Set(g.bosses.flatMap(b=>b.variants.flatMap(v=>v.team.flatMap(m=>m.moves))));let ns=0,nm=0
  for(const k of usedS){if(spK.has(norm(k))||Dex.species.get(k).exists)continue;const r=X.species[k];if(!r){problems.push('no data for '+k);continue}const A=r.abilities.map(ab);g.changes.species[k]={name:title(k),num:0,types:r.types,baseStats:r.baseStats,abilitySlots:[[...new Set(A.slice(0,-3))],...A.slice(-3).map(x=>[x])]};ns++}
  for(const k of usedM){if(mvK.has(norm(k))||Dex.moves.get(k).exists)continue;const r=X.moves[k];if(!r){problems.push('no data for move '+k);continue}g.changes.moves[k]={name:title(k),type:r.type,category:r.category,power:r.power??0,accuracy:r.accuracy,pp:r.pp,priority:r.priority};nm++}
  console.log('new species',ns,'new moves',nm)}
g.gameVersion='2.65 beta 2; items, gifts and static encounters from the April 2024 source';g.bossNote='The team is in version 2.65 beta 2, but which fight uses it is not confirmed.'
const f=g.sources.find(s=>s.label==='The game file itself');f.note='Encounters, trainer teams, types, base stats, abilities and moves of 2.65 beta 2. The game stores three teams per trainer without naming them; they are shown as Easy and Ace, Elite, and Hell.';g.sources[0].note='Items, gifts, static encounters and maps (April 2024). Trainer levels follow your strongest Pokemon, so teams are shown at the level cap of the "More" setting. Wild levels follow your party too.'
console.log('evs',g.bosses[1].variants[0].team[0].evs);write(g)
