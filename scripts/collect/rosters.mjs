// Parses Drayano-style trainer documents (Renegade Platinum layout).
import {sp,mv,ab,norm} from './lib.mjs'
import { Dex } from './lib.mjs'
export function parseTrainers(text){
  const L=text.split(/\r?\n/),areas=[];let cur=null,mode='';let block=null
  for(let i=0;i<L.length;i++){const l=L[i]
    if(L[i+1]?.trim()==='---'&&l.trim()){cur={name:l.trim(),short:[],detail:[]};areas.push(cur);mode='';block=null;i++;continue}
    if(!cur)continue
    if(/^Rematches/.test(l)){mode='re';continue}
    if(!l.trim()){block=null;continue}
    const d=l.match(/^(.+?) \(Lv\. (\d+)(?:, [^)]*)?\) @ (.+?)\s+\/\s+(.+?)\s+\/\s+(.+?)\s+\/\s+(.+)$/)
    if(d){if(!block){block={name:prev(L,i),mons:[]};cur.detail.push(block)}
      const variant=/\(!\)\s*$/.test(d[6])
      const item=d[3].trim(),nat=d[4].trim()
      const o={species:sp(d[1]),level:+d[2],abilities:[ab(d[5].replace(/\(!\)/,'').trim())],moves:d[6].replace(/\(!\)\s*$/,'').split(',').map(x=>x.trim()).filter(Boolean).map(mv)}
      if(item!=='None')o.item=norm(item)&&item.toLowerCase().replace(/['’.]/g,'').replace(/\s+/g,'-'); if(Dex.natures.get(nat).exists)o.nature=nat
      block.mons.push({...o,variant});continue}
    const s=l.match(/^(.{2,40}?)\s{2,}(.+ Lv\. \d+.*)$/)
    if(s&&mode!=='re')cur.short.push({name:s[1].trim(),team:s[2].split(',').map(x=>{const q=x.trim().match(/^(.+?) Lv\. (\d+)/);return q&&{species:sp(q[1]),level:+q[2]}}).filter(Boolean)})
  }
  return areas}
const prev=(L,i)=>L[i-1].trim()
export function fill(team,details,used){ // attach details by species+level
  return team.map(t=>{for(const b of details){const m=b.mons.find(m=>m.species===t.species&&m.level===t.level);if(m){const{variant,...r}=m;return r}}return{...t,abilities:[],moves:[]}})}
