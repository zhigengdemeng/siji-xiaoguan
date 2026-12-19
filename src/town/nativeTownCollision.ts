import { yardProps, lines } from './yardProps';
import {hiddenForestTree} from './forestEdge';
import {TOWN_FOOT} from './catalogTownRoutes';
import manifest from './preciseCatalogMaskData.json' with {type:'json'};
import extras from './qimuV51SupplementalCollision.json' with {type:'json'};
import art from './nativeTownArtData.json' with {type:'json'};
import roster from './qimuResidentRoster.json' with {type:'json'};
import {TOWN_MERCHANT} from './qimuTownServices';
import {createPreciseCollision} from './preciseCatalogMask';

// 以实际图层左边和落地深度为基准，单位是原图像素。每行是左距、宽、进深。
const bases:Record<string, [number, number, number]>={
  'farm-low-fence':[3,99,4], 'farm-west-short-fence':[4,31,4], 'east-small-fence':[4,185,4],
  northCart:[3,45,16], basket:[2,19,10], southCrates:[2,37,14],
  bench:[3,43,15], westLamps:[8,10,6], eastLamps:[9,11,6],
  parasol:[4,57,14], flowerPot:[4,33,11], sign:[4,23,8],
  'north-bench':[4,62,14], 'north-path-lamp':[8,10,6],
  'farm-field-sign':[10,14,6], 'farm-watering-can':[23,12,5],
  'farm-harvest-basket':[14,22,8], 'south-crates':[3,66,21],
};
function footprint(id:string,x:number,y:number,w:number,h:number){
  return {id,assetId:id,kind:'prop',x,y:y-h,w,h,scale:1,depth:y,full:[0,0,w,h]};
}
const props=art.layers.flatMap(layer=>{
  const base=bases[layer.id.replace(/^catalog-/,'')];
  if(!base)return [];
  const [left,width,depth]=base, s=art.pixelWorld;
  return [footprint(layer.id,(layer.x+left)*s,layer.depth*s,width*s,depth*s)];
});
// 果车左边的小篮画在广场底图中，没有独立图层。
props.push(footprint('market-west-basket',3150,2366,28,16));
props.push(footprint('farm-water-butt',1476,3188,44,17));
for(const [id,x,y] of yardProps){
  if(id==='boots')continue;
  const width=id==='postbox'?8:id==='planter'?18:28;
  props.push(footprint('yard-'+id+'-'+x,x-width/2,y,width,8));
}
for(const [x,y] of lines)for(const u of [x,x+88]){
  props.push(footprint('line-post-'+u,u,y,6,6));
}
const people=[...roster.characters,TOWN_MERCHANT].map(p=>footprint('feet-'+p.id,p.x-9,p.y,18,9));

export function makeNativeTownCollision() {
  if(manifest.worldWidth!==6340||manifest.worldHeight!==3968||manifest.entities.length<35) {
    throw Error('全图建筑/树木精确碰撞尚未完整注册');
  }
  return createPreciseCollision({...manifest,entities:[...manifest.entities.filter(a=>a.id!==hiddenForestTree),...extras.entities,...props,...people]} as Parameters<typeof createPreciseCollision>[0],{treeMode:'trunk',houseBases:true,playerFoot:TOWN_FOOT});
}
