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
export function verticalStride(ctx:CanvasRenderingContext2D,id:string,back:boolean,phase:number){
  const [hair,shine,jacket,sleeve]=cloth[id];
  const ink='#291a20',skin='#ffca92',shade='#c58454';
  const pants=id==='naruto'?'#da6915':id==='sasuke'?'#423044':'#674132';
  const lift=Math.round(Math.sin(phase*Math.PI/4)*2);
  const spiky=['sasuke','pain','naruto'].includes(id);
  const scale=(stature[id]??60)/(spiky?31:29);
  const px=(x:number)=>24+Math.round((x-12)*scale);
  const py=(y:number)=>64+Math.round((y-32)*scale);
  function r(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c;ctx.fillRect(px(x),py(y),px(x+w)-px(x),py(y+h)-py(y));
  }
  for(const side of [-1,1]){
    const x=side===1?13:8,v=Math.max(0,side*lift);
    r(x,22,3,9-v,ink);r(x+1,23,2,5-v,pants);
    r(x-(side<0?1:0),29-v,4,3,ink);r(x,30-v,3,1,back?'#633623':'#945335');
    const u=side===1?16:5,y=15+Math.round(-lift*side*.5);
    r(u,y,3,8,ink);r(u+1,y+1,1,4,sleeve);r(u,y+6,2,2,skin);
  }
  r(7,13,10,11,ink);r(8,14,8,8,jacket);r(9,15,6,5,sleeve);
  r(8,20,8,2,id==='sasuke'?'#5b2c69':'#573327');
  if(id==='sasuke'){
    r(8,20,8,1,'#985197');r(11,20,2,4,'#794083');
    if(back){r(11,15,3,2,'#bb353e');r(11,17,3,1,'#efe7df');r(12,18,1,1,'#efe7df')}
  }else if(id==='pain'||id==='erin'){
    r(6,21,12,5,ink);r(7,21,10,4,sleeve);r(7,24,10,1,id==='pain'?'#bd3745':'#ffe2b0');
  }else{
    for(let t=0;t<8;t++)r(back?8+t:15-t,14+t,2,1,'#573224');
    r(6,20,5,4,ink);r(7,21,3,2,'#965630');r(8,22,1,1,'#ffcc62');
  }
  r(8,3,8,11,ink);r(6,5,12,7,ink);r(5,6,14,4,ink);
  r(7,5,10,6,hair);r(8,4,8,8,hair);r(9,12,6,1,back?hair:shade);
  if(!back){
    r(8,7,8,5,skin);r(9,12,6,1,skin);
    r(9,8,1,2,ink);r(14,8,1,2,ink);r(11,11,2,1,shade);
    if(id==='mayor')for(const x of [8,13]){r(x,8,3,3,ink);r(x+1,9,1,1,'#d8be9c')}
  }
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
}
