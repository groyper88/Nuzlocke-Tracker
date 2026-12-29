// Original-game item lists by location (altissimo1.github.io, parsed to JSON by altitems.py), with access notes turned into requirements.
import fs from 'node:fs'
import {kebab,it,mv,HOME} from './lib.mjs'
export const ALT=JSON.parse(fs.readFileSync(HOME+'/work/alt.json','utf8'))
const SKIP=/^(Potion|Super Potion|Hyper Potion|Max Potion|Full (Restore|Heal)|Antidote|Parlyz Heal|Paralyze Heal|Burn Heal|Ice Heal|Awakening|Revive|Max Revive|(Super |Max )?Repel|Escape Rope|(Max )?(Ether|Elixir)|(Poké|Great|Ultra|Heal|Net|Nest|Dive|Luxury|Dusk|Timer|Quick|Repeat|Premier) Balls?|X (Attack|Defend|Defense|Speed|Accuracy|Special|Sp\. Def|Sp\. Atk)|Dire Hit|Guard Spec\.?|(Big |Tiny|Balm)?\s?(Mushroom|Pearl)|TinyMushroom|BalmMushroom|Pearl String|Star(dust| Piece)|Nugget|Big Nugget|Comet Shard|Fresh Water|Soda Pop|Lemonade|Moomoo Milk|Ener(gy Powder|gyPowder|gy Root)|Heal Powder|Revival Herb|.*(Mail|Mulch|Shard|Feather|Wing|Sweet|Berry Juice|Flute|Accessory|Candy Bar)|Honey|Relic .*|Poké (Doll|Toy)|Heart Scale|Various .*|Toy Cake|.*(Gem)|.*Scarf \(Contest\)|Coins?.*|.* Coins?|.*Decor.*|.*(Doll|Poster|Cushion|Desk|Chair|Mat))$/i
export const KEY=/^(Tauros Charge|Stoutland Search|Lapras Paddle|Charizard Glide|Mudsdale Gallop|Sharpedo Jet|Machamp Shove|C-Gear|Pal Pad|Bicycle|Mach Bike|Acro Bike|Bike|.* Rod|Dowsing MCHN|Itemfinder|.*(Ticket|Pass|Key|Case|Stone \(key\))|Xtransceiver|Pokédex|Town Map|Vs\. (Recorder|Seeker)|Poké Radar|Prop Case|Explorer Kit|Devon Scope|Go-Goggles|Silph Scope|Poké Flute|.*Pok[eé]block.*|Light Stone|Dark Stone|God Stone|.*(Orb \(key\)))$/i
export const kindOf=n=>/^TM\d/.test(n)?'tm':/^HM\d/.test(n)?'hm':KEY.test(n)?'key':/Berr(y|ies)$/.test(n)?'berry':'item'
const words={one:1,two:2,three:3}
/** place(page,where,note)->{from,req?,un?} | null to leave the item out. gates: {Surf:{from,req}} per HM word. */
export function altItems({region,caption,games=[],pages,place,gates,badges,league,exclude=()=>false,later,mart=true,after={},showPart=false}){
  const out=[]
  for(const p of pages??Object.keys(ALT[region])){const pg=ALT[region][p];if(!pg)continue
    for(const [cap,tables] of Object.entries(pg.items)){if(!caption.test(cap))continue
      for(const t of tables){const hi=t.head.indexOf('Item'),isMart=t.head.includes('Price')
        for(const r of t.rows){let [name,...rest]=r;let i=1,ver='';const col=t.head.indexOf('Games');if(col>=0){const vs=[];const extra=r.length-t.head.length;for(let k=0;k<=extra;k++)vs.push(r[1+k]);ver=vs.join('/');i=2+extra}
          const m=name.match(/^(.*?)(?: \((\d+)x\))?$/);name=m[1].trim();const qty=m[2]?+m[2]:1
          const where=isMart?'Shop':r[i]??'',note=(isMart?r[t.head.indexOf('Notes')]:r[i+1])??''
          if(isMart&&(!mart||!/^(TM|HM)\d|Stone$|Orb$|Band$|Lens$/.test(name)))continue
          if(!isMart&&SKIP.test(name))continue
          if(exclude(name,p,where,note))continue
          const part=cap.match(/\(([^)]*)\)$/)?.[1]??'',base=place(p,where,note,name,part);if(!base)continue
          let from=base.from,req=[...(base.req??[])],un=!!base.un
          for(const[w,g]of Object.entries(gates))if(new RegExp('Requires[^.]*\\b'+w+'\\b').test(note)||base.need?.includes(w)){from=later(from,g.from);req.push(...g.req)}
          if(/different Trainer IDs|win streak|another player|\d+ Musicals|Loto|lottery/i.test(note+where))continue
          for(const[w,s]of Object.entries(after))if(new RegExp('after (defeating|beating) [^.]*\\b'+w+'\\b','i').test(note)){from=later(from,s);un=un||false;base.sure=true}
          let b=note.match(/after obtaining (\d)(?: Gym)? Badges?/i);if(b)from=later(from,badges[+b[1]])
          if(/Elite Four|Champion|Hall of Fame/i.test(note))from=later(from,league)
          else if(/^Only (after|if|when)|only after/i.test(note)&&!b&&!base.sure)un=true
          const mm=name.match(/^(TM|HM)(\d+) (.+)$/)
          out.push({item:mm?(mm[1]+mm[2]).toLowerCase():it(name),kind:mm?mm[1].toLowerCase():isMart?'mart':kindOf(name),...(mm?{move:mv(mm[3])}:{}),area:p,from,requires:[...new Set(req)],...(qty>1?{qty}:{}),how:[(showPart&&part&&!isMart?part.replace('Interior - ','')+': ':'')+where+(isMart&&r[1]?`, ${r[1]}`:''),ver&&!/^(\w+\/)*$/.test(ver)?'':'',note].filter(Boolean).join('. ').replace(/\.\.+/g,'.'),confidence:un?'unverified':'verified',_n:name,_p:p})}}}}
  return out}
