// Shared by vanilla Black 2/White 2 and the Redux hack: when each area opens. Surf comes from Cheren on Route 6 after the first Plasma Frigate visit.
import {kebab} from './lib.mjs'
export const names=[['cheren','Cheren'],['roxie','Roxie'],['burgh','Burgh'],['elesa','Elesa'],['clay','Clay'],['skyla','Skyla'],['drayden','Drayden'],['marlon','Marlon'],['ghetsis','Ghetsis'],['league','Pokémon League'],['postgame','Postgame']]
export const order=names.map(n=>n[0]),ix=s=>order.indexOf(s),later=(...a)=>a.reduce((x,y)=>ix(y)>ix(x)?y:x)
export const makeSplits=(caps,during)=>names.map(([id,name],i)=>({id,name,boss:id==='postgame'?null:id==='league'?'iris':id,levelCap:caps[i],grantsOnClear:i<8?['badge-'+(i+1)]:id==='league'?['champion']:[],grantsDuring:during[id]??[]}))
export const AT={cheren:['Aspertia City','Route 19','Floccesy Town','Route 20','Floccesy Ranch','Trainer School'],
 roxie:['Virbank City','Virbank Complex'],
 burgh:['Castelia City','Castelia Sewers','Relic Passage','Liberty Garden','Pokéstar Studios'],
 elesa:['Route 4','Join Avenue','Desert Resort','Relic Castle','Nimbasa City','Anville Town','Battle Subway','Route 16','Lostlorn Forest'],
 clay:['Route 5','Driftveil Drawbridge','Driftveil City'],
 skyla:['PWT','Route 6','Clay Tunnel','Mistralton Cave','Chargestone Cave','Mistralton City','Route 7','Celestial Tower'],
 drayden:['Lentimas Town','Reversal Mountain','Strange House','Undella Town','Undella Bay','Route 14','Abundant Shrine','Route 13','Lacunosa Town','Route 12','Village Bridge','Route 11','Opelucid City','Route 9'],
 marlon:['Marine Tube','Humilau City','Route 21','Seaside Cave','Route 22'],ghetsis:['Plasma Frigate','Giant Chasm'],league:['Route 23','Victory Road','Pokémon League'],
 postgame:["N's Castle",'Route 8','Moor of Icirrus','Icirrus City','Dragonspiral Tower','Twist Mountain','Underground Ruins','Tubeline Bridge','Marvelous Bridge','Route 15','Pinwheel Forest','Route 3','Wellspring Cave','Striaton City','Dreamyard','Route 2','Accumula Town','Route 1','Nuvema Town','Route 17','Route 18','P2 Laboratory','Nature Preserve','Nacrene City','Skyarrow Bridge','Abyssal Ruins','Cave of Being','Poké Transfer Lab','Black City','White Forest','Black Tower','White Treehollow','Challenger’s Cave','Royal Unova','Unity Tower','Pledge Grove']}
export const SPLIT={},BYID={};for(const s in AT)for(const a of AT[s]){SPLIT[a]=s;BYID[kebab(a)]=s}
BYID['pokemon-world-tournament']='skyla';BYID['driftveil-tournament']='skyla'
export const SURF=['hm-surf','badge-5']
export const gates={Surf:{from:'skyla',req:SURF},Cut:{from:'cheren',req:[]},Strength:{from:'burgh',req:['hm-strength']},Waterfall:{from:'league',req:['hm-surf','hm-waterfall']},Dive:{from:'league',req:['hm-surf','hm-dive']}}
export const SURFONLY=['Mistralton Cave','Undella Bay','Route 21','Seaside Cave','Route 17','Route 18','P2 Laboratory','Abyssal Ruins']
export const after={Cheren:'roxie',Roxie:'burgh',Burgh:'elesa',Elesa:'clay',Clay:'skyla',Skyla:'drayden',Drayden:'marlon',Marlon:'ghetsis',Ghetsis:'league',Iris:'postgame'}
