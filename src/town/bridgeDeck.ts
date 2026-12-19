// 横坐标与桥面中心线均用世界像素。两端延伸到岸上的土路，保证衔接。
const decks=[
  [[3700,2006],[3788,2006],[3830,1996],[3890,1964],[3940,1934],[3990,1928],[4040,1936],[4100,1964],[4178,2000],[4232,2000]],
  [[3690,2800],[3760,2800],[3810,2788],[3860,2766],[3920,2758],[3980,2766],[4040,2786],[4100,2798],[4160,2798]]
];
export function deckY(x:number,y:number){
  if(x<3690||x>4232||y<1870||y>2850)return;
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
