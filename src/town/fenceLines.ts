import layout from './nativeTownArtData.json' with {type:'json'};
type Point = readonly [x: number,y: number];
export const anchors:Record<string, readonly Point[]>={
  "catalog-west-street-fence":[[0,111],[15,111],[16,75],[38,63],[63,54],[83,36],[111,26],[153,29],[193,29],[230,29]],
  "catalog-west-street-fence-end":[[0,28],[38,28],[66,39],[86,56],[95,71],[109,71]]
};
export function footAt(point:readonly Point[],x:number):number{
  for(let i=1;i<point.length;i++){
    const [x0,y0]=point[i-1],[x1,y1]=point[i];
    if(x<=x1)return Math.round(y0+(x-x0)*(y1-y0)/(x1-x0));
  }
  return point[point.length-1][1];
}

// 与渲染使用同一条落地线，按柱脚间的线段检测，折角处不留空隙。
const runs=layout.layers.flatMap(part=>{
  const line=anchors[part.id];
  if(!line)return [];
  return line.slice(1).map(([u,v],i)=>{
    const x=(part.x+line[i][0])*2,y=(part.y+line[i][1])*2;
    const dx=(part.x+u)*2-x,dy=(part.y+v)*2-y;
    return {x,y,dx,dy,length2:dx*dx+dy*dy};
  });
});
export function fenceBlocked(x:number,y:number){
  if(x>2070||x<870||y<1750||y>1980)return false;
  for(const r of runs){
    const u=x-r.x,v=y-4-r.y;
    const t=Math.min(1,Math.max(0,(u*r.dx+v*r.dy)/r.length2));
    if((u-t*r.dx)**2+(v-t*r.dy)**2<100)return true;
  }
  return false;
}
