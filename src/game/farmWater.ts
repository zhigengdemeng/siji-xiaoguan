import {well} from '../town/farmLayout';
import type Phaser from 'phaser';

// 田边盛水的木桶，桶箍、木板和倒影对齐两倍像素网格。
export function addFarmWater(scene:Phaser.Scene){
  scene.add.ellipse(well.x+4,well.y-3,62,14,0x413316,.35).setDepth(-1);
  const g=scene.add.graphics().setPosition(well.x-1498,well.y-3188).setDepth(well.y).setName('farm-water-butt');
  function rect(x:number,y:number,w:number,h:number,color:number){
    g.fillStyle(color).fillRect(1474+x*2,3136+y*2,w*2,h*2);
  }
  const ink=0x422521;
  rect(1,4,22,17,ink);
  rect(2,20,20,4,ink);
  rect(4,23,16,2,ink);
  rect(7,24,10,2,ink);
  for(let i=0;i<5;i++){
    const y=[0,1,2,1,0][i],x=2+i*4;
    rect(x,6,4,16+y,0x6e3824);
    rect(x,6,3,16+y,[0xad5631,0xd58741,0xc47034,0xb36332,0x884226][i]);
    rect(x,13,1,4,0xe19a53);
  }
  for(const y of [10,18])for(let x=1;x<23;x++){
    const v=y+(x<3||x>20?0:x<6||x>17?1:2);
    rect(x,v,1,3,ink);
    rect(x,v,1,1,x<14?0xa5ada2:0x766861);
    rect(x,v+1,1,1,x%7===0?0xd4c4a0:0x53515b);
  }
  for(let i=0;i<12;i++){
    const edge=[7,4,2,1,0,0,0,0,1,2,4,7][i];
    rect(edge,i,24-edge*2,1,ink);
    if(i>0&&i<11)rect(edge+1,i,22-edge*2,1,i<6?0xe6a259:0xffc778);
    if(i>=2&&i<=9){
      const rim=[6,4,3,2,2,3,4,6][i-2];
      rect(rim,i,24-rim*2,1,[0x5e3025,0x874c2c,0x244255,0x206b85,0x339ab3,0x48b4c0,0x5bcad0,0x3493a4][i-2]);
    }
  }
  rect(6,6,5,1,0xbff6e5);rect(11,5,2,1,0x80e4e4);rect(15,8,3,1,0xcaf2da);
}
