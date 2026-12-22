/** 1:1 房屋实体及树木根基。仅负责世界脚底碰撞，不绘景、不加载浏览器图片。 */
export type Point = Readonly<{ x: number; y: number }>;
export type WorldRect = Readonly<{ x: number; y: number; w: number; h: number }>;
export type TreeMode = 'trunk' | 'crown';
export type EntityKind = 'house' | 'tree' | 'stone' | 'prop';
export interface CollisionDoor extends Point {
  /** 门外可站脚点，绝不是屋内可见门槛。width 为可交互横宽（世界像素）。 */
  readonly width: number;
}
export interface CollisionEntity {
  readonly id: string;
  readonly assetId: string;
  readonly kind: EntityKind;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly scale: number;
  readonly depth: number;
  /** 基于最终渲染纹理的不透明物件，4 个数为一个无重叠的原生像素矩形。 */
  readonly full: readonly number[];
  /** 树干/根落地点。同样是原生像素矩形，不含冠、投影和草。 */
  readonly trunk?: readonly number[];
  readonly door?: CollisionDoor;
  readonly threshold?: Point;
  readonly entry?: Point;
  readonly source?: string;
  readonly maskSha256?: string;
  readonly trunkSha256?: string;
}
export interface CollisionManifest {
  readonly version: 1;
  readonly coordinateSpace: 'world-top-left';
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly entities: readonly CollisionEntity[];
}
export interface CollisionOptions {
  readonly treeMode?: TreeMode;
  readonly houseBases?: boolean;
  readonly playerFoot?: Readonly<{ width: number; height: number }>;
}
export const PLAYER_FOOT = Object.freeze({width:16,height:10});
export const DEFAULT_TREE_MODE: TreeMode = 'trunk';
const BUCKET = 88;
const rect = (x:number,y:number,w:number,h:number):WorldRect=>({x,y,w,h});
function assert(condition:unknown,message:string): asserts condition {
  if(!condition) throw Error(message);
}
function anyOfEvery(values:readonly number[],predicate:(x:number)=>boolean) {
  return values.every(predicate);
}
function partRects(row:CollisionEntity, src:readonly number[]):WorldRect[] {
  assert(src.length>0 && src.length%4===0, '空或格式错误的对象遮罩：'+row.id);
  const out:WorldRect[]=[];
  for(let k=0;k<src.length;k+=4){
    const u=src[k],v=src[k+1],w=src[k+2],h=src[k+3];
    assert(anyOfEvery([u,v,w,h],Number.isSafeInteger)&&u>=0&&v>=0&&w>0&&h>0&&u+w<=row.w&&v+h<=row.h,
      '遮罩超出原生纹理：'+row.id);
    out.push(rect(row.x+u*row.scale,row.y+v*row.scale,w*row.scale,h*row.scale));
  }
  return out;
}
function bounds(parts:readonly WorldRect[]):WorldRect {
  let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
  for(const p of parts){x=Math.min(x,p.x);y=Math.min(y,p.y);r=Math.max(r,p.x+p.w);b=Math.max(b,p.y+p.h);}
  return rect(x,y,r-x,b-y);
}
function inRect(x:number,y:number,box:WorldRect):boolean {
  return x>=box.x&&y>=box.y&&x<box.x+box.w&&y<box.y+box.h;
}
/** 连续脚底扫掠与开放矩形的交叉；刚好停在边界或沿墙滑不会被误判卡住。 */
function sweep(box:WorldRect, x:number,y:number, u:number,v:number, half:number,height:number):boolean {
  const l=box.x-half,r=box.x+box.w+half,t=box.y,b=box.y+box.h+height;
  if((x<=l&&u<=l)||(x>=r&&u>=r)||(y<=t&&v<=t)||(y>=b&&v>=b))return false;
  const dx=u-x,dy=v-y;
  let lo=0,hi=1;
  if(dx!==0){const a=(l-x)/dx,z=(r-x)/dx;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));}
  if(dy!==0){const a=(t-y)/dy,z=(b-y)/dy;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));}
  return lo<hi;
}
export interface CollisionEntry {
  readonly entity: CollisionEntity;
  readonly bounds: WorldRect;
  readonly rects: readonly WorldRect[];
}
export function createPreciseCollision(manifest:CollisionManifest, options:CollisionOptions={}) {
  assert(manifest.version===1&&manifest.coordinateSpace==='world-top-left','不是第1版世界像素遮罩');
  assert(anyOfEvery([manifest.worldWidth,manifest.worldHeight],Number.isSafeInteger)&&manifest.worldWidth>0&&manifest.worldHeight>0,'无效的地图边界');
  const treeMode=options.treeMode??DEFAULT_TREE_MODE;
  assert(treeMode==='trunk'||treeMode==='crown','树碰撞必须以地面根系或全树轮廓明确设定');
  const foot=options.playerFoot??PLAYER_FOOT;
  assert(anyOfEvery([foot.width,foot.height],Number.isFinite)&&foot.width>0&&foot.height>0,'无效的角色脚框');
  const half=foot.width/2,height=foot.height;
  const moving=new Map<string,CollisionEntry>();
  const entries:CollisionEntry[]=[];
  const byId=new Map<string,CollisionEntry>();
  const chunks=new Map<number,CollisionEntry[]>();
  const doors:CollisionEntity[]=[];
  const stride=Math.ceil(manifest.worldWidth/BUCKET)+2;
  const bucket=(x:number,y:number)=>y*stride+x;
  const chunkMaxX=Math.floor(manifest.worldWidth/BUCKET);
  const chunkMaxY=Math.floor(manifest.worldHeight/BUCKET);
  for(const row of manifest.entities) {
    assert(!byId.has(row.id)&&row.id.length>0,'重复实体：'+row.id);
    assert(anyOfEvery([row.x,row.y,row.w,row.h,row.depth],Number.isSafeInteger)&&Number.isFinite(row.scale)&&
      row.w>0&&row.h>0&&row.scale>0&&row.x>=0&&row.y>=0&&
      row.x+row.w*row.scale<=manifest.worldWidth&&row.y+row.h*row.scale<=manifest.worldHeight,'实体与世界尺寸不符：'+row.id);
    assert(row.kind==='house'||row.kind==='tree'||row.kind==='stone'||row.kind==='prop','无效实体类型：'+row.id);
    if(row.kind==='tree') assert(row.trunk,'独立树缺树干地面遮罩：'+row.id);
    if(row.door){
      assert(row.kind==='house'&&row.door.width>0&&anyOfEvery([row.door.x,row.door.y,row.door.width],Number.isFinite),'门标注错误：'+row.id);
      doors.push(row);
    }
    let parts=partRects(row,row.kind==='tree'&&treeMode==='trunk'?row.trunk!:row.full);
    if (options.houseBases && row.kind==='house') {
      // 保留墙脚的像素轮廓，允许从屋脊后方经过。
      const back = row.depth - Math.round(row.h * row.scale * .48);
      parts = parts.filter(r=>r.y+r.h>back).map(r=>{
        const top=Math.max(back,r.y);
        return rect(r.x,top,r.w,r.y+r.h-top);
      });
    }
    const entry:CollisionEntry=Object.freeze({entity:row,bounds:bounds(parts),rects:Object.freeze(parts)});
    byId.set(row.id,entry);entries.push(entry);
    // 流动居民不能写入固定空间桶，否则出发后原地仍会挡路。
    if(row.id.startsWith('feet-')){
      moving.set(row.id,entry);
      continue;
    }
    const br=entry.bounds;
    const x0=Math.floor(br.x/BUCKET),y0=Math.floor(br.y/BUCKET);
    const x1=Math.floor((br.x+br.w)/BUCKET),y1=Math.floor((br.y+br.h)/BUCKET);
    for(let q=y0;q<=y1;q++)for(let p=x0;p<=x1;p++){
      const key=bucket(p,q);
      const list=chunks.get(key);
      if(list)list.push(entry);else chunks.set(key,[entry]);
    }
  }
  function moveFeet(id:string,x:number,y:number){
    const entry=moving.get('feet-'+id);
    if(!entry||!Number.isFinite(x)||!Number.isFinite(y))throw Error('无效居民脚点 '+id);
    const pos={x:x-entry.bounds.w/2,y:y-entry.bounds.h};
    Object.assign(entry.bounds,pos);
    Object.assign(entry.rects[0],pos);
    Object.assign(entry.entity,pos,{depth:y});
  }
  function hit(x:number,y:number,u:number=x,v:number=y,ignoreId?:string):CollisionEntry | undefined {
    if(!anyOfEvery([x,y,u,v],Number.isFinite))return undefined;
    for(const entry of moving.values()){
      if(entry.entity.id!==ignoreId&&sweep(entry.bounds,x,y,u,v,half,height))return entry;
    }
    const x0=Math.max(0,Math.floor((Math.min(x,u)-half)/BUCKET));
    const y0=Math.max(0,Math.floor((Math.min(y,v)-height)/BUCKET));
    const x1=Math.min(chunkMaxX,Math.floor((Math.max(x,u)+half)/BUCKET));
    const y1=Math.min(chunkMaxY,Math.floor(Math.max(y,v)/BUCKET));
    let visited:Set<CollisionEntry>|undefined;
    if(x0!==x1||y0!==y1)visited=new Set();
    for(let q=y0;q<=y1;q++)for(let p=x0;p<=x1;p++){
      const items=chunks.get(bucket(p,q));
      if(!items)continue;
      for(const item of items){
        if(item.entity.id===ignoreId||visited?.has(item))continue;
        visited?.add(item);
        if(sweep(item.bounds,x,y,u,v,half,height)&&item.rects.some(r=>sweep(r,x,y,u,v,half,height)))return item;
      }
    }
    return undefined;
  }
  function canMoveWorld(x:number,y:number,u:number,v:number):boolean {
    return anyOfEvery([x,y,u,v],Number.isFinite)&&!hit(x,y,u,v);
  }
  function canStandWorld(x:number,y:number):boolean {
    return canMoveWorld(x,y,x,y);
  }
  /** 实体逐像素命中，不计算角色脚框膨胀；用于对照遮罩和实际纹理。 */
  function entityAtWorld(x:number,y:number):CollisionEntity|undefined {
    if(!anyOfEvery([x,y],Number.isFinite)||x<0||y<0||x>=manifest.worldWidth||y>=manifest.worldHeight)return undefined;
    for(const entry of moving.values())if(inRect(x,y,entry.bounds))return entry.entity;
    return chunks.get(bucket(Math.floor(x/BUCKET),Math.floor(y/BUCKET)))?.find(
      p=>inRect(x,y,p.bounds)&&p.rects.some(r=>inRect(x,y,r))
    )?.entity;
  }
  function doorAt(x:number,y:number):CollisionEntity|undefined {
    if(!canStandWorld(x,y))return undefined;
    let best:CollisionEntity|undefined,distance=Infinity;
    for(const row of doors){
      const door=row.door!;
      const dx=x-door.x,dy=y-door.y,d=Math.hypot(dx,dy);
      if(Math.abs(dx)<=door.width/2&&dy>=-4&&dy<=26&&d<distance&&canMoveWorld(x,y,door.x,door.y)){
        best=row;distance=d;
      }
    }
    return best;
  }
  for(const row of doors) {
    const d=row.door!;
    assert(canStandWorld(d.x,d.y), '门外站位埋入实体：'+row.id);
    if(row.entry)assert(canStandWorld(row.entry.x,row.entry.y),'入场点埋入实体：'+row.id);
  }
  return Object.freeze({
    moveFeet,treeMode, entries:Object.freeze(entries), get:(id:string)=>byId.get(id),
    canStandWorld,canMoveWorld,hit,entityAtWorld,doorAt,
  });
}
export type PreciseCollision = ReturnType<typeof createPreciseCollision>;

