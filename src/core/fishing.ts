import { rank } from '../core/mastery';
import type { GameState } from './state';
import type { Season } from './seasons';

export const BANKS=['集市河湾','瀑下浅滩','潮汐海岸'];
export interface Fish {
  id:string; name:string; bank:0|1|2; rarity:0|1|2; season?:Season;
  min:number; max:number; color:string; accent:string;
}
export const FISH:Fish[]=[
  {id:'silver',name:'银鲫',bank:0,rarity:0,min:12,max:32,color:'#89a9b5',accent:'#f7edca'},
  {id:'peach',name:'桃花鳑鲏',bank:0,rarity:0,season:'spring',min:5,max:11,color:'#df8892',accent:'#ffe2a9'},
  {id:'lotus',name:'荷叶青',bank:0,rarity:1,season:'summer',min:21,max:46,color:'#458e77',accent:'#d5e88b'},
  {id:'lantern',name:'灯笼锦鲤',bank:0,rarity:1,season:'autumn',min:26,max:62,color:'#ce5932',accent:'#ffde84'},
  {id:'moon',name:'月白龙鲤',bank:0,rarity:2,season:'winter',min:68,max:112,color:'#96cdeb',accent:'#fff4ae'},
  {id:'trout',name:'溪鳟',bank:1,rarity:0,min:18,max:40,color:'#799873',accent:'#fad1a0'},
  {id:'stone',name:'石斑小鳅',bank:1,rarity:0,season:'summer',min:7,max:18,color:'#a57853',accent:'#ffce78'},
  {id:'snow',name:'雪纹鳟',bank:1,rarity:1,season:'winter',min:21,max:54,color:'#5181ac',accent:'#e5f7ff'},
  {id:'maple',name:'红枫鳍',bank:1,rarity:1,season:'autumn',min:23,max:48,color:'#aa4243',accent:'#ff9b4f'},
  {id:'jade',name:'翡翠飞瀑鲟',bank:1,rarity:2,season:'spring',min:74,max:138,color:'#277f83',accent:'#91f5ce'},
  {id:'carp',name:'草鲤',bank:0,rarity:0,season:'summer',min:24,max:62,color:'#6a904e',accent:'#e6ce80'},
  {id:'bream',name:'团头鲂',bank:0,rarity:0,season:'autumn',min:18,max:39,color:'#608ca3',accent:'#ffebba'},
  {id:'catfish',name:'长须鲶',bank:0,rarity:0,season:'winter',min:32,max:93,color:'#625071',accent:'#cfa58c'},
  {id:'perch',name:'桂花鲈',bank:0,rarity:1,season:'spring',min:26,max:64,color:'#8b852e',accent:'#ffe397'},
  {id:'eel',name:'乌鳗',bank:0,rarity:1,season:'summer',min:36,max:98,color:'#41496b',accent:'#96bebe'},
  {id:'koi',name:'樱锦',bank:0,rarity:1,season:'autumn',min:22,max:54,color:'#d45b80',accent:'#fff0d6'},
  {id:'puffer',name:'河豚',bank:0,rarity:0,season:'winter',min:9,max:25,color:'#b39147',accent:'#f7ea99'},
  {id:'gold',name:'金尾鲤',bank:0,rarity:1,season:'spring',min:35,max:74,color:'#d58527',accent:'#ffe990'},
  {id:'lotusKing',name:'莲冠鳜',bank:0,rarity:2,season:'summer',min:45,max:83,color:'#428376',accent:'#ffa4bc'},
  {id:'sun',name:'日曜龙鱼',bank:0,rarity:2,season:'autumn',min:71,max:120,color:'#d25227',accent:'#ffe179'},
  {id:'dace',name:'溪哥',bank:1,rarity:0,season:'winter',min:7,max:19,color:'#4789ab',accent:'#f79165'},
  {id:'goby',name:'虎纹虾虎',bank:1,rarity:0,season:'spring',min:6,max:16,color:'#96603e',accent:'#ffd084'},
  {id:'smelt',name:'银针',bank:1,rarity:0,season:'summer',min:9,max:21,color:'#93b9c9',accent:'#f8ffda'},
  {id:'ayu',name:'香鱼',bank:1,rarity:0,season:'autumn',min:13,max:31,color:'#738b58',accent:'#f2cb66'},
  {id:'salmon',name:'斑红鲑',bank:1,rarity:1,season:'winter',min:48,max:95,color:'#c45149',accent:'#719683'},
  {id:'char',name:'蓝点鳟',bank:1,rarity:1,season:'spring',min:25,max:58,color:'#3a6792',accent:'#8fedfa'},
  {id:'loach',name:'竹节鳅',bank:1,rarity:1,season:'summer',min:12,max:25,color:'#7e9d54',accent:'#fddd84'},
  {id:'rainbow',name:'虹鳟',bank:1,rarity:1,season:'autumn',min:22,max:65,color:'#638e92',accent:'#ff9fa7'},
  {id:'ice',name:'霜角鲟',bank:1,rarity:2,season:'winter',min:82,max:161,color:'#6873ba',accent:'#d8fffe'},
  {id:'thunder',name:'雷纹鳗',bank:1,rarity:2,season:'spring',min:66,max:145,color:'#544179',accent:'#ffee6b'},
  {id:'sardine',name:'沙丁鱼',bank:2,rarity:0,season:'spring',min:9,max:25,color:'#6494b1',accent:'#d1faff'},
  {id:'flounder',name:'比目鱼',bank:2,rarity:0,season:'summer',min:22,max:55,color:'#af835e',accent:'#fce6aa'},
  {id:'seabass',name:'海鲈',bank:2,rarity:0,season:'autumn',min:30,max:90,color:'#558a91',accent:'#ddf0ce'},
  {id:'butterfly',name:'蝶鱼',bank:2,rarity:1,season:'winter',min:8,max:20,color:'#e9b44b',accent:'#42314c'},
  {id:'bonito',name:'鲣鱼',bank:2,rarity:1,season:'spring',min:35,max:78,color:'#496c99',accent:'#9ee6ff'},
  {id:'mullet',name:'鲻鱼',bank:2,rarity:0,season:'summer',min:18,max:62,color:'#78948a',accent:'#dbf6bc'},
  {id:'rockfish',name:'黑鲪',bank:2,rarity:0,season:'autumn',min:12,max:35,color:'#664955',accent:'#f9b05a'},
  {id:'breamRed',name:'真鲷',bank:2,rarity:1,season:'winter',min:20,max:84,color:'#e57565',accent:'#ffd784'},
  {id:'coral',name:'珊瑚鱼',bank:2,rarity:1,season:'spring',min:9,max:25,color:'#f48537',accent:'#fff9e1'},
  {id:'ray',name:'蓝斑鳐',bank:2,rarity:2,season:'summer',min:45,max:140,color:'#5267ba',accent:'#7affeb'},
  {id:'anchovy',name:'凤尾鱼',bank:2,rarity:0,season:'autumn',min:6,max:15,color:'#79bbc9',accent:'#f1fbc8'},
  {id:'cod',name:'鳕鱼',bank:2,rarity:1,season:'winter',min:35,max:112,color:'#a5b697',accent:'#fdf7c3'},
  {id:'grouper',name:'石斑鱼',bank:2,rarity:1,season:'spring',min:28,max:98,color:'#898748',accent:'#553242'},
  {id:'crown',name:'潮冠鲷',bank:2,rarity:2,season:'summer',min:42,max:81,color:'#d66096',accent:'#ffd949'},
  {id:'sail',name:'暮帆旗鱼',bank:2,rarity:2,season:'autumn',min:120,max:280,color:'#354c97',accent:'#75fcea'},
];
export const RODS=[
  {name:'青竹竿',need:0,description:'宽绿区，收放平稳',width:.35,speed:.58,luck:1,length:45,tint:0x99bd63},
  {name:'赤枫竿',need:0,description:'窄绿区，灵敏易遇珍鱼',width:.29,speed:.75,luck:1.65,length:53,tint:0xee8555},
  {name:'流萤竿',need:5,description:'绿区适中，珍鱼更常见',width:.31,speed:.71,luck:2.5,length:59,tint:0x61ddc2},
  {name:'岩松竿',need:9,description:'宽绿区，稳守慢游鱼',width:.4,speed:.57,luck:1.1,length:49,tint:0xe4b572},
  {name:'银梢竿',need:14,description:'回弹快，适合追逐急流鱼',width:.32,speed:.88,luck:2,length:56,tint:0xcdeafe},
  {name:'星河竿',need:22,description:'珍鱼更常上钩，绿区窄',width:.28,speed:.78,luck:3.7,length:63,tint:0xc4a0fb},
  {name:'潮声竿',need:30,description:'宽绿区，适合长时间遛鱼',width:.39,speed:.72,luck:2.3,length:68,tint:0x42bbde},
  {name:'赤金竿',need:45,description:'追珍鱼，回弹迅速',width:.30,speed:.86,luck:4.2,length:72,tint:0xffbd39},
];
export const BAITS=[
  {name:'米团',need:0,description:'草食鱼、银鲫偏爱'},
  {name:'红虫',need:0,description:'引来鳅、鲶等底层鱼'},
  {name:'青虾',need:2,description:'适合溪鳟、桂花鲈'},
  {name:'花蜜',need:4,description:'吸引樱锦与花色鱼'},
  {name:'亮片',need:7,description:'吸引追光的大鱼'},
];
export const FLOATS=[
  {name:'木漂',need:0,description:'等待缩短四分之一',tint:0xc43d26},
  {name:'羽漂',need:0,description:'提竿时机延长一秒',tint:0x68d3fc},
  {name:'圆漂',need:3,description:'绿区加宽，收放稍慢',tint:0xf5bd33},
  {name:'石漂',need:6,description:'脱离绿区时进度少掉三成',tint:0xab8cff},
];
export const GEAR={rod:RODS,bait:BAITS,float:FLOATS};
export type GearKey=keyof typeof GEAR;
const preferences=[
  ['silver','carp','bream','dace','ayu','ice','sardine','mullet','anchovy'],
  ['stone','catfish','goby','loach','eel','thunder','flounder','rockfish','cod'],
  ['trout','perch','puffer','salmon','snow','lotusKing','seabass','breamRed','grouper'],
  ['peach','lotus','lantern','koi','maple','rainbow','butterfly','coral','crown'],
  ['gold','moon','jade','smelt','char','sun','bonito','ray','sail'],
];
export function favorite(fish:Fish){return preferences.findIndex(ids=>ids.includes(fish.id));}
export function zoneWidth(rod:number,float=0,steady=false){return RODS[rod].width+(steady ? .04 : 0)+(float===2?.045:0);}
export interface Angling {
  rod:number;
  bait?:number;
  float?:number;
  records:Record<string,{count:number;best:number}>;
}
export function totalCaught(log:Angling) {
  return Object.values(log.records).reduce((n,r)=>n+r.count,0);
}
export function chooseFish(bank:number,season:Season,rod:number,roll=Math.random(),bait=0){
  const pool=FISH.filter(f=>f.bank===bank);
  const weights=pool.map(f=>[36,10,2][f.rarity]*(f.rarity?RODS[rod].luck:1)*(f.season===season?1.6:1)*(favorite(f)===bait?3:1));
  let ticket=roll*weights.reduce((a,b)=>a+b,0);
  return pool.find((_,i)=>(ticket-=weights[i])<0)??pool[0];
}

export function landFish(state:GameState,fish:Fish,roll=Math.random()){
  const log=state.angling??={rod:0,records:{}};
  const size=fish.min+Math.floor(roll*(fish.max-fish.min+1));
  const prev=log.records[fish.id];
  log.records[fish.id]={count:(prev?.count??0)+1,best:Math.max(prev?.best??0,size)};
  if(state.fishSales?.day!==state.day||state.fishSales.season!==state.season)
    state.fishSales={day:state.day,season:state.season,sold:[]};
  // 兼容旧档，旧版按每个钓点的第一种鱼名记录收购。
  const key=['银鲫','溪鳟','海鲈'][fish.bank];
  const price=state.fishSales.sold.includes(key)?0:[6,12,25][fish.rarity]+rank(state,'fishing')+(state.profile?.skillId==='hands'?2:0);
  if(price){state.fishSales.sold.push(key);state.gold+=price;}
  const unlocked=[...RODS,...BAITS,...FLOATS].find(r=>r.need===totalCaught(log));
  return {size,price,unlocked,record:!prev?'新收录':size>prev.best?'新纪录':''};
}

export function newFight(){
  return {time:0,zone:.5,speed:0,fish:.5,progress:.3,edgeTime:0};
}
export function reel(run:ReturnType<typeof newFight>,fish:Fish,rod:number,held:boolean,dt:number,float=0,steady=false){
  const pole=RODS[rod],rank=fish.rarity,half=zoneWidth(rod,float,steady)/2;
  run.time+=dt;
  const t=run.time*(1.12+rank*.35+(fish.min%5)*.038);
  // 溪鱼先逆流，鳅贴底缓游，龙鲤和鲟鱼间歇冲刺。
  const direction=fish.bank===1?-1:1;
  const surge=Math.sin(t*(favorite(fish)===1?1.4:2.2));
  const swim=favorite(fish)===3?Math.sin(t)*.8+.2*Math.sin(3*t):
    rank===2?Math.tanh(1.6*Math.sin(t)):Math.sin(t);
  run.fish=.5+direction*((.25+.024*rank)*swim+.09*surge**3+rank*.025*Math.sin(t*4));
  run.speed+=((held?1:-1)*pole.speed*(float===2?.93:1)-run.speed)*(1-Math.exp(-dt*11));
  run.zone=Math.max(half,Math.min(1-half,run.zone+dt*run.speed));
  run.edgeTime=run.zone===half||run.zone===1-half?run.edgeTime+dt:0;
  const aligned=run.edgeTime<1.2&&Math.abs(run.zone-run.fish)<=half;
  run.progress+=dt*(aligned?.23-rank*.025:(-.095-rank*.018)*(float===3?.7:1));
  return aligned;
}

export function restoreAngling(raw:Angling):Angling {
  const log:Angling={rod:0,records:{}};
  for(const fish of FISH){
    const r=raw.records?.[fish.id];
    if(r && Number.isSafeInteger(r.count) && r.count>0 &&
      Number.isInteger(r.best) && r.best>=fish.min && r.best<=fish.max)
      log.records[fish.id]={count:r.count,best:r.best};
  }
  if(Number.isInteger(raw.rod)&&RODS[raw.rod]?.need<=totalCaught(log))log.rod=raw.rod;
  for(const key of ['bait','float'] as const){
    const index=raw[key];
    if(index!==undefined&&Number.isInteger(index)&&GEAR[key][index]?.need<=totalCaught(log))log[key]=index;
  }
  return log;
}
