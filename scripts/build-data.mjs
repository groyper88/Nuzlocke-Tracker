// Merges each data/games/*.json with its base generation into static/games/<id>.json, which is what the app loads.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { Dex } from '@pkmn/dex'
import { Generations } from '@pkmn/data'
import { validate } from './validate.mjs'
export const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'')
const TYPES=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy']
const gens=new Generations(Dex)
export async function resolve(g){
  const gen=gens.get(g.baseGen),species={},moves={},abilities={},chart={}
  const types=TYPES.filter(t=>g.mechanics.fairy||t!=='Fairy').filter(t=>g.baseGen>1||!['Dark','Steel'].includes(t))
  for(const a of types){chart[a]={};for(const d of types)chart[a][d]=g.mechanics.typeChart?.[a]?.[d]??gen.types.get(a)?.effectiveness[d]??1}
  for(const s of gen.species){
    const slots=[s.abilities[0],s.abilities[1],g.mechanics.hiddenAbilities?s.abilities.H:null].filter(x=>x&&x!=='No Ability')
    const ls=await gen.learnsets.get(s.name)
    const level=[],tms=[]
    for(const[m,src]of Object.entries(ls?.learnset??{}))for(const x of src){const k=/^(\d)L(\d+)$/.exec(x);if(k&&+k[1]===g.baseGen)level.push([+k[2],m]);if(x===g.baseGen+'M')tms.push(m)}
    species[s.id]={name:s.name,num:s.num,types:s.types.filter(t=>types.includes(t)),stats:s.baseStats,slots:slots.length?[slots]:[],
      evos:(s.evos??[]).filter(e=>gen.species.get(e)).map(e=>({to:norm(e),how:evoText(gen.species.get(e))})),learnset:level.sort((a,b)=>a[0]-b[0]),tms}
  }
  for(const m of gen.moves)moves[m.id]={name:m.name,type:m.type,category:m.category,power:m.basePower,accuracy:m.accuracy===true?null:m.accuracy,pp:m.pp,priority:m.priority,desc:m.shortDesc||m.desc}
  // Endure shares Protect's +3 in the generation 3 and 4 games (read from Emerald, FireRed, Gaia's and Storm Silver's own tables); the dex says 4
  if((g.baseGen===3||g.baseGen===4)&&moves.endure)moves.endure={...moves.endure,priority:3}
  for(const k of g.changes.removedMoves??[])delete moves[norm(k)]
  for(const a of gen.abilities)abilities[a.id]={name:a.name,desc:a.shortDesc||a.desc}
  for(const[k,c]of Object.entries(g.changes.moves)){const id=norm(k);moves[id]={...(moves[id]??fromAny(id)),...c,changed:Object.keys(c)}}
  for(const[k,c]of Object.entries(g.changes.abilities)){const id=norm(k);abilities[id]={name:abilities[id]?.name??k,...c,changed:true}}
  // Hacks also keep Pokemon that the official games of that generation left out
  const base=Dex.forGen(g.baseGen),fromDex=id=>{const s=base.species.get(id).exists?base.species.get(id):Dex.species.get(id);if(!s.exists||s.num<=0)return;const t=s.types.filter(t=>types.includes(t)),a=[s.abilities[0],s.abilities[1],g.mechanics.hiddenAbilities?s.abilities.H:null].filter(x=>x&&x!=='No Ability');return{name:s.name,num:s.num,types:t.length?t:['Normal'],stats:s.baseStats,slots:a.length?[a]:[],evos:(s.evos??[]).map(e=>({to:norm(e),how:evoText(Dex.species.get(e))})),learnset:[]}}
  for(const[k,c]of Object.entries(g.changes.species)){
    const id=norm(k),b=species[id]??fromDex(id)??{name:c.name,num:c.num??0,types:['Normal'],stats:{hp:0,atk:0,def:0,spa:0,spd:0,spe:0},slots:[],evos:[],learnset:[]}
    species[id]={...b,name:c.name??b.name,num:c.num??b.num,types:c.types??b.types,stats:{...b.stats,...c.baseStats},slots:c.abilitySlots??b.slots,
      evos:c.evolutions?.map(e=>({to:norm(e.to),how:e.how}))??b.evos,learnset:c.learnset?.map(l=>[l.level,norm(l.move)])??b.learnset,...(c.tms?{tms:c.tms.map(norm)}:{}),changed:Object.keys(c)}
  }
  // Hacks use moves, abilities and Pokemon newer than their base game: take those from the current games unless the hack says otherwise
  const need=[...g.bosses.flatMap(b=>b.variants.flatMap(v=>v.team))],removed=new Set((g.changes.removedMoves??[]).map(norm))
  // Games without a fixed map keep their Pokemon and TMs in `pools`
  const inPools=re=>Object.entries(g.pools??{}).filter(([k])=>re.test(k)).flatMap(([,v])=>v),pooled=inPools(/^(wild:|legendary$)/)
  for(const id of [...need.map(m=>m.species),...g.areas.flatMap(a=>a.pools.flatMap(p=>p.mons.map(m=>m.species))),...pooled].map(norm))if(!species[id]){const s=fromDex(id);if(s)species[id]=s}
  for(const id of [...need.flatMap(m=>m.moves),...g.items.map(i=>i.move).filter(Boolean),...inPools(/^tm$/).map(t=>t.split(':')[1]),...Object.values(species).flatMap(s=>[...s.learnset.map(l=>l[1]),...(s.tms??[])])].map(norm))if(!moves[id]&&!removed.has(id)){const m=fromAny(id);if(m.name)moves[id]=m}
  for(const id of [...need.flatMap(m=>m.abilities),...Object.values(species).flatMap(s=>s.slots.flat())].map(norm))if(!abilities[id]){const a=Dex.abilities.get(id);if(a.exists)abilities[a.id]={name:a.name,desc:a.shortDesc||a.desc}}
  const{changes,...rest}=g
  return{...rest,dex:{species,moves,abilities,chart,types}}
}
function fromAny(id){const m=Dex.moves.get(id);return m.exists?{name:m.name,type:m.type,category:m.category,power:m.basePower,accuracy:m.accuracy===true?null:m.accuracy,pp:m.pp,priority:m.priority,desc:m.shortDesc}:{}}
function evoText(s){if(s.evoLevel)return`Level ${s.evoLevel}`;if(s.evoItem)return s.evoItem;if(s.evoType==='trade')return'Trade';if(s.evoType==='levelFriendship')return'Friendship';if(s.evoMove)return`Knows ${s.evoMove}`;return s.evoCondition||'Special'}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const out='static/games';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true})
  const index=[],dirs=['data/games',...process.argv.slice(2)]
  for(const d of dirs)for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.json')).sort()){
    const g=JSON.parse(fs.readFileSync(path.join(d,f),'utf8')),{err}=validate(g)
    if(err.length){console.error(f,err.join('\n'));process.exit(1)}
    fs.writeFileSync(`${out}/${g.id}.json`,JSON.stringify(await resolve(g)))
    index.push({id:g.id,title:g.title,region:g.region,platform:g.platform,gameVersion:g.gameVersion})
  }
  fs.writeFileSync(`${out}/index.json`,JSON.stringify(index));console.log('built',index.map(i=>i.id).join(', ')||'(no games)')
}
