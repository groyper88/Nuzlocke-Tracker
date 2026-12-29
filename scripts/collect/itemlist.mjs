// Compact item lists. Each block starts with "@Area|split|requirement tokens"; each line below is "Item; how [; split] [; +token,+token]".
import {Dex,it,mv,kebab,norm,problems} from './lib.mjs'
import {kindOf} from './altitems.mjs'
/** items worth listing that the battle dex does not know */
export const OK=/^(Protein|Iron|Calcium|Zinc|Carbos|HP Up|PP Up|PP Max|Rare Candy|Exp\.? (Share|All)|Amulet Coin|Everstone|Soothe Bell|Cleanse Tag|Smoke Ball|(Luck|Pure) Incense|Lucky Egg|Ability (Capsule|Patch)|Roller Skates|Dowsing Machine|Mega (Ring|Bracelet)|Intriguing Stone|Elevator Key|Poké Flute|Wailmer Pail|Eon Flute|Z-(Power Ring|Ring)|Bottle Cap|Gold Bottle Cap|Exp\. Candy (XS|S|M|L|XL)|Dynamax Candy|Gigantamax.*|Wishing Piece|Rotom Bike|.* Mint|.*Feather|Macho Brace|Gracidea|Armorite Ore|Max Mushrooms|(Oval|Shiny|Catching) Charm|DNA Splicers|Prison Bottle|Rotom Catalog|N-(Solarizer|Lunarizer)|Key Stone)$/i
export const known=n=>OK.test(n)||Dex.items.get(norm(n)).exists
export function parseItems(text,{REQ,order,tm,opt=()=>true}){
  const out=[],ix=s=>order.indexOf(s);let area,base,breq
  for(const raw of text.split('\n')){const l=raw.trim();if(!l||l.startsWith('//'))continue
    if(l[0]==='@'){const[a,s,r]=l.slice(1).split('|');area=a;base=s;breq=(r??'').split(',').filter(Boolean);if(ix(s)<0)problems.push('split '+l);continue}
    const p=l.split(';').map(x=>x.trim());let[names,how='']=p,from=base,un=false,req=[...breq],only=null,mart=false
    for(const x of p.slice(2))if(x[0]==='='&&!opt(x.slice(1)))only=x.slice(1);if(only)continue
    for(const x of p.slice(2)){if(x[0]==='+')req.push(...x.slice(1).split(',').map(y=>y.replace(/^\+/,'')));else if(x==='?')un=true;else if(x==='mart')mart=true;else if(x[0]==='='){only=x.slice(1)}else if(ix(x)>=0)from=x;else problems.push('flag '+l)}
    if(only&&!opt(only))continue
    const tokens=[];for(const r of req){const q=REQ[r];if(!q){problems.push('req '+r+' '+l);continue}if(ix(q[0])>ix(from))from=q[0];tokens.push(...q.slice(1))}
    for(let n of names.split(',').map(x=>x.trim())){let qty=1;const q=n.match(/^(.+) x(\d+)$/);if(q){n=q[1];qty=+q[2]}
      const m=n.match(/^((?:TM|HM|TR)\d+)$/);let item,kind,move
      if(m){item=n.toLowerCase();kind=n[0]==='H'?'hm':'tm';move=tm[n];if(!move)problems.push('tm '+n)}
      else{kind=mart?'mart':kindOf(n);item=it(n);if(kind!=='key'&&!known(n))problems.push('item '+n)}
      if(mart&&m)kind='mart'
      out.push({item,kind,...(move?{move:mv(move)}:{}),area:kebab(area),_a:area,from,requires:[...new Set(tokens)],...(qty>1?{qty}:{}),how:how||'On the ground',confidence:un?'unverified':'verified'})}}
  return out}
