import type Phaser from 'phaser';
import {RODS} from '../core/fishing';
import {getState} from '../core/state';
import type {PlayerMotion} from './playerMotion';
import {sideWrist} from './sideStride';

export type HandTool='axe'|'hoe'|'upgraded'|'rod'|'planter'|'sickle';
let casting:(()=>boolean)|undefined;
export const isCasting=()=>casting?.()??false;

// 与角色共用 64px 原画坐标，手腕跟随实际动画帧和桥面抬升。
export function handPoint(image:Phaser.GameObjects.Image){
  const frame=Number(image.frame.name);
  let dir=1,u=0,v=42;
  if(image.texture.key.endsWith(':side')){
    dir=image.flipX?-1:1;
    [u,v]=sideWrist(frame);
    u*=dir;
  }else{
    const row=Math.floor(frame/6),col=frame%6;
    const female=image.texture.key==='motion:female';
    if(row===1||row===2){
      dir=row===1?-1:1;
      u=dir*(col===5?15:1);v=col===5?34:43;
    }else{
      dir=female&&row===0?-1:1;
      u=dir*(col===5?(row===3?16:12):9);
      v=col===5?35:(row===3?[42,41,42,38,39]:[43,40,41,38,39])[col];
    }
  }
  return {x:Math.round(image.x+u*image.scaleX),y:Math.round(image.y+(v-63)*image.scaleY),dir};
}

export function mountHandTools(scene:Phaser.Scene,motion:PlayerMotion,active:()=>boolean){
  const hero=scene.children.getByName('player-motion') as Phaser.GameObjects.Image;
  const g=scene.add.graphics().setName('held-tool').setVisible(false);
  let use:HandTool|undefined,elapsed=0,last='';
  casting=active;
  function work(tool:HandTool,x:number,y:number){
    motion.interact(x,y);
    use=tool;
    elapsed=0;
  }
  const ink=0x41262b;
  function render(tool:string,rodIndex:number,step:number){
    g.clear();
    const box=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(Math.round(x),Math.round(y),w,h);
    const line=(x:number,y:number,u:number,v:number,w:number,c:number)=>{
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let i=0;i<=n;i++)box(x+(u-x)*i/n-Math.floor(w/2),y+(v-y)*i/n-Math.floor(w/2),w,w,c);
    };
    if(tool==='upgraded'||tool==='planter'){
      const water=tool==='upgraded',light=water?0x8adcef:0xffcc6b,base=water?0x3e90ad:0xab6431;
      if(water){
        line(12,10,23,1,6,ink);line(12,10,23,1,3,base);
        line(22,-2,26,3,4,ink);line(22,-2,26,3,2,light);
      }
      box(0,-2,12,10,ink);box(2,0,8,6,0xc4b28b);
      box(-3,3,19,13,ink);box(-1,5,15,9,base);box(1,6,3,6,light);
      box(-2,4,17,2,light);
      if(!water){box(6,5,2,10,ink);box(9,6,4,4,0xa6c746);}
      if(step>1&&step<9)for(let i=0;i<4;i++){
        const k=(step*3+i*4)%17;
        box((water?24:6)+Math.sin(i*4)*4,(water?6:14)+k,2,3,water?0x73d6ff:0xffcc67);
      }
    }else{
      const rod=RODS[rodIndex]??RODS[0],pole=tool==='rod';
      const angle=([-58,-72,-78,-60,-32,2,35,57,58,40,4,-23][step]??-34)*Math.PI/180;
      const length=pole?rod.length*.82:tool==='hoe'?32:24;
      const u=Math.round(Math.cos(angle)*length),v=Math.round(Math.sin(angle)*length);
      const startX=-Math.round(Math.cos(angle)*6),startY=-Math.round(Math.sin(angle)*6);
      line(startX,startY,u,v,pole?4:5,ink);
      line(startX,startY,u,v,pole?2:3,pole?rod.tint:0xbc7035);
      if(pole){
        for(let i=1;i<=3;i++)box(u*i/4-2,v*i/4-2,4,3,0xffd477);
        line(u,v,u,v+14,1,0x654336);
        box(u-2,v+12,5,7,ink);box(u-1,v+13,3,3,0xff6141);box(u-1,v+16,3,2,0xffedc1);
      }else{
        const blade=tool==='axe'?['..xx....','.xmmxxx.','xwsmmmsx','.xwwsssx','..xwwssx','...xxwwx','.....xx.']:
          tool==='sickle'?['.xxxxx..','xwwsssx.','.xxxxwsx','.....xwx','.....xwx','....xsx.','..xxx...']:
          ['xxxxxxx.','xssmmssx','.xxxxssx','.....xsx','.....xwx','.....xxx'];
        const colors:Record<string,number>={x:ink,m:0xa46938,w:0xfff2ce,s:0x9caab2};
        blade.forEach((row,j)=>[...row].forEach((c,i)=>{
          if(colors[c])box(u+(i-3)*2,v+(j-2)*2,2,2,colors[c]);
        }));
      }
    }
    box(-3,-3,6,6,ink);box(-2,-2,4,4,0xf4ba87);box(-2,-2,3,1,0xffe6c6);
  }
  function sync(_time:number,dt:number){
    if(use&&(active()||motion.hasMoveIntent||(elapsed+=dt)>245))use=undefined;
    const state=getState(),tool=use??state.heldTool;
    if(!tool||active()||!hero.visible){g.setVisible(false);return;}
    const {x,y,dir}=handPoint(hero);
    const step=use?Math.min(11,Math.floor(elapsed/20)):-1;
    const rod=state.angling?.rod??0;
    const key=tool+'/'+step+'/'+rod;
    if(key!==last){render(tool,rod,step);last=key;}
    g.setVisible(true).setPosition(x,y).setScale(dir,1).setDepth(hero.depth+(motion.facing==='up'?-.1:.1));
  }
  scene.events.on('postupdate',sync);
  scene.events.once('shutdown',()=>{
    scene.events.off('postupdate',sync);
    if(casting===active)casting=undefined;
  });
  return work;
}
