// Reads "var NAME = { ... }" data files as data: a small literal parser, nothing is executed.
import fs from 'node:fs'
export function readLiteral(f,name){const s=fs.readFileSync(f,'utf8');let i=name?s.indexOf('=',s.search(new RegExp('\\b'+name+'\\b')))+1:s.indexOf('{')
  const ws=()=>{for(;;){while(/\s/.test(s[i]))i++;if(s.startsWith('//',i))i=s.indexOf('\n',i);else if(s.startsWith('/*',i))i=s.indexOf('*/',i)+2;else return}}
  const str=()=>{const q=s[i++];let r='';while(s[i]!==q){if(s[i]==='\\'){i++;r+=s[i]==='n'?'\n':s[i]==='u'?String.fromCharCode(parseInt(s.slice(i+1,(i+=4)+1),16)):s[i];i++}else r+=s[i++]}i++;return r}
  const val=()=>{ws();const c=s[i];if(c==='{'){i++;const o={};for(;;){ws();if(s[i]==='}'){i++;return o}if(s[i]===','){i++;continue}let k;if(/["'`]/.test(s[i]))k=str();else{const m=/^[\w$-]+/.exec(s.slice(i,i+80));k=m[0];i+=k.length}ws();if(s[i]!==':')throw Error('key '+k+' at '+i);i++;o[k]=val()}}
    if(c==='['){i++;const a=[];for(;;){ws();if(s[i]===']'){i++;return a}if(s[i]===','){i++;continue}a.push(val())}}
    if(/["'`]/.test(c))return str();const m=/^[-+.\w!]+/.exec(s.slice(i,i+60));if(!m)throw Error('value at '+i+' '+s.slice(i,i+40));i+=m[0].length;const t=m[0];return t==='true'||t==='!0'?true:t==='false'||t==='!1'?false:t==='null'||t==='undefined'?null:isNaN(+t)?t:+t}
  return val()}
