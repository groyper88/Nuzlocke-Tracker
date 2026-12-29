// Unbound boss teams for every difficulty, from the community trainer sheets (2.1.1.1) that Jamal linked.
// Run after unbound.mjs. Input: ~/work/ub/teams.json (unbound/grid.py, then unbound/teams.py) and ~/work/ub/base.json, a copy of what unbound.mjs wrote.
// Vanilla teams exist only in the 1.1.3.1 sheet, so those are marked unverified.
import fs from 'node:fs'
import {HOME,kebab,write,problems} from './lib.mjs'
import {mon,move,abil,item} from './plain.mjs'
const T=JSON.parse(fs.readFileSync(HOME+'/work/ub/teams.json','utf8')),base=JSON.parse(fs.readFileSync(HOME+'/work/ub/base.json','utf8'))
const old=base.bosses
// id, name, title, area, split, title in the new sheets, title in the old sheet, options
const o={opt:1},d={double:1},B=[
['r1','Rival','Rival','frozen-heights','mirskle','Frozen Heights','Frozen Heights',{rival:1}],['r2','Rival','Rival','icicle-cave','mirskle','Icicle Cave 2F','Icicle Cave',{rival:1}],
['mirskle','Mirskle','Leader','dresco-town','mirskle',/Mirskle/,/Mirskle/,{end:1,double:1,sp:'Grass'}],
['marlon-1','Marlon','Shadow Admin','cinder-volcano','vega',/Admin Marlon & Team Shadow Grunt/,/^Marlon & Grunt/,d],['james','James','Black Emboar Boss','kbt-expressway','vega',/Emboar James/,/Emboar James/,{}],
['vega','Vega','Leader','crater-town','vega',/^2\. Vega/,/^2\. Vega/,{end:1,sp:'Dark'}],
['ivory-1','Ivory','Shadow Admin','cinder-volcano','alice',/Admin Ivory \(Post/,/^Ivory \(Post/,{}],['zeph-1','Zeph','Shadow Boss','cinder-volcano','alice',/Zeph \(Battle/,/^Zeph \(Right/,{}],
['r3','Rival','Rival','frost-mountain','alice','Frost Mountain','Frost Mountain',{rival:1}],['candice','Candice','Sinnoh Leader','blizzard-city','alice',b=>/Candice/.test(b.name)&&!/Post/.test(b.loc),/Candice$/,{opt:1,sp:'Ice'}],
['alice','Alice','Leader','blizzard-city','alice',/^3\. Alice/,/^3\. Alice/,{end:1,sp:'Flying'}],
['gruff','Gruff','Terror Granbull Boss','route-10','mel',/Granbull Gruff/,/Granbull Gr/,{}],['alexa','Alexa','Ace Trainer','cinder-volcano','mel',/Alexa/,/Alexa/,o],['ivory-2','Ivory','Shadow Admin','route-9','mel',/Admin Ivory & /,/^Ivory & /,d],
['mel','Mel','Leader','fallshore-city','mel',/^4\. Mel/,/^4\. Mel/,{end:1,sp:'Normal'}],
['yale','Yale','Mega Trainer','cinder-volcano','galavan',/Yale/,/^Yale/,o],['marlon-2','Marlon','Shadow Admin','thundercap-mountain','galavan',/Marlon \(Zapdos/,/^Marlon \[Thunder/,{}],
['maxima','Maxima','Mega Trainer','tarmigan-mansion','galavan',/Maxima/,/Maxima/,{}],['r4','Rival','Rival','route-12','galavan','Route 12','Route 12',{rival:1}],
['vega-2','Vega','Light of Ruin Agent','cinder-volcano','galavan',/Agent Vega/,/Admin Vega/,d],['zeph-2','Zeph','Shadow Boss','shadow-base','galavan',/Zeph \(Shadow Base/,/Zeph \[Shadow Base/,{}],
['galavan','Galavan','Leader','dehara-city','galavan',/^5\. Galavan/,/^5\. Galavan/,{end:1,double:1,sp:'Electric'}],
['osean','Osean','Mega Trainer','route-13','bigmo',/Osean/,/^Osean/,o],['aklove-1','Aklove','Light of Ruin Leader','vivill-warehouse','bigmo',/Aklove \(Vivill/,/Aklove \[Vivill/,{}],
['vivian','Vivian','Mega Trainer','route-2','bigmo',/Vivian & Mathis/,/^Vivian & Mathis/,{opt:1,double:1,part:0}],['mathis','Mathis','Mega Trainer','route-2','bigmo',/Vivian & Mathis/,/^Vivian & Mathis/,{opt:1,double:1,part:1}],
['rory-chad','Rory and Chad','Black Ferrothorn','antisis-city','bigmo',/Rory & Chad/,/Rory & Chad/,{opt:1,double:1}],['scientist-1','Scientist','Science Society','antisis-city','bigmo',b=>/^Science Society/.test(b.name)&&/Supply/.test(b.loc),null,o],
['bigmo','Big Mo','Leader','antisis-city','bigmo',/^6\. Big Mo/,/^6\. Big Mo/,{end:1,sp:'Fighting'}],
['barbs','Barbs','Black Ferrothorn Boss','ferrothorn-turf','tessy',/Boss Barbs/,/Barbs/,{}],['lily','Lily','Mega Trainer','icicle-cave','tessy',/Trainer Lily/,/^Lily/,o],['aloysius','Aloysius','Mega Trainer','thundercap-mountain','tessy',/Aloysius/,/^Aloysius/,o],
['ernesto','Ernesto','Mega Trainer','route-10','tessy',/Ernesto/,/^Ernesto/,o],['timothy','Timothy','Mega Trainer','route-11','tessy',/Timothy/,/^Timothy/,o],['travon','Travon','Mega Trainer','great-desert','tessy',/Travon/,/^Travon/,o],['almuth','Almuth','Mega Trainer','route-17','tessy',/Almuth/,/^Almuth/,o],
['scientist-2','Scientist','Science Society','epidimy-town','tessy',b=>/^Science Society/.test(b.name)&&/Electivire/.test(b.loc),/^Science Society/,o],['swizer-bullo','Swizer and Bullo','Burglar and Black Ferrothorn','seaport-city','tessy',/Swizer/,/Swizer/,{opt:1,double:1}],
['tessy','Tessy','Leader','polder-town','tessy',/^7\. Tessy/,/^7\. Tessy/,{end:1,sp:'Water'}],
['r5','Rival','Rival','cootes-bog','benjamin','Cootes Bog','Crystal Peak',{rival:1}],['ivory-3','Ivory','Light of Ruin Admin','crystal-peak','benjamin',/Admin Ivory 3/,/Ivory .*Crystal/,{}],
['aklove-2','Aklove','Light of Ruin Leader','crystal-peak','benjamin',/Aklove \(Crystal/,/Aklove .*Crystal/,d],['marlon-3','Marlon','Ex Shadow Admin','crystal-peak','benjamin',/Ex Shadow Admin/,/Marlon .*Crystal/,d],
['benjamin','Benjamin','Leader','redwood-village','benjamin',/^8\. Benjamin/,/^8\. Benjamin/,{end:1,sp:'Bug'}],
['reena','Reena','Mega Trainer','route-18','league',/Reena/,/^Reena/,o],['sterling','Sterling','Mega Trainer','victory-road','league',/Sterling & Portia/,/Sterling/,{double:1,part:0}],['portia','Portia','Mega Trainer','victory-road','league',/Sterling & Portia/,/Sterling/,{double:1,part:1}],
['moleman','Moleman','Elite Four','pokemon-league','league',/Four Moleman/,/Four Moleman/,{double:1,sp:'Ground'}],['elias','Elias','Elite Four','pokemon-league','league',/Four Elias/,/Four Elias/,{sp:'Ghost'}],
['arabella','Arabella','Elite Four','pokemon-league','league',/Four Arabella/,/Four Anabelle/,{sp:'Fairy'}],['penny','Penny','Elite Four','pokemon-league','league',/Four Penny/,/Four Penny/,{double:1,sp:'Dragon'}],
['champion','Jax','Champion','pokemon-league','league',b=>b.tab==='league'&&/Jax/.test(b.name),/Trainer Jax/,{end:1,double:1}],
['krystal','Krystal','Mega Trainer','crystal-peak','postgame',/Krystal/,/^Krystal/,o],['ravonna','Ravonna','Mega Trainer','redwood-forest','postgame',/Ravonna/,/^Ravonna/,{opt:1,double:1}],
['annie','Annie','Pokémon Breeder','route-5','postgame',/Annie/,/Annie/,o],['ryuzoji-kenlawa','Ryuzoji and Kenlawa','Experts','frost-mountain','postgame',/Ryuzoji/,/Ryuzoji/,{opt:1,double:1}],
['candice-2','Candice','Sinnoh Leader','blizzard-city','postgame',b=>/Candice/.test(b.name)&&/Post/.test(b.loc),/Candice \(Rematch/,{opt:1,sp:'Ice'}],['aklove-3','Aklove','Light of Ruin Leader','ruins-of-void','postgame',/Aklove \(Ruins/,/Aklove .*Ruins/,d]]
// ---- names
const NAMEFIX={'landorus t':'landorus-therian','landorus therian':'landorus-therian','thundurus therian':'thundurus-therian','tornadus therian':'tornadus-therian','meowstic m':'meowstic','meowstic f':'meowstic-f','hoopa unbound':'hoopa-unbound','kyurem black':'kyurem-black','mangezone':'magnezone','primal kyogre':'kyogre-primal'}
const species=s=>{let x=s.replace(/\[.*?\]/g,'').replace(/\((?!Unbound).*?\)/g,'').replace(/[()]/g,'').replace(/\./g,m=>m).trim().replace(/^A\. /,'Alolan ').replace(/ T\.$/,' T')
  const l=x.toLowerCase();if(NAMEFIX[l])return NAMEFIX[l]
  let m;if(m=x.match(/^Mega (\S+)( [XY])?$/))return kebab(m[1])+'-mega'+(m[2]?'-'+m[2].trim().toLowerCase():'')
  if(m=x.match(/^Alolan (.+)$/))return kebab(m[1])+'-alola'
  if(m=x.match(/^Rotom (.+)$/))return 'rotom-'+kebab(m[1]);return mon(x)}
const LS=base.changes.species,known=(s,l)=>{if(s==='minior'&&l===30)return['swift','ancient-power','stealth-rock','take-down'] // the dex dump has no Minior
  const L=[];for(const x of (LS[s]??LS[Object.keys(LS).find(k=>k.startsWith(s+'-'))])?.learnset??[])if(x.level<=l&&x.level>0&&!L.includes(x.move))L.push(x.move);return L.slice(-4)}
const noMoves=[],evk=['hp','atk','def','spa','spd','spe']
const F=m=>{const s=species(m.species),level=+m.level,def=m.moves.every(x=>/^default/i.test(x)||!x)
  const ability=/→|->/.test(m.ability)?m.ability.split(/→|->/).pop():m.ability,moves=def?known(s,level):m.moves.filter(x=>x&&!/^[-–]+$|^default/i.test(x)).map(x=>/^Hidden Power/.test(x)?'hidden-power':move(x.replace(/\?$/,'').replace(/Bad Tantrum/i,'Stomping Tantrum').replace(/Heatt Wave/i,'Heat Wave').replace(/Petal Storm/i,'Petal Blizzard').replace(/Hi Juimp Kick/i,'High Jump Kick').replace(/^Dark Lariat/i,'Darkest Lariat')))
  if(!moves.length)noMoves.push(s+level)
  const evs=Object.fromEntries(evk.map((k,i)=>[k,parseInt(m.evs[i])||0]).filter(x=>x[1])),it=m.item.replace(/ \(Insane only\)|\?/g,'').trim(),nat=m.nature.replace(/\?/,'').split('/')[0].trim().toLowerCase()
  return{species:s,level,abilities:[...new Set(ability.split(/\/+/).map(x=>x.replace(/\(.*?\)/g,'').trim()).filter(Boolean).map(abil))].slice(0,1),...(it&&!/^[-–]$|^None$/i.test(it)?{item:item(it)}:{}),...(nat?{nature:nat}:{}),moves:[...new Set(moves)],ivs:{hp:31,atk:31,def:/15 defense/.test(m.species)?15:31,spa:31,spd:31,spe:/0 speed/.test(m.species)?0:31},...(Object.keys(evs).length?{evs}:{})}}
// ---- what the location sheets have and the game's wild tables leave out. Swarm places: also unboundwiki.com, Swarms
const SW='Swarm: one place an hour, half of the encounters while it lasts',SE='Special encounter: the sheet does not say how it is triggered'
const SWARM='route-2 poochyena;route-3 sentret;route-4 burmy;cinder-volcano vulpix;route-5 elgyem;valley-cave dunsparce;route-6 smeargle;route-7 mr-mime;route-8 stantler;route-9 karrablast;route-10 shelmet;route-11 glameow;thundercap-mountain joltik,ferroseed;route-12 spritzee,swirlix;vivill-woods pikachu;antisis-sewers whirlipede;route-17 volbeat,illumise;cootes-bog croconaw;magnolia-fields quilava;route-18 bayleef;redwood-forest nincada'
const SPEC='route-2 clobbopus;route-3 skwovet,chewtle;route-4 sizzlipede;route-5 yamper,nickit;route-6 morpeko;route-7 indeedee,indeedee-f;route-8 mr-mime-galar,mr-rime;route-9 toxel,arrokuda;route-10 linoone-galar,obstagoon,cramorant;route-11 milcery;route-12 ponyta-galar,applin;route-13 slowpoke-galar;route-14 eldegoss,slowpoke-galar;route-16 copperajah,falinks;route-17 farfetchd-galar,sirfetchd;route-18 stonjourner;grim-woods blipbug;cinder-volcano rolycoly,carkol;valley-cave meowth-galar,perrserker;auburn-waterway cramorant;frozen-forest snom;ruins-of-void yamask-galar,runerigus;rift-cave sinistea;great-desert silicobra;antisis-sewers weezing-galar;vivill-woods hattrem,morgrem;cootes-bog stunfisk-galar;crystal-peak duraludon,dracozolt,arctozolt;magnolia-fields dubwool,enamorus;redwood-forest raboot,thwackey,drizzile;victory-road drakloak,corvisquire,darmanitan-galar;cube-corp dracovish,arctovish'
// area, method, split, species, note
const ONE=`fallshore-city|static|mel|lombre|Daily, in the Gym
dehara-city|static|galavan|voltorb,electrode|Daily, in the Gym
vivill-woods|static|bigmo|paras|Daily
antisis-city|static|bigmo|trubbish,garbodor|In the city
great-desert|static|bigmo|rufflet,vullaby|Monday and Thursday
route-17|static|tessy|shellder|Daily
seaport-city|gift|tessy|pichu|Spiky-eared Pichu, Breeder's School
seaport-city|gift|tessy|ditto|Breeder's School, after hatching 50 Eggs
dehara-city|gift|galavan|pikachu|For winning 3,000 Coins at Cloud Burst in one day
cootes-bog|static|benjamin|feraligatr|After helping Tessy protect the swamp
magnolia-town|gift|benjamin|vivillon|For finding all 19 Vivillon
magnolia-town|egg|benjamin|bulbasaur,charmander,squirtle|One free Egg a day in the cafe, random
redwood-village|gift|benjamin|magikarp|After catching the box of Magikarp
gurun-town|egg|postgame|larvesta|For finding every hidden item in the Tomb of Borrius
gurun-town|static|postgame|spiritomb|Pokémon Center, needs the Odd Keystone
seaport-city|gift|postgame|castform|For finding all the clowns
fallshore-city|gift|postgame|garbodor|Mission HQ, The Trash-Man
fallshore-city|gift|postgame|butterfree|Mission HQ, Bye-Bye, Butterfree
kbt-expressway|static|postgame|carbink|Behind collapsed doors, needs the ADM
route-17|static|postgame|sharpedo|Under water, during the Shark Bait mission
frozen-heights|static|postgame|articuno|
thundercap-mountain|static|postgame|zapdos|
cinder-volcano|static|postgame|moltres|
ruins-of-void|static|postgame|suicune|Needs Raikou and Entei
great-desert|static|postgame|regirock|After the Tomb of Borrius mission
frozen-forest|static|postgame|regice|After the Tomb of Borrius mission
route-18|static|postgame|registeel|After the Tomb of Borrius mission
icy-hole|static|postgame|regigigas|Needs the three Regis
cinder-volcano|static|postgame|groudon|Needs the Red Orb
vivill-warehouse|static|postgame|kyogre|Needs the Blue Orb
crystal-peak|static|postgame|rayquaza|Needs the Jade Orb
cinder-volcano|static|postgame|heatran|Needs the Magma Stone
flower-paradise|static|postgame|shaymin|In the day
crystal-peak|static|postgame|reshiram,zekrom|
victory-road|static|postgame|kyurem|
crystal-peak|static|postgame|yveltal|At night
redwood-forest|static|postgame|xerneas|In the day
route-9|static|postgame|tapu-bulu|
route-11|static|postgame|tapu-koko|
route-17|static|postgame|tapu-lele|
route-2|static|postgame|tapu-fini|
rift-cave|static|postgame|palkia|`
const extras=(g,k)=>{const A=Object.fromEntries(g.areas.map(a=>[a.id,a])),P=(a,p)=>{if(!A[a])return problems.push('area? '+a);A[a].pools.push(p)}
  for(const a of g.areas)a.pools=a.pools.filter(p=>!p.sheet)
  const wild=(list,note,confidence,rate)=>{for(const l of list.split(';')){const[a,sp]=l.split(' '),w=A[a]?.pools.filter(p=>p.method==='walk'&&!p.note?.startsWith('S'))??[],b=w[0]??A[a]?.pools[0];if(!b){problems.push('no pool '+a);continue}
    const L=w.flatMap(p=>p.from===b.from?p.mons:[]).filter(m=>m.min),S=sp.split(',');P(a,{method:rate?'walk':'other',from:b.from,requires:b.requires,mons:S.map(species=>({species,rate:rate?rate/S.length:null,min:rate&&L.length?Math.min(...L.map(m=>m.min)):null,max:rate&&L.length?Math.max(...L.map(m=>m.max)):null})),confidence,note,sheet:1})}}
  wild(SWARM,SW,'verified',50);wild(SPEC,SE,'unverified',0)
  for(const l of ONE.split('\n')){const[a,method,from,sp,note]=l.split('|');P(a,{method,from,requires:from==='postgame'&&/ADM|Under water/.test(note)?['hm-dive']:[],separateCatch:true,mons:sp.split(',').map(species=>({species,rate:null,min:null,max:null})),confidence:'verified',...(note?{note}:{}),sheet:1})}
  const cos=A['route-12'].pools.find(p=>p.mons[0].species==='cosmog');if(cos&&k==='o_vanilla'){cos.from='bigmo';cos.requires=['hm-surf','badge-5'];cos.note='Can be taken once you reach the beach'}
  const I=(item,area,from,how,requires=[],confidence='verified')=>g.items.push({item,kind:'item',area,from,requires,how,confidence})
  const have=new Set(g.items.map(i=>i.item)),add=(...x)=>have.has(x[0])||I(...x)
  add('abomasite','frozen-forest','tessy','Past a Rock Climb wall',['hm-rock-climb','badge-6']);add('beedrillite','grim-woods','galavan','For cutting all the grass in Grim Woods (needs Strength)',['hm-strength','badge-4'])
  add('aerodactylite','crystal-peak','postgame','Puzzle room');add('banettite','grim-woods','postgame','After unlocking the Raid Den',[],'unverified');add('mawilite','icicle-cave','postgame','After solving the Braille tablet',[],'unverified')
  add('diancite','crater-town','postgame','For catching three Carbink (needs the ADM)',['hm-dive']);add('sharpedonite','seaport-city','postgame','For calming the Sharpedo under Route 17',['hm-dive']);add('pinsirite','redwood-forest','postgame','For using Headbutt on 50 trees')
  add('latiosite','fallshore-city','postgame','Mission HQ, after 45 missions and the No Survivors mission');add('latiasite','fallshore-city','postgame','Mission HQ, after 45 missions and the No Survivors mission')
  for(const i of g.items){if(i.item==='tm03'){i.from='tessy';i.requires=['hm-rock-climb','badge-6']} // one of the two guides says Rock Climb is needed: the later reading
    if(i.item==='heracronite')i.from='tessy' // Barbs scales to Tessy's cap
    if(i.item==='tm17'&&k==='vi'){i.area='seaport-city';i.from='tessy'}}
  return()=>{for(const a of g.areas)for(const p of a.pools)delete p.sheet}}
const START={GIBLE:['fire','Gible'],BELDUM:['water','Beldum'],LARVITAR:['grass','Larvitar']}
const half=(t,p)=>{const i=t.findIndex((m,k)=>k&&/lead\]/i.test(m.species));if(i<0)problems.push('no second lead');return p?t.slice(i):t.slice(0,i)}
const CAP={hard:[20,26,32,36,45,52,57,61,75,null],vanilla:[15,22,29,33,43,51,55,60,66,null]}
for(const[k,id,label]of[['vd','unbound-difficult','Difficult'],['vx','unbound-expert','Expert'],['vi','unbound-insane','Insane'],['o_vanilla','unbound-vanilla','Vanilla']]){
  const van=k==='o_vanilla',list=van?[...T[k],...T.o_rival.map(b=>({...b,tab:'rival'}))]:T[k],g=structuredClone(base),bosses=[],miss=[]
  for(const[bid,name,title,area,split,q,qo,x]of B){const m=van?qo:q
    const hit=!m?[]:list.filter(b=>x.rival?b.tab==='rival'&&b.name===m:b.tab!=='rival'&&(typeof m==='function'?m(b):m.test(b.name)))
    if(!hit.length){miss.push(bid);continue}
    if(!x.rival&&hit.length>1)problems.push(`${id} ${bid}: ${hit.length} matches`)
    const variants=x.rival?hit.map(b=>{const[s,n]=START[b.who.replace(/PLAYER CHOSE /,'').trim()];return{when:`You chose ${n}`,starter:s,team:b.team.map(F)}}):[{team:(x.part!=null?half(hit[0].team,x.part):hit[0].team).map(F)}]
    bosses.push({id:bid,name,title,area,split,endsSplit:!!x.end,...(x.opt?{optional:true}:{}),...(x.double?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants,confidence:van?'unverified':'verified'})}
  extras(g,k)()
  g.splits.forEach((s,i)=>{s.levelCap=CAP[van?'vanilla':'hard'][i]})
  Object.assign(g,{id,title:`Unbound (${label})`,gameVersion:`2.1.1.1, ${label} difficulty`,bosses});if(id==='unbound-vanilla')g.bossNote='From a list for version 1.1.3.1, the only one for Vanilla. The team may have changed since.';if(id!=='unbound-difficult')delete g.replaces
  g.sources=g.sources.filter(s=>!/Dynamic Calc|nuzlocke.app|trainer sheets/.test(s.label)).concat({label:'Unbound Location Guide v2.1.1.1',url:'https://docs.google.com/spreadsheets/d/1PyGm-yrit5Ow6cns2tBA9VEMwLVMzn3YhDRipABjLUM',note:'Swarms, gifts, legends, Mega Stones and a check on every encounter and TM.'},{label:van?'Unbound community trainer sheets, version 1.1.3.1':'Unbound community trainer sheets, version 2.1.1.1',url:'https://docs.google.com/spreadsheets/d/'+{vd:'1_HF-bxEfamTW8S3q7tLjHWWPjo9E1QLS5dtMIhJHoeY',vx:'1yl1AXKfarFb8_8-iF8We9zmLB135kxJ82yOGQDoMHOs',vi:'1pLTQKQkWTnSkev4_kcjHbY0AkBujbTUDybxXFNZ_aVY',o_vanilla:'1k8hAxAkyr4psjULstyVQAjF0EouKehwRNhz4Cu9hFbE'}[k],note:van?'Boss teams. No newer list of the Vanilla teams exists, so a few may have changed since. Where it says default moves, they are the last four level-up moves of version 2.1. Where it gives two possible abilities, the first is used.':'Boss teams and level caps. Where it gives two possible abilities, the first is used.'})
  write(g);console.log(id,bosses.length,'bosses; no team for',miss.join(', '))
  if(k==='vd'){const key=m=>m.species+m.level;for(const b of old){const n=bosses.find(x=>x.id===b.id);if(!n){console.log('gone',b.id);continue}
    const a=b.variants[0].team,c=n.variants[0].team,dm=[];for(const m of a){const w=c.find(y=>y.species===m.species);if(!w)dm.push('-'+key(m));else{if(w.level!==m.level)dm.push(key(m)+'>'+w.level);const mvd=w.moves.filter(z=>!m.moves.includes(z));if(mvd.length)dm.push(m.species+' +'+mvd.join('/')+' was '+m.moves.filter(z=>!w.moves.includes(z)).join('/'));if((w.item??'')!==(m.item??''))dm.push(m.species+' item '+m.item+'>'+w.item);if(w.nature!==m.nature)dm.push(m.species+' '+m.nature+'>'+w.nature)}}
    for(const w of c)if(!a.some(m=>m.species===w.species))dm.push('+'+key(w));if(dm.length)console.log(b.id,dm.join('; '))}}
}
console.log('no moves',noMoves.join(' '));console.log('problems',[...new Set(problems)])
