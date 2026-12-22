import {objects} from './tiledWorld';
const lines=objects('桥面通行线');
const decks=['north','south'].map(name=>{
  const matches=lines.filter(l=>l.name===name);
  const [line]=matches;
  if(matches.length!==1||line.rotation||!line.polyline||line.polyline.length<2)throw Error('需要一条未旋转的桥面折线 '+name);
  const points=line.polyline.map(p=>[(line.x+p.x)*2,(line.y+p.y)*2]);
  if(points.some(([x],i)=>i>0&&x<=points[i-1][0]))throw Error('桥面控制点须从左到右排列 '+name);
  return points;
});
export function deckY(x:number,y:number){
  const points=y<2200?decks[0]:decks[1];
  if(x<points[0][0])return;
  for(let i=1;i<points.length;i++){
    const [end,b]=points[i];
    if(x>end)continue;
    const [start,a]=points[i-1];
    const mid=a+(b-a)*(x-start)/(end-start);
    if(Math.abs(y-mid)<=48)return mid;
    return;
  }
}

// 后栏至前栏的可见桥板窄于俯视坐标。按上下偏移映射到板面，桥头逐渐回到道路高度。
export function deckLift(x:number,y:number){
  const mid=deckY(x,y);
  if(mid===undefined)return 0;
  const north=y<2200;
  const ramp=north ? Math.min((x-3770)/68,(4200-x)/68,1) : Math.min((x-3740)/56,(4120-x)/56,1);
  if(ramp<=0)return 0;
  const correction=north ? Math.min(42,10+Math.abs(x-3980)*.22) : -14;
  return Math.round(ramp*(correction+(y-mid)*.54));
}
