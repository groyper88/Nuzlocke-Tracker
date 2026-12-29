// New Generations (FireRed hack by Naglu): built from the author's four documents over FireRed's places and order.
// node scripts/collect/newgen.mjs <folder with the documents>   (after firered.mjs)
import fs from 'node:fs'
import {Dex,SRC,kebab,norm,write,problems,it} from './lib.mjs'
const DIR=process.argv[2]??'/mnt/project-files/new-generations',doc=p=>fs.readFileSync(DIR+'/'+fs.readdirSync(DIR).find(f=>f.startsWith(p)),'utf8').replace(/\r/g,'').replace(/[’`]/g,"'")
const FR=JSON.parse(fs.readFileSync('data/games/firered.json')),D=Dex.forGen(3),log=[]
const lev=(a,b)=>{const p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let q=p[0]++;for(let j=1;j<=b.length;j++){const t=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,q+(a[i-1]!==b[j-1]));q=t}}return p[b.length]}
const names=(list)=>{const m=new Map(list.map(x=>[norm(x.name),x.name]));return m}
const SPEC=names([...D.species.all()].filter(s=>s.num>0&&s.num<=386&&s.exists)),MOVE=names([...D.moves.all()].filter(m=>m.gen<=3&&m.exists)),ITEM=names([...D.items.all()].filter(i=>i.gen<=3)),ABIL=names([...D.abilities.all()].filter(a=>a.gen<=3&&a.gen>0))
const near=(map,s,what)=>{const n=norm(s);if(map.has(n))return map.get(n);let b=null,bd=9;for(const k of map.keys()){const d=lev(n,k);if(d<bd){bd=d;b=k}}if(bd<=Math.max(1,Math.floor(n.length/4))){log.push(`${what}: ${s} -> ${map.get(b)}`);return map.get(b)}problems.push(`${what}? ${s}`);return s}
const FIXS={nidoranm:'Nidoran-M',nidoranf:'Nidoran-F',nidoran:'Nidoran-M',luvdic:'Luvdisc',goelm:'Golem',chimeco:'Chimecho',numel:'Numel',poocyena:'Poochyena'}
const sp=s=>{s=s.trim();const f=FIXS[norm(s)];return kebab(f??near(SPEC,s,'species'))}
// moves the hack adds
const NEW={'bug-slash':{name:'Bug Slash',type:'Bug',power:75,accuracy:100,pp:15,desc:'High critical-hit ratio. 15% chance to poison the target.'},'shadow-rage':{name:'Shadow Rage',type:'Ghost',power:15,accuracy:100,pp:20,desc:'Hits three times, stronger each time: 15, 30, 45.'},'ultra-punch':{name:'Ultra-Punch',type:'Dragon',power:100,accuracy:95,pp:10,desc:'15% chance to freeze, burn or paralyze the target.'}}
const CAT={Normal:1,Fighting:1,Flying:1,Poison:1,Ground:1,Rock:1,Bug:1,Ghost:1,Steel:1}
for(const m of Object.values(NEW))m.category=CAT[m.type]?'Physical':'Special'
const LATER=[['Dark Pulse'],['Head Smash'],['Roost'],['Power-Up Punch'],['Metal Burst']]
for(const n of['Bug Slash','Shadow Rage','Ultra-Punch'])MOVE.set(norm(n),n);for(const[n]of LATER)MOVE.set(norm(n),n)
const HP=/^hidden\s*power\s+(\w+)$/i,mvId=s=>{s=s.trim();const h=s.match(HP);if(h)return'hidden-power-'+h[1].toLowerCase();const F={strenght:'Strength',aeriaanace:'Aerial Ace',waterpurse:'Water Pulse',thuinderbolt:'Thunderbolt',swordsdance:'Swords Dance',hijumpkick:'High Jump Kick',psychup:'Psych Up',faintattack:'Feint Attack',selfdestruct:'Self-Destruct',extremespeed:'Extreme Speed',poisonpowder:'Poison Powder'};return kebab(near(MOVE,F[norm(s)]??s,'move'))}
const itemId=s=>{const F={balckglasses:'Black Glasses',brightpowder:'Bright Powder',brightpwder:'Bright Powder',strenght:''};s=s.replace(/lum: berry/i,'Lum Berry');return it(near(ITEM,F[norm(s)]??s,'item'))}
// ---- encounters
const LINE=/^(.*?)\s*-\s*(\d+)\s*%\s*$/,AREA={'viridan-forest':'viridian-forest','long-cave':'digletts-cave','safari-zone-1':'safari-zone','seafom-islands':'seafoam-islands'},EXTRA={'digletts-cave':'the list calls it "Long Cave"'}
const FLOOR={'mt-moon':'1F','rock-tunnel':'1F','pokemon-mansion':'1F','pokemon-tower':'3F','victory-road':'1F','cerulean-cave':'1F','safari-zone':'Center'}
const enc=[];{let cur=null,rod=null
 for(let l of doc('1f6o').split('\n')){l=l.trim();if(!l)continue
  const r=l.match(/^(Old|Good|Super) Rod$/i);if(r){rod=r[1].toLowerCase()+'-rod';enc.push({...cur,method:rod,mons:[]});continue}
  const m=l.match(LINE);if(!m){const h=l.match(/^(.+?)\s*(\((.*)\))?\s*(all level 1)?$/);let id=kebab(h[1]);id=AREA[id]??id;cur={area:id,name:h[1],paren:h[3]??'',method:/surf/i.test(h[3])?'surf':/fish/i.test(h[3])?'rod':'walk',one:/all level 1/.test(l)};if(cur.method!=='rod')enc.push({...cur,mons:[]});continue}
  const e=enc.at(-1);const slots=m[1].split(',').map(s=>s.trim()).filter(Boolean),rate=+m[2]
  for(const s of slots){const q=s.match(/^(.+?)\s*(\d+)?(?:\s*\/\s*(\d+))?$/);let a=q[2]?+q[2]:null,b=q[3]?+q[3]:a;if(cur.one&&a===null)a=b=1;const n=q[1].replace(/\s+/g,' ');e.mons.push({species:sp(n),rate,min:a,max:b})}}}
const S=FR.splits.map(s=>s.id),early=(a,b)=>!a?b:!b?a:S.indexOf(a)<=S.indexOf(b)?a:b,late=(a,b)=>S.indexOf(a)>=S.indexOf(b)?a:b
const merge=ms=>{const o=[];for(const m of ms){const x=o.find(y=>y.species===m.species);if(!x)o.push({...m});else{x.rate+=m.rate;x.min=Math.min(x.min??m.min,m.min??x.min);x.max=Math.max(x.max??m.max,m.max??x.max)}}return o.sort((a,b)=>b.rate-a.rate)}
const areas=FR.areas.map(a=>({...a,pools:a.pools.map(p=>({...p}))})),by=id=>areas.find(a=>a.id===id)
const TOWN={'indigo-plateau':'league','lavender-town':'erika','cinnabar-island':'blaine'}
const open=id=>TOWN[id]??[...FR.items.filter(i=>i.area===id).map(i=>i.from),...(FR.areas.find(a=>a.id===id)?.pools??[]).map(p=>p.from)].reduce((a,b)=>early(a,b),null)
const done=new Set()
for(const e of enc){if(!e.mons.length){problems.push('empty '+e.area);continue}const a=by(e.area);if(!a){problems.push('area? '+e.area);continue}
 const sum=e.mons.reduce((x,m)=>x+m.rate,0);if(sum!==100)log.push(`rates ${e.name} ${e.method}: ${sum}`)
 const old=a.pools.filter(p=>p.method===e.method),fl=FLOOR[e.area]??(e.area==='seafoam-islands'?(/entrance/i.test(e.paren)?'1F':'rest'):null)
 let from,req,note
 if(e.method==='walk'){const q=old.filter(p=>!fl||(fl==='rest'?p.note!=='1F':(p.note??'').split(', ').includes(fl)));from=q.map(p=>p.from).reduce((x,y)=>early(x,y),null)??open(e.area);req=q[0]?.requires??[]
  if(fl==='rest')a.pools=a.pools.filter(p=>!q.includes(p));else if(fl){for(const p of q){const rest=(p.note??'').split(', ').filter(x=>x!==fl);if(rest.length)p.note=rest.join(', ');else a.pools=a.pools.filter(x=>x!==p)}}else a.pools=a.pools.filter(p=>!q.includes(p))
  note=fl==='rest'?'Floors below the entrance':fl}
 else{from=old.map(p=>p.from).reduce((x,y)=>early(x,y),null);req=old[0]?.requires??[];if(!from){const like=FR.areas.flatMap(x=>x.pools).filter(p=>p.method===e.method);from=late(open(e.area),like.map(p=>p.from).reduce((x,y)=>early(x,y)));req=like[0].requires}a.pools=a.pools.filter(p=>!old.includes(p))}
 if(!from)problems.push('no split '+e.area)
 const pool={method:e.method,from,requires:req,mons:merge(e.mons),confidence:EXTRA[e.area]?'unverified':'verified',...(note||EXTRA[e.area]?{note:[note,EXTRA[e.area]].filter(Boolean).join(', ')}:{})};a.pools.unshift(pool);done.add(pool);a.doc=true}
const VAN=new Set(['mt-moon','rock-tunnel','pokemon-mansion','pokemon-tower','victory-road'])
for(const a of areas)for(const p of a.pools)if(!done.has(p)&&!(VAN.has(a.id)&&p.method==='walk')){p.confidence='unverified';p.note=[p.note,"as in FireRed; the author's list does not say"].filter(Boolean).join(', ')}
{const a=by('pallet-town');a.pools=a.pools.filter(p=>p.method!=='starter');a.pools.unshift({method:'starter',from:'brock',requires:[],separateCatch:true,mons:['rattata','sentret','zigzagoon'].map(s=>({species:s,rate:null,min:5,max:5})),confidence:'verified'})}
for(const a of areas){delete a.doc;const o=['starter','walk','surf','old-rod','good-rod','super-rod'];a.pools.sort((x,y)=>S.indexOf(x.from)-S.indexOf(y.from)||(o.indexOf(x.method)+1||9)-(o.indexOf(y.method)+1||9))}
// ---- items: FireRed's, since the author published no list
const items=FR.items.filter(i=>i.item!=='tm46').map(i=>({...i,confidence:'unverified',how:i.how+". FireRed's place; the author published no item list"}))
const moves={},removed=[...doc('14tB').matchAll(/^\s*-\s*([^:\n]+):\s*removed from the game/gim)].map(m=>mvId(m[1]))
// ---- species
const species={},abOf={}
for(const b of doc('1gYt').split(/_{20,}/)){const L=b.trim().split('\n').map(l=>l.trim()).filter(Boolean);if(L.length<2)continue
 const h=L[0].match(/^(.+?)\s*\(([^)]*)\)/);if(!h){log.push('block '+L[0].slice(0,60));continue}
 const id=sp(h[1]),s=D.species.get(id),o={};const T=h[2].replace('Water Poison','Water/Poison').split(/[\/,]/).map(t=>t.trim()).filter(Boolean).map(t=>{t=t[0].toUpperCase()+t.slice(1).toLowerCase();const x={Fighing:'Fighting',Eletric:'Electric',Physic:'Psychic',Pyschic:'Psychic'}[t]??t;if(!D.types.get(x).exists)problems.push('type? '+h[1]+' '+t);return x})
 const A=b.match(/Abilit(?:ies|y)\s*:\s*(.+)/i);const al=A?A[1].split(/,|\/| and /).map(x=>x.replace(/\(.*?\)/g,'').replace(/\.$/,'').trim()).filter(Boolean).map(x=>x==='Cacophony'?x:near(ABIL,x,'ability')):null
 if(T.join()!==s.types.join())o.types=T
 if(al){abOf[id]=al;if(al.join()!==[s.abilities[0],s.abilities[1]].filter(Boolean).join())o.abilitySlots=[al]}
 const N=b.match(/New stats?\s*:?\s*([\d\s]+)/i);if(N){const n=N[1].trim().split(/\s+/).map(Number);if(n.length>=6){const st={hp:n[0],atk:n[1],def:n[2],spa:n[3],spd:n[4],spe:n[5]};if(n[6]&&Math.abs(n.slice(0,6).reduce((a,c)=>a+c)-n[6])>0)log.push(`BST ${h[1]}: ${n.slice(0,6).reduce((a,c)=>a+c)} vs ${n[6]}`);if(Object.keys(st).some(k=>st[k]!==s.baseStats[k]))o.baseStats=st}else problems.push('stats '+h[1])}else problems.push('no stats '+h[1])
 const ev=[...b.matchAll(/evolves? into ([\w .'♀♂-]+?) (at level (\d+)|with (?:a |an |max )?([^\n.,]+)|[^\n]+)/gi)].map(m=>({to:sp(m[1]),...(m[3]?{level:+m[3]}:{how:m[2].trim()})}))
 const lrn=[];for(const m of b.matchAll(/(?:Learns|,|and)\s+(?:also\s+)?([A-Z][\w' -]+?)\s+at\s+level\s+(\d+)/gi)){for(const n of m[1].replace(/^(learns|and)\s+/i,'').split(/ and /))lrn.push({move:mvId(n),level:+m[2]})}
 if(lrn.length||0)o._add=lrn;if(ev.length)o._evo=ev
 if(Object.keys(o).length)species[id]=o}
// level-up lists: FireRed's (pret/pokefirered) plus what the author added; evolutions he changed
{const src=fs.readFileSync(SRC+'pret_pokefirered/src/data/pokemon/level_up_learnsets.h','utf8'),LV={}
 for(const m of src.matchAll(/s(\w+)LevelUpLearnset\[\]\s*=\s*\{([\s\S]*?)\};/g))LV[norm(m[1])]=[...m[2].matchAll(/LEVEL_UP_MOVE\((\d+),\s*MOVE_(\w+)\)/g)].map(x=>({move:mvId(x[2].replace(/_/g,' ')),level:+x[1]}))
 for(const[id,o]of Object.entries(species)){if(o._add?.length){const base=LV[norm(id)];if(!base){problems.push('learnset '+id);delete o._add;continue}o.learnset=[...base.filter(x=>!o._add.some(y=>y.move===x.move)&&!removed.includes(x.move)),...o._add].sort((x,y)=>x.level-y.level)}delete o._add
  if(o._evo){o.evolutions=o._evo.map(e=>({to:e.to,how:e.level?'Level '+e.level:e.how.replace(/^with (an? )?/,'')}));delete o._evo}if(!Object.keys(o).length)delete species[id]}}
// ---- moves
for(let l of doc('14tB').split('\n')){l=l.trim().replace(/^-\s*/,'');const m=l.match(/^([^:]+):\s*(.+)$/);if(!m)continue
 const n=m[1].trim(),t=m[2];if(/removed from the game/i.test(t))continue
 if(['bugslash','shadowrage','ultrapunch'].includes(norm(n)))continue
 const id=mvId(n),o={};let q
 if(q=t.match(/Type changed to (\w+)/i)??t.match(/now (\w+) Type/i))o.type=q[1];if(q=t.match(/BP changed to (\d+)|Changed BP to (\d+)/i))o.power=+(q[1]??q[2]);if(q=t.match(/Acc changed to (\d+)/i))o.accuracy=+q[1]
 const desc=[];if(q=t.match(/critical|poison the|confuse the|Burn|recharge|reduces .*|Priority|Atk Chance[^,]*|omniboost[^,]*|2PP for the player[^,]*/i))desc.push(t);if(q=t.match(/PP ch+anged to (\d+)/i))o.pp=+q[1]
 if(/Added into|Introduced/i.test(t))o.isNew=true;if(desc.length)o.desc=desc[0];moves[id]={...(moves[id]??{}),...o}}
const T3=D.moves
for(const[n]of LATER){const m=Dex.moves.get(n);const id=kebab(m.name);const g=Dex.forGen(m.gen).moves.get(n);moves[id]={name:m.name,type:g.type,category:CAT[g.type]?'Physical':'Special',power:g.basePower,accuracy:g.accuracy===true?null:g.accuracy,pp:g.pp,desc:g.shortDesc}}
Object.assign(moves,NEW)
for(const[id,o]of Object.entries(moves)){delete o.isNew;const m=T3.get(id);if(o.name)continue;if(o.power>0&&m.category==='Status'||o.type)o.category=CAT[o.type??m.type]?'Physical':'Special'
 if(m.basePower===0&&!o.power&&o.type)o.category='Status'
 for(const[k,v]of[['type',m.type],['power',m.basePower],['accuracy',m.accuracy===true?null:m.accuracy],['pp',m.pp],['category',m.category]])if(o[k]===v)delete o[k];if(!Object.keys(o).length)delete moves[id]}
for(const m of T3.all()){if(!m.exists||m.gen>3||m.category!=='Status'||!m.boosts||removed.includes(kebab(m.name)))continue
 const up=m.target==='self'||m.boosts&&Object.values(m.boosts).every(v=>v>0);if(!up||Object.values(m.boosts).some(v=>v<0))continue;const b=Object.values(m.boosts);const pp=b.length>1||b[0]>1?2:5;const id=kebab(m.name);if(m.pp!==pp)moves[id]={...(moves[id]??{}),pp}}
// ---- leaders and rivals
const AR={"OAK'S LAB":'pallet-town','SS. ANNE DECK':'ss-anne','ROCKY TUNNEL':'rock-tunnel','SEAFOAM ISLAND':'seafoam-islands','ELITE 4':'indigo-plateau',CHAMPION:'indigo-plateau'}
const blocks=[];{let area=null,cur=null
 const mon=(s,def)=>{s=s.replace(/^-\s*/,'').trim();const m=s.match(/^([A-Z][A-Za-z.'2 -]*?)\s*(\d+)?\s*:\s*(.*)$/);if(!m)return null;let t=m[3];const h=t.match(/\(?\s*(?:Held?\s*items?|Held)\s*:?\s*([^)]+?)\s*\)|\((Sharp Beak)\)/i);const nat=t.match(/\b(Docile|Adamant|Jolly|Modest|Timid|Bold|Impish|Calm|Careful)\b/);
  const mt=t.split(/\(|;/)[0].replace(/Fire Blast\. Steel/,'Fire Blast, Steel').split(',').map(x=>x.trim()).filter(Boolean)
  return{species:sp(m[1]),level:m[2]?+m[2]:def,...(h?{item:itemId(h[1]??h[2])}:{}),...(nat?{nature:nat[1]}:{}),moves:mt.map(mvId)}}
 for(const raw of doc('1gBq').split('\n')){const l=raw.replace(/\t/g,' ').trim();if(!l)continue
  if(/^[A-Z][A-Z .&'0-9]{4,}(?=$|\s*\(|\s+[a-z])/.test(l)&&!/:/.test(l)){const n=l.match(/^[A-Z][A-Z .&'0-9]+[A-Z0-9]/)[0].trim().replace(/ (all|BASE FLOOR.*|TOP FLOOR.*|BOTTOM FLOOR.*)$/,'');area=AR[n]??kebab(n.replace(/^SS ANNE.*/,'ss anne').replace(/^ELITE 4.*/,'indigo plateau').replace(/^CHAMPION.*/,'indigo plateau'));const lv=l.match(/all lvl (\d+)/);cur=null;blocks.push({head:l,area,lv:lv?+lv[1]:null});if(/^CHAMPION/.test(l)){cur={name:'Rival',champ:true,area,lv:100,vars:[]};blocks.push(cur)}continue}
  const lv=blocks.findLast(b=>b.head)?.lv??null
  if(/^items\s*:/i.test(l)){if(cur&&!cur.champ&&!cur.vars)cur.closed=true;continue}
  if(/^Rival\b/.test(l)){cur={name:'Rival',area,lv,vars:[]};blocks.push(cur);continue}
  const v=l.match(/^([123])\)\s*(.*)$/);if(v&&cur?.vars){cur.vars.push([]);const m=mon(v[2],cur.lv);if(m)cur.vars.at(-1).push(m);continue}
  if(cur?.vars?.length&&(/^-/.test(l)||/^[A-Z][a-z]+ 9:/.test(l))){const m=mon(l,cur.lv);if(m)cur.vars.at(-1).push(m);continue}
  if(/^(Lorelei|Bruno|Agatha|Lance)$/.test(l)){cur={name:l,area,lv,team:[]};blocks.push(cur);continue}
  const c=l.match(/^(?:(Double(?: battle)?|Battle|\(required\))\s*)?-\s*(.+)$/i);if(c&&cur?.team&&!cur.closed){const m=mon(c[2],lv);if(m)cur.team.push(m);continue}
  const n=l.match(/^([A-Z][\w.&!' ()]*?)\s+-\s*([A-Z][\w.' 2]*?\s*\d*\s*:.*)$/)
  if(n){cur={name:n[1].replace(/^(Gym )?Leader /,'').trim(),leader:/Leader/.test(n[1]),area,lv,team:[]};blocks.push(cur);const m=mon(n[2],lv);if(m)cur.team.push(m);continue}
  if(cur&&!cur.vars)cur=null}}
const GYM={'pewter-city':'brock','cerulean-city':'misty','vermilion-city':'surge','celadon-city':'erika','fuchsia-city':'koga','saffron-city':'sabrina','cinnabar-island':'blaine','viridian-city':'giovanni'}
const TI={'Lt. Surge':'surge'},bosses=[],used=new Set(),ST=[['grass','Rattata'],['fire','Sentret'],['water','Zigzagoon']]
const RS={'pallet-town':['brock','pallet-town'],'route-22':['brock','route-22'],'route-24':['misty','route-24'],'ss-anne':['surge','ss-anne'],'pokemon-tower':['erika','pokemon-tower'],'silph-co':['sabrina','silph-co'],'viridian-city':['league','route-22']}
const add=(id,x)=>{let k=id,n=2;while(used.has(k))k=id+'-'+n++;used.add(k);bosses.push({id:k,...x})}
const fill=t=>t.map(m=>({species:m.species,level:m.level,abilities:abOf[m.species]?.length===1?abOf[m.species]:[...(D.species.get(m.species).abilities[1]||abOf[m.species]?[]:[D.species.get(m.species).abilities[0]])],...(m.item?{item:m.item}:{}),...(m.nature?{nature:m.nature}:{}),moves:m.moves}))
let rn=0
for(const b of blocks){if(b.head)continue
 if(b.vars){const vs=b.vars.map((t,i)=>({when:`Rival with ${ST[i][1]}`,team:fill(t),starter:ST[i][0]}));if(b.champ){add('champion',{name:'Blue',title:'Champion',group:'elite-four',area:'indigo-plateau',split:'league',endsSplit:true,variants:vs});continue}
  const r=RS[b.area];if(!r){problems.push('rival '+b.area);continue}add('rival-'+ ++rn,{name:'Blue',title:'Rival',group:'rival',area:r[1],split:r[0],endsSplit:false,variants:vs});continue}
 if(!b.team?.length)continue
 const g=GYM[b.area];if(g&&!/^(Cooltrainer)/.test(b.name)){const id=TI[b.name]??kebab(b.name.replace(/&/g,'and'));const main=id===g;add(id,{name:b.name,title:main?'Gym Leader':"Gym Leader, one of the gym's three",group:'gym-leader',area:b.area,split:g,endsSplit:false,variants:[{team:fill(b.team)}]});continue}
 if(b.area==='victory-road'){add(kebab(b.name.replace(/&/g,'and').replace('Lt. ',''))+'-victory-road',{name:b.name,title:'Victory Road',group:'mini-boss',area:'victory-road',split:'league',endsSplit:false,variants:[{team:fill(b.team)}]});continue}
 if(b.area==='indigo-plateau'){add(kebab(b.name),{name:b.name,title:'Elite Four',group:'elite-four',area:'indigo-plateau',split:'league',endsSplit:false,variants:[{team:fill(b.team)}]});continue}
 if(/^Admin/.test(b.name)){const h=b.area==='silph-co';add('admin-'+b.area,{name:'Rocket Admin',title:h?'Silph Co., 11F':/elevator/.test(b.name)?'Rocket Hideout, '+b.name.match(/\((.*)\)/)[1]:'Rocket Hideout',group:'evil-team',area:b.area,split:h?'sabrina':'erika',endsSplit:false,variants:[{team:fill(b.team)}]});continue}
 log.push('left out '+b.name+' '+b.area+' '+b.team.length)}
for(const[a,g]of Object.entries(GYM)){const L=bosses.filter(b=>b.split===g&&b.group==='gym-leader');if(L.length!==3)problems.push('leaders '+g+' '+L.map(b=>b.name));L.at(-1)&&(L.at(-1).endsSplit=true)}
const splits=FR.splits.map(s=>{const L=bosses.filter(b=>b.split===s.id&&(b.group==='gym-leader'||b.group==='elite-four'));const cap=Math.max(0,...L.flatMap(b=>b.variants.flatMap(v=>v.team.map(m=>m.level))));const e=L.find(b=>b.endsSplit);return{...s,boss:s.boss&&e?e.id:null,levelCap:cap||null}})
if(process.argv[3])console.log([...new Set(log)].join('\n'))
write({format:1,id:'new-generations',title:'New Generations',region:'Kanto',platform:'gba',baseGen:3,gameVersion:"The author's documents of 2023",mechanics:FR.mechanics,run:'fixed',splits,areas,items,bosses,changes:{species,moves,removedMoves:removed,abilities:{}},sources:[
 {label:'New Generations: encounters, trainers, Pokémon and move changes, by the author',url:'https://drive.google.com/file/d/1f6o3T0Law0KvqcRZMtv1zhCa3ViqY4Qy',note:'Four documents: wild Pokémon with rates, every trainer, stats and typings, and move changes.'},
 {label:'pret/pokefirered',url:'https://github.com/pret/pokefirered',note:"When each place opens, and the floors the author marks as unchanged. Items are FireRed's: the author published no item list, so all of them are unconfirmed."}]})
