// Shared by vanilla Black/White and Blaze Black/Volt White: when each area opens.
// Order and gates: Bulbapedia Black and White walkthrough, altissimo1 location notes (Cut, Surf, Strength), Unova Route 8 page.
import {kebab} from './lib.mjs'
export const names=[['striaton','Cilan, Chili or Cress'],['nacrene','Lenora'],['castelia','Burgh'],['nimbasa','Elesa'],['driftveil','Clay'],['mistralton','Skyla'],['icirrus','Brycen'],['opelucid','Drayden or Iris'],['league','Pokémon League'],['postgame','Postgame']]
export const order=names.map(n=>n[0]),ix=s=>order.indexOf(s),later=(...a)=>a.reduce((x,y)=>ix(y)>ix(x)?y:x)
export const makeSplits=(caps,bosses)=>names.map(([id,name],i)=>({id,name,boss:bosses[i],levelCap:caps[i],grantsOnClear:[...(i<8?['badge-'+(i+1)]:i===8?['champion']:[]),...(i===0?['hm-cut']:[])],grantsDuring:[]}))
export const AT={striaton:['Nuvema Town','Route 1','Accumula Town','Route 2','Striaton City'],
 nacrene:['Dreamyard','Route 3','Wellspring Cave','Nacrene City','Pinwheel Forest ~ Outside'],
 castelia:['Pinwheel Forest','Skyarrow Bridge','Castelia City','Liberty Garden'],
 nimbasa:['Route 4','Desert Resort','Relic Castle','Nimbasa City','Anville Town','Battle Subway','Route 16','Lostlorn Forest'],
 driftveil:['Route 5','Driftveil Drawbridge','Driftveil City','Cold Storage'],
 mistralton:['Route 6','Chargestone Cave','Mistralton City','Route 7','Celestial Tower'],
 icirrus:['Twist Mountain','Icirrus City','Route 17','Route 18','P2 Laboratory','Mistralton Cave','Rumination Field','Dragonspiral Tower ~ Outside','Route 8','Moor of Icirrus'],
 opelucid:['Dragonspiral Tower','Tubeline Bridge','Route 9','Opelucid City'],
 league:['Route 10','Victory Road','Pokémon League',"N's Castle"],
 postgame:['Route 11','Village Bridge','Route 12','Lacunosa Town','Route 13','Giant Chasm','Undella Town','Undella Bay','Abyssal Ruins','Route 14','Abundant Shrine','Black City','White Forest','Route 15','Marvelous Bridge','Poké Transfer Lab',"Challenger's Cave",'The Royal Unova']}
export const SPLIT={},BYID={};for(const s in AT)for(const a of AT[s]){SPLIT[a]=s;if(!a.includes('~'))BYID[kebab(a)]=s}
BYID['royal-unova']='postgame';BYID['skyarrow-bridge']='castelia'
export const SURF=['hm-surf']
export const SURFONLY=['Route 17','Route 18','P2 Laboratory','Mistralton Cave','Rumination Field','Undella Bay']
export const gates={Surf:{from:'icirrus',req:['hm-surf']},Cut:{from:'nacrene',req:['hm-cut']},Strength:{from:'nimbasa',req:['hm-strength']},Waterfall:{from:'icirrus',req:['hm-surf','hm-waterfall']},Dive:{from:'postgame',req:['hm-surf','hm-dive']},Flash:{from:'castelia',req:[]}}
/** Item placement from the location text. */
export const place=(p,where,note,name,part='')=>{where+=' '+part;let from=BYID[p];if(!from)return null;const req=[];let un=false,sure=false
  if(SURFONLY.some(a=>kebab(a)===p))req.push('hm-surf')
  if(p==='dreamyard'){if(/southern area/.test(where))from='postgame';if(/TwistedSpoon|Dream Eater/.test(name)){from='postgame'}if(from==='nacrene')req.push('hm-cut')}
  if(p==='wellspring-cave'&&/B1F/.test(where))req.push('hm-surf'),from='icirrus'
  if(p==='pinwheel-forest'&&/outer|outside/i.test(where))from='nacrene'
  if(p==='relic-castle'&&/B[2-6]F|lowest/.test(where)){from=/lowest|Volcarona/.test(where)?'postgame':'opelucid'}
  if(p==='relic-castle'&&/northwest(ern)? tower/.test(where))from='postgame' // entered from the maze below
  if(p==='dragonspiral-tower'&&/outside|entrance|exterior/i.test(where)){from='icirrus';un=true}
  if(/Only after defeating (him|her)\b/.test(note)||/obtained from (Cilan|Lenora|Burgh|Elesa|Clay|Skyla|Brycen|Drayden)/i.test(where)){const g={'striaton-city':'nacrene','nacrene-city':'castelia','castelia-city':'nimbasa','nimbasa-city':'driftveil','driftveil-city':'mistralton','mistralton-city':'icirrus','icirrus-city':'opelucid','opelucid-city':'league'}[p];if(g&&/^(TM|HM)|Mythic|Stone/.test(name)&&/Cilan|Lenora|Burgh|Elesa|Clay|Skyla|Brycen|Drayden/.test(where)){from=g;req.push('badge-'+order.indexOf(g));sure=true}}
  if(/Relic Castle/.test(note)&&p==='nacrene-city'){from='opelucid';sure=true}
  if(/defeating the Striaton Gym/.test(note)){from='nacrene';req.push('badge-1');sure=true}
  if(/saving Munna/.test(note)){from='nacrene';sure=true}
  if(/after defeating Lenora/.test(note)){from='castelia';sure=true}
  if(/after defeating (Cheren|the Team Plasma Grunt|him)\.|after defeating Team Plasma in Wellspring/.test(note))sure=true
  const seen=note.match(/registering (\d+) Pok/);if(seen){from=+seen[1]<=25?'nacrene':+seen[1]<=60?'nimbasa':'mistralton';un=true}
  if(/first time|Pokédex from Professor Juniper|obtaining the Bicycle/.test(note))sure=true
  if(/obtaining the Bicycle/.test(note))from=later(from,'nimbasa')
  if(p==='cold-storage'&&/defeating them/.test(note))sure=true
  return{from,req,un,sure}}
export const after={Lenora:'castelia',Burgh:'nimbasa',Elesa:'driftveil',Clay:'mistralton',Skyla:'icirrus',Brycen:'opelucid',Drayden:'league',Ghetsis:'postgame'}
