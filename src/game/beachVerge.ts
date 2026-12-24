import {addSandBay} from './sandBay';
import type Phaser from 'phaser';

export function addBeachVerge(scene:Phaser.Scene){
  addSandBay(scene);
  const g=scene.add.graphics().setDepth(-1).setName('south-sand-trail');
  let seed=42;
  const pick=(max:number)=>(seed=seed*16807%2147483647)%max;
  function dab(x:number,y:number,w:number,h:number,color:number,alpha=1){
    g.fillStyle(color,alpha).fillRect(2*Math.round(x/2),2*Math.round(y/2),w,h);
  }
  // 林间小路收窄后向滩头散开，潮线和岩壁保留原像素。
  for(let y=3720;y<3788;y+=2){
    const t=(y-3720)/68;
    const center=1182-22*t;
    const radius=34+Math.max(0,t-.35)*42;
    const a=Math.min(1,t*3.5,(1-t)*3);
    const left=Math.max(1096,center-radius-pick(5)*2);
    const right=Math.min(1244,center+radius+pick(4)*2);
    dab(left,y,right-left,2,0xeeb46e,a);
    dab(left+4,y,right-left-8,2,t>.54?0xffd38a:0xffca7c,a);
    for(let j=0;j<4;j++)dab(left+pick(right-left),y,2+pick(3)*2,2,j%2?0xffe4a9:0xe7a858,.54*a);
  }
  for(const [x,y] of [[1130,3754],[1124,3746],[1218,3748],[1226,3754],[1110,3756],[1220,3730]]){
    dab(x-6,y,16,4,0xab843a,.6);
    for(let n=0;n<6;n++){
      const u=x+pick(16)-8,h=pick(5)*2+4;
      dab(u,y-h,4,h,0x76902e);dab(u,y-h,2,h-2,0xc4cf46);
    }
  }
  for(const [x,y] of [[1112,3776],[1124,3770],[1218,3766],[1226,3764],[1144,3736],[1194,3750],[1184,3780]]){
    dab(x,y,10,4,0xb27e4f);dab(x+2,y-2,6,4,0xf3cf98);dab(x+2,y-2,4,2,0xffedbe);
  }
}
