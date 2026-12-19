import type Phaser from 'phaser';
import houses from '../town/preciseCatalogMaskData.json';

// 西街三户共用街道，从各自的门阶向南接入。装饰全部在地面，不增加障碍。
export function addWestCourtyards(scene: Phaser.Scene) {
  const ground=scene.add.graphics().setDepth(-1);
  let layer=ground;
  let seed=473;
  const random=(n:number)=>{seed=(seed*16807)%2147483647;return seed%n;};
  function block(x:number,y:number,w:number,h:number,c:number,alpha=1){
    layer.fillStyle(c,alpha).fillRect(x,y,w,h);
  }
  function flowers(x:number,y:number){
    for(let i=0;i<15;i++){
      const u=x+random(18)*2,v=y-random(5)*2;
      block(u,v,6,4,0x344e22);
      block(u+2,v-4,4,6,0x54862c);
      block(u,v-4,2,2,0xacbf39);
      if(i%3===0){
        block(u,v-8,6,4,0x933c35);
        block(u+2,v-10,4,4,i%2?0xff9366:0xffdf88);
        block(u+2,v-8,2,2,0xfff3ac);
      }
    }
  }
  for(const home of houses.entities){
    if(!['west_04','west_05','west_06'].includes(home.id)||!home.door)continue;
    const {x,y}=home.door;
    layer=ground;
    const front=y-18;
    const terrace=home.id==='west_06';
    const curve=(v:number)=>Math.round((v-y)*(terrace ? .22:home.id==='west_05'?-.17:0)/2)*2;
    const left=home.x+64,right=home.x+home.w*home.scale-60;
    for(let v=y-10;v<2524;v+=4){
      const edge=14+random(4)*2;
      block(x+curve(v)-edge,v,edge*2,4,0xbb934f,.8);
      block(x+curve(v)-edge+4,v,edge*2-8,4,0xeabe75);
      for(const side of [-1,1]){
        block(x+curve(v)+side*(edge+random(5)*2),v,4,2,random(2)?0x9baf37:0xd59f60);
      }
    }
    for(let v=y-6;v<(terrace?2508:2496);v+=terrace?14:18){
      const u=x+curve(v)-14+random(4)*2;
      if(!terrace){
        block(u,v,18,8,0xa37850);block(u+2,v,16,6,0xefcb90);
        block(u+20,v+4,8,6,0xc1996c);block(u+20,v+4,6,4,0xf4dba3);
        continue;
      }
      block(u,v,26,10,0x966544);block(u-2,v+2,30,6,0xb4845c);
      block(u,v,26,6,0xd8ac7e);block(u+2,v,20,2,0xffdfa0);
      block(u+8+random(5)*2,v,2,6,0xaf805c);
    }
    layer=scene.add.graphics().setDepth(home.depth+.1);
    flowers(left,front+8);flowers(right-34,front+6);
    if(terrace){flowers(left-12,front+4);flowers(right-14,front+4);}
  }
}
