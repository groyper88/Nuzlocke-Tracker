// Unbound on Expert: everything from the Difficult file, with the boss teams of the original tracker's Expert list.
// Fights that list leaves out (most Mega Trainers and gang bosses) are left out here too. Usage: node scripts/collect/unbound_expert.mjs
import fs from 'node:fs'
const L=(m,s)=>JSON.parse(fs.readFileSync(`data/original/league/unbound${m}.${s}.json`,'utf8'))
const g=JSON.parse(fs.readFileSync('data/games/unbound-difficult.json','utf8')),n=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/mega$/,'')
const S=['fire','water','grass'],base=L('','fire'),exp=Object.fromEntries(S.map(s=>[s,L('_exp',s)]))
const low=s=>s.toLowerCase().replace(/['’.:]/g,'').trim().replace(/ /g,'-')
const mon=p=>({species:p.name,level:+p.level,abilities:[p.ability?.name].filter(Boolean),...(p.held?.name?{item:low(p.held.name)}:{}),...(p.nature?{nature:p.nature}:{}),moves:p.moves.map(m=>low(m.name)),
  ...(p.evs?{evs:Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,p.evs[i]??0]))}:{})})
const used=new Set(),skipped=[]
g.bosses=g.bosses.flatMap(b=>{
  // The Difficult teams match the original's Difficult list, which shares its keys with the Expert one
  const t=(b.variants.find(v=>v.starter==='fire')??b.variants[0]).team,set=new Set(t.map(m=>n(m.species)))
  let best=[0];for(const[k,o]of Object.entries(base)){const h=o.pokemon.filter(p=>set.has(n(p.name))).length/Math.max(set.size,o.pokemon.length);if(h>best[0]&&n(o.name).includes(n(b.name).split(' ')[0]))best=[h,k]}
  const k=best[1];if(!k||best[0]<.6||used.has(k)||!exp.fire[k+'_exp']){skipped.push(b.name);return[]}
  used.add(k);const teams=S.map(s=>exp[s][k+'_exp'].pokemon.map(mon)),same=teams.every(x=>JSON.stringify(x)===JSON.stringify(teams[0]))
  return[{...b,variants:same?[{team:teams[0]}]:S.map((s,i)=>({when:b.variants.find(v=>v.starter===s)?.when??s,starter:s,team:teams[i]}))}]})
g.gameVersion=g.gameVersion.replace('Difficult','Expert')
Object.assign(g,{id:'unbound-expert',title:'Unbound (Expert)'});delete g.replaces
g.sources.push({label:'nuzlocke.app, Unbound Expert teams',url:'https://github.com/Bassel-T/nuzlocke.app',note:'Boss teams on Expert. Fights that list leaves out are missing.'})
fs.writeFileSync('data/games/unbound-expert.json',JSON.stringify(g))
console.log(g.bosses.length,'bosses, no Expert team for',skipped.join(', '),'| unused',Object.keys(base).filter(k=>!used.has(k)))
