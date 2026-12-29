// Emerald Rogue EX. Nothing is placed: the run decides. This file works out, from the game's own rules, what CAN show up at each stage.
import fs from 'node:fs'
import {SRC,Dex,norm,kebab,mv,ab,it,write,problems} from './lib.mjs'
const R=SRC+'rogue_ex/',T=s=>s[0]+s.slice(1).toLowerCase(),read=f=>fs.readFileSync(R+f,'utf8')
// The builder writes to data/games; move the file to data/generated until the app reads run: "generated".
// species names
const FX={NIDORAN_F:'nidoranf',NIDORAN_M:'nidoranm',MR_MIME:'mrmime',BASCULEGION_MALE:'basculegion',BASCULEGION_FEMALE:'basculegionf',OINKOLOGNE_MALE:'oinkologne',INDEEDEE_MALE:'indeedee',MEOWSTIC_MALE:'meowstic',WORMADAM_PLANT_CLOAK:'wormadam',BURMY_PLANT_CLOAK:'burmy',LYCANROC_MIDDAY:'lycanroc',MAUSHOLD_FAMILY_OF_THREE:'maushold',MAUSHOLD_FAMILY_OF_FOUR:'mausholdfour',DUDUNSPARCE_TWO_SEGMENT:'dudunsparce',TAUROS_PALDEAN_COMBAT_BREED:'taurospaldeacombat',TAUROS_PALDEAN_BLAZE_BREED:'taurospaldeablaze',TAUROS_PALDEAN_AQUA_BREED:'taurospaldeaaqua',DARMANITAN_GALARIAN:'darmanitangalar',DARMANITAN_ZEN_MODE_GALARIAN:'darmanitangalarzen',ZACIAN_CROWNED_SWORD:'zaciancrowned',ZAMAZENTA_CROWNED_SHIELD:'zamazentacrowned'}
const sid=x=>{x=x.replace('SPECIES_','');let n=FX[x]??norm(x);let s=Dex.species.get(n)
  if(!s.exists){n=norm(x.replace('ALOLAN','ALOLA').replace('GALARIAN','GALAR').replace('HISUIAN','HISUI').replace('PALDEAN','PALDEA').replace(/_(CLOAK|STYLE|FORM|FORME|MODE|SIZE|RIDER|STRIPED|MASK|FLOWER)$/,'').replace('_FEMALE','F').replace('_MALE',''));s=Dex.species.get(n)}
  return s.exists?s:null}
const SN=s=>{const d=sid(s);if(!d){problems.push("sp "+s);return null}return kebab(d.name)}
// evolutions
const evo={},enabled=new Set
for(let g=1;g<=9;g++){const s=read(`src/data/pokemon/species_info/gen_${g}.h`);const P=[...s.matchAll(/^\s*\[SPECIES_(\w+)\]\s*=/gm)]
  P.forEach((m,i)=>{const b=s.slice(m.index,P[i+1]?.index??s.length);enabled.add(m[1]);const e=b.match(/\.evolutions\s*=\s*EVOLUTION\(([\s\S]*?)\),\s*\n/);if(e)evo[m[1]]=[...e[1].matchAll(/\{(EVO_\w+),\s*([^,{}]+),\s*SPECIES_(\w+)/g)].map(x=>({m:x[1],p:x[2].trim(),to:x[3]}))})}
const setE=(a,i,o)=>{if(evo[a]?.[i])Object.assign(evo[a][i],o)}
setE('AZURILL',0,{m:'EVO_LEVEL',p:'10'});setE('YAMASK_GALARIAN',0,{m:'EVO_LEVEL',p:'34'});setE('MELTAN',0,{m:'EVO_ITEM'});setE('SLIGGOO',0,{m:'EVO_LEVEL'})
evo.BASCULIN_WHITE_STRIPED=[{m:'EVO_LEVEL_MALE',p:'36',to:'BASCULEGION_MALE'},{m:'EVO_LEVEL_FEMALE',p:'36',to:'BASCULEGION_FEMALE'}]
for(const s of['PIKACHU','EXEGGCUTE','CUBONE','KOFFING','MIME_JR','QUILAVA','DEWOTT','PETILIL','RUFFLET','GOOMY','BERGMITE','DARTRIX','SLIGGOO'])setE(s,1,{m:'EVO_ITEM'})
setE('URSARING',0,{m:'EVO_ITEM'});setE('URSARING',1,{m:'EVO_ITEM'});setE('BISHARP',0,{m:'EVO_ITEM'});setE('GIMMIGHOUL',0,{m:'EVO_ITEM'});for(const s of['PAWMO','BRAMBLIN','RELLOR'])setE(s,0,{m:'EVO_LEVEL',p:'20'})
if(evo.MILCERY)evo.MILCERY=[{m:'EVO_LEVEL',p:'30',to:'ALCREMIE_STRAWBERRY'}]
const LVLM=new Set('EVO_LEVEL EVO_LEVEL_ATK_GT_DEF EVO_LEVEL_ATK_EQ_DEF EVO_LEVEL_ATK_LT_DEF EVO_LEVEL_SILCOON EVO_LEVEL_CASCOON EVO_LEVEL_NINJASK EVO_LEVEL_SHEDINJA EVO_LEVEL_DAY EVO_LEVEL_NIGHT EVO_LEVEL_FEMALE EVO_LEVEL_MALE EVO_LEVEL_DUSK EVO_LEVEL_NATURE_AMPED EVO_LEVEL_NATURE_LOW_KEY EVO_LEVEL_FAMILY_OF_THREE EVO_LEVEL_FAMILY_OF_FOUR EVO_LEVEL_TWO_SEGMENT EVO_LEVEL_THREE_SEGMENT'.split(' '))
// profiles: types, stats, abilities, learnsets, usage
const prof={},use={},hold={},dir=R+'src/data/rogue/pokemon/expansion/'
for(const d of fs.readdirSync(dir)){const f=dir+d+'/expansion_profile.json';if(!fs.existsSync(f))continue;const j=JSON.parse(fs.readFileSync(f))
  for(const c of j.CompetitiveSets??[]){for(const m of c.Moves??[])use[m]=(use[m]??0)+1;if(c.Item)hold[c.Item]=(hold[c.Item]??0)+1}
  for(const[k,v]of Object.entries(j.PerSpecies??{}))prof[k.replace('SPECIES_','')]={...v,lv:j.LevelUpMoves,tm:j.TutorMoves}}
const G=Dex.forGen(9),baby=new Set(Object.values(evo).flat().map(e=>e.to))
const legend=s=>{const d=sid(s);if(!d)return true;return d.tags?.some(t=>/Legendary|Mythical|Ultra Beast/.test(t))}
const typ=s=>(prof[s]?.Types??[]).map(t=>T(t.replace('TYPE_','')))
const FORM=/^(Alola|Galar|Hisui|Paldea.*)$|^(Sandy|Trash|Sky|Fan|Frost|Heat|Mow|Wash|Origin|Blue-Striped|White-Striped|Summer|Autumn|Winter|F|Pa'u|Pom-Pom|Sensu|Dusk|Midnight|Low-Key|Antique|Artisan|Masterpiece|Droopy|Stretchy|Blue|Yellow|White|Four|Three-Segment)$/,okForm=s=>{const d=sid(s);if(/^Unown-/.test(d.name))return false;return !d.forme||(FORM.test(d.forme)&&!/^(Flab|Floette|Florges)/.test(d.name))}
const roots=Object.keys(prof).filter(s=>enabled.has(s)&&!baby.has(s)&&!/_MEGA|_GMAX|_GIGANTAMAX|PRIMAL|_TERA$|TERASTAL|STELLAR|ZEN_MODE|SUNSHINE|HERO|ROAMING|_ORIGINAL|TOTEM|COSPLAY|_CAP$|_CAP_/.test(s)&&sid(s)&&okForm(s)&&!sid(s).battleOnly&&!sid(s).requiredItem&&prof[s].BaseStats?.HP>0&&!legend(s))
const paradox=s=>sid(s)?.tags?.includes('Paradox')
const chain=s=>[s,...(evo[s]??[]).flatMap(e=>chain(e.to))]
const grow=(s,l)=>{const n=(evo[s]??[]).filter(e=>prof[e.to]&&((LVLM.has(e.m)&&+e.p<=l)||(/^EVO_(MOVE_TYPE|LEVEL_30_NATURE)$/.test(e.m)&&l>30)));return n.length?n.flatMap(e=>grow(e.to,l)):[s]}
const caps=[15,25,35,45,55,65,75,85,88,91,94,97,100,100],ids=['gym-1','gym-2','gym-3','gym-4','gym-5','gym-6','gym-7','gym-8','elite-1','elite-2','elite-3','elite-4','champion','final-champion']
const TY=['Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark','Fairy'],pools={}
ids.forEach((id,d)=>{const lim=Math.max(1,caps[d]-13);for(const t of TY){const out=new Set;for(const r of roots){if(!chain(r).some(s=>typ(s).includes(t)))continue;for(const s of grow(r,lim)){if(!typ(s).includes(t))continue;if(paradox(s)&&d<4)continue;const n=SN(s);if(n)out.add(n)}}pools[`wild:${id}:${t.toLowerCase()}`]=[...out].sort()}})
// routes
const rt=read('src/data/rogue_routes.h').split('sRogueRouteTable[]')[1].split('gRogueRouteTable')[0]
for(const b of rt.split(/\n    \{\n/).slice(1)){const reg=b.match(/ROUTE_FLAG_(\w+)/)?.[1],map=b.match(/ROUTE_MAP\((\w+)\)/)?.[1],ty=b.match(/wildTypeTable = \{([^}]*)\}/)?.[1],dr=b.match(/dropRarity = (\d)/)?.[1]??'0';if(!map)continue
  pools['route:'+kebab(map.replace('ROGUE_ROUTE_',''))]=ty.split(',').map(x=>x.trim().replace('TYPE_','').toLowerCase()).concat('drops-'+dr)}
// legendaries
pools.legendary=[...new Set([...read('src/data/rogue_routes.h').split('sRogueLegendaryEncounters[]')[1].split('gRogueLegendaryEncounterInfo')[0].matchAll(/ENCOUNTER_MAP\(SPECIES_(\w+)/g)].map(m=>sid(m[1])).filter(Boolean).map(s=>kebab(s.name)))]
// TMs and their run price
const mvs=read('src/data/battle_moves.h'),MB={};for(const m of mvs.matchAll(/^\s*\[MOVE_(\w+)\]\s*=\s*\{([\s\S]*?)^    \},/gm)){if(MB[m[1]])continue;const v=k=>{const x=m[2].match(new RegExp('\\.'+k+'\\s*=\\s*(\\d+)'));return x?+x[1]:0};MB[m[1]]={p:v('power'),a:v('accuracy'),pp:v('pp')}}
const price=m=>{if(m==='BATON_PASS')return 3500;const b=MB[m],D=Dex.moves.get(norm(m));let p=b?.p||D.basePower,a=b?.a??0,pp=b?.pp||D.pp,c=0;if(m==='RETURN')p=110
  c+=a===100||a===0?500:a>=90?250:a>=75?200:a>=50?100:0;c+=pp<=5?1000:pp<=10?500:pp<=20?250:pp<=30?100:0;c+=p===0?1000:p>=110?2000:p>=100?1500:p>=90?1000:p>=70?500:p>=50?250:150
  const u=use['MOVE_'+m]??0;c+=u>=300?3000:u>=200?2500:u>=75?2000:u>=50?1500:u>=20?1000:0;return Math.max(100,Math.floor(c/2))*4}
const pm=read('src/data/party_menu.h'),tms=[];for(const m of pm.split('#else')[0].matchAll(/\[ITEM_TM(\d\d) - ITEM_TM01\] = MOVE_(\w+)/g))if(+m[1]<=50)tms.push([m[1],m[2],price(m[2])])
const lo=(d,r)=>50+100*(d+r),hi=(d,r)=>300+800*(d+r)
pools.tm=tms.map(([n,m])=>`tm${n}:${mv(m)}`)
ids.forEach((id,d)=>{pools['tm-ground:'+id]=tms.filter(([,,p])=>p>=lo(d,0)&&p<=hi(d,3)).map(([n])=>'tm'+n)})
// held items
const its=read('src/data/items.h'),ban=/BERRY|_MAIL|SCARF$|EVERSTONE|LUCKY_EGG|EXP_SHARE|SOOTHE_BELL|_Z$|MACHO_BRACE|POWER_(WEIGHT|BRACER|BELT|LENS|BAND|ANKLET)|INCENSE$x/,held=[]
for(const m of its.matchAll(/^\s*\[ITEM_(\w+)\]\s*=\s*\{([\s\S]*?)^    \},/gm)){if(!/\.holdEffect\s*=/.test(m[2])||(ban.test(m[1])&&m[1]!=='CHOICE_SCARF'))continue;const D=Dex.items.get(norm(m[1]));if(!D.exists||D.megaStone||D.zMove||D.isPokeball)continue
  let p=1000+Math.floor(Math.min(hold['ITEM_'+m[1]]??0,280)/4)*100;if(/_PLATE$|_DRIVE$|_MEMORY$|^SOUL_DEW$|_ORB$/.test(m[1])&&!/LIFE|FLAME|TOXIC/.test(m[1]))p=5000;held.push([kebab(D.name),p])}
ids.forEach((id,d)=>{pools['held-ground:'+id]=d<=3?[]:held.filter(([,p])=>p>=lo(d,0)&&p<=hi(d,3)).map(([n])=>n)})
pools['held-shop']=held.map(x=>x[0])
// trainers
const bosses=[],who={gyms:[],elite:[],champ:[],rivals:[]}
for(const r of['kanto','johto','hoenn','sinnoh','unova','kalos','alola','galar','paldea','rogue']){let sec=null;for(const l of read(`src/data/rogue/trainers/${r}.json`).split('\n')){let m;if((m=l.match(/^        "(rivals|gyms|elite|champ)":/)))sec=m[1];else if(sec&&(m=l.match(/^ +"name": "([^"]+)"/)))who[sec].push({n:m[1],r,t:'any'});else if(sec&&(m=l.match(/"type_assignment": "TYPE_(\w+)"|"type_assignment": "(\w+)"/))&&who[sec].length){const t=(m[1]??m[2]).toLowerCase();if(t!=='none')who[sec].at(-1).t=t}}}
const nm=s=>s.toLowerCase().replace(/(^|[ _&-])([a-z])/g,(_,a,b)=>(a==='_'?' ':a)+b.toUpperCase()).replace(/{.*?}/g,'')
for(const[k,l]of Object.entries({gyms:'gym-leaders',elite:'elite-four',champ:'champions',rivals:'rivals'}))pools[l]=[...new Set(who[k].map(x=>`${nm(x.n)}|${x.t}|${x.r}`))]
const splits=ids.map((id,d)=>({id,name:d<8?'Gym '+(d+1):d<12?'Elite Four '+(d-7):d===12?'Champion':'Final Champion',boss:'boss-'+id,levelCap:caps[d],grantsOnClear:d<8?['badge-'+(d+1)]:d===13?['game-clear']:[],grantsDuring:[]}))
const areas=[{id:'adventure',name:'Adventure path',pools:[]}]
for(const[i,s]of splits.entries())bosses.push({id:s.boss,name:s.name,title:i<8?'Leader':i<12?'Elite Four':'Champion',area:'adventure',split:s.id,endsSplit:true,variants:[],confidence:'verified'})
// species changes
const sc={};for(const[s,p]of Object.entries(prof)){const d=sid(s);if(!d||/GMAX|GIGANTAMAX/.test(s)||!(p.BaseStats?.HP>0))continue;const b=G.species.get(d.name).exists?G.species.get(d.name):d,c={},t=[...new Set(typ(s))]
  if(t.length&&t.join()!==b.types.join())c.types=t
  const S={HP:'hp',Attack:'atk',Defense:'def',SpAttack:'spa',SpDefense:'spd',Speed:'spe'},bs={};for(const[k,v]of Object.entries(p.BaseStats??{}))if(v!==b.baseStats[S[k]])bs[S[k]]=v;if(Object.keys(bs).length)c.baseStats=bs
  const A=[...new Set((p.Abilities??[]).filter(a=>a!=='ABILITY_NONE').map(a=>ab(/AS_ONE/.test(a)?'As One':a.replace('ABILITY_',''))))],B=Object.entries(b.abilities).filter(([k])=>k!=='S').map(([,v])=>v);if(A.length&&[...A].sort().join()!==[...new Set(B)].sort().join())c.abilitySlots=[A]
  if(Object.keys(c).length)sc[kebab(d.name)]=c}
console.log('roots',roots.length,'routes',Object.keys(pools).filter(k=>k[0]==='r'&&k.startsWith('route')).length,'tms',tms.length,'held',held.length,'leaders',pools['gym-leaders'].length,pools['elite-four'].length,pools.champions.length,pools.rivals.length,'legend',pools.legendary.length)
console.log('forms',roots.filter(s=>sid(s).forme).map(s=>kebab(sid(s).name)).join(' ').slice(0,1500));console.log('wild gym-1 fire',pools['wild:gym-1:fire'].length,pools['wild:gym-1:fire'].slice(0,6).join(),'| gym-4 fire',pools['wild:gym-4:fire'].slice(0,8).join(),'| tm gym-1',pools['tm-ground:gym-1'].length,'gym-3',pools['tm-ground:gym-3'].length,'| changes',Object.keys(sc).length,JSON.stringify(Object.entries(sc).slice(0,3)))
const o=write({format:1,id:'emerald-rogue',title:'Emerald Rogue EX',region:'Any',platform:'gba',baseGen:9,gameVersion:'2.x, September 2026 source',mechanics:{fairy:true,physicalSpecialSplit:true,activeAbilities:1,hiddenAbilities:true},logo:'emerald-logo',run:'generated',splits,areas,items:[],bosses,changes:{species:sc,moves:{},abilities:{}},pools,sources:[{label:'Pokabbie/pokeemerald-rogue, expansion branch',url:'https://github.com/Pokabbie/pokeemerald-rogue/tree/expansion',note:'Every rule and list comes from the source code. Lists say what can appear at a stage; the run picks from them.'}]})
fs.writeFileSync('/tmp/rogue_unm.txt',Object.keys(prof).filter(s=>!sid(s)).join(' '))
