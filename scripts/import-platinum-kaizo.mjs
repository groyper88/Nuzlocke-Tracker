// Turns the ROM data behind Emi's calculator (https://emi.dev/ck+/pk.json) into data/games/platinum-kaizo.json.
// Usage: node scripts/import-platinum-kaizo.mjs <pk.json>
// Split placement below comes from the trainer splits in that file and the story tags of the hack's item checklist.
import fs from 'node:fs'
import { Dex } from '@pkmn/dex'
import { Generations } from '@pkmn/data'
import { norm } from './build-data.mjs'
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),gen=new Generations(Dex).get(4)
const T=s=>s==='curse'?'???':s[0].toUpperCase()+s.slice(1),clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined))
const title=s=>s.replace(/^((tm|hm)\d+)-(.+)$/,(_,a)=>a.toUpperCase()).split('-').map(w=>/^(of|and)$/.test(w)?w:w[0].toUpperCase()+w.slice(1)).join(' ')
const S=['roark','gardenia','fantina','maylene','wake','byron','candice','volkner','galactic','elite-four','postgame']
const NAMES=['Roark','Gardenia','Fantina','Maylene','Crasher Wake','Byron','Candice','Volkner','Cyrus','the Elite Four','After the Champion'],CAPS=[16,28,38,47,54,65,74,84,100,100,null]
const DURING={roark:['hm-rock-smash','old-rod'],gardenia:['hm-cut','honey'],maylene:['good-rod','hm-fly','hm-defog'],byron:['hm-surf','hm-strength','helix-fossil','dome-fossil','root-fossil','old-amber'],candice:['armor-fossil','skull-fossil'],volkner:['super-rod'],galactic:['hm-rock-climb','hm-waterfall','claw-fossil']}
const ENDS={roark:'leader-roark',gardenia:'leader-gardenia',fantina:'leader-fantina',maylene:'leader-maylene',wake:'leader-crasherwake',byron:'leader-byron',candice:'leader-candice',volkner:'leader-volkner',galactic:'cyrus-4','elite-four':'champion-cynthia',postgame:null}
const splits=S.map((id,i)=>({id,name:i<10?`Before ${NAMES[i]}`:NAMES[i],boss:ENDS[id],levelCap:CAPS[i],grantsOnClear:i<8?[`badge-${i+1}`]:id==='galactic'?['saved-world']:[],grantsDuring:DURING[id]??[]}))
const avail={};splits.forEach((s,i)=>{s.grantsDuring.forEach(f=>avail[f]=i);s.grantsOnClear.forEach(f=>avail[f]=i+1)})
const at=(from,req)=>S[Math.max(S.indexOf(from),...req.map(r=>avail[r]))]
// Order of the creators' own encounter list and item checklist settles places no trainer split covers. Both put the Battle Zone
// (Routes 225 to 230) after Snowpoint City and before Route 222, and its wild levels (55 to 65) fit that; Rock Climb parts wait for Volkner.
// A place is put in the later split when the lists leave a choice, so nothing shows before it can be reached.
// Where each map is first entered. An asterisk marks a placement no source states outright.
const REACH={}
const put=(s,l)=>l.trim().split(/\s+/).forEach(a=>{REACH[a.replace('*','')]=[s,a.endsWith('*')]})
put('roark','twinleaf-town route-201 verity-lakefront lake-verity sandgem-town route-219 route-202 route-204-south ravaged-path route-218 route-203 oreburgh-gate-1f oreburgh-gate-b1f oreburgh-city route-207 oreburgh-mine jubilife-city poketch-company oreburgh-museum')
put('gardenia','route-204-north floaroma-town valley-windworks route-205-south eterna-forest route-205-north eterna-city route-211-west')
put('fantina','route-206 mt-coronet-south route-208 amity-square hearthome-city contest-hall* galactic-eterna-building')
put('maylene','route-209 solaceon-town solaceon-ruins route-210 route-215 veilstone-city casino')
put('wake','route-214 maniac-tunnel valor-lakefront grand-lake-restaurant route-213 pastoria-city great-marsh-area-1 great-marsh-area-2 great-marsh-area-3 great-marsh-area-4 great-marsh-area-5 great-marsh-area-6')
put('byron','fuego-ironworks floaroma-meadow clamberclaw-cliffs celestic-town route-211 mt-coronet-north canalave-city canalave-library iron-island iron-island-b2f iron-island-b3f underground-deep-sea-room underground-forest-room underground-lava-room underground-icy-room old-chateau-foyer old-chateau-dining-room old-chateau-side-rooms old-chateau-hallway old-chateau-storeroom old-chateau-bedrooms old-chateau-dining-empty-room lost-tower-1f lost-tower-2f lost-tower-3f lost-tower-4f lost-tower-5f route-212 pokemon-mansion')
put('candice','lake-valor-drained mt-coronet-b1f route-216 route-217 acuity-lakefront snowpoint-city')
put('volkner','route-222 sunyshore-city snowpoint-temple route-225 route-226 route-227 route-228 route-229 route-230 resort-area stark-mountain stark-mountain-outside')
put('galactic','route-220 route-221 wayward-cave-light wayward-cave-dark lake-acuity mt-coronet-2f mt-coronet-3f coronet-highlands-outside-north coronet-highlands-outside-south coronet-highlands-room-1 coronet-highlands-room-2 coronet-highlands-room-3 coronet-highlands-room-4 celestica-ruins distortion-world-area-1 distortion-world-area-2 distortion-world-area-3 sendoff-spring turnback-cave turnback-cave-giratina-room spear-pillar galactic-hq rotom-room')
put('elite-four','route-223 victory-road victory-road-1f victory-road-b1f victory-road-fog victory-road-east victory-road-224-exit route-224 lake-valor pokemon-league verity-cavern valor-cavern acuity-cavern iron-ruins iceberg-ruins rock-peak-ruins')
const NEED={'floaroma-meadow':['hm-surf'],'fuego-ironworks':['hm-surf'],'route-220':['hm-surf'],'route-221':['hm-surf'],'route-223':['hm-surf'],'oreburgh-gate-b1f':['hm-rock-smash'],'wayward-cave-light':['hm-cut'],'wayward-cave-dark':['hm-cut'],'lake-acuity':['hm-rock-climb'],'mt-coronet-b1f':['hm-strength'],'route-226':['hm-rock-climb'],'route-227':['hm-rock-climb'],'stark-mountain':['hm-rock-climb'],'stark-mountain-outside':['hm-rock-climb'],'route-230':['hm-surf'],'resort-area':['hm-surf']}
for(const a of Object.keys(REACH)){if(/^(old-chateau|lost-tower)/.test(a))NEED[a]=['hm-strength'];if(/^coronet-highlands|celestica|mt-coronet-[23]f/.test(a))NEED[a]=['hm-rock-climb']}
const METHOD={walking:['walk'],surfing:['surf','hm-surf'],'old-rod':['old-rod','old-rod'],'good-rod':['good-rod','good-rod'],'super-rod':['super-rod','super-rod'],rock:['rock-smash','hm-rock-smash'],'global-honey-tree':['honey','honey'],'local-honey-tree':['honey','honey'],gift:['gift'],static:['static'],trade:['trade']}
// Gifts and fixed encounters whose timing differs from the map they are on.
const SPECIAL={'valley-windworks/static':['byron',[],false],'eterna-city/gift':['fantina',[],false],'verity-cavern/static':['elite-four',['saved-world']],'valor-cavern/static':['elite-four',['saved-world']],'acuity-cavern/static':['elite-four',['saved-world']],'lake-valor/gift':['candice',[],true]}
const sp=n=>{const s=gen.species.get(n);if(!s)throw Error(n);return s.name.toLowerCase().replace(/['.:’]/g,'').replace(/é/g,'e').replace(/♀/,'-f').replace(/♂/,'-m').replace(/ /g,'-')}
const lv=l=>typeof l==='object'?[l.min,l.max]:[l||null,l||null]
function mons(list,time){const m=new Map();for(const x of list){const k=sp(x.pokemon),[a,b]=lv(x.level),o=m.get(k);if(o){o.rate+=x.chance;o.min=Math.min(o.min,a);o.max=Math.max(o.max,b)}else m.set(k,{species:k,rate:x.chance,min:a,max:b,...(time?{time:[time]}:{})})}return[...m.values()]}
function dayNight(p){const a=mons(p.day),b=mons(p.night),B=new Map(b.map(x=>[x.species,x])),A=new Set(a.map(x=>x.species))
  return[...a.map(x=>B.has(x.species)?x:{...x,time:['day']}),...b.filter(x=>!A.has(x.species)).map(x=>({...x,time:['night']}))]}
const lm=new Map();for(const l of d.landmarks)for(const x of l.locations)lm.set(x,l.name);lm.set('old-chateau-dining-empty-room','old-chateau');lm.set('verity-cavern','verity-cavern')
const areas=new Map(),area=id=>{if(!areas.has(id))areas.set(id,{id,name:title(id).replace('Mt ','Mt. ').replace('Pokemon','Pokémon').replace('Hq','HQ'),pools:[]});return areas.get(id)}
const skipped=[]
for(const e of d.encounters){
  if(!e.pools.length)continue
  if(!REACH[e.area]){skipped.push(e.area);continue}
  const id=lm.get(e.area)??e.area,a=area(id),[from,guess]=REACH[e.area],where=e.area!==id?title(e.area.replace(id+'-','').replace(id,'')||'main area'):''
  for(const p of e.pools){
    const[method,flag]=METHOD[p.type],base=(NEED[e.area]??[]).slice(),req=[...new Set([...base,...(flag?[flag]:[])])]
    // Route 218's grass is on the far shore, as in Platinum.
    if(e.area==='route-218'&&['walk','honey'].includes(method))req.push('hm-surf')
    let raw=p.pool;if(typeof raw==='string')raw=raw.split('.').reduce((o,k)=>o[k],d.encounter_pools)
    if(e.area==='casino'){const L=['roark','gardenia','fantina','maylene','wake','byron','candice','volkner'];for(const[k,v]of Object.entries(raw)){const f=`badge-${L.indexOf(k)+1}`;a.pools.push({method:'game-corner',from:at(from,[f]),requires:[f],separateCatch:true,mons:mons(v),confidence:'verified',note:`Prize after the ${title(k)} badge`})}continue}
    const s=SPECIAL[`${e.area}/${p.type}`],fixed=['gift','static','trade'].includes(method),R=s?s[1]:req
    const egg=method==='gift'&&raw.some?.(x=>/egg/i.test(x.extra??'')),extra=fixed?[...new Set(raw.map(x=>x.extra).filter(Boolean))].join('; '):''
    const note=[where,p.type==='global-honey-tree'?'Any honey tree':'',extra.length<160?extra:'',!s&&guess||s?.[2]?'Timing not confirmed by a source.':''].filter(Boolean).join('. ')
    a.pools.push({method:e.area==='route-201'&&method==='gift'?'starter':egg?'egg':method,from:at(s?s[0]:from,R),requires:R,...(fixed?{separateCatch:true}:{}),mons:Array.isArray(raw)?mons(raw):dayNight(raw),confidence:(s?s[2]:guess||(e.area==='route-219'&&method==='surf'))?'unverified':'verified',...(note?{note}:{})})
  }
}
const FOSSIL={'helix-fossil':'omanyte','dome-fossil':'kabuto','root-fossil':'lileep','claw-fossil':'anorith','armor-fossil':'shieldon','skull-fossil':'cranidos','old-amber':'aerodactyl'}
for(const[f,s]of Object.entries(FOSSIL))area('oreburgh-museum').pools.push({method:'fossil',from:at('roark',[f]),requires:[f],separateCatch:true,mons:[{species:s,rate:100,min:null,max:null}],confidence:f==='old-amber'?'unverified':'verified',note:`${title(f)}. Placed where the fossil can first be found`})
// Items
const ITEM_AT={'fight-area':'volkner','survival-area':'volkner','moomoo-cafe':'maylene',underground:'byron','wayward-cave':'galactic','lake-verity':'candice','lake-valor':'elite-four','lake-acuity':'elite-four','victory-road':'elite-four','coronet-highlands':'galactic','floaroma-meadow':'gardenia','route-218':'roark','great-marsh':'wake','lost-tower':'byron','old-chateau':'byron','iron-island':'byron','route-210':'maylene'}
const HM={'rock climb':'hm-rock-climb','rock smash':'hm-rock-smash',strength:'hm-strength',surf:'hm-surf',cut:'hm-cut',waterfall:'hm-waterfall',fly:'hm-fly'}
const LEAD=['roark','gardenia','fantina','maylene','crasher wake','byron','candice','volkner']
const items=[]
for(const l of d.landmarks)l.items.forEach((it,i)=>{
  const[how0,...rest]=(it.info??'').split('<br>'),reqText=rest.join(' ').replace(/^Requires /,''),low=(how0+' '+reqText).toLowerCase(),req=new Set()
  for(const part of reqText.replace(/\([^)]*OR[^)]*\)/g,'').split(',')){if(/ OR /.test(part))continue;const k=part.trim().toLowerCase();if(HM[k])req.add(HM[k])}
  const b=/requires (\d) badge/i.exec(rest.join(' '));if(b)req.add(`badge-${b[1]}`)
  LEAD.forEach((n,j)=>{if(new RegExp(`(defeat|beating) ${n}\\b`).test(low))req.add(`badge-${j+1}`)})
  if(/save the world|distortion world|defeat team galactic/.test(low))req.add('saved-world')
  let from=ITEM_AT[l.name]??(REACH[l.locations[0]]??REACH[l.name]??[])[0],un=false
  const n=l.name
  if(n==='route-204'&&['tm09-bullet-seed','tm45-attract'].includes(it.item))from='gardenia'
  if(n==='route-207'&&it.item==='timer-ball')from='fantina'
  if(n==='route-211'&&i>2)from='byron'
  if(n==='route-210'&&i===3)from='byron' // Route 210 North on the checklist
  if(n==='mt-coronet')from=i<9?'byron':/^ultra-ball/.test(it.item)&&i===11||(i>10&&i<22)?'candice':'galactic'
  if(n==='floaroma-meadow'&&i>2)req.add('hm-surf')
  if(n==='eterna-city'&&it.item==='bicycle')from='fantina'
  if(n==='veilstone-city'&&it.item==='blackglasses')from='galactic'
  if(n==='wayward-cave'&&!req.has('hm-rock-smash')&&!/Mira/.test(how0))from='candice' // west entrance: listed after Lost Tower, before Snowpoint
  if(n==='route-219'&&req.size)from='galactic' // past the blockade, with Routes 220 and 221
  if(n==='valor-lakefront'&&it.item==='luxury-ball')from='volkner' // reached from Route 222
  if(n==='underground')un=true // random digging
  if(!from)throw Error(`no split for ${n}`)
  const m=/^(tm|hm)(\d+)-(.+)$/.exec(it.item),R=[...req]
  const mv=m&&{'faint-attack':'feint-attack',solarbeam:'solar-beam'}[m[3]]||m?.[3]
  items.push(clean({item:m?`${m[1].toUpperCase()}${m[2]}`:title(it.item),kind:m?m[1]:/berr/.test(it.item)?'berry':/(rod|key|case|bicycle|card|sprayduck)$/.test(it.item)?'key':'item',move:mv||undefined,area:n,from:at(from,R),requires:R,qty:it.amount>1?it.amount:undefined,how:[how0.replace(/\(next patch\)/,'').trim().replace(/\s*!$/,''),reqText&&!R.length?`needs ${reqText}`:''].filter(Boolean).join('; ')||'Location not recorded',confidence:un?'unverified':'verified'}))
  area(n)
})
// Moves
const EXTRA={smellingsalt:'smellingsalts'}
// Showdown resolves loose aliases ("fire-ball" is a G-Max move there), so accept exact names only.
const exact=n=>{const m=Dex.moves.get(EXTRA[n]??n);return m.exists&&m.id===norm(EXTRA[n]??n)?m:{exists:false}}
const moves={},have=new Set()
for(const m of d.moves){
  if(/^hp-/.test(m.name))continue
  const b=gen.moves.get(EXTRA[m.name]??m.name),any=exact(m.name),acc=m.accuracy<0?null:m.accuracy,desc=m.extra?.join('. ')||undefined
  if(!b){moves[any.exists?any.id:m.name]={name:any.exists?any.name:title(m.name),type:T(m.type),category:T(m.category),power:m.power,accuracy:acc,pp:m.pp,priority:m.priority,...(desc?{desc}:{desc:any.shortDesc||'No extra effect.'})};continue}
  have.add(b.id);const c={},ba=b.accuracy===true?null:b.accuracy
  if(T(m.type)!==b.type)c.type=T(m.type);if(T(m.category)!==b.category)c.category=T(m.category)
  if(m.power!==b.basePower&&!(b.basePower===0&&m.power===1))c.power=m.power // the game stores variable power as 1
  if(acc!==ba)c.accuracy=acc;if(m.pp!==b.pp)c.pp=m.pp;if(m.priority!==b.priority)c.priority=m.priority
  if(Object.keys(c).length){if(desc)c.desc=desc;moves[b.id]=c}
}
const removedMoves=[...gen.moves].filter(m=>!have.has(m.id)&&!m.id.startsWith('hiddenpower')&&!moves[m.id]).map(m=>m.id)
const mid=n=>{const x=EXTRA[n]??n;return gen.moves.get(x)?.id??(exact(n).exists?exact(n).id:x)}
// Species
const species={},AB=a=>gen.abilities.get(a)?.name??title(a)
const evo=e=>({level:`Level ${e.level}`,item:e.item?title(e.item):'Item',partner:`With ${title(e.partner??e.pokemon??'a partner')} in the party`,move:`Knows ${title(e.move??'a move')}`,happiness:'Friendship',beauty:'High beauty'}[e.method])
for(const p of d.pokemon){const b=gen.species.get(p.name),c={},ty=[...new Set(p.types.map(T))];
  if(ty.join()!==b.types.join())c.types=ty
  const st=Object.fromEntries(Object.entries(p.stats).filter(([k,v])=>b.baseStats[k]!==v));if(Object.keys(st).length)c.baseStats=st
  const ab=[...new Set(p.abilities.map(AB))];if(ab.join()!==[b.abilities[0],b.abilities[1]].filter(Boolean).join())c.abilitySlots=[ab]
  c.evolutions=(p.evolutions??[]).map(e=>({to:sp(e.into),how:evo(e)}));c.learnset=p.learnset.map(l=>({move:mid(l.move),level:l.level}));c.tms=p.tmhm.map(mid);species[sp(p.name)]=c}
// Notable fights
const bosses=[],group=new Map(),KEEP=/^(leader-|barry-\d|commander-|cyrus|elite-four-|champion-|sinister|gambler-john)/
for(const t of d.trainers)if(KEEP.test(t.name)){
  const v=/Player (?:picked|chose) (\w+)/i.exec(t.meta??''),root=v?t.name.replace(/^(barry-\d).*/,'$1'):t.name
  const team=t.team.map(m=>clean({species:sp(m.name),level:m.level,abilities:[AB(m.ability)],item:m.item?title(m.item):undefined,nature:m.nature?title(m.nature):undefined,moves:m.moves.map(mid)}))
  if(group.has(root)){group.get(root).variants.push({when:v[1].toLowerCase(),team});continue}
  const lead=/^leader-/.test(root),name=root==='leader-fantina-?'?'Fantina (first fight)':root==='leader-crasherwake'?'Crasher Wake':/^cyrus/.test(root)?'Cyrus':title(root.replace(/^(leader|elite-four|champion)-/,'').replace(/-\d$/,''))
  const fmt=JSON.stringify(t['battle-effects']??{}),what=/partner|multi/i.test(t.meta??'')?', multi battle':''
  const place=title(t.area.replace(/#/,'')).replace(' → ',' to ')
  const o={id:root.replace('?','first'),name,title:place+what,area:t.area,split:t.split,endsSplit:ENDS[t.split]===root,variants:[clean({when:v?.[1].toLowerCase(),team})],confidence:'verified'}
  if(/double/.test(fmt)||/\bdouble/i.test(t.meta??''))o.double=true
  if(/^(sinister|gambler)/.test(root)||/optional/i.test(t.meta??''))o.optional=true
  if(lead)o.specialty={roark:'Rock',gardenia:'Grass',fantina:'Ghost',maylene:'Fighting',wake:'Water',byron:'Steel',candice:'Ice',volkner:'Electric'}[t.split]
  group.set(root,o);bosses.push(o)}
// The running game settles what the dump gets wrong or leaves out (docs/platinum-kaizo-moves.json, read over the live link).
const real=JSON.parse(fs.readFileSync('docs/platinum-kaizo-moves.json','utf8'))
for(const[k,f]of Object.entries({payday:{power:40},triplekick:{power:30},rockwrecker:{power:30},hiddenpower:{type:'Normal'},struggle:{type:'Normal'}})){const key=Object.keys(moves).find(x=>x.replace(/[^a-z0-9]/g,'')===k)??k;moves[key]={...moves[key],...f}}
for(const[k,x]of Object.entries(real.moves??real))if(k.startsWith('hidden-power-'))moves[k]={name:'Hidden Power '+k.slice(13).replace(/^./,c=>c.toUpperCase()),type:x.type,category:x.category,power:x.power,accuracy:x.accuracy,pp:x.pp,priority:x.priority,desc:'A move of its own in this game, always this type.'}
const game={format:1,id:'platinum-kaizo',title:'Platinum Kaizo',region:'sinnoh',logo:'platinum-kaizo-logo',platform:'nds',baseGen:4,gameVersion:'as documented in December 2026',
  mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species,moves,abilities:{},removedMoves},
  sources:[{label:"Emi's Platinum Kaizo calculator",url:'https://emi.dev/ck+/?pk',note:'Pokémon, moves, encounters, items and trainers.'},{label:'Platinum Kaizo Item Checklist',url:'https://docs.google.com/spreadsheets/d/1h9vW08KEWbL6ucdBIPBZG1Phmc9ZaT9KOt8NADdWIuQ',note:'Item requirements and story order.'},{label:'Rom Hack Guides',url:'https://romhackguides.com/hacks/platinum-kaizo/',note:'Second source for split timing and level caps.'},{label:'Platinum Kaizo Tracker',url:'https://platinumkaizotracker.com/items',note:'The creators\' lists in story order, with entrances named. Settles the Battle Zone, Wayward Cave and Route 210.'},{label:'My Poke Guide',url:'https://mypokeguide.com/hacks/platinum-kaizo/',note:'Second source for level caps.'},{label:'Move table read from the running game',url:'docs/platinum-kaizo-moves.json',note:'Settles every type, power and category.'}]}
fs.writeFileSync('data/games/platinum-kaizo.json',JSON.stringify(game))
console.log('areas',game.areas.length,'items',items.length,'bosses',bosses.length,'moves',Object.keys(moves).length,'removed',removedMoves.length,'skipped',skipped)
