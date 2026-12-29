// Builds src/link/tables.json: the number-to-name lists the live link decoder needs.
// The lists come from checkouts of github.com/pret/pokeplatinum and github.com/pret/pokeemerald.
// Usage: node scripts/link-tables.mjs <pokeplatinum> <pokeemerald> src/link
import {Dex} from '@pkmn/dex'; import fs from 'node:fs'
const [,,pt,em,out]=process.argv
const id=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const kebab=s=>s.toLowerCase().replace(/♀/g,'-f').replace(/♂/g,'-m').replace(/é/g,'e').replace(/['’.:,]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const lines=f=>fs.readFileSync(`${pt}/generated/${f}.txt`,'utf8').split('\n').map(s=>s.trim()).filter(Boolean)
const alias={faintattack:'feintattack',hijumpkick:'highjumpkick',vicegrip:'visegrip',smellingsalt:'smellingsalts',compoundeyes:'compoundeyes',nidoranfemale:'nidoranf',nidoranmale:'nidoranm',brightpowder:'brightpowder',silverpowder:'silverpowder',stick:'leek'}
const miss=[]
const conv=(kind,raw)=>{const k=alias[id(raw)]??id(raw);const e=Dex[kind].get(k);if(e.exists&&(id(e.name)===k))return kebab(e.name);miss.push(kind+':'+raw);return kebab(raw)}
const g4=(f,prefix,kind,n)=>lines(f).slice(0,n).map((l,i)=>i===0?null:conv(kind,l.slice(prefix.length)))
const T={gen4:{species:g4('species','SPECIES_','species',494),moves:g4('moves','MOVE_','moves',468),abilities:g4('abilities','ABILITY_','abilities',124),items:g4('items','ITEM_','items',468)}}
const loc=JSON.parse(fs.readFileSync(`${pt}/res/text/location_names.json`)).messages.map(m=>m.en_US)
T.gen4.locations=loc
const RATES=lines('exp_rates').map(r=>r.slice(9))
T.gen4.growth=lines('species').slice(0,494).map((l,i)=>{if(!i)return 0;const f=`${pt}/res/pokemon/${l.slice(8).toLowerCase()}/data.json`;return RATES.indexOf(JSON.parse(fs.readFileSync(f,'utf8')).exp_rate.slice(9))})
const cm={};for(const l of fs.readFileSync(`${pt}/tools/msgenc/charmap.txt`,'utf8').split('\n')){const m=/^([0-9A-F]{4})=(.)$/u.exec(l);if(m)cm[parseInt(m[1],16)]=m[2]}
// keep latin letters, digits and common marks; Japanese kana too, names can hold them
T.gen4.chars=cm
const defs=(f,p)=>{const r=[];for(const m of fs.readFileSync(`${em}/include/constants/${f}.h`,'utf8').matchAll(new RegExp(`(?:#define\\s+)?\\b${p}_(\\w+)\\s+(?:=\\s*)?(\\d+)\\b`,'g')))r[+m[2]]??=m[1];return r}
const g3=(f,p,kind,n)=>{const d=defs(f,p);return Array.from({length:n},(_,i)=>i===0||!d[i]?null:conv(kind,d[i]))}
const itemEnum=()=>{const src=fs.readFileSync(`${em}/include/constants/items.h`,'utf8');const b=src.slice(src.indexOf('ITEM_NONE'));const r=[];let n=0;for(const m of b.slice(0,b.indexOf('}')).matchAll(/^\s*ITEM_(\w+)(?:\s*=\s*(\w+))?\s*,/gm)){if(m[2]){if(/^\d+$/.test(m[2]))n=+m[2];else continue}r[n++]??=m[1]}return r}
const it=itemEnum()
T.gen3={species:g3('species','SPECIES','species',412),moves:g3('moves','MOVE','moves',355),abilities:g3('abilities','ABILITY','abilities',78),items:Array.from({length:377},(_,i)=>i&&it[i]?conv('items',it[i]):null)}
T.gen3.locations=JSON.parse(fs.readFileSync(`${em}/src/data/region_map/region_map_sections.json`,'utf8')).map_sections.map(s=>s.name?s.name.toLowerCase().replace(/(^|[\s.-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()):null)
const c3={};for(const l of fs.readFileSync(`${em}/charmap.txt`,'utf8').split('\n')){const m=/^'(\\?.)'\s+= ([0-9A-F]{2})\s*$/u.exec(l);if(m)c3[parseInt(m[2],16)]??=m[1].replace('\\','')}
T.gen3.chars=c3
fs.writeFileSync(`${out}/tables.json`,JSON.stringify(T)+'\n')
console.log(miss.length,miss.join(' ').slice(0,3500))
for(const g of['gen3','gen4'])console.log(g,Object.entries(T[g]).map(([k,v])=>k+':'+(Array.isArray(v)?v.length:Object.keys(v).length)).join(' '),'nulls',T[g].species.filter(x=>!x).length)
for(const[g,n]of[['gen4',Dex]])for(const k of['moves','abilities','species'])T[g][k].forEach((v,i)=>{if(v){const e=Dex[k].get(id(v));if(e.exists&&e.num!==i)console.log('num mismatch',k,i,v,e.num)}})
console.log(T.gen3.species[277],T.gen3.moves[15],T.gen3.locations.slice(0,20))
