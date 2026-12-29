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
const SPX={NIDORAN_F:'nidoranf',NIDORAN_M:'nidoranm',UNOWN_A:'unown',DARMANITAN_GALARIAN_ZEN_MODE:'darmanitangalarzen',DARMANITAN_ZEN_MODE:'darmanitanzen',ZYGARDE_10:'zygarde10',CASTFORM_SUNNY:'castformsunny',KYUREM_WHITE:'kyuremwhite',NECROZMA_DUSK_MANE:'necrozmaduskmane',NECROZMA_DAWN_WINGS:'necrozmadawnwings',ROTOM_WASH:'rotomwash'}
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
  const base=blocks(P(ex('src/data/pokemon/species_info.h')?'src/data/pokemon/species_info.h':'src/data/pokemon/base_stats.h'),'SPECIES_')
  const species={}
  for(const[k,b]of Object.entries(base)){const t=L(b,'types')??[F(b,'type1'),F(b,'type2'),F(b,'type3')].filter(Boolean);if(!t.length||/^OLD_UNOWN/.test(k)||!F(b,'baseHP'))continue
    species[k]={types:[...new Set(t.map(x=>TY(x.replace('TYPE_',''))))],bs:{hp:+F(b,'baseHP'),at:+F(b,'baseAttack'),df:+F(b,'baseDefense'),sa:+F(b,'baseSpAttack'),sd:+F(b,'baseSpDefense'),sp:+F(b,'baseSpeed')},abilities:(L(b,'abilities')??[]),innates:(L(b,'innates')??[]).filter(x=>x!=='ABILITY_NONE')}}
  const moves={};for(const[k,b]of Object.entries(blocks(P('src/data/battle_moves.h'),'MOVE_'))){if(k==='NONE')continue;const c=F(b,'split')??F(b,'category');moves[k]={type:TY((F(b,'type')??'TYPE_NORMAL').replace('TYPE_','')),basePower:+F(b,'power')||0,accuracy:+F(b,'accuracy')||0,pp:+F(b,'pp'),priority:parseInt(F(b,'priority')??'0'),category:c?cap(c.replace(/(SPLIT|DAMAGE_CATEGORY)_/,'')):undefined}}
  const ls=P('src/data/pokemon/level_up_learnsets.h'),lt={};for(const m of ls.matchAll(/(\w+LevelUpLearnset\w*)\[\]\s*=\s*\{([\s\S]*?)\}/g))lt[m[1]]=[...m[2].matchAll(/LEVEL_UP_MOVE\(\s*(\d+)\s*,\s*(MOVE_\w+)/g)].map(x=>[+x[1],x[2]])
  const lp={};for(const m of P('src/data/pokemon/level_up_learnset_pointers.h').matchAll(/\[SPECIES_(\w+)\]\s*=\s*(\w+)/g))lp[m[1]]=lt[m[2]]
  const evo={};{const s=P('src/data/pokemon/evolution.h');for(const[k,b]of Object.entries(blocks(s,'SPECIES_')))evo[k]=[...b.matchAll(/\{\s*(EVO_\w+)\s*,\s*(\w+)\s*,\s*SPECIES_(\w+)\s*(?:,[^}]*)?\}/g)].map(m=>[m[1],m[2],m[3]])}
  const spreads=ex('src/data/trainer_spreads.h')?blocks(P('src/data/trainer_spreads.h'),'SPREAD_'):{}
  const partySrc=P('src/data/trainer_parties.h'),parties={}
  for(const m of partySrc.matchAll(/(sParty_\w+)\[\]\s*=\s*\{/g)){let i=m.index+m[0].length,d=1,st=0;const L2=[];for(;d&&i<partySrc.length;i++){const c=partySrc[i];if(c==='{'){if(d===1)st=i+1;d++}else if(c==='}'){d--;if(d===1)L2.push(partySrc.slice(st,i))}}parties[m[1]]=L2}
  const mon=b=>{const g=k=>F(b,k),mv=b.match(/\.moves\s*=\s*\{?([^}]*)/)?.[1].split(',').map(x=>x.trim()).filter(x=>/^MOVE_/.test(x)&&x!=='MOVE_NONE');const sp=g('spread')&&spreads[g('spread').replace('SPREAD_','')]
    const nums=(s)=>s?.split(',').map(x=>parseInt(x.trim())).filter(x=>!isNaN(x));const block=(s,k)=>s?.match(new RegExp('\\.'+k+'\\s*=\\s*\\{([^}]*)\\}','i'))?.[1]
    return{sp:g('species')?.replace('SPECIES_',''),lvl:parseInt(g('lvl')),item:g('heldItem'),abi:g('ability'),moves:mv,evs:nums(sp?block(sp,'EVs'):block(b,'evs')),evOrder:sp?'spread':'party',nature:(g('nature')??F(sp??'','nature'))?.replace('NATURE_',''),ivs:nums(block(b,'ivs')??(sp&&block(sp,'IVs')))}}
  const trainers={};for(const[k,b]of Object.entries(blocks(P('src/data/trainers.h'),'TRAINER_'))){const p=b.match(/sParty_\w+/)?.[0];trainers[k]={name:rd(R+'src/data/trainers.h').match(new RegExp('\\[TRAINER_'+k+'\\][\\s\\S]*?_\\("([^"]*)"'))?.[1],double:/doubleBattle\s*=\s*TRUE/.test(b),party:(parties[p]??[]).map(mon)}}
  return{species,moves,learn:lp,evo,trainers,names:{species:quote('src/data/text/species_names.h','SPECIES_'),moves:quote('src/data/text/move_names.h','MOVE_'),abilities:quote('src/data/text/abilities.h','ABILITY_')},R}}
