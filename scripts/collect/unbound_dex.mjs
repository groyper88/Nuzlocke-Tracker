// Unbound: species, moves and abilities from the author's public source (Skeli789 DPE, branch Unbound, and CFRU)
import fs from 'node:fs'
import {SRC,Dex,norm} from './lib.mjs'
const R=(d,f)=>fs.readFileSync(SRC+d+'/'+f,'utf8').replace(/\r/g,''),D='skeli_dpe-unbound',C='skeli_cfru'
const strings=t=>{const o={};for(const m of t.matchAll(/#org @(\w+)\n([\s\S]*?)(?=\n#org|\n*$)/g))o[m[1]]=m[2].trim().replace(/\\n/g,' ');return o}
export const mvName=(()=>{const byNorm=new Map(Dex.moves.all().map(m=>[norm(m.name),m.name]))
  const AL={FAINTATTACK:'Feint Attack',VICEGRIP:'Vise Grip',HIJUMPKICK:'High Jump Kick',SMELLINGSALT:'Smelling Salts',LEECHFANG:'Leech Fang',STEELYHIT:'Metal Bash'}
  return c=>{const k=c.replace('MOVE_','');return AL[k]??byNorm.get(norm(k))??k.split('_').map(x=>x[0]+x.slice(1).toLowerCase()).join(' ')}})()
const FORM={UNOWN_A:null,GASTRODON_EAST:'Gastrodon-East',SHELLOS_EAST:'Shellos-East',MR_MIME_G:'Mr. Mime-Galar',ORICORIO_P:'Oricorio-Pau',ORICORIO_Y:'Oricorio-Pom-Pom',ORICORIO_S:'Oricorio-Sensu',FLABEBE_ORANGE:'Flabebe',FLABEBE_YELLOW:'Flabebe',FLABEBE_BLUE:'Flabebe',FLABEBE_WHITE:'Flabebe',BASCULIN_RED:'Basculin',BASCULIN_BLUE:'Basculin-Blue-Striped',GIRATINA_ORIGIN:'Giratina-Origin',YAMASK_G:'Yamask-Galar',DEERLING_SUMMER:'Deerling',NIDORAN_F:'Nidoran-F',NIDORAN_M:'Nidoran-M',HOOPA_UNBOUND:'Hoopa-Unbound',FARFETCHD:"Farfetch'd",AEGISLASH_BLADE:'Aegislash-Blade',CHARIZARD_MEGA_X:'Charizard-Mega-X',CHARIZARD_MEGA_Y:'Charizard-Mega-Y',MEWTWO_MEGA_X:'Mewtwo-Mega-X',MEWTWO_MEGA_Y:'Mewtwo-Mega-Y',DARMANITAN_G:'Darmanitan-Galar',MEOWSTIC_FEMALE:'Meowstic-F',INDEEDEE_FEMALE:'Indeedee-F',LYCANROC_N:'Lycanroc-Midnight',LYCANROC_DUSK:'Lycanroc-Dusk',ZYGARDE_10:'Zygarde-10%',ROTOM_MOW:'Rotom-Mow',WORMADAM_SANDY:'Wormadam-Sandy',WORMADAM_TRASH:'Wormadam-Trash',TOXTRICITY_LOW_KEY:'Toxtricity-Low-Key',URSHIFU_RAPID:'Urshifu-Rapid-Strike',CALYREX_ICE_RIDER:'Calyrex-Ice',CALYREX_SHADOW_RIDER:'Calyrex-Shadow',SHAYMIN_SKY:'Shaymin-Sky',NECROZMA_DUSK_MANE:'Necrozma-Dusk-Mane',NECROZMA_DAWN_WINGS:'Necrozma-Dawn-Wings'}
export const unresolved=new Set()
export const spName=c=>{const k=c.replace('SPECIES_','');if(k in FORM)return FORM[k]
  for(const t of [k,k.replace(/_A$/,'-Alola').replace(/_G$/,'-Galar').replace(/_THERIAN$/,'-Therian').replace(/_MEGA$/,'-Mega').replace(/_PRIMAL$/,'-Primal'),...(/^DEERLING|^SAWSBUCK/.test(k)?[k.split('_')[0]]:[])]){const s=Dex.species.get(norm(t));if(s.exists&&s.num>0)return s.name}
  unresolved.add(k);return null}
const abName=(()=>{const T=strings(R(C,'strings/ability_name_table.string'));const by=new Map(Dex.abilities.all().map(a=>[norm(a.name),a.name]))
  const dup=JSON.parse(R('ydarissep_Unbound-Pokedex','src/abilities/duplicate_abilities.json')),rep={}
  for(const[a,o]of Object.entries(dup))for(const[b,L]of Object.entries(o))if(Array.isArray(L))for(const s of L)rep[a+'|'+s]=b
  const X={ABILITY_PORTALPOWER:'Portal Power'}
  return(a,s)=>{if(!a||a==='ABILITY_NONE')return null;const k=rep[a+'|'+s]??a;return X[k]??by.get(norm(k.replace('ABILITY_','')))??(k!==a&&!/ROYAL|PORTAL/.test(k)?by.get(norm(a.replace('ABILITY_',''))):null)??(unresolved.add(k),k.replace('ABILITY_','').split('_').map(x=>x[0]+x.slice(1).toLowerCase()).join(' '))}})()
const cap=s=>s[0]+s.slice(1).toLowerCase()
export const load=()=>{const species={},moves={},abilities={'Portal Power':'Reduces the power of non-contact moves by 25%.','Royal Roar':'Raises Sp. Atk by one stage for every Pokémon it defeats.'}
  // learnsets
  const lt=R(D,'src/Learnsets.c').replace(/#ifdef UNBOUND([\s\S]*?)(#else[\s\S]*?)?#endif/g,'$1'),sets={},ptr={}
  for(const m of lt.matchAll(/(s\w+LevelUpLearnset)\[\] = \{([\s\S]*?)\};/g))sets[m[1]]=[...m[2].matchAll(/LEVEL_UP_MOVE\(\s*(\d+),\s*(MOVE_\w+)/g)].map(x=>[+x[1],mvName(x[2])])
  for(const m of lt.matchAll(/\[(SPECIES_\w+)\] = (s\w+)/g))ptr[m[1]]=m[2]
  const tm={};for(const f of fs.readdirSync(SRC+D+'/src/tm_compatibility')){const n=f.replace(/^\d+ - |\.txt$/g,'');for(const l of R(D,'src/tm_compatibility/'+f).split('\n').slice(1))if(l.trim())(tm['SPECIES_'+l.trim()]??=[]).push(n)}
  const evo={};for(const m of R(D,'src/Evolution Table.c').matchAll(/\[(SPECIES_\w+)\]\s*=\s*\{(\{[\s\S]*?\})\},?\n(?=\s*(\[|\}|\n|\/))/g))evo[m[1]]=[...m[2].matchAll(/\{(EVO_\w+),\s*(\w+),\s*(SPECIES_\w+),\s*(\w+)\}/g)].map(x=>x.slice(1))
  const it=s=>s.replace('ITEM_','').split('_').map(cap).join(' ')
  const how=([k,p,,x])=>({EVO_LEVEL:'Level '+p,EVO_ITEM:it(p),EVO_FRIENDSHIP:'Friendship',EVO_FRIENDSHIP_DAY:'Friendship in the day',EVO_FRIENDSHIP_NIGHT:'Friendship at night',EVO_TRADE:'Link Stone',EVO_TRADE_ITEM:it(p)+' with a Link Stone',EVO_MOVE:'Level up knowing '+(p.startsWith('MOVE_')?mvName(p):p),EVO_LEVEL_DAY:`Level ${p} in the day`,EVO_LEVEL_NIGHT:`Level ${p} at night`,EVO_FEMALE_LEVEL:`Level ${p} (Female)`,EVO_MALE_LEVEL:`Level ${p} (Male)`}[k]??k.replace('EVO_','').split('_').map(cap).join(' ')+(/^\d+$/.test(p)&&+p?' '+p:/^(ITEM|MOVE|TYPE|SPECIES)_/.test(p)?': '+(p.startsWith('MOVE_')?mvName(p):it(p.replace(/^(TYPE|SPECIES)_/,''))):''))
  for(const m of R(D,'src/Base_Stats.c').matchAll(/\[(SPECIES_\w+)\] =\s*\{\s*\n([\s\S]*?)\n\t\}/g)){const n=m[1].replace('SPECIES_','');if(/GIGA$|^UNOWN_|^OLD_|^EGG|SHADOW_WARRIOR|_CAP_|PIKACHU_|^ARCEUS_|^SILVALLY_|^GENESECT_|^VIVILLON_|^(FLABEBE|FLOETTE|FLORGES|FURFROU|MINIOR|ALCREMIE|DEERLING|SAWSBUCK|BURMY|CRAMORANT)_/.test(n))continue
    const g=k=>m[2].match(new RegExp('\\.'+k+'\\s*=\\s*([\\w]+)'))?.[1],nm=spName(m[1]);if(!nm||species[nm])continue
    species[nm]={types:[...new Set([cap(g('type1').slice(5)),cap(g('type2').slice(5))])],bs:{hp:+g('baseHP'),atk:+g('baseAttack'),def:+g('baseDefense'),spa:+g('baseSpAttack'),spd:+g('baseSpDefense'),spe:+g('baseSpeed')},
      abilities:[g('ability1'),g('ability2'),g('hiddenAbility')].map(a=>abName(a,m[1])),learn:sets[ptr[m[1]]]??[],tms:tm[m[1]]??[],
      evo:(evo[m[1]]??[]).filter(e=>!/MEGA|GIGANTAMAX|PRIMAL/.test(e[0])).map(e=>({to:spName(e[2]),how:how(e)})).filter(e=>e.to)}}
  const mt=R(C,'src/Tables/battle_moves.c'),end=mt.indexOf('};\n',mt.indexOf('[MOVE_CUT]')),desc={}
  for(const m of mt.slice(0,end).matchAll(/\[(MOVE_\w+)\] =\s*\{([\s\S]*?)\n\t\}/g)){if(/_[PS]$|MAX_|G_MAX|Z_MOVE|MOVE_NONE/.test(m[1])&&!/U_TURN/.test(m[1]))continue
    const g=k=>m[2].match(new RegExp('\\.'+k+'\\s*=\\s*(-?[\\w]+)'))?.[1],nm=mvName(m[1]);if(!g('type')||!+g('pp'))continue
    moves[nm]={type:cap(g('type').slice(5)),category:g('split')?.includes('PHYS')?'Physical':g('split')?.includes('SPEC')?'Special':'Status',power:+g('power')||0,acc:+g('accuracy')||0,pp:+g('pp'),priority:(p=>p>127?p-256:p)(+(g('priority')??0))}}
  delete moves.Struggle
  return{species,moves,abilities}}
