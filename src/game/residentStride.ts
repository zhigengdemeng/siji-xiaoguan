import { drawBack } from './residentBack';
// Horizontal frames in the atlas face different directions. The walk canvas always faces right.
export const facesLeft=new Set(['naruto','pain']);
export const stature:Record<string,number>={sasuke:56,naruto:55,pain:60,mayor:57,erin:57,leah:58,thomas:62};
const cloth:Record<string,[string,string,string,string]>={
  leah:['#a35826','#f2b454','#495526','#86a740'],
  erin:['#713a22','#bd7136','#b55338','#ffa173'],
  thomas:['#4f301c','#8d582c','#664127','#99633c'],
  noah:['#252438','#46465a','#383443','#58516a'],
  mayor:['#a29071','#e7cf9f','#603622','#945036'],
  ed:['#582f1d','#965735','#764328','#b07142'],
  miya:['#842d1b','#d05c21','#ac6227','#f4aa37'],
  sasuke:['#231c2f','#443151','#594467','#907792'],
  naruto:['#db6909','#ffc632','#28212e','#4a3f46'],
  pain:['#bc4304','#f78a07','#211c27','#40313c'],
};
export function direction(dx:number,dy:number){
  if(Math.abs(dy)>Math.abs(dx)*1.3)return dy<0?'up':'down';
  return dx<0?'left':'right';
}
// The second half-cycle exchanges the weight-bearing leg and the swinging leg.
const heel=[0,1,3,2,1,0,0,0];
const swing=[2,1,0,-1,-2,-1,0,1];
export function verticalStride(ctx:CanvasRenderingContext2D,id:string,back:boolean,phase:number){
  if(back)return drawBack(ctx,id,phase);
  const [hair,shine,jacket,sleeve]=cloth[id];
  const ink='#291a20',skin='#ffca92',shade='#c58454';
  const pants=id==='naruto'?'#da6915':id==='sasuke'?'#423044':'#674132';
  const spiky=['sasuke','pain','naruto'].includes(id);
  const scale=(stature[id]??60)/(spiky?31:29);
  const px=(x:number)=>24+Math.round((x-12)*scale);
  const py=(y:number)=>64+Math.round((y-32)*scale);
  function r(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c;ctx.fillRect(px(x),py(y),px(x+w)-px(x),py(y+h)-py(y));
  }
  // Keep the planted boot on the ground. Bend the other knee inward and show
  // the sole only while the heel is rising away from the viewer.
  for(const side of [-1,1]){
    const t=(phase+(side>0?4:0))%8;
    const lift=heel[t],hip=side===1?12.5:7.5;
    const foot=hip-(t===2||t===3?side:0),ankle=29-lift;
    r(hip,22,4,5,ink);r(hip+1,23,2,4,pants);
    r(foot,26,4,ankle-24,ink);r(foot+1,26,2,ankle-25,pants);
    r(foot,ankle,4,3,ink);
    r(foot+1,ankle,2,2,'#945335');
  }
  ctx.save();
  const shift=phase===1||phase===2?1:phase===5||phase===6?-1:0;
  ctx.translate(shift,phase%4===2?-1:0);
  for(const side of [-1,1]){
    const t=(phase+(side>0?4:0))%8;
    const arm=swing[t],u=side===1?16:5;
    const wrist=21+Math.sign(arm),elbow=u+(arm>0?side:0);
    r(u,15,3,5,ink);r(u+1,16,1,3,sleeve);
    r(elbow,18,3,wrist-16,ink);r(elbow+1,18,1,wrist-17,jacket);
    r(elbow+.5,wrist-.5,2,1.5,arm>0?skin:shade);
  }
  r(7,13,10,11,ink);r(8,14,8,8,jacket);r(9,15,6,5,sleeve);
  r(8,20,8,2,id==='sasuke'?'#5b2c69':'#573327');
  if(id==='sasuke'){
    r(8,20,8,1,'#985197');r(11,20,2,4,'#794083');
  }else if(id==='pain'||id==='erin'){
    r(6,21,12,5,ink);r(7,21,10,4,sleeve);r(7,24,10,1,id==='pain'?'#bd3745':'#ffe2b0');
  }else{
    for(let t=0;t<8;t++)r(15-t,14+t,2,1,'#573224');
    r(6,20,5,4,ink);r(7,21,3,2,'#965630');r(8,22,1,1,'#ffcc62');
  }
  r(8,3,8,11,ink);r(6,5,12,7,ink);r(5,6,14,4,ink);
  r(7,5,10,6,hair);r(8,4,8,8,hair);r(9,12,6,1,shade);
  r(8,7,8,5,skin);r(9,12,6,1,skin);
  r(9,8,1,2,ink);r(14,8,1,2,ink);r(11,11,2,1,shade);
  if(id==='mayor')for(const x of [8,13]){r(x,8,3,3,ink);r(x+1,9,1,1,'#d8be9c')}
  r(7,4,10,3,hair);r(9,3,6,2,hair);r(9,4,4,1,shine);r(7,5,2,1,shine);r(15,5,1,1,shine);
  for(const x of [7,10,12,15])r(x,6,1,x===12?3:2,hair);
  if(spiky){
    for(const x of [5,8,12,15,17]){
      const y=x===8||x===12?1:3;
      r(x,y,2,3,ink);r(x,y+1,1,3,hair);
    }
    if(id==='naruto'){r(6,6,12,1,ink);r(10,6,4,1,'#9ca2ac')}
    if(id==='sasuke'){r(6,11,2,3,hair);r(16,11,2,3,hair);r(7,13,10,1,jacket)}
  }
  if(id==='erin')r(6,5,12,1,'#fbe1b5');
  if(id==='leah'||id==='erin'||id==='miya'){
    r(5,10,3,6,ink);r(5,11,2,4,hair);r(5,12,1,2,shine);
  }
  ctx.restore();
}
