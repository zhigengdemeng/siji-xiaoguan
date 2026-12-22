import Phaser from 'phaser';
import type {CollisionEntity, CollisionDoor} from '../town/preciseCatalogMask';

const palette:Record<string,string>={
  x:'#482624',b:'#7e3921',l:'#ffe799',m:'#c6803d',w:'#f1af54',r:'#c54630',
  s:'#57818b',a:'#a4d1ce',h:'#ffefd8',g:'#477228',v:'#98ba44',p:'#ae678a'
};
const tools={
  broom:['.........xx','........xwx','........xmx','.......xwx.','.......xmx.','......xwx..','......xmx..','.....xwx...','.....xmx...','....xwx....','....xmx....','...xwwx....','..xrrrx....','.xllwmwx...','xlwllwmx...','xwlwwmwx...','xxmxxmx....'],
  spade:['....xxxxxx','....xwwwwx','....xm..mx','....xmmwmx','.....xwmx.','.....xmx..','....xwx...','....xmx...','...xwx....','...xmx....','...xmx....','xxxxmxxx..','xahhassx..','xaasssx...','xasssx....','.xssx.....','..xx......'],
  net:['....xxxxxxxx..','...xhmaaaaamx.','..xhs......amx','.xhs..m..m..ax','.xa..m.mm.m.ax','.xamm.m..m.max','.xa..m.mm.m.ax','.xsm..m..m.msx','..xsmm.mm.msx.','...xssmmmssx..','...xwmxxxxx...','..xwmx........','..xmx.........','.xwx..........','.xmx..........','xwx...........','xx............'],
  bouquet:['...p..hh..p..','..php.hh.php.','..vpg.vg.vpg.','...gv.ggvgv..','.v..gvvgvg.v.','..gv.gvg.gv..','...gvvvvvg...','...xxxxxxx...','..xllwwmwmx..','.xlwmwmwmwmx.','.xmmmmmmmmmx.','.xwwlwwwmwmx.','..xmmmmmmmx..','...xxxxxxx...'],
};
const details:Record<string,keyof typeof tools>={
  north_01:'spade',north_03:'broom',
  west_07:'spade',west_04:'broom',west_06:'bouquet',cabin:'bouquet',workshop:'broom',
  east_04:'broom',east_05:'net',port_02:'net',fishery:'net'
};

// 将土边、压草、墙根与小物烘进每栋房的两张小画布，镜头移动时不重画。
export function addDoorstep(scene:Phaser.Scene,house:CollisionEntity,door:CollisionDoor,foot:Uint16Array,base:number){
  const {id,w,x,depth,scale}=house;
  const entrance=(door.x-x)/scale;
  let seed=1;
  for(const letter of id)seed=(seed*31+letter.charCodeAt(0))%2147483647;
  const rand=(n:number)=>(seed=seed*16807%2147483647)%n;
  const start=foot.findIndex(v=>v>=base-15);
  let end=w-1;
  while(end>start&&foot[end]<base-15)end--;
  if(start<0)return;
  const pad=16, top=36;
  for(const trim of [false,true]){
    const key=(trim?'sill:':'apron:')+id;
    if(!scene.textures.exists(key)){
      const texture=scene.textures.createCanvas(key,w+2*pad,top+22);
      if(!texture)throw Error('门前纹理不可用 '+id);
      const c=texture.context;
      c.translate(pad,top);
      function rect(u:number,v:number,width:number,height:number,color:string){
        c.fillStyle=color;c.fillRect(u,v,width,height);
      }
      if(!trim){
        for(let col=start-5;col<=end+5;col+=2){
          const u=Math.min(end,Math.max(start,col));
          const bottom=Math.max(-14,foot[u]-base);
          const edge=Math.floor(3*Math.cos(col*.17))+rand(4);
          const doorStep=Math.abs(col-entrance)<14;
          const width=doorStep?14:7;
          rect(col,bottom-6,3,width+edge+6,doorStep?'#88532f91':'#60612691');
          rect(col,bottom-3,2,width+edge+1,doorStep?'#e6b267ae':'#93713180');
          rect(col,bottom+width+edge+rand(4),2+rand(3),1,doorStep?'#c9925e':'#a0a93c');
          if(rand(3)===0)rect(col,bottom+edge+6,2,1,'#d7be6d');
        }
      }else{
        for(let i=0;i<6;i++){
          const u=i%2?start+rand(18)-3:end-rand(18)+2;
          if(Math.abs(u-entrance)<door.width/scale/2+11)continue;
          const ground=Math.max(-12,foot[Math.min(end,Math.max(start,u))]-base)+2;
          rect(u-5,ground,12,2,'#34391c90');
          for(let j=0;j<16;j++){
            const a=u-6+rand(13),b=ground-rand(6)+rand(3);
            rect(a,b,3,3,'#374820');rect(a,b-1,3,2,'#618326');
            rect(a,b-2,2,2,rand(2)?'#96b731':'#76982a');
            if(rand(3)===0)rect(a,b-2,1,1,'#e5e754');
          }
        }
        const item=details[id];
        if(item){
          const rows=tools[item];
          const side=entrance-start>end-entrance?-1:1;
          const anchor=side<0?start+10:end-10;
          const floor=Math.max(-12,foot[anchor]-base)+1;
          rect(anchor-6,floor-1,15,2,'#442a1a80');
          rows.forEach((row,j)=>[...row].forEach((p,i)=>{
            if(p!=='.')rect(anchor-side*(i-5),floor-rows.length+j,1,1,palette[p]);
          }));
        }
      }
      texture.refresh();
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    scene.add.image(x-pad*scale,depth-top*scale,key).setScale(scale).setOrigin(0)
      .setDepth(trim?depth-15:-1.3).setName(key);
  }
}
