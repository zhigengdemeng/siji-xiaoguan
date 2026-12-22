import {farmBases} from './farmLayout';
import { yardProps, lines, porchItems } from './yardProps';
import {entities,propBounds,extraBounds} from './tiledWorld';
import {TOWN_FOOT} from './catalogTownRoutes';
import manifest from './preciseCatalogMaskData.json' with {type:'json'};


import {TOWN_RESIDENTS} from './tiledPlaces';
import {TOWN_MERCHANT} from './qimuTownServices';
import {createPreciseCollision} from './preciseCatalogMask';

function footprint(id:string,x:number,y:number,w:number,h:number){
  return {id,assetId:id,kind:'prop',x,y:y-h,w,h,scale:1,depth:y,full:[0,0,w,h]};
}
const props=propBounds.map(b=>footprint(b.id,b.x,b.y,b.w,b.h));
// 果车左边的小篮画在广场底图中，没有独立图层。
props.push(footprint('market-west-basket',3150,2366,28,16));
for(const p of farmBases) props.push(footprint(p.id==='well'?'farm-water-butt':'farm-'+p.id,p.x-p.w/2,p.y,p.w,p.h));
for(const item of porchItems)props.push(footprint('porch-'+item.id,item.x-12,item.y,24,8));
for(const [id,x,y] of yardProps){
  if(id==='boots')continue;
  const width=id==='postbox'?8:id==='planter'?18:28;
  props.push(footprint('yard-'+id+'-'+x,x-width/2,y,width,8));
}
for(const [x,y] of lines)for(const u of [x,x+88]){
  props.push(footprint('line-post-'+u,u,y,6,6));
}
for(const b of extraBounds)props.push(footprint(b.id,b.x,b.y,b.w,b.h));
const people=[...TOWN_RESIDENTS,TOWN_MERCHANT].map(p=>footprint('feet-'+p.id,p.x-9,p.y,18,9));

export function makeNativeTownCollision() {
  if(manifest.worldWidth!==6340||manifest.worldHeight!==3968||manifest.entities.length<35) {
    throw Error('全图建筑/树木精确碰撞尚未完整注册');
  }
  return createPreciseCollision({...manifest,entities:[...entities,...props,...people.map(p=>({...p}))]} as Parameters<typeof createPreciseCollision>[0],{treeMode:'trunk',houseBases:true,playerFoot:TOWN_FOOT});
}
