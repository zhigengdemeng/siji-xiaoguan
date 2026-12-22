import {forests} from './tiledGround';

// 底图像素按行缓存。每个轮廓独立配对，重叠区域仍然阻挡。
const rows:number[][]=[];
for(const forest of forests){
  const edge=forest.points.map(([x,y])=>[x*2,y*2]);
  const ys=edge.map(p=>p[1]);
  const bottom=Math.min(1984,Math.ceil(Math.max(...ys)));
  for(let y=Math.max(0,Math.ceil(Math.min(...ys)));y<bottom;y++){
    const crossings:number[]=[];
    for(let i=0;i<edge.length;i++){
      const [x0,y0]=edge[i], [x1,y1]=edge[(i+1)%edge.length];
      if((y0>y)!==(y1>y))crossings.push(x0+(x1-x0)*(y-y0)/(y1-y0));
    }
    (rows[y]??=[]).push(...crossings.sort((a,b)=>a-b));
  }
}

/** 世界坐标为脚底中心，检查左右鞋底与脚跟，保留林外窄路。 */
export function forestBlocked(x:number,y:number):boolean {
  const u=x/2, v=Math.floor(y/2);
  for(let line=v-4;line<=v;line++){
    const spans=rows[line];
    if(!spans)continue;
    for(let i=0;i<spans.length;i+=2){
      if(u+3>spans[i]&&u-3<spans[i+1])return true;
    }
  }
  return false;
}

// 林缘两棵树的冠层和树根相叠，保留银杏，同时移除重叠冷杉的阴影和碰撞。
export const hiddenForestTree='tree-1174-451';
