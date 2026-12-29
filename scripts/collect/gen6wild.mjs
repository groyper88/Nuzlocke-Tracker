// Wild pools of a generation 6 game from pkhex_dump.py output. rates: PokeAPI encounter_slots (12 grass slots, 5 surf, 3 per rod, 5 rock smash, 3 horde groups).
import fs from 'node:fs'
import {HOME,Dex,kebab} from './lib.mjs'
export const GRASS=[10,10,10,10,10,10,10,10,10,5,4,1],FIVE=[50,30,15,4,1],ROD=[60,35,5],HORDE=[60,35,5]
const BASE={};for(const s of Dex.species.all())if(!s.forme&&s.num>0)BASE[s.num]??=s
export const nameOf=n=>kebab(BASE[n].name)
export const load=g=>JSON.parse(fs.readFileSync(`${HOME}/work/pk/${g}.json`,'utf8'))
export function sum(slots,rates){const o={};slots.forEach(([n,,lo,hi],i)=>{if(!n)return;const k=nameOf(n),e=o[k]??={species:k,rate:rates?0:null,min:lo,max:hi};if(rates)e.rate+=rates[i];e.min=Math.min(e.min,lo);e.max=Math.max(e.max,hi)});return Object.values(o).sort((a,b)=>b.rate-a.rate)}
export const hordes=s=>sum([0,5,10].map(i=>s[i]).filter(Boolean),HORDE)
