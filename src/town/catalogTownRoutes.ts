import {forestBlocked} from './forestEdge';
import {fenceBlocked} from './fenceLines';
import {deckY} from './bridgeDeck';
import district from './catalogDistrict.json' with {type:'json'};
import catalog from './catalogGeometry.json' with {type:'json'};
import {polygonContains} from './catalogGeometry';
import {terrainCollision, type ObstacleSet} from './terrainCollision';
import {plan,roads,footprints,lanes,grass,solids,treads,shoreSurface,gardenSurface} from './tiledGround';

export const CATALOG_DISTRICT = district;
export const PLAN=plan;
export const TOWN_FOOT={width:12,height:8};
const terrain=terrainCollision(PLAN);
const catalogObstacleAt=(x:number,y:number)=>solids.some(p=>polygonContains(x,y,p.points));
const existingCatalogGround=(x:number,y:number)=>{
 const u=x-ORIGIN.x,v=y-ORIGIN.y;
 if(catalogObstacleAt(u,v))return false;
 return (u>1&&v>2&&u<catalog.width-1&&v<catalog.height-1&&lanes.some(p=>polygonContains(u,v,p.points)))||(
  grass.some(p=>polygonContains(u,v,p.points))&&terrain.surfaceAtArt(x,y)==='meadow'
 );
};
export const MAP_SCALE=PLAN.scale;
export const ORIGIN={x:district.origin[0],y:district.origin[1]};
const polys = roads.map(item=>({
  ...item,left:Math.min(...item.outline.map(p=>p[0])),right:Math.max(...item.outline.map(p=>p[0])),
  top:Math.min(...item.outline.map(p=>p[1])),bottom:Math.max(...item.outline.map(p=>p[1])),
}));
export const DISTRICT_BOUNDS={left:ORIGIN.x,top:ORIGIN.y,right:ORIGIN.x+420,bottom:ORIGIN.y+217};
export const EMBEDDED_IDS=new Set<string>(district.embedded);

export function patchContains(x:number,y:number):boolean {
  return x>=DISTRICT_BOUNDS.left&&x<=DISTRICT_BOUNDS.right&&y>=DISTRICT_BOUNDS.top&&y<=DISTRICT_BOUNDS.bottom
    &&footprints.some(p=>polygonContains(x-ORIGIN.x,y-ORIGIN.y,p.points));
}
function exitRoad(x:number,y:number) {
  for(const p of polys) if(x>=p.left&&x<=p.right&&y>=p.top&&y<=p.bottom&&polygonContains(x,y,p.outline))return true;
  return false;
}
export function surface(x:number,y:number):string|null {
  const shore=shoreSurface(x,y);
  if(shore!==undefined)return shore;
  if(treads.some(p=>p.contains(x,y)))return 'port-03-visible-wooden-treads';
  const garden=gardenSurface(x,y);
  if(garden!==undefined)return garden;
  if(exitRoad(x,y)&&(!patchContains(x,y)||!catalogObstacleAt(x-ORIGIN.x,y-ORIGIN.y)))return terrain.surfaceAtArt(x,y)||null;
  if(patchContains(x,y))return existingCatalogGround(x,y)?'catalog-quarter':null;
  return terrain.surfaceAtArt(x,y);
}
export function canStand(x:number,y:number):boolean {
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(forestBlocked(x,y)||fenceBlocked(x,y))return false;
  const deck=deckY(x,y);
  if(deck!==undefined){
    if(Math.abs(y-deck)<=28)return true;
    if(y<2200 ? x>=3800&&x<=4160 : x>=3770&&x<=4080)return false;
  }
  const s=MAP_SCALE, left=(x-TOWN_FOOT.width/2+.4)/s, right=(x+TOWN_FOOT.width/2-.4)/s;
  for(let k=0;k<3;k++) {
    const yy=(y-TOWN_FOOT.height+.4+k*(TOWN_FOOT.height-.6)/2)/s;
    if(!surface(left,yy)||!surface(x/s,yy)||!surface(right,yy))return false;
  }
  return true;
}
export function resolve(x:number,y:number,dx:number,dy:number,obstacles?:ObstacleSet) {
  if(![x,y,dx,dy].every(Number.isFinite))throw Error('移动坐标错误');
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/1.5)),a=dx/n,b=dy/n;
  const good=(u:number,v:number)=>(!obstacles||obstacles.canMoveWorld(x,y,u,v))&&canStand(u,v);
  for(let i=0;i<n;i++){
    if(a){
      const mid=deckY(x,y),next=deckY(x+a,y);
      if(mid!==undefined&&next!==undefined&&Math.abs(y-mid)<=30){
        const yy=next+Math.max(-28,Math.min(28,y-mid+b));
        if(good(x+a,yy)){x+=a;y=yy;continue;}
      }
    }
    if(good(x+a,y+b)){x+=a;y+=b;continue;}
    if(a&&b){
      if(good(x+a,y)){x+=a;continue;}
      if(good(x,y+b)){y+=b;continue;}
    }
    // 单轴擦角时，只在侧方和前方都能通过的方向上挪动一个子步。
    // 斜向输入保持玩家选择的方向，正对一整面墙时停下。
    const horizontal=Math.abs(a)>Math.abs(b);
    if(Math.min(Math.abs(a),Math.abs(b))>.05)break;
    const step=horizontal?a:b;
    const forward=Math.sign(step)*4;
    let shifted=false;
    // 居民在对话距离内会停步，垂直迎面经过需让出双方脚宽之和的一半。
    const clearance=horizontal?10:16;
    for(let d=2;d<=clearance&&!shifted;d+=2)for(const side of [-1,1]){
      const u=x+(horizontal?0:d*side),v=y+(horizontal?d*side:0);
      const tx=u+(horizontal?forward:0),ty=v+(horizontal?0:forward);
      if(!good(u,v)||!canStand(tx,ty)||(obstacles&&!obstacles.canMoveWorld(u,v,tx,ty)))continue;
      const shift=Math.abs(step)*side;
      const nx=x+(horizontal?0:shift),ny=y+(horizontal?shift:0);
      if(!good(nx,ny))continue;
      x=nx;y=ny;shifted=true;break;
    }
    if(!shifted)break;
  }
  return {x,y};
}

