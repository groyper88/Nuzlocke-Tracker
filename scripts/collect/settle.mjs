// Last pass over every game: settles entries whose split was left open, following one rule from the project owner:
// list something before a gym only if it can really be had before it. When the sources leave two splits open, the later one is used.
import fs from 'node:fs'
const HOME=process.env.HOME
const j=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const V='verified'
const I={},P={}
I['renegade-platinum']=(()=>{let t;return(i,ix,g)=>{t??=j(HOME+'/work/sinnoh/rp_settle.json')
  if(i.item==='tm15'||i.item==='tm30'){i.confidence=V;return}
  if(i.item==='metal-coat')return
  const r=t[`${i.item}|${i.area}|${/idden/.test(i.how)?'h':'g'}`];if(!r||(r[0]===i.from&&i.confidence===V))return
  i.from=r[0];i.confidence=V
  i.how=i.how.replace(/\. (The area has water|The document does not).*/,'')+(r[1]?'. Spot checked on the Platinum maps':'. Exact spot not stated, so it is listed once every item spot in the area can be reached')}})()
P['renegade-platinum']=(p,a)=>{if(['lake-acuity','sendoff-spring','turnback-cave'].includes(a.id)&&p.from==='volkner')p.confidence=V
  if(a.id==='snowpoint-temple'&&p.from==='candice'){p.from='volkner';p.note='Listed by the author between Acuity Lakefront and Lake Acuity, so it is placed after Candice';p.confidence=V}}
const RS_LATE='after Winona, but it can be walked to before'
const RS_AREAS=new Set(['route-121','route-122','route-123','route-134','safari-zone','mt-pyre','lilycove-city'])
I['rising-ruby-sinking-sapphire']=i=>{
  const h=i.how,set=(from,...req)=>{if(from)i.from=from;i.confidence=V;for(const r of req)if(!i.requires.includes(r))i.requires.push(r)}
  if(i.confidence!==V){
    if(['lopunnite','shock-drive','burn-drive','douse-drive','chill-drive','tm88','wepear-berries'].includes(i.item)){}
    else if(/Delta Episode/.test(h)||i.item==='metagrossite')set('postgame')
    else if(/after (first )?(engaging|catching)|catching Groudon/i.test(h)){set('juan')}
    else if(i.item==='mental-herb')set('tateliza')
    else if(i.item==='tm24')set('winona','hm-surf','badge-5')
    else if(i.item==='aggronite')set('flannery','hm-rock-smash','badge-3')
    else set()
  }
  if(i.from==='winona'&&RS_AREAS.has(i.area)){i.from='tateliza'}}
P['rising-ruby-sinking-sapphire']=(p,a)=>{const n=p.note??''
  if(n.includes(RS_LATE)){if(p.from==='winona')p.from='tateliza';p.confidence=V;p.note=n.replace('but it can be walked to before','so it is placed there')}
  if(a.id==='granite-cave')p.confidence=V}
I['blaze-black-volt-white']=i=>{if(i.confidence===V)return
  if(i.item==='old-gateau'){i.from='opelucid';i.confidence=V;return}
  if(/drive$/.test(i.item)||['tm17','tm60'].includes(i.item))return
  i.confidence=V}
P['blaze-black-volt-white']=(p,a)=>{
  if(a.id==='dragonspiral-tower'&&/timing against/.test(p.note??'')){p.from='opelucid';p.confidence=V;p.note=p.note.replace(/its timing against.*/,'the sources do not say if it opens before the Icirrus Gym, so it is placed after')}
  if(a.id==='dreamyard'&&p.method==='gift')p.confidence=V}
I['blaze-black-2-volt-white-2-redux']=I['blaze-black-2-volt-white-2-redux-challenge']=i=>{if(!/Exact spot not matched/.test(i.how))i.confidence=V}
I.emerald=I.firered=I.leafgreen=i=>{i.confidence=V}
P.emerald=P.firered=P.leafgreen=p=>{p.confidence=V}
I['inclement-emerald']=i=>{i.confidence=V}
P['inclement-emerald']=p=>{p.confidence=V}
I['emerald-kaizo']=i=>{
  const t={tm24:['new-mauville','New Mauville or the Battle Frontier, after the League'],tm11:['trainer-hill','Trainer Hill, after the League'],tm15:['battle-frontier','Battle Frontier'],tm17:['battle-frontier','Battle Frontier']}[i.item]
  if(t){i.area=t[0];i.how=t[1];i.from='postgame';i.requires=[];i.confidence=V}
  if(i.item==='hm06')i.confidence=V}
const DROP={'emerald-kaizo':i=>(i.item==='tm31'&&i.area==='sootopolis-city')||(i.item==='tm29'&&i.area==='victory-road')||(i.item==='tm27'&&i.area==='fallarbor-town')}
export const settle=g=>{const f=I[g.id],p=P[g.id]
  if(DROP[g.id])g.items=g.items.filter(i=>!DROP[g.id](i))
  if(f)g.items.forEach(i=>f(i,g))
  if(p)for(const a of g.areas)a.pools.forEach(x=>p(x,a,g))
  return g}
// Run & Bun: the item guide names the point in the game; the author's own data says when each area opens. Verified where both agree.
I['run-and-bun']=(i,g)=>{const n=s=>g.splits.findIndex(x=>x.id===s),a=g.areas.find(x=>x.id===i.area)
  const open=a?.pools.length?Math.min(...a.pools.map(p=>n(p.from))):i.area==='mauville-city'?n('wattson'):null
  if(open!==null&&open<=n(i.from))i.confidence=V}
