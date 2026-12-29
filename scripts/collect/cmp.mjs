// cross-check: documented type changes against the types dumped from the ROM
import fs from 'node:fs'; import {SRC,readBackup,diffMoves,diffSpecies,problems} from './lib.mjs'
const [,,f,gen]=process.argv; const b=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/'+f+'.js')
const s=diffSpecies(b.poks,+gen,{learnsets:false}),m=diffMoves(b.moves,+gen)
console.log('species with type diffs',Object.entries(s).filter(([,c])=>c.types).map(([k,c])=>k+':'+c.types.join('/')).join(' '))
console.log('abil diffs',Object.values(s).filter(c=>c.abilitySlots).length,'stat diffs',Object.values(s).filter(c=>c.baseStats).length)
console.log('move type diffs',Object.entries(m).filter(([,c])=>c.type||c.category).map(([k,c])=>k+':'+(c.type??'')+(c.category??'')).join(' '))
console.log('moves',JSON.stringify(m).slice(0,3500)); console.log(new Set(problems))
