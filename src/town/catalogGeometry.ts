import data from './catalogGeometry.json' with {type:'json'};
import district from './catalogDistrict.json' with {type:'json'};
import { restaurantReach, townPlace } from './tiledPlaces';

type Point=readonly number[];
type Shape=readonly Point[];
export const SCALE=4;
export const W=data.width*SCALE, H=data.height*SCALE;
export const FOOT={width:16,height:10,offset:5};
const ox=district.origin[0]*SCALE,oy=district.origin[1]*SCALE;
function localPosition({x,y}:{x:number,y:number}){return {x:x-ox,y:y-oy};}
export const DOOR=localPosition(townPlace('entrance','restaurant').position);
export const SPAWN=localPosition(townPlace('spawn','player').position);
export const P4=data.page4;
export const SOURCE=data.source;
const allows=data.walk as Point[][];
const solids=data.solids as {id:string;outline:Point[]}[];
const reach=restaurantReach();

/** 面积在地面投影坐标中计算，画里房檐和泉水顶不是脚碰撞。 */
export function polygonContains(x:number,y:number,poly:Shape):boolean {
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[j], [bx,by]=poly[i];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

export function catalogObstacleAt(x:number,y:number,kind:(id:string)=>boolean=()=>true):boolean {
  return solids.some(p=>kind(p.id)&&polygonContains(x,y,p.outline));
}
export function ground(x:number,y:number,kind:(id:string)=>boolean=()=>true):boolean {
  return x>1&&y>2&&x<data.width-1&&y<data.height-1&&allows.some(p=>polygonContains(x,y,p))&&!catalogObstacleAt(x,y,kind);
}

export function canStand(x:number,y:number):boolean {
  for(const dx of [-FOOT.width/2+.4,0,FOOT.width/2-.4]){
    for(const dy of [-FOOT.height+.4,-FOOT.height/2,-.2]) {
      if(!ground((x+dx)/SCALE,(y+dy)/SCALE))return false;
    }
  }
  return true;
}

export function inEntryReach(x:number,y:number):boolean {
  return x>=reach.left-ox&&x<=reach.right-ox&&y>=reach.top-oy&&y<=reach.bottom-oy;
}

export function canEnter(x:number,y:number):boolean {
  return canStand(x,y)&&inEntryReach(x,y);
}

export function sweep(x:number,y:number,dx:number,dy:number) {
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/1.5));
  const a=dx/count,b=dy/count;
  for(let i=0;i<count;i++){
    if(canStand(x+a,y+b)){x+=a;y+=b;continue;}
    if(a&&canStand(x+a,y))x+=a;
    if(b&&canStand(x,y+b))y+=b;
  }
  return {x,y};
}

