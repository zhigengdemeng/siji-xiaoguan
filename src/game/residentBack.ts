// Back views use the same 48 × 64 footprint as the resident atlas.
// stride length, heel lift, shoulder sway, hair shadow/base/light, coat/shade, legs
const looks={
  leah:   [32,5,1,'854223','d78739','ffce78','819341','485629','78462c'],
  erin:   [25,3,1,'642e21','9d4830','d98a52','ec9961','9b4d35','ffc58d'],
  thomas: [34,5,1,'43251a','754224','a06436','636831','393e24','583425'],
  noah:   [35,4,1,'191c31','35394c','58607b','45445b','2b2535','55382b'],
  mayor:  [23,2,0,'836354','c5a98a','f4dfbc','81412a','4c2821','574335'],
  ed:     [29,4,2,'45231b','743923','ad6135','914e27','552d20','533428'],
  miya:   [27,5,2,'7a341d','c15827','f69743','efa428','ad591f','89442b'],
  sasuke: [38,4,1,'191526','30263f','594366','a28296','53384e','34253c'],
  naruto: [36,6,2,'ae4d15','f79418','ffdc52','362b39','211827','e3761c'],
  pain:   [31,3,1,'9b3014','de5110','ff9221','352638','1b1626','d3a890'],
} as const;
type Resident=keyof typeof looks;
export function cycleLength(id:string){return looks[id as Resident]?.[0]??32;}

export function drawBack(ctx:CanvasRenderingContext2D,id:string,phase:number){
  const [,lift,sway,shade,hair,light,coat,seam,pants]=looks[id as Resident];
  const ink='311c1b',gold='ffce68',cream='ffdfac',skin='efae77',boot='673724';
  function box(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle='#'+c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x:number,y:number,u:number,v:number,w:number,c:string){
    const n=Math.max(1,Math.abs(x-u),Math.abs(y-v));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c);
  }
  function oval(x:number,y:number,w:number,h:number,c:string){
    for(let i=0;i<h;i++){
      const pad=Math.round(w*.5*(1-Math.sqrt(1-((i+.5)*2/h-1)**2)));
      box(x+pad,y+i,w-pad*2,1,c);
    }
  }
  function pouch(x:number,y:number,w:number,h:number,base:string,flap:string){
    box(x,y+1,w,h-2,ink);box(x+1,y,w-2,h,ink);
    box(x+2,y+1,w-4,h-3,base);box(x+1,y+2,w-2,Math.floor(h/2),ink);
    box(x+1,y+1,w-2,Math.floor(h/2),flap);box(x+2,y+1,w-5,1,'dc9350');
    box(x+Math.floor(w/2)-1,y+Math.floor(h/2),3,3,ink);
    box(x+Math.floor(w/2),y+Math.floor(h/2),2,2,gold);
  }
  const step=[0,1,2,1,0,-1,-2,-1][phase];
  const beat=[2,1,0,-1,-2,-1,0,1][phase];
  const bounce=Number(Math.abs(step)===2);
  const heavy=id==='ed'||id==='mayor',narrow=id==='erin'||id==='sasuke';
  for(const side of [-1,1]){
    const t=(phase+(side>0?4:0))%8;
    const rise=Math.round(lift*[0,.54,1,.72,.18,0,0,0][t]);
    const x=24+side*(narrow?4:heavy?6:5);
    const ankle=x-(t===2||t===3?side:0),bottom=64-rise;
    const w=narrow?6:heavy?8:7;
    box(x-w/2,39,w,14,ink);box(x-w/2+1,41,w-2,11,pants);
    box(ankle-w/2,51,w,bottom-53,ink);box(ankle-w/2+1,51,w-2,bottom-54,pants);
    box(ankle-w/2+1,52,w-3,1,seam);
    box(ankle-w/2+1,54,1,2,shade);
    box(x-w/2+1,46,1,6,seam);
    const shoe=id==='sasuke'||id==='naruto'||id==='pain'?'302036':boot;
    box(ankle-w/2,bottom-6,w,5,ink);box(ankle-w/2+1,bottom-1,w-2,1,ink);box(ankle-w/2+1,bottom-5,w-2,4,shoe);
    box(ankle-w/2+1,bottom-5,w-3,1,shoe===boot?'bc7541':'706078');
    if(rise>=2)box(ankle-w/2+1,bottom-3,w-2,2,'b87b50');
    if(id==='leah'||id==='noah')box(ankle-4,bottom-9,8,3,'593020');
    if(id==='naruto'&&side===1)box(x-4,48,8,3,'ece1ca');
  }
  ctx.save();
  ctx.translate(Math.round(sway*step/2),heavy?0:-bounce);
  const width=heavy?22:id==='miya'?21:narrow?16:18;
  const left=24-Math.floor(width/2),shoulder=id==='miya'?27:24;
  const raised=id==='erin'||id==='thomas';
  for(const side of [-1,1]){
    const fixed=raised||id==='ed'||(side===1&&(id==='noah'||id==='leah'||id==='mayor'));
    const swing=fixed?0:beat*side;
    const x=side<0?left-4:left+width-3;
    const wrist=raised?34:id==='ed'?36:40+swing;
    const elbow=x+side*(raised?2:Math.max(0,swing));
    const w=id==='pain'?9:7;
    oval(x,shoulder+1,w,7,ink);
    line(x,shoulder+3,elbow,wrist-5,w,ink);
    line(x+1,shoulder+3,elbow+1,wrist-5,w-2,seam);
    line(x+1,shoulder+3,elbow+1,Math.max(shoulder+3,wrist-8),w-3,coat);
    box(elbow+1,wrist-5,3,1,seam);
    if(!raised&&id!=='pain'){
      box(elbow+1,wrist,w-2,5,ink);box(elbow+2,wrist+1,w-4,3,skin);
      box(elbow,wrist-2,w,2,id==='miya'?gold:seam);
    }
  }
  box(left+2,shoulder-1,width-4,3,ink);box(left,shoulder+1,width,19,ink);box(left+1,shoulder+1,width-2,17,seam);
  box(left+2,shoulder+2,width-5,13,coat);
  box(left+3,shoulder+3,width-8,2,coat);
  box(left+1,41,width-2,2,boot);
  const drift=Math.sign(beat);
  switch(id){
    case 'leah':
      line(17,24,32,40,4,ink);line(18,24,33,40,2,'a45a28');
      pouch(29,40+drift,11,10,'794023','aa5d29');
      line(35,38,40,26,1,'494c1b');oval(36,26,5,3,'82a736');oval(40,23,4,5,'517329');
      break;
    case 'erin':
      for(let i=0;i<14;i++){
        const pad=Math.floor(i/3);
        box(16-pad,38+i,16+2*pad,1,ink);box(17-pad,38+i,14+2*pad,1,i>10?cream:coat);
      }
      for(const s of [-1,1]){
        line(24,37,24+s*5,25,2,cream);line(23,38,22+s*4,45+drift*s,2,cream);
        oval(21+s*4,36,6,5,'fff2c6');
      }
      box(12,51,24,1,ink);box(16,37,16,2,'fff0c9');box(23,37,3,3,'c57451');
      break;
    case 'thomas':
      box(15,35,18,11,ink);box(16,36,16,8,'864727');box(17,37,14,1,'d7873c');
      line(16,25,29,36,2,'af6733');line(29,25,17,36,2,'af6733');
      box(12,37,4,11,ink);box(13,38,2,8,'ae652c');line(8,30,13,39,2,'b67545');
      line(6,32,12,28,3,'a9a5a0');box(17,40,5,2,'d89550');break;
    case 'noah':
      line(31,24,15,40,3,ink);line(31,24,15,40,1,'ab7147');
      pouch(10,40,11,9,'573525','90603c');
      line(37,53,43+drift,8,2,'472318');line(38,50,44+drift,8,1,'ca8e56');
      box(39,32,4,4,ink);box(40,33,2,2,gold);break;
    case 'mayor':
      box(13,35,22,11,ink);box(14,35,20,9,seam);
      box(15,35,17,2,'935736');box(24,38,1,7,ink);
      line(16,25,23,29,2,'eaca9b');line(24,29,30,25,2,'eaca9b');
      box(37,42,2,20-bounce,'50291e');box(36,41,5,2,'c8873f');break;
    case 'ed':
      pouch(10,24,27,25,'703b26','a46132');
      pouch(8,36,8,10,'734123','b66830');pouch(32,36,8,10,'734123','b66830');
      box(10,23,27,7,ink);box(11,24,25,5,'c08b52');box(12,24,22,1,cream);
      for(const x of [16,28]){box(x,23,3,24,'592d1e');box(x,37,3,2,gold)}
      line(10,20,17,31,4,ink);line(11,21,18,32,2,cream);break;
    case 'miya':
      box(14,41,20,4,ink);box(16,42,15,1,'a7682f');
      line(14,28,29,43,4,ink);line(15,28,30,43,2,'b16538');
      pouch(27,42+drift,12,10,'85442a','bf7135');box(37,48+drift,2,6,gold);break;
    case 'sasuke':
      box(14,22,20,8,ink);box(15,23,18,6,seam);
      oval(21,29,7,7,'b52638');box(21,33,7,2,cream);box(24,34,1,3,cream);
      box(13,39,22,5,ink);box(14,40,20,3,'945493');line(22,42,20+drift,50,3,'653677');break;
    case 'naruto':
      box(14,24,20,5,ink);box(15,25,18,3,'ef7918');oval(20,30,9,9,'b72b23');
      oval(22,32,5,5,'44212b');box(24,32,2,3,'d74827');pouch(15,39,10,7,'715448','ab8868');break;
    case 'pain':
      for(let i=0;i<22;i++){
        const a=Math.floor(i/4),d=i>13?drift:0;
        box(15-a+d,32+i,18+a*2,1,ink);box(16-a+d,32+i,16+a*2,1,coat);
      }
      line(23,35,23+drift,52,1,seam);
      for(const [x,y] of [[16,30],[26,44]]){
        oval(x,y,9,6,cream);oval(x+1,y+1,7,4,'b82a34');box(x+3,y,3,3,'b82a34');
      }break;
  }

  // Neckline and hair break the shoulder silhouette differently on each resident.
  const top=id==='miya'?1:id==='thomas'?2:id==='naruto'?11:id==='sasuke'?10:
    id==='mayor'||id==='erin'?7:id==='leah'||id==='pain'?6:5;
  const radius=id==='miya'?15:id==='erin'||id==='leah'?12:11;
  const h=shoulder-top+2;
  oval(24-radius,top,radius*2,h,ink);
  oval(25-radius,top+1,radius*2-2,h-3,shade);
  oval(26-radius,top+1,radius*2-5,h-7,hair);
  oval(27-radius,top+4,8,4,light);
  box(22,top+3,5,2,light);box(30,top+6,2,2,light);
  const lock=(x:number,y:number,w:number,h:number)=>{
    oval(x,y,w,h,ink);oval(x+1,y+1,w-2,h-3,shade);oval(x+1,y+1,w-3,h-6,hair);
    box(x+2,y+3,2,3,light);
  };
  switch(id){
    case 'leah':
      lock(9+step,21,12,14);
      line(16,23,10+step,29,3,hair);line(12+step,28,10+step,32,2,light);
      box(13+step,32,3,4,shade);box(15,22,6,3,'64331e');box(16,22,4,1,gold);
      line(16,16,19,20,1,shade);line(30,15,23,20,1,shade);break;
    case 'erin':
      for(const side of [-1,1]){
        const x=side<0?12:31;
        line(x,15,x+side*2,22,5,ink);
        line(x+1,15,x+side*2+1,22,3,hair);
        for(let i=0;i<3;i++)oval(x+side*(2-i)+drift,21+4*i,5,6,shade);
        box(x+1+drift,29,4,2,cream);
      }
      for(const x of [17,21,26])line(x,19,x+drift,24,3,shade);
      box(19,23,10,2,cream);
      line(13,11,19,7,2,cream);box(20,7,9,2,cream);line(29,7,34,12,2,cream);
      box(13,12,2,5,cream);box(33,12,2,5,cream);break;
    case 'miya':
      oval(9+drift,11,30,17,shade);oval(10+drift,9,28,15,hair);
      for(let i=0;i<6;i++){
        const x=10+i*4+drift, y=18+Math.abs(i-3);
        line(x,y,x+3,y+4,3,shade);line(x+1,y-2,x+4,y+2,2,hair);
      }
      line(22,8,12,16,2,light);line(32,11,26,18,2,'df702f');
      box(10,10,6,4,ink);box(11,11,4,2,gold);box(12,11,2,1,cream);break;
    case 'mayor':
      for(let i=0;i<3;i++)line(15+i*3,15,24+i*3,10,1,'ead0ab');
      box(13,17,3,2,ink);box(32,17,3,2,ink);box(20,23,8,2,'e4c79f');break;
    case 'ed':
      line(14,16,11,13,3,shade);line(31,15,35,13,3,shade);
      box(18,21,8,2,shade);box(28,19,3,4,shade);break;
    case 'noah':
      for(const x of [13,18,22,28,32])line(x,16,x-2,20+x%4,3,shade);
      line(30,8,34,12,2,hair);box(19,22,7,3,shade);break;
    case 'thomas':
      for(const x of [14,18,23,29,32]){
        const y=x<18?11:x%3+4;
        line(x,y+5,x-3,y,4,shade);line(x,y+4,x-2,y+1,2,hair);
        box(x,y+2,2,1,light);
      }
      box(17,20,13,3,shade);break;
    default:
      for(const [x,y] of [[14,9],[17,6],[22,4],[28,5],[32,8],[34,12]]){
        const tilt=x<22?-3:2;
        const tip=top-2+Math.floor((y-4)/3);
        line(x,Math.max(y,top+4),x+tilt,tip,3,ink);
        line(x,Math.max(y,top+4),x+tilt+1,tip+1,2,hair);
      }
      if(id==='naruto'){
        box(13,17,22,4,'251f32');
        line(19,19,9+step,24,2,'251f32');line(18,20,12+step,29,2,'251f32');
      }
  }
  ctx.restore();
}
