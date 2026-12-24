import {cycleLength} from './residentBack';
import {direction,stature,facesLeft,verticalStride} from './residentStride';
import Phaser from 'phaser';
import roster from '../town/qimuResidentRoster.json';
import miya from '../data/characters/miya.json';
import {preloadCharacterArt} from './characterSprite';

const files=import.meta.glob<string>('../../assets/town-roster/*.png',{eager:true,import:'default',query:'?url'});
const key=(file:string)=>'resident-art:'+file;
export function preloadLook(scene:Phaser.Scene){
  preloadCharacterArt(scene,miya);
  for(const p of roster.characters)for(const clip of p.clips){
    const k=key(clip.file);
    if(!scene.textures.exists(k))scene.load.image(k,files['../../assets/town-roster/'+clip.file]);
  }
}

// The restaurant and street share the actual character sheet, including hair and accessories.
export function drawResident(scene:Phaser.Scene,ctx:CanvasRenderingContext2D,id:string,clipIndex:number,frame:number,seated=false){
  ctx.imageSmoothingEnabled=false;
  if(id==='miya'){
    const src=scene.textures.get('character-art:'+miya.atlas).getSourceImage() as HTMLImageElement;
    for(const layer of miya.layers){
      const f=layer.frame;
      if(seated&&layer.id==='trousers')continue;
      ctx.drawImage(src,f.x,f.y,f.width,f.height,24+layer.x,64+layer.y,layer.width,layer.height);
    }
    return;
  }
  const person=roster.characters.find(p=>p.id===id)!;
  const clip=person.clips[clipIndex%person.clips.length];
  const src=scene.textures.get(key(clip.file)).getSourceImage() as HTMLImageElement;
  const [left,top,right,bottom]=clip.standingBox;
  const scale=(stature[id]??60)/(bottom-top),width=scale*(person.frameWidth<80?1.24:1);
  ctx.save();
  if(facesLeft.has(id)){ctx.translate(48,0);ctx.scale(-1,1)}
  const cx=person.frameWidth===88?44:(left+right)/2;
  const h=seated?bottom-Math.round(22/scale):bottom;
  ctx.drawImage(src,(frame%clip.frames)*person.frameWidth,0,person.frameWidth,h,
    24-Math.round(cx*width),64-Math.round(bottom*scale),Math.round(person.frameWidth*width),Math.round(h*scale));
  ctx.restore();
}

const coats:Record<string,string>={leah:'#628039',thomas:'#896040',erin:'#df8767',miya:'#ca793c',mayor:'#6c4431',noah:'#38445e',sasuke:'#5a496b',naruto:'#cd6524',pain:'#40374a',ed:'#725333'};
export function drawMealGuest(scene:Phaser.Scene,texture:Phaser.Textures.CanvasTexture,id:string,bite:number,stride:number){
  const ctx=texture.getContext();
  ctx.clearRect(0,0,48,64);
  if(stride){
    drawResident(scene,ctx,id,0,0);
    walkFeet(ctx,stride);
  }else{
    const ink='#392127',coat=coats[id]??'#87533a';
    const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    box(14,40,23,9,ink);box(16,42,19,5,'#594151');
    box(15,47,18,2,'#392732');box(29,43,7,3,'#79615d');
    box(31,46,8,14,ink);box(33,47,4,10,'#654444');box(31,57,13,6,ink);box(33,58,9,3,'#a46236');
    ctx.save();
    // 只保留头部与衣领，手中的面包、钓竿等道具在入座时放下。
    ctx.beginPath();ctx.rect(9,0,27,29);ctx.clip();
    drawResident(scene,ctx,id,0,0,true);
    ctx.restore();
    box(16,26,14,18,ink);box(13,30,19,12,ink);
    box(17,27,12,15,coat);box(15,31,15,9,coat);
    box(23,27,5,2,'#ffdfae');box(26,29,2,11,'#c7a174');
    box(15,32,3,8,'#583b32');box(18,30,3,3,'#c89062');
    box(17,36,4,5,'#77523f');box(15,39,16,3,'#593b36');box(25,39,3,2,'#dbab5c');
    const hand=bite===2?23:bite===1||bite===5?28:35;
    box(20,hand,17,7,ink);box(21,hand+1,12,5,coat);box(32,hand+1,4,5,'#ffcea0');
    if(bite===3||bite===4){
      box(34,23,13,15,ink);box(35,24,11,12,'#ffe5aa');
      for(let y=26;y<35;y+=3)box(37,y,bite===3?6:4,1,'#995941');
    }else if(bite===1||bite===2){
      box(36,hand-5,2,6,ink);box(34,hand-6,6,3,'#fff1bf');
    }
  }
  texture.refresh();
}

function walkFeet(ctx:CanvasRenderingContext2D,phase:number){
  const step=Math.round(phase*7);
  ctx.clearRect(0,51,48,13);
  for(const side of [-1,1]){
    const x=21+side*3,foot=21+side*step,lift=side*step<0?2:0;
    for(let i=0;i<10-lift;i++){
      const u=x+Math.round((foot-x)*i/9);
      ctx.fillStyle='#412729';ctx.fillRect(u,51+i,6,1);
      ctx.fillStyle=side<0?'#704832':'#916039';ctx.fillRect(u+1,51+i,4,1);
    }
    ctx.fillStyle='#392025';ctx.fillRect(foot,59-lift,8,5);
    ctx.fillStyle='#945330';ctx.fillRect(foot+1,60-lift,6,2);
  }
}

export function createLook(scene:Phaser.Scene,id:string,index:number,x:number,y:number){
  const k='walker:'+id;
  const tex=(scene.textures.exists(k)?scene.textures.get(k):scene.textures.createCanvas(k,48,64)) as Phaser.Textures.CanvasTexture;
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const actor=scene.add.image(x,y,k).setOrigin(.5,1).setName('town-resident:'+id);
  const shadow=scene.add.ellipse(x,y,21,5,0x243223,.22);
  const clips=roster.characters.find(p=>p.id===id)?.clips;
  let elapsed=index*533,dist=0,last='',lastX=x,lastY=y;
  function update(u:number,v:number,dt:number,action:string){
    const moving=u!==lastX||v!==lastY;
    const heading=moving?direction(u-lastX,v-lastY):'idle';
    if(moving)actor.setFlipX(heading==='left');
    actor.setData('heading',heading);
    const stride=heading==='up'?cycleLength(id):32;
    dist=(dist+Math.hypot(u-lastX,v-lastY)/stride)%1;
    lastX=u;lastY=v;
    elapsed+=dt;
    const ci=clips&&!moving&&dt>0?Math.floor(elapsed/5100)%clips.length:0;
    const clip=clips?.[ci];
    const frame=moving||!clip||dt===0?0:Math.max(0,Math.floor((elapsed%5100-1800)*clip.fps/1000));
    const step=moving?Math.floor(dist*8):-1;
    const bob=moving?((heading==='left'||heading==='right')&&step%4===2?1:0):id==='miya'?Math.round(Math.sin(elapsed/500)):0;
    actor.setPosition(Math.round(u),Math.round(v)-bob).setDepth(v).setData('action',action);
    shadow.setPosition(Math.round(u),Math.round(v)-1).setDepth(v-.5);
    const view=scene.cameras.main.worldView;
    if(u<view.left-40||u>view.right+40||v<view.top-10||v>view.bottom+75)return;
    const pose=heading+'/'+ci+'/'+frame+'/'+step;
    if(last===pose)return;
    last=pose;
    const ctx=tex.getContext();
    ctx.clearRect(0,0,48,64);
    if(heading==='up'||heading==='down')verticalStride(ctx,id,heading==='up',step);
    else{
      drawResident(scene,ctx,id,ci,frame);
      if(moving)walkFeet(ctx,Math.sin(step*Math.PI/4));
    }
    tex.refresh();
  }
  update(x,y,0,'休息');
  return {update};
}
