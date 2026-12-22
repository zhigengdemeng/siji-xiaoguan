import market from './marketTiles.json' with {type:'json'};
import raw from './townMap.json' with {type:'json'};
import base from './nativeTownArtData.json' with {type:'json'};
import extra from './qimuV51SupplementalArt.json' with {type:'json'};
import masks from './preciseCatalogMaskData.json' with {type:'json'};
import moreMasks from './qimuV51SupplementalCollision.json' with {type:'json'};
import type {CollisionEntity} from './preciseCatalogMask';

type Props={properties?:{name:string,value:string|number|boolean}[]};
type Obj=Props & {id:number;gid?:number;name:string;type:string;x:number;y:number;width:number;height:number;rotation?:number;visible?:boolean;ellipse?:boolean;polygon?:unknown;polyline?:{x:number;y:number}[]};
type Layer={name:string;type:string;objects?:Obj[];image?:string;offsetx?:number;offsety?:number};
type Tile=Props & {objectgroup?:{objects:Obj[]};id:number;image:string;imagewidth:number;imageheight:number};
const map=raw as unknown as {layers:Layer[],tilesets:{firstgid:number;objectalignment:string;tiles:Tile[]}[]};
if(raw.width*raw.tilewidth!==base.width||raw.height*raw.tileheight!==base.height)throw Error('Tiled 画布尺寸错误');
function property(o:Props,name:string){return o.properties?.find(v=>v.name===name)?.value}
export function objects(name:string){
  const layer=map.layers.find(l=>l.name===name);
  if(!layer?.objects)throw Error('找不到小镇对象层 '+name);
  return layer.objects.filter(o=>o.visible!==false).map(o=>({...o,x:o.x+(layer.offsetx??0),y:o.y+(layer.offsety??0)}));
}
const assets=[...base.layers,...extra.layers].map(a=>({...a,...market[a.id as keyof typeof market]}));
const templates=new Map(assets.map(a=>[a.id,a]));
const tiles=new Map<number,Tile>();
for(const t of map.tilesets){
  if(!t.tiles||t.objectalignment!=='topleft')throw Error('图块集需内嵌并使用左上角锚点');
  for(const a of t.tiles)tiles.set(t.firstgid+a.id,a);
}
const prefix='../../assets/native-town/';
function path(image:string){
  if(!image.startsWith(prefix)||image.slice(prefix.length).includes('..'))throw Error('无效地图资源 '+image);
  return image.slice(prefix.length);
}
export function toolScale(id:string){
  return id==='catalog-farm-watering-can'?.375:id==='catalog-farm-harvest-basket'?.5:1;
}
const prefabMasks=new Map(([...masks.entities,...moreMasks.entities] as unknown as CollisionEntity[]).map(m=>[m.id,m]));
export const propBounds:{id:string;x:number;y:number;w:number;h:number}[]=[];
export const entities:CollisionEntity[]=[];
export const layers:typeof assets=[];
const used=new Set<string>();
const sources=new Map<string,string>();
export function prefab(id:string){return sources.get(id)??id}
const shifts=new Map<string,{dx:number;dy:number}>();
const fixed=new Set(assets.filter(a=>a.id==='district'||a.id.startsWith('foreground:')||a.kind.includes('foreground')||
  ['port_03','catalog-fountain','catalog-centralBush','catalog-northLandscape','catalog-east-old-wharf','catalog-south-pier','catalog-east-original-anchor'].includes(a.id)).map(a=>a.id));
const pendingFixed=new Set(fixed);
const layerNames=['道路与地表细节','街区底板','树影','花草','建筑','植被','装饰','固定前景'];
for(const name of layerNames)for(const o of objects(name)){
  const tile=tiles.get(o.gid??0);
  const source=String(tile&&property(tile,'source'));
  const a=templates.get(source);
  if(!tile||!a)throw Error('请使用栖木镇图块集，禁止翻转 '+o.id);
  const k=toolScale(source);
  if(path(tile.image)!==a.image)throw Error('图块与原始资源不符 '+source);
  if(o.rotation||o.width!==a.w*k||o.height!==a.h*k||tile.imagewidth!==a.w||tile.imageheight!==a.h)throw Error('不可旋转或缩放 '+o.name);
  const dx=Math.round(o.x)-Math.round(a.x+a.w*(1-k)/2);
  const dy=Math.round(o.y)-Math.round(a.depth-(a.depth-a.y)*k);
  const label=o.name||source;
  const id=used.has(label)?source+'@'+o.id:label;
  sources.set(id,source);
  if(used.has(id))throw Error('重复地图 ID '+id);
  used.add(id);
  if(a.kind==='shadow')continue;
  if(fixed.has(source)&&(dx||dy||id!==source))throw Error('固定地标与底图绑定 '+source);
  if(fixed.has(source)){
    if(name!==(source==='district'?'街区底板':'固定前景'))throw Error('固定地标不能换层 '+source);
    pendingFixed.delete(source);
  }
  const offset=Number(property(o,'depthOffset')??0);
  if(!Number.isInteger(offset))throw Error('深度偏移必须为整数 '+id);
  if(offset&&(fixed.has(source)||k!==1))throw Error('固定物件和缩放道具不能调整深度 '+id);
  const depth=a.depth+(a.depth>=0?dy:0)+offset;
  layers.push({...a,id,image:path(tile.image),x:a.x+dx,y:a.y+dy,depth});
  for(const [i,b] of (tile.objectgroup?.objects??[]).entries()){
    if(b.rotation||b.ellipse||b.polygon||b.polyline||b.gid||!(b.width>0&&b.height>0))throw Error('图块碰撞必须为矩形 '+id);
    propBounds.push({id:i?id+'#'+i:id,x:Math.round((o.x+b.x*k)*2),y:Math.round((o.y+(b.y+b.height)*k)*2),
      w:Math.round(b.width*k*2),h:Math.round(b.height*k*2)});
  }
  const shadow=templates.get(source+'-shadow');
  if(shadow)layers.push({...shadow,id:id+'-shadow',x:shadow.x+dx,y:shadow.y+dy});
  shifts.set(id,{dx:dx*2,dy:dy*2});
  const mask=prefabMasks.get(source.replace(/^foreground:/,''));
  if(mask){
    const shift=<T extends {x:number;y:number}>(v:T)=>({...v,x:v.x+dx*2,y:v.y+dy*2});
    entities.push({...shift(mask),id:id.replace(/^foreground:/,''),depth:mask.depth+dy*2,
      door:mask.door&&shift(mask.door),threshold:mask.threshold&&shift(mask.threshold),entry:mask.entry&&shift(mask.entry)});
  }
}
if(pendingFixed.size)throw Error('缺失固定地标 '+[...pendingFixed].join(','));
export function displacement(id:string){return shifts.get(id)}
export const surfaces=map.layers.filter(l=>l.type==='imagelayer').map(l=>{
  const image=path(l.image??'');
  const m=/^terrain\/split\/(nw|ne|sw|se)-(ground|road|water)\.png$/.exec(image);
  const t=base.tiles.find(t=>t.id==='terrain-'+m?.[1]);
  if(!m||!t||t.x!==(l.offsetx??0)||t.y!==(l.offsety??0))throw Error('地表错位 '+image);
  return {...t,kind:"terrain" as const,id:t.id+'-'+m[2],image};
});
if(new Set(surfaces.map(t=>t.id)).size!==12||surfaces.length!==12)throw Error('地表需要完整的12块分层贴图');
export const extraBounds=objects('附加碰撞').map(o=>{
  if(o.rotation||o.ellipse||o.polygon||o.polyline||o.gid||o.width<=0||o.height<=0)throw Error('附加碰撞请使用正向矩形 '+o.id);
  return {id:'wall-'+o.id,x:Math.round(o.x*2),y:Math.round((o.y+o.height)*2),w:Math.round(o.width*2),h:Math.round(o.height*2)};
});
export const farmObjects=['西坡农田','西坡资源'].flatMap(objects).map(o=>({...o,id:Number(property(o,'sourceId')??o.id)}));
if(new Set(farmObjects.map(o=>o.id)).size!==farmObjects.length)throw Error('西坡 sourceId 重复，复制地块后请分配新编号');
