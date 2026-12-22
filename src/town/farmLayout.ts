import {farmObjects as objects} from './tiledWorld';
import terrain from './nativeTownArtData.json';

const scale=terrain.pixelWorld;
const tileSize=18;
export const STEP=tileSize*scale;
function point(type:string){
  const matches=objects.filter(o=>o.type===type);
  if(matches.length!==1)throw Error('西坡资源点数量错误 '+type);
  const [o]=matches;
  return {id:type,x:o.x*scale,y:o.y*scale};
}
export const tree=point('tree'), bush=point('gather'), well=point('well'), bench=point('bench');
export const plots=objects.filter(o=>o.type==='plot').flatMap(o=>{
  const cols=o.width/tileSize, rows=o.height/tileSize;
  if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>=100||o.rotation)
    throw Error('农田必须为整格矩形 '+o.name);
  // Tiled 对象 ID 隔离不同田垄，移动整块田不会丢失种植状态。
  return Array.from({length:cols*rows},(_,i)=>{
    const col=i%cols,row=Math.floor(i/cols);
    return {bed:o.id,row,col,starter:o.id===4&&col<2&&row<2?(row===0?"carrot":"potato"):null,id:(o.id*100+col)+','+row,x:o.x*scale+(col+.5)*STEP,y:o.y*scale+(row+.5)*STEP};
  });
});
export const farmBases=[
  {...bench,w:64,h:18},{...tree,w:22,h:10},{...bush,w:32,h:12},{...well,w:44,h:17}
];
const cells=new Map<string,typeof plots>();
for(const p of plots){
  const key=Math.floor(p.x/STEP)+','+Math.floor(p.y/STEP);
  const bucket=cells.get(key)??[];
  bucket.push(p);
  cells.set(key,bucket);
}
const left=Math.min(...plots.map(p=>p.x))-STEP/2,right=Math.max(...plots.map(p=>p.x))+STEP/2;
const top=Math.min(...plots.map(p=>p.y))-STEP/2,bottom=Math.max(...plots.map(p=>p.y))+STEP/2;
export function nearby(x:number,y:number){
  for(const p of farmBases)if((x-p.x)**2+(y-p.y+p.h/2)**2<=39**2)return p;
  if(x<left||x>=right||y<top||y>=bottom)return;
  for(let i=Math.floor((x-STEP/2)/STEP);i<=Math.floor((x+STEP/2)/STEP);i++){
    for(let j=Math.floor((y-STEP/2)/STEP);j<=Math.floor((y+STEP/2)/STEP);j++){
      const cell=cells.get(i+','+j)?.find(p=>x>=p.x-STEP/2&&x<p.x+STEP/2&&y>=p.y-STEP/2&&y<p.y+STEP/2);
      if(cell)return cell;
    }
  }
}
