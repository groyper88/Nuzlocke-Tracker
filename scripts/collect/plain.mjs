// Differences from the base generation, for hacks whose data is already in plain tables (names, not constants)
import {Dex,norm,kebab,problems} from './lib.mjs'
const B=['hp','atk','def','spa','spd','spe']
const AL={faintattack:'feintattack',vicegrip:'visegrip',hijumpkick:'highjumpkick',smellingsalt:'smellingsalts',compoundeyes:'compoundeyes'}
export const mon=n=>{const s=Dex.species.get(norm(n));return s.exists&&s.num>0&&s.isNonstandard!=='CAP'?kebab(s.name):kebab(n).replace(/[^a-z0-9-]/g,'')}
export const move=n=>{const m=Dex.moves.get(AL[norm(n)]??norm(n));return m.exists?kebab(m.name):kebab(n).replace(/[^a-z0-9-]/g,'')}
const ABL={neutralizegas:'neutralizinggas',electromrphosis:'electromorphosis'}
export const abil=n=>{n=n.trim();const a=Dex.abilities.get(ABL[norm(n)]??norm(n));return a.exists?a.name:n}
export const item=n=>{const i=Dex.items.get(norm(n));return i.exists?kebab(i.name):kebab(n).replace(/[^a-z0-9-]/g,'')}
/** species: {name:{types,bs,abilities[],learn[[lv,move]],tms[],evo[{to,how}]}}, moves: {name:{type,category,power,acc,pp,priority,desc}}, abilities: {name:desc} */
export function plainChanges({species={},moves={},abilities={}},gen){const D=Dex.forGen(gen),out={species:{},moves:{},abilities:{}}
  for(const[n,m]of Object.entries(moves)){const id=move(n),q=D.moves.get(norm(id)).exists?D.moves.get(norm(id)):Dex.moves.get(norm(id)),o={}
    if(!q.exists)Object.assign(o,{name:n,type:m.type,category:m.category,power:m.power>1?m.power:0,accuracy:m.acc||null,pp:m.pp,priority:m.priority||0,desc:m.desc??''})
    else{if(q.isZ||q.isMax)continue;if(m.type&&m.type!==q.type)o.type=m.type;if(m.category&&m.category!==q.category)o.category=m.category;if(m.power>1&&m.power!==q.basePower&&!/^Hidden Power/.test(q.name))o.power=m.power
      const ba=q.accuracy===true?0:q.accuracy;if(m.acc!=null&&(m.acc||0)!==ba)o.accuracy=m.acc||null;if(m.pp&&m.pp!==q.pp)o.pp=m.pp;if(m.priority!=null&&m.priority!==q.priority)o.priority=m.priority}
    if(Object.keys(o).length)out.moves[id]=o}
  const seen=new Set()
  for(const[n,s]of Object.entries(species)){const id=mon(n),b=D.species.get(norm(id)),L=Dex.species.get(norm(id)),o={},full=!b.exists||b.num<=0||(b.tier==='Illegal'&&false)
    if(!b.exists){o.name=L.exists?L.name:n;o.num=L.exists?L.num:0}
    if(full||[...s.types].sort().join()!==[...b.types].sort().join())o.types=s.types
    const bs={};B.forEach(k=>{if(full||s.bs[k]!==b.baseStats[k])bs[k]=s.bs[k]});if(Object.keys(bs).length)o.baseStats=bs
    const A=[...new Set((s.abilities??[]).filter(Boolean).map(abil))];A.forEach(a=>seen.add(a));if(A.length&&(full||[...A].sort().join()!==Object.entries(b.abilities).filter(([q])=>q!=='S').map(x=>x[1]).sort().join()))o.abilitySlots=[A]
    if(s.learn?.length)o.learnset=s.learn.map(([level,m])=>({move:move(m),level}));if(s.tms?.length)o.tms=[...new Set(s.tms.map(move))];if(s.evo?.length)o.evolutions=s.evo.map(e=>({to:mon(e.to),how:e.how}))
    if(Object.keys(o).length)out.species[id]=o}
  for(const[n,d]of Object.entries(abilities))if(!Dex.abilities.get(norm(n)).exists&&seen.has(n.trim())&&d)out.abilities[n.trim()]={desc:d}
  return out}
