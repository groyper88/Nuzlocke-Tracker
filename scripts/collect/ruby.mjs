// Ruby and Sapphire from the decompiled game. usage: node ruby.mjs  (needs work/hoenn/ruby.json from solver.py with plan_rs.py)
import fs from 'node:fs'
import {HOME,SRC,kebab,write,problems} from './lib.mjs'
import {source,spC,mvC,abC,itC} from './cparse.mjs'
import {mkSplits,objects,wild,mkAreas,ensureAreas} from './maps.mjs'
import {VANILLA,hoennExtra} from './hoenn2.mjs'
const R=SRC+'pret_pokeruby/',S=source(R),raw=fs.readFileSync(HOME+'/work/hoenn/ruby.json','utf8').replace(/TRICK_HOUSE_ROOMS_COMPLETED=/g,'TRICK_HOUSE_LEVEL=').replace(/, "\+FLAG_WINGULL_DELIVERED_MAIL"/g,'')
const tmMoves={};for(const m of fs.readFileSync(R+'include/constants/items.h','utf8').matchAll(/ITEM_(TM|HM)(\d\d)_(\w+)/g))tmMoves[m[1]+m[2]]=m[3]
const J=JSON.parse(fs.readFileSync(R+'src/data/wild_encounters.json','utf8')).wild_encounter_groups.find(g=>g.for_maps)
if(!Object.keys(S.learn).length)for(const m of fs.readFileSync(R+'src/data/pokemon/level_up_learnsets.h','utf8').matchAll(/u16 g(\w+)LevelUpLearnset\[\][^;]*/g))S.learn['SPECIES_'+m[1].replace(/([a-z])([A-Z])/g,'$1_$2').toUpperCase()]=[...m[0].matchAll(/LEVEL_UP_MOVE\(\s*(\d+),\s*(MOVE_\w+)/g)].map(x=>[+x[1],x[2]])
const last4=(sp,l)=>{const r=[];for(const[lv,m]of S.learn[sp]??[]){if(lv>l)continue;const x=mvC(m);if(!r.includes(x)){r.push(x);if(r.length>4)r.shift()}}return r}
const team=k=>{const t=S.trainers[k];if(!t){problems.push('trainer '+k);return[]}return t.party.map(p=>({species:spC(p.sp),level:p.lvl,abilities:[abC(S.species[p.sp].abilities[0])],...(p.item&&p.item!=='ITEM_NONE'?{item:itC(p.item)}:{}),moves:p.moves?p.moves.map(mvC):last4(p.sp,p.lvl)}))}
for(const V of['Ruby','Sapphire']){
  const ruby=V==='Ruby',feat=hoennExtra(JSON.parse(raw.replace(/GROUDON_OR_KYOGRE/g,ruby?'GROUDON':'KYOGRE').replace(/LATIAS_OR_LATIOS/g,ruby?'LATIAS':'LATIOS')),VANILLA),o=objects(feat,{tmMoves,dropItem:b=>/RED_OR_BLUE/.test(b)}),G={...J,encounters:J.encounters.filter(e=>e.base_label.endsWith('_'+V))},w=wild(G,feat)
  console.log(V,'tables',G.encounters.length,'not placed',w.miss.join(' ').slice(0,500))
  const bosses=[],B=(id,name,title,area,split,keys,x={})=>bosses.push({id,name,title,area,split,endsSplit:!!x.end,...(x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:[keys].flat().map(k=>typeof k==='string'?{team:team(k)}:{when:k.when,team:team(k.k)}),confidence:'verified'})
  // the rival's file name says which starter the player picked: 1-3 Treecko is the rival's own, chosen when the player has Mudkip
  const own=k=>S.trainers[k].party.at(-1).sp,YOU={TREECKO:'Mudkip',GROVYLE:'Mudkip',SCEPTILE:'Mudkip',TORCHIC:'Treecko',COMBUSKEN:'Treecko',BLAZIKEN:'Treecko',MUDKIP:'Torchic',MARSHTOMP:'Torchic',SWAMPERT:'Torchic'}
  const RV=(i,ks,a,s)=>B('rival-'+i,'Brendan or May','Rival',a,s,ks.map(k=>({when:'You chose '+YOU[own('BRENDAN_'+k)],k:'BRENDAN_'+k})).sort((a,b)=>['k','c','p'].findIndex(c=>a.when.endsWith('ec'+c)) - 0))
  const T=ruby?'Team Magma':'Team Aqua',boss=ruby?['Maxie','MAXIE']:['Archie','ARCHIE'],m=ruby?['Tabitha','TABITHA']:['Matt','MATT'],f=ruby?['Courtney','COURTNEY']:['Shelly','SHELLY']
  const L=(id,k,a,s,sp,x={})=>B(id,x.name??id[0].toUpperCase()+id.slice(1),x.t??'Leader',a,s,k,{end:1,sp,...x})
  RV(1,[1,4,7],'route-103','roxanne');L('roxanne','ROXANNE','rustboro-city','roxanne','Rock')
  L('brawly','BRAWLY','dewford-town','brawly','Fighting')
  RV(2,[2,5,8],'route-110','wattson');B('wally-1','Wally','Trainer','mauville-city','wattson','WALLY_2');L('wattson','WATTSON','mauville-city','wattson','Electric')
  B(kebab(m[0])+'-1',m[0],T,'mt-chimney','flannery',m[1]+'_2');B(kebab(boss[0])+'-1',boss[0],T,'mt-chimney','flannery',boss[1]+'_3');L('flannery','FLANNERY','lavaridge-town','flannery','Fire')
  L('norman','NORMAN','petalburg-city','norman','Normal')
  B(kebab(f[0])+'-1',f[0],T,'route-119','winona',f[1]+'_1');RV(3,[3,6,9],'route-119','winona');L('winona','WINONA','fortree-city','winona','Flying')
  RV(4,['LILYCOVE_TREECKO','LILYCOVE_TORCHIC','LILYCOVE_MUDKIP'],'lilycove-city','tateliza');B(kebab(m[0])+'-2',m[0],T,'evil-team-hideout','tateliza',m[1]+'_1');L('tateliza','TATE_AND_LIZA','mossdeep-city','tateliza','Psychic',{name:'Tate & Liza',t:'Leaders',dbl:1})
  B(kebab(f[0])+'-2',f[0],T,'seafloor-cavern','juan',f[1]+'_2');B(kebab(boss[0])+'-2',boss[0],T,'seafloor-cavern','juan',boss[1]+'_2');L('juan','WALLACE','sootopolis-city','juan','Water',{name:'Wallace'})
  B('wally-2','Wally','Trainer','victory-road','league','WALLY_1')
  for(const[n,t]of[['Sidney','Dark'],['Phoebe','Ghost'],['Glacia','Ice'],['Drake','Dragon']])B(kebab(n),n,'Elite Four','ever-grande-city','league',n.toUpperCase(),{sp:t})
  L('champion','STEVEN','ever-grande-city','league','Steel',{name:'Steven',t:'Champion'})
  for(const b of bosses)if(b.id.startsWith('rival'))b.variants.sort((x,y)=>['Treecko','Torchic','Mudkip'].findIndex(s=>x.when.endsWith(s))-['Treecko','Torchic','Mudkip'].findIndex(s=>y.when.endsWith(s)))
  const pools=[...w.pools,...o.pools,{area:'MAPSEC_ROUTE_101',pool:{method:'starter',from:'roxanne',requires:[],separateCatch:true,mons:['treecko','torchic','mudkip'].map(s=>({species:s,rate:null,min:5,max:5})),confidence:'verified'}},
    {area:'MAPSEC_ROUTE_119',pool:{method:'other',from:'winona',requires:['old-rod','hm-surf','badge-5'],mons:[{species:'feebas',rate:50,min:20,max:25}],confidence:'verified',note:'Any rod, only on six water tiles picked per save file'}}]
  o.items.splice(0,1e9,...o.items.filter(i=>!(i.item==='hm08'&&i.area==='victory-road')))
  for(const p of pools)if(/groudon|kyogre|voltorb/.test(p.pool.mons[0].species)&&p.pool.method==='static')p.pool.confidence='verified'
  const caps=bosses.filter(b=>b.endsSplit).map(b=>Math.max(...b.variants[0].team.map(m=>m.level))),areas=mkAreas(pools)
  let g={format:1,id:kebab(V)+'-version',title:V,region:'Hoenn',platform:'gba',baseGen:3,gameVersion:'English release',mechanics:{fairy:false,physicalSpecialSplit:false,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits:mkSplits([...caps,null],{juan:'Wallace'}),areas:ensureAreas(areas,o.items,bosses),items:o.items,bosses,changes:{species:{},moves:{},abilities:{}},sources:[{label:'pret/pokeruby, the decompiled game',url:'https://github.com/pret/pokeruby',note:'Encounters, items and teams. Splits come from walking the maps with the moves each badge allows.'}]}
  g=JSON.parse(JSON.stringify(g).replace(/"juan"/g,'"wallace"').replace(/evil-team-hideout/g,'team-'+(ruby?'magma':'aqua')+'-hideout').replace(/Evil Team Hideout/g,T+' Hideout'))
  write(g)}
