import fs from 'node:fs'
/** places the map walk cannot see: high tide in Shoal Cave, the top of Sky Pillar, Mirage Island */
export const hoennExtra=f=>{const by=(m,k)=>f.find(r=>r.map===m&&r.k===k),any=m=>f.find(r=>r.map===m&&r.sec),S='MAP_SHOAL_CAVE_LOW_TIDE_'
 for(const x of['ENTRANCE_ROOM','INNER_ROOM'])for(const k of['water','fish']){const b=by(S+x,'land')??any(S+x);if(b&&!by(S+x,k))f.push({...b,k,need:['surf']})}
 const p=by('MAP_SKY_PILLAR_3F','land');if(p&&!by('MAP_SKY_PILLAR_5F','land'))f.push({...p,map:'MAP_SKY_PILLAR_5F',name:'SkyPillar_5F'})
 const m=by('MAP_ROUTE130','water');if(m&&!by('MAP_ROUTE130','land'))f.push({...m,k:'land',name:'Route130_MirageIsland'})
 return f}
export const tmTable=R=>{const t={},h=fs.readFileSync(R+'include/constants/tms_hms.h','utf8'),g=n=>[...(h.match(new RegExp('#define '+n+'\\(F\\)([\\s\\S]*?)\\n\\s*\\n'))?.[1]??'').matchAll(/F\((\w+)\)/g)].map(m=>m[1]);g('FOREACH_TM').forEach((m,i)=>t['TM'+String(i+1).padStart(2,'0')]=m);g('FOREACH_HM').forEach((m,i)=>t['HM'+String(i+1).padStart(2,'0')]=m);return t}
