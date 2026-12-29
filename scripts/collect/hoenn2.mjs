import fs from 'node:fs'
/** places the map walk cannot see: high tide in Shoal Cave, the top of Sky Pillar, Mirage Island */
const OPENS=[,'wattson','flannery','norman','winona','tateliza','juan','league','postgame']
/** items behind doors the walk cannot open: New Mauville's switches, the Trick House, the tides of Shoal Cave. put: {mauville:[], tricks:{2:[]}, shoal:true, tidal:true} */
const behind=(f,put)=>{const add=(name,sec,split,need,item,k='obj')=>f.push(k==='hid'?{k,name,map:name,sec,split,need,item:'ITEM_'+item}:{k,t:'ball',name,map:name,sec,split,need,items:[['ITEM_'+item,1,[]]]})
 const sec=n=>f.find(r=>r.name.startsWith(n)&&r.sec)?.sec
 for(const i of put.mauville??[])add('NewMauville_Inside',sec('NewMauville'),'winona',['surf'],i)
 for(const[n,l]of Object.entries(put.tricks??{}))for(const i of l)add('Route110_TrickHousePuzzle'+n,sec('Route110'),OPENS[n],[],i)
 if(put.shoal){add('ShoalCave_LowTideEntranceRoom',sec('ShoalCave'),'tateliza',['surf'],'BIG_PEARL');add('ShoalCave_LowTideInnerRoom',sec('ShoalCave'),'tateliza',['surf'],'RARE_CANDY')}
 if(put.tidal)add('SSTidalLowerDeck','MAPSEC_SS_TIDAL','postgame',[],'LEFTOVERS','hid')}
export const VANILLA={mauville:['ULTRA_BALL','ESCAPE_ROPE','THUNDER_STONE','FULL_HEAL','PARALYZE_HEAL'],shoal:true,tidal:true}
const TRICKS={2:['HEAVY_BALL','DUSK_STONE'],3:['EXPERT_BELT','BIG_NUGGET'],4:['ASSAULT_VEST'],5:['TERRAIN_EXTENDER'],7:['LUCKY_EGG'],8:['DESTINY_KNOT']}
export const INCLEMENT={mauville:['FAST_BALL','DUSK_BALL','FULL_HEAL','ELECTIRIZER','TM91_FLASH_CANNON'],tricks:{...TRICKS,6:['MEWTWONITE_X']},shoal:true,tidal:true},REDUX={mauville:['ELECTIRIZER'],tricks:TRICKS,tidal:true}
export const hoennExtra=(f,put)=>{if(put)behind(f,put);const by=(m,k)=>f.find(r=>r.map===m&&r.k===k),any=m=>f.find(r=>r.map===m&&r.sec),S='MAP_SHOAL_CAVE_LOW_TIDE_'
 for(const x of['ENTRANCE_ROOM','INNER_ROOM'])for(const k of['water','fish']){const b=by(S+x,'land')??any(S+x);if(b&&!by(S+x,k))f.push({...b,k,need:['surf']})}
 const p=by('MAP_SKY_PILLAR_3F','land');if(p&&!by('MAP_SKY_PILLAR_5F','land'))f.push({...p,map:'MAP_SKY_PILLAR_5F',name:'SkyPillar_5F'})
 const m=by('MAP_ROUTE130','water');if(m&&!by('MAP_ROUTE130','land'))f.push({...m,k:'land',name:'Route130_MirageIsland'})
 return f}
export const tmTable=R=>{const t={},h=fs.readFileSync(R+'include/constants/tms_hms.h','utf8'),g=n=>[...(h.match(new RegExp('#define '+n+'\\(F\\)([\\s\\S]*?)\\n\\s*\\n'))?.[1]??'').matchAll(/F\((\w+)\)/g)].map(m=>m[1]);g('FOREACH_TM').forEach((m,i)=>t['TM'+String(i+1).padStart(2,'0')]=m);g('FOREACH_HM').forEach((m,i)=>t['HM'+String(i+1).padStart(2,'0')]=m);return t}
