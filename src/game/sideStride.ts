import type Phaser from 'phaser';

// 右向单腿的踝关节与鞋尖偏移。脚跟落地、全脚支撑、抬跟蹬地、屈膝收腿。
const walk = [
  [10,59,4,-1],[3,59,4,0],[-5,59,4,0],[-11,57,3,2],
  [-11,55,2,3],[-7,55,2,3],[0,56,3,2],[8,58,4,-1],
];
const run = [
  [9,59,4,-1],[-1,59,4,0],[-11,57,3,2],[-15,51,1,4],
  [-12,46,0,4],[-6,48,1,4],[1,51,3,3],[9,56,4,-1],
];

// 以髋踝连线中点向前偏移求膝，保持两段腿长一致，避免反折和小腿突然缩短。
function knee(hip:number,x:number,ankle:number) {
  const dy=ankle-hip;
  const span=Math.hypot(x,dy);
  const bend=Math.sqrt(Math.max(0,8.5**2-span*span/4))/span;
  return [Math.round(x/2+dy*bend),Math.round(hip+dy/2-x*bend)];
}

function armPose(row:number,n:number){
  return (row?[
    [-7,36,-5,42],[-6,38,-2,43],[-3,39,3,41],[1,39,6,37],
    [4,38,8,34],[3,39,7,36],[0,39,5,39],[-4,38,0,42],
  ]:[
    [-4,38,-6,43],[-3,39,-5,44],[-1,39,-1,45],[1,39,3,44],
    [3,38,6,42],[2,39,5,43],[0,39,2,45],[-2,39,-2,45],
  ])[n];
}
const shoulderBob=(row:number,i:number)=>(row?[0,2,0,-2]:[0,1,-1,0])[i%4];
export function sideWrist(frame:number){
  const row=frame>=8?1:0;
  const [,,x,y]=armPose(row,frame%8);
  return [x+(row?3:0),y+shoulderBob(row,frame)];
}

export function sideStride(scene:Phaser.Scene, sourceKey:string, female:boolean) {
  const key=sourceKey+':side';
  if(scene.textures.exists(key))return key;
  const sheet=scene.textures.createCanvas(key,512,128);
  if(!sheet)throw Error('无法创建侧向动作');
  const ctx=sheet.context;
  const source=scene.textures.get(sourceKey).getSourceImage() as HTMLImageElement;
  ctx.imageSmoothingEnabled=false;
  const ink='#42232a',skin='#f4c395',cloth=female?'#8983a2':'#505064';
  function box(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function limb(x:number,y:number,u:number,v:number,size:number,color:string){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++){
      const left=Math.round(x+(u-x)*i/n)-Math.floor(size/2);
      const top=Math.round(y+(v-y)*i/n)-Math.floor(size/2);
      const edge=Math.floor(size/4);
      box(left+edge,top,size-edge*2,size,color);
      box(left,top+edge,size,size-edge*2,color);
    }
  }
  for(let row=0;row<2;row++)for(let i=0;i<8;i++){
    ctx.save();ctx.translate(i*64+32,row*64);
    const bob=shoulderBob(row,i), hip=44+bob;
    const lean=row?4:1;
    function leg(near:boolean){
      const [x,a,tx,ty]=(row?run:walk)[(i+(near?0:4))%8];
      const [k,y]=knee(hip,x,a);
      const pants=near?(female?'#c48b5a':'#875338'):'#633a30';
      limb(0,hip,k,y,7,ink);limb(k,y,x,a,6,ink);
      limb(0,hip,k,y,5,pants);limb(k,y,x,a,4,female?(near?skin:'#be8869'):pants);
      limb(1,hip,k+1,y-1,2,near?'#d39c6c':'#805140');
      // 靴筒跟随小腿，鞋尖在蹬地时留在地面，腾空后自然下垂。
      const cuffX=x+Math.round((k-x)*.36),cuffY=a+Math.round((y-a)*.36);
      const toeX=x+tx,toeY=a+1+ty;
      limb(cuffX,cuffY,x,a+1,6,ink);
      limb(x,a+1,toeX,toeY,5,ink);
      limb(cuffX,cuffY,x,a+1,4,near?'#895034':'#60362d');
      limb(x,a+1,toeX,toeY,3,near?'#a1623a':'#704033');
      box(cuffX-2,cuffY,4,1,near?'#c28a50':'#865238');
    }
    function arm(near:boolean){
      // 肘部先后摆，手腕稍晚回收。远侧手臂与近侧腿同步向前。
      const n=(i+(near?0:4))%8;
      const [elbowX,elbowY,wristX,wristY]=armPose(row,n);
      const sx=lean-1,sy=32+bob,ex=elbowX+lean-1,ey=elbowY+bob;
      const hx=wristX+lean-1,hy=wristY+bob;
      const shade=near?cloth:'#4c3844';
      limb(sx,sy,ex,ey,6,ink);
      limb(ex,ey,hx,hy,5,ink);
      limb(sx,sy,ex,ey,4,shade);
      limb(ex,ey,hx,hy,3,near?'#be8668':'#945d4d');
      limb(ex,ey,Math.round((ex+hx)/2),Math.round((ey+hy)/2),3,shade);
      box(ex-1,ey-1,3,2,near?'#c9b9ac':'#79605b');
      box(hx-1,hy-1,3,3,near?skin:'#ce916c');
      box(hx,hy-1,1,1,near?'#ffe6c1':'#e9b78c');
    }
    arm(false);leg(false);leg(true);
    limb(0,hip-3,lean,32+bob,12,ink);
    limb(0,hip-3,lean,32+bob,10,cloth);
    limb(4,hip-4,lean+4,32+bob,2,'#e5d0b4');
    box(-6,hip-3,12,4,ink);box(-5,hip-2,10,2,'#915334');
    limb(lean+3,30+bob,-4,hip-2,2,'#683c2b');
    box(-9,hip-5,8,8,ink);box(-8,hip-4,6,6,'#995633');box(-7,hip-3,5,2,'#d79c59');box(-6,hip-1,2,2,'#f2bf65');
    arm(true);
    // 原角色的头发、面部和领口保持原始像素，避免换步时改变头型。
    ctx.drawImage(source,192,128,64,30,-32+lean-2,bob,64,30);
    ctx.restore();
    sheet.add(String(row*8+i),0,i*64,row*64,64,64);
  }
  sheet.refresh();
  return key;
}
