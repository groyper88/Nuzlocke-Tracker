import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Dex } from '@pkmn/dex'
const TYPES=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy']
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'')
export function validate(g){
  const err=[],warn=[]
  const e=m=>err.push(m)
  if(g.format!==1)e('format must be 1')
  for(const k of ['id','title','region','platform','baseGen','gameVersion','mechanics','run','splits','areas','items','bosses','changes','sources'])if(g[k]===undefined)e(`missing ${k}`)
  if(err.length)return{err,warn}
  const idx=new Map(g.splits.map((s,i)=>[s.id,i]))
  if(idx.size!==g.splits.length)e('duplicate split id')
  const avail=new Map()
  const add=(f,i)=>{if(!avail.has(f)||avail.get(f)>i)avail.set(f,i)}
  g.splits.forEach((s,i)=>{s.grantsDuring.forEach(f=>add(f,i));s.grantsOnClear.forEach(f=>add(f,i+1))})
  const gate=(where,o)=>{
    if(!idx.has(o.from))return e(`${where}: unknown split "${o.from}"`)
    if(o.until&&!idx.has(o.until))e(`${where}: unknown until "${o.until}"`)
    if(o.until&&idx.get(o.until)<idx.get(o.from))e(`${where}: until is before from`)
    for(const r of o.requires??[]){
      if(!avail.has(r))e(`${where}: nothing grants "${r}"`)
      else if(avail.get(r)>idx.get(o.from))e(`${where}: listed in "${o.from}" but needs "${r}", first available in "${g.splits[avail.get(r)]?.id??'after the last split'}"`)
    }
    if(!['verified','unverified'].includes(o.confidence))e(`${where}: confidence missing`)
  }
  const sp=new Set(Object.keys(g.changes.species).map(norm)),mv=new Set(Object.keys(g.changes.moves).map(norm)),gone=new Set((g.changes.removedMoves??[]).map(norm))
  const species=(w,s)=>{if(!sp.has(norm(s))&&!Dex.species.get(s).exists)e(`${w}: unknown species "${s}"`)}
  const move=(w,m)=>{if(gone.has(norm(m)))e(`${w}: move "${m}" was removed from this game`);if(!mv.has(norm(m))&&!Dex.moves.get(m).exists)e(`${w}: unknown move "${m}"`)}
  const areas=new Set()
  for(const a of g.areas){
    if(areas.has(a.id))e(`duplicate area ${a.id}`);areas.add(a.id)
    if(!a.pools.length)warn.push(`area ${a.id} has no pools`)
    for(const p of a.pools){const w=`area ${a.id}/${p.method}`;gate(w,p);p.mons.forEach(m=>species(w,m.species))
      const t=p.mons.reduce((x,m)=>x+(m.rate??0),0);if(t>100.5&&!p.mons.some(m=>m.time))warn.push(`${w}: rates add to ${t}`)}
  }
  const bosses=new Set(g.bosses.map(b=>b.id))
  g.items.forEach(i=>{gate(`item ${i.item} @ ${i.area}`,i);if(['tm','hm','tutor'].includes(i.kind)){if(!i.move)e(`${i.item}: ${i.kind} without move`);else move(i.item,i.move)}})
  for(const b of g.bosses){if(!idx.has(b.split))e(`boss ${b.id}: unknown split`)
    for(const v of b.variants)for(const m of v.team){species(`boss ${b.id}`,m.species);m.moves.forEach(x=>move(`boss ${b.id}`,x))
      if(m.abilities.length>g.mechanics.activeAbilities)e(`boss ${b.id} ${m.species}: too many abilities`)}}
  for(const s of g.splits)if(s.boss&&!bosses.has(s.boss))e(`split ${s.id}: unknown boss ${s.boss}`)
  const ty=(w,t)=>{if(!TYPES.includes(t)&&t!=='???')e(`${w}: bad type ${t}`);if(t==='Fairy'&&!g.mechanics.fairy)e(`${w}: Fairy type in a game without it`)}
  for(const[k,c]of Object.entries(g.changes.species)){c.types?.forEach(t=>ty(k,t));c.learnset?.forEach(l=>move(k,l.move));if(!Dex.species.get(k).exists&&!c.name)e(`${k}: new species needs a name`)
    if(c.abilitySlots&&c.abilitySlots.length>g.mechanics.activeAbilities)e(`${k}: more ability slots than activeAbilities`)}
  for(const[k,c]of Object.entries(g.changes.moves)){if(c.type&&c.type!=='???')ty(k,c.type);if(!Dex.moves.get(k).exists&&!c.name)e(`${k}: new move needs a name`)}
  return{err,warn}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let bad=0
  for(const f of process.argv.slice(2)){const{err,warn}=validate(JSON.parse(fs.readFileSync(f,'utf8')));bad+=err.length
    console.log(`${f}: ${err.length} errors, ${warn.length} warnings`);err.forEach(x=>console.log('  ERROR',x));warn.forEach(x=>console.log('  warn ',x))}
  process.exit(bad?1:0)
}
