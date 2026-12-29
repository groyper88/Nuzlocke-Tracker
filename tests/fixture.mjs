// A cut-down vanilla Emerald used only by the tests.
const pool=(method,from,species,requires=[],x={})=>({method,from,requires,mons:species.map(s=>({species:s,rate:null,min:null,max:null})),confidence:'verified',...x})
const boss=(id,split,name,species,ability,move)=>({id,name,title:'Gym',area:'x',split,endsSplit:true,variants:[{team:[{species,level:15,abilities:[ability],moves:[move]}]}],confidence:'verified'})
export default {format:1,id:'test-emerald',title:'Test Emerald',region:'hoenn',platform:'gba',baseGen:3,gameVersion:'test',run:'fixed',
 mechanics:{fairy:false,physicalSpecialSplit:false,activeAbilities:1,hiddenAbilities:false},
 splits:[{id:'roxanne',name:'Before Roxanne',boss:'roxanne',levelCap:15,grantsOnClear:['badge-1'],grantsDuring:[]},{id:'flannery',name:'Before Flannery',boss:'flannery',levelCap:29,grantsOnClear:['badge-4'],grantsDuring:['old-rod']},{id:'norman',name:'Before Norman',boss:'norman',levelCap:31,grantsOnClear:[],grantsDuring:['go-goggles']}],
 areas:[{id:'starter',name:'Starter',pools:[pool('starter','roxanne',['treecko','torchic','mudkip'])]},{id:'route-102',name:'Route 102',pools:[pool('walk','roxanne',['ralts','poochyena']),pool('old-rod','flannery',['goldeen'],['old-rod'])]},{id:'rustboro-city',name:'Rustboro City',pools:[pool('fossil','norman',['lileep','anorith'],['go-goggles'],{separateCatch:true})]}],
 items:[{item:'TM39',kind:'tm',move:'rock-tomb',area:'rustboro-city',from:'flannery',requires:['badge-1'],how:'From Roxanne',confidence:'verified'},{item:'HM01',kind:'hm',move:'cut',area:'rustboro-city',from:'roxanne',requires:[],how:'Cutter’s house',confidence:'verified'}],
 bosses:[boss('roxanne','roxanne','Roxanne','nosepass','Sturdy','rock-tomb'),boss('flannery','flannery','Flannery','torkoal','White Smoke','overheat'),boss('norman','norman','Norman','slaking','Truant','facade')],
 changes:{species:{},moves:{cut:{type:'Grass',power:60}},abilities:{}},sources:[]}
