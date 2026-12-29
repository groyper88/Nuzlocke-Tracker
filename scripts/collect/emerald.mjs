import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,write,problems} from './lib.mjs'
import {source,spC,mvC,abC,itC} from './cparse.mjs'
import {mkSplits,objects,wild,mkAreas,ensureAreas} from './maps.mjs'
import {VANILLA,hoennExtra} from './hoenn2.mjs'
const R=SRC+'pret_pokeemerald/',S=source(R),feat=hoennExtra(JSON.parse(fs.readFileSync(HOME+'/work/hoenn/em.json')),VANILLA)
const tmMoves={};{const h=fs.readFileSync(R+'include/constants/tms_hms.h','utf8');const g=n=>[...(h.match(new RegExp('#define '+n+'\\(F\\)([\\s\\S]*?)\\n\\s*\\n'))?.[1]??'').matchAll(/F\((\w+)\)/g)].map(m=>m[1]);g('FOREACH_TM').forEach((m,i)=>tmMoves['TM'+String(i+1).padStart(2,'0')]=m);g('FOREACH_HM').forEach((m,i)=>tmMoves['HM'+String(i+1).padStart(2,'0')]=m)}
const o=objects(feat,{tmMoves}),w=wild(R,feat);console.log('not placed',w.miss.length,w.miss.filter(x=>!/FRONTIER|PIKE|PYRAMID/.test(x)).join(' ').slice(0,900))
const D3=Dex.forGen(3)
const last4=(sp,l)=>{const L=(S.learn[sp]??[]).filter(x=>x[0]<=l).map(x=>mvC(x[1]));const r=[];for(const m of L)if(!r.includes(m)){r.push(m);if(r.length>4)r.shift()}return r}
export const team=k=>{const t=S.trainers[k];if(!t){problems.push('trainer '+k);return[]}return t.party.map(p=>({species:spC(p.sp),level:p.lvl,abilities:[abC(S.species[p.sp].abilities[0])],...(p.item&&p.item!=='ITEM_NONE'?{item:itC(p.item)}:{}),moves:p.moves?p.moves.map(mvC):last4(p.sp,p.lvl)}))}
const bosses=[],B=(id,name,title,area,split,keys,x={})=>bosses.push({id,name,title,area,split,endsSplit:!!x.end,...(x.dbl?{double:true}:{}),...(x.sp?{specialty:x.sp}:{}),variants:(Array.isArray(keys)?keys:[keys]).map(k=>Array.isArray(k)?{when:k[0],team:team(k[1])}:{team:team(k)}),confidence:'verified'})
const riv=p=>[['Treecko','TREECKO'],['Torchic','TORCHIC'],['Mudkip','MUDKIP']].map(([n,s])=>['You chose '+n,`BRENDAN_${p}_${s}`])
const RV=(i,p,a,s)=>B('rival-'+i,'Brendan or May','Rival',a,s,riv(p))
RV(1,'ROUTE_103','route-103','roxanne');B('roxanne','Roxanne','Leader','rustboro-city','roxanne','ROXANNE_1',{end:1,sp:'Rock'})
RV(2,'RUSTBORO','rustboro-city','brawly');B('brawly','Brawly','Leader','dewford-town','brawly','BRAWLY_1',{end:1,sp:'Fighting'})
RV(3,'ROUTE_110','route-110','wattson');B('wally-1','Wally','Trainer','mauville-city','wattson','WALLY_MAUVILLE');B('wattson','Wattson','Leader','mauville-city','wattson','WATTSON_1',{end:1,sp:'Electric'})
B('tabitha-1','Tabitha','Team Magma','mt.-chimney','flannery','TABITHA_MT_CHIMNEY');B('maxie-1','Maxie','Team Magma','mt.-chimney','flannery','MAXIE_MT_CHIMNEY');B('flannery','Flannery','Leader','lavaridge-town','flannery','FLANNERY_1',{end:1,sp:'Fire'})
B('norman','Norman','Leader','petalburg-city','norman','NORMAN_1',{end:1,sp:'Normal'})
B('shelly-1','Shelly','Team Aqua','route-119','winona','SHELLY_WEATHER_INSTITUTE');RV(4,'ROUTE_119','route-119','winona');B('winona','Winona','Leader','fortree-city','winona','WINONA_1',{end:1,sp:'Flying'})
RV(5,'LILYCOVE','lilycove-city','tateliza');B('tabitha-2','Tabitha','Team Magma','magma-hideout','tateliza','TABITHA_MAGMA_HIDEOUT');B('maxie-2','Maxie','Team Magma','magma-hideout','tateliza','MAXIE_MAGMA_HIDEOUT');B('matt','Matt','Team Aqua','aqua-hideout','tateliza','MATT');B('tateliza','Tate & Liza','Leaders','mossdeep-city','tateliza','TATE_AND_LIZA_1',{end:1,dbl:1,sp:'Psychic'})
B('maxie-3','Maxie','Team Magma','mossdeep-city','juan','MAXIE_MOSSDEEP',{dbl:1});B('shelly-2','Shelly','Team Aqua','seafloor-cavern','juan','SHELLY_SEAFLOOR_CAVERN');B('archie','Archie','Team Aqua','seafloor-cavern','juan','ARCHIE');B('juan','Juan','Leader','sootopolis-city','juan','JUAN_1',{end:1,sp:'Water'})
B('wally-2','Wally','Trainer','victory-road','league','WALLY_VR_1');for(const[n,t]of[['Sidney','Dark'],['Phoebe','Ghost'],['Glacia','Ice'],['Drake','Dragon']])B(kebab(n),n,'Elite Four','ever-grande-city','league',n.toUpperCase(),{sp:t});B('champion','Wallace','Champion','ever-grande-city','league','WALLACE',{end:1,sp:'Water'})
B('steven','Steven','Trainer','meteor-falls','postgame','STEVEN')
for(const b of bosses)b.area=b.area.replace('mt.-','mt-')
const pools=[...w.pools,...o.pools,{area:'MAPSEC_ROUTE_101',pool:{method:'starter',from:'roxanne',requires:[],separateCatch:true,mons:['treecko','torchic','mudkip'].map(s=>({species:s,rate:null,min:5,max:5})),confidence:'verified'}}]
pools.push({area:'MAPSEC_ROUTE_119',pool:{method:'other',from:'winona',requires:['old-rod','hm-surf','badge-5'],mons:[{species:'feebas',rate:50,min:20,max:25}],confidence:'verified',note:'Any rod, only on six water tiles picked per save file'}})
const caps=bosses.filter(b=>b.endsSplit).map(b=>Math.max(...b.variants[0].team.map(m=>m.level)))
const areas=mkAreas(pools)
write({format:1,id:'emerald',title:'Emerald',region:'Hoenn',platform:'gba',baseGen:3,gameVersion:'English release',mechanics:{fairy:false,physicalSpecialSplit:false,activeAbilities:1,hiddenAbilities:false},run:'fixed',splits:mkSplits([...caps,null]),areas:ensureAreas(areas,o.items,bosses),items:o.items,bosses,changes:{species:{},moves:{},abilities:{}},sources:[{label:'pret/pokeemerald, the decompiled game',url:'https://github.com/pret/pokeemerald',note:'Encounters, items and teams. Splits come from walking the maps with the moves each badge allows.'}]})
