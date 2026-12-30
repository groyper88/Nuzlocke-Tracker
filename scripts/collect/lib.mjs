import fs from 'node:fs'
import { Dex } from '@pkmn/dex'
import { settle } from './settle.mjs'
export { Dex }
export const HOME=process.env.HOME
export const SRC=HOME+'/src/r/'
export const norm=s=>String(s).toLowerCase().replace(/♀/g,'f').replace(/♂/g,'m').replace(/é/g,'e').replace(/[^a-z0-9]/g,'')
export const kebab=s=>String(s).replace(/♀/g,'-F').replace(/♂/g,'-M').replace(/é/g,'e').replace(/['’.:]/g,'').trim().replace(/[\s_]+/g,'-').replace(/-+/g,'-').toLowerCase()
const ALIAS={faintattack:'Feint Attack',vicegrip:'Vise Grip',hijumpkick:'High Jump Kick',smellingsalt:'Smelling Salts',compoundeyes:'Compound Eyes',lightningrod:'Lightning Rod',selfdestruct:'Self-Destruct',softboiled:'Soft-Boiled',doubleslap:'Double Slap'}
export const readBackup=f=>{ // data file is "backup_data = {json}": parsed as data, never executed
  const s=fs.readFileSync(f,'utf8'); let d=0,i=s.indexOf('{'),q=false,j=i
  for(;j<s.length;j++){const c=s[j]; if(q){if(c==='\\')j++;else if(c==='"')q=false;continue} if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&--d===0)break}
  return JSON.parse(s.slice(i,j+1))}
export const problems=[]
export const sp=name=>{let n=norm(name).replace(/forme?$/,''); let s=Dex.species.get(n); if(!s.exists)s=Dex.species.get(name); if(!s.exists){problems.push('species? '+name);return kebab(name)} return kebab(s.name)}
export const mv=name=>{let n=norm(name); let m=Dex.moves.get(ALIAS[n]??n); if(!m.exists){problems.push('move? '+name);return kebab(name)} return kebab(m.name)}
export const ab=name=>{const a=Dex.abilities.get(ALIAS[norm(name)]??norm(name)); if(!a.exists)problems.push('ability? '+name); return a.exists?a.name:name}
const cap=s=>s[0].toUpperCase()+s.slice(1)
/** Diff ROM-dumped species/moves against a base generation. */
export function diffMoves(dump,gen,fairy=true){
  const D=Dex.forGen(gen),out={}
  for(const [name,m] of Object.entries(dump)){
    const id=norm(name); const b=D.moves.get(ALIAS[id]??id); if(!b.exists||id==='nomove'||id==='none'){ if(!/^(none|-+)$/i.test(name)&&name)problems.push('move dump? '+name);continue}
    const c={},acc=m.acc??m.accuracy
    if(m.type&&m.type!==b.type&&!b.name.startsWith('Hidden Power'))c.type=m.type
    if(m.category&&m.category!==b.category&&(gen>3))c.category=m.category
    if(m.basePower>1&&m.basePower!==b.basePower)c.power=m.basePower
    const ba=b.accuracy===true?null:b.accuracy
    if(typeof acc==='number'&&acc>0&&acc<=100&&ba!==null&&acc!==ba)c.accuracy=acc
    if(m.pp&&m.pp!==b.pp)c.pp=m.pp
    if(Object.keys(c).length)out[kebab(b.name)]=c
  }
  return out}
const S={hp:'hp',at:'atk',df:'def',sa:'spa',sd:'spd',sp:'spe'}
export function diffSpecies(poks,gen,{learnsets=true}={}){
  const D=Dex.forGen(gen),out={}
  for(const [name,p] of Object.entries(poks)){
    const b=D.species.get(norm(name)); if(!b.exists){problems.push('species dump? '+name);continue}
    const c={}, ty=[...new Set(p.types)]
    if(ty.join()!==b.types.join())c.types=ty
    const bs={};for(const k in S)if(p.bs?.[k]!=null&&p.bs[k]!==b.baseStats[S[k]])bs[S[k]]=p.bs[k]
    if(Object.keys(bs).length)c.baseStats=bs
    const A=[...new Set((Array.isArray(p.abilities)?p.abilities:Object.values(p.abilities??{})).filter(a=>a&&!/^(none|-)$/i.test(a)).map(ab))]
    const B=Object.entries(b.abilities).filter(([k])=>k!=='S'&&(k!=='H')).map(([,v])=>v)
    if(A.length&&[...A].sort().join()!==[...B].sort().join())c.abilitySlots=[A]
    if(learnsets&&p.learnset_info?.learnset?.length)c.learnset=p.learnset_info.learnset.filter(l=>l[1]&&!/^(none|-)$/i.test(l[1])).map(([level,m])=>({move:mv(m),level}))
    if(learnsets&&p.learnset_info?.tms?.length)c.tms=[...new Set(p.learnset_info.tms.map(mv))]
    if(Object.keys(c).length)out[kebab(b.name)]=c
  }
  return out}
const one=x=>JSON.stringify(x)
const fmt=g=>'{\n'+Object.entries(g).map(([k,v])=>one(k)+': '+(Array.isArray(v)&&v.length?'[\n '+v.map(one).join(',\n ')+'\n]':k==='changes'?'{\n'+Object.entries(v).map(([a,b])=>' '+one(a)+': '+(Array.isArray(b)?one(b):'{'+(Object.keys(b).length?'\n  '+Object.entries(b).map(([x,y])=>one(x)+': '+one(y)).join(',\n  ')+'\n ':'')+'}')).join(',\n')+'\n}':one(v))).join(',\n')+'\n}'
export const write=(g,extra=[])=>{g={format:g.format,id:g.id,title:g.title,region:g.region,...META[g.id],...g};tagStarters(g);settle(g);fs.mkdirSync('/home/user/nuzlocke-tracker/data/games',{recursive:true});fs.writeFileSync(`/home/user/nuzlocke-tracker/data/games/${g.id}.json`,fmt(g)+'\n')
  console.log(g.id,'areas',g.areas.length,'pools',g.areas.reduce((a,x)=>a+x.pools.length,0),'unverified',g.areas.flatMap(a=>a.pools).filter(p=>p.confidence!=='verified').length,'items',g.items.length,'unv',g.items.filter(i=>i.confidence!=='verified').length,'bosses',g.bosses.length,'sp',Object.keys(g.changes.species).length,'mv',Object.keys(g.changes.moves).length)
  console.log('problems',[...new Set(problems)].slice(0,14))}
/** Item slug, using the modern spelling when the item is known (DeepSeaTooth -> deep-sea-tooth). */
export const it=name=>{name=String(name).replace(/parlyz/i,'Paralyze').replace(/^secretpotion$/i,'Secret Potion');const i=Dex.items.get(norm(name));return i.exists?kebab(i.name):kebab(name)}

/** entry of the original app each file supersedes, and its logo */
export const META={"insurgence-easy":{"logo":"insurgence-logo"},"insurgence-normal":{"logo":"insurgence-logo"},"insurgence-hard":{"logo":"insurgence-logo"},"blazing-emerald":{"replaces":"blazingem","logo":"blazing-emerald-logo"},"pokemon-glazed":{"replaces":"glazed","logo":"glazed-logo"},"new-generations":{"replaces":"newgen","logo":"new-generations-logo"},"sword-version":{"replaces":"sw","logo":"sword-logo"},"shield-version":{"replaces":"sh","logo":"shield-logo"},"brilliant-diamond-version":{"replaces":"bd","logo":"brilliant-diamond-logo"},"shining-pearl-version":{"replaces":"sp","logo":"shining-pearl-logo"},"scarlet-version":{"replaces":"sc","logo":"scarlet-logo"},"violet-version":{"replaces":"vi","logo":"violet-logo"},"sun-version":{"replaces":"sun","logo":"sun-logo"},"moon-version":{"replaces":"moon","logo":"moon-logo"},"ultra-sun-version":{"replaces":"usun","logo":"ultra-sun-logo"},"ultra-moon-version":{"replaces":"umoon","logo":"ultra-moon-logo"},"omega-ruby":{"replaces":"or","logo":"omega-ruby-logo"},"alpha-sapphire":{"replaces":"as","logo":"alpha-sapphire-logo"},"x-version":{"replaces":"x","logo":"x-logo"},"y-version":{"replaces":"y","logo":"y-logo"},"black-version":{"replaces":"bl","logo":"black-logo"},"white-version":{"replaces":"wh","logo":"white-logo"},"black-2-version":{"replaces":"bl2","logo":"black-2-logo"},"black-2-version-challenge":{"logo":"black-2-logo"},"white-2-version":{"replaces":"wh2","logo":"white-2-logo"},"white-2-version-challenge":{"logo":"white-2-logo"},"red-version":{"replaces":"red","logo":"red-logo"},"blue-version":{"replaces":"blue","logo":"blue-logo"},"yellow-version":{"replaces":"yel","logo":"yellow-logo"},"gold-version":{"replaces":"gold","logo":"gold-logo"},"silver-version":{"replaces":"silv","logo":"silver-logo"},"crystal-version":{"replaces":"crys","logo":"crystal-logo"},"heartgold":{"replaces":"hg","logo":"heart-gold-logo"},"soulsilver":{"replaces":"ss","logo":"soul-silver-logo"},"platinum":{"replaces":"pt","logo":"platinum-logo"},"diamond":{"replaces":"d","logo":"diamond-logo"},"pearl":{"replaces":"p","logo":"pearl-logo"},"gaia":{"logo":"gaia-logo"},"ruby-version":{"replaces":"ruby","logo":"ruby-logo"},"sapphire-version":{"replaces":"saph","logo":"sapphire-logo"},"emerald-seaglass":{"logo":"emerald-seaglass-logo"},"emerald-kaizo":{"replaces":"emkaizo","logo":"emerald-kaizo-logo"},"inclement-emerald":{"replaces":"incem","logo":"inclement-emerald-logo"},"run-and-bun":{"replaces":"emrunbun","logo":"runbun-logo"},"unbound-difficult":{"replaces":"unbound","logo":"unbound-logo"},"unbound-insane":{"logo":"unbound-logo"},"radical-red":{"replaces":"radred","logo":"radical-red-logo"},"elite-redux":{"logo":"elite-redux-logo"},"renegade-platinum": {"replaces": "renplat", "logo": "renegade-platinum-logo"}, "sacred-gold-storm-silver": {"replaces": ["sacredgold", "stormsilv"], "logo": "sacred-gold-logo"}, "blaze-black-volt-white": {"replaces": ["blaze", "volt"], "logo": "blaze-black-logo"}, "blaze-black-2-volt-white-2-redux": {"replaces": "blazevolt2", "logo": "blaze-black-volt-white-2-redux"}, "blaze-black-2-volt-white-2-redux-challenge": {"replaces": "blazevolt2", "logo": "blaze-black-volt-white-2-redux"}, "rising-ruby-sinking-sapphire": {"replaces": ["rrss", "ssaph"], "logo": "rising-sinking-logo"}, "emerald": {"replaces": "em", "logo": "emerald-logo"}, "firered": {"replaces": "fr", "logo": "fire-red-logo"}, "leafgreen": {"replaces": "lg", "logo": "leaf-green-logo"}, "fire-red-omega": {"logo": "fire-red-omega-logo"}}

const LINES={grass:'bulbasaur ivysaur venusaur chikorita bayleef meganium treecko grovyle sceptile turtwig grotle torterra snivy servine serperior chespin quilladin chesnaught rowlet dartrix decidueye grookey thwackey rillaboom sprigatito floragato meowscarada',fire:'charmander charmeleon charizard cyndaquil quilava typhlosion torchic combusken blaziken chimchar monferno infernape tepig pignite emboar fennekin braixen delphox litten torracat incineroar scorbunny raboot cinderace fuecoco crocalor skeledirge',water:'squirtle wartortle blastoise totodile croconaw feraligatr mudkip marshtomp swampert piplup prinplup empoleon oshawott dewott samurott froakie frogadier greninja popplio brionne primarina sobble drizzile inteleon quaxly quaxwell quaquaval'}
const slotOf=n=>Object.keys(LINES).find(k=>LINES[k].split(' ').includes(n.toLowerCase()))
// Fire Red Omega puts Smoochum, Magby and Elekid where Squirtle, Bulbasaur and Charmander were
const FRO={Smoochum:'water',Magby:'grass',Elekid:'fire',Gible:'fire',Beldum:'water',Larvitar:'grass'},BEATEN={fire:'grass',water:'fire',grass:'water'},BEATS={fire:'water',water:'grass',grass:'fire'}
/** Which starter slot the player picked for each version of a team, worked out from `when` and the rival's own starter. */
export const tagStarters=g=>{for(const b of g.bosses)for(const v of b.variants){if(!v.when||v.starter)continue
  let m=v.when.match(/(?:you chose|you picked) (\w+)/i),s
  if(m)s=slotOf(m[1])??FRO[m[1]]
  else{m=v.when.match(/(?:They have|Blue took|Rival line of) (\w+)/);const his=m?slotOf(m[1])??FRO[m[1]]:/by your starter/.test(v.when)?v.team.map(x=>slotOf(x.species)).find(Boolean):null
    if(his){s=(b.name==='Bianca'?BEATS:BEATEN)[his]
      if(FRO[m?.[1]])v.when=`You chose ${Object.keys(FRO).find(k=>FRO[k]===s)}, ${v.when}`}}
  if(s)v.starter=s
  else if(m)problems.push('starter? '+v.when)}
  return g}
