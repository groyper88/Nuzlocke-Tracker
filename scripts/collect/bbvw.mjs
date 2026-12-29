import fs from 'node:fs'
import {SRC,it,readBackup,diffMoves,diffSpecies,sp,mv,ab,kebab,norm,write,problems,Dex} from './lib.mjs'
import {altItems,kindOf} from './altitems.mjs'
import {names,order,ix,later,makeSplits,AT,SPLIT,BYID,SURFONLY,gates,place,after} from './unova1.mjs'
const D=SRC+'zh_bbvw-wiki/src/files/',doc=n=>fs.readFileSync(D+n+'.txt','utf8').replace(/\r/g,'').replace(/[–—]/g,'-').replace(/’/g,"'")
const rom=readBackup(SRC+'hzla_Dynamic-Calc-Decomps/backups/bb.js')
const splits=makeSplits([14,20,30,38,44,56,63,66,77,null],['striaton','lenora','burgh','elesa','clay','skyla','brycen','opelucid','ghetsis',null])
const G=(s,...f)=>splits[ix(s)].grantsDuring.push(...f);G('nacrene','super-rod');G('nimbasa','hm-fly','hm-strength');G('icirrus','hm-surf','hm-waterfall');G('postgame','hm-dive')
// ---- encounters
const areas=new Map(),A=n=>{const id=kebab(n);if(!areas.has(id))areas.set(id,{id,name:n,pools:[]});return areas.get(id)}
const M={'Dark Grass':['walk','Dark grass'],'Rustling Grass':['other','Rustling grass, after the first badge',['badge-1'],'nacrene'],'Dust Cloud':['other','Dust cloud',['badge-1'],'nacrene'],Surfing:['surf',null,['hm-surf'],'icirrus'],'Rippling Surfing':['surf','Rippling water',['hm-surf'],'icirrus'],Fishing:['super-rod',null,['super-rod'],'nacrene'],'Rippling Fishing':['super-rod','Rippling water',['super-rod'],'nacrene'],'Bridge Shadow':['other','Flying shadow on the bridge']}
const sub2=(a,s,m)=>{let from=SPLIT[a],req=SURFONLY.includes(a)?['hm-surf']:[],un=null
  if(a==='Dreamyard'){req.push('hm-cut');if(m==='Dark Grass'||/Basement/.test(s)){from='postgame';if(m==='Dark Grass')un='Dark grass is in the southern part, which the item notes place after the League'}}
  if(a==='Route 1'&&m==='Dark Grass'){from='icirrus';req.push('hm-surf');un='The far side of the route needs Surf and has level 52 trainers; the document does not say the dark grass is there'}
  if(a==='Route 16'&&m==='Dark Grass')req.push('hm-strength')
  if(a==='Pinwheel Forest'&&/Outside/.test(s))from='nacrene'
  if(a==='Wellspring Cave'&&/B1F/.test(s)){from='icirrus';req.push('hm-surf')}
  if(a==='Relic Castle'){if(/B[2-6]F|Maze/.test(s))from='opelucid';if(/Volcarona/.test(s))from='postgame';if(/Pot Rooms/.test(s)){un='Placed with the first floors; the document does not say which floor'}}
  if(a==='Dragonspiral Tower'&&!/1F|2F/.test(s)){from='icirrus';un='The area around the tower; its timing against the Icirrus Gym is not stated in the sources'}
  return{from,req:[...req],un}}
const W=doc('Wild Pokemon').split(/={20,}/).slice(1)

for(const blk of W){let L=blk.split('\n').map(l=>l.trim());const a0=L.find(l=>l);if(!a0)continue;const a=a0.replace('Pokemon','Pokémon').replace('Black City / White Forest','Black City');if(!SPLIT[a]){problems.push('area? '+a);continue}
  let sub='';for(let i=L.indexOf(a0)+1;i<L.length;i++){let l=L[i];if(!l)continue
    while(/,$/.test(l)&&L[i+1])l+=' '+L[++i]
    if(/^(Legendary|Special) Encounter/.test(l)){const r=[];while(r.length<3&&++i<L.length){if(!L[i])continue;if(/^\*|^(Legendary|Special) Enc|^[\w ]+:/.test(L[i])||L[i].length>90){i--;break}r.push(L[i])}
      const m=r[0]?.match(/^(.+), Level (\d+)/);if(!m){problems.push('leg? '+r[0]);continue}
      const how=r.slice(1).join(' '),meth=/Rippling Surf/.test(how)?'Rippling Surfing':/Rustling/.test(how)?'Rustling Grass':/Dark Grass/.test(how)?'Dark Grass':null;const X=sub2(a,how,meth==='Dark Grass'&&a==='Dreamyard'?'':meth);let req=X.req,from=X.from
      if(meth&&M[meth][2])req.push(...M[meth][2]),from=later(from,M[meth][3])
      if(m[1]==='Victini')X.un='Needs the Liberty Pass event, added by editing the save'
      if(m[1]==='Virizion'||m[1]==='Terrakion')X.un='Appears after meeting Cobalion in Mistralton Cave in the original games',req.push('hm-surf'),from=later(from,'icirrus')
      const rare=/1%/.test(how);A(a).pools.push({method:rare?(meth?M[meth][0]:'walk'):'static',from,requires:[...new Set(req)],...(rare?{}:{separateCatch:true}),mons:[{species:sp(m[1]),rate:rare?1:null,min:+m[2],max:+m[2]}],confidence:X.un?'unverified':'verified',note:[how.replace(/\.$/,''),rare?'Very rare':null,X.un].filter(Boolean).join('. ')});continue}
    const mm=l.match(/^([A-Z][A-Za-z ]+): (.+\(\d+%\).*)$/)
    if(mm){const X=sub2(a,sub,mm[1]),e=M[mm[1]]??['walk',null];let from=X.from,req=X.req;if(e[2]){req.push(...e[2]);from=later(from,e[3])}
      const mons=[...mm[2].matchAll(/([^,()]+?) \((\d+)%\)/g)].map(x=>({species:sp(x[1].trim()),rate:+x[2],min:null,max:null}))
      A(a).pools.push({method:e[0],from,requires:[...new Set(req)],mons,confidence:X.un?'unverified':'verified',...([sub,e[1],X.un].some(Boolean)?{note:[sub,e[1],X.un].filter(Boolean).join('. ')}:{})});continue}
    if(l.length<60&&/ - /.test(l)&&!l.startsWith('*')){sub=l.split(' - ').slice(1).join(' - ');continue}
  }}
const S=(area,method,from,mons,o={})=>A(area).pools.push({method,from,requires:o.req??[],separateCatch:true,mons:mons.map(m=>({species:sp(m),rate:null,min:o.lv??null,max:o.lv??null})),confidence:o.un?'unverified':'verified',...(o.note?{note:o.note}:{})})
S('Nuvema Town','starter','striaton',['Snivy','Tepig','Oshawott'],{lv:5});S('Dreamyard','gift','striaton',['Pansage','Pansear','Panpour'],{lv:10,un:1,note:'As in Black and White: the one that beats the Pokémon your starter is weak to. Not listed as changed'})
S('Nacrene City','fossil','nimbasa',['Tirtouga','Archen','Lileep','Cranidos','Omanyte','Anorith','Kabuto','Shieldon','Aerodactyl'],{note:'Revive at the Nacrene Museum. The fossils lie on Route 4, in the Desert Resort and in Relic Castle, so none is available before the desert'})
S('Route 18','egg','icirrus',['Larvesta'],{req:['hm-surf'],un:1,note:'From a Ranger in the house, as in Black and White. Not listed as changed'})
for(const[a,g,r,l,f,n,q]of[['Nacrene City','Shroomish','Ponyta',20,'castelia','Lum Berry'],['Driftveil City','Wailmer','Snover',30,'driftveil','Focus Sash',['super-rod']],['Route 7','Haunter','Torkoal',40,'mistralton','White Herb'],['Route 15','Metagross','Salamence',70,'postgame','Master Ball'],['Undella Town','Tyranitar','Hydreigon',70,'postgame','Master Ball']])S(a,'trade',f,[r],{lv:l,req:q,note:`Trade a ${g}. Holds ${n}`+(g==='Shroomish'?'. Shroomish is in the inner Pinwheel Forest, which opens after Lenora':'')})
// ---- items: original list by location, then the author's replacements
const items=altItems({region:'Unova',caption:/^Black and White/,place,gates,badges:order,league:'postgame',later,after,mart:true})
const fix={'Parlyz Heal':'Parlyz Heal','X Accuarcy':'X Accuracy','Super Rod':'Super Rod'},used=[],PAGE={'cold-storage-outside':'cold-storage','cold-storage-inside':'cold-storage'}
const TK=s=>s.replace('Telekenesis','Telekinesis').replace('Hydregion','Hydreigon')
const repl=[];{let area=null;const L=doc('Item & Trade Changes').split('TRADE #1')[0].split('\n');for(let i=0;i<L.length;i++){if(L[i+1]?.trim()==='---'){area=L[i].trim();i++;continue}const m=L[i].match(/^(.+?)(?: \* (\d+))?(?: \(NPC\))? -> (.+?)(?: \* (\d+))?\s*$/);if(m&&area)repl.push({area,old:m[1].replace(/^Pok.? Ball/,'Poké Ball').replace('Berries','Berry').replace('Balls','Ball'),n:m[3].trim(),qty:m[4]?+m[4]:1,npc:/NPC/.test(L[i]),line:L[i]})}}
import {ALT} from './altitems.mjs'
const taken=new Set()
for(const r of repl){r.n=TK(r.n);const p=PAGE[kebab(r.area)]??kebab(r.area);if(!BYID[p]){problems.push('item area '+r.area);continue}
  // find the original row to learn where it lies and what it needs
  const cand=[];for(const[cap,ts]of Object.entries(ALT.Unova[p]?.items??{}))if(/^Black and White/.test(cap))for(const t of ts)if(!t.head.includes('Price'))for(const row of t.rows){const nm=row[0].replace(/ \(\d+x\)/,'');if(norm(nm)===norm(r.old.replace('Accuarcy','Accuracy').replace('Telekenesis','Telekinesis')))cand.push(Object.assign(row,{part:cap.match(/\(([^)]*)\)$/)?.[1]??''}))}
  const key=c=>p+'|'+JSON.stringify(c);let row=cand.find(c=>!taken.has(key(c))&&r.npc===/^(On [^,]*, )?[Oo]btained/.test(c.at(-2)))??cand.find(c=>!taken.has(key(c)));if(row)taken.add(key(row))
  const where=row?.at(-2)??'',note=row?.at(-1)??'';let P=place(p,where,note,row?.[0]??r.old,row?.part);let from=P.from,req=[...P.req],un=P.un||cand.length!==1
  if(row){const j=items.findIndex(x=>x._p===p&&norm(x._n)===norm(row[0].replace(/ \(\d+x\)/,''))&&x.how.startsWith(where));if(j>=0)items.splice(j,1)}
  for(const[w,g]of Object.entries(gates))if(new RegExp('Requires[^.]*\\b'+w+'\\b').test(note)){from=later(from,g.from);req.push(...g.req)}
  for(const[w,g]of Object.entries(after))if(new RegExp('after defeating '+w).test(note)){from=later(from,g);P.sure=true}
  if(/Elite Four/.test(note))from='postgame';else if(/^Only/.test(note)&&!P.sure)un=true
  const m=r.n.match(/^(TM|HM)(\d+) (.+)$/);if(/^(Dive|Cherish) Ball/.test(r.n))continue
  items.push({item:m?(m[1]+m[2]).toLowerCase():it(r.n),kind:m?m[1].toLowerCase():kindOf(r.n),...(m?{move:mv(m[3])}:{}),area:p,from,requires:[...new Set(req)],...(r.qty>1?{qty:r.qty}:{}),how:(where?where+(note?'. '+note:''):r.npc?'From a person here':'On the ground')+`. Was ${r.old}`+(row?'':'. Exact spot not found in the original item list'),confidence:un?'unverified':'verified'})}
for(const i of items){i.how=i.how.replace(/\.\.+/g,'.')}
for(const i of items){delete i._n;delete i._p}
// ---- bosses, straight from the ROM dump
const T={};for(const[n,s]of Object.entries(rom.formatted_sets))for(const[k,x]of Object.entries(s)){const q=k.replace(/^Lvl \S+ /,'');(T[q]??=[]).push({n,x})}
const team=k=>{const t=T[k];if(!t){problems.push('team? '+k);return[]}return t.sort((a,b)=>a.x.sub_index-b.x.sub_index).map(({n,x})=>({species:sp(n),level:x.level,abilities:x.ability?[ab(x.ability)]:[],...(x.item&&x.item!=='None'?{item:kebab(x.item)}:{}),...(Dex.natures.get(x.nature).exists?{nature:x.nature}:{}),moves:x.moves.filter(m=>m&&!/^(-|None)$/i.test(m)).map(mv)}))}
const bosses=[],B=(id,name,title,area,split,keys,o={})=>bosses.push({id,name,title,area:kebab(area),split,endsSplit:!!o.end,...(o.sp?{specialty:o.sp}:{}),...(o.opt?{optional:true}:{}),...(o.dbl?{double:true}:{}),variants:keys.map(k=>Array.isArray(k)?{when:k[0],team:team(k[1])}:{team:team(k)}),confidence:'verified'})
const P='Pkmn Trainer ',by=(n,ks,loc)=>ks.map(i=>{const t=T[P+n+i+' - '+loc]??[],s=t.map(x=>x.n).find(x=>/^(Snivy|Servine|Serperior|Tepig|Pignite|Emboar|Oshawott|Dewott|Samurott)$/.test(x));return[`They have ${s}`,P+n+i+' - '+loc]})
const loc=(n,i)=>Object.keys(T).find(k=>k.startsWith(P+n+i+' - '))?.split(' - ')[1]
const R=(id,n,is,area,split)=>B(id,n,'Rival',area,split,is.map(i=>by(n,[i],loc(n,i))[0]))
R('bianca-1','Bianca',['','2','3'],'Nuvema Town','striaton');R('cheren-1','Cheren',['','2','3'],'Nuvema Town','striaton')
R('bianca-2','Bianca',['10','11','12'],'Route 2','striaton');R('cheren-2','Cheren',['10','11','12'],'Striaton City','striaton')
B('striaton','Cilan, Chili or Cress','Leader','Striaton City','striaton',[['Cilan, if you chose Oshawott','Leader Cilan - Striaton City'],['Chili, if you chose Snivy','Leader Chili - Striaton City'],['Cress, if you chose Tepig','Leader Cress - Striaton City']],{end:1})
R('cheren-3','Cheren',['4','5','6'],'Route 3','nacrene');B('n-2','N','Trainer','Nacrene City','nacrene',['Pkmn Trainer N2 - Nacrene City'],{dbl:1});B('lenora','Lenora','Leader','Nacrene City','nacrene',['Leader Lenora - Nacrene City'],{end:1,sp:'Normal',dbl:1})
B('burgh','Burgh','Leader','Castelia City','castelia',['Leader Burgh - Castelia City'],{end:1,sp:'Bug'})
R('bianca-3','Bianca',['13','14','15'],'Route 4','nimbasa');R('cheren-4','Cheren',['13','14','15'],'Route 4','nimbasa');B('n-3','N','Team Plasma','Nimbasa City','nimbasa',['Team Plasma N - Nimbasa City']);B('elesa','Elesa','Leader','Nimbasa City','nimbasa',['Leader Elesa - Nimbasa City'],{end:1,sp:'Electric'})
R('cheren-5','Cheren',['7','8','9'],'Route 5','driftveil');B('clay','Clay','Leader','Driftveil City','driftveil',['Leader Clay - Driftveil City'],{end:1,sp:'Ground'})
R('bianca-4','Bianca',['4','5','6'],'Driftveil City','mistralton');B('n-4','N','Team Plasma','Chargestone Cave','mistralton',['Team Plasma N2 - Chargestone Cave']);B('skyla','Skyla','Leader','Mistralton City','mistralton',['Leader Skyla - Battle Subway'],{end:1,sp:'Flying'})
R('cheren-6','Cheren',['16','17','18'],'Twist Mountain','icirrus');B('brycen','Brycen','Leader','Icirrus City','icirrus',['Leader Brycen - Driftveil City'],{end:1,sp:'Ice'})
R('bianca-5','Bianca',['7','8','9'],'Route 8','opelucid');B('opelucid','Drayden or Iris','Leader','Opelucid City','opelucid',[['Drayden, in Blaze Black','Leader Drayden - Opelucid City'],['Iris, in Volt White','Leader Iris - Opelucid City']],{end:1,sp:'Dragon'})
R('cheren-7','Cheren',['19','20','21'],'Route 10','league')
for(const[n,s]of[['Shauntal','Ghost'],['Grimsley','Dark'],['Marshal','Fighting'],['Caitlin','Psychic']])B(kebab(n),n,'Elite Four','Pokémon League','league',[`Elite Four ${n} - Pokemon League`],{sp:s})
B('n-final','N','Team Plasma',"N's Castle",'league',[['With Zekrom',"Team Plasma N4 - N's Castle"],['With Reshiram',"Team Plasma N3 - N's Castle"]]);B('ghetsis','Ghetsis','Team Plasma',"N's Castle",'league',["Team Plasma Ghetsis - N's Castle"],{end:1})
R('cheren-final','Cheren',['22','23','24'],'Victory Road','postgame');R('bianca-final','Bianca',['16','17','18'],'Nuvema Town','postgame')
for(const n of['Shauntal','Grimsley','Marshal','Caitlin'])B(kebab(n)+'-2',n,'Elite Four, round 2','Pokémon League','postgame',[`Elite Four ${n}2 - Pokemon League`]);B('alder','Alder','Champion','Pokémon League','postgame',['Champion Alder - Pokemon League']);B('cynthia','Cynthia','Trainer','Undella Town','postgame',['Pkmn Trainer Cynthia - Undella Town'],{opt:1});B('morimoto','Morimoto','GAME FREAK','Castelia City','postgame',['GAME FREAK Morimoto - Castelia City'],{opt:1})
write({format:1,id:'blaze-black-volt-white',title:'Blaze Black / Volt White',region:'Unova',platform:'nds',baseGen:5,gameVersion:'Regular version',mechanics:{fairy:false,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits,areas:[...areas.values()],items,bosses,changes:{species:diffSpecies(rom.poks,5),moves:diffMoves(rom.moves,5),abilities:{}},
 sources:[{label:'Drayano: Blaze Black and Volt White documents',url:'https://github.com/zhenga8533/bbvw-wiki/tree/main/src/files',note:'Encounters, item and trade changes, trainers.'},{label:'hzla Dynamic Calc, data dumped from the Blaze Black ROM',url:'https://github.com/hzla/Dynamic-Calc-Decomps',note:'Boss teams, types, stats, abilities, learnsets and moves.'},{label:'altissimo1: Unova locations',url:'https://altissimo1.github.io/',note:'Original item places and what each needs (Cut, Surf, Strength).'},{label:'Bulbapedia: Black and White walkthrough',url:'https://bulbapedia.bulbagarden.net/wiki/Appendix:Black_and_White_walkthrough',note:'Order of areas.'}]})
