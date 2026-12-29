// Compares a game file with the tables the live link script read from the game itself.
// node scripts/collect/romcheck.mjs <game id> <rom table json> [--full]
import fs from 'node:fs'
import {resolve,norm} from '../build-data.mjs'
// CFRU games store one ability for several names; the names are chosen per Pokemon, so these are not differences
const TWIN={};for(const l of ['insomnia vitalspirit','dazzling queenlymajesty','hugepower purepower','battlearmor shellarmor','clearbody whitesmoke fullmetalbody','filter solidrock','ironbarbs roughskin','airlock cloudnine','chillingneigh asone grimneigh','minus plus','shielddust frozenmist','receiver powerofalchemy','gooey tanglinghair','hypercutter bigpecks'])for(const x of l.split(' '))TWIN[x]=l.split(' ')[0]
const twin=a=>TWIN[norm(a)]??norm(a)
export const S=['hp','atk','def','spa','spd','spe']
export async function compare(g,t){
  const d=(await resolve(g)).dex,out={types:[],stats:[],abilities:[],moves:[],noSpecies:[],noMove:[]}
  for(const[k,r]of Object.entries(t.species)){const s=d.species[norm(k)];if(!s){out.noSpecies.push(k);continue}
    if([...s.types].sort().join()!==[...new Set(r.types)].sort().join())out.types.push([k,s.types,r.types])
    const df=S.filter(x=>s.stats[x]!==r.baseStats[x]);if(df.length)out.stats.push([k,Object.fromEntries(df.map(x=>[x,[s.stats[x],r.baseStats[x]]]))])
    const a=new Set(s.slots.flat().map(twin)),b=new Set((r.abilities??[]).map(twin));if([...a].sort().join()!==[...b].sort().join())out.abilities.push([k,s.slots,r.abilities])}
  for(const[k,r]of Object.entries(t.moves)){const m=d.moves[norm(k)];if(!m){out.noMove.push(k);continue}
    const c={};if(m.type!==r.type)c.type=[m.type,r.type]
    if(r.category&&m.category!==r.category)c.category=[m.category,r.category]
    if((m.power>1||r.power>1)&&m.power!==r.power)c.power=[m.power,r.power]
    if(m.accuracy&&r.accuracy&&r.accuracy<=100&&m.accuracy!==r.accuracy)c.accuracy=[m.accuracy,r.accuracy]
    if(m.pp!==r.pp)c.pp=[m.pp,r.pp];if((m.priority??0)!==r.priority)c.priority=[m.priority,r.priority]
    if(Object.keys(c).length)out.moves.push([k,c])}
  return out}
if(process.argv[1].endsWith('romcheck.mjs')){
  const g=JSON.parse(fs.readFileSync(`data/games/${process.argv[2]}.json`)),t=JSON.parse(fs.readFileSync(process.argv[3])),o=await compare(g,t),n=process.argv[4]?1e9:12
  console.log('##',process.argv[2])
  for(const[k,v]of Object.entries(o))console.log(' ',k,v.length,v.slice(0,n).map(x=>JSON.stringify(x)).join(' '))}
