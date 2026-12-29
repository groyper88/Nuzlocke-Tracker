// Reads data tables from pokeemerald-style C sources as text (nothing is compiled or run).
import fs from 'node:fs'
import {Dex,norm,kebab,problems} from './lib.mjs'
const rd=f=>fs.readFileSync(f,'utf8')
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'')
/** resolves #ifdef X / #else / #endif for the given defined names */
export const pre=(s,defs)=>{const out=[],st=[];for(const l of s.split('\n')){let m;if(m=l.match(/^\s*#\s*(ifdef|ifndef)\s+(\w+)/)){const d=defs.includes(m[2]);st.push(m[1]==='ifdef'?d:!d);continue}if(m=l.match(/^\s*#\s*if\b(.*)/)){st.push(!/^\s*0/.test(m[1]));continue}if(/^\s*#\s*else/.test(l)){st.push(!st.pop());continue}if(/^\s*#\s*endif/.test(l)){st.pop();continue}if(st.every(Boolean))out.push(l)}return out.join('\n')}
/** [KEY] = { ... } blocks */
export const blocks=(s,p)=>{const o={},re=new RegExp('\\[('+p+'\\w*)\\]\\s*=\\s*\\{','g');let m;while(m=re.exec(s)){let d=1,i=re.lastIndex;for(;d&&i<s.length;i++){if(s[i]==='{')d++;else if(s[i]==='}')d--}o[m[1].slice(p.length)]=s.slice(re.lastIndex,i-1);re.lastIndex=i}return o}
const F=(b,k)=>b.match(new RegExp('\\.'+k+'\\s*=\\s*([^,\\n]+)'))?.[1].trim()
const L=(b,k)=>b.match(new RegExp('\\.'+k+'\\s*=\\s*\\{([^}]*)\\}'))?.[1].split(',').map(x=>x.trim()).filter(Boolean)
const cap=s=>s[0].toUpperCase()+s.slice(1).toLowerCase()
const TY=t=>({MYSTERY:'???'})[t]??cap(t)
const FORM=[[/_ALOLAN$/,'alola'],[/_GALARIAN$/,'galar'],[/_HISUIAN$/,'hisui'],[/_MEGA_X$/,'megax'],[/_MEGA_Y$/,'megay'],[/_MEGA$/,'mega'],[/_PRIMAL$/,'primal']]
const SPX={SHELLOS_EAST_SEA:'shellos',GASTRODON_EAST_SEA:'gastrodon',DARMANITAN_ZEN_MODE_GALARIAN:'darmanitangalarzen',EISCUE_NOICE_FACE:'eiscuenoice',INDEEDEE_FEMALE:'indeedeef',MEOWSTIC_FEMALE:'meowsticf',BASCULEGION_FEMALE:'basculegionf',ZACIAN_CROWNED_SWORD:'zaciancrowned',ZAMAZENTA_CROWNED_SHIELD:'zamazentacrowned',NIDORAN_F:'nidoranf',NIDORAN_M:'nidoranm',UNOWN_A:'unown',DARMANITAN_GALARIAN_ZEN_MODE:'darmanitangalarzen',DARMANITAN_ZEN_MODE:'darmanitanzen',ZYGARDE_10:'zygarde10',CASTFORM_SUNNY:'castformsunny',KYUREM_WHITE:'kyuremwhite',NECROZMA_DUSK_MANE:'necrozmaduskmane',NECROZMA_DAWN_WINGS:'necrozmadawnwings',ROTOM_WASH:'rotomwash'}
export const custom={} // CONST -> {id,name}
export const spC=c=>{c=c.replace(/^SPECIES_/,'');if(custom[c])return custom[c].id;let n=SPX[c];if(!n){n=c;for(const[r,x]of FORM)if(r.test(n)){n=n.replace(r,'')+x;break}n=norm(n)}
  let s=Dex.species.get(n);if(!s.exists)s=Dex.species.get(n.replace(/(style|cloak|forme?|plumage|mode|drive|flower|trim|size)$/,''));if(!s.exists||s.num<=0){problems.push('sp '+c);return kebab(c)}return kebab(s.name)}
const MVX={FAINTATTACK:'feintattack',VICEGRIP:'visegrip',HIJUMPKICK:'highjumpkick',SMELLINGSALT:'smellingsalts',DOUBLESLAP:'doubleslap'}
export const customMv={}
export const mvC=c=>{c=c.replace(/^MOVE_/,'');if(customMv[c])return customMv[c].id;const m=Dex.moves.get(MVX[c.replace(/_/g,'')]??({VICE_GRIP:'visegrip',FAINT_ATTACK:'feintattack',HI_JUMP_KICK:'highjumpkick',SMELLING_SALT:'smellingsalts'})[c]??norm(c));if(!m.exists||m.isNonstandard==='CAP'){problems.push('mv '+c);return kebab(c)}return kebab(m.name)}
export const customAb={}
export const abC=c=>{c=c.replace(/^ABILITY_/,'');if(customAb[c])return customAb[c];const a=Dex.abilities.get(norm(c));if(!a.exists){problems.push('ab '+c);return c}return a.name}
export const itC=c=>{c=c.replace(/^ITEM_/,'');const m=c.match(/^(TM|HM)(\d+)/);if(m)return (m[1]+m[2]).toLowerCase();const i=Dex.items.get(norm(c));return i.exists?kebab(i.name):kebab(c)}
export function source(R,{defs=[],textNames=true}={}){
  const P=f=>strip(pre(rd(R+f),defs)),ex=f=>fs.existsSync(R+f)
  const quote=(f,p)=>ex(f)?Object.fromEntries([...rd(R+f).matchAll(new RegExp('\\['+p+'(\\w+)\\]\\s*=\\s*_\\("([^"]*)"\\)','g'))].map(m=>[m[1],m[2]])):{}
  const TR=ex('src/data/trainers.h')?'src/data/trainers.h':'src/data/trainers_en.h'
  const base=blocks(P(ex('src/data/pokemon/species_info.h')?'src/data/pokemon/species_info.h':'src/data/pokemon/base_stats.h'),'SPECIES_')
  const species={}
  for(const[k,b]of Object.entries(base)){const t=L(b,'types')??[F(b,'type1'),F(b,'type2'),F(b,'type3')].filter(Boolean);if(!t.length||/^OLD_UNOWN/.test(k)||!F(b,'baseHP'))continue
    species[k]={types:[...new Set(t.map(x=>TY(x.replace('TYPE_',''))))],bs:{hp:+F(b,'baseHP'),at:+F(b,'baseAttack'),df:+F(b,'baseDefense'),sa:+F(b,'baseSpAttack'),sd:+F(b,'baseSpDefense'),sp:+F(b,'baseSpeed')},abilities:(L(b,'abilities')??[F(b,'ability1'),F(b,'ability2')].filter(x=>x&&x!=='ABILITY_NONE')),innates:(L(b,'innates')??[]).filter(x=>x!=='ABILITY_NONE')}}
  const moves={};for(const[k,b]of Object.entries(blocks(P(ex('src/data/battle_moves.h')?'src/data/battle_moves.h':'src/data/battle_moves.c'),'MOVE_'))){if(k==='NONE')continue;const c=F(b,'split')??F(b,'category');moves[k]={type:TY((F(b,'type')??'TYPE_NORMAL').replace('TYPE_','')),basePower:+F(b,'power')||0,accuracy:+F(b,'accuracy')||0,pp:+F(b,'pp'),priority:parseInt(F(b,'priority')??'0'),category:c?cap(c.replace(/(SPLIT|DAMAGE_CATEGORY)_/,'')):undefined}}
  const ls=P('src/data/pokemon/level_up_learnsets.h'),lt={};for(const m of ls.matchAll(/(\w+LevelUpLearnset\w*)\[\]\s*=\s*\{([\s\S]*?)\}/g))lt[m[1]]=[...m[2].matchAll(/LEVEL_UP_MOVE\(\s*(\d+)\s*,\s*(MOVE_\w+)/g)].map(x=>[+x[1],x[2]])
  const lp={};for(const m of P('src/data/pokemon/level_up_learnset_pointers.h').matchAll(/\[SPECIES_(\w+)\]\s*=\s*(\w+)/g))lp[m[1]]=lt[m[2]]
  const evo={};{const s=P('src/data/pokemon/evolution.h');for(const[k,b]of Object.entries(blocks(s,'SPECIES_')))evo[k]=[...b.matchAll(/\{\s*(EVO_\w+)\s*,\s*(\w+)\s*,\s*SPECIES_(\w+)\s*(?:,[^}]*)?\}/g)].map(m=>[m[1],m[2],m[3]])}
  const spreads=ex('src/data/trainer_spreads.h')?blocks(P('src/data/trainer_spreads.h'),'SPREAD_'):{}
  const partySrc=P('src/data/trainer_parties.h'),parties={}
  for(const m of partySrc.matchAll(/((?:sParty|gTrainerParty)_\w+)\[\]\s*=\s*\{/g)){let i=m.index+m[0].length,d=1,st=0;const L2=[];for(;d&&i<partySrc.length;i++){const c=partySrc[i];if(c==='{'){if(d===1)st=i+1;d++}else if(c==='}'){d--;if(d===1)L2.push(partySrc.slice(st,i))}}parties[m[1]]=L2}
  const mon=b=>{const g=k=>F(b,k),mv=b.match(/\.moves\s*=\s*\{?([^}]*)/)?.[1].split(',').map(x=>x.trim()).filter(x=>/^MOVE_/.test(x)&&x!=='MOVE_NONE');const sp=g('spread')&&spreads[g('spread').replace('SPREAD_','')]
    const nums=(s)=>s?.split(',').map(x=>parseInt(x.trim())).filter(x=>!isNaN(x));const block=(s,k)=>s?.match(new RegExp('\\.'+k+'\\s*=\\s*\\{([^}]*)\\}','i'))?.[1]
    return{sp:g('species')?.replace('SPECIES_',''),lvl:parseInt(g('lvl')??g('level')),item:g('heldItem'),abi:g('ability'),moves:mv,evs:nums(sp?block(sp,'EVs'):block(b,'evs')),evOrder:sp?'spread':'party',nature:(g('nature')??F(sp??'','nature'))?.replace('NATURE_',''),ivs:nums(block(b,'ivs')??(sp&&block(sp,'IVs')))}}
  const trainers={};for(const[k,b]of Object.entries(blocks(P(TR),'TRAINER_'))){const p=(b.match(/\.party\s*=[^\n]*?((?:sParty|gTrainerParty)_\w+)/)??[])[1]??b.match(/(?:sParty|gTrainerParty)_\w+/)?.[0];const pi=b.match(/partyInsane\b[^\n]*?((?:sParty|gTrainerParty)_\w+)/)?.[1];trainers[k]={insane:pi?(parties[pi]??[]).map(mon):null,name:rd(R+TR).match(new RegExp('\\[TRAINER_'+k+'\\][\\s\\S]*?_\\("([^"]*)"'))?.[1],double:/doubleBattle\s*=\s*TRUE/.test(b),party:(parties[p]??[]).map(mon)}}
  return{species,moves,learn:lp,evo,trainers,names:{species:quote('src/data/text/species_names.h','SPECIES_'),moves:quote('src/data/text/move_names.h','MOVE_'),abilities:quote('src/data/text/abilities.h','ABILITY_')},R}}

const quiet=f=>{const n=problems.length,r=f(),bad=problems.length>n;problems.length=n;return bad?null:r}
const title=c=>c.split('_').map(x=>x[0]+x.slice(1).toLowerCase()).join(' ')
/** Registers species, moves and abilities that only the hack has, under the names used in its own text files. */
export function register(S){
  const used={};for(const k in S.species){const id=quiet(()=>spC(k));if(id&&!used[id])used[id]=k;else if(!id){const n=S.names.species[k],t=title(k),same=!n||Object.entries(S.names.species).some(([q,v])=>q!==k&&v===n);custom[k]={id:kebab(same?t:n),name:same?t:n}}}
  for(const k in S.moves)if(!quiet(()=>mvC(k))){const n=S.names.moves[k]??title(k);customMv[k]={id:kebab(n),name:n}}
  const all=new Set(Object.values(S.species).flatMap(s=>[...s.abilities,...s.innates]));for(const a of all){const k=a.replace('ABILITY_','');if(k!=='NONE'&&!quiet(()=>abC(k)))customAb[k]=S.names.abilities[k]&&S.names.abilities[k]!=='-------'?S.names.abilities[k]:title(k)}
  return used}
const unq=s=>s.replace(/\\[nlp]/g,' ').replace(/\{[^}]*\}/g,'').replace(/\s+/g,' ').replace(/\$$/,'').trim()
/** description texts: {CONST:text} */
export function descs(R,f,arr,p){if(!fs.existsSync(R+f))return{};const s=rd(R+f),t={};for(const m of s.matchAll(/(\w+)\[\]\s*=\s*_\(((?:\s*"(?:[^"\\]|\\.)*"\s*)+)\)/g))t[m[1]]=unq([...m[2].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>x[1]).join(''));const i=s.indexOf(arr),o={};for(const m of s.slice(i).matchAll(new RegExp('\\['+p+'(\\w+?)\\s*(?:-\\s*1\\s*)?\\]\\s*=\\s*(\\w+)','g')))o[m[1]]??=t[m[2]];return o}
const EV={EVO_FRIENDSHIP:'Friendship',EVO_FRIENDSHIP_DAY:'Friendship in the day',EVO_FRIENDSHIP_NIGHT:'Friendship at night',EVO_TRADE:'Trade',EVO_BEAUTY:'Beauty'}
const how=([m,p])=>{const n=/^\d+$/.test(p)?p:null;if(EV[m])return EV[m]+(n&&+n&&m==='EVO_BEAUTY'?' '+n:'');if(/^ITEM_/.test(p)){const i=Dex.items.get(norm(p.slice(5)));return(i.exists?i.name:title(p.slice(5)))+(/NIGHT|DAY|MALE|HOLD/.test(m)?' ('+title(m.replace(/^EVO_(ITEM_?)?/,'')).toLowerCase()+')':'')}
  if(/^MOVE_/.test(p))return'Knows '+title(p.slice(5));if(n){const r=title(m.replace(/^EVO_LEVEL_?/,'').replace(/^EVO_/,'')||'').toLowerCase();return'Level '+n+(r?' ('+r+')':'')}return title(m.replace('EVO_',''))+' '+title(p.replace(/^(SPECIES|TYPE|MAPSEC)_/,''))}
/** Everything that differs from the base generation, in the tracker's format. */
export function changesOf(S,gen,{used,allAbilities=false,teach=null}={}){
  const D=Dex.forGen(gen),R=S.R,out={species:{},moves:{},abilities:{}},B={hp:'hp',at:'atk',df:'def',sa:'spa',sd:'spd',sp:'spe'}
  const tmMoves=[...(strip(rd(R+'src/data/party_menu.h')).match(/sTMHMMoves\[\]\s*=\s*\{([\s\S]*?)\}/)?.[1]??'').matchAll(/MOVE_\w+/g)].map(m=>m[0])
  const tl={},idx=c=>{const m=c.match(/^(TM|HM)(\d+)/);return m[1]==='TM'?m[2]-1:null},nTm=[...rd(R+'include/constants/items.h').matchAll(/#define ITEM_TM(\d+)_/g)].reduce((a,m)=>Math.max(a,+m[1]),0)
  {const s=rd(R+'src/data/pokemon/tmhm_learnsets.h');for(const part of s.split(/\[SPECIES_/).slice(1)){const k=part.match(/^\w+/)[0];tl[k]=[...part.matchAll(/TMHM\d?\((TM|HM)(\d+)_\w+\)/g)].map(m=>tmMoves[(m[1]==='HM'?nTm:0)+ +m[2]-1]).filter(Boolean)}}
  const md=descs(R,'src/data/text/move_descriptions.h','gMoveDescriptionPointers','MOVE_'),ad=descs(R,'src/data/text/abilities.h','gAbilityDescriptionPointers','ABILITY_')
  for(const[k,m]of Object.entries(S.moves)){const id=mvC(k),b=D.moves.get(norm(id)),c=customMv[k],o={};if(!c&&!b.exists&&!Dex.moves.get(norm(id)).exists)continue;const q=c?null:b.exists?b:Dex.moves.get(norm(id))
    if(/^Z_|MAX_|G_MAX/.test(k)&&c)continue
    if(c){Object.assign(o,{name:c.name,type:m.type,category:m.category,power:m.basePower>1?m.basePower:0,accuracy:m.accuracy||null,pp:m.pp,priority:m.priority||0,desc:md[k]??''})}
    else{if(m.type!==q.type)o.type=m.type;if(m.category&&m.category!==q.category)o.category=m.category;if(m.basePower>1&&m.basePower!==q.basePower&&!/^Hidden Power/.test(q.name))o.power=m.basePower;const ba=q.accuracy===true?0:q.accuracy;if(m.accuracy!==ba)o.accuracy=m.accuracy||null;if(m.pp&&m.pp!==q.pp)o.pp=m.pp;if((m.priority||0)!==q.priority)o.priority=m.priority||0}
    if(Object.keys(o).length)out.moves[id]=o}
  const abs=new Set()
  for(const[k,s]of Object.entries(S.species)){if(k==='NONE'||k==='EGG')continue;const c=custom[k],id=spC(k);if(!c&&used[id]!==k)continue;const b=D.species.get(norm(id)),o={}
    if(c||!b.exists){o.name=c?.name??Dex.species.get(norm(id)).name;o.num=c?0:Dex.species.get(norm(id)).num}
    const full=c||!b.exists;if(full||s.types.join()!==b.types.join())o.types=s.types
    const bs={};for(const x in B)if(full||s.bs[x]!==b.baseStats[B[x]])bs[B[x]]=s.bs[x];if(Object.keys(bs).length)o.baseStats=bs
    const A=[...new Set(s.abilities.filter(x=>x!=='ABILITY_NONE').map(abC))],I=s.innates.map(abC);[...A,...I].forEach(x=>abs.add(x));const slots=[A,...I.map(x=>[x])];if(full||I.length||A.join()!==Object.entries(b.abilities).filter(([q])=>q!=='S').map(x=>x[1]).join())if(A.length)o.abilitySlots=slots
    const L=S.learn[k];if(L?.length)o.learnset=L.filter(x=>x[1]!=='MOVE_NONE').map(([level,m])=>({move:mvC(m),level}))
    const t=teach?.[k]??tl[k];if(t?.length)o.tms=[...new Set(t.map(mvC))]
    const e=(S.evo[k]??[]).filter(x=>!/MEGA|PRIMAL/.test(x[0]));if(e.length)o.evolutions=e.map(x=>({to:spC(x[2]),how:how(x)}))
    if(Object.keys(o).length)out.species[id]=o}
  for(const k in ad){const cu=customAb[k],n=cu??quiet(()=>abC(k));if(!n||!ad[k]||!(cu||allAbilities)||!abs.has(n)&&cu)continue;out.abilities[n]={desc:ad[k]}}
  return out}
