import {craftGoods} from './craftGoods';
import {shoreGoods} from './shoreGoods';
import { yardProps, lines, porchItems } from '../town/yardProps';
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
  const grain=[
    '....lll...ll.....','..lmhhmlllhmlml..','.llmhllmlmhhlmlm.','xwwllllllllllwwx.',
    'xmlwwwwwwwwwwmwx.','.xbmmmmmmmmmmwx..','..xxxxxxxxxxxx...'];
  const designs={postbox,planter,boots,loaves,grain};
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

  const goods:Record<string,string[]>={
    ...designs,...craftGoods,...shoreGoods,
    logs:['.......xxxxx.......','......xmmmlwx......','.....xwhmalmwx.....','...xxxbmllmwbbxx...','..xhlmxxxxxxxllmx..','.xlaalwxxxxmlalwwx.','.xmlamwxxxxwlammwx.','..xxxxxxxwxxxxxxx..','xllllwwwxwxmlmmwwxx','xwhaamlwxwxmlahmwbx','xmmllwwwxwxwmllwwbx','.xxxxxxxxxxxxxxxxx.'],
    herbs:['..gyg....gyg....','..gvy...gvy..gy.','...gvg..gv..gvg.','.gy.gvg.vg.gvg..','..gvgvgvvggvg...','...ggggggggg....','..xxxxxxxxxxx...','.xphhhppppprrx..','.xrrrrrrrrrrbx..','..xmmwwwwwwbx...','..xppppppprbx...','...xprrrrrbx....','...xwwwwwwbx....','....xxxxxxx.....'],
    sack:['....xlllx......','....xwwwx......','...xhlllmx.....','..xhlllllmx....','.xhllllllmmx...','xhhllllllmwwx..','xhhlwlwlllmwx..','xhlllwllmlmwx..','xllmlwmmmmmwx..','xwmmmmmmmmwwx..','.xxxxxxxxxxx...'],
    fish:['......x...x.....','..xttx..xcctx...','.xchhctxtchhtxx.','.xtcctxhtcttctx.','xxxxxxxxxxxxxxxx','xhlmlwmmlwmlmwwx','xwwwwwwwwwwwwwbx','xlwmmlmllmlmwmwx','xwwwwwwwwwwwwwbx','.xxxxxxxxxxxxxx.'],
  };
  const trails:Record<string,[number,number]>={east_01:[-271,61],east_02:[-79,39],fishery:[-24,43],east_03:[-206,102]};
  for(const {x,y,door,kind,ground:surface,length,id} of porchItems){
    const rows=goods[kind];
    prop(x,y,rows);
    if(surface==='paving')continue;
    if(length)path(door.x,door.y-7,4,length);
    // 石阶以外只留下断续脚印，通到附近的土路。
    const worn=trails[id];
    if(worn&&length){
      const [dx,dy]=worn;
      const steps=Math.ceil(Math.hypot(dx,dy)/4);
      for(let i=0;i<steps;i++){
        const t=i/steps;
        const u=door.x+4+dx*(1-Math.cos(t*1.57));
        const v=door.y+length-10+dy*Math.sin(t*1.57)+Math.sin(t*7)*5;
        const fade=Math.min(1,(1-t)*7);
        const w=rand(6)+8;
        tile(u-w,v-5+rand(5),w*2,12+rand(6),0x86662b,.29*fade);
        tile(u-w+2,v-3+rand(4),w*2-3,9+rand(4),0xf1c274,.34*fade);
        tile(u+rand(22)-11,v+rand(5),6,2,0xffde98,.78*fade);
        tile(u+(i%2?-w:w),v+rand(5),4,2,0x916533,.5*fade);
      }
    }
    const side=Math.sign(x-door.x);
    if(surface==='garden'){
      patch(x+side*23,y-3,28,kind==='herbs'?rose:cream);
      if(length)patch(door.x-side*45,y+1,36,rose);
    }else if(surface==='shore'){
      // 潮湿砂砾和木板边的盐白碎石，给吊脚楼留出崖边。
      for(let j=0;j<17;j++){
        const u=x+rand(52)-26,v=y+rand(10);
        tile(u,v,6,3,0x55452e,.5);
        tile(u,v-2,4,2,j%3?0xb79c70:0xffebbe);
      }
    }else if(surface==='field'||kind==='flour'){
      for(let j=0;j<21;j++){
        const u=x+rand(46)-23,v=y+rand(13);
        tile(u,v,4,2,0x744220,.55);
        tile(u,v-1,2,2,kind==='seedlings'?0xafdb41:0xffda80);
      }
    }
    for(let i=0;i<12;i++){
      const u=door.x+rand(39)-19,v=door.y+rand(13)-5;
      tile(u,v,rand(5)+2,2,0x865331,.26);
    }
    if(id==='workshop'||id==='east_04'){
      // 东岸的台阶离主路较远，石板后续上车辙和磨损的草地。
      const run=id==='workshop'?91:66;
      const sign=id==='workshop'?-1:1;
      for(let j=22;j<run;j+=2){
        const u=door.x+3+sign*Math.round(Math.sin(j/run*Math.PI)*7);
        const w=9+rand(5)+(j>run-14?6:0);
        tile(u-w,door.y+j,2*w,2,0x92712f,.46);
        tile(u-w+rand(5),door.y+j,2*w-4,2,0xe8ae56,.56);
        tile(u-w-rand(7),door.y+j,4,2,0xe5b568,.69);
        tile(u+w+rand(4),door.y+j,4,2,0x80612a,.48);
        if(rand(3)===0)tile(u+rand(18)-9,door.y+j,6,2,0xfbd687);
      }
      if(id==='workshop')for(let j=0;j<20;j++){
        const a=x+rand(54)-19,b=y+rand(17)+5;
        tile(a,b,5,3,0x865228);
        tile(a,b-1,4,2,0xfacf89);
      }
    }
  }
}
