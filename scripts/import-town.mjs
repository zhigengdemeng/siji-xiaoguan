import market from '../src/town/marketTiles.json' with {type:'json'};
// One-time, non-destructive import. Run from the project root. Never overwrite a hand-edited map.
import {writeFileSync} from 'node:fs';
import art from '../src/town/nativeTownArtData.json' with {type:'json'};
import more from '../src/town/qimuV51SupplementalArt.json' with {type:'json'};
import farm from '../src/town/westFarm.json' with {type:'json'};
import {groundLayers,extraCoast} from './tiled-ground.mjs';
import {placeLayers} from './tiled-places.mjs';
const path='../../assets/native-town/';
const tiles=[],layers=[];
const group=(name,objects,extra={})=>({type:'objectgroup',name,objects,draworder:'index',...extra});
const prop=(name,value)=>({name,value,type:typeof value==='number'?'int':'string'});
const all=[...art.layers,...more.layers].filter(a=>!/^catalog-west-field-[1-4]$/.test(a.id)&&!a.id.startsWith('tree-1174-451'));
for(const [part,label] of [['ground','地面'],['road','道路'],['water','水域']]){
  for(const a of art.tiles)layers.push({type:'imagelayer',name:label+' · '+a.id,locked:true,
    offsetx:a.x,offsety:a.y,image:path+'terrain/split/'+a.image.slice(8,-4)+'-'+part+'.png'});
}
const bases={
  'farm-low-fence':[3,99,4], 'farm-west-short-fence':[4,31,4], 'east-small-fence':[4,185,4],
  northCart:[3,45,16], basket:[2,19,10], southCrates:[2,37,14],
  bench:[3,43,15], westLamps:[8,10,6], eastLamps:[9,11,6],
  parasol:[4,57,14], flowerPot:[4,33,11], sign:[4,23,8],
  'north-bench':[4,62,14], 'north-path-lamp':[8,10,6],
  'farm-field-sign':[10,14,6], 'farm-watering-can':[23,12,5],
  'farm-harvest-basket':[14,22,8], 'south-crates':[3,66,21],
};
const streetBases={
  'catalog-station-left-lamp':[6,54,11,7],
  'catalog-red-station-train':[7,40,132,28],
  'catalog-station-front-rail':[3,31,221,6],
  'catalog-north-rail-east':[3,31,68,6],
  'catalog-northLandscape':[12,34,29,8],
  'catalog-south-garden-border':[155,53,61,6],
};
const treeShift={'tree-503-722':43,'tree-514-780':47};
const groups=new Map(['道路与地表细节','街区底板','树影','花草','建筑','植被','装饰','固定前景'].map(n=>[n,[]]));
for(const original of all.sort((a,b)=>a.depth-b.depth)){
  const a={...original,...market[original.id]};
  const id=tiles.length;
  tiles.push({id,image:path+a.image,imagewidth:a.w,imageheight:a.h,properties:[prop('source',a.id)]});
  const fixed=a.id.startsWith('foreground:')||a.kind.includes('foreground')||['port_03','catalog-east-old-wharf','catalog-south-pier','catalog-east-original-anchor','catalog-fountain','catalog-centralBush','catalog-northLandscape'].includes(a.id);
  const name=fixed?'固定前景':a.id==='district'?'街区底板':a.kind==='tree'?'植被':a.kind==='house'?'建筑':
    a.kind==='shadow'?'树影':a.id.startsWith('v51-')?'花草':a.kind==='surface'?'道路与地表细节':'装饰';
  const scale=a.id==='catalog-farm-watering-can'?.375:a.id==='catalog-farm-harvest-basket'?.5:1;
  const base=bases[a.id.replace(/^catalog-/,'')];
  if(streetBases[a.id]){
    const [x,y,width,height]=streetBases[a.id];
    tiles.at(-1).objectgroup={type:'objectgroup',draworder:'index',x:0,y:0,opacity:1,visible:true,
      objects:[{id:1,name:'落地范围',type:'base',x,y,width,height,rotation:0,visible:true}]};
  }else if(base){
    const [left,w,h]=base;
    const x=original.x+left-Math.round(a.x+a.w*(1-scale)/2);
    const y=a.depth-h-Math.round(a.depth-(a.depth-a.y)*scale);
    tiles.at(-1).objectgroup={type:'objectgroup',draworder:'index',x:0,y:0,opacity:1,visible:true,
      objects:[{id:1,name:'落地范围',type:'base',x:x/scale,y:y/scale,width:w/scale,height:h/scale,rotation:0,visible:true}]};
  }
  groups.get(name).push({name:a.id,type:a.kind,gid:id+1,x:Math.round(a.x+a.w*(1-scale)/2)+(treeShift[a.id.replace(/-shadow$/,'')]??0),
    y:Math.round(a.depth-(a.depth-a.y)*scale),width:a.w*scale,height:a.h*scale,
    properties:[prop('depthOffset',0)]});
}
for(const [name,objects] of groups)layers.push(group(name,objects,{locked:['树影','街区底板','固定前景'].includes(name)}));
layers.push(...groundLayers(),group('附加碰撞',[],{color:'#db4229',visible:false}),...placeLayers());
for(const l of farm.layers.filter(l=>l.objects)){
  layers.push(group('西坡'+l.name,l.objects.map(o=>({...o,properties:[prop('sourceId',o.id)]})),{color:'#ab7328'}));
}
const yardProps=[
  ['postbox',2316,1730],['planter',2872,1728],['boots',2584,1710],
  ['grain',2266,1986],['loaves',2484,1986],['planter',2522,1988],
  ['planter',1198,2130],['postbox',1468,2096],['planter',1770,2082],
  ['boots',1398,2458],['planter',1828,2460],
];
const lines=[[2420,1672],[1516,2080]];
layers.push(group('庭院小物',[...yardProps,...lines.map(([x,y])=>['line',x,y])].map(([type,x,y])=>({
  name:type,type,x:x/2,y:y/2,point:true,width:0,height:0
})),{visible:false}));
const decks=[
  [[3700,2006],[3788,2006],[3830,1996],[3890,1964],[3940,1934],[3990,1928],[4040,1936],[4100,1964],[4178,2000],[4232,2000]],
  [[3690,2800],[3760,2800],[3810,2788],[3860,2766],[3920,2758],[3980,2766],[4040,2786],[4100,2798],[4160,2798]]
];
layers.push(group('桥面通行线',decks.map((points,i)=>{
  const [[u,v]]=points;
  return {name:i?'south':'north',type:'deck',x:u/2,y:v/2,width:0,height:0,
    polyline:points.map(([x,y])=>({x:(x-u)/2,y:(y-v)/2}))};
}),{visible:false,color:'#3b93ff'}));
let next=1;
layers.forEach((layer,i)=>{
  Object.assign(layer,{id:i+1,x:0,y:0,opacity:1,visible:layer.visible??true});
  for(const o of layer.objects??[])Object.assign(o,{id:next++,rotation:0,visible:true});
});
const beds=layers.find(l=>l.name==='西坡农田').objects;
for(const [index,[name,x,y,height]] of [['坡顶西田',830,1362,72],['坡顶东田',920,1362,72],['苹果树旁',952,1466,54]].entries()){
  beds.push({id:next++,name,type:'plot',x,y,width:72,height,rotation:0,visible:true,properties:[prop('sourceId',9+index)]});
}
// 新海岸使用追加编号，保持旧田块、居民和交互点 ID 稳定。
const shore=layers.find(l=>l.name==='岸边与码头');
for(const o of extraCoast())shore.objects.push({...o,id:next++});
const map={type:'map',version:'1.10',orientation:'orthogonal',renderorder:'right-down',infinite:false,
 width:art.width/2,height:art.height/2,tilewidth:2,tileheight:2,layers,nextlayerid:layers.length+1,nextobjectid:next,
 tilesets:[{firstgid:1,name:'栖木镇原画',objectalignment:'topleft',columns:0,margin:0,spacing:0,
 tilewidth:Math.max(...tiles.map(t=>t.imagewidth)),tileheight:Math.max(...tiles.map(t=>t.imageheight)),
 tilecount:tiles.length,tiles,grid:{orientation:'orthogonal',width:2,height:2}}]};
writeFileSync(process.argv[2]??'.tmp/town-import.json',JSON.stringify(map,null,2)+'\n',{flag:'wx'});
console.log('Imported',layers.length,'layers',tiles.length,'sprites',next-1,'objects');
