import type Phaser from 'phaser';

// 在地表层衔接北桥土路和广场石板，草簇、石子均不阻挡行走。
export function addMarketVerge(scene:Phaser.Scene){
  const g=scene.add.graphics().setDepth(-1.2);
  let seed=257;
  function pick(n:number){seed=seed*16807%2147483647;return seed%n;}
  function dab(x:number,y:number,w:number,h:number,c:number,a=1){
    g.fillStyle(c,a).fillRect(Math.round(x/2)*2,Math.round(y/2)*2,w,h);
  }
  function grass(x:number,y:number){
    dab(x-2,y,10,4,0x527525,.8);
    for(let i=0;i<4;i++){
      const u=x+pick(4)*2,v=y-pick(4)*2;
      dab(u,v,2,y-v+2,0x779626);
      dab(u-2,v,4,2,pick(2)?0xacbd38:0xdef05b);
    }
  }
  // 土路越向西越浅、越窄，绕开树根和山脚。
  for(let x=3310;x<3580;x+=4){
    const t=Math.min(1,(x-3310)/200),mid=1996+Math.sin((x-3310)/62)*6-13*Math.exp(-(((x-3480)/62)**2));
    const radius=Math.round(3+t*17)+pick(5);
    dab(x,mid-radius,4,2*radius,0xd09e4f,t*.64);
    dab(x,mid-radius+4,4,2*radius-8,0xffce83,t*.96);
    for(const side of [-1,1]){
      const edge=mid+radius*side;
      dab(x,edge+pick(6),4,4,0xccac58,.6);
      if(!pick(6))grass(x,edge+side*6);
    }
    if(!pick(4))dab(x,mid+pick(10)-5,6,4,0xca8b4c,.65);
  }
  // 杂货铺上沿接回青瓦的拱线，顶端用错缝瓦片收口。
  layerRoof(scene);
  // 石板边缘留出错落的缺口，接小块碎石、细沙和野草。
  for(let y=2140;y<2500;y+=4){
    const x=3820+Math.round(7*Math.sin(y/27))-Math.max(0,y-2390)*.46;
    const r=pick(7)*2;
    dab(x-r,y,12+r,4,0xc49754,.42);
    dab(x+4,y,10+pick(5)*2,4,0xf6c97d,.72);
    if(!pick(4))grass(x-r-6,y);
    if(!pick(5)){
      const u=x+pick(24)-8;
      dab(u,y,8,6,0x916642);dab(u,y,8,4,0xd5af83);dab(u+2,y,4,2,0xf7dbad);
    }
  }
  // 绿屋石板路南端接入土路，保留两侧草边。
  for(let y=2728;y<2786;y+=4){
    const w=16+pick(5)*2;
    dab(3544-w,y,w*2,4,0xdaaf65,.66);
    dab(3548-w,y,w*2-6,4,0xf4c781,.8);
    if(y%12===4){
      const x=3534+pick(5)*2;
      dab(x,y,18,8,0xaf8651);dab(x+2,y,16,6,0xedc989);
    }
    if(!pick(3)) grass(3544+(pick(2)?w:-w-6),y);
  }
}

function layerRoof(scene:Phaser.Scene){
  const g=scene.add.graphics().setDepth(2190.1).setName('shop-ridge');
  for(let i=-31;i<=25;i++){
    const x=3494+i*2;
    const y=2002+2*Math.round(i*i*(i<0?.008:.019));
    const seam=(i+32)%6;
    if(i>=9){
      g.fillStyle(0x103347).fillRect(x,y+6,2,11);
      g.fillStyle(i%5?0x24677a:0x184859).fillRect(x,y+9,2,6);
    }
    g.fillStyle(0x112235).fillRect(x,y,2,12);
    g.fillStyle(seam===0?0x164455:0x296878).fillRect(x,y+2,2,8);
    g.fillStyle(seam===1?0xb1e3d1:seam===0?0x1f4853:0x64b6b7).fillRect(x,y+2,2,2);
    if(seam>1)g.fillStyle(0x43949b).fillRect(x,y+6,2,2);
  }
}
