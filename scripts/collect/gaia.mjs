// Pokemon Gaia v3.2. Reads work/gaia/data.json, written by gaia/export.py from the author's own sheets and the game's own tables (read from the patch as plain data).
import fs from 'node:fs'
import {Dex,HOME,kebab,norm,write,problems,sp,mv,ab,it} from './lib.mjs'
const J=JSON.parse(fs.readFileSync(HOME+'/work/gaia/data.json','utf8')),D=Dex.forGen(6)
// the game shortens some names
const REN={Wobbuffett:'Wobbuffet',Fletchindr:'Fletchinder',Crabominab:'Crabominable','Drain Kiss':'Draining Kiss','Doll Eyes':'Baby-Doll Eyes','Petal Storm':'Petal Blizzard','Power Punch':'Power-Up Punch'}
{const f=x=>typeof x==='string'?REN[x]??x:Array.isArray(x)?x.map(f):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,f(v)])):x;for(const k of['species','moves','trainers','enc','sheet','tms'])J[k]=f(J[k])}
const S=[['fernando','Fernando',13,['old-rod']],['aria','Aria',23,['hm-cut','hm-rock-smash']],['nina','Nina',28,[]],['vernon','Vernon',36,['hm-surf','good-rod','bike']],['sid','Sid',42,['hm-fly','gas-mask']],['will','Will',44,['hm-rock-climb']],['marina','Marina',48,['hm-dive','super-rod']],['richter','Richter',52,['hm-strength']],['league','Pokémon League',60,['hm-waterfall']]]
const IDS=S.map(s=>s[0]),n=x=>IDS.indexOf(x),late=(...a)=>a.reduce((x,y)=>n(x)>=n(y)?x:y)
const REQ={CUT:['hm-cut','aria'],'ROCK SMASH':['hm-rock-smash','aria'],SURF:['hm-surf','vernon'],'ROCK CLIMB':['hm-rock-climb','will'],DIVE:['hm-dive','marina'],STRENGTH:['hm-strength','richter'],WATERFALL:['hm-waterfall','league']}
// first split in which each place opens; [text in the place or floor, split] pairs refine it
const AREA={'Celanto Town':'fernando','Reliquia Ruins':'fernando','Celanto Path':'fernando','Archan Town':'fernando','Archan Hills':'fernando','Archan Tunnel':'fernando','Seros Village':'fernando','Seros Path':'aria','Wisp Forest':'aria','Aerous Road':'aria','Aerous City':'aria','Nestpine Climb':'aria','Nestpine Town':'aria','Frostbite Cave':'nina','Windmist City':'nina','Celanto Grove':'nina','Edamist Heights':'nina','Windmist Summit':'nina','Ignis Roost':'nina','Sabulo Island':'vernon','Sabulo Tower':'vernon','Sabulo Cave':'vernon','Sabulo Cross':'vernon','Sharpgust Span':'vernon','Southsea Stretch':'vernon','Valoon Way':'vernon','Valoon Town':'vernon','Nemesis River':'vernon','Nemesis Cave':'vernon','Rimewood Forest':'sid','Valoon Reserve':'vernon','Telmurk Swamp':'sid','Battle Marsh':'sid','Telmurk City':'sid','Telmurk Warehouses':'sid','Underground Path':'will','Telmurk Outskirts':'will','Ferre Ruins':'will','Precimos Strait':'will','Precimos Island':'will','Precimos Depths':'marina','Katosurf Trench':'marina','Atsail Bay':'marina','Edashore Reach':'marina','Edashore Town':'marina','Cosmic Caverns':'marina','Atsail City':'marina','Gyarados Bridge':'marina','Loamas Fields':'richter','Ignis Catacombs':'richter','Loamas Town':'richter','Ikos Canyon':'league','Ikos Town':'league','Ikos Ruins':'league','Ignis Valley':'league','Behind the Tablet':'league','Victory Falls':'league','Victory Road':'league','Emerald Peak':'league','Apex Temple':'richter','Pokémon League':'league'}
const FINE=[['Archan Tunnel',/north of Redwood/,'aria'],['Archan Tunnel',/Tangrowth|Nestpine/,'aria'],['Frostbite Cave',/Edashore side|once the Player ha|Glalitite/,'marina'],['Frostbite Cave',/Strength|Regice/,'richter'],['Edamist Heights',/Edashore/,'marina'],['Cosmic Caverns',/Strength/,'richter'],['Southsea Stretch',/Underwater/,'marina'],['Precimos Strait',/Underwater/,'marina'],['Aerous Road|Archan Hills|Sabulo Cross|Telmurk Swamp',/^$/,'fernando'],
['Windmist City',/Red Scarf/,'sid'],['Atsail City',/Laboratory|Cold Storage/,'richter'],['Precimos Island',/upstairs/,'marina'],['Telmurk City',/back room/,'sid']]
// Pokemon placed one by one: where they stand needs these field moves (the author lists each beside the areas opened by that move)
const STATIC={'Aerous Road|venonat':['aria',['hm-cut']],'Aerous Road|growlithe':['vernon',['hm-surf']],'Archan Hills|exeggutor':['vernon',['hm-surf']],'Archan Hills|kecleon':['will',['hm-surf','hm-rock-climb']],'Sabulo Cross|marowak':['vernon',['hm-surf']],'Telmurk Swamp|kangaskhan':['will',['hm-surf','hm-rock-climb']],'Loamas Town|sudowoodo':['richter',[]],'Nestpine Climb|maractus':['aria',[]],'Archan Tunnel|clefairy':['fernando',[]],'Cosmic Caverns|deoxys':['richter',['hm-strength']],'Emerald Peak|rayquaza':['league',['hm-waterfall']]}
const LONG={'Edamist Steppes':'Edamist Heights'},LV={clefairy:5}
const areas=new Map(),A=name=>{const id=kebab(name);if(!areas.has(id))areas.set(id,{id,name,pools:[]});return areas.get(id)}
const split=(area,text)=>{let f=AREA[area];if(!f)throw Error('area '+area);for(const[a,r,s]of FINE)if(new RegExp(a).test(area)&&r.source!=='^$'&&r.test(text))f=late(f,s);return f}
const R={land:[20,20,10,10,10,10,5,5,4,4,1,1],water:[60,30,5,4,1],smash:[60,30,5,4,1]}
const agg=(ms,rs)=>{const o={};ms.forEach(([s,a,b],i)=>{const k=sp(s),e=o[k]??={species:k,rate:0,min:a,max:b};e.rate+=rs[i];e.min=Math.min(e.min,a);e.max=Math.max(e.max,b)});return Object.values(o)}
const KIND={land:'walk',water:'surf',smash:'rock-smash'}
{const o=[];for(const b of J.sheet){if(/^(Trade|Player gives|Minun)/.test(b.name)){o.at(-1).rows.push([b.name],...b.rows)}else o.push(b)}J.sheet=o}
for(const b of J.sheet){
  const m=b.name.replace('Steppes','Heights').match(/^([^(]+?)(?: \((.*)\))?$/);let area=m[1].trim(),note=m[2]??''
  if(area==='Secret Temple'){area='Archan Tunnel';note='Secret Temple'}
  if(note.startsWith('only 1'))note=''
  const a=A(area),f=split(area,note),under=/Underwater/.test(note)
  const base=[...(area==='Emerald Peak'||/Victory/.test(area)?['hm-waterfall']:[]),...(under?['hm-dive']:[]),...(/Strength/.test(note)||/Regice/.test(note)?['hm-strength']:[]),...(/north of Redwood/.test(note)?['hm-rock-smash']:[]),...(['Sabulo Cross','Sharpgust Span','Southsea Stretch','Valoon Way','Valoon Town','Nemesis River','Nemesis Cave'].includes(area)&&area!=='Sabulo Cross'?['hm-surf']:[]),...(area==='Telmurk Warehouses'?['gas-mask']:[])]
  const add=(method,from,req,mons,nt=note,x={})=>{if(mons.length)a.pools.push({method,from,requires:[...new Set([...base,...req])],...x,mons,confidence:'verified',...(nt?{note:nt[0].toUpperCase()+nt.slice(1)}:{})})}
  let cols=null
  for(const r of b.rows){
    if(r.includes('Encounter Rates')){cols=[];r.forEach((c,i)=>{if(c==='Encounter Rates')cols.push({i,label:r[i+1],rows:[]})})}
    for(let i=0;i<r.length;i++){
      const c=r[i];if(/^(Gift Pok|Static Encounter|Gift Egg)/.test(c)&&r[i+1]){
        const q=r[i+1].match(/^(.+?)(?: \(if (\w+) chosen\))?$/),k=sp(q[1]),st=STATIC[area+'|'+k],eg=/Egg/.test(c)
        const method=area==='Celanto Town'?'starter':eg?'egg':/Gift/.test(c)?'gift':'static'
        if(method==='starter'){const p=a.pools.find(p=>p.method==='starter');if(p)p.mons.push({species:k,rate:null,min:5,max:5});else add('starter','fernando',[],[{species:k,rate:null,min:5,max:5}],'',{separateCatch:true})}
        else{const l=LV[k]??null;if(!st&&method==='static'&&!/Warehouse/.test(area))problems.push('static '+area+' '+k);add(method,st?.[0]??f,st?.[1]??[],[{species:k,rate:null,min:l,max:l}],q[2]?'If you chose '+q[2]+' as your starter':eg?'From Vincent, after beating him in the Art Club':note,{separateCatch:true})}}
      const t=c.match?.(/^Player gives (?:an? )?(\w+) for an? (.+)$/);if(t)add('trade',f,[],[{species:sp(t[2]),rate:null,min:null,max:null}],'Trade for '+t[1],{separateCatch:true})
      if(/^[\d,]+ Coins$/.test(c)&&r[i+1])add('game-corner',late(f,'sid'),['hm-surf','hm-rock-smash'],[{species:sp(r[i+1]),rate:null,min:null,max:null}],c+', needs the Coin Case',{separateCatch:true})}
    if(cols&&!r.includes('Encounter Rates'))for(const c of cols)if(/%/.test(r[c.i]??''))c.rows.push([r[c.i],r[c.i+1]])}
  for(const c of cols??[]){
    const e=J.enc[b.name]?.[c.label],kind=e?.f??'land',extra=/^(Grass|Ground|Water|Fishing|Rock Smash|Seaweed)$/.test(c.label)?'':c.label.replace(/^Grass \((.*)\)$/,'$1'),nt=[note,extra].filter(Boolean).join(', ')
    const g=late(f,/Edashore Side/.test(c.label)?'marina':f)
    const fromSheet=rows=>rows.map(([p,s])=>({species:sp(s.trim()),rate:parseFloat(p.match(/([\d.]+)%/)[1]),min:null,max:null}))
    if(kind==='fish'){const T=[['Old','old-rod','fernando',[0,1],[70,30]],['Good','good-rod','vernon',[2,3,4],[60,20,20]],['Super','super-rod','marina',[5,6,7,8,9],[40,40,15,4,1]]]
      for(const[w,tok,s,ix,rt]of T){const rows=c.rows.filter(x=>x[0].startsWith(w)),ms=e.ok?agg(ix.map(i=>e.mons[i]),rt):fromSheet(rows);if(area==='Valoon Reserve'&&tok==='super-rod'&&!ms.length)continue
        // some water can only be reached by surfing; the sheet does not say which, so only towns and routes with open banks are listed without Surf
        add(tok,late(g,s),[tok],ms,nt)}}
    else{const ms=e?.ok?agg(e.mons,R[kind]):fromSheet(c.rows),q=kind==='water'?['hm-surf']:kind==='smash'?['hm-rock-smash']:[]
      add(under?'surf':KIND[kind],late(g,...q.map(x=>x==='hm-surf'?'vernon':'aria')),q,ms,nt)}}
  if(area==='Edashore Town'){const h=b.rows.findIndex(r=>r[0]==='Common Egg'),pr=b.rows[h];for(let i=0;i<6;i++){const L=b.rows.slice(h+1).map(r=>r[i]).filter(Boolean);add('egg','marina',[],L.map(s=>({species:sp(s),rate:null,min:null,max:null})),pr[i].replace(/[[\]]/g,'')+' from the Nursery',{separateCatch:true})}}
}
A('Archan Town').pools.push({method:'fossil',from:'vernon',requires:['badge-3'],separateCatch:true,mons:[],confidence:'verified',note:'Bring a fossil to the Redwood Residence, after the Windmist Gym'})
// ---- items
const DROP=/^(potion|super potion|hyper potion|max potion|antidote|parlyz heal|burn heal|ice heal|awakening|full (heal|restore)|(max )?revive|(max )?(ether|elixir)|(super |max )?repel|x \w+|guard spec|dire hit|poké ball|nest ball|great ball|ultra ball|repeat ball|premier ball|park ball|casteliacone|lava cookie|fresh water|soda pop|lemonade|revival herb|energy (root|powder)|relic .*|(big )?pearl|nugget|star(dust| piece)|tinymushroom|big mushroom|rare bone|harbor mail|letter|dusty tome|care package|ragged map|\w+ shard|tablet idol|idol piece|jade orb|forklift key|broken tool|vs seeker|escape rope|storage key|town map|redwood card)/i
const items=[];let cur=null
const FOSSIL={'Sail Fossil':'amaura','Jaw Fossil':'tyrunt','Helix Fossil':'omanyte','Old Amber':'aerodactyl','Cover Fossil':'tirtouga','Claw Fossil':'anorith','Root Fossil':'lileep','Dome Fossil':'kabuto','Plume Fossil':'archen','Skull Fossil':'cranidos','Armor Fossil':'shieldon'}
for(const r of J.items){
  if(!r[0]){continue}
  if(!r[1]){cur=(LONG[r[0].trim()]??r[0].trim());if(!AREA[cur]){if(/Other|Shops|Mart/.test(cur)){cur=null}else problems.push('item area '+cur)}continue}
  if(!cur)continue
  const m=r[0].replace(/\n[\s\S]*/,'').match(/^\(x(\d+)(?:, infinite)?\) (.+)$/);if(!m){problems.push('row '+r[0]);continue}
  let name=m[2].replace(/ \(v3.*/,'').replace(/^\(.*?\) /,'').trim(),text=r[1],place=(r[2]??'').split('\n').pop()
  if(DROP.test(name))continue
  const tag=text.match(/^\[([^\]]+)\]\s*/),req=[];let f=split(cur,place+' '+text+' '+name)
  if(tag){const t=tag[1].replace(/ \(unless.*$/,'').replace(/\(unless[^)]*\)/,'');if(!/PLAYER CHOSE/.test(t))for(const k of Object.keys(REQ))if(new RegExp('\\b'+k+'\\b').test(t)&&!(/ or /.test(t)&&k==='WATERFALL')){req.push(REQ[k][0]);f=late(f,REQ[k][1])}}
  if(cur==='Seros Village'&&/Fernando/.test(text))f='aria'
  if(cur==='Archan Tunnel'&&/HM06/.test(name))f='aria'
  if(/after (?:the Player has )?defeat(?:ed|ing) (her|him)$|after defeating (him|her)$/.test(text)&&/Gym/.test(place)){f=IDS[n(f)+1]??f}
  if(/defeated the Windmist Gym/.test(text)||/defeating the Valoon Gym/.test(text))f=IDS[n(f)+1]
  if(/only accessible after the Nestpine/.test(text))f=late(f,'nina')
  if(/TM47/.test(name))f='nina' // the first stretch of Ignis Valley is open from Windmist Summit
  if(/Dive/.test(name)&&/HM08/.test(name))f='marina'
  if(/Super Rod/.test(name))f='marina'
  if(/^Mega Ring$|HM03|Good Rod/.test(name))f='vernon'
  const tm=name.match(/^(TM|HM)(\d\d) - (.+)$/),sure=!/if the Player's Bag was full/.test(text)
  if(!sure)continue
  const how=text.replace(/^\[[^\]]*\]\s*/,'').replace(/\s+/g,' ').trim(),pl=place&&kebab(place)!==kebab(cur)&&place!==(r[2]??'').split('\n')[0]||(place&&!place.startsWith(cur))?place:''
  const o={item:tm?(tm[1]+tm[2]).toLowerCase():it(name),kind:tm?tm[1].toLowerCase():/berry$/i.test(name)?'berry':/rod$|bicycle|voucher|coin case|itemfinder|gas mask|mega ring/i.test(name)?'key':/infinite/.test(r[0])?'mart':'item',...(tm?{move:mv(tm[3])}:{}),area:A(cur).id,from:f,requires:req,...(+m[1]>1?{qty:+m[1]}:{}),how:(/PLAYER CHOSE (\w+)/.test(r[1])?'If you chose '+r[1].match(/PLAYER CHOSE (\w)(\w+)/).slice(1).map((x,i)=>i?x.toLowerCase():x).join('')+'. ':'')+how+(pl?' ('+pl+')':''),confidence:'verified'}
  items.push(o)
  if(FOSSIL[name])A('Archan Town').pools.at(-1).mons.push({species:FOSSIL[name],rate:null,min:null,max:null,_f:late('vernon',f),_n:name})}
{const a=A('Archan Town'),p=a.pools.pop();for(const m of p.mons){const{_f,_n,...z}=m;a.pools.push({method:'fossil',from:_f,requires:['badge-3'],separateCatch:true,mons:[z],confidence:'verified',note:_n+', at the Redwood Residence'})}}
// ---- bosses
const abil=Object.fromEntries(J.species.map(s=>[norm(s.n),s.ab[0]])),FULL={Fletchindr:'Fletchinder',Crabominab:'Crabominable'}
const T=(i,max)=>J.trainers[i].team.slice(0,max).map(([s,l,q,m])=>{s=s===910?'Jellicent':FULL[s]??s;return{species:sp(s),level:l,abilities:abil[norm(s)]?[ab(abil[norm(s)])]:[],...(q?{item:it(q)}:{}),moves:m.map(x=>mv(x))}})
const G=l=>l.split(', ').map(x=>{const[,s,v,q]=x.match(/^(.+?) (\d+)(?: @(.+))?$/);return{species:sp(s),level:+v,abilities:abil[norm(s)]?[ab(abil[norm(s)])]:[],...(q?{item:it(q)}:{}),moves:[]}})
const bosses=[],B=(id,name,title,area,split,team,x={})=>bosses.push({id,name,title,area:A(area).id,split,endsSplit:!!x.end,...(x.opt?{optional:true}:{}),...(x.t?{specialty:x.t}:{}),variants:Array.isArray(team[0])?team.map(([when,team])=>({when,team})):[{team}],confidence:x.c??'verified'})
const RV=(id,k,area,split)=>B(id,'Coulter','Rival',area,split,[['You chose Turtwig',T(k)],['You chose Chimchar',T(k+1)],['You chose Piplup',T(k+2)]])
B('rival-1','Coulter','Rival','Archan Tunnel','fernando',[['You chose Turtwig',G('Chimchar 5')],['You chose Chimchar',G('Piplup 5')],['You chose Piplup',G('Turtwig 5')]])
B('fernando','Fernando','Leader','Seros Village','fernando',T(414),{end:1,t:'Fairy'})
RV('rival-2',329,'Nestpine Town','aria');B('aria','Aria','Leader','Nestpine Town','aria',T(415),{end:1,t:'Flying'})
B('eunice-1','Eunice','Elder Knight','Frostbite Cave','nina',G('Snover 24, Froslass 24, Noctowl 24, Amaura 26'));B('nina','Nina','Leader','Windmist City','nina',T(416),{end:1,t:'Fire'})
for(const[i,id,nm]of[[89,'nicholi','Nicholi'],[90,'maya','Maya'],[91,'atsushi','Atsushi'],[92,'mikel','Mikel']])B(id,nm,'Trainer','Sabulo Tower','vernon',T(i,4))
B('agem','Agem','Trainer','Sabulo Tower','vernon',G('Goomy 30, Dragonair 30, Tyrunt 30, Gabite 32'));B('belle','Belle','Successor','Sabulo Tower','vernon',G('Heracross 30, Sableye 30, Manectric 30, Mawile 30, Audino 32 @Audinite'))
B('enoch-1','Enoch','Elder Knight','Sabulo Cave','vernon',T(81,4));B('vernon','Vernon','Leader','Valoon Town','vernon',G('Shuckle 34, Scizor 34, Masquerain 34, Beedrill 36 @Beedrillite'),{end:1,t:'Bug'})
RV('rival-3',426,'Telmurk Swamp','sid');B('akuto','Akuto','Mightyena Boss','Telmurk City','sid',T(349));B('sid','Sid','Leader','Telmurk City','sid',T(418),{end:1,t:'Poison'})
B('ezekiel-1','Ezekiel','Elder Knight','Ferre Ruins','will',T(281));B('will','Will','Leader','Precimos Island','will',T(419),{end:1,t:'Psychic'})
RV('rival-4',429,'Precimos Island','marina');B('marina','Marina','Leader','Atsail City','marina',T(420),{end:1,t:'Water'})
B('morgana-1','Morgana','New Elder','Apex Temple','richter',T(500));B('richter','Richter','Leader','Loamas Town','richter',T(421),{end:1,t:'Ground'})
RV('rival-5',432,'Ikos Town','league');B('morgana-2','Morgana','New Elder','Ignis Valley','league',T(542))
B('eunice-2','Eunice','Elder Knight','Archan Town','league',T(543));B('enoch-2','Enoch','Elder Knight','Archan Tunnel','league',T(544));B('ezekiel-2','Ezekiel','Elder Knight','Nemesis Cave','league',T(545))
B('morgana-3','Morgana','New Elder','Ignis Valley','league',T(562));B('morgana-4','Morgana','New Elder','Ignis Valley','league',T(546))
RV('rival-6',435,'Victory Road','league')
for(const[i,id,nm,t]of[[410,'nicola','Nicola','Electric'],[411,'knight','Knight','Dark'],[412,'kara','Kara','Fighting'],[413,'leif','Leif','Grass']])B(id,nm,'Elite Four','Pokémon League','league',T(i),{t})
B('champion','Herschel','Champion','Pokémon League','league',T(438),{end:1})
// ---- changes
const ch={species:{},moves:{},abilities:{}},BK=['hp','atk','def','spe','spa','spd'],seen=new Set()
for(const s of J.species){const nm=s.n==='Fletchindr'?'Fletchinder':s.n,b=D.species.get(sp(nm));if(!b.exists||seen.has(b.id))continue;seen.add(b.id);const o={}
  const t=[...new Set(s.t)];if(t.join()!==b.types.join())o.types=t
  const bs={};BK.forEach((k,i)=>{if(s.bs[i]!==b.baseStats[k])bs[k]=s.bs[i]});if(Object.keys(bs).length)o.baseStats=bs
  const a=[...new Set(s.ab.map(x=>ab(x)))],v=[b.abilities[0],b.abilities[1]].filter(Boolean);if(a.length&&a.join()!==v.join())o.abilitySlots=[a]
  if(Object.keys(o).length)ch.species[kebab(b.name)]=o}
for(const[a,how,to]of J.evo.slice(1)){if(!a||!to)continue;const k=sp(a);((ch.species[k]??={}).evolutions??=[]).push({to:sp(to),how:how.replace('Lv. ','Level ')})}
const cat=['Physical','Special','Status'],odd=[]
for(const m of J.moves){if(m.n==='-'||/\{/.test(m.n)||!m.n)continue;const b=D.moves.get(norm(mv(m.n)));if(!b.exists){ch.moves[kebab(m.n)]={name:m.n,type:m.t,category:cat[m.cat],power:m.p>1?m.p:0,accuracy:m.acc||null,pp:m.pp};continue}
  const o={};if(m.t!==b.type&&m.t!=='???'&&b.name!=='Curse')o.type=m.t;if(m.p>1&&cat[m.cat]&&cat[m.cat]!==b.category)o.category=cat[m.cat];if(m.p>1&&m.p!==b.basePower&&!/^Hidden Power/.test(b.name))o.power=m.p;const ac=b.accuracy===true?0:b.accuracy;if(m.acc!==ac&&!(b.category==='Status'))o.accuracy=m.acc||null;if(m.pp&&m.pp<=64&&m.pp!==b.pp)o.pp=m.pp
  if(Object.keys(o).length)ch.moves[kebab(b.name)]=o}
const g={format:1,id:'gaia',title:'Gaia',region:'Orbtus',platform:'gba',baseGen:6,gameVersion:'v3.2',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',
splits:S.map(([id,nm,cap,d],i)=>({id,name:nm,boss:id==='league'?'champion':id,levelCap:cap,grantsOnClear:i<8?['badge-'+(i+1)]:['game-clear'],grantsDuring:d})),areas:[...areas.values()],items,bosses,changes:ch,
sources:[{label:'Pokémon Gaia v3 locations, items, Mega Stones, TMs and evolutions, by the author',url:'https://docs.google.com/spreadsheets/d/1OXOhR5oMio9lbdMoqKlKUyceQTiRvrNxooDwbWnbVqc',note:'Every encounter and item, with the field move each one needs.'},{label:'Item locations, by the author',url:'https://docs.google.com/spreadsheets/d/1oW8qNFk4TZKfvPArWcUhnoJqInKg87j_EDauglPhUMs'},{label:'Evolution changes, by the author',url:'https://docs.google.com/spreadsheets/d/1kNl2L2twD__tkGVU0eAHS65jPY2DSYKE9ZNXnTLPSlY'},{label:'Gaia v3.2 patch',url:'https://www.pokecommunity.com/threads/pok%C3%A9mon-gaia-version.326118/',note:"Levels, boss teams, moves, types, stats and abilities, read from the game's own tables."},{label:'PokUniverse Gaia guide',url:'https://pokuniverse.com/rom-hacks/pokemon-gaia-game-guide/',note:'Story order. Teams of Eunice (first fight), Agem, Belle and Vernon; their moves are not listed.'},{label:'Gaia walkthrough by Allen Chingonzoh',url:'https://www.emulatorhacks.com/2021/08/pokemon-gaia-walkthrough-by-allen.html',note:'Order up to the fifth gym.'}]}
write(g)
