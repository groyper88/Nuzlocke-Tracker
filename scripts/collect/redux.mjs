import fs from 'node:fs'
import {SRC,readBackup,diffMoves,diffSpecies,sp,mv,ab,it,kebab,norm,write,problems,Dex} from './lib.mjs'
import {ALT,kindOf} from './altitems.mjs'
import {order,ix,later,makeSplits,AT,SPLIT,BYID,SURF,SURFONLY,gates as G0,after} from './unova2.mjs'
const D=SRC+'zh_bbvw2-redux-wiki/data/documentation/',doc=n=>fs.readFileSync(D+n+'.txt','utf8').replace(/\r/g,'').replace(/’/g,"'")
const rom=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/bb2redux1-4.js')
// Redux: Cut trees are gone, HM05 Waterfall is in Undella Town, Route 6 / Clay Tunnel / Chargestone 1F are open before Clay (author's trainer levels and headings)
const gates={...G0,Waterfall:{from:'drayden',req:['hm-surf','hm-waterfall']}}
const S2={...SPLIT,'Route 6':'clay','Clay Tunnel':'clay'},B2={...BYID,'route-6':'clay','clay-tunnel':'clay'}
const during={roxie:['super-rod'],burgh:['hm-strength'],clay:['hm-fly'],skyla:['hm-surf'],drayden:['hm-waterfall'],league:['hm-dive']}
const areas=new Map(),A=n=>{const id=kebab(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const species=n=>{n=n.replace('-Red Striped','').replace(/^Unown.*/,'Unown').replace(/ ?\*$/,'').replace(/^Pumpkaboo.*/,'');if(/Blue Striped/.test(n))return'basculin-blue-striped';return sp(n)}
const place=h=>{let[a,...r]=h.replace('Striation','Striaton').replace('Marvellous','Marvelous').replace('The Nature','Nature').split(' - ');let sub=r.join(' - '),un=null,req=[]
  if(h.startsWith('Victory Road - N'))a="N's Castle"
  if(/Moor of Icirrus/.test(sub))a='Moor of Icirrus',sub=''
  if(a==='Virbank Complex'&&sub)a+=/Outside/.test(sub)?' (Outside)':' (Inside)' // the author split these on purpose
  let from=S2[a.replace(/ \((Out|In)side\)/,'')]
  if(/Relic Passage/.test(a)&&!/Castelia/.test(sub))from='skyla'
  if(a==='Relic Castle'&&/Lower/.test(sub)){from='skyla';un='Reached through Relic Passage'}
  if(a==='Giant Chasm'&&/^Route 13|Outside Giant/.test(sub))from='drayden'
  if(a==='Clay Tunnel')un="Open before Clay according to the author's trainer levels. Parts of it may need Surf"
  if(a==='Mistralton Cave')un='Needs Surf from Route 6. Redux opened Clay Tunnel early, which has an entrance here, so it may be reachable sooner'
  if(a==='Abundant Shrine')req=['hm-surf','hm-waterfall']
  else if(SURFONLY.includes(a))req=[...SURF]
  return{a,sub,from,un,req}}
const txt=doc('Wild Area Changes'),[main,grot]=txt.split('Hidden Grotto Guide\n===')
const SH=/Shaking|Dust|Bridge|Dark Spot/
for(const sec of main.split(/^~~~~~ /m).slice(1)){const h=sec.slice(0,sec.indexOf(' ~~~~~'));const P=place(h);if(!P.from){problems.push('area? '+h);continue}
  let heads=[],cols=[];const flush=()=>{heads.forEach((k,i)=>{const mons=cols[i];if(!mons?.length)return;let m,req=[...P.req],from=P.from,sh=SH.test(k),note=[P.sub,k.replace(/, Normal|:/g,'')]
      if(/^Surf/.test(k)){m='surf';req.push(...SURF);from=later(from,'skyla')}else if(/^Fish/.test(k)){m='super-rod';req.push('super-rod');from=later(from,'roxie')}
      else m=sh?'other':'walk';if(sh&&m==='other'){req.push('badge-1');from=later(from,'roxie')}
      const un=P.un;A(P.a).pools.push({method:m,from,requires:[...new Set(req)],mons,confidence:un?'unverified':'verified',note:[...note,un].filter(Boolean).join('. ')})});heads=[];cols=[]}
  const SL=sec.split('\n').slice(1);for(let li=0;li<SL.length;li++){const l=SL[li],hd=/^\s*-{20}/.test(SL[li+1]??'')&&!/Lv\./.test(l)?[...l.matchAll(/(\S(?:[^:]|:(?=\S))*?):?(?=\s{3,}|\s*$)/g)]:[];if(hd.length){flush();heads=hd.map(x=>x[1].trim());cols=heads.map(()=>[]);continue}
    const ms=[...l.matchAll(/([A-Z][^%]*?) +Lv\. ?(\d+)(?:-(\d+))? +(\d+)%/g)];if(!ms.length){if(/Lv\./.test(l))problems.push('line '+l);continue}
    if(!heads.length){problems.push('no head '+h+l);continue}
    ms.forEach((x,i)=>{const c=ms.length===1?(x.index>=34?1:0):i;const col=cols[c]??cols[0];const s=species(x[1].trim()),e=col.find(y=>y.species===s);if(e){e.rate+=+x[4];e.min=Math.min(e.min,+x[2]);e.max=Math.max(e.max,+(x[3]??x[2]))}else col.push({species:s,rate:+x[4],min:+x[2],max:+(x[3]??x[2])})})}
  flush()}
for(const sec of grot.split(/^~~~~~~ /m).slice(1)){const h=sec.slice(0,sec.indexOf(' ~~~~~~'));const P=place(h);if(!P.from){problems.push('grotto? '+h);continue}
  if(/Challenger|Mistralton Cave Ent|Clear, Blue Pond/.test(h))P.un='May need Surf or more progress'
  let c='';const mons=[],cm=[];for(const l of sec.split('\n')){const m=l.match(/^(Common|Uncommon|Rare)/);if(m)c=m[1];const x=l.match(/^ - ([A-Z][\w'. ♂♀é-]+)$/);if(x&&c){const s=species(x[1].trim());if(!mons.some(y=>y.species===s))mons.push({species:s,rate:null,min:null,max:null});cm.push([c,x[1].trim()])}}
  const by=k=>cm.filter(x=>x[0]===k).map(x=>x[1]).join(', ');A(P.a).pools.push({method:'other',from:P.from,requires:[...P.req],mons,confidence:P.un?'unverified':'verified',note:[P.sub,`Hidden Grotto. Common: ${by('Common')}. Uncommon: ${by('Uncommon')}. Rare: ${by('Rare')}`,P.un].filter(Boolean).join('. ')})}
const S=(area,method,from,mons,o={})=>A(area).pools.push({method,from,requires:o.req??[],separateCatch:true,mons:mons.map(m=>({species:sp(m),rate:null,min:o.lv??null,max:o.lv??null})),confidence:o.un?'unverified':'verified',...(o.note?{note:o.note}:{})})
S('Aspertia City','starter','cheren',['Snivy','Tepig','Oshawott'],{lv:5});S('Floccesy Town','gift','cheren',['Pansage','Pansear','Panpour'],{lv:5,note:'Pansage if you chose Tepig, Panpour if Snivy, Pansear if Oshawott'})
S('Floccesy Ranch','egg','cheren','Pichu Igglybuff Teddiursa Slugma Tyrogue Smoochum Elekid Magby Carvanha Spheal Budew Munna Blitzle Vanillite Litwick Elgyem Cubchoo'.split(' '),{lv:1,note:'Random Egg from the Daycare Woman, past the rival battle'})
S('Virbank City','gift','roxie',['Bulbasaur','Charmander','Squirtle'],{lv:5,note:'Juggler in the house by the Gym, choose one'});S('Virbank City','egg','roxie',['Meditite'],{lv:1,note:'Defeat Brawly'})
S('Castelia City','gift','burgh',['Chikorita','Cyndaquil','Totodile'],{lv:5,note:'Battle Company, top floor, choose one'});S('Castelia City','egg','burgh',['Bonsly','Mime Jr.','Glameow','Stunky'],{lv:1,note:'Random Egg for beating everyone in the Battle Company'})
S('Relic Castle','fossil','elesa',['Omanyte','Kabuto','Lileep','Anorith','Cranidos','Shieldon','Tirtouga','Archen'],{lv:25,note:'Roark gives one random fossil. The scientist beside them revives it'});S('Anville Town','gift','elesa',['Treecko','Torchic','Mudkip'],{lv:5,note:'South-western house, choose one'})
S('Driftveil City','gift','clay',['Turtwig','Chimchar','Piplup'],{lv:5,note:'South-western house, choose one'});S('Driftveil City','gift','clay',['Zorua'],{lv:30,note:"N's Zorua, after beating Rood"});S('Route 6','gift','clay',['Corsola'],{lv:30,note:'Season Research Lab. Shiny, with Regenerator'})
S('Route 5','static','clay',['Stantler'],{lv:30,note:'Guaranteed in the Hidden Grotto demonstration'});S('Relic Passage','static','skyla',['Volcarona'],{lv:40,note:'Back chambers, from the PWT side'});S('Village Bridge','static','drayden',['Lapras'],{lv:50,req:SURF})
S('Route 9','static','drayden',['Rotom'],{lv:50,note:'Shopping Mall Nine. In Challenge Mode, beat Winona first'});S('Route 4','trade','elesa',['Togepi'],{note:'Trade a Meowth'});S('Route 7','trade','skyla',['Ditto'],{note:'Trade a Feebas'});S('Humilau City','trade','marlon',['Phione'],{note:'Trade a Lumineon'})
S('Liberty Garden','static','burgh',['Victini'],{note:'Lighthouse basement, behind a strong level 27 trainer. One line of the document says Castelia Gardens instead'})
S('Giant Chasm','static','drayden',['Articuno'],{un:1,note:'Outside the chasm, after hearing the story near Skyarrow Bridge'});S('Chargestone Cave','static','skyla',['Zapdos'],{un:1,note:'After hearing the story near Skyarrow Bridge'});S('Reversal Mountain','static','drayden',['Moltres'],{un:1,note:'Ledge outside, after hearing the story near Skyarrow Bridge'})
S('Route 13','static','drayden',['Cobalion']);S('Route 11','static','drayden',['Virizion']);S('Route 22','static','ghetsis',['Terrakion'],{req:['badge-8'],note:'After beating Marlon'})
for(const[a,m]of[['Wellspring Cave','Mewtwo'],['Faraway Island','Mew'],['Chargestone Cave','Raikou'],['Route 23','Entei'],['Route 13','Suicune'],['Route 17','Lugia'],['Aspertia City','Ho-Oh'],['Entralink','Celebi'],['Underground Ruins','Regirock'],['Underground Ruins','Regice'],['Underground Ruins','Registeel'],['Route 15','Latias'],['Route 18','Latios'],['Abyssal Ruins','Kyogre'],['Desert Resort','Groudon'],['Celestial Tower','Rayquaza'],['Dreamyard','Jirachi'],['Giant Chasm','Deoxys'],['Nacrene City','Uxie'],['Celestial Tower','Mesprit'],['Route 23','Azelf'],['Mistralton Cave','Dialga'],['Route 18','Palkia'],['Unity Tower','Giratina'],['Nature Preserve','Arceus'],['Reversal Mountain','Heatran'],['Twist Mountain','Regigigas'],['Marvelous Bridge','Cresselia'],['Strange House','Darkrai'],['Pinwheel Forest','Shaymin'],['Moor of Icirrus','Tornadus'],['Dragonspiral Tower','Thundurus'],['Abundant Shrine','Landorus'],['Dragonspiral Tower','Reshiram'],['Dragonspiral Tower','Zekrom'],['Giant Chasm','Kyurem'],['Pledge Grove','Keldeo'],['Accumula Town','Meloetta'],['P2 Laboratory','Genesect']])S(a,'static','postgame',[m]);S('Route 3','egg','postgame',['Manaphy'])
// ---- items: the author's full list by area. Old names are matched to the original game's list for the place and access note.
const items=[],idoc=doc('Item Changes'),P2={'trainer-school':'aspertia-city','pwt':'pokemon-world-tournament','virbank-complex':'virbank-complex'}
const PLAIN=/^(Potion|Super Potion|Hyper Potion|Max Potion|Full (Restore|Heal)|Antidote|Paralyze Heal|Burn Heal|Revive|Max Revive|(Super |Max )?Repel|Escape Rope|(Max )?(Ether|Elixir)|.* Ball|X.*|Dire Hit|Guard Spec|.*(Mushroom|Pearl|Pearl String|Shard|Gem|Stardust|Nugget)|Star Piece|Comet Shard|Heart Scale|Poke Doll|Poké Doll|Poke Toy|Shoal.*|Berry Juice|Permit|Moomoo Milk|Fluffy Tail)$/
const locs=idoc.slice(idoc.indexOf('\nItem Locations\n'),idoc.indexOf('\nModified Marts\n')),taken=new Set()
const tmName={};for(const m of idoc.matchAll(/^(TM\d\d)\s+(?:.*-> )?([A-Z][\w' -]+?)\s{2,}/gm))tmName[m[1]]=m[2].trim()
const add=(name,p,from,o={})=>{const m=name.match(/^(TM|HM)(\d+)/);const move=m&&(m[1]==='TM'?tmName[m[0]]:name.slice(5));items.push({item:m?m[0].toLowerCase():it(name),kind:m?m[1].toLowerCase():o.mart?'mart':kindOf(name),...(m?{move:mv(move)}:{}),area:p,from,requires:[...new Set(o.req??[])],...(o.qty>1?{qty:o.qty}:{}),how:o.how??'',confidence:o.un?'unverified':'verified'})}
let subArea='';for(const sec of locs.split(/^~~~~~ /m).slice(1)){const h=sec.slice(0,sec.indexOf(' ~~~~~')),p0=kebab(h),p=P2[p0]??p0,base=B2[p0]??B2[p];if(!base){problems.push('item area '+h);continue}
  for(let l of sec.split('\n').slice(1)){l=l.trim();if(!l||/^[~=*]*$/.test(l)||/^\*+(Easy|Challenge)/.test(l))continue;if(/^Choice between/.test(l)){for(const s of l.replace('Choice between a ','').split(/, | or /))add(s.trim(),p,base,{how:'Choose one. '+l});continue}
    const modeE=/[^*]\*$|^\*(?!\*)\w/.test(l),modeC=/\*\*$|^\*\*/.test(l);l=l.replace(/\*/g,'').trim();let[o,n]=l.split(' -> ');n??=o;if(l.endsWith('->'))continue;const hid=/\(Hidden\)/.test(l);const cl=s=>s.replace(/\(Hidden\)/g,'').replace(/\*/g,'').trim();let q=cl(n).match(/ x(\d+)$/);const nm=cl(n).replace(/ x\d+$/,''),on=cl(o).replace(/ x\d+$/,'')
    if(!/^(TM|HM)\d/.test(nm)&&PLAIN.test(nm)&&nm!=='Master Ball'&&nm!=='Iron Ball'&&nm!=='Light Ball'&&nm!=='Smoke Ball')continue
    const cand=[];for(const[cap,ts]of Object.entries(ALT.Unova[p]?.items??{}))if(/^Black 2/.test(cap))for(const t of ts)if(!t.head.includes('Price'))for(const row of t.rows)if(norm(row[0].replace(/ \(\d+x\)/,'').replace('Parlyz','Paralyze'))===norm(on))cand.push(row)
    const key=r=>p+JSON.stringify(r),row=cand.find(r=>!taken.has(key(r))&&/Hidden/.test(r.at(-1))===hid)??cand.find(r=>!taken.has(key(r)));if(row)taken.add(key(row));const where=row?.at(-2)??'',note=(row?.at(-1)??'').replace(/Requires? Cut\.?/,'')
    let from=base,req=[],un=false,sure=false;if(SURFONLY.some(a=>kebab(a)===p))req.push(...SURF);if(p==='abundant-shrine')req.push('hm-surf','hm-waterfall')
    for(const[w,g]of Object.entries(gates))if(new RegExp('Requires[^.]*\\b'+w+'\\b').test(note)){from=later(from,g.from);req.push(...g.req)}
    for(const[w,s]of Object.entries(after))if(new RegExp('(after (defeating|beating) [^.]*|Obtained from )\\b'+w+'\\b').test(note)||(new RegExp('Obtained from '+w+'\\b').test(where)&&/after defeating (him|her)/i.test(note))){from=later(from,s);sure=true}
    const g=l.match(/^TM\d\d/)&&{TM83:'roxie',TM09:'burgh',TM81:'elesa',TM72:'clay',TM26:'skyla',TM62:'drayden',TM02:'marlon',TM51:'ghetsis'}[nm.slice(0,4)];if(g&&/-gym|city/.test(p)&&/City Gym/.test(idoc.match(new RegExp('^'+nm.slice(0,4)+'.*$','m'))?.[0]??'')){from=g;req=['badge-'+ix(g)];sure=true}
    if(p==='relic-passage'&&!/Castelia|southern/i.test(where)){from='skyla';un=!row}
    if(nm==='Super Rod'){from='roxie';req=['badge-1'];sure=true}
    if(nm.startsWith('HM05')||nm.startsWith('HM03')){from=nm[3]==='5'?'drayden':'skyla';req=nm[3]==='5'?[]:['badge-5'];sure=true}
    if(/Elite Four|Champion/.test(note))from='postgame';else if(/Plasma Frigate|tournament/i.test(note)&&/after/i.test(note))from=later(from,'skyla');else if(/^Only (after|if|when)/i.test(note)&&!sure)un=true
    if(!row||cand.length>1&&new Set(cand.map(r=>/Requires|Only/.test(r.at(-1))?r.at(-1):'')).size>1)un=true;if(sure)un=false
    add(nm,p,from,{req,qty:q?+q[1]:1,un,how:[where||'Exact spot not matched',note||(hid?'Hidden':''),n!==o?'Was '+cl(o):'',modeE?'Easy and Normal Mode only':modeC?'Challenge Mode only':''].filter(Boolean).map(x=>x.replace(/\.$/,'')).join('. '),_m:0});items.at(-1)._mode=modeE?'normal':modeC?'challenge':null}}
const marts=idoc.slice(idoc.indexOf('\nModified Marts\n'),idoc.indexOf('\nModified TMs'));for(const sec of marts.split(/^~~~~~ /m).slice(1)){const h=sec.slice(0,sec.indexOf(' ~~~~~'));const p=/Driftveil/.test(h)?'driftveil-city':/Route 9/.test(h)?'route-9':kebab(h);for(const l of sec.split('\n')){const m=l.match(/^ - (.+)$/);if(m&&!PLAIN.test(m[1])&&!/Honey/.test(m[1]))add(m[1].replace('TM66 Giga','TM68 Giga'),p,B2[p],{mart:1,how:/Market/.test(h)?'Driftveil Market, Plasma Grunt':/Mall/.test(h)?'Shopping Mall Nine':'Secondary shop'})}}
for(const[t,r]of Object.entries({TM16:'nimbasa-city',TM33:'nimbasa-city',TM73:'nimbasa-city',TM74:'nimbasa-city',TM07:'mistralton-city',TM11:'mistralton-city',TM18:'mistralton-city',TM37:'mistralton-city'}))add(t,r,B2[r],{mart:1,how:'Pokémon Center shop'})
for(const[t,m]of Object.entries(tmName))if(!items.some(i=>i.item===t.toLowerCase()))problems.push('TM missing '+t+' '+m)
// ---- bosses from the trainer document
const TL=doc('Trainer Changes').split('\n'),raw=[];let area='',shift=0,post=false
for(let i=0;i<TL.length;i++){const l=TL[i];if(/^\+\+\+/.test(TL[i+1]??'')){area=l.trim();shift=0}if(/^The Postgame/.test(l))post=true
  const s=l.match(/\+(\d+) on Challenge/);if(s)shift=+s[1];if(/No level shift/.test(l))shift=0
  const m=l.match(/^([●○])\*?([♕♛]?) ([A-Z][A-Z'. ]{3,}?)( \(.*?\))?(?: -|:|$)(.*)$/);if(!m)continue
  const b={opt:m[1]==='○',star:m[2],name:m[3].trim(),rest:l,area,shift,post,mode:/Easy and Normal|\[Normal/.test(l)?'normal':/\[Challenge/i.test(l)?'challenge':null,teams:[]};let cur=null
  for(i++;i<TL.length;i++){const x=TL[i];if(!x.trim()&&!/^\(If/.test(TL[i+1]??''))break;const w=x.match(/^\((If .*?)\)?:?$/);if(w){cur={when:w[1],team:[]};b.teams.push(cur);continue}
    const q=x.match(/^(.+?) \[(.+?)\], lv\.(\d+)(?: @(.+?))?: (.+)$/);if(q){if(!cur){cur={team:[]};b.teams.push(cur)}cur.team.push({species:species(q[1].replace(/^\*/,'')),level:+q[3],abilities:[ab(q[2].replace(/\*/g,'').trim())],...(q[4]?{item:it(q[4])}:{}),moves:q[5].split(',').map(y=>y.replace(/[*.]/g,'').trim()).filter(Boolean).map(mv)})}}
  raw.push(b)}
const T=s=>s.toLowerCase().replace(/(^|[ -])[a-z]/g,c=>c.toUpperCase()).replace(' And ',' and ')
const ends={CHEREN:'cheren',ROXIE:'roxie',BURGH:'burgh',ELESA:'elesa',CLAY:'clay',SKYLA:'skyla',DRAYDEN:'drayden',MARLON:'marlon',GHETSIS:'ghetsis','CHAMPION IRIS':'iris'},spec={cheren:'Normal',roxie:'Poison',burgh:'Bug',elesa:'Electric',clay:'Ground',skyla:'Flying',drayden:'Dragon',marlon:'Water'}
const where=(b)=>{const a=b.area.replace('Castelia City - Battle Company','Castelia City').split(' - ')[0].replace('Amusement Park','Nimbasa City').replace('The Pokémon League','Pokémon League');if(b.post)return[a,'postgame'];const n=b.name
  if(/^LEADER|CHAMPION|GHETSIS/.test(n)){const e=ends[n.replace('LEADER ','')];return[a,e==='iris'?'league':e]}
  const M={HUGH:{'Floccesy Ranch':'cheren','Route 6':'skyla','Undella Town':'drayden','Victory Road':'league'},ROXANNE:'cheren',BRAWLY:'roxie',BRYCEN:'burgh',WATTSON:'burgh',COLRESS:{'Route 4':'elesa','Chargestone Cave':'skyla','Giant Chasm':'ghetsis'},LENORA:'elesa','LENORA AND HAWES':'elesa','SUBWAY BOSSES INGO AND EMMET':'elesa',FLANNERY:'elesa',CHARLES:'clay',ROOD:'clay',NORMAN:'clay',JUAN:'skyla',BIANCA:'drayden',ZINZOLIN:{'Lacunosa Town':'drayden','Opelucid City':'marlon','Route 21':'ghetsis','Giant Chasm':'ghetsis'},BENGA:'drayden',WINONA:'drayden','TATE AND LIZA':'marlon',LANCE:'league',SHAUNTAL:'league',GRIMSLEY:'league',CAITLIN:'league',MARSHAL:'league'}[n]
  return[a,typeof M==='string'?M:M?.[a]]}
const bossesFor=mode=>{const out=[],used={};for(const b of raw){if(b.mode&&b.mode!==mode)continue;if(!b.teams.length){problems.push('no team '+b.rest);continue}const[a,split]=where(b);if(!split){problems.push('boss split? '+b.rest+' @'+b.area);continue}
  const nm=T(b.name.replace('LEADER ','').replace('CHAMPION ','').replace('CAITLINE','CAITLIN')),k=b.name.replace('LEADER ','');let id=!b.post&&ends[k]?ends[k]:kebab(nm);if(b.post||(!ends[k]&&used[id]))id+='-'+(b.post?'postgame':kebab(a));while(out.some(x=>x.id===id))id+='-2';used[id]=1
  const add=!b.mode&&mode==='challenge'?b.shift:0
  out.push({id,name:nm,title:/^LEADER/.test(b.name)?'Leader':/CHAMPION/.test(b.name)?'Champion':/Hoenn Leader/.test(b.rest)?'Hoenn Leader':/SHAUNTAL|GRIMSLEY|CAITLIN|MARSHAL/.test(b.name)?'Elite Four':/ZINZOLIN|GHETSIS/.test(b.name)?'Team Plasma':b.name==='HUGH'?'Rival':'Trainer',area:kebab(a),split,endsSplit:!b.post&&!!ends[k],...(b.opt?{optional:true}:{}),...(/\(([23]x|Tag)\)/.test(b.rest)?{double:true}:{}),...(!b.post&&spec[ends[k]]?{specialty:spec[ends[k]]}:{}),variants:b.teams.map(t=>({...(t.when?{when:t.when}:{}),team:t.team.map(m=>({...m,level:m.level+add}))})),confidence:'verified'})}return out}
// ---- types and moves: ROM dump checked against the author's lists
const spc=diffSpecies(rom.poks,5),moves=diffMoves(rom.moves,5),MD=doc('Move Changes'),docT={}
for(const m of MD.matchAll(/^([A-Z][\w' -]+)\n - (\w+) -> (\w+)(?: \[!\])?$/gm))if(Dex.types.get(m[3]).exists)docT[mv(m[1])]=m[3]
for(const m of MD.matchAll(/^([A-Z][\w' -]+)\n((?: - .*\n)+)/gm)){const t=m[2].match(/Type (?:\w+ )?-> (\w+)/);if(t)docT[mv(m[1])]=t[1]}
for(const k in spc)if(/^pokestar/.test(k))delete spc[k]
export const conflicts=[];for(const[k,c]of Object.entries(moves)){for(const f of['type','category'])if(c[f]){const ok=f==='type'?docT[k]===c.type:new RegExp('^'+k.replace(/-/g,'[ -]')+'\\n(?: - .*\\n)*? - .*-> '+c.category,'im').test(MD);if(!ok){conflicts.push(`${k} ${f} ${c[f]} only in the ROM dump`);delete c[f]}}if(!Object.keys(c).length)delete moves[k]}
for(const[k,t]of Object.entries(docT))if(moves[k]?.type!==t&&Dex.forGen(5).moves.get(k).type!==t)conflicts.push(`${k}: document ${t}, dump ${rom.moves[Dex.moves.get(k).name]?.type}`),(moves[k]??={}).type=t
const PD=doc('Pokemon Changes'),pt={};for(const s of PD.split(/\n===================\n(?=\d{3} - )/)){const n=s.match(/^\d{3} - (.+)/)?.[1],t=s.match(/Type \(Complete\):\nOld.*\nNew\s+(.+)/)?.[1];if(n&&t)pt[sp(n.trim())]=t.split(' / ').map(x=>x.trim())}
for(const[k,t]of Object.entries(pt)){const r=spc[k]?.types;if(!r||[...r].sort().join()!==[...t].sort().join())conflicts.push(`${k}: document ${t.join('/')}, dump ${r?.join('/')??'unchanged'}`)}
const g6=Dex.forGen(8);for(const[k,c]of Object.entries(spc))if(c.types&&!pt[k]&&g6.species.get(k).types.slice().sort().join()!==[...c.types].sort().join())conflicts.push(`${k}: dump ${c.types.join('/')}, not in the document`)
for(const[mode,id,title,caps]of[['normal','blaze-black-2-volt-white-2-redux','Blaze Black 2 / Volt White 2 Redux',[13,20,27,36,43,52,60,64,68,75,null]],['challenge','blaze-black-2-volt-white-2-redux-challenge','Blaze Black 2 / Volt White 2 Redux (Challenge Mode)',[14,21,29,38,45,55,64,68,72,79,null]]]){
 const ar=structuredClone([...areas.values()]);const eev={method:'gift',from:mode==='normal'?'burgh':'postgame',requires:[],separateCatch:true,mons:[{species:'eevee',rate:null,min:10,max:10}],confidence:'verified',note:"Amanita in Fennel's office"};ar.find(a=>a.id==='castelia-city').pools.push(eev)
 write({format:1,id,title,region:'Unova',platform:'nds',baseGen:5,gameVersion:'1.4.1 (Complete)',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},run:'fixed',splits:makeSplits(caps,during),areas:ar,items:items.filter(i=>!i._mode||i._mode===mode).map(({_mode,...i})=>i),bosses:bossesFor(mode),changes:{species:spc,moves,abilities:{}},
 sources:[{label:'Drayano and AphexCubed: Blaze Black 2 / Volt White 2 Redux documents v1.4.1',url:'https://github.com/zhenga8533-archive/bbvw2-redux-wiki/tree/main/data/documentation',note:'Encounters, items, gifts, trainers, level caps, types and moves.'},{label:'hzla Dynamic Calc, data dumped from the ROM (1.4)',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Types, stats, abilities, learnsets and moves, compared with the documents.'},{label:'altissimo1: Unova locations',url:'https://altissimo1.github.io/',note:'Original item places and what each needs.'}]})}
if(process.argv[2])console.log(conflicts);else console.log(conflicts.length,'conflicts')
