import map from './townMap.json' with {type:'json'};
import layout from './townLayout.json' with {type:'json'};
import district from './catalogDistrict.json' with {type:'json'};
import type {Plan, Point} from './terrainCollision';
import {polygonContains} from './catalogGeometry';

type GroundObject = {
  name:string; x:number; y:number; rotation?:number;
  polygon?:{x:number;y:number}[];
  width:number; height:number;
  properties?:{name:string;value:string|number|boolean}[];
};
type Layer = {name:string;offsetx?:number;offsety?:number;objects:GroundObject[]};
const layers=map.layers as unknown as Layer[];

// Tiled 中多边形顶点相对对象原点，图层隐藏仅用于方便编辑底图。
function shapes(name:string, local=false, allowBoxes=false) {
  const layer=layers.find(l=>l.name===name);
  if(!layer?.objects)throw Error('缺少地形层 '+name);
  const [u,v]=local?district.origin:[0,0], s=layout.scale/2;
  return layer.objects.map(o=>{
    if(o.polygon?o.polygon.length<3:!allowBoxes)throw Error(name+' 需要多边形 '+o.name);
    const a=(o.rotation??0)*Math.PI/180,c=Math.cos(a),d=Math.sin(a);
    const x=o.x+(layer.offsetx??0),y=o.y+(layer.offsety??0);
    const corners=[{x:0,y:0},{x:o.width,y:0},{x:o.width,y:o.height},{x:0,y:o.height}];
    const points=(o.polygon??corners).map((p):Point=>[(x+c*p.x-d*p.y)/s-u,(y+d*p.x+c*p.y)/s-v]);
    const property=(key:string)=>o.properties?.find(p=>p.name===key)?.value;
    const openRight=property('openRight')===true;
    // 矩形沿用闭区间，西端木板的右边界归相邻可走区域。
    const contains=(px:number,py:number)=>{
      if(o.polygon)return polygonContains(px,py,points);
      const dx=px*s-x,dy=py*s-y,rx=c*dx+d*dy,ry=c*dy-d*dx;
      return rx>=0&&ry>=0&&ry<=o.height&&(openRight?rx<o.width:rx<=o.width);
    };
    return {id:o.name,points,property,contains};
  });
}

export const plan:Plan={
  ...(layout as unknown as Plan),
  land:shapes('陆地与水岸').map(({id,points,property})=>({id,points,level:Number(property('level')??0)})),
  stairs:shapes('楼梯与桥面').map(({id,points,property})=>({
    id,points,kind:property('kind')==='bridge'?'bridge':'stair',from:String(property('from')),to:String(property('to')),
  })),
  blocked:shapes('地形阻挡'),
};
export const roads=shapes('出镇道路').map(({id,points})=>({id,outline:points}));
export const footprints=shapes('街区边界',true);
export const lanes=shapes('街区通路',true);
export const grass=shapes('街区草地',true);
export const solids=shapes('街区固定阻挡',true);
export const treads=shapes('码头木阶');
export const forests=shapes('东部林缘');

function overrides(name:string) {
  const regions=shapes(name,false,true).map(r=>({
    points:r.points,contains:r.contains,priority:Number(r.property('priority')??0),surface:String(r.property('surface')??'')||null,
  })).sort((a,b)=>b.priority-a.priority);
  // 每次试步要采样九个脚底点，只检测当前区块内的岸线与码头。
  const bins=new Map<number,typeof regions>();
  const cell=(n:number)=>Math.floor(n/64);
  for(const r of regions){
    const xs=r.points.map(p=>cell(p[0])),ys=r.points.map(p=>cell(p[1]));
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++)for(let x=Math.min(...xs);x<=Math.max(...xs);x++){
      const key=y*1024+x;
      const bin=bins.get(key)??[];
      bin.push(r);bins.set(key,bin);
    }
  }
  return (x:number,y:number)=>{
    const bin=bins.get(cell(y)*1024+cell(x));
    if(bin)for(const r of bin)if(r.contains(x,y))return r.surface;
  };
}
export const shoreSurface=overrides('岸边与码头');
export const gardenSurface=overrides('南岸花坛与草地');
