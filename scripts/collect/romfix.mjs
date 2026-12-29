// Corrects a game file's types, stats, abilities and moves from the tables read out of the game itself.
// node scripts/collect/romfix.mjs <folder with the rom tables>
import fs from 'node:fs'
import {Dex} from '@pkmn/dex'
import {norm} from '../build-data.mjs'
import {compare} from './romcheck.mjs'
import {write} from './lib.mjs'
const DIR=process.argv[2]
const note={label:'The game file itself',url:'https://github.com/groyper88/Nuzlocke-Tracker/blob/main/docs/live-link.md'}
const NOMOVE=/^(hiddenpower|endure|spitup|curse|mirrormove|worryseed|prismaticlaser)$/
const PLAN={
  'emerald-kaizo':{ids:['emerald-kaizo']},'run-and-bun':{ids:['run-and-bun'],ab:()=>true},'inclement-emerald':{ids:['inclement-emerald']},
  'emerald-seaglass':{ids:['emerald-seaglass'],ab:()=>true},
  'radical-red':{ids:['radical-red','radical-red-hardcore'],ab:k=>/^pumpkaboo/.test(k)},   // the rest are second names of the same ability
  gaia:{ids:['gaia'],skip:/^(meowstic-f|diancie-mega)$/,ab:()=>true},
  'unbound-vanilla':{ids:['unbound-vanilla','unbound-difficult','unbound-expert','unbound-insane'],skip:/^zygarde-10$/,ab:k=>/^(tirtouga|carracosta|pumpkaboo|gourgeist)/.test(k)},
  'elite-redux':{ids:['elite-redux'],ab:()=>true,four:true,version:'2.65 beta 2'}}
for(const[f,p]of Object.entries(PLAN)){const t=JSON.parse(fs.readFileSync(`${DIR}/${f}.json`));for(const id of p.ids){
  const g=JSON.parse(fs.readFileSync(`data/games/${id}.json`)),o=await compare(g,t),C=g.changes,key=(set,k)=>Object.keys(set).find(x=>norm(x)===norm(k))??k
  const old=structuredClone(C.species),n={}
  // the hack's own abilities: keep the spelling the file already uses
  const names=Object.fromEntries([...Object.keys(C.abilities),...Object.values(C.species).flatMap(s=>(s.abilitySlots??[]).flat())].map(x=>[norm(x),x])),name=x=>names[norm(x)]??(Dex.abilities.get(x).exists?Dex.abilities.get(x).name:x.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '))
  const sp=(k,fn)=>{if(p.skip?.test(k))return;fn(C.species[key(C.species,k)]??={})}
  for(const[k,,r]of o.types)sp(k,c=>{c.types=[...new Set(r)];n.types=(n.types??0)+1})
  for(const[k,d]of o.stats)sp(k,c=>{c.baseStats={...c.baseStats,...Object.fromEntries(Object.entries(d).map(([a,b])=>[a,b[1]]))};n.stats=(n.stats??0)+1})
  const slots={}
  if(p.ab)for(const[k,,r]of o.abilities)if(p.ab(k)&&r.length)sp(k,c=>{const a=r.map(name)
    c.abilitySlots=p.four?[[...new Set(a.slice(0,-3))],...a.slice(-3).map(x=>[x])]:[a];slots[norm(k)]=[old[key(old,k)]?.abilitySlots,c.abilitySlots];n.abilities=(n.abilities??0)+1})
  for(const[k,d]of o.moves){if(!p.four&&NOMOVE.test(norm(k)))continue;const c=C.moves[key(C.moves,k)]??={};for(const[a,b]of Object.entries(d)){c[a]=b[1]}n.moves=(n.moves??0)+1}
  // four abilities at once: a trainer's Pokemon keeps its chosen slot, the three fixed abilities follow the species
  if(p.four)for(const b of g.bosses)for(const v of b.variants)for(const m of v.team){const s=slots[norm(m.species)];if(!s?.[0])continue
    const i=s[0][0].findIndex(x=>norm(x)===norm(m.abilities[0]));const next=[...(i<0?[m.abilities[0]]:[s[1][0][i]??s[1][0][0]]),...s[1].slice(1).flat()];if(next.join()!==m.abilities.join()){n.team=(n.team??0)+1;m.abilities=next}
    if(i<0)n.oddslot=(n.oddslot??0)+1}
  if(!g.sources.some(s=>s.label===note.label))g.sources.push({...note,note:`Types, base stats, abilities and moves were checked against ${t.version==='2.1.1'?'version 2.1.1':t.version}.`})
  if(p.version){g.gameVersion='2.65 beta 2 for types, stats, abilities and moves; April 2024 source for encounters and teams'}
  console.log(id,JSON.stringify(n));write(g)}}
