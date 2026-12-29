// Adds to data/games/emerald-seaglass.json what version 3.0 itself holds: items on the ground and hidden, learnsets, the teams of the rival and the moves of all
// trainers. Usage: node add_game.mjs <ls.json of learnsets.py> <items.json of items.py>   (after seaglass.mjs)
import fs from 'node:fs'
import {Dex,sp,mv,it,norm,write,problems} from '../lib.mjs'
const G=JSON.parse(fs.readFileSync('data/games/emerald-seaglass.json')),L=JSON.parse(fs.readFileSync(process.argv[2])),X=JSON.parse(fs.readFileSync(process.argv[3])),E=JSON.parse(fs.readFileSync('data/games/emerald.json'))
const ORD=G.splits.map(s=>s.id),k=s=>norm(s.replace(/é/g,'e')),S=G.changes.species,own=new Map(Object.entries(G.changes.moves).filter(([,m])=>m.name).map(([i,m])=>[norm(m.name),i])),M=n=>own.get(norm(n))??mv(n)
// ---- learnsets
const seen=new Set();for(const[i,n]of Object.entries(L.species)){if(!n.trim()||!L.learn[i])continue;const d=Dex.species.get(n);if(!d.exists||seen.has(d.id)){if(!d.exists)problems.push('species '+n);continue}seen.add(d.id);(S[sp(n)]??={}).learnset=L.learn[i].map(([level,m])=>({move:M(m),level}))}
const last4=(id,l)=>{const r=[];for(const{move,level}of S[id]?.learnset??[]){if(level>l||r.includes(move))continue;r.push(move);if(r.length>4)r.shift()}return r}
// ---- teams
const T=Object.values(L.trainers).map(t=>({...t,team:t.party.map(p=>({n:sp(L.species[p.species]),lv:p.level,item:p.item?it(L.items[p.item]??''):undefined,moves:p.moves.filter(Boolean).map(m=>M(L.moves[m]))}))}))
const same=(t,v)=>t.team.length===v.length&&v.every(m=>t.team.some(p=>p.lv===m.level&&(p.n===m.species||m.species.startsWith(p.n+'-')||p.n.startsWith(m.species+'-'))))
const fresh=(t,m0)=>t.team.map(p=>{const old=m0?.find(m=>m.species===p.n&&m.level===p.lv);return{species:p.n,level:p.lv,abilities:old?.abilities??[],...(p.item?{item:p.item}:{}),moves:p.moves.length?p.moves:last4(p.n,p.lv)}})
// the rival's five fights: May's teams, by the player's starter
const R={'rival-1':['532','535','529'],'rival-2':['768','769','600'],'rival-3':['533','536','530'],'rival-4':['534','537','531'],'rival-5':['665','666','664']},ST=[['grass','Treecko'],['fire','Torchic'],['water','Mudkip']]
for(const b of G.bosses){if(R[b.id]){b.title="Rival, May's teams. Brendan's differ by one or two Pokémon";b.variants=R[b.id].map((id,i)=>({when:'You chose '+ST[i][1],starter:ST[i][0],team:fresh(T[Object.keys(L.trainers).indexOf(id)],b.variants.find(v=>v.starter===ST[i][0])?.team)}));continue}
 for(const v of b.variants){const t=T.find(t=>same(t,v.team)&&norm(t.name)&&norm(b.name).includes(norm(t.name)))??T.find(t=>same(t,v.team));if(!t){console.log('team not in the game',b.id,v.team.map(m=>m.species+m.level).join(' '),'|',T.filter(t=>norm(b.name).startsWith(norm(t.name))&&t.name).slice(0,3).map(t=>t.team.map(p=>p.n+p.lv).join(' ')).join(' / '))
   const z=T.filter(t=>t.name&&norm(b.name).startsWith(norm(t.name))).find(t=>t.team.filter(p=>v.team.some(m=>m.species===p.n&&m.level===p.lv)).length>=2);if(z)v.team=fresh(z,v.team);continue}
  for(const m of v.team)if(!m.moves.length){const p=t.team.find(p=>p.lv===m.level&&m.species.startsWith(p.n.split('-')[0]));m.moves=p?.moves.length?p.moves:last4(m.species,m.level)}}}
if(!G.bosses.some(b=>b.id==='steven')){const t=T[Object.keys(L.trainers).indexOf('804')];G.bosses.push({id:'steven',name:'Steven',title:'Trainer',group:'mini-boss',area:'meteor-falls',split:'postgame',endsSplit:false,variants:[{team:fresh(t)}],confidence:'verified'})}
// ---- items
const left=new Map();for(const i of G.items){const q=i.area+'/'+k(i.item);left.set(q,(left.get(q)??0)+1)}
const has=new Set(X.map(o=>o.area+'/'+k(o.item)));G.items=G.items.filter(i=>{if(i.confidence==='verified')return true;if(!has.has(i.area+'/'+k(i.item)))return false;i.confidence='verified';i.how=i.how.replace('. In original Emerald; not confirmed for Seaglass','');return true})
const tmOf=(n,a)=>E.items.find(i=>i.move&&norm(i.move)===norm(n)&&i.area===a),HAND={'slateport-city/wishingstar':['wattson',[]],'route-107/wishingstar':['winona',['hm-surf','badge-5']],'route-114/energypowder':['flannery',[]],'route-128/heartscale':['tateliza',['hm-surf','badge-5']]}
let n=0;const skip=[];for(const o of X){const q=o.area+'/'+k(o.item);if(left.get(q)>0){left.set(q,left.get(q)-1);continue}if(!['ball','hidden'].includes(o.kind)||/mail$|^key to/i.test(o.item))continue
 let t=o.times;if(!t.length&&o.old){const tm=o.old.match(/^ITEM_(?:TM|HM)_(.+)/),z=tm&&tmOf(tm[1],o.area);if(z)t=[[z.from,z.requires,'']]}
 if(!t.length&&/^0\.(5[7-9]|6[0-4])$/.test(o.map))t=[['wattson',[],'']];if(!t.length&&HAND[q])t=[[...HAND[q],'']]
 if(!t.length){skip.push(`${o.item} ${o.map} ${o.old??''}`);continue}
 t=t.reduce((a,b)=>ORD.indexOf(b[0])>ORD.indexOf(a[0])?b:a);const scuba=/^0\./.test(o.map),tm=/^TM\d/.test(o.item)&&G.items.find(i=>i.item===o.item.toLowerCase())
 G.items.push({item:tm?tm.item:it(o.item),kind:tm?'tm':'item',...(tm?{move:tm.move}:{}),area:o.area,from:t[0],requires:t[1],how:scuba?'On the ground, Scuba Safari':(o.kind==='hidden'?'Hidden':'On the ground')+(t[2].replace(/^(Hidden|On the ground)/,'')),confidence:'verified'});n++}
console.log('added',n,'left out',skip.join('; '));for(const i of G.items)if(!G.areas.some(a=>a.id===i.area)){const a=E.areas.find(a=>a.id===i.area);G.areas.push({id:i.area,name:a?.name??i.area,pools:[]})}
G.sources=G.sources.filter(s=>!/3\.0 itself/.test(s.label));G.sources.push({label:'Pokémon Emerald Seaglass 3.0 itself',note:'Items on every map, learnsets, teams and moves. The split of an item is that of the same spot in Emerald'})
write(G)
