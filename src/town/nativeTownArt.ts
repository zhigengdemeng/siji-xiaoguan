import {hiddenForestTree} from './forestEdge';
import layout from './nativeTownArtData.json';
import extras from './qimuV51SupplementalArt.json';
import { DOOR } from './catalogGeometry';
import { ORIGIN, CATALOG_DISTRICT, MAP_SCALE } from './catalogTownRoutes';
import { BEACON_VIEW } from './qimuBeacon';
import { TOWN_MERCHANT,TOWN_SUPPLIES } from './qimuTownServices';

export type NativeTownImageKind='terrain'|'surface'|'house'|'tree'|'prop'|'shadow'|'bridge-foreground'|'cave-foreground';
export interface NativeTownImage {
  id:string;image:string;kind:NativeTownImageKind;x:number;y:number;w:number;h:number;depth:number;
  name?:string;
  // A shape already painted in a ground or district texture is emitted as an occluding overlay only.
  // The M view omits that duplicate copy; main scene uses the same source pixels for occlusion.
  map?:boolean;
}
type NativeArtLayout={width:number;height:number;pixelWorld:number;tiles:NativeTownImage[];layers:NativeTownImage[]};
export const NATIVE_ART={...layout,layers:[...layout.layers,...extras.layers]} as unknown as NativeArtLayout;
export const PIXEL_WORLD=2;
export const WORLD_W=6340;
export const WORLD_H=3968;
const images=import.meta.glob<string>('../../assets/native-town/**/*.png',{eager:true,import:'default',query:'?url'});
function attach(img:NativeTownImage) {
  const url=images['../../assets/native-town/'+img.image];
  if (!url) throw new Error('缺失原生贴图：'+img.image);
  if(!Number.isInteger(img.x)||!Number.isInteger(img.y)||!Number.isInteger(img.w)||!Number.isInteger(img.h)
    ||img.w<=0||img.h<=0||img.x<0||img.y<0||img.x+img.w>NATIVE_ART.width||img.y+img.h>NATIVE_ART.height) {
    throw new Error('贴图框没有对齐全镇原生格子：'+img.id);
  }
  return Object.freeze({...img,url});
}
function verifyTiles() {
  const a=NATIVE_ART;
  if(a.pixelWorld!==PIXEL_WORLD||a.width*PIXEL_WORLD!==WORLD_W||a.height*PIXEL_WORLD!==WORLD_H)throw Error('世界与原生网格比例不一致');
  if(!a.tiles.length)throw Error('还未装入高清地面，禁止回退到旧图');
  // Check every interval in the sparse rect tiling: no seams, overlap, or bare old ground.
  const xs=[...new Set([0,a.width,...a.tiles.flatMap(t=>[t.x,t.x+t.w])])].sort((p,q)=>p-q);
  const ys=[...new Set([0,a.height,...a.tiles.flatMap(t=>[t.y,t.y+t.h])])].sort((p,q)=>p-q);
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++) {
    const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2;
    const n=a.tiles.filter(t=>x>=t.x&&y>=t.y&&x<t.x+t.w&&y<t.y+t.h).length;
    if(n!==1)throw Error('高清底图必须完整铺满且不能重叠：'+[x,y,n].join(','));
  }
  const names=new Set<string>();
  for(const t of [...a.tiles,...a.layers]) {
    if(names.has(t.id))throw Error('重复画了实体：'+t.id);
    names.add(t.id);
  }
}
verifyTiles();
export const NATIVE_TILES=NATIVE_ART.tiles.map(attach);
export const NATIVE_LAYERS=NATIVE_ART.layers.filter(a=>a.id!==hiddenForestTree&&a.id!==hiddenForestTree+'-shadow').map(attach).sort((a,b)=>a.depth-b.depth);
// 壶和篮子的原图已按道具尺寸绘制。以脚底为锚点同步场景和地图。
export function displayBox(a:NativeTownImage){
  const scale=a.id==='catalog-farm-watering-can'?.375:a.id==='catalog-farm-harvest-basket'?.5:1;
  return {x:Math.round(a.x+a.w*(1-scale)/2),y:Math.round(a.depth-(a.depth-a.y)*scale),
    w:a.w*scale,h:a.h*scale,scale};
}
export const NATIVE_MAP_LAYERS=[...NATIVE_TILES,...NATIVE_LAYERS.filter(v=>v.map!==false&&v.kind!=='bridge-foreground')];
export const NATIVE_LANDMARKS=[
 {id:'restaurant',name:'四季小馆入口',x:DOOR.x+ORIGIN.x*MAP_SCALE,y:DOOR.y+ORIGIN.y*MAP_SCALE},
 {id:'market',name:'泉边集市',x:(ORIGIN.x+190)*MAP_SCALE,y:(ORIGIN.y+151)*MAP_SCALE},
 ...CATALOG_DISTRICT.entrances.map(x=>({...x,x:x.x*MAP_SCALE,y:x.y*MAP_SCALE})),
 {id:'north-summit',name:'雪山与巨石阵',x:866*MAP_SCALE,y:153*MAP_SCALE},
 {id:'west-field',name:'西坡田野',x:318*MAP_SCALE,y:755*MAP_SCALE},
 {id:'east-shore',name:'东岸与渔场',x:1260*MAP_SCALE,y:635*MAP_SCALE},
 {id:'south-shore',name:'南岸与南港三宅',x:939*MAP_SCALE,y:854*MAP_SCALE},
 {id:'lighthouse',name:'独礁灯塔（隔海眺望）',x:1392*MAP_SCALE,y:868*MAP_SCALE},
 BEACON_VIEW,TOWN_SUPPLIES,TOWN_MERCHANT,
];

