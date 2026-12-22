import Phaser from 'phaser';
import {entities} from '../town/tiledWorld';
import {addDoorstep} from './doorstep';
// 以台阶为零高度，按原画像素生成向右下方的日影。每栋房复用一张纹理。
export function addHouseShadows(scene: Phaser.Scene) {
  for(const house of entities) {
    if(house.kind!=='house')continue;
    const {id,full,x,y,w,scale,depth}=house;
    const key='house-shadow:'+id;
    const base=Math.round((depth-y)/scale);
    const rise=Math.ceil(base*.34);
    const foot=new Uint16Array(w);
    for(let i=0;i<full.length;i+=4){
      const end=full[i]+full[i+2],bottom=full[i+1]+full[i+3];
      for(let col=full[i];col<end;col++)foot[col]=Math.max(foot[col],bottom);
    }
    if(house.door&&!/^(siji|shop|hall|square_|south_|port_03)/.test(id)){
      addDoorstep(scene,house,house.door,foot,base);
    }
    if(!scene.textures.exists(key)){
      const texture=scene.textures.createCanvas(key,w+rise+6,Math.ceil(base*.18)+22);
      if(!texture)throw Error('无法创建房屋投影 '+id);
      const c=texture.context;
      // 同一层先合并轮廓，避免屋顶与烟囱相交处重复变暗。
      c.fillStyle='#242337';
      for(let i=0;i<full.length;i+=4){
        const [u,v,width,height]=full.slice(i,i+4);
        for(let j=v;j<v+height;j++){
          const z=Math.max(0,base-j);
          c.fillRect(u+2+Math.round(z*.34),12+Math.round(z*.18),width+1,2);
        }
      }
      // 逐列沿台阶、花盆和墙脚补齐投影起点，不把门槛拉成直线。
      for(let col=0;col<w;col++){
        const gap=base-foot[col];
        if(gap>=0&&gap<=16)c.fillRect(col+2,12-gap,1,gap+2);
      }
      c.globalCompositeOperation='source-in';
      const fade=c.createLinearGradient(0,10,0,texture.height);
      fade.addColorStop(0,'rgba(30,29,48,.40)');
      fade.addColorStop(1,'rgba(47,43,63,.20)');
      c.fillStyle=fade;c.fillRect(0,0,texture.width,texture.height);
      c.globalCompositeOperation='source-over';
      c.fillStyle='rgba(43,26,22,.42)';
      for(let col=0;col<w;col++){
        const gap=base-foot[col];
        if(gap<=14){
          c.fillRect(col+2,11-gap,1,4);
          c.fillRect(col+2,12-gap,1,1);
        }
      }
      texture.refresh();
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    scene.add.image(x-2*scale,depth-12*scale,key).setOrigin(0).setScale(scale)
      .setAlpha(.82).setDepth(-.5).setName(key);
  }
}
