import type Phaser from 'phaser';
import type { Facing } from './actorMotion';
import type { Fish } from '../core/fishing';
import { FISHING_SPOTS } from '../town/tiledPlaces';

export type Cast={x:number;y:number;water:number;waterY:number;bank:Fish['bank']};
type Water=(x:number,y:number)=>boolean;
const cell=4;

// 合并已加载的透明水域图层，扣除桥、实景图块和新栈桥。每次进入小镇仅采样一次。
export function castMask(scene:Phaser.Scene):Water{
  const canvas=document.createElement('canvas');
  const {width,height}=scene.physics.world.bounds;
  canvas.width=Math.ceil(width/cell);
  canvas.height=Math.ceil(height/cell);
  const ctx=canvas.getContext('2d')!;
  const objects=scene.children.list.filter((obj):obj is Phaser.GameObjects.Image=>obj.type==='Image');
  function draw(obj:Phaser.GameObjects.Image){
    const source=obj.texture.getSourceImage() as HTMLImageElement|HTMLCanvasElement;
    ctx.drawImage(source,obj.x/cell,obj.y/cell,obj.displayWidth/cell,obj.displayHeight/cell);
  }
  for(const obj of objects)if(/^terrain:terrain-..-water$/.test(obj.name))draw(obj);
  ctx.globalCompositeOperation='destination-out';
  for(const obj of objects){
    if(obj.name.startsWith('terrain:')||obj.name.startsWith('shadow:'))continue;
    if(obj.texture.key.startsWith('native-town:')||obj.texture.key==='west-sand-bay'||
      obj.name==='south-cargo-pier'||obj.name.startsWith('east-freight-'))draw(obj);
  }
  const w=canvas.width;
  const pixels=ctx.getImageData(0,0,w,canvas.height).data;
  const mask=new Uint8Array(w*canvas.height);
  for(let i=0;i<mask.length;i++)mask[i]=pixels[i*4+3];
  return (x,y)=>x>=8&&x<width-8&&y>=8&&y<height-8&&mask[Math.floor(y/cell)*w+Math.floor(x/cell)]>192;
}
const face={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const rays=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
function bankAt(x:number,y:number):Fish['bank']{
  if(y>=3060||x>=4350&&y>=2290)return 2;
  return y<1900?1:0;
}

export function castFrom(x:number,y:number,facing:Facing,wet:Water):Cast|undefined{
  // 老存档仍能在原有标记处下竿。其他地点沿朝向择近，要求浮漂四周也都是水。
  const original=FISHING_SPOTS.find(s=>Math.hypot(x-s.x,y-s.y)<=38);
  if(original&&wet(original.water,original.y)){
    return {x,y,water:original.water,waterY:original.y,bank:original.bank===0?0:1};
  }
  const [fx,fy]=face[facing];
  let best:Cast|undefined,score=Infinity;
  for(const [dx,dy] of rays){
    const bias=32*(1-dx*fx-dy*fy);
    for(let distance=64;distance<=160;distance+=8){
      const penalty=bias+Math.abs(distance-104);
      if(penalty>=score)continue;
      const u=Math.round(x+dx*distance),v=Math.round(y+dy*distance);
      if(!wet(u,v)||!wet(u-12,v)||!wet(u+12,v)||!wet(u,v-12)||!wet(u,v+12))continue;
      best={x,y,water:u,waterY:v,bank:bankAt(u,v)};
      score=penalty;
    }
  }
  return best;
}
