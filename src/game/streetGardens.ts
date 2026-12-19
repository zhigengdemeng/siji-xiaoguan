import { yardProps, lines } from '../town/yardProps';
import type Phaser from 'phaser';

export function addStreetGardens(scene:Phaser.Scene){
  let ground=scene.add.graphics().setDepth(-1.1);
  let seed=927;
  const rand=(n:number)=>(seed=seed*16807%2147483647)%n;
  function tile(x:number,y:number,w:number,h:number,c:number,alpha=1){
    ground.fillStyle(c,alpha).fillRect(Math.round(x/2)*2,Math.round(y/2)*2,w,h);
  }
  // 小径的最后一段与大路重合，石板埋在草边。
  function path(x:number,y:number,dx:number,dy:number){
    const steps=Math.ceil(Math.hypot(dx,dy)/15);
    for(let i=0;i<steps;i++){
      const t=(i+.35)/steps;
      const u=x+t*dx+rand(8)-4,v=y+t*dy+Math.sin(t*Math.PI)*4;
      const w=14+rand(5)*2;
      tile(u-w/2-2,v-4,w+6,12,0x97733b,.52);
      tile(u-w/2,v-5,w,10,0x885f45);
      tile(u-w/2-2,v-3,w+4,6,0xbc8d61);
      tile(u-w/2,v-5,w,8,0xddb789);
      tile(u-w/2+2,v-5,w-6,2,0xffe1ae);
      tile(u+rand(6),v,4,2,0xbb9063);
      for(const side of [-1,1]){
        tile(u+side*(w/2+rand(5)+2),v+rand(8)-4,4,4,0xae894d,.8);
        tile(u+side*(w/2+rand(5)+4),v+rand(10)-6,4,2,0xe7d385);
      }
    }
  }
  path(2276,1720,8,35);path(2616,1705,-6,53);path(2828,1714,4,44);path(3012,1712,8,40);
  path(2220,1976,-8,33);path(2568,1984,12,32);
  path(1232,2118,0,41);path(1232,2159,216,62);path(1420,2078,60,114);path(1732,2074,2,42);

  // 花木高出地表投影，靠墙的小物仍按各自的落脚点排序。
  ground=scene.add.graphics().setDepth(-.2);
  const palette:Record<string,number>={
    x:0x402428,b:0x824125,w:0xbb6632,m:0xe09947,l:0xffce76,h:0xffefbe,
    a:0xf9bb89,r:0xb73828,p:0xfc7961,g:0x36592b,v:0x729d36,y:0xcad94e,
    c:0x76b9b4,t:0x227174,d:0x70424c
  };
  function prop(x:number,y:number,rows:string[]){
    const g=scene.add.graphics().setDepth(y).setName('yard-detail');
    const left=x-rows[0].length;
    ground.fillStyle(0x45321e,.34).fillEllipse(x+2,y,rows[0].length*2+8,10);
    rows.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c!=='.')g.fillStyle(palette[c]).fillRect(left+i*2,y+(j-rows.length)*2,2,2);
    }));
  }
  function patch(x:number,y:number,width:number,tone:number){
    for(let i=0;i<width*.8;i++){
      const u=x+rand(width)-width/2,v=y+rand(18)-9;
      tile(u-3,v,10,4,0x405320,.65);
      tile(u,v-6,4,8,0x416728);tile(u-2,v-4,4,2,0x90ae30);tile(u+4,v-8,4,4,0x63912a);
      tile(u+6,v-10,2,2,0xd2da4c);
      if(rand(4))continue;
      const h=rand(6)*2+8;
      tile(u,v-h,2,h-3,0x34551f);
      tile(u-4,v-h,10,4,0x8c4327);tile(u-2,v-h-4,6,10,tone);
      tile(u-4,v-h-2,10,6,tone);tile(u-2,v-h-4,4,2,0xfff2dc);tile(u,v-h,4,4,0xffb626);
    }
  }
  const rose=0xff9097,cream=0xfff5cb,blue=0x9ec7ff;
  for(const [x,y,w,c] of [
    [2201,1740,58,cream],[2364,1740,65,rose],[2442,1694,36,cream],[2572,1732,30,blue],
    [2678,1732,44,cream],[2762,1728,44,rose],[2904,1734,54,rose],[3062,1738,36,cream],
    [2158,1996,54,rose],[2324,1998,55,cream],[2436,1996,48,blue],[2598,1988,24,cream],
    [1170,2124,52,blue],[1282,2136,38,cream],[1364,2096,44,rose],[1474,2104,49,rose],
    [1658,2098,36,cream],[1804,2096,60,rose],[1240,2200,64,cream],[1650,2262,36,blue],
    [1334,2176,34,cream],[1682,2228,46,cream],[1526,2096,24,blue],[2942,1686,22,cream],
    [1182,2444,52,cream],[1504,2460,40,rose],[1866,2458,58,cream]
  ])patch(x,y,w,c);
  const postbox=[
    '..xxxxxxxxxx...','.xppppppprrrx..','xphrrrrrrrbbrx.','xrrrrrrrrrbrbx.',
    'xrxhhhhxxrbrrx.','xrrrrrrrrrbrbx.','xrrrrrrrrrbbbx.','xxxxxxxxxxxxxx.',
    '....xmlbx......','....xmwbx......','....xmwbx......','....xmwbx......','....xwwbx......','....xxxxx......'];
  const loaves=[
    '...xx...xxx...xx....','..xllx.xllmx.xlmx...','.xlhmxxlhmwxxlhwx...',
    '.xmmwxlhmwx.xmmwx...','xlhlxxmmwwxxlhmwx...','xlmwxlhmwwxxmmwwx...',
    'xxxxxxxxxxxxxxxxxxx.','xmhlmlmlmlmlmlmlmwx.','xwwbwwbwwbwwbwwbwbx.',
    '.xbmwmmwmmwmmwmmwbx.','.xwbwwbwwbwwbwwbbx..','..xxxxxxxxxxxxxxx...'];
  const planter=[
    '.....gyg......','..gg.gvg..gg..','.gyvg.vg.gyvg.','..gvg.vggvvgg.',
    '...gggvgvgg...','xxxxxxxxxxxxxx','xllllllmmmmmwx','xwwwwwbbbbbbbx',
    '.xmaawwwwwwbx.','.xmawwwwwwbbx.','..xmwwwwwbbx..','..xwwwwbbbx..','...xxxxxxx....'];
  const boots=[
    '.xxxxx..xxxxx..','.xcbtx..xcbtx..','.xtttx..xtttx..','.xtttx..xtttx..',
    '.xtttxx.xtttxx.','.xttcctxxttcctx','.xxxxxx.xxxxxx.'];
  const designs={postbox,planter,boots,loaves};
  for(const [id,x,y] of yardProps)prop(x,y,designs[id]);
  // 晾衣绳留在院内，避开门前的石板路。
  function laundry(x:number,y:number){
    const g=scene.add.graphics().setDepth(y);
    for(const u of [x,x+88]){
      g.fillStyle(0x47291c).fillRect(u,y-46,6,46);
      g.fillStyle(0xdf9957).fillRect(u+2,y-44,2,40);
    }
    for(let i=0;i<44;i++)g.fillStyle(0x533627).fillRect(x+4+i*2,y-40+2*Math.round(Math.sin(i/14)*3),2,2);
    for(const [i,c,trim] of [[0,0xffebcb,0xc05946],[1,0x93c4c1,0x377c76],[2,0xffda8f,0xb3583c]]){
      const u=x+10+i*26,v=y-(i===1?34:36);
      g.fillStyle(0x694132).fillRect(u,v,22,24);
      g.fillStyle(c).fillRect(u+2,v,18,22);
      g.fillStyle(trim).fillRect(u+2,v+16,18,2);
      g.fillStyle(0xb76631).fillRect(u+4,v-4,2,8).fillRect(u+16,v-4,2,8);
    }
  }
  for(const [x,y] of lines)laundry(x,y);
}
