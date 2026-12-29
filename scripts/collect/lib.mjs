import fs from 'node:fs'
import { Dex } from '@pkmn/dex'
export { Dex }
export const HOME=process.env.HOME
export const SRC=HOME+'/src/r/'
export const norm=s=>String(s).toLowerCase().replace(/♀/g,'f').replace(/♂/g,'m').replace(/é/g,'e').replace(/[^a-z0-9]/g,'')
export const kebab=s=>String(s).replace(/♀/g,'-F').replace(/♂/g,'-M').replace(/é/g,'e').replace(/['’.:]/g,'').trim().replace(/[\s_]+/g,'-').replace(/-+/g,'-').toLowerCase()
const ALIAS={faintattack:'Feint Attack',vicegrip:'Vise Grip',hijumpkick:'High Jump Kick',smellingsalt:'Smelling Salts',compoundeyes:'Compound Eyes',lightningrod:'Lightning Rod',selfdestruct:'Self-Destruct',softboiled:'Soft-Boiled',doubleslap:'Double Slap'}
export const readBackup=f=>{ // data file is "backup_data = {json}": parsed as data, never executed
  const s=fs.readFileSync(f,'utf8'); let d=0,i=s.indexOf('{'),q=false,j=i
  for(;j<s.length;j++){const c=s[j]; if(q){if(c==='\\')j++;else if(c==='"')q=false;continue} if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&--d===0)break}
  return JSON.parse(s.slice(i,j+1))}
export const problems=[]
export const sp=name=>{let n=norm(name).replace(/forme?$/,''); let s=Dex.species.get(n); if(!s.exists)s=Dex.species.get(name); if(!s.exists){problems.push('species? '+name);return kebab(name)} return kebab(s.name)}
export const mv=name=>{let n=norm(name); let m=Dex.moves.get(ALIAS[n]??n); if(!m.exists){problems.push('move? '+name);return kebab(name)} return kebab(m.name)}
export const ab=name=>{const a=Dex.abilities.get(ALIAS[norm(name)]??norm(name)); if(!a.exists)problems.push('ability? '+name); return a.exists?a.name:name}
const cap=s=>s[0].toUpperCase()+s.slice(1)
/** Diff ROM-dumped species/moves against a base generation. */
export function diffMoves(dump,gen,fairy=true){
  const D=Dex.forGen(gen),out={}
  for(const [name,m] of Object.entries(dump)){
    const id=norm(name); const b=D.moves.get(ALIAS[id]??id); if(!b.exists||id==='nomove'||id==='none'){ if(!/^(none|-+)$/i.test(name)&&name)problems.push('move dump? '+name);continue}
    const c={},acc=m.acc??m.accuracy
    if(m.type&&m.type!==b.type&&!b.name.startsWith('Hidden Power'))c.type=m.type
    if(m.category&&m.category!==b.category&&(gen>3))c.category=m.category
    if(m.basePower>1&&m.basePower!==b.basePower)c.power=m.basePower
    const ba=b.accuracy===true?null:b.accuracy
    if(typeof acc==='number'&&acc>0&&acc<=100&&ba!==null&&acc!==ba)c.accuracy=acc
    if(m.pp&&m.pp!==b.pp)c.pp=m.pp
    if(Object.keys(c).length)out[kebab(b.name)]=c
  }
  return out}
const S={hp:'hp',at:'atk',df:'def',sa:'spa',sd:'spd',sp:'spe'}
export function diffSpecies(poks,gen,{learnsets=true}={}){
  const D=Dex.forGen(gen),out={}
  for(const [name,p] of Object.entries(poks)){
    const b=D.species.get(norm(name)); if(!b.exists){problems.push('species dump? '+name);continue}
    const c={}, ty=[...new Set(p.types)]
    if(ty.join()!==b.types.join())c.types=ty
    const bs={};for(const k in S)if(p.bs?.[k]!=null&&p.bs[k]!==b.baseStats[S[k]])bs[S[k]]=p.bs[k]
    if(Object.keys(bs).length)c.baseStats=bs
    const A=[...new Set((Array.isArray(p.abilities)?p.abilities:Object.values(p.abilities??{})).filter(a=>a&&!/^(none|-)$/i.test(a)).map(ab))]
    const B=Object.entries(b.abilities).filter(([k])=>k!=='S'&&(k!=='H')).map(([,v])=>v)
    if(A.length&&[...A].sort().join()!==[...B].sort().join())c.abilitySlots=[A]
    if(learnsets&&p.learnset_info?.learnset?.length)c.learnset=p.learnset_info.learnset.filter(l=>l[1]&&!/^(none|-)$/i.test(l[1])).map(([level,m])=>({move:mv(m),level}))
    if(learnsets&&p.learnset_info?.tms?.length)c.tms=[...new Set(p.learnset_info.tms.map(mv))]
    if(Object.keys(c).length)out[kebab(b.name)]=c
  }
  return out}
const one=x=>JSON.stringify(x)
const fmt=g=>'{\n'+Object.entries(g).map(([k,v])=>one(k)+': '+(Array.isArray(v)&&v.length?'[\n '+v.map(one).join(',\n ')+'\n]':k==='changes'?'{\n'+Object.entries(v).map(([a,b])=>' '+one(a)+': {'+(Object.keys(b).length?'\n  '+Object.entries(b).map(([x,y])=>one(x)+': '+one(y)).join(',\n  ')+'\n ':'')+'}').join(',\n')+'\n}':one(v))).join(',\n')+'\n}'
export const write=(g,extra=[])=>{fs.mkdirSync('/home/user/nuzlocke-tracker/data/games',{recursive:true});fs.writeFileSync(`/home/user/nuzlocke-tracker/data/games/${g.id}.json`,fmt(g)+'\n')
  console.log(g.id,'areas',g.areas.length,'pools',g.areas.reduce((a,x)=>a+x.pools.length,0),'unverified',g.areas.flatMap(a=>a.pools).filter(p=>p.confidence!=='verified').length,'items',g.items.length,'unv',g.items.filter(i=>i.confidence!=='verified').length,'bosses',g.bosses.length,'sp',Object.keys(g.changes.species).length,'mv',Object.keys(g.changes.moves).length)
  console.log('problems',[...new Set(problems)].slice(0,14))}
/** Item slug, using the modern spelling when the item is known (DeepSeaTooth -> deep-sea-tooth). */
export const it=name=>{const i=Dex.items.get(norm(name));return i.exists?kebab(i.name):kebab(name)}
