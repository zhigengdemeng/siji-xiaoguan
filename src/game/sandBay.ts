import type Phaser from 'phaser';
import bay from '../town/sandBay.json';
import {outdoorAmbientFlags} from './qimuAmbientPolicy';

function heightAt(line:number[][],x:number){
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],[a,b]=line[i];
    if(x<a)return v+(x-u)*(b-v)/(a-u);
  }
  return line[line.length-1][1];
}

export function addSandBay(scene:Phaser.Scene){
  let seed=324;
  const pick=(n:number)=>(seed=seed*16807%2147483647)%n;
  const key='west-sand-bay';
  const edge=(x:number)=>Math.round((heightAt(bay.tide,x)+8+4*Math.sin(x/15)+2*Math.cos(x/7))/4)*4;
  if(!scene.textures.exists(key)){
    const tex=scene.textures.createCanvas(key,600,210)!;
    const c=tex.context;
    function dot(x:number,y:number,w:number,h:number,color:string){
      c.fillStyle=color;c.fillRect(Math.round((x-120)/2),Math.round((y-3540)/2),w,h);
    }
    for(let x=134;x<1234;x+=4){
      const top=heightAt(bay.back,x),bottom=edge(x);
      const sand=bottom-16-pick(3)*2;
      dot(x,top,2,(sand-top)/2+2,'#ffd28c');
      dot(x,sand,2,12,'#ecaf68');
      dot(x,sand+6,2,10,'#f3c281');
      dot(x,bottom,2,7,'#b5e4ce');
      dot(x,bottom+8,2,5,'#51ccda');
      dot(x,bottom+16,2,5,'#14a5c4');
      dot(x,bottom+24,2,4+pick(4),'#0586acaa');
      dot(x,bottom+2,2,3+pick(3),'#f3ffff');
      if(pick(3)===0)dot(x,bottom+12+pick(5)*2,4,1,'#a0f6ff');
      for(let j=0;j<(sand-top)/25;j++){
        const y=top+pick(Math.max(1,sand-top));
        dot(x,y,2+pick(6),1+pick(2),pick(2)?'#edb37177':'#ffeba580');
      }
    }
    function sprite(x:number,y:number,rows:string[],colors:Record<string,string>){
      rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
        if(colors[ch])dot(x+2*i,y+2*(j-rows.length),1,1,colors[ch]);
      }));
    }
    for(const x of [208,241,378,451,476,588,740,768,922,1024,1102,1208]){
      const y=heightAt(bay.back,x)+pick(6);
      for(let j=0;j<10+(x%9);j++){
        const u=x+pick(40)-20,v=y+pick(10),h=4+pick(10),dir=pick(2)?1:-1;
        dot(u-4,v,7,2,'#bf844c');
        for(let k=0;k<h;k++){
          const a=u+Math.floor(k*k/h*.58)*dir*2;
          dot(a,v-k*2,2,2,k<h/2?'#5c6930':'#84943d');
          dot(a,v-k*2,1,1,'#c9cd55');
          if(k>h-4&&h>10)dot(a,v-k*2,2,1,'#ffdf86');
        }
      }
    }
    const shell=['..ooo..','.ophpo.','ohphpho','ophrhpo','.orpro.','..ooo..'];
    for(let x=210;x<1200;x+=45+pick(73)){
      const y=edge(x)-24-pick(34);
      dot(x,y-2,8,2,'#c9905b');
      if(x%3)sprite(x,y,shell,{o:'#aa6543',p:'#ffae86',h:'#fff6cf',r:'#e47b65'});
      else sprite(x,y,['..oo..','.ohho.','ohhppo','.oppo.','..oo..'],{o:'#986953',p:'#bb8794',h:'#fff3bc'});
      for(let i=0;i<6;i++){
        const a=x+pick(36)-18,b=y+pick(14);
        dot(a,b,3,2,'#d09359');dot(a,b,2,1,'#fff2ba');
      }
    }
    for(const x of [276,519,765,989,1124]){
      const y=edge(x)-38;
      for(let i=0;i<9;i++){
        const u=x+pick(26),v=y+pick(10);
        dot(u,v,4,2,'#967045');dot(u,v-2,3,2,'#718147');dot(u+4,v-4,3,1,'#aec051');
      }
    }
    // 枯枝搁在高潮线以上，深色潮礁留在浪外。
    for(const [x,y] of [[308,3600],[844,3812]]){
      dot(x+2,y-2,23,3,'#d69957');
      sprite(x,y,['.............bb........','............bmb.....bb.','...b.......bmb...bbblb.','..bmb....bbllbbbbllmb..','bbblmbbbbllllmmwwwwb...','blllllmmmmmwwwbbbbb....','bmmwwwwwwbbbbb.........','.bbbbbbbb..............'],{b:'#784632',l:'#ffdc90',m:'#c5844d',w:'#985238'});
    }
    for(const [x,y] of [[185,3704],[215,3712],[636,3880],[1228,3860],[1252,3852]]){
      dot(x-6,y-2,25,3,'#6ae5ec');
      dot(x-2,y,19,3,'#00467d');
      sprite(x,y,['.....xxxxx.......','...xxhhhhhxx.....','..xhhhhhhaabx....','.xhaagaaabbbxx...','.xaaaggabbbbxax..','xaabbbabbbbxbbx..','xbbbbbbbbxxbbbx..','.xxxxxxxxxxxxx...'],{x:'#19243e',b:'#37425c',a:'#656376',h:'#a49387',g:'#788141'});
    }
    tex.refresh();tex.setFilter(1);
  }
  scene.add.image(120,3540,key).setOrigin(0).setScale(2).setDepth(-3);
  const foam=scene.add.graphics().setDepth(-2);
  const wildlife=scene.add.graphics().setDepth(1);
  const palette:Record<string,number>={x:0x713826,r:0xde5234,l:0xff9852,w:0xfffbe3,b:0x283346,g:0x899fa9};
  const crab=['.x...b..b...x.','xrx.xxxxxxx.xrx','.xrxrllllrxrx.','..xxrrrrrrxx..','.x.xxxxxxxx.x.','x.x........x.x'];
  const bird=['........xxx..','.......xwwbx.','.......xwwwxll','xx....xwwwx..','.xgggggwwx...','..xgggwwwx...','...xwwwwx....','....xxxx.....','.....l.l.....','.....l.l.....'];
  let t=0;
  function paint(){
    const {water,idle}=outdoorAmbientFlags();
    foam.clear();wildlife.clear();
    for(let x=146;x<1225;x+=8){
      const y=edge(x)+Math.round(2*Math.sin(x/36+(water?t:0)))*2;
      foam.fillStyle(0xffffff,.84).fillRect(x,y,8,4);
      if(Math.sin(x*.08+(water?t:0))>.43)foam.fillStyle(0xaeffff,.9).fillRect(x,y+14,10,2);
    }
    for(const [home,isBird] of [[334,1],[482,0],[665,1],[714,1],[934,0],[1082,1],[1184,0]]){
      const phase=(idle?t:0)+home;
      const x=home+Math.round(Math.sin(phase*.6)*(isBird?12:6))*2;
      const y=edge(x)-(isBird?16:48)+Math.round(Math.sin(phase*1.2))*2;
      const flip=Math.cos(phase*.6)<0;
      wildlife.fillStyle(0x894f32,.3).fillEllipse(x,y,24,6);
      (isBird?bird:crab).forEach((row,j)=>[...row].forEach((ch,i)=>{
        const peck=isBird&&i>=7&&j<4&&Math.sin(phase)>.87;
        if(palette[ch])wildlife.fillStyle(palette[ch]).fillRect(x+(flip?-1:1)*(i-6+(peck?2:0))*2,y+2*(j-(isBird?10:6)+(peck?2:0)),2,2);
      }));
    }
  }
  paint();
  scene.time.addEvent({delay:150,loop:true,callback:()=>{
    if(scene.cameras.main.worldView.top<3940&&scene.cameras.main.worldView.bottom>3540&&scene.cameras.main.worldView.left<1320){
      t+=.19;paint();
    }
  }});
}
