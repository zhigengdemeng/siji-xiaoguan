import data from './catalogGeometry.json' with {type:'json'};

type Point=readonly number[];
type Shape=readonly Point[];
export const SCALE=4;
export const W=data.width*SCALE, H=data.height*SCALE;
export const FOOT={width:16,height:10,offset:5};
export const DOOR={x:data.entrance.door[0]*SCALE,y:data.entrance.door[1]*SCALE};
export const SPAWN={x:data.entrance.spawn[0]*SCALE,y:data.entrance.spawn[1]*SCALE};
export const P4=data.page4;
export const SOURCE=data.source;
const allows=data.walk as Point[][];
const solids=data.solids as {id:string;outline:Point[]}[];
const reach=data.entrance.reach;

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
  return x>=reach[0]*SCALE&&x<=reach[2]*SCALE&&y>=reach[1]*SCALE&&y<=reach[3]*SCALE;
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

