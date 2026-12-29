// Adds to data/games/gaia.json what the v3.2 game itself holds: learnsets, the moves of trainers without a set of their own, item balls and hidden items
// that the author's list leaves out. Usage: node add_game.mjs <ls.json of learnsets.py> <fin.json of extra_items.py>   (after gaia.mjs)
import fs from 'node:fs'
import {Dex,sp,mv,it,norm,write,problems} from '../lib.mjs'
const G=JSON.parse(fs.readFileSync('data/games/gaia.json')),L=JSON.parse(fs.readFileSync(process.argv[2])),X=JSON.parse(fs.readFileSync(process.argv[3]))
const own=new Map(Object.entries(G.changes.moves).filter(([,m])=>m.name).map(([id,m])=>[norm(m.name),id]))
const REN={'Drain Kiss':'Draining Kiss','Doll Eyes':'Baby-Doll Eyes','Petal Storm':'Petal Blizzard','Power Punch':'Power-Up Punch',Wobbuffett:'Wobbuffet',Fletchindr:'Fletchinder',Crabominab:'Crabominable'}
const M=n=>own.get(norm(REN[n]??n))??mv(REN[n]??n),S=G.changes.species,byName=new Map(),seen=new Set()
for(const s of Object.values(L.species)){const n=REN[s.name]??s.name,d=Dex.species.get(n);if(!d.exists||seen.has(d.id)){if(!d.exists)problems.push('species '+n);continue}seen.add(d.id);const id=sp(n);if(s.learn.length)(S[id]??={}).learnset=s.learn.map(([level,m])=>({move:M(m),level}));byName.set(id,s)}
const last4=(id,l)=>{const r=[];for(const{move,level}of S[id]?.learnset??[]){if(level>l||r.includes(move))continue;r.push(move);if(r.length>4)r.shift()}return r}
for(const b of G.bosses)for(const v of b.variants)for(const m of v.team){if(m.item&&!Dex.items.get(m.item).exists&&m.species==='slowbro')m.item='slowbronite'
 if(m.moves.length)continue;const t=Object.values(L.trainers).find(t=>norm(t.name)===norm(b.name)&&t.team.length===v.team.length&&t.team.every(p=>v.team.some(q=>q.species===sp(REN[p.n]??p.n)&&q.level===p.lv)));if(!t){problems.push('no trainer '+b.name);continue}
 const p=t.team.find(p=>sp(REN[p.n]??p.n)===m.species);m.moves=p.moves?p.moves.map(M):last4(m.species,m.level)}
const key=i=>i.item+'|'+i.area+'|'+i.how;for(const[a,n,t,from,requires,exact]of X){const i={item:it(n==='ThunderStone'?'Thunder Stone':n),kind:'item',area:a,from,requires,how:(t==='hid'?'Hidden':'Poké Ball')+(exact?'':'. The way there is not worked out, so it is listed as late as anything else here'),confidence:'verified'};G.items.push(i)}
G.sources=G.sources.filter(s=>!/v3\.2 itself/.test(s.label));G.sources.push({label:'Pokémon Gaia v3.2 itself',note:"Learnsets, trainers' moves, and the ground and hidden items the author's list leaves out"})
write(G)
