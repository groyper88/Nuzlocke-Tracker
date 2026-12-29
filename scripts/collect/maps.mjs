// Shared builder for games built on pokeemerald or pokefirered: turns the map checker's output (work/hoenn/*.json) into the game format.
import fs from 'node:fs'
import {Dex,HOME,SRC,kebab,norm,problems} from './lib.mjs'
import {spC,mvC,itC} from './cparse.mjs'
export let IDS=['roxanne','brawly','wattson','flannery','norman','winona','tateliza','juan','league','postgame']
let NM=['Roxanne','Brawly','Wattson','Flannery','Norman','Winona','Tate & Liza','Juan','Pokémon League','After the Champion']
let GYMS=['Rustboro','Dewford','Mauville','Lavaridge','Petalburg','Fortree','Mossdeep','Sootopolis'],DURING=null,NAMES={}
/** switch region: ids, names, req, gates, gyms, during, secNames */
export const configure=c=>{if(c.ids)IDS=c.ids;if(c.names)NM=c.names;if(c.req)REQ=c.req;if(c.gates)GATES=c.gates;if(c.gyms)GYMS=c.gyms;if(c.during)DURING=c.during;if(c.secNames)NAMES=c.secNames}
export const nxt=s=>IDS[Math.min(IDS.indexOf(s)+1,9)],late=(a,b)=>IDS.indexOf(a)>=IDS.indexOf(b)?a:b
export const mkSplits=(caps,names={},bosses={})=>IDS.map((id,i)=>({id,name:names[id]??NM[i],boss:id==='postgame'?null:bosses[id]??(id==='league'?'champion':id),levelCap:caps[i]??null,grantsOnClear:i<8?['badge-'+(i+1)]:i===8?['game-clear']:[],grantsDuring:(DURING??[['hm-cut'],['hm-flash','old-rod'],['hm-rock-smash','bike'],['hm-strength'],[],['hm-surf','hm-fly','good-rod'],['super-rod'],['hm-dive'],['hm-waterfall'],[]])[i].slice()}))
export let REQ={cut:['hm-cut','badge-1'],flash:['hm-flash','badge-2'],smash:['hm-rock-smash','badge-3'],strength:['hm-strength','badge-4'],surf:['hm-surf','badge-5'],fly:['hm-fly','badge-6'],dive:['hm-dive','badge-7'],waterfall:['hm-waterfall','badge-8'],mach:['bike'],acro:['bike']}
export const reqs=n=>[...new Set(n.flatMap(x=>REQ[x]))]
const need=n=>[n.includes('mach')&&'Mach Bike',n.includes('acro')&&'Acro Bike'].filter(Boolean)
export const slug=s=>kebab(s).replace(/[()&]/g,'').replace(/-+/g,'-')
const cap=s=>s?s[0].toUpperCase()+s.slice(1).toLowerCase():s
const SEC={MT_PYRE:'Mt. Pyre',MT_CHIMNEY:'Mt. Chimney',SS_TIDAL:'S.S. Tidal',VICTORY_ROAD2:'Victory Road',SAFARI_ZONE_AREA5:'Safari Zone',FIERY_PATH2:'Fiery Path',FIERY_PATH3:'Fiery Path',NAVEL_ROCK2:'Navel Rock'}
export const secName=s=>{s=s.replace('MAPSEC_','');if(NAMES[s])return NAMES[s];if(SEC[s])return SEC[s];const m=s.match(/^UNDERWATER_(\d+)$/);if(m)return'Underwater (Route '+m[1]+')';return s.replace(/\d+$/,x=>/ROUTE/.test(s)?x:'').split('_').map(cap).join(' ').trim()}
const spaced=s=>s.replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/_/g,' ')
/** floor or room, when the map is only part of the area */
export const part=(name,sec)=>{const n=norm(secName(sec)),q=name.split('_');let i=0,a='';while(i<q.length&&n.startsWith(norm(a+q[i]))){a+=q[i];i++}const r=q.slice(i).join('_');return r?spaced(r).replace(/\b(\d) R\b/g,'').replace(/(\d+)F (\d)R/,'$1F room $2'):''}
/** story gates that map reading cannot see: [map, item or '', first split, note] */
export let GATES=[[/DevonCorp_2F/,/givemon/,'norman'],[/DevonCorp_3F/,/./,'wattson'],[/PetalburgCity_Gym/,/./,'winona'],[/(Brendans|Mays)House_1F/,/./,'winona'],[/^RustboroCity$/,/BALL/,'brawly'],[/^Route116$/,/REPEAT_BALL|AGGRONITE/,'brawly'],[/^MauvilleCity$/,/BASEMENT_KEY|THUNDERBOLT/,'winona'],[/SlateportCity_Harbor/,/./,'juan'],[/DesertUnderpass/,/FOSSIL/,'postgame'],[/ProfessorBirchsLab/,/./,'postgame'],[/^SootopolisCity$/,/WATERFALL/,'league'],[/WandasHouse/,/./,'flannery'],[/^Route119$/,/HM.*FLY/,'winona'],[/WallysHouse/,/./,'winona'],[/StevensHouse/,/DIVE/,'juan'],[/StevensHouse/,/BELDUM/,'postgame'],[/LavaridgeTown$/,/GOGGLES/,'norman'],[/RusturfTunnel/,/STRENGTH/,'flannery'],[/SkyPillar_Top/,/./,'postgame'],[/SSTidal/,/./,'postgame'],[/^Route110$/,/ITEMFINDER/,'wattson'],[/ScottsHouse|BattleFrontier/,/./,'postgame'],[/SpaceCenter_1F/,/SUN_STONE/,'juan'],[/^LilycoveCity$/,/ALTARIANITE/,'winona']]
let TRICK=[null,'brawly','flannery','norman','winona','tateliza','juan','league','postgame']
const DROP=/^(EON_TICKET|MYSTIC_TICKET|AURORA_TICKET|OLD_SEA_MAP|DEVON_GOODS|LETTER|METEORITE|POKE_VIAL|.*_MAIL|SODA_POP|FRESH_WATER|LEMONADE|SHOAL_S\w+|ROOM_\d_KEY|MAGMA_EMBLEM|DEVON_SCOPE|HARBOR_MAIL|(RED|BLUE|GREEN|YELLOW|PINK)_SCARF|(?!POKE|AZURE|EON)\w+_FLUTE|ENIGMA_BERRY|SOOT_SACK|CONTEST_PASS|OAKS_PARCEL|TOWN_MAP|(SS|S_S)_TICKET|BIKE_VOUCHER|(TRI|RAINBOW)_PASS|FAME_CHECKER|TEACHY_TV|RUBY|SAPPHIRE|GOLD_TEETH)$/
const MARTKEEP=/^(TM|HM)|STONE$|ORB$|BAND$|LENS$|SPECS|SCARF|HERB$|VEST|SASH|ITE(_[XY])?$|BELT|GEM$|PLATE$|MINT|CAPSULE|PATCH|CAP$|INCENSE|CANDY|SCALE$|COAT$|EVIOLITE|HELMET|BOOTS|ROCK$|CLAY$|SEED$|FEATHER|DISK|DISC|UP_GRADE|TOOTH|PROTECTOR|ELECTIRIZER|MAGMARIZER|CLOTH|KINGS_ROCK|CLAW$|FANG$/
export const kindOf=c=>/^TM/.test(c)?'tm':/^HM/.test(c)?'hm':/BERRY$/.test(c)?'berry':/(ROD|BIKE|KEY|TICKET|CASE|PAIL|GOGGLES|ITEMFINDER|SCANNER|SCOPE|JAR|CHARM|EMBLEM|GOODS)$/.test(c)?'key':'item'
export function gate(r,item,conds){ // -> {from,sure}
  let from=r.split,sure=true,note,none=!from;if(none)from='roxanne'
  if(/_Gym/.test(r.name)&&/^(ITEM_|givemon)/.test(item))from=nxt(IDS[GYMS.findIndex(x=>r.name.startsWith(x))]??from)
  let hit=false;for(const[m,i,s]of GATES)if(m.test(r.name)&&i.test(item)){from=late(from,s);hit=true}
  for(const c of conds??[]){let m
    if(m=c.match(/^\+FLAG_BADGE0(\d)_GET/))from=late(from,IDS[+m[1]])
    else if(/^\+FLAG_(SYS_GAME_CLEAR|IS_CHAMPION)/.test(c))from='postgame'
    else if(m=c.match(/^\+FLAG_DEFEATED_(RUSTBORO|DEWFORD|MAUVILLE|LAVARIDGE|PETALBURG|FORTREE|MOSSDEEP|SOOTOPOLIS)_GYM/))from=late(from,nxt(IDS[['RUSTBORO','DEWFORD','MAUVILLE','LAVARIDGE','PETALBURG','FORTREE','MOSSDEEP','SOOTOPOLIS'].indexOf(m[1])]))
    else if(m=c.match(/TRICK_HOUSE_LEVEL=(\d)/)){from=late(from,TRICK[+m[1]]??from);note='Trick House, puzzle '+m[1];hit=true}
    else if(/^\+FLAG_(?!RECEIVED|VISITED|ADVENTURE|DAILY|HIDE|SYS|MET|ITEM|TEMP)/.test(c)&&!hit)sure=false
    else if(/^\?/.test(c)&&!hit)sure=false}
  if(r.k==='lost'&&!hit&&!/_Gym/.test(r.name)&&!/_Join_\d+$|DevonResearcherPostBattle/.test(r.script??''))sure=false
  if(none&&!hit&&!/_Gym/.test(r.name))from='postgame'
  return{from,sure,note}}
/** items and gift/static pools from the checker output */
export function objects(feat,{tmMoves={},tmNew={},hidden=true,mart=true,dropItem=()=>false}={}){
  const items=[],pools=[],seen=new Set()
  for(const r of feat){
    if(/MegaStoneTest/.test(r.script??''))continue // a test script nobody runs
    if(/SecretBase|BattleFrontier_|UnionRoom|Prototype|TrainerHill|TrickHouseEnd|BirthIsland|FarawayIsland|NavelRock/.test(r.name)&&!/OutsideWest|OutsideEast|ScottsHouse|BattleFrontier_Mart/.test(r.name))continue
    const sec=r.sec??feat.find(x=>x.map===r.map&&x.sec)?.sec??(/^SSTidal/.test(r.name)?'MAPSEC_SS_TIDAL':'MAPSEC_'+r.name.split('_')[0].replace(/([a-z])([A-Z0-9])/g,'$1_$2').toUpperCase())
    const area=slug(secName(sec)),pt=part(r.name,sec),L=r.k==='hid'?[[r.item,1,[]]]:r.items??[]
    for(const[i0,n,c]of L){
      let i=i0,isMart=false;if(i.startsWith('mart:')){if(!mart)continue;isMart=true;i=i.slice(5)}
      const g=gate(r,i,c)
      if(/^(givemon|giveegg|setwildbattle):/.test(i)){const[k,s]=i.split(':');if(/SPECIES_(NONE|EGG)$/.test(s))continue;const key=k+s+area;if(seen.has(key))continue;seen.add(key)
        const m=/DevonCorp|CinnabarIsland_PokemonLab/.test(r.name)?'fossil':/ProfessorOaksLab/.test(r.name)?'starter':/GameCorner/.test(r.name)?'game-corner':k==='giveegg'?'egg':k==='givemon'?'gift':'static'
        pools.push({area:sec,pool:{method:m,from:g.from,requires:reqs(r.need??[]),separateCatch:true,mons:[{species:spC(s),rate:null,min:n||null,max:n||null}],confidence:g.sure?'verified':'unverified',...(pt||g.note?{note:[g.note,pt].filter(Boolean).join(', ')}:{})}});continue}
      const b=i.replace('ITEM_','');if(b==='NONE'||DROP.test(b)&&!/^[TH]M/.test(b)||dropItem(b)||isMart&&!MARTKEEP.test(b))continue
      if(r.k==='hid'&&!hidden)continue
      const tm=b.match(/^(TM|HM)(\d*)_?(.*)$/),kind=isMart?'mart':kindOf(b);let id=itC(i),move
      if(tm){const e=tm[2]?{id:(tm[1]+tm[2]).toLowerCase(),move:tm[3]||tmMoves[tm[1]+tm[2]]}:Object.entries(tmMoves).filter(([k,v])=>k.startsWith(tm[1])&&v===tm[3]).map(([k,v])=>({id:k.toLowerCase(),move:tmNew[k]??v}))[0];if(!e){problems.push('tm '+b);continue}id=e.id;move=mvC(e.move)}
      const rq=reqs(r.need??[]),lying=!isMart&&(r.k==='hid'||r.t==='ball'),place=isMart?'Shop':r.k==='hid'?'Hidden':r.t==='ball'?'On the ground':/_Gym/.test(r.name)?'Gym leader':/GameCorner/.test(r.name)?'Game Corner prize':'Given by a person'
      // Two of the same thing lying in one area stay apart when they open at different times; shops and people count once, from the earliest
      const key=lying?[id,area,place,g.from,rq].join():[id,area,isMart].join(),old=seen.has(key)&&items.find(x=>x._k===key)
      if(old){if(lying){old.qty=(old.qty??1)+1;if(pt&&!old.how.split(', ').includes(pt))old.how+=', '+pt}else if(IDS.indexOf(g.from)<IDS.indexOf(old.from)){old.from=g.from;old.requires=rq}continue}seen.add(key)
      const aide=r.k==='obj'&&(r.script??'').includes('Aide')&&NAMES.MT_MOON&&{HM05:10,EVERSTONE:20,ITEMFINDER:30,AMULET_COIN:40,EXP_SHARE:50}[b]
      const how=[aide?`From Oak's aide, for ${aide} kinds caught`:place,pt,g.note,...need(r.need??[]).map(x=>'needs the '+x)].filter(Boolean).join(', ')
      items.push({item:id,kind,...(tm?{move}:{}),area,from:g.from,requires:reqs(r.need??[]),...(n>1?{qty:n}:{}),how,confidence:g.sure?'verified':'unverified',_sec:sec,_k:key})}}
  for(const i of items)delete i._k
  return{items,pools}}
const FIELD=[['land_mons','land','walk'],['water_mons','water','surf'],['rock_smash_mons','smash','rock-smash']]
/** wild pools from a wild_encounters.json, placed with the checker output */
export function wild(R,feat,{scaled=false,honeyFrom='brawly',rod={old:'brawly',good:'winona',super:'tateliza'},capAt}={}){
  const j=typeof R==='string'?JSON.parse(fs.readFileSync(R+'src/data/wild_encounters.json','utf8')):null,G=j?j.wild_encounter_groups.find(g=>g.for_maps):R,rate=Object.fromEntries(G.fields.map(f=>[f.type,f])),out=[],miss=[],seenMap=new Set()
  const at=(m,k)=>feat.find(r=>r.map===m&&r.k===k),info=m=>feat.find(r=>r.map===m&&r.sec)
  const agg=(mons,rates)=>{if(mons[0]?.chance!==undefined){const o={};for(const x of mons){const s=G.name(x.species.slice(8)),e=o[s]??={species:s,rate:0,min:x.min_level,max:x.max_level};e.rate+=x.chance;e.min=Math.min(e.min,x.min_level);e.max=Math.max(e.max,x.max_level)}return Object.values(o)}const o={};mons.forEach((x,i)=>{if(!rates[i]||x.species==='SPECIES_NONE')return;const s=spC(x.species),e=o[s]??={species:s,rate:0,min:x.min_level,max:x.max_level};e.rate+=rates[i];e.min=Math.min(e.min,x.min_level);e.max=Math.max(e.max,x.max_level)});return Object.values(o)}
  for(const e of G.encounters){if(seenMap.has(e.map))continue;seenMap.add(e.map);const inf=info(e.map)
    const add=(method,from,need,mons,note)=>mons.length&&out.push({area:inf.sec,pool:{method,from,requires:need,mons,confidence:'verified',...([part(inf.name,inf.sec),note].filter(Boolean).length?{note:[part(inf.name,inf.sec),note].filter(Boolean).join(', ')}:{})}})
    if(!inf){miss.push(e.map);continue}
    for(const[f,k,method]of FIELD){if(!e[f]||!e[f].encounter_rate&&f!=='land_mons')continue;const a=at(e.map,k);if(!a){miss.push(e.map+':'+k);continue}add(method,a.split,reqs(a.need),agg(e[f].mons,rate[f]?.encounter_rates),need(a.need).map(x=>'needs the '+x).join(', '))}
    if(e.honey_mons){const a=at(e.map,'land');if(a)add('honey',late(a.split,honeyFrom),['honey',...reqs(a.need)],agg(e.honey_mons.mons,rate.honey_mons.encounter_rates),'use Honey in the grass')}
    if(e.hidden_mons){const a=at(e.map,'land')??at(e.map,'water');if(a)add('other',a.split,reqs(a.need),agg(e.hidden_mons.mons,rate.hidden_mons.encounter_rates),'hidden, found with the DexNav')}
    if(e.rods){const a=at(e.map,'fish');if(!a)miss.push(e.map+':fish');else for(const g in e.rods)add(g+'-rod',late(a.split,rod[g]),[g+'-rod',...reqs(a.need)],agg(e.rods[g]))}
    if(e.fishing_mons){const a=at(e.map,'fish'),r=rate.fishing_mons;if(!a){miss.push(e.map+':fish');continue}
      for(const g of['old','good','super']){const ix=(r.groups?.[g+'_rod'])??{old:[0,1],good:[2,3,4],super:[5,6,7,8,9]}[g],from=late(a.split,rod[g]);add(g+'-rod',from,[g+'-rod',...reqs(a.need)],agg(ix.map(i=>e.fishing_mons.mons[i]),ix.map(i=>r.encounter_rates[i])))}}}
  if(scaled)for(const x of out)for(const m of x.pool.mons)m.min=m.max=null
  return{pools:out,miss}}
/** areas from pools, merging identical pools of several floors */
export function mkAreas(P){const A=new Map();for(const{area:s,pool:p}of P){const n=secName(s),id=slug(n);if(!A.has(id))A.set(id,{id,name:n,pools:[]});const L=A.get(id).pools,k=x=>JSON.stringify([x.method,x.from,x.requires,x.mons]);const o=L.find(x=>k(x)===k(p));if(o){if(p.note&&o.note&&!o.note.split(', ').includes(p.note))o.note+=', '+p.note;continue}L.push(p)}
  const o=[...A.values()];for(const a of o)a.pools.sort((x,y)=>IDS.indexOf(x.from)-IDS.indexOf(y.from));return o.sort((x,y)=>IDS.indexOf(x.pools[0].from)-IDS.indexOf(y.pools[0].from))}
export const ensureAreas=(areas,items,bosses)=>{const ids=new Set(areas.map(a=>a.id));for(const i of[...items,...bosses]){if(!ids.has(i.area)){ids.add(i.area);areas.push({id:i.area,name:i._sec?secName(i._sec):i.area.split('-').map(cap).join(' ').replace(/^Mt /,'Mt. '),pools:[]})}delete i._sec}return areas}
