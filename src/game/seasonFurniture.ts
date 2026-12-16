// Draw at two atlas pixels per step. Keep the seat and feet aligned with the original chairs.
export function drawSeat(ctx: CanvasRenderingContext2D, x:number, y:number, right:boolean, style:number) {
  const ink = '#361506', dark = '#713416', gold = '#ec9d48', light = '#ffdc88';
  const oak = [dark, '#b65a24', gold, light];
  const bamboo = ['#71421a','#bb8127','#efb954','#ffeb9a'];
  const cinnabar = ['#651f17','#a63a20','#df6334','#ffa868'];
  const tea = ['#41431a','#717222','#93983a','#c4c966'];
  const plum = ['#792f21','#b65339','#ea8760','#ffc591'];
  const jade = ['#285042','#47765f','#6c9e72','#a9cc88'];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(right ? -2 : 2, 2);
  ctx.translate(-15,-22);
  function box(a:number,b:number,w:number,h:number,color:string,r=0) {
    ctx.fillStyle=color;
    ctx.fillRect(a,b+r,w,h-2*r);
    for (let i=0;i<r;i++) {
      const k=Math.ceil((r-i)**1.4/r**.4);
      ctx.fillRect(a+k,b+i,w-k*2,1);
      ctx.fillRect(a+k,b+h-i-1,w-k*2,1);
    }
  }
  function bevel(a:number,b:number,w:number,h:number,p:string[],r=2) {
    box(a,b,w,h,ink,r);
    box(a+1,b+1,w-2,h-2,p[0],Math.max(0,r-1));
    box(a+1,b+1,w-3,h-4,p[1],Math.max(0,r-1));
    box(a+1,b+1,w-3,h-6,p[2],Math.max(0,r-1));
    box(a+r,b+1,w-2*r,1,p[3]);
    box(a+1,b+r,1,Math.max(1,h-r*2-4),p[3]);
  }
  box(0,31,30,9,'#88390e32',4);
  box(2,32,26,7,'#58210848',3);
  const wood = style===6 ? bamboo : style===7 ? cinnabar : oak;
  if (style===8) {
    // Woven, barrel-shaped wicker pouffe with a recessed foot.
    bevel(5,25,20,13,oak);
    bevel(1,14,28,21,bamboo,6);
    for (let j=0;j<3;j++) for(let i=0;i<5;i++) {
      box(4+i*4+j%2*2,24+j*3,3,1,j===2?dark:wood[1]);
      box(4+i*4+j%2*2,25+j*3,2,1,j===2?gold:light);
    }
    bevel(0,7,30,21,bamboo,9);
    bevel(2,8,26,17,jade,7);
    box(9,13,12,4,jade[1],2);
    box(12,12,6,5,jade[2],2);
    box(14,13,2,2,light);
  } else {
    for (const a of [3,21]) {
      bevel(a,26,6,13,wood,1);
      box(a+1,28,4,5,wood[0]);
    }
    if(style===5) {
      bevel(1,10,28,22,oak,9);
      bevel(1,8,28,20,plum,9);
      box(4,10,22,13,'#ffcd82',6);
      for(const [a,b] of [[13,11],[9,14],[17,14],[11,17],[15,17]]) {
        box(a,b,4,4,'#cb5332',1);
        box(a+1,b,2,1,'#ff9871');
      }
      box(14,15,2,2,'#ffefbf');
    } else if (style===10) {
      bevel(0,13,30,18,oak,2);
      for (const b of [15,20]) {
        box(2,b,26,4,'#e28a39',1);
        box(2,b,26,1,light);
        box(4,b+2,10,1,'#c97029');
        box(2,b+4,26,1,dark);
      }
      bevel(8,12,14,18,tea,1);
      box(10,14,1,12,'#ebc76c');
      box(19,14,1,12,'#ebc76c');
    } else {
      bevel(2,17,27,15,wood);
      bevel(3,12,26,17,style===6 ? tea : style===7 ? plum : jade,4);
      if(style===6) {
        for (const a of [2,8]) {
          bevel(a,4,5,26,bamboo,1);
          for (const b of [10,23]) {
            box(a,b,5,2,dark);
            box(a,b,4,1,light);
          }
        }
        bevel(1,2,13,8,bamboo,2);
      } else if(style===7) {
        bevel(1,5,10,26,cinnabar,3);
        bevel(0,1,12,10,cinnabar,3);
        box(3,4,6,2,gold);
        box(5,3,2,4,light);
        bevel(5,20,18,9,cinnabar);
        box(7,22,13,1,light);
      } else {
        bevel(2,4,11,26,oak,4);
        bevel(1,2,13,25,jade,5);
        bevel(0,1,15,11,jade,5);
        box(6,6,3,14,jade[2]);
        box(6,13,3,3,jade[1],1);
        box(7,13,1,1,light);
        bevel(5,20,18,11,jade,4);
      }
    }
  }
  ctx.restore();
}

const cloth = [
  ['#993f44','#ec8883',['..x.x..','..xxx..','xx.x.xx','.xxoxx.','..xxx..','.xx.xx.','.......']],
  ['#225241','#42956f',['.....xx','...xxx.','x.xx...','xx.x.xx','.xxxox.','..xx...','.x.....']],
  ['#883521','#ce5325',['...x...','x.xxx.x','xxxxxxx','.xxxxx.','xxxooxx','...x...','...x...']],
  ['#31516a','#5788ae',['x..x..x','.x.x.x.','..xxx..','xxxoxxx','..xxx..','.x.x.x.','x..x..x']]
] as const;
export function valance(ctx:CanvasRenderingContext2D, style:number, x:number,y:number) {
  if (!style || !cloth[style-1]) return;
  const [edge,base,pattern] = cloth[style-1];
  for (let i=-1;i<=1;i++) {
    const left=x+i*40-20;
    const h=i===0?42:36;
    ctx.fillStyle='#502416';
    ctx.fillRect(left,y,40,h);
    ctx.fillStyle=edge;
    ctx.fillRect(left+2,y+2,36,h-4);
    ctx.fillStyle=base;
    ctx.fillRect(left+5,y+4,30,h-10);
    ctx.fillStyle='#ffcf68';
    ctx.fillRect(left+2,y+h-6,36,2);
    pattern.forEach((row,j)=>[...row].forEach((pixel,k)=>{
      if(pixel==='.')return;
      ctx.fillStyle=pixel==='o'?'#ffb635':'#ffedbc';
      ctx.fillRect(left+10+k*3,y+6+j*3,3,3);
    }));
  }
}
